/**
 * Unit tests for ErrorBoundary component
 * 
 * Tests error catching, fallback UI, retry functionality, and Sentry logging
 * 
 * Requirements: 13.1, 13.2, 13.7
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ErrorBoundary, withErrorBoundary } from '@/components/error/error-boundary'
import * as Sentry from '@/lib/sentry'

// Mock Sentry
vi.mock('@/lib/sentry', () => ({
  logError: vi.fn(),
  ErrorCategory: {
    Unknown: 'Unknown',
  },
  ErrorSeverity: {
    Error: 'Error',
  },
}))

// Component that throws an error
function ThrowError({ shouldThrow = true }: { shouldThrow?: boolean }) {
  if (shouldThrow) {
    throw new Error('Test error message')
  }
  return <div>No error</div>
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Suppress console.error for cleaner test output
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('renders children when no error occurs', () => {
    render(
      <ErrorBoundary>
        <div>Test content</div>
      </ErrorBoundary>
    )

    expect(screen.getByText('Test content')).toBeInTheDocument()
  })

  it('catches errors and displays fallback UI', () => {
    render(
      <ErrorBoundary>
        <ThrowError />
      </ErrorBoundary>
    )

    expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    expect(screen.getByText(/An unexpected error occurred/)).toBeInTheDocument()
  })

  it('displays error message in development mode', () => {
    const originalEnv = process.env.NODE_ENV
    process.env.NODE_ENV = 'development'

    render(
      <ErrorBoundary>
        <ThrowError />
      </ErrorBoundary>
    )

    expect(screen.getByText('Test error message')).toBeInTheDocument()

    process.env.NODE_ENV = originalEnv
  })

  it('logs error to Sentry when error is caught', () => {
    render(
      <ErrorBoundary>
        <ThrowError />
      </ErrorBoundary>
    )

    expect(Sentry.logError).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        category: Sentry.ErrorCategory.Unknown,
        severity: Sentry.ErrorSeverity.Error,
        extra: expect.objectContaining({
          errorBoundary: true,
        }),
      })
    )
  })

  it('provides retry functionality', () => {
    let shouldThrow = true
    const TestComponent = () => {
      if (shouldThrow) {
        throw new Error('Test error message')
      }
      return <div>No error</div>
    }

    const { rerender } = render(
      <ErrorBoundary>
        <TestComponent />
      </ErrorBoundary>
    )

    expect(screen.getByText('Something went wrong')).toBeInTheDocument()

    // Update the flag and click retry
    shouldThrow = false
    const retryButton = screen.getByText('Try Again')
    fireEvent.click(retryButton)

    // After retry, should show no error
    expect(screen.getByText('No error')).toBeInTheDocument()
  })

  it('calls custom onReset handler when retry is clicked', () => {
    const onReset = vi.fn()

    render(
      <ErrorBoundary onReset={onReset}>
        <ThrowError />
      </ErrorBoundary>
    )

    const retryButton = screen.getByText('Try Again')
    fireEvent.click(retryButton)

    expect(onReset).toHaveBeenCalledTimes(1)
  })

  it('displays custom fallback UI when provided', () => {
    const customFallback = <div>Custom error UI</div>

    render(
      <ErrorBoundary fallback={customFallback}>
        <ThrowError />
      </ErrorBoundary>
    )

    expect(screen.getByText('Custom error UI')).toBeInTheDocument()
    expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument()
  })

  it('provides "Go Home" button', () => {
    render(
      <ErrorBoundary>
        <ThrowError />
      </ErrorBoundary>
    )

    const goHomeButton = screen.getByText('Go Home')
    expect(goHomeButton).toBeInTheDocument()
  })

  it('shows component stack in development mode', () => {
    const originalEnv = process.env.NODE_ENV
    process.env.NODE_ENV = 'development'

    render(
      <ErrorBoundary>
        <ThrowError />
      </ErrorBoundary>
    )

    expect(screen.getByText('Component Stack')).toBeInTheDocument()

    process.env.NODE_ENV = originalEnv
  })
})

describe('withErrorBoundary HOC', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('wraps component with error boundary', () => {
    const SafeComponent = withErrorBoundary(ThrowError)

    render(<SafeComponent shouldThrow={false} />)

    expect(screen.getByText('No error')).toBeInTheDocument()
  })

  it('catches errors in wrapped component', () => {
    const SafeComponent = withErrorBoundary(ThrowError)

    render(<SafeComponent shouldThrow={true} />)

    expect(screen.getByText('Something went wrong')).toBeInTheDocument()
  })

  it('accepts custom fallback', () => {
    const customFallback = <div>HOC custom error</div>
    const SafeComponent = withErrorBoundary(ThrowError, customFallback)

    render(<SafeComponent shouldThrow={true} />)

    expect(screen.getByText('HOC custom error')).toBeInTheDocument()
  })

  it('accepts custom onReset handler', () => {
    const onReset = vi.fn()
    const SafeComponent = withErrorBoundary(ThrowError, undefined, onReset)

    render(<SafeComponent shouldThrow={true} />)

    const retryButton = screen.getByText('Try Again')
    fireEvent.click(retryButton)

    expect(onReset).toHaveBeenCalledTimes(1)
  })
})
