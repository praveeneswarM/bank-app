import Joi from 'joi';

export const userIdSchema = Joi.string().uuid().required();

export const transactionSchema = Joi.object({
  userId: Joi.string().uuid().required(),
  amount: Joi.number().positive().precision(2).required(),
  currency: Joi.string().length(3).uppercase().required(),
  beneficiaryId: Joi.string().uuid().required(),
  timestamp: Joi.date().iso().default(() => new Date())
});

export const kycInitiateSchema = Joi.object({
  documentType: Joi.string().valid('passport', 'driving_license', 'national_id').required(),
  country: Joi.string().length(2).uppercase().required()
});

export const kycReviewSchema = Joi.object({
  decision: Joi.string().valid('approved', 'rejected').required(),
  remarks: Joi.string().max(500).optional()
});