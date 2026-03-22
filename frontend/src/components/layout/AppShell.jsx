import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import useUIStore from '@/store/ui.store';
import useAuthStore from '@/store/auth.store';
import { USER_ROLES } from '@/utils/constants';
import cn from '@/utils/cn';

/**
 * Main application layout with sidebar and topbar - Only for regular users
 * @returns {JSX.Element}
 */
const AppShell = () => {
  const { sidebarOpen } = useUIStore();
  const { user } = useAuthStore();

  // If user is admin, don't render this layout (should be handled by routing, but as a safety measure)
  if (user?.role === USER_ROLES.ADMIN) {
    return null;
  }

  return (
    <div className="min-h-screen bg-surface">
      <Sidebar />
      
      <div
        className={cn(
          'transition-all duration-300',
          sidebarOpen ? 'lg:pl-64' : 'lg:pl-20'
        )}
      >
        <TopBar />
        
        <main className="p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AppShell;