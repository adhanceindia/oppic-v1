#!/usr/bin/env tsx
/**
 * Script to generate a secure AES-256 encryption key.
 *
 * Usage:
 *   npm run generate-encryption-key
 *
 * This will generate a 256-bit (32-byte) encryption key as a 64-character hex string.
 * Add this key to your .env.local file as ENCRYPTION_KEY.
 *
 * IMPORTANT: Keep this key secure and never commit it to version control!
 */

import { generateEncryptionKey } from '../lib/security'

console.log('Generating AES-256 encryption key...\n')

const key = generateEncryptionKey()

console.log('Generated encryption key:')
console.log(key)
console.log('\nAdd this to your .env.local file:')
console.log(`ENCRYPTION_KEY=${key}`)
console.log('\n⚠️  IMPORTANT: Keep this key secure and never commit it to version control!')
console.log('⚠️  If you lose this key, you will not be able to decrypt existing data!')
