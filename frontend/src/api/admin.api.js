import apiClient from './client';

/**
 * Admin API functions
 * @module adminApi
 */

/**
 * Get all users (admin only)
 * @returns {Promise<Array>}
 */
export const getUsers = async () => {
  const response = await apiClient.get('/admin/users');
  // Ensure we return an array
  return Array.isArray(response) ? response : response.data || [];
};

/**
 * Get pending KYC applications (admin only)
 * @returns {Promise<Array>}
 */
export const getKYCPending = async () => {
  const response = await apiClient.get('/admin/kyc/pending');
  return Array.isArray(response) ? response : response.data || [];
};

/**
 * Get audit logs (admin only)
 * @param {Object} params
 * @param {string} params.from
 * @param {string} params.to
 * @param {string} params.userId
 * @param {string} params.action
 * @returns {Promise<Array>}
 */
export const getAuditLogs = async (params) => {
  const response = await apiClient.get('/admin/audit/logs', { params });
  return Array.isArray(response) ? response : response.data || [];
};

/**
 * Get fraud alerts (admin only)
 * @returns {Promise<Array>}
 */
export const getFraudAlerts = async () => {
  const response = await apiClient.get('/admin/fraud/alerts');
  return Array.isArray(response) ? response : response.data || [];
};