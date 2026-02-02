/**
 * Unit tests for JSON serialization utilities
 *
 * Tests serialization and deserialization with schema validation
 * for generation metadata, user preferences, and model data.
 *
 * Requirements: 16.1, 16.2, 16.3
 */

import { describe, it, expect } from 'vitest'
import {
  serializeGenerationMetadata,
  deserializeGenerationMetadata,
  serializeUserPreferences,
  deserializeUserPreferences,
  serializeModelData,
  deserializeModelData,
  serialize,
  deserialize,
  type GenerationMetadata,
  type UserPreferences,
  type ModelData,
} from '@/lib/serialization'

describe('GenerationMetadata Serialization', () => {
  const validMetadata: GenerationMetadata = {
    uploadId: '123e4567-e89b-12d3-a456-426614174000',
    modelId: 'mdl_asian_female_athletic',
    poseId: 'pose_standing_front',
    environment: 'studio_white',
    lighting: 'soft_studio',
    outputFormat: 'jpg',
    outputResolution: '1024x1024',
  }

  describe('serializeGenerationMetadata', () => {
    it('should serialize valid generation metadata', () => {
      const result = serializeGenerationMetadata(validMetadata)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toBeDefined()
        expect(typeof result.data).toBe('string')
        // Verify it's valid JSON
        expect(() => JSON.parse(result.data)).not.toThrow()
      }
    })

    it('should serialize metadata with optional fields', () => {
      const metadataWithOptional: GenerationMetadata = {
        ...validMetadata,
        seed: 42,
        timestamp: '2024-01-01T00:00:00Z',
      }

      const result = serializeGenerationMetadata(metadataWithOptional)

      expect(result.success).toBe(true)
      if (result.success) {
        const parsed = JSON.parse(result.data)
        expect(parsed.seed).toBe(42)
        expect(parsed.timestamp).toBe('2024-01-01T00:00:00Z')
      }
    })

    it('should preserve all field values', () => {
      const result = serializeGenerationMetadata(validMetadata)

      expect(result.success).toBe(true)
      if (result.success) {
        const parsed = JSON.parse(result.data)
        expect(parsed.uploadId).toBe(validMetadata.uploadId)
        expect(parsed.modelId).toBe(validMetadata.modelId)
        expect(parsed.poseId).toBe(validMetadata.poseId)
        expect(parsed.environment).toBe(validMetadata.environment)
        expect(parsed.lighting).toBe(validMetadata.lighting)
        expect(parsed.outputFormat).toBe(validMetadata.outputFormat)
        expect(parsed.outputResolution).toBe(validMetadata.outputResolution)
      }
    })
  })

  describe('deserializeGenerationMetadata', () => {
    it('should deserialize valid JSON', () => {
      const json = JSON.stringify(validMetadata)
      const result = deserializeGenerationMetadata(json)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toEqual(validMetadata)
      }
    })

    it('should reject invalid JSON', () => {
      const result = deserializeGenerationMetadata('invalid json')

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('DESERIALIZATION_ERROR')
        expect(result.error.message).toContain('Failed to parse JSON')
      }
    })

    it('should reject missing required fields', () => {
      const incomplete = { uploadId: '123', modelId: 'mdl_test' }
      const json = JSON.stringify(incomplete)
      const result = deserializeGenerationMetadata(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
      }
    })

    it('should reject invalid environment value', () => {
      const invalid = { ...validMetadata, environment: 'invalid_env' }
      const json = JSON.stringify(invalid)
      const result = deserializeGenerationMetadata(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('environment')
        expect(result.error.details?.field).toBe('environment')
      }
    })

    it('should reject invalid lighting value', () => {
      const invalid = { ...validMetadata, lighting: 'invalid_lighting' }
      const json = JSON.stringify(invalid)
      const result = deserializeGenerationMetadata(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('lighting')
      }
    })

    it('should reject invalid outputFormat value', () => {
      const invalid = { ...validMetadata, outputFormat: 'gif' }
      const json = JSON.stringify(invalid)
      const result = deserializeGenerationMetadata(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('outputFormat')
      }
    })

    it('should reject invalid outputResolution value', () => {
      const invalid = { ...validMetadata, outputResolution: '512x512' }
      const json = JSON.stringify(invalid)
      const result = deserializeGenerationMetadata(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('outputResolution')
      }
    })

    it('should reject invalid seed type', () => {
      const invalid = { ...validMetadata, seed: 'not a number' }
      const json = JSON.stringify(invalid)
      const result = deserializeGenerationMetadata(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('seed')
      }
    })

    it('should accept valid optional fields', () => {
      const withOptional = {
        ...validMetadata,
        seed: 42,
        timestamp: '2024-01-01T00:00:00Z',
      }
      const json = JSON.stringify(withOptional)
      const result = deserializeGenerationMetadata(json)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.seed).toBe(42)
        expect(result.data.timestamp).toBe('2024-01-01T00:00:00Z')
      }
    })
  })

  describe('Round-trip serialization', () => {
    it('should preserve data through serialize-deserialize cycle', () => {
      const serializeResult = serializeGenerationMetadata(validMetadata)
      expect(serializeResult.success).toBe(true)

      if (serializeResult.success) {
        const deserializeResult = deserializeGenerationMetadata(serializeResult.data)
        expect(deserializeResult.success).toBe(true)

        if (deserializeResult.success) {
          expect(deserializeResult.data).toEqual(validMetadata)
        }
      }
    })

    it('should preserve optional fields through round-trip', () => {
      const metadataWithOptional: GenerationMetadata = {
        ...validMetadata,
        seed: 12345,
        timestamp: '2024-01-15T10:30:00Z',
      }

      const serializeResult = serializeGenerationMetadata(metadataWithOptional)
      expect(serializeResult.success).toBe(true)

      if (serializeResult.success) {
        const deserializeResult = deserializeGenerationMetadata(serializeResult.data)
        expect(deserializeResult.success).toBe(true)

        if (deserializeResult.success) {
          expect(deserializeResult.data).toEqual(metadataWithOptional)
        }
      }
    })
  })
})

