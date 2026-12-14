import React, { useState, useEffect } from 'react';
import AdminLayout from '../components/AdminLayout';
import StatusBadge from '../components/StatusBadge';
import QuotationModal from '../components/QuotationModal';
import QuotationDetailModal from '../components/QuotationDetailModal';
import {
  FileText,
  Search,
  Filter,
  Plus,
  Download,
  Share2,
  Eye,
  Edit2,
  CheckCircle,
  TrendingUp,
  Clock,
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import axios from 'axios';
import { downloadQuotationPdf } from '../utils/downloadQuotationPdf';
import { CustomerCodeBadge } from '../utils/customerCode';

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All Quotations' },
  { value: 'DRAFT', label: 'Drafts' },
  { value: 'SENT', label: 'Sent to Customer' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'EXPIRED', label: 'Expired' }
];

export default function Quotations() {
  const [quotations, setQuotations] = useState([]);
  const [stats, setStats] = useState({
    totalCount: 0,
    acceptedCount: 0,
    pendingCount: 0,
    totalQuotedValue: 0
  });
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingQuotation, setEditingQuotation] = useState(null);
  const [selectedQuotation, setSelectedQuotation] = useState(null);

  const token = localStorage.getItem('salespro_admin_token');

  useEffect(() => {
    fetchQuotations();
  }, [search, statusFilter, pagination.page]);

  const fetchQuotations = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit
      });

      if (search.trim()) params.append('search', search.trim());
      if (statusFilter !== 'ALL') params.append('status', statusFilter);

      const res = await axios.get(`/api/admin/quotations?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success) {
        setQuotations(res.data.data);
        if (res.data.stats) {
          setStats(res.data.stats);
        }
        if (res.data.pagination) {
          setPagination(prev => ({
            ...prev,
            total: res.data.pagination.total,
            totalPages: res.data.pagination.totalPages
          }));
        }
      }
    } catch (err) {
      console.error('Error fetching quotations:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetail = async (quote) => {
    try {
      const res = await axios.get(`/api/admin/quotations/${quote.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setSelectedQuotation(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching detailed quote:', err);
      setSelectedQuotation(quote);
    }
  };

  const handleEdit = (quote) => {
    setEditingQuotation(quote);
    setCreateModalOpen(true);
  };

  const handleCreateNew = () => {
    setEditingQuotation(null);
    setCreateModalOpen(true);
  };

  const handleDownloadPDF = (e, quoteId, quotationNumber) => {
    e.stopPropagation();
    downloadQuotationPdf(quoteId, quotationNumber);
  };

  const handleWhatsAppShare = (e, quote) => {
    e.stopPropagation();
    const customer = quote.customer || quote.enquiry?.customer || {};
    const cleanPhone = customer.phone ? customer.phone.replace(/\D/g, '') : '';
    const text = encodeURIComponent(
      `Hello ${customer.name || 'Customer'}, please review Quotation #${quote.quotationNumber} from SCAUP LINE Printing & Packaging.\nTotal Amount: ₹${quote.grandTotal.toFixed(2)}`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${text}`, '_blank');
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Top Header & Breadcrumb */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#667085] mb-1">
              <span>Business Management</span>
              <span>/</span>
              <span className="text-[#1D2939]">Quotations</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#1D2939] tracking-tight">
              Commercial Quotations & Estimates
            </h1>
            <p className="text-xs text-[#667085] mt-0.5">
              Manage client price estimates, dynamic tax/discount calculations, PDF generation, and order conversions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleCreateNew}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#E87532] hover:bg-[#d06324] text-white text-xs font-extrabold rounded-xl shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create Quotation
            </button>
          </div>
        </div>

        {/* 4 Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-[#667085]">Total Quotations</span>
              <div className="text-2xl font-black text-[#1D2939] mt-1">{stats.totalCount}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#F2F4F7] flex items-center justify-center text-[#475467]">
              <FileText className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-[#667085]">Accepted & Converted</span>
              <div className="text-2xl font-black text-[#027A48] mt-1">{stats.acceptedCount}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] flex items-center justify-center text-[#027A48]">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-[#667085]">Pending Decisions</span>
              <div className="text-2xl font-black text-[#F79009] mt-1">{stats.pendingCount}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FEF0C7] flex items-center justify-center text-[#B54708]">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-[#667085]">Total Quoted Pipeline</span>
              <div className="text-2xl font-black text-[#E87532] mt-1">₹ {stats.totalQuotedValue.toLocaleString('en-IN')}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FFF4EE] flex items-center justify-center text-[#E87532]">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Filters & Search Toolbar */}
        <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by quote #, customer code (SCL-0001), name, phone…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPagination(prev => ({ ...prev, page: 1 }));
                }}
                className="w-full pl-9 pr-3 py-2 bg-[#FAFBFC] border border-[#D0D5DD] rounded-xl text-xs font-medium text-[#1D2939] focus:outline-none focus:ring-2 focus:ring-[#E87532]"
              />
            </div>

            {/* Status Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              {STATUS_FILTERS.map(f => (
                <button
                  key={f.value}
                  onClick={() => {
                    setStatusFilter(f.value);
                    setPagination(prev => ({ ...prev, page: 1 }));
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    statusFilter === f.value
                      ? 'bg-[#1D2939] text-white'
                      : 'bg-[#F2F4F7] text-[#667085] hover:bg-[#EAECF0]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-white rounded-xl border border-[#EAECF0] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-[#FAFBFC] border-b border-[#EAECF0] text-[11px] font-bold text-[#475467] uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Quotation #</th>
                  <th className="py-3 px-4">Customer / Company</th>
                  <th className="py-3 px-4">Linked Enquiry</th>
                  <th className="py-3 px-4">Issued / Valid</th>
                  <th className="py-3 px-4 text-right">Grand Total (₹)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Order State</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-xs font-bold text-[#667085]">
                      Loading commercial quotations...
                    </td>
                  </tr>
                ) : quotations.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-xs font-bold text-[#667085]">
                      No quotations found matching criteria. Click "Create Quotation" to issue one.
                    </td>
                  </tr>
                ) : (
                  quotations.map((q) => {
                    const cust = q.customer || q.enquiry?.customer || q.customerSnapshot || {};
                    return (
                      <tr
                        key={q.id}
                        onClick={() => handleOpenDetail(q)}
                        className="hover:bg-[#F9FAFB] cursor-pointer transition-colors"
                      >
                        {/* Quotation # */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-[#1D2939]">#{q.quotationNumber}</span>
                            {q.revisionNumber > 1 && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-[#F2F4F7] text-[#344054] border border-[#D0D5DD]">
                                Rev-{q.revisionNumber}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Customer */}
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-[#1D2939] flex items-center gap-1.5">
                            {cust.name || <span className="font-medium text-[#98A2B3]">No customer</span>}
                            <CustomerCodeBadge customer={q.customer || q.enquiry?.customer} />
                          </div>
                          <div className="text-[11px] text-[#667085]">
                            {cust.companyName ? `${cust.companyName} • ` : ''}{cust.phone}
                          </div>
                        </td>

                        {/* Enquiry */}
                        <td className="py-3.5 px-4">
                          {q.enquiry?.enquiryNumber ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F2F4F7] text-[#344054] border border-[#D0D5DD]">
                              #{q.enquiry.enquiryNumber}
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#98A2B3]">No enquiry</span>
                          )}
                        </td>

                        {/* Issued / Valid */}
                        <td className="py-3.5 px-4">
                          <div className="text-xs font-semibold text-[#1D2939]">
                            {new Date(q.quotationDate || q.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                          </div>
                          <div className="text-[11px] text-[#98A2B3]">
                            Exp: {q.validUntil ? new Date(q.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '7 days'}
                          </div>
                        </td>

                        {/* Grand Total */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="font-extrabold text-[#1D2939]">₹ {q.grandTotal.toFixed(2)}</div>
                          <div className="text-[10px] text-[#667085]">Adv: ₹ {q.advanceAmount.toFixed(2)}</div>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 text-center">
                          <StatusBadge status={q.status} />
                        </td>

                        {/* Order Conversion */}
                        <td className="py-3.5 px-4 text-center">
                          {q.convertedToOrder ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#ECFDF5] text-[#027A48] border border-[#A6F4C5] inline-flex items-center gap-1">
                              <CheckCircle className="w-3 h-3" /> Converted
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#98A2B3] font-semibold">—</span>
                          )}
                        </td>

                        {/* Action Icons */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              title="Download PDF"
                              onClick={(e) => handleDownloadPDF(e, q.id, q.quotationNumber)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#667085] hover:text-[#1D2939] hover:bg-[#F2F4F7] transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Share on WhatsApp"
                              onClick={(e) => handleWhatsAppShare(e, q)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#25D366] hover:bg-[#ECFDF5] transition-colors"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>
                            {!q.convertedToOrder && (
                              <button
                                type="button"
                                title="Edit Quotation"
                                onClick={() => handleEdit(q)}
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#667085] hover:text-[#1D2939] hover:bg-[#F2F4F7] transition-colors"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="flex items-center justify-between px-6 py-3 border-t border-[#EAECF0] bg-[#FAFBFC] text-xs">
            <span className="text-[#667085]">
              Showing <span className="font-bold text-[#1D2939]">{quotations.length}</span> of{' '}
              <span className="font-bold text-[#1D2939]">{pagination.total}</span> quotations
            </span>

            <div className="flex items-center gap-2">
              <button
                disabled={pagination.page <= 1}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                className="px-2.5 py-1.5 rounded-lg border border-[#D0D5DD] bg-white disabled:opacity-50 text-[#344054] hover:bg-[#F2F4F7]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="font-bold text-[#344054]">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                className="px-2.5 py-1.5 rounded-lg border border-[#D0D5DD] bg-white disabled:opacity-50 text-[#344054] hover:bg-[#F2F4F7]"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Create / Edit Modal */}
      <QuotationModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={fetchQuotations}
        editingQuotation={editingQuotation}
      />

      {/* View Detail Modal */}
      <QuotationDetailModal
        isOpen={!!selectedQuotation}
        onClose={() => setSelectedQuotation(null)}
        quotation={selectedQuotation}
        onRefresh={fetchQuotations}
      />
    </AdminLayout>
  );
}
