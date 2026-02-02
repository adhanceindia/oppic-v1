-- Create generations table with status tracking
-- This migration creates the table for AI generation jobs and results

CREATE TABLE generations (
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
CREATE INDEX idx_generations_user_id ON generations(user_id);
CREATE INDEX idx_generations_upload_id ON generations(upload_id);
CREATE INDEX idx_generations_status ON generations(status);
CREATE INDEX idx_generations_created_at ON generations(created_at DESC);
CREATE INDEX idx_generations_batch_id ON generations(batch_id);
CREATE INDEX idx_generations_parent_id ON generations(parent_generation_id);
CREATE INDEX idx_generations_model_id ON generations(model_id);
CREATE INDEX idx_generations_user_status ON generations(user_id, status);

-- Enable Row Level Security
ALTER TABLE generations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for generations table
-- Users can only view their own generations
CREATE POLICY "Users can view own generations"
  ON generations
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own generations
CREATE POLICY "Users can insert own generations"
  ON generations
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own generations (for regeneration tracking)
CREATE POLICY "Users can update own generations"
  ON generations
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own generations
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
CREATE TRIGGER set_generation_started_at_trigger
  BEFORE UPDATE ON generations
  FOR EACH ROW
  EXECUTE FUNCTION set_generation_started_at();

CREATE TRIGGER set_generation_completed_at_trigger
  BEFORE UPDATE ON generations
  FOR EACH ROW
  EXECUTE FUNCTION set_generation_completed_at();

-- Comment on table
COMMENT ON TABLE generations IS 'AI generation jobs with status tracking and results';
