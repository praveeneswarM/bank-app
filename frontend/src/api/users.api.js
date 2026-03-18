import apiClient from './client';

/**
 * Users API functions
 * @module usersApi
 */

/**
 * Get current user profile
 * @returns {Promise<Object>}
 */
export const getMe = async () => {
  const response = await apiClient.get('/users/me');
  return response.data;
};

/**
 * Update user profile
 * @param {Object} profileData
 * @returns {Promise<Object>}
 */
export const updateProfile = async (profileData) => {
  const response = await apiClient.put('/users/me', profileData);
  return response.data;
};

/**
 * Upload user avatar
 * @param {FormData} formData
 * @returns {Promise<Object>}
 */
export const uploadAvatar = async (formData) => {
  const response = await apiClient.post('/users/me/avatar', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};