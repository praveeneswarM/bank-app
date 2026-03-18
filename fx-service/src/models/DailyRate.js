import { query } from '../config/database.js';
import logger from '../config/logger.js';

class DailyRate {
  static async createTable() {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS daily_rates (
        id SERIAL PRIMARY KEY,
        base_currency VARCHAR(3) NOT NULL,
        target_currency VARCHAR(3) NOT NULL,
        rate DECIMAL(20, 8) NOT NULL,
        date DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(base_currency, target_currency, date)
      );
      
      CREATE INDEX IF NOT EXISTS idx_daily_rates_date ON daily_rates(date);
      CREATE INDEX IF NOT EXISTS idx_daily_rates_currency_pair ON daily_rates(base_currency, target_currency);
    `;
    
    try {
      await query(createTableQuery);
      logger.info('Daily rates table initialized');
    } catch (error) {
      logger.error('Failed to create daily rates table', { error: error.message });
      throw error;
    }
  }

  static async upsert(baseCurrency, rates) {
    const today = new Date().toISOString().split('T')[0];
    const values = [];
    const placeholders = [];
    
    let index = 1;
    for (const [currency, rate] of Object.entries(rates)) {
      if (currency !== baseCurrency) {
        placeholders.push(`($${index}, $${index + 1}, $${index + 2}, $${index + 3})`);
        values.push(baseCurrency, currency, rate, today);
        index += 4;
      }
    }
    
    const upsertQuery = `
      INSERT INTO daily_rates (base_currency, target_currency, rate, date)
      VALUES ${placeholders.join(', ')}
      ON CONFLICT (base_currency, target_currency, date)
      DO UPDATE SET rate = EXCLUDED.rate
    `;
    
    if (values.length > 0) {
      await query(upsertQuery, values);
      logger.info('Daily rates persisted', { baseCurrency, date: today, count: values.length / 4 });
    }
  }

  static async getHistorical(baseCurrency, targetCurrency, days) {
    const queryText = `
      SELECT date, rate
      FROM daily_rates
      WHERE base_currency = $1 
        AND target_currency = $2
        AND date >= CURRENT_DATE - $3::integer
      ORDER BY date ASC
    `;
    
    const result = await query(queryText, [baseCurrency, targetCurrency, days]);
    return result.rows;
  }
}

export default DailyRate;