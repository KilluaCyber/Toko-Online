import React, { useEffect, useState } from 'react';
import { Search, Plus, Trash2, Download, Printer } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../components/AdminLayout';
import type { Coupon, CustomerSummary, InventoryLog, Product, StoreSettings } from '../../types';
import { capitalize, exportToCsv, formatDate, formatDateTime, formatIDR, statusColorClass } from '../../utils/format';

// ============================================================================
// CUSTOMERS MANAGEMENT
// ============================================================================

export const AdminCustomersPage: React.FC = () => {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [search, setSearch] = useState('');

  const load = async () => {
    const { data } = await api.get('/admin/customers', { params: { search: search || undefined } });
    setCustomers(data.items || []);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const toggleActive = async (c: CustomerSummary) => {
    try {
      await api.put(`/admin/customers/${c.id}/status`, { is_active: !c.is_active });
      showToast(`${c.full_name} ${c.is_active ? 'deactivated' : 'activated'}.`, 'info');
      await load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <AdminLayout title="Customers">
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customer name, email, or phone..." className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#E2E8F0] text-sm" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F7FA] text-left text-xs text-[#64748B]">
                <tr>
                  <th className="py-3 px-5 font-semibold">ID</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Phone</th>
                  <th className="py-3 px-4 font-semibold">Joined</th>
                  <th className="py-3 px-4 font-semibold text-right">Orders</th>
                  <th className="py-3 px-4 font-semibold text-right">Total Spend</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-5 font-mono text-xs text-[#64748B]">#{c.id}</td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#172B4D]">{c.full_name}</p>
                      <p className="text-xs text-[#64748B]">{c.email}</p>
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums text-[#64748B]">{c.phone || '-'}</td>
                    <td className="py-3 px-4 text-xs text-[#64748B]">{formatDate(c.created_at)}</td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">{c.total_orders}</td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums">{formatIDR(c.total_spend)}</td>
                    <td className={`py-3 px-4 text-xs font-semibold ${c.is_active ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                      {c.is_active ? 'Active' : 'Disabled'}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button type="button" onClick={() => void toggleActive(c)} className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#172B4D] hover:bg-[#F5F7FA]">
                        {c.is_active ? 'Disable' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

// ============================================================================
// INVENTORY MANAGEMENT
// ============================================================================

export const AdminInventoryPage: React.FC = () => {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [logs, setLogs] = useState<InventoryLog[]>([]);
  const [productId, setProductId] = useState('');
  const [movementType, setMovementType] = useState<'in' | 'out' | 'adjustment'>('in');
  const [quantity, setQuantity] = useState('10');
  const [notes, setNotes] = useState('');

  const load = async () => {
    const { data } = await api.get('/admin/inventory');
    setProducts(data.products || []);
    setLogs(data.logs || []);
    if (!productId && data.products?.[0]) setProductId(String(data.products[0].id));
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/inventory/adjust', {
        product_id: Number(productId),
        movement_type: movementType,
        quantity: Number(quantity),
        notes: notes || undefined,
      });
      setNotes('');
      showToast('Stock updated and movement recorded.');
      await load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <AdminLayout title="Inventory">
      <div className="space-y-6">
        <form onSubmit={handleAdjust} className="bg-white rounded-xl border border-[#E2E8F0] p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Product</label>
            <select value={productId} onChange={(e) => setProductId(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white">
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.sku} — {p.name} (Stock: {p.stock})</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Type</label>
            <select value={movementType} onChange={(e) => setMovementType(e.target.value as 'in' | 'out' | 'adjustment')} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white">
              <option value="in">Stock In (+)</option>
              <option value="out">Stock Out (-)</option>
              <option value="adjustment">Set Exact Qty</option>
            </select>
          </div>
          <div className="md:col-span-1">
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Qty</label>
            <input type="number" min={0} required value={quantity} onChange={(e) => setQuantity(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums" />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Notes / Reference</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Supplier restock, audit..." className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
          </div>
          <div className="md:col-span-2">
            <button type="submit" className="w-full h-9 rounded-lg bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#FF6B00] transition-colors">
              Apply Change
            </button>
          </div>
        </form>

        <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0]">
            <h2 className="text-sm font-bold text-[#172B4D]">Stock Movement History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F7FA] text-left text-xs text-[#64748B]">
                <tr>
                  <th className="py-3 px-5 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Product</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold text-right">Change</th>
                  <th className="py-3 px-4 font-semibold text-right">Before → After</th>
                  <th className="py-3 px-5 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-5 text-xs text-[#64748B] whitespace-nowrap">{formatDateTime(l.created_at)}</td>
                    <td className="py-3 px-4">
                      <span className="font-medium text-[#172B4D]">{l.product_name}</span>
                      <span className="ml-2 text-xs font-mono text-[#94A3B8]">{l.product_sku}</span>
                    </td>
                    <td className={`py-3 px-4 text-xs font-semibold ${statusColorClass(l.movement_type)}`}>{capitalize(l.movement_type)}</td>
                    <td className={`py-3 px-4 text-right font-bold tabular-nums ${l.quantity_change >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                      {l.quantity_change > 0 ? `+${l.quantity_change}` : l.quantity_change}
                    </td>
                    <td className="py-3 px-4 text-right text-xs tabular-nums text-[#64748B]">{l.stock_before} → <strong className="text-[#172B4D]">{l.stock_after}</strong></td>
                    <td className="py-3 px-5 text-xs text-[#64748B]">{l.notes || l.reference || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

// ============================================================================
// PROMOTIONS & COUPONS
// ============================================================================

export const AdminPromotionsPage: React.FC = () => {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [minPurchase, setMinPurchase] = useState('250000');
  const [usageLimit, setUsageLimit] = useState('100');

  const load = async () => {
    const { data } = await api.get('/admin/promotions');
    setCoupons(data.coupons || []);
  };

  useEffect(() => {
    void load();
  }, []);

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', {
        name,
        code,
        discount_type: discountType,
        discount_value: Number(discountValue),
        min_purchase: Number(minPurchase),
        usage_limit: usageLimit ? Number(usageLimit) : null,
        start_date: new Date().toISOString(),
        end_date: new Date(Date.now() + 90 * 86400000).toISOString(),
        is_active: true,
      });
      setName(''); setCode('');
      showToast('Coupon created.');
      await load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const removeCoupon = async (id: number) => {
    await api.delete(`/admin/coupons/${id}`);
    showToast('Coupon deleted.', 'info');
    await load();
  };

  return (
    <AdminLayout title="Promotions & Coupons">
      <div className="space-y-6">
        <form onSubmit={createCoupon} className="bg-white rounded-xl border border-[#E2E8F0] p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Promo Name *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Holiday Sale" className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Code *</label>
            <input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="SAVE15" className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono uppercase" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Type</label>
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white">
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed (IDR)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Value</label>
            <input type="number" min={1} required value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Min. Spend / Limit</label>
            <div className="grid grid-cols-2 gap-1.5">
              <input type="number" min={0} value={minPurchase} onChange={(e) => setMinPurchase(e.target.value)} title="Min purchase" className="w-full h-9 px-2 rounded-lg border border-[#CBD5E1] text-xs tabular-nums" />
              <input type="number" min={1} value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} title="Usage limit" className="w-full h-9 px-2 rounded-lg border border-[#CBD5E1] text-xs tabular-nums" />
            </div>
          </div>
          <button type="submit" className="h-9 rounded-lg bg-[#172B4D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#FF6B00] transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add Coupon
          </button>
        </form>

        <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F7FA] text-left text-xs text-[#64748B]">
                <tr>
                  <th className="py-3 px-5 font-semibold">Code</th>
                  <th className="py-3 px-4 font-semibold">Name</th>
                  <th className="py-3 px-4 font-semibold">Discount</th>
                  <th className="py-3 px-4 font-semibold text-right">Min. Purchase</th>
                  <th className="py-3 px-4 font-semibold text-right">Used / Limit</th>
                  <th className="py-3 px-4 font-semibold">Expires</th>
                  <th className="py-3 px-5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-5 font-mono font-bold text-[#172B4D]">{c.code}</td>
                    <td className="py-3 px-4">{c.name}</td>
                    <td className="py-3 px-4 font-semibold text-[#FF6B00] tabular-nums">
                      {c.discount_type === 'percentage' ? `${c.discount_value}%` : formatIDR(c.discount_value)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">{formatIDR(c.min_purchase)}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{c.used_count} / {c.usage_limit ?? '∞'}</td>
                    <td className="py-3 px-4 text-xs text-[#64748B]">{formatDate(c.end_date)}</td>
                    <td className="py-3 px-5 text-right">
                      <button type="button" onClick={() => void removeCoupon(c.id)} className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626]">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

// ============================================================================
// SALES & INVENTORY REPORTS
// ============================================================================

export const AdminReportsPage: React.FC = () => {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [report, setReport] = useState<{
    summary: { total_orders: number; total_revenue: number; total_units: number; average_order_value: number };
    daily: Array<{ period: string; orders: number; revenue: number }>;
    productSales: Array<{ product_id: number; name: string; sku: string; units: number; revenue: number }>;
  } | null>(null);

  const load = async () => {
    const { data } = await api.get('/admin/reports', { params: { dateFrom: dateFrom || undefined, dateTo: dateTo || undefined } });
    setReport(data);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFrom, dateTo]);

  const handleExport = () => {
    if (!report) return;
    exportToCsv(
      'urbanmart-sales-report.csv',
      ['SKU', 'Product Name', 'Units Sold', 'Revenue (IDR)'],
      report.productSales.map((p) => [p.sku, p.name, p.units, p.revenue])
    );
  };

  return (
    <AdminLayout
      title="Sales Reports"
      actions={
        <div className="flex items-center gap-2 no-print">
          <button type="button" onClick={handleExport} className="px-3.5 py-2 rounded-lg bg-[#172B4D] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#FF6B00]">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-white text-[#172B4D] text-xs font-semibold inline-flex items-center gap-1.5">
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 flex flex-wrap items-center gap-3 no-print">
          <label className="text-xs font-semibold text-[#64748B]">From:</label>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
          <label className="text-xs font-semibold text-[#64748B]">To:</label>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
            <p className="text-xs text-[#64748B]">Total Revenue</p>
            <p className="mt-1 text-2xl font-bold text-[#172B4D] tabular-nums">{formatIDR(report?.summary.total_revenue || 0)}</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
            <p className="text-xs text-[#64748B]">Completed/Active Orders</p>
            <p className="mt-1 text-2xl font-bold text-[#172B4D] tabular-nums">{report?.summary.total_orders || 0}</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
            <p className="text-xs text-[#64748B]">Units Sold</p>
            <p className="mt-1 text-2xl font-bold text-[#172B4D] tabular-nums">{report?.summary.total_units || 0}</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
            <p className="text-xs text-[#64748B]">Average Order Value</p>
            <p className="mt-1 text-2xl font-bold text-[#172B4D] tabular-nums">{formatIDR(report?.summary.average_order_value || 0)}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0]">
            <h2 className="text-sm font-bold text-[#172B4D]">Product Sales Breakdown</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F7FA] text-left text-xs text-[#64748B]">
                <tr>
                  <th className="py-3 px-5 font-semibold">SKU</th>
                  <th className="py-3 px-4 font-semibold">Product</th>
                  <th className="py-3 px-4 font-semibold text-right">Units Sold</th>
                  <th className="py-3 px-5 font-semibold text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {(report?.productSales || []).map((ps) => (
                  <tr key={`${ps.product_id}-${ps.sku}`}>
                    <td className="py-3 px-5 font-mono text-xs text-[#64748B]">{ps.sku}</td>
                    <td className="py-3 px-4 font-medium text-[#172B4D]">{ps.name}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{ps.units}</td>
                    <td className="py-3 px-5 text-right font-bold tabular-nums">{formatIDR(ps.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

// ============================================================================
// STORE SETTINGS
// ============================================================================

export const AdminSettingsPage: React.FC = () => {
  const { refreshConfig } = useStore();
  const { showToast } = useToast();
  const [form, setForm] = useState<StoreSettings>({});
  const [dbMode, setDbMode] = useState('embedded');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/settings').then((res) => {
      setForm(res.data.settings || {});
      setDbMode(res.data.db_mode || 'embedded');
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', form);
      await refreshConfig();
      showToast('Store settings saved and applied to storefront.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const field = (key: string, label: string, type: 'text' | 'textarea' | 'number' = 'text') => (
    <div>
      <label className="block text-xs font-semibold text-[#64748B] mb-1">{label}</label>
      {type === 'textarea' ? (
        <textarea
          rows={3}
          value={form[key] || ''}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm"
        />
      ) : (
        <input
          type={type}
          value={form[key] || ''}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm"
        />
      )}
    </div>
  );

  return (
    <AdminLayout title="Store Settings">
      <form onSubmit={handleSave} className="max-w-3xl bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
          <div>
            <h2 className="font-display text-base font-bold text-[#172B4D]">General Configuration</h2>
            <p className="text-xs text-[#64748B] mt-0.5">Changes update the storefront header, checkout, and footer immediately.</p>
          </div>
          <span className="text-xs font-mono text-[#64748B]">
            Engine: {dbMode === 'mysql' ? 'MySQL' : 'Local Preview Store'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {field('store_name', 'Store Name')}
          {field('store_slogan', 'Store Slogan')}
        </div>
        {field('store_description', 'Store Description', 'textarea')}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {field('store_email', 'Support Email')}
          {field('store_whatsapp', 'WhatsApp Number')}
        </div>
        {field('store_address', 'Store Address')}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E2E8F0]">
          {field('shipping_cost', 'Flat Shipping Cost (IDR)', 'number')}
          {field('free_shipping_min', 'Free Shipping Minimum (IDR)', 'number')}
        </div>

        {field('bank_account_info', 'Bank Transfer Account Instructions', 'textarea')}
        {field('ewallet_info', 'E-Wallet Manual Instructions', 'textarea')}
        {field('footer_note', 'Footer Note')}

        <div className="pt-3 flex justify-end">
          <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00] transition-colors disabled:opacity-60">
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </AdminLayout>
  );
};
