import React, { useState, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { Heart } from 'lucide-react';
import { Product, formatZAR } from '../types/index.ts';
import { useCart } from '../context/CartContext.tsx';
import { isWishlisted, toggleWishlist } from '../utils/wishlist.ts';

interface ProductCardProps {
  product: Product;
  onSelect: (slug: string) => void;
  onBuyNow: () => void;
}

function inferAudience(product: any): 'women' | 'men' | 'unisex' | '' {
  // Prefer evidence in the actual product name, image filename, and product metadata.
  // Do not trust a generic stored "women" value when it conflicts with those signals.
  const images = [
    product.primary_image, product.image_url, product.imageUrl,
    ...(Array.isArray(product.images) ? product.images : []),
    ...(Array.isArray(product.variants) ? product.variants.map((v: any) => v.image_url) : []),
  ].filter(Boolean).join(' ');
  const evidence = [
    product.title, product.name, product.subtitle, product.category_name,
    product.category, product.category_slug, product.audience,
    ...(Array.isArray(product.tags) ? product.tags : []),
    images,
  ].filter(Boolean).join(' ').toLowerCase().replace(/[_-]+/g, ' ');
  if (/\b(unisex|all gender|gender neutral)\b/.test(evidence)) return 'unisex';

  // Strong men's signals in product labels or image filenames take precedence.
  if (/\b(men|mens|men's|man|male|menswear|male clothing)\b/.test(evidence)) return 'men';
  if (/fashion men|menswear|\bmen\b/.test(images.toLowerCase())) return 'men';

  // Only mark women when the name/image/category gives a positive signal.
  if (/\b(women|womens|women's|woman|female|womenswear)\b/.test(evidence)) return 'women';
  if (/fashion women|womenswear|\bwomen\b/.test(images.toLowerCase())) return 'women';

  // Ambiguous items remain unlabelled instead of being incorrectly marked WOMEN.
  return '';
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect, onBuyNow }) => {
  const { addItem } = useCart();
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [selectionAction, setSelectionAction] = useState<'cart' | 'buy'>('cart');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [selectedVariants, setSelectedVariants] = useState<Array<{ variant: NonNullable<Product['variants']>[number]; quantity: number }>>([]);
  const [justAdded, setJustAdded] = useState(false);
  const [isWished, setIsWished] = useState(() => isWishlisted(product.slug));

  // Keep the heart in sync when the wishlist changes elsewhere in the app.
  useEffect(() => {
    const sync = () => setIsWished(isWishlisted(product.slug));
    window.addEventListener('aveart:wishlist-changed', sync);
    return () => window.removeEventListener('aveart:wishlist-changed', sync);
  }, [product.slug]);

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsWished(toggleWishlist(product.slug));
  };

  const primaryVariant = product.variants?.find((variant) => variant.is_primary === true || Number(variant.is_primary) === 1)
    || product.variants?.[0];
  const displayImage = product.primary_image || product.images?.[0] || primaryVariant?.images?.[0] || primaryVariant?.image_url || '';
  const inferredAudience = inferAudience(product);
  const audienceTag = inferredAudience ? inferredAudience.toUpperCase() : '';
  const inStockVariants = (product.variants || []).filter((v) => Number(v.stock_quantity) > 0);
  const hasVariantAttributes = inStockVariants.some((v) => Boolean(v.size || v.color));
  const totalStock = product.total_stock !== undefined
    ? Number(product.total_stock)
    : inStockVariants.reduce((sum, v) => sum + Number(v.stock_quantity || 0), 0);
  const isOutOfStock = totalStock <= 0;
  const isLowStock = totalStock > 0 && totalStock <= 3;
  const cardPrice = primaryVariant
    ? Number(primaryVariant.sale_price ?? primaryVariant.price ?? (product.base_price + Number(primaryVariant.price_offset || 0)))
    : product.base_price;
  const hasDiscount = Boolean(product.original_price && product.original_price > cardPrice);
  const discountPercent = hasDiscount
    ? Math.round(((Number(product.original_price) - cardPrice) / Number(product.original_price)) * 100)
    : 0;

  const allVariants = product.variants || [];
  // Keep every configured size visible so sold-out sizes can be shown as unavailable.
  const sizes = Array.from(new Set(allVariants.map((v) => v.size).filter(Boolean))) as string[];
  const colors = Array.from(new Set(inStockVariants.map((v) => v.color).filter(Boolean))) as string[];
  // A colour is displayed only when an in-stock variant has its own photo.
  const photographedColors = colors.filter((color) => {
    const colorRecord = product.colors?.find((entry) => entry.name === color);
    const photoVariant = inStockVariants.find((variant) => variant.color === color && (variant.images?.[0] || variant.image_url));
    return Boolean(colorRecord?.images?.[0] || photoVariant?.images?.[0] || photoVariant?.image_url);
  });
  const filteredSizes = sizes.filter((size) => !selectedColor || allVariants.some((v) => v.size === size && v.color === selectedColor));
  // Keep all photographed colours available so customers can stage different colour/size combinations in one order.
  const filteredColors = photographedColors;
  const isSizeAvailable = (size: string) => inStockVariants.some((variant) =>
    variant.size === size && (!selectedColor || variant.color === selectedColor)
  );
  const selectedVariant = inStockVariants.find((v) =>
    (!sizes.length || v.size === selectedSize) && (!colors.length || v.color === selectedColor)
  );
  const defaultVariant = {
    id: product.id, product_id: product.id, sku: product.id, name: 'Default',
    size: '', color: '', price_offset: 0, stock_quantity: totalStock,
    low_stock_threshold: 3, image_url: product.primary_image || product.images?.[0] || '', created_at: '',
  } as NonNullable<Product['variants']>[number];
  const chosenVariant = hasVariantAttributes ? selectedVariant : defaultVariant;
  const maxQuantity = Number(chosenVariant?.stock_quantity || 0);

  const openSelector = (e: React.MouseEvent, action: 'cart' | 'buy') => {
    e.stopPropagation();
    const firstPhotographedColor = photographedColors[0];
    const first = inStockVariants.find((variant) => firstPhotographedColor ? variant.color === firstPhotographedColor : true) || inStockVariants[0];
    setSelectedSize(first?.size || '');
    setSelectedColor(first?.color || '');
    setQuantity(1);
    setSelectedVariants([]);
    setSelectionAction(action);
    setSelectorOpen(true);
  };

  const stageCurrentVariant = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!chosenVariant || quantity < 1 || quantity > maxQuantity) return;
    setSelectedVariants((current) => {
      // Identify a purchasable combination by variant ID plus its attributes,
      // so the same colour can be added in multiple different sizes.
      const combinationKey = (variant: NonNullable<Product['variants']>[number]) =>
        [variant.id, variant.color || '', variant.size || ''].join('::');
      const chosenKey = combinationKey(chosenVariant);
      const existing = current.find((item) => combinationKey(item.variant) === chosenKey);
      if (existing) {
        return current.map((item) => combinationKey(item.variant) === chosenKey
          ? { ...item, quantity: Math.min(Number(chosenVariant.stock_quantity || 0), item.quantity + quantity) }
          : item);
      }
      return [...current, { variant: chosenVariant, quantity }];
    });
    setQuantity(1);
  };

  const confirmAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedVariants.length === 0) return;
    const validLines = selectedVariants.filter((item) =>
      item.quantity > 0 && item.quantity <= Number(item.variant.stock_quantity || 0)
    );
    if (validLines.length !== selectedVariants.length) return;
    flushSync(() => {
      validLines.forEach(({ variant, quantity: lineQuantity }) => addItem(variant.id, lineQuantity, {
        productTitle: product.title,
        variantName: variant.name || [variant.size, variant.color].filter(Boolean).join(' / ') || 'Default',
        size: variant.size || '',
        color: variant.color || '',
        productSlug: product.slug,
        unitPrice: Number(variant.sale_price ?? variant.price ?? (product.base_price + Number(variant.price_offset || 0))),
        imageUrl: variant.images?.[0] || variant.image_url || product.primary_image || product.images?.[0] || '',
        stockAvailable: Number(variant.stock_quantity || 0),
      }, { openDrawer: false }));
    });
    setSelectorOpen(false);
    if (selectionAction === 'cart') {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1800);
    }
    if (selectionAction === 'buy') onBuyNow();
  };

  return (
    <article
      onClick={() => onSelect(product.slug)}
      className="aveart-reference-product-card group flex flex-col font-sans bg-white border border-slate-200 rounded-lg sm:rounded-xl overflow-hidden cursor-pointer shadow-sm hover:shadow-lg hover:border-[#b7c5ad] transition-all duration-200"
    >
      <div className="relative aspect-square sm:aspect-[3/4] bg-[#f5f6f2] overflow-hidden">
        {displayImage ? (
          <img src={displayImage} alt={product.title} referrerPolicy="no-referrer" className="w-full h-full object-cover object-center scale-[1.08] group-hover:scale-[1.12] transition-transform duration-300 ease-out" loading="lazy" decoding="async" />
        ) : (
          <div className="w-full h-full flex items-center justify-center px-4 text-center text-xs text-slate-400">Product image unavailable</div>
        )}
        {audienceTag && <span className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 z-[1] bg-white/95 text-slate-900 border border-slate-200 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-extrabold tracking-[0.14em] shadow-sm">{audienceTag}</span>}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={isWished ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          aria-pressed={isWished}
          title={isWished ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute top-2 right-2 sm:top-3 sm:right-3 z-[2] grid h-9 w-9 place-items-center rounded-full bg-white/95 border border-slate-200 text-slate-700 shadow-sm transition-transform hover:scale-105 cursor-pointer"
        >
          <Heart className={`h-[17px] w-[17px] ${isWished ? 'fill-[#C94F4F] text-[#C94F4F]' : ''}`} strokeWidth={1.8} />
        </button>
        {isOutOfStock ? (
          <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-slate-800 text-white text-[9px] sm:text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md shadow-sm">Sold Out</div>
        ) : hasDiscount ? (
          <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-rose-500 text-white text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full shadow-sm">
            {discountPercent > 0 ? `Sale · −${discountPercent}%` : 'Sale'}
          </div>
        ) : isLowStock ? (
          <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-amber-500 text-white text-[9px] sm:text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full shadow-sm">Only {totalStock} left</div>
        ) : null}
      </div>

      <div className="p-2 sm:p-4 flex flex-col flex-1 justify-between gap-1 sm:gap-2.5">
        <div>
          <h3 className="text-[13px] sm:text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors mt-0.5 sm:mt-1 leading-snug line-clamp-2 sm:line-clamp-1">{product.title}</h3>
          <p className="hidden sm:block text-xs text-slate-500 line-clamp-1 mt-0.5 font-medium">{product.subtitle || product.material}</p>
          {product.colors && product.colors.length > 0 && (
            <div className="flex items-center gap-1.5 mt-1.5 sm:gap-2 sm:mt-2.5" aria-label="Available colour variants">
              {product.colors.map((c) => {
                const variant = product.variants?.find((v) => Number(v.stock_quantity) > 0 && v.color === c.name && (v.images?.[0] || v.image_url));
                const variantPhoto = c.images?.[0] || variant?.images?.[0] || variant?.image_url;
                return variantPhoto ? (
                  <span key={c.name} title={c.name} className="!w-6 !h-6 sm:!w-7 sm:!h-7 !min-w-0 !min-h-0 rounded-full border border-slate-300 shadow-xs overflow-hidden inline-block shrink-0 bg-white" style={{ width: 28, height: 28, aspectRatio: '1 / 1', borderRadius: '50%', clipPath: 'circle(50%)' }}>
                    <img src={variantPhoto} alt={c.name} className="block w-full h-full object-cover object-center scale-[3.6]" style={{ width: '100%', height: '100%', objectPosition: 'center center', borderRadius: '50%', clipPath: 'circle(50%)' }} />
                  </span>
                ) : null;
              })}
            </div>
          )}
        </div>
        <div className="pt-1.5 sm:pt-3 border-t border-slate-100 flex items-center justify-between gap-1">
          <div className="flex items-baseline gap-1.5">
            {hasDiscount && <span className="font-sans tabular-nums text-[10px] sm:text-xs text-slate-400 line-through">{formatZAR(product.original_price!)}</span>}
            <span className={'font-sans tabular-nums text-[13px] sm:text-base font-extrabold ' + (hasDiscount ? 'text-[#65775D]' : 'text-slate-900')}>{formatZAR(cardPrice)}</span>
            {hasDiscount && discountPercent > 0 && <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wide text-white bg-[#65775D] rounded-full px-1.5 py-0.5 leading-none">−{discountPercent}%</span>}
          </div>
          <span className="text-[10px] sm:text-xs font-bold text-rose-600 group-hover:text-[#52664A] flex items-center gap-1">View <span aria-hidden="true">→</span></span>
        </div>

        {!isOutOfStock && (
          <div className="grid grid-cols-2 gap-1 sm:gap-2 pt-0.5 sm:pt-1">
            <button type="button" onClick={(e) => openSelector(e, 'cart')} className={`min-h-8 sm:min-h-10 px-1 sm:px-2 py-1 sm:py-2 border text-[8px] sm:text-xs font-extrabold uppercase tracking-normal sm:tracking-wide rounded-md sm:rounded-lg transition-colors cursor-pointer ${justAdded ? 'border-[#65775D] bg-[#65775D] text-white' : 'border-[#87977D] text-[#52664A] hover:bg-[#f0f3ed]'}`}>{justAdded ? 'Added ✓' : 'Add to Cart'}</button>
            <button type="button" onClick={(e) => openSelector(e, 'buy')} className="min-h-9 sm:min-h-10 px-1 sm:px-2 py-1.5 sm:py-2 bg-[#87977D] hover:bg-[#65775D] text-white text-[9px] sm:text-xs font-extrabold uppercase tracking-wide rounded-lg transition-colors cursor-pointer">Buy Now</button>
          </div>
        )}

        {selectorOpen && !isOutOfStock && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={(e) => { e.stopPropagation(); setSelectorOpen(false); }}>
            <section role="dialog" aria-modal="true" aria-label={'Choose options for ' + product.title} onClick={(e) => e.stopPropagation()} className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div><h3 className="text-lg font-bold text-slate-900">{product.title}</h3><p className="text-sm text-slate-500">Choose options and quantity</p></div>
                <button type="button" onClick={() => setSelectorOpen(false)} aria-label="Close selector" className="rounded-full px-3 py-1 text-slate-500 hover:bg-slate-100">✕</button>
              </div>

              {hasVariantAttributes ? (
                <>
                  {colors.length > 0 && <div>
                    <p className="mb-2 text-sm font-bold text-slate-800">Colour</p>
                    <div className="flex flex-wrap items-center gap-3">{filteredColors.map((color) => {
                      const colorRecord = product.colors?.find((entry) => entry.name === color);
                      const matchingVariant = inStockVariants.find((variant) => variant.color === color && (variant.images?.[0] || variant.image_url));
                      const variantPhoto = colorRecord?.images?.[0] || matchingVariant?.images?.[0] || matchingVariant?.image_url;
                      const isSelected = selectedColor === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          aria-label={color}
                          title={color}
                          aria-pressed={isSelected}
                          onClick={() => {
                            setSelectedColor(color);
                            const validSizesForColor = inStockVariants.filter((variant) => variant.color === color).map((variant) => variant.size).filter(Boolean);
                            if (selectedSize && !validSizesForColor.includes(selectedSize) && validSizesForColor.length) setSelectedSize(validSizesForColor[0]);
                            setQuantity(1);
                          }}
                          className="relative !w-11 !h-11 !min-w-0 !min-h-0 !p-0 !rounded-full shrink-0 overflow-visible border-0 bg-transparent shadow-none transition-transform hover:scale-105 appearance-none"
                          style={{ width: 44, height: 44, aspectRatio: '1 / 1', borderRadius: '50%' }}
                        >
                          <span className="absolute inset-0 block overflow-hidden rounded-full" style={{ borderRadius: '50%', clipPath: 'circle(50%)' }}>
                            {variantPhoto ? (
                              <img src={variantPhoto} alt="" className="block h-full w-full object-cover object-center scale-[3.6]" style={{ width: '100%', height: '100%', objectPosition: 'center center', borderRadius: '50%', clipPath: 'circle(50%)' }} />
                            ) : (
                              <span className="block h-full w-full rounded-full bg-slate-200" />
                            )}
                          </span>
                          {isSelected && (
                            <span className="absolute -right-1 -top-1 z-10 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-black text-[10px] font-bold leading-none text-white" aria-hidden="true">✓</span>
                          )}
                        </button>
                      );
                    })}</div>
                  </div>}
                  {sizes.length > 0 && <div>
                    <p className="mb-2 text-sm font-bold text-slate-800">Size</p>
                    <div className="flex flex-wrap gap-2">{filteredSizes.map((size) => {
                      const available = isSizeAvailable(size);
                      const isSelected = selectedSize === size && available;
                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={!available}
                          aria-disabled={!available}
                          aria-pressed={isSelected}
                          onClick={() => { if (!available) return; setSelectedSize(size); setQuantity(1); }}
                          className={'!min-w-[44px] !rounded-lg !border !px-3 !py-2 !text-sm transition-colors ' + (
                            !available
                              ? 'cursor-not-allowed !border-dashed !border-slate-400 !bg-white !text-slate-400 opacity-70'
                              : isSelected
                                ? '!border-slate-500 !bg-slate-100 !font-bold !text-slate-900'
                                : '!border-slate-300 !bg-white !text-slate-900 hover:!border-slate-500 hover:!bg-slate-50'
                          )}
                          style={{
                            backgroundColor: !available || !isSelected ? '#ffffff' : '#f1f5f9',
                            color: !available ? '#94a3b8' : '#0f172a',
                            borderColor: !available ? '#94a3b8' : isSelected ? '#64748b' : '#cbd5e1',
                            borderStyle: available ? 'solid' : 'dashed',
                            borderWidth: '1px',
                            boxShadow: 'none',
                          }}
                        >{size}</button>
                      );
                    })}</div>
                  </div>}
                  {!selectedVariant && <p className="text-sm text-amber-700">Choose a valid in-stock size and colour combination.</p>}
                  {selectedVariant && <p className="text-xs text-slate-500">Stock for this combination: {selectedVariant.stock_quantity}</p>}
                  {selectedVariant && <p className="text-sm font-bold text-slate-900">Price: {formatZAR(Number(selectedVariant.sale_price ?? selectedVariant.price ?? (product.base_price + Number(selectedVariant.price_offset || 0))))}</p>}
                </>
              ) : <p className="text-sm text-slate-600">No variants for this product. Select the quantity you want.</p>}

              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <div><p className="text-sm font-bold text-slate-800">Quantity for this variant</p><p className="text-xs text-slate-500">{chosenVariant ? 'Maximum: ' + maxQuantity : 'Select an available combination'}</p></div>
                <div className="flex items-center gap-3">
                  <button type="button" disabled={!chosenVariant || quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="h-9 w-9 rounded-lg border border-slate-300 text-lg disabled:opacity-30">−</button>
                  <span className="min-w-6 text-center font-bold tabular-nums">{quantity}</span>
                  <button type="button" disabled={!chosenVariant || quantity >= maxQuantity} onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))} className="h-9 w-9 rounded-lg border border-slate-300 text-lg disabled:opacity-30">+</button>
                </div>
              </div>
              <button type="button" disabled={!chosenVariant || quantity < 1 || quantity > maxQuantity} onClick={stageCurrentVariant} className="w-full rounded-xl border-2 border-black bg-white py-2.5 text-sm font-bold text-black hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Add this variant</button>
              {selectedVariants.length > 0 && (
                <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                  <p className="text-sm font-bold text-slate-900">Selected variants ({selectedVariants.length})</p>
                  {selectedVariants.map(({ variant, quantity: lineQuantity }) => (
                    <div key={variant.id} className="flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">{[variant.color, variant.size].filter(Boolean).join(' / ') || variant.name || 'Default'}</p>
                        <p className="text-xs text-slate-500">{formatZAR(Number(variant.sale_price ?? variant.price ?? (product.base_price + Number(variant.price_offset || 0))))} · Qty {lineQuantity}</p>
                      </div>
                      <button type="button" aria-label="Remove selected variant" onClick={() => setSelectedVariants((current) => current.filter((item) => item.variant.id !== variant.id))} className="rounded-md px-2 py-1 font-bold text-slate-500 hover:bg-white hover:text-black">Remove</button>
                    </div>
                  ))}
                </div>
              )}
              <button type="button" disabled={selectedVariants.length === 0} onClick={confirmAdd} className="w-full rounded-xl bg-black py-3 text-sm font-extrabold uppercase tracking-wide text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40">{selectionAction === 'buy' ? 'Continue to Checkout' : `Add ${selectedVariants.reduce((sum, item) => sum + item.quantity, 0)} items to Cart`}</button>
            </section>
          </div>
        )}
      </div>
    </article>
  );
};
