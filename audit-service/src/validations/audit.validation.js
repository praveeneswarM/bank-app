import Joi from 'joi';

export const auditLogsQuerySchema = Joi.object({
  userId: Joi.string().uuid(),
  action: Joi.string().max(60),
  from: Joi.date().iso(),
  to: Joi.date().iso(),
  search: Joi.string().max(255),
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100)
});