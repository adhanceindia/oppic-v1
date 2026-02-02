# Encryption Implementation Guide

This document describes the AES-256 encryption implementation for protecting sensitive data at rest.

## Overview

**Requirement 12.2**: Encrypt sensitive data at rest using AES-256 (Shopify tokens, API keys)

The encryption implementation provides:

- **AES-256-GCM encryption** for sensitive data
- **Secure key management** via environment variables
- **Helper utilities** for storing/retrieving encrypted credentials
- **Database table** with Row-Level Security for encrypted data

## Architecture

### Encryption Algorithm

We use **AES-256-GCM** (Galois/Counter Mode) which provides:

- **256-bit key strength** (industry standard for sensitive data)
- **Authenticated encryption** (prevents tampering)
- **Random IV** for each encryption (prevents pattern analysis)
- **Built-in authentication tag** (detects modifications)

### Data Format

Encrypted data is stored in the format:

```
iv:authTag:ciphertext
```

Where:

- `iv`: 12-byte initialization vector (24 hex characters)
- `authTag`: 16-byte authentication tag (32 hex characters)
- `ciphertext`: Encrypted data (variable length hex)

Example:

```
a1b2c3d4e5f6g7h8i9j0k1l2:m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8:c9d0e1f2g3h4i5j6k7l8m9n0o1p2q3r4
```

## Setup

### 1. Generate Encryption Key

Generate a secure 256-bit encryption key:

```bash
cd oppic-app
npm run generate-encryption-key
```

This will output a 64-character hex string.

### 2. Add to Environment Variables

Add the generated key to your `.env.local` file:

```bash
# Encryption key for sensitive data (AES-256)
ENCRYPTION_KEY=your_64_character_hex_key_here
```

**⚠️ IMPORTANT SECURITY NOTES:**

- **Never commit this key to version control**
- **Store it securely** (use a secrets manager in production)
- **If you lose this key**, you cannot decrypt existing data
- **Use different keys** for development, staging, and production

### 3. Run Database Migration

Create the `user_credentials` table:

```bash
cd oppic-app
npx supabase migration up
```

Or apply the migration manually in Supabase Dashboard:

```sql
-- See: supabase/migrations/20240201000010_create_user_credentials_table.sql
```

## Usage

### Encrypting and Decrypting Data

#### Low-Level API

For direct encryption/decryption:

```typescript
import { encryptSensitiveData, decryptSensitiveData } from '@/lib/security'

// Encrypt
const shopifyToken = 'shpat_1234567890abcdef'
const encrypted = await encryptSensitiveData(shopifyToken)
// Returns: "a1b2c3....:m3n4o5....:c9d0e1...."

// Decrypt
const decrypted = await decryptSensitiveData(encrypted)
// Returns: "shpat_1234567890abcdef"
```

#### High-Level API (Recommended)

For storing credentials in the database:

```typescript
import {
  storeShopifyToken,
  getShopifyToken,
  storeApiKey,
  getApiKey,
  deleteCredential,
  listCredentialTypes,
} from '@/lib/encrypted-storage'

// Store Shopify token
await storeShopifyToken(userId, 'shpat_1234567890abcdef')

// Retrieve Shopify token
const token = await getShopifyToken(userId)

// Store API key
await storeApiKey(userId, 'stripe', 'sk_test_1234567890abcdef')

// Retrieve API key
const apiKey = await getApiKey(userId, 'stripe')

// Delete credential
await deleteCredential(userId, 'shopify_token')

// List all credential types for user
const types = await listCredentialTypes(userId)
// Returns: ['shopify_token', 'api_key_stripe', 'api_key_openai']
```

### Example: Shopify Integration

```typescript
import { storeShopifyToken, getShopifyToken } from '@/lib/encrypted-storage'

// After OAuth callback, store the access token
export async function POST(request: NextRequest) {
  const { code } = await request.json()

  // Exchange code for access token
  const accessToken = await exchangeCodeForToken(code)

  // Get authenticated user
  const { user } = await validateAuthentication()

  // Store encrypted token
  await storeShopifyToken(user.id, accessToken)

  return NextResponse.json({ success: true })
}

// Later, when making Shopify API calls
export async function GET(request: NextRequest) {
  const { user } = await validateAuthentication()

  // Retrieve and decrypt token
  const shopifyToken = await getShopifyToken(user.id)

  if (!shopifyToken) {
    return NextResponse.json({ error: 'Shopify not connected' }, { status: 400 })
  }

  // Use token to call Shopify API
  const products = await fetchShopifyProducts(shopifyToken)

  return NextResponse.json({ products })
}
```

