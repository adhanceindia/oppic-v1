/**
 * Unit tests for rate limiting functionality.
 *
 * Requirements: 11.6
 * - Test rate limiting of 100 requests per minute per user
 * - Test 429 Too Many Requests response
 * - Test retry-after header
 */

import { describe, test, expect, beforeEach, afterEach } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'
import {
  checkRateLimit,
  rateLimitMiddleware,
  clearRateLimits,
  destroyRateLimitStore,
  addRateLimitHeaders,
  type RateLimitConfig,
} from '@/lib/rate-limiter'

describe('Rate Limiter', () => {
  beforeEach(() => {
    // Clear rate limits before each test
    clearRateLimits()
  })

  afterEach(() => {
    // Clean up after tests
    destroyRateLimitStore()
  })

  describe('checkRateLimit', () => {
    test('allows requests within limit', () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const userId = 'user-123'

      // Make 50 requests (within 100 limit)
      for (let i = 0; i < 50; i++) {
        const result = checkRateLimit(request, userId)
        expect(result.success).toBe(true)
        expect(result.limit).toBe(100)
        expect(result.remaining).toBe(100 - i - 1)
      }
    })

    test('blocks requests exceeding limit', () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const userId = 'user-123'

      // Make 100 requests (at limit)
      for (let i = 0; i < 100; i++) {
        const result = checkRateLimit(request, userId)
        expect(result.success).toBe(true)
      }

      // 101st request should be blocked
      const result = checkRateLimit(request, userId)
      expect(result.success).toBe(false)
      expect(result.remaining).toBe(0)
      expect(result.retryAfter).toBeGreaterThan(0)
    })

    test('isolates rate limits per user', () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const user1 = 'user-1'
      const user2 = 'user-2'

      // User 1 makes 100 requests
      for (let i = 0; i < 100; i++) {
        const result = checkRateLimit(request, user1)
        expect(result.success).toBe(true)
      }

      // User 1's 101st request should be blocked
      const result1 = checkRateLimit(request, user1)
      expect(result1.success).toBe(false)

      // User 2 should still be able to make requests
      const result2 = checkRateLimit(request, user2)
      expect(result2.success).toBe(true)
      expect(result2.remaining).toBe(99)
    })

    test('uses IP address when no user ID provided', () => {
      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'x-forwarded-for': '192.168.1.1',
        },
      })

      // Make requests without user ID
      for (let i = 0; i < 50; i++) {
        const result = checkRateLimit(request)
        expect(result.success).toBe(true)
      }

      // Different IP should have separate limit
      const request2 = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'x-forwarded-for': '192.168.1.2',
        },
      })

      const result = checkRateLimit(request2)
      expect(result.success).toBe(true)
      expect(result.remaining).toBe(99)
    })

    test('respects custom rate limit configuration', () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const userId = 'user-123'
      const config: RateLimitConfig = {
        maxRequests: 10,
        windowMs: 60000,
      }

      // Make 10 requests (at custom limit)
      for (let i = 0; i < 10; i++) {
        const result = checkRateLimit(request, userId, config)
        expect(result.success).toBe(true)
        expect(result.limit).toBe(10)
      }

      // 11th request should be blocked
      const result = checkRateLimit(request, userId, config)
      expect(result.success).toBe(false)
      expect(result.limit).toBe(10)
    })

    test('resets after time window expires', async () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const userId = 'user-123'
      const config: RateLimitConfig = {
        maxRequests: 5,
        windowMs: 100, // 100ms window for testing
      }

      // Make 5 requests (at limit)
      for (let i = 0; i < 5; i++) {
        const result = checkRateLimit(request, userId, config)
        expect(result.success).toBe(true)
      }

      // 6th request should be blocked
      const blockedResult = checkRateLimit(request, userId, config)
      expect(blockedResult.success).toBe(false)

      // Wait for window to expire
      await new Promise((resolve) => setTimeout(resolve, 150))

      // Should be able to make requests again
      const resetResult = checkRateLimit(request, userId, config)
      expect(resetResult.success).toBe(true)
      expect(resetResult.remaining).toBe(4)
    })

    test('skip function bypasses rate limiting', () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const userId = 'user-123'
      const config: RateLimitConfig = {
        maxRequests: 5,
        skip: () => true, // Always skip
      }

      // Make 100 requests (should all succeed)
      for (let i = 0; i < 100; i++) {
        const result = checkRateLimit(request, userId, config)
        expect(result.success).toBe(true)
        expect(result.remaining).toBe(5) // Remaining stays at max
      }
    })
  })

  describe('rateLimitMiddleware', () => {
    test('returns null when within limit', () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const userId = 'user-123'

      const response = rateLimitMiddleware(request, userId)
      expect(response).toBeNull()
    })

    test('returns 429 response when limit exceeded', () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const userId = 'user-123'

      // Exhaust rate limit
      for (let i = 0; i < 100; i++) {
        rateLimitMiddleware(request, userId)
      }

      // Next request should return 429
      const response = rateLimitMiddleware(request, userId)
      expect(response).not.toBeNull()
      expect(response?.status).toBe(429)
    })

    test('includes rate limit headers in 429 response', async () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const userId = 'user-123'

      // Exhaust rate limit
      for (let i = 0; i < 100; i++) {
        rateLimitMiddleware(request, userId)
      }

      // Get 429 response
      const response = rateLimitMiddleware(request, userId)
      expect(response).not.toBeNull()

      // Check headers
      expect(response?.headers.get('X-RateLimit-Limit')).toBe('100')
      expect(response?.headers.get('X-RateLimit-Remaining')).toBe('0')
      expect(response?.headers.get('Retry-After')).toBeTruthy()
      expect(response?.headers.get('X-RateLimit-Reset')).toBeTruthy()
    })

    test('includes error details in 429 response body', async () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const userId = 'user-123'

      // Exhaust rate limit
      for (let i = 0; i < 100; i++) {
        rateLimitMiddleware(request, userId)
      }

      // Get 429 response
      const response = rateLimitMiddleware(request, userId)
      expect(response).not.toBeNull()

      const body = await response?.json()
      expect(body.error.code).toBe('RATE_LIMIT_EXCEEDED')
      expect(body.error.message).toBeTruthy()
      expect(body.error.details.limit).toBe(100)
      expect(body.error.details.remaining).toBe(0)
      expect(body.error.details.retryAfter).toBeGreaterThan(0)
    })
  })

  describe('addRateLimitHeaders', () => {
    test('adds rate limit headers to response', () => {
      const response = NextResponse.json({ success: true })

      const result = {
        success: true,
        limit: 100,
        remaining: 50,
        reset: Date.now() + 60000,
      }

      const updatedResponse = addRateLimitHeaders(response, result)

      expect(updatedResponse.headers.get('X-RateLimit-Limit')).toBe('100')
      expect(updatedResponse.headers.get('X-RateLimit-Remaining')).toBe('50')
      expect(updatedResponse.headers.get('X-RateLimit-Reset')).toBeTruthy()
    })
  })

  describe('Edge Cases', () => {
    test('handles concurrent requests correctly', () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const userId = 'user-123'

      // Simulate concurrent requests
      const results = []
      for (let i = 0; i < 105; i++) {
        results.push(checkRateLimit(request, userId))
      }

      // First 100 should succeed
      const successful = results.filter((r) => r.success)
      expect(successful.length).toBe(100)

      // Last 5 should fail
      const failed = results.filter((r) => !r.success)
      expect(failed.length).toBe(5)
    })

    test('handles missing IP address gracefully', () => {
      const request = new NextRequest('http://localhost:3000/api/test')

      // Should use 'unknown' as fallback
      const result = checkRateLimit(request)
      expect(result.success).toBe(true)
    })

    test('handles multiple IP addresses in x-forwarded-for', () => {
      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'x-forwarded-for': '192.168.1.1, 10.0.0.1, 172.16.0.1',
        },
      })

      // Should use first IP
      const result = checkRateLimit(request)
      expect(result.success).toBe(true)

      // Make 100 requests
      for (let i = 0; i < 99; i++) {
        checkRateLimit(request)
      }

      // Same IP chain should be rate limited
      const blockedResult = checkRateLimit(request)
      expect(blockedResult.success).toBe(false)
    })
  })

  describe('Requirement 11.6: Rate Limiting', () => {
    test('implements 100 requests per minute per user', () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const userId = 'user-123'

      // Verify default limit is 100
      const result = checkRateLimit(request, userId)
      expect(result.limit).toBe(100)

      // Verify 100 requests succeed
      for (let i = 0; i < 99; i++) {
        const r = checkRateLimit(request, userId)
        expect(r.success).toBe(true)
      }

      // Verify 101st request fails
      const failResult = checkRateLimit(request, userId)
      expect(failResult.success).toBe(false)
    })

    test('returns 429 Too Many Requests when limit exceeded', () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const userId = 'user-123'

      // Exhaust limit
      for (let i = 0; i < 100; i++) {
        rateLimitMiddleware(request, userId)
      }

      // Verify 429 status
      const response = rateLimitMiddleware(request, userId)
      expect(response?.status).toBe(429)
    })

    test('includes retry-after header in 429 response', () => {
      const request = new NextRequest('http://localhost:3000/api/test')
      const userId = 'user-123'

      // Exhaust limit
      for (let i = 0; i < 100; i++) {
        rateLimitMiddleware(request, userId)
      }

      // Verify retry-after header
      const response = rateLimitMiddleware(request, userId)
      const retryAfter = response?.headers.get('Retry-After')
      expect(retryAfter).toBeTruthy()
      expect(parseInt(retryAfter!)).toBeGreaterThan(0)
      expect(parseInt(retryAfter!)).toBeLessThanOrEqual(60)
    })
  })
})
