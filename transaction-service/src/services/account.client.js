import axios from 'axios';
import config from '../config/index.js';
import logger from '../config/logger.js';

class AccountServiceClient {
  constructor() {
    this.client = axios.create({
      baseURL: config.accountService.url,
      timeout: config.accountService.timeout,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': config.apiKey
      }
    });

    // Request interceptor
    this.client.interceptors.request.use((config) => {
      logger.debug({ url: config.url, method: config.method }, 'Account service request');
      return config;
    });

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        logger.debug({ status: response.status }, 'Account service response');
        return response.data;
      },
      (error) => {
        logger.error({ error: error.message }, 'Account service error');
        throw this.handleError(error);
      }
    );
  }

  handleError(error) {
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      const { status, data } = error.response;
      return {
        status,
        code: data.error?.code || 'ACCOUNT_SERVICE_ERROR',
        message: data.error?.message || error.message
      };
    } else if (error.request) {
      // The request was made but no response was received
      return {
        status: 503,
        code: 'ACCOUNT_SERVICE_UNAVAILABLE',
        message: 'Account service is unavailable'
      };
    } else {
      // Something happened in setting up the request that triggered an Error
      return {
        status: 500,
        code: 'ACCOUNT_SERVICE_CLIENT_ERROR',
        message: error.message
      };
    }
  }

  async getAccount(accountId) {
    try {
      const response = await this.client.get(`/api/accounts/${accountId}`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async validateAccounts(fromAccountId, toAccountId) {
    try {
      const [fromAccount, toAccount] = await Promise.all([
        this.getAccount(fromAccountId),
        this.getAccount(toAccountId)
      ]);

      return {
        fromAccount: fromAccount.data,
        toAccount: toAccount.data,
        valid: true
      };
    } catch (error) {
      return {
        valid: false,
        error: error.message
      };
    }
  }

  async debitAccount(accountId, amount, reference, metadata = {}) {
    try {
      const response = await this.client.post('/api/accounts/debit', {
        accountId,
        amount,
        reference,
        metadata
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async creditAccount(accountId, amount, reference, metadata = {}) {
    try {
      const response = await this.client.post('/api/accounts/credit', {
        accountId,
        amount,
        reference,
        metadata
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async reverseDebit(originalReference, reason) {
    try {
      const response = await this.client.post('/api/accounts/reverse-debit', {
        originalReference,
        reason
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }
}

export default new AccountServiceClient();