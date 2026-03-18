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
  const response = await apiClient.post('/kyc/initiate');
  return response.data;
};

/**
 * Upload KYC document
 * @param {FormData} formData
 * @returns {Promise<Object>}
 */
export const uploadDocument = async (formData) => {
  const response = await apiClient.post('/kyc/documents', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

/**
 * Get KYC status
 * @returns {Promise<Object>}
 */
export const getKycStatus = async () => {
  const response = await apiClient.get('/kyc/status');
  return response.data;
};