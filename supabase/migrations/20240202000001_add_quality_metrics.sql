-- Migration: Add Quality Metrics Tracking
-- Description: Adds columns to track quality gate metrics for beta launch verification
-- Date: 2024-02-02

-- Add delta_e (color accuracy) tracking to generations table
ALTER TABLE generations 
ADD COLUMN IF NOT EXISTS delta_e DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS color_accuracy_acceptable BOOLEAN GENERATED ALWAYS AS (delta_e < 10) STORED;

-- Add quality rating columns for manual QA assessment
ALTER TABLE generations
ADD COLUMN IF NOT EXISTS quality_rating INTEGER CHECK (quality_rating >= 0 AND quality_rating <= 5),
ADD COLUMN IF NOT EXISTS quality_notes TEXT,
ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES users(id);

-- Add comments for documentation
COMMENT ON COLUMN generations.delta_e IS 'Color difference (Delta E CIE76) between source and generated image. Target: <10 for acceptable color accuracy';
COMMENT ON COLUMN generations.color_accuracy_acceptable IS 'Computed column: true if delta_e < 10';
COMMENT ON COLUMN generations.quality_rating IS 'Manual quality assessment rating: 0=unacceptable, 1-5=acceptable (1=poor, 5=excellent)';
COMMENT ON COLUMN generations.quality_notes IS 'Notes from quality review (e.g., anatomical issues, color problems, etc.)';
COMMENT ON COLUMN generations.reviewed_at IS 'Timestamp when quality review was conducted';
COMMENT ON COLUMN generations.reviewed_by IS 'User ID of reviewer who assessed quality';

-- Create index for quality metrics queries
CREATE INDEX IF NOT EXISTS idx_generations_delta_e ON generations(delta_e) WHERE delta_e IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_generations_quality_rating ON generations(quality_rating) WHERE quality_rating IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_generations_color_accuracy ON generations(color_accuracy_acceptable) WHERE color_accuracy_acceptable IS NOT NULL;

-- Create view for quality metrics summary
CREATE OR REPLACE VIEW quality_metrics_summary AS
SELECT
  -- Color Accuracy Metrics
  COUNT(*) FILTER (WHERE delta_e IS NOT NULL) as total_with_delta_e,
  COUNT(*) FILTER (WHERE color_accuracy_acceptable = true) as color_accurate_count,
  ROUND((COUNT(*) FILTER (WHERE color_accuracy_acceptable = true)::numeric / 
         NULLIF(COUNT(*) FILTER (WHERE delta_e IS NOT NULL), 0)::numeric * 100), 2) as color_accuracy_percentage,
  ROUND(AVG(delta_e), 2) as avg_delta_e,
  ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY delta_e), 2) as median_delta_e,
  ROUND(PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY delta_e), 2) as p95_delta_e,
  
  -- Quality Rating Metrics
  COUNT(*) FILTER (WHERE quality_rating IS NOT NULL) as total_reviewed,
  COUNT(*) FILTER (WHERE quality_rating >= 1) as acceptable_quality_count,
  ROUND((COUNT(*) FILTER (WHERE quality_rating >= 1)::numeric / 
         NULLIF(COUNT(*) FILTER (WHERE quality_rating IS NOT NULL), 0)::numeric * 100), 2) as quality_acceptance_percentage,
  ROUND(AVG(quality_rating), 2) as avg_quality_rating,
  
  -- Regeneration Rate Metrics
  COUNT(DISTINCT CASE WHEN parent_generation_id IS NULL THEN id END) as original_generations,
  COUNT(DISTINCT parent_generation_id) as regenerated_originals,
  ROUND((COUNT(DISTINCT parent_generation_id)::numeric / 
         NULLIF(COUNT(DISTINCT CASE WHEN parent_generation_id IS NULL THEN id END), 0)::numeric * 100), 2) as regeneration_rate,
  
  -- Processing Time Metrics
  COUNT(*) FILTER (WHERE processing_time_seconds IS NOT NULL) as total_with_processing_time,
  ROUND(AVG(processing_time_seconds), 2) as avg_processing_seconds,
  ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY processing_time_seconds), 2) as p50_processing_seconds,
  ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY processing_time_seconds), 2) as p75_processing_seconds,
  ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY processing_time_seconds), 2) as p90_processing_seconds,
  ROUND(PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY processing_time_seconds), 2) as p95_processing_seconds,
  
  -- Success Rate Metrics
  COUNT(*) as total_attempts,
  COUNT(*) FILTER (WHERE status = 'completed') as successful_generations,
  COUNT(*) FILTER (WHERE status = 'failed') as failed_generations,
  ROUND((COUNT(*) FILTER (WHERE status = 'completed')::numeric / 
         NULLIF(COUNT(*), 0)::numeric * 100), 2) as success_rate
FROM generations
WHERE status IN ('completed', 'failed');

-- Grant access to authenticated users to view quality metrics
GRANT SELECT ON quality_metrics_summary TO authenticated;

