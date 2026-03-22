import apiClient from './client';

/**
 * KYC API functions
 * @module kycApi
 */

/**
 * Initiate KYC process
 * @returns {Promise<Object>}
 */
export const initiateKYC = async () => {
  return apiClient.post('/kyc/initiate');
};

/**
 * Upload KYC document
 * @param {FormData} formData
 * @returns {Promise<Object>}
 */
export const uploadDocument = async (formData) => {
  return apiClient.post('/kyc/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};

/**
 * Get KYC status
 * @returns {Promise<Object>}
 */
export const getKycStatus = async () => {
  return apiClient.get('/kyc/status');
};

/**
 * Review KYC application (admin only)
 * @param {string} id - KYC application ID
 * @param {Object} data - Review data
 * @param {string} data.status - 'approved' or 'rejected'
 * @param {string} data.reason - Rejection reason (if rejected)
 * @returns {Promise<Object>}
 */
export const reviewKYC = async (id, data) => {
  try {
    const response = await apiClient.patch(`/kyc/${id}/review`, data);
    return response;
  } catch (error) {
    console.error('KYC review error:', error);
    throw error;
  }
};