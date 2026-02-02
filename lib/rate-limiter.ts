/**
 * Rate limiting implementation for API endpoints.
 *
 * Requirements: 11.6
 * - Implement rate limiting of 100 requests per minute per user
 * - Return 429 Too Many Requests with retry-after header
 * - Use in-memory tracking for MVP (Redis can be added later)
 */

import { NextRequest, NextResponse } from 'next/server'

// ============================================================================
// In-Memory Rate Limiter (MVP)
// ============================================================================

interface RateLimitEntry {
  count: number
  resetTime: number
}

/**
 * In-memory store for rate limit tracking.
 * In production, this should be replaced with Redis for distributed rate limiting.
 */
class InMemoryRateLimitStore {
  private store: Map<string, RateLimitEntry> = new Map()
  private cleanupInterval: NodeJS.Timeout | null = null

  constructor() {
    // Clean up expired entries every minute
    this.cleanupInterval = setInterval(() => {
      this.cleanup()
    }, 60000)
  }

  /**
   * Gets the current rate limit entry for a key.
   */
  get(key: string): RateLimitEntry | null {
    const entry = this.store.get(key)
    if (!entry) {
      return null
    }

    // Check if entry has expired
    if (Date.now() > entry.resetTime) {
      this.store.delete(key)
      return null
    }

    return entry
  }

  /**
   * Sets or updates a rate limit entry.
   */
  set(key: string, entry: RateLimitEntry): void {
    this.store.set(key, entry)
  }

  /**
   * Increments the count for a key.
   */
  increment(key: string, windowMs: number): RateLimitEntry {
    const existing = this.get(key)

    if (existing) {
      existing.count++
      this.set(key, existing)
      return existing
    }

    // Create new entry
    const newEntry: RateLimitEntry = {
      count: 1,
      resetTime: Date.now() + windowMs,
    }
    this.set(key, newEntry)
    return newEntry
  }

  /**
   * Removes expired entries from the store.
   */
  private cleanup(): void {
    const now = Date.now()
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.resetTime) {
        this.store.delete(key)
      }
    }
  }

  /**
   * Clears all entries (for testing).
   */
  clear(): void {
    this.store.clear()
  }

  /**
   * Gets the current size of the store (for monitoring).
   */
  size(): number {
    return this.store.size
  }

  /**
   * Stops the cleanup interval.
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval)
      this.cleanupInterval = null
    }
  }
}

// Global singleton instance
let rateLimitStore: InMemoryRateLimitStore | null = null

/**
 * Gets the rate limit store singleton.
 */
function getRateLimitStore(): InMemoryRateLimitStore {
  if (!rateLimitStore) {
    rateLimitStore = new InMemoryRateLimitStore()
  }
  return rateLimitStore
}

// ============================================================================
// Rate Limiter Configuration
// ============================================================================

export interface RateLimitConfig {
  /**
   * Maximum number of requests allowed in the time window.
   * Default: 100 (per requirement 11.6)
   */
  maxRequests?: number

  /**
   * Time window in milliseconds.
   * Default: 60000 (1 minute per requirement 11.6)
   */
  windowMs?: number

  /**
   * Custom key generator function.
   * Default: uses user ID from authentication
   */
  keyGenerator?: (request: NextRequest, userId?: string) => string

  /**
   * Whether to skip rate limiting for certain conditions.
   * Default: never skip
   */
  skip?: (request: NextRequest) => boolean
}

const DEFAULT_CONFIG: Required<RateLimitConfig> = {
  maxRequests: 100,
  windowMs: 60000, // 1 minute
  keyGenerator: (request: NextRequest, userId?: string) => {
    // Use user ID if available, otherwise fall back to IP address
    if (userId) {
      return `user:${userId}`
    }

    // Get IP address from various headers (for proxies/load balancers)
    const forwarded = request.headers.get('x-forwarded-for')
    const realIp = request.headers.get('x-real-ip')
    const ip = forwarded?.split(',')[0] || realIp || 'unknown'

    return `ip:${ip}`
  },
  skip: () => false,
}

