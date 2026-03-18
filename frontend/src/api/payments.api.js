import apiClient from './client';

/**
 * Payments API functions
 * @module paymentsApi
 */

/**
 * Transfer to external account
 * @param {Object} transferData
 * @param {string} transferData.fromAccountId
 * @param {string} transferData.toAccountNumber
 * @param {string} transferData.toAccountName
 * @param {number} transferData.amount
 * @param {string} transferData.description
 * @param {string} transferData.scheduledDate
 * @returns {Promise<Object>}
 */
export const transfer = async (transferData) => {
  const response = await apiClient.post('/payments/transfer', transferData);
  return response.data;
};

/**
 * Pay a bill
 * @param {Object} billData
 * @param {string} billData.fromAccountId
 * @param {string} billData.payeeId
 * @param {number} billData.amount
 * @param {string} billData.scheduledDate
 * @param {string} billData.memo
 * @returns {Promise<Object>}
 */
export const billPay = async (billData) => {
  const response = await apiClient.post('/payments/bill-pay', billData);
  return response.data;
};

/**
 * Get payment history
 * @param {Object} params
 * @param {number} params.page
 * @param {number} params.limit
 * @param {string} params.from
 * @param {string} params.to
 * @returns {Promise<Array>}
 */
export const getPaymentHistory = async (params = {}) => {
  const response = await apiClient.get('/payments/history', { params });
  
  // Handle different response formats to always return an array
  const data = response.data;
  
  if (Array.isArray(data)) {
    return data;
  }
  
  if (data?.data && Array.isArray(data.data)) {
    return data.data;
  }
  
  if (data?.payments && Array.isArray(data.payments)) {
    return data.payments;
  }
  
  if (data?.results && Array.isArray(data.results)) {
    return data.results;
  }
  
  console.warn('Unexpected payment history format:', data);
  return [];
};

/**
 * Get single payment
 * @param {string} paymentId
 * @returns {Promise<Object>}
 */
export const getPayment = async (paymentId) => {
  const response = await apiClient.get(`/payments/${paymentId}`);
  return response.data;
};

/**
 * Cancel scheduled payment
 * @param {string} paymentId
 * @returns {Promise<void>}
 */
export const cancelPayment = async (paymentId) => {
  const response = await apiClient.post(`/payments/${paymentId}/cancel`);
  return response.data;
};