-- Create user_credentials table for storing encrypted sensitive data
-- Requirement 12.2: Encrypt sensitive data at rest using AES-256

CREATE TABLE IF NOT EXISTS user_credentials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  credential_type VARCHAR(100) NOT NULL,
  encrypted_value TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure one credential per type per user
  UNIQUE(user_id, credential_type)
);

-- Create indexes for efficient lookups
CREATE INDEX idx_user_credentials_user_id ON user_credentials(user_id);
CREATE INDEX idx_user_credentials_type ON user_credentials(credential_type);

-- Enable Row Level Security
ALTER TABLE user_credentials ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only access their own credentials
CREATE POLICY "Users can view their own credentials"
  ON user_credentials
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own credentials"
  ON user_credentials
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own credentials"
  ON user_credentials
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own credentials"
  ON user_credentials
  FOR DELETE
  USING (auth.uid() = user_id);

-- Add comment to table
COMMENT ON TABLE user_credentials IS 'Stores encrypted sensitive credentials like Shopify tokens and API keys';
COMMENT ON COLUMN user_credentials.encrypted_value IS 'AES-256-GCM encrypted value in format: iv:authTag:ciphertext';
COMMENT ON COLUMN user_credentials.credential_type IS 'Type of credential: shopify_token, api_key_stripe, api_key_openai, etc.';
