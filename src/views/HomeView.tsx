import React, { useEffect, useState } from 'react';
import { ArrowRight, Truck, ShieldCheck, Heart } from 'lucide-react';
import { Product } from '../types/index.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { FASHION_STYLES } from '../data/styleThemes.ts';

import heroImage from '../assets/images/Editorial streetwear com duplas e sombras diagonais.png';
import neutralEditorialImage from '../assets/images/Retrato urbano em tons neutros.png';
import womenImage from '../assets/images/fashion_women_linen_blazer_1792263530901.jpg';
import menImage from '../assets/images/fashion_men_tailored_blazer_1792264035958.jpg';
import accessoriesImage from '../assets/images/fashion_acc_leather_tote_1792263547555.jpg';

const PUBLIC_PRODUCTS_URL = 'https://aveart-products-public.delcidioeliasnhatingo.workers.dev/api/products';

function hasProductImage(product: any): boolean {
  return Boolean([
    product?.primary_image, product?.image_url, product?.imageUrl, product?.thumbnail_url,
    product?.thumbnail, ...(Array.isArray(product?.images) ? product.images : []),
    ...(Array.isArray(product?.variants) ? product.variants.map((variant: any) => variant?.image_url ?? variant?.imageUrl) : []),
  ].some((image) => typeof image === 'string' && image.trim()));
}

