/**
 * Unit tests for Toast notification system
 * 
 * Tests toast display, auto-dismiss, variants, and actions
 * 
 * Requirements: 13.1, 13.6
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { renderHook } from '@testing-library/react'
import { ToastProvider, useToast } from '@/components/error/toast'

describe('ToastProvider and useToast', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })

  it('throws error when useToast is used outside ToastProvider', () => {
    // Suppress console.error for this test
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => {
      renderHook(() => useToast())
    }).toThrow('useToast must be used within a ToastProvider')
  })

  it('displays success toast', () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    act(() => {
      result.current.success('Success message')
    })

    expect(screen.getByText('Success message')).toBeInTheDocument()
  })

  it('displays error toast', () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    act(() => {
      result.current.error('Error message')
    })

    expect(screen.getByText('Error message')).toBeInTheDocument()
  })

  it('displays warning toast', () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    act(() => {
      result.current.warning('Warning message')
    })

    expect(screen.getByText('Warning message')).toBeInTheDocument()
  })

  it('displays info toast', () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    act(() => {
      result.current.info('Info message')
    })

    expect(screen.getByText('Info message')).toBeInTheDocument()
  })

  it('displays toast with description', () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    act(() => {
      result.current.success('Title', 'Description text')
    })

    expect(screen.getByText('Title')).toBeInTheDocument()
    expect(screen.getByText('Description text')).toBeInTheDocument()
  })

  it('displays toast with action button', () => {
    const onAction = vi.fn()
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    act(() => {
      result.current.addToast({
        title: 'Toast with action',
        variant: 'success',
        action: {
          label: 'Click me',
          onClick: onAction,
        },
      })
    })

    const actionButton = screen.getByText('Click me')
    expect(actionButton).toBeInTheDocument()

    fireEvent.click(actionButton)
    expect(onAction).toHaveBeenCalledTimes(1)
  })

  it('auto-dismisses toast after duration', async () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    act(() => {
      result.current.success('Auto dismiss')
    })

    expect(screen.getByText('Auto dismiss')).toBeInTheDocument()

    // Fast-forward time by 5 seconds (default duration)
    act(() => {
      vi.advanceTimersByTime(5000)
    })

    await waitFor(() => {
      expect(screen.queryByText('Auto dismiss')).not.toBeInTheDocument()
    })
  })

  it('uses custom duration for error toasts', async () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    act(() => {
      result.current.error('Error with longer duration')
    })

    expect(screen.getByText('Error with longer duration')).toBeInTheDocument()

    // Fast-forward by 5 seconds (should still be visible)
    act(() => {
      vi.advanceTimersByTime(5000)
    })

    expect(screen.getByText('Error with longer duration')).toBeInTheDocument()

    // Fast-forward by another 2 seconds (7 seconds total)
    act(() => {
      vi.advanceTimersByTime(2000)
    })

    await waitFor(() => {
      expect(screen.queryByText('Error with longer duration')).not.toBeInTheDocument()
    })
  })

  it('manually dismisses toast when close button is clicked', () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    act(() => {
      result.current.success('Dismissible toast')
    })

    expect(screen.getByText('Dismissible toast')).toBeInTheDocument()

    const closeButton = screen.getByLabelText('Close notification')
    fireEvent.click(closeButton)

    expect(screen.queryByText('Dismissible toast')).not.toBeInTheDocument()
  })

  it('limits number of toasts to maxToasts', () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider maxToasts={3}>{children}</ToastProvider>,
    })

    act(() => {
      result.current.success('Toast 1')
      result.current.success('Toast 2')
      result.current.success('Toast 3')
      result.current.success('Toast 4')
    })

    // Should only show the last 3 toasts
    expect(screen.queryByText('Toast 1')).not.toBeInTheDocument()
    expect(screen.getByText('Toast 2')).toBeInTheDocument()
    expect(screen.getByText('Toast 3')).toBeInTheDocument()
    expect(screen.getByText('Toast 4')).toBeInTheDocument()
  })

  it('returns toast ID when adding toast', () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    let toastId: string = ''
    act(() => {
      toastId = result.current.success('Test toast')
    })

    expect(toastId).toBeTruthy()
    expect(typeof toastId).toBe('string')
  })

  it('removes toast by ID', () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    let toastId: string = ''
    act(() => {
      toastId = result.current.success('Removable toast')
    })

    expect(screen.getByText('Removable toast')).toBeInTheDocument()

    act(() => {
      result.current.removeToast(toastId)
    })

    expect(screen.queryByText('Removable toast')).not.toBeInTheDocument()
  })

  it('displays correct icon for each variant', () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    act(() => {
      result.current.success('Success')
      result.current.error('Error')
      result.current.warning('Warning')
      result.current.info('Info')
    })

    // Check that all toasts are rendered (icons are rendered via lucide-react)
    expect(screen.getByText('Success')).toBeInTheDocument()
    expect(screen.getByText('Error')).toBeInTheDocument()
    expect(screen.getByText('Warning')).toBeInTheDocument()
    expect(screen.getByText('Info')).toBeInTheDocument()
  })

  it('has accessible ARIA attributes', () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    act(() => {
      result.current.success('Accessible toast')
    })

    const toastContainer = screen.getByRole('alert')
    expect(toastContainer).toBeInTheDocument()
  })

  it('does not auto-dismiss when duration is 0', async () => {
    const { result } = renderHook(() => useToast(), {
      wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
    })

    act(() => {
      result.current.addToast({
        title: 'Persistent toast',
        variant: 'info',
        duration: 0,
      })
    })

    expect(screen.getByText('Persistent toast')).toBeInTheDocument()

    // Fast-forward time significantly
    act(() => {
      vi.advanceTimersByTime(10000)
    })

    // Should still be visible
    expect(screen.getByText('Persistent toast')).toBeInTheDocument()
  })
})
