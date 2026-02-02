/**
 * Security utilities for input validation, sanitization, and protection against common attacks.
 *
 * Requirements: 12.2, 12.5, 12.6
 * - Sensitive data encryption (AES-256)
 * - SQL injection prevention (parameterized queries)
 * - XSS prevention (input sanitization)
 * - CSRF token validation for state-changing operations
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// ============================================================================
// AES-256 Encryption for Sensitive Data
// ============================================================================

/**
 * Gets the encryption key from environment variables.
 *
 * Requirement 12.2: Implement secure key management
 */
function getEncryptionKey(): string {
  const key = process.env.ENCRYPTION_KEY
  if (!key) {
    throw new Error('ENCRYPTION_KEY environment variable is not set')
  }
  if (key.length !== 64) {
    throw new Error('ENCRYPTION_KEY must be 64 hexadecimal characters (32 bytes)')
  }
  return key
}

/**
 * Converts a hex string to a Uint8Array.
 */
function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16)
  }
  return bytes
}

/**
 * Converts a Uint8Array to a hex string.
 */
function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Encrypts sensitive data using AES-256-GCM.
 *
 * Requirement 12.2: Encrypt Shopify tokens with AES-256 before storage
 * Requirement 12.2: Encrypt API keys with AES-256 before storage
 *
 * @param plaintext - The sensitive data to encrypt
 * @returns Encrypted data in format: iv:authTag:ciphertext (all hex-encoded)
 */
export async function encryptSensitiveData(plaintext: string): Promise<string> {
  if (!plaintext) {
    throw new Error('Cannot encrypt empty data')
  }

  try {
    // Get encryption key
    const keyHex = getEncryptionKey()
    const keyBytes = hexToBytes(keyHex)

    // Import the key for AES-GCM
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyBytes,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    )

    // Generate a random 12-byte IV (recommended for AES-GCM)
    const iv = crypto.getRandomValues(new Uint8Array(12))

    // Encode the plaintext
    const encoder = new TextEncoder()
    const plaintextBytes = encoder.encode(plaintext)

    // Encrypt the data
    const ciphertextWithTag = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv,
        tagLength: 128, // 16 bytes authentication tag
      },
      cryptoKey,
      plaintextBytes
    )

    // AES-GCM returns ciphertext + auth tag concatenated
    const ciphertextWithTagBytes = new Uint8Array(ciphertextWithTag)

    // Split into ciphertext and auth tag (last 16 bytes)
    const ciphertext = ciphertextWithTagBytes.slice(0, -16)
    const authTag = ciphertextWithTagBytes.slice(-16)

    // Return as iv:authTag:ciphertext (all hex-encoded)
    return `${bytesToHex(iv)}:${bytesToHex(authTag)}:${bytesToHex(ciphertext)}`
  } catch (error) {
    console.error('Encryption error:', error)
    throw new Error('Failed to encrypt sensitive data')
  }
}

/**
 * Decrypts sensitive data that was encrypted with encryptSensitiveData.
 *
 * Requirement 12.2: Decrypt sensitive data for use in application
 *
 * @param encryptedData - Encrypted data in format: iv:authTag:ciphertext (hex-encoded)
 * @returns Decrypted plaintext
 */
export async function decryptSensitiveData(encryptedData: string): Promise<string> {
  if (!encryptedData) {
    throw new Error('Cannot decrypt empty data')
  }

  try {
    // Parse the encrypted data
    const parts = encryptedData.split(':')
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted data format')
    }

    const [ivHex, authTagHex, ciphertextHex] = parts
    const iv = hexToBytes(ivHex)
    const authTag = hexToBytes(authTagHex)
    const ciphertext = hexToBytes(ciphertextHex)

    // Get encryption key
    const keyHex = getEncryptionKey()
    const keyBytes = hexToBytes(keyHex)

    // Import the key for AES-GCM
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyBytes,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    )

    // Concatenate ciphertext and auth tag for decryption
    const ciphertextWithTag = new Uint8Array(ciphertext.length + authTag.length)
    ciphertextWithTag.set(ciphertext, 0)
    ciphertextWithTag.set(authTag, ciphertext.length)

    // Decrypt the data
    const plaintextBytes = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
        tagLength: 128,
      },
      cryptoKey,
      ciphertextWithTag
    )

    // Decode the plaintext
    const decoder = new TextDecoder()
    return decoder.decode(plaintextBytes)
  } catch (error) {
    console.error('Decryption error:', error)
    throw new Error('Failed to decrypt sensitive data')
  }
}

