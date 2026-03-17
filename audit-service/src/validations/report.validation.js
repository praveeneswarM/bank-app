import Joi from 'joi';

export const reportQuerySchema = Joi.object({
  month: Joi.string().pattern(/^\d{4}-\d{2}$/).required()
    .messages({
      'string.pattern.base': 'Month must be in YYYY-MM format'
    })
});