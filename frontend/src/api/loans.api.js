import apiClient from './client';

/**
 * Loans API functions
 * @module loansApi
 */

/**
 * Get all loans for current user
 * @returns {Promise<Array>}
 */
export const getLoans = async () => {
  const response = await apiClient.get('/loans');
  return response.data;
};

/**
 * Apply for a loan
 * @param {Object} loanData
 * @param {string} loanData.loanType
 * @param {number} loanData.amount
 * @param {number} loanData.term
 * @param {string} loanData.purpose
 * @param {string} loanData.employmentStatus
 * @param {number} loanData.annualIncome
 * @returns {Promise<Object>}
 */
export const applyLoan = async (loanData) => {
  const response = await apiClient.post('/loans/apply', loanData);
  return response.data;
};

/**
 * Get single loan details
 * @param {string} loanId
 * @returns {Promise<Object>}
 */
export const getLoan = async (loanId) => {
  const response = await apiClient.get(`/loans/${loanId}`);
  return response.data;
};

/**
 * Get loan repayment schedule
 * @param {string} loanId
 * @returns {Promise<Array>}
 */
export const getSchedule = async (loanId) => {
  const response = await apiClient.get(`/loans/${loanId}/schedule`);
  return response.data;
};

/**
 * Make loan repayment
 * @param {string} loanId
 * @param {Object} repaymentData
 * @param {number} repaymentData.amount
 * @param {string} repaymentData.fromAccountId
 * @returns {Promise<Object>}
 */
export const repayLoan = async (loanId, repaymentData) => {
  const response = await apiClient.post(`/loans/${loanId}/repay`, repaymentData);
  return response.data;
};