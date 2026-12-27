import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from '../../components/ProductCard';

export const WishlistPage: React.FC = () => {
  const { wishlistItems } = useStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="pb-5 border-b border-[#E2E8F0]">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#172B4D]">My Wishlist</h1>
        <p className="text-sm text-[#64748B] mt-1 tabular-nums">{wishlistItems.length} saved item(s)</p>
      </div>

      {wishlistItems.length === 0 ? (
        <div className="py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white border border-[#E2E8F0] flex items-center justify-center mx-auto">
            <Heart className="w-7 h-7 text-[#94A3B8]" />
          </div>
          <h2 className="mt-5 text-xl font-bold text-[#172B4D]">Your Wishlist Is Empty</h2>
          <p className="mt-2 text-sm text-[#64748B]">Save your favorite picks to easily find and purchase them later.</p>
          <Link to="/products" className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00] transition-colors">
            <span>Explore Products</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {wishlistItems.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
