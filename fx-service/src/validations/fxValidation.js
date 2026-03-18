import Joi from 'joi';
import { SUPPORTED_CURRENCIES } from '../utils/constants.js';

export const ratesQuerySchema = Joi.object({
  base: Joi.string().length(3).uppercase().default('USD')
    .valid(...SUPPORTED_CURRENCIES)
    .messages({
      'any.only': 'Base currency must be a supported currency',
    }),
});

export const convertQuerySchema = Joi.object({
  from: Joi.string().length(3).uppercase().required()
    .valid(...SUPPORTED_CURRENCIES)
    .messages({
      'any.required': 'From currency is required',
      'any.only': 'From currency must be a supported currency',
    }),
  to: Joi.string().length(3).uppercase().required()
    .valid(...SUPPORTED_CURRENCIES)
    .messages({
      'any.required': 'To currency is required',
      'any.only': 'To currency must be a supported currency',
    }),
  amount: Joi.number().positive().precision(2).required()
    .messages({
      'any.required': 'Amount is required',
      'number.positive': 'Amount must be positive',
    }),
}).with('from', 'to');

export const historyQuerySchema = Joi.object({
  pair: Joi.string().pattern(/^[A-Z]{3}_[A-Z]{3}$/).required()
    .messages({
      'any.required': 'Currency pair is required',
      'string.pattern.base': 'Pair must be in format USD_EUR',
    }),
  days: Joi.number().integer().min(1).max(365).default(30),
});