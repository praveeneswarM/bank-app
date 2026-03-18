import AuditService from '../services/audit.service.js';
import { getPaginationParams } from '../utils/pagination.js';
import logger from '../config/logger.js';

export const getAuditLogs = async (req, res, next) => {
  try {
    const filters = {
      userId: req.query.userId,
      action: req.query.action,
      from: req.query.from,
      to: req.query.to,
      search: req.query.search
    };
    
    const pagination = getPaginationParams(req.query);
    
    const result = await AuditService.getAuditLogs(filters, pagination);
    
    logger.info('Audit logs fetched', { 
      userId: req.user?.id,
      count: result.data.length 
    });
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

export const getAuditEntryById = async (req, res, next) => {
  try {
    const entry = await AuditService.getAuditEntryById(req.params.id);
    
    res.json({
      success: true,
      data: entry
    });
  } catch (error) {
    next(error);
  }
};