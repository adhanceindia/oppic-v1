# Serialization Utilities - Quick Reference

## Import

```typescript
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
  type SerializationResult,
} from '@/lib/serialization'
```

## Quick Examples

### Generation Metadata

```typescript
// Serialize
const metadata: GenerationMetadata = {
  uploadId: '123e4567-e89b-12d3-a456-426614174000',
  modelId: 'mdl_asian_female_athletic',
  poseId: 'pose_standing_front',
  environment: 'studio_white',
  lighting: 'soft_studio',
  outputFormat: 'jpg',
  outputResolution: '1024x1024',
}

const result = serializeGenerationMetadata(metadata)
if (result.success) {
  console.log(result.data) // JSON string
}

// Deserialize
const json = '{"uploadId":"123",...}'
const result = deserializeGenerationMetadata(json)
if (result.success) {
  console.log(result.data) // Validated GenerationMetadata object
} else {
  console.error(result.error.message)
}
```

### User Preferences

```typescript
// Serialize
const preferences: UserPreferences = {
  defaultEnvironment: 'outdoor',
  favoriteModels: ['mdl_asian_female_athletic'],
  notificationsEnabled: true,
}

const result = serializeUserPreferences(preferences)

// Deserialize
const result = deserializeUserPreferences(json)
if (result.success) {
  const prefs = result.data
}
```

### Generic Serialization

```typescript
// For any data type (no validation)
const data = { custom: 'data', values: [1, 2, 3] }

const result = serialize(data)
if (result.success) {
  const json = result.data
}

const result = deserialize<typeof data>(json)
if (result.success) {
  const parsed = result.data
}
```

## Error Handling Pattern

```typescript
const result = deserializeGenerationMetadata(json)

if (!result.success) {
  // Handle error
  console.error('Code:', result.error.code)
  console.error('Message:', result.error.message)
  
  if (result.error.details) {
    console.error('Field:', result.error.details.field)
    console.error('Value:', result.error.details.value)
    console.error('Expected:', result.error.details.expectedType)
  }
  
  return // Exit early
}

// Use validated data
const metadata = result.data
```

## Common Use Cases

### API Request Validation

```typescript
export async function POST(request: NextRequest) {
  const body = await request.text()
  const result = deserializeGenerationMetadata(body)
  
  if (!result.success) {
    return NextResponse.json(
      { error: result.error },
      { status: 400 }
    )
  }
  
  // Use result.data safely
}
```

### Database Storage

```typescript
// Save to database
const result = serializeUserPreferences(preferences)
if (result.success) {
  await supabase
    .from('users')
    .update({ preferences: result.data })
    .eq('id', userId)
}

// Load from database
const { data } = await supabase
  .from('users')
  .select('preferences')
  .eq('id', userId)
  .single()

if (data?.preferences) {
  const result = deserializeUserPreferences(data.preferences)
  if (result.success) {
    // Use result.data
  }
}
```

### LocalStorage

```typescript
// Save
const result = serializeUserPreferences(preferences)
if (result.success) {
  localStorage.setItem('preferences', result.data)
}

// Load
const stored = localStorage.getItem('preferences')
if (stored) {
  const result = deserializeUserPreferences(stored)
  if (result.success) {
    // Use result.data
  }
}
```

## Type Definitions

### GenerationMetadata
- `uploadId`: string (required)
- `modelId`: string (required)
- `poseId`: string (required)
- `environment`: 'studio_white' | 'outdoor' | 'lifestyle_interior' (required)
- `lighting`: 'soft_studio' | 'dramatic' | 'natural' (required)
- `outputFormat`: 'jpg' | 'png' | 'webp' (required)
- `outputResolution`: '1024x1024' | '2048x2048' | '4096x4096' (required)
- `seed`: number (optional)
- `timestamp`: string (optional)

### UserPreferences
- `defaultEnvironment`: 'studio_white' | 'outdoor' | 'lifestyle_interior' (optional)
- `defaultLighting`: 'soft_studio' | 'dramatic' | 'natural' (optional)
- `defaultOutputFormat`: 'jpg' | 'png' | 'webp' (optional)
- `defaultOutputResolution`: '1024x1024' | '2048x2048' | '4096x4096' (optional)
- `favoriteModels`: string[] (optional)
- `recentModels`: string[] (optional)
- `notificationsEnabled`: boolean (optional)
- `emailNotifications`: boolean (optional)

### ModelData
- `id`: string (required)
- `name`: string (required)
- `gender`: 'male' | 'female' | 'non-binary' (required)
- `ethnicity`: string (required)
- `bodyType`: 'athletic' | 'slim' | 'curvy' | 'plus' | 'average' (required)
- `ageRange`: '18-25' | '26-35' | '36-45' | '46+' (required)
- `description`: string (required)
- `sampleImageUrls`: string[] (required)
- `isActive`: boolean (required)

## Error Codes

- `SERIALIZATION_ERROR` - Failed to convert to JSON
- `DESERIALIZATION_ERROR` - Failed to parse JSON
- `VALIDATION_ERROR` - Data doesn't match schema

## Best Practices

1. **Always check result.success** before using data
2. **Use specific functions** (e.g., `deserializeGenerationMetadata`) for validation
3. **Use generic functions** only when validation isn't needed
4. **Handle errors gracefully** with user-friendly messages
5. **Log validation errors** for debugging
6. **Test round-trip** serialization in critical paths

## Testing

Run tests:
```bash
npm test -- tests/lib/serialization.test.ts
```

All 47 tests should pass.

## Documentation

See `TASK_19.1_SERIALIZATION_SUMMARY.md` for complete documentation.
