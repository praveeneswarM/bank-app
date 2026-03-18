import React from 'react';
import PropTypes from 'prop-types';
import { Bell } from 'lucide-react';
import { Card, Button, EmptyState, Skeleton } from '@/components/ui';
import { NotificationItem } from './NotificationItem';

/**
 * Notification list component
 */
export function NotificationList({ notifications, isLoading, onMarkRead, onMarkAllRead }) {
  if (isLoading) {
    return (
      <Card className="p-5">
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      </Card>
    );
  }

  if (!notifications?.length) {
    return (
      <EmptyState
        icon={Bell}
        title="No notifications"
        description="You're all caught up! Check back later for updates."
      />
    );
  }

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-ink-primary">Notifications</h3>
        {unreadCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onMarkAllRead}>
            Mark all as read
          </Button>
        )}
      </div>

      <div className="space-y-2">
        {notifications.map((notification) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            onMarkRead={onMarkRead}
          />
        ))}
      </div>

      {unreadCount > 0 && (
        <p className="text-xs text-ink-secondary text-center mt-4">
          You have {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
        </p>
      )}
    </Card>
  );
}

NotificationList.propTypes = {
  notifications: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      title: PropTypes.string.isRequired,
      message: PropTypes.string.isRequired,
      type: PropTypes.string.isRequired,
      read: PropTypes.bool.isRequired,
      createdAt: PropTypes.string.isRequired,
    })
  ),
  isLoading: PropTypes.bool,
  onMarkRead: PropTypes.func.isRequired,
  onMarkAllRead: PropTypes.func.isRequired,
};