# oppic.io Test Suite

This directory contains the test suite for the oppic.io MVP, including property-based tests and unit tests.

## Test Structure

```
tests/
├── properties/          # Property-based tests (PBT)
│   └── generation-history-rls.test.ts
├── unit/               # Unit tests (to be added)
├── integration/        # Integration tests (to be added)
└── setup.ts           # Test setup and configuration
```

## Property-Based Testing

We use [fast-check](https://github.com/dubzzz/fast-check) for property-based testing. Each property test validates a universal correctness property across randomly generated test data.

### Running Property Tests

```bash
# Run all tests
npm test

# Run only property tests
npm run test:properties

# Run tests in watch mode
npm run test:watch

# Run tests with UI
npm run test:ui
```

### Property Test Configuration

- **Iterations**: 100 runs per property test (as specified in design document)
- **Timeout**: 30 seconds per test
- **Shrinking**: Enabled to find minimal failing examples

## Test Requirements

### Environment Variables

Property tests that interact with Supabase require the following environment variables in `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

If these are not set, the tests will be skipped with a warning.

### Database Setup

Before running property tests:

1. Ensure Supabase is running (local or cloud)
2. Run migrations: `npm run db:migrate`
3. Optionally seed test data: `npm run db:seed`

## Property Tests

### Property 15: Generation History Completeness

**File**: `properties/generation-history-rls.test.ts`

**Validates**: Requirements 7.1, 12.3

**Property**: For any user, querying the generation history SHALL return all generations belonging to that user and no generations belonging to other users (row-level security).

**Test Strategy**:

- Generates 2-5 test users with random data
- Creates 1-10 generations per user
- Verifies each user can only access their own generations
- Verifies no cross-user data leakage
- Runs 100 iterations with different random data

## Writing New Tests

### Property Test Template

```typescript
/**
 * Property-Based Test: [Property Name]
 * Feature: oppic-mvp, Property [N]: [Property Name]
 *
 * [Property description]
 *
 * Validates: Requirements [X.Y, Z.W]
 */

import { describe, test, expect } from 'vitest'
import * as fc from 'fast-check'

describe('Property [N]: [Property Name]', () => {
  test('[test description]', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Define arbitraries (test data generators)
        fc.record({
          // ... test data structure
        }),
        async (testData) => {
          // Test implementation
          // 1. Setup
          // 2. Execute
          // 3. Assert property holds
        }
      ),
      { numRuns: 100 }
    )
  })
})
```

## Continuous Integration

Tests run automatically in CI/CD pipeline:

1. Lint and type check
2. Run unit tests
3. Run property tests (100 iterations each)
4. Check code coverage (≥80%)

## Troubleshooting

### Tests are skipped

- Check that environment variables are set in `.env.local`
- Verify Supabase connection with `npm run db:verify`

### Tests timeout

- Increase timeout in `vitest.config.ts`
- Check database performance
- Verify network connectivity to Supabase

### Property test failures

- Review the shrunk counterexample in the error output
- Check if the property is correctly specified
- Verify test data generators produce valid inputs
- Check for race conditions in async operations

## Resources

- [fast-check Documentation](https://github.com/dubzzz/fast-check/tree/main/documentation)
- [Vitest Documentation](https://vitest.dev/)
- [Property-Based Testing Guide](https://fsharpforfunandprofit.com/posts/property-based-testing/)
