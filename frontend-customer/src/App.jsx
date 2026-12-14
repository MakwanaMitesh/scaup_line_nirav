import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './theme3/Navbar';
import Footer from './theme3/Footer';
import { CartProvider } from './context/CartContext';
import { SettingsProvider } from './context/SettingsContext';

// The site uses the theme 3 (luxury) design. Its own layouts live in
// src/theme3/; the other pages are recoloured by src/themes/theme-3.css,
// which applies because index.html sets <html data-theme="3">.

// Lazy-loaded Customer Pages for lightning fast page loads
const Home = lazy(() => import('./theme3/Home'));
const Services = lazy(() => import('./theme3/Services'));
const CategoryDetail = lazy(() => import('./theme3/CategoryDetail'));
const Portfolio = lazy(() => import('./pages/Portfolio'));
const HowItWorks = lazy(() => import('./pages/HowItWorks'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const FAQ = lazy(() => import('./pages/FAQ'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TermsConditions = lazy(() => import('./pages/TermsConditions'));
const Cart = lazy(() => import('./pages/Cart'));
const EnquiryConfirmation = lazy(() => import('./pages/EnquiryConfirmation'));

// Old theme preview links (/theme-1 … /theme-5) now just open the site.
const OLD_THEME_LINKS = ['1', '2', '3', '4', '5'].map((n) => `/theme-${n}`);

function CustomerPageLoader() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center bg-[#F7F6F2]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border border-[#171717]/20 border-t-[#E76F35] rounded-full animate-spin" />
        <span className="text-[11px] font-mono tracking-widest text-[#686868] uppercase">SCAUP LINE Studio • Loading</span>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <CartProvider>
        <div className="flex flex-col min-h-screen bg-[#F7F6F2] text-[#171717]">
          <Navbar />
          <main className="flex-1">
            <Suspense fallback={<CustomerPageLoader />}>
              <Routes>
                <Route path="/" element={<Home />} />
                {OLD_THEME_LINKS.map((path) => (
                  <Route key={path} path={path} element={<Navigate to="/" replace />} />
                ))}
                <Route path="/services" element={<Services />} />
                <Route path="/category/:slug" element={<CategoryDetail />} />
                <Route path="/portfolio" element={<Portfolio />} />
                <Route path="/our-work" element={<Portfolio />} />
                <Route path="/how-it-works" element={<HowItWorks />} />
                <Route path="/process" element={<HowItWorks />} />
                <Route path="/about" element={<About />} />
                <Route path="/about-us" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/faq" element={<FAQ />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/policies" element={<PrivacyPolicy />} />
                <Route path="/terms-and-conditions" element={<TermsConditions />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/project-brief" element={<Cart />} />
                <Route path="/enquiry-confirmation/:enquiryNumber" element={<EnquiryConfirmation />} />
                <Route path="/track/:enquiryNumber" element={<EnquiryConfirmation />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
        </div>
      </CartProvider>
    </SettingsProvider>
  );
}
