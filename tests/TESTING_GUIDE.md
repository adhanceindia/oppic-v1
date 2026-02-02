# Testing Guide for oppic.io

This guide explains how to run the property-based tests for the oppic.io MVP, specifically the RLS (Row-Level Security) tests for database schema validation.

## Overview

The property test for database schema (Property 15: Generation History Completeness) validates that:

1. Users can only access their own generation history
2. RLS policies correctly isolate user data
3. No cross-user data leakage occurs

## Prerequisites

### 1. Supabase Setup

You need a Supabase instance (local or cloud) with the database schema deployed.

#### Option A: Local Supabase (Recommended for Testing)

```bash
# Install Supabase CLI
brew install supabase/tap/supabase

# Start local Supabase
supabase start

# This will output:
# - API URL: http://localhost:54321
# - anon key: eyJh...
# - service_role key: eyJh...
```

#### Option B: Cloud Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Get your project URL and keys from Settings > API

### 2. Environment Configuration

Update your `.env.local` file with Supabase credentials:

```bash
# For local Supabase
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# For cloud Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 3. Database Migrations

Run the database migrations to create the required schema:

```bash
# If using local Supabase
supabase db reset

# Or manually run migrations
cd supabase
./run-migrations.sh
```

Verify the schema is set up correctly:

```bash
npm run db:verify
```

### 4. Seed Test Data

The property tests create their own test data, but you may want to seed the AI models and poses:

```bash
npm run db:seed
```

## Running the Tests

### Run All Tests

```bash
npm test
```

### Run Only Property Tests

```bash
npm run test:properties
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Run Tests with UI

```bash
npm run test:ui
```

## Understanding the Test Output

### Successful Test Run

```
✓ tests/properties/generation-history-rls.test.ts (2)
  ✓ Property 15: Generation History Completeness - RLS Isolation (2)
    ✓ RLS policies correctly isolate user generation data
    ✓ RLS prevents cross-user data access via direct queries

Test Files  1 passed (1)
     Tests  2 passed (2)
  Start at  01:23:45
  Duration  15.2s
```

### Skipped Tests (No Supabase Configured)

```
↓ tests/properties/generation-history-rls.test.ts (2 tests | 2 skipped)
  ↓ Property 15: Generation History Completeness - RLS Isolation (2)
    ↓ RLS policies correctly isolate user generation data
    ↓ RLS prevents cross-user data access via direct queries

Test Files  1 skipped (1)
     Tests  2 skipped (2)
```

This is expected when Supabase credentials are not configured.

### Failed Test

If a test fails, you'll see:

```
✗ RLS policies correctly isolate user generation data
  AssertionError: expected 5 to equal 3

  Counterexample: {
    users: [...],
    generationsPerUser: [3, 2, 5]
  }
```

The counterexample shows the specific test data that caused the failure.

## Test Details

### Property 15: Generation History Completeness

**File**: `tests/properties/generation-history-rls.test.ts`

**What it tests**:

1. Creates 2-5 random users
2. Creates 1-10 generations per user
3. Verifies each user can only query their own generations
4. Verifies no cross-user data access
5. Runs 100 iterations with different random data

**Test duration**: ~15-30 seconds (100 iterations)

**Database operations per iteration**:

- Creates 2-5 users
- Creates 2-5 uploads
- Creates 2-50 generations
- Performs multiple SELECT queries
- Cleans up all test data

## Troubleshooting

### Tests are skipped

**Problem**: Tests show as skipped with warning messages.

**Solution**:

- Verify `.env.local` has `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
- Check that Supabase is running (local or cloud)
- Run `supabase status` to verify local instance

### Connection errors

**Problem**: `Failed to connect to Supabase: connection refused`

**Solution**:

- For local: Run `supabase start`
- For cloud: Check your project URL and keys
- Verify network connectivity

### Tests timeout

**Problem**: Tests exceed 30-second timeout.

**Solution**:

- Check database performance
- Verify network latency to Supabase
- Reduce `numRuns` in test temporarily for debugging
- Increase timeout in `vitest.config.ts`

### RLS policy failures

**Problem**: Tests fail with "permission denied" or "row-level security policy violation"

**Solution**:

- Verify RLS policies are correctly set up
- Check that migrations ran successfully
- Review the RLS policies in migration files
- Ensure service role key is being used (bypasses RLS for admin operations)

### Data cleanup issues

**Problem**: Test data accumulates in database.

**Solution**:

- Tests should clean up automatically in `afterAll` hook
- Manually clean up: `DELETE FROM generations WHERE id LIKE 'test-%'`
- Reset database: `supabase db reset` (local only)

## Best Practices

### 1. Use Local Supabase for Testing

Local Supabase is faster and doesn't consume cloud resources:

```bash
supabase start
npm run test:properties
supabase stop
```

### 2. Run Tests Before Committing

```bash
npm run lint
npm run type-check
npm test
```

### 3. Review Failed Counterexamples

When a property test fails, the counterexample shows the minimal failing case:

```typescript
Counterexample: {
  users: [
    { email: "test@example.com", creditBalance: 5 },
    { email: "other@example.com", creditBalance: 10 }
  ],
  generationsPerUser: [3, 2]
}
```

This helps identify the specific scenario that violates the property.

### 4. Isolate Test Failures

If a test fails intermittently:

```bash
# Run only the failing test
npm run test:properties -- --reporter=verbose

# Run with a specific seed for reproducibility
npm run test:properties -- --seed=12345
```

## CI/CD Integration

Tests run automatically in GitHub Actions:

```yaml
- name: Run property tests
  run: npm run test:properties
  env:
    NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
    SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}
```

## Performance Considerations

- Each test iteration creates and cleans up multiple database records
- 100 iterations × 2 tests = ~200 database operations
- Expected duration: 15-30 seconds total
- Tests run in sequence (not parallel) to avoid race conditions

## Next Steps

After validating Property 15, additional property tests will be added for:

- Property 1: New Account Credit Initialization
- Property 2: Password Validation Rules
- Property 3: File Format Validation
- ... (28 more properties)

Each property test follows the same pattern and can be run independently or as part of the full test suite.

## Resources

- [fast-check Documentation](https://github.com/dubzzz/fast-check)
- [Vitest Documentation](https://vitest.dev/)
- [Supabase RLS Guide](https://supabase.com/docs/guides/auth/row-level-security)
- [Property-Based Testing Introduction](https://fsharpforfunandprofit.com/posts/property-based-testing/)
