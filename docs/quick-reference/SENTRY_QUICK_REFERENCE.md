# Sentry Quick Reference Guide

Quick reference for using Sentry error monitoring in oppic.io.

## Import

```typescript
import {
  logError,
  logAPIError,
  logValidationError,
  logDatabaseError,
  logPaymentError,
  logGenerationError,
  ErrorCategory,
  ErrorSeverity,
  setUserContext,
  clearUserContext,
  addBreadcrumb,
} from '@/lib/sentry'
```

## Common Patterns

### API Route Error Handling

```typescript
export async function POST(request: NextRequest) {
  try {
    // Your code here
    
    // Add breadcrumb for tracking
    addBreadcrumb('User action', 'api', { userId, action: 'create' })
    
    // Your logic...
    
  } catch (error) {
    // Log to Sentry
    logError(error as Error, {
      category: ErrorCategory.ExternalAPI,
      severity: ErrorSeverity.Error,
      userId: user?.id,
      endpoint: '/api/your-endpoint',
      method: 'POST',
      statusCode: 500,
    })
    
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
```

### Database Errors

```typescript
try {
  const { data, error } = await supabase.from('table').insert(data)
  if (error) throw error
} catch (error) {
  logDatabaseError(error as Error, 'INSERT INTO table', data)
  // Handle error
}
```

### Validation Errors

```typescript
if (!isValid) {
  logValidationError('Invalid input', 'fieldName', value)
  return { error: 'Validation failed' }
}
```

### Payment Errors

```typescript
try {
  await stripe.paymentIntents.create(params)
} catch (error) {
  logPaymentError(error as Error, userId, amount, 'card')
  throw error
}
```

### Generation Errors

```typescript
try {
  await generateImage(params)
} catch (error) {
  logGenerationError(error as Error, userId, generationId, modelId)
  throw error
}
```

### User Context

```typescript
// After login
setUserContext(user.id, user.email)

// After logout
clearUserContext()
```

### Breadcrumbs

```typescript
addBreadcrumb('User uploaded file', 'upload', {
  fileSize: file.size,
  fileType: file.type,
})
```

## Error Categories

- `ErrorCategory.Authentication`
- `ErrorCategory.Authorization`
- `ErrorCategory.Validation`
- `ErrorCategory.Database`
- `ErrorCategory.ExternalAPI`
- `ErrorCategory.FileUpload`
- `ErrorCategory.ImageGeneration`
- `ErrorCategory.Payment`
- `ErrorCategory.RateLimit`
- `ErrorCategory.Unknown`

## Severity Levels

- `ErrorSeverity.Fatal` - Critical errors
- `ErrorSeverity.Error` - Standard errors
- `ErrorSeverity.Warning` - Non-critical issues
- `ErrorSeverity.Info` - Informational
- `ErrorSeverity.Debug` - Debug info

## Environment Variables

```bash
# Required
NEXT_PUBLIC_SENTRY_DSN=your_dsn_here

# Optional - for source maps
SENTRY_AUTH_TOKEN=your_token_here

# Optional - enable in dev
NEXT_PUBLIC_SENTRY_ENABLE_DEV=true
```

## Testing

Visit: `http://localhost:3000/sentry-example-page`

Or manually:
```typescript
import * as Sentry from '@sentry/nextjs'
Sentry.captureException(new Error('Test error'))
```

## Dashboard

https://oppic.sentry.io/

## More Info

See `SENTRY_SETUP.md` for complete documentation.
