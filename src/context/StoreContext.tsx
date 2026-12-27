import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, extractErrorMessage, setAuthToken } from '../services/api';
import type { Banner, CartEntry, Category, Product, StoreSettings, User } from '../types';
import { useToast } from './ToastContext';

const GUEST_CART_KEY = 'urbanmart_guest_cart_v1';
const GUEST_WISHLIST_KEY = 'urbanmart_guest_wishlist_v1';

interface StoreContextValue {
  settings: StoreSettings;
  banners: Banner[];
  categories: Category[];
  dbMode: string;
  configLoading: boolean;
  refreshConfig: () => Promise<void>;

  user: User | null;
  authLoading: boolean;
  setSession: (token: string, user: User) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;

  cart: CartEntry[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (product: Product, quantity?: number) => Promise<boolean>;
  updateCartQty: (productId: number, quantity: number, cartItemId?: number) => Promise<void>;
  removeFromCart: (productId: number, cartItemId?: number) => Promise<void>;
  clearAllCart: () => Promise<void>;

  wishlistIds: number[];
  wishlistItems: Product[];
  toggleWishlistItem: (product: Product) => Promise<void>;
  isWishlisted: (productId: number) => boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readGuestCart(): CartEntry[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartEntry[]): void {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function readGuestWishlist(): Product[] {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestWishlist(items: Product[]): void {
  try {
    localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<StoreSettings>({
    store_name: 'UrbanMart Store',
    store_slogan: 'Shop Smart, Live Better.',
    shipping_cost: '25000',
    free_shipping_min: '300000',
  });
  const [banners, setBanners] = useState<Banner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [dbMode, setDbMode] = useState<string>('embedded');
  const [configLoading, setConfigLoading] = useState(true);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [cart, setCart] = useState<CartEntry[]>(() => readGuestCart());
  const [wishlistItems, setWishlistItems] = useState<Product[]>(() => readGuestWishlist());

  const refreshConfig = useCallback(async () => {
    try {
      const { data } = await api.get('/store/config');
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.banners)) setBanners(data.banners);
      if (Array.isArray(data.categories)) setCategories(data.categories);
      if (data.db_mode) setDbMode(data.db_mode);
    } catch {
      // keep defaults if transient error
    } finally {
      setConfigLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshConfig();
  }, [refreshConfig]);

  const loadUserCartAndWishlist = useCallback(async () => {
    try {
      const [cartRes, wishRes] = await Promise.all([api.get('/cart'), api.get('/wishlist')]);
      setCart(cartRes.data.items || []);
      setWishlistItems(wishRes.data.items || []);
    } catch {
      // ignore
    }
  }, []);

  const setSession = useCallback(async (token: string, nextUser: User) => {
    setAuthToken(token);
    setUser(nextUser);
    // Merge guest cart into DB cart on login
    const guestItems = readGuestCart();
    if (guestItems.length > 0 && nextUser.role === 'customer') {
      try {
        const res = await api.post('/cart/merge', {
          items: guestItems.map((it) => ({ product_id: it.product_id, quantity: it.quantity })),
        });
        setCart(res.data.items || []);
        writeGuestCart([]);
      } catch {
        await loadUserCartAndWishlist();
      }
    } else {
      await loadUserCartAndWishlist();
    }
  }, [loadUserCartAndWishlist]);

  const refreshUser = useCallback(async () => {
    setAuthLoading(true);
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      setAuthToken(null);
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    setCart(readGuestCart());
    setWishlistItems(readGuestWishlist());
    showToast('Signed out successfully.', 'info');
  }, [showToast]);

  const addToCart = useCallback(async (product: Product, quantity = 1): Promise<boolean> => {
    if (product.stock < 1) {
      showToast('This product is currently out of stock.', 'error');
      return false;
    }
    if (user) {
      try {
        const { data } = await api.post('/cart', { product_id: product.id, quantity, mode: 'add' });
        setCart(data.items || []);
        showToast(`Added "${product.name}" to your cart.`);
        return true;
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
        return false;
      }
    }
    setCart((prev) => {
      const existing = prev.find((it) => it.product_id === product.id);
      const next = existing
        ? prev.map((it) =>
            it.product_id === product.id
              ? { ...it, quantity: Math.min(product.stock, it.quantity + quantity), product }
              : it
          )
        : [...prev, { product_id: product.id, quantity: Math.min(product.stock, quantity), product }];
      writeGuestCart(next);
      return next;
    });
    showToast(`Added "${product.name}" to your cart.`);
    return true;
  }, [user, showToast]);

  const updateCartQty = useCallback(async (productId: number, quantity: number, cartItemId?: number) => {
    if (user && cartItemId) {
      try {
        const { data } = await api.put(`/cart/${cartItemId}`, { quantity });
        setCart(data.items || []);
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      }
      return;
    }
    setCart((prev) => {
      const next = quantity <= 0
        ? prev.filter((it) => it.product_id !== productId)
        : prev.map((it) =>
            it.product_id === productId
              ? { ...it, quantity: Math.min(it.product.stock, Math.max(1, quantity)) }
              : it
          );
      writeGuestCart(next);
      return next;
    });
  }, [user, showToast]);

  const removeFromCart = useCallback(async (productId: number, cartItemId?: number) => {
    if (user && cartItemId) {
      try {
        const { data } = await api.delete(`/cart/${cartItemId}`);
        setCart(data.items || []);
        showToast('Removed item from cart.', 'info');
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      }
      return;
    }
    setCart((prev) => {
      const next = prev.filter((it) => it.product_id !== productId);
      writeGuestCart(next);
      return next;
    });
    showToast('Removed item from cart.', 'info');
  }, [user, showToast]);

  const clearAllCart = useCallback(async () => {
    if (user) {
      try {
        await api.delete('/cart');
      } catch {
        // ignore
      }
    } else {
      writeGuestCart([]);
    }
    setCart([]);
  }, [user]);

  const toggleWishlistItem = useCallback(async (product: Product) => {
    if (user) {
      try {
        const { data } = await api.post('/wishlist/toggle', { product_id: product.id });
        setWishlistItems(data.items || []);
        showToast(data.saved ? 'Saved to wishlist.' : 'Removed from wishlist.', data.saved ? 'success' : 'info');
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      }
      return;
    }
    setWishlistItems((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      const next = exists ? prev.filter((p) => p.id !== product.id) : [product, ...prev];
      writeGuestWishlist(next);
      showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.', exists ? 'info' : 'success');
      return next;
    });
  }, [user, showToast]);

  const cartCount = cart.reduce((acc, it) => acc + it.quantity, 0);
  const cartSubtotal = cart.reduce((acc, it) => {
    const p = it.product;
    if (!p) return acc;
    const price = p.discount_price && p.discount_price > 0 && p.discount_price < p.regular_price
      ? p.discount_price
      : p.regular_price;
    return acc + price * it.quantity;
  }, 0);
  const wishlistIds = wishlistItems.map((p) => p.id);
  const isWishlisted = useCallback((productId: number) => wishlistIds.includes(productId), [wishlistIds]);

  return (
    <StoreContext.Provider
      value={{
        settings,
        banners,
        categories,
        dbMode,
        configLoading,
        refreshConfig,
        user,
        authLoading,
        setSession,
        refreshUser,
        logout,
        cart,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearAllCart,
        wishlistIds,
        wishlistItems,
        toggleWishlistItem,
        isWishlisted,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
