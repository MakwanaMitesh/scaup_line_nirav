import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const SettingsContext = createContext();

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({
    businessName: 'SCAUP LINE Printing & Packaging',
    businessLogo: '/scaup-logo.png',
    businessAddress: 'Plot 42, GIDC Industrial Estate, Prahladnagar, Ahmedabad, Gujarat - 380015',
    contactNumber: '+91 93130 58130',
    whatsappNumber: '919313058130',
    businessEmail: 'contact@scaupline.in',
    businessWebsite: 'https://scaupline.in',
    gstNumber: '24AAACN9876F1Z2',
    legalEntityName: 'SCAUP LINE Creative Print Solutions Private Limited',
    defaultGstPercent: 18,
    currency: 'INR',
    currencySymbol: '₹',
    timezone: 'Asia/Kolkata',
    defaultGreeting: 'Hello! I would like to enquire about SCAUP LINE designing and printing services.',
    closingNote: 'Please share the quotation and turnaround schedule.',
    socialLinks: {
      instagram: 'https://instagram.com/scaupline_official',
      facebook: 'https://facebook.com/scaupline',
      linkedin: 'https://linkedin.com/company/scaupline'
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await axios.get('/api/settings');
        if (res.data?.success && res.data.data) {
          setSettings(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load business settings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const getWhatsAppLink = (customText) => {
    const cleanPhone = (settings.whatsappNumber || '919313058130').replace(/\D/g, '');
    const text = customText || settings.defaultGreeting || 'Hello SCAUP LINE Studio, I would like to enquire about your services.';
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  };

  return (
    <SettingsContext.Provider value={{ settings, loading, getWhatsAppLink }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
