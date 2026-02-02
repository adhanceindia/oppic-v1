'use client'

/**
 * Error State Components
 * 
 * Reusable error state displays with retry functionality
 * Used throughout the application for consistent error handling
 * 
 * Requirements: 13.1, 13.2, 13.3, 13.4
 */

import React from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle, AlertTriangle, RefreshCw, WifiOff, ServerCrash, CreditCard } from 'lucide-react'
import { ErrorCode } from '@/lib/error-handler'

// ============================================================================
// Types
// ============================================================================

export interface ErrorStateProps {
  title?: string
  message: string
  suggestion?: string
  onRetry?: () => void
  retryLabel?: string
  className?: string
  variant?: 'error' | 'warning' | 'info'
  icon?: React.ReactNode
  actions?: React.ReactNode
}

// ============================================================================
// Generic Error State
// ============================================================================

/**
 * Generic error state component
 * 
 * @example
 * ```tsx
 * <ErrorState
 *   message="Failed to load data"
 *   suggestion="Please try again"
 *   onRetry={() => refetch()}
 * />
 * ```
 */
export function ErrorState({
  title = 'Something went wrong',
  message,
  suggestion,
  onRetry,
  retryLabel = 'Try Again',
  className,
  variant = 'error',
  icon,
  actions,
}: ErrorStateProps): JSX.Element {
  const variantStyles = {
    error: 'text-red-500',
    warning: 'text-yellow-500',
    info: 'text-blue-500',
  }

  const defaultIcon = variant === 'error' ? (
    <AlertCircle className={cn('h-5 w-5', variantStyles[variant])} />
  ) : (
    <AlertTriangle className={cn('h-5 w-5', variantStyles[variant])} />
  )

  return (
    <Card className={cn('max-w-md w-full', className)}>
      <CardHeader>
        <div className="flex items-center gap-2">
          {icon || defaultIcon}
          <CardTitle className="text-lg">{title}</CardTitle>
        </div>
        <CardDescription className="text-base">{message}</CardDescription>
        {suggestion && (
          <p className="text-sm text-slate-600 mt-2">{suggestion}</p>
        )}
      </CardHeader>
      {(onRetry || actions) && (
        <CardFooter className="flex gap-2">
          {onRetry && (
            <Button onClick={onRetry} className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              {retryLabel}
            </Button>
          )}
          {actions}
        </CardFooter>
      )}
    </Card>
  )
}

// ============================================================================
// Inline Error State (for forms and smaller components)
// ============================================================================

export interface InlineErrorProps {
  message: string
  onRetry?: () => void
  className?: string
}

/**
 * Inline error display for forms and smaller components
 * 
 * @example
 * ```tsx
 * <InlineError
 *   message="Failed to upload file"
 *   onRetry={() => uploadAgain()}
 * />
 * ```
 */
export function InlineError({ message, onRetry, className }: InlineErrorProps): JSX.Element {
  return (
    <div
      className={cn(
        'flex items-center gap-2 p-3 rounded-md bg-red-50 border border-red-200 text-red-900',
        className
      )}
      role="alert"
    >
      <AlertCircle className="h-4 w-4 flex-shrink-0 text-red-500" />
      <p className="text-sm flex-1">{message}</p>
      {onRetry && (
        <Button
          size="sm"
          variant="ghost"
          onClick={onRetry}
          className="flex-shrink-0 h-auto py-1 px-2 text-red-700 hover:text-red-900 hover:bg-red-100"
        >
          <RefreshCw className="h-3 w-3 mr-1" />
          Retry
        </Button>
      )}
    </div>
  )
}

// ============================================================================
// Specific Error States
// ============================================================================

/**
 * Network error state
 */
export function NetworkError({ onRetry }: { onRetry?: () => void }): JSX.Element {
  return (
    <ErrorState
      title="Connection Error"
      message="Unable to connect to the server"
      suggestion="Please check your internet connection and try again"
      onRetry={onRetry}
      icon={<WifiOff className="h-5 w-5 text-red-500" />}
    />
  )
}

/**
 * Server error state
 */
export function ServerError({ onRetry }: { onRetry?: () => void }): JSX.Element {
  return (
    <ErrorState
      title="Server Error"
      message="Our servers are experiencing issues"
      suggestion="We're working on fixing this. Please try again in a few moments"
      onRetry={onRetry}
      icon={<ServerCrash className="h-5 w-5 text-red-500" />}
    />
  )
}

/**
 * Insufficient credits error state
 */
export function InsufficientCreditsError({
  required,
  available,
  onPurchase,
}: {
  required: number
  available: number
  onPurchase?: () => void
}): JSX.Element {
  return (
    <ErrorState
      title="Insufficient Credits"
      message={`You need ${required} credit${required > 1 ? 's' : ''} to generate an image. Current balance: ${available}`}
      suggestion="Purchase credits to continue generating images"
      icon={<CreditCard className="h-5 w-5 text-yellow-500" />}
      variant="warning"
      actions={
        onPurchase && (
          <Button onClick={onPurchase}>
            Purchase Credits
          </Button>
        )
      }
    />
  )
}

/**
 * Not found error state
 */
