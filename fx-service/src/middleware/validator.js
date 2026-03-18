import logger from '../config/logger.js';

export const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.query);
    
    if (error) {
      logger.warn('Validation error', {
        requestId: req.id,
        path: req.path,
        errors: error.details.map(d => d.message),
      });

      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: error.details[0].message,
        },
      });
    }
    
    next();
  };
};