# Production Deployment Execution Runbook

## Overview

This runbook provides step-by-step instructions for executing the production deployment of oppic.io MVP. This is a **practical, actionable guide** designed to be followed during the actual deployment.

**Deployment Window**: [DATE] [TIME] - [TIME] (Timezone)
**Deployment Lead**: [NAME]
**Technical Support**: [NAME]
**Estimated Duration**: 2-3 hours

## Pre-Flight Checks (T-24 hours)

### ✅ Code Readiness
- [ ] All tests passing (`npm test`)
- [ ] No TypeScript errors (`npm run type-check`)
- [ ] No ESLint errors (`npm run lint`)
- [ ] Code review completed and approved
- [ ] Release branch created: `release/v1.0.0`
- [ ] Git tag created: `v1.0.0`
- [ ] Changelog updated

### ✅ Infrastructure Readiness
- [ ] Vercel project created and configured
- [ ] Supabase production project created
- [ ] GPU instances provisioned and accessible
- [ ] Cloudflare DNS configured
- [ ] Domain pointing to correct servers
- [ ] SSL certificates verified

### ✅ Configuration Readiness
- [ ] All environment variables documented
- [ ] Production secrets generated and stored securely
- [ ] Environment variables configured in Vercel
- [ ] Database connection string verified
- [ ] API keys for all services obtained

### ✅ Third-Party Services
- [ ] Stripe production account configured
- [ ] Stripe webhook endpoints configured
- [ ] Sentry production project created
- [ ] PostHog production project created
- [ ] Email service (Resend) configured
- [ ] Google OAuth credentials configured

### ✅ Monitoring Setup
- [ ] Sentry error tracking configured
- [ ] PostHog analytics configured
- [ ] UptimeRobot monitors created
- [ ] Alert notifications configured (Slack/Email)
- [ ] On-call rotation confirmed


