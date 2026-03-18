import apiClient from './client';

/**
 * Cards API functions
 * @module cardsApi
 */

/**
 * Get all cards for current user
 * @returns {Promise<Array>}
 */
export const getCards = async () => {
  const response = await apiClient.get('/cards');
  return response.data;
};

/**
 * Issue a new card
 * @param {Object} cardData
 * @param {string} cardData.cardType
 * @param {string} cardData.accountId
 * @param {string} cardData.cardholderName
 * @param {Object} cardData.shippingAddress
 * @returns {Promise<Object>}
 */
export const issueCard = async (cardData) => {
  const response = await apiClient.post('/cards/issue', cardData);
  return response.data;
};

/**
 * Freeze/unfreeze card
 * @param {string} cardId
 * @param {boolean} freeze
 * @returns {Promise<Object>}
 */
export const freezeCard = async (cardId, freeze) => {
  const response = await apiClient.patch(`/cards/${cardId}/freeze`, { freeze });
  return response.data;
};

/**
 * Set card spending limit
 * @param {string} cardId
 * @param {Object} limitData
 * @param {number} limitData.amount
 * @param {string} limitData.period
 * @returns {Promise<Object>}
 */
export const setLimit = async (cardId, limitData) => {
  const response = await apiClient.patch(`/cards/${cardId}/limit`, limitData);
  return response.data;
};

/**
 * Get card transactions
 * @param {string} cardId
 * @param {Object} params
 * @param {number} params.page
 * @param {number} params.limit
 * @returns {Promise<Object>}
 */
export const getCardTransactions = async (cardId, params) => {
  const response = await apiClient.get(`/cards/${cardId}/transactions`, { params });
  return response.data;
};

/**
 * Report a card as lost or stolen
 * @param {string} cardId
 * @returns {Promise<Object>}
 */
export const reportLost = async (cardId) => {
  const response = await apiClient.post(`/cards/${cardId}/report-lost`);
  return response.data;
};