-- Create ai_models table with sample data for 8 models
-- This migration creates the AI model library with curated fashion models

CREATE TABLE ai_models (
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
CREATE INDEX idx_ai_models_gender ON ai_models(gender);
CREATE INDEX idx_ai_models_ethnicity ON ai_models(ethnicity);
CREATE INDEX idx_ai_models_body_type ON ai_models(body_type);
CREATE INDEX idx_ai_models_age_range ON ai_models(age_range);
CREATE INDEX idx_ai_models_is_active ON ai_models(is_active);

-- Enable Row Level Security (read-only for all authenticated users)
ALTER TABLE ai_models ENABLE ROW LEVEL SECURITY;

-- RLS Policy: All authenticated users can view active models
CREATE POLICY "Authenticated users can view active models"
  ON ai_models
  FOR SELECT
  USING (is_active = true);

-- Insert 8 curated AI models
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
);

-- Comment on table
COMMENT ON TABLE ai_models IS 'Curated AI model library with 8 diverse fashion models';
