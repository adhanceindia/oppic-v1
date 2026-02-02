# Load Testing Guide for oppic.io

## Overview

This guide provides comprehensive instructions for performing load testing on the oppic.io platform to verify system performance under production traffic conditions. Load testing validates that the system meets the performance requirements specified in Requirements 11.2, 11.3, and 11.4.

## Performance Requirements

Based on the requirements document, the system must meet these performance targets:

- **API Response Time**: ≤800ms at 95th percentile (Requirement 11.2)
- **Page Load Time**: ≤3 seconds at 75th percentile (Requirement 11.3)
- **Database Query Performance**: ≤150ms at 95th percentile (Requirement 11.4)
- **Concurrent Users**: Support 100 concurrent users
- **Generation Pipeline**: Complete generations within 3 minutes at 90th percentile

## Load Testing Strategy

### Testing Approach

We use a **progressive load testing** approach:

1. **Baseline Testing**: Establish performance baseline with 10 concurrent users
2. **Target Load Testing**: Test with 100 concurrent users (production target)
3. **Stress Testing**: Gradually increase to 150-200 users to find breaking points
4. **Soak Testing**: Run at 80% capacity (80 users) for 30 minutes to detect memory leaks

### Test Scenarios

We test four critical user flows:

1. **Authentication Flow**: Signup → Login → Session validation
2. **Upload Flow**: Upload product image → Validate → Preview
3. **Generation Flow**: Select model → Configure settings → Generate → Poll status
4. **Download Flow**: View history → Download image → Batch download

### Tools Selection

