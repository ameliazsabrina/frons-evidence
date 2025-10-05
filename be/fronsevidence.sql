-- User credit balances
CREATE TABLE credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  
  balance DECIMAL(12, 4) DEFAULT 0,
  total_purchased DECIMAL(12, 4) DEFAULT 0,
  total_consumed DECIMAL(12, 4) DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Credit transactions
CREATE TABLE credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  
  transaction_type TEXT CHECK (transaction_type IN ('purchase', 'consumption', 'refund', 'bonus')),
  amount DECIMAL(12, 4) NOT NULL,
  
  payment_method TEXT CHECK (payment_method IN ('IDR', 'FRONS', 'USDC')),
  payment_amount DECIMAL(12, 2),
  payment_currency TEXT,
  fee_charged DECIMAL(12, 4),
  payment_reference TEXT,
  
  usage_reference UUID,
  
  tx_hash TEXT,
  
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_credit_tx_user ON credit_transactions(user_id);
CREATE INDEX idx_credit_tx_type ON credit_transactions(transaction_type);
CREATE INDEX idx_credit_tx_created ON credit_transactions(created_at);

-- Token balances
CREATE TABLE token_balances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  
  frons_balance DECIMAL(18, 8) DEFAULT 0,
  usdc_balance DECIMAL(12, 2) DEFAULT 0,
  
  frons_staked DECIMAL(18, 8) DEFAULT 0,
  staking_rewards DECIMAL(18, 8) DEFAULT 0,
  
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_token_balances_user ON token_balances(user_id);

-- AI usage
CREATE TABLE ai_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  
  query TEXT NOT NULL,
  query_type TEXT,
  
  response TEXT,
  response_length INTEGER,
  
  tokens_used INTEGER NOT NULL,
  credits_deducted DECIMAL(8, 4) NOT NULL,
  
  citations JSONB,
  manuscripts_cited INTEGER[],
  
  processing_time_ms INTEGER,
  
  user_rating INTEGER CHECK (user_rating BETWEEN 1 AND 5),
  user_feedback TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_ai_usage_user ON ai_usage(user_id);
CREATE INDEX idx_ai_usage_created ON ai_usage(created_at);
CREATE INDEX idx_ai_usage_manuscripts ON ai_usage USING GIN(manuscripts_cited);
