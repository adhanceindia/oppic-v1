/**
 * Performance Monitoring Utilities
 * 
 * Provides utilities for monitoring API response times, database query performance,
 * and tracking performance metrics.
 * 
 * Requirements:
 * - 11.2: API response times <800ms at P95
 * - 11.3: Page load times <3s at P75
 * - 11.4: Database queries <150ms at P95
 */

import * as Sentry from '@sentry/nextjs'
import { captureServerEvent } from './posthog-server'

// Performance thresholds (in milliseconds)
export const PERFORMANCE_THRESHOLDS = {
  API_RESPONSE_P95: 800,
  PAGE_LOAD_P75: 3000,
  DATABASE_QUERY_P95: 150,
  SLOW_API_WARNING: 500,
  SLOW_DB_WARNING: 100,
} as const

// Performance metric types
export type PerformanceMetricType =
  | 'api_response'
  | 'database_query'
  | 'page_load'
  | 'generation_pipeline'

export interface PerformanceMetric {
  type: PerformanceMetricType
  name: string
  duration: number
  timestamp: number
  metadata?: Record<string, any>
}

/**
 * Track a performance metric
 */
export async function trackPerformance(metric: PerformanceMetric): Promise<void> {
  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    const isSlowAPI =
      metric.type === 'api_response' &&
      metric.duration > PERFORMANCE_THRESHOLDS.SLOW_API_WARNING
    const isSlowDB =
      metric.type === 'database_query' &&
      metric.duration > PERFORMANCE_THRESHOLDS.SLOW_DB_WARNING

    if (isSlowAPI || isSlowDB) {
      console.warn(
        `[Performance Warning] ${metric.type}: ${metric.name} took ${metric.duration}ms`,
        metric.metadata
      )
    }
  }

  // Send to Sentry for performance monitoring
  Sentry.metrics.distribution(
    `performance.${metric.type}`,
    metric.duration,
    {
      unit: 'millisecond',
    }
  )

  // Send to PostHog for analytics
  try {
    await captureServerEvent(
      'performance_metric',
      'system',
      {
        type: metric.type,
        name: metric.name,
        duration: metric.duration,
        ...metric.metadata,
      }
    )
  } catch (error) {
    // Silently fail - don't let analytics break the app
    console.error('Failed to send performance metric to PostHog:', error)
  }

  // Check for threshold violations and alert
  checkThresholdViolation(metric)
}

/**
 * Check if a metric violates performance thresholds
 */
function checkThresholdViolation(metric: PerformanceMetric): void {
  let threshold: number | null = null
  let thresholdName = ''

  switch (metric.type) {
    case 'api_response':
      threshold = PERFORMANCE_THRESHOLDS.API_RESPONSE_P95
      thresholdName = 'API Response P95'
      break
    case 'database_query':
      threshold = PERFORMANCE_THRESHOLDS.DATABASE_QUERY_P95
      thresholdName = 'Database Query P95'
      break
    case 'page_load':
      threshold = PERFORMANCE_THRESHOLDS.PAGE_LOAD_P75
      thresholdName = 'Page Load P75'
      break
  }

  if (threshold && metric.duration > threshold) {
    // Log warning
    console.warn(
      `[Performance Threshold Violation] ${metric.name} exceeded ${thresholdName} threshold: ${metric.duration}ms > ${threshold}ms`
    )

    // Send alert to Sentry
    Sentry.captureMessage(
      `Performance threshold violation: ${metric.name}`,
      {
        level: 'warning',
        tags: {
          type: metric.type,
          threshold: thresholdName,
        },
        extra: {
          duration: metric.duration,
          threshold,
          metadata: metric.metadata,
        },
      }
    )
  }
}

/**
 * Measure the execution time of an async function
 */
export async function measureAsync<T>(
  name: string,
  type: PerformanceMetricType,
  fn: () => Promise<T>,
  metadata?: Record<string, any>
): Promise<T> {
  const startTime = performance.now()

  try {
    const result = await fn()
    const duration = performance.now() - startTime

    await trackPerformance({
      type,
      name,
      duration,
      timestamp: Date.now(),
      metadata,
    })

    return result
  } catch (error) {
    const duration = performance.now() - startTime

    await trackPerformance({
      type,
      name,
      duration,
      timestamp: Date.now(),
      metadata: {
        ...metadata,
        error: true,
      },
    })

    throw error
  }
}

/**
 * Measure the execution time of a synchronous function
 */
export async function measureSync<T>(
  name: string,
  type: PerformanceMetricType,
  fn: () => T,
  metadata?: Record<string, any>
): Promise<T> {
  const startTime = performance.now()

  try {
    const result = fn()
    const duration = performance.now() - startTime

    await trackPerformance({
      type,
      name,
      duration,
      timestamp: Date.now(),
      metadata,
    })

    return result
  } catch (error) {
    const duration = performance.now() - startTime

    await trackPerformance({
      type,
      name,
      duration,
      timestamp: Date.now(),
      metadata: {
        ...metadata,
        error: true,
      },
    })

    throw error
  }
}

/**
 * Create a performance monitoring middleware for API routes
 */
export function createPerformanceMiddleware(routeName: string) {
  return async function performanceMiddleware(
    req: Request,
    handler: () => Promise<Response>
  ): Promise<Response> {
    const startTime = performance.now()
    const method = req.method

    try {
      const response = await handler()
      const duration = performance.now() - startTime

      await trackPerformance({
        type: 'api_response',
        name: `${method} ${routeName}`,
        duration,
        timestamp: Date.now(),
        metadata: {
          method,
          status: response.status,
          route: routeName,
        },
      })

      return response
    } catch (error) {
      const duration = performance.now() - startTime

      await trackPerformance({
        type: 'api_response',
        name: `${method} ${routeName}`,
        duration,
        timestamp: Date.now(),
        metadata: {
          method,
          error: true,
          route: routeName,
        },
      })

      throw error
    }
  }
}

/**
 * Monitor database query performance
 */
export async function monitorDatabaseQuery<T>(
  queryName: string,
  query: () => Promise<T>,
  metadata?: Record<string, any>
): Promise<T> {
  return measureAsync(queryName, 'database_query', query, metadata)
}

/**
 * Get performance statistics for a given metric type
 * This would typically query a time-series database or analytics service
 */
export interface PerformanceStats {
  p50: number
  p75: number
  p95: number
  p99: number
  mean: number
  count: number
}

/**
 * Calculate percentile from an array of values
 */
export function calculatePercentile(
  values: number[],
  percentile: number
): number {
  if (values.length === 0) return 0

  const sorted = [...values].sort((a, b) => a - b)
  const index = Math.ceil((percentile / 100) * sorted.length) - 1
  return sorted[Math.max(0, index)]
}

/**
 * Calculate performance statistics from an array of durations
 */
export function calculateStats(durations: number[]): PerformanceStats {
  if (durations.length === 0) {
    return {
      p50: 0,
      p75: 0,
      p95: 0,
      p99: 0,
      mean: 0,
      count: 0,
    }
  }

  const mean = durations.reduce((sum, d) => sum + d, 0) / durations.length

  return {
    p50: calculatePercentile(durations, 50),
    p75: calculatePercentile(durations, 75),
    p95: calculatePercentile(durations, 95),
    p99: calculatePercentile(durations, 99),
    mean,
    count: durations.length,
  }
}
