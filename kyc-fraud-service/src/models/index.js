import { query, getClient } from '../config/database.js';
import logger from '../config/logger.js';

export const initializeDatabase = async () => {
  try {
    // Create KYC table
    await query(`
      CREATE TABLE IF NOT EXISTS kyc_processes (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL,
        document_type VARCHAR(50) NOT NULL,
        country CHAR(2) NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        documents JSONB DEFAULT '[]',
        reviewed_by UUID,
        reviewed_at TIMESTAMP,
        remarks TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create KYC documents table
    await query(`
      CREATE TABLE IF NOT EXISTS kyc_documents (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        kyc_id UUID REFERENCES kyc_processes(id) ON DELETE CASCADE,
        user_id UUID NOT NULL,
        filename VARCHAR(255) NOT NULL,
        file_path VARCHAR(500) NOT NULL,
        file_size INTEGER NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        document_side VARCHAR(20),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create fraud alerts table
    await query(`
      CREATE TABLE IF NOT EXISTS fraud_alerts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL,
        transaction_id UUID,
        rule_id VARCHAR(50) NOT NULL,
        severity VARCHAR(20) NOT NULL,
        amount DECIMAL(20,2),
        currency VARCHAR(3),
        metadata JSONB,
        status VARCHAR(20) DEFAULT 'open',
        resolved_by UUID,
        resolved_at TIMESTAMP,
        resolution VARCHAR(50),
        resolution_notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes
    await query('CREATE INDEX IF NOT EXISTS idx_kyc_user_id ON kyc_processes(user_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_kyc_status ON kyc_processes(status)');
    await query('CREATE INDEX IF NOT EXISTS idx_fraud_user_id ON fraud_alerts(user_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_fraud_status ON fraud_alerts(status)');
    await query('CREATE INDEX IF NOT EXISTS idx_fraud_created ON fraud_alerts(created_at)');

    logger.info('Database initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize database', { error: error.message });
    throw error;
  }
};