import Joi from 'joi';

export const applyLoanSchema = Joi.object({
  accountId: Joi.string().uuid().required(),
  type: Joi.string().valid('personal', 'home', 'auto', 'education').required(),
  amount: Joi.number().positive().precision(2).min(1000).max(10000000).required(),
  tenure_months: Joi.number().integer().min(1).max(360).required(),
  purpose: Joi.string().max(500).required(),
  interest_rate: Joi.number().positive().precision(2).min(1).max(50).required()
});

export const approveLoanSchema = Joi.object({
  decision: Joi.string().valid('approved', 'rejected').required(),
  remarks: Joi.string().max(500).optional()
});

export const prepayLoanSchema = Joi.object({
  amount: Joi.number().positive().precision(2).min(1).required()
});

export const loanIdParamSchema = Joi.object({
  id: Joi.string().uuid().required()
});

export const listLoansQuerySchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(20),
  offset: Joi.number().integer().min(0).default(0)
});