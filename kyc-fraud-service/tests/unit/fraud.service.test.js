import { jest } from '@jest/globals';
import fraudService from '../../src/services/fraud.service.js';
import * as fraudModel from '../../src/models/fraudAlert.model.js';

jest.mock('../../src/models/fraudAlert.model.js');

describe('Fraud Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('checkTransaction', () => {
    it('should flag high value transaction', async () => {
      const transaction = {
        userId: 'user123',
        amount: 15000,
        currency: 'USD',
        beneficiaryId: 'ben123'
      };

      fraudModel.createFraudAlert.mockResolvedValue({
        id: 'alert123',
        rule_id: 'HIGH_VALUE'
      });

      const result = await fraudService.checkTransaction(transaction);

      expect(result.flagged).toBe(true);
      expect(result.alerts).toHaveLength(1);
      expect(result.alerts[0].rule_id).toBe('HIGH_VALUE');
    });

    it('should not flag normal transaction', async () => {
      const transaction = {
        userId: 'user123',
        amount: 100,
        currency: 'USD',
        beneficiaryId: 'ben123'
      };

      const result = await fraudService.checkTransaction(transaction);

      expect(result.flagged).toBe(false);
      expect(result.alerts).toHaveLength(0);
    });

    it('should handle multiple rules triggering', async () => {
      const transaction = {
        userId: 'user123',
        amount: 12000,
        currency: 'USD',
        beneficiaryId: 'new-ben-123'
      };

      fraudModel.createFraudAlert
        .mockResolvedValueOnce({ id: 'alert1', rule_id: 'HIGH_VALUE' })
        .mockResolvedValueOnce({ id: 'alert2', rule_id: 'NEW_BENEFICIARY_LARGE' });

      const result = await fraudService.checkTransaction(transaction);

      expect(result.flagged).toBe(true);
      expect(result.alerts.length).toBeGreaterThan(1);
    });
  });

  describe('resolveAlert', () => {
    it('should resolve alert successfully', async () => {
      const mockResolvedAlert = {
        id: 'alert123',
        status: 'resolved',
        resolution: 'false_positive'
      };

      fraudModel.updateAlertStatus.mockResolvedValue(mockResolvedAlert);

      const result = await fraudService.resolveAlert(
        'alert123',
        'false_positive',
        'Test notes',
        'admin123'
      );

      expect(result).toEqual(mockResolvedAlert);
      expect(fraudModel.updateAlertStatus).toHaveBeenCalledWith(
        'alert123',
        'false_positive',
        'Test notes',
        'admin123'
      );
    });
  });
});