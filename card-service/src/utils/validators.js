import Joi from 'joi';

export const validateUUID = (id, fieldName = 'id') => {
  const schema = Joi.string().uuid().required();
  const { error } = schema.validate(id);
  
  if (error) {
    const err = new Error(`Invalid ${fieldName} format`);
    err.name = 'ValidationError';
    err.statusCode = 400;
    throw err;
  }
  
  return true;
};

export const validatePagination = (page, limit) => {
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 20;
  
  if (pageNum < 1) {
    throw new Error('Page must be greater than 0');
  }
  
  if (limitNum < 1 || limitNum > 100) {
    throw new Error('Limit must be between 1 and 100');
  }
  
  return { page: pageNum, limit: limitNum };
};

export const maskPAN = (pan) => {
  if (!pan || pan.length < 4) return pan;
  return '************' + pan.slice(-4);
};