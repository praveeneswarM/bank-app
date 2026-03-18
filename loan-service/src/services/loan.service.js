import { Loan, Schedule } from '../models/index.js';
import { calculateEMI, generateSchedule } from '../utils/emi.calculator.js';
import transactionClient from './transaction.client.js';
import logger from '../config/logger.js';
import { BusinessError, NotFoundError } from '../utils/errors.js';

class LoanService {
  async applyLoan(loanData, userId) {
    const { accountId, type, amount, tenure_months, purpose, interest_rate } = loanData;
    
    // Verify account belongs to user (optional - can be done via transaction service)
    try {
      await transactionClient.getAccountBalance(accountId);
    } catch (error) {
      throw new BusinessError('Invalid account', 'INVALID_ACCOUNT');
    }
    
    // Calculate EMI
    const emiAmount = calculateEMI(amount, interest_rate, tenure_months);
    
    // Create loan application
    const loan = await Loan.create({
      user_id: userId,
      account_id: accountId,
      type,
      principal: amount,
      interest_rate,
      tenure_months,
      emi_amount: emiAmount,
      status: 'pending'
    });
    
    logger.info('Loan application created', { loanId: loan.id, userId });
    
    return loan;
  }

  async approveLoan(loanId, approverId, decision, remarks = '') {
    const loan = await Loan.findById(loanId);
    
    if (!loan) {
      throw new NotFoundError('Loan');
    }
    
    if (loan.status !== 'pending') {
      throw new BusinessError('Loan is not in pending state', 'INVALID_STATE');
    }
    
    if (decision === 'rejected') {
      const updated = await Loan.updateStatus(loanId, 'rejected', { remarks });
      return { ...updated, approved: false };
    }
    
    if (decision !== 'approved') {
      throw new BusinessError('Invalid decision', 'INVALID_DECISION');
    }
    
    // Process approval
    const disbursementDate = new Date();
    
    // Disburse funds to account via transaction service
    await transactionClient.createTransaction(
      loan.account_id,
      loan.principal,
      'credit',
      `Loan disbursement - ${loan.id}`,
      {
        loanId: loan.id,
        type: 'disbursement'
      }
    );
    
    // Generate EMI schedule
    const schedule = generateSchedule(
      loanId,
      parseFloat(loan.principal),
      parseFloat(loan.interest_rate),
      loan.tenure_months,
      disbursementDate
    );
    
    // Save schedule
    await Schedule.createMany(schedule);
    
    // Update loan status
    const updated = await Loan.updateStatus(loanId, 'active', {
      disbursed_at: disbursementDate,
      approved_by: approverId,
      remarks
    });
    
    logger.info('Loan approved and disbursed', { loanId, amount: loan.principal });
    
    return { ...updated, approved: true, scheduleCount: schedule.length };
  }

  async getLoanDetails(loanId, userId, isAdmin = false) {
    const loan = await Loan.findById(loanId);
    
    if (!loan) {
      throw new NotFoundError('Loan');
    }
    
    // Check authorization
    if (!isAdmin && loan.user_id !== userId) {
      throw new BusinessError('Unauthorized to view this loan', 'UNAUTHORIZED');
    }
    
    // Get schedule summary
    const summary = await Schedule.getLoanSummary(loanId);
    
    return {
      ...loan,
      summary
    };
  }

  async getUserLoans(userId, limit = 20, offset = 0) {
    const loans = await Loan.findByUser(userId, limit, offset);
    return loans;
  }

  async getLoanSchedule(loanId, userId, isAdmin = false) {
    const loan = await Loan.findById(loanId);
    
    if (!loan) {
      throw new NotFoundError('Loan');
    }
    
    if (!isAdmin && loan.user_id !== userId) {
      throw new BusinessError('Unauthorized to view this schedule', 'UNAUTHORIZED');
    }
    
    const schedule = await Schedule.findByLoanId(loanId);
    const summary = await Schedule.getLoanSummary(loanId);
    
    return {
      loan,
      schedule,
      summary
    };
  }

  async checkLoanStatus(loanId) {
    const loan = await Loan.findById(loanId);
    
    if (!loan) {
      throw new NotFoundError('Loan');
    }
    
    const summary = await Schedule.getLoanSummary(loanId);
    
    // Update loan status if fully paid
    if (summary.outstanding_principal === 0 && loan.status === 'active') {
      await Loan.updateStatus(loanId, 'closed', { closed_at: new Date() });
      loan.status = 'closed';
    }
    
    return {
      ...loan,
      summary
    };
  }
}

export default new LoanService();