import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import {
  CheckCircle2,
  MessageSquare,
  Printer,
  ArrowRight,
  ShieldCheck,
  Truck,
  Layers,
  MapPin,
  Clock,
  Phone,
  Mail,
  User,
  FileText,
  Calendar,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  Smartphone,
  Monitor
} from 'lucide-react';

export default function EnquiryConfirmation() {
  const { enquiryNumber } = useParams();
  const [enquiry, setEnquiry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!enquiryNumber) return;
    setLoading(true);
    axios.get(`/api/enquiries/track/${enquiryNumber}`)
      .then(res => {
        if (res.data.success) {
          setEnquiry(res.data.data);
        } else {
          setError(res.data.message || 'Enquiry not found');
        }
      })
      .catch(err => {
        console.error('Error fetching enquiry confirmation:', err);
        setError('Unable to load enquiry details');
      })
      .finally(() => setLoading(false));
  }, [enquiryNumber]);

  const handlePrint = () => {
    window.print();
  };

  const handleCopyText = () => {
    if (enquiry?.whatsappMessage) {
      navigator.clipboard.writeText(enquiry.whatsappMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen py-24 bg-[#F7F6F3] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#E87532] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm font-semibold text-[#202020]">Retrieving Enquiry Details...</p>
        </div>
      </div>
    );
  }

  if (error || !enquiry) {
    return (
      <div className="min-h-screen py-24 bg-[#F7F6F3]">
        <div className="max-w-md mx-auto px-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white border border-[#202020]/10 flex items-center justify-center mx-auto mb-4 text-red-500 shadow-sm">
            !
          </div>
          <h2 className="font-display font-black text-2xl text-[#202020] mb-2">Enquiry Not Found</h2>
          <p className="text-xs text-[#777777] mb-6">
            We could not locate an enquiry with reference number <strong className="text-[#202020]">{enquiryNumber}</strong>.
          </p>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 bg-[#202020] hover:bg-[#E87532] text-white px-6 py-3 rounded-xl text-xs font-semibold transition-all"
          >
            <span>Explore Services</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const { customer, items = [] } = enquiry;

  return (
    <div className="min-h-screen py-16 bg-[#F7F6F3]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        
        {/* Main Confirmation Banner */}
        <div className="bg-white rounded-3xl border border-[#202020]/10 p-8 sm:p-10 shadow-sm text-center mb-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#E87532] via-[#2F65F6] to-[#10B981]" />

          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4 border border-emerald-200 shadow-xs">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <span className="inline-block bg-[#FFF4EE] text-[#E87532] text-[11px] font-bold uppercase tracking-wider px-3.5 py-1 rounded-full mb-3">
            Enquiry Recorded Successfully
          </span>

          <h1 className="font-display font-black text-3xl sm:text-4xl text-[#202020] tracking-tight mb-2">
            Reference ID: {enquiry.enquiryNumber}
          </h1>

          <p className="text-xs sm:text-sm text-[#777777] max-w-lg mx-auto leading-relaxed mb-6">
            Thank you, <strong className="text-[#202020]">{customer?.name}</strong>! Your requirements and specifications are safely saved in our production database.
          </p>

          {/* Primary Action: WhatsApp Connect */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            {enquiry.whatsappUrl && (
              <a
                href={enquiry.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[#25D366] hover:bg-[#20ba59] text-white px-8 py-3.5 rounded-2xl text-xs font-bold tracking-wide shadow-md hover:shadow-lg transition-all"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Chat on WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
            )}

            {enquiry.whatsappWebUrl && (
              <a
                href={enquiry.whatsappWebUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white border border-[#202020]/15 hover:border-[#25D366] text-[#202020] px-5 py-3.5 rounded-2xl text-xs font-bold transition-all"
                title="Open WhatsApp Web in desktop browser"
              >
                <Monitor className="w-4 h-4 text-[#25D366]" />
                <span>WhatsApp Web</span>
              </a>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white border border-[#202020]/15 hover:border-[#202020] text-[#202020] px-6 py-3.5 rounded-2xl text-xs font-bold transition-all"
            >
              <Printer className="w-4 h-4 text-[#777777]" />
              <span>Print / Save PDF</span>
            </button>
          </div>

          {/* Manual Send Notification */}
          <div className="mt-6 p-4 bg-[#F8F9FC] border border-[#EAECF0] rounded-2xl text-left max-w-xl mx-auto space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#344054] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#25D366]" />
                How WhatsApp Chat Works:
              </span>
              <button
                type="button"
                onClick={handleCopyText}
                className="text-[10px] font-semibold text-[#E87532] hover:underline flex items-center gap-1"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied Message!' : 'Copy Pre-filled Text'}</span>
              </button>
            </div>
            <p className="text-[11px] text-[#667085] leading-relaxed">
              When you click the button, WhatsApp will open with your enquiry reference and specifications pre-filled. You simply click <strong>Send</strong> inside your WhatsApp app. If you close WhatsApp, your saved enquiry remains active and accessible on this page.
            </p>
          </div>
        </div>

        {/* 5-Stage Order Lifecycle Tracker */}
        <div className="bg-white rounded-3xl border border-[#202020]/10 p-6 sm:p-8 shadow-sm mb-8">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#777777] mb-6 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#E87532]" />
            What Happens Next? (Our 5-Stage Process)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {[
              {
                step: '1',
                title: 'Enquiry Received',
                desc: 'Logged & queued for expert review',
                active: true,
                done: true
              },
              {
                step: '2',
                title: 'Custom Quotation',
                desc: 'Wholesale pricing sent via WhatsApp',
                active: false,
                done: false
              },
              {
                step: '3',
                title: 'Design Proofing',
                desc: 'Visual mockups verified with you',
                active: false,
                done: false
              },
              {
                step: '4',
                title: 'Offset / Digital Print',
                desc: 'High-gamut press run & 4-stage QC',
                active: false,
                done: false
              },
              {
                step: '5',
                title: 'Doorstep Courier',
                desc: 'Dispatched with live tracking link',
                active: false,
                done: false
              }
            ].map((st, i) => (
              <div
                key={i}
                className={`p-4 rounded-2xl border transition-all ${
                  st.active
                    ? 'border-[#E87532] bg-[#FFF8F5]'
                    : 'border-[#202020]/10 bg-[#FAFBFC]'
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mb-2 ${
                    st.active
                      ? 'bg-[#E87532] text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {st.step}
                </div>
                <h4 className="text-xs font-bold text-[#202020]">{st.title}</h4>
                <p className="text-[11px] text-[#777777] mt-1 leading-snug">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Customer & Delivery Information Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-3xl border border-[#202020]/10 p-6 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#777777] mb-4 flex items-center gap-2">
              <User className="w-4 h-4 text-[#2F65F6]" />
              Customer Information
            </h3>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between border-b border-[#202020]/5 pb-2">
                <span className="text-[#777777]">Full Name:</span>
                <span className="font-bold text-[#202020]">{customer?.name}</span>
              </div>
              <div className="flex justify-between border-b border-[#202020]/5 pb-2">
                <span className="text-[#777777]">WhatsApp Phone:</span>
                <span className="font-bold text-[#202020]">{customer?.phone}</span>
              </div>
              {customer?.email && (
                <div className="flex justify-between border-b border-[#202020]/5 pb-2">
                  <span className="text-[#777777]">Email Address:</span>
                  <span className="font-bold text-[#202020]">{customer.email}</span>
                </div>
              )}
              {customer?.companyName && (
                <div className="flex justify-between border-b border-[#202020]/5 pb-2">
                  <span className="text-[#777777]">Company / Brand:</span>
                  <span className="font-bold text-[#202020]">{customer.companyName}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#777777]">Submitted On:</span>
                <span className="font-medium text-[#202020]">
                  {new Date(enquiry.createdAt).toLocaleDateString('en-US', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                  })}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#202020]/10 p-6 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#777777] mb-4 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#10B981]" />
              Delivery & Courier Address
            </h3>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between border-b border-[#202020]/5 pb-2">
                <span className="text-[#777777]">Street / Building:</span>
                <span className="font-bold text-[#202020] text-right">
                  {customer?.address || 'To be confirmed on WhatsApp'}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#202020]/5 pb-2">
                <span className="text-[#777777]">City:</span>
                <span className="font-bold text-[#202020]">{customer?.city || '—'}</span>
              </div>
              <div className="flex justify-between border-b border-[#202020]/5 pb-2">
                <span className="text-[#777777]">State:</span>
                <span className="font-bold text-[#202020]">{customer?.state || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#777777]">Postal PIN Code:</span>
                <span className="font-bold text-[#202020]">{customer?.pincode || '—'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Selected Services Itemized List */}
        <div className="bg-white rounded-3xl border border-[#202020]/10 p-6 sm:p-8 shadow-sm mb-8">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#777777] mb-4 flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#E87532]" />
            Selected Services & Custom Specifications ({items.length})
          </h3>

          <div className="space-y-4">
            {items.map((item, idx) => {
              const snapshot = item.formValues?._answersSnapshot || [];
              const rawAnswers = Object.entries(item.formValues || {}).filter(([k]) => !k.startsWith('_'));

              return (
                <div
                  key={item.id || idx}
                  className="p-5 rounded-2xl border border-[#202020]/10 bg-[#FAFBFC] space-y-3"
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white border border-[#202020]/10 overflow-hidden flex-shrink-0">
                        <img
                          src={item.category?.coverImage || "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=120&q=80"}
                          alt={item.category?.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-[#202020]">
                          {idx + 1}. {item.category?.name || 'Custom Printing'}
                        </h4>
                        <span className="text-[11px] text-[#777777]">
                          Quantity: <strong className="text-[#202020]">{item.quantity}</strong>
                        </span>
                      </div>
                    </div>

                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white border border-[#202020]/15 text-[#E87532]">
                      {item.serviceType ? item.serviceType.replace(/_/g, ' ') : 'Design + Printing'}
                    </span>
                  </div>

                  {/* Dynamic Answers Breakdown */}
                  {snapshot.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#202020]/5 text-xs">
                      {snapshot.map((ans, sIdx) => (
                        <div key={sIdx} className="bg-white p-2.5 rounded-xl border border-[#202020]/5">
                          <span className="text-[10px] text-[#777777] block uppercase">{ans.label}</span>
                          <span className="font-bold text-xs text-[#202020]">{ans.displayValue}</span>
                        </div>
                      ))}
                    </div>
                  ) : rawAnswers.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#202020]/5 text-xs">
                      {rawAnswers.map(([k, v]) => (
                        <div key={k} className="bg-white p-2.5 rounded-xl border border-[#202020]/5">
                          <span className="text-[10px] text-[#777777] block uppercase">{k.replace(/_/g, ' ')}</span>
                          <span className="font-bold text-xs text-[#202020]">{Array.isArray(v) ? v.join(', ') : String(v)}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {item.specifications && (
                    <p className="text-xs text-[#555555] italic pt-1">
                      Notes: "{item.specifications}"
                    </p>
                  )}

                  {item.attachments && item.attachments.length > 0 && (
                    <div className="flex items-center gap-2 text-[11px] text-[#E87532] font-semibold pt-1">
                      <span>📎 {item.attachments.length} reference artwork file(s) attached</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
          <Link
            to="/services"
            className="text-xs font-bold text-[#E87532] hover:underline flex items-center gap-1.5"
          >
            <span>← Explore Other Categories</span>
          </Link>

          <Link
            to="/"
            className="py-3 px-6 rounded-2xl bg-[#202020] hover:bg-[#E87532] text-white text-xs font-bold transition-all shadow-sm"
          >
            Return to Homepage
          </Link>
        </div>

      </div>
    </div>
  );
}
