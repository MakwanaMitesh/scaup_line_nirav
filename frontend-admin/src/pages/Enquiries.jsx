import React, { useState, useEffect } from 'react';
import axios from 'axios';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import OrderDetailModal from '../components/OrderDetailModal';
import BoardView from '../components/BoardView';
import QuotationModal from '../components/QuotationModal';
import {
  FileText,
  Search,
  Filter,
  MessageSquare,
  Eye,
  Calendar,
  Layers,
  ChevronDown,
  LayoutGrid,
  List,
  Sparkles,
  ArrowRight,
  Calculator
} from 'lucide-react';
import { CustomerCodeBadge } from '../utils/customerCode';
import { ENQUIRY_STATUS_OPTIONS } from '../utils/enquiryStatus';
import EnquiryStatusSelect from '../components/EnquiryStatusSelect';

const ENQUIRY_STATUSES = [{ value: 'ALL', label: 'All Statuses' }, ...ENQUIRY_STATUS_OPTIONS];

export default function Enquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('table'); // table or board
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });

  // Detail Modal
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  const [savingStatusId, setSavingStatusId] = useState(null);
  const [quoteModalEnquiry, setQuoteModalEnquiry] = useState(null);

  const token = localStorage.getItem('salespro_admin_token');

  const fetchEnquiries = async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
        ...(search ? { search } : {}),
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        ...(sourceFilter !== 'ALL' ? { source: sourceFilter } : {}),
        ...(categoryFilter !== 'ALL' ? { categoryId: categoryFilter } : {})
      });

      const res = await fetch(`/api/admin/enquiries?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setEnquiries(data.data);
        if (data.pagination) setPagination(data.pagination);
      }
    } catch (err) {
      console.error('Error fetching enquiries:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      const data = await res.json();
      if (data.success) setCategories(data.data);
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchEnquiries(1);
  }, [search, statusFilter, categoryFilter, sourceFilter]);

  // Change an enquiry's status straight from the list.
  const handleStatusChange = async (enquiry, status) => {
    if (status === enquiry.status) return;
    const previous = enquiry.status;
    setSavingStatusId(enquiry.id);
    setEnquiries((list) => list.map((e) => (e.id === enquiry.id ? { ...e, status } : e)));
    try {
      await axios.patch(`/api/admin/enquiries/${enquiry.id}/status`, { status });
      // With a status filter on, the row may no longer belong in the list.
      if (statusFilter !== 'ALL') fetchEnquiries(pagination.page);
    } catch (err) {
      setEnquiries((list) => list.map((e) => (e.id === enquiry.id ? { ...e, status: previous } : e)));
      alert(err.response?.data?.message || 'Could not change the status. Please try again.');
    } finally {
      setSavingStatusId(null);
    }
  };

  const columns = [
    {
      header: 'Enquiry ID',
      accessor: 'enquiryNumber',
      render: (e) => (
        <span
          onClick={() => setSelectedEnquiry(e)}
          className="font-mono text-xs font-bold text-[#101828] hover:text-[#E87532] cursor-pointer"
        >
          #{e.enquiryNumber}
        </span>
      )
    },
    {
      header: 'Customer',
      accessor: 'customer',
      render: (e) => (
        <div className="flex flex-col">
          <span className="flex items-center gap-1.5">
            <span className="font-bold text-xs text-[#101828]">{e.customer?.name}</span>
            <CustomerCodeBadge customer={e.customer} />
          </span>
          <span className="text-[11px] text-[#667085]">{e.customer?.companyName || 'Individual'}</span>
        </div>
      )
    },
    {
      header: 'Phone / WhatsApp',
      accessor: 'customerPhone',
      render: (e) => (
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-[#344054]">+{e.customer?.phone}</span>
          {e.whatsappCustomerUrl && (
            <a
              href={e.whatsappCustomerUrl}
              target="_blank"
              rel="noreferrer"
              className="p-1 text-[#25D366] hover:bg-emerald-50 rounded transition-colors"
              title="Open WhatsApp Chat"
            >
              <MessageSquare className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )
    },
    {
      header: 'Configured Services',
      accessor: 'items',
      render: (e) => e.source === 'CONTACT_FORM' ? (
        <div className="max-w-xs">
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[10px] font-bold text-sky-700 uppercase tracking-wide">Contact form</span>
          <p className="mt-1 text-xs text-[#475467] line-clamp-2" title={e.notes || ''}>{e.notes || '—'}</p>
        </div>
      ) : (
        <div className="space-y-0.5 max-w-xs">
          {e.items?.map((it, i) => (
            <div key={i} className="text-xs text-[#475467] truncate">
              • <strong className="text-[#101828]">{it.category?.name}</strong> ({it.quantity})
              <span className="text-[10px] text-[#E87532] ml-1">
                [{it.serviceType?.replace(/_/g, ' ')}]
              </span>
            </div>
          ))}
        </div>
      )
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (e) => (
        <EnquiryStatusSelect value={e.status} saving={savingStatusId === e.id} onChange={(st) => handleStatusChange(e, st)} />
      )
    },
    {
      header: 'Date Submitted',
      accessor: 'createdAt',
      render: (e) => (
        <span className="text-xs text-[#667085] font-mono">
          {new Date(e.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
      )
    },
    {
      header: 'Actions',
      align: 'right',
      render: (e) => (
        <div className="flex items-center justify-end gap-1.5">
          {e.whatsappCustomerUrl && (
            <a
              href={e.whatsappCustomerUrl}
              target="_blank"
              rel="noreferrer"
              className="p-1.5 text-[#25D366] hover:bg-emerald-50 rounded-lg transition-colors"
              title="Chat with Customer"
            >
              <MessageSquare className="w-4 h-4" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setQuoteModalEnquiry(e)}
            className="p-1.5 text-[#E87532] hover:bg-[#FFF4EE] rounded-lg transition-colors"
            title="Create Commercial Quotation"
          >
            <Calculator className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedEnquiry(e)}
            className="p-1.5 text-[#667085] hover:text-[#101828] hover:bg-[#F2F4F7] rounded-lg transition-colors"
            title="View Full Details"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <AdminLayout
      breadcrumbs={['Business Management', 'Enquiries']}
      actions={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-[#D0D5DD] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#344054] outline-none cursor-pointer"
          >
            {ENQUIRY_STATUSES.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>

          {/* Source Filter */}
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            aria-label="Filter by source"
            className="bg-white border border-[#D0D5DD] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#344054] outline-none cursor-pointer"
          >
            <option value="ALL">All Sources</option>
            <option value="CATEGORY_FORM">Category forms</option>
            <option value="CONTACT_FORM">Contact page</option>
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-white border border-[#D0D5DD] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#344054] outline-none cursor-pointer"
          >
            <option value="ALL">All Categories</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>

          {/* View Switcher */}
          <div className="flex items-center bg-[#EAECF0] p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'table' ? 'bg-white text-[#101828] shadow-xs' : 'text-[#667085]'}`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'board' ? 'bg-white text-[#101828] shadow-xs' : 'text-[#667085]'}`}
              title="Board Kanban View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Top Search & Stats Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-[#EAECF0] shadow-xs">
          <div>
            <h2 className="text-base font-bold text-[#101828] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#E87532]" />
              Enquiry Management
            </h2>
            <p className="text-xs text-[#667085] mt-0.5">
              Multi-service enquiries submitted via the customer portal with WhatsApp conversation states.
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#98A2B3] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by ID, customer code (SCL-0001), name, phone…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F9FAFB] border border-[#D0D5DD] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#E87532]"
            />
          </div>
        </div>

        {/* View Mode Switch */}
        {viewMode === 'table' ? (
          <DataTable
            columns={columns}
            data={enquiries}
            loading={loading}
            totalItems={pagination.total}
            currentPage={pagination.page}
            pageSize={pagination.limit}
            onPageChange={(p) => fetchEnquiries(p)}
          />
        ) : (
          <BoardView
            orders={enquiries}
            onOrderClick={(enq) => setSelectedEnquiry(enq)}
          />
        )}
      </div>

      {/* Order Details & Workflow Modal */}
      {selectedEnquiry && (
        <OrderDetailModal
          order={selectedEnquiry}
          onClose={() => setSelectedEnquiry(null)}
          onRefresh={() => {
            fetchEnquiries(pagination.page);
            axios.get(`/api/admin/enquiries/${selectedEnquiry.id}`)
              .then((r) => setSelectedEnquiry(r.data.data))
              .catch(() => setSelectedEnquiry(null));
          }}
        />
      )}

      {/* Direct Quotation Creator */}
      {quoteModalEnquiry && (
        <QuotationModal
          isOpen={!!quoteModalEnquiry}
          onClose={() => setQuoteModalEnquiry(null)}
          prefillEnquiry={quoteModalEnquiry}
          onSuccess={() => {
            fetchEnquiries(pagination.page);
            setQuoteModalEnquiry(null);
          }}
        />
      )}
    </AdminLayout>
  );
}
