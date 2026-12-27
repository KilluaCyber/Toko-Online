import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../components/AdminLayout';
import { ConfirmModal } from '../../components/ConfirmModal';
import type { Category } from '../../types';
import { capitalize, statusColorClass } from '../../utils/format';

export const AdminCategoriesPage: React.FC = () => {
  const { refreshConfig } = useStore();
  const { showToast } = useToast();
  const [items, setItems] = useState<Category[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const load = async () => {
    const { data } = await api.get('/categories', { params: { all: 'true' } });
    setItems(data.items || []);
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName(''); setSlug(''); setDescription(''); setStatus('active');
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name); setSlug(cat.slug); setDescription(cat.description || ''); setStatus(cat.status);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/categories/${editing.id}`, { name, slug, description, status });
        showToast('Category updated.');
      } else {
        await api.post('/categories', { name, slug: slug || undefined, description, status });
        showToast('Category created.');
      }
      setModalOpen(false);
      await load();
      await refreshConfig();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/categories/${deleteTarget.id}`);
      showToast('Category deleted.', 'info');
      setDeleteTarget(null);
      await load();
      await refreshConfig();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
      setDeleteTarget(null);
    }
  };

  return (
    <AdminLayout
      title="Categories"
      actions={
        <button type="button" onClick={openCreate} className="px-4 py-2 rounded-lg bg-[#172B4D] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#FF6B00] transition-colors">
          <Plus className="w-4 h-4" /><span>Add Category</span>
        </button>
      }
    >
      <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F5F7FA] text-left text-xs text-[#64748B]">
              <tr>
                <th className="py-3 px-5 font-semibold">Category Name</th>
                <th className="py-3 px-4 font-semibold">Slug</th>
                <th className="py-3 px-4 font-semibold">Description</th>
                <th className="py-3 px-4 font-semibold text-right">Products</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {items.map((c) => (
                <tr key={c.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3.5 px-5 font-semibold text-[#172B4D]">{c.name}</td>
                  <td className="py-3.5 px-4 font-mono text-xs text-[#64748B]">{c.slug}</td>
                  <td className="py-3.5 px-4 text-[#64748B] max-w-sm truncate">{c.description || '-'}</td>
                  <td className="py-3.5 px-4 text-right font-semibold tabular-nums">{c.product_count ?? 0}</td>
                  <td className={`py-3.5 px-4 text-xs font-semibold ${statusColorClass(c.status)}`}>{capitalize(c.status)}</td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <button type="button" onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172B4D] hover:bg-[#F1F5F9]">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(c)} className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2]">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F1D36]/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] shadow-xl p-6 animate-enter">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-[#172B4D]">{editing ? 'Edit Category' : 'Add Category'}</h2>
              <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5 text-[#64748B]" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Slug (optional)</label>
                <input value={slug} onChange={(e) => setSlug(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Description</label>
                <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white">
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-sm font-medium">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00]">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Category"
        description={`Delete "${deleteTarget?.name}"? Categories with assigned products cannot be removed.`}
        confirmLabel="Delete"
        danger
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
};
