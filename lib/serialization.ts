/**
 * JSON Serialization Utilities
 *
 * This module provides type-safe JSON serialization and deserialization
 * with schema validation for generation metadata, user preferences, and
 * other data objects.
 *
 * Requirements: 16.1, 16.2, 16.3
 */

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * Generation metadata that needs to be serialized/deserialized
 */
export interface GenerationMetadata {
  uploadId: string
  modelId: string
  poseId: string
  environment: 'studio_white' | 'outdoor' | 'lifestyle_interior'
  lighting: 'soft_studio' | 'dramatic' | 'natural'
  outputFormat: 'jpg' | 'png' | 'webp'
  outputResolution: '1024x1024' | '2048x2048' | '4096x4096'
  seed?: number
  timestamp?: string
}

/**
 * User preferences that need to be serialized/deserialized
 */
export interface UserPreferences {
  defaultEnvironment?: 'studio_white' | 'outdoor' | 'lifestyle_interior'
  defaultLighting?: 'soft_studio' | 'dramatic' | 'natural'
  defaultOutputFormat?: 'jpg' | 'png' | 'webp'
  defaultOutputResolution?: '1024x1024' | '2048x2048' | '4096x4096'
  favoriteModels?: string[]
  recentModels?: string[]
  notificationsEnabled?: boolean
  emailNotifications?: boolean
}

/**
 * Model data that needs to be serialized/deserialized
 */
export interface ModelData {
  id: string
  name: string
  gender: 'male' | 'female' | 'non-binary'
  ethnicity: string
  bodyType: 'athletic' | 'slim' | 'curvy' | 'plus' | 'average'
  ageRange: '18-25' | '26-35' | '36-45' | '46+'
  description: string
  sampleImageUrls: string[]
  isActive: boolean
}

/**
 * Serialization error details
 */
export interface SerializationError {
  code: 'SERIALIZATION_ERROR' | 'DESERIALIZATION_ERROR' | 'VALIDATION_ERROR'
  message: string
  details?: {
    field?: string
    value?: any
    expectedType?: string
    actualType?: string
  }
}

/**
 * Result type for serialization operations
 */
export type SerializationResult<T> =
  | { success: true; data: T }
  | { success: false; error: SerializationError }

// ============================================================================
// Schema Validation
// ============================================================================

/**
 * Validates that a value is a string
 */
function isString(value: any): value is string {
  return typeof value === 'string'
}

/**
 * Validates that a value is a number
 */
function isNumber(value: any): value is number {
  return typeof value === 'number' && !isNaN(value)
}

/**
 * Validates that a value is a boolean
 */
function isBoolean(value: any): value is boolean {
  return typeof value === 'boolean'
}

/**
 * Validates that a value is an array
 */
function isArray(value: any): value is any[] {
  return Array.isArray(value)
}

/**
 * Validates that a value is one of the allowed values
 */
function isOneOf<T>(value: any, allowedValues: readonly T[]): value is T {
  return allowedValues.includes(value)
}

/**
 * Validates GenerationMetadata schema
 * Requirement 16.2: JSON deserialization with schema validation
 */
