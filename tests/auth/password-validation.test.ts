import { describe, it, expect } from 'vitest'
import { validatePassword } from '@/lib/validation'

describe('Password Validation', () => {
  describe('Valid passwords', () => {
    it('should accept password with 8+ chars, 1 number, 1 special char', () => {
      expect(validatePassword('Password1!')).toBe(true)
      expect(validatePassword('MyP@ssw0rd')).toBe(true)
      expect(validatePassword('Test123!')).toBe(true)
      expect(validatePassword('Secure#Pass9')).toBe(true)
    })
  })

  describe('Invalid passwords - length', () => {
    it('should reject passwords shorter than 8 characters', () => {
      const result = validatePassword('Pass1!')
      expect(result).toBe('Password must be at least 8 characters long')
    })

    it('should reject empty password', () => {
      const result = validatePassword('')
      expect(result).toBe('Password must be at least 8 characters long')
    })
  })

  describe('Invalid passwords - missing number', () => {
    it('should reject passwords without numbers', () => {
      const result = validatePassword('Password!')
      expect(result).toBe('Password must contain at least 1 number')
    })
  })

  describe('Invalid passwords - missing special character', () => {
    it('should reject passwords without special characters', () => {
      const result = validatePassword('Password1')
      expect(result).toBe('Password must contain at least 1 special character')
    })
  })

  describe('Edge cases', () => {
    it('should accept password with multiple numbers and special chars', () => {
      expect(validatePassword('P@ssw0rd123!!!')).toBe(true)
    })

    it('should accept password with various special characters', () => {
      expect(validatePassword('Test1234!@#$%^&*()')).toBe(true)
    })

    it('should accept exactly 8 characters when valid', () => {
      expect(validatePassword('Pass123!')).toBe(true)
    })
  })
})
