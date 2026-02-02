-- Create poses table with sample data (6 poses per model)
-- This migration creates pose presets for AI generation

CREATE TABLE poses (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(100),
  preview_image_url TEXT,
  is_active BOOLEAN DEFAULT true,
  popularity_score INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_category CHECK (category IN ('standing', 'sitting', 'motion', 'lifestyle')),
  CONSTRAINT valid_popularity CHECK (popularity_score >= 0)
);

-- Create indexes for filtering and sorting
CREATE INDEX idx_poses_category ON poses(category);
CREATE INDEX idx_poses_popularity ON poses(popularity_score DESC);
CREATE INDEX idx_poses_is_active ON poses(is_active);

-- Enable Row Level Security (read-only for all authenticated users)
ALTER TABLE poses ENABLE ROW LEVEL SECURITY;

-- RLS Policy: All authenticated users can view active poses
CREATE POLICY "Authenticated users can view active poses"
  ON poses
  FOR SELECT
  USING (is_active = true);

-- Insert 6 universal poses (applicable to all models)
INSERT INTO poses (id, name, description, category, preview_image_url, is_active, popularity_score) VALUES
(
  'standing-front-neutral',
  'Standing Front - Neutral',
  'Classic standing pose facing camera with neutral expression. Arms relaxed at sides. Perfect for showcasing full garment details.',
  'standing',
  '/poses/standing-front-neutral.jpg',
  true,
  100
),
(
  'standing-side-profile',
  'Standing Side - Profile',
  'Side profile standing pose showing garment silhouette. One hand on hip, confident posture. Ideal for highlighting garment fit and drape.',
  'standing',
  '/poses/standing-side-profile.jpg',
  true,
  85
),
(
  'standing-three-quarter',
  'Standing Three-Quarter Turn',
  'Three-quarter turn with slight shoulder rotation. Natural and approachable. Great for e-commerce product pages.',
  'standing',
  '/poses/standing-three-quarter.jpg',
  true,
  95
),
(
  'sitting-casual-chair',
  'Sitting Casual - Chair',
  'Relaxed sitting pose on chair or stool. Legs crossed, leaning slightly forward. Perfect for casual and lifestyle fashion.',
  'sitting',
  '/poses/sitting-casual-chair.jpg',
  true,
  70
),
(
  'motion-walking-dynamic',
  'Motion - Walking Dynamic',
  'Dynamic walking pose with natural movement. Hair and garment in motion. Ideal for activewear and contemporary fashion.',
  'motion',
  '/poses/motion-walking-dynamic.jpg',
  true,
  80
),
(
  'lifestyle-outdoor-natural',
  'Lifestyle - Outdoor Natural',
  'Natural outdoor lifestyle pose. Relaxed and candid appearance. Perfect for lifestyle brands and seasonal collections.',
  'lifestyle',
  '/poses/lifestyle-outdoor-natural.jpg',
  true,
  75
);

-- Comment on table
COMMENT ON TABLE poses IS 'Pose presets for AI-generated fashion photography';
