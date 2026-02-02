# Error and Loading Components

Comprehensive error handling and loading state components for the oppic.io application.

## Components

### ErrorBoundary

React Error Boundary component that catches JavaScript errors anywhere in the component tree and displays a fallback UI.

**Usage:**

```tsx
import { ErrorBoundary } from '@/components/error'

// Basic usage
<ErrorBoundary>
  <YourComponent />
</ErrorBoundary>

// With custom fallback
<ErrorBoundary fallback={<CustomErrorUI />}>
  <YourComponent />
</ErrorBoundary>

// With reset handler
<ErrorBoundary onReset={() => resetState()}>
  <YourComponent />
</ErrorBoundary>

// HOC pattern
const SafeComponent = withErrorBoundary(YourComponent)
```

**Features:**
- Catches React errors in child components
- Logs errors to Sentry automatically
- Provides retry functionality
- Shows error details in development mode
- Customizable fallback UI

---

### Toast Notifications

Context-based toast notification system for displaying temporary messages.

**Usage:**

```tsx
import { ToastProvider, useToast } from '@/components/error'

// 1. Wrap your app with ToastProvider
function App() {
  return (
    <ToastProvider maxToasts={5}>
      <YourApp />
    </ToastProvider>
  )
}

// 2. Use the useToast hook in components
function YourComponent() {
  const toast = useToast()

  const handleSuccess = () => {
    toast.success('Image generated successfully!')
  }

  const handleError = () => {
    toast.error('Generation failed', 'Please try again')
  }

  const handleWarning = () => {
    toast.warning('Low credits', 'You have 2 credits remaining')
  }

  const handleInfo = () => {
    toast.info('Processing', 'Your image is being generated')
  }

  // With action button
  const handleWithAction = () => {
    toast.addToast({
      title: 'Upload complete',
      description: 'Your image is ready',
      variant: 'success',
      action: {
        label: 'View',
        onClick: () => navigate('/gallery')
      }
    })
  }

  return <button onClick={handleSuccess}>Generate</button>
}
```

**Variants:**
- `success` - Green, for successful operations
- `error` - Red, for errors (7s duration)
- `warning` - Yellow, for warnings
- `info` - Blue, for informational messages

**Features:**
- Auto-dismiss after duration (default 5s)
- Manual dismiss with close button
- Optional action buttons
- Maximum toast limit (default 5)
- Accessible (ARIA live regions)

---

### Error States

Reusable error state components for displaying errors with retry functionality.

**Generic Error State:**

```tsx
import { ErrorState } from '@/components/error'

<ErrorState
  title="Something went wrong"
  message="Failed to load data"
  suggestion="Please try again"
  onRetry={() => refetch()}
  retryLabel="Try Again"
  variant="error"
/>
```

**Inline Error (for forms):**

```tsx
import { InlineError } from '@/components/error'

<InlineError
  message="Failed to upload file"
  onRetry={() => uploadAgain()}
/>
```

**Specific Error States:**

```tsx
import {
  NetworkError,
  ServerError,
  InsufficientCreditsError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  RateLimitError,
  GenerationFailedError,
  UploadFailedError,
  PaymentFailedError,
} from '@/components/error'

// Network error
<NetworkError onRetry={() => refetch()} />

// Server error
<ServerError onRetry={() => refetch()} />

// Insufficient credits
<InsufficientCreditsError
  required={1}
  available={0}
  onPurchase={() => navigate('/credits')}
/>

// Not found
<NotFoundError resourceName="Image" />

// Unauthorized
<UnauthorizedError />

// Forbidden
<ForbiddenError />

// Rate limit
<RateLimitError retryAfter={60000} />

// Generation failed
<GenerationFailedError onRetry={() => regenerate()} />

// Upload failed
<UploadFailedError
  reason="File too large"
  onRetry={() => uploadAgain()}
/>

// Payment failed
<PaymentFailedError
  reason="Card declined"
  onRetry={() => retryPayment()}
/>
```

**Error State Factory:**

```tsx
import { createErrorState, ErrorCode } from '@/components/error'

const ErrorDisplay = createErrorState(ErrorCode.INSUFFICIENT_CREDITS, {
  onRetry: () => refetch(),
  extra: { required: 1, available: 0, onPurchase: () => navigate('/credits') }
})
```

---

### Loading States

Components for displaying loading states and progress indicators.

**Loading Spinner:**

