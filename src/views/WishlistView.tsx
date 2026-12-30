import React, { useEffect, useState } from 'react';
import { Heart, ArrowRight } from 'lucide-react';
import { Product } from '../types/index.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { useWishlist } from '../utils/wishlist.ts';

interface WishlistViewProps {
  onNavigate: (view: string, param?: string) => void;
  onBuyNow: () => void;
}

export const WishlistView: React.FC<WishlistViewProps> = ({ onNavigate, onBuyNow }) => {
  const slugs = useWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (slugs.length === 0) {
      setProducts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all(
      slugs.map((slug) =>
        fetch(`/api/products/${slug}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      )
    ).then((items) => {
      if (!cancelled) setProducts(items.filter(Boolean) as Product[]);
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [slugs]);

  return (
    <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-8 sm:space-y-10">
      <div className="space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#87977D]">Saved for later</p>
        <h1 className="text-2xl sm:text-3xl font-black text-[#20231F] tracking-tight">Your Wishlist</h1>
        <p className="text-sm text-[#6B7069] font-medium">
          {slugs.length === 0
            ? 'Save the pieces you love and find them here on any device you use to browse.'
            : `${slugs.length} saved ${slugs.length === 1 ? 'piece' : 'pieces'} · tap the heart on any card to remove it`}
        </p>
      </div>

      {loading && slugs.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="aspect-[3/4] animate-pulse rounded-xl bg-[#F0F2EC] border border-[#E7E9E3]" />
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={(slug) => onNavigate('product', slug)}
              onBuyNow={onBuyNow}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E7E9E3] bg-white px-6 py-16 text-center space-y-5">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#F0F3ED]" aria-hidden="true">
            <Heart className="h-7 w-7 text-[#87977D]" strokeWidth={1.6} />
          </span>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#20231F]">Nothing saved yet</h2>
            <p className="text-sm text-[#6B7069] font-medium">Tap the heart on any piece you love to keep it here.</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="inline-flex items-center gap-2 rounded-full bg-[#20231F] px-6 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#3A3E37] cursor-pointer"
          >
            Explore the collection <ArrowRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
};
