import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { CheckCircle2, Tag, Truck, Landmark, Wallet, Banknote } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import type { Order, PaymentMethod } from '../../types';
import { formatIDR, getEffectivePrice, paymentMethodLabel } from '../../utils/format';

interface CheckoutForm {
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  shipping_address: string;
  shipping_province: string;
  shipping_city: string;
  shipping_district: string;
  shipping_postal_code: string;
  notes: string;
}

export const CheckoutPage: React.FC = () => {
  const { cart, cartSubtotal, settings, user, clearAllCart } = useStore();
  const { showToast } = useToast();
  const { register, handleSubmit, formState: { errors } } = useForm<CheckoutForm>({
    defaultValues: {
      customer_name: user?.full_name || '',
      customer_email: user?.email || '',
      customer_phone: user?.phone || '',
    },
  });

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const baseShipping = Number(settings.shipping_cost || 25000);
  const freeShippingMin = Number(settings.free_shipping_min || 300000);
  const shippingCost = cartSubtotal >= freeShippingMin ? 0 : baseShipping;
  const discount = appliedCoupon?.discount || 0;
  const grandTotal = Math.max(0, cartSubtotal + shippingCost - discount);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponLoading(true);
    try {
      const { data } = await api.post('/coupons/validate', { code, subtotal: cartSubtotal });
      setAppliedCoupon({ code: data.coupon.code, discount: Number(data.discount || 0) });
      showToast(`Coupon ${data.coupon.code} applied! Saved ${formatIDR(data.discount)}.`);
    } catch (err) {
      setAppliedCoupon(null);
      showToast(extractErrorMessage(err, 'Invalid coupon code.'), 'error');
    } finally {
      setCouponLoading(false);
    }
  };

  const onSubmit = async (values: CheckoutForm) => {
    if (cart.length === 0) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', {
        ...values,
        payment_method: paymentMethod,
        coupon_code: appliedCoupon?.code || null,
        items: cart.map((c) => ({ product_id: c.product_id, quantity: c.quantity })),
      });
      setCompletedOrder(data.order);
      await clearAllCart();
      showToast('Order placed successfully!');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-10">
          <div className="flex flex-col items-center text-center pb-6 border-b border-[#E2E8F0]">
            <div className="w-14 h-14 rounded-full bg-[#16A34A]/10 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-[#16A34A]" />
            </div>
            <h1 className="mt-4 font-display text-2xl sm:text-3xl font-bold text-[#172B4D]">Order Confirmed</h1>
            <p className="mt-1.5 text-sm text-[#64748B]">
              Thank you, {completedOrder.customer_name}. Your order has been saved and inventory reserved.
            </p>
            <p className="mt-4 font-mono text-lg font-bold text-[#172B4D] bg-[#F5F7FA] px-4 py-2 rounded-lg border border-[#E2E8F0]">
              {completedOrder.order_number}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div>
              <h2 className="font-semibold text-[#172B4D] mb-2">Payment Information</h2>
              <p className="text-[#475569] font-medium">{paymentMethodLabel(completedOrder.payment_method)}</p>
              <p className="mt-2 text-xs text-[#64748B] leading-relaxed bg-[#F5F7FA] p-3 rounded-lg border border-[#E2E8F0]">
                {completedOrder.payment?.instructions ||
                  (completedOrder.payment_method === 'bank_transfer'
                    ? settings.bank_account_info
                    : completedOrder.payment_method === 'ewallet'
                    ? settings.ewallet_info
                    : 'Please prepare exact cash upon courier arrival.')}
              </p>
            </div>
            <div>
              <h2 className="font-semibold text-[#172B4D] mb-2">Shipping Destination</h2>
              <p className="text-[#475569] leading-relaxed">
                {completedOrder.shipping_address}<br />
                {completedOrder.shipping_district}, {completedOrder.shipping_city}<br />
                {completedOrder.shipping_province} {completedOrder.shipping_postal_code}
              </p>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-[#E2E8F0] space-y-2 text-sm">
            {completedOrder.items.map((it) => (
              <div key={it.id} className="flex justify-between gap-4">
                <span className="text-[#475569]">
                  {it.product_name} × {it.quantity}
                </span>
                <span className="font-semibold tabular-nums">{formatIDR(it.line_total)}</span>
              </div>
            ))}
            <div className="pt-3 border-t border-[#E2E8F0] space-y-1.5">
              <div className="flex justify-between text-[#64748B]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatIDR(completedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Shipping</span>
                <span className="tabular-nums">{completedOrder.shipping_cost === 0 ? 'Free' : formatIDR(completedOrder.shipping_cost)}</span>
              </div>
              {completedOrder.discount_amount > 0 && (
                <div className="flex justify-between text-[#16A34A]">
                  <span>Discount ({completedOrder.coupon_code})</span>
                  <span className="tabular-nums">-{formatIDR(completedOrder.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-[#172B4D] pt-2">
                <span>Total Payment</span>
                <span className="tabular-nums">{formatIDR(completedOrder.grand_total)}</span>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {user && (
              <Link to="/account/orders" className="px-5 py-2.5 rounded-lg border border-[#172B4D] text-sm font-semibold text-[#172B4D]">
                View Order History
              </Link>
            )}
            <Link to="/products" className="px-6 py-2.5 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00] transition-colors">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#172B4D]">Nothing to Checkout</h1>
        <p className="mt-2 text-sm text-[#64748B]">Add at least one item to your cart before proceeding to checkout.</p>
        <Link to="/products" className="mt-6 inline-block px-6 py-3 rounded-lg bg-[#172B4D] text-white text-sm font-semibold">
          Browse Products
        </Link>
      </div>
    );
  }

  const inputClass = 'w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#172B4D] bg-white';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#172B4D] pb-5 border-b border-[#E2E8F0]">Checkout</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#172B4D] flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#FF6B00]" />
              <span>Shipping Details</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Full Name *</label>
                <input {...register('customer_name', { required: 'Full name is required' })} className={inputClass} />
                {errors.customer_name && <p className="mt-1 text-xs text-[#DC2626]">{errors.customer_name.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">WhatsApp Number *</label>
                <input {...register('customer_phone', { required: 'Phone number is required' })} placeholder="0812xxxxxxxx" className={inputClass} />
                {errors.customer_phone && <p className="mt-1 text-xs text-[#DC2626]">{errors.customer_phone.message}</p>}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">Email Address *</label>
              <input type="email" {...register('customer_email', { required: 'Email is required' })} className={inputClass} />
              {errors.customer_email && <p className="mt-1 text-xs text-[#DC2626]">{errors.customer_email.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">Complete Street Address *</label>
              <textarea rows={2} {...register('shipping_address', { required: 'Address is required' })} className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#172B4D]" />
              {errors.shipping_address && <p className="mt-1 text-xs text-[#DC2626]">{errors.shipping_address.message}</p>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Province *</label>
                <input {...register('shipping_province', { required: 'Province is required' })} placeholder="DKI Jakarta" className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">City / Regency *</label>
                <input {...register('shipping_city', { required: 'City is required' })} placeholder="Jakarta Selatan" className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">District *</label>
                <input {...register('shipping_district', { required: 'District is required' })} placeholder="Kebayoran Baru" className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Postal Code *</label>
                <input {...register('shipping_postal_code', { required: 'Postal code is required' })} placeholder="12190" className={inputClass} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">Order Notes (Optional)</label>
              <input {...register('notes')} placeholder="Delivery instructions, preferred hours..." className={inputClass} />
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#172B4D]">Payment Method</h2>
            <p className="text-xs text-[#64748B]">Manual verification payments and Cash on Delivery are supported.</p>
            <div className="space-y-2.5 pt-2">
              {[
                { id: 'bank_transfer' as const, label: 'Bank Transfer Manual', desc: settings.bank_account_info || 'BCA / Mandiri transfer instructions shown after order.', Icon: Landmark },
                { id: 'ewallet' as const, label: 'E-Wallet Manual', desc: settings.ewallet_info || 'GoPay / OVO / DANA manual transfer.', Icon: Wallet },
                { id: 'cod' as const, label: 'Cash on Delivery (COD)', desc: 'Pay the exact total in cash to the courier when delivered.', Icon: Banknote },
              ].map((m) => (
                <label
                  key={m.id}
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === m.id ? 'border-[#172B4D] bg-[#F5F7FA]' : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={paymentMethod === m.id}
                    onChange={() => setPaymentMethod(m.id)}
                    className="mt-1 accent-[#172B4D]"
                  />
                  <m.Icon className="w-5 h-5 text-[#172B4D] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#172B4D]">{m.label}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">{m.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5 sticky top-24">
          <h2 className="font-display text-lg font-bold text-[#172B4D]">Order Summary</h2>
          <div className="divide-y divide-[#F1F5F9] max-h-64 overflow-y-auto clean-scroll">
            {cart.map((c) => {
              const unit = getEffectivePrice(c.product);
              return (
                <div key={c.product_id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-[#172B4D] truncate">{c.product.name}</p>
                    <p className="text-xs text-[#64748B] tabular-nums">Qty {c.quantity} × {formatIDR(unit)}</p>
                  </div>
                  <span className="font-semibold tabular-nums shrink-0">{formatIDR(unit * c.quantity)}</span>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#E2E8F0]">
            <label className="block text-xs font-semibold text-[#64748B] mb-1.5">Promo / Coupon Code</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Try SMART10"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#CBD5E1] text-sm uppercase focus:outline-none focus:border-[#172B4D]"
                />
              </div>
              <button
                type="button"
                disabled={couponLoading}
                onClick={() => void handleApplyCoupon()}
                className="px-4 h-10 rounded-lg bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#243F6B] disabled:opacity-60"
              >
                {couponLoading ? '...' : 'Apply'}
              </button>
            </div>
            {appliedCoupon && (
              <p className="mt-1.5 text-xs font-medium text-[#16A34A]">
                Applied {appliedCoupon.code} (-{formatIDR(appliedCoupon.discount)})
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#64748B]">Subtotal</span>
              <span className="font-semibold tabular-nums">{formatIDR(cartSubtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Shipping</span>
              <span className="font-semibold tabular-nums">{shippingCost === 0 ? 'Free' : formatIDR(shippingCost)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#16A34A]">
                <span>Coupon Discount</span>
                <span className="font-semibold tabular-nums">-{formatIDR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between pt-3 border-t border-[#E2E8F0] text-lg font-bold text-[#172B4D]">
              <span>Total Payment</span>
              <span className="tabular-nums">{formatIDR(grandTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-lg bg-[#FF6B00] text-white text-sm font-semibold hover:bg-[#E55F00] transition-colors disabled:opacity-60"
          >
            {submitting ? 'Placing Order...' : 'Place Order'}
          </button>
        </aside>
      </form>
    </div>
  );
};
