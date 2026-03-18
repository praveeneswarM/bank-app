import apiClient from './client';

/**
 * Notifications API functions
 * @module notificationsApi
 */

/**
 * Get notifications for current user
 * @param {Object} params
 * @param {number} params.page
 * @param {number} params.limit
 * @returns {Promise<Object>}
 */
export const getNotifications = async (params) => {
  const response = await apiClient.get('/notifications', { params });
  return response.data;
};

/**
 * Mark notification as read
 * @param {string} notificationId
 * @returns {Promise<void>}
 */
export const markRead = async (notificationId) => {
  const response = await apiClient.patch(`/notifications/${notificationId}/read`);
  return response.data;
};

/**
 * Mark all notifications as read
 * @returns {Promise<void>}
 */
export const markAllRead = async () => {
  const response = await apiClient.patch('/notifications/read-all');
  return response.data;
};

/**
 * Get unread notifications count
 * @returns {Promise<number>}
 */
export const getUnreadCount = async () => {
  const response = await apiClient.get('/notifications/unread-count');
  // The response.data might be a number or an object
  return response.data;
};