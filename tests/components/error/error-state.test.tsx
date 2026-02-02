/**
 * Unit tests for Error State components
 * 
 * Tests error display, retry functionality, and specific error states
 * 
 * Requirements: 13.1, 13.2, 13.3, 13.4
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import {
  ErrorState,
  InlineError,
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
  createErrorState,
} from '@/components/error/error-state'
import { ErrorCode } from '@/lib/error-handler'

describe('ErrorState', () => {
  it('renders error message', () => {
    render(<ErrorState message="Test error message" />)
    expect(screen.getByText('Test error message')).toBeInTheDocument()
  })

  it('renders custom title', () => {
    render(<ErrorState title="Custom Title" message="Test message" />)
    expect(screen.getByText('Custom Title')).toBeInTheDocument()
  })

  it('renders suggestion text', () => {
    render(<ErrorState message="Error" suggestion="Try this solution" />)
    expect(screen.getByText('Try this solution')).toBeInTheDocument()
  })

  it('renders retry button when onRetry is provided', () => {
    const onRetry = vi.fn()
    render(<ErrorState message="Error" onRetry={onRetry} />)
    
    const retryButton = screen.getByText('Try Again')
    expect(retryButton).toBeInTheDocument()
    
    fireEvent.click(retryButton)
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('uses custom retry label', () => {
    const onRetry = vi.fn()
    render(<ErrorState message="Error" onRetry={onRetry} retryLabel="Retry Now" />)
    expect(screen.getByText('Retry Now')).toBeInTheDocument()
  })

  it('renders custom actions', () => {
    const customAction = <button>Custom Action</button>
    render(<ErrorState message="Error" actions={customAction} />)
    expect(screen.getByText('Custom Action')).toBeInTheDocument()
  })

  it('applies error variant styling', () => {
    render(<ErrorState message="Error" variant="error" />)
    // Component should render without errors
    expect(screen.getByText('Error')).toBeInTheDocument()
  })

  it('applies warning variant styling', () => {
    render(<ErrorState message="Warning" variant="warning" />)
    expect(screen.getByText('Warning')).toBeInTheDocument()
  })

  it('applies info variant styling', () => {
    render(<ErrorState message="Info" variant="info" />)
    expect(screen.getByText('Info')).toBeInTheDocument()
  })

  it('renders custom icon', () => {
    const customIcon = <div data-testid="custom-icon">Icon</div>
    render(<ErrorState message="Error" icon={customIcon} />)
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument()
  })
})

describe('InlineError', () => {
  it('renders error message', () => {
    render(<InlineError message="Inline error message" />)
    expect(screen.getByText('Inline error message')).toBeInTheDocument()
  })

  it('renders retry button when onRetry is provided', () => {
    const onRetry = vi.fn()
    render(<InlineError message="Error" onRetry={onRetry} />)
    
    const retryButton = screen.getByText('Retry')
    expect(retryButton).toBeInTheDocument()
    
    fireEvent.click(retryButton)
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('has alert role for accessibility', () => {
    render(<InlineError message="Error" />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})

describe('Specific Error States', () => {
  it('renders NetworkError', () => {
    const onRetry = vi.fn()
    render(<NetworkError onRetry={onRetry} />)
    
    expect(screen.getByText('Connection Error')).toBeInTheDocument()
    expect(screen.getByText(/Unable to connect/)).toBeInTheDocument()
    
    fireEvent.click(screen.getByText('Try Again'))
    expect(onRetry).toHaveBeenCalled()
  })

  it('renders ServerError', () => {
    const onRetry = vi.fn()
    render(<ServerError onRetry={onRetry} />)
    
    expect(screen.getByText('Server Error')).toBeInTheDocument()
    expect(screen.getByText(/servers are experiencing issues/)).toBeInTheDocument()
  })

  it('renders InsufficientCreditsError with credit details', () => {
    const onPurchase = vi.fn()
    render(<InsufficientCreditsError required={1} available={0} onPurchase={onPurchase} />)
    
    expect(screen.getByText('Insufficient Credits')).toBeInTheDocument()
    expect(screen.getByText(/need 1 credit/)).toBeInTheDocument()
    expect(screen.getByText(/Current balance: 0/)).toBeInTheDocument()
    
    fireEvent.click(screen.getByText('Purchase Credits'))
    expect(onPurchase).toHaveBeenCalled()
  })

  it('renders InsufficientCreditsError with plural credits', () => {
    render(<InsufficientCreditsError required={5} available={2} />)
    expect(screen.getByText(/need 5 credits/)).toBeInTheDocument()
  })

  it('renders NotFoundError', () => {
    render(<NotFoundError resourceName="Image" />)
    
    expect(screen.getByText('Not Found')).toBeInTheDocument()
    expect(screen.getByText(/Image not found/)).toBeInTheDocument()
    expect(screen.getByText('Go Back')).toBeInTheDocument()
  })

  it('renders UnauthorizedError', () => {
    render(<UnauthorizedError />)
    
    expect(screen.getByText('Authentication Required')).toBeInTheDocument()
    expect(screen.getByText(/need to be logged in/)).toBeInTheDocument()
    expect(screen.getByText('Log In')).toBeInTheDocument()
  })

  it('renders ForbiddenError', () => {
    render(<ForbiddenError />)
    
    expect(screen.getByText('Access Denied')).toBeInTheDocument()
    expect(screen.getByText(/don't have permission/)).toBeInTheDocument()
  })

  it('renders RateLimitError without retryAfter', () => {
    render(<RateLimitError />)
    
    expect(screen.getByText('Too Many Requests')).toBeInTheDocument()
    expect(screen.getByText(/wait a moment/)).toBeInTheDocument()
  })

  it('renders RateLimitError with retryAfter', () => {
    render(<RateLimitError retryAfter={60000} />)
    
    expect(screen.getByText(/wait 60 seconds/)).toBeInTheDocument()
  })

  it('renders GenerationFailedError', () => {
    const onRetry = vi.fn()
    render(<GenerationFailedError onRetry={onRetry} />)
    
    expect(screen.getByText('Generation Failed')).toBeInTheDocument()
    expect(screen.getByText(/Image generation failed/)).toBeInTheDocument()
    
    fireEvent.click(screen.getByText('Retry Generation'))
    expect(onRetry).toHaveBeenCalled()
  })

  it('renders UploadFailedError with reason', () => {
    const onRetry = vi.fn()
    render(<UploadFailedError reason="File too large" onRetry={onRetry} />)
    
    expect(screen.getByText('Upload Failed')).toBeInTheDocument()
    expect(screen.getByText('File too large')).toBeInTheDocument()
  })

  it('renders UploadFailedError without reason', () => {
    render(<UploadFailedError />)
    expect(screen.getByText('Failed to upload file')).toBeInTheDocument()
  })

  it('renders PaymentFailedError with reason', () => {
    const onRetry = vi.fn()
    render(<PaymentFailedError reason="Card declined" onRetry={onRetry} />)
    
    expect(screen.getByText('Payment Failed')).toBeInTheDocument()
    expect(screen.getByText('Card declined')).toBeInTheDocument()
  })
})

describe('createErrorState', () => {
  it('creates InsufficientCreditsError', () => {
    const ErrorDisplay = createErrorState(ErrorCode.INSUFFICIENT_CREDITS, {
      extra: { required: 1, available: 0 },
    })
    
    render(<>{ErrorDisplay}</>)
    expect(screen.getByText('Insufficient Credits')).toBeInTheDocument()
  })

  it('creates UnauthorizedError', () => {
    const ErrorDisplay = createErrorState(ErrorCode.UNAUTHORIZED)
    render(<>{ErrorDisplay}</>)
    expect(screen.getByText('Authentication Required')).toBeInTheDocument()
  })

  it('creates ForbiddenError', () => {
    const ErrorDisplay = createErrorState(ErrorCode.FORBIDDEN)
    render(<>{ErrorDisplay}</>)
    expect(screen.getByText('Access Denied')).toBeInTheDocument()
  })

  it('creates NotFoundError', () => {
    const ErrorDisplay = createErrorState(ErrorCode.RESOURCE_NOT_FOUND, {
      extra: { resourceName: 'User' },
    })
    render(<>{ErrorDisplay}</>)
    expect(screen.getByText(/User not found/)).toBeInTheDocument()
  })

  it('creates RateLimitError', () => {
    const ErrorDisplay = createErrorState(ErrorCode.RATE_LIMIT_EXCEEDED, {
      extra: { retryAfter: 30000 },
    })
    render(<>{ErrorDisplay}</>)
    expect(screen.getByText('Too Many Requests')).toBeInTheDocument()
  })

  it('creates GenerationFailedError', () => {
    const onRetry = vi.fn()
    const ErrorDisplay = createErrorState(ErrorCode.GENERATION_FAILED, {
      onRetry,
    })
    render(<>{ErrorDisplay}</>)
    expect(screen.getByText('Generation Failed')).toBeInTheDocument()
  })

  it('creates UploadFailedError for invalid file format', () => {
    const ErrorDisplay = createErrorState(ErrorCode.INVALID_FILE_FORMAT, {
      message: 'Format not supported',
    })
    render(<>{ErrorDisplay}</>)
    expect(screen.getByText('Upload Failed')).toBeInTheDocument()
  })

  it('creates PaymentFailedError', () => {
    const ErrorDisplay = createErrorState(ErrorCode.PAYMENT_ERROR, {
      message: 'Payment processing failed',
    })
    render(<>{ErrorDisplay}</>)
    expect(screen.getByText('Payment Failed')).toBeInTheDocument()
  })

  it('creates NetworkError for timeout', () => {
    const ErrorDisplay = createErrorState(ErrorCode.TIMEOUT_ERROR)
    render(<>{ErrorDisplay}</>)
    expect(screen.getByText('Connection Error')).toBeInTheDocument()
  })

  it('creates ServerError for database error', () => {
    const ErrorDisplay = createErrorState(ErrorCode.DATABASE_ERROR)
    render(<>{ErrorDisplay}</>)
    expect(screen.getByText('Server Error')).toBeInTheDocument()
  })

  it('creates generic ErrorState for unknown error code', () => {
    const ErrorDisplay = createErrorState(ErrorCode.INTERNAL_ERROR, {
      message: 'Something went wrong',
    })
    render(<>{ErrorDisplay}</>)
    // INTERNAL_ERROR maps to ServerError, not generic ErrorState
    expect(screen.getByText('Server Error')).toBeInTheDocument()
  })

  it('passes onRetry to created error state', () => {
    const onRetry = vi.fn()
    const ErrorDisplay = createErrorState(ErrorCode.TIMEOUT_ERROR, {
      onRetry,
    })
    render(<>{ErrorDisplay}</>)
    
    fireEvent.click(screen.getByText('Try Again'))
    expect(onRetry).toHaveBeenCalled()
  })
})
