-- Create transactions table (append-only ledger)
CREATE TABLE IF NOT EXISTS transactions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_no    VARCHAR(25) NOT NULL UNIQUE,
    from_account_id UUID,
    to_account_id   UUID,
    amount          NUMERIC(15,2) NOT NULL,
    currency        CHAR(3) DEFAULT 'USD',
    type            VARCHAR(30) NOT NULL,
    status          VARCHAR(20) DEFAULT 'completed',
    description     VARCHAR(255),
    metadata        JSONB,
    idempotency_key VARCHAR(100) UNIQUE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_transactions_from_account ON transactions(from_account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_to_account ON transactions(to_account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_reference ON transactions(reference_no);
CREATE INDEX IF NOT EXISTS idx_transactions_idempotency ON transactions(idempotency_key);

-- Create composite index for date range queries
CREATE INDEX IF NOT EXISTS idx_transactions_account_date ON transactions(from_account_id, created_at) WHERE from_account_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_transactions_to_account_date ON transactions(to_account_id, created_at) WHERE to_account_id IS NOT NULL;