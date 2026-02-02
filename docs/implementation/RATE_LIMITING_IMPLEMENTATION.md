# Rate Limiting Implementation

This document describes the rate limiting implementation for the oppic.io application.

## Overview

The rate limiting system protects the API from abuse by limiting the number of requests a user or IP address can make within a time window.

**Requirements Addressed:**

- **Requirement 11.6**: Implement rate limiting of 100 requests per minute per user
- Return 429 Too Many Requests with retry-after header
- Use in-memory tracking for MVP (Redis can be added later)

## Features

### 1. In-Memory Rate Limiting (MVP)

The MVP uses an in-memory store for rate limit tracking. This is suitable for single-instance deployments and development.

**Key Features:**

- 100 requests per minute per user (default)
- Automatic cleanup of expired entries
- Per-user and per-IP tracking
- Configurable limits and time windows

**Future Enhancement:**
For production deployments with multiple instances, the in-memory store should be replaced with Redis for distributed rate limiting.

### 2. Rate Limit Configuration

Default configuration:

- **Max Requests**: 100 per minute
- **Time Window**: 60 seconds
- **Key Strategy**: User ID (authenticated) or IP address (unauthenticated)

Custom configurations available:

- `AUTH_RATE_LIMIT`: 30 requests/minute (for login/signup)
- `READ_RATE_LIMIT`: 200 requests/minute (for read-only endpoints)
- `GENERATION_RATE_LIMIT`: 10 requests/minute (for expensive operations)

### 3. Response Headers

All responses include rate limit headers:

- `X-RateLimit-Limit`: Maximum requests allowed in the time window
- `X-RateLimit-Remaining`: Number of requests remaining
- `X-RateLimit-Reset`: Unix timestamp when the limit resets
- `Retry-After`: Seconds to wait before retrying (only on 429 responses)

### 4. Error Response Format

When rate limit is exceeded, the API returns a 429 status with:

```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Please try again later.",
    "details": {
      "limit": 100,
      "remaining": 0,
      "reset": "2024-01-15T10:30:00.000Z",
      "retryAfter": 45,
      "suggestion": "You can make 100 requests per minute. Please wait 45 seconds before trying again."
    }
  }
}
```

## Usage

### Method 1: Using API Helper Wrappers (Recommended)

The easiest way to add rate limiting is using the `withAuth` or `withRateLimit` wrappers:

#### For Authenticated Endpoints

```typescript
import { withAuth } from '@/lib/api-helpers'

// Automatically includes authentication + rate limiting
export const POST = withAuth(async ({ request, user }) => {
  // Your handler code here
  const body = await request.json()

  // Process request...

  return NextResponse.json({ success: true })
})
```

#### For Public Endpoints

```typescript
import { withRateLimit } from '@/lib/api-helpers'

// Rate limiting without authentication
export const POST = withRateLimit(async (request) => {
  // Your handler code here
  const body = await request.json()

  // Process request...

  return NextResponse.json({ success: true })
})
```

#### With Custom Rate Limits

```typescript
import { withAuth, GENERATION_RATE_LIMIT } from '@/lib/api-helpers'

// Use stricter rate limit for expensive operations
export const POST = withAuth(
  async ({ request, user }) => {
    // Your handler code here
    return NextResponse.json({ success: true })
  },
  GENERATION_RATE_LIMIT // 10 requests/minute
)
```

### Method 2: Manual Rate Limiting

For more control, use the rate limiting functions directly:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { rateLimitMiddleware, checkRateLimit, addRateLimitHeaders } from '@/lib/rate-limiter'
import { validateAuthentication } from '@/lib/security'

export async function POST(request: NextRequest) {
  // 1. Authenticate user
  const { user, error: authError } = await validateAuthentication()
  if (authError) {
    return authError
  }

  // 2. Check rate limit
  const rateLimitResponse = rateLimitMiddleware(request, user.id)
  if (rateLimitResponse) {
    return rateLimitResponse // Returns 429 if limit exceeded
  }

  // 3. Get rate limit info for headers
  const rateLimitResult = checkRateLimit(request, user.id)

  // 4. Process request
  // ... your handler code ...

  // 5. Add rate limit headers to response
  const response = NextResponse.json({ success: true })
  return addRateLimitHeaders(response, rateLimitResult)
}
```

### Method 3: Custom Rate Limit Configuration

```typescript
import { rateLimitMiddleware, type RateLimitConfig } from '@/lib/rate-limiter'

