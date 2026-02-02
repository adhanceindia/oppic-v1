# Performance Monitoring Setup

This document describes the performance monitoring infrastructure for oppic.io, including Lighthouse CI, API response time monitoring, database query performance tracking, and alerting.

## Overview

The performance monitoring system tracks three key metrics:

1. **API Response Times** - Target: <800ms at P95 (Requirement 11.2)
2. **Page Load Times** - Target: <3s at P75 (Requirement 11.3)
3. **Database Query Performance** - Target: <150ms at P95 (Requirement 11.4)

## Components

### 1. Lighthouse CI

Lighthouse CI runs automated performance audits on every push and pull request.

**Configuration:** `.lighthouserc.json`

**Metrics Tracked:**
- Performance Score (target: ≥75)
- First Contentful Paint (target: ≤3s)
- Largest Contentful Paint (target: ≤4s)
- Cumulative Layout Shift (target: ≤0.1)
- Total Blocking Time (target: ≤600ms)
- Speed Index (target: ≤4s)
- Time to Interactive (target: ≤5s)

**GitHub Workflow:** `.github/workflows/lighthouse-ci.yml`

The workflow:
1. Builds the application
2. Starts the production server
3. Runs Lighthouse audits on key pages
4. Uploads results as artifacts
5. Comments on PRs with performance metrics

**Running Locally:**
```bash
# Install Lighthouse CI
npm install -g @lhci/cli

# Build the app
npm run build

# Run Lighthouse CI
cd oppic-app
lhci autorun
```

### 2. API Response Time Monitoring

**Implementation:** `lib/performance-monitor.ts`

Tracks API response times and alerts when thresholds are exceeded.

**Usage in API Routes:**

```typescript
import { measureAsync } from '@/lib/performance-monitor'

export async function GET(request: NextRequest) {
  return measureAsync(
    'GET /api/models',
    'api_response',
    async () => {
      // Your API logic here
      const data = await fetchData()
      return NextResponse.json(data)
    },
    { route: '/api/models' }
  )
}
```

**Alternative: Performance Middleware**

```typescript
import { createPerformanceMiddleware } from '@/lib/performance-monitor'

const performanceMiddleware = createPerformanceMiddleware('/api/models')

export async function GET(request: NextRequest) {
  return performanceMiddleware(request, async () => {
    // Your API logic here
    const data = await fetchData()
    return NextResponse.json(data)
  })
}
```

### 3. Database Query Performance Monitoring

**Implementation:** `lib/supabase/performance.ts`

Wraps Supabase queries with performance tracking.

**Usage:**

```typescript
import { monitorQuery } from '@/lib/supabase/performance'
import { createClient } from '@/lib/supabase/server'

const supabase = await createClient()

// Monitor a query
const { data, error } = await monitorQuery(
  'fetch_user_generations',
  supabase
    .from('generations')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20),
  { userId, table: 'generations' }
)
```

**Alternative: Monitored Client**

```typescript
import { createMonitoredSupabaseClient } from '@/lib/supabase/performance'
import { createClient } from '@/lib/supabase/server'

const supabase = await createClient()
const monitored = createMonitoredSupabaseClient(supabase)

// Automatically monitored
const result = await monitored.select(
  'generations',
  supabase
    .from('generations')
    .select('*')
    .eq('user_id', userId)
)
```

### 4. Web Vitals Monitoring

**Implementation:** `components/analytics/web-vitals.tsx`

Tracks Core Web Vitals on the client side.

**Metrics Tracked:**
- CLS (Cumulative Layout Shift) - target: ≤0.1
- FID (First Input Delay) - target: ≤100ms
- FCP (First Contentful Paint) - target: ≤1.8s
- LCP (Largest Contentful Paint) - target: ≤2.5s
- TTFB (Time to First Byte) - target: ≤800ms
- INP (Interaction to Next Paint) - target: ≤200ms

**Integration:**

The `WebVitalsMonitor` component is automatically included in the root layout (`app/layout.tsx`). No additional setup required.

### 5. Performance Metrics API

**Endpoint:** `GET /api/performance/metrics`

Query performance metrics and statistics.

**Query Parameters:**
- `type`: Filter by metric type (api_response, database_query, page_load, generation_pipeline)
- `timeRange`: Time range for metrics (1h, 24h, 7d, 30d)
- `name`: Filter by specific metric name

**Example:**
```bash
curl -H "Authorization: Bearer <token>" \
  "https://oppic.io/api/performance/metrics?type=api_response&timeRange=24h"
```

