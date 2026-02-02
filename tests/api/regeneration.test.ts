import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

// Skip these integration tests as they require a running server
describe.skip('Regeneration API', () => {
  let testUserId: string
  let testUploadId: string
  let testGenerationId: string
  let authToken: string

  beforeEach(async () => {
    // Create test user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: `test-regen-${Date.now()}@example.com`,
      password: 'TestPassword123!',
      email_confirm: true,
    })

    if (authError || !authData.user) {
      throw new Error('Failed to create test user')
    }

    testUserId = authData.user.id

    // Set initial credit balance
    await supabase.from('users').update({ credit_balance: 10 }).eq('id', testUserId)

    // Get auth token
    const { data: sessionData } = await supabase.auth.signInWithPassword({
      email: authData.user.email!,
      password: 'TestPassword123!',
    })
    authToken = sessionData.session?.access_token || ''

    // Create test upload
    const { data: upload } = await supabase
      .from('uploads')
      .insert({
        user_id: testUserId,
        storage_path: 'test/image.jpg',
        original_filename: 'test.jpg',
        product_name: 'Test Product',
        category: 'shirts',
        file_size_bytes: 1000000,
        width: 1024,
        height: 1024,
        format: 'jpg',
        thumbnail_url: 'https://example.com/thumb.jpg',
      })
      .select()
      .single()

    testUploadId = upload!.id

    // Create test generation
    const { data: generation } = await supabase
      .from('generations')
      .insert({
        user_id: testUserId,
        upload_id: testUploadId,
        model_id: 'mdl_asian_female_athletic',
        pose_id: 'pose_standing_front',
        environment: 'studio_white',
        lighting: 'soft_studio',
        status: 'completed',
        output_format: 'jpg',
        output_resolution: '1024x1024',
        credits_used: 1,
        has_free_regeneration_remaining: true,
        result_url: 'https://example.com/result.jpg',
      })
      .select()
      .single()

    testGenerationId = generation!.id
  })

  afterEach(async () => {
    // Clean up test data
    if (testGenerationId) {
      await supabase.from('generations').delete().eq('id', testGenerationId)
      await supabase.from('generations').delete().eq('parent_generation_id', testGenerationId)
    }
    if (testUploadId) {
      await supabase.from('uploads').delete().eq('id', testUploadId)
    }
    if (testUserId) {
      await supabase.auth.admin.deleteUser(testUserId)
    }
  })

  describe('POST /api/generations/:id/regenerate', () => {
    it('should create a regeneration with same parameters', async () => {
      const response = await fetch(
        `http://localhost:3000/api/generations/${testGenerationId}/regenerate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      expect(response.status).toBe(201)
      const data = await response.json()

      expect(data).toHaveProperty('jobId')
      expect(data).toHaveProperty('status', 'queued')
      expect(data).toHaveProperty('creditsCost')
      expect(data).toHaveProperty('isFreeRegeneration')
      expect(data).toHaveProperty('originalGenerationId', testGenerationId)

      // Verify the new generation has same parameters
      const { data: newGeneration } = await supabase
        .from('generations')
        .select('*')
        .eq('id', data.jobId)
        .single()

      expect(newGeneration).toBeTruthy()
      expect(newGeneration!.upload_id).toBe(testUploadId)
      expect(newGeneration!.model_id).toBe('mdl_asian_female_athletic')
      expect(newGeneration!.pose_id).toBe('pose_standing_front')
      expect(newGeneration!.environment).toBe('studio_white')
      expect(newGeneration!.lighting).toBe('soft_studio')
      expect(newGeneration!.output_format).toBe('jpg')
      expect(newGeneration!.output_resolution).toBe('1024x1024')
      expect(newGeneration!.parent_generation_id).toBe(testGenerationId)
    })

    it('should mark first regeneration as free', async () => {
      const response = await fetch(
        `http://localhost:3000/api/generations/${testGenerationId}/regenerate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      expect(response.status).toBe(201)
      const data = await response.json()

      expect(data.isFreeRegeneration).toBe(true)
      expect(data.creditsCost).toBe(0)

      // Verify original generation's free regeneration flag is updated
      const { data: originalGeneration } = await supabase
        .from('generations')
        .select('has_free_regeneration_remaining')
        .eq('id', testGenerationId)
        .single()

      expect(originalGeneration!.has_free_regeneration_remaining).toBe(false)
    })

    it('should charge 1 credit for subsequent regenerations', async () => {
      // First regeneration (free)
      await fetch(`http://localhost:3000/api/generations/${testGenerationId}/regenerate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      })

      // Get initial credit balance
      const { data: userBefore } = await supabase
        .from('users')
        .select('credit_balance')
        .eq('id', testUserId)
        .single()

      const initialBalance = userBefore!.credit_balance

      // Second regeneration (should cost 1 credit)
      const response = await fetch(
        `http://localhost:3000/api/generations/${testGenerationId}/regenerate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      expect(response.status).toBe(201)
      const data = await response.json()

      expect(data.isFreeRegeneration).toBe(false)
      expect(data.creditsCost).toBe(1)

      // Note: Credits are deducted by the worker when generation completes,
      // not at job creation time. This test verifies the cost is calculated correctly.
    })

    it('should reject regeneration with insufficient credits', async () => {
      // Use up the free regeneration
      await fetch(`http://localhost:3000/api/generations/${testGenerationId}/regenerate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      })

      // Set credit balance to 0
      await supabase.from('users').update({ credit_balance: 0 }).eq('id', testUserId)

      // Try to regenerate again
      const response = await fetch(
        `http://localhost:3000/api/generations/${testGenerationId}/regenerate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      expect(response.status).toBe(402)
      const data = await response.json()

      expect(data.error.code).toBe('INSUFFICIENT_CREDITS')
      expect(data.error.message).toContain('Current balance: 0')
    })

    it('should reject regeneration of non-existent generation', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000'

      const response = await fetch(`http://localhost:3000/api/generations/${fakeId}/regenerate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      })

      expect(response.status).toBe(404)
      const data = await response.json()

      expect(data.error.code).toBe('GENERATION_NOT_FOUND')
    })

    it("should reject regeneration of another user's generation", async () => {
      // Create another user
      const { data: otherAuthData } = await supabase.auth.admin.createUser({
        email: `test-other-${Date.now()}@example.com`,
        password: 'TestPassword123!',
        email_confirm: true,
      })

      const { data: otherSessionData } = await supabase.auth.signInWithPassword({
        email: otherAuthData.user!.email!,
        password: 'TestPassword123!',
      })
      const otherToken = otherSessionData.session?.access_token || ''

      // Try to regenerate with other user's token
      const response = await fetch(
        `http://localhost:3000/api/generations/${testGenerationId}/regenerate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${otherToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      expect(response.status).toBe(403)
      const data = await response.json()

      expect(data.error.code).toBe('FORBIDDEN')

      // Clean up
      await supabase.auth.admin.deleteUser(otherAuthData.user!.id)
    })

    it('should require authentication', async () => {
      const response = await fetch(
        `http://localhost:3000/api/generations/${testGenerationId}/regenerate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )

      expect(response.status).toBe(401)
      const data = await response.json()

      expect(data.error.code).toBe('UNAUTHORIZED')
    })
  })
})
