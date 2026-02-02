-- Create uploads table with foreign key to users
-- This migration creates the table for storing product image upload metadata

CREATE TABLE uploads (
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
CREATE INDEX idx_uploads_user_id ON uploads(user_id);
CREATE INDEX idx_uploads_created_at ON uploads(created_at DESC);
CREATE INDEX idx_uploads_category ON uploads(category);
CREATE INDEX idx_uploads_product_name ON uploads(product_name);

-- Enable Row Level Security
ALTER TABLE uploads ENABLE ROW LEVEL SECURITY;

-- RLS Policies for uploads table
-- Users can only view their own uploads
CREATE POLICY "Users can view own uploads"
  ON uploads
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own uploads
CREATE POLICY "Users can insert own uploads"
  ON uploads
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own uploads (e.g., product name, category)
CREATE POLICY "Users can update own uploads"
  ON uploads
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own uploads
CREATE POLICY "Users can delete own uploads"
  ON uploads
  FOR DELETE
  USING (auth.uid() = user_id);

-- Comment on table
COMMENT ON TABLE uploads IS 'Product image uploads with metadata and validation';
