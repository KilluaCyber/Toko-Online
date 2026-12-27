import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderKanban,
  ShoppingCart,
  Users,
  Boxes,
  Tag,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

const MENU = [
  { label: 'Dashboard', to: '/singdue', icon: LayoutDashboard, end: true },
  { label: 'Products', to: '/singdue/products', icon: Package },
  { label: 'Categories', to: '/singdue/categories', icon: FolderKanban },
  { label: 'Orders', to: '/singdue/orders', icon: ShoppingCart },
  { label: 'Customers', to: '/singdue/customers', icon: Users },
  { label: 'Inventory', to: '/singdue/inventory', icon: Boxes },
  { label: 'Promotions', to: '/singdue/promotions', icon: Tag },
  { label: 'Reports', to: '/singdue/reports', icon: BarChart3 },
  { label: 'Store Settings', to: '/singdue/settings', icon: Settings },
];

export const AdminLayout: React.FC<{ title: string; breadcrumb?: string; actions?: React.ReactNode; children: React.ReactNode }> = ({
  title,
  breadcrumb,
  actions,
  children,
}) => {
  const { user, logout, settings } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/singdue/login');
  };

  const brand = (settings.store_name || 'UrbanMart').replace(/\s+Store$/i, '');

  const renderNav = (compact: boolean) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto clean-scroll">
      {MENU.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#172B4D] text-white'
                  : 'text-[#64748B] hover:text-[#172B4D] hover:bg-[#F5F7FA]'
              } ${compact ? 'justify-center px-2' : ''}`
            }
            title={compact ? item.label : undefined}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {!compact && <span>{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] text-[#172B4D]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-white border-r border-[#E2E8F0] transition-[width] duration-200 shrink-0 no-print ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        <div className={`h-16 border-b border-[#E2E8F0] flex items-center ${collapsed ? 'justify-center px-2' : 'justify-between px-5'}`}>
          {!collapsed && (
            <Link to="/singdue" className="font-display text-lg font-extrabold text-[#172B4D] truncate">
              {brand}<span className="text-[#FF6B00]">.</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172B4D] hover:bg-[#F5F7FA]"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
        {renderNav(collapsed)}
        <div className="p-3 border-t border-[#E2E8F0] space-y-1">
          <Link
            to="/"
            className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[#64748B] hover:text-[#172B4D] hover:bg-[#F5F7FA] ${
              collapsed ? 'justify-center px-2' : ''
            }`}
            title="View Storefront"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            {!collapsed && <span>View Storefront</span>}
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[#DC2626] hover:bg-[#FEF2F2] ${
              collapsed ? 'justify-center px-2' : ''
            }`}
            title="Logout"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-[#0F1D36]/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 bg-white h-full shadow-xl flex flex-col animate-enter">
            <div className="h-16 px-5 border-b border-[#E2E8F0] flex items-center justify-between">
              <span className="font-display text-lg font-extrabold text-[#172B4D]">
                {brand}<span className="text-[#FF6B00]">.</span>
              </span>
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close sidebar">
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            {renderNav(false)}
            <div className="p-3 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[#DC2626] hover:bg-[#FEF2F2]"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#172B4D] hover:bg-[#F5F7FA]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-[#64748B] truncate">
                Admin <span aria-hidden="true">/</span> {breadcrumb || (location.pathname === '/singdue' ? 'Overview' : title)}
              </p>
              <h1 className="text-base sm:text-lg font-bold text-[#172B4D] truncate">{title}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {actions}
            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-[#E2E8F0]">
              <div className="w-8 h-8 rounded-full bg-[#172B4D] text-white text-xs font-bold flex items-center justify-center uppercase">
                {user?.full_name?.charAt(0) || 'A'}
              </div>
              <div className="text-left leading-tight">
                <p className="text-xs font-semibold text-[#172B4D] truncate max-w-[140px]">{user?.full_name || 'Administrator'}</p>
                <p className="text-[11px] text-[#64748B]">Admin</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
