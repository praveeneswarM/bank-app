import Joi from 'joi';

export const transferSchema = Joi.object({
  idempotencyKey: Joi.string().uuid().required(),
  fromAccountId: Joi.string().uuid().required(),
  toAccountNo: Joi.string().pattern(/^\d{9,18}$/).required(),
  ifsc: Joi.string().pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/).required(),
  amount: Joi.number().positive().precision(2).required(),
  remarks: Joi.string().max(255).optional()
});

export const billPaySchema = Joi.object({
  idempotencyKey: Joi.string().uuid().required(),
  accountId: Joi.string().uuid().required(),
  biller: Joi.string().max(100).required(),
  billerId: Joi.string().max(50).required(),
  amount: Joi.number().positive().precision(2).required()
});

export const historyQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  status: Joi.string().valid('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED'),
  type: Joi.string().valid('TRANSFER', 'BILL_PAY', 'UPI'),
  fromDate: Joi.date().iso(),
  toDate: Joi.date().iso().min(Joi.ref('fromDate'))
});

export const paymentIdSchema = Joi.object({
  id: Joi.string().uuid().required()
});