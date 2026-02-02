# Security Implementation Guide

This document describes the security features implemented in the oppic.io application to protect against common web vulnerabilities.

## Overview

The security implementation addresses the following requirements:

- **Requirement 12.5**: Validate all input on endpoints to prevent SQL injection and XSS attacks
- **Requirement 12.6**: Implement CSRF tokens for state-changing operations

## Features Implemented

### 1. Input Validation and Sanitization

#### XSS Prevention

All user input is sanitized to prevent Cross-Site Scripting (XSS) attacks:

```typescript
import { sanitizeString, sanitizeObject } from '@/lib/security'

// Sanitize a single string
const safe = sanitizeString(userInput)

// Sanitize an entire object recursively
const safeData = sanitizeObject(requestBody)
```

The sanitization escapes HTML special characters:

- `&` → `&amp;`
- `<` → `&lt;`
- `>` → `&gt;`
- `"` → `&quot;`
- `'` → `&#x27;`
- `/` → `&#x2F;`

#### XSS Pattern Detection

The system detects and rejects inputs containing potential XSS patterns:

```typescript
import { containsXSSPattern } from '@/lib/security'

if (containsXSSPattern(input)) {
  // Reject the input
}
```

Detected patterns include:

- `<script>` tags
- `javascript:` protocol
- Event handlers (`onclick=`, `onload=`, etc.)
- `<iframe>`, `<object>`, `<embed>` tags
- `eval()` and `expression()` functions
- `vbscript:` protocol
- Data URIs with HTML content

#### SQL Injection Prevention

While Supabase uses parameterized queries by default, we provide an additional layer of defense:

```typescript
import { containsSQLInjectionPattern } from '@/lib/security'

if (containsSQLInjectionPattern(input)) {
  // Reject the input
}
```

Detected patterns include:

- SQL keywords (SELECT, INSERT, UPDATE, DELETE, DROP, etc.)
- SQL comments (`--`, `/*`)
- Statement terminators (`;`)
- Classic injection patterns (`' OR 1=1`, `' OR 'a'='a`)
- Extended and system stored procedures

### 2. Request Validation Middleware

A comprehensive validation system for API endpoints:

```typescript
import { validateRequestBody } from '@/lib/security'

const validation = validateRequestBody(body, [
  { field: 'email', type: 'email', required: true },
  { field: 'name', type: 'string', required: true, maxLength: 100, sanitize: true },
  { field: 'age', type: 'number', min: 18, max: 120 },
  { field: 'role', type: 'enum', enumValues: ['user', 'admin'] },
  { field: 'userId', type: 'uuid', required: true },
])

if (!validation.valid) {
  // Handle validation errors
  return createErrorResponse('VALIDATION_ERROR', 'Invalid input', 400)
}

// Use sanitized data
const { email, name, age, role, userId } = validation.sanitizedData
```

Supported validation types:

- `string`: String with optional length constraints and pattern matching
- `number`: Numeric value with optional min/max constraints
- `boolean`: Boolean value
- `email`: Valid email address format
- `uuid`: Valid UUID format
- `enum`: Value must be in a predefined list

### 3. CSRF Protection

#### Token Generation

CSRF tokens are generated for authenticated users:

```typescript
// GET /api/csrf-token
const response = await fetch('/api/csrf-token', {
  headers: {
    Authorization: `Bearer ${accessToken}`,
  },
})

const { csrfToken, expiresIn } = await response.json()
```

Tokens are valid for 1 hour by default.

#### Token Validation

All state-changing operations (POST, PUT, DELETE, PATCH) require a valid CSRF token:

```typescript
import { validateCSRFMiddleware } from '@/lib/security'

export async function POST(request: NextRequest) {
  // Validate CSRF token
  const csrfValidation = validateCSRFMiddleware(request)
  if (!csrfValidation.valid && csrfValidation.error) {
    return csrfValidation.error
  }

  // Continue with request processing
}
```

Clients must include the token in the `x-csrf-token` header:

```typescript
await fetch('/api/generate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-csrf-token': csrfToken,
  },
  body: JSON.stringify(data),
})
```

### 4. Authentication Middleware

Simplified authentication validation:

```typescript
import { validateAuthentication } from '@/lib/security'

export async function POST(request: NextRequest) {
  const { user, error } = await validateAuthentication()
  if (error) {
    return error
  }

  // User is authenticated, continue processing
}
```

### 5. Error Response Standardization

Consistent error responses across all endpoints:

```typescript
import { createErrorResponse } from '@/lib/security'

return createErrorResponse('INVALID_INPUT', 'The provided input is invalid', 400, {
  field: 'email',
  value: userEmail,
  constraint: 'Must be a valid email address',
  suggestion: 'Check your email format and try again',
})
```

## Implementation in API Routes

### Example: Protected POST Endpoint

