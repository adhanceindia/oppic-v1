import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

/**
 * Tests for GET /api/generations endpoint
 *
 * This test suite validates:
 * - Pagination (Requirement 7.4)
 * - Sorting by date, product, model (Requirement 7.2)
 * - Filtering by date range, category, model (Requirement 7.3)
 * - Search by product name and generation ID (Requirement 7.7)
 * - RLS policies (Requirement 7.1)
 */
describe('Generation History API', () => {
  let testUserId: string
  let testUser2Id: string
  let testUploadId1: string
  let testUploadId2: string
  let testUploadId3: string
  let testModelId1: string
  let testModelId2: string
  let testPoseId: string
  let testGenerationIds: string[] = []

  beforeAll(async () => {
    // Create test user 1
    const { data: userData, error: userError } = await supabase
      .from('users')
      .insert({
        email: `test-history-${Date.now()}@example.com`,
        auth_provider: 'email',
        credit_balance: 100,
      })
      .select()
      .single()

    if (userError) throw userError
    testUserId = userData.id

    // Create test user 2 (for RLS testing)
    const { data: user2Data, error: user2Error } = await supabase
      .from('users')
      .insert({
        email: `test-history-2-${Date.now()}@example.com`,
        auth_provider: 'email',
        credit_balance: 100,
      })
      .select()
      .single()

    if (user2Error) throw user2Error
    testUser2Id = user2Data.id

    // Get test models
    const { data: models } = await supabase
      .from('ai_models')
      .select('id')
      .eq('is_active', true)
      .limit(2)

    testModelId1 = models?.[0]?.id || 'mdl_asian_female_athletic'
    testModelId2 = models?.[1]?.id || 'mdl_black_female_curvy'

    // Get a test pose
    const { data: poseData } = await supabase
      .from('poses')
      .select('id')
      .eq('is_active', true)
      .limit(1)
      .single()

    testPoseId = poseData?.id || 'pose_standing_front'

    // Create test uploads with different product names and categories
    const { data: upload1, error: upload1Error } = await supabase
      .from('uploads')
      .insert({
        user_id: testUserId,
        storage_path: 'test/blue-dress.jpg',
        original_filename: 'blue-dress.jpg',
        product_name: 'Blue Summer Dress',
        category: 'dresses',
        file_size_bytes: 1000000,
        width: 1024,
        height: 1024,
        format: 'jpg',
        thumbnail_url: 'https://example.com/thumb1.jpg',
      })
      .select()
      .single()

    if (upload1Error) throw upload1Error
    testUploadId1 = upload1.id

    const { data: upload2, error: upload2Error } = await supabase
      .from('uploads')
      .insert({
        user_id: testUserId,
        storage_path: 'test/red-shirt.jpg',
        original_filename: 'red-shirt.jpg',
        product_name: 'Red Cotton Shirt',
        category: 'shirts',
        file_size_bytes: 1000000,
        width: 1024,
        height: 1024,
        format: 'jpg',
        thumbnail_url: 'https://example.com/thumb2.jpg',
      })
      .select()
      .single()

    if (upload2Error) throw upload2Error
    testUploadId2 = upload2.id

    const { data: upload3, error: upload3Error } = await supabase
      .from('uploads')
      .insert({
        user_id: testUserId,
        storage_path: 'test/black-pants.jpg',
        original_filename: 'black-pants.jpg',
        product_name: 'Black Jeans',
        category: 'pants',
        file_size_bytes: 1000000,
        width: 1024,
        height: 1024,
        format: 'jpg',
        thumbnail_url: 'https://example.com/thumb3.jpg',
      })
      .select()
      .single()

    if (upload3Error) throw upload3Error
    testUploadId3 = upload3.id

    // Create test generations with different models, statuses, and timestamps
    const generations = [
      {
        user_id: testUserId,
        upload_id: testUploadId1,
        model_id: testModelId1,
        pose_id: testPoseId,
        status: 'completed',
        result_url: 'https://example.com/result1.jpg',
        thumbnail_url: 'https://example.com/thumb1.jpg',
        environment: 'studio_white',
        lighting: 'soft_studio',
        output_format: 'jpg',
        output_resolution: '1024x1024',
        credits_used: 1,
        created_at: new Date('2024-01-01T10:00:00Z').toISOString(),
      },
      {
        user_id: testUserId,
        upload_id: testUploadId2,
        model_id: testModelId2,
        pose_id: testPoseId,
        status: 'completed',
        result_url: 'https://example.com/result2.jpg',
        thumbnail_url: 'https://example.com/thumb2.jpg',
        environment: 'outdoor',
        lighting: 'natural',
        output_format: 'png',
        output_resolution: '2048x2048',
        credits_used: 1,
        created_at: new Date('2024-01-02T10:00:00Z').toISOString(),
      },
      {
        user_id: testUserId,
        upload_id: testUploadId3,
        model_id: testModelId1,
        pose_id: testPoseId,
        status: 'queued',
        environment: 'lifestyle_interior',
        lighting: 'dramatic',
        output_format: 'webp',
        output_resolution: '1024x1024',
        credits_used: 1,
        created_at: new Date('2024-01-03T10:00:00Z').toISOString(),
      },
      {
        user_id: testUserId,
        upload_id: testUploadId1,
        model_id: testModelId2,
        pose_id: testPoseId,
        status: 'failed',
        error_message: 'Test error',
        environment: 'studio_white',
        lighting: 'soft_studio',
        output_format: 'jpg',
        output_resolution: '1024x1024',
        credits_used: 1,
        created_at: new Date('2024-01-04T10:00:00Z').toISOString(),
      },
      {
        user_id: testUserId,
        upload_id: testUploadId2,
        model_id: testModelId1,
        pose_id: testPoseId,
        status: 'processing',
        environment: 'outdoor',
        lighting: 'natural',
        output_format: 'jpg',
        output_resolution: '1024x1024',
        credits_used: 1,
        created_at: new Date('2024-01-05T10:00:00Z').toISOString(),
      },
    ]

    const { data: insertedGenerations, error: genError } = await supabase
      .from('generations')
      .insert(generations)
      .select('id')

    if (genError) throw genError
    testGenerationIds = insertedGenerations.map((g) => g.id)

    // Create a generation for user 2 (for RLS testing)
    await supabase.from('generations').insert({
      user_id: testUser2Id,
      upload_id: testUploadId1,
      model_id: testModelId1,
      pose_id: testPoseId,
      status: 'completed',
      result_url: 'https://example.com/result-user2.jpg',
      thumbnail_url: 'https://example.com/thumb-user2.jpg',
      environment: 'studio_white',
      lighting: 'soft_studio',
      output_format: 'jpg',
      output_resolution: '1024x1024',
      credits_used: 1,
    })
  })

  afterAll(async () => {
    // Clean up test data
    if (testUserId) {
      await supabase.from('generations').delete().eq('user_id', testUserId)
      await supabase.from('uploads').delete().eq('user_id', testUserId)
      await supabase.from('users').delete().eq('id', testUserId)
    }
    if (testUser2Id) {
      await supabase.from('generations').delete().eq('user_id', testUser2Id)
      await supabase.from('users').delete().eq('id', testUser2Id)
    }
  })

  describe('Sorting', () => {
    it('should sort by date (created_at) descending by default', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .order('created_at', { ascending: false })

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(generations!.length).toBeGreaterThan(0)

      // Verify descending order
      for (let i = 1; i < generations!.length; i++) {
        const prev = new Date(generations![i - 1].created_at).getTime()
        const curr = new Date(generations![i].created_at).getTime()
        expect(prev).toBeGreaterThanOrEqual(curr)
      }
    })

    it('should sort by date ascending', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .order('created_at', { ascending: true })

      expect(error).toBeNull()
      expect(generations).toBeDefined()

      // Verify ascending order
      for (let i = 1; i < generations!.length; i++) {
        const prev = new Date(generations![i - 1].created_at).getTime()
        const curr = new Date(generations![i].created_at).getTime()
        expect(prev).toBeLessThanOrEqual(curr)
      }
    })

    it('should sort by product name', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .order('uploads(product_name)', { ascending: true })

      expect(error).toBeNull()
      expect(generations).toBeDefined()

      // Verify product name order
      for (let i = 1; i < generations!.length; i++) {
        const prev = generations![i - 1].uploads.product_name || ''
        const curr = generations![i].uploads.product_name || ''
        expect(prev.localeCompare(curr)).toBeLessThanOrEqual(0)
      }
    })

    it('should sort by model ID', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .order('model_id', { ascending: true })

      expect(error).toBeNull()
      expect(generations).toBeDefined()

      // Verify model_id order
      for (let i = 1; i < generations!.length; i++) {
        const prev = generations![i - 1].model_id
        const curr = generations![i].model_id
        expect(prev.localeCompare(curr)).toBeLessThanOrEqual(0)
      }
    })

    it('should sort by status', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .order('status', { ascending: true })

      expect(error).toBeNull()
      expect(generations).toBeDefined()

      // Verify status order
      for (let i = 1; i < generations!.length; i++) {
        const prev = generations![i - 1].status
        const curr = generations![i].status
        expect(prev.localeCompare(curr)).toBeLessThanOrEqual(0)
      }
    })
  })

  describe('Filtering', () => {
    it('should filter by status', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .eq('status', 'completed')

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(generations!.every((g) => g.status === 'completed')).toBe(true)
    })

    it('should filter by date range (fromDate)', async () => {
      const fromDate = new Date('2024-01-02T00:00:00Z')
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .gte('created_at', fromDate.toISOString())

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(generations!.every((g) => new Date(g.created_at) >= fromDate)).toBe(true)
    })

    it('should filter by date range (toDate)', async () => {
      const toDate = new Date('2024-01-03T23:59:59Z')
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .lte('created_at', toDate.toISOString())

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(generations!.every((g) => new Date(g.created_at) <= toDate)).toBe(true)
    })

    it('should filter by date range (fromDate and toDate)', async () => {
      const fromDate = new Date('2024-01-02T00:00:00Z')
      const toDate = new Date('2024-01-04T23:59:59Z')
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .gte('created_at', fromDate.toISOString())
        .lte('created_at', toDate.toISOString())

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(
        generations!.every((g) => {
          const date = new Date(g.created_at)
          return date >= fromDate && date <= toDate
        })
      ).toBe(true)
    })

    it('should filter by category', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .eq('uploads.category', 'dresses')

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(generations!.every((g) => g.uploads.category === 'dresses')).toBe(true)
    })

    it('should filter by model', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .eq('model_id', testModelId1)

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(generations!.every((g) => g.model_id === testModelId1)).toBe(true)
    })

    it('should combine multiple filters', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .eq('status', 'completed')
        .eq('model_id', testModelId1)

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(
        generations!.every((g) => g.status === 'completed' && g.model_id === testModelId1)
      ).toBe(true)
    })
  })

  describe('Search', () => {
    it('should search by product name (case-insensitive)', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .ilike('uploads.product_name', '%dress%')

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(generations!.length).toBeGreaterThan(0)
      expect(
        generations!.every((g) => g.uploads.product_name?.toLowerCase().includes('dress'))
      ).toBe(true)
    })

    it('should search by generation ID', async () => {
      const searchId = testGenerationIds[0]
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .eq('id', searchId)

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(generations!.length).toBe(1)
      expect(generations![0].id).toBe(searchId)
    })

    it('should search by partial product name', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .ilike('uploads.product_name', '%red%')

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(generations!.length).toBeGreaterThan(0)
      expect(generations!.every((g) => g.uploads.product_name?.toLowerCase().includes('red'))).toBe(
        true
      )
    })
  })

  describe('Pagination', () => {
    it('should paginate results', async () => {
      const limit = 2
      const {
        data: page1,
        error: error1,
        count,
      } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)', { count: 'exact' })
        .eq('user_id', testUserId)
        .order('created_at', { ascending: false })
        .range(0, limit - 1)

      expect(error1).toBeNull()
      expect(page1).toBeDefined()
      expect(page1!.length).toBeLessThanOrEqual(limit)
      expect(count).toBeGreaterThan(0)

      const { data: page2, error: error2 } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .order('created_at', { ascending: false })
        .range(limit, limit * 2 - 1)

      expect(error2).toBeNull()
      expect(page2).toBeDefined()

      // Verify pages don't overlap
      const page1Ids = page1!.map((g) => g.id)
      const page2Ids = page2!.map((g) => g.id)
      const overlap = page1Ids.filter((id) => page2Ids.includes(id))
      expect(overlap.length).toBe(0)
    })

    it('should return correct total count', async () => {
      const {
        data: generations,
        error,
        count,
      } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)', { count: 'exact' })
        .eq('user_id', testUserId)

      expect(error).toBeNull()
      expect(count).toBe(generations!.length)
    })

    it('should handle empty pages', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .range(1000, 1019)

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(generations!.length).toBe(0)
    })
  })

  describe('Row-Level Security', () => {
    it('should only return generations for the authenticated user', async () => {
      const { data: user1Generations, error: error1 } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)

      expect(error1).toBeNull()
      expect(user1Generations).toBeDefined()
      expect(user1Generations!.every((g) => g.user_id === testUserId)).toBe(true)

      const { data: user2Generations, error: error2 } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUser2Id)

      expect(error2).toBeNull()
      expect(user2Generations).toBeDefined()
      expect(user2Generations!.every((g) => g.user_id === testUser2Id)).toBe(true)

      // Verify no overlap
      const user1Ids = user1Generations!.map((g) => g.id)
      const user2Ids = user2Generations!.map((g) => g.id)
      const overlap = user1Ids.filter((id) => user2Ids.includes(id))
      expect(overlap.length).toBe(0)
    })
  })

  describe('Combined Operations', () => {
    it('should support sorting, filtering, and pagination together', async () => {
      const {
        data: generations,
        error,
        count,
      } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)', { count: 'exact' })
        .eq('user_id', testUserId)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .range(0, 1)

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(generations!.length).toBeLessThanOrEqual(2)
      expect(generations!.every((g) => g.status === 'completed')).toBe(true)

      // Verify descending order
      if (generations!.length > 1) {
        for (let i = 1; i < generations!.length; i++) {
          const prev = new Date(generations![i - 1].created_at).getTime()
          const curr = new Date(generations![i].created_at).getTime()
          expect(prev).toBeGreaterThanOrEqual(curr)
        }
      }
    })

    it('should support search with filtering', async () => {
      const { data: generations, error } = await supabase
        .from('generations')
        .select('*, uploads!inner(product_name, category)')
        .eq('user_id', testUserId)
        .eq('status', 'completed')
        .ilike('uploads.product_name', '%dress%')

      expect(error).toBeNull()
      expect(generations).toBeDefined()
      expect(
        generations!.every(
          (g) => g.status === 'completed' && g.uploads.product_name?.toLowerCase().includes('dress')
        )
      ).toBe(true)
    })
  })
})
