# Production Deployment Checklist

Use this checklist to ensure all steps are completed before and after production deployment.

## Pre-Deployment

### Code Quality
- [ ] All tests passing (run `npm test`)
- [ ] No TypeScript errors (run `npm run type-check`)
- [ ] No ESLint errors (run `npm run lint`)
- [ ] Code review completed and approved
- [ ] No console.log or debug statements
- [ ] Performance testing completed (Lighthouse score >90)
- [ ] Security audit completed

### Configuration
- [ ] All environment variables documented
- [ ] Production environment variables configured in Vercel
- [ ] Secrets generated and stored securely
- [ ] Database migrations tested on staging
- [ ] API keys rotated for production

### Infrastructure
- [ ] Vercel project created and configured
- [ ] Supabase production project created
- [ ] GPU instances provisioned
- [ ] Cloudflare DNS configured
- [ ] Domain pointing to correct servers
- [ ] SSL certificates active

### Third-Party Services
- [ ] Stripe production account configured
- [ ] Stripe webhooks configured
- [ ] Sentry production project created
- [ ] PostHog production project created
- [ ] Email service configured (Resend)
- [ ] Google OAuth credentials configured

### Monitoring
- [ ] Sentry error tracking configured
- [ ] PostHog analytics configured
- [ ] Uptime monitoring configured (UptimeRobot)
- [ ] Performance monitoring active
- [ ] Alert notifications configured
- [ ] On-call rotation set up (if applicable)

### Security
- [ ] HTTPS enforced
- [ ] HSTS headers configured
- [ ] CSRF protection enabled
- [ ] Rate limiting configured
- [ ] Input validation on all endpoints
- [ ] SQL injection prevention verified
- [ ] XSS protection verified
- [ ] Sensitive data encrypted
- [ ] RLS policies active

### Documentation
- [ ] API documentation up to date
- [ ] Deployment procedures documented
- [ ] Rollback procedures documented
- [ ] Incident response plan documented
- [ ] Team access documented

## Deployment Steps

### 1. Code Freeze
- [ ] Create release branch: `release/v1.0.0`
- [ ] Update version in package.json
- [ ] Create git tag: `v1.0.0`
- [ ] Push tag to repository

### 2. Database Deployment
- [ ] Backup current database (if any)
- [ ] Run migrations on production
- [ ] Seed initial data
- [ ] Verify schema with verify-schema.sql
- [ ] Test database connection

### 3. AI Worker Deployment
- [ ] SSH into GPU instance
- [ ] Pull latest code
- [ ] Install/update dependencies
- [ ] Download AI models
- [ ] Configure environment variables
- [ ] Start worker service
- [ ] Verify worker health endpoint

### 4. Frontend Deployment
- [ ] Deploy to Vercel production
- [ ] Verify deployment URL
- [ ] Check build logs for errors
- [ ] Verify environment variables loaded

### 5. CDN Configuration
- [ ] Configure Cloudflare caching rules
- [ ] Set up page rules
- [ ] Enable security features
- [ ] Purge cache if needed

## Post-Deployment

### Immediate Verification (0-15 min)
- [ ] Homepage loads successfully
- [ ] User registration works
- [ ] User login works
- [ ] Image upload works
- [ ] Model selection works
- [ ] Image generation works (end-to-end)
- [ ] Image download works
- [ ] Credit purchase works (test mode)
- [ ] All API endpoints responding
- [ ] No errors in Sentry

### Health Checks
- [ ] Run automated health check script
- [ ] Verify API health endpoint
- [ ] Verify database connection
- [ ] Verify AI worker health
- [ ] Verify storage access
- [ ] Check SSL certificate
- [ ] Test DNS resolution

### Performance Verification
- [ ] Run Lighthouse audit (score >90)
- [ ] Test API response times (<800ms P95)
- [ ] Test generation time (<3 min P90)
- [ ] Verify CDN cache hit rate (>80%)

### Security Verification
- [ ] Test HTTPS enforcement
- [ ] Verify HSTS header
- [ ] Test rate limiting
- [ ] Test SQL injection protection
- [ ] Test XSS protection

### Monitoring Setup
- [ ] Verify Sentry receiving events
- [ ] Verify PostHog tracking events
- [ ] Verify uptime monitoring active
- [ ] Test alert notifications
- [ ] Check dashboard metrics

### Short-term Monitoring (15 min - 2 hours)
- [ ] Monitor error rates in Sentry
- [ ] Monitor API response times
- [ ] Monitor database performance
- [ ] Monitor GPU utilization
- [ ] Check for user-reported issues
- [ ] Verify email delivery
- [ ] Verify webhook processing

### Long-term Monitoring (2-24 hours)
- [ ] System uptime >99%
- [ ] API response times <800ms (P95)
- [ ] Generation time <3 minutes (P90)
- [ ] No critical errors
- [ ] Database performance stable
- [ ] GPU instances stable
- [ ] CDN cache hit rate >80%

## Communication

### Before Deployment
- [ ] Notify team of deployment window
- [ ] Schedule deployment during low-traffic period
- [ ] Prepare status page update

### During Deployment
- [ ] Update status page: "Maintenance in progress"
- [ ] Monitor team communication channel

### After Deployment
- [ ] Update status page: "All systems operational"
- [ ] Send deployment summary to team
- [ ] Document any issues encountered
- [ ] Update changelog

## Rollback Plan

If critical issues occur:

### Decision Criteria
- [ ] Error rate >5%
- [ ] API response time >5s
- [ ] Database connection failures
- [ ] Payment processing failures
- [ ] >50% of users affected

### Rollback Steps
- [ ] Identify issue in Sentry/logs
- [ ] Notify team of rollback decision
- [ ] Execute Vercel rollback
- [ ] Rollback database if needed
- [ ] Rollback AI workers if needed
- [ ] Clear CDN cache
- [ ] Verify rollback successful
- [ ] Update status page
- [ ] Document incident

## Sign-off

**Deployment Lead:** _________________ Date: _______

**Technical Review:** _________________ Date: _______

**Security Review:** _________________ Date: _______

**Final Approval:** _________________ Date: _______

---

## Notes

Use this space to document any deployment-specific notes, issues, or deviations from the standard process:

```
[Add notes here]
```
