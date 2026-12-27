import React, { useEffect, useState } from 'react';
import { Search, Printer, X } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../components/AdminLayout';
import type { Order, OrderStatus, PaymentStatus } from '../../types';
import { capitalize, formatDateTime, formatIDR, paymentMethodLabel, statusColorClass } from '../../utils/format';

export const AdminOrdersPage: React.FC = () => {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<Order | null>(null);
  const [editStatus, setEditStatus] = useState<OrderStatus>('pending');
  const [editPayStatus, setEditPayStatus] = useState<PaymentStatus>('unpaid');
  const [courier, setCourier] = useState('');
  const [tracking, setTracking] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data } = await api.get('/orders', {
      params: { search: search || undefined, status: statusFilter !== 'all' ? statusFilter : undefined },
    });
    setOrders(data.items || []);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter]);

  const openDetail = (o: Order) => {
    setSelected(o);
    setEditStatus(o.order_status);
    setEditPayStatus(o.payment_status);
    setCourier(o.shipping_courier || '');
    setTracking(o.tracking_number || '');
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const { data } = await api.put(`/orders/${selected.id}/status`, {
        order_status: editStatus,
        payment_status: editPayStatus,
        shipping_courier: courier || null,
        tracking_number: tracking || null,
      });
      setSelected(data.order);
      await load();
      showToast(editStatus === 'cancelled' ? 'Order cancelled and stock safely restored.' : 'Order updated successfully.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Orders">
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 flex flex-wrap items-center gap-3 no-print">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, customer, email..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 px-3 rounded-lg border border-[#E2E8F0] text-sm bg-white">
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden no-print">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F7FA] text-left text-xs text-[#64748B]">
                <tr>
                  <th className="py-3 px-5 font-semibold">Order ID</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Payment</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                  <th className="py-3 px-5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {orders.length === 0 ? (
                  <tr><td colSpan={7} className="py-10 text-center text-[#64748B]">No orders found.</td></tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-5 font-mono text-xs font-semibold text-[#172B4D]">{o.order_number}</td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#172B4D]">{o.customer_name}</p>
                        <p className="text-xs text-[#64748B]">{o.customer_email}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#64748B] whitespace-nowrap">{formatDateTime(o.created_at)}</td>
                      <td className="py-3 px-4 text-xs">
                        <span className="block text-[#172B4D]">{capitalize(o.payment_method)}</span>
                        <span className={statusColorClass(o.payment_status)}>{capitalize(o.payment_status)}</span>
                      </td>
                      <td className={`py-3 px-4 text-xs font-semibold ${statusColorClass(o.order_status)}`}>{capitalize(o.order_status)}</td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums">{formatIDR(o.grand_total)}</td>
                      <td className="py-3 px-5 text-right">
                        <button type="button" onClick={() => openDetail(o)} className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#172B4D] hover:bg-[#F5F7FA]">
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Order Detail & Invoice Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-[#0F1D36]/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-white rounded-2xl border border-[#E2E8F0] shadow-xl my-8 overflow-hidden animate-enter">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between no-print">
              <h2 className="font-display text-lg font-bold text-[#172B4D]">Order {selected.order_number}</h2>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#172B4D] inline-flex items-center gap-1.5">
                  <Printer className="w-3.5 h-3.5" /> Print Invoice
                </button>
                <button type="button" onClick={() => setSelected(null)}><X className="w-5 h-5 text-[#64748B]" /></button>
              </div>
            </div>
            <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto clean-scroll text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-semibold text-[#64748B] mb-1">Customer</p>
                  <p className="font-bold text-[#172B4D]">{selected.customer_name}</p>
                  <p className="text-[#475569]">{selected.customer_email}</p>
                  <p className="text-[#475569] tabular-nums">{selected.customer_phone}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#64748B] mb-1">Shipping Address</p>
                  <p className="text-[#475569] leading-relaxed">
                    {selected.shipping_address}, {selected.shipping_district}, {selected.shipping_city}, {selected.shipping_province} {selected.shipping_postal_code}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">Method: {paymentMethodLabel(selected.payment_method)}</p>
                </div>
              </div>

              <div className="border border-[#E2E8F0] rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-[#F5F7FA] text-left text-[#64748B]">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Item</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Qty</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Unit Price</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {selected.items.map((it) => (
                      <tr key={it.id}>
                        <td className="py-2.5 px-4 font-medium text-[#172B4D]">{it.product_name} <span className="text-[#94A3B8] font-mono">({it.product_sku})</span></td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{it.quantity}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{formatIDR(it.unit_price)}</td>
                        <td className="py-2.5 px-4 text-right font-semibold tabular-nums">{formatIDR(it.line_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="bg-[#F8FAFC] px-4 py-3 space-y-1 text-xs border-t border-[#E2E8F0]">
                  <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatIDR(selected.subtotal)}</span></div>
                  <div className="flex justify-between"><span>Shipping</span><span className="tabular-nums">{formatIDR(selected.shipping_cost)}</span></div>
                  {selected.discount_amount > 0 && (
                    <div className="flex justify-between text-[#16A34A]"><span>Discount ({selected.coupon_code})</span><span className="tabular-nums">-{formatIDR(selected.discount_amount)}</span></div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-[#172B4D] pt-1 border-t border-[#E2E8F0]">
                    <span>Grand Total</span><span className="tabular-nums">{formatIDR(selected.grand_total)}</span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleUpdate} className="pt-4 border-t border-[#E2E8F0] space-y-4 no-print">
                <h3 className="font-bold text-[#172B4D]">Fulfillment & Status</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] mb-1">Order Status</label>
                    <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as OrderStatus)} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white">
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled (restores stock)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] mb-1">Payment Status</label>
                    <select value={editPayStatus} onChange={(e) => setEditPayStatus(e.target.value as PaymentStatus)} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white">
                      <option value="unpaid">Unpaid</option>
                      <option value="paid">Paid</option>
                      <option value="failed">Failed</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] mb-1">Shipping Courier</label>
                    <input value={courier} onChange={(e) => setCourier(e.target.value)} placeholder="e.g. JNE Express, SiCepat" className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] mb-1">Tracking Number</label>
                    <input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="e.g. JNE9988112201" className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono" />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-sm font-medium">Close</button>
                  <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00] transition-colors disabled:opacity-60">
                    {saving ? 'Updating...' : 'Update Order'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
