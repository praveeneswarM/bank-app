import Joi from 'joi';
import { HTTP_STATUS, ERROR_CODES } from '../config/constants.js';

export const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => detail.message);
      
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        error: {
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'Validation failed',
          details: errors
        }
      });
    }

    next();
  };
};

// Example schemas
export const schemas = {
  healthCheck: Joi.object({
    // No body expected for health check
  })
};