describe('UserPreferences Serialization', () => {
  const validPreferences: UserPreferences = {
    defaultEnvironment: 'studio_white',
    defaultLighting: 'soft_studio',
    defaultOutputFormat: 'jpg',
    defaultOutputResolution: '2048x2048',
    favoriteModels: ['mdl_asian_female_athletic', 'mdl_black_male_athletic'],
    recentModels: ['mdl_white_male_athletic'],
    notificationsEnabled: true,
    emailNotifications: false,
  }

  describe('serializeUserPreferences', () => {
    it('should serialize valid user preferences', () => {
      const result = serializeUserPreferences(validPreferences)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toBeDefined()
        expect(typeof result.data).toBe('string')
        expect(() => JSON.parse(result.data)).not.toThrow()
      }
    })

    it('should serialize empty preferences object', () => {
      const emptyPreferences: UserPreferences = {}
      const result = serializeUserPreferences(emptyPreferences)

      expect(result.success).toBe(true)
      if (result.success) {
        const parsed = JSON.parse(result.data)
        expect(parsed).toEqual({})
      }
    })

    it('should preserve boolean values', () => {
      const result = serializeUserPreferences(validPreferences)

      expect(result.success).toBe(true)
      if (result.success) {
        const parsed = JSON.parse(result.data)
        expect(parsed.notificationsEnabled).toBe(true)
        expect(parsed.emailNotifications).toBe(false)
      }
    })

    it('should preserve array values', () => {
      const result = serializeUserPreferences(validPreferences)

      expect(result.success).toBe(true)
      if (result.success) {
        const parsed = JSON.parse(result.data)
        expect(parsed.favoriteModels).toEqual(validPreferences.favoriteModels)
        expect(parsed.recentModels).toEqual(validPreferences.recentModels)
      }
    })
  })

  describe('deserializeUserPreferences', () => {
    it('should deserialize valid JSON', () => {
      const json = JSON.stringify(validPreferences)
      const result = deserializeUserPreferences(json)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toEqual(validPreferences)
      }
    })

    it('should reject invalid JSON', () => {
      const result = deserializeUserPreferences('not valid json')

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('DESERIALIZATION_ERROR')
      }
    })

    it('should reject invalid defaultEnvironment', () => {
      const invalid = { defaultEnvironment: 'invalid_env' }
      const json = JSON.stringify(invalid)
      const result = deserializeUserPreferences(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('defaultEnvironment')
      }
    })

    it('should reject invalid defaultLighting', () => {
      const invalid = { defaultLighting: 'invalid_lighting' }
      const json = JSON.stringify(invalid)
      const result = deserializeUserPreferences(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('defaultLighting')
      }
    })

    it('should reject non-array favoriteModels', () => {
      const invalid = { favoriteModels: 'not an array' }
      const json = JSON.stringify(invalid)
      const result = deserializeUserPreferences(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('favoriteModels')
      }
    })

    it('should reject favoriteModels with non-string elements', () => {
      const invalid = { favoriteModels: ['valid', 123, 'another'] }
      const json = JSON.stringify(invalid)
      const result = deserializeUserPreferences(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('favoriteModels')
      }
    })

    it('should reject non-boolean notificationsEnabled', () => {
      const invalid = { notificationsEnabled: 'yes' }
      const json = JSON.stringify(invalid)
      const result = deserializeUserPreferences(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('notificationsEnabled')
      }
    })

    it('should accept empty preferences object', () => {
      const json = JSON.stringify({})
      const result = deserializeUserPreferences(json)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toEqual({})
      }
    })

    it('should accept partial preferences', () => {
      const partial = {
        defaultEnvironment: 'outdoor' as const,
        notificationsEnabled: true,
      }
      const json = JSON.stringify(partial)
      const result = deserializeUserPreferences(json)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.defaultEnvironment).toBe('outdoor')
        expect(result.data.notificationsEnabled).toBe(true)
      }
    })
  })

  describe('Round-trip serialization', () => {
    it('should preserve data through serialize-deserialize cycle', () => {
      const serializeResult = serializeUserPreferences(validPreferences)
      expect(serializeResult.success).toBe(true)

      if (serializeResult.success) {
        const deserializeResult = deserializeUserPreferences(serializeResult.data)
        expect(deserializeResult.success).toBe(true)

        if (deserializeResult.success) {
          expect(deserializeResult.data).toEqual(validPreferences)
        }
      }
    })

    it('should preserve empty preferences through round-trip', () => {
      const emptyPreferences: UserPreferences = {}

      const serializeResult = serializeUserPreferences(emptyPreferences)
      expect(serializeResult.success).toBe(true)

      if (serializeResult.success) {
        const deserializeResult = deserializeUserPreferences(serializeResult.data)
        expect(deserializeResult.success).toBe(true)

        if (deserializeResult.success) {
          expect(deserializeResult.data).toEqual(emptyPreferences)
        }
      }
    })
  })
})

