'use client'

/**
 * Loading State Components
 * 
 * Reusable loading indicators and skeleton screens
 * Provides visual feedback during async operations
 * 
 * Requirements: 13.5
 */

import React from 'react'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

// ============================================================================
// Loading Spinner
// ============================================================================

export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

/**
 * Loading spinner component
 * 
 * @example
 * ```tsx
 * <LoadingSpinner size="lg" />
 * ```
 */
export function LoadingSpinner({ size = 'md', className }: LoadingSpinnerProps): JSX.Element {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
  }

  return (
    <Loader2
      className={cn('animate-spin text-slate-600', sizeClasses[size], className)}
      aria-label="Loading"
    />
  )
}

// ============================================================================
// Loading State (centered with message)
// ============================================================================

export interface LoadingStateProps {
  message?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

/**
 * Centered loading state with optional message
 * 
 * @example
 * ```tsx
 * <LoadingState message="Loading your images..." />
 * ```
 */
export function LoadingState({
  message = 'Loading...',
  size = 'md',
  className,
}: LoadingStateProps): JSX.Element {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 p-8', className)}>
      <LoadingSpinner size={size} />
      {message && <p className="text-sm text-slate-600">{message}</p>}
    </div>
  )
}

// ============================================================================
// Skeleton Components
// ============================================================================

export interface SkeletonProps {
  className?: string
}

/**
 * Skeleton loading placeholder
 * 
 * @example
 * ```tsx
 * <Skeleton className="h-20 w-full" />
 * ```
 */
export function Skeleton({ className }: SkeletonProps): JSX.Element {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-slate-200', className)}
      aria-label="Loading"
    />
  )
}

/**
 * Skeleton for card components
 */
export function SkeletonCard(): JSX.Element {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <div className="flex gap-2 pt-2">
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-24" />
      </div>
    </div>
  )
}

/**
 * Skeleton for image grid
 */
export function SkeletonImageGrid({ count = 6 }: { count?: number }): JSX.Element {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}

/**
 * Skeleton for list items
 */
export function SkeletonList({ count = 5 }: { count?: number }): JSX.Element {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-3 border border-slate-200 rounded-md">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}

// ============================================================================
// Progress Bar
// ============================================================================

export interface ProgressBarProps {
  progress: number // 0-100
  label?: string
  showPercentage?: boolean
  className?: string
}

/**
 * Progress bar component
 * 
 * @example
 * ```tsx
 * <ProgressBar progress={75} label="Uploading..." showPercentage />
 * ```
 */
export function ProgressBar({
  progress,
  label,
  showPercentage = false,
  className,
}: ProgressBarProps): JSX.Element {
  const clampedProgress = Math.min(Math.max(progress, 0), 100)

  return (
    <div className={cn('space-y-2', className)}>
      {(label || showPercentage) && (
        <div className="flex items-center justify-between text-sm">
          {label && <span className="text-slate-600">{label}</span>}
          {showPercentage && (
            <span className="text-slate-900 font-medium">{Math.round(clampedProgress)}%</span>
          )}
        </div>
      )}
      <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-slate-900 transition-all duration-300 ease-out"
          style={{ width: `${clampedProgress}%` }}
          role="progressbar"
          aria-valuenow={clampedProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  )
}

// ============================================================================
// Inline Loading (for buttons and small components)
// ============================================================================

export interface InlineLoadingProps {
  message?: string
  className?: string
}

/**
 * Inline loading indicator for buttons and small components
 * 
 * @example
 * ```tsx
 * <InlineLoading message="Saving..." />
 * ```
 */
export function InlineLoading({ message, className }: InlineLoadingProps): JSX.Element {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <LoadingSpinner size="sm" />
      {message && <span className="text-sm text-slate-600">{message}</span>}
    </div>
  )
}
