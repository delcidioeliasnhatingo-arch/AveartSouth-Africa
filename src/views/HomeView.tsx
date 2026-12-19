import React, { useEffect, useState } from 'react';
import { ArrowRight, Truck, ShieldCheck, Heart } from 'lucide-react';
import { Product } from '../types/index.ts';
import { ProductCard } from '../components/ProductCard.tsx';

const heroImage = 'https://static.wixstatic.com/media/662ba2_bb34066520d54ab79daba55987ca3dce~mv2.png/v1/fill/w_980%2Ch_551%2Cal_c%2Cq_90%2Cusm_0.66_1.00_0.01%2Cenc_avif%2Cquality_auto/662ba2_bb34066520d54ab79daba55987ca3dce~mv2.png';
const womenImage = 'https://www.kassandrajade.com/cdn/shop/files/Generated_Image_April_11_2026_-_11_56PM_1.jpg?v=1776069022&width=1500';
const neutralEditorialImage = 'https://uncrate.com/assets_c/2026/04/garb-a-breeze-1-darkened-thumb-1920x1280-190486.jpg';
const menImage = 'https://alexandrawoodbespoke.co.uk/wp-content/uploads/2024/11/FEEBE81A-F1BE-4B07-814F-CD4643ACBBAD.png';
const accessoriesImage = 'https://emmefashionstore.com/cdn/shop/collections/banner-flat-lay-borse-senza-loghi.png?v=1760027348';

const PUBLIC_PRODUCTS_URL = 'https://aveart-products-public.delcidioeliasnhatingo.workers.dev/api/products';

