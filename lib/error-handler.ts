/**
 * Comprehensive Error Handling System
 * 
 * This module provides:
 * - Standardized error response format
 * - Error handling middleware
 * - Retry logic for transient failures
 * - Circuit breakers for external services
 * 
 * Requirements: 13.1, 13.2, 13.3, 13.4
 */

import { NextResponse } from 'next/server'
import { logError, ErrorCategory, ErrorSeverity } from '@/lib/sentry'

// ============================================================================
// Error Response Format
// ============================================================================

/**
 * Standardized error response format
 * All API errors follow this consistent structure
 */
export interface ErrorResponse {
  error: {
    code: string           // Machine-readable error code
    message: string        // Human-readable error message
    details?: {            // Optional additional context
      field?: string       // Field that caused the error
      value?: any          // Invalid value
      constraint?: string  // Validation constraint violated
      suggestion?: string  // Suggested corrective action
      retryable?: boolean  // Whether the error is retryable
    }
  }
}

/**
 * Standard error codes
 */
export enum ErrorCode {
  // Validation Errors (400)
  INVALID_INPUT = 'INVALID_INPUT',
  INVALID_FILE_FORMAT = 'INVALID_FILE_FORMAT',
  INVALID_FILE_SIZE = 'INVALID_FILE_SIZE',
  INVALID_DIMENSIONS = 'INVALID_DIMENSIONS',
  INVALID_PARAMETERS = 'INVALID_PARAMETERS',
  MISSING_REQUIRED_FIELD = 'MISSING_REQUIRED_FIELD',
  
  // Authentication/Authorization Errors (401/403)
  UNAUTHORIZED = 'UNAUTHORIZED',
  INVALID_TOKEN = 'INVALID_TOKEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  FORBIDDEN = 'FORBIDDEN',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  
  // Business Logic Errors (402/409)
  INSUFFICIENT_CREDITS = 'INSUFFICIENT_CREDITS',
  RESOURCE_NOT_FOUND = 'RESOURCE_NOT_FOUND',
  RESOURCE_ALREADY_EXISTS = 'RESOURCE_ALREADY_EXISTS',
  INVALID_STATE_TRANSITION = 'INVALID_STATE_TRANSITION',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  
  // System Errors (500/503)
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
  EXTERNAL_SERVICE_ERROR = 'EXTERNAL_SERVICE_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  GENERATION_FAILED = 'GENERATION_FAILED',
  STORAGE_ERROR = 'STORAGE_ERROR',
  PAYMENT_ERROR = 'PAYMENT_ERROR',
}

/**
 * Map error codes to HTTP status codes
 */
const ERROR_STATUS_MAP: Record<ErrorCode, number> = {
  // 400 Bad Request
  [ErrorCode.INVALID_INPUT]: 400,
  [ErrorCode.INVALID_FILE_FORMAT]: 400,
  [ErrorCode.INVALID_FILE_SIZE]: 400,
  [ErrorCode.INVALID_DIMENSIONS]: 400,
  [ErrorCode.INVALID_PARAMETERS]: 400,
  [ErrorCode.MISSING_REQUIRED_FIELD]: 400,
  
  // 401 Unauthorized
  [ErrorCode.UNAUTHORIZED]: 401,
  [ErrorCode.INVALID_TOKEN]: 401,
  [ErrorCode.TOKEN_EXPIRED]: 401,
  
  // 403 Forbidden
  [ErrorCode.FORBIDDEN]: 403,
  [ErrorCode.INSUFFICIENT_PERMISSIONS]: 403,
  
  // 402 Payment Required
  [ErrorCode.INSUFFICIENT_CREDITS]: 402,
  
  // 404 Not Found
  [ErrorCode.RESOURCE_NOT_FOUND]: 404,
  
  // 409 Conflict
  [ErrorCode.RESOURCE_ALREADY_EXISTS]: 409,
  [ErrorCode.INVALID_STATE_TRANSITION]: 409,
  
  // 429 Too Many Requests
  [ErrorCode.RATE_LIMIT_EXCEEDED]: 429,
  
  // 500 Internal Server Error
  [ErrorCode.INTERNAL_ERROR]: 500,
  [ErrorCode.DATABASE_ERROR]: 500,
  [ErrorCode.GENERATION_FAILED]: 500,
  [ErrorCode.STORAGE_ERROR]: 500,
  [ErrorCode.PAYMENT_ERROR]: 500,
  
  // 503 Service Unavailable
  [ErrorCode.EXTERNAL_SERVICE_ERROR]: 503,
  [ErrorCode.SERVICE_UNAVAILABLE]: 503,
  [ErrorCode.TIMEOUT_ERROR]: 503,
}

