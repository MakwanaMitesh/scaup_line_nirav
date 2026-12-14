import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2,
  Plus,
  MessageSquare,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  MapPin,
  Truck,
  Check,
  Layers,
  FileText,
  AlertCircle,
  Building,
  User,
  Phone,
  Mail,
  Send
} from 'lucide-react';
import axios from 'axios';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';

export default function Cart() {
  const { items, removeItem, updateItem, clearCart } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();

  // Customer Contact & Delivery state
  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    companyName: '',
    address: '',
    city: '',
    state: '',
    pincode: ''
  });

  const [generalNotes, setGeneralNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmitEnquiry = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      setErrorMessage('Please include at least one capability in your project brief.');
      return;
    }

    if (!customer.phone.trim() || customer.phone.trim().replace(/\D/g, '').length < 8) {
      setErrorMessage('Please enter a valid WhatsApp / Contact Number (at least 8 digits).');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const payload = {
        customer: {
          name: customer.name.trim() || `Client (${customer.phone.trim()})`,
          phone: customer.phone.trim(),
          email: customer.email ? customer.email.trim() : null,
          companyName: customer.companyName ? customer.companyName.trim() : null,
          address: customer.address ? customer.address.trim() : null,
          city: customer.city ? customer.city.trim() : null,
          state: customer.state ? customer.state.trim() : null,
          pincode: customer.pincode ? customer.pincode.trim() : null
        },
        items: items.map(item => ({
          categoryId: item.categoryId,
          serviceType: item.serviceType || 'Design + Printing',
          quantity: parseInt(item.quantity) || 1,
          formValues: item.formValues || {},
          specifications: item.specifications || '',
          attachments: item.attachments || []
        })),
        notes: generalNotes.trim()
      };

      const res = await axios.post('/api/enquiries/submit', payload);

      if (res.data.success) {
        const enquiryNumber = res.data.enquiryNumber;
        const whatsappUrl = res.data.whatsappUrl;

        // Clear brief items now that enquiry is persisted in DB
        clearCart();

        // Open WhatsApp in separate window/tab
        if (whatsappUrl) {
          try {
            window.open(whatsappUrl, '_blank');
          } catch (e) {
            console.log('Popup blocked, WhatsApp URL is available on confirmation page.');
          }
        }

        // Navigate to dedicated confirmation screen
        navigate(`/enquiry-confirmation/${enquiryNumber}`);
      } else {
        setErrorMessage(res.data.message || 'Failed to submit project brief');
      }
    } catch (err) {
      console.error('Enquiry submission error:', err);
      const msg = err.response?.data?.message || 'Error saving your project brief. Please verify your details and try again.';
      setErrorMessage(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // EMPTY BRIEF VIEW
  if (items.length === 0) {
    return (
      <div className="min-h-screen py-32 bg-[#F7F6F2] text-[#171717]">
        <div className="max-w-md mx-auto px-4 text-center">
          <div className="w-16 h-16 rounded-full bg-white border border-[#E5E3DD] flex items-center justify-center mx-auto mb-6 text-[#171717] shadow-sm">
            <FileText className="w-7 h-7 text-[#E76F35]" />
          </div>
          <span className="text-xs font-mono font-semibold uppercase tracking-widest text-[#E76F35] block mb-2">
            Project Dossier
          </span>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#171717] mb-3">
            Your Project Brief is Empty
          </h2>
          <p className="text-xs sm:text-sm text-[#686868] leading-relaxed mb-8">
            You haven't included any print or design disciplines in your dossier yet. Explore our creative capabilities to specify your requirements.
          </p>
          <Link
            to="/services"
            className="inline-flex items-center gap-2.5 bg-[#171717] hover:bg-[#E76F35] text-white px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-all duration-300 shadow-md"
          >
            <span>Explore 18+ Capabilities</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-16 md:py-24 bg-[#F7F6F2] text-[#171717]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">

        {/* Page Title & Breadcrumb */}
        <div className="max-w-3xl mb-12 border-b border-[#E5E3DD] pb-8">
          <span className="text-xs font-mono font-semibold uppercase tracking-widest text-[#E76F35] block mb-2">
            Project Specification Dossier
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#171717] tracking-tight">
            Review Project Brief ({items.length} {items.length === 1 ? 'Discipline' : 'Disciplines'})
          </h1>
          <p className="text-xs sm:text-sm text-[#686868] mt-2 leading-relaxed">
            Review your custom specifications, verify engagement scopes, and provide your client details. Our production directors will inspect your brief and initiate WhatsApp consultation.
          </p>
        </div>

        {errorMessage && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 flex items-center gap-3">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">

          {/* ========================================================= */}
          {/* Left Column: Configured Disciplines (7 cols) */}
          {/* ========================================================= */}
          <div className="lg:col-span-7 space-y-6">
            {items.map((item, idx) => (
              <div
                key={item.cartItemId || idx}
                className="bg-white p-7 rounded-2xl border border-[#E5E3DD] shadow-sm relative group transition-all"
              >
                {/* Item Top Bar */}
                <div className="flex items-start justify-between gap-4 mb-5">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl bg-[#F7F6F2] overflow-hidden flex-shrink-0 border border-[#E5E3DD]">
                      <img
                        src={item.categoryCover || "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=200&q=80"}
                        alt={item.categoryName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-[10px] font-bold text-[#E76F35] uppercase">
                          Item 0{idx + 1}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-xl text-[#171717]">
                        {item.categoryName}
                      </h3>
                      <span className="text-xs text-[#686868]">
                        Custom Print & Design Specification
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.cartItemId)}
                    className="p-2 text-[#686868] hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                    title="Remove capability from project brief"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Service Scope Selection inside Brief */}
                <div className="mb-5 pt-4 border-t border-[#E5E3DD]">
                  <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-[#686868] mb-2.5">
                    Service Scope for this item:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'Design + Printing', label: 'Design + Print' },
                      { id: 'Only Designing', label: 'Only Design' },
                      { id: 'Only Printing', label: 'Only Print' }
                    ].map(st => {
                      const isCurrent = (item.serviceType || 'Design + Printing') === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => updateItem(item.cartItemId, { serviceType: st.id })}
                          className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all text-center ${
                            isCurrent
                              ? 'bg-[#171717] text-white border-[#171717]'
                              : 'bg-white text-[#686868] border-[#E5E3DD] hover:border-[#171717]'
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quantity Specification */}
                <div className="flex items-center justify-between mb-5 bg-[#F7F6F2] p-3.5 rounded-xl border border-[#E5E3DD]">
                  <div>
                    <span className="text-xs font-semibold text-[#171717] block">Estimated Production Units:</span>
                    <span className="text-[10px] text-[#686868]">Adjust based on run requirement</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const current = parseInt(item.quantity) || 1;
                        if (current > 1) updateItem(item.cartItemId, { quantity: current - 1 });
                      }}
                      className="w-8 h-8 rounded-lg bg-white border border-[#E5E3DD] hover:border-[#171717] text-xs font-bold text-[#171717] flex items-center justify-center transition-colors"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity || 1}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 1;
                        updateItem(item.cartItemId, { quantity: Math.max(1, val) });
                      }}
                      className="w-20 py-1.5 text-center bg-white border border-[#E5E3DD] rounded-lg text-xs font-bold text-[#171717] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const current = parseInt(item.quantity) || 1;
                        updateItem(item.cartItemId, { quantity: current + 1 });
                      }}
                      className="w-8 h-8 rounded-lg bg-white border border-[#E5E3DD] hover:border-[#171717] text-xs font-bold text-[#171717] flex items-center justify-center transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Dynamic Form Responses Summary */}
                {item.formValues && Object.keys(item.formValues).length > 0 && (
                  <div className="bg-[#F7F6F2] p-4 rounded-xl border border-[#E5E3DD] space-y-2 text-xs">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#686868] block">
                      Configured Parameters:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {Object.entries(item.formValues)
                        .filter(([k]) => !k.startsWith('_'))
                        .map(([key, val]) => (
                          <div key={key} className="flex flex-col bg-white p-2.5 rounded-lg border border-[#E5E3DD]">
                            <span className="text-[10px] text-[#686868] capitalize">{key.replace(/_/g, ' ')}:</span>
                            <span className="font-semibold text-xs text-[#171717]">
                              {Array.isArray(val) ? val.join(', ') : String(val)}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Item Notes */}
                {item.specifications && (
                  <p className="text-xs text-[#686868] italic mt-3 bg-[#F7F6F2] p-3 rounded-lg border border-[#E5E3DD]">
                    "{item.specifications}"
                  </p>
                )}

                {/* Uploaded Reference Files */}
                {item.attachments && item.attachments.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-[#E5E3DD]">
                    {item.attachments.map((fileUrl, fIdx) => (
                      <span
                        key={fIdx}
                        className="inline-flex items-center gap-1.5 bg-[#F7F6F2] border border-[#E5E3DD] text-[#171717] text-[11px] font-medium px-3 py-1 rounded-full"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#E76F35]" />
                        <span className="truncate max-w-[150px]">{fileUrl.split('/').pop()}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {/* Add More Capabilities CTA */}
            <div className="pt-2">
              <Link
                to="/services"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full border border-dashed border-[#171717]/30 hover:border-[#171717] bg-white text-xs font-semibold uppercase tracking-wider text-[#171717] hover:bg-[#F7F6F2] transition-colors"
              >
                <Plus className="w-4 h-4 text-[#E76F35]" />
                <span>Include Another Capability in this Brief</span>
              </Link>
            </div>
          </div>

          {/* ========================================================= */}
          {/* Right Column: Customer Dossier & Delivery Info (5 cols) */}
          {/* ========================================================= */}
          <div className="lg:col-span-5">
            <div className="bg-white p-8 sm:p-10 rounded-3xl border border-[#E5E3DD] shadow-sm sticky top-28">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display font-extrabold text-2xl text-[#171717]">
                  Client & Dispatch Dossier
                </h3>
              </div>
              <p className="text-xs text-[#686868] mb-6 leading-relaxed">
                Provide your contact details. We will compile your formal quotation and initiate your direct WhatsApp production channel.
              </p>

              <form onSubmit={handleSubmitEnquiry} className="space-y-4">
                {/* Full Name (Optional) */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#171717] mb-1.5">
                    Client Name <span className="text-[10px] font-normal text-[#686868]">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Aarav Sharma"
                    value={customer.name}
                    onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                    className="w-full bg-[#F7F6F2] border border-[#E5E3DD] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#171717] placeholder:text-[#686868] focus:border-[#171717] focus:bg-white outline-none transition-colors"
                  />
                </div>

                {/* Phone & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#171717] mb-1.5">
                      WhatsApp Phone <span className="text-[#E76F35]">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 9876543210"
                      value={customer.phone}
                      onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                      className="w-full bg-[#F7F6F2] border border-[#E5E3DD] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#171717] placeholder:text-[#686868] focus:border-[#171717] focus:bg-white outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#171717] mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="client@domain.com"
                      value={customer.email}
                      onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                      className="w-full bg-[#F7F6F2] border border-[#E5E3DD] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#171717] placeholder:text-[#686868] focus:border-[#171717] focus:bg-white outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Company Name */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#171717] mb-1.5">
                    Brand / Enterprise Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Lumina Design Studio"
                    value={customer.companyName}
                    onChange={(e) => setCustomer({ ...customer, companyName: e.target.value })}
                    className="w-full bg-[#F7F6F2] border border-[#E5E3DD] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#171717] placeholder:text-[#686868] focus:border-[#171717] focus:bg-white outline-none transition-colors"
                  />
                </div>

                {/* Delivery Street Address */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#171717] mb-1.5">
                    Dispatch & Shipping Address
                  </label>
                  <input
                    type="text"
                    placeholder="Studio / Office / Warehouse Street Address..."
                    value={customer.address}
                    onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                    className="w-full bg-[#F7F6F2] border border-[#E5E3DD] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#171717] placeholder:text-[#686868] focus:border-[#171717] focus:bg-white outline-none transition-colors"
                  />
                </div>

                {/* City, State & Postal Code */}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono uppercase tracking-wider text-[#686868] mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      placeholder="Mumbai"
                      value={customer.city}
                      onChange={(e) => setCustomer({ ...customer, city: e.target.value })}
                      className="w-full bg-[#F7F6F2] border border-[#E5E3DD] rounded-lg px-3 py-2 text-xs text-[#171717] focus:border-[#171717] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase tracking-wider text-[#686868] mb-1">
                      State
                    </label>
                    <input
                      type="text"
                      placeholder="MH"
                      value={customer.state}
                      onChange={(e) => setCustomer({ ...customer, state: e.target.value })}
                      className="w-full bg-[#F7F6F2] border border-[#E5E3DD] rounded-lg px-3 py-2 text-xs text-[#171717] focus:border-[#171717] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase tracking-wider text-[#686868] mb-1">
                      PIN Code
                    </label>
                    <input
                      type="text"
                      placeholder="400001"
                      value={customer.pincode}
                      onChange={(e) => setCustomer({ ...customer, pincode: e.target.value })}
                      className="w-full bg-[#F7F6F2] border border-[#E5E3DD] rounded-lg px-3 py-2 text-xs text-[#171717] focus:border-[#171717] outline-none"
                    />
                  </div>
                </div>

                {/* General Project Notes */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#171717] mb-1.5">
                    Overall Project Notes / Delivery Milestones
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Target completion date, event deadlines, billing requirements..."
                    value={generalNotes}
                    onChange={(e) => setGeneralNotes(e.target.value)}
                    className="w-full bg-[#F7F6F2] border border-[#E5E3DD] rounded-xl px-4 py-2.5 text-xs text-[#171717] placeholder:text-[#686868] focus:border-[#171717] focus:bg-white outline-none"
                  />
                </div>

                {/* Submit Action */}
                <div className="pt-6 border-t border-[#E5E3DD]">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-4 px-6 rounded-full bg-[#171717] hover:bg-[#E76F35] text-white text-xs sm:text-sm font-semibold uppercase tracking-wider transition-all duration-300 shadow-md flex items-center justify-center gap-2.5 group disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? (
                      <span className="animate-pulse">Generating Project Dossier...</span>
                    ) : (
                      <>
                        <MessageSquare className="w-4 h-4 text-[#25D366] group-hover:scale-110 transition-transform" />
                        <span>Submit Brief & Open WhatsApp</span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </>
                    )}
                  </button>
                </div>

                <div className="pt-4 space-y-2 text-[11px] text-[#686868]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#E76F35]" />
                    <span>Your brief is permanently saved to our production database</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#E76F35]" />
                    <span>Pre-formatted summary opens instantly in WhatsApp</span>
                  </div>
                </div>

              </form>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
