# Load Testing Quick Reference

## Quick Start

```bash
# 1. Create test users (one-time setup)
npm run create-test-users

# 2. Run full load test (100 concurrent users)
npm run load-test

# 3. Analyze results
npm run analyze-load-test
```

## Individual Test Scenarios

```bash
# Authentication flow only
npm run load-test:auth

# Generation pipeline only
npm run load-test:generation

# Full user journey
npm run load-test:full
```

## Custom Load Profiles

```bash
# Baseline test (10 users, 5 minutes)
k6 run --vus 10 --duration 5m load-tests/k6/full-user-journey.js

# Target load (100 users, 10 minutes)
k6 run --vus 100 --duration 10m load-tests/k6/full-user-journey.js

# Stress test (progressive ramp to 200 users)
k6 run --stage 2m:50 --stage 5m:100 --stage 3m:150 --stage 2m:200 --stage 2m:0 load-tests/k6/full-user-journey.js

# Soak test (80 users for 30 minutes)
k6 run --vus 80 --duration 30m load-tests/k6/full-user-journey.js
```

## Performance Requirements

| Metric | Target | Requirement |
|--------|--------|-------------|
| API Response Time (P95) | ≤800ms | 11.2 |
| Page Load Time (P75) | ≤3s | 11.3 |
| Database Query (P95) | ≤150ms | 11.4 |
| Generation Time (P90) | ≤3min | 10.4 |
| Error Rate | <1% | - |
| Concurrent Users | 100 | 11.2 |

## Test Results Location

```
oppic-app/load-tests/results/
├── auth-flow-summary.json
├── generation-flow-summary.json
├── full-user-journey-summary.json
├── full-user-journey-summary.html
└── analysis-report.txt
```

## Environment Variables

Create `.env.loadtest`:

```bash
BASE_URL=https://oppic-staging.vercel.app
TEST_USER_EMAIL=loadtest@oppic.io
TEST_USER_PASSWORD=LoadTest123!
```

## Common Issues

**Issue: Test users don't exist**
```bash
npm run create-test-users
```

**Issue: Connection errors**
- Check BASE_URL in environment
- Verify staging/production is accessible
- Check firewall/network settings

**Issue: High error rates**
- Review Sentry logs
- Check database connection pool
- Verify API rate limits

## Monitoring During Tests

### Database Performance
```sql
-- Monitor query performance
SELECT query, calls, mean_exec_time, max_exec_time
FROM pg_stat_statements
WHERE query NOT LIKE '%pg_stat_statements%'
ORDER BY mean_exec_time DESC
LIMIT 20;
```

### API Metrics
- Check Vercel Analytics dashboard
- Monitor Sentry performance
- Review PostHog events

## Next Steps After Testing

1. ✅ Review test results
2. ✅ Compare against requirements
3. ✅ Identify bottlenecks
4. ✅ Implement optimizations
5. ✅ Re-run tests
6. ✅ Document findings
7. ✅ Update performance baselines

## Resources

- Full Guide: `LOAD_TESTING_GUIDE.md`
- k6 Docs: https://k6.io/docs/
- Test Scripts: `load-tests/k6/`
- Helper Scripts: `load-tests/scripts/`
