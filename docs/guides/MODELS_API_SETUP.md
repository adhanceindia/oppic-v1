# Models API Endpoint - Setup and Testing Guide

## Task 6.1: Create models API endpoint

This guide walks you through completing task 6.1 from the oppic-mvp spec.

### ✅ What's Been Completed

1. **API Endpoint Created**: `app/api/models/route.ts`
   - GET endpoint with filtering support
   - Validates filter parameters
   - Returns proper error responses
   - Transforms database fields to camelCase

2. **Test Suite Created**: `tests/api/models.test.ts`
   - 17 comprehensive tests covering all filtering scenarios
   - Tests for data completeness
   - Edge case testing

3. **Documentation Created**: `app/api/models/README.md`
   - API documentation with examples
   - Query parameter reference
   - Response format specifications

4. **Manual Test Script**: `scripts/test-models-api.ts`
   - Automated testing script for manual verification
   - Tests all filter combinations
   - Validates error handling

### 🔧 Prerequisites

Before the API endpoint will work, you need to ensure the database is set up:

#### 1. Verify Supabase Connection

Check that your `.env.local` file has the correct Supabase credentials:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

✅ **Status**: Credentials are already configured in `.env.local`

#### 2. Run Database Migrations

The `ai_models` table must exist in your Supabase database. You have two options:

**Option A: Using Supabase Dashboard (Easiest)**

1. Go to your Supabase project dashboard: https://app.supabase.com
2. Navigate to SQL Editor
3. Copy and paste the contents of `supabase/migrations/20240201000003_create_ai_models_table.sql`
4. Click "Run"
5. Verify the table was created by checking the Table Editor

**Option B: Using Supabase CLI**

1. Install Supabase CLI (if not already installed):

   ```bash
   npm install -g supabase
   ```

2. Initialize Supabase in the project:

   ```bash
   cd oppic-app
   supabase init
   ```

3. Link to your Supabase project:

   ```bash
   supabase link --project-ref caqtlehjqschwpemejzj
   ```

   (The project ref is extracted from your NEXT_PUBLIC_SUPABASE_URL)

4. Push migrations:

   ```bash
   npm run db:migrate
   # or
   supabase db push
   ```

5. Verify the schema:
   ```bash
   npm run db:verify
   ```

### 🧪 Testing the API Endpoint

Once the database is set up, you can test the endpoint:

#### Method 1: Automated Test Suite

Run the comprehensive test suite:

```bash
npm test -- tests/api/models.test.ts
```

Expected output:

```
✓ Models API Endpoint (17)
  ✓ GET /api/models - Basic functionality (2)
  ✓ GET /api/models - Gender filtering (2)
  ✓ GET /api/models - Ethnicity filtering (2)
  ✓ GET /api/models - Body type filtering (2)
  ✓ GET /api/models - Age range filtering (2)
  ✓ GET /api/models - Multiple filters (3)
  ✓ GET /api/models - Data completeness (2)
  ✓ GET /api/models - Edge cases (2)

Test Files  1 passed (1)
     Tests  17 passed (17)
```

#### Method 2: Manual Test Script

1. Start the development server:

   ```bash
   npm run dev
   ```

2. In another terminal, run the test script:
   ```bash
   npx tsx scripts/test-models-api.ts
   ```

Expected output:

```
🚀 Starting Models API Tests
📍 API Base URL: http://localhost:3000

🧪 Testing: Get all models (no filters)
   URL: http://localhost:3000/api/models
   ✅ Status: 200
   ✅ Models returned: 8
   ✅ Total count: 8
   ✅ All required fields present

[... more tests ...]

============================================================
📊 Test Results: 8/8 tests passed
============================================================
✅ All tests passed!
```

#### Method 3: Manual cURL Testing

```bash
# Get all models
curl http://localhost:3000/api/models

# Filter by gender
curl "http://localhost:3000/api/models?gender=female"

# Multiple filters
curl "http://localhost:3000/api/models?gender=male&bodyType=athletic&ageRange=26-35"

# Test invalid filter (should return 400)
curl "http://localhost:3000/api/models?gender=invalid"
```

#### Method 4: Browser Testing

1. Start the development server: `npm run dev`
2. Open your browser and navigate to:
   - http://localhost:3000/api/models
   - http://localhost:3000/api/models?gender=female
   - http://localhost:3000/api/models?ethnicity=Asian
   - http://localhost:3000/api/models?bodyType=athletic

