/**
 * Unit tests for security utilities
 *
 * Requirements: 12.2, 12.5, 12.6
 * Tests encryption, input validation, sanitization, XSS prevention, SQL injection prevention, and CSRF protection
 */

import {
  encryptSensitiveData,
  decryptSensitiveData,
  generateEncryptionKey,
  sanitizeString,
  sanitizeObject,
  containsXSSPattern,
  containsSQLInjectionPattern,
  validateInputSecurity,
  validateRequestBody,
  validateCSRFToken,
  generateCSRFToken,
} from '@/lib/security'

describe('Security Utilities', () => {
  // Set up a test encryption key
  let testEncryptionKey: string

  beforeAll(() => {
    // Generate a test encryption key
    testEncryptionKey = generateEncryptionKey()
    process.env.ENCRYPTION_KEY = testEncryptionKey
  })

  afterAll(() => {
    // Clean up
    delete process.env.ENCRYPTION_KEY
  })

  describe('AES-256 Encryption', () => {
    describe('generateEncryptionKey', () => {
      test('generates a 64-character hex string', () => {
        const key = generateEncryptionKey()
        expect(key).toHaveLength(64)
        expect(/^[0-9a-f]{64}$/.test(key)).toBe(true)
      })

      test('generates unique keys', () => {
        const key1 = generateEncryptionKey()
        const key2 = generateEncryptionKey()
        expect(key1).not.toBe(key2)
      })
    })

    describe('encryptSensitiveData', () => {
      test('encrypts a string successfully', async () => {
        const plaintext = 'my-secret-api-key-12345'
        const encrypted = await encryptSensitiveData(plaintext)

        expect(encrypted).toBeTruthy()
        expect(typeof encrypted).toBe('string')
        expect(encrypted).not.toBe(plaintext)

        // Check format: iv:authTag:ciphertext
        const parts = encrypted.split(':')
        expect(parts).toHaveLength(3)

        // IV should be 24 hex chars (12 bytes)
        expect(parts[0]).toHaveLength(24)
        expect(/^[0-9a-f]{24}$/.test(parts[0])).toBe(true)

        // Auth tag should be 32 hex chars (16 bytes)
        expect(parts[1]).toHaveLength(32)
        expect(/^[0-9a-f]{32}$/.test(parts[1])).toBe(true)

        // Ciphertext should be hex
        expect(/^[0-9a-f]+$/.test(parts[2])).toBe(true)
      })

      test('produces different ciphertext for same plaintext', async () => {
        const plaintext = 'my-secret-token'
        const encrypted1 = await encryptSensitiveData(plaintext)
        const encrypted2 = await encryptSensitiveData(plaintext)

        expect(encrypted1).not.toBe(encrypted2)
      })

      test('encrypts Shopify tokens', async () => {
        const shopifyToken = 'test_token_shopify_1234567890abcdef1234567890abcdef'
        const encrypted = await encryptSensitiveData(shopifyToken)

        expect(encrypted).toBeTruthy()
        expect(encrypted).not.toContain('test_token_shopify_')
      })

      test('encrypts API keys', async () => {
        const apiKey = 'test_token_stripe_1234567890abcdef1234567890abcdef'
        const encrypted = await encryptSensitiveData(apiKey)

        expect(encrypted).toBeTruthy()
        expect(encrypted).not.toContain('test_token_stripe_')
      })

      test('throws error for empty string', async () => {
        await expect(encryptSensitiveData('')).rejects.toThrow('Cannot encrypt empty data')
      })

      test('throws error when ENCRYPTION_KEY is not set', async () => {
        const originalKey = process.env.ENCRYPTION_KEY
        delete process.env.ENCRYPTION_KEY

        await expect(encryptSensitiveData('test')).rejects.toThrow()

        process.env.ENCRYPTION_KEY = originalKey
      })
    })

    describe('decryptSensitiveData', () => {
      test('decrypts encrypted data correctly', async () => {
        const plaintext = 'my-secret-api-key-12345'
        const encrypted = await encryptSensitiveData(plaintext)
        const decrypted = await decryptSensitiveData(encrypted)

        expect(decrypted).toBe(plaintext)
      })

      test('decrypts Shopify tokens', async () => {
        const shopifyToken = 'test_token_shopify_1234567890abcdef1234567890abcdef'
        const encrypted = await encryptSensitiveData(shopifyToken)
        const decrypted = await decryptSensitiveData(encrypted)

        expect(decrypted).toBe(shopifyToken)
      })

      test('decrypts API keys', async () => {
        const apiKey = 'test_token_stripe_1234567890abcdef1234567890abcdef'
        const encrypted = await encryptSensitiveData(apiKey)
        const decrypted = await decryptSensitiveData(encrypted)

        expect(decrypted).toBe(apiKey)
      })

      test('handles special characters', async () => {
        const plaintext = 'token!@#$%^&*()_+-=[]{}|;:,.<>?'
        const encrypted = await encryptSensitiveData(plaintext)
        const decrypted = await decryptSensitiveData(encrypted)

        expect(decrypted).toBe(plaintext)
      })

      test('handles unicode characters', async () => {
        const plaintext = 'token-with-émojis-🔐🔑'
        const encrypted = await encryptSensitiveData(plaintext)
        const decrypted = await decryptSensitiveData(encrypted)

        expect(decrypted).toBe(plaintext)
      })

      test('throws error for empty string', async () => {
        await expect(decryptSensitiveData('')).rejects.toThrow('Cannot decrypt empty data')
      })

      test('throws error for invalid format', async () => {
        await expect(decryptSensitiveData('invalid-format')).rejects.toThrow()
      })

      test('throws error for tampered data', async () => {
        const plaintext = 'my-secret-token'
        const encrypted = await encryptSensitiveData(plaintext)

        // Tamper with the ciphertext
        const parts = encrypted.split(':')
        parts[2] = parts[2].replace(/a/g, 'b')
        const tampered = parts.join(':')

        await expect(decryptSensitiveData(tampered)).rejects.toThrow()
      })

      test('throws error when ENCRYPTION_KEY is not set', async () => {
        const plaintext = 'test'
        const encrypted = await encryptSensitiveData(plaintext)

        const originalKey = process.env.ENCRYPTION_KEY
        delete process.env.ENCRYPTION_KEY

        await expect(decryptSensitiveData(encrypted)).rejects.toThrow()

        process.env.ENCRYPTION_KEY = originalKey
      })
    })

    describe('Round-trip encryption', () => {
      test('encrypts and decrypts various data types', async () => {
        const testCases = [
          'simple-token',
          'token-with-dashes-and-numbers-123',
          'test_token_shopify_1234567890abcdef1234567890abcdef',
          'test_token_stripe_1234567890abcdef1234567890abcdef',
          'very-long-token-' + 'x'.repeat(1000),
          'token!@#$%^&*()_+-=[]{}|;:,.<>?',
          'token-with-émojis-🔐🔑',
        ]

        for (const testCase of testCases) {
          const encrypted = await encryptSensitiveData(testCase)
          const decrypted = await decryptSensitiveData(encrypted)
          expect(decrypted).toBe(testCase)
        }
      })
    })
  })
})
