import React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, FileCheck, History, AlertTriangle, LogOut } from 'lucide-react';
import cn from '@/utils/cn';
import useAuthStore from '@/store/auth.store';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';

/**
 * Admin layout with sidebar - Only for admin users
 * @returns {JSX.Element}
 */
const AdminLayout = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  // Navigation items - only one Dashboard entry
  const navigation = [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { name: 'Users', href: '/admin/users', icon: Users },
    { name: 'KYC Queue', href: '/admin/kyc', icon: FileCheck },
    { name: 'Audit Logs', href: '/admin/audit', icon: History },
    { name: 'Fraud Alerts', href: '/admin/fraud', icon: AlertTriangle },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Check if the current path is active
  const isActive = (href) => {
    if (href === '/admin') {
      return location.pathname === '/admin';
    }
    return location.pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-surface">
      {/* Sidebar */}
      <aside className="fixed top-0 left-0 h-full w-64 bg-surface-card border-r border-surface-border overflow-y-auto">
        <div className="h-16 flex items-center justify-center border-b border-surface-border">
          <h1 className="text-xl font-bold text-brand-500">Admin Panel</h1>
        </div>

        <nav className="py-6">
          {navigation.map((item) => (
            <button
              key={item.name}
              onClick={() => navigate(item.href)}
              className={cn(
                'w-full flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors',
                isActive(item.href)
                  ? 'bg-brand-500/10 text-brand-500 border-l-2 border-brand-500'
                  : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-elevated'
              )}
            >
              <item.icon size={18} strokeWidth={1.5} />
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-surface-border bg-surface-card">
          <div className="flex items-center gap-3 mb-4">
            <Avatar name={`${user?.firstName} ${user?.lastName}`} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-ink-primary truncate">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-xs text-ink-tertiary truncate">{user?.email}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-status-error hover:text-status-error hover:bg-status-error/10"
            onClick={handleLogout}
          >
            <LogOut size={16} className="mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <div className="ml-64">
        <main className="p-6">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;