import React, { useState, useEffect } from 'react';
import {
  X,
  Printer,
  Calendar,
  User,
  Layers,
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  Play,
  Pause,
  ExternalLink
} from 'lucide-react';
import axios from 'axios';
import StatusBadge from './StatusBadge';

const MACHINE_OPTIONS = [
  'Heidelberg Speedmaster XL 75 (4-Color Offset)',
  'Komori Lithrone G40 (5-Color + Coater)',
  'HP Indigo 12000 HD Digital Press',
  'Roland VersaUV Flatbed Printer',
  'Sakurai Oliver 266EPZ Offset Press',
  'Bespoke Gold Foil & Embossing Press'
];

export default function PrintJobModal({
  isOpen,
  onClose,
  enquiryId,
  onSuccess
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState(null);

  // Form Fields
  const [printerName, setPrinterName] = useState(MACHINE_OPTIONS[0]);
  const [assignedOperator, setAssignedOperator] = useState('Chief Pressman');
  const [paperType, setPaperType] = useState('350 GSM Royal Velvet Art Card');
  const [plateSetup, setPlateSetup] = useState('4-Color CTP Plates + Thermal UV Coating');
  const [expectedCompletionDate, setExpectedCompletionDate] = useState('');
  const [totalQuantity, setTotalQuantity] = useState(1000);
  const [printedQty, setPrintedQty] = useState(0);
  const [status, setStatus] = useState('WAITING_FOR_PRINTING');
  const [productionNotes, setProductionNotes] = useState('');

  const token = localStorage.getItem('salespro_admin_token');

  useEffect(() => {
    if (isOpen && enquiryId) {
      fetchPrintJob();
    }
  }, [isOpen, enquiryId]);

  const fetchPrintJob = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/admin/production/printing/${enquiryId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        const pj = res.data.data;
        setData(pj);
        setPrinterName(pj.printerName || MACHINE_OPTIONS[0]);
        setAssignedOperator(pj.assignedOperator || 'Chief Pressman');
        setPaperType(pj.paperType || '350 GSM Art Card');
        setPlateSetup(pj.plateSetup || 'Standard CTP Offset Plates');
        setExpectedCompletionDate(pj.expectedCompletionDate ? new Date(pj.expectedCompletionDate).toISOString().split('T')[0] : '');
        setTotalQuantity(pj.totalQuantity || 1000);
        setPrintedQty(pj.printedQty || 0);
        setStatus(pj.status || 'WAITING_FOR_PRINTING');
        setProductionNotes(pj.productionNotes || pj.operatorNotes || '');
      }
    } catch (err) {
      console.error('Error fetching print job:', err);
      alert('Failed to load print job details');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // 1. Assign specifications
      await axios.put(`/api/admin/production/printing/${enquiryId}/assign`, {
        printerName,
        assignedOperator,
        paperType,
        plateSetup,
        expectedCompletionDate,
        productionNotes,
        totalQuantity: parseInt(totalQuantity, 10),
        status
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // 2. Update status & printed quantity
      await axios.patch(`/api/admin/production/printing/${enquiryId}/status`, {
        status,
        printedQty: parseInt(printedQty, 10),
        operatorNotes: productionNotes,
        printerName,
        assignedOperator
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error('Error saving print job:', err);
      alert(err.response?.data?.message || 'Failed to update print job');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const enquiry = data?.enquiry;
  const approvedRev = data?.approvedRevision;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl border border-[#EAECF0] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAECF0] bg-[#FAFBFC]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF4EE] border border-[#FF5C00]/20 flex items-center justify-center text-[#E87532]">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-[#1D2939]">
                  Printing Press Job Scheduling
                </h2>
                {enquiry && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F2F4F7] text-[#344054] border border-[#D0D5DD]">
                    #{enquiry.enquiryNumber}
                  </span>
                )}
                <StatusBadge status={status} />
                {data?.reprintCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-100 text-red-800 border border-red-200">
                    Reprint #{data.reprintCount}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#667085] mt-0.5">
                Client: <span className="font-bold text-[#1D2939]">{enquiry?.customer?.name}</span> ({enquiry?.customer?.companyName || 'Individual'})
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
          {loading ? (
            <div className="py-12 text-center text-xs font-bold text-[#667085]">
              Loading machine configuration...
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
              {/* Approved Artwork Proof Banner */}
              <div className="bg-[#FAFBFC] p-4 rounded-xl border border-[#EAECF0] flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-[#E87532] uppercase tracking-wider block">
                    Approved Artwork File for Press
                  </span>
                  <div className="text-xs font-extrabold text-[#1D2939] mt-0.5">
                    {approvedRev ? `Version ${approvedRev.versionNumber} (Approved on ${new Date(approvedRev.approvedAt || approvedRev.updatedAt).toLocaleDateString('en-IN')})` : 'Self-supplied customer artwork'}
                  </div>
                </div>

                {approvedRev?.previewUrls?.[0] && (
                  <a
                    href={approvedRev.previewUrls[0]}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D0D5DD] hover:bg-[#F2F4F7] text-[#344054] text-xs font-bold rounded-lg shadow-xs"
                  >
                    View Approved Proof <ExternalLink className="w-3.5 h-3.5 text-[#E87532]" />
                  </a>
                )}
              </div>

              {/* Grid 1: Machine, Operator, Status */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Printing Press Machine</label>
                  <select
                    value={printerName}
                    onChange={(e) => setPrinterName(e.target.value)}
                    className="w-full text-xs font-semibold p-2.5 rounded-lg border border-[#D0D5DD] bg-white focus:outline-none focus:ring-1 focus:ring-[#E87532]"
                  >
                    {MACHINE_OPTIONS.map((m, idx) => (
                      <option key={idx} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Assigned Press Operator</label>
                  <input
                    type="text"
                    value={assignedOperator}
                    onChange={(e) => setAssignedOperator(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white"
                    placeholder="e.g. Ramesh Patel (Head Pressman)"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Printing Stage Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full text-xs font-extrabold p-2.5 rounded-lg border border-[#D0D5DD] bg-white focus:outline-none focus:ring-1 focus:ring-[#E87532]"
                  >
                    <option value="WAITING_FOR_PRINTING">Waiting for Printing</option>
                    <option value="PRINTING_STARTED">Printing Started (Press Loaded)</option>
                    <option value="PRINTING_IN_PROGRESS">Printing In Progress</option>
                    <option value="PRINTING_COMPLETED">Printing Completed (Ready for QC)</option>
                    <option value="PRINTING_ON_HOLD">Printing On Hold</option>
                  </select>
                </div>
              </div>

              {/* Grid 2: Paper, Plate, Quantities & Completion Date */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Paper / Substrate</label>
                  <input
                    type="text"
                    value={paperType}
                    onChange={(e) => setPaperType(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white"
                    placeholder="e.g. 350 GSM Art Card"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Plate / Die Setup</label>
                  <input
                    type="text"
                    value={plateSetup}
                    onChange={(e) => setPlateSetup(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white"
                    placeholder="e.g. 4-Color CTP Plates"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Printed Qty / Total Qty</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      value={printedQty}
                      onChange={(e) => setPrintedQty(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white text-center font-bold"
                    />
                    <span className="text-xs font-bold text-[#98A2B3]">/</span>
                    <input
                      type="number"
                      min="1"
                      value={totalQuantity}
                      onChange={(e) => setTotalQuantity(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white text-center font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Expected Completion</label>
                  <input
                    type="date"
                    value={expectedCompletionDate}
                    onChange={(e) => setExpectedCompletionDate(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white"
                  />
                </div>
              </div>

              {/* Production Remarks */}
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Press Operator / Production Notes</label>
                <textarea
                  rows="3"
                  value={productionNotes}
                  onChange={(e) => setProductionNotes(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white"
                  placeholder="e.g. Spot UV cylinder aligned, ink density verified at 1.45 D. Target drying time 2 hours."
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EAECF0]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-[#D0D5DD] text-[#344054] text-xs font-bold rounded-lg hover:bg-[#F9FAFB]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#E87532] text-white text-xs font-bold rounded-lg hover:bg-[#d06324] shadow-sm flex items-center gap-1.5"
                >
                  <CheckCircle className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Production Job'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