/**
 * Map error codes to Sentry categories
 */
const ERROR_CATEGORY_MAP: Record<ErrorCode, ErrorCategory> = {
  [ErrorCode.INVALID_INPUT]: ErrorCategory.Validation,
  [ErrorCode.INVALID_FILE_FORMAT]: ErrorCategory.Validation,
  [ErrorCode.INVALID_FILE_SIZE]: ErrorCategory.Validation,
  [ErrorCode.INVALID_DIMENSIONS]: ErrorCategory.Validation,
  [ErrorCode.INVALID_PARAMETERS]: ErrorCategory.Validation,
  [ErrorCode.MISSING_REQUIRED_FIELD]: ErrorCategory.Validation,
  
  [ErrorCode.UNAUTHORIZED]: ErrorCategory.Authentication,
  [ErrorCode.INVALID_TOKEN]: ErrorCategory.Authentication,
  [ErrorCode.TOKEN_EXPIRED]: ErrorCategory.Authentication,
  
  [ErrorCode.FORBIDDEN]: ErrorCategory.Authorization,
  [ErrorCode.INSUFFICIENT_PERMISSIONS]: ErrorCategory.Authorization,
  
  [ErrorCode.INSUFFICIENT_CREDITS]: ErrorCategory.Payment,
  [ErrorCode.PAYMENT_ERROR]: ErrorCategory.Payment,
  
  [ErrorCode.RESOURCE_NOT_FOUND]: ErrorCategory.Unknown,
  [ErrorCode.RESOURCE_ALREADY_EXISTS]: ErrorCategory.Unknown,
  [ErrorCode.INVALID_STATE_TRANSITION]: ErrorCategory.Unknown,
  [ErrorCode.RATE_LIMIT_EXCEEDED]: ErrorCategory.RateLimit,
  
  [ErrorCode.INTERNAL_ERROR]: ErrorCategory.Unknown,
  [ErrorCode.DATABASE_ERROR]: ErrorCategory.Database,
  [ErrorCode.EXTERNAL_SERVICE_ERROR]: ErrorCategory.ExternalAPI,
  [ErrorCode.SERVICE_UNAVAILABLE]: ErrorCategory.ExternalAPI,
  [ErrorCode.TIMEOUT_ERROR]: ErrorCategory.ExternalAPI,
  [ErrorCode.GENERATION_FAILED]: ErrorCategory.ImageGeneration,
  [ErrorCode.STORAGE_ERROR]: ErrorCategory.FileUpload,
}

/**
 * Errors that are retryable
 */
const RETRYABLE_ERRORS = new Set([
  ErrorCode.TIMEOUT_ERROR,
  ErrorCode.SERVICE_UNAVAILABLE,
  ErrorCode.EXTERNAL_SERVICE_ERROR,
  ErrorCode.DATABASE_ERROR,
])

/**
 * Create a standardized error response
 * 
 * @param code - Error code
 * @param message - Human-readable error message
 * @param details - Optional additional details
 * @returns NextResponse with error
 */
export function createErrorResponse(
  code: ErrorCode,
  message: string,
  details?: ErrorResponse['error']['details']
): NextResponse<ErrorResponse> {
  const statusCode = ERROR_STATUS_MAP[code] || 500
  const isRetryable = RETRYABLE_ERRORS.has(code)
  
  const errorResponse: ErrorResponse = {
    error: {
      code,
      message,
      details: {
        ...details,
        retryable: isRetryable,
      },
    },
  }
  
  return NextResponse.json(errorResponse, { status: statusCode })
}