async function fetchProductsWithFallback(url: string, signal: AbortSignal): Promise<Response> {
  let lastError: unknown;
  for (const endpoint of [url, PUBLIC_PRODUCTS_URL]) {
    try {
      const response = await fetch(endpoint, { signal, headers: { Accept: 'application/json' } });
      if (!response.ok) { lastError = new Error(`Product API returned HTTP ${response.status}`); continue; }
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

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate, onBuyNow }) => {
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const cached = localStorage.getItem('aveart:products:v1');
      const parsed = cached ? JSON.parse(cached) : [];
      return Array.isArray(parsed) ? parsed.filter((product: any) => hasProductImage(product)) : [];
    } catch { return []; }
  });
  const [loading, setLoading] = useState(() => {
    try { return !Array.isArray(JSON.parse(localStorage.getItem('aveart:products:v1') || 'null')); }
    catch { return true; }
  });
  const [activeTab, setActiveTab] = useState<'all' | 'women' | 'men' | 'accessories'>('all');
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);

  const heroSlides = [
    { image: heroImage, alt: 'AVEART streetwear editorial' },
    { image: neutralEditorialImage, alt: 'AVEART contemporary fashion editorial' },
  ];

  useEffect(() => {
    const slideTimer = window.setInterval(() => {
      setActiveHeroSlide((current) => (current + 1) % heroSlides.length);
    }, 6500);
    return () => window.clearInterval(slideTimer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6500);
    fetchProductsWithFallback('/api/products', controller.signal)
      .then((response) => {
        if (!response.ok) throw new Error(`Product catalogue returned HTTP ${response.status}`);
        return response.json();
      })
      .then((productsData) => {
        const liveProducts = Array.isArray(productsData)
          ? productsData
          : Array.isArray(productsData?.products)
          ? productsData.products
          : Array.isArray(productsData?.data)
          ? productsData.data
          : [];
        const validProducts = liveProducts.filter((product: any) =>
          product && (product.title || product.name) && hasProductImage(product) &&
          Number(product.base_price ?? product.price ?? 0) > 0
        );
        try { localStorage.setItem('aveart:products:v1', JSON.stringify(validProducts)); } catch {}
        setProducts(validProducts);
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') console.error('Error fetching home data:', error);
      })
      .finally(() => {
        window.clearTimeout(timer);
        setLoading(false);
      });
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, []);

  const filteredProducts = products.filter((product: any) => {
    if (activeTab === 'women') return String(product.gender || '').toLowerCase() === 'women';
    if (activeTab === 'men') return String(product.gender || '').toLowerCase() === 'men';
    if (activeTab === 'accessories') {
      const categoryText = String(product.category_name ?? product.category ?? '').toLowerCase();
      return categoryText.includes('accessor') || categoryText.includes('bag') || categoryText.includes('shoe');
    }
    return true;
  });

  const newArrivals = [...products]
    .filter((product) => hasProductImage(product))
    .sort((a: any, b: any) => {
      const aDate = Date.parse(a.created_at || a.createdAt || '') || 0;
      const bDate = Date.parse(b.created_at || b.createdAt || '') || 0;
      return bDate - aDate;
    })
    .slice(0, 4);

  return (
    <div className="aveart-reference-home">
      <section className="aveart-reference-hero" aria-label="AVEART featured collection">
        <img
          key={heroSlides[activeHeroSlide].image}
          src={heroSlides[activeHeroSlide].image}
          alt={heroSlides[activeHeroSlide].alt}
          className="aveart-reference-hero-image aveart-hero-slide-fade"
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
        <div className="aveart-reference-hero-shade" />
        <div className="aveart-reference-hero-content">
          <p className="aveart-eyebrow">AVEART / STYLE EDITION</p>
          <h1>Style, your<br /><em>way.</em></h1>
          <p className="aveart-hero-copy">Contemporary pieces, distinctive moods and effortless combinations for every version of you.</p>
          <div className="aveart-hero-actions">
            <button className="aveart-primary-button" onClick={() => onNavigate('catalog')}>
              Shop all pieces <ArrowRight size={16} />
            </button>
            <button className="aveart-hero-secondary" onClick={() => onNavigate('styles')}>
              Explore the styles <span aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
        <div className="aveart-hero-slide-indicators" aria-label="Featured stories">
          {heroSlides.map((slide, index) => (
            <button
              key={slide.alt}
              type="button"
              className={index === activeHeroSlide ? 'aveart-hero-dot active' : 'aveart-hero-dot'}
              aria-label={`Show featured story ${index + 1}`}
              aria-pressed={index === activeHeroSlide}
              onClick={() => setActiveHeroSlide(index)}
            />
          ))}
        </div>
        <span className="aveart-hero-index">0{activeHeroSlide + 1} <i /> 0{heroSlides.length}</span>
      </section>

      <section className="aveart-reference-section aveart-home-new-arrivals" aria-labelledby="aveart-new-arrivals">
        <div className="aveart-section-heading">
          <div>
            <p className="aveart-eyebrow">Just added to the edit</p>
            <h2 id="aveart-new-arrivals">New Arrivals</h2>
          </div>
          <button className="aveart-text-link" onClick={() => onNavigate('catalog_new')}>
            View all new pieces <ArrowRight size={15} />
          </button>
        </div>
        {loading ? (
          <div className="aveart-product-grid">{[1, 2, 3, 4].map((item) => <div key={item} className="aveart-product-skeleton" />)}</div>
        ) : newArrivals.length ? (
          <div className="aveart-product-grid">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} onSelect={(slug) => onNavigate('product', slug)} onBuyNow={onBuyNow} />
            ))}
          </div>
        ) : (
          <p className="aveart-empty-products">New pieces are coming soon.</p>
        )}
      </section>

      <section className="aveart-reference-section aveart-style-discovery" aria-labelledby="aveart-explore-styles">
        <div className="aveart-section-heading">
          <div>
            <p className="aveart-eyebrow">One store. Different points of view.</p>
            <h2 id="aveart-explore-styles">Find your style</h2>
          </div>
          <button className="aveart-text-link" onClick={() => onNavigate('styles')}>
            Explore all styles <ArrowRight size={15} />
          </button>
        </div>
        <div className="aveart-style-discovery-grid">
          {FASHION_STYLES.map((style, index) => (
            <button
              key={style.slug}
              type="button"
              className={`aveart-style-discovery-card aveart-style-tile--${style.layout}`}
              style={{ background: style.palette.preview, color: style.palette.text }}
              onClick={() => onNavigate('style', style.slug)}
            >
              <img src={style.heroImage} alt="" aria-hidden="true" loading="lazy" decoding="async" style={{ objectPosition: style.imagePosition }} />
              <span className="aveart-style-tile-index">{String(index + 1).padStart(2, '0')}</span>
              <span className="aveart-style-tile-label">{style.eyebrow}</span>
              <strong>{style.title}</strong>
              <span className="aveart-style-tile-tagline">{style.tagline}</span>
              <span className="aveart-style-tile-link">Explore style <ArrowRight size={13} /></span>
            </button>
          ))}
        </div>
      </section>

      <section className="aveart-reference-section aveart-home-collection" id="the-collection" aria-labelledby="aveart-collection-title">
        <div className="aveart-section-heading">
          <div>
            <p className="aveart-eyebrow">The full edit</p>
            <h2 id="aveart-collection-title">The Collection</h2>
          </div>
          <button className="aveart-text-link" onClick={() => onNavigate('catalog')}>
            Shop all products <ArrowRight size={15} />
          </button>
        </div>
        <div className="aveart-filter-row" role="group" aria-label="Filter the collection">
          {([
            ['all', 'All pieces'],
            ['women', 'Women'],
            ['men', 'Men'],
            ['accessories', 'Shoes & accessories'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              className={activeTab === value ? 'aveart-filter active' : 'aveart-filter'}
              aria-pressed={activeTab === value}
              onClick={() => setActiveTab(value)}
            >
              {label}
            </button>
          ))}
        </div>
        {loading ? (
          <div className="aveart-product-grid">{[1, 2, 3, 4].map((item) => <div key={item} className="aveart-product-skeleton" />)}</div>
        ) : filteredProducts.length ? (
          <>
            <div className="aveart-product-grid">
              {filteredProducts.slice(0, 8).map((product) => (
                <ProductCard key={product.id} product={product} onSelect={(slug) => onNavigate('product', slug)} onBuyNow={onBuyNow} />
              ))}
            </div>
            <div className="aveart-collection-more">
              <button className="aveart-outline-button" onClick={() => onNavigate('catalog')}>
                Discover the full collection <ArrowRight size={15} />
              </button>
            </div>
          </>
        ) : (
          <div className="aveart-empty-products">
            <p>No products in this selection yet.</p>
            <button className="aveart-text-link" onClick={() => setActiveTab('all')}>View all pieces <ArrowRight size={15} /></button>
          </div>
        )}
      </section>

      <section className="aveart-reference-editorial">
        <div className="aveart-editorial-image-wrap">
          <img src={womenImage} alt="Contemporary AVEART women's tailoring" loading="lazy" decoding="async" />
        </div>
        <div className="aveart-editorial-copy">
          <p className="aveart-eyebrow">A wardrobe without one point of view</p>
          <h2>Different moods.<br /><em>Your own style.</em></h2>
          <p>From relaxed everyday pieces to polished essentials, explore a collection designed to make personal style feel natural.</p>
          <button className="aveart-outline-button" onClick={() => onNavigate('styles')}>
            Discover the style edits <ArrowRight size={15} />
          </button>
        </div>
      </section>

      <section className="aveart-reference-section aveart-category-section">
        <div className="aveart-section-heading">
          <div>
            <p className="aveart-eyebrow">Shop your way</p>
            <h2>Explore the categories</h2>
          </div>
        </div>
        <div className="aveart-category-grid">
          <button className="aveart-category-card" onClick={() => onNavigate('catalog_gender', 'women')}>
            <img src={womenImage} alt="Women's fashion" loading="lazy" decoding="async" />
            <span className="aveart-category-overlay" />
            <span className="aveart-category-copy"><strong>Women</strong><span>Explore <b>↗</b></span></span>
          </button>
          <button className="aveart-category-card" onClick={() => onNavigate('catalog_gender', 'men')}>
            <img src={menImage} alt="Men's fashion" loading="lazy" decoding="async" />
            <span className="aveart-category-overlay" />
            <span className="aveart-category-copy"><strong>Men</strong><span>Explore <b>↗</b></span></span>
          </button>
          <button className="aveart-category-card" onClick={() => onNavigate('catalog_gender', 'accessories')}>
            <img src={accessoriesImage} alt="Bags and accessories" loading="lazy" decoding="async" />
            <span className="aveart-category-overlay" />
            <span className="aveart-category-copy"><strong>Shoes & accessories</strong><span>Explore <b>↗</b></span></span>
          </button>
        </div>
      </section>

      <section className="aveart-reference-newsletter">
        <div className="aveart-newsletter-inner">
          <p className="aveart-eyebrow">AVEART / STYLE EDITION</p>
          <h2>Style, your way.</h2>
          <p>Find the pieces, combinations and point of view that feel like you.</p>
          <button type="button" className="aveart-primary-button" onClick={() => onNavigate('catalog')}>
            Explore the collection <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <section className="aveart-reference-benefits" aria-label="Shopping information">
        <div className="aveart-benefit" aria-label="Free South African delivery. No delivery fee at checkout.">
          <Truck size={23} strokeWidth={1.6} aria-hidden="true" />
          <div><strong>Free SA delivery</strong><span>No delivery fee at checkout</span></div>
        </div>
        <div className="aveart-benefit" aria-label="Clear, simple checkout. Review your total before payment.">
          <ShieldCheck size={23} strokeWidth={1.6} aria-hidden="true" />
          <div><strong>Clear, simple checkout</strong><span>Review your total before payment</span></div>
        </div>
        <div className="aveart-benefit" aria-label="Order visibility. Track your order online.">
          <Heart size={23} strokeWidth={1.6} aria-hidden="true" />
          <div><strong>Order visibility</strong><span>Track your order online</span></div>
        </div>
      </section>
    </div>
  );
};
