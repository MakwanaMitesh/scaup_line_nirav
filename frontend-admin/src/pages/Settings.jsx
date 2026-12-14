import React, { useState, useEffect } from 'react';
import AdminLayout from '../components/AdminLayout';
import {
  MessageSquare,
  Building,
  Key,
  ShieldCheck,
  Save,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Smartphone,
  Eye,
  EyeOff,
  Sparkles,
  PhoneCall,
  Globe,
  Mail,
  MapPin,
  RefreshCw,
  FileText,
  Share2,
  Upload,
  Camera,
  Coins,
  Clock,
  Briefcase
} from 'lucide-react';

export default function Settings() {
  const [activeTab, setActiveTab] = useState('general'); // 'general' | 'address_gst' | 'social' | 'quotation' | 'whatsapp'
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [formData, setFormData] = useState({
    businessName: 'SCAUP LINE Printing & Packaging',
    businessLogo: '/scaup-logo.png',
    contactNumber: '+91 98250 12345',
    whatsappNumber: '919825012345',
    businessEmail: 'contact@scaupline.in',
    businessAddress: 'Plot 42, GIDC Industrial Estate, Prahladnagar, Ahmedabad, Gujarat - 380015',
    businessWebsite: 'https://scaupline.in',
    gstNumber: '24AAACN9876F1Z2',
    legalEntityName: 'SCAUP LINE Creative Print Solutions Private Limited',
    defaultGstPercent: 18,
    currency: 'INR',
    currencySymbol: '₹',
    timezone: 'Asia/Kolkata',
    socialLinks: {
      instagram: 'https://instagram.com/niravprint',
      facebook: 'https://facebook.com/niravprint',
      linkedin: 'https://linkedin.com/company/niravprint',
      twitter: '',
      youtube: ''
    },
    defaultQuotationTerms: '1. 50% advance required before production begins; balance prior to courier dispatch.\n2. Proof approval via WhatsApp is considered final.\n3. Turnaround time: 3-5 business days post artwork approval.',
    defaultGreeting: 'Hello, I would like to enquire about your Designing and Printing Services.',
    enquiryTemplate: '',
    closingNote: 'Please share the quotation and further process.',
    enableCloudApi: false,
    cloudApiToken: '',
    cloudApiPhoneNumberId: ''
  });

  const token = localStorage.getItem('salespro_admin_token');

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/settings', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && data.data) {
        const d = data.data;
        setFormData({
          businessName: d.businessName || 'SCAUP LINE Printing & Packaging',
          businessLogo: d.businessLogo || '/scaup-logo.png',
          contactNumber: d.contactNumber || '+91 98250 12345',
          whatsappNumber: d.whatsappNumber || '919825012345',
          businessEmail: d.businessEmail || 'contact@scaupline.in',
          businessAddress: d.businessAddress || 'Plot 42, GIDC Industrial Estate, Prahladnagar, Ahmedabad, Gujarat - 380015',
          businessWebsite: d.businessWebsite || 'https://scaupline.in',
          gstNumber: d.gstNumber || '24AAACN9876F1Z2',
          legalEntityName: d.legalEntityName || 'SCAUP LINE Creative Print Solutions Private Limited',
          defaultGstPercent: d.defaultGstPercent !== undefined ? d.defaultGstPercent : 18,
          currency: d.currency || 'INR',
          currencySymbol: d.currencySymbol || '₹',
          timezone: d.timezone || 'Asia/Kolkata',
          socialLinks: d.socialLinks || {
            instagram: 'https://instagram.com/niravprint',
            facebook: 'https://facebook.com/niravprint',
            linkedin: 'https://linkedin.com/company/niravprint',
            twitter: '',
            youtube: ''
          },
          defaultQuotationTerms: d.defaultQuotationTerms || '1. 50% advance required before production begins; balance prior to courier dispatch.\n2. Proof approval via WhatsApp is considered final.\n3. Turnaround time: 3-5 business days post artwork approval.',
          defaultGreeting: d.defaultGreeting || 'Hello, I would like to enquire about your Designing and Printing Services.',
          enquiryTemplate: d.enquiryTemplate || '',
          closingNote: d.closingNote || 'Please share the quotation and further process.',
          enableCloudApi: Boolean(d.enableCloudApi),
          cloudApiToken: d.cloudApiToken || '',
          cloudApiPhoneNumberId: d.cloudApiPhoneNumberId || ''
        });
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
      setErrorMessage('Failed to load settings from server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingLogo(true);
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd
      });
      const data = await res.json();
      if (data.success && data.fileUrl) {
        setFormData(prev => ({ ...prev, businessLogo: data.fileUrl }));
      }
    } catch (err) {
      console.error('Logo upload error:', err);
      const fakeUrl = URL.createObjectURL(file);
      setFormData(prev => ({ ...prev, businessLogo: fakeUrl }));
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setErrorMessage('');
    setSaveSuccess(false);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (data.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3500);
      } else {
        setErrorMessage(data.message || 'Failed to update settings');
      }
    } catch (err) {
      console.error('Error saving settings:', err);
      setErrorMessage('Network error while saving settings');
    } finally {
      setSaving(false);
    }
  };

  // WhatsApp simulated text preview
  const previewMessage = `${formData.defaultGreeting}

Enquiry ID: #ENQ-1001

Customer Name: Rahul Sharma (Sharma Textiles)

Selected Services:

1. Visiting Card
   - Quantity: 500
   - Service: Design + Printing
   - Paper Quality: 450 GSM Velvet Soft Touch

2. Letterhead
   - Quantity: 200
   - Service: Printing Only

Delivery Location: Andheri East, Mumbai, Maharashtra - 400069

${formData.closingNote}`;

  const cleanPreviewPhone = formData.whatsappNumber.replace(/\D/g, '');
  const testClickToChatUrl = `https://wa.me/${cleanPreviewPhone}?text=${encodeURIComponent(previewMessage)}`;

  return (
    <AdminLayout
      breadcrumbs={['Reports & Settings', 'Business Settings']}
      title="Business Configuration & Master Settings"
    >
      <div className="space-y-6">
        
        {/* Banner Alert for Feedback */}
        {saveSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-emerald-800 text-xs animate-fadeIn">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold">Settings Successfully Saved</p>
              <p className="text-emerald-700">All business parameters have been committed to PostgreSQL and will dynamically reflect across customer and admin portals.</p>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-800 text-xs animate-fadeIn">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <div>
              <p className="font-bold">Error Updating Settings</p>
              <p className="text-red-700">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Top Tab Navigation */}
        <div className="flex border-b border-gray-200 bg-white rounded-t-2xl px-6 pt-3 gap-2 overflow-x-auto text-xs font-bold">
          
          <button
            onClick={() => setActiveTab('general')}
            className={`py-3 px-3 border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'general'
                ? 'border-[#FF5C00] text-[#FF5C00]'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <Building className="w-4 h-4" />
            <span>1. General & Profile</span>
          </button>

          <button
            onClick={() => setActiveTab('address_gst')}
            className={`py-3 px-3 border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'address_gst'
                ? 'border-[#FF5C00] text-[#FF5C00]'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>2. Address & GST</span>
          </button>

          <button
            onClick={() => setActiveTab('social')}
            className={`py-3 px-3 border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'social'
                ? 'border-[#FF5C00] text-[#FF5C00]'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <Share2 className="w-4 h-4" />
            <span>3. Social Media Links</span>
          </button>

          <button
            onClick={() => setActiveTab('quotation')}
            className={`py-3 px-3 border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'quotation'
                ? 'border-[#FF5C00] text-[#FF5C00]'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>4. Quotation Terms</span>
          </button>

          <button
            onClick={() => setActiveTab('whatsapp')}
            className={`py-3 px-3 border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'whatsapp'
                ? 'border-[#FF5C00] text-[#FF5C00]'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            <span>5. WhatsApp Templates</span>
          </button>

        </div>

        {/* Tab Content Panes */}
        <div className="bg-white p-6 rounded-b-2xl border border-t-0 border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
          
          {loading ? (
            <div className="py-16 text-center text-gray-400">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#FF5C00] mb-2" />
              Loading database business settings...
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
              
              {/* TAB 1: GENERAL & PROFILE */}
              {activeTab === 'general' && (
                <div className="space-y-6">
                  
                  {/* Logo & Brand Identity */}
                  <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80 space-y-4">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-blue-500" />
                      <span>Brand Logo & Identity</span>
                    </h3>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                      <div className="w-20 h-20 rounded-2xl border-2 border-dashed border-gray-300 bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                        {formData.businessLogo ? (
                          <img src={formData.businessLogo} alt="Logo preview" className="w-full h-full object-contain p-1" />
                        ) : (
                          <Building className="w-8 h-8 text-gray-300" />
                        )}
                      </div>

                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-50 shadow-sm">
                            <Upload className="w-3.5 h-3.5 text-orange-500" />
                            <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
                            <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" disabled={uploadingLogo} />
                          </label>
                          <span className="text-xs text-gray-400">or enter image URL directly:</span>
                        </div>
                        <input
                          type="text"
                          placeholder="https://.../logo.png"
                          value={formData.businessLogo || ''}
                          onChange={(e) => setFormData(prev => ({ ...prev, businessLogo: e.target.value }))}
                          className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Core Details Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Business Name *</label>
                      <input
                        type="text"
                        value={formData.businessName}
                        onChange={(e) => setFormData(prev => ({ ...prev, businessName: e.target.value }))}
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Official Support Email</label>
                      <input
                        type="email"
                        value={formData.businessEmail || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, businessEmail: e.target.value }))}
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Voice / Customer Contact Number</label>
                      <input
                        type="text"
                        value={formData.contactNumber || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, contactNumber: e.target.value }))}
                        placeholder="+91 98765 43210"
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">WhatsApp Business Number *</label>
                      <input
                        type="text"
                        value={formData.whatsappNumber}
                        onChange={(e) => setFormData(prev => ({ ...prev, whatsappNumber: e.target.value }))}
                        placeholder="919876543210 (Country code without +)"
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20 font-mono font-bold text-[#FF5C00]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Website URL</label>
                      <input
                        type="url"
                        value={formData.businessWebsite || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, businessWebsite: e.target.value }))}
                        placeholder="https://niravprint.com"
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Currency</label>
                        <select
                          value={formData.currency}
                          onChange={(e) => setFormData(prev => ({ ...prev, currency: e.target.value, currencySymbol: e.target.value === 'INR' ? '₹' : '$' }))}
                          className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20 font-semibold"
                        >
                          <option value="INR">INR (₹ - Indian Rupee)</option>
                          <option value="USD">USD ($ - US Dollar)</option>
                          <option value="EUR">EUR (€ - Euro)</option>
                          <option value="GBP">GBP (£ - British Pound)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Business Timezone</label>
                        <select
                          value={formData.timezone}
                          onChange={(e) => setFormData(prev => ({ ...prev, timezone: e.target.value }))}
                          className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20"
                        >
                          <option value="Asia/Kolkata">Asia/Kolkata (IST - UTC+5:30)</option>
                          <option value="Asia/Dubai">Asia/Dubai (GST - UTC+4:00)</option>
                          <option value="UTC">UTC (Universal Time)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* TAB 2: ADDRESS & GST */}
              {activeTab === 'address_gst' && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
                    <span>Legal Entity & GST Compliance</span>
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Legal Registered Entity Name</label>
                      <input
                        type="text"
                        value={formData.legalEntityName || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, legalEntityName: e.target.value }))}
                        placeholder="e.g. SCAUP LINE Creative Print Solutions Private Limited"
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">GSTIN (GST Identification Number)</label>
                      <input
                        type="text"
                        value={formData.gstNumber || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, gstNumber: e.target.value.toUpperCase() }))}
                        placeholder="e.g. 24AABCN1234F1Z5"
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20 font-mono font-bold"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Commercial Physical Address</label>
                      <textarea
                        rows={3}
                        value={formData.businessAddress || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, businessAddress: e.target.value }))}
                        placeholder="Plot No., Industrial Area, City, State, PIN"
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Default Commercial GST %</label>
                      <input
                        type="number"
                        step="0.5"
                        value={formData.defaultGstPercent || 18}
                        onChange={(e) => setFormData(prev => ({ ...prev, defaultGstPercent: parseFloat(e.target.value) || 18 }))}
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20 font-bold"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: SOCIAL MEDIA */}
              {activeTab === 'social' && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Share2 className="w-3.5 h-3.5 text-blue-500" />
                    <span>Social Media Channels</span>
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Instagram Profile</label>
                      <input
                        type="url"
                        value={formData.socialLinks?.instagram || ''}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, instagram: e.target.value }
                        }))}
                        placeholder="https://instagram.com/niravprint"
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Facebook Page</label>
                      <input
                        type="url"
                        value={formData.socialLinks?.facebook || ''}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, facebook: e.target.value }
                        }))}
                        placeholder="https://facebook.com/niravprint"
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">LinkedIn Company</label>
                      <input
                        type="url"
                        value={formData.socialLinks?.linkedin || ''}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, linkedin: e.target.value }
                        }))}
                        placeholder="https://linkedin.com/company/niravprint"
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Twitter / X Profile</label>
                      <input
                        type="url"
                        value={formData.socialLinks?.twitter || ''}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, twitter: e.target.value }
                        }))}
                        placeholder="https://x.com/niravprint"
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-gray-700 mb-1">YouTube Channel</label>
                      <input
                        type="url"
                        value={formData.socialLinks?.youtube || ''}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, youtube: e.target.value }
                        }))}
                        placeholder="https://youtube.com/@niravprint"
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: QUOTATION TERMS */}
              {activeTab === 'quotation' && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-blue-500" />
                    <span>Default Quotation Terms & Conditions</span>
                  </h3>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Standard Terms Printed on PDF Quotations and WhatsApp Estimates
                    </label>
                    <textarea
                      rows={6}
                      value={formData.defaultQuotationTerms || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, defaultQuotationTerms: e.target.value }))}
                      className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20 font-mono"
                    />
                    <p className="text-[11px] text-gray-400 mt-1">
                      This text auto-populates on every newly drafted customer quotation and can be edited per quotation if required.
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 5: WHATSAPP TEMPLATES & CLOUD API */}
              {activeTab === 'whatsapp' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* Left: Input Form */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                      <span>WhatsApp Click-to-Chat Settings</span>
                    </h3>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Default Opening Greeting</label>
                      <textarea
                        rows={2}
                        value={formData.defaultGreeting}
                        onChange={(e) => setFormData(prev => ({ ...prev, defaultGreeting: e.target.value }))}
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Closing Call-To-Action Note</label>
                      <input
                        type="text"
                        value={formData.closingNote}
                        onChange={(e) => setFormData(prev => ({ ...prev, closingNote: e.target.value }))}
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </div>

                    {/* WhatsApp Cloud API Toggle */}
                    <div className="pt-4 border-t border-gray-100 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-bold text-gray-800">Meta WhatsApp Business Cloud API</span>
                          <p className="text-[11px] text-gray-400">Enable automated message sending via Graph API (optional)</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={formData.enableCloudApi}
                          onChange={(e) => setFormData(prev => ({ ...prev, enableCloudApi: e.target.checked }))}
                          className="w-4 h-4 text-emerald-600 rounded"
                        />
                      </div>

                      {formData.enableCloudApi && (
                        <div className="space-y-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
                          <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number ID</label>
                            <input
                              type="text"
                              value={formData.cloudApiPhoneNumberId}
                              onChange={(e) => setFormData(prev => ({ ...prev, cloudApiPhoneNumberId: e.target.value }))}
                              placeholder="e.g. 10482910382910"
                              className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg font-mono"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Permanent Access Token</label>
                            <div className="relative">
                              <input
                                type={showToken ? 'text' : 'password'}
                                value={formData.cloudApiToken}
                                onChange={(e) => setFormData(prev => ({ ...prev, cloudApiToken: e.target.value }))}
                                placeholder="EAA..."
                                className="w-full text-xs px-3 py-2 pr-9 border border-gray-200 rounded-lg font-mono"
                              />
                              <button
                                type="button"
                                onClick={() => setShowToken(!showToken)}
                                className="absolute right-2.5 top-2 text-gray-400 hover:text-gray-600"
                              >
                                {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Live Smartphone Simulation */}
                  <div className="bg-[#EFEAE2] p-4 rounded-2xl border border-gray-200 flex flex-col items-center justify-center">
                    <div className="w-full max-w-[320px] bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden text-xs">
                      <div className="bg-[#075E54] text-white p-3 flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-bold">
                          NP
                        </div>
                        <div>
                          <p className="font-bold">{formData.businessName}</p>
                          <p className="text-[10px] text-emerald-200">Online • Print Studio</p>
                        </div>
                      </div>

                      <div className="p-3 bg-[#E5DDD5] min-h-[220px] max-h-[300px] overflow-y-auto">
                        <div className="bg-white p-2.5 rounded-lg rounded-tl-none shadow-sm text-[11px] text-gray-800 whitespace-pre-wrap leading-relaxed font-sans">
                          {previewMessage}
                        </div>
                      </div>

                      <div className="p-2.5 bg-white border-t border-gray-200 flex items-center justify-between text-[11px]">
                        <span className="text-gray-400">Click-to-chat preview</span>
                        <a
                          href={testClickToChatUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-600 font-bold hover:underline flex items-center gap-1"
                        >
                          <span>Test Chat</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* Bottom Action Bar */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className="text-xs text-gray-400">
                  PostgreSQL Master Settings • nirav_print_db
                </span>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-[#FF5C00] hover:bg-[#E05200] text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving to Database...' : 'Save All Settings'}</span>
                </button>
              </div>

            </form>
          )}

        </div>

      </div>
    </AdminLayout>
  );
}
