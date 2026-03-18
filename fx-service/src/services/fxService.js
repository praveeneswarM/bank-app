import redis from '../config/redis.js';
import logger from '../config/logger.js';
import externalApi from './externalApi.js';
import DailyRate from '../models/DailyRate.js';
import { SUPPORTED_CURRENCIES } from '../utils/constants.js';

class FxService {
  async getRates(base = 'USD') {
    const cacheKey = `fx:rates:${base}`;
    
    try {
      // Try cache first
      const cached = await redis.get(cacheKey);
      if (cached) {
        logger.debug('Cache hit', { cacheKey });
        return JSON.parse(cached);
      }

      logger.debug('Cache miss', { cacheKey });
      
      // Fetch from external API
      const rates = await externalApi.fetchRates(base);
      
      // Cache for 60 seconds
      await redis.setex(cacheKey, 60, JSON.stringify(rates));
      
      // Persist daily rate asynchronously (don't await)
      DailyRate.upsert(base, rates).catch(error => {
        logger.error('Failed to persist daily rates', { error: error.message, base });
      });
      
      return rates;
    } catch (error) {
      logger.error('Failed to get rates', { error: error.message, base });
      throw error;
    }
  }

  async convert(from, to, amount) {
    if (!SUPPORTED_CURRENCIES.includes(from) || !SUPPORTED_CURRENCIES.includes(to)) {
      throw {
        status: 400,
        code: 'UNSUPPORTED_CURRENCY',
        message: 'Currency not supported',
      };
    }

    if (amount <= 0) {
      throw {
        status: 400,
        code: 'INVALID_AMOUNT',
        message: 'Amount must be positive',
      };
    }

    try {
      const rates = await this.getRates(from);
      const rate = rates[to];
      
      if (!rate) {
        throw {
          status: 404,
          code: 'RATE_NOT_FOUND',
          message: `Exchange rate from ${from} to ${to} not found`,
        };
      }

      const { convertedAmount, fee, totalAmount } = externalApi.calculateFee(amount, rate);
      
      return {
        from,
        to,
        amount,
        rate,
        result: convertedAmount,
        fee,
        total: totalAmount,
      };
    } catch (error) {
      logger.error('Conversion failed', { error: error.message, from, to, amount });
      throw error;
    }
  }

  async getHistory(pair, days = 30) {
    const [base, target] = pair.split('_');
    
    if (!base || !target) {
      throw {
        status: 400,
        code: 'INVALID_PAIR',
        message: 'Currency pair must be in format USD_EUR',
      };
    }

    if (!SUPPORTED_CURRENCIES.includes(base) || !SUPPORTED_CURRENCIES.includes(target)) {
      throw {
        status: 400,
        code: 'UNSUPPORTED_CURRENCY',
        message: 'Currency not supported',
      };
    }

    const maxDays = 365;
    if (days > maxDays) {
      days = maxDays;
    }

    try {
      const history = await DailyRate.getHistorical(base, target, days);
      
      return {
        pair,
        days,
        data: history.map(row => ({
          date: row.date,
          rate: parseFloat(row.rate),
        })),
      };
    } catch (error) {
      logger.error('Failed to get history', { error: error.message, pair, days });
      throw error;
    }
  }

  getSupportedCurrencies() {
    return SUPPORTED_CURRENCIES;
  }
}

export default new FxService();