// ============================================================================
// Rate Limiting Middleware
// ============================================================================

export interface RateLimitResult {
  success: boolean
  limit: number
  remaining: number
  reset: number
  retryAfter?: number
}

/**
 * Checks if a request should be rate limited.
 *
 * Requirement 11.6: Implement rate limiting of 100 requests per minute per user
 *
 * @param request - The incoming request
 * @param userId - The authenticated user ID (optional)
 * @param config - Rate limit configuration (optional)
 * @returns Rate limit result with success status and metadata
 */
export function checkRateLimit(
  request: NextRequest,
  userId?: string,
  config: RateLimitConfig = {}
): RateLimitResult {
  const finalConfig = { ...DEFAULT_CONFIG, ...config }

  // Check if rate limiting should be skipped
  if (finalConfig.skip(request)) {
    return {
      success: true,
      limit: finalConfig.maxRequests,
      remaining: finalConfig.maxRequests,
      reset: Date.now() + finalConfig.windowMs,
    }
  }

  // Generate rate limit key
  const key = finalConfig.keyGenerator(request, userId)

  // Get rate limit store
  const store = getRateLimitStore()

  // Increment request count
  const entry = store.increment(key, finalConfig.windowMs)

  // Calculate remaining requests
  const remaining = Math.max(0, finalConfig.maxRequests - entry.count)

  // Check if limit exceeded
  const success = entry.count <= finalConfig.maxRequests

  // Calculate retry-after in seconds
  const retryAfter = success ? undefined : Math.ceil((entry.resetTime - Date.now()) / 1000)

  return {
    success,
    limit: finalConfig.maxRequests,
    remaining,
    reset: entry.resetTime,
    retryAfter,
  }
}

/**
 * Rate limiting middleware for API routes.
 *
 * Requirement 11.6: Return 429 Too Many Requests with retry-after header
 *
 * @param request - The incoming request
 * @param userId - The authenticated user ID (optional)
 * @param config - Rate limit configuration (optional)
 * @returns NextResponse if rate limited, null if allowed
 */
export function rateLimitMiddleware(
  request: NextRequest,
  userId?: string,
  config: RateLimitConfig = {}
): NextResponse | null {
  const result = checkRateLimit(request, userId, config)

  // If rate limit not exceeded, return null (allow request)
  if (result.success) {
    return null
  }

  // Rate limit exceeded, return 429 response
  return NextResponse.json(
    {
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please try again later.',
        details: {
          limit: result.limit,
          remaining: result.remaining,
          reset: new Date(result.reset).toISOString(),
          retryAfter: result.retryAfter,
          suggestion: `You can make ${result.limit} requests per minute. Please wait ${result.retryAfter} seconds before trying again.`,
        },
      },
    },
    {
      status: 429,
      headers: {
        'X-RateLimit-Limit': result.limit.toString(),
        'X-RateLimit-Remaining': result.remaining.toString(),
        'X-RateLimit-Reset': result.reset.toString(),
        'Retry-After': result.retryAfter?.toString() || '60',
      },
    }
  )
}

/**
 * Adds rate limit headers to a successful response.
 *
 * @param response - The response to add headers to
 * @param result - The rate limit result
 * @returns Response with rate limit headers
 */
export function addRateLimitHeaders(response: NextResponse, result: RateLimitResult): NextResponse {
  response.headers.set('X-RateLimit-Limit', result.limit.toString())
  response.headers.set('X-RateLimit-Remaining', result.remaining.toString())
  response.headers.set('X-RateLimit-Reset', result.reset.toString())

  return response
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Clears all rate limit entries (for testing).
 */
export function clearRateLimits(): void {
  const store = getRateLimitStore()
  store.clear()
}

/**
 * Gets the current size of the rate limit store (for monitoring).
 */
export function getRateLimitStoreSize(): number {
  const store = getRateLimitStore()
  return store.size()
}

/**
 * Destroys the rate limit store (for cleanup in tests).
 */
export function destroyRateLimitStore(): void {
  if (rateLimitStore) {
    rateLimitStore.destroy()
    rateLimitStore = null
  }
}
