# Sentry Error Monitoring Setup

This document describes the Sentry error monitoring setup for oppic.io MVP.

## Overview

Sentry is configured to monitor errors across the entire application stack:
- **Client-side errors**: Browser JavaScript errors, React errors
- **Server-side errors**: Next.js API route errors, server component errors
- **Edge runtime errors**: Middleware and edge function errors

## Configuration Files

### Core Configuration Files

1. **`sentry.server.config.ts`** - Server-side Sentry configuration
2. **`sentry.edge.config.ts`** - Edge runtime Sentry configuration
3. **`instrumentation-client.ts`** - Client-side Sentry configuration
4. **`instrumentation.ts`** - Instrumentation entry point
5. **`next.config.mjs`** - Next.js configuration with Sentry plugin
6. **`lib/sentry.ts`** - Utility functions for error logging

### Environment Variables

Add these to your `.env.local` file:

```bash
# Sentry DSN (Data Source Name)
NEXT_PUBLIC_SENTRY_DSN=https://a947082744fd232011bce7685a55bdc9@o4510812112093184.ingest.us.sentry.io/4510812113076224

# Sentry Auth Token (for uploading source maps)
# Get this from: https://sentry.io/settings/account/api/auth-tokens/
SENTRY_AUTH_TOKEN=your_auth_token_here

# Optional: Enable Sentry in development
NEXT_PUBLIC_SENTRY_ENABLE_DEV=false
SENTRY_ENABLE_DEV=false
```

**Important**: Never commit `SENTRY_AUTH_TOKEN` to version control!

## Features

### 1. Error Grouping

Errors are automatically grouped by:
- Error type and message
- Stack trace similarity
- Custom fingerprinting

### 2. Environment Detection

- **Development**: Errors are not sent by default (unless `SENTRY_ENABLE_DEV=true`)
- **Production**: All errors are captured with appropriate sampling

### 3. Sampling Rates

**Production:**
- Traces: 10% sampling (reduces costs)
- Session Replays: 1% sampling
- Error Replays: 100% sampling

**Development:**
- Traces: 100% sampling
- Session Replays: 10% sampling
- Error Replays: 100% sampling

### 4. Privacy Protection

- **PII (Personally Identifiable Information)**: Only sent in development
- **Session Replays**: All text and media are masked
- **User Context**: Only user ID is sent (no email in production)

### 5. Ignored Errors

The following errors are automatically ignored:
- Browser extension errors
- Network errors (expected failures)
- Cancelled requests
- ResizeObserver errors (harmless)

### 6. Performance Monitoring

- Automatic transaction tracking for API routes
- Custom transaction support via `startTransaction()`
- Vercel Cron Monitor integration

### 7. Session Replay

- Captures video-like reproductions of user sessions when errors occur
- All sensitive data is masked
- Only enabled on errors in production (1% of normal sessions)

## Usage

### Basic Error Logging

```typescript
import { logError, ErrorCategory, ErrorSeverity } from '@/lib/sentry'

try {
  // Your code here
} catch (error) {
  logError(error as Error, {
    category: ErrorCategory.Database,
    severity: ErrorSeverity.Error,
    userId: user.id,
    extra: {
      query: 'SELECT * FROM users',
    },
  })
}
```

### API Error Logging

```typescript
import { logAPIError } from '@/lib/sentry'

try {
  const response = await fetch('/api/generate')
  if (!response.ok) {
    throw new Error('Generation failed')
  }
} catch (error) {
  logAPIError(
    error as Error,
    '/api/generate',
    'POST',
    500,
    userId
  )
}
```

### Validation Error Logging

```typescript
import { logValidationError } from '@/lib/sentry'

if (!email.includes('@')) {
  logValidationError(
    'Invalid email format',
    'email',
    email
  )
}
```

### Database Error Logging

```typescript
import { logDatabaseError } from '@/lib/sentry'

try {
  await supabase.from('users').insert(data)
} catch (error) {
  logDatabaseError(
    error as Error,
    'INSERT INTO users',
    data
  )
}
```

### Payment Error Logging

```typescript
import { logPaymentError } from '@/lib/sentry'

try {
  await stripe.paymentIntents.create(params)
} catch (error) {
  logPaymentError(
    error as Error,
    userId,
    amount,
    'card'
  )
}
```

### Generation Error Logging

```typescript
import { logGenerationError } from '@/lib/sentry'

try {
  await generateImage(params)
} catch (error) {
  logGenerationError(
    error as Error,
    userId,
    generationId,
    modelId
  )
}
```

### User Context

Set user context after authentication:

```typescript
import { setUserContext, clearUserContext } from '@/lib/sentry'

// After login
setUserContext(user.id, user.email)

// After logout
clearUserContext()
```

### Breadcrumbs

Add breadcrumbs to track user actions:

```typescript
import { addBreadcrumb } from '@/lib/sentry'

addBreadcrumb(
  'User uploaded image',
  'upload',
  {
    fileSize: file.size,
    fileType: file.type,
  }
)
```

### Async Function Wrapping

Automatically log errors in async functions:

