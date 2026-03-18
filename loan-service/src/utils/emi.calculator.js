/**
 * Calculate EMI using standard formula: EMI = P * r * (1+r)^n / ((1+r)^n - 1)
 * @param {number} principal - Loan amount
 * @param {number} annualRate - Annual interest rate in percentage
 * @param {number} tenureMonths - Loan tenure in months
 * @returns {number} - EMI amount
 */
export const calculateEMI = (principal, annualRate, tenureMonths) => {
  const monthlyRate = annualRate / (12 * 100); // Convert annual % to monthly decimal
  const emi = principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths) / 
              (Math.pow(1 + monthlyRate, tenureMonths) - 1);
  return Math.round(emi * 100) / 100; // Round to 2 decimal places
};

/**
 * Generate repayment schedule
 * @param {string} loanId - Loan ID
 * @param {number} principal - Loan amount
 * @param {number} annualRate - Annual interest rate
 * @param {number} tenureMonths - Tenure in months
 * @param {Date} startDate - Disbursement date
 * @returns {Array} - Schedule entries
 */
export const generateSchedule = (loanId, principal, annualRate, tenureMonths, startDate) => {
  const monthlyRate = annualRate / (12 * 100);
  const emi = calculateEMI(principal, annualRate, tenureMonths);
  const schedule = [];
  
  let balance = principal;
  const start = new Date(startDate);
  
  for (let i = 1; i <= tenureMonths; i++) {
    const interest = balance * monthlyRate;
    const principalComponent = emi - interest;
    balance = balance - principalComponent;
    
    // Calculate due date (same day next month)
    const dueDate = new Date(start);
    dueDate.setMonth(dueDate.getMonth() + i);
    
    schedule.push({
      loan_id: loanId,
      installment_no: i,
      due_date: dueDate,
      emi_amount: Math.round(emi * 100) / 100,
      principal: Math.round(principalComponent * 100) / 100,
      interest: Math.round(interest * 100) / 100,
      balance: Math.max(0, Math.round(balance * 100) / 100),
      status: 'pending'
    });
  }
  
  return schedule;
};

/**
 * Calculate prepayment amount with interest adjustment
 * @param {number} outstandingPrincipal - Current outstanding principal
 * @param {number} remainingMonths - Remaining tenure
 * @param {number} annualRate - Annual interest rate
 * @param {number} prepaymentAmount - Amount being prepaid
 * @returns {Object} - New outstanding and schedule adjustment
 */
export const calculatePrepayment = (outstandingPrincipal, remainingMonths, annualRate, prepaymentAmount) => {
  const monthlyRate = annualRate / (12 * 100);
  
  // Calculate interest saved
  const interestSaved = prepaymentAmount * monthlyRate * remainingMonths;
  
  // New outstanding after prepayment
  const newOutstanding = Math.max(0, outstandingPrincipal - prepaymentAmount);
  
  // Recalculate EMI if needed
  const newEMI = newOutstanding > 0 ? 
    calculateEMI(newOutstanding, annualRate, remainingMonths) : 0;
  
  return {
    newOutstanding,
    interestSaved,
    newEMI,
    isClosed: newOutstanding === 0
  };
};