// ============================================================================
// Error Handling Middleware
// ============================================================================

/**
 * Context for error handling
 */
interface ErrorHandlerContext {
  endpoint?: string
  method?: string
  userId?: string
  extra?: Record<string, any>
}

/**
 * Handle errors with proper logging and response formatting
 * 
 * @param error - The error to handle
 * @param context - Additional context
 * @returns Formatted error response
 */
export function handleError(
  error: unknown,
  context?: ErrorHandlerContext
): NextResponse<ErrorResponse> {
  // Convert unknown error to Error object
  const errorObj = error instanceof Error ? error : new Error(String(error))
  
  // Determine error code and message
  let code: ErrorCode = ErrorCode.INTERNAL_ERROR
  let message = 'An unexpected error occurred'
  let details: ErrorResponse['error']['details'] = {}
  
  // Parse known error types
  if (errorObj.message.includes('insufficient credits')) {
    code = ErrorCode.INSUFFICIENT_CREDITS
    message = errorObj.message
    details.suggestion = 'Purchase credits to continue'
  } else if (errorObj.message.includes('not found')) {
    code = ErrorCode.RESOURCE_NOT_FOUND
    message = errorObj.message
  } else if (errorObj.message.includes('already exists')) {
    code = ErrorCode.RESOURCE_ALREADY_EXISTS
    message = errorObj.message
  } else if (errorObj.message.includes('timeout')) {
    code = ErrorCode.TIMEOUT_ERROR
    message = 'The request timed out. Please try again.'
    details.suggestion = 'Please try again in a few moments'
  } else if (errorObj.message.includes('database')) {
    code = ErrorCode.DATABASE_ERROR
    message = 'A database error occurred'
  } else if (errorObj.message.includes('unauthorized') || errorObj.message.includes('authentication')) {
    code = ErrorCode.UNAUTHORIZED
    message = 'Authentication required'
    details.suggestion = 'Please log in to continue'
  } else if (errorObj.message.includes('forbidden') || errorObj.message.includes('permission')) {
    code = ErrorCode.FORBIDDEN
    message = 'You do not have permission to perform this action'
  }
  
  // Determine severity based on status code
  const statusCode = ERROR_STATUS_MAP[code]
  const severity = statusCode >= 500 ? ErrorSeverity.Error : ErrorSeverity.Warning
  
  // Log to Sentry
  logError(errorObj, {
    category: ERROR_CATEGORY_MAP[code],
    severity,
    endpoint: context?.endpoint,
    method: context?.method,
    userId: context?.userId,
    statusCode,
    extra: context?.extra,
  })
  
  // Return formatted error response
  return createErrorResponse(code, message, details)
}

/**
 * Wrap an async handler with error handling
 * 
 * @param handler - The async handler function
 * @param context - Error context
 * @returns Wrapped handler
 */
export function withErrorHandler<T extends (...args: any[]) => Promise<NextResponse>>(
  handler: T,
  context?: ErrorHandlerContext
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await handler(...args)
    } catch (error) {
      return handleError(error, context)
    }
  }) as T
}

// ============================================================================
// Retry Logic for Transient Failures
// ============================================================================

/**
 * Retry configuration
 */
export interface RetryConfig {
  maxAttempts?: number      // Maximum number of retry attempts (default: 3)
  initialDelayMs?: number   // Initial delay in milliseconds (default: 1000)
  maxDelayMs?: number       // Maximum delay in milliseconds (default: 10000)
  backoffMultiplier?: number // Backoff multiplier (default: 2)
  retryableErrors?: ErrorCode[] // Additional retryable error codes
}

/**
 * Default retry configuration
 */
const DEFAULT_RETRY_CONFIG: Required<RetryConfig> = {
  maxAttempts: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
  retryableErrors: [],
}

