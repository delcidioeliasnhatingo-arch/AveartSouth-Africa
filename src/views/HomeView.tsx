import React, { useEffect, useState } from 'react';
import { ArrowRight, Truck, ShieldCheck, Heart, Check, PackageCheck, Timer } from 'lucide-react';
import { Product } from '../types/index.ts';
import { ProductCard } from '../components/ProductCard.tsx';

import heroImage from '../assets/images/Editorial streetwear com duplas e sombras diagonais.png';
const womenImage = 'https://www.kassandrajade.com/cdn/shop/files/Generated_Image_April_11_2026_-_11_56PM_1.jpg?v=1776069022&width=1500';
import neutralEditorialImage from '../assets/images/Retrato urbano em tons neutros.png';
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

// Real weekly rhythm for the offers shelf: discounted pieces are genuine catalogue
// items, and the selection refreshes every Monday — the countdown ends Sunday 23:59.
function msUntilSundayEnd(now: number): number {
  const date = new Date(now);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  const daysUntilSunday = (7 - date.getDay()) % 7;
  end.setDate(end.getDate() + daysUntilSunday);
  return Math.max(0, end.getTime() - now);
}

function formatCountdown(ms: number): string {
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  return `${days}d ${hours}h ${minutes}m`;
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
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(tick);
  }, []);
  const offerCountdown = formatCountdown(msUntilSundayEnd(now));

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

  // Homepage merchandising uses real catalogue data only.
  const newArrivals = [...products]
    .filter((product) => hasProductImage(product))
    .sort((a, b) => {
      const aDate = Date.parse(a.created_at || '') || 0;
      const bDate = Date.parse(b.created_at || '') || 0;
      return bDate - aDate;
    })
    .slice(0, 4);

  const specialOffers = products
    .filter((product) => hasProductImage(product) && Number(product.original_price || 0) > Number(product.base_price || 0))
    .slice(0, 4);

  const featuredPicks = products
    .filter((product) => hasProductImage(product) && (product.is_featured === 1 || product.is_featured === true))
    .slice(0, 4);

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
          <ul className="mt-6 flex list-none flex-wrap items-center gap-x-6 gap-y-2.5 p-0" aria-label="Shopping assurances">
            <li className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#F0F1EC] sm:text-[11px]"><Check size={13} strokeWidth={2.4} aria-hidden="true" />Free SA delivery</li>
            <li className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#F0F1EC] sm:text-[11px]"><ShieldCheck size={13} strokeWidth={2.2} aria-hidden="true" />Secure checkout</li>
            <li className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#F0F1EC] sm:text-[11px]"><PackageCheck size={13} strokeWidth={2.2} aria-hidden="true" />Track every order</li>
          </ul>
        </div>
      </section>

      <section className="aveart-reference-benefits" aria-label="Shopping information">
        <div className="aveart-benefit" aria-label="Free South African delivery. No delivery fee at checkout."><Truck size={23} strokeWidth={1.6} aria-hidden="true" /><div><strong>Free SA delivery</strong><span>No delivery fee at checkout</span></div></div>
        <div className="aveart-benefit" aria-label="Clear, simple checkout. Review your total before payment."><ShieldCheck size={23} strokeWidth={1.6} aria-hidden="true" /><div><strong>Clear, simple checkout</strong><span>Review your total before payment</span></div></div>
        <div className="aveart-benefit" aria-label="Order visibility. Track your order online."><Heart size={23} strokeWidth={1.6} aria-hidden="true" /><div><strong>Order visibility</strong><span>Track your order online</span></div></div>
      </section>

      <nav className="w-full border-y border-[#E7E9E3] bg-white" aria-label="Shop quick links">
        <div className="mx-auto flex w-full max-w-[1320px] items-center gap-2.5 overflow-x-auto px-6 py-3.5 sm:px-8" style={{ scrollbarWidth: 'none' }}>
          {([
            ['New in', 'catalog_new', ''],
            ['Women', 'catalog_gender', 'women'],
            ['Men', 'catalog_gender', 'men'],
            ['Accessories', 'catalog_gender', 'accessories'],
            ['On sale', 'catalog_sale', ''],
          ] as const).map(([label, view, param]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(view, param || undefined)}
              className="shrink-0 rounded-full border border-[#E7E9E3] bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-[0.09em] text-[#3F443C] transition-colors hover:border-[#87977D] hover:bg-[#F7F8F5] hover:text-[#4A5A44] cursor-pointer"
            >
              {label}
            </button>
          ))}
        </div>
      </nav>

      <section className="aveart-reference-section" aria-labelledby="aveart-new-arrivals">
        <div className="aveart-section-heading">
          <div><p className="aveart-eyebrow">Just added</p><h2 id="aveart-new-arrivals">New Arrivals</h2></div>
          <button className="aveart-text-link" onClick={() => onNavigate('catalog')}>Shop new pieces ↗</button>
        </div>
        {loading ? (
          <div className="aveart-product-grid">{[1, 2, 3, 4].map((item) => <div key={item} className="aveart-product-skeleton" />)}</div>
        ) : newArrivals.length ? (
          <div className="aveart-product-grid">
            {newArrivals.map((product) => <ProductCard key={product.id} product={product} onSelect={(slug) => onNavigate('product', slug)} onBuyNow={onBuyNow} />)}
          </div>
        ) : (
          <p className="aveart-empty-products">New pieces are coming soon.</p>
        )}
      </section>

      <section className="aveart-reference-section" id="the-collection">
        <div className="aveart-section-heading">
          <div><p className="aveart-eyebrow">The edit</p><h2>The Collection</h2></div>
          <button className="aveart-text-link" onClick={() => onNavigate('catalog')}>Explore all pieces ↗</button>
        </div>
        <div className="aveart-filter-row" role="group" aria-label="Filter the collection">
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

      {specialOffers.length > 0 && (
        <section className="aveart-reference-section" aria-labelledby="aveart-special-offers">
          <div className="aveart-section-heading">
            <div><p className="aveart-eyebrow">Selected savings · new edit every Monday</p><h2 id="aveart-special-offers">Special Offers</h2></div>
            <div className="flex flex-col items-end gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAD6D6] bg-[#FBF2F2] px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[0.08em] text-[#8A3A3A]">
                <Timer size={12} strokeWidth={2.2} aria-hidden="true" />
                Ends Sunday · {offerCountdown}
              </span>
              <button className="aveart-text-link" onClick={() => onNavigate('catalog', 'sale')}>View all offers ↗</button>
            </div>
          </div>
          <div className="aveart-product-grid">
            {specialOffers.map((product) => <ProductCard key={product.id} product={product} onSelect={(slug) => onNavigate('product', slug)} onBuyNow={onBuyNow} />)}
          </div>
        </section>
      )}

      {featuredPicks.length > 0 && (
        <section className="aveart-reference-section" aria-labelledby="aveart-featured-picks">
          <div className="aveart-section-heading">
            <div><p className="aveart-eyebrow">Chosen for the edit</p><h2 id="aveart-featured-picks">Featured Picks</h2></div>
            <button className="aveart-text-link" onClick={() => onNavigate('catalog')}>Explore all pieces ↗</button>
          </div>
          <div className="aveart-product-grid">
            {featuredPicks.map((product) => <ProductCard key={product.id} product={product} onSelect={(slug) => onNavigate('product', slug)} onBuyNow={onBuyNow} />)}
          </div>
        </section>
      )}

      <section className="aveart-reference-section" aria-labelledby="aveart-how-it-works">
        <div className="aveart-section-heading centered">
          <div><p className="aveart-eyebrow">Simple &amp; secure</p><h2 id="aveart-how-it-works">How it works</h2></div>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
          <div className="grid content-start gap-3 rounded-2xl border border-[#E5E8E2] bg-[#F7F8F5] p-6 text-left">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#78936A] text-[13px] font-bold text-[#78936A]" aria-hidden="true">1</span>
            <strong className="text-[15px] text-[#242824]">Choose your pieces</strong>
            <p className="m-0 max-w-[340px] text-[13px] leading-[1.8] text-[#70756E]">Browse women's, men's and accessories and find your fit with the South African sizing guide.</p>
          </div>
          <div className="grid content-start gap-3 rounded-2xl border border-[#E5E8E2] bg-[#F7F8F5] p-6 text-left">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#78936A] text-[13px] font-bold text-[#78936A]" aria-hidden="true">2</span>
            <strong className="text-[15px] text-[#242824]">Pay securely</strong>
            <p className="m-0 max-w-[340px] text-[13px] leading-[1.8] text-[#70756E]">Check out in minutes with Debito Pay — card or Instant EFT, with your total shown before you pay.</p>
          </div>
          <div className="grid content-start gap-3 rounded-2xl border border-[#E5E8E2] bg-[#F7F8F5] p-6 text-left">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#78936A] text-[13px] font-bold text-[#78936A]" aria-hidden="true">3</span>
            <strong className="text-[15px] text-[#242824]">Delivered to your door</strong>
            <p className="m-0 max-w-[340px] text-[13px] leading-[1.8] text-[#70756E]">Free delivery across South Africa. Follow your parcel at every step with online order tracking.</p>
          </div>
        </div>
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

      <section className="aveart-reference-section" aria-labelledby="aveart-style-inspiration">
        <div className="aveart-section-heading">
          <div><p className="aveart-eyebrow">Ideas for everyday</p><h2 id="aveart-style-inspiration">Style Inspiration</h2></div>
        </div>
        <div className="aveart-category-grid">
          <button className="aveart-category-card" onClick={() => onNavigate('catalog_gender', 'women')}>
            <img src={neutralEditorialImage} alt="Neutral everyday style inspiration" loading="lazy" decoding="async" />
            <span className="aveart-category-overlay" />
            <span className="aveart-category-copy"><strong>Everyday Looks</strong><span>↗</span></span>
          </button>
          <button className="aveart-category-card" onClick={() => onNavigate('catalog_gender', 'men')}>
            <img src={menImage} alt="Contemporary style inspiration" loading="lazy" decoding="async" />
            <span className="aveart-category-overlay" />
            <span className="aveart-category-copy"><strong>Modern Essentials</strong><span>↗</span></span>
          </button>
        </div>
      </section>

      <section className="aveart-reference-newsletter" aria-labelledby="aveart-closing-cta">
        <div className="aveart-newsletter-inner">
          <p className="aveart-eyebrow">The AVEART edit</p>
          <h2 id="aveart-closing-cta">Ready to refresh<br />your wardrobe?</h2>
          <p>Browse contemporary pieces for everyday moments — with free South African delivery on every order.</p>
          <div className="flex flex-wrap items-stretch justify-center gap-3 sm:gap-4" style={{ marginTop: 28 }}>
            <button type="button" className="aveart-primary-button" style={{ marginTop: 0 }} onClick={() => onNavigate('catalog_gender', 'women')}>
              Shop Women <ArrowRight size={16} />
            </button>
            <button type="button" className="aveart-outline-button" style={{ marginTop: 0 }} onClick={() => onNavigate('catalog_gender', 'men')}>
              Shop Men <ArrowRight size={15} />
            </button>
          </div>
          <ul className="mt-7 flex list-none flex-wrap items-center justify-center gap-x-6 gap-y-2.5 p-0" aria-label="Shopping assurances">
            <li className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-[#70756E]"><Truck size={13} strokeWidth={2.2} aria-hidden="true" />Free delivery nationwide</li>
            <li className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-[#70756E]"><ShieldCheck size={13} strokeWidth={2.2} aria-hidden="true" />Secure Debito Pay checkout</li>
            <li className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-[#70756E]"><Heart size={13} strokeWidth={2.2} aria-hidden="true" />Easy order tracking</li>
          </ul>
        </div>
      </section>
    </div>
  );
};