**Response:**
```json
{
  "timeRange": {
    "start": "2024-01-01T00:00:00Z",
    "end": "2024-01-02T00:00:00Z"
  },
  "thresholds": {
    "API_RESPONSE_P95": 800,
    "PAGE_LOAD_P75": 3000,
    "DATABASE_QUERY_P95": 150
  },
  "metrics": {
    "api_response": {
      "count": 1234,
      "p50": 120,
      "p75": 250,
      "p95": 650,
      "p99": 890,
      "mean": 180,
      "violations": 12
    }
  }
}
```

## Alerting

### Threshold Violations

When a metric exceeds its threshold, the system:

1. **Logs a warning** to the console (development)
2. **Sends an alert to Sentry** with context
3. **Tracks the event in PostHog** for analytics

**Thresholds:**

```typescript
export const PERFORMANCE_THRESHOLDS = {
  API_RESPONSE_P95: 800,      // 800ms at P95
  PAGE_LOAD_P75: 3000,        // 3s at P75
  DATABASE_QUERY_P95: 150,    // 150ms at P95
  SLOW_API_WARNING: 500,      // Warning threshold for API
  SLOW_DB_WARNING: 100,       // Warning threshold for DB
}
```

### Sentry Integration

Performance metrics are automatically sent to Sentry using the `Sentry.metrics.distribution()` API.

**View in Sentry:**
1. Go to Sentry dashboard
2. Navigate to "Performance" section
3. Filter by custom metrics: `performance.api_response`, `performance.database_query`, etc.

### PostHog Integration

Performance events are tracked in PostHog for analytics and trend analysis.

**Events:**
- `performance_metric` - All performance measurements
- `web_vital` - Core Web Vitals measurements
- `web_vital_threshold_exceeded` - When Web Vitals exceed thresholds
- `page_load` - Page load timing
- `slow_page_load` - When page load exceeds 3s

## Monitoring Dashboard

### Sentry Performance Dashboard

1. Go to Sentry → Performance
2. View custom metrics:
   - `performance.api_response`
   - `performance.database_query`
   - `performance.page_load`
   - `performance.generation_pipeline`

### PostHog Analytics

1. Go to PostHog → Insights
2. Create custom dashboards with:
   - Performance metric trends
   - Web Vitals over time
   - Slow page load frequency
   - API response time distribution

### Lighthouse CI Reports

1. Check GitHub Actions artifacts after each run
2. View detailed HTML reports
3. Compare performance across commits

## Best Practices

### 1. Monitor Critical Paths

Always add performance monitoring to:
- Authentication endpoints
- Generation pipeline
- Credit transactions
- Database queries in hot paths

### 2. Use Descriptive Names

```typescript
// Good
await measureAsync('fetch_user_generations_with_filters', 'database_query', ...)

// Bad
await measureAsync('query1', 'database_query', ...)
```

### 3. Include Metadata

```typescript
await monitorQuery(
  'fetch_generations',
  query,
  {
    userId,
    filters: { status: 'completed' },
    limit: 20
  }
)
```

### 4. Don't Over-Monitor

- Don't monitor every single function
- Focus on user-facing operations
- Monitor at API boundaries, not internal helpers

### 5. Review Metrics Regularly

- Check Sentry performance dashboard weekly
- Review Lighthouse CI results on PRs
- Investigate threshold violations promptly

## Troubleshooting

### Slow API Responses

1. Check Sentry for the specific endpoint
2. Review database query performance
3. Check for N+1 queries
4. Consider adding indexes
5. Implement caching if appropriate

### Slow Database Queries

1. Use `EXPLAIN ANALYZE` in PostgreSQL
2. Check for missing indexes
3. Review query complexity
4. Consider query optimization
5. Check for table locks

### Poor Lighthouse Scores

1. Review the detailed Lighthouse report
2. Check for large bundle sizes
3. Optimize images (use Next.js Image component)
4. Implement code splitting
5. Defer non-critical JavaScript
6. Optimize CSS delivery

## Future Enhancements

### Phase 2 (Post-MVP)

1. **Real-time Performance Dashboard**
   - Custom dashboard for internal monitoring
   - Real-time alerts via Slack/email
   - Historical trend analysis

2. **Advanced Query Optimization**
   - Automatic slow query detection
   - Query plan analysis
   - Index recommendations

3. **Synthetic Monitoring**
   - Scheduled performance tests
   - Multi-region monitoring
   - Uptime monitoring

4. **Performance Budgets**
   - Enforce bundle size limits
   - Block PRs that degrade performance
   - Automated performance regression detection

## References

- [Lighthouse CI Documentation](https://github.com/GoogleChrome/lighthouse-ci)
- [Web Vitals](https://web.dev/vitals/)
- [Sentry Performance Monitoring](https://docs.sentry.io/product/performance/)
- [PostHog Analytics](https://posthog.com/docs)
- [Next.js Performance](https://nextjs.org/docs/app/building-your-application/optimizing)
