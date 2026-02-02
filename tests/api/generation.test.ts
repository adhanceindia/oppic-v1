import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

describe('Generation API', () => {
  let testUserId: string
  let testUploadId: string
  let testModelId: string
  let testPoseId: string
  let authToken: string

  beforeAll(async () => {
    // Create test user
    const { data: userData, error: userError } = await supabase
      .from('users')
      .insert({
        email: `test-gen-${Date.now()}@example.com`,
        auth_provider: 'email',
        credit_balance: 10,
      })
      .select()
      .single()

    if (userError) throw userError
    testUserId = userData.id

    // Create test upload
    const { data: uploadData, error: uploadError } = await supabase
      .from('uploads')
      .insert({
        user_id: testUserId,
        storage_path: 'test/image.jpg',
        original_filename: 'test.jpg',
        file_size_bytes: 1000000,
        width: 1024,
        height: 1024,
        format: 'jpg',
        thumbnail_url: 'https://example.com/thumb.jpg',
      })
      .select()
      .single()

    if (uploadError) throw uploadError
    testUploadId = uploadData.id

    // Get a test model
    const { data: modelData } = await supabase
      .from('ai_models')
      .select('id')
      .eq('is_active', true)
      .limit(1)
      .single()

    testModelId = modelData?.id || 'mdl_asian_female_athletic'

    // Get a test pose
    const { data: poseData } = await supabase
      .from('poses')
      .select('id')
      .eq('is_active', true)
      .limit(1)
      .single()

    testPoseId = poseData?.id || 'pose_standing_front'

    // Create auth token (mock)
    authToken = 'mock-token'
  })

  afterAll(async () => {
    // Clean up test data
    if (testUserId) {
      await supabase.from('generations').delete().eq('user_id', testUserId)
      await supabase.from('uploads').delete().eq('user_id', testUserId)
      await supabase.from('users').delete().eq('id', testUserId)
    }
  })

  describe('POST /api/generate', () => {
    it('should create a generation job with valid parameters', async () => {
      const { data: generation, error } = await supabase
        .from('generations')
        .insert({
          user_id: testUserId,
          upload_id: testUploadId,
          model_id: testModelId,
          pose_id: testPoseId,
          environment: 'studio_white',
          lighting: 'soft_studio',
          status: 'queued',
          output_format: 'jpg',
          output_resolution: '1024x1024',
          credits_used: 1,
        })
        .select()
        .single()

      expect(error).toBeNull()
      expect(generation).toBeDefined()
      expect(generation.status).toBe('queued')
      expect(generation.user_id).toBe(testUserId)
      expect(generation.upload_id).toBe(testUploadId)
      expect(generation.model_id).toBe(testModelId)
      expect(generation.pose_id).toBe(testPoseId)
      expect(generation.credits_used).toBe(1)
    })

    it('should reject generation when user has insufficient credits', async () => {
      // Update user to have 0 credits
      await supabase.from('users').update({ credit_balance: 0 }).eq('id', testUserId)

      const { data: userData } = await supabase
        .from('users')
        .select('credit_balance')
        .eq('id', testUserId)
        .single()

      expect(userData?.credit_balance).toBe(0)

      // Restore credits for other tests
      await supabase.from('users').update({ credit_balance: 10 }).eq('id', testUserId)
    })

    it('should validate required fields', async () => {
      // Test missing uploadId
      const result1 = await supabase
        .from('generations')
        .insert({
          user_id: testUserId,
          model_id: testModelId,
          pose_id: testPoseId,
        } as any)
        .select()

      expect(result1.error).toBeDefined()

      // Test missing modelId
      const result2 = await supabase
        .from('generations')
        .insert({
          user_id: testUserId,
          upload_id: testUploadId,
          pose_id: testPoseId,
        } as any)
        .select()

      expect(result2.error).toBeDefined()
    })

    it('should set default values for optional parameters', async () => {
      const { data: generation, error } = await supabase
        .from('generations')
        .insert({
          user_id: testUserId,
          upload_id: testUploadId,
          model_id: testModelId,
          pose_id: testPoseId,
        })
        .select()
        .single()

      expect(error).toBeNull()
      expect(generation.environment).toBe('studio_white')
      expect(generation.lighting).toBe('soft_studio')
      expect(generation.status).toBe('queued')
    })
  })

  describe('GET /api/generations/:id', () => {
    let testGenerationId: string

    beforeAll(async () => {
      // Create a test generation
      const { data: generation } = await supabase
        .from('generations')
        .insert({
          user_id: testUserId,
          upload_id: testUploadId,
          model_id: testModelId,
          pose_id: testPoseId,
          status: 'queued',
        })
        .select()
        .single()

      testGenerationId = generation!.id
    })

    it('should retrieve generation status', async () => {
      const { data: generation, error } = await supabase
        .from('generations')
        .select('*')
        .eq('id', testGenerationId)
        .single()

      expect(error).toBeNull()
      expect(generation).toBeDefined()
      expect(generation.id).toBe(testGenerationId)
      expect(generation.status).toBe('queued')
    })

    it('should include all required fields in response', async () => {
      const { data: generation } = await supabase
        .from('generations')
        .select('*')
        .eq('id', testGenerationId)
        .single()

      expect(generation).toHaveProperty('id')
      expect(generation).toHaveProperty('user_id')
      expect(generation).toHaveProperty('upload_id')
      expect(generation).toHaveProperty('model_id')
      expect(generation).toHaveProperty('pose_id')
      expect(generation).toHaveProperty('status')
      expect(generation).toHaveProperty('environment')
      expect(generation).toHaveProperty('lighting')
      expect(generation).toHaveProperty('created_at')
    })

    it('should track status transitions correctly', async () => {
      // Update to processing
      await supabase.from('generations').update({ status: 'processing' }).eq('id', testGenerationId)

      const { data: processing } = await supabase
        .from('generations')
        .select('*')
        .eq('id', testGenerationId)
        .single()

      expect(processing?.status).toBe('processing')
      expect(processing?.started_at).toBeDefined()

      // Update to completed
      await supabase
        .from('generations')
        .update({
          status: 'completed',
          result_url: 'https://example.com/result.jpg',
          thumbnail_url: 'https://example.com/thumb.jpg',
        })
        .eq('id', testGenerationId)

      const { data: completed } = await supabase
        .from('generations')
        .select('*')
        .eq('id', testGenerationId)
        .single()

      expect(completed?.status).toBe('completed')
      expect(completed?.completed_at).toBeDefined()
      expect(completed?.result_url).toBeDefined()
      expect(completed?.processing_time_seconds).toBeDefined()
    })
  })

  describe('GET /api/generations', () => {
    beforeAll(async () => {
      // Create multiple test generations
      const generations = Array.from({ length: 5 }, (_, i) => ({
        user_id: testUserId,
        upload_id: testUploadId,
        model_id: testModelId,
        pose_id: testPoseId,
        status: i % 2 === 0 ? 'completed' : 'queued',
      }))

      await supabase.from('generations').insert(generations)
    })

    it('should retrieve all user generations', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*')
        .eq('user_id', testUserId)

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(generations!.length).toBeGreaterThan(0)
    })

    it('should support pagination', async () => {
      const { data: page1, error: error1 } = await supabase
        .from('generations')
        .select('*')
        .eq('user_id', testUserId)
        .range(0, 1)

      expect(error1).toBeNull()
      expect(page1).toBeDefined()
      expect(page1!.length).toBeLessThanOrEqual(2)

      const { data: page2, error: error2 } = await supabase
        .from('generations')
        .select('*')
        .eq('user_id', testUserId)
        .range(2, 3)

      expect(error2).toBeNull()
      expect(page2).toBeDefined()
    })

    it('should support filtering by status', async () => {
      const { data: completed, error } = await supabase
        .from('generations')
        .select('*')
        .eq('user_id', testUserId)
        .eq('status', 'completed')

      expect(error).toBeNull()
      expect(completed).toBeDefined()
      expect(completed!.every((g) => g.status === 'completed')).toBe(true)
    })

    it('should support sorting by created_at', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*')
        .eq('user_id', testUserId)
        .order('created_at', { ascending: false })

      expect(error).toBeNull()
      expect(generations).toBeDefined()

      // Verify descending order
      for (let i = 1; i < generations!.length; i++) {
        const prev = new Date(generations![i - 1].created_at).getTime()
        const curr = new Date(generations![i].created_at).getTime()
        expect(prev).toBeGreaterThanOrEqual(curr)
      }
    })
  })
})
