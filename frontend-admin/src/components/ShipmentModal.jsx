import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  X, 
  Truck, 
  ExternalLink, 
  MessageSquare, 
  CheckCircle2, 
  AlertCircle, 
  Calendar, 
  Clock, 
  Navigation, 
  MapPin, 
  History,
  Send,
  Phone,
  User,
  Package
} from 'lucide-react';
import StatusBadge from './StatusBadge';

const COURIER_OPTIONS = [
  { id: 'Blue Dart', name: 'Blue Dart Express' },
  { id: 'Delhivery', name: 'Delhivery' },
  { id: 'DTDC', name: 'DTDC Express' },
  { id: 'FedEx', name: 'FedEx' },
  { id: 'Trackon', name: 'Trackon Couriers' },
  { id: 'Shree Tirupati Courier', name: 'Shree Tirupati Courier' },
  { id: 'The Professional Couriers', name: 'The Professional Couriers' },
  { id: 'Speed Post (India Post)', name: 'Speed Post (India Post)' },
  { id: 'Shiprocket', name: 'Shiprocket Multi-Carrier' },
  { id: 'Other', name: 'Other / Local Delivery Service' }
];

const STATUS_LIST = [
  { id: 'READY_FOR_DISPATCH', label: 'Ready for Dispatch' },
  { id: 'SHIPMENT_BOOKED', label: 'Shipment Booked' },
  { id: 'SHIPPED', label: 'Shipped' },
  { id: 'IN_TRANSIT', label: 'In Transit' },
  { id: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { id: 'DELIVERED', label: 'Delivered' },
  { id: 'DELIVERY_FAILED', label: 'Delivery Failed' },
  { id: 'RETURNED', label: 'Returned / RTO' }
];

export default function ShipmentModal({ shipment, isOpen, onClose, onSuccess }) {
  const [activeTab, setActiveTab] = useState('details'); // 'details' | 'timeline' | 'whatsapp'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form states
  const [courierPartner, setCourierPartner] = useState('Blue Dart');
  const [customCourierName, setCustomCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [dispatchedAt, setDispatchedAt] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [status, setStatus] = useState('READY_FOR_DISPATCH');
  const [statusNote, setStatusNote] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [actualDelivery, setActualDelivery] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');

  // WhatsApp states
  const [whatsappLinks, setWhatsappLinks] = useState({});
  const [selectedTemplate, setSelectedTemplate] = useState('SHIPPED');

  useEffect(() => {
    if (shipment) {
      setCourierPartner(shipment.courierPartner || 'Blue Dart');
      setCustomCourierName(shipment.customCourierName || '');
      setTrackingNumber(shipment.trackingNumber || '');
      setTrackingUrl(shipment.trackingUrl || '');
      setDispatchedAt(shipment.dispatchedAt ? new Date(shipment.dispatchedAt).toISOString().split('T')[0] : '');
      setEstimatedDelivery(shipment.estimatedDelivery ? new Date(shipment.estimatedDelivery).toISOString().split('T')[0] : '');
      setStatus(shipment.status || 'READY_FOR_DISPATCH');
      setStatusNote('');
      setRecipientAddress(shipment.recipientAddress || '');
      setActualDelivery(shipment.actualDelivery ? new Date(shipment.actualDelivery).toISOString().slice(0, 16) : '');
      setDeliveryNotes(shipment.deliveryNotes || '');
      setError('');
      setSuccessMsg('');

      // Fetch on-demand WhatsApp templates and tracking
      fetchDetailedShipment(shipment.enquiryId);
    }
  }, [shipment]);

  const fetchDetailedShipment = async (enquiryId) => {
    try {
      const res = await axios.get(`/api/admin/logistics/courier/${enquiryId}`);
      if (res.data?.success && res.data.data) {
        if (res.data.data.whatsappLinks) {
          setWhatsappLinks(res.data.data.whatsappLinks);
        }
        if (res.data.data.trackingUrl && !trackingUrl) {
          setTrackingUrl(res.data.data.trackingUrl);
        }
      }
    } catch (err) {
      console.error('Failed to fetch detailed shipment:', err);
    }
  };

  if (!isOpen || !shipment) return null;

  const order = shipment.enquiry || {};
  const customer = order.customer || {};

  // Auto-fill tracking URL preview when courier and AWB change
  const handleTrackingNumberChange = (val) => {
    setTrackingNumber(val);
    if (val && !trackingUrl) {
      if (courierPartner === 'Blue Dart') {
        setTrackingUrl(`https://www.bluedart.com/tracking?handler=tnt&action=custrecord&trackNo=${encodeURIComponent(val)}`);
      } else if (courierPartner === 'Delhivery') {
        setTrackingUrl(`https://www.delhivery.com/track/package/${encodeURIComponent(val)}`);
      } else if (courierPartner === 'DTDC') {
        setTrackingUrl(`https://www.dtdc.in/tracking/tracking_results.asp?Ttype=awb_no&strTrackCode=${encodeURIComponent(val)}`);
      } else if (courierPartner === 'FedEx') {
        setTrackingUrl(`https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(val)}`);
      } else if (courierPartner === 'Trackon') {
        setTrackingUrl(`https://trackon.in/tracking?awb=${encodeURIComponent(val)}`);
      } else if (courierPartner === 'Shree Tirupati Courier') {
        setTrackingUrl(`https://www.shreetirupaticourier.net/Frm_DocTrack.aspx?docno=${encodeURIComponent(val)}`);
      }
    }
  };

  // Save / Book Shipment Details
  const handleSaveShipment = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccessMsg('');

      if (!trackingNumber.trim()) {
        setError('Please enter the Tracking Number (AWB)');
        setLoading(false);
        return;
      }

      const payload = {
        courierPartner,
        customCourierName: courierPartner === 'Other' ? customCourierName : null,
        trackingNumber: trackingNumber.trim(),
        trackingUrl: trackingUrl.trim() || undefined,
        dispatchedAt: dispatchedAt || undefined,
        estimatedDelivery: estimatedDelivery || undefined,
        recipientAddress
      };

      const res = await axios.post(`/api/admin/logistics/courier/${shipment.enquiryId}/book`, payload);
      if (res.data.success) {
        setSuccessMsg('Shipment details & AWB saved successfully!');
        if (onSuccess) onSuccess();
        fetchDetailedShipment(shipment.enquiryId);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save shipment details');
    } finally {
      setLoading(false);
    }
  };

  // Update Status
  const handleUpdateStatus = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccessMsg('');

      const payload = {
        status,
        note: statusNote,
        estimatedDelivery: estimatedDelivery || undefined,
        actualDelivery: status === 'DELIVERED' ? (actualDelivery || new Date()) : undefined
      };

      const res = await axios.patch(`/api/admin/logistics/courier/${shipment.enquiryId}/status`, payload);
      if (res.data.success) {
        setSuccessMsg(`Status updated to ${status}!`);
        setStatusNote('');
        if (onSuccess) onSuccess();
        fetchDetailedShipment(shipment.enquiryId);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    } finally {
      setLoading(false);
    }
  };

  // Confirm Delivery
  const handleConfirmDelivery = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccessMsg('');

      const res = await axios.post(`/api/admin/logistics/courier/${shipment.enquiryId}/confirm-delivery`, {
        actualDelivery: actualDelivery || new Date(),
        recipientNote: deliveryNotes || 'Received in good condition'
      });

      if (res.data.success) {
        setStatus('DELIVERED');
        setSuccessMsg('Delivery confirmed and recorded successfully!');
        if (onSuccess) onSuccess();
        fetchDetailedShipment(shipment.enquiryId);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record delivery confirmation');
    } finally {
      setLoading(false);
    }
  };

  const statusHistory = Array.isArray(shipment.statusHistory) ? shipment.statusHistory : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-blue-50/50 via-white to-indigo-50/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-gray-900">Shipment Logistics: #{order.enquiryNumber}</h2>
                <StatusBadge status={status} />
              </div>
              <p className="text-xs text-gray-500">
                Customer: <span className="font-semibold text-gray-700">{customer.name}</span> ({customer.phone}) • Consignment: <span className="font-semibold text-gray-700">{order.packaging?.totalBoxes || 1} Box(es)</span> ({order.packaging?.weightKg || '1.5'} kg)
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-6 border-b border-gray-100 flex items-center gap-4 bg-gray-50/50 text-xs font-bold">
          <button
            onClick={() => setActiveTab('details')}
            className={`py-3 border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'details'
                ? 'border-[#FF5C00] text-[#FF5C00]'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Courier & Tracking</span>
          </button>

          <button
            onClick={() => setActiveTab('timeline')}
            className={`py-3 border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'timeline'
                ? 'border-[#FF5C00] text-[#FF5C00]'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Status History ({statusHistory.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('whatsapp')}
            className={`py-3 border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'whatsapp'
                ? 'border-[#FF5C00] text-[#FF5C00]'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            <span>Customer WhatsApp Alerts</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: DETAILS & DISPATCH */}
          {activeTab === 'details' && (
            <div className="space-y-6">
              
              {/* Courier Carrier & AWB */}
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80 space-y-4">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-blue-500" />
                  <span>Courier Partner & Consignment AWB</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Courier Company</label>
                    <select
                      value={courierPartner}
                      onChange={(e) => setCourierPartner(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-semibold"
                    >
                      {COURIER_OPTIONS.map(opt => (
                        <option key={opt.id} value={opt.id}>{opt.name}</option>
                      ))}
                    </select>
                  </div>

                  {courierPartner === 'Other' && (
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Custom Courier Company Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Navrang Express, Local Hand Delivery"
                        value={customCourierName}
                        onChange={(e) => setCustomCourierName(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">AWB / Tracking Number</label>
                    <input
                      type="text"
                      placeholder="e.g. 12849038291"
                      value={trackingNumber}
                      onChange={(e) => handleTrackingNumberChange(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Direct Tracking URL</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="https://..."
                        value={trackingUrl}
                        onChange={(e) => setTrackingUrl(e.target.value)}
                        className="flex-1 text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-blue-600"
                      />
                      {trackingUrl && (
                        <a
                          href={trackingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-2 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold hover:bg-blue-100 flex items-center gap-1 shrink-0"
                          title="Test Live Tracking URL"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Track</span>
                        </a>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Actual Dispatch Date</label>
                    <input
                      type="date"
                      value={dispatchedAt}
                      onChange={(e) => setDispatchedAt(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Expected Delivery Date</label>
                    <input
                      type="date"
                      value={estimatedDelivery}
                      onChange={(e) => setEstimatedDelivery(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Delivery Destination Address</label>
                  <input
                    type="text"
                    value={recipientAddress}
                    onChange={(e) => setRecipientAddress(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSaveShipment}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
                  >
                    <span>Save Courier & Tracking Info</span>
                  </button>
                </div>
              </div>

              {/* Status Update Control */}
              <div className="p-4 rounded-xl bg-orange-50/50 border border-orange-200/80 space-y-4">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-orange-500" />
                  <span>Update Shipment Status</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Current Shipment Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-orange-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-bold bg-white"
                    >
                      {STATUS_LIST.map(st => (
                        <option key={st.id} value={st.id}>{st.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Status Note / Hub Update</label>
                    <input
                      type="text"
                      placeholder="e.g. Arrived at Ahmedabad sorting facility"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-orange-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 bg-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleUpdateStatus}
                    className="px-4 py-2 bg-[#FF5C00] hover:bg-[#E05200] text-white rounded-lg text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
                  >
                    <span>Update Status & Notify</span>
                  </button>
                </div>
              </div>

              {/* Delivery Confirmation */}
              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Record Delivery Confirmation</span>
                  </h3>
                  {status === 'DELIVERED' && (
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                      ✓ Confirmed Delivered
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Delivered Timestamp</label>
                    <input
                      type="datetime-local"
                      value={actualDelivery}
                      onChange={(e) => setActualDelivery(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Recipient Note / Signature Confirmation</label>
                    <input
                      type="text"
                      placeholder="e.g. Received by Mr. Patel (Security desk), OTP confirmed"
                      value={deliveryNotes}
                      onChange={(e) => setDeliveryNotes(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleConfirmDelivery}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm Order Delivered</span>
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: STATUS TIMELINE */}
          {activeTab === 'timeline' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-blue-500" />
                <span>Consignment Status Audit History</span>
              </h3>

              {statusHistory.length > 0 ? (
                <div className="space-y-3 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-gray-200">
                  {statusHistory.map((item, idx) => (
                    <div key={idx} className="relative flex items-start gap-4 ml-1">
                      <div className="w-6 h-6 rounded-full bg-blue-50 border-2 border-blue-500 flex items-center justify-center shrink-0 z-10 text-blue-600">
                        <Clock className="w-3 h-3" />
                      </div>
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl flex-1 text-xs">
                        <div className="flex items-center justify-between">
                          <StatusBadge status={item.status} />
                          <span className="text-[10px] text-gray-400 font-mono">
                            {new Date(item.timestamp).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <p className="font-semibold text-gray-800 mt-1">{item.note}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">Updated by: {item.updatedBy || 'Staff'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-xl">
                  No status transition events logged yet.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: WHATSAPP NOTIFICATION CENTER */}
          {activeTab === 'whatsapp' && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900">
                <p className="font-bold mb-1 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-emerald-600" />
                  <span>Customer WhatsApp Notification Hub</span>
                </p>
                <p className="text-emerald-700">
                  Select any of the 5 standard customer communication templates below. Clicking the button opens WhatsApp Click-to-Chat with the full message pre-populated for customer: <span className="font-bold">{customer.name}</span> ({customer.phone}).
                </p>
              </div>

              {/* Template Selectors */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                {[
                  { id: 'READY_FOR_DISPATCH', label: '1. Ready for Dispatch' },
                  { id: 'SHIPPED', label: '2. Order Shipped' },
                  { id: 'TRACKING_UPDATE', label: '3. Tracking Number' },
                  { id: 'DELIVERY_UPDATE', label: '4. Delivery Update' },
                  { id: 'ORDER_DELIVERED', label: '5. Order Delivered' }
                ].map(t => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTemplate(t.id)}
                    className={`p-2.5 rounded-xl text-left border text-xs transition-all ${
                      selectedTemplate === t.id
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold shadow-sm'
                        : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Message Preview Box */}
              {whatsappLinks[selectedTemplate] ? (
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      Pre-filled WhatsApp Message Preview
                    </span>
                    <a
                      href={whatsappLinks[selectedTemplate].url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Send WhatsApp to Customer</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <pre className="p-3 bg-white rounded-lg border border-gray-200 text-xs font-mono text-gray-800 whitespace-pre-wrap leading-relaxed">
                    {whatsappLinks[selectedTemplate].message}
                  </pre>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-xl">
                  Loading WhatsApp template preview...
                </div>
              )}

            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            Close
          </button>

          <span className="text-xs text-gray-400">
            Logistics Hub • SCAUP LINE Designing & Printing
          </span>
        </div>

      </div>
    </div>
  );
}
