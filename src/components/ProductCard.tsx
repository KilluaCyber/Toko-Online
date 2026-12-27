import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star, Check } from 'lucide-react';
import type { Product } from '../types';
import { formatIDR, getDiscountPercent, getEffectivePrice } from '../utils/format';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart, toggleWishlistItem, isWishlisted } = useStore();
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const wishlisted = isWishlisted(product.id);
  const price = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const outOfStock = product.stock < 1;

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock || adding) return;
    setAdding(true);
    const ok = await addToCart(product, 1);
    setAdding(false);
    if (ok) {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1200);
    }
  };

  const handleWish = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWishlistItem(product);
  };

  return (
    <article className="group bg-white rounded-xl border border-[#E2E8F0] overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Link to={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-[#F5F7FA]">
        <ProductVisual
          src={product.primary_image}
          alt={product.name}
          categorySlug={product.category_slug}
          sku={product.sku}
          className="w-full h-full"
          imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <button
          type="button"
          onClick={handleWish}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center bg-white/95 border border-[#E2E8F0] transition-colors ${
            wishlisted ? 'text-[#DC2626]' : 'text-[#64748B] hover:text-[#172B4D]'
          }`}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-[#DC2626]' : ''}`} />
        </button>
        {discountPct > 0 && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-[#FF6B00] text-white tabular-nums">
            -{discountPct}%
          </span>
        )}
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] mb-1">
          <span className="truncate">{product.category_name || 'Essential'}</span>
          <span className="flex items-center gap-1 shrink-0 tabular-nums">
            <Star className="w-3 h-3 fill-[#FF6B00] text-[#FF6B00]" />
            <span>{product.rating_avg > 0 ? product.rating_avg.toFixed(1) : 'New'}</span>
          </span>
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="text-[15px] font-semibold text-[#172B4D] leading-snug line-clamp-2 hover:text-[#FF6B00] transition-colors min-h-[2.6rem]"
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-3 flex items-end justify-between gap-2">
          <div>
            <p className="text-[15px] font-bold text-[#172B4D] tabular-nums">{formatIDR(price)}</p>
            {discountPct > 0 ? (
              <p className="text-xs text-[#64748B] line-through tabular-nums">{formatIDR(product.regular_price)}</p>
            ) : (
              <p className="text-xs text-[#64748B] tabular-nums">
                {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={outOfStock || adding}
            onClick={handleAdd}
            aria-label={`Add ${product.name} to cart`}
            className={`shrink-0 h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              outOfStock
                ? 'bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
                : justAdded
                ? 'bg-[#16A34A] text-white'
                : 'bg-[#172B4D] text-white hover:bg-[#FF6B00]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{outOfStock ? 'Sold' : 'Add'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