export function NotFoundError({ resourceName = 'Resource' }: { resourceName?: string }): JSX.Element {
  return (
    <ErrorState
      title="Not Found"
      message={`${resourceName} not found`}
      suggestion="The item you're looking for doesn't exist or has been removed"
      variant="warning"
      actions={
        <Button variant="outline" onClick={() => window.history.back()}>
          Go Back
        </Button>
      }
    />
  )
}

/**
 * Unauthorized error state
 */
export function UnauthorizedError(): JSX.Element {
  return (
    <ErrorState
      title="Authentication Required"
      message="You need to be logged in to access this page"
      suggestion="Please log in to continue"
      variant="warning"
      actions={
        <Button onClick={() => window.location.href = '/login'}>
          Log In
        </Button>
      }
    />
  )
}

/**
 * Forbidden error state
 */
export function ForbiddenError(): JSX.Element {
  return (
    <ErrorState
      title="Access Denied"
      message="You don't have permission to access this resource"
      suggestion="Contact support if you believe this is an error"
      variant="warning"
    />
  )
}

/**
 * Rate limit error state
 */
export function RateLimitError({ retryAfter }: { retryAfter?: number }): JSX.Element {
  const retryMessage = retryAfter
    ? `Please wait ${Math.ceil(retryAfter / 1000)} seconds before trying again`
    : 'Please wait a moment before trying again'

  return (
    <ErrorState
      title="Too Many Requests"
      message="You've made too many requests"
      suggestion={retryMessage}
      variant="warning"
    />
  )
}

/**
 * Generation failed error state
 */
export function GenerationFailedError({ onRetry }: { onRetry?: () => void }): JSX.Element {
  return (
    <ErrorState
      title="Generation Failed"
      message="Image generation failed due to an error"
      suggestion="This is usually temporary. Please try again or contact support if the issue persists"
      onRetry={onRetry}
      retryLabel="Retry Generation"
    />
  )
}

/**
 * Upload failed error state
 */
export function UploadFailedError({
  reason,
  onRetry,
}: {
  reason?: string
  onRetry?: () => void
}): JSX.Element {
  return (
    <ErrorState
      title="Upload Failed"
      message={reason || 'Failed to upload file'}
      suggestion="Please check your file and try again"
      onRetry={onRetry}
      retryLabel="Try Again"
    />
  )
}

/**
 * Payment failed error state
 */
export function PaymentFailedError({
  reason,
  onRetry,
}: {
  reason?: string
  onRetry?: () => void
}): JSX.Element {
  return (
    <ErrorState
      title="Payment Failed"
      message={reason || 'Payment processing failed'}
      suggestion="Please check your payment method and try again"
      onRetry={onRetry}
      retryLabel="Try Again"
      icon={<CreditCard className="h-5 w-5 text-red-500" />}
    />
  )
}

// ============================================================================
// Error State Factory
// ============================================================================

/**
 * Create an error state component based on error code
 * 
 * @example
 * ```tsx
 * const ErrorDisplay = createErrorState(ErrorCode.INSUFFICIENT_CREDITS, {
 *   onRetry: () => refetch(),
 *   extra: { required: 1, available: 0 }
 * })
 * ```
 */
export function createErrorState(
  code: ErrorCode,
  options: {
    message?: string
    onRetry?: () => void
    extra?: Record<string, any>
  } = {}
): JSX.Element {
  const { message, onRetry, extra } = options

  switch (code) {
    case ErrorCode.INSUFFICIENT_CREDITS:
      return (
        <InsufficientCreditsError
          required={extra?.required || 1}
          available={extra?.available || 0}
          onPurchase={extra?.onPurchase}
        />
      )

    case ErrorCode.UNAUTHORIZED:
    case ErrorCode.INVALID_TOKEN:
    case ErrorCode.TOKEN_EXPIRED:
      return <UnauthorizedError />

    case ErrorCode.FORBIDDEN:
    case ErrorCode.INSUFFICIENT_PERMISSIONS:
      return <ForbiddenError />

    case ErrorCode.RESOURCE_NOT_FOUND:
      return <NotFoundError resourceName={extra?.resourceName} />

    case ErrorCode.RATE_LIMIT_EXCEEDED:
      return <RateLimitError retryAfter={extra?.retryAfter} />

    case ErrorCode.GENERATION_FAILED:
      return <GenerationFailedError onRetry={onRetry} />

    case ErrorCode.INVALID_FILE_FORMAT:
    case ErrorCode.INVALID_FILE_SIZE:
    case ErrorCode.INVALID_DIMENSIONS:
      return <UploadFailedError reason={message} onRetry={onRetry} />

    case ErrorCode.PAYMENT_ERROR:
      return <PaymentFailedError reason={message} onRetry={onRetry} />

    case ErrorCode.TIMEOUT_ERROR:
    case ErrorCode.SERVICE_UNAVAILABLE:
    case ErrorCode.EXTERNAL_SERVICE_ERROR:
      return <NetworkError onRetry={onRetry} />

    case ErrorCode.DATABASE_ERROR:
    case ErrorCode.INTERNAL_ERROR:
    case ErrorCode.STORAGE_ERROR:
      return <ServerError onRetry={onRetry} />

    default:
      return (
        <ErrorState
          message={message || 'An unexpected error occurred'}
          onRetry={onRetry}
        />
      )
  }
}
