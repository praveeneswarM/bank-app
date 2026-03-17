import Joi from 'joi';

export const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errorDetails = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      
      const validationError = new Error('Validation error');
      validationError.name = 'ValidationError';
      validationError.details = errorDetails;
      validationError.statusCode = 400;
      
      return next(validationError);
    }
    
    next();
  };
};

// Validation schemas
export const schemas = {
  issueCard: Joi.object({
    accountId: Joi.string().uuid().required(),
    type: Joi.string().valid('debit', 'credit').required(),
    limit: Joi.number().positive().when('type', {
      is: 'credit',
      then: Joi.required(),
      otherwise: Joi.optional()
    })
  }),
  
  updateLimit: Joi.object({
    dailyLimit: Joi.number().positive().optional(),
    monthlyLimit: Joi.number().positive().optional()
  }).min(1),
  
  authorize: Joi.object({
    amount: Joi.number().positive().required(),
    merchant: Joi.string().required(),
    merchantCategory: Joi.string().required(),
    timestamp: Joi.date().iso().default(() => new Date().toISOString())
  })
};