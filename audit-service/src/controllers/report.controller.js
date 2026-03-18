import ReportService from '../services/report.service.js';
import logger from '../config/logger.js';

export const getTransactionReport = async (req, res, next) => {
  try {
    const { month } = req.query;
    
    if (!month) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_PARAMETER',
          message: 'Month parameter is required'
        }
      });
    }
    
    const report = await ReportService.generateTransactionReport(month);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${report.filename}"`);
    res.send(report.csv);
  } catch (error) {
    next(error);
  }
};

export const getLoginReport = async (req, res, next) => {
  try {
    const failed = req.query.type === 'failed';
    const report = await ReportService.generateLoginReport(failed);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${report.filename}"`);
    res.send(report.csv);
  } catch (error) {
    next(error);
  }
};