/**
 * Sleep for a specified duration
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Check if an error is retryable
 */
function isRetryableError(error: unknown, additionalRetryable: ErrorCode[] = []): boolean {
  if (!(error instanceof Error)) return false
  
  // Check if error message contains retryable keywords
  const message = error.message.toLowerCase()
  const retryableKeywords = [
    'timeout',
    'econnreset',
    'econnrefused',
    'network',
    'unavailable',
    'temporary',
    'transient',
  ]
  
  if (retryableKeywords.some(keyword => message.includes(keyword))) {
    return true
  }
  
  // Check if error code is in retryable set
  for (const code of [...Array.from(RETRYABLE_ERRORS), ...additionalRetryable]) {
    if (message.includes(code.toLowerCase())) {
      return true
    }
  }
  
  return false
}

/**
 * Execute a function with retry logic
 * 
 * @param fn - The async function to execute
 * @param config - Retry configuration
 * @returns Result of the function
 * @throws Last error if all retries fail
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  config: RetryConfig = {}
): Promise<T> {
  const {
    maxAttempts,
    initialDelayMs,
    maxDelayMs,
    backoffMultiplier,
    retryableErrors,
  } = { ...DEFAULT_RETRY_CONFIG, ...config }
  
  let lastError: unknown
  let delay = initialDelayMs
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      
      // Don't retry if not retryable or last attempt
      if (!isRetryableError(error, retryableErrors) || attempt === maxAttempts) {
        throw error
      }
      
      // Log retry attempt
      console.warn(`Attempt ${attempt} failed, retrying in ${delay}ms...`, error)
      
      // Wait before retrying
      await sleep(delay)
      
      // Exponential backoff with max delay
      delay = Math.min(delay * backoffMultiplier, maxDelayMs)
    }
  }
  
  throw lastError
}

// ============================================================================
// Circuit Breaker for External Services
// ============================================================================

/**
 * Circuit breaker state
 */
enum CircuitState {
  CLOSED = 'CLOSED',     // Normal operation
  OPEN = 'OPEN',         // Failing, reject requests
  HALF_OPEN = 'HALF_OPEN', // Testing if service recovered
}

/**
 * Circuit breaker configuration
 */
export interface CircuitBreakerConfig {
  failureThreshold?: number    // Number of failures before opening (default: 5)
  successThreshold?: number    // Number of successes to close from half-open (default: 2)
  timeout?: number             // Timeout in ms before trying half-open (default: 60000)
  monitoringPeriod?: number    // Period to track failures (default: 60000)
}

/**
 * Circuit breaker for external services
 * Prevents cascading failures by failing fast when a service is down
 */
