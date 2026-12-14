import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Box,
  Users,
  MessageSquare,
  FileText,
  ShoppingCart,
  BarChart2,
  Settings,
  ChevronDown,
  LogOut,
  X,
  LayoutTemplate,
  Info,
  ShieldCheck,
  Briefcase,
  ScrollText
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { features } from '../config/features';

const SECTIONS = [
  {
    key: 'overview',
    label: 'OVERVIEW',
    fixed: true,
    items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }]
  },
  {
    key: 'business',
    label: 'BUSINESS MANAGEMENT',
    items: [
      { to: '/categories', label: 'Categories', icon: Box },
      { to: '/customers', label: 'Customers', icon: Users },
      { to: '/enquiries', label: 'Enquiries', icon: MessageSquare },
      { to: '/quotations', label: 'Quotations', icon: FileText },
      // Orders: switched off for now (config/features.js)
      ...(features.orders ? [{ to: '/orders', label: 'Orders', icon: ShoppingCart, badge: true }] : [])
    ]
  },
  {
    key: 'content',
    label: 'CONTENT MANAGEMENT',
    items: [
      { to: '/home-page', label: 'Home Page', icon: LayoutTemplate },
      { to: '/about-page', label: 'About Page', icon: Info },
      { to: '/our-work-page', label: 'Our Work', icon: Briefcase },
      { to: '/privacy-page', label: 'Privacy & Policies', icon: ShieldCheck },
      { to: '/terms-page', label: 'Terms & Conditions', icon: ScrollText }
    ]
  },
  {
    key: 'reports',
    label: 'REPORTS & SETTINGS',
    items: [
      { to: '/reports', label: 'Reports', icon: BarChart2 },
      { to: '/settings', label: 'Settings', icon: Settings }
    ]
  }
];

export default function Sidebar({ orderBadgeCount = 18, isOpen = false, onClose, collapsed = false }) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const [openSections, setOpenSections] = useState({ business: true, content: true, reports: true });

  // The drawer on small screens is always shown expanded.
  const mini = collapsed && !isOpen;
  const isActive = (path) => location.pathname === path;
  const toggleSection = (key) => setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  const name = user?.name || 'Admin';

  return (
    <>
      {isOpen && (
        <div onClick={onClose} className="fixed inset-0 bg-black/40 z-40 lg:hidden transition-opacity" />
      )}

      <aside
        className={`${mini ? 'lg:w-20' : 'lg:w-64'} w-64 bg-white border-r border-[#EAECF0] flex flex-col justify-between h-screen fixed left-0 top-0 z-50 lg:z-30 select-none transition-all duration-200 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Logo */}
        <div className={`h-16 shrink-0 flex items-center border-b border-[#EAECF0] ${mini ? 'lg:justify-center px-3' : 'justify-between px-5'}`}>
          <Link to="/" aria-label="SCAUP LINE dashboard" className="flex items-center">
            {mini ? (
              <>
                <img src="/scaup-icon.png" alt="SCAUP LINE" className="hidden lg:block h-10 w-10 object-contain" />
                <img src="/scaup-logo.png" alt="SCAUP LINE" className="lg:hidden h-11 w-auto object-contain" />
              </>
            ) : (
              <img src="/scaup-logo.png" alt="SCAUP LINE" className="h-11 w-auto object-contain" />
            )}
          </Link>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-gray-500 hover:bg-gray-100 lg:hidden"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <div className={`flex-1 overflow-y-auto overflow-x-hidden py-5 space-y-6 ${mini ? 'px-3' : 'px-4'}`}>
          {SECTIONS.map((section) => {
            const expanded = section.fixed || mini || openSections[section.key];
            return (
              <div key={section.key}>
                {mini ? (
                  <div className="hidden lg:block mx-auto mb-2 h-px w-8 bg-[#EAECF0] first:hidden" />
                ) : section.fixed ? (
                  <div className="px-2 text-[11px] font-semibold text-[#667085] tracking-wider mb-2">{section.label}</div>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleSection(section.key)}
                    className="w-full flex items-center justify-between px-2 text-[11px] font-semibold text-[#667085] tracking-wider mb-2 hover:text-[#101828]"
                  >
                    <span>{section.label}</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openSections[section.key] ? 'rotate-180' : ''}`} />
                  </button>
                )}

                {expanded && (
                  <nav className="space-y-1">
                    {section.items.map(({ to, label, icon: Icon, badge }) => (
                      <Link
                        key={to}
                        to={to}
                        title={mini ? label : undefined}
                        className={`relative flex items-center rounded-xl text-xs font-semibold transition-colors ${
                          mini ? 'justify-center p-2.5' : 'gap-3 px-3 py-2'
                        } ${isActive(to) ? 'bg-[#FFF4EE] text-[#FF5C00]' : 'text-[#475467] hover:bg-gray-50'}`}
                      >
                        <Icon className={mini ? 'w-5 h-5' : 'w-4 h-4'} />
                        {!mini && <span className="flex-1 truncate">{label}</span>}
                        {badge && !mini && (
                          <span className="bg-[#FFF4EE] text-[#FF5C00] font-bold text-[11px] px-2 py-0.5 rounded-full border border-[#FF5C00]/20">
                            {orderBadgeCount}
                          </span>
                        )}
                        {badge && mini && (
                          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF5C00]" />
                        )}
                      </Link>
                    ))}
                  </nav>
                )}
              </div>
            );
          })}
        </div>

        {/* User */}
        <div className="p-3 border-t border-[#EAECF0]">
          {mini ? (
            <button
              onClick={logout}
              title="Log Out"
              className="w-full flex justify-center p-2.5 text-[#667085] hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          ) : (
            <div className="flex items-center justify-between p-2 rounded-xl hover:bg-gray-50 transition-colors">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 shrink-0 rounded-full bg-[#FFF4EE] text-[#FF5C00] font-bold text-sm flex items-center justify-center ring-2 ring-[#FF5C00]/20">
                  {name.trim().charAt(0).toUpperCase()}
                </div>
                <div className="overflow-hidden">
                  <span className="block font-semibold text-xs text-[#101828] truncate">{name}</span>
                  <span className="block text-[11px] text-[#667085] truncate">Admin</span>
                </div>
              </div>
              <button
                onClick={logout}
                title="Log Out"
                className="p-1.5 text-[#667085] hover:text-red-600 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