function validateGenerationMetadata(data: any): SerializationResult<GenerationMetadata> {
  if (!data || typeof data !== 'object') {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Data must be an object',
        details: {
          actualType: typeof data,
          expectedType: 'object',
        },
      },
    }
  }

  // Validate required fields
  if (!isString(data.uploadId)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'uploadId must be a string',
        details: {
          field: 'uploadId',
          value: data.uploadId,
          expectedType: 'string',
          actualType: typeof data.uploadId,
        },
      },
    }
  }

  if (!isString(data.modelId)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'modelId must be a string',
        details: {
          field: 'modelId',
          value: data.modelId,
          expectedType: 'string',
          actualType: typeof data.modelId,
        },
      },
    }
  }

  if (!isString(data.poseId)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'poseId must be a string',
        details: {
          field: 'poseId',
          value: data.poseId,
          expectedType: 'string',
          actualType: typeof data.poseId,
        },
      },
    }
  }

  // Validate enum fields
  const validEnvironments = ['studio_white', 'outdoor', 'lifestyle_interior'] as const
  if (!isOneOf(data.environment, validEnvironments)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `environment must be one of: ${validEnvironments.join(', ')}`,
        details: {
          field: 'environment',
          value: data.environment,
          expectedType: validEnvironments.join(' | '),
        },
      },
    }
  }

  const validLighting = ['soft_studio', 'dramatic', 'natural'] as const
  if (!isOneOf(data.lighting, validLighting)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `lighting must be one of: ${validLighting.join(', ')}`,
        details: {
          field: 'lighting',
          value: data.lighting,
          expectedType: validLighting.join(' | '),
        },
      },
    }
  }

  const validFormats = ['jpg', 'png', 'webp'] as const
  if (!isOneOf(data.outputFormat, validFormats)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `outputFormat must be one of: ${validFormats.join(', ')}`,
        details: {
          field: 'outputFormat',
          value: data.outputFormat,
          expectedType: validFormats.join(' | '),
        },
      },
    }
  }

  const validResolutions = ['1024x1024', '2048x2048', '4096x4096'] as const
  if (!isOneOf(data.outputResolution, validResolutions)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `outputResolution must be one of: ${validResolutions.join(', ')}`,
        details: {
          field: 'outputResolution',
          value: data.outputResolution,
          expectedType: validResolutions.join(' | '),
        },
      },
    }
  }

  // Validate optional fields
  if (data.seed !== undefined && !isNumber(data.seed)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'seed must be a number',
        details: {
          field: 'seed',
          value: data.seed,
          expectedType: 'number',
          actualType: typeof data.seed,
        },
      },
    }
  }

  if (data.timestamp !== undefined && !isString(data.timestamp)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'timestamp must be a string',
        details: {
          field: 'timestamp',
          value: data.timestamp,
          expectedType: 'string',
          actualType: typeof data.timestamp,
        },
      },
    }
  }

  return {
    success: true,
    data: data as GenerationMetadata,
  }
}

/**
 * Validates UserPreferences schema
 * Requirement 16.3: Type preservation for user preferences
 */
function validateUserPreferences(data: any): SerializationResult<UserPreferences> {
  if (!data || typeof data !== 'object') {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Data must be an object',
        details: {
          actualType: typeof data,
          expectedType: 'object',
        },
      },
    }
  }

  const validEnvironments = ['studio_white', 'outdoor', 'lifestyle_interior'] as const
  const validLighting = ['soft_studio', 'dramatic', 'natural'] as const
  const validFormats = ['jpg', 'png', 'webp'] as const
  const validResolutions = ['1024x1024', '2048x2048', '4096x4096'] as const

  // Validate optional fields
  if (
    data.defaultEnvironment !== undefined &&
    !isOneOf(data.defaultEnvironment, validEnvironments)
  ) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `defaultEnvironment must be one of: ${validEnvironments.join(', ')}`,
        details: {
          field: 'defaultEnvironment',
          value: data.defaultEnvironment,
        },
      },
    }
  }

  if (data.defaultLighting !== undefined && !isOneOf(data.defaultLighting, validLighting)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `defaultLighting must be one of: ${validLighting.join(', ')}`,
        details: {
          field: 'defaultLighting',
          value: data.defaultLighting,
        },
      },
    }
  }

  if (data.defaultOutputFormat !== undefined && !isOneOf(data.defaultOutputFormat, validFormats)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `defaultOutputFormat must be one of: ${validFormats.join(', ')}`,
        details: {
          field: 'defaultOutputFormat',
          value: data.defaultOutputFormat,
        },
      },
    }
  }

  if (
    data.defaultOutputResolution !== undefined &&
    !isOneOf(data.defaultOutputResolution, validResolutions)
  ) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `defaultOutputResolution must be one of: ${validResolutions.join(', ')}`,
        details: {
          field: 'defaultOutputResolution',
          value: data.defaultOutputResolution,
        },
      },
    }
  }

  if (data.favoriteModels !== undefined) {
    if (!isArray(data.favoriteModels)) {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'favoriteModels must be an array',
          details: {
            field: 'favoriteModels',
            value: data.favoriteModels,
            expectedType: 'array',
            actualType: typeof data.favoriteModels,
          },
        },
      }
    }
    if (!data.favoriteModels.every(isString)) {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'favoriteModels must be an array of strings',
          details: {
            field: 'favoriteModels',
            value: data.favoriteModels,
          },
        },
      }
    }
  }

  if (data.recentModels !== undefined) {
    if (!isArray(data.recentModels)) {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'recentModels must be an array',
          details: {
            field: 'recentModels',
            value: data.recentModels,
            expectedType: 'array',
            actualType: typeof data.recentModels,
          },
        },
      }
    }
    if (!data.recentModels.every(isString)) {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'recentModels must be an array of strings',
          details: {
            field: 'recentModels',
            value: data.recentModels,
          },
        },
      }
    }
  }

  if (data.notificationsEnabled !== undefined && !isBoolean(data.notificationsEnabled)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'notificationsEnabled must be a boolean',
        details: {
          field: 'notificationsEnabled',
          value: data.notificationsEnabled,
          expectedType: 'boolean',
          actualType: typeof data.notificationsEnabled,
        },
      },
    }
  }

  if (data.emailNotifications !== undefined && !isBoolean(data.emailNotifications)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'emailNotifications must be a boolean',
        details: {
          field: 'emailNotifications',
          value: data.emailNotifications,
          expectedType: 'boolean',
          actualType: typeof data.emailNotifications,
        },
      },
    }
  }

  return {
    success: true,
    data: data as UserPreferences,
  }
}