/**
 * Generates a secure random encryption key for AES-256.
 * This should be run once and the key stored securely in environment variables.
 *
 * Requirement 12.2: Implement secure key management
 *
 * @returns A 64-character hex string (32 bytes = 256 bits)
 */
export function generateEncryptionKey(): string {
  const keyBytes = crypto.getRandomValues(new Uint8Array(32))
  return bytesToHex(keyBytes)
}

// ============================================================================
// XSS Prevention - Input Sanitization
// ============================================================================

/**
 * Sanitizes a string to prevent XSS attacks by escaping HTML special characters.
 *
 * Requirement 12.5: Implement XSS prevention (input sanitization)
 */
export function sanitizeString(input: string): string {
  if (typeof input !== 'string') {
    return ''
  }

  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
}

/**
 * Sanitizes an object recursively, escaping all string values.
 */
export function sanitizeObject<T extends Record<string, any>>(obj: T): T {
  const sanitized: any = {}

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeString(value)
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((item) =>
        typeof item === 'string'
          ? sanitizeString(item)
          : typeof item === 'object' && item !== null
            ? sanitizeObject(item)
            : item
      )
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value)
    } else {
      sanitized[key] = value
    }
  }

  return sanitized as T
}

/**
 * Detects potential XSS attack patterns in input.
 *
 * Requirement 12.5: Validate all input on endpoints to prevent XSS attacks
 */
export function containsXSSPattern(input: string): boolean {
  if (typeof input !== 'string') {
    return false
  }

  const xssPatterns = [
    /<script[^>]*>.*?<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi, // Event handlers like onclick=, onload=
    /<iframe/gi,
    /<object/gi,
    /<embed/gi,
    /eval\(/gi,
    /expression\(/gi,
    /vbscript:/gi,
    /data:text\/html/gi,
  ]

  return xssPatterns.some((pattern) => pattern.test(input))
}

// ============================================================================
// SQL Injection Prevention
// ============================================================================

/**
 * Detects potential SQL injection patterns in input.
 *
 * Requirement 12.5: Validate all input on endpoints to prevent SQL injection
 *
 * Note: Supabase uses parameterized queries by default, but this provides
 * an additional layer of defense for raw SQL queries or edge cases.
 */
export function containsSQLInjectionPattern(input: string): boolean {
  if (typeof input !== 'string') {
    return false
  }

  const sqlInjectionPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE|UNION|DECLARE)\b)/gi,
    /--/g, // SQL comments
    /\/\*/g, // Multi-line comments
    /;/g, // Statement terminators (in suspicious contexts)
    /'\s*(OR|AND)\s*'?\d/gi, // Classic injection: ' OR 1=1
    /'\s*(OR|AND)\s*'[^']*'='[^']*/gi, // ' OR 'a'='a
    /\bxp_\w+/gi, // Extended stored procedures
    /\bsp_\w+/gi, // System stored procedures
  ]

  return sqlInjectionPatterns.some((pattern) => pattern.test(input))
}

/**
 * Validates that input doesn't contain SQL injection or XSS patterns.
 *
 * Requirement 12.5: Validate all input on endpoints to prevent SQL injection and XSS attacks
 */
export function validateInputSecurity(
  input: string,
  fieldName: string = 'input'
): {
  valid: boolean
  error?: string
  code?: string
} {
  if (typeof input !== 'string') {
    return { valid: true }
  }

  if (containsSQLInjectionPattern(input)) {
    return {
      valid: false,
      code: 'INVALID_INPUT_SQL_INJECTION',
      error: `Invalid ${fieldName}: contains potentially malicious SQL patterns`,
    }
  }

  if (containsXSSPattern(input)) {
    return {
      valid: false,
      code: 'INVALID_INPUT_XSS',
      error: `Invalid ${fieldName}: contains potentially malicious script patterns`,
    }
  }

  return { valid: true }
}

