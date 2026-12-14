import React, { useState, useEffect } from 'react';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import {
  Users,
  Search,
  MessageSquare,
  Eye,
  Edit2,
  Phone,
  Mail,
  Building,
  MapPin,
  Calendar,
  Clock,
  Plus,
  X,
  FileText,
  DollarSign,
  ShieldCheck,
  Send,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Filter,
  ArrowUpDown
} from 'lucide-react';

import { CustomerCodeBadge } from '../utils/customerCode';

// Sort choices for the customer list (field + direction sent to the API).
const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'customerNumber:asc', label: 'Code: SCL-0001 → up' },
  { value: 'customerNumber:desc', label: 'Code: highest first' },
  { value: 'name:asc', label: 'Name: A → Z' },
  { value: 'name:desc', label: 'Name: Z → A' }
];

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [sort, setSort] = useState('createdAt:desc');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  // Detail Modal State
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [activeTab, setActiveTab] = useState('enquiries'); // enquiries, orders, communication

  // Edit Customer Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: '',
    phone: '',
    email: '',
    companyName: '',
    address: '',
    city: '',
    state: '',
    pincode: ''
  });
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [editError, setEditError] = useState('');

  // Add Communication Note State
  const [newNote, setNewNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const token = localStorage.getItem('salespro_admin_token');

  const fetchCustomers = async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        sortBy: sort.split(':')[0],
        sortDir: sort.split(':')[1],
        ...(search ? { search } : {}),
        ...(selectedCity !== 'ALL' ? { city: selectedCity } : {})
      });

      const res = await fetch(`/api/admin/customers?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setCustomers(data.data);
        setPagination(data.pagination);
      }
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers(1);
  }, [search, selectedCity, sort]);

  // Open Full Customer Profile
  const handleOpenCustomerDetails = async (customer) => {
    try {
      setLoadingDetails(true);
      setSelectedCustomer(customer);
      setActiveTab('enquiries');

      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setSelectedCustomer(data.data);
      }
    } catch (err) {
      console.error('Error fetching customer profile:', err);
    } finally {
      setLoadingDetails(false);
    }
  };

  // Open Edit Customer Modal
  const handleOpenEdit = (customer) => {
    setEditFormData({
      name: customer.name || '',
      phone: customer.phone || '',
      email: customer.email || '',
      companyName: customer.companyName || '',
      address: customer.address || '',
      city: customer.city || '',
      state: customer.state || '',
      pincode: customer.pincode || ''
    });
    setEditError('');
    setIsEditModalOpen(true);
  };

  // Save Edit Customer
  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    setSavingCustomer(true);
    setEditError('');

    try {
      const res = await fetch(`/api/admin/customers/${selectedCustomer.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(editFormData)
      });
      const data = await res.json();

      if (data.success) {
        setIsEditModalOpen(false);
        // Refresh details & list
        handleOpenCustomerDetails(data.data);
        fetchCustomers(pagination.page);
      } else {
        setEditError(data.message || 'Failed to update customer');
      }
    } catch (err) {
      console.error('Error saving customer:', err);
      setEditError('Network error while updating customer');
    } finally {
      setSavingCustomer(false);
    }
  };

  // Add Communication Note
  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim() || !selectedCustomer) return;
    setSavingNote(true);

    try {
      const res = await fetch(`/api/admin/customers/${selectedCustomer.id}/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ note: newNote.trim() })
      });
      const data = await res.json();

      if (data.success) {
        setNewNote('');
        // Refresh profile
        const profileRes = await fetch(`/api/admin/customers/${selectedCustomer.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const profileData = await profileRes.json();
        if (profileData.success) {
          setSelectedCustomer(profileData.data);
        }
      } else {
        alert(data.message || 'Failed to add note');
      }
    } catch (err) {
      console.error('Error adding note:', err);
    } finally {
      setSavingNote(false);
    }
  };

  // Table Columns matching Salespro layout
  const columns = [
    {
      header: 'Code',
      accessor: 'customerCode',
      render: (c) => (
        <button type="button" onClick={() => handleOpenCustomerDetails(c)} title="Open customer profile">
          <CustomerCodeBadge customer={c} />
        </button>
      )
    },
    {
      header: 'Customer',
      accessor: 'name',
      render: (c) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#F2F4F7] text-[#344054] font-bold text-xs flex items-center justify-center flex-shrink-0 border border-[#EAECF0]">
            {c.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <span className="font-bold text-xs text-[#101828] block truncate hover:text-[#E87532] cursor-pointer" onClick={() => handleOpenCustomerDetails(c)}>
              {c.name}
            </span>
            <span className="text-[11px] text-[#667085] truncate block">
              {c.email || 'No email registered'}
            </span>
          </div>
        </div>
      )
    },
    {
      header: 'WhatsApp / Phone',
      accessor: 'phone',
      render: (c) => (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="font-mono text-xs font-semibold text-[#101828]">{c.phone}</span>
          <a
            href={c.whatsappChatUrl}
            target="_blank"
            rel="noreferrer"
            className="p-1 text-[#25D366] hover:bg-emerald-50 rounded transition-colors"
            title="Open WhatsApp Chat with customer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
          </a>
        </div>
      )
    },
    {
      header: 'Company / Brand',
      accessor: 'companyName',
      render: (c) => (
        <span className="text-xs text-[#344054] font-medium">
          {c.companyName || 'Individual Client'}
        </span>
      )
    },
    {
      header: 'City / State',
      accessor: 'city',
      render: (c) => (
        <div className="text-xs text-[#475467]">
          <span>{c.city || '—'}</span>
          {c.state && <span className="text-[11px] text-[#667085] block">{c.state}</span>}
        </div>
      )
    },
    {
      header: 'Total Enquiries',
      accessor: 'totalEnquiries',
      render: (c) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F2F4F7] text-[#344054]">
          {c.totalEnquiries || 0} {c.totalEnquiries === 1 ? 'Enquiry' : 'Enquiries'}
        </span>
      )
    },
    {
      header: 'Last Active',
      accessor: 'lastEnquiry',
      render: (c) => (
        <span className="text-xs text-[#667085]">
          {c.lastEnquiry
            ? new Date(c.lastEnquiry.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
            : '—'}
        </span>
      )
    },
    {
      header: 'Actions',
      align: 'right',
      render: (c) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleOpenCustomerDetails(c)}
            className="p-1.5 text-[#667085] hover:text-[#101828] hover:bg-[#F2F4F7] rounded-lg transition-colors"
            title="View Customer Profile"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedCustomer(c);
              handleOpenEdit(c);
            }}
            className="p-1.5 text-[#667085] hover:text-[#E87532] hover:bg-orange-50 rounded-lg transition-colors"
            title="Edit Contact Info"
          >
            <Edit2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <AdminLayout
      breadcrumbs={['Business Management', 'Customers']}
      actions={
        <div className="flex items-center gap-2">
          {/* Sort */}
          <div className="flex items-center gap-1.5 bg-white border border-[#D0D5DD] rounded-lg px-2.5 py-1.5 text-xs text-[#344054]">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#667085]" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort customers"
              className="bg-transparent text-xs font-semibold text-[#344054] outline-none cursor-pointer"
            >
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {/* City Filter Dropdown */}
          <div className="flex items-center gap-1.5 bg-white border border-[#D0D5DD] rounded-lg px-2.5 py-1.5 text-xs text-[#344054]">
            <Filter className="w-3.5 h-3.5 text-[#667085]" />
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="bg-transparent text-xs font-semibold text-[#344054] outline-none cursor-pointer"
            >
              <option value="ALL">All Cities</option>
              <option value="Mumbai">Mumbai</option>
              <option value="Pune">Pune</option>
              <option value="Delhi">Delhi</option>
              <option value="Ahmedabad">Ahmedabad</option>
              <option value="Bangalore">Bangalore</option>
            </select>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Header Title & Search */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-[#EAECF0] shadow-xs">
          <div>
            <h2 className="text-base font-bold text-[#101828] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#E87532]" />
              Customer Directory
            </h2>
            <p className="text-xs text-[#667085] mt-0.5">
              Verified clients with order records and recorded WhatsApp communication history.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#98A2B3] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by code (SCL-0001), name, phone…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F9FAFB] border border-[#D0D5DD] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#E87532]"
            />
          </div>
        </div>

        {/* Data Table */}
        <DataTable
          columns={columns}
          data={customers}
          loading={loading}
          totalItems={pagination.total}
          currentPage={pagination.page}
          pageSize={pagination.limit}
          onPageChange={(p) => fetchCustomers(p)}
        />
      </div>

      {/* ========================================================= */}
      {/* DRAWER / MODAL: CUSTOMER PROFILE & HISTORY */}
      {/* ========================================================= */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-[#101828]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-[#EAECF0] w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-[#EAECF0] flex items-center justify-between bg-[#F8F9FC]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#E87532] text-white font-bold text-sm flex items-center justify-center shadow-xs">
                  {selectedCustomer.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <CustomerCodeBadge customer={selectedCustomer} />
                    <h3 className="text-base font-bold text-[#101828]">{selectedCustomer.name}</h3>
                    {selectedCustomer.companyName && (
                      <span className="text-[11px] font-semibold text-[#344054] bg-white border border-[#D0D5DD] px-2 py-0.5 rounded-md">
                        {selectedCustomer.companyName}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-[#667085] mt-1 font-mono">
                    <span>+{selectedCustomer.phone}</span>
                    {selectedCustomer.city && <span>• {selectedCustomer.city}, {selectedCustomer.state}</span>}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={selectedCustomer.whatsappChatUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#25D366] hover:bg-[#20ba59] rounded-lg transition-colors shadow-xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp Chat</span>
                  <ExternalLink className="w-3 h-3 opacity-80" />
                </a>
                <button
                  type="button"
                  onClick={() => handleOpenEdit(selectedCustomer)}
                  className="p-2 text-[#667085] hover:text-[#101828] hover:bg-gray-100 rounded-lg transition-colors"
                  title="Edit Customer Details"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="p-2 text-[#98A2B3] hover:text-[#101828] rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Profile Overview Stats */}
            <div className="grid grid-cols-3 gap-4 p-4 bg-[#FAFBFC] border-b border-[#EAECF0] text-center">
              <div>
                <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider block">Total Enquiries</span>
                <span className="text-base font-bold text-[#101828]">{selectedCustomer.enquiries?.length || selectedCustomer.totalEnquiries || 0}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider block">Confirmed Orders</span>
                <span className="text-base font-bold text-[#E87532]">{selectedCustomer.confirmedOrders || 0}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider block">Total Spend</span>
                <span className="text-base font-bold text-emerald-700">₹{(selectedCustomer.totalSpend || 0).toLocaleString()}</span>
              </div>
            </div>

            {/* Tabs Header */}
            <div className="flex border-b border-[#EAECF0] px-5 bg-white gap-4 text-xs font-semibold">
              {[
                { id: 'enquiries', label: `Previous Enquiries (${selectedCustomer.enquiries?.length || 0})` },
                { id: 'contact', label: 'Contact & Delivery Info' },
                { id: 'communication', label: `Communication History (${selectedCustomer.communicationHistory?.length || 0})` }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-3 border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-[#E87532] text-[#E87532]'
                      : 'border-transparent text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Body */}
            <div className="overflow-y-auto flex-1 p-5 space-y-4">
              
              {/* TAB 1: PREVIOUS ENQUIRIES */}
              {activeTab === 'enquiries' && (
                <div className="space-y-3">
                  {selectedCustomer.enquiries?.length === 0 ? (
                    <div className="py-12 text-center text-xs text-[#667085]">No enquiry records found.</div>
                  ) : (
                    selectedCustomer.enquiries?.map(enq => (
                      <div key={enq.id} className="p-4 border border-[#EAECF0] rounded-xl bg-white hover:border-[#D0D5DD] transition-all space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#101828]">#{enq.enquiryNumber}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F2F4F7] text-[#344054]">
                              {enq.status}
                            </span>
                          </div>
                          <span className="text-xs text-[#667085]">
                            {new Date(enq.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                        </div>

                        {/* Items in this enquiry */}
                        <div className="pt-2 border-t border-[#F2F4F7] space-y-1">
                          {enq.items?.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between text-xs text-[#475467]">
                              <span>• {item.category?.name || 'Custom Item'} (Qty: {item.quantity})</span>
                              <span className="text-[11px] font-semibold text-[#E87532]">
                                {item.serviceType?.replace(/_/g, ' ')}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 2: CONTACT & DELIVERY INFO */}
              {activeTab === 'contact' && (
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="p-4 bg-[#F9FAFB] rounded-xl border border-[#EAECF0] space-y-2">
                    <span className="text-[10px] font-bold uppercase text-[#667085] block">Contact Details</span>
                    <div><span className="text-[#667085]">Full Name:</span> <strong className="text-[#101828]">{selectedCustomer.name}</strong></div>
                    <div><span className="text-[#667085]">Phone:</span> <strong className="text-[#101828]">+{selectedCustomer.phone}</strong></div>
                    <div><span className="text-[#667085]">Email:</span> <strong className="text-[#101828]">{selectedCustomer.email || '—'}</strong></div>
                    <div><span className="text-[#667085]">Company:</span> <strong className="text-[#101828]">{selectedCustomer.companyName || '—'}</strong></div>
                  </div>

                  <div className="p-4 bg-[#F9FAFB] rounded-xl border border-[#EAECF0] space-y-2">
                    <span className="text-[10px] font-bold uppercase text-[#667085] block">Courier Delivery Address</span>
                    <div><span className="text-[#667085]">Street:</span> <strong className="text-[#101828]">{selectedCustomer.address || '—'}</strong></div>
                    <div><span className="text-[#667085]">City:</span> <strong className="text-[#101828]">{selectedCustomer.city || '—'}</strong></div>
                    <div><span className="text-[#667085]">State:</span> <strong className="text-[#101828]">{selectedCustomer.state || '—'}</strong></div>
                    <div><span className="text-[#667085]">Pincode:</span> <strong className="text-[#101828]">{selectedCustomer.pincode || '—'}</strong></div>
                  </div>
                </div>
              )}

              {/* TAB 3: COMMUNICATION HISTORY & RECORDING */}
              {activeTab === 'communication' && (
                <div className="space-y-4">
                  {/* Add Communication Note Box */}
                  <form onSubmit={handleAddNote} className="p-3.5 bg-[#F9FAFB] border border-[#EAECF0] rounded-xl space-y-2">
                    <label className="text-xs font-bold text-[#344054] block">
                      Record Customer Call / WhatsApp Note
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g. Spoke to client on WhatsApp; confirmed 500 cards with Gold Foil..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        className="flex-1 px-3 py-1.5 text-xs bg-white border border-[#D0D5DD] rounded-lg outline-none focus:ring-1 focus:ring-[#E87532]"
                      />
                      <button
                        type="submit"
                        disabled={savingNote || !newNote.trim()}
                        className="px-4 py-1.5 text-xs font-semibold text-white bg-[#1D2939] hover:bg-[#101828] rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>Log Note</span>
                      </button>
                    </div>
                  </form>

                  {/* Timeline Events List */}
                  <div className="space-y-2">
                    {selectedCustomer.communicationHistory?.length === 0 ? (
                      <p className="text-xs text-[#667085] text-center py-6">No communication events recorded yet.</p>
                    ) : (
                      selectedCustomer.communicationHistory?.map((tl, i) => (
                        <div key={i} className="p-3 border border-[#EAECF0] rounded-xl bg-white text-xs space-y-1">
                          <div className="flex items-center justify-between text-[#667085]">
                            <span className="font-semibold text-[#344054]">{tl.action}</span>
                            <span className="text-[11px] font-mono">
                              {new Date(tl.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#475467]">Logged by: {tl.performedBy} {tl.enquiryNumber && `(Enquiry #${tl.enquiryNumber})`}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[#EAECF0] flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="px-4 py-2 text-xs font-semibold text-[#344054] bg-[#F2F4F7] hover:bg-[#EAECF0] rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: EDIT CUSTOMER DETAILS */}
      {/* ========================================================= */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#101828]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-[#EAECF0] w-full max-w-lg p-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between mb-4 border-b border-[#EAECF0] pb-3">
              <h3 className="text-sm font-bold text-[#101828]">Edit Customer Information</h3>
              <button type="button" onClick={() => setIsEditModalOpen(false)} className="text-[#98A2B3] hover:text-[#344054]">
                <X className="w-4 h-4" />
              </button>
            </div>

            {editError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCustomer} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={editFormData.name}
                    onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-[#D0D5DD] rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={editFormData.phone}
                    onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-[#D0D5DD] rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">Email Address</label>
                  <input
                    type="email"
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-[#D0D5DD] rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">Company / Brand</label>
                  <input
                    type="text"
                    value={editFormData.companyName}
                    onChange={(e) => setEditFormData({ ...editFormData, companyName: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-[#D0D5DD] rounded-lg outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#344054] mb-1">Street Address</label>
                <input
                  type="text"
                  value={editFormData.address}
                  onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs border border-[#D0D5DD] rounded-lg outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#344054] mb-1">City</label>
                  <input
                    type="text"
                    value={editFormData.city}
                    onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-[#D0D5DD] rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#344054] mb-1">State</label>
                  <input
                    type="text"
                    value={editFormData.state}
                    onChange={(e) => setEditFormData({ ...editFormData, state: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-[#D0D5DD] rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#344054] mb-1">Postal Code</label>
                  <input
                    type="text"
                    value={editFormData.pincode}
                    onChange={(e) => setEditFormData({ ...editFormData, pincode: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-[#D0D5DD] rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#EAECF0] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-[#344054] bg-white border border-[#D0D5DD] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCustomer}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[#E87532] hover:bg-[#d66524] rounded-lg transition-colors disabled:opacity-50"
                >
                  {savingCustomer ? 'Saving...' : 'Update Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
