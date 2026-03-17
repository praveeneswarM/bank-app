import Joi from 'joi';

export const validateUserUpdate = Joi.object({
  full_name: Joi.string().min(2).max(255),
  phone: Joi.string().pattern(/^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,4}[-\s.]?[0-9]{1,9}$/).allow(null, ''),
  date_of_birth: Joi.date().iso().max('now').allow(null),
  address: Joi.object({
    street: Joi.string().max(255),
    city: Joi.string().max(100),
    state: Joi.string().max(100),
    zip: Joi.string().max(20),
    country: Joi.string().max(100)
  }).allow(null),
  preferences: Joi.object({
    language: Joi.string().default('en'),
    timezone: Joi.string(),
    notifications: Joi.object({
      email: Joi.boolean().default(true),
      sms: Joi.boolean().default(false),
      push: Joi.boolean().default(true)
    }),
    theme: Joi.string().valid('light', 'dark', 'system').default('system')
  }).allow(null)
}).min(1);

export const validateUserId = Joi.object({
  id: Joi.string().uuid().required()
});

export const validatePagination = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  kycStatus: Joi.string().valid('pending', 'verified', 'rejected')
});

export const validateStatusUpdate = Joi.object({
  is_active: Joi.boolean().required()
});

export const validateUserRegisteredEvent = Joi.object({
  id: Joi.string().uuid().required(),
  auth_id: Joi.string().uuid().required(),
  email: Joi.string().email().required(),
  full_name: Joi.string().required(),
  timestamp: Joi.date().iso().required()
});

export const validateKycEvent = Joi.object({
  userId: Joi.string().uuid().required(),
  status: Joi.string().valid('verified', 'rejected').required(),
  timestamp: Joi.date().iso().required()
});