import apiClient from './client';

/**
 * Transactions API functions
 * @module transactionsApi
 */

/**
 * Get transactions with filters
 * @param {Object} params
 * @param {string} params.accountId
 * @param {number} params.page
 * @param {number} params.limit
 * @param {string} params.from
 * @param {string} params.to
 * @param {string} params.type
 * @returns {Promise<Object>}
 */
export const getTransactions = async (limit = 5) => {
  const response = await api.get('/transactions', {
    params: { limit }
  });
  return response.data;
};

/**
 * Get single transaction
 * @param {string} transactionId
 * @returns {Promise<Object>}
 */
export const getTransaction = async (transactionId) => {
  const response = await apiClient.get(`/transactions/${transactionId}`);
  return response.data;
};

/**
 * Transfer between accounts (internal)
 * @param {Object} transferData
 * @param {string} transferData.fromAccountId
 * @param {string} transferData.toAccountId
 * @param {number} transferData.amount
 * @param {string} transferData.description
 * @returns {Promise<Object>}
 */
export const internalTransfer = async (transferData) => {
  const response = await apiClient.post('/transactions/transfer', transferData);
  return response.data;
};

/**
 * Get account statement
 * @param {Object} params
 * @param {string} params.accountId
 * @param {string} params.month
 * @returns {Promise<Blob>}
 */
export const getStatement = async ({ accountId, month }) => {
  const response = await apiClient.get('/transactions/statement', {
    params: {
      accountId,
      month,
    },
    responseType: 'blob',
  });
  return response.data;
};