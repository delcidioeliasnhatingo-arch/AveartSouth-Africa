import React, { useEffect, useState } from 'react';
import { ArrowRight, Truck, ShieldCheck, Heart, ArrowUpRight, Headphones, Sparkles } from 'lucide-react';
import { Product } from '../types/index.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import heroImage from '../assets/images/Editorial streetwear com duplas e sombras diagonais.png';
import womenImage from '../assets/images/fashion_women_silk_midi_dress_1792263530827.jpg';
import neutralEditorialImage from '../assets/images/Retrato urbano em tons neutros.png';
import menImage from '../assets/images/fashion_men_wool_overshirt_1792263531608.jpg';
import accessoriesImage from '../assets/images/fashion_acc_leather_tote_1792263547555.jpg';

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
    { image: heroImage, alt: 'AVEART fashion editorial with modern streetwear' },
    { image: neutralEditorialImage, alt: 'AVEART timeless neutral-toned fashion editorial' },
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
    <div className="aveart-storefront-home">
      <section className="aveart-home-hero">
        <div className="aveart-home-hero-copy">
          <span className="aveart-kicker">AVEART / STYLE EDITION</span>
          <h1>Style,<br/><em>your way.</em></h1>
          <p>Modern pieces. Easy combinations. A little more you in every outfit.</p>
          <div className="aveart-home-hero-actions">
            <button type="button" onClick={() => onNavigate('catalog')} className="aveart-button-dark">Explore the collection <ArrowUpRight size={17}/></button>
            <button type="button" onClick={() => onNavigate('atelier')} className="aveart-button-text">Discover AVEART <ArrowRight size={15}/></button>
          </div>
          <div className="aveart-hero-note"><span>01 / 02</span><span className="aveart-hero-line"/><span>Everyday, redefined</span></div>
        </div>
        <div className="aveart-home-hero-visual">
          <img key={heroSlides[activeHeroSlide].image} src={heroSlides[activeHeroSlide].image} alt={heroSlides[activeHeroSlide].alt} loading="eager" fetchPriority="high" decoding="async"/>
          <div className="aveart-hero-image-label"><span>THE NEW EDIT</span><strong>Make it<br/>your own.</strong></div>
          <div className="aveart-hero-controls">
            {heroSlides.map((slide, index) => (
              <button key={slide.alt} type="button" aria-label={'Show campaign ' + (index + 1)} aria-pressed={activeHeroSlide === index}
                onClick={() => setActiveHeroSlide(index)} className={activeHeroSlide === index ? 'is-active' : ''}/>
            ))}
          </div>
        </div>
      </section>

      <section className="aveart-home-categories">
        <div className="aveart-section-title">
          <div><span className="aveart-kicker">Find your fit</span><h2>Shop your way.</h2></div>
          <button type="button" onClick={() => onNavigate('catalog')} className="aveart-inline-link">Explore all <ArrowUpRight size={16}/></button>
        </div>
        <div className="aveart-category-tiles">
          <button type="button" onClick={() => onNavigate('catalog_gender', 'women')} className="aveart-category-tile">
            <img src={womenImage} alt="Women's collection" loading="lazy"/>
            <span className="aveart-category-tile-copy"><small>THE WOMEN'S EDIT</small><strong>Women</strong><span>Discover the collection <ArrowUpRight size={15}/></span></span>
          </button>
          <button type="button" onClick={() => onNavigate('catalog_gender', 'men')} className="aveart-category-tile">
            <img src={menImage} alt="Men's collection" loading="lazy"/>
            <span className="aveart-category-tile-copy"><small>THE MEN'S EDIT</small><strong>Men</strong><span>Discover the collection <ArrowUpRight size={15}/></span></span>
          </button>
          <button type="button" onClick={() => onNavigate('catalog_gender', 'accessories')} className="aveart-category-tile">
            <img src={accessoriesImage} alt="Bags and accessories" loading="lazy"/>
            <span className="aveart-category-tile-copy"><small>THE FINISHING TOUCH</small><strong>Accessories</strong><span>Complete your look <ArrowUpRight size={15}/></span></span>
          </button>
        </div>
      </section>

      <section className="aveart-home-products" id="best-sellers">
        <div className="aveart-section-title">
          <div><span className="aveart-kicker">The pieces to know</span><h2>Popular right now.</h2><p>Everyday favourites, selected for the way you live.</p></div>
          <button type="button" onClick={() => onNavigate('catalog')} className="aveart-inline-link">View all products <ArrowUpRight size={16}/></button>
        </div>
        <div className="aveart-home-filter-row" role="group" aria-label="Filter popular products">
          {([
            ['all', 'All pieces'],
            ['women', 'Women'],
            ['men', 'Men'],
            ['accessories', 'Accessories'],
          ] as const).map(([value, label]) => (
            <button key={value} type="button" className={activeTab === value ? 'is-active' : ''} onClick={() => setActiveTab(value)}>{label}</button>
          ))}
        </div>
        {loading ? (
          <div className="aveart-home-product-grid">
            {[1,2,3,4].map((item) => <div key={item} className="aveart-product-placeholder"/>)}
          </div>
        ) : filteredProducts.length ? (
          <div className="aveart-home-product-grid">
            {filteredProducts.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} onSelect={(slug) => onNavigate('product', slug)} onBuyNow={onBuyNow}/>
            ))}
          </div>
        ) : (
          <div className="aveart-home-empty">
            <Sparkles size={22}/>
            <p>No products in this selection just yet.</p>
            <button type="button" onClick={() => setActiveTab('all')}>Browse all pieces <ArrowRight size={14}/></button>
          </div>
        )}
      </section>

      <section className="aveart-home-editorial">
        <div className="aveart-home-editorial-image"><img src={neutralEditorialImage} alt="AVEART contemporary fashion editorial" loading="lazy"/></div>
        <div className="aveart-home-editorial-copy">
          <span className="aveart-kicker">A wardrobe with more possibility</span>
          <h2>Good style<br/><em>feels like you.</em></h2>
          <p>Build a wardrobe around pieces that work together. Find relaxed shapes, useful layers and details that make an outfit your own.</p>
          <button type="button" onClick={() => onNavigate('atelier')} className="aveart-button-outline">Get to know us <ArrowUpRight size={16}/></button>
        </div>
      </section>

      <section className="aveart-home-newsletter">
        <div>
          <span className="aveart-kicker">A note from AVEART</span>
          <h2>Stay close to<br/><em>your next favourite.</em></h2>
          <p>New arrivals, collection stories and special updates — delivered occasionally.</p>
        </div>
        <div className="aveart-newsletter-side">
          {newsletterSubscribed ? (
            <p className="aveart-newsletter-success" role="status">Thank you for joining the AVEART list.</p>
          ) : (
            <form className="aveart-newsletter-form" onSubmit={handleNewsletterSubmit}>
              <label className="sr-only" htmlFor="aveart-newsletter-email">Email address</label>
              <input id="aveart-newsletter-email" type="email" required value={newsletterEmail} onChange={(event) => setNewsletterEmail(event.target.value)} placeholder="Your email address"/>
              <button type="submit">Join the list <ArrowUpRight size={15}/></button>
            </form>
          )}
          <small>No noise. Just the good things.</small>
        </div>
      </section>

      <section className="aveart-home-benefits" aria-label="Shopping benefits">
        <div><Truck size={22}/><span><strong>Thoughtful delivery</strong><small>Clear shipping updates</small></span></div>
        <div><ShieldCheck size={22}/><span><strong>Secure checkout</strong><small>Your details stay protected</small></span></div>
        <div><Headphones size={22}/><span><strong>Here to help</strong><small>Customer support when you need it</small></span></div>
      </section>
    </div>
  );
};
