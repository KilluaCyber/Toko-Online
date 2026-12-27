import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  ChevronDown,
  Menu,
  X,
  ArrowUp,
  LogOut,
  Package,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatIDR } from '../utils/format';

export const StoreLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, categories, user, logout, cartCount, wishlistIds } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [catOpen, setCatOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);

  const catRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setCatOpen(false);
    setUserOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) setCatOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      navigate(`/products?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/products');
    }
  };

  const freeShippingMin = Number(settings.free_shipping_min || 300000);
  const storeName = settings.store_name || 'UrbanMart Store';

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#172B4D]">
      {/* Slim Top Announcement Bar */}
      <div className="bg-[#172B4D] text-white text-xs no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
          <p className="truncate font-medium">
            Free shipping on orders above <span className="tabular-nums font-semibold">{formatIDR(freeShippingMin)}</span>
            <span className="hidden sm:inline text-white/75"> · Use code SMART10 for 10% off</span>
          </p>
          <div className="hidden md:flex items-center gap-4 text-white/80 shrink-0">
            <span>Secure Checkout</span>
            <span aria-hidden="true">·</span>
            <Link to="/contact" className="hover:text-white transition-colors">
              Customer Service
            </Link>
          </div>
        </div>
      </div>

      {/* Sticky Main Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E2E8F0] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-4 lg:gap-6">
          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="lg:hidden p-2 -ml-2 text-[#172B4D] hover:bg-[#F5F7FA] rounded-lg"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Brand wordmark */}
          <Link
            to="/"
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#172B4D] whitespace-nowrap shrink-0"
          >
            {storeName.replace(/\s+Store$/i, '')}
            <span className="text-[#FF6B00]">.</span>
          </Link>

          {/* Category Dropdown (Desktop) */}
          <div className="relative hidden lg:block shrink-0" ref={catRef}>
            <button
              type="button"
              onClick={() => setCatOpen((o) => !o)}
              className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#172B4D] hover:bg-[#F5F7FA] rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Categories</span>
              <ChevronDown className={`w-4 h-4 text-[#64748B] transition-transform ${catOpen ? 'rotate-180' : ''}`} />
            </button>
            {catOpen && (
              <div className="absolute left-0 top-full mt-2 w-60 bg-white rounded-xl border border-[#E2E8F0] shadow-lg py-2 z-50 animate-enter">
                <Link
                  to="/products"
                  className="block px-4 py-2 text-sm font-semibold text-[#172B4D] hover:bg-[#F5F7FA]"
                >
                  All Products
                </Link>
                <div className="my-1 border-t border-[#E2E8F0]" />
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/category/${cat.slug}`}
                    className="flex items-center justify-between px-4 py-2 text-sm text-[#172B4D] hover:bg-[#F5F7FA] hover:text-[#FF6B00] transition-colors"
                  >
                    <span>{cat.name}</span>
                    <span className="text-xs text-[#64748B] tabular-nums">{cat.product_count ?? ''}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="flex-1 max-w-2xl hidden sm:flex items-center relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, brands, or categories..."
              aria-label="Search products"
              className="w-full h-10 pl-10 pr-24 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] text-sm text-[#172B4D] placeholder:text-[#64748B] focus:outline-none focus:bg-white focus:border-[#172B4D] transition-colors"
            />
            <button
              type="submit"
              className="absolute right-1.5 h-7 px-3 rounded-md bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#FF6B00] transition-colors"
            >
              Search
            </button>
          </form>

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto shrink-0">
            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative p-2 rounded-lg text-[#172B4D] hover:bg-[#F5F7FA] transition-colors"
            >
              <Heart className="w-5 h-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#172B4D] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              aria-label="Shopping Cart"
              className="relative p-2 rounded-lg text-[#172B4D] hover:bg-[#F5F7FA] transition-colors"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF6B00] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="relative" ref={userRef}>
                <button
                  type="button"
                  onClick={() => setUserOpen((o) => !o)}
                  className="flex items-center gap-2 pl-2 pr-2.5 h-9 rounded-lg hover:bg-[#F5F7FA] transition-colors text-sm font-medium text-[#172B4D]"
                >
                  <span className="w-7 h-7 rounded-full bg-[#172B4D] text-white text-xs font-bold flex items-center justify-center uppercase">
                    {user.full_name.charAt(0)}
                  </span>
                  <span className="hidden md:inline max-w-[110px] truncate">{user.full_name.split(' ')[0]}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#64748B] hidden md:inline" />
                </button>
                {userOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl border border-[#E2E8F0] shadow-lg py-2 z-50 animate-enter">
                    <div className="px-4 py-2 border-b border-[#E2E8F0]">
                      <p className="text-sm font-semibold text-[#172B4D] truncate">{user.full_name}</p>
                      <p className="text-xs text-[#64748B] truncate">{user.email}</p>
                    </div>
                    {user.role === 'admin' && (
                      <Link
                        to="/singdue"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#172B4D] hover:bg-[#F5F7FA]"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#FF6B00]" />
                        <span>Admin Dashboard</span>
                      </Link>
                    )}
                    <Link
                      to="/account"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#172B4D] hover:bg-[#F5F7FA]"
                    >
                      <User className="w-4 h-4 text-[#64748B]" />
                      <span>My Account</span>
                    </Link>
                    <Link
                      to="/account/orders"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#172B4D] hover:bg-[#F5F7FA]"
                    >
                      <Package className="w-4 h-4 text-[#64748B]" />
                      <span>Orders</span>
                    </Link>
                    <div className="my-1 border-t border-[#E2E8F0]" />
                    <button
                      type="button"
                      onClick={() => void logout()}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[#DC2626] hover:bg-[#FEF2F2] text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2 ml-1">
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-sm font-medium text-[#172B4D] hover:text-[#FF6B00] transition-colors whitespace-nowrap"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-2 rounded-lg bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#243F6B] transition-colors whitespace-nowrap"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Search Bar */}
        <form onSubmit={handleSearch} className="sm:hidden px-4 pb-3 flex items-center relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-7 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search UrbanMart..."
            className="w-full h-9 pl-9 pr-4 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] text-sm text-[#172B4D] placeholder:text-[#64748B] focus:outline-none focus:border-[#172B4D]"
          />
        </form>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0F1D36]/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white h-full shadow-xl flex flex-col animate-enter">
            <div className="flex items-center justify-between px-5 h-16 border-b border-[#E2E8F0]">
              <span className="font-display text-lg font-extrabold text-[#172B4D]">
                {storeName.replace(/\s+Store$/i, '')}<span className="text-[#FF6B00]">.</span>
              </span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" className="p-1.5">
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              <div className="space-y-1">
                <Link to="/" className="block px-3 py-2 rounded-lg text-sm font-semibold hover:bg-[#F5F7FA]">Home</Link>
                <Link to="/products" className="block px-3 py-2 rounded-lg text-sm font-semibold hover:bg-[#F5F7FA]">All Products</Link>
                <Link to="/wishlist" className="block px-3 py-2 rounded-lg text-sm font-semibold hover:bg-[#F5F7FA]">Wishlist</Link>
                <Link to="/about" className="block px-3 py-2 rounded-lg text-sm font-semibold hover:bg-[#F5F7FA]">About</Link>
                <Link to="/contact" className="block px-3 py-2 rounded-lg text-sm font-semibold hover:bg-[#F5F7FA]">Contact</Link>
              </div>
              <div>
                <p className="px-3 text-xs font-semibold text-[#64748B] mb-2">Categories</p>
                <div className="space-y-0.5">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/category/${cat.slug}`}
                      className="block px-3 py-2 rounded-lg text-sm text-[#172B4D] hover:bg-[#F5F7FA]"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-[#E2E8F0] space-y-2">
              {user ? (
                <>
                  <Link to="/account" className="block w-full text-center py-2.5 rounded-lg bg-[#172B4D] text-white text-sm font-semibold">
                    My Account
                  </Link>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="block w-full text-center py-2 text-sm font-medium text-[#DC2626]"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/login" className="text-center py-2.5 rounded-lg border border-[#E2E8F0] text-sm font-semibold text-[#172B4D]">
                    Sign In
                  </Link>
                  <Link to="/register" className="text-center py-2.5 rounded-lg bg-[#172B4D] text-white text-sm font-semibold">
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Complete Store Footer */}
      <footer className="bg-[#172B4D] text-white mt-16 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <Link to="/" className="font-display text-2xl font-extrabold tracking-tight text-white">
              {storeName.replace(/\s+Store$/i, '')}<span className="text-[#FF6B00]">.</span>
            </Link>
            <p className="mt-2 text-sm font-medium text-white/90">
              {settings.store_slogan || 'Shop Smart, Live Better.'}
            </p>
            <p className="mt-3 text-sm text-white/70 leading-relaxed">
              {settings.store_description || 'Modern everyday essentials across technology, fashion, home living, and active gear.'}
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-white/75">
              <ShieldCheck className="w-4 h-4 text-[#FF6B00]" />
              <span>Verified Storefront · Secure Checkout</span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Quick Links</h4>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li><Link to="/products" className="hover:text-white transition-colors">Shop All Products</Link></li>
              <li><Link to="/products?sort=best_selling" className="hover:text-white transition-colors">Best Sellers</Link></li>
              <li><Link to="/products?sort=newest" className="hover:text-white transition-colors">New Arrivals</Link></li>
              <li><Link to="/about" className="hover:text-white transition-colors">About UrbanMart</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact & Support</Link></li>
              <li><Link to="/singdue" className="hover:text-white transition-colors">Admin Portal</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Categories</h4>
            <ul className="space-y-2.5 text-sm text-white/75">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link to={`/category/${cat.slug}`} className="hover:text-white transition-colors">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Contact & Payment</h4>
            <div className="space-y-2.5 text-sm text-white/75">
              <p>{settings.store_address || 'SCBD, Jakarta Selatan 12190'}</p>
              <p>{settings.store_email || 'support@urbanmart.store'}</p>
              <p className="tabular-nums">{settings.store_whatsapp || '+6281234567890'}</p>
            </div>
            <div className="mt-5 pt-4 border-t border-white/15">
              <p className="text-xs text-white/60 mb-2">Accepted Payment Methods</p>
              <p className="text-xs text-white/85">Bank Transfer Manual · E-Wallet · Cash on Delivery</p>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/65">
            <p>© {new Date().getFullYear()} {storeName}. All rights reserved.</p>
            <p>{settings.footer_note || 'Shop Smart, Live Better.'}</p>
          </div>
        </div>
      </footer>

      {/* Back to top */}
      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed bottom-5 left-5 z-30 w-10 h-10 rounded-full bg-[#172B4D] text-white shadow-lg flex items-center justify-center hover:bg-[#FF6B00] transition-colors no-print"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