export class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED
  private failureCount = 0
  private successCount = 0
  private lastFailureTime: number | null = null
  private nextAttemptTime: number | null = null
  
  private readonly failureThreshold: number
  private readonly successThreshold: number
  private readonly timeout: number
  private readonly monitoringPeriod: number
  private readonly serviceName: string
  
  constructor(serviceName: string, config: CircuitBreakerConfig = {}) {
    this.serviceName = serviceName
    this.failureThreshold = config.failureThreshold ?? 5
    this.successThreshold = config.successThreshold ?? 2
    this.timeout = config.timeout ?? 60000 // 1 minute
    this.monitoringPeriod = config.monitoringPeriod ?? 60000 // 1 minute
  }
  
  /**
   * Execute a function with circuit breaker protection
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    // Check if circuit is open
    if (this.state === CircuitState.OPEN) {
      // Check if timeout has passed
      if (this.nextAttemptTime && Date.now() >= this.nextAttemptTime) {
        this.state = CircuitState.HALF_OPEN
        this.successCount = 0
        console.log(`Circuit breaker for ${this.serviceName} entering HALF_OPEN state`)
      } else {
        const error = new Error(
          `Circuit breaker is OPEN for ${this.serviceName}. Service is temporarily unavailable.`
        )
        logError(error, {
          category: ErrorCategory.ExternalAPI,
          severity: ErrorSeverity.Warning,
          extra: {
            serviceName: this.serviceName,
            state: this.state,
            failureCount: this.failureCount,
          },
        })
        throw error
      }
    }
    
    try {
      const result = await fn()
      this.onSuccess()
      return result
    } catch (error) {
      this.onFailure()
      throw error
    }
  }
  
  /**
   * Handle successful execution
   */
  private onSuccess(): void {
    this.failureCount = 0
    
    if (this.state === CircuitState.HALF_OPEN) {
      this.successCount++
      
      if (this.successCount >= this.successThreshold) {
        this.state = CircuitState.CLOSED
        this.successCount = 0
        console.log(`Circuit breaker for ${this.serviceName} closed after recovery`)
      }
    }
  }
  
  /**
   * Handle failed execution
   */
  private onFailure(): void {
    this.failureCount++
    this.lastFailureTime = Date.now()
    
    // Reset old failures outside monitoring period
    if (this.lastFailureTime && Date.now() - this.lastFailureTime > this.monitoringPeriod) {
      this.failureCount = 1
    }
    
    if (this.state === CircuitState.HALF_OPEN) {
      // Failed during recovery, go back to open
      this.state = CircuitState.OPEN
      this.nextAttemptTime = Date.now() + this.timeout
      console.warn(`Circuit breaker for ${this.serviceName} reopened after failed recovery`)
    } else if (this.failureCount >= this.failureThreshold) {
      // Too many failures, open the circuit
      this.state = CircuitState.OPEN
      this.nextAttemptTime = Date.now() + this.timeout
      console.error(
        `Circuit breaker for ${this.serviceName} opened after ${this.failureCount} failures`
      )
      
      logError(new Error(`Circuit breaker opened for ${this.serviceName}`), {
        category: ErrorCategory.ExternalAPI,
        severity: ErrorSeverity.Error,
        extra: {
          serviceName: this.serviceName,
          failureCount: this.failureCount,
          threshold: this.failureThreshold,
        },
      })
    }
  }
  
  /**
   * Get current circuit state
   */
  getState(): CircuitState {
    return this.state
  }
  
  /**
   * Get failure count
   */
  getFailureCount(): number {
    return this.failureCount
  }
  
  /**
   * Reset circuit breaker
   */
  reset(): void {
    this.state = CircuitState.CLOSED
    this.failureCount = 0
    this.successCount = 0
    this.lastFailureTime = null
    this.nextAttemptTime = null
    console.log(`Circuit breaker for ${this.serviceName} manually reset`)
  }
}

// ============================================================================
// Circuit Breaker Instances for External Services
// ============================================================================

/**
 * Circuit breakers for external services
 */
export const circuitBreakers = {
  stripe: new CircuitBreaker('Stripe', {
    failureThreshold: 5,
    successThreshold: 2,
    timeout: 60000, // 1 minute
  }),
  
  supabaseStorage: new CircuitBreaker('Supabase Storage', {
    failureThreshold: 5,
    successThreshold: 2,
    timeout: 30000, // 30 seconds
  }),
  
  aiWorker: new CircuitBreaker('AI Worker', {
    failureThreshold: 3,
    successThreshold: 2,
    timeout: 120000, // 2 minutes (AI generation takes longer)
  }),
  
  database: new CircuitBreaker('Database', {
    failureThreshold: 10,
    successThreshold: 3,
    timeout: 30000, // 30 seconds
  }),
}

// ============================================================================
// Convenience Functions
// ============================================================================

/**
 * Execute a function with both retry logic and circuit breaker
 * 
 * @param fn - The async function to execute
 * @param circuitBreaker - Circuit breaker instance
 * @param retryConfig - Retry configuration
 * @returns Result of the function
 */
export async function withRetryAndCircuitBreaker<T>(
  fn: () => Promise<T>,
  circuitBreaker: CircuitBreaker,
  retryConfig?: RetryConfig
): Promise<T> {
  return circuitBreaker.execute(() => withRetry(fn, retryConfig))
}