```typescript
import { withErrorHandling, ErrorCategory } from '@/lib/sentry'

const generateImage = withErrorHandling(
  async (params) => {
    // Your async code here
  },
  {
    category: ErrorCategory.ImageGeneration,
    severity: ErrorSeverity.Error,
  }
)
```

### Performance Monitoring

Track custom transactions:

```typescript
import { startTransaction } from '@/lib/sentry'

const transaction = startTransaction('image-generation', 'ai.generate')

try {
  // Your code here
  transaction.setStatus('ok')
} catch (error) {
  transaction.setStatus('internal_error')
  throw error
} finally {
  transaction.finish()
}
```

## Error Categories

Use these categories for better error grouping:

- `ErrorCategory.Authentication` - Login, signup, session errors
- `ErrorCategory.Authorization` - Permission denied errors
- `ErrorCategory.Validation` - Input validation errors
- `ErrorCategory.Database` - Database query errors
- `ErrorCategory.ExternalAPI` - Third-party API errors
- `ErrorCategory.FileUpload` - File upload errors
- `ErrorCategory.ImageGeneration` - AI generation errors
- `ErrorCategory.Payment` - Stripe payment errors
- `ErrorCategory.RateLimit` - Rate limiting errors
- `ErrorCategory.Unknown` - Uncategorized errors

## Error Severity Levels

- `ErrorSeverity.Fatal` - Critical errors that crash the application
- `ErrorSeverity.Error` - Errors that prevent functionality
- `ErrorSeverity.Warning` - Non-critical issues
- `ErrorSeverity.Info` - Informational messages
- `ErrorSeverity.Debug` - Debug information

## Source Maps

Source maps are automatically uploaded to Sentry during build:

```bash
npm run build
```

This allows Sentry to show the original TypeScript code in stack traces instead of minified JavaScript.

### CI/CD Configuration

Add the `SENTRY_AUTH_TOKEN` to your CI/CD environment variables:

**Vercel:**
1. Go to Project Settings → Environment Variables
2. Add `SENTRY_AUTH_TOKEN` with your token
3. Select "Production", "Preview", and "Development"

**GitHub Actions:**
```yaml
- name: Build
  env:
    SENTRY_AUTH_TOKEN: ${{ secrets.SENTRY_AUTH_TOKEN }}
  run: npm run build
```

## Alerts

Configure alerts in Sentry dashboard:

1. Go to **Alerts** → **Create Alert**
2. Recommended alerts:
   - Error rate > 5% for 5 minutes
   - New issue in production
   - Regression (issue marked as resolved reappears)
   - High-priority issues

## Dashboard

Access your Sentry dashboard:
- **Organization**: oppic
- **Project**: oppic
- **URL**: https://oppic.sentry.io/

## Testing

### Test Error Logging

Visit the test page created by the wizard:
```
http://localhost:3000/sentry-example-page
```

This page has buttons to test:
- Client-side errors
- Server-side errors
- API route errors

### Manual Testing

```typescript
import * as Sentry from '@sentry/nextjs'

// Test error capture
Sentry.captureException(new Error('Test error'))

// Test message capture
Sentry.captureMessage('Test message', 'info')
```

## Best Practices

1. **Always provide context**: Include userId, endpoint, category, etc.
2. **Use appropriate severity levels**: Don't mark everything as "error"
3. **Add breadcrumbs**: Help understand user actions leading to errors
4. **Set user context**: Makes debugging much easier
5. **Don't log sensitive data**: Never log passwords, tokens, credit cards
6. **Use error categories**: Makes filtering and analysis easier
7. **Monitor error rates**: Set up alerts for spikes
8. **Review errors regularly**: Triage and fix issues promptly

## Troubleshooting

### Errors not appearing in Sentry

1. Check that `NEXT_PUBLIC_SENTRY_DSN` is set
2. In development, set `NEXT_PUBLIC_SENTRY_ENABLE_DEV=true`
3. Check browser console for Sentry initialization errors
4. Verify network requests to Sentry are not blocked

### Source maps not working

1. Verify `SENTRY_AUTH_TOKEN` is set in CI/CD
2. Check build logs for source map upload errors
3. Ensure `widenClientFileUpload: true` in `next.config.mjs`

### Too many errors

1. Adjust sampling rates in config files
2. Add more patterns to `ignoreErrors`
3. Review and fix common errors

## Cost Optimization

Sentry pricing is based on:
- Number of errors
- Number of transactions
- Number of replays

To reduce costs:
1. Lower sampling rates in production
2. Fix common errors to reduce volume
3. Add more patterns to `ignoreErrors`
4. Use error grouping effectively

## Requirements Validation

This implementation satisfies **Requirement 13.7**:
> "THE System SHALL log all errors to Sentry for monitoring and debugging"

All errors are automatically captured and logged to Sentry with:
- ✅ Automatic error capture on client and server
- ✅ Error grouping and categorization
- ✅ Source maps for readable stack traces
- ✅ Performance monitoring
- ✅ Session replay on errors
- ✅ Alert configuration
- ✅ Privacy protection (no PII in production)

## Next Steps

1. **Configure alerts** in Sentry dashboard
2. **Set up integrations** (Slack, email, etc.)
3. **Review errors weekly** and prioritize fixes
4. **Monitor error rates** and performance metrics
5. **Adjust sampling rates** based on volume and costs
