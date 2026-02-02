# Supabase Database Migrations

This directory contains SQL migration files for the oppic.io database schema.

## Migration Files

The migrations are numbered sequentially and should be run in order:

1. **20240201000001_create_users_table.sql** - Creates users table with RLS policies
2. **20240201000002_create_uploads_table.sql** - Creates uploads table with foreign key to users
3. **20240201000003_create_ai_models_table.sql** - Creates ai_models table with 8 sample models
4. **20240201000004_create_poses_table.sql** - Creates poses table with 6 sample poses
5. **20240201000005_create_generations_table.sql** - Creates generations table with status tracking
6. **20240201000006_create_credit_transactions_table.sql** - Creates credit_transactions table

## Running Migrations

### Option 1: Using Supabase CLI (Recommended)

1. Install Supabase CLI:

```bash
npm install -g supabase
```

2. Initialize Supabase in your project (if not already done):

```bash
supabase init
```

3. Link to your Supabase project:

```bash
supabase link --project-ref <your-project-ref>
```

4. Run migrations:

```bash
supabase db push
```

### Option 2: Using Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to the SQL Editor
3. Copy and paste each migration file in order
4. Execute each migration

### Option 3: Manual SQL Execution

Connect to your PostgreSQL database and execute each file in order:

```bash
psql -h <your-db-host> -U postgres -d postgres -f supabase/migrations/20240201000001_create_users_table.sql
psql -h <your-db-host> -U postgres -d postgres -f supabase/migrations/20240201000002_create_uploads_table.sql
# ... and so on
```

## Database Schema Overview

### Tables

- **users**: User accounts with authentication and credit balance
- **uploads**: Product image uploads with metadata
- **ai_models**: 8 curated AI fashion models
- **poses**: 6 pose presets for generation
- **generations**: AI generation jobs and results
- **credit_transactions**: Credit purchase and usage history

### Key Features

- **Row Level Security (RLS)**: All tables have RLS policies to ensure users can only access their own data
- **Automatic Timestamps**: Tables use triggers to automatically update timestamps
- **Credit Management**: Atomic credit deduction with optimistic locking
- **Status Tracking**: Automatic timestamp management for generation status transitions
- **Data Validation**: Check constraints ensure data integrity

## Sample Data

The migrations include sample data for:

- 8 AI models representing diverse demographics
- 6 universal pose presets

## Testing Migrations

After running migrations, verify the schema:

```sql
-- Check all tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public';

-- Verify RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public';

-- Check sample data
SELECT COUNT(*) FROM ai_models; -- Should return 8
SELECT COUNT(*) FROM poses;     -- Should return 6
```

## Rollback

To rollback migrations, you can drop tables in reverse order:

```sql
DROP TABLE IF EXISTS credit_transactions CASCADE;
DROP TABLE IF EXISTS generations CASCADE;
DROP TABLE IF EXISTS poses CASCADE;
DROP TABLE IF EXISTS ai_models CASCADE;
DROP TABLE IF EXISTS uploads CASCADE;
DROP TABLE IF EXISTS users CASCADE;
```

**Warning**: This will delete all data. Only use in development.

## Next Steps

After running migrations:

1. Configure Supabase Storage buckets:
   - `uploads` - For product images
   - `results` - For generated images
   - `thumbnails` - For image thumbnails

2. Set up Supabase Auth providers:
   - Email/Password
   - Google OAuth

3. Configure environment variables in `.env.local`

4. Test the database connection from your Next.js app

## Support

For issues with migrations, check:

- Supabase project logs
- PostgreSQL error messages
- RLS policy configurations

Refer to the [Design Document](../../.kiro/specs/oppic-mvp/design.md) for detailed schema information.
