import apiClient from './client';

/**
 * Get notifications
 */
export const getNotifications = async ({ page = 1, limit = 20 } = {}) => {
  const response = await apiClient.get('/notifications', {
    params: { page, limit }
  });
  return response.data;
};

/**
 * Get unread count
 */
export const getUnreadCount = async () => {
  const response = await apiClient.get('/notifications/unread-count');
  return response.data;
};

/**
 * Mark read
 */
export const markRead = async (id) => {
  const response = await apiClient.patch(`/notifications/${id}/read`);
  return response.data;
};

/**
 * Mark all read
 */
export const markAllRead = async () => {
  const response = await apiClient.patch('/notifications/read-all');
  return response.data;
};