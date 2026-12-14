import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Plus,
  Sliders,
  CheckCircle2,
  XCircle,
  Search,
  Edit2,
  Trash2,
  Eye,
  ArrowUpDown,
  Filter,
  Image as ImageIcon,
  Globe,
  Tag,
  AlertTriangle,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import { InputField, SelectField, TextareaField } from '../components/FormComponents';
import CategoryPhotos, { uploadCategoryPhotos } from '../components/CategoryPhotos';

export default function CategoryManager() {
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  // Filter & Search states
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('sortOrder');
  const [sortDir, setSortDir] = useState('asc');

  // Modal states
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  // Category Form State
  const initialFormData = {
    name: '',
    slug: '',
    tagline: '',
    description: '',
    coverImage: '',
    badge: '',
    metaTitle: '',
    metaDescription: '',
    sortOrder: 0,
    isActive: true
  };
  const [formData, setFormData] = useState(initialFormData);
  const [formErrors, setFormErrors] = useState({});
  const [slugStatus, setSlugStatus] = useState({ checking: false, available: null, message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [pendingPhotos, setPendingPhotos] = useState([]); // photos picked while creating a category

  // Fetch Categories
  const fetchCategories = async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page,
        limit: 10,
        sortBy,
        sortDir
      });
      if (search.trim()) params.append('search', search.trim());
      if (statusFilter !== 'ALL') params.append('status', statusFilter);

      const res = await axios.get(`/api/admin/categories?${params.toString()}`);
      if (res.data.success) {
        setCategories(res.data.data);
        if (res.data.pagination) {
          setPagination(res.data.pagination);
        }
      }
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories(1);
  }, [search, statusFilter, sortBy, sortDir]);

  // Handle Slug Validation
  const checkSlugAvailability = async (slugVal, currentCatId) => {
    if (!slugVal || slugVal.trim().length < 2) {
      setSlugStatus({ checking: false, available: null, message: '' });
      return;
    }
    setSlugStatus({ checking: true, available: null, message: 'Checking availability...' });
    try {
      const res = await axios.post('/api/admin/categories/validate-slug', {
        slug: slugVal,
        categoryId: currentCatId
      });
      if (res.data.success) {
        setSlugStatus({
          checking: false,
          available: res.data.isAvailable,
          message: res.data.isAvailable ? '✓ Slug is unique and available' : '✕ Slug already in use by another category'
        });
      }
    } catch {
      setSlugStatus({ checking: false, available: null, message: '' });
    }
  };

  // Open Add Category Modal
  const handleOpenAdd = () => {
    setSelectedCategory(null);
    setFormData({
      ...initialFormData,
      sortOrder: categories.length + 1
    });
    setPendingPhotos([]);
    setFormErrors({});
    setSlugStatus({ checking: false, available: null, message: '' });
    setIsFormModalOpen(true);
  };

  // Open Edit Category Modal
  const handleOpenEdit = (category) => {
    setSelectedCategory(category);
    setFormData({
      name: category.name || '',
      slug: category.slug || '',
      tagline: category.tagline || '',
      description: category.description || '',
      coverImage: category.coverImage || '',
      badge: category.badge || '',
      metaTitle: category.metaTitle || '',
      metaDescription: category.metaDescription || '',
      sortOrder: category.sortOrder || 0,
      isActive: Boolean(category.isActive)
    });
    setPendingPhotos([]);
    setFormErrors({});
    setSlugStatus({ checking: false, available: true, message: 'Current active slug' });
    setIsFormModalOpen(true);
  };

  // Open View Details Modal
  const handleOpenView = (category) => {
    setSelectedCategory(category);
    setIsViewModalOpen(true);
  };

  // Open Delete Confirmation Modal
  const handleOpenDelete = (category) => {
    setSelectedCategory(category);
    setIsDeleteModalOpen(true);
  };

  // Submit Add or Edit
  const handleSubmitCategory = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Category Name is required';
    if (!formData.slug.trim()) errors.slug = 'Category Slug is required';
    if (slugStatus.available === false) errors.slug = 'Please use a unique slug';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      if (selectedCategory) {
        // Update
        // The cover is managed by the Photos section, so it is not sent here.
        const { coverImage, ...fields } = formData;
        const res = await axios.put(`/api/admin/categories/${selectedCategory.id}`, fields);
        if (res.data.success) {
          alert('Category updated successfully!');
          setIsFormModalOpen(false);
          fetchCategories(pagination.page);
        }
      } else {
        // Create
        const res = await axios.post('/api/admin/categories', formData);
        if (res.data.success) {
          if (pendingPhotos.length > 0) {
            try {
              await uploadCategoryPhotos(res.data.data.id, pendingPhotos);
            } catch (uploadErr) {
              alert('Category created, but some photos could not be uploaded. Open Edit to add them again.');
            }
          }
          setPendingPhotos([]);
          alert('New category created successfully!');
          setIsFormModalOpen(false);
          fetchCategories(1);
        }
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save category');
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle Active / Inactive Status
  const handleToggleStatus = async (category) => {
    try {
      const res = await axios.patch(`/api/admin/categories/${category.id}/status`, {
        isActive: !category.isActive
      });
      if (res.data.success) {
        fetchCategories(pagination.page);
      }
    } catch (err) {
      alert('Failed to update category status');
    }
  };

  // Confirm Soft Deletion
  const handleConfirmDelete = async () => {
    if (!selectedCategory) return;
    setSubmitting(true);
    try {
      const res = await axios.delete(`/api/admin/categories/${selectedCategory.id}`);
      if (res.data.success) {
        alert(res.data.message);
        setIsDeleteModalOpen(false);
        fetchCategories(pagination.page);
      }
    } catch (err) {
      alert('Failed to delete category');
    } finally {
      setSubmitting(false);
    }
  };

  // Data Table Columns
  const columns = [
    {
      header: 'Order',
      width: '60px',
      render: (cat) => <span className="font-mono text-[#667085] font-bold">#{cat.sortOrder}</span>
    },
    {
      header: 'Category',
      accessor: 'name',
      render: (cat) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 border border-[#EAECF0] shadow-sm">
            <img
              src={cat.coverImage || "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=120&q=80"}
              alt={cat.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#101828] text-xs hover:text-[#FF5C00] transition-colors cursor-pointer" onClick={() => handleOpenView(cat)}>
                {cat.name}
              </span>
              {cat.badge && (
                <span className="bg-[#FFF4EE] text-[#FF5C00] text-[10px] font-bold px-2 py-0.2 rounded-full border border-[#FF5C00]/20">
                  {cat.badge}
                </span>
              )}
            </div>
            <span className="text-[11px] text-[#667085] block truncate max-w-xs">{cat.slug}</span>
          </div>
        </div>
      )
    },
    {
      header: 'Short Description',
      accessor: 'tagline',
      render: (cat) => (
        <span className="text-xs text-[#555555] line-clamp-1 max-w-xs">
          {cat.tagline || '—'}
        </span>
      )
    },
    {
      header: 'Enquiries Count',
      accessor: '_count',
      render: (cat) => (
        <span className="font-bold text-xs text-[#101828]">
          {cat._count?.enquiryItems || 0}
        </span>
      )
    },
    {
      header: 'Status',
      accessor: 'isActive',
      render: (cat) => (
        <button
          onClick={() => handleToggleStatus(cat)}
          title="Click to toggle active status"
          className="cursor-pointer group flex items-center gap-1.5"
        >
          <StatusBadge
            status={cat.isActive ? 'DELIVERY' : 'PENDING'}
            text={cat.isActive ? 'Active' : 'Inactive'}
          />
        </button>
      )
    },
    {
      header: 'Actions',
      align: 'right',
      render: (cat) => (
        <div className="flex items-center justify-end gap-1.5">

          <button
            onClick={() => handleOpenView(cat)}
            title="View Details"
            className="p-1.5 text-[#667085] hover:text-[#101828] hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>

          <button
            onClick={() => handleOpenEdit(cat)}
            title="Edit Category"
            className="p-1.5 text-[#667085] hover:text-[#FF5C00] hover:bg-orange-50 rounded-lg transition-colors"
          >
            <Edit2 className="w-4 h-4" />
          </button>

          <button
            onClick={() => handleOpenDelete(cat)}
            title="Delete / Archive Category"
            className="p-1.5 text-[#667085] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <AdminLayout
      breadcrumbs={["Business Management", "Categories"]}
      searchValue={search}
      onSearchChange={setSearch}
    >
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h2 className="text-xl font-bold text-[#101828]">Service Categories</h2>
          <p className="text-xs text-[#667085] mt-0.5">
            Manage unlimited service lines. Active categories appear dynamically on the public customer website.
          </p>
        </div>

        {/* Filter Controls Bar */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-white border border-[#D0D5DD] rounded-xl p-1 shadow-sm text-xs">
            {['ALL', 'ACTIVE', 'INACTIVE'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  statusFilter === st
                    ? 'bg-[#101828] text-white shadow-sm'
                    : 'text-[#667085] hover:text-[#101828]'
                }`}
              >
                {st === 'ALL' ? 'All' : st === 'ACTIVE' ? 'Active' : 'Inactive'}
              </button>
            ))}
          </div>

          {/* Sort By Toggle */}
          <button
            onClick={() => {
              if (sortBy === 'sortOrder') {
                setSortBy('name');
              } else if (sortBy === 'name') {
                setSortBy('createdAt');
              } else {
                setSortBy('sortOrder');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D0D5DD] rounded-xl text-xs font-semibold text-[#344054] hover:bg-gray-50 bg-white shadow-sm"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#667085]" />
            <span>Sort: {sortBy === 'sortOrder' ? 'Display Order' : sortBy === 'name' ? 'Name' : 'Date Created'}</span>
          </button>

          {/* Add Category Primary Button */}
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FF5C00] hover:bg-[#E04F00] text-white rounded-xl text-xs font-bold shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* Main Data Table with Live Pagination */}
      <DataTable
        columns={columns}
        data={categories}
        loading={loading}
        currentPage={pagination.page}
        totalPages={pagination.totalPages}
        totalItems={pagination.total}
        itemsPerPage={pagination.limit}
        onPageChange={(newPage) => fetchCategories(newPage)}
      />

      {/* 1. ADD / EDIT CATEGORY MODAL */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={selectedCategory ? `Edit Category: ${selectedCategory.name}` : 'Create New Service Category'}
        subtitle="Categories are dynamically reflected on the public customer website."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmitCategory} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Category Name"
              required
              placeholder="e.g. Luxury Velvet Visiting Cards"
              value={formData.name}
              error={formErrors.name}
              onChange={(e) => {
                const nameVal = e.target.value;
                setFormData({
                  ...formData,
                  name: nameVal,
                  // auto-generate slug for new category if untouched
                  slug: selectedCategory ? formData.slug : nameVal.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
                });
                if (!selectedCategory) {
                  const autoSlug = nameVal.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                  checkSlugAvailability(autoSlug, null);
                }
              }}
            />

            <div>
              <InputField
                label="Category Slug (URL)"
                required
                placeholder="luxury-visiting-cards"
                value={formData.slug}
                error={formErrors.slug}
                onChange={(e) => {
                  const s = e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '');
                  setFormData({ ...formData, slug: s });
                  checkSlugAvailability(s, selectedCategory?.id);
                }}
              />
              {slugStatus.message && (
                <p className={`text-[11px] mt-1 font-medium ${slugStatus.available ? 'text-emerald-600' : slugStatus.available === false ? 'text-red-500' : 'text-[#667085]'}`}>
                  {slugStatus.message}
                </p>
              )}
            </div>
          </div>

          <InputField
            label="Badge / Highlight (Optional)"
            placeholder="e.g. Most Popular, Luxury, Trending"
            value={formData.badge}
            onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
          />

          <InputField
            label="Short Description / Tagline"
            placeholder="e.g. First impressions that last with tactile velvet touch and raised foil"
            value={formData.tagline}
            onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
          />

          <TextareaField
            label="Full Description"
            rows={3}
            placeholder="Detailed description of substrates, finishing options, applications, and corporate use cases..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />

          <CategoryPhotos
            categoryId={selectedCategory?.id || null}
            pending={pendingPhotos}
            onPendingChange={setPendingPhotos}
            onChanged={() => fetchCategories(pagination.page)}
          />

          {/* SEO META FIELDS */}
          <div className="p-4 rounded-2xl bg-[#FAFBFC] border border-[#EAECF0] space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#101828]">
              <Globe className="w-3.5 h-3.5 text-[#FF5C00]" />
              <span>Search Engine Optimization (SEO Meta Fields)</span>
            </div>

            <InputField
              label="SEO Meta Title"
              placeholder="e.g. Premium Velvet Business Cards | SCAUP LINE Print House"
              value={formData.metaTitle}
              onChange={(e) => setFormData({ ...formData, metaTitle: e.target.value })}
            />

            <TextareaField
              label="SEO Meta Description"
              rows={2}
              placeholder="e.g. Order custom foil-stamped business cards with free doorstep delivery and proofing..."
              value={formData.metaDescription}
              onChange={(e) => setFormData({ ...formData, metaDescription: e.target.value })}
            />
          </div>

          {/* Display Order & Active State */}
          <div className="grid grid-cols-2 gap-4 items-center pt-2">
            <InputField
              label="Display Order (Sort Order)"
              type="number"
              value={formData.sortOrder}
              onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
            />

            <div className="pt-4">
              <label className="flex items-center gap-2.5 text-xs font-semibold text-[#101828] cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="rounded text-[#FF5C00] focus:ring-[#FF5C00] w-4 h-4 cursor-pointer"
                />
                <span>Active (Visible on public customer website)</span>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-[#EAECF0] flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsFormModalOpen(false)}
              className="px-4 py-2 border border-[#D0D5DD] rounded-xl text-xs font-semibold text-[#344054] hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || slugStatus.available === false}
              className="px-5 py-2 bg-[#FF5C00] hover:bg-[#E04F00] text-white rounded-xl text-xs font-bold transition-all shadow-sm disabled:opacity-50"
            >
              {submitting ? 'Saving Category...' : selectedCategory ? 'Update Category' : 'Create Category'}
            </button>
          </div>
        </form>
      </Modal>

      {/* 2. VIEW CATEGORY MODAL */}
      {selectedCategory && (
        <Modal
          isOpen={isViewModalOpen}
          onClose={() => setIsViewModalOpen(false)}
          title={`Category Details: ${selectedCategory.name}`}
          subtitle={`Slug: /category/${selectedCategory.slug}`}
          maxWidth="max-w-xl"
        >
          <div className="space-y-4">
            <div className="aspect-video rounded-2xl overflow-hidden bg-gray-100 border border-[#EAECF0]">
              <img
                src={selectedCategory.coverImage || "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80"}
                alt={selectedCategory.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-[#FAFBFC] p-4 rounded-2xl border border-[#EAECF0]">
              <div>
                <span className="text-[11px] text-[#667085] block font-semibold">Status:</span>
                <StatusBadge status={selectedCategory.isActive ? 'DELIVERY' : 'PENDING'} text={selectedCategory.isActive ? 'Active' : 'Inactive'} />
              </div>
              <div>
                <span className="text-[11px] text-[#667085] block font-semibold">Display Order:</span>
                <span className="font-bold text-[#101828]">#{selectedCategory.sortOrder}</span>
              </div>
              <div>
                <span className="text-[11px] text-[#667085] block font-semibold">Historical Enquiries:</span>
                <span className="font-bold text-[#101828]">{selectedCategory._count?.enquiryItems || 0} orders</span>
              </div>
            </div>

            {selectedCategory.tagline && (
              <div>
                <span className="text-xs font-bold text-[#101828] block mb-1">Short Description:</span>
                <p className="text-xs text-[#555555]">{selectedCategory.tagline}</p>
              </div>
            )}

            {selectedCategory.description && (
              <div>
                <span className="text-xs font-bold text-[#101828] block mb-1">Full Description:</span>
                <p className="text-xs text-[#555555] leading-relaxed">{selectedCategory.description}</p>
              </div>
            )}

            {selectedCategory.metaTitle && (
              <div className="p-3 bg-gray-50 rounded-xl border border-[#EAECF0] text-xs">
                <span className="text-[11px] font-bold text-[#667085] block mb-1">SEO Title:</span>
                <p className="text-xs text-[#101828] font-medium">{selectedCategory.metaTitle}</p>
              </div>
            )}

            <div className="pt-4 border-t border-[#EAECF0] flex justify-between items-center">
              <a
                href={`http://localhost:3000/category/${selectedCategory.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E87532] hover:underline"
              >
                <span>View on Customer Portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                onClick={() => {
                  setIsViewModalOpen(false);
                  handleOpenEdit(selectedCategory);
                }}
                className="px-4 py-2 bg-[#101828] hover:bg-[#1f2d3d] text-white rounded-xl text-xs font-bold shadow-sm"
              >
                Edit Category
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* 3. DELETE / ARCHIVE CONFIRMATION MODAL (Safeguards Historical Data) */}
      {selectedCategory && (
        <Modal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          title={`Archive Category: ${selectedCategory.name}?`}
          maxWidth="max-w-md"
        >
          <div className="space-y-4">
            <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 leading-relaxed">
                {selectedCategory._count?.enquiryItems > 0 ? (
                  <span>
                    This category has <strong className="font-bold">{selectedCategory._count.enquiryItems} historical enquiries</strong>. It will be <strong>safely archived</strong> (soft deleted) so existing customer enquiries and production histories remain completely intact.
                  </span>
                ) : (
                  <span>
                    Are you sure you want to remove this category? It will no longer be visible on the customer website.
                  </span>
                )}
              </div>
            </div>

            <div className="pt-3 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 border border-[#D0D5DD] rounded-xl text-xs font-semibold text-[#344054] hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-sm disabled:opacity-50"
              >
                {submitting ? 'Archiving...' : 'Confirm Archive / Delete'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </AdminLayout>
  );
}
