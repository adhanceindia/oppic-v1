# Task 20.2: Performance Monitoring Setup - Implementation Summary

## Overview

Implemented comprehensive performance monitoring infrastructure for oppic.io, including Lighthouse CI, API response time tracking, database query performance monitoring, and automated alerting.

## Requirements Addressed

- **Requirement 11.2**: API response times <800ms at P95
- **Requirement 11.3**: Page load times <3s at P75
- **Requirement 11.4**: Database query performance <150ms at P95

## Components Implemented

### 1. Lighthouse CI Configuration

**File**: `.lighthouserc.json`

- Automated performance audits on every push/PR
- Tests 5 key pages (home, login, signup, dashboard, generate)
- Enforces performance thresholds:
  - Performance Score ≥75
  - First Contentful Paint ≤3s
  - Largest Contentful Paint ≤4s
  - Cumulative Layout Shift ≤0.1
  - Total Blocking Time ≤600ms

**GitHub Workflow**: `.github/workflows/lighthouse-ci.yml`

- Runs on push and pull requests
- Uploads results as artifacts
- Comments on PRs with performance metrics

### 2. Performance Monitoring Library

**File**: `lib/performance-monitor.ts`

Core utilities for tracking performance metrics:

- `trackPerformance()` - Track any performance metric
- `measureAsync()` - Measure async function execution time
- `measureSync()` - Measure sync function execution time
- `createPerformanceMiddleware()` - API route middleware
- `calculateStats()` - Calculate P50, P75, P95, P99 statistics

**Features**:
- Automatic threshold violation detection
- Integration with Sentry for alerting
- Integration with PostHog for analytics
- Console warnings in development

**Thresholds**:
```typescript
{
  API_RESPONSE_P95: 800,      // 800ms at P95
  PAGE_LOAD_P75: 3000,        // 3s at P75
  DATABASE_QUERY_P95: 150,    // 150ms at P95
  SLOW_API_WARNING: 500,      // Warning threshold
  SLOW_DB_WARNING: 100,       // Warning threshold
}
```

### 3. Database Query Performance Monitoring

**File**: `lib/supabase/performance.ts`

Supabase-specific performance monitoring:

- `monitorQuery()` - Wrap any Supabase query with monitoring
- `createMonitoredSupabaseClient()` - Auto-monitoring client wrapper
- Tracks all database operations (SELECT, INSERT, UPDATE, DELETE, RPC)

**Usage Example**:
```typescript
const { data, error } = await monitorQuery(
  'fetch_user_generations',
  supabase.from('generations').select('*').eq('user_id', userId)
)
```

### 4. Web Vitals Monitoring

**File**: `components/analytics/web-vitals.tsx`

Client-side performance monitoring:

- Tracks Core Web Vitals (CLS, FID, FCP, LCP, TTFB, INP)
- Automatic threshold checking
- Sends metrics to PostHog
- Integrated into root layout

**Metrics Tracked**:
- CLS (Cumulative Layout Shift) ≤0.1
- FID (First Input Delay) ≤100ms
- FCP (First Contentful Paint) ≤1.8s
- LCP (Largest Contentful Paint) ≤2.5s
- TTFB (Time to First Byte) ≤800ms
- INP (Interaction to Next Paint) ≤200ms

### 5. Performance Metrics API

**File**: `app/api/performance/metrics/route.ts`

REST API for querying performance metrics:

- `GET /api/performance/metrics`
- Query parameters: type, timeRange, name
- Returns statistics and threshold information
- Authenticated endpoint

### 6. Documentation

**Files**:
- `PERFORMANCE_MONITORING.md` - Complete documentation
- `PERFORMANCE_QUICK_REFERENCE.md` - Quick reference guide

## Integration Points

### Sentry Integration

Performance metrics are automatically sent to Sentry:

```typescript
Sentry.metrics.distribution(
  `performance.${metric.type}`,
  metric.duration,
  { unit: 'millisecond', tags: { name: metric.name } }
)
```

**Alerts**: Threshold violations trigger Sentry warnings

### PostHog Integration

Performance events tracked in PostHog:

- `performance_metric` - All measurements
- `web_vital` - Core Web Vitals
- `web_vital_threshold_exceeded` - Threshold violations
- `page_load` - Page load timing
- `slow_page_load` - Slow page loads (>3s)

### Root Layout Integration

**File**: `app/layout.tsx`

Added `<WebVitalsMonitor />` component to automatically track Web Vitals on all pages.

## Usage Examples

### Monitor an API Route

```typescript
import { measureAsync } from '@/lib/performance-monitor'

export async function GET(request: NextRequest) {
  return measureAsync(
    'GET /api/models',
    'api_response',
    async () => {
      const data = await fetchModels()
      return NextResponse.json(data)
    },
    { route: '/api/models' }
  )
}
```

### Monitor a Database Query

