import { jest, describe, beforeEach, afterEach, it, expect } from '@jest/globals';
import fxService from '../../src/services/fxService.js';
import externalApi from '../../src/services/externalApi.js';
import redis from '../../src/config/redis.js';
import DailyRate from '../../src/models/DailyRate.js';
import { SUPPORTED_CURRENCIES } from '../../src/utils/constants.js';

// Mock dependencies
jest.mock('../../src/services/externalApi.js');
jest.mock('../../src/config/redis.js');
jest.mock('../../src/models/DailyRate.js');

describe('FX Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('getRates', () => {
    it('should return cached rates if available', async () => {
      const mockRates = { EUR: 0.85, GBP: 0.75 };
      redis.get.mockResolvedValue(JSON.stringify(mockRates));

      const result = await fxService.getRates('USD');

      expect(redis.get).toHaveBeenCalledWith('fx:rates:USD');
      expect(externalApi.fetchRates).not.toHaveBeenCalled();
      expect(result).toEqual(mockRates);
    });

    it('should fetch from API if cache miss', async () => {
      const mockRates = { EUR: 0.85, GBP: 0.75 };
      redis.get.mockResolvedValue(null);
      externalApi.fetchRates.mockResolvedValue(mockRates);
      redis.setex.mockResolvedValue('OK');
      DailyRate.upsert.mockResolvedValue();

      const result = await fxService.getRates('USD');

      expect(redis.get).toHaveBeenCalledWith('fx:rates:USD');
      expect(externalApi.fetchRates).toHaveBeenCalledWith('USD');
      expect(redis.setex).toHaveBeenCalledWith(
        'fx:rates:USD',
        60,
        JSON.stringify(mockRates)
      );
      expect(DailyRate.upsert).toHaveBeenCalledWith('USD', mockRates);
      expect(result).toEqual(mockRates);
    });

    it('should handle API errors', async () => {
      redis.get.mockResolvedValue(null);
      externalApi.fetchRates.mockRejectedValue(new Error('API Error'));

      await expect(fxService.getRates('USD')).rejects.toThrow('API Error');
    });
  });

  describe('convert', () => {
    it('should convert currency correctly', async () => {
      const mockRates = { EUR: 0.85 };
      jest.spyOn(fxService, 'getRates').mockResolvedValue(mockRates);
      
      const result = await fxService.convert('USD', 'EUR', 100);

      expect(result).toMatchObject({
        from: 'USD',
        to: 'EUR',
        amount: 100,
        rate: 0.85,
        result: 85,
        fee: 0.85, // 1% of 85
        total: 85.85,
      });
    });

    it('should throw error for unsupported currency', async () => {
      await expect(fxService.convert('XXX', 'EUR', 100)).rejects.toMatchObject({
        status: 400,
        code: 'UNSUPPORTED_CURRENCY',
      });
    });

    it('should throw error for invalid amount', async () => {
      await expect(fxService.convert('USD', 'EUR', -100)).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_AMOUNT',
      });
    });

    it('should throw error if rate not found', async () => {
      jest.spyOn(fxService, 'getRates').mockResolvedValue({ GBP: 0.75 });
      
      await expect(fxService.convert('USD', 'EUR', 100)).rejects.toMatchObject({
        status: 404,
        code: 'RATE_NOT_FOUND',
      });
    });
  });

  describe('getHistory', () => {
    it('should return historical rates', async () => {
      const mockHistory = [
        { date: '2024-01-01', rate: 0.85 },
        { date: '2024-01-02', rate: 0.86 },
      ];
      DailyRate.getHistorical.mockResolvedValue(mockHistory);

      const result = await fxService.getHistory('USD_EUR', 30);

      expect(DailyRate.getHistorical).toHaveBeenCalledWith('USD', 'EUR', 30);
      expect(result).toMatchObject({
        pair: 'USD_EUR',
        days: 30,
        data: mockHistory,
      });
    });

    it('should cap days at maximum', async () => {
      DailyRate.getHistorical.mockResolvedValue([]);

      await fxService.getHistory('USD_EUR', 1000);

      expect(DailyRate.getHistorical).toHaveBeenCalledWith('USD', 'EUR', 365);
    });

    it('should validate currency pair format', async () => {
      await expect(fxService.getHistory('USDEUR', 30)).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_PAIR',
      });
    });
  });

  describe('getSupportedCurrencies', () => {
    it('should return list of supported currencies', () => {
      const currencies = fxService.getSupportedCurrencies();
      expect(currencies).toEqual(SUPPORTED_CURRENCIES);
      expect(currencies.length).toBeGreaterThan(30);
    });
  });
});