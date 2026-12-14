import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Calculator,
  FileText,
  AlertCircle,
  Clock,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import axios from 'axios';
import CustomerPicker from './CustomerPicker';
import { customerCode } from '../utils/customerCode';

export default function QuotationModal({
  isOpen,
  onClose,
  onSuccess,
  prefillEnquiry = null,
  editingQuotation = null
}) {
  const [loading, setLoading] = useState(false);
  const [enquiries, setEnquiries] = useState([]);
  const [selectedEnquiryId, setSelectedEnquiryId] = useState('');
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  // Customer is optional. Without one, a name/phone can be typed for the PDF.
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [loadingEnquiries, setLoadingEnquiries] = useState(false);

  // Form Fields
  const [validUntil, setValidUntil] = useState('');
  const [discount, setDiscount] = useState(0);
  const [taxPercent, setTaxPercent] = useState(18);
  const [courierCharges, setCourierCharges] = useState(0);
  const [advancePercent, setAdvancePercent] = useState(50);
  const [advanceAmount, setAdvanceAmount] = useState(0);
  const [customAdvance, setCustomAdvance] = useState(false);
  const [termsConditions, setTermsConditions] = useState(
    '1. 50% advance required before production begins; balance prior to courier dispatch.\n' +
    '2. Production commences upon final artwork approval.\n' +
    '3. Turnaround time: 3-5 business days after proof confirmation.'
  );
  const [revisionReason, setRevisionReason] = useState('');

  // Multiple Line Items
  const [items, setItems] = useState([
    {
      title: 'Visiting Cards (Matte Lamination with Spot UV)',
      description: '350 GSM Art Card, Double Sided',
      quantity: 1000,
      unitPrice: 1.5,
      designCharges: 500,
      printingCharges: 0,
      materialCharges: 0,
      finishingCharges: 300,
      additionalCharges: 0
    }
  ]);

  const token = localStorage.getItem('salespro_admin_token');

  // Enquiry is locked when the modal opens from an enquiry, or when editing a
  // quotation that is already linked to one. Otherwise the admin picks a
  // customer (optional) and then one of their enquiries (optional).
  const enquiryLocked = Boolean(prefillEnquiry || editingQuotation?.enquiryId);

  useEffect(() => {
    if (!isOpen) return;
    if (prefillEnquiry) {
      setSelectedEnquiryId(prefillEnquiry.id);
      setSelectedEnquiry(prefillEnquiry);
      populateFromEnquiry(prefillEnquiry);
    } else if (editingQuotation) {
      populateFromQuotation(editingQuotation);
    } else {
      setSelectedCustomer(null);
      setSelectedEnquiryId('');
      setSelectedEnquiry(null);
      setEnquiries([]);
      setCustomerName('');
      setCustomerPhone('');
      const defaultValid = new Date();
      defaultValid.setDate(defaultValid.getDate() + 7);
      setValidUntil(defaultValid.toISOString().split('T')[0]);
    }
  }, [isOpen, prefillEnquiry, editingQuotation]);

  // The selected customer's enquiries, for the optional "Linked enquiry" list.
  const fetchCustomerEnquiries = async (customer) => {
    setEnquiries([]);
    if (!customer?.customerNumber) return;
    try {
      setLoadingEnquiries(true);
      const res = await axios.get('/api/admin/enquiries', {
        params: { search: customerCode(customer), limit: 50 },
        headers: { Authorization: `Bearer ${token}` }
      });
      const list = Array.isArray(res.data.data) ? res.data.data : res.data.data?.enquiries || [];
      setEnquiries(list);
    } catch (err) {
      console.error('Error fetching customer enquiries:', err);
    } finally {
      setLoadingEnquiries(false);
    }
  };

  const handleSelectCustomer = (customer) => {
    setSelectedCustomer(customer);
    setSelectedEnquiryId('');
    setSelectedEnquiry(null);
    fetchCustomerEnquiries(customer);
  };

  const handleSelectEnquiry = (id, list = enquiries) => {
    setSelectedEnquiryId(id);
    const enq = list.find(e => e.id === id);
    setSelectedEnquiry(enq || null);
    if (enq) populateFromEnquiry(enq);
  };

  const populateFromEnquiry = (enq) => {
    const defaultValid = new Date();
    defaultValid.setDate(defaultValid.getDate() + 7);
    setValidUntil(defaultValid.toISOString().split('T')[0]);

    if (enq.items && enq.items.length > 0) {
      const mapped = enq.items.map((ei, idx) => {
        let desc = ei.specifications || '';
        if (ei.formValues && typeof ei.formValues === 'object') {
          const snapshot = ei.formValues._answersSnapshot;
          if (Array.isArray(snapshot)) {
            desc = snapshot.map(s => `${s.label}: ${s.displayValue}`).join(' | ');
          }
        }
        return {
          title: `${ei.category?.name || 'Custom Service'} (${ei.serviceType?.replace(/_/g, ' ') || 'Design + Print'})`,
          description: desc,
          quantity: ei.quantity || 1,
          unitPrice: 0,
          designCharges: 0,
          printingCharges: 0,
          materialCharges: 0,
          finishingCharges: 0,
          additionalCharges: 0
        };
      });
      setItems(mapped);
    }
  };

  const populateFromQuotation = (q) => {
    setSelectedEnquiryId(q.enquiryId || '');
    setSelectedEnquiry(q.enquiry || null);
    const cust = q.customer || q.enquiry?.customer || null;
    setSelectedCustomer(cust);
    setCustomerName(cust ? '' : (q.customerSnapshot?.name || ''));
    setCustomerPhone(cust ? '' : (q.customerSnapshot?.phone || ''));
    if (!q.enquiryId && cust) fetchCustomerEnquiries(cust);
    setValidUntil(q.validUntil ? new Date(q.validUntil).toISOString().split('T')[0] : '');
    setDiscount(q.discount || 0);
    setTaxPercent(q.taxPercent || 18);
    setCourierCharges(q.courierCharges || q.shippingCost || 0);
    setAdvanceAmount(q.advanceAmount || 0);
    setCustomAdvance(true);
    setTermsConditions(q.termsConditions || '');

    if (q.items && q.items.length > 0) {
      setItems(q.items.map(it => ({
        title: it.title,
        description: it.description || '',
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        designCharges: it.designCharges,
        printingCharges: it.printingCharges,
        materialCharges: it.materialCharges,
        finishingCharges: it.finishingCharges,
        additionalCharges: it.additionalCharges
      })));
    }
  };

  // Line Item actions
  const handleAddItem = () => {
    setItems([
      ...items,
      {
        title: 'New Service Item',
        description: '',
        quantity: 1,
        unitPrice: 0,
        designCharges: 0,
        printingCharges: 0,
        materialCharges: 0,
        finishingCharges: 0,
        additionalCharges: 0
      }
    ]);
  };

  const handleRemoveItem = (index) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = value;
    setItems(updated);
  };

  // Live Server-Side Simulation
  const calculateTotals = () => {
    let subtotal = 0;
    items.forEach(it => {
      const q = Math.max(1, parseInt(it.quantity, 10) || 1);
      const u = Math.max(0, parseFloat(it.unitPrice) || 0);
      const d = Math.max(0, parseFloat(it.designCharges) || 0);
      const p = Math.max(0, parseFloat(it.printingCharges) || 0);
      const m = Math.max(0, parseFloat(it.materialCharges) || 0);
      const f = Math.max(0, parseFloat(it.finishingCharges) || 0);
      const a = Math.max(0, parseFloat(it.additionalCharges) || 0);
      subtotal += (q * u) + d + p + m + f + a;
    });

    const disc = Math.min(subtotal, Math.max(0, parseFloat(discount) || 0));
    const taxable = Math.max(0, subtotal - disc);
    const taxAmt = (taxable * (parseFloat(taxPercent) || 0)) / 100;
    const courier = Math.max(0, parseFloat(courierCharges) || 0);
    const grandTotal = taxable + taxAmt + courier;

    let adv = 0;
    if (customAdvance) {
      adv = Math.min(grandTotal, Math.max(0, parseFloat(advanceAmount) || 0));
    } else {
      adv = (grandTotal * (parseFloat(advancePercent) || 50)) / 100;
    }
    const balance = Math.max(0, grandTotal - adv);

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      taxable: Math.round(taxable * 100) / 100,
      taxAmt: Math.round(taxAmt * 100) / 100,
      grandTotal: Math.round(grandTotal * 100) / 100,
      advance: Math.round(adv * 100) / 100,
      balance: Math.round(balance * 100) / 100
    };
  };

  const totals = calculateTotals();

  const handleSubmit = async (targetStatus = 'SENT') => {
    setLoading(true);
    try {
      const payload = {
        // Customer and enquiry are optional (see the backend's createQuotation).
        ...(enquiryLocked ? { enquiryId: selectedEnquiryId } : {
          enquiryId: selectedEnquiryId || null,
          customerId: selectedCustomer?.id || null,
          customerName: selectedCustomer ? '' : customerName,
          customerPhone: selectedCustomer ? '' : customerPhone
        }),
        validUntil,
        discount: parseFloat(discount) || 0,
        taxPercent: parseFloat(taxPercent) || 18,
        courierCharges: parseFloat(courierCharges) || 0,
        advanceAmount: totals.advance,
        termsConditions,
        status: targetStatus,
        items: items.map((it, idx) => ({
          title: it.title,
          description: it.description,
          quantity: parseInt(it.quantity, 10) || 1,
          unitPrice: parseFloat(it.unitPrice) || 0,
          designCharges: parseFloat(it.designCharges) || 0,
          printingCharges: parseFloat(it.printingCharges) || 0,
          materialCharges: parseFloat(it.materialCharges) || 0,
          finishingCharges: parseFloat(it.finishingCharges) || 0,
          additionalCharges: parseFloat(it.additionalCharges) || 0,
          sortOrder: idx
        }))
      };

      if (editingQuotation) {
        payload.revisionReason = revisionReason || 'Updated item charges & parameters';
        await axios.put(`/api/admin/quotations/${editingQuotation.id}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await axios.post('/api/admin/quotations', payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }

      onSuccess();
      onClose();
    } catch (err) {
      console.error('Error saving quotation:', err);
      alert(err.response?.data?.message || 'Failed to save quotation');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl border border-[#EAECF0] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAECF0] bg-[#FAFBFC]">
          <div>
            <h2 className="text-lg font-bold text-[#1D2939]">
              {editingQuotation ? `Edit Quotation #${editingQuotation.quotationNumber}` : 'Create Commercial Quotation'}
            </h2>
            <p className="text-xs text-[#667085]">
              Generate official commercial estimate with server-calculated taxes, discounts, and PDF generation.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#98A2B3] hover:text-[#344054] hover:bg-[#F2F4F7] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Top Row: Enquiry & Customer Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#F9FAFB] p-4 rounded-xl border border-[#EAECF0]">
            {enquiryLocked ? (
              <div>
                <label className="block text-xs font-semibold text-[#344054] mb-1">
                  Linked Customer Enquiry
                </label>
                <div className="text-sm font-bold text-[#1D2939] bg-white p-2.5 rounded-lg border border-[#D0D5DD]">
                  #{selectedEnquiry?.enquiryNumber || prefillEnquiry?.enquiryNumber || 'Enquiry'} - {selectedEnquiry?.customer?.name || prefillEnquiry?.customer?.name}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">
                    Customer <span className="font-normal text-[#667085]">(optional)</span>
                  </label>
                  <CustomerPicker value={selectedCustomer} onChange={handleSelectCustomer} />
                </div>

                {selectedCustomer ? (
                  <div>
                    <label htmlFor="quote-enquiry" className="block text-xs font-semibold text-[#344054] mb-1">
                      Linked Enquiry <span className="font-normal text-[#667085]">(optional)</span>
                    </label>
                    <select
                      id="quote-enquiry"
                      value={selectedEnquiryId}
                      onChange={(e) => handleSelectEnquiry(e.target.value)}
                      disabled={loadingEnquiries}
                      className="w-full text-sm font-medium bg-white p-2.5 rounded-lg border border-[#D0D5DD] focus:outline-none focus:ring-2 focus:ring-[#E87532]"
                    >
                      <option value="">{loadingEnquiries ? 'Loading enquiries…' : enquiries.length ? 'No enquiry – quotation for this customer only' : 'This customer has no enquiries'}</option>
                      {enquiries.map((enq) => (
                        <option key={enq.id} value={enq.id}>
                          #{enq.enquiryNumber} – {new Date(enq.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} ({enq.source === 'CONTACT_FORM' ? 'Contact form' : `${enq.items?.length || 0} items`})
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-[11px] text-[#667085]">Choosing an enquiry fills the items from it.</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-[11px] text-[#667085] mb-1.5">No customer selected. You can type a name and mobile to print on the quotation, or leave them empty.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        aria-label="Name on quotation"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Name (optional)"
                        className="w-full text-sm bg-white p-2.5 rounded-lg border border-[#D0D5DD] focus:outline-none focus:ring-2 focus:ring-[#E87532]"
                      />
                      <input
                        type="tel"
                        aria-label="Mobile on quotation"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="Mobile (optional)"
                        className="w-full text-sm bg-white p-2.5 rounded-lg border border-[#D0D5DD] focus:outline-none focus:ring-2 focus:ring-[#E87532]"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#344054] mb-1">
                Validity Expiry Date
              </label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full text-sm font-medium bg-white p-2.5 rounded-lg border border-[#D0D5DD] focus:outline-none focus:ring-2 focus:ring-[#E87532]"
              />
            </div>

            {editingQuotation && (
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#344054] mb-1">
                  Revision Reason (Saved to History)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Revised paper quality to 450 GSM velvet touch"
                  value={revisionReason}
                  onChange={(e) => setRevisionReason(e.target.value)}
                  className="w-full text-sm bg-white p-2.5 rounded-lg border border-[#D0D5DD] focus:outline-none focus:ring-2 focus:ring-[#E87532]"
                />
              </div>
            )}
          </div>

          {/* Multiple Line Items Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold text-[#1D2939]">Itemized Services & Pricing</h3>
                <p className="text-xs text-[#667085]">Add line items with custom design, material, printing, and finishing rates.</p>
              </div>
              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFF4EE] text-[#E87532] hover:bg-[#FFE8DC] rounded-lg text-xs font-bold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Line Item
              </button>
            </div>

            <div className="space-y-4">
              {items.map((item, index) => {
                const itemBase = (parseFloat(item.quantity) || 1) * (parseFloat(item.unitPrice) || 0);
                const itemCharges = (parseFloat(item.designCharges) || 0) +
                  (parseFloat(item.printingCharges) || 0) +
                  (parseFloat(item.materialCharges) || 0) +
                  (parseFloat(item.finishingCharges) || 0) +
                  (parseFloat(item.additionalCharges) || 0);
                const itemTotal = itemBase + itemCharges;

                return (
                  <div key={index} className="p-4 rounded-xl border border-[#EAECF0] bg-[#FAFBFC] space-y-3 relative">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#E87532] uppercase tracking-wider">
                        Item #{index + 1}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          className="text-[#98A2B3] hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-bold text-[#475467] mb-1">Service / Title</label>
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => handleItemChange(index, 'title', e.target.value)}
                          className="w-full text-xs font-medium bg-white p-2 rounded-lg border border-[#D0D5DD] focus:outline-none focus:ring-2 focus:ring-[#E87532]"
                          placeholder="e.g. Visiting Cards Premium Matte"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#475467] mb-1">Quantity</label>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                          className="w-full text-xs font-medium bg-white p-2 rounded-lg border border-[#D0D5DD] focus:outline-none focus:ring-2 focus:ring-[#E87532]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#475467] mb-1">Specifications & Finishing Details</label>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                        className="w-full text-xs bg-white p-2 rounded-lg border border-[#D0D5DD] focus:outline-none focus:ring-2 focus:ring-[#E87532]"
                        placeholder="e.g. 350 GSM Art Card, Thermal Matte, Spot UV on Logo"
                      />
                    </div>

                    {/* Cost Breakdown Inputs */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 pt-2 border-t border-[#EAECF0]">
                      <div>
                        <label className="block text-[10px] font-bold text-[#667085] mb-1">Unit Rate (₹)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={item.unitPrice}
                          onChange={(e) => handleItemChange(index, 'unitPrice', e.target.value)}
                          className="w-full text-xs bg-white p-1.5 rounded-lg border border-[#D0D5DD]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#667085] mb-1">Design (₹)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={item.designCharges}
                          onChange={(e) => handleItemChange(index, 'designCharges', e.target.value)}
                          className="w-full text-xs bg-white p-1.5 rounded-lg border border-[#D0D5DD]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#667085] mb-1">Printing (₹)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={item.printingCharges}
                          onChange={(e) => handleItemChange(index, 'printingCharges', e.target.value)}
                          className="w-full text-xs bg-white p-1.5 rounded-lg border border-[#D0D5DD]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#667085] mb-1">Material (₹)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={item.materialCharges}
                          onChange={(e) => handleItemChange(index, 'materialCharges', e.target.value)}
                          className="w-full text-xs bg-white p-1.5 rounded-lg border border-[#D0D5DD]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#667085] mb-1">Finishing (₹)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={item.finishingCharges}
                          onChange={(e) => handleItemChange(index, 'finishingCharges', e.target.value)}
                          className="w-full text-xs bg-white p-1.5 rounded-lg border border-[#D0D5DD]"
                        />
                      </div>
                      <div className="bg-[#FFF4EE] p-1.5 rounded-lg text-right flex flex-col justify-center">
                        <span className="text-[10px] font-bold text-[#E87532]">Item Total</span>
                        <span className="text-xs font-extrabold text-[#1D2939]">₹ {itemTotal.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Commercial Settings & Live Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#EAECF0]">
            {/* Commercial Adjustments */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-[#1D2939] uppercase tracking-wider">Discounts, Taxes & Logistics</h4>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#475467] mb-1">Discount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-[#D0D5DD]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#475467] mb-1">GST Tax (%)</label>
                  <input
                    type="number"
                    min="0"
                    value={taxPercent}
                    onChange={(e) => setTaxPercent(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-[#D0D5DD]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#475467] mb-1">Courier (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={courierCharges}
                    onChange={(e) => setCourierCharges(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-[#D0D5DD]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#475467] mb-1">Terms & Conditions</label>
                <textarea
                  rows="3"
                  value={termsConditions}
                  onChange={(e) => setTermsConditions(e.target.value)}
                  className="w-full text-xs p-2 rounded-lg border border-[#D0D5DD] font-mono"
                />
              </div>
            </div>

            {/* Live Financial Summary */}
            <div className="bg-[#111827] text-white p-5 rounded-xl flex flex-col justify-between space-y-3 shadow-lg">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-[#9CA3AF]">
                  <span>Subtotal:</span>
                  <span className="font-semibold text-white">₹ {totals.subtotal.toFixed(2)}</span>
                </div>
                {parseFloat(discount) > 0 && (
                  <div className="flex justify-between text-red-400">
                    <span>Discount:</span>
                    <span>- ₹ {parseFloat(discount).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#9CA3AF]">
                  <span>Taxable Amount:</span>
                  <span>₹ {totals.taxable.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#9CA3AF]">
                  <span>GST ({taxPercent}%):</span>
                  <span>₹ {totals.taxAmt.toFixed(2)}</span>
                </div>
                {parseFloat(courierCharges) > 0 && (
                  <div className="flex justify-between text-[#9CA3AF]">
                    <span>Courier / Delivery:</span>
                    <span>₹ {parseFloat(courierCharges).toFixed(2)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-gray-800 flex justify-between items-center">
                  <span className="text-sm font-bold text-white">GRAND TOTAL:</span>
                  <span className="text-lg font-extrabold text-[#E87532]">₹ {totals.grandTotal.toFixed(2)}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-800 grid grid-cols-2 gap-3 text-xs">
                <div className="bg-gray-900/80 p-2.5 rounded-lg border border-gray-800">
                  <span className="block text-[10px] text-gray-400 font-bold uppercase">Advance Payable (50%)</span>
                  <span className="text-sm font-extrabold text-white">₹ {totals.advance.toFixed(2)}</span>
                </div>
                <div className="bg-gray-900/80 p-2.5 rounded-lg border border-gray-800">
                  <span className="block text-[10px] text-gray-400 font-bold uppercase">Balance on Dispatch</span>
                  <span className="text-sm font-extrabold text-white">₹ {totals.balance.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#EAECF0] bg-[#FAFBFC]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[#D0D5DD] text-[#344054] text-xs font-bold rounded-lg hover:bg-white transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleSubmit('DRAFT')}
            className="px-4 py-2 bg-white border border-[#D0D5DD] text-[#344054] text-xs font-bold rounded-lg hover:bg-[#F9FAFB] transition-colors"
          >
            Save as Draft
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleSubmit('SENT')}
            className="px-5 py-2 bg-[#E87532] text-white text-xs font-bold rounded-lg hover:bg-[#d06324] shadow-sm transition-colors flex items-center gap-1.5"
          >
            {loading ? 'Processing...' : (editingQuotation ? 'Save & Re-Issue' : 'Save & Issue Quotation')}
          </button>
        </div>
      </div>
    </div>
  );
}