### Example: API Key Storage

```typescript
import { storeApiKey, getApiKey } from '@/lib/encrypted-storage'

// Store user's OpenAI API key
export async function POST(request: NextRequest) {
  const { apiKey } = await request.json()
  const { user } = await validateAuthentication()

  // Validate API key format
  if (!apiKey.startsWith('sk-')) {
    return NextResponse.json({ error: 'Invalid API key format' }, { status: 400 })
  }

  // Store encrypted API key
  await storeApiKey(user.id, 'openai', apiKey)

  return NextResponse.json({ success: true })
}

// Use stored API key
export async function POST(request: NextRequest) {
  const { user } = await validateAuthentication()

  // Retrieve and decrypt API key
  const openaiKey = await getApiKey(user.id, 'openai')

  if (!openaiKey) {
    return NextResponse.json({ error: 'OpenAI API key not configured' }, { status: 400 })
  }

  // Use API key
  const response = await callOpenAI(openaiKey, prompt)

  return NextResponse.json({ response })
}
```

## Database Schema

### user_credentials Table

```sql
CREATE TABLE user_credentials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  credential_type VARCHAR(100) NOT NULL,
  encrypted_value TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(user_id, credential_type)
);
```

**Columns:**

- `id`: Primary key
- `user_id`: Foreign key to auth.users (cascading delete)
- `credential_type`: Type of credential (e.g., 'shopify_token', 'api_key_stripe')
- `encrypted_value`: AES-256-GCM encrypted value
- `created_at`: Timestamp when credential was first stored
- `updated_at`: Timestamp when credential was last updated

**Indexes:**

- `idx_user_credentials_user_id`: Fast lookup by user
- `idx_user_credentials_type`: Fast lookup by credential type

**Row-Level Security:**

- Users can only access their own credentials
- Enforced at database level for defense in depth

## Security Considerations

### Key Management

**Development:**

- Generate a key using `npm run generate-encryption-key`
- Store in `.env.local` (gitignored)
- Share securely with team members (not via Git)

**Production:**

- Use a secrets manager (AWS Secrets Manager, HashiCorp Vault, etc.)
- Rotate keys periodically (requires re-encryption of data)
- Use different keys per environment

**Key Rotation:**
If you need to rotate the encryption key:

1. Generate a new key
2. Decrypt all data with old key
3. Re-encrypt with new key
4. Update environment variable
5. Verify all data is accessible

```typescript
// Example key rotation script
async function rotateEncryptionKey(oldKey: string, newKey: string) {
  // Set old key temporarily
  process.env.ENCRYPTION_KEY = oldKey

  // Fetch all encrypted credentials
  const credentials = await fetchAllCredentials()

  // Decrypt with old key
  const decrypted = await Promise.all(
    credentials.map((c) => decryptSensitiveData(c.encrypted_value))
  )

  // Set new key
  process.env.ENCRYPTION_KEY = newKey

  // Re-encrypt with new key
  const reencrypted = await Promise.all(decrypted.map((d) => encryptSensitiveData(d)))

  // Update database
  await updateCredentials(credentials, reencrypted)
}
```

### Defense in Depth

The encryption implementation is part of a layered security approach:

1. **Transport Layer**: HTTPS/TLS 1.3 (Requirement 12.1)
2. **Application Layer**: Input validation, XSS/SQL injection prevention (Requirement 12.5)
3. **Data Layer**: AES-256 encryption at rest (Requirement 12.2)
4. **Database Layer**: Row-Level Security policies (Requirement 12.3)
5. **Access Control**: CSRF tokens, authentication (Requirement 12.6)

### Threat Model

**Protected Against:**

- ✅ Database breach (data is encrypted)
- ✅ Backup theft (data is encrypted)
- ✅ Insider threats (RLS + encryption)
- ✅ Data tampering (authenticated encryption)
- ✅ SQL injection (parameterized queries + validation)

**Not Protected Against:**

- ❌ Compromised encryption key (key must be secured)
- ❌ Application-level vulnerabilities (requires secure coding)
- ❌ Memory dumps while data is decrypted (use secure memory if needed)

## Testing

### Unit Tests

Run the encryption tests:

```bash
cd oppic-app
npm test tests/lib/security.test.ts
```

The test suite covers:

- Key generation
- Encryption/decryption round-trips
- Shopify token encryption
- API key encryption
- Error handling (empty data, invalid format, tampering)
- Unicode and special character support