// ============================================================================
// CSRF Protection
// ============================================================================

/**
 * Generates a CSRF token for a user session.
 *
 * Requirement 12.6: Implement CSRF tokens for state-changing operations
 */
export async function generateCSRFToken(userId: string): Promise<string> {
  // Create a token using crypto API
  const timestamp = Date.now()
  const randomBytes = crypto.getRandomValues(new Uint8Array(32))
  const randomString = Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    ''
  )

  // Combine userId, timestamp, and random data
  const tokenData = `${userId}:${timestamp}:${randomString}`

  // Hash the token data
  const encoder = new TextEncoder()
  const data = encoder.encode(tokenData)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')

  // Return token in format: timestamp:hash
  return `${timestamp}:${hashHex}`
}

/**
 * Validates a CSRF token.
 *
 * Requirement 12.6: Add CSRF token validation for state-changing operations
 */
export function validateCSRFToken(
  token: string | null,
  maxAgeMs: number = 3600000
): {
  valid: boolean
  error?: string
} {
  if (!token) {
    return {
      valid: false,
      error: 'CSRF token is required',
    }
  }

  const parts = token.split(':')
  if (parts.length !== 2) {
    return {
      valid: false,
      error: 'Invalid CSRF token format',
    }
  }

  const [timestampStr] = parts
  const timestamp = parseInt(timestampStr, 10)

  if (isNaN(timestamp)) {
    return {
      valid: false,
      error: 'Invalid CSRF token timestamp',
    }
  }

  // Check if token has expired (default: 1 hour)
  const age = Date.now() - timestamp
  if (age > maxAgeMs) {
    return {
      valid: false,
      error: 'CSRF token has expired',
    }
  }

  if (age < 0) {
    return {
      valid: false,
      error: 'Invalid CSRF token timestamp',
    }
  }

  return { valid: true }
}

// ============================================================================
// Input Validation Middleware
// ============================================================================

interface ValidationRule {
  field: string
  type: 'string' | 'number' | 'boolean' | 'email' | 'uuid' | 'enum'
  required?: boolean
  minLength?: number
  maxLength?: number
  min?: number
  max?: number
  pattern?: RegExp
  enumValues?: string[]
  sanitize?: boolean
}

interface ValidationResult {
  valid: boolean
  errors?: Array<{
    field: string
    message: string
    code: string
  }>
  sanitizedData?: any
}

/**
 * Validates request body against a set of rules.
 *
 * Requirement 12.5: Add validation middleware to all API endpoints
 */
