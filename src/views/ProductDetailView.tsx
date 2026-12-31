import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  Truck,
  Check,
  AlertCircle,
  ShoppingBag,
  Zap,
  PackageCheck,
  Heart,
  Share2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Product, ProductVariant, formatZAR } from '../types/index.ts';
import { useCart } from '../context/CartContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { trackStoreActivity } from '../utils/storeActivity.ts';

interface ProductDetailViewProps {
  slug: string;
  onBack: () => void;
  onSelectProduct: (slug: string) => void;
  onNavigateToCategory: (categorySlug: string) => void;
  onBuyNow: () => void;
}

const RECENTLY_VIEWED_KEY = 'aveart_recently_viewed_slugs';

function inferAudience(product: any): 'women' | 'men' | 'unisex' | '' {
  const images = [
    product.primary_image, product.image_url, product.imageUrl,
    ...(Array.isArray(product.images) ? product.images : []),
    ...(Array.isArray(product.variants) ? product.variants.map((v: any) => v.image_url) : []),
  ].filter(Boolean).join(' ').toLowerCase().replace(/[_-]+/g, ' ');
  const metadata = [
    product.title, product.name, product.subtitle, product.category_name,
    product.category, product.category_slug, product.audience,
    ...(Array.isArray(product.tags) ? product.tags : []),
  ].filter(Boolean).join(' ').toLowerCase().replace(/[_-]+/g, ' ');
  const evidence = metadata + ' ' + images;
  if (/\b(unisex|all gender|gender neutral)\b/.test(evidence)) return 'unisex';
  if (/\b(men|mens|men's|man|male|menswear)\b/.test(evidence)) return 'men';
  if (/\b(women|womens|women's|woman|female|womenswear)\b/.test(evidence)) return 'women';
  return '';
}


export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  slug,
  onBack,
  onSelectProduct,
  onNavigateToCategory,
  onBuyNow,
}) => {
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [sizeInfoExpanded, setSizeInfoExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  // Recommendations state
  const [recommendationType, setRecommendationType] = useState<'also_like' | 'similar' | 'complete_look' | 'recent'>('also_like');
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);

  const { addItem } = useCart();

  // 1. Fetch Product Details
  useEffect(() => {
    setLoading(true);
    fetch(`/api/products/${slug}`)
      .then((res) => {
        if (!res.ok) throw new Error('Product not found in fashion catalog.');
        return res.json();
      })
      .then((data) => {
        setProduct(data);
        if (data.variants && data.variants.length > 0) {
          const primary = data.variants.find((variant: ProductVariant) => variant.is_primary === true || Number(variant.is_primary) === 1);
          const first = (primary && primary.stock_quantity > 0 ? primary : null)
            || data.variants.find((variant: ProductVariant) => variant.stock_quantity > 0)
            || primary
            || data.variants[0];
          setSelectedVariant(first);
          setSelectedSize(first.size || (data.sizes && data.sizes[0]) || '');
          setSelectedColor(first.color || (data.colors && data.colors[0]?.name) || '');
        } else if (Number(data.total_stock ?? 0) > 0) {
          // Accessories and other one-size products may be stocked directly on
          // the product record without separate variant rows. The cart API and
          // order Worker both resolve the product ID as their default variant ID.
          setSelectedVariant({
            id: String(data.id),
            product_id: String(data.id),
            sku: String(data.sku || data.id),
            name: 'Default',
            size: '',
            color: '',
            price_offset: 0,
            stock_quantity: Number(data.total_stock),
            low_stock_threshold: 3,
            image_url: data.primary_image || data.images?.[0] || '',
            created_at: data.created_at || new Date(0).toISOString(),
          });
          setSelectedSize('');
          setSelectedColor('');
        } else {
          setSelectedVariant(null);
          setSelectedSize('');
          setSelectedColor('');
        }

        // Add to Recently Viewed in localStorage
        try {
          const stored = localStorage.getItem(RECENTLY_VIEWED_KEY);
          const slugs: string[] = stored ? JSON.parse(stored) : [];
          const updated = [slug, ...slugs.filter((s) => s !== slug)].slice(0, 8);
          localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated));
        } catch {
          // ignore
        }
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  // 2. Fetch Recommendations based on current product and active recommendation type
  useEffect(() => {
    if (!product) return;

    if (recommendationType === 'recent') {
      // Load recently viewed
      try {
        const stored = localStorage.getItem(RECENTLY_VIEWED_KEY);
        const slugs: string[] = stored ? JSON.parse(stored) : [];
        const otherSlugs = slugs.filter((s) => s !== slug);
        if (otherSlugs.length > 0) {
          Promise.all(
            otherSlugs.slice(0, 4).map((s) =>
              fetch(`/api/products/${s}`).then((r) => (r.ok ? r.json() : null))
            )
          ).then((items) => {
            setRecentProducts(items.filter(Boolean));
          });
        } else {
          setRecentProducts([]);
        }
      } catch {
        setRecentProducts([]);
      }
      return;
    }

    setRecommendationsLoading(true);
    fetch(`/api/products/${slug}/recommendations?type=${recommendationType}`)
      .then((res) => res.json())
      .then((data) => {
        setRecommendations(Array.isArray(data) ? data : []);
      })
      .catch((err) => console.error('Failed to fetch recommendations:', err))
      .finally(() => setRecommendationsLoading(false));
  }, [slug, product, recommendationType]);

  // Update selected variant when size or color changes
  const handleSizeSelect = (sz: string) => {
    setSelectedSize(sz);
    if (!product?.variants) return;
    const matchingColour = product.variants.find((v) => v.size === sz && (!selectedColor || v.color === selectedColor) && v.stock_quantity > 0);
    const fallback = matchingColour || product.variants.find((v) => v.size === sz && (!selectedColor || v.color === selectedColor) && v.stock_quantity > 0) || product.variants.find((v) => v.size === sz);
    if (fallback) {
      setSelectedVariant(fallback);
      if (fallback.color) setSelectedColor(fallback.color);
      setActiveImageIndex(0);
    }
  };

  const handleColorSelect = (colName: string) => {
    setSelectedColor(colName);
    setActiveImageIndex(0);
    if (!product?.variants) return;
    const matchingSize = product.variants.find((v) => v.color === colName && (!selectedSize || v.size === selectedSize) && v.stock_quantity > 0);
    const fallback = matchingSize || product.variants.find((v) => v.color === colName && v.stock_quantity > 0) || product.variants.find((v) => v.color === colName);
    if (fallback) {
      setSelectedVariant(fallback);
      if (fallback.size) setSelectedSize(fallback.size);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-16 animate-pulse space-y-8">
        <div className="h-4 w-32 bg-slate-200 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 aspect-[3/4] bg-slate-200 rounded-xl" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-8 w-3/4 bg-slate-200 rounded" />
            <div className="h-4 w-1/2 bg-slate-200 rounded" />
            <div className="h-12 w-full bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-20 text-center space-y-4">
        <p className="text-2xl font-bold text-slate-900">Product Not Found</p>
        <p className="text-xs text-slate-500">The selected piece may have sold out or been updated.</p>
        <button
          onClick={onBack}
          className="px-6 py-3 bg-emerald-600 text-white text-xs font-bold uppercase rounded-xl hover:bg-emerald-700 transition-colors shadow-sm cursor-pointer"
        >
          Return to Fashion Collection
        </button>
      </div>
    );
  }

  const regularVariantPrice = Number(selectedVariant?.price ?? (product.base_price + (selectedVariant?.price_offset || 0)));
  const currentPrice = Number(selectedVariant?.sale_price && selectedVariant.sale_price > 0 ? selectedVariant.sale_price : regularVariantPrice);
  const compareAtPrice = selectedVariant?.sale_price && selectedVariant.sale_price > 0
    ? regularVariantPrice
    : Number(product.original_price || 0);
  const hasDiscount = compareAtPrice > currentPrice;
  const isOutOfStock = !selectedVariant || selectedVariant.stock_quantity <= 0;
  const isLowStock = selectedVariant && selectedVariant.stock_quantity > 0 && selectedVariant.stock_quantity <= selectedVariant.low_stock_threshold;
  const inferredAudience = inferAudience(product);
  const audienceTag = inferredAudience ? inferredAudience.toUpperCase() : '';

  // The gallery must contain only images attached to this product.
  // Never add a site-wide fallback photo, because it may belong to another product.
  const selectedColorGallery = product.colors?.find((color) => color.name === selectedColor)?.images || [];
  const selectedVariantGallery = selectedVariant?.images || [];
  const variantGallery = Array.from(new Set([
    ...selectedColorGallery,
    ...selectedVariantGallery,
    selectedVariant?.image_url,
  ].filter((image): image is string => Boolean(image))));
  const generalGallery = Array.from(new Set([
    ...(Array.isArray((product as Product & { images?: string[] }).images)
      ? (product as Product & { images?: string[] }).images!.filter(Boolean)
      : []),
    product.primary_image,
  ].filter((image): image is string => Boolean(image))));
  const galleryImages = variantGallery.length > 0 ? variantGallery : generalGallery;
  const safeImageIndex = Math.min(activeImageIndex, Math.max(0, galleryImages.length - 1));
  const activeGalleryImage = galleryImages[safeImageIndex] || product.primary_image || '';

  const handleAddToCart = () => {
    if (!selectedVariant || isOutOfStock) return;
    trackStoreActivity('add_to_cart', {
      currentView: 'product',
      productId: String(product.id),
      productName: product.title,
      variantId: String(selectedVariant.id),
      variantName: selectedVariant.name || [selectedSize, selectedColor].filter(Boolean).join(' / '),
      size: selectedSize || selectedVariant.size || '',
      color: selectedColor || selectedVariant.color || '',
      quantity,
      value: Number((currentPrice * quantity).toFixed(2)),
      stage: 'cart',
    });
    addItem(selectedVariant.id, quantity, {
      productTitle: product.title,
      variantName: selectedVariant.name,
      size: selectedSize || selectedVariant.size,
      color: selectedColor || selectedVariant.color,
      productSlug: product.slug,
      unitPrice: currentPrice,
      imageUrl: activeGalleryImage || selectedVariant.image_url || product.primary_image,
      stockAvailable: selectedVariant.stock_quantity,
    }, { openDrawer: false });
  };

  const handleBuyNow = () => {
    if (!selectedVariant || isOutOfStock) return;
    trackStoreActivity('buy_now_clicked', {
      currentView: 'product',
      productId: String(product.id),
      productName: product.title,
      variantId: String(selectedVariant.id),
      variantName: selectedVariant.name || [selectedSize, selectedColor].filter(Boolean).join(' / '),
      size: selectedSize || selectedVariant.size || '',
      color: selectedColor || selectedVariant.color || '',
      quantity,
      value: Number((currentPrice * quantity).toFixed(2)),
      stage: 'checkout_intent',
    });
    handleAddToCart();
    onBuyNow();
  };

  const displayedRecommendations = recommendationType === 'recent' ? recentProducts : recommendations;
  const descriptionSections = product.description_sections;
  const hasMoreDetails = Boolean(
    descriptionSections?.material_composition ||
    descriptionSections?.fit_model ||
    descriptionSections?.sizing_information ||
    descriptionSections?.care_instructions ||
    descriptionSections?.additional_details
  );

  return (
    <div className="aveart-reference-product-page w-full max-w-[1920px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 pt-8 pb-24 lg:pt-8 lg:pb-8 space-y-16">
      
      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
        <button
          onClick={onBack}
          className="flex items-center gap-1 hover:text-emerald-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Shop</span>
        </button>
        <span aria-hidden="true">/</span>
        <span className="uppercase tracking-wider font-bold text-slate-700">
          {product.gender}
        </span>
        <span aria-hidden="true">/</span>
        <button
          onClick={() => onNavigateToCategory(product.category_slug)}
          className="hover:text-emerald-700 transition-colors cursor-pointer uppercase tracking-wider font-bold"
        >
          {product.category_name}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-slate-900 font-bold truncate max-w-xs">{product.title}</span>
      </div>

      {/* Main PDP Grid: Gallery (Left) vs Purchase Module (Right) */}
      <div className="aveart-product-detail-layout grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        
        {/* Left Column: High-Res Fashion Imagery */}
        <div className="aveart-product-gallery-column lg:col-span-7 space-y-4">
          <div
            className="aveart-product-gallery relative aspect-[3/4] bg-slate-100 rounded-xl overflow-hidden border border-slate-200 shadow-sm touch-pan-y"
            role="region"
            aria-label="Product photo carousel"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight' && galleryImages.length > 1) {
                event.preventDefault();
                setActiveImageIndex((index) => (index + 1) % galleryImages.length);
              }
              if (event.key === 'ArrowLeft' && galleryImages.length > 1) {
                event.preventDefault();
                setActiveImageIndex((index) => (index - 1 + galleryImages.length) % galleryImages.length);
              }
            }}
            onTouchStart={(event) => {
              touchStartX.current = event.changedTouches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              const startX = touchStartX.current;
              const endX = event.changedTouches[0]?.clientX;
              touchStartX.current = null;
              if (startX === null || endX === undefined || galleryImages.length < 2) return;
              const deltaX = endX - startX;
              if (Math.abs(deltaX) < 45) return;
              setActiveImageIndex((index) =>
                deltaX < 0
                  ? (index + 1) % galleryImages.length
                  : (index - 1 + galleryImages.length) % galleryImages.length
              );
            }}
          >
            <button type="button" className="aveart-product-back" onClick={onBack} aria-label="Back to the collection"><ArrowLeft size={19} /></button>
            {activeGalleryImage ? (
              <img
                src={activeGalleryImage}
                alt={`${product.title} — photo ${safeImageIndex + 1} of ${galleryImages.length}`}
                draggable={false}
                className="aveart-product-main-image w-full h-full object-contain object-center select-none"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                Product image unavailable
              </div>
            )}
            <div className="aveart-product-thumb-rail" aria-label="More product photos">
              {galleryImages.slice(0, 4).map((image, index) => (
                <button key={image + index} type="button" onClick={() => setActiveImageIndex(index)} aria-label={`View product photo ${index + 1}`} aria-pressed={safeImageIndex === index}>
                  <img src={image} alt="" loading="lazy" decoding="async" />
                </button>
              ))}
              {galleryImages.length > 4 && <span>+{galleryImages.length - 4}</span>}
            </div>
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveImageIndex((index) => (index - 1 + galleryImages.length) % galleryImages.length)}
                  aria-label="Previous product photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-[2] grid place-items-center w-10 h-10 rounded-full bg-white/90 text-slate-900 shadow-md hover:bg-white transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIndex((index) => (index + 1) % galleryImages.length)}
                  aria-label="Next product photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-[2] grid place-items-center w-10 h-10 rounded-full bg-white/90 text-slate-900 shadow-md hover:bg-white transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[2] flex items-center gap-2 rounded-full bg-black/35 px-3 py-2" aria-label={`Photo ${safeImageIndex + 1} of ${galleryImages.length}`}>
                  {galleryImages.map((image, index) => (
                    <button
                      key={image}
                      type="button"
                      onClick={() => setActiveImageIndex(index)}
                      aria-label={`Go to product photo ${index + 1}`}
                      aria-pressed={safeImageIndex === index}
                      className={`h-2 rounded-full transition-all ${safeImageIndex === index ? 'w-5 bg-white' : 'w-2 bg-white/60 hover:bg-white/90'}`}
                    />
                  ))}
                </div>
                <span className="absolute top-4 left-1/2 -translate-x-1/2 z-[2] rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white" aria-live="polite">
                  {safeImageIndex + 1} / {galleryImages.length}
                </span>
              </>
            )}
            {audienceTag && (
              <span className="absolute top-4 right-4 z-[1] bg-white/95 text-slate-900 border border-slate-200 px-3 py-1.5 rounded-full text-[10px] font-extrabold tracking-[0.14em] shadow-sm">
                {audienceTag}
              </span>
            )}
            {isOutOfStock ? (
              <div className="absolute top-4 left-4 bg-slate-800 text-white text-xs uppercase tracking-wider px-3.5 py-1.5 font-bold rounded-full shadow-sm">
                Sold Out
              </div>
            ) : hasDiscount ? (
              <div className="absolute top-4 left-4 bg-emerald-600 text-white text-xs uppercase tracking-wider px-3.5 py-1.5 font-bold rounded-full shadow-sm">
                Sale Offer
              </div>
            ) : isLowStock ? (
              <div className="absolute top-4 left-4 bg-amber-500 text-white text-xs uppercase tracking-wider px-3.5 py-1.5 font-bold rounded-full shadow-sm">
                Only {selectedVariant?.stock_quantity || 1} Remaining
              </div>
            ) : null}
          </div>
          {/* Product Description and expandable details */}
          <section className="aveart-product-description p-6 bg-white border border-slate-200 rounded-xl space-y-4 shadow-sm">
            <div>
              <h2 className="text-xs uppercase tracking-wider text-slate-900 font-bold">
                Product Description
              </h2>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed font-medium whitespace-pre-line">
                {descriptionSections?.introduction || product.description}
              </p>
            </div>

            {descriptionSections?.key_features && descriptionSections.key_features.length > 0 && (
              <div className="pt-3 border-t border-slate-100">
                <h3 className="text-xs uppercase tracking-wider text-slate-800 font-bold">
                  Key Features
                </h3>
                <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2">
                  {descriptionSections.key_features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-slate-600">
                      <span className="mt-[7px] w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {hasMoreDetails && (
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDetailsExpanded((expanded) => !expanded)}
                  aria-expanded={detailsExpanded}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <span>{detailsExpanded ? 'Show less' : 'View more'}</span>
                  {detailsExpanded
                    ? <ChevronUp className="w-4 h-4" />
                    : <ChevronDown className="w-4 h-4" />}
                </button>

                {detailsExpanded && (
                  <div className="mt-4 space-y-4">
                    {descriptionSections?.material_composition && (
                      <div>
                        <h3 className="text-xs uppercase tracking-wider text-slate-800 font-bold">
                          Material & Composition
                        </h3>
                        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                          {descriptionSections.material_composition}
                        </p>
                      </div>
                    )}

                    {descriptionSections?.fit_model && (
                      <div>
                        <h3 className="text-xs uppercase tracking-wider text-slate-800 font-bold">
                          Fit & Cut
                        </h3>
                        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                          {descriptionSections.fit_model}
                        </p>
                      </div>
                    )}

                    {descriptionSections?.sizing_information && (
                      <div>
                        <h3 className="text-xs uppercase tracking-wider text-slate-800 font-bold">
                          Size Information
                        </h3>
                        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                          {descriptionSections.sizing_information}
                        </p>
                      </div>
                    )}

                    {descriptionSections?.care_instructions && (
                      <div>
                        <h3 className="text-xs uppercase tracking-wider text-slate-800 font-bold">
                          Care
                        </h3>
                        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                          {descriptionSections.care_instructions}
                        </p>
                      </div>
                    )}

                    {descriptionSections?.additional_details && (
                      <div>
                        <h3 className="text-xs uppercase tracking-wider text-slate-800 font-bold">
                          Additional Details
                        </h3>
                        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                          {descriptionSections.additional_details}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Contiguous Purchase Module */}
        <div className="aveart-product-purchase-column lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div className="aveart-product-purchase-card bg-white border border-slate-200 p-8 rounded-xl shadow-sm space-y-6">
            
            {/* Header / Brand metadata */}
            <div>
              <div className="flex items-center gap-2 text-xs text-emerald-700 uppercase tracking-wider font-extrabold mb-1.5">
                <span>{product.gender}</span>
                <span aria-hidden="true">·</span>
                <span>{product.category_name}</span>

              </div>
              <h1 className="text-2xl sm:text-3xl text-slate-900 font-black leading-tight [text-wrap:balance]">
                {product.title}
              </h1>
              <p className="text-sm text-slate-500 mt-1 font-medium">
                {product.subtitle}
              </p>
            </div>

            {/* Price Display in South African Rand (ZAR) */}
            <div className="pt-4 border-t border-slate-100 flex items-baseline justify-between">
              <div>
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Price (ZAR)</span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  {hasDiscount && (
                    <span className="font-mono tabular-nums text-lg text-slate-400 line-through">
                      {formatZAR(compareAtPrice)}
                    </span>
                  )}
                  <span className={`font-mono tabular-nums text-3xl font-black ${hasDiscount ? 'text-emerald-700' : 'text-slate-900'}`}>
                    {formatZAR(currentPrice)}
                  </span>
                </div>
              </div>

              {/* Real Availability status */}
              <div className="text-right">
                {isOutOfStock ? (
                  <span className="text-xs font-bold text-rose-700 bg-emerald-50 border border-rose-200 px-3 py-1 rounded-full uppercase tracking-wider">
                    Sold Out
                  </span>
                ) : isLowStock ? (
                  <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Only {selectedVariant.stock_quantity} left</span>
                  </span>
                ) : (
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>In Stock</span>
                  </span>
                )}
              </div>
            </div>

            {/* Circular Colour Variant Swatches */}
            {product.colors && product.colors.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="uppercase tracking-wider font-bold text-slate-700">Colour</span>
                  <strong className="text-slate-900 capitalize font-bold">{selectedColor || product.colors[0].name}</strong>
                </div>
                <div className="flex flex-wrap items-center gap-2.5" aria-label="Choose a colour variant">
                  {product.colors.map((c) => {
                    const matchingVariant = product.variants?.find((v) => v.color === c.name && (v.images?.[0] || v.image_url));
                    const variantPhoto = c.images?.[0] || matchingVariant?.images?.[0] || matchingVariant?.image_url || product.primary_image || product.images?.[0];
                    if (!variantPhoto) return null;
                    const isSelected = selectedColor === c.name;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        aria-label={c.name}
                        aria-pressed={isSelected}
                        title={c.name}
                        onClick={() => handleColorSelect(c.name)}
                        className={`!w-11 !h-11 !min-w-0 !min-h-0 !p-0 rounded-full overflow-hidden border bg-white shrink-0 transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                          isSelected
                            ? 'border-black ring-2 ring-black ring-offset-2'
                            : 'border-slate-300 hover:border-black'
                        }`}
                        style={{ width: 44, height: 44, aspectRatio: '1 / 1', borderRadius: '50%', clipPath: 'circle(50%)' }}
                      >
                        <img src={variantPhoto} alt="" className="block w-full h-full object-cover object-center scale-[3.6]" style={{ width: '100%', height: '100%', objectPosition: 'center center', borderRadius: '50%', clipPath: 'circle(50%)' }} />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size Selector */}
            {product.sizes && product.sizes.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="uppercase tracking-wider font-bold text-slate-700">
                    Select Size
                  </span>
                  {descriptionSections?.sizing_information && (
                    <button
                      type="button"
                      onClick={() => setSizeInfoExpanded((expanded) => !expanded)}
                      aria-expanded={sizeInfoExpanded}
                      className="text-xs font-bold text-slate-700 underline underline-offset-4 hover:text-black"
                    >
                      {sizeInfoExpanded ? 'Hide size details' : 'View size details'}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                  {product.sizes.map((sz) => {
                    const isAvailable = product.variants?.some(
                      (v) => v.size === sz && (!selectedColor || v.color === selectedColor) && v.stock_quantity > 0
                    );
                    return (
                      <button
                        key={sz}
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => handleSizeSelect(sz)}
                        className={`py-2.5 text-center text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                          selectedSize === sz
                            ? 'border-emerald-600 bg-emerald-600 text-white shadow-md shadow-[#87977D]/20'
                            : isAvailable
                            ? 'border-slate-200 bg-slate-50 text-slate-800 hover:border-emerald-300'
                            : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed line-through'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
                {sizeInfoExpanded && descriptionSections?.sizing_information && (
                  <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-600">
                    {descriptionSections.sizing_information}
                  </p>
                )}
              </div>
            )}

            {/* Quantity Stepper & Add to Bag CTA */}
            <div className="aveart-product-actions space-y-3 pt-2">
              <div className="aveart-product-action-row flex items-center gap-3">
                <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 h-12 px-3">
                  <button
                    type="button"
                    disabled={quantity <= 1 || isOutOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-2 text-base font-bold text-slate-600 hover:text-emerald-700 disabled:opacity-30 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-3 font-mono tabular-nums text-sm font-bold text-slate-900">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={isOutOfStock || (selectedVariant && quantity >= selectedVariant.stock_quantity)}
                    onClick={() => setQuantity((q) => q + 1)}
                    className="px-2 text-base font-bold text-slate-600 hover:text-emerald-700 disabled:opacity-30 cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handleAddToCart}
                  className="flex-1 bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 h-12 text-xs sm:text-sm uppercase tracking-wide font-bold rounded-xl disabled:opacity-40 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{isOutOfStock ? 'Sold Out' : 'Add to Cart'}</span>
                </button>
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handleBuyNow}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white h-12 text-xs sm:text-sm uppercase tracking-wide font-bold rounded-xl disabled:opacity-40 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  <span>Buy Now</span>
                </button>
              </div>

              {/* Trust Markers */}
              <div className="pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600 font-medium">
                <div className="flex items-center gap-2.5">
                  <Truck className="w-4 h-4 shrink-0" />
                  <span>Free delivery across South Africa</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Review your total before payment</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <PackageCheck className="w-4 h-4 shrink-0" />
                  <span>Track your order online</span>
                </div>
              </div>
            </div>

          </div>



        </div>

      </div>

      {/* ======================================================== */}
      {/* RELATED PRODUCTS & RECOMMENDATIONS SECTION               */}
      {/* ======================================================== */}
      <section className="pt-12 border-t border-slate-200 space-y-8">
        
        {/* Section Header with Main Heading & Filter Tabs */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs uppercase tracking-wider text-emerald-700 font-extrabold block">
              Curated Wardrobe Styling
            </span>
            <h2 className="text-2xl sm:text-3xl text-slate-900 font-black mt-1">
              {recommendationType === 'also_like' && 'You May Also Like'}
              {recommendationType === 'complete_look' && 'Complete the Look'}
              {recommendationType === 'similar' && 'Similar Products'}
              {recommendationType === 'recent' && 'Recently Viewed'}
            </h2>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              {recommendationType === 'also_like' && `Harmonious ${product.gender === 'women' ? "women's" : product.gender === 'men' ? "men's" : 'curated'} pieces matched by cut, fabric, and styling.`}
              {recommendationType === 'complete_look' && `Curated head-to-toe ensemble pairings to style with the ${product.title}.`}
              {recommendationType === 'similar' && `Alternative silhouettes and cuts crafted from equivalent quality fabrics.`}
              {recommendationType === 'recent' && 'Pieces and handcrafted accessories from your recent browsing trail.'}
            </p>
          </div>

          {/* Interactive Recommendation Mode Switchers */}
          <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 rounded-xl border border-slate-200 overflow-x-auto">
            <button
              onClick={() => setRecommendationType('also_like')}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                recommendationType === 'also_like'
                  ? 'bg-emerald-600 text-white shadow-md shadow-[#87977D]/20'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              You May Also Like
            </button>
            <button
              onClick={() => setRecommendationType('complete_look')}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                recommendationType === 'complete_look'
                  ? 'bg-emerald-600 text-white shadow-md shadow-[#87977D]/20'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Complete the Look
            </button>
            <button
              onClick={() => setRecommendationType('similar')}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                recommendationType === 'similar'
                  ? 'bg-emerald-600 text-white shadow-md shadow-[#87977D]/20'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Similar Products
            </button>
            <button
              onClick={() => setRecommendationType('recent')}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                recommendationType === 'recent'
                  ? 'bg-emerald-600 text-white shadow-md shadow-[#87977D]/20'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Recently Viewed
            </button>
          </div>
        </div>

        {/* 4-Card Responsive Recommendation Grid */}
        {recommendationsLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="aspect-[3/4] bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : displayedRecommendations.length === 0 ? (
          <div className="bg-white border border-slate-200 p-10 rounded-xl text-center space-y-2 shadow-sm">
            <p className="text-lg font-bold text-slate-900">
              {recommendationType === 'recent' ? 'No Recently Viewed Pieces' : 'No Additional Recommendations in this Category'}
            </p>
            <p className="text-xs text-slate-500">
              Browse the catalog to view more fashionable pieces from this collection.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {displayedRecommendations.map((rec) => (
              <ProductCard
                key={rec.id}
                product={rec}
                onBuyNow={onBuyNow}
                onSelect={(newSlug) => {
                  onSelectProduct(newSlug);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ))}
          </div>
        )}

      </section>

      {/* Mobile sticky buy bar — keeps price & checkout always one tap away */}
      {product && (
        <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-6px_20px_rgba(0,0,0,0.10)] px-4 py-3 flex items-center gap-3" aria-label="Quick purchase">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 truncate">{product.title}</p>
            <div className="flex items-baseline gap-2">
              {hasDiscount && (
                <span className="text-[11px] text-slate-400 line-through font-mono tabular-nums">{formatZAR(compareAtPrice)}</span>
              )}
              <span className="text-base font-black text-slate-900 font-mono tabular-nums">{formatZAR(currentPrice)}</span>
            </div>
          </div>
          {isOutOfStock ? (
            <span className="px-4 py-3 rounded-xl bg-slate-100 text-slate-500 text-[10px] font-extrabold uppercase tracking-wide">Sold out</span>
          ) : (
            <>
              <button type="button" onClick={handleAddToCart} className="h-11 px-4 border border-slate-300 rounded-xl text-[10px] font-extrabold uppercase tracking-wide text-slate-900 bg-white hover:bg-slate-50 cursor-pointer">
                Add
              </button>
              <button type="button" onClick={handleBuyNow} className="h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-extrabold uppercase tracking-wide shadow-md cursor-pointer">
                Buy Now
              </button>
            </>
          )}
        </div>
      )}

    </div>
  );
};
