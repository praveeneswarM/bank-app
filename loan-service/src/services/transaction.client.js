import axios from 'axios';
import { env } from '../config/env.js';
import logger from '../config/logger.js';
import { BusinessError } from '../utils/errors.js';

class TransactionClient {
  constructor() {
    this.client = axios.create({
      baseURL: env.transactionService.url,
      timeout: env.transactionService.timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        logger.error('Transaction service error', {
          error: error.message,
          status: error.response?.status,
          data: error.response?.data,
        });
        throw new BusinessError(
          error.response?.data?.error?.message || 'Transaction service unavailable',
          'TRANSACTION_SERVICE_ERROR'
        );
      }
    );
  }

  async createTransaction(accountId, amount, type, reference, metadata = {}) {
    try {
      const response = await this.client.post('/transactions', {
        accountId,
        amount,
        type,
        reference,
        metadata,
      });

      return response.data.data;
    } catch (error) {
      throw new BusinessError(
        `Failed to create transaction: ${error.message}`,
        'TRANSACTION_CREATION_FAILED'
      );
    }
  }

  async getAccountBalance(accountId) {
    try {
      const response = await this.client.get(`/accounts/${accountId}/balance`);
      return response.data.data.balance;
    } catch (error) {
      throw new BusinessError(
        `Failed to get account balance: ${error.message}`,
        'ACCOUNT_BALANCE_FAILED'
      );
    }
  }

  async transfer(fromAccountId, toAccountId, amount, reference) {
    try {
      const response = await this.client.post('/transactions/transfer', {
        fromAccountId,
        toAccountId,
        amount,
        reference,
      });

      return response.data.data;
    } catch (error) {
      throw new BusinessError(
        `Failed to transfer funds: ${error.message}`,
        'TRANSFER_FAILED'
      );
    }
  }
}

export default new TransactionClient();