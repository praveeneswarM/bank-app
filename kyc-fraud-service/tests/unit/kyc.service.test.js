import { jest } from '@jest/globals';
import kycService from '../../src/services/kyc.service.js';
import * as kycModel from '../../src/models/kyc.model.js';

jest.mock('../../src/models/kyc.model.js');

describe('KYC Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('initiateKYC', () => {
    it('should initiate KYC successfully', async () => {
      const mockKYC = {
        id: '123',
        user_id: 'user123',
        status: 'pending'
      };

      kycModel.findKYCByUserId.mockResolvedValue(null);
      kycModel.createKYC.mockResolvedValue(mockKYC);

      const result = await kycService.initiateKYC('user123', {
        documentType: 'passport',
        country: 'US'
      });

      expect(result).toEqual(mockKYC);
      expect(kycModel.createKYC).toHaveBeenCalledWith('user123', {
        documentType: 'passport',
        country: 'US'
      });
    });

    it('should throw error if KYC already pending', async () => {
      kycModel.findKYCByUserId.mockResolvedValue({
        id: '123',
        status: 'pending'
      });

      await expect(kycService.initiateKYC('user123', {
        documentType: 'passport',
        country: 'US'
      })).rejects.toThrow('KYC process already pending');
    });
  });

  describe('getKYCStatus', () => {
    it('should return not_started when no KYC found', async () => {
      kycModel.findKYCByUserId.mockResolvedValue(null);

      const result = await kycService.getKYCStatus('user123');

      expect(result).toEqual({
        status: 'not_started',
        message: 'KYC process not initiated'
      });
    });

    it('should return KYC status when found', async () => {
      const mockKYC = {
        status: 'pending',
        document_type: 'passport',
        created_at: '2024-01-01T00:00:00Z',
        documents: [],
        remarks: null
      };

      kycModel.findKYCByUserId.mockResolvedValue(mockKYC);

      const result = await kycService.getKYCStatus('user123');

      expect(result).toEqual({
        status: 'pending',
        documentType: 'passport',
        submittedAt: '2024-01-01T00:00:00Z',
        documents: [],
        remarks: null
      });
    });
  });
});