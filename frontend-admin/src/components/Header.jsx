import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LogOut, ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import SearchBar from './SearchBar';
import { useAuth } from '../context/AuthContext';

const PAGE_TITLES = {
  '/': ['Overview', 'Dashboard'],
  '/categories': ['Business Management', 'Categories'],
  '/customers': ['Business Management', 'Customers'],
  '/enquiries': ['Business Management', 'Enquiries'],
  '/quotations': ['Business Management', 'Quotations'],
  '/orders': ['Business Management', 'Orders'], // Orders is switched off for now (config/features.js)
  '/home-page': ['Content Management', 'Home Page'],
  '/about-page': ['Content Management', 'About Page'],
  '/our-work-page': ['Content Management', 'Our Work'],
  '/privacy-page': ['Content Management', 'Privacy & Policies'],
  '/terms-page': ['Content Management', 'Terms & Conditions'],
  '/reports': ['Reports & Settings', 'Reports'],
  '/settings': ['Reports & Settings', 'Settings']
};

function ProfileMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const name = user?.name || 'Admin';

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex items-center gap-2.5 rounded-xl py-1.5 pl-1.5 pr-2.5 border transition-colors ${
          open ? 'border-[#D0D5DD] bg-gray-50' : 'border-transparent hover:bg-gray-50'
        }`}
      >
        <span className="w-8 h-8 shrink-0 rounded-full bg-[#FFF4EE] text-[#FF5C00] font-bold text-sm flex items-center justify-center">
          {name.trim().charAt(0).toUpperCase()}
        </span>
        <span className="hidden sm:block text-left leading-tight">
          <span className="block text-xs font-semibold text-[#101828] max-w-[140px] truncate">{name}</span>
          <span className="block text-[11px] text-[#667085]">Admin</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-[#667085] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-60 rounded-xl border border-[#EAECF0] bg-white shadow-lg overflow-hidden z-30">
          <div className="px-4 py-3 border-b border-[#EAECF0]">
            <span className="block text-xs font-semibold text-[#101828] truncate">{name}</span>
            <span className="block text-[11px] text-[#667085] truncate">{user?.email || 'Administrator'}</span>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={logout}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#D92D20] hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      )}
    </div>
  );
}

export default function Header({ breadcrumbs = [], searchValue = "", onSearchChange, onToggleSidebar, collapsed = false }) {
  const { pathname } = useLocation();
  const fromRoute = PAGE_TITLES[pathname];
  const crumbs = breadcrumbs.map((b) => (typeof b === 'string' ? b : b.label));
  const [section, title] = fromRoute || [crumbs.length > 1 ? crumbs[0] : '', crumbs[crumbs.length - 1] || 'Dashboard'];

  return (
    <header className="bg-white/95 backdrop-blur border-b border-[#EAECF0] sticky top-0 z-20 h-16 px-4 sm:px-6 flex items-center gap-3 sm:gap-4">
      {onToggleSidebar && (
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-[#475467] hover:bg-gray-100 hover:text-[#101828] transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
        </button>
      )}

      <div className="min-w-0">
        {section && <span className="hidden sm:block text-[11px] font-medium text-[#667085] leading-none mb-1 truncate">{section}</span>}
        <h1 className="text-lg font-bold text-[#101828] leading-tight truncate">{title}</h1>
      </div>

      <div className="flex-1" />

      {onSearchChange && (
        <div className="hidden sm:block w-48 md:w-72">
          <SearchBar
            value={searchValue}
            onChange={onSearchChange}
            placeholder="Search"
            onClear={() => onSearchChange('')}
          />
        </div>
      )}

      <div className="h-8 w-px bg-[#EAECF0] hidden sm:block" />
      <ProfileMenu />
    </header>
  );
}
