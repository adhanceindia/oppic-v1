-- Create credit_transactions table
-- This migration creates the table for tracking credit purchases and usage

CREATE TABLE credit_transactions (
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
CREATE INDEX idx_credit_transactions_user_id ON credit_transactions(user_id);
CREATE INDEX idx_credit_transactions_type ON credit_transactions(transaction_type);
CREATE INDEX idx_credit_transactions_created_at ON credit_transactions(created_at DESC);
CREATE INDEX idx_credit_transactions_stripe_id ON credit_transactions(stripe_payment_id);
CREATE INDEX idx_credit_transactions_generation_id ON credit_transactions(generation_id);
CREATE INDEX idx_credit_transactions_user_created ON credit_transactions(user_id, created_at DESC);

-- Enable Row Level Security
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for credit_transactions table
-- Users can only view their own transactions
CREATE POLICY "Users can view own transactions"
  ON credit_transactions
  FOR SELECT
  USING (auth.uid() = user_id);

-- Only system can insert transactions (via service role)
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

-- Comment on table
COMMENT ON TABLE credit_transactions IS 'Credit purchase and usage transaction history with automatic balance updates';
