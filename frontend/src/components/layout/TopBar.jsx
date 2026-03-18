import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Bell, User } from 'lucide-react';
import useUIStore from '@/store/ui.store';
import useAuthStore from '@/store/auth.store';
import useNotifications from '@/hooks/useNotifications';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import cn from '@/utils/cn';

/**
 * Top bar with page title and actions
 * @returns {JSX.Element}
 */
const TopBar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { toggleSidebar } = useUIStore();
  const { user } = useAuthStore();
  const { unreadCount } = useNotifications();

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'Dashboard';
    return path.charAt(1).toUpperCase() + path.slice(2);
  };

  return (
    <header className="h-16 bg-surface-card border-b border-surface-border sticky top-0 z-30">
      <div className="h-full px-4 md:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={toggleSidebar}
            className="p-2 rounded-md hover:bg-surface-elevated text-ink-secondary lg:hidden"
          >
            <Menu size={20} />
          </button>
          <h1 className="text-xl font-semibold text-ink-primary">{getPageTitle()}</h1>
        </div>

        <div className="flex items-center gap-2">
          {/* Notifications */}
          <Button
            variant="ghost"
            size="sm"
            className="relative"
            onClick={() => navigate('/profile?tab=notifications')}
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-status-error rounded-full" />
            )}
          </Button>

          {/* User menu - mobile */}
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden"
            onClick={() => navigate('/profile')}
          >
            <Avatar name={`${user?.firstName} ${user?.lastName}`} size="sm" />
          </Button>

          {/* User menu - desktop */}
          <div className="hidden lg:flex items-center gap-3 pl-2 border-l border-surface-border">
            <span className="text-sm text-ink-secondary">
              {user?.firstName} {user?.lastName}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="p-0"
              onClick={() => navigate('/profile')}
            >
              <Avatar name={`${user?.firstName} ${user?.lastName}`} size="sm" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopBar;