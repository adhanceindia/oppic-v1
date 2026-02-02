# Production Deployment Guide - oppic.io MVP

## Overview

This guide provides comprehensive instructions for deploying the oppic.io MVP to production. The production environment consists of:

- **Frontend & API**: Vercel (Next.js 14 application)
- **Database & Storage**: Supabase Cloud (PostgreSQL + S3-compatible storage)
- **AI Workers**: GPU instances (RunPod/Vast.ai)
- **CDN**: Cloudflare
- **Monitoring**: Sentry (errors) + PostHog (analytics)
- **Payments**: Stripe

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Vercel Deployment](#vercel-deployment)
3. [Supabase Production Setup](#supabase-production-setup)
4. [GPU Instance Configuration](#gpu-instance-configuration)
5. [Environment Variables](#environment-variables)
6. [Cloudflare CDN Setup](#cloudflare-cdn-setup)
7. [Production Deployment Checklist](#production-deployment-checklist)
8. [Post-Deployment Verification](#post-deployment-verification)
9. [Rollback Procedures](#rollback-procedures)
10. [Monitoring & Alerts](#monitoring--alerts)

---

## Prerequisites

Before starting production deployment, ensure you have:

- [ ] GitHub repository with all code committed
- [ ] Vercel account (Pro plan recommended for production)
- [ ] Supabase account with production project created
- [ ] Cloudflare account with domain configured
- [ ] Stripe account with production API keys
- [ ] Sentry account with production project
- [ ] PostHog account with production project
- [ ] GPU provider account (RunPod or Vast.ai)
- [ ] Domain name registered and DNS access
- [ ] SSL certificates (handled by Vercel/Cloudflare)

**Required Access Levels:**
- Admin access to GitHub repository
- Owner/Admin access to Vercel project
- Owner access to Supabase project
- Admin access to Cloudflare account

---

## 1. Vercel Deployment

### 1.1 Initial Setup

1. **Connect GitHub Repository**
   ```bash
   # Install Vercel CLI
   npm install -g vercel
   
   # Login to Vercel
   vercel login
   
   # Link project (run from oppic-app directory)
   cd oppic-app
   vercel link
   ```

2. **Configure Project Settings**
   - Go to Vercel Dashboard → Your Project → Settings
   - **Framework Preset**: Next.js
   - **Root Directory**: `oppic-app`
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`
   - **Install Command**: `npm install`
   - **Node.js Version**: 20.x

3. **Configure Build Settings**
   ```json
   {
     "buildCommand": "npm run build",
     "devCommand": "npm run dev",
     "installCommand": "npm install",
     "framework": "nextjs",
     "outputDirectory": ".next"
   }
   ```

### 1.2 Domain Configuration

1. **Add Custom Domain**
   - Go to Project Settings → Domains
   - Add your production domain: `oppic.io`
   - Add www subdomain: `www.oppic.io`
   - Configure DNS records as instructed by Vercel

2. **DNS Records (if not using Cloudflare CDN)**
   ```
   Type: A
   Name: @
   Value: 76.76.21.21 (Vercel IP)
   
   Type: CNAME
   Name: www
   Value: cname.vercel-dns.com
   ```

### 1.3 Environment Variables

Configure in Vercel Dashboard → Settings → Environment Variables:

```bash
# Database
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Authentication
NEXTAUTH_URL=https://oppic.io
NEXTAUTH_SECRET=your-nextauth-secret

# Stripe
STRIPE_SECRET_KEY=sk_live_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Sentry
NEXT_PUBLIC_SENTRY_DSN=https://...@sentry.io/...
SENTRY_AUTH_TOKEN=your-sentry-auth-token
SENTRY_ORG=your-org
SENTRY_PROJECT=your-project

# PostHog
NEXT_PUBLIC_POSTHOG_KEY=phc_...
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com

# AI Worker
AI_WORKER_URL=https://your-gpu-instance.com
AI_WORKER_API_KEY=your-worker-api-key

# Encryption
ENCRYPTION_KEY=your-32-byte-base64-key

# Feature Flags
NODE_ENV=production
NEXT_PUBLIC_APP_ENV=production
```

### 1.4 Deploy to Production

```bash
# Deploy to production
vercel --prod

# Or use GitHub integration (recommended)
# Push to main branch triggers automatic deployment
git push origin main
```

### 1.5 Vercel Configuration File

Create `vercel.json` in project root:

```json
{
  "version": 2,
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/next"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "/api/$1"
    }
  ],
  "env": {
    "NODE_ENV": "production"
  },
  "regions": ["iad1"],
  "functions": {
    "app/api/**/*.ts": {
      "maxDuration": 30
    }
  }
}
```

---

## 2. Supabase Production Setup

### 2.1 Create Production Project

1. **Create New Project**
   - Go to Supabase Dashboard → New Project
   - **Name**: oppic-production
   - **Database Password**: Generate strong password (save securely)
   - **Region**: Choose closest to your users (e.g., us-east-1)
   - **Pricing Plan**: Pro ($25/month minimum for production)

2. **Project Settings**
   - Enable **Point-in-Time Recovery (PITR)** for backups
   - Configure **Database Backups**: Daily at 2 AM UTC
   - Set **Connection Pooling**: Enabled (Transaction mode)
   - **Max Connections**: 100 (adjust based on load)

### 2.2 Database Migration

1. **Run Migrations**
   ```bash
   # Set production database URL
   export DATABASE_URL="postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres"
   
   # Run all migrations
   cd oppic-app/supabase
   psql $DATABASE_URL -f all-migrations.sql
   
   # Verify schema
   psql $DATABASE_URL -f verify-schema.sql
   ```

2. **Seed Initial Data**
   ```bash
   # Seed AI models and poses
   psql $DATABASE_URL -f seed.sql
   
   # Or use the seed script
   cd oppic-app
   npm run seed:production
   ```

3. **Verify Tables**
   ```sql
   -- Connect to production database
   psql $DATABASE_URL
   
   -- List all tables
   \dt
   
   -- Verify row counts
   SELECT 'users' as table_name, COUNT(*) FROM users
   UNION ALL
   SELECT 'ai_models', COUNT(*) FROM ai_models
   UNION ALL
   SELECT 'poses', COUNT(*) FROM poses;
   ```

### 2.3 Storage Configuration

1. **Create Storage Buckets**
   - Go to Storage → Create Bucket
   - **Bucket Name**: `product-uploads`
     - Public: No
     - File size limit: 10 MB
     - Allowed MIME types: `image/jpeg, image/png, image/heic`
   
   - **Bucket Name**: `generated-images`
     - Public: No
     - File size limit: 50 MB
     - Allowed MIME types: `image/jpeg, image/png, image/webp`
   
   - **Bucket Name**: `thumbnails`
     - Public: Yes (for faster loading)
     - File size limit: 1 MB
     - Allowed MIME types: `image/jpeg, image/png, image/webp`

2. **Configure Storage Policies**
   ```sql
   -- Policy for product-uploads bucket
   CREATE POLICY "Users can upload their own products"
   ON storage.objects FOR INSERT
   TO authenticated
   WITH CHECK (
     bucket_id = 'product-uploads' AND
     auth.uid()::text = (storage.foldername(name))[1]
   );
   
   CREATE POLICY "Users can read their own products"
   ON storage.objects FOR SELECT
   TO authenticated
   USING (
     bucket_id = 'product-uploads' AND
     auth.uid()::text = (storage.foldername(name))[1]
   );
   
   -- Policy for generated-images bucket
   CREATE POLICY "Users can read their own generations"
   ON storage.objects FOR SELECT
   TO authenticated
   USING (
     bucket_id = 'generated-images' AND
     auth.uid()::text = (storage.foldername(name))[1]
   );
   
   -- Policy for thumbnails bucket (public read)
   CREATE POLICY "Anyone can read thumbnails"
   ON storage.objects FOR SELECT
   TO public
   USING (bucket_id = 'thumbnails');
   ```

### 2.4 Authentication Configuration

1. **Configure Auth Providers**
   - Go to Authentication → Providers
   - **Email**: Enabled
     - Confirm email: Enabled
     - Secure email change: Enabled
   - **Google OAuth**: Enabled
     - Client ID: `your-google-client-id`
     - Client Secret: `your-google-client-secret`
     - Authorized redirect URIs: `https://oppic.io/auth/callback`

2. **Email Templates**
   - Go to Authentication → Email Templates
   - Customize templates for:
     - Confirmation email
     - Password reset
     - Email change confirmation
   - Use your brand colors and logo

3. **Security Settings**
   - **JWT Expiry**: 3600 seconds (1 hour)
   - **Refresh Token Rotation**: Enabled
   - **Session Timeout**: 7 days
   - **Rate Limiting**: 100 requests per hour per IP

### 2.5 Database Performance Optimization

1. **Create Indexes**
   ```sql
   -- Already created in migrations, but verify:
   CREATE INDEX IF NOT EXISTS idx_generations_user_id ON generations(user_id);
   CREATE INDEX IF NOT EXISTS idx_generations_status ON generations(status);
   CREATE INDEX IF NOT EXISTS idx_generations_created_at ON generations(created_at DESC);
   CREATE INDEX IF NOT EXISTS idx_uploads_user_id ON uploads(user_id);
   CREATE INDEX IF NOT EXISTS idx_credit_transactions_user_id ON credit_transactions(user_id);
   ```

2. **Configure Connection Pooling**
   - Go to Project Settings → Database
   - Enable **Connection Pooling**
   - Mode: Transaction
   - Pool Size: 15 (adjust based on load)

3. **Set Up Read Replicas** (Optional, for high traffic)
   - Go to Project Settings → Database
   - Enable Read Replicas
   - Configure replica in same region

---

## 3. GPU Instance Configuration

### 3.1 RunPod Setup (Recommended)

1. **Create GPU Instance**
   - Go to RunPod Dashboard → Deploy
   - **GPU Type**: NVIDIA A4000 or RTX 4090 (16GB+ VRAM)
   - **Template**: PyTorch 2.0 + CUDA 11.8
   - **Disk Space**: 50 GB minimum
   - **Ports**: Expose port 8000 (FastAPI)
   - **Region**: Choose closest to Vercel deployment

2. **Instance Configuration**
   ```yaml
   # runpod-config.yaml
   name: oppic-ai-worker
   gpu: NVIDIA-A4000
   vcpu: 8
   memory: 32GB
   disk: 50GB
   ports:
     - 8000:8000
   environment:
     - CUDA_VISIBLE_DEVICES=0
     - PYTORCH_CUDA_ALLOC_CONF=max_split_size_mb:512
   ```

3. **Connect to Instance**
   ```bash
   # SSH into RunPod instance
   ssh root@your-instance-ip -p 22
   
   # Or use RunPod web terminal
   ```

### 3.2 Install AI Worker Dependencies

```bash
# Update system
apt-get update && apt-get upgrade -y

# Install Python dependencies
apt-get install -y python3.10 python3-pip git

# Clone repository (or copy worker files)
cd /workspace
git clone https://github.com/your-org/oppic-mvp.git
cd oppic-mvp/oppic-app/worker

# Install Python packages
pip install -r requirements.txt

# Install additional dependencies
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
pip install diffusers transformers accelerate safetensors
pip install fastapi uvicorn pillow opencv-python
```

### 3.3 Download AI Models

```bash
# Create models directory
mkdir -p /workspace/models

# Download Stable Diffusion XL base model
cd /workspace/models
git lfs install
git clone https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0

# Download LoRA adapters (8 models)
mkdir -p lora_adapters
cd lora_adapters

# Download each LoRA adapter
# Replace with your actual LoRA model URLs
wget https://your-storage.com/lora/asian_female_athletic.safetensors
wget https://your-storage.com/lora/black_female_curvy.safetensors
wget https://your-storage.com/lora/white_male_athletic.safetensors
wget https://your-storage.com/lora/latinx_female_slim.safetensors
wget https://your-storage.com/lora/middle_eastern_male_average.safetensors
wget https://your-storage.com/lora/white_female_plus.safetensors
wget https://your-storage.com/lora/asian_male_slim.safetensors
wget https://your-storage.com/lora/black_male_athletic.safetensors
```

### 3.4 Configure Worker Environment

Create `/workspace/oppic-mvp/oppic-app/worker/.env`:

```bash
# Database
DATABASE_URL=postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Storage
SUPABASE_STORAGE_URL=https://your-project.supabase.co/storage/v1

# AI Models
MODEL_PATH=/workspace/models/stable-diffusion-xl-base-1.0
LORA_PATH=/workspace/models/lora_adapters

# Worker Configuration
WORKER_API_KEY=your-secure-api-key
WORKER_PORT=8000
MAX_CONCURRENT_JOBS=2
GPU_MEMORY_FRACTION=0.9

# Performance
TORCH_COMPILE=true
ENABLE_XFORMERS=true
```

### 3.5 Start AI Worker Service

1. **Create Systemd Service**
   ```bash
   # Create service file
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
   
   # Check status
   systemctl status oppic-worker
   ```

2. **Verify Worker is Running**
   ```bash
   # Check if service is running
   curl http://localhost:8000/health
   
   # Expected response:
   # {"status": "healthy", "gpu_available": true, "models_loaded": true}
   ```

### 3.6 Configure Load Balancer (Multiple GPUs)

If using multiple GPU instances:

```bash
# Install nginx
apt-get install -y nginx

# Configure load balancer
cat > /etc/nginx/sites-available/oppic-lb << EOF
upstream gpu_workers {
    least_conn;
    server gpu1.internal:8000 max_fails=3 fail_timeout=30s;
    server gpu2.internal:8000 max_fails=3 fail_timeout=30s;
    server gpu3.internal:8000 max_fails=3 fail_timeout=30s;
}

server {
    listen 80;
    server_name ai-worker.oppic.io;
    
    location / {
        proxy_pass http://gpu_workers;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_connect_timeout 300s;
        proxy_send_timeout 300s;
        proxy_read_timeout 300s;
    }
}
EOF

# Enable and restart nginx
ln -s /etc/nginx/sites-available/oppic-lb /etc/nginx/sites-enabled/
systemctl restart nginx
```

### 3.7 GPU Monitoring

```bash
# Install monitoring tools
pip install gpustat

# Monitor GPU usage
watch -n 1 gpustat

# Set up alerts for GPU memory
cat > /usr/local/bin/gpu-monitor.sh << EOF
#!/bin/bash
GPU_MEM=\$(nvidia-smi --query-gpu=memory.used --format=csv,noheader,nounits | head -1)
if [ \$GPU_MEM -gt 14000 ]; then
    echo "GPU memory high: \${GPU_MEM}MB" | mail -s "GPU Alert" admin@oppic.io
fi
EOF

chmod +x /usr/local/bin/gpu-monitor.sh

# Add to crontab (check every 5 minutes)
echo "*/5 * * * * /usr/local/bin/gpu-monitor.sh" | crontab -
```

---

## 4. Environment Variables

### 4.1 Complete Environment Variables Checklist

Create a secure `.env.production` file (DO NOT commit to git):

```bash
# ============================================
# DATABASE & BACKEND
# ============================================
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
DATABASE_URL=postgresql://postgres:password@db.xxxxx.supabase.co:5432/postgres

# ============================================
# AUTHENTICATION
# ============================================
NEXTAUTH_URL=https://oppic.io
NEXTAUTH_SECRET=your-32-character-secret-here
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxx

# ============================================
# PAYMENTS (STRIPE)
# ============================================
STRIPE_SECRET_KEY=sk_live_xxxxx
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx

# ============================================
# ERROR MONITORING (SENTRY)
# ============================================
NEXT_PUBLIC_SENTRY_DSN=https://xxxxx@o123456.ingest.sentry.io/123456
SENTRY_AUTH_TOKEN=sntrys_xxxxx
SENTRY_ORG=your-org
SENTRY_PROJECT=oppic-production
SENTRY_ENVIRONMENT=production

# ============================================
# ANALYTICS (POSTHOG)
# ============================================
NEXT_PUBLIC_POSTHOG_KEY=phc_xxxxx
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com

# ============================================
# AI WORKER
# ============================================
AI_WORKER_URL=https://your-gpu-instance.runpod.io
AI_WORKER_API_KEY=your-secure-worker-api-key

# ============================================
# SECURITY
# ============================================
ENCRYPTION_KEY=base64-encoded-32-byte-key
RATE_LIMIT_MAX=100
RATE_LIMIT_WINDOW=60000

# ============================================
# APPLICATION
# ============================================
NODE_ENV=production
NEXT_PUBLIC_APP_ENV=production
NEXT_PUBLIC_APP_URL=https://oppic.io
NEXT_PUBLIC_API_URL=https://oppic.io/api

# ============================================
# CDN & ASSETS
# ============================================
NEXT_PUBLIC_CDN_URL=https://cdn.oppic.io
CLOUDFLARE_ZONE_ID=xxxxx
CLOUDFLARE_API_TOKEN=xxxxx

# ============================================
# EMAIL (RESEND)
# ============================================
RESEND_API_KEY=re_xxxxx
RESEND_FROM_EMAIL=noreply@oppic.io

# ============================================
# FEATURE FLAGS
# ============================================
ENABLE_GOOGLE_AUTH=true
ENABLE_BATCH_GENERATION=true
ENABLE_SHOPIFY_INTEGRATION=false
```

### 4.2 Generate Secure Secrets

```bash
# Generate NEXTAUTH_SECRET
openssl rand -base64 32

# Generate ENCRYPTION_KEY
openssl rand -base64 32

# Generate AI_WORKER_API_KEY
openssl rand -hex 32

# Generate secure password
openssl rand -base64 24
```

### 4.3 Environment Variable Security Best Practices

1. **Never commit secrets to git**
   - Add `.env.production` to `.gitignore`
   - Use environment variable management tools

2. **Use different secrets for each environment**
   - Development: `.env.local`
   - Staging: `.env.staging`
   - Production: `.env.production`

3. **Rotate secrets regularly**
   - API keys: Every 90 days
   - Database passwords: Every 180 days
   - Encryption keys: Annually

4. **Store secrets securely**
   - Use Vercel's encrypted environment variables
   - Use 1Password/LastPass for team sharing
   - Document secret rotation procedures

### 4.4 Vercel Environment Variables Setup

```bash
# Install Vercel CLI
npm install -g vercel

# Set production environment variables
vercel env add NEXT_PUBLIC_SUPABASE_URL production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add STRIPE_SECRET_KEY production
vercel env add SENTRY_AUTH_TOKEN production
# ... repeat for all variables

# Or use Vercel dashboard:
# 1. Go to Project Settings → Environment Variables
# 2. Add each variable with appropriate scope (Production)
# 3. Mark sensitive variables as "Sensitive" to hide values
```

### 4.5 Environment Variable Validation

Create `oppic-app/lib/env-validation.ts`:

```typescript
// Validate all required environment variables on startup
export function validateEnv() {
  const required = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'NEXTAUTH_SECRET',
    'STRIPE_SECRET_KEY',
    'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY',
    'AI_WORKER_URL',
    'AI_WORKER_API_KEY',
    'ENCRYPTION_KEY',
  ];

  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`
    );
  }

  console.log('✅ All required environment variables are set');
}
```

Add to `oppic-app/instrumentation.ts`:

```typescript
import { validateEnv } from './lib/env-validation';

export function register() {
  if (process.env.NODE_ENV === 'production') {
    validateEnv();
  }
}
```

---

## 5. Cloudflare CDN Setup

### 5.1 Add Domain to Cloudflare

1. **Add Site**
   - Go to Cloudflare Dashboard → Add Site
   - Enter domain: `oppic.io`
   - Select Free or Pro plan
   - Update nameservers at your domain registrar

2. **Verify Nameservers**
   ```bash
   # Check nameservers
   dig NS oppic.io
   
   # Should return Cloudflare nameservers:
   # oppic.io. 3600 IN NS alice.ns.cloudflare.com.
   # oppic.io. 3600 IN NS bob.ns.cloudflare.com.
   ```

### 5.2 DNS Configuration

Configure DNS records in Cloudflare:

```
# Root domain (proxied through Cloudflare)
Type: CNAME
Name: @
Target: cname.vercel-dns.com
Proxy: Enabled (orange cloud)

# WWW subdomain
Type: CNAME
Name: www
Target: cname.vercel-dns.com
Proxy: Enabled (orange cloud)

# API subdomain (if separate)
Type: CNAME
Name: api
Target: cname.vercel-dns.com
Proxy: Enabled (orange cloud)

# CDN subdomain for static assets
Type: CNAME
Name: cdn
Target: cname.vercel-dns.com
Proxy: Enabled (orange cloud)

# AI Worker subdomain
Type: A
Name: ai-worker
Target: [GPU instance IP]
Proxy: Disabled (grey cloud)
```

### 5.3 SSL/TLS Configuration

1. **SSL/TLS Settings**
   - Go to SSL/TLS → Overview
   - **Encryption Mode**: Full (strict)
   - **Always Use HTTPS**: Enabled
   - **Automatic HTTPS Rewrites**: Enabled
   - **Minimum TLS Version**: TLS 1.2

2. **Edge Certificates**
   - Go to SSL/TLS → Edge Certificates
   - **Always Use HTTPS**: On
   - **HTTP Strict Transport Security (HSTS)**: Enabled
     - Max Age: 12 months
     - Include subdomains: Yes
     - Preload: Yes

### 5.4 Caching Configuration

1. **Caching Rules**
   ```
   # Cache static assets aggressively
   Rule 1: Cache Everything
   - If URL matches: *.jpg, *.png, *.webp, *.css, *.js
   - Then: Cache Level = Cache Everything
   - Edge TTL: 1 month
   - Browser TTL: 1 week
   
   # Don't cache API routes
   Rule 2: Bypass Cache for API
   - If URL matches: /api/*
   - Then: Cache Level = Bypass
   
   # Cache generated images
   Rule 3: Cache Generated Images
   - If URL matches: /generated/*
   - Then: Cache Level = Cache Everything
   - Edge TTL: 1 week
   - Browser TTL: 1 day
   ```

2. **Page Rules**
   - Go to Rules → Page Rules
   - Create rules for optimal caching:
   
   ```
   # Static assets
   *oppic.io/_next/static/*
   - Cache Level: Cache Everything
   - Edge Cache TTL: 1 year
   - Browser Cache TTL: 1 year
   
   # Images
   *oppic.io/images/*
   - Cache Level: Cache Everything
   - Edge Cache TTL: 1 month
   - Browser Cache TTL: 1 week
   
   # API routes
   *oppic.io/api/*
   - Cache Level: Bypass
   ```

### 5.5 Performance Optimization

1. **Speed Settings**
   - Go to Speed → Optimization
   - **Auto Minify**: Enable for HTML, CSS, JS
   - **Brotli**: Enabled
   - **Early Hints**: Enabled
   - **HTTP/2**: Enabled
   - **HTTP/3 (QUIC)**: Enabled

2. **Image Optimization**
   - Go to Speed → Optimization → Image Optimization
   - **Polish**: Lossless
   - **WebP**: Enabled
   - **Mirage**: Enabled (lazy loading)

### 5.6 Security Configuration

1. **Firewall Rules**
   ```
   # Block known bad bots
   Rule 1: Block Bad Bots
   - If User Agent contains: "scrapy", "curl", "wget"
   - Then: Block
   
   # Rate limiting
   Rule 2: Rate Limit API
   - If URL matches: /api/*
   - And Request Count > 100 in 1 minute
   - Then: Challenge (CAPTCHA)
   
   # Geo-blocking (optional)
   Rule 3: Allow Specific Countries
   - If Country not in: US, CA, GB, AU, EU countries
   - Then: Challenge
   ```

2. **Security Settings**
   - Go to Security → Settings
   - **Security Level**: Medium
   - **Challenge Passage**: 30 minutes
   - **Browser Integrity Check**: Enabled
   - **Privacy Pass Support**: Enabled

3. **DDoS Protection**
   - Automatically enabled on all plans
   - Configure custom rules for your traffic patterns
   - Set up alerts for DDoS attacks

### 5.7 Analytics & Monitoring

1. **Enable Analytics**
   - Go to Analytics → Web Analytics
   - Enable Cloudflare Web Analytics
   - Add analytics script to your site (optional)

2. **Set Up Alerts**
   - Go to Notifications
   - Configure alerts for:
     - Traffic spikes (>1000% increase)
     - Origin errors (>5% error rate)
     - SSL certificate expiration
     - DDoS attacks

### 5.8 Purge Cache

```bash
# Purge entire cache
curl -X POST "https://api.cloudflare.com/client/v4/zones/{zone_id}/purge_cache" \
  -H "Authorization: Bearer {api_token}" \
  -H "Content-Type: application/json" \
  --data '{"purge_everything":true}'

# Purge specific files
curl -X POST "https://api.cloudflare.com/client/v4/zones/{zone_id}/purge_cache" \
  -H "Authorization: Bearer {api_token}" \
  -H "Content-Type: application/json" \
  --data '{"files":["https://oppic.io/image.jpg"]}'

# Purge by tag
curl -X POST "https://api.cloudflare.com/client/v4/zones/{zone_id}/purge_cache" \
  -H "Authorization: Bearer {api_token}" \
  -H "Content-Type: application/json" \
  --data '{"tags":["static-assets"]}'
```

---

## 6. Production Deployment Checklist

### 6.1 Pre-Deployment Checklist

**Code & Testing:**
- [ ] All tests passing (unit, integration, property tests)
- [ ] Code review completed and approved
- [ ] No console.log or debug statements in production code
- [ ] Error handling implemented for all critical paths
- [ ] Performance testing completed (Lighthouse score >90)
- [ ] Security audit completed (no critical vulnerabilities)
- [ ] Database migrations tested on staging
- [ ] Backup and rollback procedures documented

**Configuration:**
- [ ] All environment variables configured in Vercel
- [ ] Production Supabase project created and configured
- [ ] GPU instances provisioned and tested
- [ ] Cloudflare DNS configured and verified
- [ ] SSL certificates active and valid
- [ ] Domain pointing to correct servers
- [ ] CDN caching rules configured

**Third-Party Services:**
- [ ] Stripe production keys configured
- [ ] Stripe webhooks configured and tested
- [ ] Sentry production project created
- [ ] PostHog production project created
- [ ] Email service (Resend) configured
- [ ] Google OAuth credentials configured

**Monitoring & Alerts:**
- [ ] Sentry error tracking active
- [ ] PostHog analytics tracking active
- [ ] Uptime monitoring configured (UptimeRobot/Pingdom)
- [ ] Performance monitoring active (Vercel Analytics)
- [ ] Database monitoring active (Supabase Dashboard)
- [ ] GPU monitoring active (nvidia-smi/gpustat)
- [ ] Alert notifications configured (email/Slack)

**Security:**
- [ ] HTTPS enforced on all domains
- [ ] HSTS headers configured
- [ ] CSRF protection enabled
- [ ] Rate limiting configured
- [ ] Input validation on all endpoints
- [ ] SQL injection prevention verified
- [ ] XSS protection verified
- [ ] Sensitive data encrypted at rest
- [ ] Row-level security policies active

**Documentation:**
- [ ] API documentation up to date
- [ ] Deployment procedures documented
- [ ] Rollback procedures documented
- [ ] Incident response plan documented
- [ ] Team access and credentials documented

### 6.2 Deployment Steps

1. **Final Code Freeze**
   ```bash
   # Create release branch
   git checkout -b release/v1.0.0
   
   # Update version in package.json
   npm version 1.0.0
   
   # Tag release
   git tag -a v1.0.0 -m "Production release v1.0.0"
   git push origin v1.0.0
   ```

2. **Deploy Database**
   ```bash
   # Backup current database (if any)
   pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql
   
   # Run migrations
   psql $DATABASE_URL -f oppic-app/supabase/all-migrations.sql
   
   # Seed initial data
   psql $DATABASE_URL -f oppic-app/supabase/seed.sql
   
   # Verify schema
   psql $DATABASE_URL -f oppic-app/supabase/verify-schema.sql
   ```

3. **Deploy AI Workers**
   ```bash
   # SSH into GPU instance
   ssh root@gpu-instance-ip
   
   # Pull latest code
   cd /workspace/oppic-mvp
   git pull origin main
   
   # Restart worker service
   systemctl restart oppic-worker
   
   # Verify worker is running
   curl http://localhost:8000/health
   ```

4. **Deploy Frontend**
   ```bash
   # Deploy to Vercel production
   cd oppic-app
   vercel --prod
   
   # Or push to main branch (if auto-deploy enabled)
   git checkout main
   git merge release/v1.0.0
   git push origin main
   ```

5. **Verify Deployment**
   ```bash
   # Check deployment status
   vercel ls
   
   # Test production URL
   curl https://oppic.io
   
   # Check API health
   curl https://oppic.io/api/health
   ```

### 6.3 Post-Deployment Checklist

**Immediate Verification (0-15 minutes):**
- [ ] Homepage loads successfully
- [ ] User registration works
- [ ] User login works
- [ ] Image upload works
- [ ] Model selection works
- [ ] Image generation works (end-to-end test)
- [ ] Image download works
- [ ] Credit purchase works (test mode)
- [ ] All API endpoints responding
- [ ] Database queries executing successfully
- [ ] No errors in Sentry
- [ ] Analytics tracking events

**Short-term Monitoring (15 minutes - 2 hours):**
- [ ] Monitor error rates in Sentry
- [ ] Monitor API response times in Vercel
- [ ] Monitor database performance in Supabase
- [ ] Monitor GPU utilization
- [ ] Check for any user-reported issues
- [ ] Verify email delivery
- [ ] Verify webhook processing (Stripe)

**Long-term Monitoring (2-24 hours):**
- [ ] System uptime >99%
- [ ] API response times <800ms (P95)
- [ ] Generation completion time <3 minutes (P90)
- [ ] No critical errors
- [ ] Database performance stable
- [ ] GPU instances stable
- [ ] CDN cache hit rate >80%

### 6.4 Smoke Tests

Run these manual tests immediately after deployment:

```bash
# Test 1: User Registration
curl -X POST https://oppic.io/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123!@#"}'

# Test 2: User Login
curl -X POST https://oppic.io/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123!@#"}'

# Test 3: Get Models
curl https://oppic.io/api/models

# Test 4: Health Check
curl https://oppic.io/api/health

# Test 5: AI Worker Health
curl https://ai-worker.oppic.io/health
```

### 6.5 Performance Benchmarks

Verify these performance metrics:

```bash
# Run Lighthouse audit
npx lighthouse https://oppic.io --output=json --output-path=./lighthouse-report.json

# Expected scores:
# Performance: >90
# Accessibility: >95
# Best Practices: >95
# SEO: >90

# Test API response times
ab -n 1000 -c 10 https://oppic.io/api/models

# Expected:
# Mean response time: <200ms
# P95 response time: <500ms
# P99 response time: <800ms
```

---

## 7. Post-Deployment Verification

### 7.1 Automated Health Checks

Create `oppic-app/scripts/health-check.sh`:

```bash
#!/bin/bash

# Production Health Check Script
# Run this after deployment to verify all systems

set -e

PROD_URL="https://oppic.io"
AI_WORKER_URL="https://ai-worker.oppic.io"

echo "🔍 Starting production health checks..."

# Test 1: Homepage
echo "✓ Testing homepage..."
STATUS=$(curl -s -o /dev/null -w "%{http_code}" $PROD_URL)
if [ $STATUS -eq 200 ]; then
  echo "  ✅ Homepage: OK ($STATUS)"
else
  echo "  ❌ Homepage: FAILED ($STATUS)"
  exit 1
fi

# Test 2: API Health
echo "✓ Testing API health..."
HEALTH=$(curl -s $PROD_URL/api/health | jq -r '.status')
if [ "$HEALTH" = "healthy" ]; then
  echo "  ✅ API Health: OK"
else
  echo "  ❌ API Health: FAILED"
  exit 1
fi

# Test 3: Database Connection
echo "✓ Testing database connection..."
DB_STATUS=$(curl -s $PROD_URL/api/health | jq -r '.database')
if [ "$DB_STATUS" = "connected" ]; then
  echo "  ✅ Database: OK"
else
  echo "  ❌ Database: FAILED"
  exit 1
fi

# Test 4: AI Worker
echo "✓ Testing AI worker..."
WORKER_STATUS=$(curl -s $AI_WORKER_URL/health | jq -r '.status')
if [ "$WORKER_STATUS" = "healthy" ]; then
  echo "  ✅ AI Worker: OK"
else
  echo "  ❌ AI Worker: FAILED"
  exit 1
fi

# Test 5: Models API
echo "✓ Testing models API..."
MODELS_COUNT=$(curl -s $PROD_URL/api/models | jq '.models | length')
if [ $MODELS_COUNT -eq 8 ]; then
  echo "  ✅ Models API: OK ($MODELS_COUNT models)"
else
  echo "  ⚠️  Models API: WARNING (expected 8, got $MODELS_COUNT)"
fi

# Test 6: Storage Access
echo "✓ Testing storage access..."
STORAGE_STATUS=$(curl -s $PROD_URL/api/health | jq -r '.storage')
if [ "$STORAGE_STATUS" = "accessible" ]; then
  echo "  ✅ Storage: OK"
else
  echo "  ❌ Storage: FAILED"
  exit 1
fi

# Test 7: SSL Certificate
echo "✓ Testing SSL certificate..."
SSL_EXPIRY=$(echo | openssl s_client -servername oppic.io -connect oppic.io:443 2>/dev/null | openssl x509 -noout -enddate | cut -d= -f2)
echo "  ✅ SSL Certificate: Valid until $SSL_EXPIRY"

# Test 8: DNS Resolution
echo "✓ Testing DNS resolution..."
DNS_IP=$(dig +short oppic.io | head -1)
echo "  ✅ DNS: Resolves to $DNS_IP"

echo ""
echo "🎉 All health checks passed!"
echo "Production deployment verified successfully."
```

Make executable and run:

```bash
chmod +x oppic-app/scripts/health-check.sh
./oppic-app/scripts/health-check.sh
```

### 7.2 End-to-End Test

Create `oppic-app/scripts/e2e-production-test.sh`:

```bash
#!/bin/bash

# End-to-End Production Test
# Tests complete user flow: signup → upload → generate → download

set -e

PROD_URL="https://oppic.io"
TEST_EMAIL="e2e-test-$(date +%s)@example.com"
TEST_PASSWORD="Test123!@#"

echo "🧪 Starting end-to-end production test..."

# Step 1: User Registration
echo "1️⃣ Testing user registration..."
SIGNUP_RESPONSE=$(curl -s -X POST $PROD_URL/api/auth/signup \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\"}")

USER_ID=$(echo $SIGNUP_RESPONSE | jq -r '.user.id')
if [ "$USER_ID" != "null" ]; then
  echo "  ✅ User registered: $USER_ID"
else
  echo "  ❌ Registration failed"
  exit 1
fi

# Step 2: User Login
echo "2️⃣ Testing user login..."
LOGIN_RESPONSE=$(curl -s -X POST $PROD_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\"}")

ACCESS_TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.session.access_token')
if [ "$ACCESS_TOKEN" != "null" ]; then
  echo "  ✅ User logged in"
else
  echo "  ❌ Login failed"
  exit 1
fi

# Step 3: Check Credit Balance
echo "3️⃣ Testing credit balance..."
CREDITS=$(curl -s $PROD_URL/api/credits \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq -r '.balance')

if [ $CREDITS -eq 5 ]; then
  echo "  ✅ Initial credits: $CREDITS"
else
  echo "  ⚠️  Unexpected credit balance: $CREDITS (expected 5)"
fi

# Step 4: Get Models
echo "4️⃣ Testing models API..."
MODELS=$(curl -s $PROD_URL/api/models \
  -H "Authorization: Bearer $ACCESS_TOKEN")

MODEL_ID=$(echo $MODELS | jq -r '.models[0].id')
if [ "$MODEL_ID" != "null" ]; then
  echo "  ✅ Models loaded: $MODEL_ID"
else
  echo "  ❌ Models API failed"
  exit 1
fi

echo ""
echo "🎉 End-to-end test completed successfully!"
echo "Note: Full generation test requires actual image upload"
```

### 7.3 Performance Monitoring

Set up continuous monitoring:

```bash
# Install monitoring tools
npm install -g @lhci/cli

# Run Lighthouse CI
lhci autorun --config=.lighthouserc.json

# Monitor API performance
npx autocannon -c 10 -d 30 https://oppic.io/api/models
```

### 7.4 Database Verification

```sql
-- Connect to production database
psql $DATABASE_URL

-- Verify table counts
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

-- Verify indexes
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- Check RLS policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename;

-- Verify storage buckets
SELECT 
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets;
```

### 7.5 Security Verification

```bash
# Test HTTPS enforcement
curl -I http://oppic.io
# Should return 301 redirect to https://

# Test HSTS header
curl -I https://oppic.io | grep -i strict-transport-security
# Should return: strict-transport-security: max-age=31536000

# Test CSP headers
curl -I https://oppic.io | grep -i content-security-policy

# Test rate limiting
for i in {1..110}; do
  curl -s -o /dev/null -w "%{http_code}\n" https://oppic.io/api/models
done
# Should return 429 after 100 requests

# Test SQL injection protection
curl -X POST https://oppic.io/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@oppic.io","password":"' OR '1'='1"}'
# Should return 400 Bad Request

# Test XSS protection
curl -X POST https://oppic.io/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"<script>alert(1)</script>"}'
# Should sanitize or reject
```

---

## 8. Rollback Procedures

### 8.1 Vercel Rollback

**Instant Rollback (Recommended):**

```bash
# List recent deployments
vercel ls

# Rollback to previous deployment
vercel rollback [deployment-url]

# Or use Vercel dashboard:
# 1. Go to Deployments
# 2. Find previous working deployment
# 3. Click "..." → "Promote to Production"
```

**Manual Rollback:**

```bash
# Revert to previous git commit
git log --oneline -10
git revert [commit-hash]
git push origin main

# Or reset to previous tag
git checkout v1.0.0
git push origin main --force
```

### 8.2 Database Rollback

**Restore from Backup:**

```bash
# List available backups
supabase db backups list

# Restore from specific backup
supabase db restore [backup-id]

# Or manual restore
psql $DATABASE_URL < backup_20240101_120000.sql
```

**Rollback Migration:**

```sql
-- Create rollback migration
-- oppic-app/supabase/migrations/rollback_20240101000001.sql

-- Example: Rollback adding a column
ALTER TABLE generations DROP COLUMN IF EXISTS new_column;

-- Example: Rollback creating a table
DROP TABLE IF EXISTS new_table CASCADE;

-- Run rollback
psql $DATABASE_URL -f oppic-app/supabase/migrations/rollback_20240101000001.sql
```

### 8.3 AI Worker Rollback

```bash
# SSH into GPU instance
ssh root@gpu-instance-ip

# Stop current service
systemctl stop oppic-worker

# Checkout previous version
cd /workspace/oppic-mvp
git fetch --all
git checkout v1.0.0

# Restart service
systemctl start oppic-worker

# Verify
curl http://localhost:8000/health
```

### 8.4 Emergency Rollback Checklist

When critical issues occur:

1. **Immediate Actions (0-5 minutes)**
   - [ ] Identify the issue (check Sentry, logs)
   - [ ] Assess impact (how many users affected?)
   - [ ] Decide: rollback or hotfix?
   - [ ] Notify team via Slack/email

2. **Rollback Execution (5-15 minutes)**
   - [ ] Rollback Vercel deployment
   - [ ] Rollback database if needed
   - [ ] Rollback AI workers if needed
   - [ ] Clear CDN cache
   - [ ] Verify rollback successful

3. **Post-Rollback (15-30 minutes)**
   - [ ] Monitor error rates
   - [ ] Test critical user flows
   - [ ] Communicate status to users
   - [ ] Document incident
   - [ ] Plan fix for next deployment

### 8.5 Rollback Decision Matrix

| Issue Severity | User Impact | Action |
|---------------|-------------|--------|
| Critical (P0) | >50% users | Immediate rollback |
| High (P1) | 10-50% users | Rollback within 15 min |
| Medium (P2) | <10% users | Hotfix or scheduled rollback |
| Low (P3) | Minimal | Fix in next release |

**Examples:**
- **P0**: Database connection failure, authentication broken, payment processing down
- **P1**: Image generation failing, slow API responses (>5s), data corruption
- **P2**: UI bugs, minor feature broken, performance degradation
- **P3**: Cosmetic issues, typos, minor UX improvements

---

## 9. Monitoring & Alerts

### 9.1 Sentry Configuration

**Error Tracking:**

```typescript
// oppic-app/lib/sentry.ts
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
  
  // Performance monitoring
  integrations: [
    new Sentry.BrowserTracing({
      tracePropagationTargets: ['oppic.io', /^\//],
    }),
  ],
  
  // Error filtering
  beforeSend(event, hint) {
    // Don't send 404 errors
    if (event.exception?.values?.[0]?.value?.includes('404')) {
      return null;
    }
    return event;
  },
});
```

**Alert Rules:**

1. **Critical Errors**
   - Condition: Error rate >5% in 5 minutes
   - Action: Email + Slack notification
   - Severity: Critical

2. **Database Errors**
   - Condition: Database connection errors >10 in 5 minutes
   - Action: Email + Slack + PagerDuty
   - Severity: Critical

3. **Payment Errors**
   - Condition: Stripe webhook failures >5 in 10 minutes
   - Action: Email + Slack
   - Severity: High

### 9.2 Uptime Monitoring

**UptimeRobot Configuration:**

```yaml
Monitors:
  - name: oppic.io Homepage
    url: https://oppic.io
    type: HTTP(s)
    interval: 5 minutes
    alert_contacts: [email, slack]
    
  - name: oppic.io API Health
    url: https://oppic.io/api/health
    type: HTTP(s)
    interval: 5 minutes
    keyword: "healthy"
    alert_contacts: [email, slack]
    
  - name: AI Worker Health
    url: https://ai-worker.oppic.io/health
    type: HTTP(s)
    interval: 5 minutes
    keyword: "healthy"
    alert_contacts: [email, slack]
    
  - name: Database Connection
    url: https://oppic.io/api/health
    type: HTTP(s)
    interval: 5 minutes
    keyword: "connected"
    alert_contacts: [email, slack, pagerduty]
```

### 9.3 Performance Monitoring

**Vercel Analytics:**

- Automatically enabled for all deployments
- Monitor:
  - Page load times
  - API response times
  - Core Web Vitals (LCP, FID, CLS)
  - Error rates

**Custom Performance Tracking:**

```typescript
// oppic-app/lib/performance-monitor.ts
export function trackPerformance(metric: string, value: number) {
  // Send to PostHog
  posthog.capture('performance_metric', {
    metric,
    value,
    timestamp: Date.now(),
  });
  
  // Send to Sentry
  Sentry.metrics.distribution(metric, value, {
    unit: 'millisecond',
  });
}

// Usage
trackPerformance('api_response_time', responseTime);
trackPerformance('generation_time', generationTime);
trackPerformance('upload_time', uploadTime);
```

### 9.4 Database Monitoring

**Supabase Dashboard:**

Monitor these metrics:
- Database CPU usage (<70%)
- Database memory usage (<80%)
- Active connections (<80 of 100)
- Query performance (P95 <150ms)
- Storage usage

**Custom Queries:**

```sql
-- Monitor slow queries
SELECT 
  query,
  calls,
  total_time,
  mean_time,
  max_time
FROM pg_stat_statements
WHERE mean_time > 100
ORDER BY mean_time DESC
LIMIT 20;

-- Monitor table sizes
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Monitor connection count
SELECT 
  count(*) as connections,
  state
FROM pg_stat_activity
GROUP BY state;
```

### 9.5 GPU Monitoring

**Monitoring Script:**

```bash
#!/bin/bash
# oppic-app/worker/monitor-gpu.sh

while true; do
  # Get GPU stats
  GPU_UTIL=$(nvidia-smi --query-gpu=utilization.gpu --format=csv,noheader,nounits)
  GPU_MEM=$(nvidia-smi --query-gpu=memory.used --format=csv,noheader,nounits)
  GPU_TEMP=$(nvidia-smi --query-gpu=temperature.gpu --format=csv,noheader,nounits)
  
  # Send to monitoring service
  curl -X POST https://oppic.io/api/metrics/gpu \
    -H "Authorization: Bearer $WORKER_API_KEY" \
    -H "Content-Type: application/json" \
    -d "{
      \"utilization\": $GPU_UTIL,
      \"memory_used_mb\": $GPU_MEM,
      \"temperature_c\": $GPU_TEMP,
      \"timestamp\": $(date +%s)
    }"
  
  # Alert if temperature too high
  if [ $GPU_TEMP -gt 85 ]; then
    echo "⚠️  GPU temperature high: ${GPU_TEMP}°C" | \
      mail -s "GPU Alert" admin@oppic.io
  fi
  
  sleep 60
done
```

### 9.6 Alert Channels

**Slack Integration:**

```bash
# Send alert to Slack
curl -X POST https://hooks.slack.com/services/YOUR/WEBHOOK/URL \
  -H "Content-Type: application/json" \
  -d '{
    "text": "🚨 Production Alert",
    "attachments": [{
      "color": "danger",
      "fields": [{
        "title": "Error Rate Spike",
        "value": "Error rate: 15% (threshold: 5%)",
        "short": false
      }]
    }]
  }'
```

**Email Alerts:**

Configure in each monitoring service:
- Sentry: Project Settings → Alerts
- UptimeRobot: My Settings → Alert Contacts
- Supabase: Project Settings → Notifications

**PagerDuty (for critical alerts):**

- Integrate with Sentry for P0 errors
- Integrate with UptimeRobot for downtime
- Set up on-call rotation
- Configure escalation policies

---

## 10. Maintenance & Operations

### 10.1 Regular Maintenance Tasks

**Daily:**
- [ ] Check error rates in Sentry
- [ ] Monitor system uptime
- [ ] Review user feedback/support tickets
- [ ] Check GPU utilization

**Weekly:**
- [ ] Review performance metrics
- [ ] Check database size and growth
- [ ] Review and optimize slow queries
- [ ] Update dependencies (security patches)
- [ ] Review and clear old logs

**Monthly:**
- [ ] Database backup verification
- [ ] SSL certificate check
- [ ] Security audit
- [ ] Cost optimization review
- [ ] Capacity planning review

**Quarterly:**
- [ ] Rotate API keys and secrets
- [ ] Review and update documentation
- [ ] Disaster recovery drill
- [ ] Performance optimization review
- [ ] Security penetration testing

### 10.2 Scaling Considerations

**When to scale:**

- API response times >800ms (P95)
- Database CPU >70%
- GPU queue time >5 minutes
- Error rate >2%
- User complaints about performance

**Scaling options:**

1. **Horizontal Scaling (Add more instances)**
   - Add more GPU workers
   - Enable Supabase read replicas
   - Add more Vercel edge functions

2. **Vertical Scaling (Bigger instances)**
   - Upgrade Supabase plan
   - Use larger GPU instances
   - Increase database connection pool

3. **Optimization**
   - Add database indexes
   - Implement caching (Redis)
   - Optimize AI model inference
   - CDN optimization

### 10.3 Backup Strategy

**Automated Backups:**

- **Database**: Daily at 2 AM UTC (Supabase PITR)
- **Storage**: Continuous replication (Supabase)
- **Code**: Git repository (GitHub)
- **Configuration**: Environment variables (Vercel)

**Backup Retention:**

- Daily backups: 7 days
- Weekly backups: 4 weeks
- Monthly backups: 12 months

**Backup Verification:**

```bash
# Test database restore monthly
supabase db restore [latest-backup-id] --target=staging

# Verify data integrity
psql $STAGING_DATABASE_URL -f verify-schema.sql
```

---

## Summary

This production deployment guide covers all aspects of deploying oppic.io MVP to production:

✅ **Vercel**: Frontend and API deployment
✅ **Supabase**: Database and storage configuration
✅ **GPU Instances**: AI worker setup and monitoring
✅ **Environment Variables**: Complete configuration checklist
✅ **Cloudflare CDN**: Performance and security optimization
✅ **Monitoring**: Comprehensive error tracking and alerts
✅ **Rollback**: Emergency procedures and decision matrix
✅ **Maintenance**: Regular tasks and scaling strategies

**Next Steps:**

1. Review this guide with your team
2. Complete the pre-deployment checklist
3. Set up all third-party services
4. Configure monitoring and alerts
5. Run through deployment steps in staging
6. Execute production deployment
7. Verify with health checks and smoke tests
8. Monitor closely for first 24 hours

**Support:**

- Documentation: `/oppic-app/README.md`
- Issues: GitHub Issues
- Team: Slack #oppic-production channel
