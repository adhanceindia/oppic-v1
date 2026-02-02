'use client'

/**
 * Web Vitals Monitoring Component
 * 
 * Tracks Core Web Vitals (CLS, FID, FCP, LCP, TTFB) and sends them to
 * analytics services for performance monitoring.
 * 
 * Requirements:
 * - 11.3: Page load times <3s at P75
 */

import { useEffect } from 'react'
import { useReportWebVitals } from 'next/web-vitals'
import { captureEvent } from '@/lib/posthog'

export function WebVitalsMonitor() {
  useReportWebVitals((metric) => {
    // Send to PostHog
    try {
      captureEvent('web_vital', {
        metric_name: metric.name,
        metric_value: metric.value,
        metric_id: metric.id,
        metric_rating: metric.rating,
        page: window.location.pathname,
      })
    } catch (error) {
      console.error('Failed to report web vital:', error)
    }

    // Log in development
    if (process.env.NODE_ENV === 'development') {
      console.log('[Web Vitals]', metric.name, metric.value, metric.rating)
    }

    // Check for performance issues
    checkWebVitalThresholds(metric)
  })

  return null
}

/**
 * Check if web vitals exceed recommended thresholds
 */
function checkWebVitalThresholds(metric: any) {
  const thresholds: Record<string, number> = {
    CLS: 0.1, // Cumulative Layout Shift
    FID: 100, // First Input Delay (ms)
    FCP: 1800, // First Contentful Paint (ms)
    LCP: 2500, // Largest Contentful Paint (ms)
    TTFB: 800, // Time to First Byte (ms)
    INP: 200, // Interaction to Next Paint (ms)
  }

  const threshold = thresholds[metric.name]

  if (threshold && metric.value > threshold) {
    console.warn(
      `[Web Vitals Warning] ${metric.name} exceeded threshold: ${metric.value} > ${threshold}`
    )

    // In production, you might want to send an alert
    if (process.env.NODE_ENV === 'production') {
      captureEvent('web_vital_threshold_exceeded', {
        metric_name: metric.name,
        metric_value: metric.value,
        threshold,
        page: window.location.pathname,
      })
    }
  }
}

/**
 * Monitor page load performance
 */
export function usePageLoadMonitoring() {
  useEffect(() => {
    // Monitor page load time
    if (typeof window !== 'undefined' && window.performance) {
      const navigationTiming = performance.getEntriesByType(
        'navigation'
      )[0] as PerformanceNavigationTiming

      if (navigationTiming) {
        const pageLoadTime =
          navigationTiming.loadEventEnd - navigationTiming.fetchStart

        // Track page load time
        captureEvent('page_load', {
          duration: pageLoadTime,
          page: window.location.pathname,
          dom_content_loaded:
            navigationTiming.domContentLoadedEventEnd -
            navigationTiming.fetchStart,
          dom_interactive:
            navigationTiming.domInteractive - navigationTiming.fetchStart,
        })

        // Check if page load exceeds 3s threshold (P75 requirement)
        if (pageLoadTime > 3000) {
          console.warn(
            `[Performance Warning] Page load time exceeded 3s: ${pageLoadTime}ms`
          )

          captureEvent('slow_page_load', {
            duration: pageLoadTime,
            page: window.location.pathname,
            threshold: 3000,
          })
        }
      }
    }
  }, [])
}
