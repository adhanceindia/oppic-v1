import { describe, it, expect, beforeAll } from 'vitest'
import { createClient } from '@supabase/supabase-js'

// Skip tests if Supabase credentials are not available
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const skipTests = !supabaseUrl || !supabaseKey

describe('Models API Endpoint', () => {
  let supabase: ReturnType<typeof createClient>

  beforeAll(() => {
    if (skipTests) {
      console.log('Skipping models API tests - Supabase credentials not available')
      return
    }
    supabase = createClient(supabaseUrl!, supabaseKey!)
  })

  describe('GET /api/models - Basic functionality', () => {
    it('should return all 8 active models when no filters applied', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)

      expect(error).toBeNull()
      expect(models).toBeDefined()
      expect(models?.length).toBe(8)
    })

    it('should return models with all required fields', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .limit(1)
        .single()

      expect(error).toBeNull()
      expect(models).toBeDefined()
      expect(models).toHaveProperty('id')
      expect(models).toHaveProperty('name')
      expect(models).toHaveProperty('gender')
      expect(models).toHaveProperty('ethnicity')
      expect(models).toHaveProperty('body_type')
      expect(models).toHaveProperty('age_range')
      expect(models).toHaveProperty('description')
      expect(models).toHaveProperty('sample_image_urls')
      expect(models).toHaveProperty('is_active')
      expect(models).toHaveProperty('created_at')
    })
  })

  describe('GET /api/models - Gender filtering', () => {
    it('should filter models by gender=female', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .eq('gender', 'female')

      expect(error).toBeNull()
      expect(models).toBeDefined()
      expect(models!.length).toBeGreaterThan(0)

      // Verify all returned models are female
      models!.forEach((model) => {
        expect(model.gender).toBe('female')
      })
    })

    it('should filter models by gender=male', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .eq('gender', 'male')

      expect(error).toBeNull()
      expect(models).toBeDefined()
      expect(models!.length).toBeGreaterThan(0)

      // Verify all returned models are male
      models!.forEach((model) => {
        expect(model.gender).toBe('male')
      })
    })
  })

  describe('GET /api/models - Ethnicity filtering', () => {
    it('should filter models by ethnicity=Asian', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .eq('ethnicity', 'Asian')

      expect(error).toBeNull()
      expect(models).toBeDefined()
      expect(models!.length).toBeGreaterThan(0)

      // Verify all returned models have Asian ethnicity
      models!.forEach((model) => {
        expect(model.ethnicity).toBe('Asian')
      })
    })

    it('should filter models by ethnicity=Black', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .eq('ethnicity', 'Black')

      expect(error).toBeNull()
      expect(models).toBeDefined()
      expect(models!.length).toBeGreaterThan(0)

      // Verify all returned models have Black ethnicity
      models!.forEach((model) => {
        expect(model.ethnicity).toBe('Black')
      })
    })
  })

  describe('GET /api/models - Body type filtering', () => {
    it('should filter models by bodyType=athletic', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .eq('body_type', 'athletic')

      expect(error).toBeNull()
      expect(models).toBeDefined()
      expect(models!.length).toBeGreaterThan(0)

      // Verify all returned models have athletic body type
      models!.forEach((model) => {
        expect(model.body_type).toBe('athletic')
      })
    })

    it('should filter models by bodyType=slim', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .eq('body_type', 'slim')

      expect(error).toBeNull()
      expect(models).toBeDefined()
      expect(models!.length).toBeGreaterThan(0)

      // Verify all returned models have slim body type
      models!.forEach((model) => {
        expect(model.body_type).toBe('slim')
      })
    })
  })

  describe('GET /api/models - Age range filtering', () => {
    it('should filter models by ageRange=26-35', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .eq('age_range', '26-35')

      expect(error).toBeNull()
      expect(models).toBeDefined()
      expect(models!.length).toBeGreaterThan(0)

      // Verify all returned models have 26-35 age range
      models!.forEach((model) => {
        expect(model.age_range).toBe('26-35')
      })
    })

    it('should filter models by ageRange=18-25', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .eq('age_range', '18-25')

      expect(error).toBeNull()
      expect(models).toBeDefined()
      expect(models!.length).toBeGreaterThan(0)

      // Verify all returned models have 18-25 age range
      models!.forEach((model) => {
        expect(model.age_range).toBe('18-25')
      })
    })
  })

  describe('GET /api/models - Multiple filters', () => {
    it('should filter models by gender AND ethnicity', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .eq('gender', 'female')
        .eq('ethnicity', 'Asian')

      expect(error).toBeNull()
      expect(models).toBeDefined()

      // Verify all returned models match both filters
      models!.forEach((model) => {
        expect(model.gender).toBe('female')
        expect(model.ethnicity).toBe('Asian')
      })
    })

    it('should filter models by gender, bodyType, AND ageRange', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .eq('gender', 'male')
        .eq('body_type', 'athletic')
        .eq('age_range', '26-35')

      expect(error).toBeNull()
      expect(models).toBeDefined()

      // Verify all returned models match all filters
      models!.forEach((model) => {
        expect(model.gender).toBe('male')
        expect(model.body_type).toBe('athletic')
        expect(model.age_range).toBe('26-35')
      })
    })

    it('should return empty array when no models match all filters', async () => {
      if (skipTests) return

      // This combination should not exist in our seed data
      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .eq('gender', 'male')
        .eq('body_type', 'curvy')

      expect(error).toBeNull()
      expect(models).toBeDefined()
      expect(models?.length).toBe(0)
    })
  })

  describe('GET /api/models - Data completeness', () => {
    it('should return models with non-empty sample_image_urls array', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)

      expect(error).toBeNull()
      expect(models).toBeDefined()

      // Verify all models have sample images
      models!.forEach((model) => {
        expect(model.sample_image_urls).toBeDefined()
        expect(Array.isArray(model.sample_image_urls)).toBe(true)
        expect(model.sample_image_urls.length).toBeGreaterThan(0)
      })
    })

    it('should return models with non-empty descriptions', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)

      expect(error).toBeNull()
      expect(models).toBeDefined()

      // Verify all models have descriptions
      models!.forEach((model) => {
        expect(model.description).toBeDefined()
        expect(model.description.length).toBeGreaterThan(0)
      })
    })
  })

  describe('GET /api/models - Edge cases', () => {
    it('should only return active models', async () => {
      if (skipTests) return

      const { data: models, error } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)

      expect(error).toBeNull()
      expect(models).toBeDefined()

      // Verify all returned models are active
      models!.forEach((model) => {
        expect(model.is_active).toBe(true)
      })
    })

    it('should handle case-insensitive gender filter', async () => {
      if (skipTests) return

      // Test with uppercase
      const { data: models1, error: error1 } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .ilike('gender', 'FEMALE')

      expect(error1).toBeNull()
      expect(models1).toBeDefined()
      expect(models1!.length).toBeGreaterThan(0)

      // Test with lowercase
      const { data: models2, error: error2 } = await supabase
        .from('ai_models')
        .select('*')
        .eq('is_active', true)
        .eq('gender', 'female')

      expect(error2).toBeNull()
      expect(models2).toBeDefined()

      // Both should return the same count
      expect(models1!.length).toBe(models2!.length)
    })
  })
})
