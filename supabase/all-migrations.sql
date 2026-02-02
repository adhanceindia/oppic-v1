-- ============================================================================
-- OPPIC.IO DATABASE MIGRATIONS - ALL IN ONE
-- ============================================================================
-- Run this entire file in Supabase Dashboard SQL Editor
-- This will create all tables, functions, triggers, and policies
-- ============================================================================

-- ============================================================================
-- MIGRATION 1: Create Users Table
-- ============================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name VARCHAR(255),
  auth_provider VARCHAR(50) NOT NULL,
  email_verified BOOLEAN DEFAULT false,
  plan_tier VARCHAR(50) DEFAULT 'free',
  credit_balance INTEGER DEFAULT 5,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_login_at TIMESTAMP WITH TIME ZONE,
  
  -- Constraints
  CONSTRAINT valid_auth_provider CHECK (auth_provider IN ('email', 'google')),
  CONSTRAINT valid_plan_tier CHECK (plan_tier IN ('free', 'starter', 'pro', 'enterprise')),
  CONSTRAINT non_negative_credits CHECK (credit_balance >= 0)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_plan_tier ON users(plan_tier);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
DROP POLICY IF EXISTS "Users can view own profile" ON users;
CREATE POLICY "Users can view own profile"
  ON users
  FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON users;
CREATE POLICY "Users can update own profile"
  ON users
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Service role can insert users" ON users;
CREATE POLICY "Service role can insert users"
  ON users
  FOR INSERT
  WITH CHECK (true);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at on users table
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- MIGRATION 2: Create Uploads Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS uploads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  storage_path VARCHAR(500) NOT NULL,
  original_filename VARCHAR(255),
  product_name VARCHAR(255),
  category VARCHAR(100),
  file_size_bytes INTEGER NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  format VARCHAR(10) NOT NULL,
  thumbnail_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_format CHECK (format IN ('jpg', 'png', 'heic', 'jpeg', 'webp')),
  CONSTRAINT valid_dimensions CHECK (width >= 512 AND height >= 512),
  CONSTRAINT valid_file_size CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_uploads_user_id ON uploads(user_id);
CREATE INDEX IF NOT EXISTS idx_uploads_created_at ON uploads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_uploads_category ON uploads(category);
CREATE INDEX IF NOT EXISTS idx_uploads_product_name ON uploads(product_name);

-- Enable Row Level Security
ALTER TABLE uploads ENABLE ROW LEVEL SECURITY;

-- RLS Policies for uploads table
DROP POLICY IF EXISTS "Users can view own uploads" ON uploads;
CREATE POLICY "Users can view own uploads"
  ON uploads
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own uploads" ON uploads;
CREATE POLICY "Users can insert own uploads"
  ON uploads
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own uploads" ON uploads;
CREATE POLICY "Users can update own uploads"
  ON uploads
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own uploads" ON uploads;
CREATE POLICY "Users can delete own uploads"
  ON uploads
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- MIGRATION 3: Create AI Models Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_models (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  gender VARCHAR(50) NOT NULL,
  ethnicity VARCHAR(100),
  body_type VARCHAR(50),
  age_range VARCHAR(20),
  description TEXT,
  sample_image_urls TEXT[],
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_gender CHECK (gender IN ('male', 'female', 'non-binary')),
  CONSTRAINT valid_body_type CHECK (body_type IN ('athletic', 'slim', 'curvy', 'plus', 'average')),
  CONSTRAINT valid_age_range CHECK (age_range IN ('18-25', '26-35', '36-45', '46+'))
);

-- Create indexes for filtering
CREATE INDEX IF NOT EXISTS idx_ai_models_gender ON ai_models(gender);
CREATE INDEX IF NOT EXISTS idx_ai_models_ethnicity ON ai_models(ethnicity);
CREATE INDEX IF NOT EXISTS idx_ai_models_body_type ON ai_models(body_type);
CREATE INDEX IF NOT EXISTS idx_ai_models_age_range ON ai_models(age_range);
CREATE INDEX IF NOT EXISTS idx_ai_models_is_active ON ai_models(is_active);

-- Enable Row Level Security
ALTER TABLE ai_models ENABLE ROW LEVEL SECURITY;

