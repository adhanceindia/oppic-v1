# Database Migration Guide

This guide walks you through setting up the oppic.io database schema using Supabase.

## Prerequisites

- Supabase account (sign up at https://supabase.com)
- Supabase CLI installed (`npm install -g supabase`)
- Node.js 20.x or higher

## Quick Start

### 1. Create Supabase Project

1. Go to https://app.supabase.com
2. Click "New Project"
3. Fill in project details:
   - Name: `oppic-mvp`
   - Database Password: (save this securely)
   - Region: Choose closest to your users
4. Wait for project to be created (~2 minutes)

### 2. Get Project Credentials

From your Supabase project dashboard:

1. Go to Settings → API
2. Copy the following values:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` `public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` `secret` key → `SUPABASE_SERVICE_ROLE_KEY`

3. Update your `.env.local` file:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Run Migrations

#### Option A: Using Supabase Dashboard (Easiest)

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Copy and paste each migration file in order:
   - `20240201000001_create_users_table.sql`
   - `20240201000002_create_uploads_table.sql`
   - `20240201000003_create_ai_models_table.sql`
   - `20240201000004_create_poses_table.sql`
   - `20240201000005_create_generations_table.sql`
   - `20240201000006_create_credit_transactions_table.sql`
4. Click "Run" for each file

#### Option B: Using Supabase CLI (Recommended for Development)

1. Initialize Supabase in your project:

```bash
cd oppic-app
supabase init
```

2. Link to your Supabase project:

```bash
supabase link --project-ref <your-project-ref>
```

(Find your project ref in Settings → General → Reference ID)

3. Run migrations:

```bash
npm run db:migrate
# or
supabase db push
```

4. Verify schema:

```bash
npm run db:verify
```

### 4. Configure Storage Buckets

Create three storage buckets in Supabase Dashboard (Storage → New Bucket):

#### Bucket 1: `uploads`

- Name: `uploads`
- Public: No (private)
- File size limit: 10MB
- Allowed MIME types: `image/jpeg`, `image/png`, `image/heic`

**Storage Policies:**

```sql
-- Allow authenticated users to upload to their own folder
CREATE POLICY "Users can upload to own folder"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'uploads' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Allow users to read their own uploads
CREATE POLICY "Users can read own uploads"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'uploads' AND (storage.foldername(name))[1] = auth.uid()::text);
```

#### Bucket 2: `results`

- Name: `results`
- Public: No (private)
- File size limit: 50MB
- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`

**Storage Policies:**

```sql
-- Allow authenticated users to read their own results
CREATE POLICY "Users can read own results"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'results' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Allow service role to write results
CREATE POLICY "Service can write results"
ON storage.objects FOR INSERT
TO service_role
WITH CHECK (bucket_id = 'results');
```

#### Bucket 3: `thumbnails`

- Name: `thumbnails`
- Public: Yes (for faster loading)
- File size limit: 5MB
- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`

### 5. Configure Authentication

In Supabase Dashboard → Authentication → Providers:

#### Email Provider

1. Enable Email provider
2. Confirm email: Enabled
3. Secure email change: Enabled

#### Google OAuth (Optional)

1. Enable Google provider
2. Add your Google OAuth credentials:
   - Client ID
   - Client Secret
3. Add authorized redirect URLs:
   - `http://localhost:3000/auth/callback` (development)
   - `https://your-domain.com/auth/callback` (production)

### 6. Verify Setup

Run the verification script:

```bash
npm run db:verify
```

Expected output:

- ✅ All 6 tables exist
- ✅ RLS enabled on all tables
- ✅ 8 AI models in database
- ✅ 6 poses in database
- ✅ All indexes created
- ✅ All foreign keys configured
- ✅ All triggers active

## Database Schema Overview

### Tables Created

1. **users** - User accounts with credit balance
   - 5 free credits on signup
   - Tracks plan tier (free, starter, pro, enterprise)
   - RLS: Users can only see their own data

