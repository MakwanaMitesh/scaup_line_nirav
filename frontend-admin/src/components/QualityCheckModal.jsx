import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle,
  XCircle,
  ShieldCheck,
  AlertTriangle,
  Upload,
  Camera,
  Layers,
  FileText,
  User,
  ExternalLink,
  RotateCcw
} from 'lucide-react';
import axios from 'axios';
import StatusBadge from './StatusBadge';

export default function QualityCheckModal({
  isOpen,
  onClose,
  qualityCheck,
  onSuccess
}) {
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Form Checklist & Inputs
  const [inspectorName, setInspectorName] = useState('Chief Quality Inspector');
  const [colorAccuracy, setColorAccuracy] = useState(true);
  const [cuttingAccuracy, setCuttingAccuracy] = useState(true);
  const [finishingQuality, setFinishingQuality] = useState(true);
  const [quantityVerified, setQuantityVerified] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [reprintReason, setReprintReason] = useState('');
  const [qcImages, setQcImages] = useState([]);

  const token = localStorage.getItem('salespro_admin_token');

  useEffect(() => {
    if (isOpen && qualityCheck) {
      setInspectorName(qualityCheck.inspectorName || 'Chief Quality Inspector');
      setColorAccuracy(qualityCheck.colorAccuracy !== undefined ? qualityCheck.colorAccuracy : true);
      setCuttingAccuracy(qualityCheck.cuttingAccuracy !== undefined ? qualityCheck.cuttingAccuracy : true);
      setFinishingQuality(qualityCheck.finishingQuality !== undefined ? qualityCheck.finishingQuality : true);
      setQuantityVerified(qualityCheck.quantityVerified !== undefined ? qualityCheck.quantityVerified : true);
      setRemarks(qualityCheck.remarks || qualityCheck.defectNotes || '');
      setQcImages(qualityCheck.qcImages || []);
      setReprintReason(qualityCheck.reprintReason || '');
    }
  }, [isOpen, qualityCheck]);

  if (!isOpen || !qualityCheck) return null;

  const enquiry = qualityCheck.enquiry;
  const printJob = enquiry?.printJob;

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await axios.post('/api/admin/upload', formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      if (res.data.success) {
        const fullUrl = res.data.fileUrl.startsWith('http') ? res.data.fileUrl : `${import.meta.env.VITE_API_BASE_URL || ''}${res.data.fileUrl}`;
        setQcImages(prev => [...prev, fullUrl]);
      }
    } catch (err) {
      console.error('Failed to upload inspection image:', err);
      alert('Failed to upload image');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleRemoveImage = (idx) => {
    setQcImages(prev => prev.filter((_, i) => i !== idx));
  };

  const handleInspect = async (decision) => {
    if (decision === 'FAILED' && !remarks.trim() && !reprintReason.trim()) {
      alert('Please provide defect notes / reprint reason explaining why the inspection failed.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await axios.post(
        `/api/admin/production/quality/${qualityCheck.enquiryId}/inspect`,
        {
          status: decision,
          inspectorName,
          remarks,
          defectNotes: decision === 'FAILED' ? (reprintReason || remarks) : undefined,
          reprintReason: decision === 'FAILED' ? (reprintReason || remarks) : undefined,
          colorAccuracy,
          cuttingAccuracy,
          finishingQuality,
          quantityVerified,
          qcImages
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err) {
      console.error('Error recording inspection:', err);
      alert(err.response?.data?.message || 'Failed to record inspection');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl border border-[#EAECF0] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAECF0] bg-[#FAFBFC]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] border border-[#10B981]/20 flex items-center justify-center text-[#10B981]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-[#1D2939]">
                  4-Point Quality Inspection (QC)
                </h2>
                {enquiry && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F2F4F7] text-[#344054] border border-[#D0D5DD]">
                    #{enquiry.enquiryNumber}
                  </span>
                )}
                <StatusBadge status={qualityCheck.status} />
              </div>
              <p className="text-xs text-[#667085] mt-0.5">
                Press: <span className="font-bold text-[#1D2939]">{printJob?.printerName || 'Offset Machine'}</span> • Quantity: {printJob?.totalQuantity || 1000} Units
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#98A2B3] hover:text-[#344054] hover:bg-[#F2F4F7] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Inspector Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#FAFBFC] p-4 rounded-xl border border-[#EAECF0]">
            <div>
              <label className="block text-xs font-bold text-[#344054] mb-1">QC Inspector Officer</label>
              <input
                type="text"
                value={inspectorName}
                onChange={(e) => setInspectorName(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white font-semibold"
                placeholder="e.g. Chief Quality Inspector"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#344054] mb-1">Client & Specification</label>
              <div className="text-xs font-bold text-[#1D2939] pt-2">
                {enquiry?.customer?.name} ({enquiry?.customer?.companyName || 'Individual'})
              </div>
            </div>
          </div>

          {/* 4-Point Quality Checklist */}
          <div>
            <h3 className="text-xs font-bold text-[#344054] uppercase tracking-wider mb-3">
              Standard 4-Point Quality Checklist
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Check 1 */}
              <label className="p-3.5 rounded-xl border border-[#EAECF0] bg-[#FAFBFC] flex items-center justify-between cursor-pointer hover:border-[#D0D5DD]">
                <div>
                  <span className="text-xs font-bold text-[#1D2939] block">1. Color Fidelity & Gamut</span>
                  <span className="text-[11px] text-[#667085]">Verified against approved artwork proof</span>
                </div>
                <input
                  type="checkbox"
                  checked={colorAccuracy}
                  onChange={(e) => setColorAccuracy(e.target.checked)}
                  className="w-4 h-4 text-[#E87532] rounded focus:ring-[#E87532]"
                />
              </label>

              {/* Check 2 */}
              <label className="p-3.5 rounded-xl border border-[#EAECF0] bg-[#FAFBFC] flex items-center justify-between cursor-pointer hover:border-[#D0D5DD]">
                <div>
                  <span className="text-xs font-bold text-[#1D2939] block">2. Trimming & Bleed Accuracy</span>
                  <span className="text-[11px] text-[#667085]">Precise die-cut margins and dimensions</span>
                </div>
                <input
                  type="checkbox"
                  checked={cuttingAccuracy}
                  onChange={(e) => setCuttingAccuracy(e.target.checked)}
                  className="w-4 h-4 text-[#E87532] rounded focus:ring-[#E87532]"
                />
              </label>

              {/* Check 3 */}
              <label className="p-3.5 rounded-xl border border-[#EAECF0] bg-[#FAFBFC] flex items-center justify-between cursor-pointer hover:border-[#D0D5DD]">
                <div>
                  <span className="text-xs font-bold text-[#1D2939] block">3. Finishing & Lamination Adhesion</span>
                  <span className="text-[11px] text-[#667085]">Zero peeling, spot UV/foil alignment perfect</span>
                </div>
                <input
                  type="checkbox"
                  checked={finishingQuality}
                  onChange={(e) => setFinishingQuality(e.target.checked)}
                  className="w-4 h-4 text-[#E87532] rounded focus:ring-[#E87532]"
                />
              </label>

              {/* Check 4 */}
              <label className="p-3.5 rounded-xl border border-[#EAECF0] bg-[#FAFBFC] flex items-center justify-between cursor-pointer hover:border-[#D0D5DD]">
                <div>
                  <span className="text-xs font-bold text-[#1D2939] block">4. Final Sheet Count Verified</span>
                  <span className="text-[11px] text-[#667085]">Exact count matches invoice quantity</span>
                </div>
                <input
                  type="checkbox"
                  checked={quantityVerified}
                  onChange={(e) => setQuantityVerified(e.target.checked)}
                  className="w-4 h-4 text-[#E87532] rounded focus:ring-[#E87532]"
                />
              </label>
            </div>
          </div>

          {/* Inspection Photos Upload */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-[#344054]">
                Inspection Images (Proof / Defects)
              </label>
              <label className="px-3 py-1 bg-white border border-[#D0D5DD] hover:bg-[#F2F4F7] rounded-lg text-xs font-bold text-[#344054] cursor-pointer flex items-center gap-1.5 shadow-xs">
                <Camera className="w-3.5 h-3.5 text-[#E87532]" />
                {uploadingImage ? 'Uploading...' : 'Attach Inspection Photo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            {qcImages.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {qcImages.map((img, idx) => (
                  <div key={idx} className="relative w-20 h-20 rounded-lg border border-[#EAECF0] overflow-hidden group">
                    <img src={img} alt={`QC ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      className="absolute top-1 right-1 w-5 h-5 bg-black/70 hover:bg-red-600 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[#98A2B3]">No inspection photos attached.</p>
            )}
          </div>

          {/* Remarks & Notes */}
          <div>
            <label className="block text-xs font-bold text-[#344054] mb-1">
              Quality Remarks & Inspection Summary
            </label>
            <textarea
              rows="3"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white"
              placeholder="e.g. 100% compliant with approved vector proof. Trimming tolerance +/- 0.2mm within standard."
            />
          </div>

          {/* Warning Message on Packaging Constraint */}
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Strict Packaging Gatekeeper:</span> Only orders that explicitly pass quality checking are unlocked for the Packaging team. If marked as Failed, this order will automatically be re-queued in the printing press for a full reprint.
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[#EAECF0] bg-[#FAFBFC]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[#D0D5DD] text-[#344054] text-xs font-bold rounded-lg hover:bg-white"
          >
            Cancel
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleInspect('FAILED')}
              className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-300 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4 text-red-600" />
              {submitting ? 'Processing...' : 'Mark as Failed (Send for Reprint)'}
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleInspect('PASSED')}
              className="px-5 py-2 bg-[#027A48] hover:bg-[#05603A] text-white text-xs font-bold rounded-lg shadow-sm transition-colors flex items-center gap-1.5"
            >
              <CheckCircle className="w-4 h-4" />
              {submitting ? 'Recording...' : 'Mark as Passed (Unlock Packaging)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
