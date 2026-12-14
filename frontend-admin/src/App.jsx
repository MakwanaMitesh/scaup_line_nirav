import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { features } from './config/features';

// Lazy-loaded Admin Pages for optimal production performance & code splitting
const Dashboard = lazy(() => import('./pages/Dashboard'));
const CategoryManager = lazy(() => import('./pages/CategoryManager'));
const Customers = lazy(() => import('./pages/Customers'));
const Enquiries = lazy(() => import('./pages/Enquiries'));
const Quotations = lazy(() => import('./pages/Quotations'));
const HomePageContent = lazy(() => import('./pages/HomePageContent'));
const AboutPageContent = lazy(() => import('./pages/AboutPageContent'));
const PrivacyPageContent = lazy(() => import('./pages/PrivacyPageContent'));
const TermsPageContent = lazy(() => import('./pages/TermsPageContent'));
const OurWorkContent = lazy(() => import('./pages/OurWorkContent'));
const Reports = lazy(() => import('./pages/Reports'));
const Settings = lazy(() => import('./pages/Settings'));
const Login = lazy(() => import('./pages/Login'));

function PageLoader() {
  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-3 border-[#FF5C00]/20 border-t-[#FF5C00] rounded-full animate-spin" />
        <span className="text-xs font-semibold text-[#667085]">Loading view...</span>
      </div>
    </div>
  );
}

function ProtectedLayout() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFBFC]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-3 border-[#FF5C00]/20 border-t-[#FF5C00] rounded-full animate-spin" />
          <span className="text-sm font-semibold text-[#344054]">Authenticating Salespro Session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* 1. OVERVIEW */}
        <Route path="/" element={<Dashboard />} />

        {/* 2. BUSINESS MANAGEMENT */}
        <Route path="/categories" element={<CategoryManager />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/enquiries" element={<Enquiries />} />
        <Route path="/quotations" element={<Quotations />} />
        {/* Orders: switched off for now (config/features.js); the address opens the Dashboard */}
        <Route path="/orders" element={features.orders ? <Dashboard /> : <Navigate to="/" replace />} />

        {/* 3. CONTENT MANAGEMENT */}
        <Route path="/category-images" element={<Navigate to="/categories" replace />} />
        <Route path="/our-work-page" element={<OurWorkContent />} />
        <Route path="/portfolio-gallery" element={<Navigate to="/our-work-page" replace />} />

        {/* 4. REPORTS & SETTINGS */}
        <Route path="/home-page" element={<HomePageContent />} />
        <Route path="/about-page" element={<AboutPageContent />} />
        <Route path="/privacy-page" element={<PrivacyPageContent />} />
        <Route path="/terms-page" element={<TermsPageContent />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Settings />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  const { isAuthenticated } = useAuth();

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />
        <Route path="/*" element={<ProtectedLayout />} />
      </Routes>
    </Suspense>
  );
}