const customConfig: RateLimitConfig = {
  maxRequests: 50,
  windowMs: 60000, // 1 minute
  keyGenerator: (request, userId) => {
    // Custom key generation logic
    return userId ? `user:${userId}` : `ip:${request.ip}`
  },
  skip: (request) => {
    // Skip rate limiting for certain conditions
    return request.headers.get('x-admin-key') === process.env.ADMIN_KEY
  },
}

export async function POST(request: NextRequest) {
  const rateLimitResponse = rateLimitMiddleware(request, userId, customConfig)
  if (rateLimitResponse) {
    return rateLimitResponse
  }

  // ... rest of handler
}
```

## Examples

### Example 1: Protected Generation Endpoint

```typescript
// app/api/generate/route.ts
import { withAuth, GENERATION_RATE_LIMIT } from '@/lib/api-helpers'
import { validateRequestBody, createErrorResponse } from '@/lib/security'

export const POST = withAuth(
  async ({ request, user }) => {
    // Validate input
    const body = await request.json()
    const validation = validateRequestBody(body, [
      { field: 'uploadId', type: 'uuid', required: true },
      { field: 'modelId', type: 'string', required: true },
    ])

    if (!validation.valid) {
      return createErrorResponse('VALIDATION_ERROR', 'Invalid input', 400)
    }

    // Process generation...

    return NextResponse.json({ jobId: 'gen-123', status: 'queued' })
  },
  GENERATION_RATE_LIMIT // 10 requests/minute for expensive operations
)
```

### Example 2: Public Login Endpoint

```typescript
// app/api/auth/login/route.ts
import { withRateLimit, AUTH_RATE_LIMIT } from '@/lib/api-helpers'

export const POST = withRateLimit(
  async (request) => {
    const body = await request.json()

    // Authenticate user...

    return NextResponse.json({ user, session })
  },
  AUTH_RATE_LIMIT // 30 requests/minute to prevent brute force
)
```

### Example 3: Read-Only Endpoint

```typescript
// app/api/models/route.ts
import { withRateLimit, READ_RATE_LIMIT } from '@/lib/api-helpers'

export const GET = withRateLimit(
  async (request) => {
    // Fetch models...

    return NextResponse.json({ models })
  },
  READ_RATE_LIMIT // 200 requests/minute for read operations
)
```

## Testing

### Unit Tests

The rate limiter includes comprehensive unit tests:

```bash
npm test -- tests/lib/rate-limiter.test.ts
```

Tests cover:

- ✅ Allows requests within limit
- ✅ Blocks requests exceeding limit
- ✅ Isolates rate limits per user
- ✅ Uses IP address when no user ID provided
- ✅ Respects custom rate limit configuration
- ✅ Resets after time window expires
- ✅ Returns 429 with proper headers
- ✅ Includes retry-after header

### Integration Testing

Test rate limiting in your API routes:

```typescript
describe('POST /api/generate', () => {
  test('enforces rate limit', async () => {
    const token = await getAuthToken()

    // Make 10 requests (within limit)
    for (let i = 0; i < 10; i++) {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ uploadId: 'test', modelId: 'test', poseId: 'test' }),
      })
      expect(response.status).toBe(201)
    }

    // 11th request should be rate limited
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ uploadId: 'test', modelId: 'test', poseId: 'test' }),
    })

    expect(response.status).toBe(429)
    expect(response.headers.get('Retry-After')).toBeTruthy()
  })
})
```

### Manual Testing

Test rate limiting with curl:

```bash
# Make multiple requests
for i in {1..105}; do
  curl -X POST http://localhost:3000/api/generate \
    -H "Authorization: Bearer YOUR_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"uploadId":"test","modelId":"test","poseId":"test"}' \
    -i
done

# Check for 429 responses after 100 requests
```

## Monitoring

### Rate Limit Metrics

Monitor rate limiting effectiveness:

```typescript
import { getRateLimitStoreSize } from '@/lib/rate-limiter'

// Get current number of tracked keys
const storeSize = getRateLimitStoreSize()
console.log(`Rate limit store size: ${storeSize}`)
```

### Logging

Rate limit violations are automatically logged:

```typescript
// In your monitoring/logging system
if (response.status === 429) {
  console.warn('Rate limit exceeded', {
    userId: user?.id,
    ip: request.ip,
    path: request.url,
    limit: response.headers.get('X-RateLimit-Limit'),
    retryAfter: response.headers.get('Retry-After'),
  })
}
```

## Client-Side Handling

### React Hook for Rate Limit Handling

```typescript
import { useState, useCallback } from 'react'

interface RateLimitInfo {
  limit: number
  remaining: number
  reset: number
  retryAfter?: number
}

