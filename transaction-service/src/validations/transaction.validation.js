import Joi from 'joi';

export const transferSchema = Joi.object({
  fromAccountId: Joi.string().uuid().required(),
  toAccountId: Joi.string().uuid().required(),
  amount: Joi.number().positive().precision(2).required(),
  currency: Joi.string().length(3).uppercase().default('USD'),
  description: Joi.string().max(255).optional(),
  metadata: Joi.object().optional()
});

export const querySchema = Joi.object({
  accountId: Joi.string().uuid().optional(),
  from: Joi.date().iso().optional(),
  to: Joi.date().iso().optional(),
  type: Joi.string().valid('transfer', 'payment', 'loan_emi', 'interest', 'fee').optional(),
  status: Joi.string().valid('pending', 'completed', 'failed', 'reversed').optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20)
});

export const statementSchema = Joi.object({
  accountId: Joi.string().uuid().required(),
  month: Joi.string().pattern(/^\d{4}-\d{2}$/).required(),
  format: Joi.string().valid('json', 'pdf').default('json')
});