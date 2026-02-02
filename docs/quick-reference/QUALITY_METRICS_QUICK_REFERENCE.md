# Quality Metrics Quick Reference

Quick guide for monitoring and verifying quality gates for oppic.io.

## Quality Gates Overview

| Metric | Beta Target | Production Target | Status |
|--------|-------------|-------------------|--------|
| AI Quality | ≥85% acceptable | ≥85% acceptable | ⚠️ Needs test set |
| Regeneration Rate | <35% | <30% | ✅ Trackable |
| Color Accuracy | ΔE <10 on 85%+ | ΔE <10 on 90%+ | ✅ Implemented |
| Processing Time | P90 <3 min | P90 <3 min | ✅ Monitored |
| System Uptime | >98% | >99% | ⚠️ Needs monitoring |
| Success Rate | ≥95% | ≥95% | ✅ Trackable |

## Quick Commands

### Check Quality Metrics via API

```bash
# Get summary metrics (last 7 days)
curl -H "Authorization: Bearer <token>" \
  "https://oppic.io/api/quality-metrics"

# Get metrics with target comparison
curl -H "Authorization: Bearer <token>" \
  "https://oppic.io/api/quality-metrics?format=targets&timeRange=30d"

# Get detailed daily metrics
curl -H "Authorization: Bearer <token>" \
  "https://oppic.io/api/quality-metrics?format=detailed&timeRange=7d"
```

### SQL Queries

#### Color Accuracy
```sql
-- Check color accuracy percentage
SELECT 
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE delta_e < 10) as acceptable,
  ROUND((COUNT(*) FILTER (WHERE delta_e < 10)::numeric / COUNT(*)::numeric * 100), 2) as percentage
FROM generations
WHERE status = 'completed' AND delta_e IS NOT NULL;
```

#### Regeneration Rate
```sql
-- Check regeneration rate
SELECT 
  COUNT(DISTINCT CASE WHEN parent_generation_id IS NULL THEN id END) as originals,
  COUNT(DISTINCT parent_generation_id) as regenerated,
  ROUND((COUNT(DISTINCT parent_generation_id)::numeric / 
         COUNT(DISTINCT CASE WHEN parent_generation_id IS NULL THEN id END)::numeric * 100), 2) as rate
FROM generations
WHERE status = 'completed';
```

#### Processing Time
```sql
-- Check P90 processing time
SELECT 
  ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY processing_time_seconds), 2) as p90_seconds
FROM generations
WHERE status = 'completed' AND processing_time_seconds IS NOT NULL;
```

#### Success Rate
```sql
-- Check generation success rate
SELECT 
  COUNT(*) FILTER (WHERE status = 'completed') as completed,
  COUNT(*) as total,
  ROUND((COUNT(*) FILTER (WHERE status = 'completed')::numeric / COUNT(*)::numeric * 100), 2) as success_rate
FROM generations
WHERE status IN ('completed', 'failed');
```

#### All Metrics at Once
```sql
-- Use the built-in view
SELECT * FROM quality_metrics_summary;

-- Or use the function for a specific time range
SELECT * FROM get_quality_metrics(
  NOW() - INTERVAL '7 days',
  NOW()
);
```

## Recording Quality Reviews

### Via SQL Function
```sql
-- Record a quality review for a generation
SELECT record_quality_review(
  '<generation-id>'::uuid,
  4,  -- Rating: 0=unacceptable, 1-5=acceptable
  'Good overall quality, minor color adjustment needed'  -- Optional notes
);
```

### Via API (Future Implementation)
```bash
# POST /api/generations/:id/review
curl -X POST \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"rating": 4, "notes": "Good quality"}' \
  "https://oppic.io/api/generations/<id>/review"
```

## Monitoring Dashboard Queries

### Daily Metrics
```sql
-- View daily quality metrics
SELECT * FROM daily_quality_metrics
ORDER BY metric_date DESC
LIMIT 30;
```

### Refresh Daily Metrics
```sql
-- Refresh the materialized view (run daily via cron)
SELECT refresh_daily_quality_metrics();
```