### Integration Tests

Test the encrypted storage helpers:

```typescript
import { storeShopifyToken, getShopifyToken, storeApiKey, getApiKey } from '@/lib/encrypted-storage'

describe('Encrypted Storage', () => {
  test('stores and retrieves Shopify token', async () => {
    const userId = 'test-user-id'
    const token = 'shpat_1234567890abcdef'

    await storeShopifyToken(userId, token)
    const retrieved = await getShopifyToken(userId)

    expect(retrieved).toBe(token)
  })

  test('stores and retrieves API key', async () => {
    const userId = 'test-user-id'
    const apiKey = 'sk_test_1234567890abcdef'

    await storeApiKey(userId, 'stripe', apiKey)
    const retrieved = await getApiKey(userId, 'stripe')

    expect(retrieved).toBe(apiKey)
  })
})
```

## Performance

### Encryption Performance

- **Encryption**: ~1-2ms per operation
- **Decryption**: ~1-2ms per operation
- **Key generation**: ~5-10ms

These are negligible compared to network and database latency.

### Caching Considerations

For frequently accessed credentials:

```typescript
// Simple in-memory cache (use Redis in production)
const credentialCache = new Map<string, { value: string; expires: number }>()

async function getCachedShopifyToken(userId: string): Promise<string | null> {
  const cacheKey = `shopify_token:${userId}`
  const cached = credentialCache.get(cacheKey)

  if (cached && cached.expires > Date.now()) {
    return cached.value
  }

  const token = await getShopifyToken(userId)

  if (token) {
    credentialCache.set(cacheKey, {
      value: token,
      expires: Date.now() + 300000, // 5 minutes
    })
  }

  return token
}
```

**⚠️ Cache Security:**

- Keep cache TTL short (5-15 minutes)
- Clear cache on logout
- Use secure cache storage (Redis with encryption)
- Never cache to disk

## Compliance

This implementation helps meet compliance requirements:

- **GDPR**: Encryption of personal data at rest
- **CCPA**: Protection of consumer data
- **PCI DSS**: Encryption of cardholder data (if applicable)
- **SOC 2**: Data encryption controls

## Troubleshooting

### "ENCRYPTION_KEY environment variable is not set"

**Solution**: Add the encryption key to your `.env.local` file:

```bash
ENCRYPTION_KEY=your_64_character_hex_key_here
```

### "ENCRYPTION_KEY must be 64 hexadecimal characters"

**Solution**: Generate a new key using:

```bash
npm run generate-encryption-key
```

### "Failed to decrypt sensitive data"

**Possible causes:**

1. Wrong encryption key (check environment variable)
2. Data was tampered with (authentication tag mismatch)
3. Data corruption in database

**Solution**: Verify the encryption key is correct and data integrity.

### "Invalid encrypted data format"

**Cause**: Data is not in the expected `iv:authTag:ciphertext` format.

**Solution**: Ensure data was encrypted using `encryptSensitiveData()`.

## Migration from Unencrypted Data

If you have existing unencrypted sensitive data:

```typescript
async function migrateToEncrypted() {
  // Fetch all unencrypted tokens
  const { data: users } = await supabase
    .from('users')
    .select('id, shopify_token')
    .not('shopify_token', 'is', null)

  for (const user of users) {
    // Encrypt and store in new table
    await storeShopifyToken(user.id, user.shopify_token)

    // Clear old unencrypted field
    await supabase.from('users').update({ shopify_token: null }).eq('id', user.id)
  }

  console.log(`Migrated ${users.length} tokens to encrypted storage`)
}
```

## References

- [NIST AES Specification](https://csrc.nist.gov/publications/detail/fips/197/final)
- [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API)
- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [Node.js Crypto Module](https://nodejs.org/api/crypto.html)

## Summary

✅ **Implemented:**

- AES-256-GCM encryption for sensitive data
- Secure key management via environment variables
- Helper utilities for Shopify tokens and API keys
- Database table with Row-Level Security
- Comprehensive unit tests
- Documentation and examples

✅ **Requirements Met:**

- Requirement 12.2: Encrypt Shopify tokens with AES-256 before storage
- Requirement 12.2: Encrypt API keys with AES-256 before storage
- Requirement 12.2: Implement secure key management

🔐 **Security Best Practices:**

- Use strong encryption (AES-256-GCM)
- Random IV for each encryption
- Authenticated encryption (prevents tampering)
- Secure key storage (environment variables)
- Row-Level Security at database level
- Defense in depth approach
