import AuditModel from '../models/audit.model.js';
import { generateCSV } from '../utils/csvGenerator.js';
import logger from '../config/logger.js';

class ReportService {
  async generateTransactionReport(month) {
    try {
      const transactions = await AuditModel.getTransactionReport(month);
      
      const csv = generateCSV(transactions, [
        'id',
        'event_type',
        'actor_id',
        'actor_type',
        'target_id',
        'target_type',
        'payload',
        'ip_address',
        'created_at'
      ]);
      
      return {
        data: transactions,
        csv,
        filename: `transactions_${month}.csv`
      };
    } catch (error) {
      logger.error('Failed to generate transaction report', { error: error.message, month });
      throw error;
    }
  }

  async generateLoginReport(failed = false) {
    try {
      const logins = await AuditModel.getLoginReport(failed);
      
      const csv = generateCSV(logins, [
        'id',
        'event_type',
        'actor_id',
        'payload',
        'ip_address',
        'created_at'
      ]);
      
      return {
        data: logins,
        csv,
        filename: `${failed ? 'failed' : 'successful'}_logins.csv`
      };
    } catch (error) {
      logger.error('Failed to generate login report', { error: error.message, failed });
      throw error;
    }
  }
}

export default new ReportService();