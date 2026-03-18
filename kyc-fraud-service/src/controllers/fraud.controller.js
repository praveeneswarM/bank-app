import Joi from 'joi';
import fraudService from '../services/fraud.service.js';
import logger from '../config/logger.js';

export const checkTransaction = async (req, res) => {
  const schema = Joi.object({
    userId: Joi.string().uuid().required(),
    amount: Joi.number().positive().required(),
    currency: Joi.string().length(3).required(),
    beneficiaryId: Joi.string().uuid().required(),
    timestamp: Joi.date().iso().default(() => new Date()),
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: error.details[0].message }
    });
  }

  const result = await fraudService.checkTransaction(value);
  
  if (result.flagged) {
    logger.warn('Transaction flagged for fraud', { 
      transaction: value,
      alerts: result.alerts 
    });
  }

  res.json({
    success: true,
    data: result
  });
};

export const getFraudAlerts = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Admin access required' }
    });
  }

  const { page = 1, limit = 20, severity, status } = req.query;
  const filters = {};
  
  if (severity) filters.severity = severity;
  if (status) filters.status = status;

  const alerts = await fraudService.getFraudAlerts(
    parseInt(page), 
    parseInt(limit), 
    filters
  );

  res.json({
    success: true,
    data: alerts
  });
};

export const resolveAlert = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Admin access required' }
    });
  }

  const schema = Joi.object({
    resolution: Joi.string().valid('false_positive', 'confirmed_fraud', 'investigating').required(),
    notes: Joi.string().optional(),
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: error.details[0].message }
    });
  }

  const alert = await fraudService.resolveAlert(
    req.params.id, 
    value.resolution, 
    value.notes,
    req.user.id
  );

  logger.info('Fraud alert resolved', { 
    alertId: req.params.id, 
    resolution: value.resolution,
    reviewerId: req.user.id 
  });

  res.json({
    success: true,
    data: alert
  });
};