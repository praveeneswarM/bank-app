-- 001_initial_schema.sql
-- Card Service Initial Schema Migration
-- Creates all necessary tables, enums, indexes, and functions for the card service

-- =====================================================
-- EXTENSIONS
-- =====================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- ENUM TYPES
-- =====================================================

-- Card type enumeration
CREATE TYPE card_type AS ENUM ('debit', 'credit');

-- Card status enumeration
CREATE TYPE card_status AS ENUM ('active', 'frozen', 'closed', 'expired');

-- Transaction status enumeration
CREATE TYPE transaction_status AS ENUM ('pending', 'approved', 'declined', 'reversed', 'refunded');

-- Transaction type enumeration
CREATE TYPE transaction_type AS ENUM ('purchase', 'atm_withdrawal', 'refund', 'reversal');

-- =====================================================
-- CARDS TABLE
-- =====================================================

-- Main cards table storing all virtual card information
CREATE TABLE IF NOT EXISTS cards (
    -- Primary identifiers
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    account_id UUID NOT NULL,
    
    -- Card details
    encrypted_pan TEXT NOT NULL,
    last_four VARCHAR(4) NOT NULL,
    type card_type NOT NULL,
    status card_status NOT NULL DEFAULT 'active',
    expiry_date VARCHAR(5) NOT NULL, -- Format: MM/YY
    
    -- Limits and spending
    daily_limit DECIMAL(10, 2) NOT NULL,
    monthly_limit DECIMAL(10, 2) NOT NULL,
    daily_spent DECIMAL(10, 2) NOT NULL DEFAULT 0,
    monthly_spent DECIMAL(10, 2) NOT NULL DEFAULT 0,
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::jsonb,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT check_last_four_format CHECK (last_four ~ '^[0-9]{4}$'),
    CONSTRAINT check_expiry_format CHECK (expiry_date ~ '^(0[1-9]|1[0-2])/[0-9]{2}$'),
    CONSTRAINT check_limits_positive CHECK (daily_limit > 0 AND monthly_limit > 0),
    CONSTRAINT check_spent_non_negative CHECK (daily_spent >= 0 AND monthly_spent >= 0)
);

-- Create indexes for cards table
CREATE INDEX idx_cards_user_id ON cards(user_id);
CREATE INDEX idx_cards_account_id ON cards(account_id);
CREATE INDEX idx_cards_status ON cards(status);
CREATE INDEX idx_cards_type ON cards(type);
CREATE INDEX idx_cards_expiry ON cards(expiry_date);
CREATE INDEX idx_cards_created_at ON cards(created_at);
CREATE INDEX idx_cards_updated_at ON cards(updated_at);

-- Composite indexes for common queries
CREATE INDEX idx_cards_user_status ON cards(user_id, status);
CREATE INDEX idx_cards_account_status ON cards(account_id, status);

-- =====================================================
-- TRANSACTIONS TABLE
-- =====================================================

