import { createClient } from '@supabase/supabase-js'

/**
 * Create a Supabase client with service role privileges
 *
 * This client bypasses Row Level Security (RLS) and should only be used
 * for server-side operations that require elevated permissions, such as:
 * - Creating credit transactions
 * - Handling webhook events
 * - Administrative operations
 *
 * WARNING: Never expose this client to the browser or use it with user input
 * without proper validation and authorization checks.
 */
export function createServiceRoleClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error(
      'Missing Supabase environment variables. Ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set.'
    )
  }

  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
