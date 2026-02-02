# Production Quick Reference

Quick commands and URLs for production operations.

## 🔗 Important URLs

### Production Services
- **Production Site**: https://oppic.io
- **API Health**: https://oppic.io/api/health
- **AI Worker**: https://ai-worker.oppic.io/health
- **Vercel Dashboard**: https://vercel.com/dashboard
- **Supabase Dashboard**: https://app.supabase.com
- **Cloudflare Dashboard**: https://dash.cloudflare.com

### Monitoring & Analytics
- **Sentry**: https://sentry.io/organizations/your-org/projects/oppic-production/
- **PostHog**: https://app.posthog.com/project/your-project
- **UptimeRobot**: https://uptimerobot.com/dashboard
- **Vercel Analytics**: https://vercel.com/your-org/oppic/analytics

### Third-Party Services
- **Stripe Dashboard**: https://dashboard.stripe.com
- **Google Cloud Console**: https://console.cloud.google.com
- **RunPod Dashboard**: https://www.runpod.io/console

## 🚀 Common Commands

### Deployment
```bash
# Deploy to production
vercel --prod

# List deployments
vercel ls

# Rollback to previous deployment
vercel rollback [deployment-url]

# View deployment logs
vercel logs [deployment-url]
```

### Database
```bash
# Connect to production database
psql $DATABASE_URL

# Run migrations
psql $DATABASE_URL -f oppic-app/supabase/all-migrations.sql

# Backup database
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore database
psql $DATABASE_URL < backup_file.sql
```

### Health Checks
```bash
# Check homepage
curl https://oppic.io

# Check API health
curl https://oppic.io/api/health

# Check AI worker
curl https://ai-worker.oppic.io/health

# Run full health check
./oppic-app/scripts/health-check.sh
```

### Monitoring
```bash
# View Sentry errors
sentry-cli issues list --project oppic-production

# View recent logs
vercel logs --follow

# Check GPU status
ssh root@gpu-instance-ip "nvidia-smi"

# Monitor GPU continuously
ssh root@gpu-instance-ip "watch -n 1 nvidia-smi"
```

### Cache Management
```bash
# Purge Cloudflare cache (all)
curl -X POST "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/purge_cache" \
  -H "Authorization: Bearer $CF_API_TOKEN" \
  -H "Content-Type: application/json" \
  --data '{"purge_everything":true}'

# Purge specific files
curl -X POST "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/purge_cache" \
  -H "Authorization: Bearer $CF_API_TOKEN" \
  -H "Content-Type: application/json" \
  --data '{"files":["https://oppic.io/image.jpg"]}'
```

## 🔐 Environment Variables

### Required Variables
```bash
# Database
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY

# Auth
NEXTAUTH_URL
NEXTAUTH_SECRET

# Stripe
STRIPE_SECRET_KEY
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
STRIPE_WEBHOOK_SECRET

# AI Worker
AI_WORKER_URL
AI_WORKER_API_KEY

# Security
ENCRYPTION_KEY
```

### Generate Secrets
```bash
# NEXTAUTH_SECRET
openssl rand -base64 32

# ENCRYPTION_KEY
openssl rand -base64 32

# AI_WORKER_API_KEY
openssl rand -hex 32
```

## 📊 Key Metrics

### Performance Targets
- **API Response Time**: <800ms (P95)
- **Page Load Time**: <3s (P75)
- **Generation Time**: <3 min (P90)
- **Database Query Time**: <150ms (P95)
- **Uptime**: >99%

### Alert Thresholds
- **Error Rate**: >5% in 5 minutes
- **API Response Time**: >2s (P95)
- **Database CPU**: >80%
- **GPU Memory**: >90%
- **Disk Usage**: >85%

## 🚨 Emergency Contacts

### On-Call Rotation
- **Primary**: [Name] - [Phone] - [Email]
- **Secondary**: [Name] - [Phone] - [Email]
- **Escalation**: [Name] - [Phone] - [Email]

### Service Providers
- **Vercel Support**: support@vercel.com
- **Supabase Support**: support@supabase.com
- **Stripe Support**: https://support.stripe.com
- **RunPod Support**: support@runpod.io

## 🔧 Troubleshooting

### Common Issues

