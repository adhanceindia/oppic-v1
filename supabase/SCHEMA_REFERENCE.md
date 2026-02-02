# Database Schema Reference

Quick reference for the oppic.io database schema.

## Tables Overview

| Table               | Purpose                          | Row Count | RLS Enabled |
| ------------------- | -------------------------------- | --------- | ----------- |
| users               | User accounts and credit balance | Dynamic   | ✅ Yes      |
| uploads             | Product image uploads            | Dynamic   | ✅ Yes      |
| ai_models           | AI fashion models                | 8 (fixed) | ✅ Yes      |
| poses               | Pose presets                     | 6 (fixed) | ✅ Yes      |
| generations         | AI generation jobs               | Dynamic   | ✅ Yes      |
| credit_transactions | Credit history                   | Dynamic   | ✅ Yes      |

## Table Details

### users

User accounts with authentication and credit management.

**Columns:**

- `id` (UUID, PK) - User ID (matches Supabase Auth)
- `email` (VARCHAR, UNIQUE) - User email
- `full_name` (VARCHAR) - User's full name
- `auth_provider` (VARCHAR) - 'email' or 'google'
- `email_verified` (BOOLEAN) - Email verification status
- `plan_tier` (VARCHAR) - 'free', 'starter', 'pro', 'enterprise'
- `credit_balance` (INTEGER) - Current credit balance (default: 5)
- `created_at` (TIMESTAMP) - Account creation time
- `updated_at` (TIMESTAMP) - Last update time
- `last_login_at` (TIMESTAMP) - Last login time

**Indexes:**

- `idx_users_email` on `email`
- `idx_users_plan_tier` on `plan_tier`
- `idx_users_created_at` on `created_at DESC`

**RLS Policies:**

- Users can view their own profile
- Users can update their own profile (except credit_balance)

---

### uploads

Product image uploads with metadata.

**Columns:**

- `id` (UUID, PK) - Upload ID
- `user_id` (UUID, FK → users) - Owner
- `storage_path` (VARCHAR) - Path in Supabase Storage
- `original_filename` (VARCHAR) - Original file name
- `product_name` (VARCHAR) - Product name
- `category` (VARCHAR) - Product category
- `file_size_bytes` (INTEGER) - File size
- `width` (INTEGER) - Image width
- `height` (INTEGER) - Image height
- `format` (VARCHAR) - 'jpg', 'png', 'heic', 'jpeg', 'webp'
- `thumbnail_url` (TEXT) - Thumbnail URL
- `created_at` (TIMESTAMP) - Upload time

**Constraints:**

- Valid format: jpg, png, heic, jpeg, webp
- Valid dimensions: width >= 512, height >= 512
- Valid file size: 0 < size <= 10MB

**Indexes:**

- `idx_uploads_user_id` on `user_id`
- `idx_uploads_created_at` on `created_at DESC`
- `idx_uploads_category` on `category`
- `idx_uploads_product_name` on `product_name`

**RLS Policies:**

- Users can view/insert/update/delete their own uploads

---

### ai_models

Curated AI fashion models (8 models).

**Columns:**

- `id` (VARCHAR, PK) - Model ID (e.g., 'asian-female-athletic-26-35')
- `name` (VARCHAR) - Model name (e.g., 'Maya Chen')
- `gender` (VARCHAR) - 'male', 'female', 'non-binary'
- `ethnicity` (VARCHAR) - Ethnicity
- `body_type` (VARCHAR) - 'athletic', 'slim', 'curvy', 'plus', 'average'
- `age_range` (VARCHAR) - '18-25', '26-35', '36-45', '46+'
- `description` (TEXT) - Model description
- `sample_image_urls` (TEXT[]) - Array of sample image URLs
- `is_active` (BOOLEAN) - Active status
- `created_at` (TIMESTAMP) - Creation time

**Indexes:**

- `idx_ai_models_gender` on `gender`
- `idx_ai_models_ethnicity` on `ethnicity`
- `idx_ai_models_body_type` on `body_type`
- `idx_ai_models_age_range` on `age_range`
- `idx_ai_models_is_active` on `is_active`

**RLS Policies:**

