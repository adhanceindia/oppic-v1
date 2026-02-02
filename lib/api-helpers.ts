/**
 * Helper functions for API routes with security and rate limiting.
 *
 * This module provides convenient wrappers for common API route patterns
 * including authentication, rate limiting, and error handling.
 */

import { NextRequest, NextResponse } from 'next/server'
import { validateAuthentication, createErrorResponse } from '@/lib/security'
import {
  rateLimitMiddleware,
  checkRateLimit,
  addRateLimitHeaders,
  type RateLimitConfig,
} from '@/lib/rate-limiter'

// ============================================================================
// API Route Handler Types
// ============================================================================

export interface AuthenticatedRequest {
  request: NextRequest
  user: any
}

export type AuthenticatedHandler = (
  context: AuthenticatedRequest
) => Promise<NextResponse> | NextResponse

export type PublicHandler = (request: NextRequest) => Promise<NextResponse> | NextResponse

// ============================================================================
// Authenticated API Route Wrapper
// ============================================================================

/**
 * Wraps an API route handler with authentication and rate limiting.
 *
 * This is the recommended way to create protected API routes.
 * It automatically handles:
 * - Authentication validation
 * - Rate limiting (100 requests/minute per user)
 * - Rate limit headers in responses
 * - Error handling
 *
 * @param handler - The route handler function
 * @param rateLimitConfig - Optional rate limit configuration
 * @returns Wrapped handler with authentication and rate limiting
 *
 * @example
 * ```typescript
 * export const POST = withAuth(async ({ request, user }) => {
 *   // Your handler code here
 *   return NextResponse.json({ success: true })
 * })
 * ```
 */
export function withAuth(
  handler: AuthenticatedHandler,
  rateLimitConfig?: RateLimitConfig
): (request: NextRequest) => Promise<NextResponse> {
  return async (request: NextRequest) => {
    try {
      // 1. Validate authentication
      const { user, error: authError } = await validateAuthentication()
      if (authError) {
        return authError
      }

      // 2. Check rate limit
      const rateLimitResponse = rateLimitMiddleware(request, user.id, rateLimitConfig)
      if (rateLimitResponse) {
        return rateLimitResponse
      }

      // 3. Get rate limit info for headers
      const rateLimitResult = checkRateLimit(request, user.id, rateLimitConfig)

      // 4. Execute handler
      const response = await handler({ request, user })

      // 5. Add rate limit headers to response
      return addRateLimitHeaders(response, rateLimitResult)
    } catch (error) {
      console.error('API route error:', error)
      return createErrorResponse('INTERNAL_ERROR', 'An unexpected error occurred', 500)
    }
  }
}

// ============================================================================
// Public API Route Wrapper (with rate limiting)
// ============================================================================

/**
 * Wraps a public API route handler with rate limiting.
 *
 * This is for public endpoints that don't require authentication
 * but still need rate limiting (e.g., login, signup).
 *
 * @param handler - The route handler function
 * @param rateLimitConfig - Optional rate limit configuration
 * @returns Wrapped handler with rate limiting
 *
 * @example
 * ```typescript
 * export const POST = withRateLimit(async (request) => {
 *   // Your handler code here
 *   return NextResponse.json({ success: true })
 * })
 * ```
 */
export function withRateLimit(
  handler: PublicHandler,
  rateLimitConfig?: RateLimitConfig
): (request: NextRequest) => Promise<NextResponse> {
  return async (request: NextRequest) => {
    try {
      // 1. Check rate limit (using IP address since no user)
      const rateLimitResponse = rateLimitMiddleware(request, undefined, rateLimitConfig)
      if (rateLimitResponse) {
        return rateLimitResponse
      }

      // 2. Get rate limit info for headers
      const rateLimitResult = checkRateLimit(request, undefined, rateLimitConfig)

      // 3. Execute handler
      const response = await handler(request)

      // 4. Add rate limit headers to response
      return addRateLimitHeaders(response, rateLimitResult)
    } catch (error) {
      console.error('API route error:', error)
      return createErrorResponse('INTERNAL_ERROR', 'An unexpected error occurred', 500)
    }
  }
}

// ============================================================================
// Custom Rate Limit Configurations
// ============================================================================

/**
 * Stricter rate limit for authentication endpoints (30 requests/minute).
 * Helps prevent brute force attacks.
 */
export const AUTH_RATE_LIMIT: RateLimitConfig = {
  maxRequests: 30,
  windowMs: 60000, // 1 minute
}

/**
 * More lenient rate limit for read-only endpoints (200 requests/minute).
 */
export const READ_RATE_LIMIT: RateLimitConfig = {
  maxRequests: 200,
  windowMs: 60000, // 1 minute
}

/**
 * Stricter rate limit for expensive operations like generation (10 requests/minute).
 */
export const GENERATION_RATE_LIMIT: RateLimitConfig = {
  maxRequests: 10,
  windowMs: 60000, // 1 minute
}