2. **uploads** - Product image uploads
   - Stores metadata (size, dimensions, format)
   - Links to Supabase Storage
   - RLS: Users can only see their own uploads

3. **ai_models** - 8 curated AI fashion models
   - Diverse demographics (gender, ethnicity, body type, age)
   - Sample images for preview
   - Read-only for all authenticated users

4. **poses** - 6 universal pose presets
   - Categories: standing, sitting, motion, lifestyle
   - Popularity scoring
   - Read-only for all authenticated users

5. **generations** - AI generation jobs
   - Status tracking (queued → processing → completed/failed)
   - Automatic timestamp management
   - RLS: Users can only see their own generations

6. **credit_transactions** - Credit purchase and usage history
   - Automatic balance updates via triggers
   - Atomic credit deduction
   - RLS: Users can only see their own transactions

### Key Features

- **Row Level Security (RLS)**: All tables protected
- **Automatic Timestamps**: Created/updated timestamps managed by triggers
- **Credit Management**: Atomic operations with optimistic locking
- **Data Validation**: Check constraints ensure data integrity
- **Foreign Keys**: Referential integrity with CASCADE deletes

## Testing

### Seed Test Data (Development Only)

```bash
npm run db:seed
```

This creates:

- 2 test users
- 1 sample upload
- 1 sample generation
- 1 sample transaction

**Warning**: Only use in development. Do not run in production.

### Manual Testing

Test the database connection from your Next.js app:

```typescript
// lib/supabase/test-connection.ts
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

async function testConnection() {
  // Test reading AI models
  const { data: models, error } = await supabase.from('ai_models').select('*')

  console.log('AI Models:', models?.length)
  console.log('Error:', error)
}

testConnection()
```

## Troubleshooting

### Migration Fails

**Error**: "relation already exists"

- **Solution**: Tables already created. Drop tables and re-run, or skip to next migration.

**Error**: "permission denied"

- **Solution**: Ensure you're using the correct database credentials with sufficient permissions.

### RLS Policies Not Working

**Error**: "new row violates row-level security policy"

- **Solution**: Ensure user is authenticated and `auth.uid()` matches the user_id in the row.

### Storage Policies Not Working

**Error**: "new row violates policy"

- **Solution**: Check storage policies are created correctly. Verify bucket names match.

### Connection Issues

**Error**: "Failed to connect to database"

- **Solution**:
  1. Verify `.env.local` has correct credentials
  2. Check Supabase project is active (not paused)
  3. Verify network connectivity

## Rollback

To rollback all migrations (development only):

```sql
-- Run in Supabase SQL Editor
DROP TABLE IF EXISTS credit_transactions CASCADE;
DROP TABLE IF EXISTS generations CASCADE;
DROP TABLE IF EXISTS poses CASCADE;
DROP TABLE IF EXISTS ai_models CASCADE;
DROP TABLE IF EXISTS uploads CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS update_updated_at_column CASCADE;
DROP FUNCTION IF EXISTS update_user_credit_balance CASCADE;
DROP FUNCTION IF EXISTS deduct_credits_for_generation CASCADE;
DROP FUNCTION IF EXISTS set_generation_started_at CASCADE;
DROP FUNCTION IF EXISTS set_generation_completed_at CASCADE;
```

## Next Steps

After successful migration:

1. ✅ Test authentication flow
2. ✅ Test file upload to Storage
3. ✅ Test credit system
4. ✅ Implement API endpoints
5. ✅ Build frontend components

## Support

- [Supabase Documentation](https://supabase.com/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Project Design Document](../../.kiro/specs/oppic-mvp/design.md)
- [Project Requirements](../../.kiro/specs/oppic-mvp/requirements.md)

## Security Notes

- Never commit `.env.local` to version control
- Keep `SUPABASE_SERVICE_ROLE_KEY` secret (server-side only)
- Use `NEXT_PUBLIC_SUPABASE_ANON_KEY` for client-side
- RLS policies protect all user data
- Storage policies prevent unauthorized access
- All passwords are hashed by Supabase Auth
