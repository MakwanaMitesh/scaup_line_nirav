import React, { useEffect, useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';

const COLLAPSE_KEY = 'scaup_admin_sidebar_collapsed';

export default function AdminLayout({
  breadcrumbs = ["Dashboard"],
  searchValue = "",
  onSearchChange,
  actions,
  children
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
  }, [collapsed]);

  // Desktop: collapse to icons. Small screens: open/close the drawer.
  const handleToggle = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) setCollapsed((v) => !v);
    else setSidebarOpen((v) => !v);
  };

  return (
    <div className="flex min-h-screen bg-[#FAFBFC]">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} collapsed={collapsed} />

      <div className={`flex-1 min-w-0 flex flex-col min-h-screen transition-[margin] duration-200 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'}`}>
        <Header
          breadcrumbs={breadcrumbs}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          onToggleSidebar={handleToggle}
          collapsed={collapsed}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Page tools (filters, sort, view switch) passed by the page */}
          {actions && <div className="flex flex-wrap items-center justify-end gap-2 -mb-2">{actions}</div>}
          {children}
        </main>
      </div>
    </div>
  );
}
