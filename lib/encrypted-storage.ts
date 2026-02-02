/**
 * Helper utilities for storing and retrieving encrypted sensitive data.
 *
 * Requirement 12.2: Encrypt sensitive data at rest using AES-256
 *
 * This module provides a simple interface for storing sensitive data like:
 * - Shopify access tokens
 * - API keys
 * - Other sensitive credentials
 */

import { encryptSensitiveData, decryptSensitiveData } from './security'
import { createClient } from './supabase/server'

/**
 * Stores an encrypted Shopify token for a user.
 *
 * Requirement 12.2: Encrypt Shopify tokens with AES-256 before storage
 */
export async function storeShopifyToken(userId: string, shopifyToken: string): Promise<void> {
  const supabase = await createClient()

  // Encrypt the token
  const encryptedToken = await encryptSensitiveData(shopifyToken)

  // Store in database
  const { error } = await supabase.from('user_credentials').upsert(
    {
      user_id: userId,
      credential_type: 'shopify_token',
      encrypted_value: encryptedToken,
      updated_at: new Date().toISOString(),
    },
    {
      onConflict: 'user_id,credential_type',
    }
  )

  if (error) {
    throw new Error(`Failed to store Shopify token: ${error.message}`)
  }
}

/**
 * Retrieves and decrypts a Shopify token for a user.
 *
 * Requirement 12.2: Decrypt Shopify tokens for use in application
 */
export async function getShopifyToken(userId: string): Promise<string | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('user_credentials')
    .select('encrypted_value')
    .eq('user_id', userId)
    .eq('credential_type', 'shopify_token')
    .single()

  if (error || !data) {
    return null
  }

  // Decrypt the token
  try {
    return await decryptSensitiveData(data.encrypted_value)
  } catch (error) {
    console.error('Failed to decrypt Shopify token:', error)
    throw new Error('Failed to decrypt Shopify token')
  }
}

/**
 * Stores an encrypted API key for a user.
 *
 * Requirement 12.2: Encrypt API keys with AES-256 before storage
 */
export async function storeApiKey(
  userId: string,
  apiKeyType: string,
  apiKey: string
): Promise<void> {
  const supabase = await createClient()

  // Encrypt the API key
  const encryptedKey = await encryptSensitiveData(apiKey)

  // Store in database
  const { error } = await supabase.from('user_credentials').upsert(
    {
      user_id: userId,
      credential_type: `api_key_${apiKeyType}`,
      encrypted_value: encryptedKey,
      updated_at: new Date().toISOString(),
    },
    {
      onConflict: 'user_id,credential_type',
    }
  )

  if (error) {
    throw new Error(`Failed to store API key: ${error.message}`)
  }
}

/**
 * Retrieves and decrypts an API key for a user.
 *
 * Requirement 12.2: Decrypt API keys for use in application
 */
export async function getApiKey(userId: string, apiKeyType: string): Promise<string | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('user_credentials')
    .select('encrypted_value')
    .eq('user_id', userId)
    .eq('credential_type', `api_key_${apiKeyType}`)
    .single()

  if (error || !data) {
    return null
  }

  // Decrypt the API key
  try {
    return await decryptSensitiveData(data.encrypted_value)
  } catch (error) {
    console.error('Failed to decrypt API key:', error)
    throw new Error('Failed to decrypt API key')
  }
}

/**
 * Deletes a stored credential for a user.
 */
export async function deleteCredential(userId: string, credentialType: string): Promise<void> {
  const supabase = await createClient()

  const { error } = await supabase
    .from('user_credentials')
    .delete()
    .eq('user_id', userId)
    .eq('credential_type', credentialType)

  if (error) {
    throw new Error(`Failed to delete credential: ${error.message}`)
  }
}

/**
 * Lists all credential types stored for a user (without decrypting values).
 */
export async function listCredentialTypes(userId: string): Promise<string[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('user_credentials')
    .select('credential_type')
    .eq('user_id', userId)

  if (error) {
    throw new Error(`Failed to list credentials: ${error.message}`)
  }

  return data?.map((row) => row.credential_type) || []
}
