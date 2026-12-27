import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Clock,
  Truck,
  ShieldCheck,
  RotateCcw,
  Headphones,
  Shirt,
  Briefcase,
  Lamp,
  Laptop,
  Activity,
  Sparkles,
  Compass,
} from 'lucide-react';
import { api } from '../../services/api';
import { useStore } from '../../context/StoreContext';
import type { Product } from '../../types';
import { ProductCard } from '../../components/ProductCard';
import { formatIDR, getDiscountPercent, getEffectivePrice } from '../../utils/format';
import { ProductVisual } from '../../components/ProductVisual';

const CAT_ICONS: Record<string, React.FC<{ className?: string }>> = {
  electronics: Headphones,
  fashion: Shirt,
  accessories: Briefcase,
  'home-living': Lamp,
  'computer-it': Laptop,
  sports: Activity,
  beauty: Sparkles,
  lifestyle: Compass,
};

function useCountdown() {
  const [secondsLeft, setSecondsLeft] = useState(5 * 3600 + 42 * 60 + 18);
  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 6 * 3600));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
  const h = Math.floor(secondsLeft / 3600);
  const m = Math.floor((secondsLeft % 3600) / 60);
  const s = secondsLeft % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const HomePage: React.FC = () => {
  const { banners, categories, addToCart } = useStore();
  const [slideIdx, setSlideIdx] = useState(0);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [flashSale, setFlashSale] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [showcaseTab, setShowcaseTab] = useState<'best' | 'new'>('best');
  const [loading, setLoading] = useState(true);
  const countdown = useCountdown();

  const heroSlides = banners.filter((b) => b.placement === 'hero' && b.is_active);
  const promoBanner = banners.find((b) => b.placement === 'promo_strip' && b.is_active);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [fRes, flRes, bRes, nRes] = await Promise.all([
          api.get('/products', { params: { featured: true, limit: 8 } }),
          api.get('/products', { params: { flashSale: true, limit: 4 } }),
          api.get('/products', { params: { sort: 'best_selling', limit: 8 } }),
          api.get('/products', { params: { sort: 'newest', limit: 8 } }),
        ]);
        if (!active) return;
        setFeatured(fRes.data.items || []);
        setFlashSale(flRes.data.items || []);
        setBestSellers(bRes.data.items || []);
        setNewArrivals(nRes.data.items || []);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const t = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % heroSlides.length);
    }, 6500);
    return () => window.clearInterval(t);
  }, [heroSlides.length]);

  const currentHero = heroSlides[slideIdx] || {
    id: 0,
    title: 'Discover Your Next Favorite',
    subtitle: 'Shop the latest curated electronics, everyday apparel, and modern home essentials at unbeatable prices.',
    image_url: '/src/assets/images/hero_urban_tech_banner_1798342447168.jpg',
    cta_primary_label: 'Shop Now',
    cta_primary_url: '/products',
    cta_secondary_label: 'Explore Collection',
    cta_secondary_url: '/category/electronics',
  };

  return (
    <div>
      {/* Hero Carousel */}
      <section className="relative bg-[#EFF3F8] border-b border-[#E2E8F0] overflow-hidden">
        <div className="max-w-7xl mx-auto relative min-h-[420px] sm:min-h-[480px] lg:min-h-[540px] flex items-center">
          {currentHero.image_url && (
            <img
              src={currentHero.image_url}
              alt={currentHero.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-right"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#F5F7FA] via-[#F5F7FA]/92 to-[#F5F7FA]/25 sm:via-[#F5F7FA]/80 sm:to-transparent" />

          <div className="relative z-10 px-4 sm:px-6 lg:px-8 py-14 max-w-2xl">
            <h1
              className="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-[#172B4D] leading-[1.08] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              {currentHero.title}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#475569] leading-relaxed max-w-lg">
              {currentHero.subtitle}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={currentHero.cta_primary_url || '/products'}
                className="px-6 py-3 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span>{currentHero.cta_primary_label || 'Shop Now'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {currentHero.cta_secondary_label && (
                <Link
                  to={currentHero.cta_secondary_url || '/products'}
                  className="px-6 py-3 rounded-lg bg-white text-[#172B4D] border border-[#CBD5E1] text-sm font-semibold hover:border-[#172B4D] transition-colors whitespace-nowrap"
                >
                  {currentHero.cta_secondary_label}
                </Link>
              )}
            </div>
          </div>

          {heroSlides.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setSlideIdx((i) => (i - 1 + heroSlides.length) % heroSlides.length)}
                aria-label="Previous slide"
                className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 border border-[#E2E8F0] items-center justify-center text-[#172B4D] hover:bg-white shadow-sm"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((i) => (i + 1) % heroSlides.length)}
                aria-label="Next slide"
                className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 border border-[#E2E8F0] items-center justify-center text-[#172B4D] hover:bg-white shadow-sm"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                {heroSlides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === slideIdx ? 'w-7 bg-[#172B4D]' : 'w-2 bg-[#172B4D]/30 hover:bg-[#172B4D]/60'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Value Pillars */}
      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="flex items-center gap-3.5">
            <Truck className="w-5 h-5 text-[#FF6B00] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#172B4D]">Free Shipping Over Rp300.000</p>
              <p className="text-xs text-[#64748B]">Fast tracked dispatch across Indonesia</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5">
            <ShieldCheck className="w-5 h-5 text-[#FF6B00] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#172B4D]">Verified Authentic Quality</p>
              <p className="text-xs text-[#64748B]">Official warranty & inspected stock</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5">
            <RotateCcw className="w-5 h-5 text-[#FF6B00] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#172B4D]">Easy 14-Day Returns</p>
              <p className="text-xs text-[#64748B]">Flexible COD, bank transfer, & e-wallet</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172B4D] tracking-tight">Shop by Category</h2>
            <p className="text-sm text-[#64748B] mt-1">Explore eight curated departments built for daily life.</p>
          </div>
          <Link to="/products" className="text-sm font-semibold text-[#172B4D] hover:text-[#FF6B00] inline-flex items-center gap-1 whitespace-nowrap">
            <span>View all</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-4">
          {categories.map((cat) => {
            const Icon = CAT_ICONS[cat.slug] || Compass;
            return (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className="group bg-white rounded-xl border border-[#E2E8F0] p-4 flex flex-col items-center text-center hover:border-[#172B4D] hover:-translate-y-0.5 transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-[#F5F7FA] flex items-center justify-center text-[#172B4D] group-hover:bg-[#172B4D] group-hover:text-white transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <p className="mt-3 text-xs sm:text-[13px] font-semibold text-[#172B4D] leading-tight">{cat.name}</p>
                <p className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">{cat.product_count ?? 0} items</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Flash Sale */}
      {flashSale.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#172B4D]">Flash Sale</h2>
                <div className="inline-flex items-center gap-1.5 text-sm font-mono font-semibold text-[#FF6B00] tabular-nums">
                  <Clock className="w-4 h-4" />
                  <span>Ends in {countdown}</span>
                </div>
              </div>
              <Link to="/products?flashSale=true" className="text-sm font-semibold text-[#172B4D] hover:text-[#FF6B00] inline-flex items-center gap-1 whitespace-nowrap">
                <span>See all deals</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 pt-6">
              {flashSale.map((item) => {
                const discPct = getDiscountPercent(item);
                const price = getEffectivePrice(item);
                const limit = item.flash_sale_limit || 50;
                const soldPct = Math.min(94, Math.max(25, Math.round((item.sold_count / (limit + item.sold_count)) * 100)));
                return (
                  <div key={item.id} className="group flex flex-col">
                    <Link to={`/products/${item.slug}`} className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#F5F7FA] border border-[#E2E8F0]">
                      <ProductVisual
                        src={item.primary_image}
                        alt={item.name}
                        categorySlug={item.category_slug}
                        sku={item.sku}
                        className="w-full h-full"
                        imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      {discPct > 0 && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#FF6B00] text-white text-[11px] font-semibold tabular-nums">
                          -{discPct}%
                        </span>
                      )}
                    </Link>
                    <Link to={`/products/${item.slug}`} className="mt-3 text-sm font-semibold text-[#172B4D] line-clamp-1 hover:text-[#FF6B00]">
                      {item.name}
                    </Link>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-base font-bold text-[#172B4D] tabular-nums">{formatIDR(price)}</span>
                      {discPct > 0 && (
                        <span className="text-xs text-[#64748B] line-through tabular-nums">{formatIDR(item.regular_price)}</span>
                      )}
                    </div>
                    <div className="mt-2.5">
                      <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                        <div className="h-full bg-[#FF6B00] rounded-full" style={{ width: `${soldPct}%` }} />
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
                        <span>{soldPct}% claimed</span>
                        <span>{item.stock} left</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={item.stock < 1}
                      onClick={() => void addToCart(item, 1)}
                      className="mt-3 h-9 rounded-lg bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#FF6B00] transition-colors disabled:bg-[#E2E8F0] disabled:text-[#64748B]"
                    >
                      {item.stock < 1 ? 'Sold Out' : 'Add to Cart'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172B4D] tracking-tight">Featured Collection</h2>
            <p className="text-sm text-[#64748B] mt-1">Hand-picked flagship products engineered to last.</p>
          </div>
          <Link to="/products?featured=true" className="text-sm font-semibold text-[#172B4D] hover:text-[#FF6B00] inline-flex items-center gap-1 whitespace-nowrap">
            <span>View all</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-[#E2E8F0]" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-1/3 bg-[#E2E8F0] rounded" />
                  <div className="h-4 w-5/6 bg-[#E2E8F0] rounded" />
                  <div className="h-5 w-1/2 bg-[#E2E8F0] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Promotional Banner */}
      {promoBanner && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
          <div className="relative rounded-2xl overflow-hidden bg-[#172B4D] text-white grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center">
              <h2 className="font-display text-2xl sm:text-4xl font-bold leading-tight" style={{ textWrap: 'balance' }}>
                {promoBanner.title}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-white/80 max-w-xl leading-relaxed">
                {promoBanner.subtitle}
              </p>
              <div className="mt-6">
                <Link
                  to={promoBanner.cta_primary_url || '/products'}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#FF6B00] text-white text-sm font-semibold hover:bg-[#E55F00] transition-colors"
                >
                  <span>{promoBanner.cta_primary_label || 'Shop Now'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5 relative min-h-[220px]">
              {promoBanner.image_url && (
                <img
                  src={promoBanner.image_url}
                  alt={promoBanner.title}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
            </div>
          </div>
        </section>
      )}

      {/* Best Sellers & New Arrivals Switcher */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172B4D] tracking-tight">
              {showcaseTab === 'best' ? 'Best Sellers' : 'New Arrivals'}
            </h2>
            <p className="text-sm text-[#64748B] mt-1">
              {showcaseTab === 'best' ? 'Most popular picks ordered by our shoppers.' : 'Freshly added essentials ready to ship.'}
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#E2E8F0] rounded-lg self-start">
            <button
              type="button"
              onClick={() => setShowcaseTab('best')}
              className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                showcaseTab === 'best' ? 'bg-[#172B4D] text-white' : 'text-[#64748B] hover:text-[#172B4D]'
              }`}
            >
              Best Sellers
            </button>
            <button
              type="button"
              onClick={() => setShowcaseTab('new')}
              className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                showcaseTab === 'new' ? 'bg-[#172B4D] text-white' : 'text-[#64748B] hover:text-[#172B4D]'
              }`}
            >
              New Arrivals
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {(showcaseTab === 'best' ? bestSellers : newArrivals).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
};
