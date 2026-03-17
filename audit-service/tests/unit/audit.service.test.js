import { jest } from '@jest/globals';
import AuditService from '../../src/services/audit.service.js';
import AuditModel from '../../src/models/audit.model.js';

jest.mock('../../src/models/audit.model.js');

describe('AuditService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createAuditEntry', () => {
    it('should create audit entry successfully', async () => {
      const mockEntry = {
        id: '123',
        event_type: 'user.login',
        actor_id: '456'
      };

      AuditModel.create.mockResolvedValue(mockEntry);

      const result = await AuditService.createAuditEntry({
        event_type: 'user.login',
        actor_id: '456'
      });

      expect(result).toEqual(mockEntry);
      expect(AuditModel.create).toHaveBeenCalledTimes(1);
    });

    it('should throw error when creation fails', async () => {
      const error = new Error('Database error');
      AuditModel.create.mockRejectedValue(error);

      await expect(AuditService.createAuditEntry({}))
        .rejects.toThrow('Database error');
    });
  });

  describe('getAuditEntryById', () => {
    it('should return audit entry when found', async () => {
      const mockEntry = { id: '123', event_type: 'user.login' };
      AuditModel.findById.mockResolvedValue(mockEntry);

      const result = await AuditService.getAuditEntryById('123');
      expect(result).toEqual(mockEntry);
    });

    it('should throw 404 when entry not found', async () => {
      AuditModel.findById.mockResolvedValue(null);

      await expect(AuditService.getAuditEntryById('123'))
        .rejects.toMatchObject({
          status: 404,
          code: 'NOT_FOUND'
        });
    });
  });

  describe('getAuditLogs', () => {
    it('should return paginated logs', async () => {
      const mockResult = {
        data: [{ id: '123' }],
        pagination: { page: 1, limit: 50, total: 1 }
      };

      AuditModel.findAll.mockResolvedValue(mockResult);

      const result = await AuditService.getAuditLogs({}, { page: 1, limit: 50 });
      expect(result).toEqual(mockResult);
    });
  });
});