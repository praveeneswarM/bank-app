import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  CreditCard,
  ArrowLeftRight,
  Send,
  FileText,
  User,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from 'lucide-react';
import cn from '@/utils/cn';
import useUIStore from '@/store/ui.store';
import useAuthStore from '@/store/auth.store';
import Avatar from '@/components/ui/Avatar';
import { USER_ROLES } from '@/utils/constants';

/**
 * Sidebar navigation component - only for regular users
 * @returns {JSX.Element}
 */
const Sidebar = () => {
  const { sidebarOpen, toggleSidebar } = useUIStore();
  const { user, logout } = useAuthStore();

  // Debug log to verify admin users don't see this sidebar
  console.log('Sidebar render - User role:', user?.role, 'Is Admin:', user?.role === USER_ROLES.ADMIN);

  // If user is admin, don't show this sidebar at all
  if (user?.role === USER_ROLES.ADMIN) {
    console.log('Admin user detected, returning null from Sidebar');
    return null;
  }

  const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Accounts', href: '/accounts', icon: CreditCard },
    { name: 'Transactions', href: '/transactions', icon: ArrowLeftRight },
    { name: 'Payments', href: '/payments', icon: Send },
    { name: 'Loans', href: '/loans', icon: FileText },
    { name: 'Cards', href: '/cards', icon: CreditCard },
    { name: 'Profile', href: '/profile', icon: User },
  ];

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full bg-surface-card border-r border-surface-border z-50 transition-all duration-300',
          sidebarOpen ? 'w-64' : 'w-20'
        )}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-surface-border">
            {sidebarOpen ? (
              <span className="text-xl font-bold text-brand-500">NeoBank</span>
            ) : (
              <span className="text-2xl font-bold text-brand-500 mx-auto">N</span>
            )}
            <button
              onClick={toggleSidebar}
              className="p-1.5 rounded-md hover:bg-surface-elevated text-ink-tertiary hover:text-ink-primary lg:flex hidden"
            >
              {sidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 py-6 overflow-y-auto">
            {navigation.map((item) => (
              <NavLink
                key={item.name}
                to={item.href}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 mx-2 px-3 py-2 rounded-md transition-colors',
                    isActive
                      ? 'bg-brand-500/10 text-brand-400 border-l-2 border-brand-500'
                      : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-elevated'
                  )
                }
              >
                <item.icon size={20} strokeWidth={1.5} />
                {sidebarOpen && <span>{item.name}</span>}
              </NavLink>
            ))}
          </nav>

          {/* User info */}
          {sidebarOpen && user && (
            <div className="p-4 border-t border-surface-border">
              <div className="flex items-center gap-3 mb-4">
                <Avatar name={`${user.firstName} ${user.lastName}`} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-ink-primary truncate">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-xs text-ink-tertiary truncate">{user.email}</p>
                </div>
              </div>
              <button
                onClick={logout}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-ink-secondary hover:text-status-error hover:bg-status-error/10 rounded-md transition-colors"
              >
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;