import React, { useState } from 'react';
import {
  X,
  FileCheck,
  Printer,
  ShieldCheck,
  Package,
  Truck,
  CreditCard,
  MessageSquare,
  CheckCircle,
  Clock,
  ArrowRight
} from 'lucide-react';
import axios from 'axios';
import { CustomerCodeBadge } from '../utils/customerCode';
import EnquiryStatusSelect from './EnquiryStatusSelect';
import { downloadQuotationPdf } from '../utils/downloadQuotationPdf';

export default function OrderDetailModal({ order, onClose, onRefresh }) {
  const [activeTab, setActiveTab] = useState('summary');
  const [loading, setLoading] = useState(false);

  // Form states for operations
  const [quoteSubtotal, setQuoteSubtotal] = useState(order.totalEstimatedCost || 15000);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI_WHATSAPP');
  
  // Design upload state
  const [designerName, setDesignerName] = useState('Creative Studio');
  const [designPreviewUrl, setDesignPreviewUrl] = useState('');

  // Print state
  const [printerName, setPrinterName] = useState('Heidelberg Speedmaster XL 75');
  const [printedQty, setPrintedQty] = useState(order.printJob?.printedQty || 0);

  // QC state
  const [qcNotes, setQcNotes] = useState('');

  // Packaging & Courier state
  const [trackingNumber, setTrackingNumber] = useState(order.courierDelivery?.trackingNumber || '');
  const [courierPartner, setCourierPartner] = useState(order.courierDelivery?.courierPartner || 'Shiprocket');

  // Internal Notes & Status Update state
  const [internalNoteInput, setInternalNoteInput] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  if (!order) return null;

  const handleUpdateStatus = async (newStatus) => {
    try {
      setUpdatingStatus(true);
      await axios.patch(`/api/admin/enquiries/${order.id}/status`, { status: newStatus });
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update enquiry status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddInternalNote = async (e) => {
    e.preventDefault();
    if (!internalNoteInput.trim()) return;
    try {
      await axios.post(`/api/admin/enquiries/${order.id}/notes`, { note: internalNoteInput.trim() });
      setInternalNoteInput('');
      if (onRefresh) onRefresh();
    } catch (err) {
      alert('Failed to add internal note');
    }
  };

  // 1. Create Quotation
  const handleGenerateQuote = async () => {
    setLoading(true);
    try {
      await axios.post('/api/admin/quotations', {
        enquiryId: order.id,
        subtotal: parseFloat(quoteSubtotal),
        discount: 0,
        taxPercent: 18,
        shippingCost: 250
      });
      alert('Quotation generated successfully!');
      onRefresh();
    } catch (err) {
      alert('Failed to generate quotation');
    } finally {
      setLoading(false);
    }
  };

  // 2. Record Payment
  const handleRecordPayment = async () => {
    if (!order.quotations?.[0]?.id) {
      alert('Please generate a quotation first');
      return;
    }
    setLoading(true);
    try {
      await axios.post('/api/admin/payments', {
        quotationId: order.quotations[0].id,
        amountPaid: parseFloat(paymentAmount),
        paymentMethod,
        paymentStatus: 'ADVANCE_PAID'
      });
      alert('Payment recorded!');
      onRefresh();
    } catch (err) {
      alert('Failed to record payment');
    } finally {
      setLoading(false);
    }
  };

  // 3. Upload & Approve Design Revision
  const handleAddRevision = async () => {
    setLoading(true);
    try {
      await axios.post('/api/admin/revisions', {
        enquiryId: order.id,
        designerName,
        previewUrls: [designPreviewUrl || "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80"]
      });
      alert('Design revision recorded!');
      onRefresh();
    } catch (err) {
      alert('Failed to upload revision');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveDesign = async (revId) => {
    setLoading(true);
    try {
      await axios.patch(`/api/admin/revisions/${revId}/approve`, {
        approvedByAdmin: true
      });
      alert('Design approved! Order moved to Print Queue.');
      onRefresh();
    } catch (err) {
      alert('Failed to approve design');
    } finally {
      setLoading(false);
    }
  };

  // 4. Update Print Job
  const handleUpdatePrint = async (status) => {
    setLoading(true);
    try {
      await axios.put(`/api/admin/printing/${order.id}`, {
        printerName,
        printedQty: parseInt(printedQty),
        status
      });
      alert(`Print job marked as ${status}!`);
      onRefresh();
    } catch (err) {
      alert('Failed to update print job');
    } finally {
      setLoading(false);
    }
  };

  // 5. Pass Quality Check
  const handlePassQC = async () => {
    setLoading(true);
    try {
      await axios.put(`/api/admin/qc/${order.id}`, {
        colorAccuracy: true,
        cuttingAccuracy: true,
        finishingQuality: true,
        quantityVerified: true,
        status: 'PASSED',
        defectNotes: qcNotes
      });
      alert('Quality check passed! Order ready for packaging.');
      onRefresh();
    } catch (err) {
      alert('Failed to save QC');
    } finally {
      setLoading(false);
    }
  };

  // 6. Complete Packaging & Courier
  const handleDispatchCourier = async () => {
    setLoading(true);
    try {
      // First update packaging
      await axios.put(`/api/admin/packaging/${order.id}`, {
        packagingType: 'Corrugated Box + Bubble Wrap',
        totalBoxes: 1,
        status: 'PACKAGED'
      });
      // Then courier
      await axios.put(`/api/admin/courier/${order.id}`, {
        courierPartner,
        trackingNumber: trackingNumber || `AWB-${Date.now().toString().slice(-8)}`,
        status: 'IN_TRANSIT',
        recipientAddress: order.customer?.address || 'Customer destination'
      });
      alert('Order dispatched via courier!');
      onRefresh();
    } catch (err) {
      alert('Failed to dispatch courier');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-[#EAECF0]">
        
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#EAECF0] flex items-center justify-between bg-white flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <span className="font-bold text-lg text-[#101828]">
              Enquiry #{order.enquiryNumber}
            </span>

            {/* Status Selector Dropdown */}
            <div className="flex items-center gap-1.5 bg-[#F9FAFB] border border-[#EAECF0] rounded-xl px-2.5 py-1">
              <span className="text-[10px] font-bold text-[#667085] uppercase">Status:</span>
              <EnquiryStatusSelect value={order.status} saving={updatingStatus} onChange={handleUpdateStatus} size="md" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {order.customer?.phone && (
              <a
                href={`https://wa.me/${order.customer.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${order.customer?.name}, regarding your Enquiry #${order.enquiryNumber} on SCAUP LINE Printing & Packaging...`)}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#25D366] hover:bg-[#20ba59] text-white rounded-lg text-xs font-bold transition-all shadow-xs"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp Customer</span>
              </a>
            )}

            <button
              onClick={onClose}
              className="p-2 text-[#98A2B3] hover:text-[#101828] rounded-xl hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#EAECF0] px-6 bg-[#FAFBFC] gap-2 overflow-x-auto text-xs font-semibold">
          {[
            { id: 'summary', label: 'Summary & Specs' },
            { id: 'quotation', label: 'Quotation & Payments' },
            { id: 'design', label: 'Design Approval' },
            { id: 'printing', label: 'Print Queue' },
            { id: 'qc', label: 'Quality Check' },
            { id: 'courier', label: 'Packaging & Courier' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 px-3 border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-[#FF5C00] text-[#FF5C00]'
                  : 'border-transparent text-[#667085] hover:text-[#101828]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* TAB 1: SUMMARY */}
          {activeTab === 'summary' && (
            <div className="space-y-6">
              {/* Customer details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#FAFBFC] p-4 rounded-2xl border border-[#EAECF0]">
                <div>
                  <span className="text-[11px] font-bold text-[#667085] uppercase block mb-1">Customer Details</span>
                  <p className="font-bold text-sm text-[#101828] flex items-center gap-2">{order.customer?.name} <CustomerCodeBadge customer={order.customer} /></p>
                  <p className="text-xs text-[#475467]">{order.customer?.phone}</p>
                  <p className="text-xs text-[#475467]">{order.customer?.email || 'No email provided'}</p>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-[#667085] uppercase block mb-1">Brand & Delivery City</span>
                  <p className="font-semibold text-xs text-[#101828]">{order.customer?.companyName || 'Individual'}</p>
                  <p className="text-xs text-[#475467]">{order.customer?.city || 'City not specified'}</p>
                  <p className="text-xs text-[#475467]">{order.customer?.address || 'Standard courier address'}</p>
                </div>
              </div>

              {/* Message from the Contact page */}
              {order.source === 'CONTACT_FORM' && (
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#667085] mb-3 flex items-center gap-2">
                    Message
                    <span className="px-1.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[10px] font-bold text-sky-700 normal-case tracking-normal">Sent from the Contact page</span>
                  </h4>
                  <p className="p-4 border border-[#EAECF0] rounded-2xl bg-white shadow-sm text-sm text-[#344054] whitespace-pre-wrap break-words">{order.notes || '—'}</p>
                </div>
              )}

              {/* Items List */}
              {order.source !== 'CONTACT_FORM' && (
              <div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#667085] mb-3">
                  Configured Services ({order.items?.length || 0})
                </h4>
                <div className="space-y-3">
                  {order.items?.map((item, idx) => (
                    <div key={idx} className="p-4 border border-[#EAECF0] rounded-2xl bg-white shadow-sm">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#101828]">
                            {idx + 1}. {item.category?.name}
                          </span>
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-orange-50 text-[#E87532] border border-orange-200 uppercase">
                            {item.serviceType ? item.serviceType.replace(/_/g, ' ') : 'DESIGN & PRINTING'}
                          </span>
                        </div>
                        <span className="text-xs font-semibold text-[#E87532]">
                          Quantity: {item.quantity}
                        </span>
                      </div>
                      
                      {item.formValues && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#475467] bg-[#F9FAFB] p-3.5 rounded-xl border border-[#EAECF0]">
                          {Array.isArray(item.formValues._answersSnapshot) && item.formValues._answersSnapshot.length > 0 ? (
                            item.formValues._answersSnapshot.map((ans, aIdx) => (
                              <div key={aIdx} className="flex flex-col">
                                <span className="text-[11px] font-medium text-[#667085]">{ans.label}:</span>
                                <span className="font-bold text-[#101828] text-xs">{ans.displayValue}</span>
                              </div>
                            ))
                          ) : (
                            Object.entries(item.formValues)
                              .filter(([k]) => !k.startsWith('_'))
                              .map(([k, v]) => (
                                <div key={k} className="flex flex-col">
                                  <span className="text-[11px] font-medium text-[#667085] capitalize">{k.replace(/_/g, ' ')}:</span>
                                  <span className="font-bold text-[#101828] text-xs">{Array.isArray(v) ? v.join(', ') : String(v)}</span>
                                </div>
                              ))
                          )}
                        </div>
                      )}

                      {item.specifications && (
                        <p className="text-xs text-[#667085] italic mt-2">
                          Notes: {item.specifications}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              )}

              {/* Uploaded Reference Attachments */}
              {order.items?.some(i => i.attachments && i.attachments.length > 0) && (
                <div className="p-4 bg-white rounded-2xl border border-[#EAECF0]">
                  <span className="text-[11px] font-bold text-[#667085] uppercase block mb-2">
                    Customer Reference Artwork & Attachments
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {order.items.flatMap(i => i.attachments || []).map((fileUrl, idx) => (
                      <a
                        key={idx}
                        href={fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F9FAFB] hover:bg-orange-50 border border-[#D0D5DD] hover:border-[#E87532] text-[#344054] hover:text-[#E87532] rounded-lg text-xs font-semibold transition-all"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#E87532]" />
                        <span className="truncate max-w-[180px]">{fileUrl.split('/').pop()}</span>
                        <ExternalLink className="w-3 h-3 opacity-60" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Internal Staff Notes & Timeline */}
              <div className="p-4 bg-[#F8F9FC] rounded-2xl border border-[#EAECF0] space-y-3">
                <span className="text-[11px] font-bold text-[#344054] uppercase block">
                  Internal Staff Notes & Activity Log
                </span>

                <form onSubmit={handleAddInternalNote} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add internal note (e.g. Spoke to client; artwork sent to designer)..."
                    value={internalNoteInput}
                    onChange={(e) => setInternalNoteInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-[#D0D5DD] rounded-lg outline-none focus:ring-1 focus:ring-[#E87532]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold text-white bg-[#1D2939] hover:bg-[#101828] rounded-lg transition-colors flex items-center gap-1"
                  >
                    <span>Save Note</span>
                  </button>
                </form>

                {order.activityTimeline && order.activityTimeline.length > 0 && (
                  <div className="space-y-1.5 pt-2 max-h-40 overflow-y-auto">
                    {order.activityTimeline.map((tl, idx) => (
                      <div key={idx} className="bg-white p-2.5 rounded-xl border border-[#EAECF0] text-xs flex items-center justify-between">
                        <div>
                          <span className="font-semibold text-[#101828]">{tl.action}</span>
                          <span className="text-[11px] text-[#667085] ml-2 font-mono">by {tl.performedBy}</span>
                        </div>
                        <span className="text-[10px] text-[#98A2B3]">
                          {new Date(tl.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* WhatsApp message text */}
              {order.whatsappMessage && (
                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs mb-2">
                    <MessageSquare className="w-4 h-4" />
                    <span>WhatsApp Snapshot</span>
                  </div>
                  <pre className="text-[11px] font-sans text-emerald-950 whitespace-pre-wrap">
                    {order.whatsappMessage}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: QUOTATION & PAYMENTS */}
          {activeTab === 'quotation' && (
            <div className="space-y-6">
              {order.quotations && order.quotations.length > 0 ? (
                <div className="space-y-4">
                  {order.quotations.map(q => (
                    <div key={q.id} className="p-5 border border-[#EAECF0] rounded-2xl bg-[#FAFBFC]">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#101828]">Quotation #{q.quotationNumber}</span>
                          {q.revisionNumber > 1 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-[#F2F4F7] text-[#344054] border border-[#D0D5DD]">
                              Rev-{q.revisionNumber}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                            {q.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => downloadQuotationPdf(q.id, q.quotationNumber)}
                            className="px-2 py-1 text-[11px] font-bold bg-white border border-[#D0D5DD] hover:bg-gray-100 rounded-lg text-[#344054]"
                          >
                            PDF
                          </button>
                          {!q.convertedToOrder && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (window.confirm(`Convert Quotation #${q.quotationNumber} into a Confirmed Production Order?`)) {
                                  try {
                                    await axios.post(`/api/admin/quotations/${q.id}/convert-to-order`, {});
                                    alert('Quotation converted to Order!');
                                    onRefresh();
                                  } catch (err) {
                                    alert(err.response?.data?.message || 'Conversion failed');
                                  }
                                }
                              }}
                              className="px-2 py-1 text-[11px] font-bold bg-[#027A48] hover:bg-[#05603A] text-white rounded-lg"
                            >
                              Convert to Order
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs mb-3">
                        <div>Subtotal: <span className="font-bold">₹{q.subtotal}</span></div>
                        <div>GST (18%): <span className="font-bold">₹{q.taxAmount}</span></div>
                        <div>Total: <span className="font-bold text-[#FF5C00]">₹{q.grandTotal}</span></div>
                      </div>

                      {/* Payments recorded */}
                      <div className="pt-3 border-t border-[#EAECF0]">
                        <span className="text-[11px] font-bold text-[#667085] uppercase block mb-1">Payments Log</span>
                        {q.payments && q.payments.length > 0 ? (
                          <div className="space-y-1 text-xs">
                            {q.payments.map(p => (
                              <div key={p.id} className="flex justify-between text-[#475467]">
                                <span>₹{p.amountPaid} via {p.paymentMethod}</span>
                                <span className="font-semibold text-emerald-600">{p.paymentStatus}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-[#98A2B3]">No payments recorded yet.</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-5 border border-[#EAECF0] rounded-2xl bg-white space-y-4">
                  <h4 className="font-bold text-xs uppercase text-[#667085]">Generate New Quotation</h4>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-[#344054]">Quoted Subtotal (₹)</label>
                    <input
                      type="number"
                      value={quoteSubtotal}
                      onChange={(e) => setQuoteSubtotal(e.target.value)}
                      className="w-full border border-[#D0D5DD] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <button
                    onClick={handleGenerateQuote}
                    disabled={loading}
                    className="px-4 py-2 bg-[#FF5C00] text-white rounded-xl text-xs font-bold hover:bg-[#E04F00]"
                  >
                    Generate & Send Quote
                  </button>
                </div>
              )}

              {/* Record Payment Form */}
              <div className="p-5 border border-[#EAECF0] rounded-2xl bg-white space-y-3">
                <h4 className="font-bold text-xs uppercase text-[#667085]">Record Customer Payment</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-[#344054]">Amount Paid (₹)</label>
                    <input
                      type="number"
                      placeholder="e.g. 5000"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      className="w-full border border-[#D0D5DD] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-[#344054]">Payment Channel</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full border border-[#D0D5DD] rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="UPI_WHATSAPP">UPI / WhatsApp Pay</option>
                      <option value="BANK_TRANSFER">Bank NEFT/RTGS</option>
                      <option value="CASH">Cash on Delivery / Direct</option>
                      <option value="RAZORPAY">Razorpay Gateway</option>
                    </select>
                  </div>
                </div>
                <button
                  onClick={handleRecordPayment}
                  disabled={loading}
                  className="px-4 py-2 bg-[#101828] text-white rounded-xl text-xs font-bold hover:bg-[#1f2d3d]"
                >
                  Record Payment
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: DESIGN APPROVAL */}
          {activeTab === 'design' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs uppercase text-[#667085]">Design Revision History</h4>
              </div>

              {order.designRevisions && order.designRevisions.length > 0 ? (
                <div className="space-y-3">
                  {order.designRevisions.map(rev => (
                    <div key={rev.id} className="p-4 border border-[#EAECF0] rounded-2xl flex items-center justify-between bg-white shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF5C00] flex items-center justify-center font-bold text-xs">
                          v{rev.versionNumber}
                        </div>
                        <div>
                          <p className="font-bold text-xs text-[#101828]">Revision #{rev.versionNumber} by {rev.designerName}</p>
                          <span className="text-[11px] text-[#667085]">Status: {rev.status}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {!rev.approvedByAdmin ? (
                          <button
                            onClick={() => handleApproveDesign(rev.id)}
                            className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700"
                          >
                            Approve for Print
                          </button>
                        ) : (
                          <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                            <CheckCircle className="w-3.5 h-3.5" /> Approved
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#98A2B3]">No design revisions uploaded yet.</p>
              )}

              {/* Upload Revision */}
              <div className="p-5 border border-[#EAECF0] rounded-2xl bg-[#FAFBFC] space-y-3">
                <h4 className="font-bold text-xs text-[#344054]">Upload New Revision Preview</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-[#344054]">Designer Name</label>
                    <input
                      type="text"
                      value={designerName}
                      onChange={(e) => setDesignerName(e.target.value)}
                      className="w-full border border-[#D0D5DD] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-[#344054]">Preview URL</label>
                    <input
                      type="text"
                      placeholder="Image or PDF URL"
                      value={designPreviewUrl}
                      onChange={(e) => setDesignPreviewUrl(e.target.value)}
                      className="w-full border border-[#D0D5DD] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                <button
                  onClick={handleAddRevision}
                  className="px-4 py-2 bg-[#FF5C00] text-white rounded-xl text-xs font-bold"
                >
                  Upload Revision
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: PRINT QUEUE */}
          {activeTab === 'printing' && (
            <div className="space-y-6">
              <div className="p-5 border border-[#EAECF0] rounded-2xl bg-white space-y-4">
                <h4 className="font-bold text-xs uppercase text-[#667085]">Production Printing Press Status</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-[#344054]">Assigned Press Machine</label>
                    <input
                      type="text"
                      value={printerName}
                      onChange={(e) => setPrinterName(e.target.value)}
                      className="w-full border border-[#D0D5DD] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-[#344054]">Printed Sheets / Count</label>
                    <input
                      type="number"
                      value={printedQty}
                      onChange={(e) => setPrintedQty(e.target.value)}
                      className="w-full border border-[#D0D5DD] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => handleUpdatePrint('RUNNING')}
                    className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700"
                  >
                    Start Press Run
                  </button>
                  <button
                    onClick={() => handleUpdatePrint('COMPLETED')}
                    className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700"
                  >
                    Mark Print Complete
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: QUALITY CHECK */}
          {activeTab === 'qc' && (
            <div className="space-y-6">
              <div className="p-5 border border-[#EAECF0] rounded-2xl bg-white space-y-4">
                <h4 className="font-bold text-xs uppercase text-[#667085]">4-Point Inspection Checklist</h4>
                <div className="space-y-2 text-xs text-[#344054]">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded text-[#10B981]" />
                    <span>Optical Color Gamut & Delta-E Tolerance Check</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded text-[#10B981]" />
                    <span>Die-Cut Alignment & Creasing Accuracy</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded text-[#10B981]" />
                    <span>Surface Finishing (Spot UV / Foil Adhesion)</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded text-[#10B981]" />
                    <span>Exact Piece Count & Quality Segregation</span>
                  </label>
                </div>

                <button
                  onClick={handlePassQC}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700"
                >
                  Confirm QC Passed
                </button>
              </div>
            </div>
          )}

          {/* TAB 6: PACKAGING & COURIER */}
          {activeTab === 'courier' && (
            <div className="space-y-6">
              <div className="p-5 border border-[#EAECF0] rounded-2xl bg-white space-y-4">
                <h4 className="font-bold text-xs uppercase text-[#667085]">Courier Dispatch & Tracking</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-[#344054]">Courier Partner</label>
                    <select
                      value={courierPartner}
                      onChange={(e) => setCourierPartner(e.target.value)}
                      className="w-full border border-[#D0D5DD] rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="Shiprocket">Shiprocket (Multi-courier)</option>
                      <option value="BlueDart Express">BlueDart Express</option>
                      <option value="DTDC Air">DTDC Air</option>
                      <option value="Delhivery Surface">Delhivery Surface</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-[#344054]">Tracking / AWB Number</label>
                    <input
                      type="text"
                      placeholder="e.g. BD-889922001"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      className="w-full border border-[#D0D5DD] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <button
                  onClick={handleDispatchCourier}
                  className="px-5 py-2.5 bg-[#FF5C00] text-white rounded-xl text-xs font-bold hover:bg-[#E04F00]"
                >
                  Mark Dispatched & Update Tracking
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