```typescript
import { NextRequest, NextResponse } from 'next/server'
import {
  validateAuthentication,
  validateCSRFMiddleware,
  validateRequestBody,
  createErrorResponse,
} from '@/lib/security'

export async function POST(request: NextRequest) {
  try {
    // 1. Validate CSRF token
    const csrfValidation = validateCSRFMiddleware(request)
    if (!csrfValidation.valid && csrfValidation.error) {
      return csrfValidation.error
    }

    // 2. Validate authentication
    const { user, error: authError } = await validateAuthentication()
    if (authError) {
      return authError
    }

    // 3. Parse and validate request body
    const body = await request.json()
    const validation = validateRequestBody(body, [
      { field: 'name', type: 'string', required: true, maxLength: 100, sanitize: true },
      { field: 'email', type: 'email', required: true },
      { field: 'age', type: 'number', min: 18, max: 120 },
    ])

    if (!validation.valid) {
      return createErrorResponse('VALIDATION_ERROR', 'Request validation failed', 400, {
        suggestion: validation.errors?.map((e) => e.message).join(', '),
      })
    }

    // 4. Use sanitized data
    const { name, email, age } = validation.sanitizedData!

    // 5. Process request with validated and sanitized data
    // ... your business logic here

    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    console.error('Unexpected error:', error)
    return createErrorResponse('INTERNAL_ERROR', 'An unexpected error occurred', 500)
  }
}
```

## Updated Endpoints

The following endpoints have been updated with security middleware:

1. **POST /api/generate** - Generation creation with CSRF and input validation
2. **POST /api/credits/purchase** - Credit purchase with CSRF and input validation
3. **POST /api/uploads** - File upload with CSRF and input sanitization
4. **GET /api/csrf-token** - CSRF token generation endpoint (new)

## Security Best Practices

### For API Route Developers

1. **Always validate CSRF tokens** for state-changing operations (POST, PUT, DELETE, PATCH)
2. **Always validate authentication** before processing requests
3. **Always validate and sanitize input** using the validation middleware
4. **Use sanitized data** from `validation.sanitizedData` instead of raw input
5. **Use parameterized queries** (Supabase does this by default)
6. **Never trust user input** - validate everything
7. **Use consistent error responses** with `createErrorResponse()`

### For Frontend Developers

1. **Fetch CSRF token** before making state-changing requests
2. **Include CSRF token** in the `x-csrf-token` header
3. **Handle token expiration** - refresh token if requests fail with 403
4. **Validate input client-side** before sending to API (for better UX)
5. **Handle validation errors** gracefully and show helpful messages

## Testing Security Features

### Unit Tests

Test the security utilities:

```typescript
import {
  sanitizeString,
  containsXSSPattern,
  containsSQLInjectionPattern,
  validateInputSecurity,
  validateRequestBody,
} from '@/lib/security'

describe('Security Utilities', () => {
  test('sanitizeString escapes HTML characters', () => {
    const input = '<script>alert("XSS")</script>'
    const output = sanitizeString(input)
    expect(output).toBe('&lt;script&gt;alert(&quot;XSS&quot;)&lt;&#x2F;script&gt;')
  })

  test('containsXSSPattern detects script tags', () => {
    expect(containsXSSPattern('<script>alert(1)</script>')).toBe(true)
    expect(containsXSSPattern('javascript:void(0)')).toBe(true)
    expect(containsXSSPattern('Hello World')).toBe(false)
  })

  test('containsSQLInjectionPattern detects SQL injection', () => {
    expect(containsSQLInjectionPattern("' OR 1=1--")).toBe(true)
    expect(containsSQLInjectionPattern('SELECT * FROM users')).toBe(true)
    expect(containsSQLInjectionPattern('Hello World')).toBe(false)
  })

  test('validateRequestBody validates required fields', () => {
    const result = validateRequestBody({ name: 'John' }, [
      { field: 'name', type: 'string', required: true },
      { field: 'email', type: 'email', required: true },
    ])
    expect(result.valid).toBe(false)
    expect(result.errors).toHaveLength(1)
    expect(result.errors![0].field).toBe('email')
  })
})
```

### Integration Tests

Test API endpoints with security middleware:

```typescript
describe('POST /api/generate', () => {
  test('rejects request without CSRF token', async () => {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${validToken}`,
      },
      body: JSON.stringify({ uploadId: 'test', modelId: 'test', poseId: 'test' }),
    })

    expect(response.status).toBe(403)
    const data = await response.json()
    expect(data.error.code).toBe('CSRF_TOKEN_INVALID')
  })

  test('rejects request with XSS pattern', async () => {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${validToken}`,
        'x-csrf-token': csrfToken,
      },
      body: JSON.stringify({
        uploadId: '<script>alert(1)</script>',
        modelId: 'test',
        poseId: 'test',
      }),
    })

    expect(response.status).toBe(400)
    const data = await response.json()
    expect(data.error.code).toBe('VALIDATION_ERROR')
  })
})
```

## Monitoring and Logging

All security-related errors are logged for monitoring:

- Failed CSRF token validations
- Detected XSS patterns
- Detected SQL injection patterns
- Authentication failures
- Validation errors

These logs can be monitored in your logging system (e.g., Sentry) to detect potential attacks.

## Future Enhancements

Potential security improvements for future phases:

1. **Rate Limiting**: Implement per-user and per-IP rate limiting
2. **Content Security Policy (CSP)**: Add CSP headers to prevent XSS
3. **Subresource Integrity (SRI)**: Verify integrity of external resources
4. **Security Headers**: Add additional security headers (X-Frame-Options, etc.)
5. **Input Length Limits**: Enforce maximum input lengths at the middleware level
6. **File Upload Scanning**: Scan uploaded files for malware
7. **API Key Rotation**: Implement automatic rotation of API keys
8. **Audit Logging**: Log all security-sensitive operations

## References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- [OWASP SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
