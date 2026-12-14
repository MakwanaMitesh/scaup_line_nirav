import React, { useState } from 'react';
import { downloadQuotationPdf } from '../utils/downloadQuotationPdf';
import {
  X,
  FileText,
  Download,
  Share2,
  CheckCircle,
  XCircle,
  Clock,
  Printer,
  ChevronRight,
  ExternalLink,
  History,
  Layers,
  ArrowRight,
  ShieldCheck,
  Building,
  Phone,
  Mail,
  MapPin,
  Calendar,
  AlertTriangle
} from 'lucide-react';
import axios from 'axios';
import StatusBadge from './StatusBadge';
import { CustomerCodeBadge } from '../utils/customerCode';

export default function QuotationDetailModal({
  isOpen,
  onClose,
  quotation,
  onRefresh
}) {
  const [activeTab, setActiveTab] = useState('breakdown'); // 'breakdown', 'revisions', 'customer'
  const [loadingAction, setLoadingAction] = useState(false);
  const [converting, setConverting] = useState(false);
  const [convertSuccess, setConvertSuccess] = useState(false);

  if (!isOpen || !quotation) return null;

  const token = localStorage.getItem('salespro_admin_token');
  const customer = quotation.customer || quotation.enquiry?.customer || quotation.customerSnapshot || {};
  const items = quotation.items || [];
  const revisions = quotation.revisions || [];

  // Update Status
  const handleStatusChange = async (newStatus) => {
    setLoadingAction(true);
    try {
      await axios.patch(`/api/admin/quotations/${quotation.id}/status`, {
        status: newStatus,
        note: `Status updated via Admin Panel to ${newStatus}`
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onRefresh();
    } catch (err) {
      console.error('Error changing quotation status:', err);
      alert(err.response?.data?.message || 'Failed to update quotation status');
    } finally {
      setLoadingAction(false);
    }
  };

  // Convert to Production Order
  const handleConvertToOrder = async () => {
    if (quotation.convertedToOrder) {
      alert('This quotation has already been converted to an order.');
      return;
    }

    const confirmConvert = window.confirm(
      `Convert Quotation #${quotation.quotationNumber} into a Confirmed Production Order?\n\nThis will initialize Print Job, Quality Check, Packaging, and Courier delivery workflows.`
    );
    if (!confirmConvert) return;

    setConverting(true);
    try {
      const res = await axios.post(`/api/admin/quotations/${quotation.id}/convert-to-order`, {
        advancePaymentMethod: 'UPI_WHATSAPP',
        notes: 'Converted from Quotation Modal'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success) {
        setConvertSuccess(true);
        setTimeout(() => {
          onRefresh();
          onClose();
        }, 1200);
      }
    } catch (err) {
      console.error('Error converting quotation:', err);
      alert(err.response?.data?.message || 'Failed to convert quotation to order');
    } finally {
      setConverting(false);
    }
  };

  // PDF Download Trigger
  const handleDownloadPDF = () => {
    downloadQuotationPdf(quotation.id, quotation.quotationNumber);
  };

  // WhatsApp Share
  const handleWhatsAppShare = () => {
    if (quotation.whatsappCustomerUrl) {
      window.open(quotation.whatsappCustomerUrl, '_blank');
    } else {
      const cleanPhone = customer.phone ? customer.phone.replace(/\D/g, '') : '';
      const text = encodeURIComponent(`Hello ${customer.name || 'Customer'}, please find your Quotation #${quotation.quotationNumber} attached.`);
      window.open(`https://wa.me/${cleanPhone}?text=${text}`, '_blank');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl border border-[#EAECF0] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAECF0] bg-[#FAFBFC]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF4EE] border border-[#FF5C00]/20 flex items-center justify-center text-[#E87532]">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-[#1D2939]">
                  Quotation #{quotation.quotationNumber}
                </h2>
                {quotation.revisionNumber > 1 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F2F4F7] text-[#344054] border border-[#D0D5DD]">
                    Rev-{quotation.revisionNumber}
                  </span>
                )}
                <StatusBadge status={quotation.status} />
                {quotation.convertedToOrder && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#ECFDF5] text-[#027A48] border border-[#A6F4C5] flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> Converted to Order
                  </span>
                )}
              </div>
              <p className="text-xs text-[#667085] mt-0.5">
                {quotation.enquiry?.enquiryNumber ? `Linked to Enquiry #${quotation.enquiry.enquiryNumber}` : 'Not linked to an enquiry'} • Issued {new Date(quotation.quotationDate || quotation.createdAt).toLocaleDateString('en-IN')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Status Dropdown */}
            <select
              value={quotation.status}
              disabled={loadingAction || quotation.convertedToOrder}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="text-xs font-bold bg-white px-2.5 py-1.5 rounded-lg border border-[#D0D5DD] text-[#344054] focus:outline-none focus:ring-2 focus:ring-[#E87532]"
            >
              <option value="DRAFT">Status: Draft</option>
              <option value="SENT">Status: Sent</option>
              <option value="ACCEPTED">Status: Accepted</option>
              <option value="REJECTED">Status: Rejected</option>
              <option value="EXPIRED">Status: Expired</option>
            </select>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#98A2B3] hover:text-[#344054] hover:bg-[#F2F4F7] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-6 px-6 border-b border-[#EAECF0] bg-white text-xs font-bold text-[#667085]">
          <button
            onClick={() => setActiveTab('breakdown')}
            className={`py-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'breakdown'
                ? 'border-[#E87532] text-[#E87532]'
                : 'border-transparent hover:text-[#344054]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Itemized Breakdown ({items.length})
          </button>
          <button
            onClick={() => setActiveTab('revisions')}
            className={`py-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'revisions'
                ? 'border-[#E87532] text-[#E87532]'
                : 'border-transparent hover:text-[#344054]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Revision History ({revisions.length || 1})
          </button>
          <button
            onClick={() => setActiveTab('customer')}
            className={`py-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'customer'
                ? 'border-[#E87532] text-[#E87532]'
                : 'border-transparent hover:text-[#344054]'
            }`}
          >
            <Building className="w-3.5 h-3.5" />
            Customer & Billing Details
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'breakdown' && (
            <div className="space-y-6">
              {/* Itemized Table */}
              <div className="border border-[#EAECF0] rounded-xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFBFC] border-b border-[#EAECF0] text-[11px] font-bold text-[#475467] uppercase tracking-wider">
                    <tr>
                      <th className="py-2.5 px-4">#</th>
                      <th className="py-2.5 px-4">Item & Specifications</th>
                      <th className="py-2.5 px-4 text-center">Qty</th>
                      <th className="py-2.5 px-4 text-right">Unit Rate (₹)</th>
                      <th className="py-2.5 px-4 text-right">Finishing & Add-ons (₹)</th>
                      <th className="py-2.5 px-4 text-right">Total (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0]">
                    {items.map((it, idx) => {
                      const charges = (it.designCharges || 0) + (it.printingCharges || 0) + (it.materialCharges || 0) + (it.finishingCharges || 0) + (it.additionalCharges || 0);
                      return (
                        <tr key={it.id || idx} className="hover:bg-[#F9FAFB] transition-colors">
                          <td className="py-3 px-4 font-bold text-[#667085]">{idx + 1}</td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-[#1D2939]">{it.title}</div>
                            {it.description && (
                              <div className="text-[11px] text-[#667085] mt-0.5">{it.description}</div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-[#344054]">{it.quantity.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 text-right text-[#344054]">₹ {it.unitPrice.toFixed(2)}</td>
                          <td className="py-3 px-4 text-right text-[#667085]">
                            {charges > 0 ? `₹ ${charges.toFixed(2)}` : '—'}
                          </td>
                          <td className="py-3 px-4 text-right font-extrabold text-[#1D2939]">₹ {it.lineTotal.toFixed(2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Financial Summary & Breakdown Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Terms & Notes */}
                <div className="p-4 rounded-xl border border-[#EAECF0] bg-[#FAFBFC] space-y-2">
                  <h4 className="text-xs font-bold text-[#344054] uppercase tracking-wider">Terms & Conditions</h4>
                  <p className="text-xs text-[#667085] whitespace-pre-line leading-relaxed font-sans">
                    {quotation.termsConditions || 'Standard 50% advance before production; balance prior to dispatch.'}
                  </p>
                  <div className="pt-2 text-[11px] text-[#98A2B3]">
                    Valid Until:{' '}
                    <span className="font-bold text-[#344054]">
                      {quotation.validUntil ? new Date(quotation.validUntil).toLocaleDateString('en-IN') : '7 Days'}
                    </span>
                  </div>
                </div>

                {/* Totals Summary */}
                <div className="bg-[#111827] text-white p-5 rounded-xl space-y-2.5 text-xs shadow-lg">
                  <div className="flex justify-between text-gray-400">
                    <span>Subtotal:</span>
                    <span className="font-bold text-white">₹ {quotation.subtotal.toFixed(2)}</span>
                  </div>
                  {quotation.discount > 0 && (
                    <div className="flex justify-between text-red-400">
                      <span>Discount:</span>
                      <span>- ₹ {quotation.discount.toFixed(2)}</span>
                    </div>
                  )}
                  {quotation.taxAmount > 0 && (
                    <div className="flex justify-between text-gray-400">
                      <span>GST ({quotation.taxPercent}%):</span>
                      <span>₹ {quotation.taxAmount.toFixed(2)}</span>
                    </div>
                  )}
                  {quotation.courierCharges > 0 && (
                    <div className="flex justify-between text-gray-400">
                      <span>Courier / Delivery:</span>
                      <span>₹ {quotation.courierCharges.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-gray-800 flex justify-between items-center">
                    <span className="text-sm font-bold text-white">GRAND TOTAL:</span>
                    <span className="text-lg font-extrabold text-[#E87532]">₹ {quotation.grandTotal.toFixed(2)}</span>
                  </div>
                  <div className="pt-2 border-t border-gray-800 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-gray-900/80 p-2 rounded-lg">
                      <span className="text-gray-400 block">Advance Required</span>
                      <span className="text-sm font-bold text-white">₹ {quotation.advanceAmount.toFixed(2)}</span>
                    </div>
                    <div className="bg-gray-900/80 p-2 rounded-lg">
                      <span className="text-gray-400 block">Balance on Dispatch</span>
                      <span className="text-sm font-bold text-white">₹ {quotation.remainingAmount.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'revisions' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-[#344054] uppercase tracking-wider">
                Immutable Quotation Revisions
              </h3>
              {revisions.length === 0 ? (
                <div className="text-xs text-[#667085] p-4 text-center bg-[#FAFBFC] rounded-xl border border-[#EAECF0]">
                  Initial revision (Rev-1) issued. No subsequent revisions recorded.
                </div>
              ) : (
                <div className="space-y-3">
                  {revisions.map((rev) => (
                    <div key={rev.id} className="p-4 rounded-xl border border-[#EAECF0] bg-[#FAFBFC] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#1D2939] flex items-center gap-1.5">
                          <History className="w-3.5 h-3.5 text-[#E87532]" />
                          Revision {rev.revisionNumber}
                        </span>
                        <span className="text-[11px] text-[#98A2B3]">
                          {new Date(rev.createdAt).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <p className="text-xs text-[#475467]">
                        <span className="font-semibold text-[#344054]">Reason:</span> {rev.reason || 'Pricing/specs update'}
                      </p>
                      <div className="text-[11px] text-[#667085]">
                        Author: <span className="font-semibold">{rev.createdBy || 'Admin'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'customer' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-[#EAECF0] bg-[#FAFBFC] space-y-3">
                <h4 className="text-xs font-bold text-[#344054] uppercase tracking-wider">Customer Details</h4>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Building className="w-4 h-4 text-[#98A2B3]" />
                    <span className="font-bold text-[#1D2939]">{customer.name || 'N/A'}</span>
                    <CustomerCodeBadge customer={customer} />
                    {customer.companyName && <span className="text-[#667085]">({customer.companyName})</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#98A2B3]" />
                    <span className="text-[#344054]">{customer.phone || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#98A2B3]" />
                    <span className="text-[#344054]">{customer.email || 'N/A'}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[#EAECF0] bg-[#FAFBFC] space-y-3">
                <h4 className="text-xs font-bold text-[#344054] uppercase tracking-wider">Delivery Destination</h4>
                <div className="text-xs text-[#475467] space-y-1">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#98A2B3] shrink-0 mt-0.5" />
                    <span>
                      {[customer.address, customer.city, customer.state, customer.pincode].filter(Boolean).join(', ') || 'No address provided'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[#EAECF0] bg-[#FAFBFC]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPDF}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#D0D5DD] hover:bg-[#F2F4F7] text-[#344054] text-xs font-bold rounded-lg shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share on WhatsApp
            </button>
          </div>

          <div className="flex items-center gap-2">
            {!quotation.convertedToOrder ? (
              <button
                type="button"
                disabled={converting}
                onClick={handleConvertToOrder}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#027A48] hover:bg-[#05603A] text-white text-xs font-bold rounded-lg shadow-sm transition-colors"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                {converting ? 'Converting...' : 'Convert to Production Order'}
              </button>
            ) : (
              <span className="text-xs font-bold text-[#027A48] flex items-center gap-1">
                <CheckCircle className="w-4 h-4" /> Converted to Production
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
