import React from 'react';
import PropTypes from 'prop-types';
import { formatDistanceToNow } from 'date-fns';
import { Bell, CheckCircle, AlertTriangle, Info, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui';
import cn from '@/utils/cn';

/**
 * Notification item component
 */
export function NotificationItem({ notification, onMarkRead }) {
  const getIcon = () => {
    switch (notification.type) {
      case 'success':
        return <CheckCircle size={18} className="text-status-success" />;
      case 'error':
        return <XCircle size={18} className="text-status-error" />;
      case 'warning':
        return <AlertTriangle size={18} className="text-status-warning" />;
      case 'info':
        return <Info size={18} className="text-status-info" />;
      default:
        return <Bell size={18} className="text-brand-500" />;
    }
  };

  const getBgColor = () => {
    switch (notification.type) {
      case 'success':
        return 'bg-status-success/10';
      case 'error':
        return 'bg-status-error/10';
      case 'warning':
        return 'bg-status-warning/10';
      case 'info':
        return 'bg-status-info/10';
      default:
        return 'bg-brand-500/10';
    }
  };

  return (
    <div
      className={cn(
        'p-4 rounded-lg transition-colors cursor-pointer hover:bg-surface-elevated',
        !notification.read && 'bg-surface-elevated/50',
        notification.read && 'opacity-60'
      )}
      onClick={() => !notification.read && onMarkRead(notification.id)}
    >
      <div className="flex gap-3">
        <div className={cn('p-2 rounded-lg', getBgColor())}>
          {getIcon()}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between mb-1">
            <h4 className="text-sm font-medium text-ink-primary">
              {notification.title}
            </h4>
            {!notification.read && (
              <Badge variant="info" size="sm">New</Badge>
            )}
          </div>
          
          <p className="text-sm text-ink-secondary mb-2">
            {notification.message}
          </p>
          
          <p className="text-xs text-ink-tertiary">
            {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
          </p>
        </div>
      </div>
    </div>
  );
}

NotificationItem.propTypes = {
  notification: PropTypes.shape({
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    message: PropTypes.string.isRequired,
    type: PropTypes.string.isRequired,
    read: PropTypes.bool.isRequired,
    createdAt: PropTypes.string.isRequired,
  }).isRequired,
  onMarkRead: PropTypes.func,
};