-- Create function to get quality metrics for a specific time range
CREATE OR REPLACE FUNCTION get_quality_metrics(
  p_start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW() - INTERVAL '7 days',
  p_end_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS TABLE (
  metric_name TEXT,
  metric_value NUMERIC,
  target_value NUMERIC,
  meets_target BOOLEAN,
  unit TEXT
) AS $$
BEGIN
  RETURN QUERY
  WITH metrics AS (
    SELECT
      COUNT(*) FILTER (WHERE delta_e IS NOT NULL) as total_with_delta_e,
      COUNT(*) FILTER (WHERE color_accuracy_acceptable = true) as color_accurate,
      COUNT(DISTINCT CASE WHEN parent_generation_id IS NULL THEN id END) as originals,
      COUNT(DISTINCT parent_generation_id) as regenerated,
      PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY processing_time_seconds) as p90_time,
      COUNT(*) FILTER (WHERE status = 'completed') as completed,
      COUNT(*) FILTER (WHERE status IN ('completed', 'failed')) as total
    FROM generations
    WHERE created_at BETWEEN p_start_date AND p_end_date
  )
  SELECT 'Color Accuracy'::TEXT, 
         ROUND((color_accurate::numeric / NULLIF(total_with_delta_e, 0)::numeric * 100), 2),
         85.0,
         (color_accurate::numeric / NULLIF(total_with_delta_e, 0)::numeric * 100) >= 85,
         'percentage'::TEXT
  FROM metrics
  UNION ALL
  SELECT 'Regeneration Rate'::TEXT,
         ROUND((regenerated::numeric / NULLIF(originals, 0)::numeric * 100), 2),
         35.0,
         (regenerated::numeric / NULLIF(originals, 0)::numeric * 100) < 35,
         'percentage'::TEXT
  FROM metrics
  UNION ALL
  SELECT 'Processing Time P90'::TEXT,
         ROUND(p90_time, 2),
         180.0,
         p90_time < 180,
         'seconds'::TEXT
  FROM metrics
  UNION ALL
  SELECT 'Success Rate'::TEXT,
         ROUND((completed::numeric / NULLIF(total, 0)::numeric * 100), 2),
         95.0,
         (completed::numeric / NULLIF(total, 0)::numeric * 100) >= 95,
         'percentage'::TEXT
  FROM metrics;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_quality_metrics TO authenticated;

-- Create function to record quality review
CREATE OR REPLACE FUNCTION record_quality_review(
  p_generation_id UUID,
  p_rating INTEGER,
  p_notes TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  v_user_id UUID;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  -- Validate rating
  IF p_rating < 0 OR p_rating > 5 THEN
    RAISE EXCEPTION 'Quality rating must be between 0 and 5';
  END IF;
  
  -- Update generation with quality review
  UPDATE generations
  SET 
    quality_rating = p_rating,
    quality_notes = p_notes,
    reviewed_at = NOW(),
    reviewed_by = v_user_id
  WHERE id = p_generation_id
    AND user_id = v_user_id; -- Ensure user owns the generation
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION record_quality_review TO authenticated;

-- Add RLS policy for quality review columns
-- Users can only update quality reviews for their own generations
CREATE POLICY "Users can review their own generations"
  ON generations
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create materialized view for daily quality metrics (for performance)
CREATE MATERIALIZED VIEW IF NOT EXISTS daily_quality_metrics AS
SELECT
  DATE(created_at) as metric_date,
  COUNT(*) as total_generations,
  
  -- Color Accuracy
  COUNT(*) FILTER (WHERE delta_e IS NOT NULL) as generations_with_delta_e,
  COUNT(*) FILTER (WHERE color_accuracy_acceptable = true) as color_accurate_count,
  ROUND((COUNT(*) FILTER (WHERE color_accuracy_acceptable = true)::numeric / 
         NULLIF(COUNT(*) FILTER (WHERE delta_e IS NOT NULL), 0)::numeric * 100), 2) as color_accuracy_pct,
  ROUND(AVG(delta_e), 2) as avg_delta_e,
  
  -- Regeneration Rate
  COUNT(DISTINCT CASE WHEN parent_generation_id IS NULL THEN id END) as original_count,
  COUNT(DISTINCT parent_generation_id) as regenerated_count,
  ROUND((COUNT(DISTINCT parent_generation_id)::numeric / 
         NULLIF(COUNT(DISTINCT CASE WHEN parent_generation_id IS NULL THEN id END), 0)::numeric * 100), 2) as regeneration_rate,
  
  -- Processing Time
  ROUND(AVG(processing_time_seconds), 2) as avg_processing_time,
  ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY processing_time_seconds), 2) as p90_processing_time,
  
  -- Success Rate
  COUNT(*) FILTER (WHERE status = 'completed') as completed_count,
  COUNT(*) FILTER (WHERE status = 'failed') as failed_count,
  ROUND((COUNT(*) FILTER (WHERE status = 'completed')::numeric / 
         NULLIF(COUNT(*), 0)::numeric * 100), 2) as success_rate
FROM generations
WHERE status IN ('completed', 'failed')
GROUP BY DATE(created_at)
ORDER BY metric_date DESC;

-- Create index on materialized view
CREATE UNIQUE INDEX IF NOT EXISTS idx_daily_quality_metrics_date ON daily_quality_metrics(metric_date);

-- Grant access to authenticated users
GRANT SELECT ON daily_quality_metrics TO authenticated;

-- Create function to refresh daily metrics (call this daily via cron)
CREATE OR REPLACE FUNCTION refresh_daily_quality_metrics()
RETURNS VOID AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY daily_quality_metrics;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add helpful comments
COMMENT ON VIEW quality_metrics_summary IS 'Real-time summary of all quality gate metrics';
COMMENT ON FUNCTION get_quality_metrics IS 'Get quality metrics for a specific time range with target comparison';
COMMENT ON FUNCTION record_quality_review IS 'Record a quality review for a generation (rating 0-5, notes optional)';
COMMENT ON MATERIALIZED VIEW daily_quality_metrics IS 'Daily aggregated quality metrics for performance (refresh daily)';
COMMENT ON FUNCTION refresh_daily_quality_metrics IS 'Refresh the daily quality metrics materialized view';
