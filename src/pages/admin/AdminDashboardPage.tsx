import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  DollarSign,
  ShoppingCart,
  Package,
  Users,
  Clock,
  AlertTriangle,
  Plus,
  ArrowRight,
} from 'lucide-react';
import { api } from '../../services/api';
import { AdminLayout } from '../../components/AdminLayout';
import type { Order, Product } from '../../types';
import { capitalize, formatDate, formatIDR, statusColorClass } from '../../utils/format';

interface DashboardPayload {
  db_mode: string;
  range: string;
  stats: {
    total_revenue: number;
    all_time_revenue: number;
    total_orders: number;
    range_orders: number;
    total_products: number;
    total_customers: number;
    pending_orders: number;
    low_stock_count: number;
  };
  revenueSeries: Array<{ label: string; revenue: number; orders: number }>;
  orderStatusDistribution: Array<{ status: string; count: number }>;
  bestSellingProducts: Array<{ id: number; name: string; full_name: string; sold: number; revenue: number }>;
  recentOrders: Order[];
  lowStockProducts: Product[];
}

const PIE_COLORS = ['#172B4D', '#FF6B00', '#16A34A', '#2563EB', '#D97706', '#DC2626'];

export const AdminDashboardPage: React.FC = () => {
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'year'>('30d');
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/admin/dashboard', { params: { range } })
      .then((res) => {
        if (active) setData(res.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [range]);

  const stats = data?.stats;

  const statCards = [
    { label: 'Revenue (Period)', value: formatIDR(stats?.total_revenue || 0), sub: `All-time: ${formatIDR(stats?.all_time_revenue || 0)}`, Icon: DollarSign, accent: 'text-[#16A34A]' },
    { label: 'Total Orders', value: String(stats?.total_orders || 0), sub: `${stats?.range_orders || 0} in selected range`, Icon: ShoppingCart, accent: 'text-[#172B4D]' },
    { label: 'Active Products', value: String(stats?.total_products || 0), sub: 'Across all categories', Icon: Package, accent: 'text-[#2563EB]' },
    { label: 'Customers', value: String(stats?.total_customers || 0), sub: 'Registered accounts', Icon: Users, accent: 'text-[#172B4D]' },
    { label: 'Pending Orders', value: String(stats?.pending_orders || 0), sub: 'Awaiting processing', Icon: Clock, accent: 'text-[#D97706]' },
    { label: 'Low Stock Items', value: String(stats?.low_stock_count || 0), sub: 'At or below threshold', Icon: AlertTriangle, accent: 'text-[#DC2626]' },
  ];

  return (
    <AdminLayout
      title="Dashboard Overview"
      actions={
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0]">
          {([
            { id: 'today', label: 'Today' },
            { id: '7d', label: '7D' },
            { id: '30d', label: '30D' },
            { id: 'year', label: 'Year' },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                range === opt.id ? 'bg-white text-[#172B4D] shadow-sm' : 'text-[#64748B] hover:text-[#172B4D]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="space-y-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          {statCards.map((card) => (
            <div key={card.label} className="bg-white rounded-xl border border-[#E2E8F0] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748B] truncate">{card.label}</span>
                <card.Icon className={`w-4 h-4 shrink-0 ${card.accent}`} />
              </div>
              <p className="mt-2.5 text-xl font-bold text-[#172B4D] tabular-nums truncate">
                {loading ? '—' : card.value}
              </p>
              <p className="mt-1 text-[11px] text-[#64748B] truncate">{card.sub}</p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/singdue/products?new=1" className="px-4 py-2 rounded-lg bg-[#172B4D] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#FF6B00] transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add Product
          </Link>
          <Link to="/singdue/categories" className="px-4 py-2 rounded-lg bg-white border border-[#E2E8F0] text-[#172B4D] text-xs font-semibold hover:border-[#172B4D]">
            Manage Categories
          </Link>
          <Link to="/singdue/orders" className="px-4 py-2 rounded-lg bg-white border border-[#E2E8F0] text-[#172B4D] text-xs font-semibold hover:border-[#172B4D]">
            View Orders
          </Link>
          <Link to="/singdue/inventory" className="px-4 py-2 rounded-lg bg-white border border-[#E2E8F0] text-[#172B4D] text-xs font-semibold hover:border-[#172B4D]">
            Manage Inventory
          </Link>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-8 bg-white rounded-xl border border-[#E2E8F0] p-5">
            <h2 className="text-sm font-bold text-[#172B4D] mb-4">Revenue & Order Trend</h2>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.revenueSeries || []} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#172B4D" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#172B4D" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => `${Math.round(v / 1000000)}M`} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} width={45} />
                  <Tooltip formatter={(val: unknown) => [formatIDR(Number(val)), 'Revenue']} />
                  <Area type="monotone" dataKey="revenue" stroke="#172B4D" strokeWidth={2} fill="url(#revGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="xl:col-span-4 bg-white rounded-xl border border-[#E2E8F0] p-5 flex flex-col">
            <h2 className="text-sm font-bold text-[#172B4D] mb-4">Order Status Distribution</h2>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data?.orderStatusDistribution || []}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {(data?.orderStatusDistribution || []).map((entry, idx) => (
                      <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#64748B]">
              {(data?.orderStatusDistribution || []).map((s, idx) => (
                <span key={s.status} className="inline-flex items-center gap-1.5 tabular-nums">
                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                  {capitalize(s.status)}: <strong className="text-[#172B4D]">{s.count}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Best Sellers Chart + Low Stock Alert */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 bg-white rounded-xl border border-[#E2E8F0] p-5">
            <h2 className="text-sm font-bold text-[#172B4D] mb-4">Best Selling Products (Units Sold)</h2>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.bestSellingProducts || []} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} width={35} />
                  <Tooltip formatter={(val: unknown) => [String(val), 'Units Sold']} />
                  <Bar dataKey="sold" fill="#FF6B00" radius={[6, 6, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="xl:col-span-5 bg-white rounded-xl border border-[#E2E8F0] overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#172B4D]">Low Stock Alert</h2>
              <Link to="/singdue/inventory" className="text-xs font-semibold text-[#FF6B00] hover:underline">Manage</Link>
            </div>
            {(data?.lowStockProducts || []).length === 0 ? (
              <div className="p-8 text-center text-sm text-[#64748B]">All products are well stocked.</div>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {(data?.lowStockProducts || []).map((p) => (
                  <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-[#172B4D] truncate">{p.name}</p>
                      <p className="text-xs text-[#64748B] font-mono">{p.sku}</p>
                    </div>
                    <span className={`text-xs font-bold tabular-nums shrink-0 ${p.stock === 0 ? 'text-[#DC2626]' : 'text-[#D97706]'}`}>
                      {p.stock} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Orders Table */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#172B4D]">Recent Orders</h2>
            <Link to="/singdue/orders" className="text-xs font-semibold text-[#172B4D] hover:text-[#FF6B00] inline-flex items-center gap-1">
              <span>View all orders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F7FA] text-left text-xs text-[#64748B]">
                <tr>
                  <th className="py-3 px-5 font-semibold">Order ID</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Method</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-5 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {(data?.recentOrders || []).map((o) => (
                  <tr key={o.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-5 font-mono text-xs font-semibold text-[#172B4D] whitespace-nowrap">{o.order_number}</td>
                    <td className="py-3 px-4 text-[#172B4D] whitespace-nowrap">{o.customer_name}</td>
                    <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">{formatDate(o.created_at)}</td>
                    <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">{capitalize(o.payment_method)}</td>
                    <td className={`py-3 px-4 font-semibold whitespace-nowrap ${statusColorClass(o.order_status)}`}>
                      {capitalize(o.order_status)}
                    </td>
                    <td className="py-3 px-5 text-right font-bold tabular-nums whitespace-nowrap">{formatIDR(o.grand_total)}</td>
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
