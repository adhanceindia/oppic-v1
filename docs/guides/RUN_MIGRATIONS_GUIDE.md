# Database Migration Guide - Quick Start

## ⚠️ Important: Migrations Need to Be Run Manually

The database migrations cannot be run automatically via script. You need to run them manually in the Supabase Dashboard.

## Step-by-Step Instructions

### 1. Open Supabase Dashboard

1. Go to https://app.supabase.com
2. Sign in to your account
3. Select your project: **oppic-mvp** (or the project linked to your `.env.local`)

### 2. Open SQL Editor

1. In the left sidebar, click on **SQL Editor**
2. Click **New Query** button

### 3. Run Each Migration File

Copy and paste each migration file below **in order** and click **Run** after each one:

---

#### Migration 1: Create Users Table

```sql
-- Copy the entire contents of: supabase/migrations/20240201000001_create_users_table.sql
```

**File location:** `oppic-app/supabase/migrations/20240201000001_create_users_table.sql`

---

#### Migration 2: Create Uploads Table

```sql
-- Copy the entire contents of: supabase/migrations/20240201000002_create_uploads_table.sql
```

**File location:** `oppic-app/supabase/migrations/20240201000002_create_uploads_table.sql`

---

#### Migration 3: Create AI Models Table

```sql
-- Copy the entire contents of: supabase/migrations/20240201000003_create_ai_models_table.sql
```

**File location:** `oppic-app/supabase/migrations/20240201000003_create_ai_models_table.sql`

---

#### Migration 4: Create Poses Table

```sql
-- Copy the entire contents of: supabase/migrations/20240201000004_create_poses_table.sql
```

**File location:** `oppic-app/supabase/migrations/20240201000004_create_poses_table.sql`

---

#### Migration 5: Create Generations Table

```sql
-- Copy the entire contents of: supabase/migrations/20240201000005_create_generations_table.sql
```

**File location:** `oppic-app/supabase/migrations/20240201000005_create_generations_table.sql`

---

#### Migration 6: Create Credit Transactions Table

```sql
-- Copy the entire contents of: supabase/migrations/20240201000006_create_credit_transactions_table.sql
```

**File location:** `oppic-app/supabase/migrations/20240201000006_create_credit_transactions_table.sql`

---

#### Migration 7: Add Login Lockout Fields

```sql
-- Copy the entire contents of: supabase/migrations/20240201000007_add_login_lockout_fields.sql
```

**File location:** `oppic-app/supabase/migrations/20240201000007_add_login_lockout_fields.sql`

---

#### Migration 8: Create Uploads Bucket

```sql
-- Copy the entire contents of: supabase/migrations/20240201000008_create_uploads_bucket.sql
```

**File location:** `oppic-app/supabase/migrations/20240201000008_create_uploads_bucket.sql`

---

### 4. Verify Tables Were Created

After running all migrations, verify the tables exist:

1. In Supabase Dashboard, go to **Table Editor**
2. You should see these tables:
   - ✅ users
   - ✅ uploads
   - ✅ ai_models (with 8 model records)
   - ✅ poses (with 6 pose records)
   - ✅ generations
   - ✅ credit_transactions

### 5. Run Tests

Once all migrations are complete, run the test suite:

```bash
cd oppic-app
npm test
```

All tests should now pass!

## Quick Copy Commands

If you prefer to copy files directly from terminal:

```bash
# Migration 1
cat oppic-app/supabase/migrations/20240201000001_create_users_table.sql

# Migration 2
cat oppic-app/supabase/migrations/20240201000002_create_uploads_table.sql

# Migration 3
cat oppic-app/supabase/migrations/20240201000003_create_ai_models_table.sql

# Migration 4
cat oppic-app/supabase/migrations/20240201000004_create_poses_table.sql

# Migration 5
cat oppic-app/supabase/migrations/20240201000005_create_generations_table.sql

# Migration 6
cat oppic-app/supabase/migrations/20240201000006_create_credit_transactions_table.sql

# Migration 7
cat oppic-app/supabase/migrations/20240201000007_add_login_lockout_fields.sql

# Migration 8
cat oppic-app/supabase/migrations/20240201000008_create_uploads_bucket.sql
```

## Troubleshooting

### Error: "relation already exists"

This means the table was already created. You can skip this migration or drop the table first:

```sql
DROP TABLE IF EXISTS table_name CASCADE;
```

### Error: "permission denied"

Make sure you're logged in with the correct Supabase account and have admin access to the project.

### Error: "function does not exist"

Make sure you're running migrations in order. Some migrations depend on functions created in earlier migrations.

## What Gets Created

### Tables (6)

1. **users** - User accounts with credit balance
2. **uploads** - Product image uploads
3. **ai_models** - 8 curated AI fashion models
4. **poses** - 6 universal pose presets
5. **generations** - AI generation jobs
6. **credit_transactions** - Credit purchase/usage history

### Functions (5)

1. `update_updated_at_column()` - Auto-update timestamps
2. `update_user_credit_balance()` - Auto-update credit balance
3. `deduct_credits_for_generation()` - Atomic credit deduction
4. `set_generation_started_at()` - Auto-set started timestamp
5. `set_generation_completed_at()` - Auto-set completed timestamp

### Indexes (30+)

- Performance indexes on all foreign keys
- Composite indexes for common queries
- Partial indexes for filtered queries

### RLS Policies (20+)

- Row-level security on all tables
- Users can only access their own data
- Service role has full access

### Storage Bucket (1)

- **uploads** bucket for product images

## Next Steps

After migrations are complete:

1. ✅ Verify tables in Supabase Dashboard
2. ✅ Run tests: `npm test`
3. ✅ Start development server: `npm run dev`
4. ✅ Test the application end-to-end

## Need Help?

- [Supabase Documentation](https://supabase.com/docs)
- [Migration Guide](./supabase/MIGRATION_GUIDE.md)
- [Schema Reference](./supabase/SCHEMA_REFERENCE.md)
