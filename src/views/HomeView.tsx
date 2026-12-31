import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, Shirt, Layers, ShoppingBag, Footprints, Truck, ShieldCheck, PackageCheck } from 'lucide-react';
import { Product } from '../types/index.ts';
import { ProductCard } from '../components/ProductCard.tsx';

import heroImage from '../assets/images/Editorial streetwear com duplas e sombras diagonais.png';

const PUBLIC_PRODUCTS_URL = 'https://aveart-products-public.delcidioeliasnhatingo.workers.dev/api/products';

function hasProductImage(product: any): boolean {
  return Boolean([
    product?.primary_image,
    product?.image_url,
    product?.imageUrl,
    product?.thumbnail_url,
    product?.thumbnail,
    ...(Array.isArray(product?.images) ? product.images : []),
    ...(Array.isArray(product?.variants) ? product.variants.map((variant: any) => variant?.image_url ?? variant?.imageUrl) : []),
  ].some((image) => typeof image === 'string' && image.trim()));
}

function getProductImage(product: any): string {
  return product?.primary_image
    || product?.image_url
    || product?.imageUrl
    || product?.thumbnail_url
    || product?.thumbnail
    || product?.images?.[0]
    || product?.variants?.find((variant: any) => variant?.image_url || variant?.imageUrl)?.image_url
    || product?.variants?.find((variant: any) => variant?.imageUrl)?.imageUrl
    || '';
}

