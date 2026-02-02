# Models API Endpoint

## Overview

The Models API endpoint provides access to the AI model library with filtering capabilities. This endpoint allows clients to retrieve the 8 curated AI fashion models with optional filters for gender, ethnicity, body type, and age range.

## Endpoint

```
GET /api/models
```

## Authentication

No authentication required. The endpoint is publicly accessible to allow users to browse models before signing up.

## Query Parameters

All query parameters are optional. When no filters are applied, all 8 active models are returned.

| Parameter   | Type   | Values                                                | Description                |
| ----------- | ------ | ----------------------------------------------------- | -------------------------- |
| `gender`    | string | `male`, `female`, `non-binary`                        | Filter models by gender    |
| `ethnicity` | string | `Asian`, `Black`, `White`, `Latinx`, `Middle Eastern` | Filter models by ethnicity |
| `bodyType`  | string | `athletic`, `slim`, `curvy`, `plus`, `average`        | Filter models by body type |
| `ageRange`  | string | `18-25`, `26-35`, `36-45`, `46+`                      | Filter models by age range |

## Response Format

### Success Response (200 OK)

```json
{
  "models": [
    {
      "id": "asian-female-athletic-26-35",
      "name": "Maya Chen",
      "gender": "female",
      "ethnicity": "Asian",
      "bodyType": "athletic",
      "ageRange": "26-35",
      "description": "Professional fashion model with athletic build...",
      "sampleImageUrls": [
        "/samples/maya-chen-1.jpg",
        "/samples/maya-chen-2.jpg",
        "/samples/maya-chen-3.jpg"
      ],
      "isActive": true,
      "createdAt": "2024-02-01T00:00:00.000Z"
    }
  ],
  "totalCount": 8
}
```

### Error Responses

#### 400 Bad Request - Invalid Filter Value

```json
{
  "error": {
    "code": "INVALID_FILTER",
    "message": "Invalid gender filter value: invalid",
    "details": {
      "field": "gender",
      "value": "invalid",
      "constraint": "Must be one of: male, female, non-binary",
      "suggestion": "Use a valid gender value"
    }
  }
}
```

#### 500 Internal Server Error

```json
{
  "error": {
    "code": "DATABASE_ERROR",
    "message": "Failed to fetch AI models",
    "details": {
      "suggestion": "Please try again"
    }
  }
}
```

## Examples

### Get all models

```bash
curl http://localhost:3000/api/models
```

### Filter by gender

```bash
curl "http://localhost:3000/api/models?gender=female"
```

### Filter by multiple criteria

```bash
curl "http://localhost:3000/api/models?gender=male&bodyType=athletic&ageRange=26-35"
```

### Filter by ethnicity

```bash
curl "http://localhost:3000/api/models?ethnicity=Asian"
```

## Implementation Details

### Database Query

The endpoint queries the `ai_models` table with the following logic:

1. Always filters for `is_active = true` (only show active models)
2. Applies additional filters based on query parameters
3. Returns count of matching models
4. Transforms snake_case database fields to camelCase for API response

### Validation

- All filter values are validated against allowed enum values
- Invalid filter values return 400 Bad Request with descriptive error
- Case-insensitive matching for gender and bodyType filters

### Performance

- Database indexes on `gender`, `ethnicity`, `body_type`, `age_range`, and `is_active`
- Typical response time: < 50ms
- No pagination needed (only 8 models total)

## Testing

### Unit Tests

Run the test suite:

```bash
npm test -- tests/api/models.test.ts
```

The test suite covers:

- Basic functionality (all models, required fields)
- Individual filter testing (gender, ethnicity, bodyType, ageRange)
- Multiple filter combinations
- Data completeness validation
- Edge cases (case-insensitive, empty results)

### Manual Testing

1. Start the development server:

```bash
npm run dev
```

2. Test the endpoint:

```bash
# Get all models
curl http://localhost:3000/api/models

# Filter by gender
curl "http://localhost:3000/api/models?gender=female"

# Multiple filters
curl "http://localhost:3000/api/models?gender=male&bodyType=athletic"
```

## Requirements Satisfied

- **Requirement 3.1**: System displays 8 AI model archetypes
- **Requirement 3.2**: System filters models by gender, ethnicity, age range, and body type

## Related Files

- API Route: `app/api/models/route.ts`
- Tests: `tests/api/models.test.ts`
- Database Migration: `supabase/migrations/20240201000003_create_ai_models_table.sql`
- Design Document: `.kiro/specs/oppic-mvp/design.md`

## Future Enhancements

- Add pagination support if model library grows beyond 20 models
- Add sorting options (by name, popularity, date added)
- Add search functionality (by name or description)
- Add model availability status (coming soon, beta, stable)
- Cache responses for improved performance