describe('ModelData Serialization', () => {
  const validModel: ModelData = {
    id: 'mdl_asian_female_athletic',
    name: 'Asian Female Athletic',
    gender: 'female',
    ethnicity: 'Asian',
    bodyType: 'athletic',
    ageRange: '26-35',
    description: 'Athletic build, age 26-35',
    sampleImageUrls: [
      'https://example.com/sample1.jpg',
      'https://example.com/sample2.jpg',
    ],
    isActive: true,
  }

  describe('serializeModelData', () => {
    it('should serialize valid model data', () => {
      const result = serializeModelData(validModel)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toBeDefined()
        expect(typeof result.data).toBe('string')
        expect(() => JSON.parse(result.data)).not.toThrow()
      }
    })

    it('should preserve all fields', () => {
      const result = serializeModelData(validModel)

      expect(result.success).toBe(true)
      if (result.success) {
        const parsed = JSON.parse(result.data)
        expect(parsed).toEqual(validModel)
      }
    })
  })

  describe('deserializeModelData', () => {
    it('should deserialize valid JSON', () => {
      const json = JSON.stringify(validModel)
      const result = deserializeModelData(json)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toEqual(validModel)
      }
    })

    it('should reject invalid JSON', () => {
      const result = deserializeModelData('invalid json')

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('DESERIALIZATION_ERROR')
      }
    })

    it('should reject missing required fields', () => {
      const incomplete = { id: 'mdl_test', name: 'Test Model' }
      const json = JSON.stringify(incomplete)
      const result = deserializeModelData(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
      }
    })

    it('should reject invalid gender', () => {
      const invalid = { ...validModel, gender: 'invalid' }
      const json = JSON.stringify(invalid)
      const result = deserializeModelData(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('gender')
      }
    })

    it('should reject invalid bodyType', () => {
      const invalid = { ...validModel, bodyType: 'invalid' }
      const json = JSON.stringify(invalid)
      const result = deserializeModelData(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('bodyType')
      }
    })

    it('should reject invalid ageRange', () => {
      const invalid = { ...validModel, ageRange: '50-60' }
      const json = JSON.stringify(invalid)
      const result = deserializeModelData(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('ageRange')
      }
    })

    it('should reject non-array sampleImageUrls', () => {
      const invalid = { ...validModel, sampleImageUrls: 'not an array' }
      const json = JSON.stringify(invalid)
      const result = deserializeModelData(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('sampleImageUrls')
      }
    })

    it('should reject non-boolean isActive', () => {
      const invalid = { ...validModel, isActive: 'yes' }
      const json = JSON.stringify(invalid)
      const result = deserializeModelData(json)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.message).toContain('isActive')
      }
    })
  })

  describe('Round-trip serialization', () => {
    it('should preserve data through serialize-deserialize cycle', () => {
      const serializeResult = serializeModelData(validModel)
      expect(serializeResult.success).toBe(true)

      if (serializeResult.success) {
        const deserializeResult = deserializeModelData(serializeResult.data)
        expect(deserializeResult.success).toBe(true)

        if (deserializeResult.success) {
          expect(deserializeResult.data).toEqual(validModel)
        }
      }
    })
  })
})

