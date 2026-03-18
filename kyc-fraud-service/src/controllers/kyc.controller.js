import Joi from 'joi';
import kycService from '../services/kyc.service.js';
import logger from '../config/logger.js';
import { KYC_STATUS } from '../utils/constants.js';

export const initiateKYC = async (req, res) => {
  const schema = Joi.object({
    documentType: Joi.string().valid('passport', 'driving_license', 'national_id').required(),
    country: Joi.string().length(2).required(),
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: error.details[0].message }
    });
  }

  const kyc = await kycService.initiateKYC(req.user.id, value);
  
  logger.info('KYC initiated', { userId: req.user.id, kycId: kyc.id });
  
  res.status(201).json({
    success: true,
    data: kyc
  });
};

export const uploadDocument = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: { code: 'NO_FILE', message: 'No document uploaded' }
    });
  }

  const schema = Joi.object({
    documentSide: Joi.string().valid('front', 'back', 'both').required(),
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: error.details[0].message }
    });
  }

  try {
    const document = await kycService.uploadDocument(
      req.user.id,
      req.file,
      value.documentSide
    );

    logger.info('Document uploaded', { 
      userId: req.user.id, 
      documentId: document.id,
      filename: req.file.filename 
    });

    res.json({
      success: true,
      data: document
    });
  } catch (error) {
    if (error.message === 'KYC process not initiated') {
      return res.status(400).json({
        success: false,
        error: { code: 'KYC_NOT_INITIATED', message: error.message }
      });
    }
    throw error;
  }
};

export const getKYCStatus = async (req, res) => {
  const status = await kycService.getKYCStatus(req.user.id);
  
  res.json({
    success: true,
    data: status
  });
};

export const getPendingKYC = async (req, res) => {
  // Check admin role
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Admin access required' }
    });
  }

  const { page = 1, limit = 20 } = req.query;
  const pending = await kycService.getPendingKYC(parseInt(page), parseInt(limit));
  
  res.json({
    success: true,
    data: pending
  });
};

export const reviewKYC = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Admin access required' }
    });
  }

  const schema = Joi.object({
    decision: Joi.string().valid('approved', 'rejected').required(),
    remarks: Joi.string().optional(),
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: error.details[0].message }
    });
  }

  const kyc = await kycService.reviewKYC(req.params.id, value.decision, value.remarks, req.user.id);
  
  logger.info('KYC reviewed', { 
    kycId: req.params.id, 
    decision: value.decision,
    reviewerId: req.user.id 
  });

  res.json({
    success: true,
    data: kyc
  });
};