### ✅ Team Readiness
- [ ] Deployment team briefed
- [ ] Rollback procedures reviewed
- [ ] Communication channels ready (Slack #oppic-production)
- [ ] Status page prepared
- [ ] Customer support team notified

### ✅ Documentation
- [ ] Production Deployment Guide reviewed
- [ ] Deployment Checklist printed/accessible
- [ ] Quick Reference Guide accessible
- [ ] Rollback procedures documented and accessible

---

## Deployment Sequence

### Phase 1: Pre-Deployment (T-30 minutes)

#### Step 1.1: Team Assembly
**Time**: T-30 minutes  
**Owner**: Deployment Lead

```bash
# Send notification to team
# Post in Slack #oppic-production:
"🚀 Production deployment starting in 30 minutes
Deployment Lead: [NAME]
Expected duration: 2-3 hours
Status updates every 15 minutes"
```

**Checklist**:
- [ ] Deployment lead online
- [ ] Technical support online
- [ ] Database admin available
- [ ] Customer support notified

#### Step 1.2: Final Code Verification
**Time**: T-25 minutes  
**Owner**: Deployment Lead

```bash
# Verify release branch
cd oppic-app
git checkout release/v1.0.0
git pull origin release/v1.0.0

# Run final tests
npm test
npm run type-check
npm run lint

# Verify build succeeds
npm run build
```

**Checklist**:
- [ ] All tests pass
- [ ] Build succeeds
- [ ] No errors or warnings


#### Step 1.3: Update Status Page
**Time**: T-20 minutes  
**Owner**: Deployment Lead

```bash
# Update status page
# Message: "Scheduled maintenance in progress. 
# Expected downtime: 15-30 minutes. 
# We'll be back shortly with improvements!"
```

**Checklist**:
- [ ] Status page updated
- [ ] Social media notification posted (if applicable)
- [ ] Email notification sent to users (if applicable)

#### Step 1.4: Backup Current State
**Time**: T-15 minutes  
**Owner**: Database Admin

```bash
# Backup production database (if exists)
export DATABASE_URL="postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres"

# Create backup
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql

# Verify backup
ls -lh backup_*.sql

# Upload backup to secure storage
aws s3 cp backup_*.sql s3://oppic-backups/pre-deployment/
```

**Checklist**:
- [ ] Database backup created
- [ ] Backup verified (file size > 0)
- [ ] Backup uploaded to secure storage
- [ ] Backup location documented

---

### Phase 2: Database Deployment (T-0 to T+15)

#### Step 2.1: Connect to Production Database
**Time**: T+0 minutes  
**Owner**: Database Admin

```bash
# Set production database URL
export DATABASE_URL="postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres"

# Test connection
psql $DATABASE_URL -c "SELECT version();"
```

**Expected Output**:
```
PostgreSQL 15.x on x86_64-pc-linux-gnu
```

**Checklist**:
- [ ] Connection successful
- [ ] PostgreSQL version verified (15.x)


#### Step 2.2: Run Database Migrations
**Time**: T+2 minutes  
**Owner**: Database Admin

```bash
# Navigate to migrations directory
cd oppic-app/supabase

# Run all migrations
psql $DATABASE_URL -f migrations/20240201000001_create_users_table.sql
psql $DATABASE_URL -f migrations/20240201000002_create_uploads_table.sql
psql $DATABASE_URL -f migrations/20240201000003_create_ai_models_table.sql
psql $DATABASE_URL -f migrations/20240201000004_create_poses_table.sql
psql $DATABASE_URL -f migrations/20240201000005_create_generations_table.sql
psql $DATABASE_URL -f migrations/20240201000006_create_credit_transactions_table.sql
psql $DATABASE_URL -f migrations/20240202000001_add_quality_metrics.sql

# Or run all at once
cat migrations/*.sql | psql $DATABASE_URL
```

**Expected Output**:
```
CREATE TABLE
CREATE INDEX
CREATE POLICY
...
```

**Checklist**:
- [ ] All migrations executed successfully
- [ ] No errors in output
- [ ] Migration log saved

**If Errors Occur**:
1. Stop deployment
2. Review error message
3. Check migration file syntax
4. Consult with team
5. Decide: fix and retry OR rollback

#### Step 2.3: Verify Database Schema
**Time**: T+5 minutes  
**Owner**: Database Admin

```bash
# Verify all tables exist
psql $DATABASE_URL -c "\dt"

# Expected tables:
# users, uploads, ai_models, poses, generations, credit_transactions

# Verify table counts
psql $DATABASE_URL << EOF
SELECT 
  'users' as table_name, COUNT(*) as count FROM users
UNION ALL
SELECT 'ai_models', COUNT(*) FROM ai_models
UNION ALL
SELECT 'poses', COUNT(*) FROM poses
UNION ALL
SELECT 'generations', COUNT(*) FROM generations
UNION ALL
SELECT 'credit_transactions', COUNT(*) FROM credit_transactions;
EOF
```

**Expected Output**:
```
 table_name           | count 
----------------------+-------
 users                |     0
 ai_models            |     0
 poses                |     0
 generations          |     0
 credit_transactions  |     0
```

**Checklist**:
- [ ] All 6 tables exist
- [ ] Table counts verified (0 for fresh deployment)
- [ ] No errors


#### Step 2.4: Seed Initial Data
**Time**: T+7 minutes  
**Owner**: Database Admin

```bash
# Seed AI models and poses
cd oppic-app
npm run seed:production

# Or manually:
psql $DATABASE_URL -f supabase/seed.sql
```

**Expected Output**:
```
INSERT 0 8  (8 AI models)
INSERT 0 48 (48 poses - 6 per model)
```

**Verify Seed Data**:
```bash
psql $DATABASE_URL << EOF
SELECT COUNT(*) as model_count FROM ai_models WHERE is_active = true;
SELECT COUNT(*) as pose_count FROM poses WHERE is_active = true;
EOF
```

**Expected Output**:
```
 model_count 
-------------
           8

 pose_count 
------------
          48
```

**Checklist**:
- [ ] 8 AI models seeded
- [ ] 48 poses seeded (6 per model)
- [ ] All models active
- [ ] All poses active

#### Step 2.5: Configure Storage Buckets
**Time**: T+10 minutes  
**Owner**: Database Admin

**Via Supabase Dashboard**:
1. Go to Storage → Create Bucket
2. Create `product-uploads` bucket:
   - Public: No
   - File size limit: 10 MB
   - Allowed MIME types: `image/jpeg, image/png, image/heic`
3. Create `generated-images` bucket:
   - Public: No
   - File size limit: 50 MB
   - Allowed MIME types: `image/jpeg, image/png, image/webp`
4. Create `thumbnails` bucket:
   - Public: Yes
   - File size limit: 1 MB
   - Allowed MIME types: `image/jpeg, image/png, image/webp`

**Verify Buckets**:
```bash
psql $DATABASE_URL << EOF
SELECT id, name, public, file_size_limit 
FROM storage.buckets 
ORDER BY name;
EOF
```

**Expected Output**:
```
       id        |       name        | public | file_size_limit 
-----------------+-------------------+--------+-----------------
 generated-images| generated-images  | f      |      52428800
 product-uploads | product-uploads   | f      |      10485760
 thumbnails      | thumbnails        | t      |       1048576
```

**Checklist**:
- [ ] 3 storage buckets created
- [ ] Bucket permissions configured
- [ ] File size limits set correctly


#### Step 2.6: Database Deployment Complete
**Time**: T+15 minutes  
**Owner**: Deployment Lead

**Post to Slack**:
```
✅ Phase 2 Complete: Database Deployment
- All migrations executed successfully
- 8 AI models seeded
- 48 poses seeded
- 3 storage buckets configured
Next: GPU Instance Deployment
```

**Checklist**:
- [ ] Database deployment complete
- [ ] Team notified
- [ ] No errors encountered

---

### Phase 3: GPU Instance Deployment (T+15 to T+45)

#### Step 3.1: Connect to GPU Instance
**Time**: T+15 minutes  
**Owner**: Technical Support

```bash
# SSH into GPU instance
ssh root@[GPU_INSTANCE_IP] -p 22

# Or use RunPod web terminal
```

**Verify GPU Available**:
```bash
nvidia-smi
```

**Expected Output**:
```
+-----------------------------------------------------------------------------+
| NVIDIA-SMI 525.x.x    Driver Version: 525.x.x    CUDA Version: 12.0       |
|-------------------------------+----------------------+----------------------+
| GPU  Name        Persistence-M| Bus-Id        Disp.A | Volatile Uncorr. ECC |
| Fan  Temp  Perf  Pwr:Usage/Cap|         Memory-Usage | GPU-Util  Compute M. |
|===============================+======================+======================|
|   0  NVIDIA A4000        Off  | 00000000:01:00.0 Off |                  Off |
| 41%   30C    P8    18W / 140W |      0MiB / 16376MiB |      0%      Default |
+-------------------------------+----------------------+----------------------+
```

**Checklist**:
- [ ] SSH connection successful
- [ ] GPU detected (NVIDIA A4000 or RTX 4090)
- [ ] GPU memory available (16GB+)
- [ ] CUDA version 11.8+


#### Step 3.2: Install Dependencies
**Time**: T+18 minutes  
**Owner**: Technical Support

```bash
# Update system
apt-get update && apt-get upgrade -y

# Install Python and dependencies
apt-get install -y python3.10 python3-pip git

# Clone repository
cd /workspace
git clone https://github.com/your-org/oppic-mvp.git
cd oppic-mvp/oppic-app/worker

# Install Python packages
pip install -r requirements.txt

# Install PyTorch with CUDA support
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118

# Install AI dependencies
pip install diffusers transformers accelerate safetensors
pip install fastapi uvicorn pillow opencv-python
```

**Verify Installation**:
```bash
python3 -c "import torch; print(f'PyTorch: {torch.__version__}')"
python3 -c "import torch; print(f'CUDA Available: {torch.cuda.is_available()}')"
python3 -c "import diffusers; print(f'Diffusers: {diffusers.__version__}')"
```

**Expected Output**:
```
PyTorch: 2.0.1+cu118
CUDA Available: True
Diffusers: 0.21.4
```

**Checklist**:
- [ ] Python 3.10 installed
- [ ] All dependencies installed
- [ ] PyTorch with CUDA support
- [ ] No installation errors

#### Step 3.3: Download AI Models
**Time**: T+25 minutes  
**Owner**: Technical Support

```bash
# Create models directory
mkdir -p /workspace/models

# Download Stable Diffusion XL base model
cd /workspace/models
git lfs install
git clone https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0

# Download LoRA adapters
mkdir -p lora_adapters
cd lora_adapters

# Download each LoRA adapter (replace with actual URLs)
wget https://your-storage.com/lora/asian_female_athletic.safetensors
wget https://your-storage.com/lora/black_female_curvy.safetensors
wget https://your-storage.com/lora/white_male_athletic.safetensors
wget https://your-storage.com/lora/latinx_female_slim.safetensors
wget https://your-storage.com/lora/middle_eastern_male_average.safetensors
wget https://your-storage.com/lora/white_female_plus.safetensors
wget https://your-storage.com/lora/asian_male_slim.safetensors
wget https://your-storage.com/lora/black_male_athletic.safetensors
```

**Verify Models**:
```bash
ls -lh /workspace/models/stable-diffusion-xl-base-1.0/
ls -lh /workspace/models/lora_adapters/
```

**Expected Output**:
```
# SDXL base model files (several GB)
# 8 LoRA adapter files (.safetensors)
```

**Checklist**:
- [ ] SDXL base model downloaded
- [ ] 8 LoRA adapters downloaded
- [ ] Model files verified (correct sizes)


#### Step 3.4: Configure Worker Environment
**Time**: T+35 minutes  
**Owner**: Technical Support

```bash
# Create environment file
cd /workspace/oppic-mvp/oppic-app/worker
cat > .env << EOF
# Database
DATABASE_URL=postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres

# Supabase
SUPABASE_URL=https://[project-ref].supabase.co
SUPABASE_SERVICE_ROLE_KEY=[your-service-role-key]

# Storage
SUPABASE_STORAGE_URL=https://[project-ref].supabase.co/storage/v1

# AI Models
MODEL_PATH=/workspace/models/stable-diffusion-xl-base-1.0
LORA_PATH=/workspace/models/lora_adapters

# Worker Configuration
WORKER_API_KEY=[your-secure-api-key]
WORKER_PORT=8000
MAX_CONCURRENT_JOBS=2
GPU_MEMORY_FRACTION=0.9

# Performance
TORCH_COMPILE=true
ENABLE_XFORMERS=true
EOF

# Secure the file
chmod 600 .env
```

**Checklist**:
- [ ] Environment file created
- [ ] All variables configured
- [ ] File permissions secured (600)

#### Step 3.5: Start AI Worker Service
**Time**: T+38 minutes  
**Owner**: Technical Support

```bash
# Create systemd service
cat > /etc/systemd/system/oppic-worker.service << EOF
[Unit]
Description=oppic.io AI Worker
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/workspace/oppic-mvp/oppic-app/worker
Environment="PATH=/usr/local/bin:/usr/bin:/bin"
ExecStart=/usr/bin/python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 --workers 1
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Enable and start service
systemctl daemon-reload
systemctl enable oppic-worker
systemctl start oppic-worker

# Wait 30 seconds for startup
sleep 30

# Check status
systemctl status oppic-worker
```

**Expected Output**:
```
● oppic-worker.service - oppic.io AI Worker
   Loaded: loaded (/etc/systemd/system/oppic-worker.service; enabled)
   Active: active (running) since [timestamp]
   ...
```

**Checklist**:
- [ ] Service created
- [ ] Service enabled
- [ ] Service started
- [ ] Service status: active (running)


#### Step 3.6: Verify Worker Health
**Time**: T+42 minutes  
**Owner**: Technical Support

```bash
# Test health endpoint
curl http://localhost:8000/health

# Expected response:
# {"status":"healthy","gpu_available":true,"models_loaded":true}

# Test from external network (if applicable)
curl http://[GPU_INSTANCE_IP]:8000/health
```

**Expected Output**:
```json
{
  "status": "healthy",
  "gpu_available": true,
  "models_loaded": true,
  "model_count": 8,
  "gpu_memory_total": 16376,
  "gpu_memory_used": 8192
}
```

**Checklist**:
- [ ] Health endpoint responds
- [ ] Status: healthy
- [ ] GPU available: true
- [ ] Models loaded: true
- [ ] 8 models loaded

**If Health Check Fails**:
1. Check service logs: `journalctl -u oppic-worker -n 50`
2. Check GPU status: `nvidia-smi`
3. Verify model paths in .env
4. Restart service: `systemctl restart oppic-worker`
5. Wait 30 seconds and retry

#### Step 3.7: GPU Deployment Complete
**Time**: T+45 minutes  
**Owner**: Deployment Lead

**Post to Slack**:
```
✅ Phase 3 Complete: GPU Instance Deployment
- Worker service running
- 8 AI models loaded
- GPU health verified
- Health endpoint responding
Next: Frontend Deployment
```

**Checklist**:
- [ ] GPU deployment complete
- [ ] Team notified
- [ ] No errors encountered

---

### Phase 4: Frontend Deployment (T+45 to T+60)

#### Step 4.1: Configure Vercel Environment Variables
**Time**: T+45 minutes  
**Owner**: Deployment Lead

**Via Vercel Dashboard**:
1. Go to Project Settings → Environment Variables
2. Add all production environment variables:

```bash
# Database
NEXT_PUBLIC_SUPABASE_URL=https://[project-ref].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=[anon-key]
SUPABASE_SERVICE_ROLE_KEY=[service-role-key]

# Authentication
NEXTAUTH_URL=https://oppic.io
NEXTAUTH_SECRET=[generated-secret]
GOOGLE_CLIENT_ID=[google-client-id]
GOOGLE_CLIENT_SECRET=[google-client-secret]

# Stripe
STRIPE_SECRET_KEY=sk_live_[key]
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_[key]
STRIPE_WEBHOOK_SECRET=whsec_[secret]

# Sentry
NEXT_PUBLIC_SENTRY_DSN=https://[key]@sentry.io/[project]
SENTRY_AUTH_TOKEN=[token]
SENTRY_ORG=[org]
SENTRY_PROJECT=oppic-production

# PostHog
NEXT_PUBLIC_POSTHOG_KEY=phc_[key]
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com

# AI Worker
AI_WORKER_URL=http://[GPU_INSTANCE_IP]:8000
AI_WORKER_API_KEY=[worker-api-key]

# Security
ENCRYPTION_KEY=[generated-key]

# Application
NODE_ENV=production
NEXT_PUBLIC_APP_ENV=production
```

**Checklist**:
- [ ] All 20+ environment variables added
- [ ] All values verified
- [ ] Sensitive variables marked as "Sensitive"
- [ ] Scope set to "Production"


#### Step 4.2: Deploy to Vercel
**Time**: T+50 minutes  
**Owner**: Deployment Lead

**Option A: Via Vercel CLI**
```bash
# Navigate to project
cd oppic-app

# Ensure on release branch
git checkout release/v1.0.0

# Deploy to production
vercel --prod

# Follow prompts and confirm deployment
```

**Option B: Via GitHub Integration (Recommended)**
```bash
# Merge release branch to main
git checkout main
git merge release/v1.0.0
git push origin main

# Vercel will automatically deploy
# Monitor deployment in Vercel dashboard
```

**Monitor Deployment**:
1. Go to Vercel Dashboard → Deployments
2. Watch build logs in real-time
3. Wait for "Ready" status

**Expected Duration**: 3-5 minutes

**Checklist**:
- [ ] Deployment initiated
- [ ] Build started
- [ ] Build completed successfully
- [ ] Deployment status: Ready
- [ ] Production URL active

**If Build Fails**:
1. Review build logs in Vercel dashboard
2. Check for missing environment variables
3. Check for TypeScript errors
4. Fix issues and redeploy
5. Consult with team if needed

#### Step 4.3: Verify Deployment URL
**Time**: T+55 minutes  
**Owner**: Deployment Lead

```bash
# Test homepage
curl -I https://oppic.io

# Expected: HTTP/2 200

# Test API health
curl https://oppic.io/api/health

# Expected: {"status":"healthy","database":"connected","storage":"accessible"}

# Test models API
curl https://oppic.io/api/models | jq '.models | length'

# Expected: 8
```

**Checklist**:
- [ ] Homepage loads (200 OK)
- [ ] API health endpoint responds
- [ ] Database connected
- [ ] Storage accessible
- [ ] Models API returns 8 models


#### Step 4.4: Configure Custom Domain
**Time**: T+58 minutes  
**Owner**: Deployment Lead

**Via Vercel Dashboard**:
1. Go to Project Settings → Domains
2. Add domain: `oppic.io`
3. Add domain: `www.oppic.io`
4. Verify DNS configuration

**Verify DNS**:
```bash
# Check DNS resolution
dig oppic.io +short
dig www.oppic.io +short

# Should return Vercel IP or CNAME
```

**Checklist**:
- [ ] Primary domain added (oppic.io)
- [ ] WWW subdomain added (www.oppic.io)
- [ ] DNS verified
- [ ] SSL certificate active

#### Step 4.5: Frontend Deployment Complete
**Time**: T+60 minutes  
**Owner**: Deployment Lead

**Post to Slack**:
```
✅ Phase 4 Complete: Frontend Deployment
- Vercel deployment successful
- Production URL: https://oppic.io
- API health verified
- Custom domain configured
Next: Post-Deployment Verification
```

**Checklist**:
- [ ] Frontend deployment complete
- [ ] Team notified
- [ ] No errors encountered

---

### Phase 5: Post-Deployment Verification (T+60 to T+90)

#### Step 5.1: Run Automated Health Checks
**Time**: T+60 minutes  
**Owner**: Technical Support

```bash
# Run health check script
cd oppic-app
./scripts/health-check.sh
```

**Expected Output**:
```
🔍 Starting production health checks...
✓ Testing homepage...
  ✅ Homepage: OK (200)
✓ Testing API health...
  ✅ API Health: OK
✓ Testing database connection...
  ✅ Database: OK
✓ Testing AI worker...
  ✅ AI Worker: OK
✓ Testing models API...
  ✅ Models API: OK (8 models)
✓ Testing storage access...
  ✅ Storage: OK
✓ Testing SSL certificate...
  ✅ SSL Certificate: Valid until [date]
✓ Testing DNS resolution...
  ✅ DNS: Resolves to [IP]

🎉 All health checks passed!
Production deployment verified successfully.
```

**Checklist**:
- [ ] All health checks pass
- [ ] No errors or warnings
- [ ] Health check log saved


#### Step 5.2: End-to-End Smoke Tests
**Time**: T+65 minutes  
**Owner**: Technical Support

**Test 1: User Registration**
```bash
curl -X POST https://oppic.io/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"test-deploy@oppic.io","password":"Test123!@#"}'
```

**Expected**: User created with 5 initial credits

**Test 2: User Login**
```bash
curl -X POST https://oppic.io/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test-deploy@oppic.io","password":"Test123!@#"}'
```

**Expected**: Session token returned

**Test 3: Browse Models**
```bash
curl https://oppic.io/api/models
```

**Expected**: 8 models returned

**Test 4: Check Credit Balance**
```bash
curl https://oppic.io/api/credits \
  -H "Authorization: Bearer [token]"
```

**Expected**: Balance = 5

**Manual Browser Tests**:
1. Open https://oppic.io in browser
2. Verify homepage loads
3. Click "Sign Up" → Create account
4. Verify redirect to dashboard
5. Browse model library
6. Verify 8 models displayed
7. Check credit balance in header (5 credits)

**Checklist**:
- [ ] User registration works
- [ ] User login works
- [ ] Models API works
- [ ] Credit balance correct
- [ ] Homepage loads in browser
- [ ] Dashboard accessible
- [ ] Model library displays correctly

#### Step 5.3: Test Image Upload (Optional)
**Time**: T+70 minutes  
**Owner**: Technical Support

**Note**: This requires a test image file

```bash
# Upload test image
curl -X POST https://oppic.io/api/uploads \
  -H "Authorization: Bearer [token]" \
  -F "file=@test-product.jpg" \
  -F "productName=Test Product"
```

**Expected**: Upload successful, preview URL returned

**Checklist**:
- [ ] Image upload works
- [ ] Preview generated
- [ ] File stored in Supabase Storage


#### Step 5.4: Verify Monitoring Services
**Time**: T+75 minutes  
**Owner**: Deployment Lead

**Sentry**:
1. Go to Sentry Dashboard
2. Verify project receiving events
3. Check for any errors
4. Verify alert rules active

**PostHog**:
1. Go to PostHog Dashboard
2. Verify events being tracked
3. Check user sessions
4. Verify funnels configured

**UptimeRobot**:
1. Go to UptimeRobot Dashboard
2. Verify monitors active
3. Check current status (all green)
4. Verify alert contacts configured

**Checklist**:
- [ ] Sentry receiving events
- [ ] PostHog tracking active
- [ ] UptimeRobot monitors active
- [ ] No critical errors in Sentry
- [ ] Alert notifications working

#### Step 5.5: Performance Verification
**Time**: T+80 minutes  
**Owner**: Technical Support

```bash
# Run Lighthouse audit
npx lighthouse https://oppic.io --output=json --output-path=./lighthouse-prod.json

# Check key metrics
cat lighthouse-prod.json | jq '.categories | {
  performance: .performance.score,
  accessibility: .accessibility.score,
  best_practices: .["best-practices"].score,
  seo: .seo.score
}'
```

**Expected Scores**:
- Performance: >0.90 (90+)
- Accessibility: >0.95 (95+)
- Best Practices: >0.95 (95+)
- SEO: >0.90 (90+)

**Test API Response Times**:
```bash
# Test models API (10 requests)
for i in {1..10}; do
  curl -w "%{time_total}\n" -o /dev/null -s https://oppic.io/api/models
done
```

**Expected**: All responses < 0.8 seconds (800ms)

**Checklist**:
- [ ] Lighthouse scores meet targets
- [ ] API response times < 800ms
- [ ] No performance warnings


#### Step 5.6: Security Verification
**Time**: T+85 minutes  
**Owner**: Technical Support

**Test HTTPS Enforcement**:
```bash
curl -I http://oppic.io
# Expected: 301 redirect to https://
```

**Test HSTS Header**:
```bash
curl -I https://oppic.io | grep -i strict-transport-security
# Expected: strict-transport-security: max-age=31536000
```

**Test Rate Limiting** (Optional):
```bash
# Send 110 requests rapidly
for i in {1..110}; do
  curl -s -o /dev/null -w "%{http_code}\n" https://oppic.io/api/models
done
# Expected: First 100 return 200, then 429 (Too Many Requests)
```

**Checklist**:
- [ ] HTTPS enforced (HTTP redirects)
- [ ] HSTS header present
- [ ] Rate limiting active (optional test)
- [ ] No security warnings

#### Step 5.7: Post-Deployment Complete
**Time**: T+90 minutes  
**Owner**: Deployment Lead

**Post to Slack**:
```
✅ Phase 5 Complete: Post-Deployment Verification
- All health checks passed
- Smoke tests successful
- Monitoring services active
- Performance verified
- Security verified

🎉 PRODUCTION DEPLOYMENT COMPLETE!

Production URL: https://oppic.io
Status: All systems operational
Next: 24-hour monitoring period
```

**Checklist**:
- [ ] All verification steps complete
- [ ] No critical issues found
- [ ] Team notified
- [ ] Deployment documented

---

### Phase 6: Finalization (T+90 to T+120)

#### Step 6.1: Update Status Page
**Time**: T+90 minutes  
**Owner**: Deployment Lead

```bash
# Update status page
# Message: "All systems operational. 
# Deployment completed successfully. 
# Thank you for your patience!"
```

**Checklist**:
- [ ] Status page updated
- [ ] "All systems operational" message
- [ ] Social media update posted (if applicable)


#### Step 6.2: Document Deployment
**Time**: T+95 minutes  
**Owner**: Deployment Lead

**Create Deployment Record**:
```markdown
# Production Deployment Record

**Date**: [DATE]
**Time**: [START TIME] - [END TIME]
**Duration**: [DURATION]
**Deployment Lead**: [NAME]
**Version**: v1.0.0

## Components Deployed
- Database: PostgreSQL 15 on Supabase
- Frontend: Next.js 14 on Vercel
- AI Worker: SDXL + 8 LoRA models on RunPod
- CDN: Cloudflare

## Deployment Summary
- Database migrations: 7 migrations executed
- AI models seeded: 8 models, 48 poses
- Storage buckets: 3 buckets configured
- Environment variables: 20+ variables configured

## Verification Results
- Health checks: ✅ All passed
- Smoke tests: ✅ All passed
- Performance: ✅ Meets targets
- Security: ✅ Verified
- Monitoring: ✅ Active

## Issues Encountered
[List any issues and how they were resolved]

## Post-Deployment Actions
- [ ] 24-hour monitoring
- [ ] User feedback collection
- [ ] Performance monitoring
- [ ] Error rate monitoring

## Sign-off
Deployment Lead: _________________ Date: _______
Technical Review: _________________ Date: _______
```

**Save to**: `oppic-app/deployments/production-v1.0.0-[DATE].md`

**Checklist**:
- [ ] Deployment record created
- [ ] All sections completed
- [ ] Issues documented
- [ ] File saved

#### Step 6.3: Team Debrief
**Time**: T+100 minutes  
**Owner**: Deployment Lead

**Debrief Meeting** (15 minutes):
1. Review deployment timeline
2. Discuss any issues encountered
3. Review verification results
4. Assign 24-hour monitoring responsibilities
5. Schedule post-deployment review (in 1 week)

**Checklist**:
- [ ] Debrief meeting held
- [ ] Issues discussed
- [ ] Monitoring assigned
- [ ] Follow-up scheduled


#### Step 6.4: Enable Monitoring Alerts
**Time**: T+105 minutes  
**Owner**: Technical Support

**Verify Alert Configuration**:

1. **Sentry Alerts**:
   - Error rate >5% in 5 minutes → Email + Slack
   - Database errors >10 in 5 minutes → Email + Slack + PagerDuty
   - Payment errors >5 in 10 minutes → Email + Slack

2. **UptimeRobot Alerts**:
   - Homepage down → Email + Slack
   - API health down → Email + Slack + PagerDuty
   - AI worker down → Email + Slack

3. **Vercel Alerts**:
   - Build failures → Email
   - High error rate → Email

**Test Alert Channels**:
```bash
# Send test alert to Slack
curl -X POST https://hooks.slack.com/services/YOUR/WEBHOOK/URL \
  -H "Content-Type: application/json" \
  -d '{"text":"🧪 Test alert - Production deployment complete"}'
```

**Checklist**:
- [ ] All alert rules configured
- [ ] Alert channels tested
- [ ] On-call rotation confirmed
- [ ] Escalation policies active

#### Step 6.5: Deployment Sign-off
**Time**: T+110 minutes  
**Owner**: Deployment Lead

**Final Checklist**:
- [ ] All deployment phases complete
- [ ] All verification steps passed
- [ ] No critical issues outstanding
- [ ] Monitoring active
- [ ] Alerts configured
- [ ] Team debriefed
- [ ] Documentation complete
- [ ] Status page updated

**Sign-off**:
```
✅ PRODUCTION DEPLOYMENT APPROVED

Deployment Lead: [NAME] - [SIGNATURE] - [DATE]
Technical Lead: [NAME] - [SIGNATURE] - [DATE]
Security Review: [NAME] - [SIGNATURE] - [DATE]

Production URL: https://oppic.io
Deployment Version: v1.0.0
Deployment Date: [DATE]
Status: OPERATIONAL
```

---

## Post-Deployment Monitoring (First 24 Hours)

### Hour 1-2: Intensive Monitoring

**Every 15 minutes**:
- [ ] Check Sentry for errors
- [ ] Check API response times in Vercel
- [ ] Check database performance in Supabase
- [ ] Check GPU utilization
- [ ] Review user activity in PostHog

**Metrics to Watch**:
- Error rate: Should be <1%
- API response time (P95): Should be <800ms
- Database CPU: Should be <50%
- GPU memory: Should be <80%
- Active users: Track growth


### Hour 2-8: Active Monitoring

**Every 30 minutes**:
- [ ] Check error rates
- [ ] Check performance metrics
- [ ] Review user feedback
- [ ] Monitor system resources

**Key Queries**:

```sql
-- Check user signups
SELECT COUNT(*) as new_users 
FROM users 
WHERE created_at > NOW() - INTERVAL '1 hour';

-- Check generations
SELECT 
  status,
  COUNT(*) as count,
  AVG(processing_time_seconds) as avg_time
FROM generations
WHERE created_at > NOW() - INTERVAL '1 hour'
GROUP BY status;

-- Check errors
SELECT COUNT(*) as error_count
FROM generations
WHERE status = 'failed'
AND created_at > NOW() - INTERVAL '1 hour';
```

### Hour 8-24: Standard Monitoring

**Every 2 hours**:
- [ ] Review error rates
- [ ] Check system health
- [ ] Monitor user activity
- [ ] Review performance trends

**Daily Summary** (at 24 hours):
```markdown
# 24-Hour Post-Deployment Report

**Deployment**: v1.0.0
**Date**: [DATE]

## Metrics
- Total Users: [COUNT]
- New Signups: [COUNT]
- Total Generations: [COUNT]
- Success Rate: [PERCENTAGE]%
- Average Generation Time: [SECONDS]s
- Error Rate: [PERCENTAGE]%

## Performance
- API Response Time (P95): [MS]ms
- Page Load Time (P75): [SECONDS]s
- Database Query Time (P95): [MS]ms
- System Uptime: [PERCENTAGE]%

## Issues
[List any issues encountered and resolutions]

## Recommendations
[List any optimization recommendations]

## Status
✅ Production deployment stable
```

---

## Rollback Procedures

### When to Rollback

**Immediate Rollback Required**:
- Error rate >10%
- Database connection failures
- Payment processing failures
- >50% of users affected
- Security breach detected

**Rollback Consideration**:
- Error rate 5-10%
- Performance degradation >2x baseline
- 10-50% of users affected
- Critical feature broken


### Rollback Execution

#### Emergency Rollback (Critical Issues)

**Step 1: Announce Rollback** (1 minute)
```bash
# Post to Slack
"🚨 EMERGENCY ROLLBACK IN PROGRESS
Issue: [DESCRIPTION]
Impact: [USER IMPACT]
ETA: 10 minutes"
```

**Step 2: Rollback Vercel** (2 minutes)
```bash
# List recent deployments
vercel ls

# Rollback to previous deployment
vercel rollback [previous-deployment-url]

# Or via dashboard:
# Deployments → Previous deployment → Promote to Production
```

**Step 3: Verify Rollback** (2 minutes)
```bash
# Test homepage
curl -I https://oppic.io

# Test API health
curl https://oppic.io/api/health

# Check error rate in Sentry
```

**Step 4: Rollback Database** (if needed) (5 minutes)
```bash
# Only if database changes caused the issue
psql $DATABASE_URL < backup_[timestamp].sql
```

**Step 5: Rollback AI Worker** (if needed) (5 minutes)
```bash
ssh root@[GPU_INSTANCE_IP]
systemctl stop oppic-worker
cd /workspace/oppic-mvp && git checkout [previous-tag]
systemctl start oppic-worker
```

**Step 6: Verify System** (3 minutes)
```bash
# Run health checks
./scripts/health-check.sh

# Check error rate
# Check user reports
```

**Step 7: Announce Completion** (1 minute)
```bash
# Post to Slack
"✅ Rollback complete
System restored to previous version
Investigating root cause
Status: Monitoring"
```

**Total Time**: 10-15 minutes

### Post-Rollback Actions

1. **Immediate** (0-30 minutes):
   - [ ] Verify system stability
   - [ ] Monitor error rates
   - [ ] Communicate with users
   - [ ] Document incident

2. **Short-term** (30 minutes - 2 hours):
   - [ ] Investigate root cause
   - [ ] Identify fix
   - [ ] Test fix in staging
   - [ ] Plan re-deployment

3. **Follow-up** (2-24 hours):
   - [ ] Conduct post-mortem
   - [ ] Update procedures
   - [ ] Implement preventive measures
   - [ ] Schedule re-deployment

---

## Troubleshooting Guide

### Issue: Database Connection Failures

**Symptoms**:
- API returns 500 errors
- "Database connection failed" in logs
- Sentry shows database errors

**Diagnosis**:
```bash
# Test database connection
psql $DATABASE_URL -c "SELECT 1"

# Check connection count
psql $DATABASE_URL -c "SELECT count(*) FROM pg_stat_activity"

# Check for long-running queries
psql $DATABASE_URL -c "SELECT pid, now() - query_start as duration, query FROM pg_stat_activity WHERE state = 'active' ORDER BY duration DESC"
```

**Resolution**:
1. Check Supabase dashboard for issues
2. Verify connection string is correct
3. Check connection pool settings
4. Restart application if needed
5. Contact Supabase support if persistent


### Issue: AI Worker Not Responding

**Symptoms**:
- Generations stuck in "queued" status
- AI worker health check fails
- Timeout errors in logs

**Diagnosis**:
```bash
# SSH into GPU instance
ssh root@[GPU_INSTANCE_IP]

# Check service status
systemctl status oppic-worker

# Check service logs
journalctl -u oppic-worker -n 100

# Check GPU status
nvidia-smi

# Check if port is listening
netstat -tulpn | grep 8000
```

**Resolution**:
1. Restart worker service: `systemctl restart oppic-worker`
2. Check GPU memory: `nvidia-smi` (should have free memory)
3. Check model files exist: `ls /workspace/models/`
4. Check environment variables: `cat /workspace/oppic-mvp/oppic-app/worker/.env`
5. Review logs for specific errors
6. Reboot GPU instance if needed

### Issue: High Error Rate

**Symptoms**:
- Sentry shows >5% error rate
- Multiple user reports
- API returning errors

**Diagnosis**:
```bash
# Check Sentry for error patterns
# Check Vercel logs
vercel logs --follow

# Check database performance
psql $DATABASE_URL -c "SELECT * FROM pg_stat_activity"

# Check API response times
curl -w "%{time_total}\n" -o /dev/null -s https://oppic.io/api/models
```

**Resolution**:
1. Identify error pattern in Sentry
2. Check if specific endpoint is failing
3. Review recent code changes
4. Check database queries
5. Consider rollback if widespread
6. Deploy hotfix if issue identified

### Issue: Slow Performance

**Symptoms**:
- API response times >800ms
- Page load times >3s
- User complaints about slowness

**Diagnosis**:
```bash
# Check API response times
for i in {1..10}; do
  curl -w "%{time_total}\n" -o /dev/null -s https://oppic.io/api/models
done

# Check database query performance
psql $DATABASE_URL -c "SELECT query, mean_exec_time FROM pg_stat_statements ORDER BY mean_exec_time DESC LIMIT 10"

# Check Vercel function duration
# Go to Vercel Dashboard → Analytics → Functions
```

**Resolution**:
1. Identify slow queries and add indexes
2. Check database connection pool
3. Review API endpoint code
4. Check CDN cache hit rate
5. Consider scaling resources
6. Implement caching if needed

---

## Communication Templates

### Pre-Deployment Announcement

**Subject**: Scheduled Maintenance - [DATE] [TIME]

```
Hello,

We will be performing scheduled maintenance on [DATE] from [START TIME] to [END TIME] [TIMEZONE].

During this time, the oppic.io platform will be temporarily unavailable.

What to expect:
- Downtime: Approximately 15-30 minutes
- All services will be unavailable during maintenance
- No data will be lost
- Your credits and generations will be preserved

We apologize for any inconvenience and appreciate your patience as we improve our platform.

Thank you,
The oppic.io Team
```


### Deployment Complete Announcement

**Subject**: Maintenance Complete - oppic.io is Back Online

```
Hello,

Our scheduled maintenance is complete and oppic.io is now back online!

What's new:
- Improved performance and reliability
- Enhanced security features
- Bug fixes and optimizations

Everything is working normally and all your data is safe.

Thank you for your patience!

The oppic.io Team
```

### Incident Communication

**Subject**: Service Disruption - We're Working on It

```
Hello,

We're currently experiencing technical difficulties with oppic.io.

Status: Investigating
Impact: [DESCRIPTION]
ETA: [TIME]

Our team is actively working to resolve this issue. We'll provide updates every 30 minutes.

We apologize for the inconvenience.

The oppic.io Team
```

---

## Deployment Sign-off Checklist

### Pre-Deployment Sign-off

**Deployment Lead**: _________________ Date: _______
- [ ] All pre-flight checks complete
- [ ] Team assembled and briefed
- [ ] Rollback procedures reviewed
- [ ] Communication prepared

**Technical Lead**: _________________ Date: _______
- [ ] Code review complete
- [ ] All tests passing
- [ ] Environment variables verified
- [ ] Infrastructure ready

**Security Lead**: _________________ Date: _______
- [ ] Security audit complete
- [ ] Secrets secured
- [ ] Access controls verified
- [ ] Compliance requirements met

### Post-Deployment Sign-off

**Deployment Lead**: _________________ Date: _______
- [ ] All deployment phases complete
- [ ] All verification steps passed
- [ ] Monitoring active
- [ ] Documentation complete

**Technical Lead**: _________________ Date: _______
- [ ] Health checks passed
- [ ] Performance verified
- [ ] No critical issues
- [ ] Monitoring configured

**Security Lead**: _________________ Date: _______
- [ ] Security verification complete
- [ ] HTTPS enforced
- [ ] Rate limiting active
- [ ] No security warnings

---

## Quick Reference

### Important URLs
- **Production**: https://oppic.io
- **API Health**: https://oppic.io/api/health
- **Vercel Dashboard**: https://vercel.com/dashboard
- **Supabase Dashboard**: https://app.supabase.com
- **Sentry**: https://sentry.io
- **PostHog**: https://app.posthog.com

### Emergency Contacts
- **Deployment Lead**: [NAME] - [PHONE] - [EMAIL]
- **Technical Support**: [NAME] - [PHONE] - [EMAIL]
- **Database Admin**: [NAME] - [PHONE] - [EMAIL]
- **On-Call**: [NAME] - [PHONE] - [EMAIL]

### Critical Commands

```bash
# Health check
./scripts/health-check.sh

# Rollback Vercel
vercel rollback [deployment-url]

# Restart AI worker
ssh root@[GPU_IP] "systemctl restart oppic-worker"

# Check database
psql $DATABASE_URL -c "SELECT 1"

# Check GPU
ssh root@[GPU_IP] "nvidia-smi"

# View logs
vercel logs --follow
journalctl -u oppic-worker -f
```

### Performance Targets
- API Response (P95): ≤800ms
- Page Load (P75): ≤3s
- Generation Time (P90): ≤3min
- Error Rate: <1%
- Uptime: >99%

---

## Appendix

### A. Environment Variables Checklist

Complete list of required environment variables:

**Database** (3):
- [ ] NEXT_PUBLIC_SUPABASE_URL
- [ ] NEXT_PUBLIC_SUPABASE_ANON_KEY
- [ ] SUPABASE_SERVICE_ROLE_KEY

**Authentication** (4):
- [ ] NEXTAUTH_URL
- [ ] NEXTAUTH_SECRET
- [ ] GOOGLE_CLIENT_ID
- [ ] GOOGLE_CLIENT_SECRET

**Stripe** (3):
- [ ] STRIPE_SECRET_KEY
- [ ] NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
- [ ] STRIPE_WEBHOOK_SECRET

**Monitoring** (6):
- [ ] NEXT_PUBLIC_SENTRY_DSN
- [ ] SENTRY_AUTH_TOKEN
- [ ] SENTRY_ORG
- [ ] SENTRY_PROJECT
- [ ] NEXT_PUBLIC_POSTHOG_KEY
- [ ] NEXT_PUBLIC_POSTHOG_HOST

**AI Worker** (2):
- [ ] AI_WORKER_URL
- [ ] AI_WORKER_API_KEY

**Security** (1):
- [ ] ENCRYPTION_KEY

**Application** (2):
- [ ] NODE_ENV=production
- [ ] NEXT_PUBLIC_APP_ENV=production

**Total**: 21 required variables


### B. Database Migration Checklist

**Migrations to Execute** (in order):
1. [ ] 20240201000001_create_users_table.sql
2. [ ] 20240201000002_create_uploads_table.sql
3. [ ] 20240201000003_create_ai_models_table.sql
4. [ ] 20240201000004_create_poses_table.sql
5. [ ] 20240201000005_create_generations_table.sql
6. [ ] 20240201000006_create_credit_transactions_table.sql
7. [ ] 20240202000001_add_quality_metrics.sql

**Verification Queries**:
```sql
-- Verify tables
\dt

-- Verify indexes
SELECT tablename, indexname FROM pg_indexes WHERE schemaname = 'public';

-- Verify RLS policies
SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public';

-- Verify storage buckets
SELECT id, name, public FROM storage.buckets;
```

### C. Health Check Script

Location: `oppic-app/scripts/health-check.sh`

**What it checks**:
- [ ] Homepage (200 OK)
- [ ] API health endpoint
- [ ] Database connection
- [ ] AI worker health
- [ ] Models API (8 models)
- [ ] Storage access
- [ ] SSL certificate
- [ ] DNS resolution

**How to run**:
```bash
cd oppic-app
chmod +x scripts/health-check.sh
./scripts/health-check.sh
```

### D. Monitoring Queries

**User Activity**:
```sql
-- New users today
SELECT COUNT(*) FROM users WHERE created_at::date = CURRENT_DATE;

-- Active users (last 24 hours)
SELECT COUNT(DISTINCT user_id) FROM generations WHERE created_at > NOW() - INTERVAL '24 hours';
```

**Generation Statistics**:
```sql
-- Generations by status
SELECT status, COUNT(*) FROM generations GROUP BY status;

-- Average generation time
SELECT AVG(processing_time_seconds) FROM generations WHERE status = 'completed';

-- Success rate
SELECT 
  COUNT(CASE WHEN status = 'completed' THEN 1 END)::float / COUNT(*) * 100 as success_rate
FROM generations;
```

**Performance Metrics**:
```sql
-- Slow queries
SELECT query, mean_exec_time, calls 
FROM pg_stat_statements 
WHERE mean_exec_time > 100 
ORDER BY mean_exec_time DESC 
LIMIT 10;

-- Database connections
SELECT count(*) as connections, state 
FROM pg_stat_activity 
GROUP BY state;
```

### E. Rollback Decision Matrix

| Severity | User Impact | Error Rate | Response Time | Action |
|----------|-------------|------------|---------------|--------|
| P0 | >50% | >10% | Any | Immediate rollback |
| P1 | 10-50% | 5-10% | >5s | Rollback within 15 min |
| P2 | <10% | 2-5% | 2-5s | Hotfix or scheduled rollback |
| P3 | Minimal | <2% | <2s | Fix in next release |

**Examples**:
- **P0**: Database down, auth broken, payment processing failed
- **P1**: Generation pipeline failing, major feature broken
- **P2**: Minor feature broken, performance degradation
- **P3**: UI bugs, cosmetic issues

---

## Summary

This runbook provides a complete, step-by-step guide for executing the production deployment of oppic.io MVP.

### Key Phases
1. **Pre-Flight Checks** (T-24 hours): Verify readiness
2. **Pre-Deployment** (T-30 to T-0): Team assembly and final checks
3. **Database Deployment** (T+0 to T+15): Migrations and seeding
4. **GPU Deployment** (T+15 to T+45): AI worker setup
5. **Frontend Deployment** (T+45 to T+60): Vercel deployment
6. **Verification** (T+60 to T+90): Health checks and testing
7. **Finalization** (T+90 to T+120): Documentation and monitoring

### Total Duration
**Estimated**: 2-3 hours  
**Critical Path**: Database → GPU → Frontend → Verification

### Success Criteria
- [ ] All health checks pass
- [ ] All smoke tests pass
- [ ] Performance meets targets
- [ ] Security verified
- [ ] Monitoring active
- [ ] No critical errors

### Next Steps After Deployment
1. **First 24 hours**: Intensive monitoring
2. **First week**: Daily monitoring and optimization
3. **First month**: Weekly reviews and improvements
4. **Ongoing**: Regular maintenance and updates

---

**Document Version**: 1.0  
**Last Updated**: [DATE]  
**Maintained By**: [TEAM]  
**Review Schedule**: Before each deployment

**Related Documents**:
- Production Deployment Guide (`PRODUCTION_DEPLOYMENT_GUIDE.md`)
- Deployment Checklist (`DEPLOYMENT_CHECKLIST.md`)
- Production Quick Reference (`PRODUCTION_QUICK_REFERENCE.md`)
- Load Testing Guide (`LOAD_TESTING_GUIDE.md`)