export function useRateLimitedFetch() {
  const [rateLimitInfo, setRateLimitInfo] = useState<RateLimitInfo | null>(null)

  const fetchWithRateLimit = useCallback(async (url: string, options?: RequestInit) => {
    const response = await fetch(url, options)

    // Extract rate limit headers
    const limit = parseInt(response.headers.get('X-RateLimit-Limit') || '0')
    const remaining = parseInt(response.headers.get('X-RateLimit-Remaining') || '0')
    const reset = parseInt(response.headers.get('X-RateLimit-Reset') || '0')

    setRateLimitInfo({ limit, remaining, reset })

    if (response.status === 429) {
      const retryAfter = parseInt(response.headers.get('Retry-After') || '60')
      setRateLimitInfo((prev) => ({ ...prev!, retryAfter }))

      const data = await response.json()
      throw new Error(data.error.message)
    }

    return response
  }, [])

  return { fetchWithRateLimit, rateLimitInfo }
}
```

### Usage in Components

```typescript
function GenerateButton() {
  const { fetchWithRateLimit, rateLimitInfo } = useRateLimitedFetch()
  const [error, setError] = useState<string | null>(null)

  const handleGenerate = async () => {
    try {
      const response = await fetchWithRateLimit('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uploadId, modelId, poseId })
      })

      const data = await response.json()
      // Handle success...
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <div>
      <button onClick={handleGenerate}>Generate</button>

      {rateLimitInfo && (
        <p>Requests remaining: {rateLimitInfo.remaining}/{rateLimitInfo.limit}</p>
      )}

      {error && (
        <p className="error">
          {error}
          {rateLimitInfo?.retryAfter && (
            <span> Please wait {rateLimitInfo.retryAfter} seconds.</span>
          )}
        </p>
      )}
    </div>
  )
}
```

## Migration to Redis (Future)

For production deployments with multiple instances, replace the in-memory store with Redis:

```typescript
// lib/rate-limiter-redis.ts
import Redis from 'ioredis'

const redis = new Redis(process.env.REDIS_URL)

export async function checkRateLimitRedis(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  const now = Date.now()
  const windowStart = now - windowMs

  // Use Redis sorted set for sliding window
  const pipeline = redis.pipeline()

  // Remove old entries
  pipeline.zremrangebyscore(key, 0, windowStart)

  // Add current request
  pipeline.zadd(key, now, `${now}`)

  // Count requests in window
  pipeline.zcard(key)

  // Set expiration
  pipeline.expire(key, Math.ceil(windowMs / 1000))

  const results = await pipeline.exec()
  const count = results[2][1] as number

  return {
    success: count <= maxRequests,
    limit: maxRequests,
    remaining: Math.max(0, maxRequests - count),
    reset: now + windowMs,
    retryAfter: count > maxRequests ? Math.ceil(windowMs / 1000) : undefined,
  }
}
```

## Best Practices

1. **Use appropriate rate limits** for different endpoint types:
   - Authentication: 30 requests/minute (prevent brute force)
   - Read operations: 200 requests/minute (generous for browsing)
   - Write operations: 100 requests/minute (default)
   - Expensive operations: 10 requests/minute (generation, processing)

2. **Always include rate limit headers** in responses so clients can track their usage

3. **Provide helpful error messages** with retry-after information

4. **Monitor rate limit violations** to detect potential abuse or legitimate high-traffic patterns

5. **Consider user experience** - don't make limits too restrictive for normal usage

6. **Plan for scaling** - migrate to Redis when deploying multiple instances

## Troubleshooting

### Issue: Rate limits not working

**Solution**: Ensure the rate limiter is properly initialized and middleware is applied to routes.

### Issue: Rate limits too strict

**Solution**: Adjust the configuration for specific endpoints:

```typescript
const customConfig: RateLimitConfig = {
  maxRequests: 200, // Increase limit
  windowMs: 60000,
}
```

### Issue: Memory usage growing

**Solution**: The in-memory store automatically cleans up expired entries every minute. For high-traffic applications, consider migrating to Redis.

### Issue: Rate limits not per-user

**Solution**: Ensure you're passing the user ID to the rate limiter:

```typescript
const rateLimitResponse = rateLimitMiddleware(request, user.id) // Pass user.id
```

## References

- [OWASP Rate Limiting](https://cheatsheetseries.owasp.org/cheatsheets/Denial_of_Service_Cheat_Sheet.html)
- [RFC 6585 - Additional HTTP Status Codes](https://tools.ietf.org/html/rfc6585)
- [Rate Limiting Best Practices](https://cloud.google.com/architecture/rate-limiting-strategies-techniques)
