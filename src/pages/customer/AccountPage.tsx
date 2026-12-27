import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { User as UserIcon, Package, MapPin, LogOut, Trash2 } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import type { Address, Order } from '../../types';
import { capitalize, formatDate, formatIDR, paymentMethodLabel, statusColorClass } from '../../utils/format';

export const AccountPage: React.FC<{ section?: 'overview' | 'orders' | 'profile' }> = ({ section = 'overview' }) => {
  const { user, logout, refreshUser } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [saving, setSaving] = useState(false);

  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    recipient_name: user?.full_name || '',
    phone: user?.phone || '',
    full_address: '',
    province: '',
    city: '',
    district: '',
    postal_code: '',
  });

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    setFullName(user.full_name);
    setPhone(user.phone || '');
    api.get('/orders').then((res) => setOrders(res.data.items || [])).catch(() => null);
    api.get('/addresses').then((res) => setAddresses(res.data.items || [])).catch(() => null);
  }, [user, navigate]);

  if (!user) return null;

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', { full_name: fullName, phone });
      await refreshUser();
      showToast('Profile updated.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/password', { current_password: curPw, new_password: newPw });
      setCurPw('');
      setNewPw('');
      showToast('Password updated successfully.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/addresses', { ...newAddr, is_default: addresses.length === 0 });
      setAddresses((prev) => [data.item, ...prev]);
      setNewAddr({ label: 'Home', recipient_name: user.full_name, phone: user.phone || '', full_address: '', province: '', city: '', district: '', postal_code: '' });
      showToast('Address saved.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const removeAddress = async (id: number) => {
    await api.delete(`/addresses/${id}`);
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast('Address removed.', 'info');
  };

  const totalSpent = orders.filter((o) => o.order_status !== 'cancelled').reduce((acc, o) => acc + o.grand_total, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-5">
          <div className="pb-4 border-b border-[#E2E8F0]">
            <div className="w-12 h-12 rounded-full bg-[#172B4D] text-white font-bold text-lg flex items-center justify-center uppercase">
              {user.full_name.charAt(0)}
            </div>
            <h2 className="mt-3 font-bold text-[#172B4D] truncate">{user.full_name}</h2>
            <p className="text-xs text-[#64748B] truncate">{user.email}</p>
          </div>
          <nav className="space-y-1">
            <NavLink to="/account" end className={({ isActive }) => `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${isActive ? 'bg-[#172B4D] text-white' : 'text-[#64748B] hover:bg-[#F5F7FA]'}`}>
              <UserIcon className="w-4 h-4" /><span>Overview</span>
            </NavLink>
            <NavLink to="/account/orders" className={({ isActive }) => `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${isActive ? 'bg-[#172B4D] text-white' : 'text-[#64748B] hover:bg-[#F5F7FA]'}`}>
              <Package className="w-4 h-4" /><span>My Orders</span>
            </NavLink>
            <NavLink to="/account/profile" className={({ isActive }) => `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${isActive ? 'bg-[#172B4D] text-white' : 'text-[#64748B] hover:bg-[#F5F7FA]'}`}>
              <MapPin className="w-4 h-4" /><span>Profile & Addresses</span>
            </NavLink>
            <button type="button" onClick={() => void logout()} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-[#DC2626] hover:bg-[#FEF2F2]">
              <LogOut className="w-4 h-4" /><span>Sign Out</span>
            </button>
          </nav>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {(section === 'overview' || section === 'orders') && (
            <>
              {section === 'overview' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
                    <p className="text-xs font-medium text-[#64748B]">Total Orders</p>
                    <p className="mt-1 text-2xl font-bold text-[#172B4D] tabular-nums">{orders.length}</p>
                  </div>
                  <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
                    <p className="text-xs font-medium text-[#64748B]">Total Spent</p>
                    <p className="mt-1 text-2xl font-bold text-[#172B4D] tabular-nums">{formatIDR(totalSpent)}</p>
                  </div>
                  <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
                    <p className="text-xs font-medium text-[#64748B]">Saved Addresses</p>
                    <p className="mt-1 text-2xl font-bold text-[#172B4D] tabular-nums">{addresses.length}</p>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
                  <h1 className="font-display text-lg font-bold text-[#172B4D]">Order History</h1>
                  <Link to="/products" className="text-xs font-semibold text-[#FF6B00] hover:underline">Shop more</Link>
                </div>
                {orders.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#64748B]">
                    You haven&apos;t placed any orders yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#F5F7FA] text-left text-xs text-[#64748B]">
                        <tr>
                          <th className="py-3 px-6 font-semibold">Order ID</th>
                          <th className="py-3 px-4 font-semibold">Date</th>
                          <th className="py-3 px-4 font-semibold">Payment</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-4 font-semibold text-right">Total</th>
                          <th className="py-3 px-6 font-semibold text-right">Detail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {orders.map((o) => (
                          <tr key={o.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-3.5 px-6 font-mono text-xs font-semibold text-[#172B4D]">{o.order_number}</td>
                            <td className="py-3.5 px-4 text-[#64748B] whitespace-nowrap">{formatDate(o.created_at)}</td>
                            <td className="py-3.5 px-4 text-[#64748B]">{capitalize(o.payment_method)}</td>
                            <td className={`py-3.5 px-4 font-semibold ${statusColorClass(o.order_status)}`}>{capitalize(o.order_status)}</td>
                            <td className="py-3.5 px-4 text-right font-bold tabular-nums">{formatIDR(o.grand_total)}</td>
                            <td className="py-3.5 px-6 text-right">
                              <button type="button" onClick={() => setSelectedOrder(selectedOrder?.id === o.id ? null : o)} className="text-xs font-semibold text-[#172B4D] hover:text-[#FF6B00]">
                                {selectedOrder?.id === o.id ? 'Hide' : 'View'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {selectedOrder && (
                  <div className="p-6 bg-[#F8FAFC] border-t border-[#E2E8F0] space-y-3 text-sm">
                    <div className="flex flex-wrap justify-between gap-2">
                      <p className="font-bold text-[#172B4D]">Order {selectedOrder.order_number}</p>
                      <p className="text-xs text-[#64748B]">
                        {paymentMethodLabel(selectedOrder.payment_method)} · Payment: {capitalize(selectedOrder.payment_status)}
                      </p>
                    </div>
                    {selectedOrder.tracking_number && (
                      <p className="text-xs text-[#172B4D]">
                        Courier: <span className="font-semibold">{selectedOrder.shipping_courier}</span> · Tracking: <span className="font-mono font-semibold">{selectedOrder.tracking_number}</span>
                      </p>
                    )}
                    <div className="divide-y divide-[#E2E8F0]">
                      {selectedOrder.items.map((it) => (
                        <div key={it.id} className="py-2 flex justify-between">
                          <span>{it.product_name} × {it.quantity}</span>
                          <span className="tabular-nums font-medium">{formatIDR(it.line_total)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {section === 'profile' && (
            <div className="space-y-6">
              <form onSubmit={saveProfile} className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#172B4D]">Profile Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] mb-1">Full Name</label>
                    <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] mb-1">Phone Number</label>
                    <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                  </div>
                </div>
                <button disabled={saving} type="submit" className="px-5 py-2.5 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00] transition-colors">
                  Save Profile
                </button>
              </form>

              <form onSubmit={changePassword} className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#172B4D]">Change Password</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] mb-1">Current Password</label>
                    <input type="password" required value={curPw} onChange={(e) => setCurPw(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#64748B] mb-1">New Password (min. 8 chars)</label>
                    <input type="password" required minLength={8} value={newPw} onChange={(e) => setNewPw(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                  </div>
                </div>
                <button disabled={saving} type="submit" className="px-5 py-2.5 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#243F6B]">
                  Update Password
                </button>
              </form>

              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#172B4D]">Saved Addresses</h2>
                {addresses.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {addresses.map((a) => (
                      <div key={a.id} className="p-4 rounded-xl border border-[#E2E8F0] flex justify-between gap-3 text-sm">
                        <div>
                          <p className="font-semibold text-[#172B4D]">{a.label} · {a.recipient_name}</p>
                          <p className="text-xs text-[#64748B] mt-1">{a.full_address}, {a.district}, {a.city}, {a.province} {a.postal_code}</p>
                          <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">{a.phone}</p>
                        </div>
                        <button type="button" onClick={() => void removeAddress(a.id)} className="text-[#94A3B8] hover:text-[#DC2626] self-start">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={addAddress} className="pt-4 border-t border-[#E2E8F0] space-y-3">
                  <p className="text-xs font-semibold text-[#64748B]">Add New Address</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input placeholder="Label (Home/Office)" required value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                    <input placeholder="Recipient Name" required value={newAddr.recipient_name} onChange={(e) => setNewAddr({ ...newAddr, recipient_name: e.target.value })} className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                    <input placeholder="Phone" required value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                  </div>
                  <input placeholder="Street address" required value={newAddr.full_address} onChange={(e) => setNewAddr({ ...newAddr, full_address: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <input placeholder="Province" required value={newAddr.province} onChange={(e) => setNewAddr({ ...newAddr, province: e.target.value })} className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                    <input placeholder="City" required value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                    <input placeholder="District" required value={newAddr.district} onChange={(e) => setNewAddr({ ...newAddr, district: e.target.value })} className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                    <input placeholder="Postal Code" required value={newAddr.postal_code} onChange={(e) => setNewAddr({ ...newAddr, postal_code: e.target.value })} className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm" />
                  </div>
                  <button type="submit" className="px-4 py-2 rounded-lg bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#FF6B00] transition-colors">
                    Save Address
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