/**
 * Validates ModelData schema
 */
function validateModelData(data: any): SerializationResult<ModelData> {
  if (!data || typeof data !== 'object') {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Data must be an object',
        details: {
          actualType: typeof data,
          expectedType: 'object',
        },
      },
    }
  }

  // Validate required string fields
  const requiredStringFields = ['id', 'name', 'ethnicity', 'description'] as const
  for (const field of requiredStringFields) {
    if (!isString(data[field])) {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: `${field} must be a string`,
          details: {
            field,
            value: data[field],
            expectedType: 'string',
            actualType: typeof data[field],
          },
        },
      }
    }
  }

  // Validate enum fields
  const validGenders = ['male', 'female', 'non-binary'] as const
  if (!isOneOf(data.gender, validGenders)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `gender must be one of: ${validGenders.join(', ')}`,
        details: {
          field: 'gender',
          value: data.gender,
        },
      },
    }
  }

  const validBodyTypes = ['athletic', 'slim', 'curvy', 'plus', 'average'] as const
  if (!isOneOf(data.bodyType, validBodyTypes)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `bodyType must be one of: ${validBodyTypes.join(', ')}`,
        details: {
          field: 'bodyType',
          value: data.bodyType,
        },
      },
    }
  }

  const validAgeRanges = ['18-25', '26-35', '36-45', '46+'] as const
  if (!isOneOf(data.ageRange, validAgeRanges)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `ageRange must be one of: ${validAgeRanges.join(', ')}`,
        details: {
          field: 'ageRange',
          value: data.ageRange,
        },
      },
    }
  }

  // Validate sampleImageUrls array
  if (!isArray(data.sampleImageUrls)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'sampleImageUrls must be an array',
        details: {
          field: 'sampleImageUrls',
          value: data.sampleImageUrls,
          expectedType: 'array',
          actualType: typeof data.sampleImageUrls,
        },
      },
    }
  }

  if (!data.sampleImageUrls.every(isString)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'sampleImageUrls must be an array of strings',
        details: {
          field: 'sampleImageUrls',
          value: data.sampleImageUrls,
        },
      },
    }
  }

  // Validate isActive boolean
  if (!isBoolean(data.isActive)) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'isActive must be a boolean',
        details: {
          field: 'isActive',
          value: data.isActive,
          expectedType: 'boolean',
          actualType: typeof data.isActive,
        },
      },
    }
  }

  return {
    success: true,
    data: data as ModelData,
  }
}

// ============================================================================
// Serialization Functions
// ============================================================================

/**
 * Serializes GenerationMetadata to JSON string
 * Requirement 16.1: JSON serialization for generation metadata
 *
 * @param metadata - The generation metadata to serialize
 * @returns Result containing JSON string or error
 */
export function serializeGenerationMetadata(
  metadata: GenerationMetadata
): SerializationResult<string> {
  try {
    const json = JSON.stringify(metadata)
    return { success: true, data: json }
  } catch (error) {
    return {
      success: false,
      error: {
        code: 'SERIALIZATION_ERROR',
        message: 'Failed to serialize generation metadata',
        details: {
          value: metadata,
        },
      },
    }
  }
}

