import loanService from '../services/loan.service.js';
import emiService from '../services/emi.service.js';
import logger from '../config/logger.js';
import { ValidationError } from '../utils/errors.js';

export const applyLoan = async (req, res) => {
  const loan = await loanService.applyLoan(req.body, req.user.id);
  
  res.status(201).json({
    success: true,
    data: loan
  });
};

export const getUserLoans = async (req, res) => {
  const { limit, offset } = req.query;
  const loans = await loanService.getUserLoans(req.user.id, limit, offset);
  
  res.json({
    success: true,
    data: loans
  });
};

export const getLoanDetails = async (req, res) => {
  const loan = await loanService.getLoanDetails(
    req.params.id,
    req.user.id,
    req.user.isAdmin
  );
  
  res.json({
    success: true,
    data: loan
  });
};

export const getLoanSchedule = async (req, res) => {
  const schedule = await loanService.getLoanSchedule(
    req.params.id,
    req.user.id,
    req.user.isAdmin
  );
  
  res.json({
    success: true,
    data: schedule
  });
};

export const approveLoan = async (req, res) => {
  const { decision, remarks } = req.body;
  
  const result = await loanService.approveLoan(
    req.params.id,
    req.user.id,
    decision,
    remarks
  );
  
  res.json({
    success: true,
    data: result
  });
};

export const prepayLoan = async (req, res) => {
  const result = await emiService.prepayLoan(
    req.params.id,
    req.body.amount,
    req.user.id
  );
  
  res.json({
    success: true,
    data: result
  });
};

export const manualCronTrigger = async (req, res) => {
  // This should be protected by a cron secret
  const authHeader = req.headers.authorization;
  if (!authHeader || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    throw new ValidationError('Invalid cron secret');
  }
  
  const result = await emiService.processDueEmis();
  
  res.json({
    success: true,
    data: result
  });
};