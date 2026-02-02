-- Verification script for oppic.io database schema
-- Run this after migrations to verify everything is set up correctly

-- Check all tables exist
SELECT 
  'Tables Check' as test_category,
  table_name,
  CASE 
    WHEN table_name IN ('users', 'uploads', 'ai_models', 'poses', 'generations', 'credit_transactions') 
    THEN '✅ EXISTS'
    ELSE '❌ MISSING'
  END as status
FROM information_schema.tables 
WHERE table_schema = 'public'
  AND table_name IN ('users', 'uploads', 'ai_models', 'poses', 'generations', 'credit_transactions')
ORDER BY table_name;

-- Verify Row Level Security is enabled
SELECT 
  'RLS Check' as test_category,
  tablename as table_name,
  CASE 
    WHEN rowsecurity = true THEN '✅ ENABLED'
    ELSE '❌ DISABLED'
  END as status
FROM pg_tables 
WHERE schemaname = 'public'
  AND tablename IN ('users', 'uploads', 'ai_models', 'poses', 'generations', 'credit_transactions')
ORDER BY tablename;

-- Check indexes exist
SELECT 
  'Indexes Check' as test_category,
  tablename as table_name,
  indexname,
  '✅ EXISTS' as status
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('users', 'uploads', 'ai_models', 'poses', 'generations', 'credit_transactions')
ORDER BY tablename, indexname;

-- Verify sample data for AI models
SELECT 
  'AI Models Data' as test_category,
  COUNT(*) as count,
  CASE 
    WHEN COUNT(*) = 8 THEN '✅ CORRECT (8 models)'
    ELSE '❌ INCORRECT (expected 8, got ' || COUNT(*) || ')'
  END as status
FROM ai_models;

-- Verify sample data for poses
SELECT 
  'Poses Data' as test_category,
  COUNT(*) as count,
  CASE 
    WHEN COUNT(*) = 6 THEN '✅ CORRECT (6 poses)'
    ELSE '❌ INCORRECT (expected 6, got ' || COUNT(*) || ')'
  END as status
FROM poses;

-- List all AI models
SELECT 
  'AI Models List' as test_category,
  id,
  name,
  gender,
  ethnicity,
  body_type,
  age_range,
  is_active
FROM ai_models
ORDER BY name;

-- List all poses
SELECT 
  'Poses List' as test_category,
  id,
  name,
  category,
  popularity_score,
  is_active
FROM poses
ORDER BY popularity_score DESC;

-- Check foreign key constraints
SELECT
  'Foreign Keys Check' as test_category,
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  '✅ EXISTS' as status
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND tc.table_name IN ('uploads', 'generations', 'credit_transactions')
ORDER BY tc.table_name, kcu.column_name;

-- Check triggers
SELECT
  'Triggers Check' as test_category,
  trigger_name,
  event_object_table as table_name,
  action_timing,
  event_manipulation,
  '✅ EXISTS' as status
FROM information_schema.triggers
WHERE trigger_schema = 'public'
  AND event_object_table IN ('users', 'generations', 'credit_transactions')
ORDER BY event_object_table, trigger_name;

-- Summary
SELECT 
  'Summary' as test_category,
  'Database schema verification complete' as message,
  '✅ Run all checks above to verify setup' as status;
