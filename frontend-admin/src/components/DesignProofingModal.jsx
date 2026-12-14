import React, { useState, useEffect } from 'react';
import {
  X,
  Palette,
  Upload,
  CheckCircle,
  XCircle,
  Clock,
  Share2,
  FileText,
  Image as ImageIcon,
  MessageSquare,
  AlertCircle,
  History,
  Layers,
  ChevronRight,
  ExternalLink,
  Plus,
  ShieldCheck,
  Send
} from 'lucide-react';
import axios from 'axios';
import StatusBadge from './StatusBadge';

export default function DesignProofingModal({
  isOpen,
  onClose,
  enquiryId,
  onSuccess
}) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('studio'); // 'studio', 'history', 'upload'

  // Upload Revision State
  const [designerName, setDesignerName] = useState('Lead Creative Studio');
  const [previewUrlInput, setPreviewUrlInput] = useState('');
  const [previewUrls, setPreviewUrls] = useState([]);
  const [sourceFileUrl, setSourceFileUrl] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [uploadStatus, setUploadStatus] = useState('SENT_FOR_APPROVAL');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [submittingRevision, setSubmittingRevision] = useState(false);

  // Customer Feedback State
  const [feedbackInput, setFeedbackInput] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Approval / Rejection State
  const [actionLoading, setActionLoading] = useState(false);

  const token = localStorage.getItem('salespro_admin_token');

  useEffect(() => {
    if (isOpen && enquiryId) {
      fetchDesignHistory();
    }
  }, [isOpen, enquiryId]);

  const fetchDesignHistory = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/admin/designs/${enquiryId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setData(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching design details:', err);
      alert('Failed to load design details');
    } finally {
      setLoading(false);
    }
  };

  // Upload Single File to /api/admin/upload
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFile(true);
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
        setPreviewUrls(prev => [...prev, fullUrl]);
      }
    } catch (err) {
      console.error('File upload failed:', err);
      alert('Failed to upload design file');
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const handleAddUrl = () => {
    if (previewUrlInput.trim()) {
      setPreviewUrls(prev => [...prev, previewUrlInput.trim()]);
      setPreviewUrlInput('');
    }
  };

  const handleRemovePreviewUrl = (idx) => {
    setPreviewUrls(prev => prev.filter((_, i) => i !== idx));
  };

  // Submit New / Revised Design
  const handleSubmitRevision = async (e) => {
    e.preventDefault();
    if (previewUrls.length === 0 && !previewUrlInput.trim()) {
      alert('Please upload or provide at least one design proof preview');
      return;
    }

    const finalUrls = [...previewUrls];
    if (previewUrlInput.trim()) {
      finalUrls.push(previewUrlInput.trim());
    }

    setSubmittingRevision(true);
    try {
      await axios.post(`/api/admin/designs/${enquiryId}/revisions`, {
        previewUrls: finalUrls,
        sourceFileUrl: sourceFileUrl.trim() || null,
        designerName,
        internalNotes,
        status: uploadStatus
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Reset form
      setPreviewUrls([]);
      setPreviewUrlInput('');
      setSourceFileUrl('');
      setInternalNotes('');
      setActiveTab('studio');
      fetchDesignHistory();
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error('Error uploading revision:', err);
      alert(err.response?.data?.message || 'Failed to upload revision');
    } finally {
      setSubmittingRevision(false);
    }
  };

  // Record Customer Feedback (Revision Requested)
  const handleRecordFeedback = async (revisionId) => {
    if (!feedbackInput.trim()) {
      alert('Please enter the customer feedback');
      return;
    }

    setSubmittingFeedback(true);
    try {
      await axios.post(`/api/admin/designs/${revisionId}/feedback`, {
        feedback: feedbackInput.trim()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setFeedbackInput('');
      fetchDesignHistory();
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error('Error recording feedback:', err);
      alert(err.response?.data?.message || 'Failed to record feedback');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  // Record Customer Approval
  const handleRecordApproval = async (revisionId) => {
    const confirmApprove = window.confirm(
      'Are you sure you want to mark this artwork design as EXPLICITLY APPROVED by the customer?\n\nThis confirms the customer approved the proof via WhatsApp and authorizes plate-making & print scheduling.'
    );
    if (!confirmApprove) return;

    setActionLoading(true);
    try {
      await axios.post(`/api/admin/designs/${revisionId}/approve`, {
        approvalNotes: 'Customer confirmed approval of vector proof via WhatsApp'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      fetchDesignHistory();
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error('Error approving design:', err);
      alert(err.response?.data?.message || 'Failed to record approval');
    } finally {
      setActionLoading(false);
    }
  };

  // Record Rejection
  const handleRecordRejection = async (revisionId) => {
    const reason = window.prompt('Please enter the reason for design rejection:');
    if (!reason || !reason.trim()) return;

    setActionLoading(true);
    try {
      await axios.post(`/api/admin/designs/${revisionId}/reject`, {
        rejectionReason: reason.trim()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      fetchDesignHistory();
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error('Error rejecting design:', err);
      alert(err.response?.data?.message || 'Failed to record rejection');
    } finally {
      setActionLoading(false);
    }
  };

  // WhatsApp Share Trigger
  const handleWhatsAppShare = (revisionId) => {
    if (data?.whatsappUrl) {
      window.open(data.whatsappUrl, '_blank');
      // Record shared status on backend
      axios.post(`/api/admin/designs/${revisionId}/share-whatsapp`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      }).then(() => fetchDesignHistory());
    } else {
      const cleanPhone = data?.enquiry?.customer?.phone?.replace(/\D/g, '') || '';
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent('Hello, please review your design proof.')}`, '_blank');
    }
  };

  if (!isOpen) return null;

  const enquiry = data?.enquiry;
  const revisions = data?.revisions || [];
  const latestRev = data?.latestRevision;
  const isApproved = latestRev && (latestRev.status === 'APPROVED' || latestRev.status === 'ADMIN_APPROVED');

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl border border-[#EAECF0] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAECF0] bg-[#FAFBFC]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF4EE] border border-[#FF5C00]/20 flex items-center justify-center text-[#E87532]">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-[#1D2939]">
                  Design Proofing Studio & History
                </h2>
                {enquiry && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F2F4F7] text-[#344054] border border-[#D0D5DD]">
                    #{enquiry.enquiryNumber}
                  </span>
                )}
                {latestRev && <StatusBadge status={latestRev.status} />}
              </div>
              <p className="text-xs text-[#667085] mt-0.5">
                Client: <span className="font-bold text-[#1D2939]">{enquiry?.customer?.name}</span> ({enquiry?.customer?.companyName || 'Individual'}) • Phone: {enquiry?.customer?.phone}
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

        {/* Tab Navigation */}
        <div className="flex items-center justify-between px-6 border-b border-[#EAECF0] bg-white text-xs font-bold text-[#667085]">
          <div className="flex items-center gap-6">
            <button
              onClick={() => setActiveTab('studio')}
              className={`py-3 border-b-2 flex items-center gap-1.5 transition-colors ${
                activeTab === 'studio'
                  ? 'border-[#E87532] text-[#E87532]'
                  : 'border-transparent hover:text-[#344054]'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              Active Proof {latestRev ? `(v${latestRev.versionNumber})` : ''}
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`py-3 border-b-2 flex items-center gap-1.5 transition-colors ${
                activeTab === 'history'
                  ? 'border-[#E87532] text-[#E87532]'
                  : 'border-transparent hover:text-[#344054]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Version Timeline ({revisions.length})
            </button>
            <button
              onClick={() => setActiveTab('upload')}
              className={`py-3 border-b-2 flex items-center gap-1.5 transition-colors ${
                activeTab === 'upload'
                  ? 'border-[#E87532] text-[#E87532]'
                  : 'border-transparent hover:text-[#344054]'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              Upload {revisions.length === 0 ? 'First Design' : 'Revised Design'}
            </button>
          </div>

          {latestRev && (
            <button
              type="button"
              onClick={() => handleWhatsAppShare(latestRev.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share Proof on WhatsApp
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="py-16 text-center text-xs font-bold text-[#667085]">
              Loading design proofing workspace...
            </div>
          ) : activeTab === 'studio' ? (
            latestRev ? (
              <div className="space-y-6">
                {/* Active Proof Showcase Card */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Left: Preview Images Showcase */}
                  <div className="md:col-span-2 bg-[#FAFBFC] p-4 rounded-xl border border-[#EAECF0] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#1D2939] uppercase tracking-wider flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-[#E87532]" />
                        Design Proof Version {latestRev.versionNumber}
                      </span>
                      <span className="text-[11px] text-[#98A2B3]">
                        Uploaded {new Date(latestRev.createdAt).toLocaleString('en-IN')}
                      </span>
                    </div>

                    {latestRev.previewUrls && latestRev.previewUrls.length > 0 ? (
                      <div className="space-y-3">
                        <div className="rounded-xl overflow-hidden border border-[#EAECF0] bg-white flex items-center justify-center p-2 min-h-[300px]">
                          {latestRev.previewUrls[0].toLowerCase().endsWith('.pdf') ? (
                            <div className="flex flex-col items-center justify-center gap-2 p-8 text-center">
                              <FileText className="w-12 h-12 text-[#E87532]" />
                              <span className="text-xs font-bold text-[#1D2939]">PDF Proof Document</span>
                              <a
                                href={latestRev.previewUrls[0]}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs font-bold text-[#E87532] hover:underline flex items-center gap-1"
                              >
                                View PDF Proof in New Tab <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          ) : (
                            <img
                              src={latestRev.previewUrls[0]}
                              alt="Design Proof"
                              className="max-h-[420px] object-contain rounded-lg"
                            />
                          )}
                        </div>

                        {/* Additional previews thumbnail strip */}
                        {latestRev.previewUrls.length > 1 && (
                          <div className="flex items-center gap-2 overflow-x-auto pb-1">
                            {latestRev.previewUrls.map((url, idx) => (
                              <a
                                key={idx}
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className="w-16 h-16 shrink-0 rounded-lg border border-[#EAECF0] bg-white p-1 overflow-hidden hover:border-[#E87532] transition-colors"
                              >
                                <img src={url} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover rounded" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="py-12 text-center text-xs text-[#98A2B3]">
                        No preview images attached for this version.
                      </div>
                    )}

                    {latestRev.sourceFileUrl && (
                      <div className="pt-2 border-t border-[#EAECF0] flex items-center justify-between text-xs">
                        <span className="font-bold text-[#475467]">High-Res Source Artwork:</span>
                        <a
                          href={latestRev.sourceFileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-extrabold text-[#E87532] hover:underline flex items-center gap-1"
                        >
                          Download Vector Assets (.CDR / .AI / .PSD) <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Right: Status, Approval & Feedback Sidebar */}
                  <div className="space-y-4">
                    {/* Status Box */}
                    <div className="bg-[#111827] text-white p-5 rounded-xl space-y-3 shadow-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-gray-400 uppercase">Approval State</span>
                        <StatusBadge status={latestRev.status} />
                      </div>
                      <div>
                        <div className="text-xs text-gray-400">Lead Designer:</div>
                        <div className="text-sm font-extrabold text-white">{latestRev.designerName || 'Creative Studio'}</div>
                      </div>
                      {latestRev.sharedAt && (
                        <div className="text-[11px] text-gray-400">
                          Shared with Client: <span className="text-white font-semibold">{new Date(latestRev.sharedAt).toLocaleDateString('en-IN')}</span>
                        </div>
                      )}
                      {latestRev.approvedAt && (
                        <div className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" /> Approved on {new Date(latestRev.approvedAt).toLocaleDateString('en-IN')}
                        </div>
                      )}

                      {/* Explicit Approval Actions */}
                      <div className="pt-3 border-t border-gray-800 space-y-2">
                        {!isApproved ? (
                          <>
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => handleRecordApproval(latestRev.id)}
                              className="w-full py-2.5 bg-[#027A48] hover:bg-[#05603A] text-white text-xs font-bold rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5"
                            >
                              <CheckCircle className="w-4 h-4" />
                              {actionLoading ? 'Recording...' : 'Record Customer Approval'}
                            </button>
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => handleRecordRejection(latestRev.id)}
                              className="w-full py-2 bg-red-950/40 hover:bg-red-950 text-red-300 border border-red-800 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5"
                            >
                              <XCircle className="w-4 h-4" />
                              Record Rejection
                            </button>
                          </>
                        ) : (
                          <div className="p-3 bg-emerald-950/80 border border-emerald-700 text-emerald-200 rounded-lg text-xs font-bold flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>Artwork approved! Print Queue authorized.</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Customer Feedback & Revisions Box */}
                    <div className="bg-[#FAFBFC] p-4 rounded-xl border border-[#EAECF0] space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-[#344054] uppercase tracking-wider flex items-center gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-[#E87532]" />
                          Customer Feedback
                        </h4>
                      </div>

                      {latestRev.customerFeedback ? (
                        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
                          "{latestRev.customerFeedback}"
                        </div>
                      ) : (
                        <p className="text-xs text-[#98A2B3]">
                          No feedback recorded yet. Client has not requested any modifications.
                        </p>
                      )}

                      {!isApproved && (
                        <div className="space-y-2 pt-2 border-t border-[#EAECF0]">
                          <label className="block text-[11px] font-bold text-[#475467]">
                            Log Modification Notes (WhatsApp)
                          </label>
                          <textarea
                            rows="2"
                            placeholder="e.g. Client requested: Make logo 20% larger, change foil to rose gold"
                            value={feedbackInput}
                            onChange={(e) => setFeedbackInput(e.target.value)}
                            className="w-full text-xs p-2 rounded-lg border border-[#D0D5DD] bg-white focus:outline-none focus:ring-1 focus:ring-[#E87532]"
                          />
                          <button
                            type="button"
                            disabled={submittingFeedback || !feedbackInput.trim()}
                            onClick={() => handleRecordFeedback(latestRev.id)}
                            className="w-full py-1.5 bg-[#1D2939] hover:bg-[#101828] text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
                          >
                            {submittingFeedback ? 'Saving...' : 'Save Feedback (Revision Requested)'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-16 text-center space-y-3 bg-[#FAFBFC] rounded-2xl border border-dashed border-[#D0D5DD] p-8">
                <Palette className="w-12 h-12 text-[#98A2B3] mx-auto" />
                <h3 className="text-sm font-bold text-[#1D2939]">No Designs Uploaded Yet</h3>
                <p className="text-xs text-[#667085] max-w-md mx-auto">
                  This order requires design services. Click below to upload the first design proof (Version 1).
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('upload')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#E87532] text-white text-xs font-bold rounded-xl shadow-xs hover:bg-[#d06324]"
                >
                  <Plus className="w-4 h-4" /> Upload First Design (v1)
                </button>
              </div>
            )
          ) : activeTab === 'history' ? (
            /* Version Timeline */
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-[#344054] uppercase tracking-wider">
                Artwork Design Revision History ({revisions.length} Revisions)
              </h3>
              {revisions.length === 0 ? (
                <div className="text-xs text-[#98A2B3] p-6 text-center bg-[#FAFBFC] rounded-xl border border-[#EAECF0]">
                  No design revisions uploaded yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {revisions.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-5 rounded-xl border border-[#EAECF0] bg-[#FAFBFC] space-y-3 hover:border-[#D0D5DD] transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-[#1D2939]">
                            Version #{rev.versionNumber}
                          </span>
                          <StatusBadge status={rev.status} />
                          {rev.approvedByAdmin && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#ECFDF5] text-[#027A48]">
                              Approved
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-[#98A2B3]">
                          {new Date(rev.createdAt).toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div>
                          <span className="text-[#667085] block">Designer:</span>
                          <span className="font-bold text-[#1D2939]">{rev.designerName || 'Creative Studio'}</span>
                        </div>
                        <div>
                          <span className="text-[#667085] block">Internal Notes:</span>
                          <span className="text-[#344054]">{rev.internalNotes || '—'}</span>
                        </div>
                        <div>
                          <span className="text-[#667085] block">Customer Feedback:</span>
                          <span className="text-amber-800 font-medium">{rev.customerFeedback || 'No feedback logged'}</span>
                        </div>
                      </div>

                      {rev.previewUrls && rev.previewUrls.length > 0 && (
                        <div className="flex items-center gap-2 pt-2 border-t border-[#EAECF0]">
                          <span className="text-[11px] font-bold text-[#667085]">Preview Proofs:</span>
                          {rev.previewUrls.map((url, idx) => (
                            <a
                              key={idx}
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-bold text-[#E87532] hover:underline flex items-center gap-1"
                            >
                              Proof #{idx + 1} <ExternalLink className="w-3 h-3" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Upload New Revision Form */
            <form onSubmit={handleSubmitRevision} className="space-y-5 bg-[#FAFBFC] p-6 rounded-2xl border border-[#EAECF0]">
              <div>
                <h3 className="text-sm font-bold text-[#1D2939]">
                  {revisions.length === 0 ? 'Upload Initial Design (Version 1)' : `Upload Revised Design (Version ${revisions.length + 1})`}
                </h3>
                <p className="text-xs text-[#667085]">
                  Upload high-resolution mockups, PDFs, or preview images to share with the customer for explicit approval.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Lead Designer Name</label>
                  <input
                    type="text"
                    value={designerName}
                    onChange={(e) => setDesignerName(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white"
                    placeholder="e.g. Senior Vector Artist"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Status Upon Upload</label>
                  <select
                    value={uploadStatus}
                    onChange={(e) => setUploadStatus(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white font-bold"
                  >
                    <option value="SENT_FOR_APPROVAL">Sent for Approval (Ready for Client)</option>
                    <option value="IN_PROGRESS">In Progress (Internal Draft)</option>
                  </select>
                </div>
              </div>

              {/* File Uploader */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#344054]">
                  Upload Design Proof Files (Images / PDF)
                </label>
                <div className="flex items-center gap-3">
                  <label className="px-4 py-2 bg-white border border-[#D0D5DD] hover:bg-[#F2F4F7] rounded-lg text-xs font-bold text-[#344054] cursor-pointer flex items-center gap-2">
                    <Upload className="w-4 h-4 text-[#E87532]" />
                    {uploadingFile ? 'Uploading...' : 'Browse File (.jpg, .png, .pdf)'}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  <span className="text-xs text-[#98A2B3]">Or enter direct URL below</span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="https://example.com/artwork_mockup.png"
                    value={previewUrlInput}
                    onChange={(e) => setPreviewUrlInput(e.target.value)}
                    className="flex-1 text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddUrl}
                    className="px-3.5 py-2.5 bg-[#1D2939] text-white text-xs font-bold rounded-lg hover:bg-black"
                  >
                    Add URL
                  </button>
                </div>

                {previewUrls.length > 0 && (
                  <div className="pt-2 flex flex-wrap gap-2">
                    {previewUrls.map((url, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 px-3 py-1 bg-white border border-[#D0D5DD] rounded-lg text-xs">
                        <span className="truncate max-w-[200px] text-[#344054]">{url.split('/').pop()}</span>
                        <button
                          type="button"
                          onClick={() => handleRemovePreviewUrl(idx)}
                          className="text-[#98A2B3] hover:text-red-500"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Source Vector File URL */}
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">
                  Source Vector File URL (Optional .AI / .CDR / .PSD Archive)
                </label>
                <input
                  type="text"
                  placeholder="https://drive.google.com/file/d/..."
                  value={sourceFileUrl}
                  onChange={(e) => setSourceFileUrl(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white"
                />
              </div>

              {/* Internal Notes */}
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Designer Notes & Revisions Summary</label>
                <textarea
                  rows="3"
                  placeholder="e.g. Updated Pantone 871C gold foil alignment and adjusted bleed to 3mm."
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-[#D0D5DD] bg-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#EAECF0]">
                <button
                  type="button"
                  onClick={() => setActiveTab('studio')}
                  className="px-4 py-2 border border-[#D0D5DD] text-[#344054] text-xs font-bold rounded-lg hover:bg-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRevision}
                  className="px-5 py-2 bg-[#E87532] text-white text-xs font-bold rounded-lg hover:bg-[#d06324] shadow-sm flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingRevision ? 'Saving Revision...' : 'Publish Design Proof'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
