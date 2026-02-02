/**
 * Image Optimization Utilities
 * 
 * Utilities for optimizing image loading on mobile devices.
 * Requirement 14.3: Optimize image loading for mobile
 */

/**
 * Detect if the user is on a mobile device
 */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false
  return window.innerWidth < 768
}

/**
 * Detect if the user is on a slow connection
 */
export function isSlowConnection(): boolean {
  if (typeof navigator === 'undefined' || !('connection' in navigator)) {
    return false
  }

  const connection = (navigator as any).connection
  if (!connection) return false

  // Check for slow connection types
  const slowConnectionTypes = ['slow-2g', '2g', '3g']
  if (slowConnectionTypes.includes(connection.effectiveType)) {
    return true
  }

  // Check for save-data preference
  if (connection.saveData) {
    return true
  }

  return false
}

/**
 * Get optimal image quality based on device and connection
 */
export function getOptimalImageQuality(): 'low' | 'medium' | 'high' {
  const isMobile = isMobileDevice()
  const isSlow = isSlowConnection()

  if (isSlow) return 'low'
  if (isMobile) return 'medium'
  return 'high'
}

/**
 * Get optimal image dimensions based on device
 */
export function getOptimalImageDimensions(): {
  width: number
  height: number
  quality: number
} {
  const quality = getOptimalImageQuality()
  const isMobile = isMobileDevice()

  switch (quality) {
    case 'low':
      return {
        width: isMobile ? 512 : 1024,
        height: isMobile ? 512 : 1024,
        quality: 60,
      }
    case 'medium':
      return {
        width: isMobile ? 768 : 1536,
        height: isMobile ? 768 : 1536,
        quality: 75,
      }
    case 'high':
      return {
        width: 2048,
        height: 2048,
        quality: 90,
      }
  }
}

/**
 * Build optimized image URL with query parameters
 */
export function buildOptimizedImageUrl(
  baseUrl: string,
  options?: {
    width?: number
    height?: number
    quality?: number
    format?: 'webp' | 'jpg' | 'png'
  }
): string {
  if (!baseUrl) return ''

  const optimal = getOptimalImageDimensions()
  const params = new URLSearchParams()

  const width = options?.width || optimal.width
  const height = options?.height || optimal.height
  const quality = options?.quality || optimal.quality
  const format = options?.format || 'webp'

  params.set('w', width.toString())
  params.set('h', height.toString())
  params.set('q', quality.toString())
  params.set('fm', format)

  return `${baseUrl}?${params.toString()}`
}

/**
 * Preload critical images for better performance
 */
export function preloadImage(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve()
    img.onerror = reject
    img.src = url
  })
}

/**
 * Lazy load images using Intersection Observer
 */
export function setupLazyLoading(
  selector: string = 'img[data-lazy]',
  options?: IntersectionObserverInit
): () => void {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
    return () => {}
  }

  const defaultOptions: IntersectionObserverInit = {
    root: null,
    rootMargin: '50px',
    threshold: 0.01,
    ...options,
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const img = entry.target as HTMLImageElement
        const src = img.dataset.lazy

        if (src) {
          img.src = src
          img.removeAttribute('data-lazy')
          observer.unobserve(img)
        }
      }
    })
  }, defaultOptions)

  // Observe all lazy images
  const images = document.querySelectorAll(selector)
  images.forEach((img) => observer.observe(img))

  // Return cleanup function
  return () => {
    observer.disconnect()
  }
}

/**
 * Get responsive image srcset for different screen sizes
 */
export function getResponsiveSrcSet(baseUrl: string): string {
  if (!baseUrl) return ''

  const sizes = [
    { width: 640, descriptor: '640w' },
    { width: 768, descriptor: '768w' },
    { width: 1024, descriptor: '1024w' },
    { width: 1536, descriptor: '1536w' },
    { width: 2048, descriptor: '2048w' },
  ]

  return sizes
    .map(({ width, descriptor }) => {
      const url = buildOptimizedImageUrl(baseUrl, { width, height: width })
      return `${url} ${descriptor}`
    })
    .join(', ')
}

/**
 * Get responsive sizes attribute for img tag
 */
export function getResponsiveSizes(): string {
  return '(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw'
}

/**
 * Check if WebP is supported
 */
export function isWebPSupported(): boolean {
  if (typeof window === 'undefined') return false

  const canvas = document.createElement('canvas')
  if (canvas.getContext && canvas.getContext('2d')) {
    return canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0
  }
  return false
}

/**
 * Get optimal image format based on browser support
 */
export function getOptimalImageFormat(): 'webp' | 'jpg' {
  return isWebPSupported() ? 'webp' : 'jpg'
}
