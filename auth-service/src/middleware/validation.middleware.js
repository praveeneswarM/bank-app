import AppError from '../utils/AppError.js';

export const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      throw AppError.badRequest('Validation failed', 'VALIDATION_ERROR');
    }

    req.body = value;
    next();
  };
};