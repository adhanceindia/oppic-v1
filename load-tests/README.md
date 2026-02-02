# Load Testing for oppic.io

This directory contains load testing scripts and tools for validating the oppic.io platform's performance under production traffic conditions.

## Quick Start

```bash
# 1. Install k6 (if not already installed)
# macOS:
brew install k6

# Linux:
sudo apt-get install k6

# Windows:
choco install k6

# 2. Create test users (one-time setup)
npm run create-test-users

# 3. Run load test
npm run load-test

# 4. Analyze results
npm run analyze-load-test results/full-user-journey-summary.json
```

## Directory Structure

```
load-tests/
├── k6/                          # k6 test scripts
│   ├── auth-flow.js            # Authentication flow test
│   ├── generation-flow.js      # Generation pipeline test
│   ├── full-user-journey.js    # Complete user journey test
│   └── utils/                  # Shared utilities
│       ├── config.js           # Test configuration
│       ├── thresholds.js       # Performance thresholds
│       └── helpers.js          # Helper functions
├── artillery/                   # Artillery test scripts (alternative)
├── scripts/                     # Helper scripts
│   ├── create-test-users.ts    # Create test user accounts
│   └── analyze-results.ts      # Analyze test results
├── test-data/                   # Sample test images
└── results/                     # Test results output
```

## Available Test Scripts

### npm Scripts

```bash
# Create test users
npm run create-test-users

# Run all tests
npm run load-test                    # Full user journey (100 users)
npm run load-test:auth              # Authentication flow only
npm run load-test:generation        # Generation pipeline only
npm run load-test:full              # Full user journey

# Load profiles
npm run load-test:baseline          # 10 users, 5 minutes
npm run load-test:target            # 100 users, 10 minutes
npm run load-test:stress            # Progressive ramp to 200 users
npm run load-test:soak              # 80 users, 30 minutes

# Analyze results
npm run analyze-load-test <path-to-json>
```

### Direct k6 Commands

```bash
# Custom VU count and duration
k6 run --vus 50 --duration 5m load-tests/k6/full-user-journey.js

# Custom stages
k6 run --stage 1m:10 --stage 3m:50 --stage 1m:0 load-tests/k6/full-user-journey.js

# Export results
k6 run --out json=results/test.json load-tests/k6/full-user-journey.js
```

## Test Scenarios

### 1. Authentication Flow (`auth-flow.js`)
Tests user authentication:
- Signup (20% of users)
- Login (80% of users)
- Session validation

**Metrics:**
- Login duration
- Signup duration
- Success rates

### 2. Generation Flow (`generation-flow.js`)
Tests the AI generation pipeline:
- Upload product image
- Select model and settings
- Initiate generation
- Poll for completion
- Verify result

**Metrics:**
- Generation duration (P90)
- Polling attempts
- Success rate (≥95%)

### 3. Full User Journey (`full-user-journey.js`)
Tests complete user flow:
- Authentication
- Browse models
- Upload image
- Configure settings
- Generate image
- View result
- Download image
- View history

**Metrics:**
- Complete journey duration
- Success rate
- All component metrics

## Performance Requirements

| Metric | Target | Requirement |
|--------|--------|-------------|
| API Response Time (P95) | ≤800ms | 11.2 |
| Page Load Time (P75) | ≤3s | 11.3 |
| Database Query (P95) | ≤150ms | 11.4 |
| Generation Time (P90) | ≤3min | 10.4 |
| Error Rate | <1% | - |
| Concurrent Users | 100 | 11.2 |

## Test Users

Test users are created with:
- **Email**: `loadtest-{1-100}@oppic.io`
- **Password**: `LoadTest123!`
- **Initial Credits**: 50

Create them with:
```bash
npm run create-test-users
```

## Environment Configuration

Create `.env.loadtest` file:

```bash
BASE_URL=https://oppic-staging.vercel.app
API_BASE_URL=${BASE_URL}/api
TEST_USER_EMAIL=loadtest@oppic.io
TEST_USER_PASSWORD=LoadTest123!
```

## Test Results

Results are saved to `results/` directory:
- `auth-flow-summary.json` - Authentication test results
- `generation-flow-summary.json` - Generation test results
- `full-user-journey-summary.json` - Complete journey results (JSON)
- `full-user-journey-summary.html` - Complete journey results (HTML)
- `analysis-report.txt` - Performance analysis report

## Analyzing Results

### Automated Analysis

```bash
npm run analyze-load-test results/full-user-journey-summary.json
```

This generates:
- Performance metrics vs requirements
- Pass/fail status for each requirement
- Optimization recommendations
- Overall assessment

### Manual Analysis

Review the JSON output for:
- `metrics.http_req_duration` - API response times
- `metrics.generation_duration` - Generation completion times
- `metrics.http_req_failed` - Error rates
- `metrics.user_journey_success` - Success rates

## Database Performance Monitoring

During load tests, monitor database performance:

```sql
-- Enable pg_stat_statements
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

-- Reset statistics
SELECT pg_stat_statements_reset();

-- Monitor during test
SELECT 
  query,
  calls,
  mean_exec_time,
  max_exec_time
FROM pg_stat_statements
WHERE query NOT LIKE '%pg_stat_statements%'
ORDER BY mean_exec_time DESC
LIMIT 20;
```

## Common Issues

### Test users don't exist
```bash
npm run create-test-users
```

### Connection errors
- Check `BASE_URL` in environment
- Verify staging/production is accessible
- Check firewall/network settings

### High error rates
- Review Sentry logs
- Check database connection pool
- Verify API rate limits
- Check GPU worker availability

### Generation timeouts
- Verify GPU workers are running
- Check generation queue depth
- Review worker logs

## CI/CD Integration

Load tests can be integrated into CI/CD:

```yaml
# .github/workflows/load-test.yml
name: Load Test
on:
  schedule:
    - cron: '0 2 * * *'  # Daily at 2 AM
  workflow_dispatch:

jobs:
  load-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Install k6
        run: |
          sudo apt-get update
          sudo apt-get install k6
      - name: Run load test
        run: npm run load-test:target
      - name: Analyze results
        run: npm run analyze-load-test results/full-user-journey-summary.json
```

## Best Practices

1. **Start with baseline** - Establish current performance
2. **Test incrementally** - Don't jump straight to 100 users
3. **Monitor during tests** - Watch database, API, and GPU metrics
4. **Analyze thoroughly** - Review all metrics, not just pass/fail
5. **Document findings** - Keep records of test results
6. **Optimize iteratively** - Fix bottlenecks and re-test
7. **Test regularly** - Schedule weekly/monthly load tests

## Next Steps

1. ✅ Create test users
2. ✅ Run baseline test (10 users)
3. ✅ Run target load test (100 users)
4. ✅ Analyze results
5. ✅ Identify bottlenecks
6. ✅ Implement optimizations
7. ✅ Re-run tests
8. ✅ Document findings

## Resources

- **Full Guide**: `../LOAD_TESTING_GUIDE.md`
- **Quick Reference**: `../LOAD_TESTING_QUICK_REFERENCE.md`
- **Task Summary**: `../TASK_22.2_LOAD_TESTING_SUMMARY.md`
- **k6 Documentation**: https://k6.io/docs/
- **Artillery Documentation**: https://artillery.io/docs/

## Support

For questions or issues:
1. Review the full load testing guide
2. Check the quick reference
3. Review k6 documentation
4. Check test script comments
5. Contact the DevOps team