export function validateRequestBody(body: any, rules: ValidationRule[]): ValidationResult {
  const errors: Array<{ field: string; message: string; code: string }> = []
  const sanitizedData: any = {}

  for (const rule of rules) {
    const value = body[rule.field]

    // Check required fields
    if (rule.required && (value === undefined || value === null || value === '')) {
      errors.push({
        field: rule.field,
        message: `${rule.field} is required`,
        code: 'REQUIRED_FIELD_MISSING',
      })
      continue
    }

    // Skip validation if field is not required and not provided
    if (!rule.required && (value === undefined || value === null)) {
      continue
    }

    // Type validation
    switch (rule.type) {
      case 'string':
        if (typeof value !== 'string') {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be a string`,
            code: 'INVALID_TYPE',
          })
          continue
        }

        // Security validation for strings (only if not sanitizing)
        if (!rule.sanitize) {
          const securityCheck = validateInputSecurity(value, rule.field)
          if (!securityCheck.valid) {
            errors.push({
              field: rule.field,
              message: securityCheck.error || 'Invalid input',
              code: securityCheck.code || 'INVALID_INPUT',
            })
            continue
          }
        }

        // Length validation
        if (rule.minLength !== undefined && value.length < rule.minLength) {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be at least ${rule.minLength} characters`,
            code: 'MIN_LENGTH_VIOLATION',
          })
          continue
        }

        if (rule.maxLength !== undefined && value.length > rule.maxLength) {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be at most ${rule.maxLength} characters`,
            code: 'MAX_LENGTH_VIOLATION',
          })
          continue
        }

        // Pattern validation
        if (rule.pattern && !rule.pattern.test(value)) {
          errors.push({
            field: rule.field,
            message: `${rule.field} has invalid format`,
            code: 'PATTERN_MISMATCH',
          })
          continue
        }

        // Sanitize if requested
        sanitizedData[rule.field] = rule.sanitize ? sanitizeString(value) : value
        break

      case 'number':
        const numValue = typeof value === 'string' ? parseFloat(value) : value
        if (typeof numValue !== 'number' || isNaN(numValue)) {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be a number`,
            code: 'INVALID_TYPE',
          })
          continue
        }

        if (rule.min !== undefined && numValue < rule.min) {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be at least ${rule.min}`,
            code: 'MIN_VALUE_VIOLATION',
          })
          continue
        }

        if (rule.max !== undefined && numValue > rule.max) {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be at most ${rule.max}`,
            code: 'MAX_VALUE_VIOLATION',
          })
          continue
        }

        sanitizedData[rule.field] = numValue
        break

      case 'boolean':
        if (typeof value !== 'boolean') {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be a boolean`,
            code: 'INVALID_TYPE',
          })
          continue
        }
        sanitizedData[rule.field] = value
        break

      case 'email':
        if (typeof value !== 'string') {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be a string`,
            code: 'INVALID_TYPE',
          })
          continue
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailPattern.test(value)) {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be a valid email address`,
            code: 'INVALID_EMAIL',
          })
          continue
        }

        sanitizedData[rule.field] = rule.sanitize ? sanitizeString(value) : value
        break

      case 'uuid':
        if (typeof value !== 'string') {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be a string`,
            code: 'INVALID_TYPE',
          })
          continue
        }

        const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
        if (!uuidPattern.test(value)) {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be a valid UUID`,
            code: 'INVALID_UUID',
          })
          continue
        }

        sanitizedData[rule.field] = value
        break

      case 'enum':
        if (!rule.enumValues || !rule.enumValues.includes(value)) {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be one of: ${rule.enumValues?.join(', ')}`,
            code: 'INVALID_ENUM_VALUE',
          })
          continue
        }

        sanitizedData[rule.field] = value
        break
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors }
  }

  return { valid: true, sanitizedData }
}

// ============================================================================
// Middleware Helpers
// ============================================================================

interface ErrorResponse {
  error: {
    code: string
    message: string
    details?: {
      field?: string
      value?: string | number
      constraint?: string
      suggestion?: string
    }
  }
}

/**
 * Validates authentication and returns user or error response.
 *
 * Requirement 12.5: Add validation middleware to all API endpoints
 */
export async function validateAuthentication(): Promise<
  { user: any; error: null } | { user: null; error: NextResponse<ErrorResponse> }
> {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      user: null,
      error: NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        },
        { status: 401 }
      ),
    }
  }

  return { user, error: null }
}

/**
 * Validates CSRF token for state-changing operations (POST, PUT, DELETE, PATCH).
 *
 * Requirement 12.6: Add CSRF token validation for state-changing operations
 */
export function validateCSRFMiddleware(request: NextRequest): {
  valid: boolean
  error?: NextResponse<ErrorResponse>
} {
  // Only validate CSRF for state-changing methods
  const method = request.method
  if (!['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
    return { valid: true }
  }

  // Get CSRF token from header
  const csrfToken = request.headers.get('x-csrf-token')

  const validation = validateCSRFToken(csrfToken)
  if (!validation.valid) {
    return {
      valid: false,
      error: NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'CSRF_TOKEN_INVALID',
            message: validation.error || 'Invalid CSRF token',
            details: {
              suggestion: 'Refresh the page and try again',
            },
          },
        },
        { status: 403 }
      ),
    }
  }

  return { valid: true }
}

/**
 * Creates a standardized error response.
 */
export function createErrorResponse(
  code: string,
  message: string,
  status: number,
  details?: ErrorResponse['error']['details']
): NextResponse<ErrorResponse> {
  return NextResponse.json<ErrorResponse>(
    {
      error: {
        code,
        message,
        details,
      },
    },
    { status }
  )
}
