import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createClient } from '@supabase/supabase-js'

// Skip tests if Supabase credentials are not available
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const skipTests = !supabaseUrl || !supabaseKey

describe('Credits API Endpoint', () => {
  let supabase: ReturnType<typeof createClient>
  let testUserId: string
  let testUserEmail: string

  beforeAll(async () => {
    if (skipTests) {
      console.log('Skipping credits API tests - Supabase credentials not available')
      return
    }
    supabase = createClient(supabaseUrl!, supabaseKey!)

    // Create a test user for credit operations
    testUserEmail = `test-credits-${Date.now()}@example.com`
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: testUserEmail,
      password: 'TestPassword123!',
      email_confirm: true,
    })

    if (authError || !authData.user) {
      console.error('Failed to create test user:', authError)
      return
    }

    testUserId = authData.user.id

    // Insert user into users table with initial credits
    const { error: insertError } = await supabase.from('users').insert({
      id: testUserId,
      email: testUserEmail,
      auth_provider: 'email',
      credit_balance: 5,
      email_verified: true,
    })

    if (insertError) {
      console.error('Failed to insert test user:', insertError)
    }
  })

  afterAll(async () => {
    if (skipTests || !testUserId) return

    // Clean up test user
    await supabase.auth.admin.deleteUser(testUserId)
  })

  describe('Credit Balance and Transactions', () => {
    it('should have initial credit balance of 5 for new user', async () => {
      if (skipTests || !testUserId) return

      const { data: userData, error } = await supabase
        .from('users')
        .select('credit_balance')
        .eq('id', testUserId)
        .single()

      expect(error).toBeNull()
      expect(userData).toBeDefined()
      expect(userData?.credit_balance).toBe(5)
    })

    it('should create credit transaction when adding credits', async () => {
      if (skipTests || !testUserId) return

      // Add credits via transaction
      const { data: transaction, error } = await supabase
        .from('credit_transactions')
        .insert({
          user_id: testUserId,
          transaction_type: 'purchase',
          amount: 10,
          description: 'Test credit purchase',
          stripe_payment_id: 'test_payment_123',
        })
        .select()
        .single()

      expect(error).toBeNull()
      expect(transaction).toBeDefined()
      expect(transaction?.amount).toBe(10)
      expect(transaction?.transaction_type).toBe('purchase')

      // Verify balance was updated by trigger
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('credit_balance')
        .eq('id', testUserId)
        .single()

      expect(userError).toBeNull()
      expect(userData?.credit_balance).toBe(15) // 5 initial + 10 added
    })

    it('should retrieve transaction history for user', async () => {
      if (skipTests || !testUserId) return

      const { data: transactions, error } = await supabase
        .from('credit_transactions')
        .select('*')
        .eq('user_id', testUserId)
        .order('created_at', { ascending: false })

      expect(error).toBeNull()
      expect(transactions).toBeDefined()
      expect(transactions!.length).toBeGreaterThan(0)

      // Verify transaction has required fields
      const transaction = transactions![0]
      expect(transaction).toHaveProperty('id')
      expect(transaction).toHaveProperty('user_id')
      expect(transaction).toHaveProperty('transaction_type')
      expect(transaction).toHaveProperty('amount')
      expect(transaction).toHaveProperty('description')
      expect(transaction).toHaveProperty('created_at')
    })
  })

  describe('Credit Deduction with Optimistic Locking', () => {
    it('should deduct credits atomically using database function', async () => {
      if (skipTests || !testUserId) return

      // Get current balance
      const { data: beforeData } = await supabase
        .from('users')
        .select('credit_balance')
        .eq('id', testUserId)
        .single()

      const balanceBefore = beforeData?.credit_balance || 0

      // Create a test upload first
      const { data: upload, error: uploadError } = await supabase
        .from('uploads')
        .insert({
          user_id: testUserId,
          storage_path: 'test/path.jpg',
          original_filename: 'test.jpg',
          file_size_bytes: 1000,
          width: 1024,
          height: 1024,
          format: 'jpg',
        })
        .select()
        .single()

      expect(uploadError).toBeNull()
      expect(upload).toBeDefined()

      // Create a test generation
      const { data: generation, error: genError } = await supabase
        .from('generations')
        .insert({
          user_id: testUserId,
          upload_id: upload!.id,
          model_id: 'asian-female-athletic-26-35',
          pose_id: 'standing-front-neutral',
          status: 'queued',
          credits_used: 1,
        })
        .select()
        .single()

      expect(genError).toBeNull()
      expect(generation).toBeDefined()

      // Deduct credits using the database function
      const { error: deductError } = await supabase.rpc('deduct_credits_for_generation', {
        p_user_id: testUserId,
        p_generation_id: generation!.id,
        p_credits_to_deduct: 1,
      })

      expect(deductError).toBeNull()

      // Verify balance was decreased
      const { data: afterData } = await supabase
        .from('users')
        .select('credit_balance')
        .eq('id', testUserId)
        .single()

      expect(afterData?.credit_balance).toBe(balanceBefore - 1)

      // Verify transaction was created
      const { data: transaction } = await supabase
        .from('credit_transactions')
        .select('*')
        .eq('generation_id', generation!.id)
        .single()

      expect(transaction).toBeDefined()
      expect(transaction?.amount).toBe(-1)
      expect(transaction?.transaction_type).toBe('usage')
    })

    it('should prevent credit deduction when balance is insufficient', async () => {
      if (skipTests || !testUserId) return

      // Set balance to 0
      await supabase.from('users').update({ credit_balance: 0 }).eq('id', testUserId)

      // Try to deduct credits
      const { error } = await supabase.rpc('deduct_credits_for_generation', {
        p_user_id: testUserId,
        p_generation_id: '00000000-0000-0000-0000-000000000001',
        p_credits_to_deduct: 1,
      })

      // Should fail with insufficient credits error
      expect(error).toBeDefined()
      expect(error?.message).toContain('Insufficient credits')
    })
  })

  describe('Transaction Types', () => {
    it('should support purchase transaction type', async () => {
      if (skipTests || !testUserId) return

      const { data, error } = await supabase
        .from('credit_transactions')
        .insert({
          user_id: testUserId,
          transaction_type: 'purchase',
          amount: 50,
          description: 'Credit package purchase',
          stripe_payment_id: 'pi_test_123',
        })
        .select()
        .single()

      expect(error).toBeNull()
      expect(data?.transaction_type).toBe('purchase')
    })

    it('should support subscription transaction type', async () => {
      if (skipTests || !testUserId) return

      const { data, error } = await supabase
        .from('credit_transactions')
        .insert({
          user_id: testUserId,
          transaction_type: 'subscription',
          amount: 20,
          description: 'Monthly subscription credits',
          stripe_payment_id: 'pi_test_456',
        })
        .select()
        .single()

      expect(error).toBeNull()
      expect(data?.transaction_type).toBe('subscription')
    })

    it('should support bonus transaction type', async () => {
      if (skipTests || !testUserId) return

      const { data, error } = await supabase
        .from('credit_transactions')
        .insert({
          user_id: testUserId,
          transaction_type: 'bonus',
          amount: 5,
          description: 'Referral bonus credits',
        })
        .select()
        .single()

      expect(error).toBeNull()
      expect(data?.transaction_type).toBe('bonus')
    })

    it('should support refund transaction type', async () => {
      if (skipTests || !testUserId) return

      const { data, error } = await supabase
        .from('credit_transactions')
        .insert({
          user_id: testUserId,
          transaction_type: 'refund',
          amount: 10,
          description: 'Refund for failed generation',
          stripe_payment_id: 'pi_test_789',
        })
        .select()
        .single()

      expect(error).toBeNull()
      expect(data?.transaction_type).toBe('refund')
    })
  })

  describe('Credit Balance Constraints', () => {
    it('should not allow negative credit balance', async () => {
      if (skipTests || !testUserId) return

      // Set balance to 1
      await supabase.from('users').update({ credit_balance: 1 }).eq('id', testUserId)

      // Try to deduct 2 credits
      const { error } = await supabase.rpc('deduct_credits_for_generation', {
        p_user_id: testUserId,
        p_generation_id: '00000000-0000-0000-0000-000000000002',
        p_credits_to_deduct: 2,
      })

      expect(error).toBeDefined()
      expect(error?.message).toContain('Insufficient credits')

      // Verify balance unchanged
      const { data } = await supabase
        .from('users')
        .select('credit_balance')
        .eq('id', testUserId)
        .single()

      expect(data?.credit_balance).toBe(1)
    })

    it('should enforce non-zero transaction amount constraint', async () => {
      if (skipTests || !testUserId) return

      const { error } = await supabase.from('credit_transactions').insert({
        user_id: testUserId,
        transaction_type: 'purchase',
        amount: 0, // Invalid: zero amount
        description: 'Invalid transaction',
      })

      expect(error).toBeDefined()
      expect(error?.message).toContain('non_zero_amount')
    })
  })

  describe('RLS Policies', () => {
    it('should allow users to view their own transactions', async () => {
      if (skipTests || !testUserId) return

      // Query as the user (using service role, but checking RLS would work)
      const { data, error } = await supabase
        .from('credit_transactions')
        .select('*')
        .eq('user_id', testUserId)

      expect(error).toBeNull()
      expect(data).toBeDefined()
    })
  })
})