-- Card transactions table for tracking all authorizations
CREATE TABLE IF NOT EXISTS transactions (
    -- Primary identifiers
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    card_id UUID NOT NULL,
    
    -- Transaction details
    amount DECIMAL(10, 2) NOT NULL,
    merchant VARCHAR(255) NOT NULL,
    merchant_category VARCHAR(10) NOT NULL,
    merchant_city VARCHAR(100),
    merchant_country VARCHAR(2),
    transaction_type transaction_type NOT NULL DEFAULT 'purchase',
    
    -- Status
    status transaction_status NOT NULL DEFAULT 'pending',
    decline_reason VARCHAR(100),
    
    -- Authorization codes
    authorization_code VARCHAR(50),
    retrieval_reference_number VARCHAR(50),
    
    -- Additional data
    metadata JSONB DEFAULT '{}'::jsonb,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    settled_at TIMESTAMP WITH TIME ZONE,
    
    -- Constraints
    CONSTRAINT check_amount_positive CHECK (amount > 0),
    CONSTRAINT fk_transactions_card FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- Create indexes for transactions table
CREATE INDEX idx_transactions_card_id ON transactions(card_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_merchant ON transactions(merchant);
CREATE INDEX idx_transactions_merchant_category ON transactions(merchant_category);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
CREATE INDEX idx_transactions_settled_at ON transactions(settled_at);

-- Composite indexes for common queries
CREATE INDEX idx_transactions_card_created ON transactions(card_id, created_at DESC);
CREATE INDEX idx_transactions_card_status ON transactions(card_id, status);
CREATE INDEX idx_transactions_date_range ON transactions(card_id, created_at);

-- =====================================================
-- SPENDING LIMITS HISTORY TABLE
-- =====================================================

-- Track changes to card spending limits for audit purposes
CREATE TABLE IF NOT EXISTS spending_limit_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    card_id UUID NOT NULL,
    
    -- Old and new limits
    previous_daily_limit DECIMAL(10, 2),
    new_daily_limit DECIMAL(10, 2),
    previous_monthly_limit DECIMAL(10, 2),
    new_monthly_limit DECIMAL(10, 2),
    
    -- Who made the change
    changed_by UUID,
    reason VARCHAR(255),
    
    -- Timestamp
    changed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    -- Foreign key
    CONSTRAINT fk_limit_history_card FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- Create indexes for history table
CREATE INDEX idx_limit_history_card_id ON spending_limit_history(card_id);
CREATE INDEX idx_limit_history_changed_at ON spending_limit_history(changed_at);

-- =====================================================
-- CARD STATUS HISTORY TABLE
-- =====================================================

-- Track changes to card status for audit purposes
CREATE TABLE IF NOT EXISTS card_status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    card_id UUID NOT NULL,
    
    -- Old and new status
    previous_status card_status,
    new_status card_status NOT NULL,
    
    -- Who made the change
    changed_by UUID,
    reason VARCHAR(255),
    
    -- Timestamp
    changed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    -- Foreign key
    CONSTRAINT fk_status_history_card FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- Create indexes for status history
CREATE INDEX idx_status_history_card_id ON card_status_history(card_id);
CREATE INDEX idx_status_history_changed_at ON card_status_history(changed_at);

-- =====================================================
-- FUNCTIONS AND TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for cards table to auto-update updated_at
CREATE TRIGGER update_cards_updated_at
    BEFORE UPDATE ON cards
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Function to log spending limit changes
CREATE OR REPLACE FUNCTION log_spending_limit_changes()
RETURNS TRIGGER AS $$
BEGIN
    IF (OLD.daily_limit IS DISTINCT FROM NEW.daily_limit) OR 
       (OLD.monthly_limit IS DISTINCT FROM NEW.monthly_limit) THEN
        
        INSERT INTO spending_limit_history (
            card_id,
            previous_daily_limit,
            new_daily_limit,
            previous_monthly_limit,
            new_monthly_limit,
            changed_at
        ) VALUES (
            NEW.id,
            OLD.daily_limit,
            NEW.daily_limit,
            OLD.monthly_limit,
            NEW.monthly_limit,
            NOW()
        );
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to log limit changes
CREATE TRIGGER log_card_limit_changes
    AFTER UPDATE ON cards
    FOR EACH ROW
    EXECUTE FUNCTION log_spending_limit_changes();

-- Function to log card status changes
CREATE OR REPLACE FUNCTION log_card_status_changes()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO card_status_history (
            card_id,
            previous_status,
            new_status,
            changed_at
        ) VALUES (
            NEW.id,
            OLD.status,
            NEW.status,
            NOW()
        );
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to log status changes
CREATE TRIGGER log_card_status_changes
    AFTER UPDATE ON cards
    FOR EACH ROW
    EXECUTE FUNCTION log_card_status_changes();

-- Function to reset daily spent amounts
CREATE OR REPLACE FUNCTION reset_daily_spent()
RETURNS void AS $$
BEGIN
    UPDATE cards 
    SET daily_spent = 0 
    WHERE daily_spent > 0;
    
    RAISE NOTICE 'Reset daily spent for % cards', (SELECT COUNT(*) FROM cards WHERE daily_spent > 0);
END;
$$ LANGUAGE plpgsql;

-- Function to reset monthly spent amounts
CREATE OR REPLACE FUNCTION reset_monthly_spent()
RETURNS void AS $$
BEGIN
    UPDATE cards 
    SET monthly_spent = 0 
    WHERE monthly_spent > 0;
    
    RAISE NOTICE 'Reset monthly spent for % cards', (SELECT COUNT(*) FROM cards WHERE monthly_spent > 0);
END;
$$ LANGUAGE plpgsql;

-- Function to get card summary with recent transactions
CREATE OR REPLACE FUNCTION get_card_summary(p_card_id UUID)
RETURNS TABLE (
    card_id UUID,
    masked_pan TEXT,
    status card_status,
    available_daily_limit DECIMAL,
    available_monthly_limit DECIMAL,
    recent_transactions JSON
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.id,
        '************' || c.last_four,
        c.status,
        c.daily_limit - c.daily_spent,
        c.monthly_limit - c.monthly_spent,
        COALESCE((
            SELECT json_agg(
                json_build_object(
                    'id', t.id,
                    'amount', t.amount,
                    'merchant', t.merchant,
                    'status', t.status,
                    'created_at', t.created_at
                )
                ORDER BY t.created_at DESC
                LIMIT 10
            )
            FROM transactions t
            WHERE t.card_id = c.id
        ), '[]'::json)
    FROM cards c
    WHERE c.id = p_card_id;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE cards IS 'Stores virtual card information with encrypted PAN';
COMMENT ON COLUMN cards.encrypted_pan IS 'AES-256-GCM encrypted PAN, never returned in API responses';
COMMENT ON COLUMN cards.last_four IS 'Last 4 digits of PAN for display purposes';
COMMENT ON COLUMN cards.daily_spent IS 'Running total spent today, reset by cron job';
COMMENT ON COLUMN cards.monthly_spent IS 'Running total spent this month, reset by cron job';

COMMENT ON TABLE transactions IS 'Records all card transaction attempts and results';
COMMENT ON COLUMN transactions.decline_reason IS 'Reason code for declined transactions';
COMMENT ON COLUMN transactions.authorization_code IS 'Authorization code from successful transactions';

COMMENT ON TABLE spending_limit_history IS 'Audit log for spending limit changes';
COMMENT ON TABLE card_status_history IS 'Audit log for card status changes';

-- =====================================================
-- INITIAL DATA (Optional - for development only)
-- =====================================================

-- Uncomment below for development environment only
/*
-- Insert a test user (if users table exists)
-- INSERT INTO users (id, email) VALUES ('123e4567-e89b-12d3-a456-426614174000', 'test@example.com');

-- Insert a test account (if accounts table exists)
-- INSERT INTO accounts (id, user_id, balance) VALUES ('223e4567-e89b-12d3-a456-426614174001', '123e4567-e89b-12d3-a456-426614174000', 10000.00);
*/