**Issue: High Error Rate**
```bash
# Check Sentry for errors
# Check Vercel logs
vercel logs --follow

# Check database connection
psql $DATABASE_URL -c "SELECT 1"

# Restart AI worker if needed
ssh root@gpu-instance-ip "systemctl restart oppic-worker"
```

**Issue: Slow API Responses**
```bash
# Check database performance
psql $DATABASE_URL -c "SELECT * FROM pg_stat_activity"

# Check slow queries
psql $DATABASE_URL -c "SELECT query, mean_time FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 10"

# Check Vercel function logs
vercel logs --follow
```

**Issue: Generation Failures**
```bash
# Check AI worker health
curl https://ai-worker.oppic.io/health

# Check GPU status
ssh root@gpu-instance-ip "nvidia-smi"

# Check worker logs
ssh root@gpu-instance-ip "journalctl -u oppic-worker -f"

# Restart worker
ssh root@gpu-instance-ip "systemctl restart oppic-worker"
```

**Issue: Database Connection Errors**
```bash
# Check connection count
psql $DATABASE_URL -c "SELECT count(*) FROM pg_stat_activity"

# Check for long-running queries
psql $DATABASE_URL -c "SELECT pid, now() - query_start as duration, query FROM pg_stat_activity WHERE state = 'active' ORDER BY duration DESC"

# Kill long-running query (if needed)
psql $DATABASE_URL -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE pid = [PID]"
```

## 📝 Quick SQL Queries

### User Statistics
```sql
-- Total users
SELECT COUNT(*) FROM users;

-- New users today
SELECT COUNT(*) FROM users WHERE created_at::date = CURRENT_DATE;

-- Users by plan
SELECT plan_tier, COUNT(*) FROM users GROUP BY plan_tier;
```

### Generation Statistics
```sql
-- Total generations
SELECT COUNT(*) FROM generations;

-- Generations today
SELECT COUNT(*) FROM generations WHERE created_at::date = CURRENT_DATE;

-- Generations by status
SELECT status, COUNT(*) FROM generations GROUP BY status;

-- Average generation time
SELECT AVG(processing_time_seconds) FROM generations WHERE status = 'completed';
```

### Credit Statistics
```sql
-- Total credits purchased
SELECT SUM(amount) FROM credit_transactions WHERE transaction_type = 'purchase';

-- Total credits used
SELECT SUM(amount) FROM credit_transactions WHERE transaction_type = 'usage';

-- Revenue today (assuming $0.80 per credit)
SELECT SUM(amount) * 0.80 as revenue FROM credit_transactions 
WHERE transaction_type = 'purchase' AND created_at::date = CURRENT_DATE;
```

## 🔄 Rollback Procedures

### Vercel Rollback
```bash
# List recent deployments
vercel ls

# Rollback to specific deployment
vercel rollback [deployment-url]
```

### Database Rollback
```bash
# List backups
supabase db backups list

# Restore from backup
supabase db restore [backup-id]
```

### AI Worker Rollback
```bash
# SSH into instance
ssh root@gpu-instance-ip

# Stop service
systemctl stop oppic-worker

# Checkout previous version
cd /workspace/oppic-mvp && git checkout v1.0.0

# Start service
systemctl start oppic-worker
```

## 📞 Incident Response

### Severity Levels
- **P0 (Critical)**: System down, >50% users affected
- **P1 (High)**: Major feature broken, 10-50% users affected
- **P2 (Medium)**: Minor feature broken, <10% users affected
- **P3 (Low)**: Cosmetic issues, minimal impact

### Response Times
- **P0**: Immediate response, resolve within 1 hour
- **P1**: Response within 15 minutes, resolve within 4 hours
- **P2**: Response within 2 hours, resolve within 24 hours
- **P3**: Response within 24 hours, resolve within 1 week

### Incident Checklist
1. [ ] Identify and assess severity
2. [ ] Notify team via Slack
3. [ ] Update status page
4. [ ] Investigate root cause
5. [ ] Implement fix or rollback
6. [ ] Verify resolution
7. [ ] Update status page
8. [ ] Document incident
9. [ ] Schedule post-mortem

---

**Last Updated**: [Date]
**Maintained By**: [Team/Person]