```typescript
import { monitorQuery } from '@/lib/supabase/performance'

const { data, error } = await monitorQuery(
  'fetch_generations',
  supabase
    .from('generations')
    .select('*')
    .eq('user_id', userId)
    .limit(20),
  { userId, table: 'generations' }
)
```

### Track Custom Metrics

```typescript
import { trackPerformance } from '@/lib/performance-monitor'

trackPerformance({
  type: 'generation_pipeline',
  name: 'image_preprocessing',
  duration: 1234,
  timestamp: Date.now(),
  metadata: { imageSize: '2048x2048' }
})
```

## Testing

### Run Lighthouse CI Locally

```bash
# Install dependencies
npm install

# Run Lighthouse CI
npm run lighthouse:local
```

### View Performance Metrics

```bash
# Query the performance API
curl -H "Authorization: Bearer <token>" \
  "http://localhost:3000/api/performance/metrics?timeRange=24h"
```

## Monitoring Dashboards

### Sentry Performance Dashboard

1. Go to Sentry → Performance
2. View custom metrics:
   - `performance.api_response`
   - `performance.database_query`
   - `performance.page_load`
   - `performance.generation_pipeline`

### PostHog Analytics

1. Go to PostHog → Insights
2. Create dashboards with:
   - Performance metric trends
   - Web Vitals over time
   - Slow page load frequency
   - API response time distribution

### Lighthouse CI Reports

1. Check GitHub Actions artifacts
2. View detailed HTML reports
3. Compare performance across commits

## Alerting

### Automatic Alerts

When metrics exceed thresholds:

1. **Console Warning** (development)
2. **Sentry Alert** (production)
3. **PostHog Event** (analytics)

### Alert Channels

- **Sentry**: Email and Slack notifications (configure in Sentry)
- **PostHog**: Custom alerts and webhooks (configure in PostHog)

## Performance Thresholds

| Metric | Threshold | Status |
|--------|-----------|--------|
| API Response Time (P95) | <800ms | ✅ Monitored |
| Page Load Time (P75) | <3s | ✅ Monitored |
| Database Query (P95) | <150ms | ✅ Monitored |
| Lighthouse Performance | ≥75 | ✅ Enforced in CI |
| First Contentful Paint | ≤3s | ✅ Enforced in CI |
| Largest Contentful Paint | ≤4s | ✅ Enforced in CI |
| Cumulative Layout Shift | ≤0.1 | ✅ Enforced in CI |

## Files Created

1. `.lighthouserc.json` - Lighthouse CI configuration
2. `.github/workflows/lighthouse-ci.yml` - CI workflow
3. `lib/performance-monitor.ts` - Core monitoring library
4. `lib/supabase/performance.ts` - Database monitoring
5. `components/analytics/web-vitals.tsx` - Web Vitals tracking
6. `app/api/performance/metrics/route.ts` - Metrics API
7. `PERFORMANCE_MONITORING.md` - Complete documentation
8. `PERFORMANCE_QUICK_REFERENCE.md` - Quick reference

## Files Modified

1. `package.json` - Added @lhci/cli and scripts
2. `app/layout.tsx` - Added WebVitalsMonitor component

## Next Steps

### Immediate (Post-Implementation)

1. Install dependencies: `npm install`
2. Run Lighthouse CI locally to verify setup
3. Test performance monitoring in development
4. Configure Sentry alerts for threshold violations

### Phase 2 (Future Enhancements)

1. **Real-time Dashboard**: Build custom performance dashboard
2. **Advanced Alerting**: Slack/email notifications for critical issues
3. **Synthetic Monitoring**: Scheduled performance tests
4. **Performance Budgets**: Enforce bundle size limits in CI
5. **Query Optimization**: Automatic slow query detection

## Best Practices

1. **Monitor Critical Paths**: Always add monitoring to user-facing operations
2. **Use Descriptive Names**: Make metric names clear and searchable
3. **Include Metadata**: Add context to help with debugging
4. **Don't Over-Monitor**: Focus on boundaries, not internal helpers
5. **Review Regularly**: Check dashboards weekly, investigate violations promptly

## Verification

To verify the implementation:

1. ✅ Lighthouse CI configuration exists
2. ✅ GitHub workflow runs on push/PR
3. ✅ Performance monitoring library implemented
4. ✅ Database query monitoring implemented
5. ✅ Web Vitals tracking integrated
6. ✅ Performance metrics API available
7. ✅ Documentation complete
8. ✅ Integration with Sentry and PostHog

## References

- [Lighthouse CI Documentation](https://github.com/GoogleChrome/lighthouse-ci)
- [Web Vitals](https://web.dev/vitals/)
- [Sentry Performance Monitoring](https://docs.sentry.io/product/performance/)
- [PostHog Analytics](https://posthog.com/docs)
- [Next.js Performance](https://nextjs.org/docs/app/building-your-application/optimizing)

## Status

✅ **COMPLETE** - All performance monitoring components implemented and documented.
