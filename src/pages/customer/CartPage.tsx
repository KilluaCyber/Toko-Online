import React from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatIDR, getEffectivePrice } from '../../utils/format';
import { ProductVisual } from '../../components/ProductVisual';

export const CartPage: React.FC = () => {
  const { cart, cartSubtotal, settings, updateCartQty, removeFromCart, clearAllCart } = useStore();
  const baseShipping = Number(settings.shipping_cost || 25000);
  const freeShippingMin = Number(settings.free_shipping_min || 300000);
  const shippingCost = cart.length === 0 ? 0 : cartSubtotal >= freeShippingMin ? 0 : baseShipping;
  const remainingForFree = Math.max(0, freeShippingMin - cartSubtotal);
  const grandTotal = cartSubtotal + shippingCost;

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-white border border-[#E2E8F0] flex items-center justify-center mx-auto">
          <ShoppingBag className="w-7 h-7 text-[#94A3B8]" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold text-[#172B4D]">Your Cart Is Empty</h1>
        <p className="mt-2 text-sm text-[#64748B]">Explore our curated catalog and add items to get started.</p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00] transition-colors"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#172B4D]">Shopping Cart</h1>
          <p className="text-sm text-[#64748B] mt-1 tabular-nums">{cart.length} unique item(s) in your bag</p>
        </div>
        <button
          type="button"
          onClick={() => void clearAllCart()}
          className="text-xs font-semibold text-[#DC2626] hover:underline"
        >
          Clear Cart
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] divide-y divide-[#E2E8F0]">
          {cart.map((entry) => {
            const p = entry.product;
            const unitPrice = getEffectivePrice(p);
            return (
              <div key={`${entry.product_id}-${entry.id ?? 'g'}`} className="p-4 sm:p-5 flex gap-4">
                <Link to={`/products/${p.slug}`} className="w-24 h-20 rounded-lg overflow-hidden shrink-0 border border-[#E2E8F0]">
                  <ProductVisual src={p.primary_image} alt={p.name} categorySlug={p.category_slug} sku={p.sku} className="w-full h-full" />
                </Link>
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/products/${p.slug}`} className="text-sm sm:text-base font-semibold text-[#172B4D] hover:text-[#FF6B00] line-clamp-1">
                        {p.name}
                      </Link>
                      <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                        {p.category_name} · {formatIDR(unitPrice)} each
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeFromCart(entry.product_id, entry.id)}
                      aria-label={`Remove ${p.name}`}
                      className="text-[#94A3B8] hover:text-[#DC2626] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div className="inline-flex items-center border border-[#CBD5E1] rounded-lg h-8">
                      <button
                        type="button"
                        onClick={() => void updateCartQty(entry.product_id, entry.quantity - 1, entry.id)}
                        aria-label="Decrease quantity"
                        className="w-8 h-full flex items-center justify-center text-[#172B4D]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold tabular-nums">{entry.quantity}</span>
                      <button
                        type="button"
                        disabled={entry.quantity >= p.stock}
                        onClick={() => void updateCartQty(entry.product_id, entry.quantity + 1, entry.id)}
                        aria-label="Increase quantity"
                        className="w-8 h-full flex items-center justify-center text-[#172B4D] disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-sm sm:text-base font-bold text-[#172B4D] tabular-nums">
                      {formatIDR(unitPrice * entry.quantity)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5 sticky top-24">
          <h2 className="font-display text-lg font-bold text-[#172B4D]">Order Summary</h2>

          {remainingForFree > 0 ? (
            <div className="text-xs text-[#475569] bg-[#F5F7FA] rounded-lg p-3">
              Add <span className="font-bold text-[#172B4D] tabular-nums">{formatIDR(remainingForFree)}</span> more for free shipping.
              <div className="mt-2 h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                <div
                  className="h-full bg-[#FF6B00] rounded-full"
                  style={{ width: `${Math.min(100, Math.round((cartSubtotal / freeShippingMin) * 100))}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="text-xs font-semibold text-[#16A34A]">You qualify for free shipping.</p>
          )}

          <div className="space-y-2.5 text-sm pt-2 border-t border-[#E2E8F0]">
            <div className="flex justify-between">
              <span className="text-[#64748B]">Subtotal</span>
              <span className="font-semibold tabular-nums">{formatIDR(cartSubtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Estimated Shipping</span>
              <span className="font-semibold tabular-nums">{shippingCost === 0 ? 'Free' : formatIDR(shippingCost)}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E2E8F0] text-base font-bold text-[#172B4D]">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatIDR(grandTotal)}</span>
            </div>
          </div>

          <Link
            to="/checkout"
            className="w-full h-12 rounded-lg bg-[#FF6B00] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#E55F00] transition-colors"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/products" className="block text-center text-xs font-semibold text-[#172B4D] hover:underline">
            Continue Shopping
          </Link>
        </aside>
      </div>
    </div>
  );
};
