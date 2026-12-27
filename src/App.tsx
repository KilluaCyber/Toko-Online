import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { StoreProvider, useStore } from './context/StoreContext';
import { StoreLayout } from './components/StoreLayout';
import { HomePage } from './pages/customer/HomePage';
import { CatalogPage } from './pages/customer/CatalogPage';
import { ProductDetailPage } from './pages/customer/ProductDetailPage';
import { CartPage } from './pages/customer/CartPage';
import { CheckoutPage } from './pages/customer/CheckoutPage';
import { AccountPage } from './pages/customer/AccountPage';
import { WishlistPage } from './pages/customer/WishlistPage';
import { AboutPage, ContactPage } from './pages/customer/InfoPages';
import { AdminLoginPage, LoginPage, RegisterPage } from './pages/auth/AuthPages';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import {
  AdminCustomersPage,
  AdminInventoryPage,
  AdminPromotionsPage,
  AdminReportsPage,
  AdminSettingsPage,
} from './pages/admin/AdminOperationsPages';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
};

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authLoading } = useStore();
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] text-sm text-[#64748B]">
        Verifying administrator session...
      </div>
    );
  }
  if (!user || user.role !== 'admin') {
    return <Navigate to="/singdue/login" replace />;
  }
  return <>{children}</>;
};

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <StoreProvider>
          <ScrollToTop />
          <Routes>
            {/* Admin Authentication */}
            <Route path="/singdue/login" element={<AdminLoginPage />} />

            {/* Protected Admin Dashboard (/singdue) */}
            <Route path="/singdue" element={<RequireAdmin><AdminDashboardPage /></RequireAdmin>} />
            <Route path="/singdue/products" element={<RequireAdmin><AdminProductsPage /></RequireAdmin>} />
            <Route path="/singdue/categories" element={<RequireAdmin><AdminCategoriesPage /></RequireAdmin>} />
            <Route path="/singdue/orders" element={<RequireAdmin><AdminOrdersPage /></RequireAdmin>} />
            <Route path="/singdue/customers" element={<RequireAdmin><AdminCustomersPage /></RequireAdmin>} />
            <Route path="/singdue/inventory" element={<RequireAdmin><AdminInventoryPage /></RequireAdmin>} />
            <Route path="/singdue/promotions" element={<RequireAdmin><AdminPromotionsPage /></RequireAdmin>} />
            <Route path="/singdue/reports" element={<RequireAdmin><AdminReportsPage /></RequireAdmin>} />
            <Route path="/singdue/settings" element={<RequireAdmin><AdminSettingsPage /></RequireAdmin>} />

            {/* Customer Storefront Routes */}
            <Route path="/" element={<StoreLayout><HomePage /></StoreLayout>} />
            <Route path="/products" element={<StoreLayout><CatalogPage /></StoreLayout>} />
            <Route path="/products/:slug" element={<StoreLayout><ProductDetailPage /></StoreLayout>} />
            <Route path="/category/:slug" element={<StoreLayout><CatalogPage /></StoreLayout>} />
            <Route path="/cart" element={<StoreLayout><CartPage /></StoreLayout>} />
            <Route path="/checkout" element={<StoreLayout><CheckoutPage /></StoreLayout>} />
            <Route path="/wishlist" element={<StoreLayout><WishlistPage /></StoreLayout>} />
            <Route path="/about" element={<StoreLayout><AboutPage /></StoreLayout>} />
            <Route path="/contact" element={<StoreLayout><ContactPage /></StoreLayout>} />

            {/* Customer Auth & Account */}
            <Route path="/login" element={<StoreLayout><LoginPage /></StoreLayout>} />
            <Route path="/register" element={<StoreLayout><RegisterPage /></StoreLayout>} />
            <Route path="/account" element={<StoreLayout><AccountPage section="overview" /></StoreLayout>} />
            <Route path="/account/orders" element={<StoreLayout><AccountPage section="orders" /></StoreLayout>} />
            <Route path="/account/profile" element={<StoreLayout><AccountPage section="profile" /></StoreLayout>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </StoreProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
