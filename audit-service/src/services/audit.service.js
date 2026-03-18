import AuditModel from '../models/audit.model.js';
import logger from '../config/logger.js';

class AuditService {
  async createAuditEntry(data) {
    try {
      const entry = await AuditModel.create(data);
      logger.info('Audit entry created', { entryId: entry.id });
      return entry;
    } catch (error) {
      logger.error('Failed to create audit entry', { error: error.message });
      throw error;
    }
  }

  async getAuditLogs(filters, pagination) {
    try {
      const result = await AuditModel.findAll(filters, pagination);
      return result;
    } catch (error) {
      logger.error('Failed to fetch audit logs', { error: error.message });
      throw error;
    }
  }

  async getAuditEntryById(id) {
    try {
      const entry = await AuditModel.findById(id);
      if (!entry) {
        const error = new Error('Audit entry not found');
        error.status = 404;
        error.code = 'NOT_FOUND';
        throw error;
      }
      return entry;
    } catch (error) {
      logger.error('Failed to fetch audit entry', { error: error.message, id });
      throw error;
    }
  }
}

export default new AuditService();