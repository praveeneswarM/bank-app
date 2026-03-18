import apiClient from './client';

/**
 * Audit API functions (admin only)
 * @module auditApi
 */

/**
 * Get audit logs
 * @param {Object} params
 * @param {number} params.page
 * @param {number} params.limit
 * @param {string} params.from
 * @param {string} params.to
 * @param {string} params.userId
 * @param {string} params.action
 * @returns {Promise<Object>}
 */
export const getLogs = async (params) => {
  const response = await apiClient.get('/audit/logs', { params });
  return response.data;
};

/**
 * Generate audit report
 * @param {Object} params
 * @param {string} params.from
 * @param {string} params.to
 * @param {string} params.format
 * @returns {Promise<Blob>}
 */
export const getReport = async (params) => {
  const response = await apiClient.get('/audit/report', {
    params,
    responseType: 'blob',
  });
  return response.data;
};