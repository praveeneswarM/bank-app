import apiClient from './client';

/**
 * Foreign Exchange API functions
 * @module fxApi
 */

/**
 * Get exchange rates
 * @param {Object} params
 * @param {string} params.base
 * @param {Array<string>} params.symbols
 * @returns {Promise<Object>}
 */
export const getRates = async (params) => {
  const response = await apiClient.get('/fx/rates', { params });
  return response.data;
};

/**
 * Convert currency
 * @param {Object} conversionData
 * @param {number} conversionData.amount
 * @param {string} conversionData.from
 * @param {string} conversionData.to
 * @returns {Promise<Object>}
 */
export const convertCurrency = async (conversionData) => {
  const response = await apiClient.post('/fx/convert', conversionData);
  return response.data;
};

/**
 * Get historical rates
 * @param {Object} params
 * @param {string} params.base
 * @param {string} params.from
 * @param {string} params.to
 * @returns {Promise<Array>}
 */
export const getHistory = async (params) => {
  const response = await apiClient.get('/fx/history', { params });
  return response.data;
};

/**
 * Get supported currencies
 * @returns {Promise<Array>}
 */
export const getSupportedCurrencies = async () => {
  const response = await apiClient.get('/fx/currencies');
  return response.data;
};