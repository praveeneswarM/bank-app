import axios from 'axios';
import logger from '../config/logger.js';
import dotenv from 'dotenv';

dotenv.config();

const ACCOUNT_SERVICE_URL = process.env.ACCOUNT_SERVICE_URL || 'http://account-service:3001';
const TIMEOUT = parseInt(process.env.ACCOUNT_SERVICE_TIMEOUT) || 5000;

class AccountClient {
  constructor() {
    this.client = axios.create({
      baseURL: ACCOUNT_SERVICE_URL,
      timeout: TIMEOUT,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    // Add request interceptor for logging
    this.client.interceptors.request.use((config) => {
      config.headers['x-request-id'] = global.requestId;
      logger.debug('Account service request', { 
        method: config.method, 
        url: config.url 
      });
      return config;
    });
  }
  
  async getAccount(accountId) {
    try {
      const response = await this.client.get(`/accounts/${accountId}`);
      return response.data.data;
    } catch (error) {
      if (error.response) {
        logger.error('Account service error', {
          status: error.response.status,
          data: error.response.data,
          accountId
        });
        
        if (error.response.status === 404) {
          const notFoundError = new Error(`Account ${accountId} not found`);
          notFoundError.statusCode = 404;
          throw notFoundError;
        }
      }
      
      logger.error('Failed to fetch account', { accountId, error: error.message });
      throw new Error('Account service unavailable');
    }
  }
  
  async debitAccount(accountId, amount, description, metadata = {}) {
    try {
      const response = await this.client.post(`/accounts/${accountId}/debit`, {
        amount,
        description,
        metadata
      });
      return response.data.data;
    } catch (error) {
      if (error.response && error.response.status === 409) {
        const fundsError = new Error('Insufficient funds');
        fundsError.code = 'INSUFFICIENT_FUNDS';
        fundsError.statusCode = 409;
        throw fundsError;
      }
      
      logger.error('Failed to debit account', { accountId, amount, error: error.message });
      throw error;
    }
  }
  
  async creditAccount(accountId, amount, description, metadata = {}) {
    try {
      const response = await this.client.post(`/accounts/${accountId}/credit`, {
        amount,
        description,
        metadata
      });
      return response.data.data;
    } catch (error) {
      logger.error('Failed to credit account', { accountId, amount, error: error.message });
      throw error;
    }
  }
  
  async getAccountBalance(accountId) {
    try {
      const account = await this.getAccount(accountId);
      return account.balance;
    } catch (error) {
      logger.error('Failed to get account balance', { accountId, error: error.message });
      throw error;
    }
  }
}

export default new AccountClient();