```tsx
import { LoadingSpinner } from '@/components/error'

<LoadingSpinner size="sm" />
<LoadingSpinner size="md" />
<LoadingSpinner size="lg" />
```

**Loading State (centered with message):**

```tsx
import { LoadingState } from '@/components/error'

<LoadingState message="Loading your images..." size="lg" />
```

**Skeleton Loaders:**

```tsx
import {
  Skeleton,
  SkeletonCard,
  SkeletonImageGrid,
  SkeletonList,
} from '@/components/error'

// Generic skeleton
<Skeleton className="h-20 w-full" />

// Card skeleton
<SkeletonCard />

// Image grid skeleton
<SkeletonImageGrid count={6} />

// List skeleton
<SkeletonList count={5} />
```

**Progress Bar:**

```tsx
import { ProgressBar } from '@/components/error'

<ProgressBar
  progress={75}
  label="Uploading..."
  showPercentage
/>
```

**Inline Loading:**

```tsx
import { InlineLoading } from '@/components/error'

<InlineLoading message="Saving..." />
```

---

## Integration with Existing Components

### Example: Generation Form with Error Handling

```tsx
'use client'

import { useState } from 'react'
import { useToast, ErrorState, LoadingState } from '@/components/error'
import { ErrorCode } from '@/lib/error-handler'

export function GenerationForm() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const toast = useToast()

  const handleGenerate = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const result = await generateImage(params)
      toast.success('Image generated successfully!')
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Generation failed'
      setError(errorMessage)
      toast.error('Generation failed', errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return <LoadingState message="Generating your image..." />
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={handleGenerate}
        retryLabel="Try Again"
      />
    )
  }

  return (
    <form onSubmit={handleGenerate}>
      {/* Form fields */}
    </form>
  )
}
```

### Example: API Route with Error Handling

```tsx
import { NextRequest } from 'next/server'
import { handleError, createErrorResponse, ErrorCode } from '@/lib/error-handler'

export async function POST(request: NextRequest) {
  try {
    // Check credits
    if (user.creditBalance < 1) {
      return createErrorResponse(
        ErrorCode.INSUFFICIENT_CREDITS,
        `You need 1 credit to generate an image. Current balance: ${user.creditBalance}`,
        {
          required: 1,
          available: user.creditBalance,
          suggestion: 'Purchase credits to continue'
        }
      )
    }

    // Process request
    const result = await processGeneration(data)
    return NextResponse.json(result)

  } catch (error) {
    return handleError(error, {
      endpoint: '/api/generate',
      method: 'POST',
      userId: user.id
    })
  }
}
```

---

## Requirements Validation

This implementation satisfies the following requirements:

- **13.1**: User-friendly error messages explaining issues
- **13.2**: Retry options for failed operations
- **13.3**: Specific validation error messages
- **13.4**: Payment failure reasons and next steps
- **13.5**: Loading states and progress indicators
- **13.6**: Success confirmations
- **13.7**: Error logging to Sentry (via error-handler.ts)

---

## Best Practices

1. **Always wrap async operations with error handling**
   ```tsx
   try {
     await operation()
     toast.success('Success!')
   } catch (error) {
     toast.error('Failed', error.message)
   }
   ```

2. **Use specific error states when possible**
   ```tsx
   // Good
   <InsufficientCreditsError required={1} available={0} />
   
   // Less specific
   <ErrorState message="Not enough credits" />
   ```

3. **Provide retry functionality for transient errors**
   ```tsx
   <ErrorState
     message="Network error"
     onRetry={() => refetch()}
   />
   ```

4. **Show loading states during async operations**
   ```tsx
   {isLoading ? (
     <LoadingState message="Processing..." />
   ) : (
     <YourContent />
   )}
   ```

5. **Use toast notifications for non-blocking feedback**
   ```tsx
   // Good for success/info
   toast.success('Saved!')
   
   // Use ErrorState for critical errors that block interaction
   <ErrorState message="Failed to load" onRetry={refetch} />
   ```

6. **Wrap entire pages with ErrorBoundary**
   ```tsx
   export default function Page() {
     return (
       <ErrorBoundary>
         <PageContent />
       </ErrorBoundary>
     )
   }
   ```

---

## Testing

All error components should be tested for:
- Proper rendering with different props
- Retry button functionality
- Toast auto-dismiss behavior
- Error boundary error catching
- Accessibility (ARIA labels, keyboard navigation)

See `tests/components/error/` for test examples.
