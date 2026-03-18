import { jest } from '@jest/globals';
import ReportService from '../../src/services/report.service.js';
import AuditModel from '../../src/models/audit.model.js';
import { generateCSV } from '../../src/utils/csvGenerator.js';

jest.mock('../../src/models/audit.model.js');
jest.mock('../../src/utils/csvGenerator.js');

describe('ReportService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateTransactionReport', () => {
    it('should generate transaction report successfully', async () => {
      const mockTransactions = [
        { id: '1', event_type: 'payment.completed' }
      ];

      AuditModel.getTransactionReport.mockResolvedValue(mockTransactions);
      generateCSV.mockReturnValue('csv content');

      const result = await ReportService.generateTransactionReport('2025-12');

      expect(result.data).toEqual(mockTransactions);
      expect(result.csv).toBe('csv content');
      expect(result.filename).toBe('transactions_2025-12.csv');
    });
  });

  describe('generateLoginReport', () => {
    it('should generate failed login report', async () => {
      const mockLogins = [
        { id: '1', event_type: 'auth.failed' }
      ];

      AuditModel.getLoginReport.mockResolvedValue(mockLogins);
      generateCSV.mockReturnValue('csv content');

      const result = await ReportService.generateLoginReport(true);

      expect(result.data).toEqual(mockLogins);
      expect(result.filename).toBe('failed_logins.csv');
    });

    it('should generate successful login report', async () => {
      const mockLogins = [
        { id: '1', event_type: 'auth.success' }
      ];

      AuditModel.getLoginReport.mockResolvedValue(mockLogins);
      generateCSV.mockReturnValue('csv content');

      const result = await ReportService.generateLoginReport(false);

      expect(result.data).toEqual(mockLogins);
      expect(result.filename).toBe('successful_logins.csv');
    });
  });
});