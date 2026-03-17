import AccountModel from '../models/accountModel.js';
import logger from '../config/logger.js';
import { ERROR_CODES } from '../config/constants.js';
import { sanitizeAccount } from '../utils/validators.js';

class AccountService {
  async createAccount(accountData, requestId) {
    logger.info('Creating new account', { requestId, userId: accountData.userId, type: accountData.type });
    
    try {
      const account = await AccountModel.create(accountData);
      logger.info('Account created successfully', { requestId, accountId: account.id });
      
      return {
        success: true,
        data: { account: sanitizeAccount(account) }
      };
    } catch (error) {
      logger.error('Failed to create account', { requestId, error: error.message });
      
      if (error.code === '23505') {
        return {
          success: false,
          error: {
            code: ERROR_CODES.CONFLICT,
            message: 'Account number already exists'
          }
        };
      }
      
      throw error;
    }
  }

  async getAccount(accountId, requestId) {
    logger.info('Fetching account details', { requestId, accountId });
    
    const account = await AccountModel.findById(accountId);
    
    if (!account) {
      logger.warn('Account not found', { requestId, accountId });
      return {
        success: false,
        error: {
          code: ERROR_CODES.NOT_FOUND,
          message: 'Account not found'
        }
      };
    }
    
    return {
      success: true,
      data: { account: sanitizeAccount(account) }
    };
  }

  async getUserAccounts(userId, requestId) {
    logger.info('Fetching user accounts', { requestId, userId });
    
    const accounts = await AccountModel.findByUserId(userId);
    
    return {
      success: true,
      data: { 
        accounts: accounts.map(sanitizeAccount),
        total: accounts.length
      }
    };
  }

  async getUserSummary(userId, requestId) {
    logger.info('Fetching user account summary', { requestId, userId });
    
    const summary = await AccountModel.getUserSummary(userId);
    
    if (!summary) {
      return {
        success: true,
        data: {
          totalAccounts: 0,
          totalBalance: 0,
          accounts: []
        }
      };
    }
    
    return {
      success: true,
      data: {
        totalAccounts: parseInt(summary.total_accounts) || 0,
        totalBalance: parseFloat(summary.total_balance) || 0,
        breakdown: {
          savings: parseFloat(summary.savings_balance) || 0,
          current: parseFloat(summary.current_balance) || 0,
          fixedDeposit: parseFloat(summary.fd_balance) || 0
        },
        accounts: summary.accounts || []
      }
    };
  }

  async debitAccount(accountId, debitData, requestId) {
    const { amount, version, transactionId, description } = debitData;
    
    logger.info('Processing debit', { requestId, accountId, amount, transactionId });
    
    // Check if account exists and is active
    const account = await AccountModel.findById(accountId);
    
    if (!account) {
      logger.warn('Account not found for debit', { requestId, accountId });
      return {
        success: false,
        error: {
          code: ERROR_CODES.NOT_FOUND,
          message: 'Account not found'
        }
      };
    }
    
    if (account.status !== 'active') {
      logger.warn('Account not active for debit', { requestId, accountId, status: account.status });
      return {
        success: false,
        error: {
          code: account.status === 'frozen' ? ERROR_CODES.ACCOUNT_FROZEN : ERROR_CODES.ACCOUNT_CLOSED,
          message: `Account is ${account.status}`
        }
      };
    }
    
    // Check sufficient balance
    const hasBalance = await AccountModel.checkBalance(accountId, amount);
    if (!hasBalance) {
      logger.warn('Insufficient balance for debit', { requestId, accountId, amount, balance: account.balance });
      return {
        success: false,
        error: {
          code: ERROR_CODES.INSUFFICIENT_BALANCE,
          message: 'Insufficient balance'
        }
      };
    }
    
    // Perform debit with optimistic locking
    const updatedAccount = await AccountModel.debit(accountId, amount, version);
    
    if (!updatedAccount) {
      logger.warn('Optimistic lock failed for debit', { requestId, accountId, version });
      return {
        success: false,
        error: {
          code: ERROR_CODES.OPTIMISTIC_LOCK_ERROR,
          message: 'Account was modified by another transaction. Please retry.'
        }
      };
    }
    
    logger.info('Debit successful', { requestId, accountId, amount, newBalance: updatedAccount.balance });
    
    // Here you would publish an event (Kafka/RabbitMQ) for account state change
    // await publishEvent('account.debited', { accountId, amount, transactionId, newBalance: updatedAccount.balance });
    
    return {
      success: true,
      data: {
        account: sanitizeAccount(updatedAccount),
        transaction: {
          id: transactionId,
          type: 'debit',
          amount,
          description
        }
      }
    };
  }

  async creditAccount(accountId, creditData, requestId) {
    const { amount, version, transactionId, description } = creditData;
    
    logger.info('Processing credit', { requestId, accountId, amount, transactionId });
    
    // Check if account exists and is active
    const account = await AccountModel.findById(accountId);
    
    if (!account) {
      logger.warn('Account not found for credit', { requestId, accountId });
      return {
        success: false,
        error: {
          code: ERROR_CODES.NOT_FOUND,
          message: 'Account not found'
        }
      };
    }
    
    if (account.status !== 'active') {
      logger.warn('Account not active for credit', { requestId, accountId, status: account.status });
      return {
        success: false,
        error: {
          code: account.status === 'frozen' ? ERROR_CODES.ACCOUNT_FROZEN : ERROR_CODES.ACCOUNT_CLOSED,
          message: `Account is ${account.status}`
        }
      };
    }
    
    // Perform credit with optimistic locking
    const updatedAccount = await AccountModel.credit(accountId, amount, version);
    
    if (!updatedAccount) {
      logger.warn('Optimistic lock failed for credit', { requestId, accountId, version });
      return {
        success: false,
        error: {
          code: ERROR_CODES.OPTIMISTIC_LOCK_ERROR,
          message: 'Account was modified by another transaction. Please retry.'
        }
      };
    }
    
    logger.info('Credit successful', { requestId, accountId, amount, newBalance: updatedAccount.balance });
    
    // Here you would publish an event (Kafka/RabbitMQ) for account state change
    // await publishEvent('account.credited', { accountId, amount, transactionId, newBalance: updatedAccount.balance });
    
    return {
      success: true,
      data: {
        account: sanitizeAccount(updatedAccount),
        transaction: {
          id: transactionId,
          type: 'credit',
          amount,
          description
        }
      }
    };
  }

  async updateAccountStatus(accountId, statusData, requestId) {
    const { status, reason } = statusData;
    
    logger.info('Updating account status', { requestId, accountId, status, reason });
    
    const account = await AccountModel.findById(accountId);
    
    if (!account) {
      logger.warn('Account not found for status update', { requestId, accountId });
      return {
        success: false,
        error: {
          code: ERROR_CODES.NOT_FOUND,
          message: 'Account not found'
        }
      };
    }
    
    if (account.status === status) {
      return {
        success: true,
        data: { account: sanitizeAccount(account) }
      };
    }
    
    const updatedAccount = await AccountModel.updateStatus(accountId, status);
    
    logger.info('Account status updated', { requestId, accountId, oldStatus: account.status, newStatus: status });
    
    // Here you would publish an event for account status change
    // await publishEvent('account.status.updated', { accountId, oldStatus: account.status, newStatus: status, reason });
    
    return {
      success: true,
      data: { account: sanitizeAccount(updatedAccount) }
    };
  }
}

export default new AccountService();