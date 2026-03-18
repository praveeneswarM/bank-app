import api from './client';

/**
 * Get all accounts for current user
 * @returns {Promise<Array>} List of accounts
 */
export const getAccounts = async () => {
  const response = await api.get('/accounts');
  return response.data;
};

/**
 * Create a new account
 * @param {Object} accountData - Account creation data
 * @returns {Promise<Object>} Created account
 */
export const createAccount = async (accountData) => {
  const response = await api.post('/accounts', accountData);
  return response.data;
};

/**
 * Get account summary (for dashboard)
 * @returns {Promise<Object>} Account summary
 */
export const getAccountSummary = async () => {
  const response = await api.get('/accounts/summary');
  return response.data;
};

/**
 * Get detailed account information
 * @param {string} accountId - Account ID
 * @returns {Promise<Object>} Account details
 */
export const getAccountDetail = async (accountId) => {
  const response = await api.get(`/accounts/${accountId}`);
  return response.data;
};