### Metrics by Model
```sql
-- Color accuracy by AI model
SELECT 
  model_id,
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE delta_e < 10) as acceptable,
  ROUND(AVG(delta_e), 2) as avg_delta_e
FROM generations
WHERE status = 'completed' AND delta_e IS NOT NULL
GROUP BY model_id
ORDER BY avg_delta_e;
```

### Metrics by Time Period
```sql
-- Weekly quality trends
SELECT 
  DATE_TRUNC('week', created_at) as week,
  COUNT(*) as total,
  ROUND(AVG(delta_e), 2) as avg_delta_e,
  ROUND((COUNT(*) FILTER (WHERE delta_e < 10)::numeric / COUNT(*)::numeric * 100), 2) as color_accuracy_pct,
  ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY processing_time_seconds), 2) as p90_time
FROM generations
WHERE status = 'completed' 
  AND delta_e IS NOT NULL
  AND created_at > NOW() - INTERVAL '3 months'
GROUP BY DATE_TRUNC('week', created_at)
ORDER BY week DESC;
```

## Quality Gate Verification Checklist

### Before Beta Launch

- [ ] **Run Migration**: Apply `20240202000001_add_quality_metrics.sql`
- [ ] **Update Worker**: Modify worker to store `delta_e` values
- [ ] **Create Test Set**: Prepare 100 diverse product images
- [ ] **Generate Test Images**: Run all test images through pipeline
- [ ] **Conduct Quality Review**: Manually review and rate test generations
- [ ] **Verify Color Accuracy**: Check ≥85% have ΔE <10
- [ ] **Verify AI Quality**: Check ≥85% rated acceptable
- [ ] **Monitor Regeneration Rate**: Track for 1-2 weeks
- [ ] **Verify Processing Time**: Check P90 <180 seconds
- [ ] **Set Up Uptime Monitoring**: Configure external monitoring
- [ ] **Document Results**: Update verification report

### Ongoing Monitoring

- [ ] **Daily**: Check quality metrics summary
- [ ] **Daily**: Refresh daily metrics materialized view
- [ ] **Weekly**: Review quality trends
- [ ] **Weekly**: Investigate any threshold violations
- [ ] **Monthly**: Conduct spot quality reviews
- [ ] **Monthly**: Update quality gates report

## Alert Thresholds

Set up alerts for:

- Color accuracy drops below 85%
- Regeneration rate exceeds 35%
- P90 processing time exceeds 150 seconds (warning) or 180 seconds (critical)
- Success rate drops below 95%
- System downtime detected

## Common Issues and Solutions

### Low Color Accuracy (<85%)

**Possible Causes:**
- Color calibration algorithm needs tuning
- Source images have unusual color profiles
- Lighting settings not matching source

**Solutions:**
1. Review failed cases manually
2. Adjust color calibration strength
3. Improve color profile extraction
4. Fine-tune LoRA models for color accuracy

### High Regeneration Rate (>35%)

**Possible Causes:**
- Poor initial generation quality
- Anatomical errors
- Garment fit issues
- User expectations mismatch

**Solutions:**
1. Analyze regeneration reasons (add tracking)
2. Improve prompt construction
3. Fine-tune LoRA models
4. Add quality pre-checks before showing to user

### Slow Processing Time (P90 >180s)

**Possible Causes:**
- GPU overload
- Queue backlog
- Inefficient preprocessing
- Network latency

**Solutions:**
1. Scale GPU instances
2. Optimize preprocessing pipeline
3. Implement caching
4. Add more workers

### Low Success Rate (<95%)

**Possible Causes:**
- GPU memory errors
- Invalid input images
- Worker crashes
- Storage failures

**Solutions:**
1. Review error logs in Sentry
2. Improve error handling
3. Add input validation
4. Increase GPU memory
5. Add retry logic

## Resources

- **Full Report**: `QUALITY_GATES_VERIFICATION_REPORT.md`
- **Migration**: `supabase/migrations/20240202000001_add_quality_metrics.sql`
- **API Endpoint**: `/api/quality-metrics`
- **Database Views**: `quality_metrics_summary`, `daily_quality_metrics`
- **Functions**: `get_quality_metrics()`, `record_quality_review()`

## Support

For questions or issues:
1. Check the full verification report
2. Review database schema documentation
3. Check Sentry for errors
4. Review PostHog analytics
5. Contact development team