function hasProductImage(product: any): boolean {
  return Boolean([product?.primary_image, product?.image_url, product?.imageUrl, product?.thumbnail_url, product?.thumbnail, ...(Array.isArray(product?.images) ? product.images : []), ...(Array.isArray(product?.variants) ? product.variants.map((variant: any) => variant?.image_url ?? variant?.imageUrl) : [])].some((image) => typeof image === 'string' && image.trim()));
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
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);

  const heroSlides = [
    { image: heroImage, alt: 'AVEART neutral capsule wardrobe collection flat lay' },
    { image: neutralEditorialImage, alt: 'AVEART menswear collection flat lay' },
  ];

  useEffect(() => {
    const slideTimer = window.setInterval(() => {
      setActiveHeroSlide((current) => (current + 1) % heroSlides.length);
    }, 5000);
    return () => window.clearInterval(slideTimer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6500);
    fetchProductsWithFallback('/api/products', controller.signal)
      .then((r) => {
        if (!r.ok) throw new Error(`Product catalogue returned HTTP ${r.status}`);
        return r.json();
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
      .catch((err) => {
        if (err?.name !== 'AbortError') console.error('Error fetching home data:', err);
      })
      .finally(() => {
        window.clearTimeout(timer);
        setLoading(false);
      });
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, []);

  const filteredProducts = products.filter((product) => hasProductImage(product)).filter((product) => {
    if (activeTab === 'women') return product.gender === 'women';
    if (activeTab === 'men') return product.gender === 'men';
    if (activeTab === 'accessories') {
      const categoryText = String(product.category_name ?? '').toLowerCase();
      return categoryText.includes('accessor') || categoryText.includes('bag');
    }
    return true;
  });

  const handleNewsletterSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterSubscribed(true);
    setNewsletterEmail('');
  };

  return (
    <div className="aveart-reference-home">
      <section className="aveart-reference-hero">
        <img key={heroSlides[activeHeroSlide].image} src={heroSlides[activeHeroSlide].image} alt={heroSlides[activeHeroSlide].alt} className="aveart-reference-hero-image aveart-hero-slide-fade" loading="eager" fetchPriority="high" decoding="async" />
        <div className="aveart-hero-slide-indicators" aria-label={`Slide ${activeHeroSlide + 1} of ${heroSlides.length}`}>
          {heroSlides.map((slide, index) => <span key={slide.alt} className={index === activeHeroSlide ? "aveart-hero-dot active" : "aveart-hero-dot"} />)}
        </div>
        <div className="aveart-reference-hero-shade" />
        <div className="aveart-reference-hero-content">
          <p className="aveart-eyebrow">Modern / Sophisticated / Minimal</p>
          <h1>Timeless<br />Style</h1>
          <p className="aveart-hero-copy">Effortless looks for every moment. Discover considered essentials designed to move with you.</p>
          <button className="aveart-primary-button" onClick={() => onNavigate('catalog')}>
            Shop the collection <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <section className="aveart-reference-section" id="best-sellers">
        <div className="aveart-section-heading">
          <div><p className="aveart-eyebrow">The edit</p><h2>Best Sellers</h2></div>
          <button className="aveart-text-link" onClick={() => onNavigate('catalog')}>Explore all pieces ↗</button>
        </div>
        <div className="aveart-filter-row" role="group" aria-label="Filter best sellers">
          {([['all', 'All pieces'], ['women', 'Women'], ['men', 'Men'], ['accessories', 'Accessories']] as const).map(([value, label]) => (
            <button key={value} className={activeTab === value ? 'aveart-filter active' : 'aveart-filter'} onClick={() => setActiveTab(value)}>{label}</button>
          ))}
        </div>
        {loading ? (
          <div className="aveart-product-grid">{[1, 2, 3, 4].map((item) => <div key={item} className="aveart-product-skeleton" />)}</div>
        ) : filteredProducts.length ? (
          <div className="aveart-product-grid">
            {filteredProducts.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} onSelect={(slug) => onNavigate('product', slug)} onBuyNow={onBuyNow} />
            ))}
          </div>
        ) : (
          <div className="aveart-empty-products">
            <p>No products in this selection yet.</p>
            <button className="aveart-text-link" onClick={() => setActiveTab('all')}>View all pieces <ArrowRight size={15} /></button>
          </div>
        )}
      </section>

      <section className="aveart-reference-editorial">
        <div className="aveart-editorial-image-wrap">
          <img src={womenImage} alt="AVEART women's collection in a neutral flat lay" loading="lazy" decoding="async" />
        </div>
        <div className="aveart-editorial-copy">
          <p className="aveart-eyebrow">Style, your way</p>
          <h2>Made for your<br />everyday story.</h2>
          <p>Versatile silhouettes, considered details and effortless combinations. Find the pieces that feel like you.</p>
          <button className="aveart-outline-button" onClick={() => onNavigate('atelier')}>Discover the edit <ArrowRight size={15} /></button>
        </div>
      </section>

      <section className="aveart-reference-section aveart-category-section">
        <div className="aveart-section-heading centered">
          <div><p className="aveart-eyebrow">Find your fit</p><h2>Shop by category</h2></div>
        </div>
        <div className="aveart-category-grid">
          <button className="aveart-category-card" onClick={() => onNavigate('catalog_gender', 'women')}>
            <img src={womenImage} alt="Women's fashion collection" loading="lazy" decoding="async" />
            <span className="aveart-category-overlay" />
            <span className="aveart-category-copy"><strong>Women</strong><span>↗</span></span>
          </button>
          <button className="aveart-category-card" onClick={() => onNavigate('catalog_gender', 'men')}>
            <img src={menImage} alt="Men's fashion collection" loading="lazy" decoding="async" />
            <span className="aveart-category-overlay" />
            <span className="aveart-category-copy"><strong>Men</strong><span>↗</span></span>
          </button>
          <button className="aveart-category-card" onClick={() => onNavigate('catalog_gender', 'accessories')}>
            <img src={accessoriesImage} alt="Bags and accessories collection" loading="lazy" decoding="async" />
            <span className="aveart-category-overlay" />
            <span className="aveart-category-copy"><strong>Accessories</strong><span>↗</span></span>
          </button>
        </div>
      </section>

      <section className="aveart-reference-newsletter">
        <div className="aveart-newsletter-inner">
          <p className="aveart-eyebrow">The AVEART letter</p>
          <h2>A little more style in your inbox.</h2>
          <p>Be first to discover new arrivals, styling notes and special edits.</p>
          {newsletterSubscribed ? (
            <p className="aveart-newsletter-success" role="status">Thank you for joining the AVEART list.</p>
          ) : (
            <form className="aveart-newsletter-form" onSubmit={handleNewsletterSubmit}>
              <label className="sr-only" htmlFor="aveart-newsletter-email">Email address</label>
              <input id="aveart-newsletter-email" type="email" required value={newsletterEmail} onChange={(event) => setNewsletterEmail(event.target.value)} placeholder="Your email address" />
              <button type="submit">SIGN ME UP →</button>
            </form>
          )}
        </div>
      </section>

      <section className="aveart-reference-benefits" aria-label="Shopping benefits">
        <div className="aveart-benefit"><Truck size={23} strokeWidth={1.6} /><div><strong>Thoughtful delivery</strong><span>Clear shipping updates</span></div></div>
        <div className="aveart-benefit"><ShieldCheck size={23} strokeWidth={1.6} /><div><strong>Secure checkout</strong><span>Your details stay protected</span></div></div>
        <div className="aveart-benefit"><Heart size={23} strokeWidth={1.6} /><div><strong>Here to help</strong><span>Customer support when you need it</span></div></div>
      </section>
    </div>
  );
};