describe('Generic Serialization Functions', () => {
  describe('serialize', () => {
    it('should serialize simple objects', () => {
      const data = { name: 'test', value: 42 }
      const result = serialize(data)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toBe(JSON.stringify(data))
      }
    })

    it('should serialize arrays', () => {
      const data = [1, 2, 3, 'four']
      const result = serialize(data)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toBe(JSON.stringify(data))
      }
    })

    it('should serialize nested objects', () => {
      const data = {
        user: { id: 1, name: 'John' },
        settings: { theme: 'dark', notifications: true },
      }
      const result = serialize(data)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toBe(JSON.stringify(data))
      }
    })
  })

  describe('deserialize', () => {
    it('should deserialize simple objects', () => {
      const data = { name: 'test', value: 42 }
      const json = JSON.stringify(data)
      const result = deserialize<typeof data>(json)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toEqual(data)
      }
    })

    it('should deserialize arrays', () => {
      const data = [1, 2, 3, 'four']
      const json = JSON.stringify(data)
      const result = deserialize<typeof data>(json)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toEqual(data)
      }
    })

    it('should reject invalid JSON', () => {
      const result = deserialize('not valid json')

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('DESERIALIZATION_ERROR')
      }
    })
  })

  describe('Generic round-trip', () => {
    it('should preserve data through serialize-deserialize cycle', () => {
      const data = {
        id: '123',
        name: 'Test',
        values: [1, 2, 3],
        nested: { key: 'value' },
      }

      const serializeResult = serialize(data)
      expect(serializeResult.success).toBe(true)

      if (serializeResult.success) {
        const deserializeResult = deserialize<typeof data>(serializeResult.data)
        expect(deserializeResult.success).toBe(true)

        if (deserializeResult.success) {
          expect(deserializeResult.data).toEqual(data)
        }
      }
    })
  })
})
