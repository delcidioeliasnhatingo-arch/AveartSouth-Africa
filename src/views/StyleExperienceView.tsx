import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Search, SlidersHorizontal } from 'lucide-react';
import { Product } from '../types/index.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { FASHION_STYLES, getFashionStyle } from '../data/styleThemes.ts';

const PUBLIC_PRODUCTS_URL = 'https://aveart-products-public.delcidioeliasnhatingo.workers.dev/api/products';

function hasProductImage(product: any): boolean {
  return Boolean([
    product?.primary_image, product?.image_url, product?.imageUrl, product?.thumbnail_url,
    product?.thumbnail, ...(Array.isArray(product?.images) ? product.images : []),
    ...(Array.isArray(product?.variants) ? product.variants.map((variant: any) => variant?.image_url ?? variant?.imageUrl) : []),
  ].some((image) => typeof image === 'string' && image.trim()));
}

async function fetchPublicProducts(signal: AbortSignal): Promise<Product[]> {
  let lastError: unknown;
  for (const endpoint of ['/api/products', PUBLIC_PRODUCTS_URL]) {
    try {
      const response = await fetch(endpoint, { signal, headers: { Accept: 'application/json' } });
      if (!response.ok) {
        lastError = new Error('Product API returned HTTP ' + response.status);
        continue;
      }
      const data = await response.json();
      const rows = Array.isArray(data) ? data : Array.isArray(data?.products) ? data.products : Array.isArray(data?.data) ? data.data : null;
      if (Array.isArray(rows)) {
        if (rows.length) return rows as Product[];
        lastError = new Error('Product API returned an empty catalogue');
        continue;
      }
      lastError = new Error('Product API returned an invalid catalogue response');
    } catch (error: any) {
      if (error?.name === 'AbortError') throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Unable to load AVEART products');
}

interface StyleExperienceViewProps {
  styleSlug?: string;
  onNavigate: (view: string, param?: string) => void;
  onSelectProduct: (slug: string) => void;
  onBuyNow: () => void;
}

export const StyleExperienceView: React.FC<StyleExperienceViewProps> = ({
  styleSlug,
  onNavigate,
  onSelectProduct,
  onBuyNow,
}) => {
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const cached = localStorage.getItem('aveart:products:v1');
      const parsed = cached ? JSON.parse(cached) : [];
      return Array.isArray(parsed) ? parsed.filter((item: Product) => hasProductImage(item)) : [];
    } catch { return []; }
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('featured');

  useEffect(() => {
    setSearch('');
    setCategory('all');
    setSort('featured');
  }, [styleSlug]);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 6500);
    fetchPublicProducts(controller.signal)
      .then((rows) => {
        const visible = rows.filter((product: any) =>
          product && (product.title || product.name) && hasProductImage(product) &&
          Number(product.base_price ?? product.price ?? 0) > 0
        );
        setProducts(visible);
        try {
          localStorage.setItem('aveart:products:v1', JSON.stringify(visible));
          localStorage.setItem('aveart:style-products:v1', JSON.stringify(visible));
        } catch {}
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') console.error('Could not load style catalogue:', error);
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

  const theme = getFashionStyle(styleSlug);
  const styleProducts = useMemo(() => {
    if (!theme) return [];
    const tag = 'style:' + theme.slug;
    return products.filter((product: any) =>
      Array.isArray(product.tags) && product.tags.some((value: unknown) => String(value).trim().toLowerCase() === tag)
    );
  }, [products, theme]);

  const categories = useMemo(() => [
    'all',
    ...Array.from(new Set(styleProducts.map((product: any) => String(product.category_name || product.category || 'Clothing')).filter(Boolean))).sort(),
  ], [styleProducts]);

  const visibleProducts = useMemo(() => {
    let result = [...styleProducts];
    if (search.trim()) {
      const query = search.trim().toLowerCase();
      result = result.filter((product: any) =>
        [product.title, product.name, product.description, product.category_name, ...(product.tags || [])]
          .filter(Boolean).join(' ').toLowerCase().includes(query)
      );
    }
    if (category !== 'all') {
      result = result.filter((product: any) => String(product.category_name || product.category || 'Clothing') === category);
    }
    if (sort === 'price_asc') result.sort((a: any, b: any) => Number(a.base_price ?? a.price) - Number(b.base_price ?? b.price));
    else if (sort === 'price_desc') result.sort((a: any, b: any) => Number(b.base_price ?? b.price) - Number(a.base_price ?? a.price));
    else if (sort === 'newest') result.sort((a: any, b: any) => Date.parse(b.created_at || b.createdAt || '') - Date.parse(a.created_at || a.createdAt || ''));
    else result.sort((a: any, b: any) => Number(b.is_featured || 0) - Number(a.is_featured || 0));
    return result;
  }, [styleProducts, search, category, sort]);

  if (!styleSlug) {
    return (
      <div className="aveart-style-directory">
        <section className="aveart-style-directory-intro">
          <p className="aveart-style-eyebrow">AVEART / STYLE EDITION</p>
          <h1>One wardrobe.<br /><em>Many expressions.</em></h1>
          <p>Explore every style edition. Choose a point of view, then discover the pieces selected for it.</p>
        </section>
        <div className="aveart-style-directory-grid">
          {FASHION_STYLES.map((style, index) => (
            <button
              key={style.slug}
              type="button"
              className={'aveart-style-directory-card aveart-style-tile--' + style.layout}
              style={{ background: style.palette.preview, color: style.palette.text }}
              onClick={() => onNavigate('style', style.slug)}
            >
              <img src={style.heroImage} alt="" aria-hidden="true" loading="lazy" decoding="async" style={{ objectPosition: style.imagePosition }} />
              <span className="aveart-style-directory-index">{String(index + 1).padStart(2, '0')} / STYLE EDITION</span>
              <strong>{style.title}</strong>
              <span>{style.tagline}</span>
              <span className="aveart-style-directory-link">Enter this style <ArrowRight size={15} /></span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (!theme) {
    return (
      <div className="aveart-style-directory">
        <div className="aveart-style-not-found">
          <h1>This style is not available.</h1>
          <button type="button" onClick={() => onNavigate('styles')}>Explore all styles <ArrowRight size={15} /></button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={'aveart-style-page aveart-style-page--' + theme.slug}
      data-style={theme.slug}
      style={{
        '--style-bg': theme.palette.background,
        '--style-surface': theme.palette.surface,
        '--style-text': theme.palette.text,
        '--style-muted': theme.palette.muted,
        '--style-accent': theme.palette.accent,
        '--style-accent-text': theme.palette.accentText,
        '--style-border': theme.palette.border,
      } as React.CSSProperties}
    >
      <section className="aveart-style-hero">
        <div className="aveart-style-hero-copy">
          <button type="button" className="aveart-style-back" onClick={() => onNavigate('styles')}>
            <ArrowLeft size={14} /> All styles
          </button>
          <p className="aveart-style-eyebrow">{theme.eyebrow}</p>
          <p className="aveart-style-edition">AVEART / STYLE EDITION</p>
          <h1>{theme.headline}</h1>
          <p className="aveart-style-description">{theme.description}</p>
          <button type="button" className="aveart-style-shop-button" onClick={() => document.getElementById('aveart-style-products')?.scrollIntoView({ behavior: 'smooth' })}>
            Discover the edit <ArrowRight size={15} />
          </button>
        </div>
        <div className="aveart-style-hero-art" aria-hidden="true">
          <img src={theme.heroImage} alt="" loading="eager" decoding="async" style={{ objectPosition: theme.imagePosition }} />
          <span className="aveart-style-art-index">0{FASHION_STYLES.findIndex((item) => item.slug === theme.slug) + 1} / 08</span>
          <span className="aveart-style-art-name">{theme.title}</span>
          <span className="aveart-style-art-mark">A.</span>
        </div>
      </section>

      <section className="aveart-style-switcher" aria-label="Explore another style">
        <span>EXPLORE THE EDITS</span>
        {FASHION_STYLES.map((style) => (
          <button key={style.slug} type="button" className={style.slug === theme.slug ? 'active' : ''} onClick={() => onNavigate('style', style.slug)}>
            {style.title}
          </button>
        ))}
      </section>

      <section id="aveart-style-products" className="aveart-style-products">
        <div className="aveart-style-products-heading">
          <div>
            <p className="aveart-style-eyebrow">THE {theme.title.toUpperCase()} EDIT</p>
            <h2>Selected for this style</h2>
            <p>{styleProducts.length} pieces in this edit</p>
          </div>
          <div className="aveart-style-controls">
            <label className="aveart-style-search">
              <Search size={15} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search this style" />
            </label>
            <label className="aveart-style-select">
              <SlidersHorizontal size={14} />
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                {categories.map((item) => <option key={item} value={item}>{item === 'all' ? 'All categories' : item}</option>)}
              </select>
            </label>
            <select className="aveart-style-sort" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort products">
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="aveart-style-product-grid">
            {[1, 2, 3, 4].map((index) => <div key={index} className="aveart-style-skeleton" />)}
          </div>
        ) : visibleProducts.length ? (
          <div className="aveart-style-product-grid">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} onSelect={onSelectProduct} onBuyNow={onBuyNow} />
            ))}
          </div>
        ) : (
          <div className="aveart-style-empty">
            <p className="aveart-style-empty-mark">A.</p>
            <h3>{styleProducts.length ? 'No pieces match these filters.' : 'This edit is being prepared.'}</h3>
            <p>{styleProducts.length
              ? 'Try another search or category to explore this style.'
              : 'Products appear here when their style is assigned in the AVEART product panel.'}</p>
            {styleProducts.length > 0 && (
              <button type="button" onClick={() => { setSearch(''); setCategory('all'); setSort('featured'); }}>Reset filters</button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