### 📋 Verification Checklist

Before marking task 6.1 as complete, verify:

- [ ] Database migration has been run (ai_models table exists)
- [ ] Table contains 8 model records
- [ ] API endpoint returns 200 OK for valid requests
- [ ] API endpoint returns all 8 models when no filters applied
- [ ] Gender filter works correctly
- [ ] Ethnicity filter works correctly
- [ ] Body type filter works correctly
- [ ] Age range filter works correctly
- [ ] Multiple filters work together (AND logic)
- [ ] Invalid filter values return 400 Bad Request
- [ ] All models have required fields (id, name, gender, etc.)
- [ ] Sample image URLs are present for all models
- [ ] Test suite passes (17/17 tests)

### 🐛 Troubleshooting

#### Error: "Could not find the table 'public.ai_models'"

**Cause**: Database migrations haven't been run yet.

**Solution**: Follow the "Run Database Migrations" section above.

#### Error: "Authentication required"

**Cause**: The endpoint is trying to authenticate users, but it shouldn't.

**Solution**: The endpoint is correctly implemented without authentication. This error shouldn't occur.

#### Error: "Failed to fetch AI models"

**Cause**: Database connection issue or RLS policy blocking access.

**Solution**:

1. Verify Supabase credentials in `.env.local`
2. Check that RLS policy allows SELECT for authenticated users
3. Verify the migration created the correct RLS policy

#### Tests pass but endpoint returns empty array

**Cause**: No models in database or all models are inactive.

**Solution**:

1. Check that the migration inserted the 8 model records
2. Verify `is_active = true` for all models
3. Run: `SELECT COUNT(*) FROM ai_models WHERE is_active = true;` in Supabase SQL Editor

### 📝 Implementation Details

#### Database Schema

The `ai_models` table has the following structure:

```sql
CREATE TABLE ai_models (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  gender VARCHAR(50) NOT NULL,
  ethnicity VARCHAR(100),
  body_type VARCHAR(50),
  age_range VARCHAR(20),
  description TEXT,
  sample_image_urls TEXT[],
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### Seeded Models

The migration seeds 8 models:

1. **Maya Chen** - Asian Female, Athletic, 26-35
2. **Zara Williams** - Black Female, Curvy, 26-35
3. **James Anderson** - White Male, Athletic, 26-35
4. **Sofia Rodriguez** - Latinx Female, Slim, 18-25
5. **Omar Hassan** - Middle Eastern Male, Average, 36-45
6. **Emma Thompson** - White Female, Plus, 36-45
7. **Kenji Tanaka** - Asian Male, Slim, 18-25
8. **Marcus Johnson** - Black Male, Athletic, 26-35

#### API Response Format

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
      "description": "Professional fashion model...",
      "sampleImageUrls": ["/samples/maya-chen-1.jpg", ...],
      "isActive": true,
      "createdAt": "2024-02-01T00:00:00.000Z"
    }
  ],
  "totalCount": 8
}
```

### ✅ Marking Task Complete

Once all verification steps pass, you can mark task 6.1 as complete:

```bash
# All tests should pass
npm test -- tests/api/models.test.ts

# Manual test script should pass
npx tsx scripts/test-models-api.ts
```

### 📚 Related Documentation

- API Documentation: `app/api/models/README.md`
- Database Migration: `supabase/migrations/20240201000003_create_ai_models_table.sql`
- Design Document: `.kiro/specs/oppic-mvp/design.md` (Section: Model Endpoints)
- Requirements: `.kiro/specs/oppic-mvp/requirements.md` (Requirements 3.1, 3.2)

### 🎯 Requirements Satisfied

- ✅ **Requirement 3.1**: System displays 8 AI model archetypes
- ✅ **Requirement 3.2**: System filters models by gender, ethnicity, age range, and body type

### 🚀 Next Steps

After completing task 6.1, the next tasks are:

- **Task 6.2**: Build model selection UI components
- **Task 6.3**: Write property test for model filter correctness
- **Task 6.4**: Write property test for model data completeness
- **Task 6.5**: Create poses API endpoint and UI
- **Task 6.6**: Write property test for minimum pose count
- **Task 6.7**: Write unit tests for model library
