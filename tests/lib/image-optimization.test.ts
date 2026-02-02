import {
  isMobileDevice,
  isSlowConnection,
  getOptimalImageQuality,
  getOptimalImageDimensions,
  buildOptimizedImageUrl,
  getResponsiveSrcSet,
  getResponsiveSizes,
  isWebPSupported,
  getOptimalImageFormat,
  preloadImage,
} from '@/lib/image-optimization'
import { describe, it, expect, beforeEach, vi } from 'vitest'

describe('Image Optimization Utilities', () => {
  describe('isMobileDevice', () => {
    it('should return true for mobile width (<768px)', () => {
      global.innerWidth = 375
      expect(isMobileDevice()).toBe(true)
    })

    it('should return false for desktop width (>=768px)', () => {
      global.innerWidth = 1024
      expect(isMobileDevice()).toBe(false)
    })

    it('should return false when window is undefined', () => {
      const originalWindow = global.window
      // @ts-ignore
      delete global.window
      expect(isMobileDevice()).toBe(false)
      global.window = originalWindow
    })
  })

  describe('isSlowConnection', () => {
    it('should return true for 2g connection', () => {
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '2g' },
        configurable: true,
      })
      expect(isSlowConnection()).toBe(true)
    })

    it('should return true for 3g connection', () => {
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '3g' },
        configurable: true,
      })
      expect(isSlowConnection()).toBe(true)
    })

    it('should return true for slow-2g connection', () => {
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: 'slow-2g' },
        configurable: true,
      })
      expect(isSlowConnection()).toBe(true)
    })

    it('should return false for 4g connection', () => {
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '4g' },
        configurable: true,
      })
      expect(isSlowConnection()).toBe(false)
    })

    it('should return true when saveData is enabled', () => {
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '4g', saveData: true },
        configurable: true,
      })
      expect(isSlowConnection()).toBe(true)
    })

    it('should return false when connection API not available', () => {
      Object.defineProperty(navigator, 'connection', {
        value: undefined,
        configurable: true,
      })
      expect(isSlowConnection()).toBe(false)
    })
  })

  describe('getOptimalImageQuality', () => {
    beforeEach(() => {
      global.innerWidth = 1024
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '4g' },
        configurable: true,
      })
    })

    it('should return "low" for slow connection', () => {
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '2g' },
        configurable: true,
      })
      expect(getOptimalImageQuality()).toBe('low')
    })

    it('should return "medium" for mobile device', () => {
      global.innerWidth = 375
      expect(getOptimalImageQuality()).toBe('medium')
    })

    it('should return "high" for desktop with fast connection', () => {
      global.innerWidth = 1024
      expect(getOptimalImageQuality()).toBe('high')
    })
  })

  describe('getOptimalImageDimensions', () => {
    beforeEach(() => {
      global.innerWidth = 1024
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '4g' },
        configurable: true,
      })
    })

    it('should return low quality dimensions for slow connection on mobile', () => {
      global.innerWidth = 375
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '2g' },
        configurable: true,
      })
      
      const dimensions = getOptimalImageDimensions()
      expect(dimensions).toEqual({
        width: 512,
        height: 512,
        quality: 60,
      })
    })

    it('should return low quality dimensions for slow connection on desktop', () => {
      global.innerWidth = 1024
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '2g' },
        configurable: true,
      })
      
      const dimensions = getOptimalImageDimensions()
      expect(dimensions).toEqual({
        width: 1024,
        height: 1024,
        quality: 60,
      })
    })

    it('should return medium quality dimensions for mobile', () => {
      global.innerWidth = 375
      
      const dimensions = getOptimalImageDimensions()
      expect(dimensions).toEqual({
        width: 768,
        height: 768,
        quality: 75,
      })
    })

    it('should return high quality dimensions for desktop', () => {
      global.innerWidth = 1024
      
      const dimensions = getOptimalImageDimensions()
      expect(dimensions).toEqual({
        width: 2048,
        height: 2048,
        quality: 90,
      })
    })
  })

  describe('buildOptimizedImageUrl', () => {
    it('should return empty string for empty baseUrl', () => {
      expect(buildOptimizedImageUrl('')).toBe('')
    })

    it('should build URL with default optimal dimensions', () => {
      global.innerWidth = 1024
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '4g' },
        configurable: true,
      })
      
      const url = buildOptimizedImageUrl('https://example.com/image.jpg')
      expect(url).toContain('w=2048')
      expect(url).toContain('h=2048')
      expect(url).toContain('q=90')
      expect(url).toContain('fm=webp')
    })

    it('should build URL with custom dimensions', () => {
      const url = buildOptimizedImageUrl('https://example.com/image.jpg', {
        width: 512,
        height: 512,
        quality: 75,
        format: 'jpg',
      })
      
      expect(url).toContain('w=512')
      expect(url).toContain('h=512')
      expect(url).toContain('q=75')
      expect(url).toContain('fm=jpg')
    })

    it('should preserve base URL', () => {
      const baseUrl = 'https://example.com/path/to/image.jpg'
      const url = buildOptimizedImageUrl(baseUrl, { width: 512, height: 512 })
      
      expect(url).toContain('https://example.com/path/to/image.jpg?')
    })
  })

  describe('getResponsiveSrcSet', () => {
    it('should return empty string for empty baseUrl', () => {
      expect(getResponsiveSrcSet('')).toBe('')
    })

    it('should generate srcset with multiple sizes', () => {
      const srcSet = getResponsiveSrcSet('https://example.com/image.jpg')
      
      expect(srcSet).toContain('640w')
      expect(srcSet).toContain('768w')
      expect(srcSet).toContain('1024w')
      expect(srcSet).toContain('1536w')
      expect(srcSet).toContain('2048w')
    })

    it('should include optimized URLs in srcset', () => {
      const srcSet = getResponsiveSrcSet('https://example.com/image.jpg')
      
      expect(srcSet).toContain('w=640')
      expect(srcSet).toContain('w=768')
      expect(srcSet).toContain('w=1024')
    })
  })

  describe('getResponsiveSizes', () => {
    it('should return responsive sizes string', () => {
      const sizes = getResponsiveSizes()
      
      expect(sizes).toContain('max-width: 640px')
      expect(sizes).toContain('max-width: 768px')
      expect(sizes).toContain('max-width: 1024px')
      expect(sizes).toContain('100vw')
      expect(sizes).toContain('50vw')
      expect(sizes).toContain('33vw')
      expect(sizes).toContain('25vw')
    })
  })

  describe('isWebPSupported', () => {
    it('should return false when window is undefined', () => {
      const originalWindow = global.window
      // @ts-ignore
      delete global.window
      expect(isWebPSupported()).toBe(false)
      global.window = originalWindow
    })

    it('should check WebP support using canvas', () => {
      const mockCanvas = {
        getContext: vi.fn(() => ({})),
        toDataURL: vi.fn(() => 'data:image/webp;base64,'),
      }
      
      vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas as any)
      
      expect(isWebPSupported()).toBe(true)
    })
  })

  describe('getOptimalImageFormat', () => {
    it('should return "webp" when WebP is supported', () => {
      const mockCanvas = {
        getContext: vi.fn(() => ({})),
        toDataURL: vi.fn(() => 'data:image/webp;base64,'),
      }
      
      vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas as any)
      
      expect(getOptimalImageFormat()).toBe('webp')
    })

    it('should return "jpg" when WebP is not supported', () => {
      const mockCanvas = {
        getContext: vi.fn(() => ({})),
        toDataURL: vi.fn(() => 'data:image/png;base64,'),
      }
      
      vi.spyOn(document, 'createElement').mockReturnValue(mockCanvas as any)
      
      expect(getOptimalImageFormat()).toBe('jpg')
    })
  })

  describe('preloadImage', () => {
    it('should resolve when image loads successfully', async () => {
      const mockImage = {
        onload: null as any,
        onerror: null as any,
        src: '',
      }
      
      // Mock Image constructor properly
      const ImageConstructor = function() {
        return mockImage
      }
      global.Image = ImageConstructor as any
      
      const promise = preloadImage('https://example.com/image.jpg')
      
      // Simulate successful load
      setTimeout(() => mockImage.onload?.(), 0)
      
      await expect(promise).resolves.toBeUndefined()
      expect(mockImage.src).toBe('https://example.com/image.jpg')
    })

    it('should reject when image fails to load', async () => {
      const mockImage = {
        onload: null as any,
        onerror: null as any,
        src: '',
      }
      
      // Mock Image constructor properly
      const ImageConstructor = function() {
        return mockImage
      }
      global.Image = ImageConstructor as any
      
      const promise = preloadImage('https://example.com/invalid.jpg')
      
      // Simulate load error
      setTimeout(() => mockImage.onerror?.(new Error('Load failed')), 0)
      
      await expect(promise).rejects.toBeDefined()
    })
  })

  describe('Integration Tests', () => {
    it('should optimize images appropriately for mobile on slow connection', () => {
      global.innerWidth = 375
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '2g' },
        configurable: true,
      })
      
      const quality = getOptimalImageQuality()
      const dimensions = getOptimalImageDimensions()
      const url = buildOptimizedImageUrl('https://example.com/image.jpg')
      
      expect(quality).toBe('low')
      expect(dimensions.width).toBe(512)
      expect(dimensions.quality).toBe(60)
      expect(url).toContain('w=512')
      expect(url).toContain('q=60')
    })

    it('should optimize images appropriately for desktop on fast connection', () => {
      global.innerWidth = 1920
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '4g' },
        configurable: true,
      })
      
      const quality = getOptimalImageQuality()
      const dimensions = getOptimalImageDimensions()
      const url = buildOptimizedImageUrl('https://example.com/image.jpg')
      
      expect(quality).toBe('high')
      expect(dimensions.width).toBe(2048)
      expect(dimensions.quality).toBe(90)
      expect(url).toContain('w=2048')
      expect(url).toContain('q=90')
    })
  })
})
