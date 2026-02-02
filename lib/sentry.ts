/**
 * Sentry Error Monitoring Utilities
 * 
 * This module provides helper functions for logging errors to Sentry
 * with proper context and categorization.
 */

import * as Sentry from '@sentry/nextjs'

/**
 * Error severity levels
 */
export enum ErrorSeverity {
  Fatal = 'fatal',
  Error = 'error',
  Warning = 'warning',
  Info = 'info',
  Debug = 'debug',
}

/**
 * Error categories for better grouping
 */
export enum ErrorCategory {
  Authentication = 'authentication',
  Authorization = 'authorization',
  Validation = 'validation',
  Database = 'database',
  ExternalAPI = 'external_api',
  FileUpload = 'file_upload',
  ImageGeneration = 'image_generation',
  Payment = 'payment',
  RateLimit = 'rate_limit',
  Unknown = 'unknown',
}

/**
 * Context data for error logging
 */
interface ErrorContext {
  userId?: string
  endpoint?: string
  method?: string
  statusCode?: number
  category?: ErrorCategory
  severity?: ErrorSeverity
  extra?: Record<string, any>
}

/**
 * Log an error to Sentry with context
 * 
 * @param error - The error to log
 * @param context - Additional context about the error
 * @returns The Sentry event ID
 */
export function logError(
  error: Error | string,
  context?: ErrorContext
): string | undefined {
  const errorObj = typeof error === 'string' ? new Error(error) : error

  // Set user context if provided
  if (context?.userId) {
    Sentry.setUser({ id: context.userId })
  }

  // Set tags for better filtering
  const tags: Record<string, string> = {}
  if (context?.category) {
    tags.category = context.category
  }
  if (context?.endpoint) {
    tags.endpoint = context.endpoint
  }
  if (context?.method) {
    tags.method = context.method
  }
  if (context?.statusCode) {
    tags.statusCode = context.statusCode.toString()
  }

  // Set extra context
  const extra = context?.extra || {}

  // Capture the error with context
  return Sentry.captureException(errorObj, {
    level: context?.severity || ErrorSeverity.Error,
    tags,
    extra,
  })
}

/**
 * Log a message to Sentry
 * 
 * @param message - The message to log
 * @param level - The severity level
 * @param context - Additional context
 */
export function logMessage(
  message: string,
  level: ErrorSeverity = ErrorSeverity.Info,
  context?: Omit<ErrorContext, 'severity'>
): string | undefined {
  const tags: Record<string, string> = {}
  if (context?.category) {
    tags.category = context.category
  }
  if (context?.endpoint) {
    tags.endpoint = context.endpoint
  }

  return Sentry.captureMessage(message, {
    level,
    tags,
    extra: context?.extra,
  })
}

/**
 * Set user context for subsequent error reports
 * 
 * @param userId - The user ID
 * @param email - Optional user email (only in development)
 */
export function setUserContext(userId: string, email?: string): void {
  const isDevelopment = process.env.NODE_ENV === 'development'
  
  Sentry.setUser({
    id: userId,
    ...(isDevelopment && email ? { email } : {}),
  })
}

/**
 * Clear user context (e.g., on logout)
 */
export function clearUserContext(): void {
  Sentry.setUser(null)
}

/**
 * Add breadcrumb for tracking user actions
 * 
 * @param message - Description of the action
 * @param category - Category of the action
 * @param data - Additional data
 */
export function addBreadcrumb(
  message: string,
  category: string,
  data?: Record<string, any>
): void {
  Sentry.addBreadcrumb({
    message,
    category,
    data,
    level: 'info',
    timestamp: Date.now() / 1000,
  })
}

/**
 * Wrap an async function with error handling
 * 
 * @param fn - The async function to wrap
 * @param context - Error context
 * @returns Wrapped function
 */
export function withErrorHandling<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  context?: ErrorContext
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args)
    } catch (error) {
      logError(error as Error, context)
      throw error
    }
  }) as T
}

/**
 * Create a Sentry transaction for performance monitoring
 * 
 * @param name - Transaction name
 * @param op - Operation type (e.g., 'http.server', 'db.query')
 * @returns Span object
 */
export function startTransaction(name: string, op: string) {
  return Sentry.startSpan({
    name,
    op,
  }, (span) => span)
}

/**
 * Helper to log API errors with proper context
 */
export function logAPIError(
  error: Error,
  endpoint: string,
  method: string,
  statusCode?: number,
  userId?: string
): string | undefined {
  return logError(error, {
    category: ErrorCategory.ExternalAPI,
    endpoint,
    method,
    statusCode,
    userId,
    severity: statusCode && statusCode >= 500 ? ErrorSeverity.Error : ErrorSeverity.Warning,
  })
}

/**
 * Helper to log validation errors
 */
export function logValidationError(
  error: Error | string,
  field?: string,
  value?: any
): string | undefined {
  return logError(error, {
    category: ErrorCategory.Validation,
    severity: ErrorSeverity.Warning,
    extra: {
      field,
      value: typeof value === 'object' ? JSON.stringify(value) : value,
    },
  })
}

/**
 * Helper to log database errors
 */
export function logDatabaseError(
  error: Error,
  query?: string,
  params?: any
): string | undefined {
  return logError(error, {
    category: ErrorCategory.Database,
    severity: ErrorSeverity.Error,
    extra: {
      query,
      params: params ? JSON.stringify(params) : undefined,
    },
  })
}

/**
 * Helper to log payment errors
 */
export function logPaymentError(
  error: Error,
  userId?: string,
  amount?: number,
  paymentMethod?: string
): string | undefined {
  return logError(error, {
    category: ErrorCategory.Payment,
    severity: ErrorSeverity.Error,
    userId,
    extra: {
      amount,
      paymentMethod,
    },
  })
}

/**
 * Helper to log generation errors
 */
export function logGenerationError(
  error: Error,
  userId?: string,
  generationId?: string,
  modelId?: string
): string | undefined {
  return logError(error, {
    category: ErrorCategory.ImageGeneration,
    severity: ErrorSeverity.Error,
    userId,
    extra: {
      generationId,
      modelId,
    },
  })
}
