import Joi from 'joi';

export const notificationValidation = {
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20)
  }),

  notificationId: Joi.object({
    id: Joi.string().hex().length(24).required()
  })
};