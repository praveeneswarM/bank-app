import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import useUIStore from '@/store/ui.store';
import cn from '@/utils/cn';

/**
 * Main application layout with sidebar and topbar
 * @returns {JSX.Element}
 */
const AppShell = () => {
  const { sidebarOpen } = useUIStore();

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