async function fetchProductsWithFallback(url: string, signal: AbortSignal): Promise<Response> {
  let lastError: unknown;
  for (const endpoint of [url, PUBLIC_PRODUCTS_URL]) {
    try {
      const response = await fetch(endpoint, { signal, headers: { Accept: 'application/json' } });
      if (!response.ok) {
        lastError = new Error(`Product API returned HTTP ${response.status}`);
        continue;
      }
      const data = await response.clone().json();
      const rows = Array.isArray(data) ? data : Array.isArray(data?.products) ? data.products : Array.isArray(data?.data) ? data.data : [];
      if (rows.length) return response;
      lastError = new Error('Product API returned an empty catalogue');
    } catch (error: any) {
      if (error?.name === 'AbortError') throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Unable to load AVEART products');
}

interface HomeViewProps {
  onNavigate: (view: string, param?: string) => void;
  onBuyNow: () => void;
}

const categoryDefinitions = [
  { label: 'Dresses', keywords: /dress|gown/i, Icon: Shirt },
  { label: 'Tops', keywords: /top|shirt|blouse|tee|polo/i, Icon: Shirt },
  { label: 'Bottoms', keywords: /trouser|pant|short|skirt/i, Icon: Layers },
  { label: 'Bags', keywords: /bag|handbag|purse|tote/i, Icon: ShoppingBag },
  { label: 'Footwear', keywords: /shoe|sneaker|boot|heel|footwear/i, Icon: Footprints },
];

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate, onBuyNow }) => {
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const cached = localStorage.getItem('aveart:products:v1');
      const parsed = cached ? JSON.parse(cached) : [];
      return Array.isArray(parsed) ? parsed.filter((product: any) => hasProductImage(product)) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(() => {
    try {
      return !Array.isArray(JSON.parse(localStorage.getItem('aveart:products:v1') || 'null'));
    } catch {
      return true;
    }
  });
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 6500);

    fetchProductsWithFallback('/api/products', controller.signal)
      .then((response) => response.json())
      .then((data) => {
        const rows = Array.isArray(data) ? data : Array.isArray(data?.products) ? data.products : Array.isArray(data?.data) ? data.data : [];
        const validProducts = rows.filter((product: any) =>
          product
          && (product.title || product.name)
          && hasProductImage(product)
          && Number(product.base_price ?? product.price ?? 0) > 0
        );
        try {
          localStorage.setItem('aveart:products:v1', JSON.stringify(validProducts));
        } catch {
          // The catalogue remains available in memory if local storage is unavailable.
        }
        setProducts(validProducts);
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') console.error('Error fetching AVEART products:', error);
      })
      .finally(() => {
        window.clearTimeout(timeout);
        setLoading(false);
      });

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  const sortedProducts = useMemo(() => [...products].sort((a: any, b: any) => {
    const aDate = Date.parse(a.created_at || '') || 0;
    const bDate = Date.parse(b.created_at || '') || 0;
    return bDate - aDate;
  }), [products]);

  const newArrivals = sortedProducts.slice(0, 4);
  const featuredProducts = useMemo(() => {
    const arrivalIds = new Set(newArrivals.map((product) => product.id));
    const featured = products.filter((product: any) =>
      (product.is_featured === 1 || product.is_featured === true) && !arrivalIds.has(product.id)
    );
    if (featured.length) return featured.slice(0, 8);
    return sortedProducts.filter((product) => !arrivalIds.has(product.id)).slice(0, 8);
  }, [products, sortedProducts, newArrivals]);

  const displayedProductIds = new Set([...newArrivals, ...featuredProducts].map((product) => product.id));
  const specialOffers = products
    .filter((product: any) =>
      Number(product.original_price || 0) > Number(product.base_price || product.price || 0)
      && !displayedProductIds.has(product.id)
    )
    .slice(0, 4);

  const categories = categoryDefinitions.map((category) => ({
    ...category,
    product: products.find((product: any) => {
      const text = [product.title, product.name, product.category_name, product.category, product.category_slug, ...(Array.isArray(product.tags) ? product.tags : [])]
        .filter(Boolean)
        .join(' ');
      return category.keywords.test(text) && Boolean(getProductImage(product));
    }),
  }));

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    if (searchQuery.trim()) onNavigate('catalog', searchQuery.trim());
  };

  const renderProductGrid = (items: Product[], skeletonCount = 4) => {
    if (loading && items.length === 0) {
      return <div className="aveart-reference-product-grid">{Array.from({ length: skeletonCount }).map((_, index) => <div key={index} className="aveart-reference-product-skeleton" />)}</div>;
    }
    if (!items.length) return <p className="aveart-reference-empty">New pieces are being added to the collection.</p>;
    return (
      <div className="aveart-reference-product-grid">
        {items.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onSelect={(slug) => onNavigate('product', slug)}
            onBuyNow={onBuyNow}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="aveart-reference-home aveart-reference-home-v2">
      <section className="aveart-reference-search" aria-label="Search AVEART">
        <form onSubmit={submitSearch} className="aveart-reference-search-form">
          <Search size={19} strokeWidth={1.8} aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search clothing, shoes, bags..."
            aria-label="Search the AVEART collection"
          />
          <button type="submit" className="aveart-reference-filter-button" aria-label="Search collection">
            <ArrowRight size={17} aria-hidden="true" />
            <span>Search</span>
          </button>
        </form>
      </section>

      <section className="aveart-reference-hero aveart-reference-hero-v2">
        <img src={heroImage} alt="AVEART fashion collection editorial" className="aveart-reference-hero-image" loading="eager" fetchPriority="high" decoding="async" />
        <div className="aveart-reference-hero-shade" />
        <div className="aveart-reference-hero-content">
          <p className="aveart-eyebrow">AVEART / STYLE EDITION</p>
          <h1>Style, your way.</h1>
          <p className="aveart-hero-copy">Everyday pieces. Distinctive details. Find the looks that feel like you.</p>
          <button className="aveart-primary-button" onClick={() => onNavigate('catalog')}>
            Explore the collection <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <section className="aveart-reference-categories" aria-labelledby="aveart-category-heading">
        <div className="aveart-reference-section-heading">
          <h2 id="aveart-category-heading">Shop by category</h2>
          <button type="button" onClick={() => onNavigate('catalog')}>See all <ArrowRight size={14} /></button>
        </div>
        <div className="aveart-reference-category-rail">
          {categories.map(({ label, product, Icon }, index) => (
            <button
              key={label}
              type="button"
              className={`aveart-reference-category ${index === 0 ? 'aveart-reference-category-featured' : ''} ${product ? '' : 'aveart-reference-category-empty'}`}
              onClick={() => onNavigate('catalog', label)}
              aria-label={`Explore ${label}`}
            >
              <span className="aveart-reference-category-image">
                {product ? <img src={getProductImage(product)} alt="" loading="lazy" decoding="async" /> : <Icon size={30} strokeWidth={1.4} aria-hidden="true" />}
                <span className="aveart-reference-category-shade" aria-hidden="true" />
              </span>
              <span className="aveart-reference-category-copy">
                <span className="aveart-reference-category-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="aveart-reference-category-name">{label}</span>
                <ArrowRight size={17} aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="aveart-reference-section aveart-reference-products-section" aria-labelledby="aveart-new-heading">
        <div className="aveart-reference-section-heading">
          <div><p className="aveart-eyebrow">Fresh to AVEART</p><h2 id="aveart-new-heading">New Arrivals</h2></div>
          <button type="button" onClick={() => onNavigate('catalog_new')}>See all <ArrowRight size={14} /></button>
        </div>
        {renderProductGrid(newArrivals)}
      </section>

      <section className="aveart-reference-section aveart-reference-products-section" aria-labelledby="aveart-featured-heading">
        <div className="aveart-reference-section-heading">
          <div><p className="aveart-eyebrow">The latest edit</p><h2 id="aveart-featured-heading">Featured Products</h2></div>
          <button type="button" onClick={() => onNavigate('catalog')}>See all <ArrowRight size={14} /></button>
        </div>
        {renderProductGrid(featuredProducts)}
      </section>

      {specialOffers.length > 0 && (
        <section className="aveart-reference-section aveart-reference-products-section" aria-labelledby="aveart-offers-heading">
          <div className="aveart-reference-section-heading">
            <div><p className="aveart-eyebrow">Selected pieces</p><h2 id="aveart-offers-heading">Special Offers</h2></div>
            <button type="button" onClick={() => onNavigate('catalog_sale')}>See all <ArrowRight size={14} /></button>
          </div>
          {renderProductGrid(specialOffers)}
        </section>
      )}

      <section className="aveart-shopping-confidence" aria-labelledby="aveart-confidence-heading">
        <div className="aveart-shopping-confidence-inner">
          <div className="aveart-shopping-confidence-intro">
            <p className="aveart-eyebrow">A considered shopping experience</p>
            <h2 id="aveart-confidence-heading">Choose with confidence.</h2>
            <p>Take your time exploring the collection. The details you need should be easy to find, from product options to the final order total.</p>
            <button type="button" className="aveart-confidence-link" onClick={() => onNavigate('catalog')}>
              Explore the collection <ArrowRight size={15} />
            </button>
          </div>
          <div className="aveart-confidence-steps">
            <article><span>01</span><div><h3>Discover</h3><p>Browse categories and explore pieces that match your style.</p></div></article>
            <article><span>02</span><div><h3>Choose</h3><p>Review the available colours, sizes, product details and price.</p></div></article>
            <article><span>03</span><div><h3>Stay informed</h3><p>Review your total before payment and track your order online.</p></div></article>
          </div>
        </div>
      </section>

      <section className="aveart-reference-benefits" aria-label="Shopping information">
        <div className="aveart-benefit"><Truck size={22} strokeWidth={1.6} aria-hidden="true" /><div><strong>Free SA delivery</strong><span>No delivery fee at checkout</span></div></div>
        <div className="aveart-benefit"><ShieldCheck size={22} strokeWidth={1.6} aria-hidden="true" /><div><strong>Clear, simple checkout</strong><span>Review your total before payment</span></div></div>
        <div className="aveart-benefit"><PackageCheck size={22} strokeWidth={1.6} aria-hidden="true" /><div><strong>Order visibility</strong><span>Track your order online</span></div></div>
      </section>
    </div>
  );
};
