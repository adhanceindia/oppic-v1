'use client'

import { useState, useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import {
  buildOptimizedImageUrl,
  getResponsiveSrcSet,
  getResponsiveSizes,
  getOptimalImageFormat,
} from '@/lib/image-optimization'

interface OptimizedImageProps {
  src: string
  alt: string
  className?: string
  width?: number
  height?: number
  priority?: boolean
  lazy?: boolean
  onLoad?: () => void
  onError?: () => void
}

/**
 * OptimizedImage Component
 * 
 * Optimized image component for mobile devices.
 * Requirement 14.3: Optimize image loading for mobile
 * 
 * Features:
 * - Automatic format selection (WebP with fallback)
 * - Responsive image loading with srcset
 * - Lazy loading with Intersection Observer
 * - Loading placeholder
 * - Error handling
 * - Optimal quality based on device and connection
 */
export function OptimizedImage({
  src,
  alt,
  className,
  width,
  height,
  priority = false,
  lazy = true,
  onLoad,
  onError,
}: OptimizedImageProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [isVisible, setIsVisible] = useState(!lazy || priority)
  const imgRef = useRef<HTMLImageElement>(null)

  // Set up Intersection Observer for lazy loading
  useEffect(() => {
    if (!lazy || priority || !imgRef.current) {
      setIsVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true)
            observer.disconnect()
          }
        })
      },
      {
        root: null,
        rootMargin: '50px',
        threshold: 0.01,
      }
    )

    observer.observe(imgRef.current)

    return () => {
      observer.disconnect()
    }
  }, [lazy, priority])

  const handleLoad = () => {
    setIsLoading(false)
    onLoad?.()
  }

  const handleError = () => {
    setIsLoading(false)
    setHasError(true)
    onError?.()
  }

  // Get optimal format and build URLs
  const format = getOptimalImageFormat()
  const optimizedSrc = buildOptimizedImageUrl(src, { width, height, format })
  const srcSet = getResponsiveSrcSet(src)
  const sizes = getResponsiveSizes()

  return (
    <div
      ref={imgRef}
      className={cn('relative overflow-hidden bg-slate-100', className)}
      style={{ width, height }}
    >
      {/* Loading Placeholder */}
      {isLoading && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-slate-300 border-t-primary rounded-full animate-spin" />
        </div>
      )}

      {/* Error State */}
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100">
          <div className="text-center text-slate-500 text-sm">
            <svg
              className="w-12 h-12 mx-auto mb-2 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <p>Failed to load image</p>
          </div>
        </div>
      )}

      {/* Actual Image */}
      {isVisible && !hasError && (
        <img
          src={optimizedSrc}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          onLoad={handleLoad}
          onError={handleError}
          className={cn(
            'w-full h-full object-cover transition-opacity duration-300',
            isLoading ? 'opacity-0' : 'opacity-100'
          )}
        />
      )}
    </div>
  )
}