**Primary Tool: k6** (https://k6.io/)
- Modern, developer-friendly load testing tool
- JavaScript-based test scripts
- Excellent metrics and reporting
- Cloud and local execution support
- Built-in support for HTTP/2 and WebSockets

**Alternative: Artillery** (https://artillery.io/)
- YAML-based configuration
- Good for simpler scenarios
- Built-in reporting

**Database Monitoring: PostgreSQL pg_stat_statements**
- Track query performance
- Identify slow queries
- Monitor connection pool usage

## Installation and Setup

### Install k6

**macOS:**
```bash
brew install k6
```

**Linux:**
```bash
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

**Windows:**
```powershell
choco install k6
```

**Docker:**
```bash
docker pull grafana/k6:latest
```

### Install Artillery (Alternative)

```bash
npm install -g artillery@latest
```

### Environment Setup

Create a `.env.loadtest` file:

```bash
# Base URL for testing
BASE_URL=https://oppic-staging.vercel.app
# Or for local testing:
# BASE_URL=http://localhost:3000

# Test user credentials
TEST_USER_EMAIL=loadtest@oppic.io
TEST_USER_PASSWORD=LoadTest123!

# API endpoints
API_BASE_URL=${BASE_URL}/api

# Test data
TEST_IMAGE_PATH=./test-data/sample-product.jpg
TEST_MODEL_ID=mdl_asian_female_athletic
TEST_POSE_ID=pose_standing_front
```

## Test Data Preparation

### Sample Images

Create a `test-data/` directory with sample product images:

```bash
mkdir -p oppic-app/load-tests/test-data
```

Add 10-20 sample product images (JPG, PNG) in various sizes:
- Small: 512x512 (500KB)
- Medium: 1024x1024 (2MB)
- Large: 2048x2048 (5MB)

### Test Users

Create test user accounts for load testing:

```bash
# Run the test user creation script
npm run create-test-users
```

This creates 100 test users with credentials:
- Email: `loadtest-{1-100}@oppic.io`
- Password: `LoadTest123!`
- Initial credits: 50 each

## Load Test Scripts

All load test scripts are located in `oppic-app/load-tests/`.

### Directory Structure

```
oppic-app/load-tests/
├── k6/
│   ├── auth-flow.js           # Authentication load test
│   ├── upload-flow.js         # Upload load test
│   ├── generation-flow.js     # Generation pipeline load test
│   ├── download-flow.js       # Download load test
│   ├── full-user-journey.js   # Complete user journey
│   └── utils/
│       ├── config.js          # Shared configuration
│       ├── helpers.js         # Helper functions
│       └── thresholds.js      # Performance thresholds
├── artillery/
│   ├── auth-flow.yml
│   ├── upload-flow.yml
│   ├── generation-flow.yml
│   └── full-journey.yml
├── test-data/
│   ├── sample-product-1.jpg
│   ├── sample-product-2.jpg
│   └── ...
├── results/
│   └── .gitkeep
└── scripts/
    ├── create-test-users.ts
    ├── cleanup-test-data.ts
    └── analyze-results.ts
```

## Running Load Tests

### Quick Start

Run all load tests with default settings:

```bash
cd oppic-app
npm run load-test
```

### Individual Test Scenarios

**1. Authentication Flow Test**

Tests signup, login, and session validation.

```bash
# k6
k6 run load-tests/k6/auth-flow.js

# Artillery
artillery run load-tests/artillery/auth-flow.yml
```

**2. Upload Flow Test**

Tests image upload, validation, and preview generation.

```bash
k6 run load-tests/k6/upload-flow.js
```

**3. Generation Flow Test**

Tests the complete generation pipeline including polling.

```bash
k6 run load-tests/k6/generation-flow.js
```

**4. Download Flow Test**

Tests image download and batch download functionality.

```bash
k6 run load-tests/k6/download-flow.js
```

**5. Full User Journey Test**

Tests the complete user flow from signup to download.

```bash
k6 run load-tests/k6/full-user-journey.js
```

### Custom Load Profiles

**Baseline Test (10 users):**
```bash
k6 run --vus 10 --duration 5m load-tests/k6/full-user-journey.js
```

**Target Load Test (100 users):**
```bash
k6 run --vus 100 --duration 10m load-tests/k6/full-user-journey.js
```

**Stress Test (Progressive):**
```bash
k6 run --stage 2m:50 --stage 5m:100 --stage 3m:150 --stage 2m:0 load-tests/k6/full-user-journey.js
```

**Soak Test (30 minutes at 80 users):**
```bash
k6 run --vus 80 --duration 30m load-tests/k6/full-user-journey.js
```

## Performance Benchmarks

### Acceptance Criteria

Based on requirements, these thresholds must be met:

| Metric | Target | Requirement |
|--------|--------|-------------|
| API Response Time (P95) | ≤800ms | 11.2 |
| Page Load Time (P75) | ≤3s | 11.3 |
| Database Query Time (P95) | ≤150ms | 11.4 |
| Generation Time (P90) | ≤3min | 10.4 |
| Error Rate | <1% | - |
| Concurrent Users | 100 | 11.2 |

### k6 Thresholds Configuration

Thresholds are defined in `load-tests/k6/utils/thresholds.js`:

```javascript
export const thresholds = {
  // HTTP request duration
  http_req_duration: ['p(95)<800'],
  
  // HTTP request failed rate
  http_req_failed: ['rate<0.01'],
  
  // Specific endpoint thresholds
  'http_req_duration{endpoint:api}': ['p(95)<800'],
  'http_req_duration{endpoint:page}': ['p(75)<3000'],
  
  // Generation-specific
  'generation_duration': ['p(90)<180000'], // 3 minutes
  
  // Database queries (tracked via custom metrics)
  'db_query_duration': ['p(95)<150'],
};
```

## Database Performance Testing

### Enable Query Monitoring

Connect to your PostgreSQL database and enable `pg_stat_statements`:

```sql
-- Enable extension
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

-- Reset statistics before test
SELECT pg_stat_statements_reset();
```

### Monitor During Load Test

Run this query during load testing to monitor performance:

```sql
SELECT 
  query,
  calls,
  mean_exec_time,
  max_exec_time,
  stddev_exec_time
FROM pg_stat_statements
WHERE query NOT LIKE '%pg_stat_statements%'
ORDER BY mean_exec_time DESC
LIMIT 20;
```

### Analyze After Load Test

```bash
# Run the analysis script
npm run analyze-db-performance
```

This generates a report showing:
- Slowest queries
- Most frequently called queries
- Queries exceeding 150ms threshold
- Connection pool utilization

## Results Analysis

### k6 Results

k6 outputs results to console and can export to various formats:

**Console Output:**
```bash
k6 run load-tests/k6/full-user-journey.js
```

**JSON Export:**
```bash
k6 run --out json=results/test-results.json load-tests/k6/full-user-journey.js
```

**CSV Export:**
```bash
k6 run --out csv=results/test-results.csv load-tests/k6/full-user-journey.js
```

**Cloud Results (k6 Cloud):**
```bash
k6 cloud load-tests/k6/full-user-journey.js
```

### Analyzing Results

Run the analysis script:

```bash
npm run analyze-load-test-results
```

This generates:
- Performance summary report
- Comparison against thresholds
- Bottleneck identification
- Recommendations for optimization

### Key Metrics to Review

1. **Response Time Distribution**
   - P50 (median)
   - P95 (95th percentile)
   - P99 (99th percentile)
   - Max response time

2. **Throughput**
   - Requests per second
   - Data transferred per second
   - Successful vs failed requests

3. **Error Rates**
   - HTTP error rate by status code
   - Timeout rate
   - Connection errors

4. **Resource Utilization**
   - CPU usage
   - Memory usage
   - Database connections
   - Network bandwidth

## Reporting Template

### Load Test Report Structure

```markdown
# Load Test Report - [Date]

## Test Configuration
- **Test Duration**: 10 minutes
- **Concurrent Users**: 100
- **Test Scenario**: Full user journey
- **Environment**: Staging

## Results Summary

### Performance Metrics
| Metric | Target | Actual | Status |
|--------|--------|--------|--------|
| API Response Time (P95) | ≤800ms | 650ms | ✅ PASS |
| Page Load Time (P75) | ≤3s | 2.1s | ✅ PASS |
| DB Query Time (P95) | ≤150ms | 120ms | ✅ PASS |
| Generation Time (P90) | ≤3min | 2m 15s | ✅ PASS |
| Error Rate | <1% | 0.3% | ✅ PASS |

### Throughput
- **Total Requests**: 45,230
- **Requests/sec**: 75.4
- **Data Transferred**: 2.3 GB
- **Successful Requests**: 99.7%

### Response Time Distribution
- **P50**: 320ms
- **P95**: 650ms
- **P99**: 1,200ms
- **Max**: 2,100ms

## Bottlenecks Identified
1. Generation polling creates high request volume
2. Image upload for large files (>5MB) occasionally exceeds threshold
3. Database connection pool reaches 80% utilization at peak

## Recommendations
1. Implement WebSocket for generation status updates
2. Add CDN caching for static assets
3. Increase database connection pool size from 20 to 30
4. Optimize generation history query with better indexing

## Conclusion
System meets all performance requirements for 100 concurrent users. Ready for production deployment.
```

## Performance Optimization Recommendations

### API Optimization

1. **Response Caching**
   - Cache model library responses (5 min TTL)
   - Cache pose data (5 min TTL)
   - Use ETags for conditional requests

2. **Database Query Optimization**
   - Add composite indexes for common queries
   - Use connection pooling (pgBouncer)
   - Implement read replicas for heavy read operations

3. **API Rate Limiting**
   - Implement per-user rate limits
   - Use Redis for distributed rate limiting
   - Return 429 with Retry-After header

### Generation Pipeline Optimization

1. **Queue Management**
   - Implement priority queue for paid users
   - Add queue position estimation
   - Batch similar requests

2. **GPU Resource Management**
   - Auto-scale GPU instances based on queue depth
   - Implement warm GPU pool for faster startup
   - Load balance across multiple GPU workers

3. **Status Polling Optimization**
   - Increase polling interval from 3s to 5s
   - Implement exponential backoff
   - Consider WebSocket for real-time updates

### Database Optimization

1. **Indexing Strategy**
   ```sql
   -- Add composite indexes for common queries
   CREATE INDEX idx_generations_user_status ON generations(user_id, status);
   CREATE INDEX idx_generations_user_created ON generations(user_id, created_at DESC);
   ```

2. **Connection Pooling**
   - Use pgBouncer or Supabase connection pooler
   - Set max connections: 30
   - Set pool timeout: 30s

3. **Query Optimization**
   - Use EXPLAIN ANALYZE for slow queries
   - Avoid N+1 queries with proper joins
   - Implement pagination for large result sets

### Frontend Optimization

1. **Asset Optimization**
   - Enable Next.js image optimization
   - Use WebP format for images
   - Implement lazy loading for images

2. **Code Splitting**
   - Dynamic imports for heavy components
   - Route-based code splitting
   - Vendor bundle optimization

3. **Caching Strategy**
   - Service worker for offline support
   - Cache API responses with SWR
   - Use CDN for static assets

## Continuous Load Testing

### CI/CD Integration

Add load testing to your CI/CD pipeline:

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
          sudo gpg -k
          sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
          echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
          sudo apt-get update
          sudo apt-get install k6
      
      - name: Run load test
        run: |
          k6 run --out json=results.json load-tests/k6/full-user-journey.js
      
      - name: Analyze results
        run: |
          npm run analyze-load-test-results
      
      - name: Upload results
        uses: actions/upload-artifact@v3
        with:
          name: load-test-results
          path: results/
```

### Monitoring and Alerts

Set up alerts for performance degradation:

1. **Sentry Performance Monitoring**
   - Alert on P95 response time > 800ms
   - Alert on error rate > 1%

2. **Database Monitoring**
   - Alert on query time > 150ms
   - Alert on connection pool > 90%

3. **Custom Metrics**
   - Track generation completion time
   - Monitor queue depth
   - Track credit transaction latency

## Troubleshooting

### Common Issues

**Issue: High response times**
- Check database query performance
- Review API endpoint logs
- Check external service latency (Stripe, Supabase)

**Issue: High error rates**
- Review error logs in Sentry
- Check rate limiting configuration
- Verify database connection pool

**Issue: Generation timeouts**
- Check GPU worker availability
- Review queue depth
- Verify worker health endpoints

**Issue: Database connection errors**
- Increase connection pool size
- Check for connection leaks
- Review long-running queries

## Next Steps

After completing load testing:

1. ✅ Document all test results
2. ✅ Address any performance bottlenecks
3. ✅ Re-run tests to verify improvements
4. ✅ Update performance baselines
5. ✅ Schedule regular load testing (weekly/monthly)
6. ✅ Set up continuous monitoring
7. ✅ Create runbooks for performance incidents

## Resources

- [k6 Documentation](https://k6.io/docs/)
- [Artillery Documentation](https://www.artillery.io/docs)
- [PostgreSQL Performance Tuning](https://wiki.postgresql.org/wiki/Performance_Optimization)
- [Next.js Performance](https://nextjs.org/docs/advanced-features/measuring-performance)
- [Vercel Analytics](https://vercel.com/docs/analytics)

## Support

For questions or issues with load testing:
- Review this guide
- Check the load test scripts in `load-tests/`
- Consult the team's performance monitoring dashboard
- Contact the DevOps team for infrastructure questions