- All authenticated users can view active models

**Seeded Models:**

1. Maya Chen - Asian Female Athletic 26-35
2. Zara Williams - Black Female Curvy 26-35
3. James Anderson - White Male Athletic 26-35
4. Sofia Rodriguez - Latinx Female Slim 18-25
5. Omar Hassan - Middle Eastern Male Average 36-45
6. Emma Thompson - White Female Plus 36-45
7. Kenji Tanaka - Asian Male Slim 18-25
8. Marcus Johnson - Black Male Athletic 26-35

---

### poses

Pose presets for AI generation (6 poses).

**Columns:**

- `id` (VARCHAR, PK) - Pose ID
- `name` (VARCHAR) - Pose name
- `description` (TEXT) - Pose description
- `category` (VARCHAR) - 'standing', 'sitting', 'motion', 'lifestyle'
- `preview_image_url` (TEXT) - Preview image URL
- `is_active` (BOOLEAN) - Active status
- `popularity_score` (INTEGER) - Popularity score (for sorting)
- `created_at` (TIMESTAMP) - Creation time

**Indexes:**

- `idx_poses_category` on `category`
- `idx_poses_popularity` on `popularity_score DESC`
- `idx_poses_is_active` on `is_active`

**RLS Policies:**

- All authenticated users can view active poses

**Seeded Poses:**

1. Standing Front - Neutral (popularity: 100)
2. Standing Three-Quarter Turn (popularity: 95)
3. Standing Side - Profile (popularity: 85)
4. Motion - Walking Dynamic (popularity: 80)
5. Lifestyle - Outdoor Natural (popularity: 75)
6. Sitting Casual - Chair (popularity: 70)

---

### generations

AI generation jobs with status tracking.

**Columns:**

- `id` (UUID, PK) - Generation ID
- `user_id` (UUID, FK → users) - Owner
- `upload_id` (UUID, FK → uploads) - Source image
- `model_id` (VARCHAR, FK → ai_models) - Selected model
- `pose_id` (VARCHAR, FK → poses) - Selected pose
- `environment` (VARCHAR) - 'studio_white', 'outdoor', 'lifestyle_interior'
- `lighting` (VARCHAR) - 'soft_studio', 'dramatic', 'natural'
- `status` (VARCHAR) - 'queued', 'processing', 'completed', 'failed'
- `result_url` (TEXT) - Generated image URL
- `thumbnail_url` (TEXT) - Thumbnail URL
- `error_message` (TEXT) - Error message (if failed)
- `output_format` (VARCHAR) - 'jpg', 'png', 'webp'
- `output_resolution` (VARCHAR) - '1024x1024', '2048x2048', '4096x4096'
- `processing_time_seconds` (INTEGER) - Processing time
- `credits_used` (INTEGER) - Credits deducted (default: 1)
- `batch_id` (UUID) - Batch ID (for batch generations)
- `parent_generation_id` (UUID, FK → generations) - Parent (for regenerations)
- `has_free_regeneration_remaining` (BOOLEAN) - Free regen available
- `created_at` (TIMESTAMP) - Creation time
- `started_at` (TIMESTAMP) - Processing start time
- `completed_at` (TIMESTAMP) - Completion time

**Constraints:**

- Completed generations must have result_url
- Failed generations must have error_message

**Indexes:**

- `idx_generations_user_id` on `user_id`
- `idx_generations_upload_id` on `upload_id`
- `idx_generations_status` on `status`
- `idx_generations_created_at` on `created_at DESC`
- `idx_generations_batch_id` on `batch_id`
- `idx_generations_parent_id` on `parent_generation_id`
- `idx_generations_model_id` on `model_id`
- `idx_generations_user_status` on `(user_id, status)`

**RLS Policies:**

- Users can view/insert/update/delete their own generations

**Triggers:**

- Auto-set `started_at` when status → 'processing'
- Auto-set `completed_at` when status → 'completed' or 'failed'
- Auto-calculate `processing_time_seconds`

---

### credit_transactions

Credit purchase and usage transaction history.

**Columns:**