-- RLS Policy: All authenticated users can view active models
DROP POLICY IF EXISTS "Authenticated users can view active models" ON ai_models;
CREATE POLICY "Authenticated users can view active models"
  ON ai_models
  FOR SELECT
  USING (is_active = true);

-- Insert 8 curated AI models (only if they don't exist)
INSERT INTO ai_models (id, name, gender, ethnicity, body_type, age_range, description, sample_image_urls, is_active) VALUES
(
  'asian-female-athletic-26-35',
  'Maya Chen',
  'female',
  'Asian',
  'athletic',
  '26-35',
  'Professional fashion model with athletic build, ideal for activewear and contemporary fashion. Specializes in dynamic poses and lifestyle settings.',
  ARRAY[
    '/samples/maya-chen-1.jpg',
    '/samples/maya-chen-2.jpg',
    '/samples/maya-chen-3.jpg'
  ],
  true
),
(
  'black-female-curvy-26-35',
  'Zara Williams',
  'female',
  'Black',
  'curvy',
  '26-35',
  'Confident and elegant model with curvy build, perfect for inclusive fashion brands. Excels in studio and lifestyle photography.',
  ARRAY[
    '/samples/zara-williams-1.jpg',
    '/samples/zara-williams-2.jpg',
    '/samples/zara-williams-3.jpg'
  ],
  true
),
(
  'white-male-athletic-26-35',
  'James Anderson',
  'male',
  'White',
  'athletic',
  '26-35',
  'Versatile male model with athletic physique, suitable for sportswear and casual fashion. Strong presence in both studio and outdoor settings.',
  ARRAY[
    '/samples/james-anderson-1.jpg',
    '/samples/james-anderson-2.jpg',
    '/samples/james-anderson-3.jpg'
  ],
  true
),
(
  'latinx-female-slim-18-25',
  'Sofia Rodriguez',
  'female',
  'Latinx',
  'slim',
  '18-25',
  'Young and vibrant model with slim build, ideal for contemporary and trendy fashion. Natural in casual and lifestyle poses.',
  ARRAY[
    '/samples/sofia-rodriguez-1.jpg',
    '/samples/sofia-rodriguez-2.jpg',
    '/samples/sofia-rodriguez-3.jpg'
  ],
  true
),
(
  'middle-eastern-male-average-36-45',
  'Omar Hassan',
  'male',
  'Middle Eastern',
  'average',
  '36-45',
  'Mature and sophisticated model with average build, perfect for business casual and formal wear. Professional demeanor in all settings.',
  ARRAY[
    '/samples/omar-hassan-1.jpg',
    '/samples/omar-hassan-2.jpg',
    '/samples/omar-hassan-3.jpg'
  ],
  true
),
(
  'white-female-plus-36-45',
  'Emma Thompson',
  'female',
  'White',
  'plus',
  '36-45',
  'Elegant plus-size model, ideal for inclusive fashion brands targeting mature audiences. Confident in both formal and casual settings.',
  ARRAY[
    '/samples/emma-thompson-1.jpg',
    '/samples/emma-thompson-2.jpg',
    '/samples/emma-thompson-3.jpg'
  ],
  true
),
(
  'asian-male-slim-18-25',
  'Kenji Tanaka',
  'male',
  'Asian',
  'slim',
  '18-25',
  'Young male model with slim build, perfect for streetwear and contemporary fashion. Natural and relaxed in casual poses.',
  ARRAY[
    '/samples/kenji-tanaka-1.jpg',
    '/samples/kenji-tanaka-2.jpg',
    '/samples/kenji-tanaka-3.jpg'
  ],
  true
),
(
  'black-male-athletic-26-35',
  'Marcus Johnson',
  'male',
  'Black',
  'athletic',
  '26-35',
  'Strong and confident model with athletic build, excellent for sportswear and activewear. Dynamic presence in motion and lifestyle shots.',
  ARRAY[
    '/samples/marcus-johnson-1.jpg',
    '/samples/marcus-johnson-2.jpg',
    '/samples/marcus-johnson-3.jpg'
  ],
  true
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- MIGRATION 4: Create Poses Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS poses (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(100),
  preview_image_url TEXT,
  is_active BOOLEAN DEFAULT true,
  popularity_score INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_poses_category ON poses(category);
CREATE INDEX IF NOT EXISTS idx_poses_popularity ON poses(popularity_score DESC);

-- Enable Row Level Security
ALTER TABLE poses ENABLE ROW LEVEL SECURITY;

-- RLS Policy: All authenticated users can view active poses
DROP POLICY IF EXISTS "Authenticated users can view active poses" ON poses;
CREATE POLICY "Authenticated users can view active poses"
  ON poses
  FOR SELECT
  USING (is_active = true);

-- Insert 6 universal pose presets (only if they don't exist)
INSERT INTO poses (id, name, description, category, preview_image_url, is_active, popularity_score) VALUES
(
  'standing-front-neutral',
  'Standing Front - Neutral',
  'Classic standing pose facing forward with neutral expression. Perfect for showcasing full outfit details.',
  'standing',
  '/poses/standing-front-neutral.jpg',
  true,
  100
),
(
  'standing-side-profile',
  'Standing Side - Profile',
  'Side profile standing pose showing garment silhouette. Ideal for highlighting fit and drape.',
  'standing',
  '/poses/standing-side-profile.jpg',
  true,
  90
),
(
  'sitting-casual',
  'Sitting - Casual',
  'Relaxed sitting pose for lifestyle and casual wear. Natural and approachable.',
  'sitting',
  '/poses/sitting-casual.jpg',
  true,
  85
),
(
  'walking-motion',
  'Walking - Motion',
  'Dynamic walking pose with natural movement. Great for activewear and contemporary fashion.',
  'motion',
  '/poses/walking-motion.jpg',
  true,
  80
),
(
  'lifestyle-outdoor',
  'Lifestyle - Outdoor',
  'Natural outdoor lifestyle pose. Perfect for casual and contemporary brands.',
  'lifestyle',
  '/poses/lifestyle-outdoor.jpg',
  true,
  75
),
(
  'lifestyle-indoor',
  'Lifestyle - Indoor',
  'Indoor lifestyle pose with natural lighting. Ideal for home and casual wear.',
  'lifestyle',
  '/poses/lifestyle-indoor.jpg',
  true,
  70
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- MIGRATION 5: Create Generations Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS generations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  upload_id UUID NOT NULL REFERENCES uploads(id) ON DELETE CASCADE,
  model_id VARCHAR(100) NOT NULL REFERENCES ai_models(id),
  pose_id VARCHAR(100) NOT NULL REFERENCES poses(id),
  environment VARCHAR(100) DEFAULT 'studio_white',
  lighting VARCHAR(100) DEFAULT 'soft_studio',
  status VARCHAR(50) DEFAULT 'queued',
  result_url TEXT,
  thumbnail_url TEXT,
  error_message TEXT,
  output_format VARCHAR(10),
  output_resolution VARCHAR(20),
  processing_time_seconds INTEGER,
  credits_used INTEGER DEFAULT 1,
  batch_id UUID,
  parent_generation_id UUID REFERENCES generations(id),
  has_free_regeneration_remaining BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  
  -- Constraints
  CONSTRAINT valid_environment CHECK (environment IN ('studio_white', 'outdoor', 'lifestyle_interior')),
  CONSTRAINT valid_lighting CHECK (lighting IN ('soft_studio', 'dramatic', 'natural')),
  CONSTRAINT valid_status CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
  CONSTRAINT valid_output_format CHECK (output_format IN ('jpg', 'png', 'webp')),
  CONSTRAINT valid_output_resolution CHECK (output_resolution IN ('1024x1024', '2048x2048', '4096x4096')),
  CONSTRAINT valid_credits_used CHECK (credits_used >= 0),
  CONSTRAINT valid_processing_time CHECK (processing_time_seconds IS NULL OR processing_time_seconds >= 0),
  CONSTRAINT completed_has_result CHECK (
    (status = 'completed' AND result_url IS NOT NULL) OR 
    (status != 'completed')
  ),
  CONSTRAINT failed_has_error CHECK (
    (status = 'failed' AND error_message IS NOT NULL) OR 
    (status != 'failed')
  )
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_generations_user_id ON generations(user_id);
CREATE INDEX IF NOT EXISTS idx_generations_upload_id ON generations(upload_id);
CREATE INDEX IF NOT EXISTS idx_generations_status ON generations(status);
CREATE INDEX IF NOT EXISTS idx_generations_created_at ON generations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_generations_batch_id ON generations(batch_id);
CREATE INDEX IF NOT EXISTS idx_generations_parent_id ON generations(parent_generation_id);
CREATE INDEX IF NOT EXISTS idx_generations_model_id ON generations(model_id);
CREATE INDEX IF NOT EXISTS idx_generations_user_status ON generations(user_id, status);

-- Enable Row Level Security
ALTER TABLE generations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for generations table
DROP POLICY IF EXISTS "Users can view own generations" ON generations;
CREATE POLICY "Users can view own generations"
  ON generations
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own generations" ON generations;
CREATE POLICY "Users can insert own generations"
  ON generations
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own generations" ON generations;
CREATE POLICY "Users can update own generations"
  ON generations
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own generations" ON generations;
CREATE POLICY "Users can delete own generations"
  ON generations
  FOR DELETE
  USING (auth.uid() = user_id);

-- Function to automatically set started_at when status changes to processing
CREATE OR REPLACE FUNCTION set_generation_started_at()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'processing' AND OLD.status = 'queued' THEN
    NEW.started_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to automatically set completed_at when status changes to completed or failed
CREATE OR REPLACE FUNCTION set_generation_completed_at()
RETURNS TRIGGER AS $$
BEGIN
  IF (NEW.status = 'completed' OR NEW.status = 'failed') AND 
     (OLD.status = 'processing' OR OLD.status = 'queued') THEN
    NEW.completed_at = NOW();
    
    -- Calculate processing time if started_at exists
    IF NEW.started_at IS NOT NULL THEN
      NEW.processing_time_seconds = EXTRACT(EPOCH FROM (NOW() - NEW.started_at))::INTEGER;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for automatic timestamp management
DROP TRIGGER IF EXISTS set_generation_started_at_trigger ON generations;
CREATE TRIGGER set_generation_started_at_trigger
  BEFORE UPDATE ON generations
  FOR EACH ROW
  EXECUTE FUNCTION set_generation_started_at();

DROP TRIGGER IF EXISTS set_generation_completed_at_trigger ON generations;
CREATE TRIGGER set_generation_completed_at_trigger
  BEFORE UPDATE ON generations
  FOR EACH ROW
  EXECUTE FUNCTION set_generation_completed_at();

-- ============================================================================
-- MIGRATION 6: Create Credit Transactions Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS credit_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  transaction_type VARCHAR(50) NOT NULL,
  amount INTEGER NOT NULL,
  description TEXT,
  stripe_payment_id VARCHAR(255),
  generation_id UUID REFERENCES generations(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_transaction_type CHECK (transaction_type IN ('purchase', 'usage', 'refund', 'bonus', 'subscription')),
  CONSTRAINT non_zero_amount CHECK (amount != 0),
  CONSTRAINT purchase_has_stripe_id CHECK (
    (transaction_type IN ('purchase', 'subscription') AND stripe_payment_id IS NOT NULL) OR 
    (transaction_type NOT IN ('purchase', 'subscription'))
  ),
  CONSTRAINT usage_has_generation_id CHECK (
    (transaction_type = 'usage' AND generation_id IS NOT NULL) OR 
    (transaction_type != 'usage')
  )
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_credit_transactions_user_id ON credit_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_type ON credit_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_created_at ON credit_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_stripe_id ON credit_transactions(stripe_payment_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_generation_id ON credit_transactions(generation_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_user_created ON credit_transactions(user_id, created_at DESC);

-- Enable Row Level Security
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for credit_transactions table
DROP POLICY IF EXISTS "Users can view own transactions" ON credit_transactions;
CREATE POLICY "Users can view own transactions"
  ON credit_transactions
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role can insert transactions" ON credit_transactions;
CREATE POLICY "Service role can insert transactions"
  ON credit_transactions
  FOR INSERT
  WITH CHECK (true);

-- Function to update user credit balance when transaction is inserted
CREATE OR REPLACE FUNCTION update_user_credit_balance()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the user's credit balance
  UPDATE users
  SET credit_balance = credit_balance + NEW.amount
  WHERE id = NEW.user_id;
  
  -- Ensure credit balance doesn't go negative
  IF (SELECT credit_balance FROM users WHERE id = NEW.user_id) < 0 THEN
    RAISE EXCEPTION 'Insufficient credits. Transaction would result in negative balance.';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update credit balance
DROP TRIGGER IF EXISTS update_credit_balance_on_transaction ON credit_transactions;
CREATE TRIGGER update_credit_balance_on_transaction
  AFTER INSERT ON credit_transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_user_credit_balance();

-- Function to create credit transaction and deduct credits atomically
CREATE OR REPLACE FUNCTION deduct_credits_for_generation(
  p_user_id UUID,
  p_generation_id UUID,
  p_credits_to_deduct INTEGER
)
RETURNS BOOLEAN AS $$
DECLARE
  v_current_balance INTEGER;
BEGIN
  -- Lock the user row for update
  SELECT credit_balance INTO v_current_balance
  FROM users
  WHERE id = p_user_id
  FOR UPDATE;
  
  -- Check if user has sufficient credits
  IF v_current_balance < p_credits_to_deduct THEN
    RAISE EXCEPTION 'Insufficient credits. Current balance: %, Required: %', v_current_balance, p_credits_to_deduct;
  END IF;
  
  -- Create transaction record (trigger will update balance)
  INSERT INTO credit_transactions (
    user_id,
    transaction_type,
    amount,
    description,
    generation_id
  ) VALUES (
    p_user_id,
    'usage',
    -p_credits_to_deduct,
    'Credit deduction for image generation',
    p_generation_id
  );
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- MIGRATION 7: Add Login Lockout Fields
-- ============================================================================

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='users' AND column_name='failed_login_attempts') THEN
    ALTER TABLE users ADD COLUMN failed_login_attempts INTEGER DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='users' AND column_name='locked_until') THEN
    ALTER TABLE users ADD COLUMN locked_until TIMESTAMP WITH TIME ZONE;
  END IF;
END $$;

-- Add index for locked_until to efficiently check locked accounts
CREATE INDEX IF NOT EXISTS idx_users_locked_until ON users(locked_until) WHERE locked_until IS NOT NULL;

-- ============================================================================
-- MIGRATION 8: Create Uploads Bucket
-- ============================================================================

-- Note: Storage bucket creation may need to be done via Supabase Dashboard
-- This SQL creates the bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'uploads',
  'uploads',
  true,
  10485760, -- 10MB in bytes
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/heic']
)
ON CONFLICT (id) DO NOTHING;

-- Create storage policies
DO $$
BEGIN
  -- Drop existing policies if they exist
  DROP POLICY IF EXISTS "Users can upload their own files" ON storage.objects;
  DROP POLICY IF EXISTS "Users can read their own files" ON storage.objects;
  DROP POLICY IF EXISTS "Users can delete their own files" ON storage.objects;
  DROP POLICY IF EXISTS "Public read access" ON storage.objects;
END $$;

-- Create storage policy for authenticated users to upload their own files
CREATE POLICY "Users can upload their own files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'uploads' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Create storage policy for authenticated users to read their own files
CREATE POLICY "Users can read their own files"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'uploads' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Create storage policy for authenticated users to delete their own files
CREATE POLICY "Users can delete their own files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'uploads' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow public read access to all files in uploads bucket (for generated URLs)
CREATE POLICY "Public read access"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'uploads');

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Verify tables were created
SELECT 
  'users' as table_name, 
  COUNT(*) as row_count 
FROM users
UNION ALL
SELECT 'uploads', COUNT(*) FROM uploads
UNION ALL
SELECT 'ai_models', COUNT(*) FROM ai_models
UNION ALL
SELECT 'poses', COUNT(*) FROM poses
UNION ALL
SELECT 'generations', COUNT(*) FROM generations
UNION ALL
SELECT 'credit_transactions', COUNT(*) FROM credit_transactions;
