import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, Upload, X } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../components/AdminLayout';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ProductVisual } from '../../components/ProductVisual';
import type { Product, ProductStatus } from '../../types';
import { capitalize, formatDate, formatIDR, statusColorClass } from '../../utils/format';

interface ProductFormState {
  id?: number;
  name: string;
  sku: string;
  category_id: string;
  short_description: string;
  description: string;
  regular_price: string;
  discount_price: string;
  stock: string;
  low_stock_threshold: string;
  primary_image: string;
  status: ProductStatus;
  is_featured: boolean;
  is_flash_sale: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  sku: '',
  category_id: '1',
  short_description: '',
  description: '',
  regular_price: '',
  discount_price: '',
  stock: '10',
  low_stock_threshold: '8',
  primary_image: '',
  status: 'active',
  is_featured: false,
  is_flash_sale: false,
};

export const AdminProductsPage: React.FC = () => {
  const { categories, refreshConfig } = useStore();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/products', {
        params: {
          search: search || undefined,
          category: catFilter || undefined,
          status: statusFilter,
          limit: 100,
        },
      });
      setItems(data.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, catFilter, statusFilter]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreate();
      setSearchParams({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, category_id: String(categories[0]?.id || 1) });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      sku: p.sku,
      category_id: String(p.category_id),
      short_description: p.short_description || '',
      description: p.description || '',
      regular_price: String(p.regular_price),
      discount_price: p.discount_price !== null ? String(p.discount_price) : '',
      stock: String(p.stock),
      low_stock_threshold: String(p.low_stock_threshold),
      primary_image: p.primary_image || '',
      status: p.status,
      is_featured: Boolean(p.is_featured),
      is_flash_sale: Boolean(p.is_flash_sale),
    });
    setModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      showToast('Image must be smaller than 3MB.', 'error');
      return;
    }
    const fd = new FormData();
    fd.append('image', file);
    setUploading(true);
    try {
      const { data } = await api.post('/admin/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, primary_image: data.url }));
      showToast('Image uploaded successfully.');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to upload image.'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        sku: form.sku,
        category_id: Number(form.category_id),
        short_description: form.short_description,
        description: form.description,
        regular_price: Number(form.regular_price),
        discount_price: form.discount_price ? Number(form.discount_price) : null,
        stock: Number(form.stock),
        low_stock_threshold: Number(form.low_stock_threshold || 8),
        primary_image: form.primary_image || null,
        status: form.status,
        is_featured: form.is_featured,
        is_flash_sale: form.is_flash_sale,
      };
      if (form.id) {
        await api.put(`/products/${form.id}`, payload);
        showToast('Product updated.');
      } else {
        await api.post('/products', payload);
        showToast('Product created.');
      }
      setModalOpen(false);
      await loadProducts();
      await refreshConfig();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const { data } = await api.delete(`/products/${deleteTarget.id}`);
      showToast(data.mode === 'archived' ? 'Product archived to preserve order history.' : 'Product deleted.', 'info');
      setDeleteTarget(null);
      await loadProducts();
      await refreshConfig();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const applyBulkStatus = async (status: ProductStatus) => {
    if (!selectedIds.length) return;
    try {
      await api.post('/admin/products/bulk-status', { ids: selectedIds, status });
      showToast(`Updated ${selectedIds.length} product(s) to ${status}.`);
      setSelectedIds([]);
      await loadProducts();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <AdminLayout
      title="Products"
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2 rounded-lg bg-[#172B4D] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#FF6B00] transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      }
    >
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or SKU..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#172B4D]"
            />
          </div>
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="h-9 px-3 rounded-lg border border-[#E2E8F0] text-sm bg-white">
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 px-3 rounded-lg border border-[#E2E8F0] text-sm bg-white">
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2 ml-auto text-xs">
              <span className="text-[#64748B] tabular-nums">{selectedIds.length} selected:</span>
              <button type="button" onClick={() => void applyBulkStatus('active')} className="px-2.5 py-1.5 rounded border border-[#E2E8F0] font-semibold hover:bg-[#F5F7FA]">Set Active</button>
              <button type="button" onClick={() => void applyBulkStatus('draft')} className="px-2.5 py-1.5 rounded border border-[#E2E8F0] font-semibold hover:bg-[#F5F7FA]">Set Draft</button>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F7FA] text-left text-xs text-[#64748B]">
                <tr>
                  <th className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={items.length > 0 && selectedIds.length === items.length}
                      onChange={(e) => setSelectedIds(e.target.checked ? items.map((i) => i.id) : [])}
                    />
                  </th>
                  <th className="py-3 px-3 font-semibold">Product</th>
                  <th className="py-3 px-3 font-semibold">SKU</th>
                  <th className="py-3 px-3 font-semibold">Category</th>
                  <th className="py-3 px-3 font-semibold text-right">Price</th>
                  <th className="py-3 px-3 font-semibold text-right">Stock</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 px-3 font-semibold">Created</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {loading ? (
                  <tr><td colSpan={9} className="py-10 text-center text-[#64748B]">Loading products...</td></tr>
                ) : items.length === 0 ? (
                  <tr><td colSpan={9} className="py-10 text-center text-[#64748B]">No products found.</td></tr>
                ) : (
                  items.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(p.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                            )
                          }
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <div className="w-11 h-9 rounded-md overflow-hidden border border-[#E2E8F0] shrink-0">
                            <ProductVisual src={p.primary_image} alt={p.name} categorySlug={p.category_slug} sku={p.sku} className="w-full h-full" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#172B4D] truncate max-w-[220px]">{p.name}</p>
                            <p className="text-[11px] text-[#64748B]">
                              {p.is_featured ? 'Featured' : ''}
                              {p.is_featured && p.is_flash_sale ? ' · ' : ''}
                              {p.is_flash_sale ? 'Flash Sale' : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-[#64748B] whitespace-nowrap">{p.sku}</td>
                      <td className="py-3 px-3 text-[#475569] whitespace-nowrap">{p.category_name}</td>
                      <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-[#172B4D]">{formatIDR(p.discount_price || p.regular_price)}</span>
                        {p.discount_price && (
                          <span className="block text-[11px] text-[#94A3B8] line-through">{formatIDR(p.regular_price)}</span>
                        )}
                      </td>
                      <td className={`py-3 px-3 text-right font-semibold tabular-nums whitespace-nowrap ${p.stock === 0 ? 'text-[#DC2626]' : p.stock <= p.low_stock_threshold ? 'text-[#D97706]' : 'text-[#172B4D]'}`}>
                        {p.stock}
                      </td>
                      <td className={`py-3 px-3 text-xs font-semibold whitespace-nowrap ${statusColorClass(p.status)}`}>
                        {capitalize(p.status)}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#64748B] whitespace-nowrap">{formatDate(p.created_at)}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => openEdit(p)} aria-label="Edit product" className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172B4D] hover:bg-[#F1F5F9]">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => setDeleteTarget(p)} aria-label="Delete product" className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2]">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F1D36]/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-2xl border border-[#E2E8F0] shadow-xl my-8 overflow-hidden animate-enter">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#172B4D]">
                {form.id ? 'Edit Product' : 'Create New Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close modal">
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto clean-scroll">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">Product Name *</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">SKU *</label>
                  <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="UM-XX-001" className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm uppercase font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">Category *</label>
                  <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white">
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">Regular Price (IDR) *</label>
                  <input type="number" min={1} required value={form.regular_price} onChange={(e) => setForm({ ...form, regular_price: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">Discount Price (IDR)</label>
                  <input type="number" min={0} value={form.discount_price} onChange={(e) => setForm({ ...form, discount_price: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">Stock Quantity *</label>
                  <input type="number" min={0} required value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">Low Stock Alert</label>
                  <input type="number" min={1} value={form.low_stock_threshold} onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white">
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Product Image (Upload or Path)</label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#172B4D] hover:bg-[#F5F7FA] inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileUpload} className="hidden" />
                  </label>
                  <input
                    value={form.primary_image}
                    onChange={(e) => setForm({ ...form, primary_image: e.target.value })}
                    placeholder="/uploads/... or /src/assets/images/..."
                    className="flex-1 min-w-[200px] h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
                  />
                  {form.primary_image && (
                    <button type="button" onClick={() => setForm({ ...form, primary_image: '' })} className="text-xs text-[#DC2626] font-semibold">
                      Remove
                    </button>
                  )}
                </div>
                {form.primary_image && (
                  <div className="mt-2 w-28 h-20 rounded-lg overflow-hidden border border-[#E2E8F0]">
                    <img src={form.primary_image} alt="Preview" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Short Description</label>
                <input value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Full Description</label>
                <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm" />
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 text-sm text-[#172B4D] cursor-pointer">
                  <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} className="accent-[#172B4D]" />
                  <span>Featured Product</span>
                </label>
                <label className="flex items-center gap-2 text-sm text-[#172B4D] cursor-pointer">
                  <input type="checkbox" checked={form.is_flash_sale} onChange={(e) => setForm({ ...form, is_flash_sale: e.target.checked })} className="accent-[#FF6B00]" />
                  <span>Flash Sale Item</span>
                </label>
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] flex justify-end gap-2.5">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-sm font-medium text-[#172B4D]">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00] transition-colors disabled:opacity-60">
                  {saving ? 'Saving...' : form.id ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Product"
        description={`Remove "${deleteTarget?.name}"? Products linked to past orders will be safely archived instead of deleted.`}
        confirmLabel="Confirm"
        danger
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
};
