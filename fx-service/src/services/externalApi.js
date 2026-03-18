import axios from 'axios';
import logger from '../config/logger.js';
import { FEE_PERCENTAGE, SUPPORTED_CURRENCIES } from '../utils/constants.js';

class ExternalApiService {
  constructor() {
    this.baseUrl = process.env.FX_API_URL || 'https://api.exchangerate.host';
    this.timeout = 5000;
    this.retries = 3;
  }

  async fetchRates(base = 'USD') {
    let lastError;
    
    for (let attempt = 1; attempt <= this.retries; attempt++) {
      try {
        const response = await axios.get(`${this.baseUrl}/latest`, {
          params: {
            base,
            symbols: SUPPORTED_CURRENCIES.join(','),
            places: 8,
          },
          timeout: this.timeout,
        });

        if (response.data && response.data.rates) {
          logger.info('FX rates fetched successfully', { base, attempt });
          return response.data.rates;
        }
        
        throw new Error('Invalid response from external API');
      } catch (error) {
        lastError = error;
        logger.warn('Failed to fetch FX rates', { 
          base, 
          attempt, 
          error: error.message,
          retry: attempt < this.retries 
        });
        
        if (attempt < this.retries) {
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
      }
    }
    
    throw lastError;
  }

  calculateFee(amount, rate) {
    const convertedAmount = amount * rate;
    const fee = convertedAmount * FEE_PERCENTAGE;
    return {
      convertedAmount,
      fee,
      totalAmount: convertedAmount + fee,
    };
  }
}

export default new ExternalApiService();