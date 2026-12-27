import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, Minus, Plus, ShoppingBag, Star, Truck, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import type { Product, Review } from '../../types';
import { formatDate, formatIDR, getDiscountPercent, getEffectivePrice } from '../../utils/format';
import { ProductVisual } from '../../components/ProductVisual';
import { ProductCard } from '../../components/ProductCard';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleWishlistItem, isWishlisted, settings, user } = useStore();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [qty, setQty] = useState(1);

  const [revName, setRevName] = useState(user?.full_name || '');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  useEffect(() => {
    setRevName(user?.full_name || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setQty(1);
    api
      .get(`/products/${slug}`)
      .then((res) => {
        if (!active) return;
        const p: Product = res.data.product;
        setProduct(p);
        setSelectedImage(p.primary_image || p.images?.[0]?.image_url || null);
        setReviews(res.data.reviews || []);
        setRelated(res.data.related || []);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-7 aspect-[4/3] bg-[#E2E8F0] rounded-2xl" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-5 w-1/3 bg-[#E2E8F0] rounded" />
            <div className="h-8 w-5/6 bg-[#E2E8F0] rounded" />
            <div className="h-8 w-1/2 bg-[#E2E8F0] rounded" />
            <div className="h-24 w-full bg-[#E2E8F0] rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#172B4D]">Product Not Found</h1>
        <p className="mt-2 text-sm text-[#64748B]">The item you are looking for may have been removed or renamed.</p>
        <Link to="/products" className="mt-6 inline-block px-6 py-3 rounded-lg bg-[#172B4D] text-white text-sm font-semibold">
          Browse Catalog
        </Link>
      </div>
    );
  }

  const gallery = [
    ...(product.primary_image ? [product.primary_image] : []),
    ...((product.images || []).map((i) => i.image_url).filter((u) => u !== product.primary_image)),
  ];
  const price = getEffectivePrice(product);
  const discPct = getDiscountPercent(product);
  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stock < 1;

  const handleBuyNow = async () => {
    const ok = await addToCart(product, qty);
    if (ok) navigate('/checkout');
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingRev(true);
    try {
      const { data } = await api.post(`/products/${product.id}/reviews`, {
        author_name: revName,
        rating: revRating,
        comment: revComment,
      });
      setReviews((prev) => [data.review, ...prev]);
      setRevComment('');
      setRevRating(5);
      showToast('Thank you! Your review has been published.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmittingRev(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <nav aria-label="Breadcrumb" className="text-xs text-[#64748B] flex items-center gap-2 mb-6 flex-wrap">
        <Link to="/" className="hover:text-[#172B4D]">Home</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-[#172B4D]">Products</Link>
        {product.category_slug && (
          <>
            <span>/</span>
            <Link to={`/category/${product.category_slug}`} className="hover:text-[#172B4D]">
              {product.category_name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-[#172B4D] font-medium truncate max-w-[260px]">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-3">
          <div className="group aspect-[4/3] rounded-2xl overflow-hidden bg-white border border-[#E2E8F0]">
            <ProductVisual
              src={selectedImage}
              alt={product.name}
              categorySlug={product.category_slug}
              sku={product.sku}
              className="w-full h-full"
              imgClassName="transition-transform duration-500 group-hover:scale-110"
            />
          </div>
          {gallery.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {gallery.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(url)}
                  className={`w-20 h-16 rounded-lg overflow-hidden border-2 shrink-0 transition-colors ${
                    selectedImage === url ? 'border-[#172B4D]' : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                  }`}
                >
                  <img src={url} alt={`${product.name} view ${idx + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Purchase Module */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-7 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#64748B]">
              <span>{product.category_name}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{product.sku}</span>
            </div>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#172B4D] leading-tight">
              {product.name}
            </h1>
            <div className="mt-2.5 flex items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1 font-semibold text-[#172B4D] tabular-nums">
                <Star className="w-4 h-4 fill-[#FF6B00] text-[#FF6B00]" />
                {product.rating_avg > 0 ? product.rating_avg.toFixed(1) : 'New'}
              </span>
              <span className="text-[#64748B] tabular-nums">{reviews.length} reviews</span>
              <span className="text-[#64748B] tabular-nums">· {product.sold_count} sold</span>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0]">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-extrabold text-[#172B4D] tabular-nums">{formatIDR(price)}</span>
              {discPct > 0 && (
                <>
                  <span className="text-base text-[#64748B] line-through tabular-nums">{formatIDR(product.regular_price)}</span>
                  <span className="text-xs font-bold text-[#FF6B00] tabular-nums">Save {discPct}%</span>
                </>
              )}
            </div>
            <p className={`mt-2 text-xs font-semibold ${outOfStock ? 'text-[#DC2626]' : product.stock <= product.low_stock_threshold ? 'text-[#D97706]' : 'text-[#16A34A]'}`}>
              {outOfStock
                ? 'Out of stock'
                : product.stock <= product.low_stock_threshold
                ? `Only ${product.stock} left in stock — order soon`
                : `In stock (${product.stock} available)`}
            </p>
          </div>

          {product.short_description && (
            <p className="text-sm text-[#475569] leading-relaxed">{product.short_description}</p>
          )}

          {/* Quantity & Actions */}
          <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#CBD5E1] rounded-lg h-11">
                <button
                  type="button"
                  disabled={qty <= 1 || outOfStock}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-full flex items-center justify-center text-[#172B4D] disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">{qty}</span>
                <button
                  type="button"
                  disabled={qty >= product.stock || outOfStock}
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-full flex items-center justify-center text-[#172B4D] disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => void toggleWishlistItem(product)}
                aria-label="Toggle wishlist"
                className={`h-11 px-4 rounded-lg border text-sm font-medium inline-flex items-center gap-2 transition-colors ${
                  wishlisted ? 'border-[#DC2626] text-[#DC2626] bg-[#FEF2F2]' : 'border-[#CBD5E1] text-[#172B4D] hover:border-[#172B4D]'
                }`}
              >
                <Heart className={`w-4 h-4 ${wishlisted ? 'fill-[#DC2626]' : ''}`} />
                <span>{wishlisted ? 'Saved' : 'Wishlist'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => void addToCart(product, qty)}
                className="h-12 rounded-lg bg-[#172B4D] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#243F6B] transition-colors disabled:bg-[#E2E8F0] disabled:text-[#64748B]"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => void handleBuyNow()}
                className="h-12 rounded-lg bg-[#FF6B00] text-white text-sm font-semibold hover:bg-[#E55F00] transition-colors disabled:bg-[#E2E8F0] disabled:text-[#64748B]"
              >
                Buy Now
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5 text-xs text-[#64748B]">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-[#172B4D] shrink-0" />
              <span>Free shipping on orders above {formatIDR(settings.free_shipping_min || 300000)}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#172B4D] shrink-0" />
              <span>Secure COD, manual bank transfer, and e-wallet checkout</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>100% quality checked before dispatch</span>
            </div>
          </div>
        </div>
      </div>

      {/* Description & Reviews */}
      <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#172B4D]">Product Description</h2>
          <p className="mt-3 text-sm sm:text-[15px] text-[#475569] leading-relaxed whitespace-pre-line">
            {product.description || product.short_description || 'No detailed description available.'}
          </p>

          <div className="mt-10 pt-8 border-t border-[#E2E8F0]">
            <h3 className="font-display text-lg font-bold text-[#172B4D] mb-4">
              Customer Reviews ({reviews.length})
            </h3>
            {reviews.length === 0 ? (
              <p className="text-sm text-[#64748B]">No reviews yet. Be the first to share your thoughts.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev.id} className="pb-4 border-b border-[#F1F5F9] last:border-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[#172B4D]">{rev.author_name}</span>
                      <span className="text-xs text-[#64748B]">{formatDate(rev.created_at)}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-[#FF6B00] text-[#FF6B00]' : 'text-[#CBD5E1]'}`}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-sm text-[#475569] leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <form onSubmit={submitReview} className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-7 h-fit space-y-4">
          <h3 className="font-display text-lg font-bold text-[#172B4D]">Write a Review</h3>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1.5">Your Name</label>
            <input
              type="text"
              required
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              placeholder="e.g. Andi Pratama"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#172B4D]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1.5">Rating</label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRevRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-1"
                >
                  <Star className={`w-5 h-5 ${star <= revRating ? 'fill-[#FF6B00] text-[#FF6B00]' : 'text-[#CBD5E1]'}`} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1.5">Your Review</label>
            <textarea
              required
              rows={4}
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Share what you liked about this product..."
              className="w-full p-3 rounded-lg border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#172B4D]"
            />
          </div>
          <button
            type="submit"
            disabled={submittingRev}
            className="w-full h-10 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00] transition-colors disabled:opacity-60"
          >
            {submittingRev ? 'Publishing...' : 'Submit Review'}
          </button>
        </form>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-bold text-[#172B4D] mb-6">Related Products</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