- `id` (UUID, PK) - Transaction ID
- `user_id` (UUID, FK → users) - Owner
- `transaction_type` (VARCHAR) - 'purchase', 'usage', 'refund', 'bonus', 'subscription'
- `amount` (INTEGER) - Credit amount (positive for add, negative for deduct)
- `description` (TEXT) - Transaction description
- `stripe_payment_id` (VARCHAR) - Stripe payment ID
- `generation_id` (UUID, FK → generations) - Related generation (for usage)
- `created_at` (TIMESTAMP) - Transaction time

**Constraints:**

- Amount must be non-zero
- Purchase/subscription must have stripe_payment_id
- Usage must have generation_id

**Indexes:**

- `idx_credit_transactions_user_id` on `user_id`
- `idx_credit_transactions_type` on `transaction_type`
- `idx_credit_transactions_created_at` on `created_at DESC`
- `idx_credit_transactions_stripe_id` on `stripe_payment_id`
- `idx_credit_transactions_generation_id` on `generation_id`
- `idx_credit_transactions_user_created` on `(user_id, created_at DESC)`

**RLS Policies:**

- Users can view their own transactions
- Only service role can insert transactions

**Triggers:**

- Auto-update user credit_balance when transaction inserted

---

## Functions

### update_updated_at_column()

Automatically updates `updated_at` timestamp on row update.

**Used by:** users table

---

### update_user_credit_balance()

Automatically updates user's credit_balance when transaction is inserted.

**Used by:** credit_transactions table

**Logic:**

1. Add transaction amount to user's credit_balance
2. Raise exception if balance would go negative

---

### deduct_credits_for_generation(p_user_id, p_generation_id, p_credits_to_deduct)

Atomically deduct credits for a generation with optimistic locking.

**Parameters:**

- `p_user_id` (UUID) - User ID
- `p_generation_id` (UUID) - Generation ID
- `p_credits_to_deduct` (INTEGER) - Credits to deduct

**Returns:** BOOLEAN (success)

**Logic:**

1. Lock user row with FOR UPDATE
2. Check if user has sufficient credits
3. Create transaction record (trigger updates balance)
4. Raise exception if insufficient credits

---

### set_generation_started_at()

Automatically sets `started_at` when status changes to 'processing'.

**Used by:** generations table

---

### set_generation_completed_at()

Automatically sets `completed_at` and calculates `processing_time_seconds` when status changes to 'completed' or 'failed'.

**Used by:** generations table

---

## Common Queries

### Get user's credit balance

```sql
SELECT credit_balance FROM users WHERE id = auth.uid();
```

### Get all active AI models

```sql
SELECT * FROM ai_models WHERE is_active = true ORDER BY name;
```

### Get user's recent generations

```sql
SELECT * FROM generations
WHERE user_id = auth.uid()
ORDER BY created_at DESC
LIMIT 20;
```

### Get user's transaction history

```sql
SELECT * FROM credit_transactions
WHERE user_id = auth.uid()
ORDER BY created_at DESC;
```

### Deduct credits for generation

```sql
SELECT deduct_credits_for_generation(
  auth.uid(),
  '<generation-id>',
  1
);
```

---

## Storage Buckets

### uploads

- **Purpose:** Product image uploads
- **Access:** Private (user-specific)
- **Size Limit:** 10MB
- **MIME Types:** image/jpeg, image/png, image/heic

### results

- **Purpose:** Generated images
- **Access:** Private (user-specific)
- **Size Limit:** 50MB
- **MIME Types:** image/jpeg, image/png, image/webp

### thumbnails

- **Purpose:** Image thumbnails
- **Access:** Public
- **Size Limit:** 5MB
- **MIME Types:** image/jpeg, image/png, image/webp

---

## Security

- **RLS Enabled:** All tables
- **User Isolation:** Users can only access their own data
- **Credit Protection:** Atomic operations prevent race conditions
- **Storage Protection:** Bucket policies enforce access control
- **Auth Integration:** Uses Supabase Auth `auth.uid()`

---

## Performance

- **Indexes:** All foreign keys and frequently queried columns
- **Triggers:** Automatic timestamp and balance management
- **Constraints:** Data validation at database level
- **Cascading Deletes:** Automatic cleanup of related records
