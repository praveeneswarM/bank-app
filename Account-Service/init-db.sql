-- Create accounts table
CREATE TABLE IF NOT EXISTS accounts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL,
  account_no   VARCHAR(16) NOT NULL UNIQUE,
  ifsc_code    VARCHAR(11) DEFAULT 'NBNK0000001',
  type         VARCHAR(20) NOT NULL CHECK (type IN ('savings', 'current', 'fd')),
  balance      NUMERIC(15,2) DEFAULT 0.00 CHECK (balance >= 0),
  currency     CHAR(3) DEFAULT 'USD',
  status       VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'closed')),
  interest_rate NUMERIC(5,2),
  version      INTEGER DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_accounts_account_no ON accounts(account_no);
CREATE INDEX IF NOT EXISTS idx_accounts_status ON accounts(status);
CREATE INDEX IF NOT EXISTS idx_accounts_created_at ON accounts(created_at DESC);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updated_at
CREATE TRIGGER update_accounts_updated_at
    BEFORE UPDATE ON accounts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create function to prevent negative balance
CREATE OR REPLACE FUNCTION check_balance_non_negative()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.balance < 0 THEN
        RAISE EXCEPTION 'Balance cannot be negative';
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for balance check
CREATE TRIGGER check_accounts_balance
    BEFORE UPDATE OF balance ON accounts
    FOR EACH ROW
    WHEN (NEW.balance IS DISTINCT FROM OLD.balance)
    EXECUTE FUNCTION check_balance_non_negative();

-- Create view for account summaries
CREATE OR REPLACE VIEW account_summaries AS
SELECT 
    user_id,
    COUNT(*) as total_accounts,
    SUM(CASE WHEN status = 'active' THEN balance ELSE 0 END) as total_balance,
    SUM(CASE WHEN type = 'savings' AND status = 'active' THEN balance ELSE 0 END) as savings_balance,
    SUM(CASE WHEN type = 'current' AND status = 'active' THEN balance ELSE 0 END) as current_balance,
    SUM(CASE WHEN type = 'fd' AND status = 'active' THEN balance ELSE 0 END) as fd_balance
FROM accounts
GROUP BY user_id;