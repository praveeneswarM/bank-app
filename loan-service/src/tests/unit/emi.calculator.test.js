import { calculateEMI, generateSchedule, calculatePrepayment } from '../../src/utils/emi.calculator.js';

describe('EMI Calculator', () => {
  describe('calculateEMI', () => {
    it('should calculate EMI correctly', () => {
      const principal = 100000;
      const annualRate = 10;
      const tenure = 12;
      
      const emi = calculateEMI(principal, annualRate, tenure);
      
      // EMI should be around 8791.59 for this example
      expect(emi).toBeCloseTo(8791.59, 2);
    });

    it('should handle zero interest rate', () => {
      const principal = 100000;
      const annualRate = 0;
      const tenure = 12;
      
      const emi = calculateEMI(principal, annualRate, tenure);
      
      expect(emi).toBe(8333.33); // 100000/12
    });
  });

  describe('generateSchedule', () => {
    it('should generate correct schedule', () => {
      const loanId = 'test-loan-id';
      const principal = 100000;
      const annualRate = 10;
      const tenure = 3;
      const startDate = new Date('2024-01-01');
      
      const schedule = generateSchedule(loanId, principal, annualRate, tenure, startDate);
      
      expect(schedule).toHaveLength(3);
      expect(schedule[0]).toMatchObject({
        loan_id: loanId,
        installment_no: 1,
        status: 'pending'
      });
      
      // First month: interest = 100000 * 0.008333 = 833.33
      expect(schedule[0].interest).toBeCloseTo(833.33, 2);
      expect(schedule[0].principal).toBeCloseTo(7958.26, 2);
    });
  });

  describe('calculatePrepayment', () => {
    it('should calculate full prepayment correctly', () => {
      const outstanding = 50000;
      const remainingMonths = 10;
      const annualRate = 10;
      const prepaymentAmount = 50000;
      
      const result = calculatePrepayment(outstanding, remainingMonths, annualRate, prepaymentAmount);
      
      expect(result.isClosed).toBe(true);
      expect(result.newOutstanding).toBe(0);
      expect(result.interestSaved).toBeGreaterThan(0);
    });

    it('should calculate partial prepayment correctly', () => {
      const outstanding = 50000;
      const remainingMonths = 10;
      const annualRate = 10;
      const prepaymentAmount = 20000;
      
      const result = calculatePrepayment(outstanding, remainingMonths, annualRate, prepaymentAmount);
      
      expect(result.isClosed).toBe(false);
      expect(result.newOutstanding).toBe(30000);
      expect(result.newEMI).toBeLessThan(calculateEMI(50000, annualRate, remainingMonths));
    });
  });
});