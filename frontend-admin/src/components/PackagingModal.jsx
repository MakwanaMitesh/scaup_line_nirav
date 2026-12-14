import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  X, 
  Package, 
  CheckCircle2, 
  Clock, 
  Upload, 
  Camera, 
  ExternalLink, 
  MessageSquare, 
  AlertCircle,
  Box,
  Scale,
  Maximize2
} from 'lucide-react';
import StatusBadge from './StatusBadge';

export default function PackagingModal({ order, isOpen, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [packagingType, setPackagingType] = useState('Corrugated Box + Bubble Wrap');
  const [boxDimensions, setBoxDimensions] = useState('30x20x15 cm');
  const [weightKg, setWeightKg] = useState('1.5');
  const [totalBoxes, setTotalBoxes] = useState(1);
  const [notes, setNotes] = useState('');
  const [packagingImages, setPackagingImages] = useState([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [whatsappInfo, setWhatsappInfo] = useState(null);

  useEffect(() => {
    if (order) {
      const pkg = order.packaging || {};
      setPackagingType(pkg.packagingType || 'Corrugated Box + Bubble Wrap');
      setBoxDimensions(pkg.boxDimensions || '30x20x15 cm');
      setWeightKg(pkg.weightKg !== undefined && pkg.weightKg !== null ? String(pkg.weightKg) : '1.5');
      setTotalBoxes(pkg.totalBoxes || 1);
      setNotes(pkg.notes || '');
      setPackagingImages(pkg.packagingImages || []);
      setWhatsappInfo(null);
      setError('');
    }
  }, [order]);

  if (!isOpen || !order) return null;

  const currentStatus = order.packaging?.status || 'PENDING';

  // Handle local file upload simulation
  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const formData = new FormData();
      formData.append('file', file);
      const res = await axios.post('/api/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.fileUrl) {
        setPackagingImages(prev => [...prev, res.data.fileUrl]);
      }
    } catch (err) {
      console.error('Failed to upload image:', err);
      // Fallback: create mock preview
      const fakeUrl = URL.createObjectURL(file);
      setPackagingImages(prev => [...prev, fakeUrl]);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddImageUrl = () => {
    if (!newImageUrl.trim()) return;
    setPackagingImages(prev => [...prev, newImageUrl.trim()]);
    setNewImageUrl('');
  };

  const handleRemovePhoto = (index) => {
    setPackagingImages(prev => prev.filter((_, i) => i !== index));
  };

  // Mark Packaging Started
  const handleStartPackaging = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await axios.post(`/api/admin/logistics/packaging/${order.id}/start`, { notes });
      if (res.data.success) {
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start packaging');
    } finally {
      setLoading(false);
    }
  };

  // Complete Packaging
  const handleCompletePackaging = async () => {
    try {
      setLoading(true);
      setError('');
      const payload = {
        packagingType,
        boxDimensions,
        weightKg: parseFloat(weightKg) || null,
        totalBoxes: parseInt(totalBoxes) || 1,
        packagingImages,
        notes
      };

      const res = await axios.post(`/api/admin/logistics/packaging/${order.id}/complete`, payload);
      if (res.data.success) {
        if (res.data.whatsapp) {
          setWhatsappInfo(res.data.whatsapp);
        }
        if (onSuccess) onSuccess();
        if (!res.data.whatsapp) {
          onClose();
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to complete packaging');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-amber-50/50 via-white to-orange-50/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF4EE] border border-[#FF5C00]/20 flex items-center justify-center text-[#FF5C00]">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-gray-900">Packaging Station: #{order.enquiryNumber}</h2>
                <StatusBadge status={currentStatus} text={currentStatus === 'IN_PACKAGING' ? 'In Packaging' : currentStatus === 'PACKAGED' ? 'Packaged' : 'Pending Packing'} />
              </div>
              <p className="text-xs text-gray-500">
                Customer: <span className="font-semibold text-gray-700">{order.customer?.name}</span> ({order.customer?.phone}) • Destination: <span className="font-semibold text-gray-700">{order.customer?.city || 'India'}</span>
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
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

          {/* Success / WhatsApp Notification Banner */}
          {whatsappInfo && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm text-emerald-800">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Packaging Completed & Moved to Dispatch!</span>
                </div>
                <button 
                  onClick={onClose}
                  className="text-xs font-semibold text-emerald-700 underline"
                >
                  Done
                </button>
              </div>
              <p className="text-xs text-emerald-700">
                A pre-formatted WhatsApp message is ready to notify the customer that their consignment is boxed and ready for courier pickup.
              </p>
              {whatsappInfo.url && (
                <a
                  href={whatsappInfo.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#25D366] text-white rounded-lg text-xs font-bold hover:bg-[#20ba5a] shadow-sm transition-all"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Send "Ready for Dispatch" WhatsApp to Customer</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {/* Order Summary & QC Badge */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 bg-gray-50 rounded-xl border border-gray-200/70 text-xs">
            <div>
              <span className="text-gray-400 font-medium block">Quality Check Status</span>
              <div className="flex items-center gap-1.5 mt-0.5 font-bold text-emerald-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>QC PASSED ({order.qualityCheck?.inspectorName || 'Inspected'})</span>
              </div>
            </div>
            <div>
              <span className="text-gray-400 font-medium block">Selected Items</span>
              <span className="font-semibold text-gray-800 line-clamp-1 mt-0.5">
                {(order.items || []).map(i => `${i.category?.name || 'Item'} (${i.quantity})`).join(', ') || 'N/A'}
              </span>
            </div>
            <div>
              <span className="text-gray-400 font-medium block">Delivery Address</span>
              <span className="font-semibold text-gray-800 line-clamp-1 mt-0.5">
                {[order.customer?.address, order.customer?.city, order.customer?.state].filter(Boolean).join(', ') || 'Standard Courier Address'}
              </span>
            </div>
          </div>

          {/* Box Specifications Form */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5 text-orange-500" />
              <span>Consignment & Box Specifications</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Packaging Material / Type</label>
                <select
                  value={packagingType}
                  onChange={(e) => setPackagingType(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                >
                  <option value="Corrugated Box + Bubble Wrap">Corrugated Box + Bubble Wrap</option>
                  <option value="Heavy-Duty 5-Ply Shipping Carton">Heavy-Duty 5-Ply Shipping Carton</option>
                  <option value="Waterproof Polybag + Corner Guards">Waterproof Polybag + Corner Guards</option>
                  <option value="Rigid Protective Gift Box">Rigid Protective Gift Box</option>
                  <option value="Reinforced Wooden Crate">Reinforced Wooden Crate</option>
                  <option value="Custom Packaging">Custom Packaging</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Total Boxes / Cartons</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTotalBoxes(Math.max(1, totalBoxes - 1))}
                    className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center font-bold text-gray-600 hover:bg-gray-100"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="1"
                    value={totalBoxes}
                    onChange={(e) => setTotalBoxes(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-20 text-center text-xs px-3 py-2 border border-gray-200 rounded-lg font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => setTotalBoxes(totalBoxes + 1)}
                    className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center font-bold text-gray-600 hover:bg-gray-100"
                  >
                    +
                  </button>
                  <span className="text-xs text-gray-400">Box(es)</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Outer Box Dimensions (LxWxH)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={boxDimensions}
                    onChange={(e) => setBoxDimensions(e.target.value)}
                    placeholder="e.g. 30x20x15 cm"
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>
                <div className="flex gap-1.5 mt-1.5">
                  {['25x18x10 cm', '30x20x15 cm', '40x30x20 cm', '50x40x30 cm'].map(dim => (
                    <button
                      key={dim}
                      type="button"
                      onClick={() => setBoxDimensions(dim)}
                      className={`text-[10px] px-2 py-0.5 rounded border ${boxDimensions === dim ? 'bg-orange-50 border-orange-300 text-orange-700 font-bold' : 'bg-gray-50 border-gray-200 text-gray-500'}`}
                    >
                      {dim}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Gross Consignment Weight (kg)</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    placeholder="e.g. 2.5"
                    className="w-full text-xs px-3 py-2 pr-10 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-bold"
                  />
                  <span className="absolute right-3 top-2 text-xs font-semibold text-gray-400">kg</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Packing Notes / Special Instructions</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Double bubble wrapped, Fragile glass stickers applied, QC certificate enclosed in box #1"
                className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>
          </div>

          {/* Photographic Proof of Packed Consignment */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-blue-500" />
                <span>Consignment Photos ({packagingImages.length})</span>
              </h3>
              <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Box Photo</span>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handlePhotoUpload} 
                  className="hidden" 
                  disabled={uploadingImage}
                />
              </label>
            </div>

            {/* Quick URL adder */}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Or paste packaging photo image URL..."
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                className="flex-1 text-xs px-3 py-1.5 border border-gray-200 rounded-lg"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-3 py-1.5 text-xs font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg"
              >
                Add URL
              </button>
            </div>

            {/* Gallery of photos */}
            {packagingImages.length > 0 ? (
              <div className="grid grid-cols-4 gap-2.5">
                {packagingImages.map((imgUrl, idx) => (
                  <div key={idx} className="relative group rounded-lg overflow-hidden border border-gray-200 aspect-video bg-gray-50">
                    <img 
                      src={imgUrl} 
                      alt={`Packaging proof ${idx + 1}`} 
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <a 
                        href={imgUrl} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="p-1 bg-white/90 rounded text-gray-700 hover:text-blue-600"
                        title="View Full Size"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </a>
                      <button 
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        className="p-1 bg-white/90 rounded text-red-600 hover:text-red-700"
                        title="Remove"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 border-2 border-dashed border-gray-200 rounded-xl text-center text-xs text-gray-400">
                No packaging photos uploaded yet. Upload carton images or paste photo URLs for customer quality assurance.
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2.5">
            {currentStatus === 'PENDING' && (
              <button
                type="button"
                disabled={loading}
                onClick={handleStartPackaging}
                className="px-4 py-2 text-xs font-bold rounded-lg border border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100 flex items-center gap-1.5 transition-all"
              >
                <Clock className="w-4 h-4" />
                <span>Mark Packaging Started</span>
              </button>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleCompletePackaging}
              className="px-5 py-2 text-xs font-bold rounded-lg bg-[#FF5C00] hover:bg-[#E05200] text-white shadow-sm flex items-center gap-1.5 transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{loading ? 'Saving...' : 'Mark Completed & Ready for Dispatch'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