/**
 * Deserializes GenerationMetadata from JSON string with validation
 * Requirement 16.2: JSON deserialization with schema validation
 *
 * @param json - The JSON string to deserialize
 * @returns Result containing validated metadata or error
 */
export function deserializeGenerationMetadata(
  json: string
): SerializationResult<GenerationMetadata> {
  try {
    const data = JSON.parse(json)
    return validateGenerationMetadata(data)
  } catch (error) {
    return {
      success: false,
      error: {
        code: 'DESERIALIZATION_ERROR',
        message: 'Failed to parse JSON',
        details: {
          value: json,
        },
      },
    }
  }
}

/**
 * Serializes UserPreferences to JSON string
 * Requirement 16.3: Type preservation for user preferences
 *
 * @param preferences - The user preferences to serialize
 * @returns Result containing JSON string or error
 */
export function serializeUserPreferences(
  preferences: UserPreferences
): SerializationResult<string> {
  try {
    const json = JSON.stringify(preferences)
    return { success: true, data: json }
  } catch (error) {
    return {
      success: false,
      error: {
        code: 'SERIALIZATION_ERROR',
        message: 'Failed to serialize user preferences',
        details: {
          value: preferences,
        },
      },
    }
  }
}

/**
 * Deserializes UserPreferences from JSON string with validation
 * Requirement 16.3: Type preservation for user preferences
 *
 * @param json - The JSON string to deserialize
 * @returns Result containing validated preferences or error
 */
export function deserializeUserPreferences(json: string): SerializationResult<UserPreferences> {
  try {
    const data = JSON.parse(json)
    return validateUserPreferences(data)
  } catch (error) {
    return {
      success: false,
      error: {
        code: 'DESERIALIZATION_ERROR',
        message: 'Failed to parse JSON',
        details: {
          value: json,
        },
      },
    }
  }
}

/**
 * Serializes ModelData to JSON string
 *
 * @param model - The model data to serialize
 * @returns Result containing JSON string or error
 */
export function serializeModelData(model: ModelData): SerializationResult<string> {
  try {
    const json = JSON.stringify(model)
    return { success: true, data: json }
  } catch (error) {
    return {
      success: false,
      error: {
        code: 'SERIALIZATION_ERROR',
        message: 'Failed to serialize model data',
        details: {
          value: model,
        },
      },
    }
  }
}

/**
 * Deserializes ModelData from JSON string with validation
 *
 * @param json - The JSON string to deserialize
 * @returns Result containing validated model data or error
 */
export function deserializeModelData(json: string): SerializationResult<ModelData> {
  try {
    const data = JSON.parse(json)
    return validateModelData(data)
  } catch (error) {
    return {
      success: false,
      error: {
        code: 'DESERIALIZATION_ERROR',
        message: 'Failed to parse JSON',
        details: {
          value: json,
        },
      },
    }
  }
}

// ============================================================================
// Generic Serialization Functions
// ============================================================================

/**
 * Generic serialization function for any data object
 * Requirement 16.1: JSON serialization
 *
 * @param data - The data to serialize
 * @returns Result containing JSON string or error
 */
export function serialize<T>(data: T): SerializationResult<string> {
  try {
    const json = JSON.stringify(data)
    return { success: true, data: json }
  } catch (error) {
    return {
      success: false,
      error: {
        code: 'SERIALIZATION_ERROR',
        message: 'Failed to serialize data',
        details: {
          value: data,
        },
      },
    }
  }
}

/**
 * Generic deserialization function for any data object
 * Note: This does not perform schema validation. Use specific
 * deserialize functions for validated deserialization.
 *
 * @param json - The JSON string to deserialize
 * @returns Result containing parsed data or error
 */
export function deserialize<T>(json: string): SerializationResult<T> {
  try {
    const data = JSON.parse(json) as T
    return { success: true, data }
  } catch (error) {
    return {
      success: false,
      error: {
        code: 'DESERIALIZATION_ERROR',
        message: 'Failed to parse JSON',
        details: {
          value: json,
        },
      },
    }
  }
}
