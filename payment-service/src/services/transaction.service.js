import axios from 'axios';
import logger from '../config/logger.js';
import ApiError from '../utils/ApiError.js';

class TransactionService {
  constructor() {
    this.baseURL = process.env.TRANSACTION_SERVICE_URL || 'http://localhost:3003';
    this.timeout = 5000;
  }

  async debitAccount(accountId, amount, reference, idempotencyKey) {
    try {
      const response = await axios.post(
        `${this.baseURL}/transactions/debit`,
        {
          accountId,
          amount,
          reference,
          idempotencyKey
        },
        {
          timeout: this.timeout,
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': process.env.TRANSACTION_SERVICE_API_KEY
          }
        }
      );

      logger.info('Account debited successfully', {
        accountId,
        amount,
        transactionId: response.data.data?.transactionId
      });

      return response.data.data;
    } catch (error) {
      logger.error('Failed to debit account', {
        accountId,
        amount,
        error: error.response?.data || error.message
      });

      if (error.response) {
        throw new ApiError(
          error.response.status,
          error.response.data.error?.message || 'Transaction service error'
        );
      }
      
      throw new ApiError(500, 'Transaction service unavailable');
    }
  }

  async getAccountBalance(accountId) {
    try {
      const response = await axios.get(
        `${this.baseURL}/accounts/${accountId}/balance`,
        {
          timeout: this.timeout,
          headers: {
            'X-API-Key': process.env.TRANSACTION_SERVICE_API_KEY
          }
        }
      );

      return response.data.data;
    } catch (error) {
      logger.error('Failed to get account balance', {
        accountId,
        error: error.response?.data || error.message
      });
      throw error;
    }
  }
}

export default new TransactionService();