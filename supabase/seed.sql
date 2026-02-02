-- Seed file for test data (optional - for development/testing only)
-- This file creates sample users and data for testing the application

-- Note: This is for local development only. Do not run in production.

-- Create test users (passwords are hashed, use Supabase Auth for real users)
-- These are placeholder records for testing database relationships

-- Test User 1: Free tier user
INSERT INTO users (id, email, full_name, auth_provider, email_verified, plan_tier, credit_balance)
VALUES 
  ('00000000-0000-0000-0000-000000000001', 'test1@oppic.io', 'Test User One', 'email', true, 'free', 5)
ON CONFLICT (id) DO NOTHING;

-- Test User 2: Pro tier user
INSERT INTO users (id, email, full_name, auth_provider, email_verified, plan_tier, credit_balance)
VALUES 
  ('00000000-0000-0000-0000-000000000002', 'test2@oppic.io', 'Test User Two', 'email', true, 'pro', 75)
ON CONFLICT (id) DO NOTHING;

-- Sample upload for Test User 1
INSERT INTO uploads (id, user_id, storage_path, original_filename, product_name, category, file_size_bytes, width, height, format, thumbnail_url)
VALUES 
  ('00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000001', 'uploads/test1/sample-tshirt.jpg', 'sample-tshirt.jpg', 'Blue Cotton T-Shirt', 'tops', 2048576, 1024, 1024, 'jpg', '/thumbnails/sample-tshirt-thumb.jpg')
ON CONFLICT (id) DO NOTHING;

-- Sample generation for Test User 1
INSERT INTO generations (
  id, user_id, upload_id, model_id, pose_id, 
  environment, lighting, status, output_format, output_resolution
)
VALUES 
  (
    '00000000-0000-0000-0000-000000000201',
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000101',
    'asian-female-athletic-26-35',
    'standing-front-neutral',
    'studio_white',
    'soft_studio',
    'queued',
    'jpg',
    '1024x1024'
  )
ON CONFLICT (id) DO NOTHING;

-- Sample credit transaction for Test User 2 (purchase)
INSERT INTO credit_transactions (
  user_id, transaction_type, amount, description, stripe_payment_id
)
VALUES 
  (
    '00000000-0000-0000-0000-000000000002',
    'purchase',
    50,
    'Credit package purchase - 50 credits for $35',
    'pi_test_1234567890'
  )
ON CONFLICT DO NOTHING;

-- Display seed data summary
SELECT 'Seed data inserted successfully' as message;
SELECT 'Users created: ' || COUNT(*) as summary FROM users WHERE email LIKE '%@oppic.io';
SELECT 'Uploads created: ' || COUNT(*) as summary FROM uploads;
SELECT 'Generations created: ' || COUNT(*) as summary FROM generations;
SELECT 'Transactions created: ' || COUNT(*) as summary FROM credit_transactions;
