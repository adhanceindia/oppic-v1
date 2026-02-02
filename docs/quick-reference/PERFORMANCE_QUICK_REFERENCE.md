# Performance Monitoring Quick Reference

## Quick Start

### Install Dependencies
```bash
npm install
```

### Run Lighthouse CI Locally
```bash
npm run lighthouse:local
```

### View Performance Metrics
```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:3000/api/performance/metrics?timeRange=24h"
```

## Common Tasks

### 1. Monitor an API Route

```typescript
import { measureAsync } from '@/lib/performance-monitor'

export async function GET(request: NextRequest) {
  return measureAsync(
    'GET /api/your-route',
    'api_response',
    async () => {
      // Your logic here
      return NextResponse.json({ data: 'result' })
    }
  )
}
```

### 2. Monitor a Database Query

```typescript
import { monitorQuery } from '@/lib/supabase/performance'

const { data, error } = await monitorQuery(
  'fetch_user_data',
  supabase.from('users').select('*').eq('id', userId)
)
```

### 3. Monitor a Custom Operation

```typescript
import { trackPerformance } from '@/lib/performance-monitor'

const startTime = performance.now()
// ... your operation ...
const duration = performance.now() - startTime

trackPerformance({
  type: 'generation_pipeline',
  name: 'image_preprocessing',
  duration,
  timestamp: Date.now(),
  metadata: { imageSize: '2048x2048' }
})
```

## Performance Thresholds

| Metric | Threshold | Requirement |
|--------|-----------|-------------|
| API Response Time | <800ms (P95) | 11.2 |
| Page Load Time | <3s (P75) | 11.3 |
| Database Query | <150ms (P95) | 11.4 |

## Monitoring Locations

### Sentry
- Dashboard: https://sentry.io/organizations/oppic/performance/
- Metrics: `performance.api_response`, `performance.database_query`

### PostHog
- Dashboard: https://app.posthog.com
- Events: `performance_metric`, `web_vital`, `page_load`

### Lighthouse CI
- GitHub Actions: Check artifacts after each run
- Local: Run `npm run lighthouse:local`

## Troubleshooting

### Slow API Response
1. Check Sentry performance dashboard
2. Review database query times
3. Look for N+1 queries
4. Check external API calls

### Slow Database Query
1. Run `EXPLAIN ANALYZE` on the query
2. Check for missing indexes
3. Review query complexity
4. Consider caching

### Poor Lighthouse Score
1. Check bundle size
2. Optimize images
3. Implement code splitting
4. Review the detailed report

## Files

- **Configuration**: `.lighthouserc.json`
- **Monitoring Library**: `lib/performance-monitor.ts`
- **Database Monitoring**: `lib/supabase/performance.ts`
- **Web Vitals**: `components/analytics/web-vitals.tsx`
- **API Endpoint**: `app/api/performance/metrics/route.ts`
- **CI Workflow**: `.github/workflows/lighthouse-ci.yml`

## Documentation

See [PERFORMANCE_MONITORING.md](./PERFORMANCE_MONITORING.md) for complete documentation.
