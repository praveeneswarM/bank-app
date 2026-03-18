import { Schedule, Loan } from '../models/index.js';
import { calculatePrepayment } from '../utils/emi.calculator.js';
import transactionClient from './transaction.client.js';
import logger from '../config/logger.js';
import { BusinessError, NotFoundError } from '../utils/errors.js';

class EMIService {
  async processDueEmis() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    logger.info('Processing due EMIs', { date: today });
    
    const dueEmis = await Schedule.findDueEmis(today);
    
    const results = {
      processed: 0,
      succeeded: 0,
      failed: 0,
      details: []
    };
    
    for (const emi of dueEmis) {
      try {
        await this.processEMIPayment(emi);
        results.succeeded++;
        results.details.push({
          emiId: emi.id,
          loanId: emi.loan_id,
          status: 'paid'
        });
      } catch (error) {
        logger.error('Failed to process EMI', {
          emiId: emi.id,
          loanId: emi.loan_id,
          error: error.message
        });
        
        // Mark as overdue if payment failed
        await Schedule.markAsOverdue(emi.id);
        
        results.failed++;
        results.details.push({
          emiId: emi.id,
          loanId: emi.loan_id,
          status: 'overdue',
          error: error.message
        });
      }
      
      results.processed++;
    }
    
    logger.info('EMI processing completed', results);
    return results;
  }

  async processEMIPayment(emi) {
    // Debit from user's account
    await transactionClient.createTransaction(
      emi.account_id,
      emi.emi_amount,
      'debit',
      `EMI payment for loan ${emi.loan_id} - Installment ${emi.installment_no}`,
      {
        loanId: emi.loan_id,
        installmentNo: emi.installment_no,
        type: 'emi'
      }
    );
    
    // Mark as paid
    await Schedule.markAsPaid(emi.id);
    
    // Check if loan is fully paid
    const summary = await Schedule.getLoanSummary(emi.loan_id);
    if (summary.outstanding_principal === 0) {
      await Loan.updateStatus(emi.loan_id, 'closed', { closed_at: new Date() });
    }
  }

  async prepayLoan(loanId, amount, userId) {
    const loan = await Loan.findById(loanId);
    
    if (!loan) {
      throw new NotFoundError('Loan');
    }
    
    if (loan.user_id !== userId) {
      throw new BusinessError('Unauthorized to prepay this loan', 'UNAUTHORIZED');
    }
    
    if (loan.status !== 'active') {
      throw new BusinessError('Loan is not active', 'INVALID_LOAN_STATUS');
    }
    
    const schedule = await Schedule.findByLoanId(loanId);
    const summary = await Schedule.getLoanSummary(loanId);
    
    const pendingSchedule = schedule.filter(s => s.status === 'pending' || s.status === 'overdue');
    if (pendingSchedule.length === 0) {
      throw new BusinessError('Loan is already fully paid', 'LOAN_FULLY_PAID');
    }
    
    // Get outstanding principal
    const outstandingPrincipal = summary.outstanding_principal;
    
    if (amount > outstandingPrincipal) {
      throw new BusinessError('Prepayment amount exceeds outstanding principal', 'INVALID_AMOUNT');
    }
    
    // Process prepayment
    const result = calculatePrepayment(
      outstandingPrincipal,
      pendingSchedule.length,
      parseFloat(loan.interest_rate),
      amount
    );
    
    // Create transaction for prepayment
    await transactionClient.createTransaction(
      loan.account_id,
      amount,
      'debit',
      `Prepayment for loan ${loanId}`,
      {
        loanId,
        type: 'prepayment',
        interestSaved: result.interestSaved
      }
    );
    
    if (result.isClosed) {
      // Mark all pending installments as paid
      for (const installment of pendingSchedule) {
        await Schedule.markAsPaid(installment.id);
      }
      
      // Close the loan
      await Loan.updateStatus(loanId, 'closed', { closed_at: new Date() });
    } else {
      // Update remaining schedule with new EMI
      // This is simplified - in production you'd regenerate schedule
      const firstPending = pendingSchedule[0];
      await Loan.update(loanId, { emi_amount: result.newEMI });
      
      // Mark current month's EMI as paid
      await Schedule.markAsPaid(firstPending.id);
    }
    
    return {
      ...result,
      message: result.isClosed ? 'Loan fully paid' : 'Partial prepayment processed'
    };
  }
}

export default new EMIService();