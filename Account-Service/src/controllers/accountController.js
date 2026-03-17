import accountService from '../services/accountService.js';

class AccountController {
  async createAccount(req, res) {
    const result = await accountService.createAccount(req.body, req.requestId);
    
    if (result.success) {
      return res.status(201).json(result);
    }
    
    return res.status(400).json(result);
  }

  async getAccount(req, res) {
    const { id } = req.params;
    const result = await accountService.getAccount(id, req.requestId);
    
    if (result.success) {
      return res.status(200).json(result);
    }
    
    return res.status(404).json(result);
  }

  async getUserAccounts(req, res) {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'userId query parameter is required'
        }
      });
    }
    
    const result = await accountService.getUserAccounts(userId, req.requestId);
    return res.status(200).json(result);
  }

  async getUserSummary(req, res) {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'userId query parameter is required'
        }
      });
    }
    
    const result = await accountService.getUserSummary(userId, req.requestId);
    return res.status(200).json(result);
  }

  async debitAccount(req, res) {
    const { id } = req.params;
    const result = await accountService.debitAccount(id, req.body, req.requestId);
    
    if (result.success) {
      return res.status(200).json(result);
    }
    
    // Map error codes to appropriate HTTP status codes
    const statusMap = {
      'NOT_FOUND': 404,
      'INSUFFICIENT_BALANCE': 409,
      'OPTIMISTIC_LOCK_ERROR': 409,
      'ACCOUNT_FROZEN': 403,
      'ACCOUNT_CLOSED': 403
    };
    
    const status = statusMap[result.error?.code] || 400;
    return res.status(status).json(result);
  }

  async creditAccount(req, res) {
    const { id } = req.params;
    const result = await accountService.creditAccount(id, req.body, req.requestId);
    
    if (result.success) {
      return res.status(200).json(result);
    }
    
    const statusMap = {
      'NOT_FOUND': 404,
      'OPTIMISTIC_LOCK_ERROR': 409,
      'ACCOUNT_FROZEN': 403,
      'ACCOUNT_CLOSED': 403
    };
    
    const status = statusMap[result.error?.code] || 400;
    return res.status(status).json(result);
  }

  async updateAccountStatus(req, res) {
    const { id } = req.params;
    const result = await accountService.updateAccountStatus(id, req.body, req.requestId);
    
    if (result.success) {
      return res.status(200).json(result);
    }
    
    return res.status(404).json(result);
  }
}

export default new AccountController();