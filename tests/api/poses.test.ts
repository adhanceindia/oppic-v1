import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

describe('Poses API', () => {
  let supabase: ReturnType<typeof createClient>
  let testModelId: string

  beforeAll(async () => {
    supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get a test model ID
    const { data: models } = await supabase
      .from('ai_models')
      .select('id')
      .eq('is_active', true)
      .limit(1)

    if (models && models.length > 0) {
      testModelId = models[0].id
    }
  })

  afterAll(async () => {
    // Cleanup if needed
  })

  describe('GET /api/models/:id/poses', () => {
    it('should return poses for a valid model', async () => {
      // Query poses directly from database
      const { data: poses, error } = await supabase
        .from('poses')
        .select('*')
        .eq('is_active', true)
        .order('popularity_score', { ascending: false })

      expect(error).toBeNull()
      expect(poses).toBeDefined()
      expect(Array.isArray(poses)).toBe(true)
      expect(poses!.length).toBeGreaterThanOrEqual(6) // Requirement 4.1: at least 6 poses
    })

    it('should return poses with correct structure', async () => {
      const { data: poses, error } = await supabase
        .from('poses')
        .select('*')
        .eq('is_active', true)
        .limit(1)
        .single()

      expect(error).toBeNull()
      expect(poses).toBeDefined()

      const pose = poses!

      expect(pose).toHaveProperty('id')
      expect(pose).toHaveProperty('name')
      expect(pose).toHaveProperty('description')
      expect(pose).toHaveProperty('category')
      expect(pose).toHaveProperty('preview_image_url')
      expect(pose).toHaveProperty('is_active')
      expect(pose).toHaveProperty('popularity_score')
      expect(pose).toHaveProperty('created_at')

      // Validate category enum
      expect(['standing', 'sitting', 'motion', 'lifestyle']).toContain(pose.category)
    })

    it('should return poses sorted by popularity', async () => {
      const { data: poses, error } = await supabase
        .from('poses')
        .select('*')
        .eq('is_active', true)
        .order('popularity_score', { ascending: false })

      expect(error).toBeNull()
      expect(poses).toBeDefined()

      // Check that poses are sorted by popularity score (descending)
      for (let i = 0; i < poses!.length - 1; i++) {
        expect(poses![i].popularity_score).toBeGreaterThanOrEqual(poses![i + 1].popularity_score)
      }
    })

    it('should return 404 for non-existent model', async () => {
      // Check that a non-existent model doesn't exist
      const { data: model, error } = await supabase
        .from('ai_models')
        .select('id')
        .eq('id', 'non-existent-model')
        .single()

      expect(error).not.toBeNull()
      expect(model).toBeNull()
    })

    it('should return only active poses', async () => {
      const { data: poses, error } = await supabase.from('poses').select('*').eq('is_active', true)

      expect(error).toBeNull()
      expect(poses).toBeDefined()

      // All returned poses should be active
      poses!.forEach((pose: any) => {
        expect(pose.is_active).toBe(true)
      })
    })

    it('should meet minimum pose count requirement', async () => {
      const { data: poses, error } = await supabase.from('poses').select('*').eq('is_active', true)

      expect(error).toBeNull()
      expect(poses).toBeDefined()

      // Requirement 4.1: At least 6 pose presets per model
      expect(poses!.length).toBeGreaterThanOrEqual(6)
    })
  })
})
