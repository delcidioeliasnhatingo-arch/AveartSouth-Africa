import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Search, SlidersHorizontal } from 'lucide-react';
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
  const styleIndex = theme ? FASHION_STYLES.findIndex((item) => item.slug === theme.slug) : -1;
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

  const scrollToProducts = () => document.getElementById('aveart-style-products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (!styleSlug) {
    return (
      <div className="aveart-style-directory">
        <section className="aveart-style-directory-intro">
          <p className="aveart-style-eyebrow">AVEART / STYLE EDITION</p>
          <h1>One wardrobe.<br /><em>Many expressions.</em></h1>
          <p>Eight considered worlds. Each with its own point of view, atmosphere and way to wear the AVEART collection.</p>
          <span className="aveart-style-directory-count">08 WORLDS / ONE AVEART</span>
        </section>
        <div className="aveart-style-directory-grid">
          {FASHION_STYLES.map((style, index) => (
            <button
              key={style.slug}
              type="button"
              className={'aveart-style-directory-card aveart-style-tile--' + style.layout}
              data-style={style.slug}
              style={{ background: style.palette.preview, color: style.palette.text }}
              onClick={() => onNavigate('style', style.slug)}
            >
              <img src={style.heroImage} alt="" aria-hidden="true" loading="lazy" decoding="async" style={{ objectPosition: style.imagePosition }} />
              <span className="aveart-style-directory-index">{String(index + 1).padStart(2, '0')} / STYLE EDITION</span>
              <strong>{style.title}</strong>
              <span>{style.tagline}</span>
              <span className="aveart-style-directory-link">Enter this world <ArrowUpRight size={15} /></span>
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
      <div className="aveart-style-world-index">
        <span>STYLE EDITION / 0{styleIndex + 1} OF 08</span>
        <span>{theme.title.toUpperCase()} — {theme.eyebrow}</span>
        <button type="button" onClick={() => onNavigate('styles')}>All style worlds <ArrowUpRight size={13} /></button>
      </div>

      <section className={'aveart-world-hero aveart-world-hero--' + theme.layout}>
        <div className="aveart-world-hero-copy">
          <p className="aveart-world-kicker">AVEART / {theme.title.toUpperCase()}</p>
          <h1>{theme.headline}</h1>
          <p className="aveart-world-tagline">{theme.tagline}</p>
          <p className="aveart-world-description">{theme.description}</p>
          <button type="button" className="aveart-world-primary" onClick={scrollToProducts}>
            Discover the edit <ArrowRight size={15} />
          </button>
          <span className="aveart-world-caption">A wardrobe with its own point of view.</span>
        </div>
        <div className="aveart-world-hero-visual">
          <img src={theme.heroImage} alt={theme.title + ' fashion editorial'} loading="eager" fetchPriority="high" decoding="async" style={{ objectPosition: theme.imagePosition }} />
          <div className="aveart-world-hero-image-note">
            <span>0{styleIndex + 1}</span>
            <span>{theme.title} / STYLE EDITION</span>
          </div>
          <span className="aveart-world-hero-monogram" aria-hidden="true">A.</span>
        </div>
      </section>

      <nav className="aveart-world-quick-nav" aria-label={theme.title + ' sections'}>
        <span>EXPLORE THIS WORLD</span>
        <button type="button" onClick={() => document.getElementById('aveart-world-story')?.scrollIntoView({ behavior: 'smooth' })}>The point of view</button>
        <button type="button" onClick={scrollToProducts}>Shop the edit</button>
        <button type="button" onClick={() => document.getElementById('aveart-world-lookbook')?.scrollIntoView({ behavior: 'smooth' })}>Lookbook</button>
        <button type="button" onClick={() => onNavigate('catalog')}>Full collection <ArrowUpRight size={13} /></button>
      </nav>

      <section id="aveart-world-story" className="aveart-world-story">
        <div className="aveart-world-story-copy">
          <p className="aveart-world-kicker">THE {theme.title.toUpperCase()} POINT OF VIEW</p>
          <h2>{theme.storyHeading}</h2>
          <p>{theme.storyCopy}</p>
          <div className="aveart-world-feature-tags">
            {theme.featuredCategories.map((item) => <span key={item}>{item}</span>)}
          </div>
          <button type="button" className="aveart-world-text-link" onClick={scrollToProducts}>
            Explore the pieces <ArrowRight size={15} />
          </button>
        </div>
        <figure className="aveart-world-story-visual">
          <img src={theme.detailImage} alt={theme.title + ' style details'} loading="lazy" decoding="async" />
          <figcaption><span>01 / DETAILS</span><span>{theme.categoryIntro}</span></figcaption>
        </figure>
        <div className="aveart-world-story-index" aria-hidden="true">A / 0{styleIndex + 1}</div>
      </section>

      <section className="aveart-world-category-band" aria-label="Browse product categories">
        <div>
          <p className="aveart-world-kicker">A MORE PERSONAL EDIT</p>
          <h2>Explore by category</h2>
          <p>{theme.categoryIntro}</p>
        </div>
        <div className="aveart-world-category-links">
          {categories.length > 1 ? categories.slice(1).map((item) => (
            <button key={item} type="button" className={category === item ? 'active' : ''} onClick={() => { setCategory(item); scrollToProducts(); }}>
              {item}<ArrowUpRight size={13} />
            </button>
          )) : (
            <span>New categories will appear as products are added to this edit.</span>
          )}
          <button type="button" className="aveart-world-all-category" onClick={() => { setCategory('all'); scrollToProducts(); }}>
            View all pieces <ArrowRight size={14} />
          </button>
        </div>
      </section>

      <section id="aveart-style-products" className="aveart-world-collection">
        <div className="aveart-world-collection-heading">
          <div>
            <p className="aveart-world-kicker">THE {theme.title.toUpperCase()} COLLECTION</p>
            <h2>Selected for this world.</h2>
            <p>{styleProducts.length} pieces currently assigned to this edit</p>
          </div>
          <span className="aveart-world-collection-index">0{styleIndex + 1} <i /> 08</span>
        </div>

        <div className="aveart-world-toolbar">
          <label className="aveart-style-search">
            <Search size={15} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={'Search ' + theme.title.toLowerCase()} aria-label={'Search ' + theme.title} />
          </label>
          <div className="aveart-world-toolbar-right">
            <label className="aveart-style-select">
              <SlidersHorizontal size={14} />
              <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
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
              : 'Products appear here when their style is assigned in the AVEART product panel and made available in the public catalogue.'}</p>
            {styleProducts.length > 0 && (
              <button type="button" onClick={() => { setSearch(''); setCategory('all'); setSort('featured'); }}>Reset filters</button>
            )}
            {!styleProducts.length && (
              <button type="button" onClick={() => onNavigate('catalog')}>Explore the full catalogue <ArrowRight size={14} /></button>
            )}
          </div>
        )}
      </section>

      <section id="aveart-world-lookbook" className="aveart-world-lookbook">
        <div className="aveart-world-lookbook-heading">
          <p className="aveart-world-kicker">A WAY TO WEAR IT</p>
          <h2>See the style in a new light.</h2>
          <p>Explore the mood, the textures and the combinations that define this edit.</p>
        </div>
        <div className="aveart-world-lookbook-grid">
          <figure className="aveart-world-lookbook-main">
            <img src={theme.detailImage} alt={theme.title + ' editorial lookbook'} loading="lazy" decoding="async" />
            <figcaption><span>01 / THE MOOD</span><strong>{theme.title}, considered.</strong></figcaption>
          </figure>
          <figure className="aveart-world-lookbook-secondary">
            <img src={theme.heroImage} alt={theme.title + ' collection inspiration'} loading="lazy" decoding="async" />
            <figcaption><span>02 / THE EXPRESSION</span><strong>{theme.tagline}</strong></figcaption>
          </figure>
        </div>
      </section>

      <section className="aveart-world-next">
        <div>
          <p className="aveart-world-kicker">THE AVEART STYLE EDITION</p>
          <h2>One wardrobe.<br /><em>More than one point of view.</em></h2>
        </div>
        <div className="aveart-world-next-links">
          {FASHION_STYLES.filter((style) => style.slug !== theme.slug).slice(0, 4).map((style) => (
            <button key={style.slug} type="button" onClick={() => onNavigate('style', style.slug)}>
              <span>{style.title}</span><ArrowUpRight size={15} />
            </button>
          ))}
          <button type="button" className="aveart-world-all-styles" onClick={() => onNavigate('styles')}>
            Explore all style worlds <ArrowRight size={15} />
          </button>
        </div>
      </section>
    </div>
  );
};
