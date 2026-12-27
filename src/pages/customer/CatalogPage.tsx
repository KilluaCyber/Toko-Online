import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, ChevronLeft, ChevronRight, PackageOpen } from 'lucide-react';
import { api } from '../../services/api';
import { useStore } from '../../context/StoreContext';
import type { Product } from '../../types';
import { ProductCard } from '../../components/ProductCard';

export const CatalogPage: React.FC = () => {
  const { slug: routeCategory } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const search = searchParams.get('search') || '';
  const selectedCategory = routeCategory || searchParams.get('category') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const featured = searchParams.get('featured') === 'true';
  const flashSale = searchParams.get('flashSale') === 'true';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page') || 1);

  const [localMin, setLocalMin] = useState(minPrice);
  const [localMax, setLocalMax] = useState(maxPrice);

  useEffect(() => {
    setLocalMin(minPrice);
    setLocalMax(maxPrice);
  }, [minPrice, maxPrice]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/products', {
        params: {
          search: search || undefined,
          category: selectedCategory || undefined,
          minPrice: minPrice || undefined,
          maxPrice: maxPrice || undefined,
          inStock: inStock ? 'true' : undefined,
          featured: featured ? 'true' : undefined,
          flashSale: flashSale ? 'true' : undefined,
          sort,
          page,
          limit: 12,
        },
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.data.items || []);
        setTotal(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [search, selectedCategory, minPrice, maxPrice, inStock, featured, flashSale, sort, page]);

  const updateParam = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (!v) next.delete(k);
      else next.set(k, v);
    });
    if (!('page' in patch)) next.set('page', '1');
    setSearchParams(next);
  };

  const applyPrice = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam({ minPrice: localMin.trim() || null, maxPrice: localMax.trim() || null });
    setMobileFilterOpen(false);
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const pageTitle = activeCategoryObj
    ? activeCategoryObj.name
    : flashSale
    ? 'Flash Sale Deals'
    : featured
    ? 'Featured Collection'
    : search
    ? `Results for "${search}"`
    : 'All Products';

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-semibold text-[#64748B] mb-3">Categories</h3>
        <div className="space-y-1">
          <Link
            to="/products"
            className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
              !selectedCategory ? 'bg-[#172B4D] text-white font-semibold' : 'text-[#172B4D] hover:bg-[#F5F7FA]'
            }`}
          >
            <span>All Categories</span>
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                selectedCategory === cat.slug
                  ? 'bg-[#172B4D] text-white font-semibold'
                  : 'text-[#172B4D] hover:bg-[#F5F7FA]'
              }`}
            >
              <span>{cat.name}</span>
              <span className={`text-xs tabular-nums ${selectedCategory === cat.slug ? 'text-white/80' : 'text-[#64748B]'}`}>
                {cat.product_count ?? 0}
              </span>
            </Link>
          ))}
        </div>
      </div>

      <form onSubmit={applyPrice} className="pt-5 border-t border-[#E2E8F0]">
        <h3 className="text-xs font-semibold text-[#64748B] mb-3">Price Range (IDR)</h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={localMin}
            onChange={(e) => setLocalMin(e.target.value)}
            placeholder="Min"
            className="h-9 px-2.5 rounded-lg border border-[#E2E8F0] text-sm tabular-nums focus:outline-none focus:border-[#172B4D]"
          />
          <input
            type="number"
            min={0}
            value={localMax}
            onChange={(e) => setLocalMax(e.target.value)}
            placeholder="Max"
            className="h-9 px-2.5 rounded-lg border border-[#E2E8F0] text-sm tabular-nums focus:outline-none focus:border-[#172B4D]"
          />
        </div>
        <button
          type="submit"
          className="mt-2.5 w-full h-9 rounded-lg bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#243F6B] transition-colors"
        >
          Apply Price
        </button>
      </form>

      <div className="pt-5 border-t border-[#E2E8F0]">
        <label className="flex items-center gap-2.5 text-sm text-[#172B4D] cursor-pointer">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateParam({ inStock: e.target.checked ? 'true' : null })}
            className="w-4 h-4 accent-[#172B4D] rounded"
          />
          <span>In stock only</span>
        </label>
      </div>

      {(search || minPrice || maxPrice || inStock || featured || flashSale) && (
        <button
          type="button"
          onClick={clearFilters}
          className="w-full py-2 text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg transition-colors"
        >
          Clear Active Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#64748B] flex items-center gap-2 mb-4">
        <Link to="/" className="hover:text-[#172B4D]">Home</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-[#172B4D]">Catalog</Link>
        {activeCategoryObj && (
          <>
            <span>/</span>
            <span className="text-[#172B4D] font-medium">{activeCategoryObj.name}</span>
          </>
        )}
      </nav>

      {/* Header & Sort Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#172B4D]">{pageTitle}</h1>
          <p className="text-sm text-[#64748B] mt-1 tabular-nums">
            {total} {total === 1 ? 'product' : 'products'} found
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden h-10 px-3.5 rounded-lg bg-white border border-[#E2E8F0] text-sm font-medium text-[#172B4D] flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => updateParam({ sort: e.target.value })}
            className="h-10 px-3.5 rounded-lg bg-white border border-[#E2E8F0] text-sm text-[#172B4D] focus:outline-none focus:border-[#172B4D]"
          >
            <option value="newest">Sort: Newest</option>
            <option value="best_selling">Sort: Best Selling</option>
            <option value="price_asc">Sort: Price Low to High</option>
            <option value="price_desc">Sort: Price High to Low</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 bg-white rounded-xl border border-[#E2E8F0] p-5 sticky top-24">
          {filterPanel}
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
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
          ) : products.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#E2E8F0] py-16 px-6 text-center">
              <PackageOpen className="w-10 h-10 text-[#94A3B8] mx-auto" />
              <h2 className="mt-4 text-lg font-bold text-[#172B4D]">No products match your filters</h2>
              <p className="mt-1 text-sm text-[#64748B]">Try adjusting your search keywords or clearing active price filters.</p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 px-5 py-2.5 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00] transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => updateParam({ page: String(page - 1) })}
                    className="h-9 px-3 rounded-lg bg-white border border-[#E2E8F0] text-sm font-medium text-[#172B4D] flex items-center gap-1 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Prev</span>
                  </button>
                  <span className="px-3 text-sm text-[#64748B] tabular-nums">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => updateParam({ page: String(page + 1) })}
                    className="h-9 px-3 rounded-lg bg-white border border-[#E2E8F0] text-sm font-medium text-[#172B4D] flex items-center gap-1 disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0F1D36]/50" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative ml-auto w-80 max-w-[88vw] bg-white h-full p-5 overflow-y-auto shadow-xl animate-enter">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#E2E8F0]">
              <h2 className="font-bold text-[#172B4D]">Filter Products</h2>
              <button type="button" onClick={() => setMobileFilterOpen(false)} aria-label="Close filters">
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
};
