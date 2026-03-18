import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
} from '@/api/notifications.api';
import { queryKeys } from '@/utils/queryKeys';
import { PAGINATION } from '@/utils/constants';
import toast from 'react-hot-toast';

/**
 * Custom hook for notifications management
 * @returns {Object} Notifications state and methods
 */
const useNotifications = () => {
  const queryClient = useQueryClient();

  // Get notifications
  const {
    data: notificationsData,
    isLoading: isLoadingNotifications,
    error: notificationsError,
    refetch: refetchNotifications,
  } = useQuery({
    queryKey: queryKeys.notifications.list({ page: 1, limit: PAGINATION.DEFAULT_LIMIT }),
    queryFn: () => getNotifications({ page: 1, limit: PAGINATION.DEFAULT_LIMIT }),
    staleTime: 30 * 1000, // 30 seconds
  });

  // Get unread count - FIXED: Simplified select function
  const {
    data: unreadCount = 0,
    isLoading: isLoadingCount,
    refetch: refetchCount,
  } = useQuery({
    queryKey: queryKeys.notifications.unreadCount(),
    queryFn: getUnreadCount,
    staleTime: 30 * 1000, // 30 seconds
    // ✅ FIX: Simplified select to avoid potential issues
    select: (data) => {
      if (data === null || data === undefined) return 0;
      if (typeof data === 'number') return data;
      if (typeof data === 'object') {
        return data.count ?? data.unreadCount ?? data.total ?? 0;
      }
      return 0;
    },
  });

  // Poll for unread count every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refetchCount();
    }, 30000);

    return () => clearInterval(interval);
  }, [refetchCount]);

  // Mark as read mutation
  const markReadMutation = useMutation({
    mutationFn: markRead,
    onSuccess: (_, notificationId) => {
      // FIXED: Update cache properly
      queryClient.setQueryData(
        queryKeys.notifications.list({ page: 1, limit: PAGINATION.DEFAULT_LIMIT }),
        (oldData) => {
          if (!oldData) return oldData;
          
          // Handle different data structures
          const old = oldData.data || oldData;
          
          if (Array.isArray(old)) {
            return old.map((n) =>
              n.id === notificationId ? { ...n, read: true } : n
            );
          }
          
          if (old.notifications && Array.isArray(old.notifications)) {
            return {
              ...oldData,
              notifications: old.notifications.map((n) =>
                n.id === notificationId ? { ...n, read: true } : n
              ),
            };
          }
          
          return oldData;
        }
      );
      refetchCount();
    },
  });

  // Mark all as read mutation
  const markAllReadMutation = useMutation({
    mutationFn: markAllRead,
    onSuccess: () => {
      queryClient.setQueryData(
        queryKeys.notifications.list({ page: 1, limit: PAGINATION.DEFAULT_LIMIT }),
        (oldData) => {
          if (!oldData) return oldData;
          
          // Handle different data structures
          const old = oldData.data || oldData;
          
          if (Array.isArray(old)) {
            return old.map((n) => ({ ...n, read: true }));
          }
          
          if (old.notifications && Array.isArray(old.notifications)) {
            return {
              ...oldData,
              notifications: old.notifications.map((n) => ({ ...n, read: true })),
            };
          }
          
          return oldData;
        }
      );
      queryClient.setQueryData(queryKeys.notifications.unreadCount(), 0);
      toast.success('All notifications marked as read');
    },
  });

  // FIXED: Safely extract notifications
  const notifications = (() => {
    if (!notificationsData) return [];
    if (Array.isArray(notificationsData)) return notificationsData;
    if (notificationsData.notifications && Array.isArray(notificationsData.notifications)) {
      return notificationsData.notifications;
    }
    if (notificationsData.data && Array.isArray(notificationsData.data)) {
      return notificationsData.data;
    }
    return [];
  })();

  return {
    notifications,
    unreadCount,
    isLoading: isLoadingNotifications || isLoadingCount,
    error: notificationsError,
    refetch: refetchNotifications,
    markAsRead: markReadMutation.mutate,
    markAllAsRead: markAllReadMutation.mutate,
    isMarkingAsRead: markReadMutation.isPending,
    isMarkingAllAsRead: markAllReadMutation.isPending,
  };
};

export default useNotifications;