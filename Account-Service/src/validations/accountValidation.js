import Joi from 'joi';
import { ACCOUNT_TYPES, CURRENCIES } from '../config/constants.js';

export const createAccountSchema = Joi.object({
  userId: Joi.string().uuid().required(),
  type: Joi.string().valid(...Object.values(ACCOUNT_TYPES)).required(),
  currency: Joi.string().valid(...Object.values(CURRENCIES)).default('USD'),
  interestRate: Joi.when('type', {
    is: Joi.string().valid(ACCOUNT_TYPES.SAVINGS, ACCOUNT_TYPES.FD),
    then: Joi.number().min(0).max(20).precision(2).required(),
    otherwise: Joi.optional()
  }),
  initialDeposit: Joi.number().min(0).precision(2).default(0)
});

export const debitSchema = Joi.object({
  amount: Joi.number().positive().precision(2).required(),
  version: Joi.number().integer().min(0).required(),
  transactionId: Joi.string().uuid().required(),
  description: Joi.string().max(255).optional()
});

export const creditSchema = Joi.object({
  amount: Joi.number().positive().precision(2).required(),
  version: Joi.number().integer().min(0).required(),
  transactionId: Joi.string().uuid().required(),
  description: Joi.string().max(255).optional()
});

export const statusUpdateSchema = Joi.object({
  status: Joi.string().valid('active', 'frozen', 'closed').required(),
  reason: Joi.string().max(255).optional()
});

export const accountIdParamSchema = Joi.object({
  id: Joi.string().uuid().required()
});