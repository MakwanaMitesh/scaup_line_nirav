import React, { useState } from 'react';
import axios from 'axios';
import { MessageSquare, Phone, Mail, MapPin, Clock, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

export default function Contact() {
  const { settings, getWhatsAppLink } = useSettings();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);

  const [phoneError, setPhoneError] = useState('');

  // Opens WhatsApp with the message (right away, so the browser does not block
  // the new tab) and saves it in the admin: the person under Customers, the
  // message under Enquiries (marked "Contact form").
  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.phone.replace(/\D/g, '').length < 8) {
      setPhoneError('Please enter a valid phone number.');
      return;
    }
    setPhoneError('');
    const encoded = encodeURIComponent(
      `*PROJECT CONSULTATION - ${settings.businessName || 'SCAUP LINE'}*\nName: ${formData.name}\nPhone: ${formData.phone}\nEmail: ${formData.email || 'N/A'}\nMessage: ${formData.message}`
    );
    const num = settings.whatsappNumber || '919313058130';
    window.open(`https://wa.me/${num}?text=${encoded}`, '_blank');
    setSubmitted(true);

    axios.post('/api/contact', formData).catch((err) => {
      // WhatsApp already opened; the team still gets the message there.
      console.error('Could not save the contact message:', err?.response?.data?.message || err.message);
    });
  };

  return (
    <div className="min-h-screen py-16 md:py-24 bg-[#F7F6F2] text-[#171717]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">

        {/* Header */}
        <div className="max-w-3xl mb-16 border-b border-[#E5E3DD] pb-10">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="text-xs font-mono font-semibold tracking-widest text-[#E76F35] uppercase">
              Consultation & Inquiries
            </span>
          </div>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl text-[#171717] tracking-tight mb-4">
            Contact Our Studio & Print Desk
          </h1>
          <p className="text-sm sm:text-base text-[#686868] leading-relaxed">
            Have an upcoming brand launch, packaging design challenge, or urgent print requirement? Consult our production team directly or send your brief specifications below.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">

          {/* Left Details */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white p-8 sm:p-10 rounded-2xl border border-[#E5E3DD] shadow-sm space-y-8">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#F7F6F2] border border-[#E5E3DD] flex items-center justify-center shrink-0">
                  <MessageSquare className="w-5 h-5 text-[#25D366]" />
                </div>
                <div>
                  <h4 className="font-display font-bold text-base text-[#171717]">Direct WhatsApp Channel</h4>
                  <p className="text-xs text-[#686868] mt-0.5">+{settings.whatsappNumber || '919313058130'}</p>
                  <a
                    href={getWhatsAppLink("Hello SCAUP LINE, I'd like to consult on an upcoming design and print project.")}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E76F35] hover:underline mt-2"
                  >
                    <span>Initiate chat with director</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#F7F6F2] border border-[#E5E3DD] flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5 text-[#E76F35]" />
                </div>
                <div>
                  <h4 className="font-display font-bold text-base text-[#171717]">Artwork & Vector Submissions</h4>
                  <p className="text-xs text-[#686868] mt-0.5">{settings.businessEmail || 'contact@scaupline.in'}</p>
                  <p className="text-[11px] text-[#A0A0A0] mt-1">Accepts PDF, AI, PSD, and CDR vector artwork files</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#F7F6F2] border border-[#E5E3DD] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-[#171717]" />
                </div>
                <div>
                  <h4 className="font-display font-bold text-base text-[#171717]">Studio Operating Hours</h4>
                  <p className="text-xs text-[#686868] mt-0.5">Monday – Saturday: 9:30 AM – 7:30 PM IST</p>
                  <p className="text-[11px] text-[#A0A0A0] mt-1">Sunday: Closed (Digital inquiries queued)</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#F7F6F2] border border-[#E5E3DD] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5 text-[#E76F35]" />
                </div>
                <div>
                  <h4 className="font-display font-bold text-base text-[#171717]">Production Atelier</h4>
                  <p className="text-xs text-[#686868] mt-0.5 leading-relaxed">
                    {settings.businessAddress || 'Central Atelier & Print Facility, Industrial Print Corridor, Mumbai, India'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Direct Message Form */}
          <div className="lg:col-span-7">
            <div className="bg-white p-8 sm:p-12 rounded-3xl border border-[#E5E3DD] shadow-sm">
              <h3 className="font-display font-extrabold text-2xl text-[#171717] mb-2">Send a Direct Message</h3>
              <p className="text-xs text-[#686868] mb-8 leading-relaxed">
                Provide your details and inquiry. Clicking submit will directly launch a pre-formatted WhatsApp chat with our team.
              </p>

              {submitted && (
                <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>WhatsApp conversation initiated! Our team will respond shortly.</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#171717] mb-1.5">
                    Your Name <span className="text-[#E76F35]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Vikram Singhania"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-[#F7F6F2] border border-[#E5E3DD] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#171717] placeholder:text-[#686868] focus:border-[#171717] focus:bg-white outline-none transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#171717] mb-1.5">
                      WhatsApp Phone <span className="text-[#E76F35]">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 9876543210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full bg-[#F7F6F2] border border-[#E5E3DD] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#171717] placeholder:text-[#686868] focus:border-[#171717] focus:bg-white outline-none transition-colors"
                    />
                    {phoneError && <p className="mt-1.5 text-xs text-red-600">{phoneError}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#171717] mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="vikram@brand.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full bg-[#F7F6F2] border border-[#E5E3DD] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#171717] placeholder:text-[#686868] focus:border-[#171717] focus:bg-white outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#171717] mb-1.5">
                    Project Details & Target Specifications <span className="text-[#E76F35]">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Describe your design needs, quantities, dimensions, packaging formats, or target deadline..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full bg-[#F7F6F2] border border-[#E5E3DD] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#171717] placeholder:text-[#686868] focus:border-[#171717] focus:bg-white outline-none transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-4 px-8 rounded-full bg-[#171717] hover:bg-[#E76F35] text-white text-xs sm:text-sm font-semibold uppercase tracking-wider transition-all duration-300 shadow-md flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-[#25D366] group-hover:scale-110 transition-transform" />
                  <span>Send Message via WhatsApp</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </form>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
