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
  const scrollToStory = () => document.getElementById('aveart-style-story')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const scrollToLookbook = () => document.getElementById('aveart-style-lookbook')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (!styleSlug) {
    return (
      <div className="aveart-style-directory">
        <section className="aveart-style-directory-intro">
          <p className="aveart-style-eyebrow">AVEART / STYLE EDITION</p>
          <h1>One wardrobe.<br /><em>Many expressions.</em></h1>
          <p>Eight distinct style destinations. Each has its own visual language, point of view and way to explore the AVEART collection.</p>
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

  const image = (src: string, alt: string, className = '', position?: string) => (
    <img
      className={className}
      src={src}
      alt={alt}
      loading={className.includes('hero') ? 'eager' : 'lazy'}
      fetchPriority={className.includes('hero') ? 'high' : 'auto'}
      decoding="async"
      style={position ? { objectPosition: position } : undefined}
    />
  );

  const renderHero = () => {
    switch (theme.slug) {
      case 'minimalist':
        return (
          <section className="aveart-world-hero-template aveart-world-hero-minimal">
            <div className="aveart-world-minimal-copy">
              <span className="aveart-world-index-mark">01 / THE CONSIDERED WARDROBE</span>
              <p className="aveart-world-kicker">AVEART / MINIMALIST</p>
              <h1>Effortless<br /><em>by design.</em></h1>
              <p className="aveart-world-hero-summary">{theme.description}</p>
              <button type="button" className="aveart-world-primary" onClick={scrollToProducts}>Discover the edit <ArrowRight size={15} /></button>
              <span className="aveart-world-side-note">SHAPE · TEXTURE · PROPORTION</span>
            </div>
            <div className="aveart-world-minimal-image">
              {image(theme.heroImage, 'Minimalist fashion editorial', 'aveart-world-hero-image', theme.imagePosition)}
              <span className="aveart-world-image-caption">A wardrobe, edited with intention.</span>
              <span className="aveart-world-image-number">A / 01</span>
            </div>
            <div className="aveart-world-minimal-foot"><span>QUIET ESSENTIALS</span><span>01 — 03</span><span>MADE TO WORK TOGETHER</span></div>
          </section>
        );
      case 'streetwear':
        return (
          <section className="aveart-world-hero-template aveart-world-hero-street">
            <div className="aveart-world-street-heading">
              <div><p className="aveart-world-kicker">AVEART / STREETWEAR — CITY UNIFORM</p><span className="aveart-world-index-mark">02 / EXPRESSION IN MOTION</span></div>
              <h1>Make your<br /><em>statement.</em></h1>
              <p>{theme.description}</p>
            </div>
            <div className="aveart-world-street-image">
              {image(theme.heroImage, 'Streetwear editorial', 'aveart-world-hero-image', theme.imagePosition)}
              <span className="aveart-world-street-stamp">STREET<br />EDITION<br /><b>02</b></span>
            </div>
            <div className="aveart-world-street-side">
              {image(theme.detailImage, 'Streetwear details', 'aveart-world-side-image')}
              <div><span>THE DAILY UNIFORM</span><strong>Wear it<br />your way.</strong><button type="button" onClick={scrollToProducts}>Shop the edit <ArrowUpRight size={14} /></button></div>
            </div>
          </section>
        );
      case 'old-money':
        return (
          <section className="aveart-world-hero-template aveart-world-hero-heritage">
            <div className="aveart-world-heritage-top"><span>THE TIMELESS EDIT / EST. AVEART</span><span>03 — OLD MONEY</span></div>
            <div className="aveart-world-heritage-frame">
              {image(theme.heroImage, 'Old Money fashion editorial', 'aveart-world-hero-image', theme.imagePosition)}
              <span className="aveart-world-heritage-image-note">CLASSIC PROPORTIONS / ENDURING STYLE</span>
            </div>
            <div className="aveart-world-heritage-copy">
              <p className="aveart-world-kicker">TIMELESS BY NATURE</p>
              <h1>Quiet<br /><em>sophistication.</em></h1>
              <p>{theme.description}</p>
              <button type="button" className="aveart-world-text-link" onClick={scrollToProducts}>Explore the collection <ArrowRight size={15} /></button>
              <span className="aveart-world-heritage-seal">A<br />V</span>
            </div>
            <div className="aveart-world-heritage-bottom"><span>THE ART OF DRESSING WELL</span><span>CLASSIC PIECES · LASTING PRESENCE</span></div>
          </section>
        );
      case 'y2k':
        return (
          <section className="aveart-world-hero-template aveart-world-hero-y2k">
            <div className="aveart-world-y2k-top"><span>AVEART / STYLE EDITION 04</span><span>PAST, PRESENT, PLAYFUL</span></div>
            <div className="aveart-world-y2k-title"><p className="aveart-world-kicker">A LITTLE NOSTALGIA</p><h1>A new kind<br />of <em>nostalgia.</em></h1><p>{theme.description}</p></div>
            <div className="aveart-world-y2k-collage">
              <div className="aveart-world-y2k-main">{image(theme.heroImage, 'Y2K fashion editorial', 'aveart-world-hero-image', theme.imagePosition)}<span>THE NEW THROWBACK</span></div>
              <div className="aveart-world-y2k-detail">{image(theme.detailImage, 'Y2K style detail', 'aveart-world-side-image')}<span>SHINE / SHAPE / PLAY</span></div>
              <span className="aveart-world-y2k-orbit" aria-hidden="true">Y2K</span>
              <button type="button" onClick={scrollToProducts}>Explore the edit <ArrowUpRight size={15} /></button>
            </div>
          </section>
        );
      case 'elegant-chic':
        return (
          <section className="aveart-world-hero-template aveart-world-hero-elegant">
            <div className="aveart-world-elegant-image-wrap">
              {image(theme.heroImage, 'Elegant Chic fashion editorial', 'aveart-world-hero-image', theme.imagePosition)}
              <span>05 / MODERN REFINEMENT</span>
              <div className="aveart-world-elegant-inset">{image(theme.detailImage, 'Elegant Chic detail', 'aveart-world-side-image')}</div>
            </div>
            <div className="aveart-world-elegant-copy">
              <p className="aveart-world-kicker">AVEART / ELEGANT CHIC</p>
              <span className="aveart-world-index-mark">A STUDY IN MODERN FEMININITY</span>
              <h1>Elegance,<br /><em>made current.</em></h1>
              <p>{theme.description}</p>
              <button type="button" className="aveart-world-primary" onClick={scrollToProducts}>Discover refined pieces <ArrowRight size={15} /></button>
              <span className="aveart-world-elegant-note">POLISHED, NEVER PREDICTABLE</span>
            </div>
          </section>
        );
      case 'casual':
        return (
          <section className="aveart-world-hero-template aveart-world-hero-casual">
            <div className="aveart-world-casual-photo">
              {image(theme.heroImage, 'Casual fashion editorial', 'aveart-world-hero-image', theme.imagePosition)}
              <span className="aveart-world-casual-photo-note">THE EVERYDAY EDIT / 06</span>
            </div>
            <div className="aveart-world-casual-panel">
              <p className="aveart-world-kicker">MADE FOR EVERY DAY</p>
              <h1>Easy<br /><em>does it.</em></h1>
              <p>{theme.description}</p>
              <div className="aveart-world-casual-rule"><span>COMFORT</span><i /><span>VERSATILITY</span><i /><span>EASE</span></div>
              <button type="button" className="aveart-world-text-link" onClick={scrollToProducts}>Find your everyday pieces <ArrowRight size={15} /></button>
            </div>
            <div className="aveart-world-casual-detail">{image(theme.detailImage, 'Casual wardrobe detail', 'aveart-world-side-image')}<span>COMBINATIONS THAT FEEL NATURAL</span></div>
          </section>
        );
      case 'business-casual':
        return (
          <section className="aveart-world-hero-template aveart-world-hero-business">
            <div className="aveart-world-business-heading">
              <p className="aveart-world-kicker">AVEART / BUSINESS CASUAL</p>
              <span className="aveart-world-index-mark">07 — MODERN WORKWEAR</span>
              <h1>Sharp, without<br /><em>the effort.</em></h1>
              <p>{theme.description}</p>
              <button type="button" className="aveart-world-primary" onClick={scrollToProducts}>Shop the edit <ArrowRight size={15} /></button>
            </div>
            <div className="aveart-world-business-image">
              {image(theme.heroImage, 'Business Casual tailoring editorial', 'aveart-world-hero-image', theme.imagePosition)}
              <span>STRUCTURE / SOFTNESS / MOVEMENT</span>
            </div>
            <div className="aveart-world-business-rail"><span>THE WORKDAY, RECONSIDERED</span><b>07</b><span>PIECES THAT MOVE WITH YOU</span></div>
            <div className="aveart-world-business-foot"><span>01 / SOFT TAILORING</span><span>02 / SMART SEPARATES</span><span>03 / EVERYDAY POLISH</span></div>
          </section>
        );
      case 'sporty':
      default:
        return (
          <section className="aveart-world-hero-template aveart-world-hero-sport">
            <div className="aveart-world-sport-top"><span>AVEART / SPORTY</span><span>08 / MOVE YOUR WAY</span></div>
            <div className="aveart-world-sport-copy">
              <p className="aveart-world-kicker">ACTIVE ENERGY / EVERYDAY FUNCTION</p>
              <h1>Built for<br /><em>the in-between.</em></h1>
              <p>{theme.description}</p>
              <button type="button" className="aveart-world-primary" onClick={scrollToProducts}>Explore active essentials <ArrowRight size={15} /></button>
              <div className="aveart-world-sport-stats"><span><b>01</b> MOVE</span><span><b>02</b> RESET</span><span><b>03</b> REPEAT</span></div>
            </div>
            <div className="aveart-world-sport-image">
              {image(theme.heroImage, 'Sporty fashion editorial', 'aveart-world-hero-image', theme.imagePosition)}
              <div className="aveart-world-sport-image-detail">{image(theme.detailImage, 'Sporty wardrobe detail', 'aveart-world-side-image')}</div>
            </div>
          </section>
        );
    }
  };

  const renderStory = () => {
    switch (theme.slug) {
      case 'minimalist':
        return (
          <section id="aveart-style-story" className="aveart-world-story-template aveart-world-story-minimal">
            <div className="aveart-world-story-number">02 / A MORE CONSIDERED WAY TO DRESS</div>
            <div><p className="aveart-world-kicker">THE MINIMALIST POINT OF VIEW</p><h2>Less noise.<br /><em>More intention.</em></h2></div>
            <p>{theme.storyCopy}</p>
            <div className="aveart-world-story-image">{image(theme.detailImage, 'Minimalist wardrobe detail', 'aveart-world-side-image')}<span>FORM FOLLOWS FEELING</span></div>
            <div className="aveart-world-feature-tags">{theme.featuredCategories.map((item) => <span key={item}>{item}</span>)}</div>
          </section>
        );
      case 'streetwear':
        return (
          <section id="aveart-style-story" className="aveart-world-story-template aveart-world-story-street">
            <div className="aveart-world-street-story-title"><p className="aveart-world-kicker">THE CITY IS A CANVAS</p><h2>Own your<br /><em>space.</em></h2></div>
            <div className="aveart-world-street-story-copy"><span>THE STREETWEAR POINT OF VIEW / 02</span><p>{theme.storyCopy}</p><div className="aveart-world-feature-tags">{theme.featuredCategories.map((item) => <span key={item}>{item}</span>)}</div></div>
            {image(theme.detailImage, 'Streetwear style details', 'aveart-world-story-photo')}
          </section>
        );
      case 'old-money':
        return (
          <section id="aveart-style-story" className="aveart-world-story-template aveart-world-story-heritage">
            <div className="aveart-world-heritage-story-line"><span>THE OLD MONEY POINT OF VIEW</span><i /><span>03 / 08</span></div>
            <h2>An appreciation<br />for <em>the enduring.</em></h2>
            <p>{theme.storyCopy}</p>
            <div className="aveart-world-feature-tags">{theme.featuredCategories.map((item) => <span key={item}>{item}</span>)}</div>
            <span className="aveart-world-heritage-quote">“Style is remembered<br />for its restraint.”</span>
          </section>
        );
      case 'y2k':
        return (
          <section id="aveart-style-story" className="aveart-world-story-template aveart-world-story-y2k">
            <div className="aveart-world-y2k-story-top"><p className="aveart-world-kicker">THE Y2K POINT OF VIEW</p><span>THEN MEETS NOW</span></div>
            <div className="aveart-world-y2k-story-card"><h2>Playful<br /><em>by nature.</em></h2><p>{theme.storyCopy}</p><div className="aveart-world-feature-tags">{theme.featuredCategories.map((item) => <span key={item}>{item}</span>)}</div></div>
            <div className="aveart-world-y2k-story-image">{image(theme.detailImage, 'Y2K editorial detail', 'aveart-world-side-image')}<span>04 / THE NEW THROWBACK</span></div>
          </section>
        );
      case 'elegant-chic':
        return (
          <section id="aveart-style-story" className="aveart-world-story-template aveart-world-story-elegant">
            <div className="aveart-world-elegant-story-image">{image(theme.detailImage, 'Elegant Chic details', 'aveart-world-side-image')}<span>DETAILS THAT MAKE THE LOOK</span></div>
            <div className="aveart-world-elegant-story-copy"><p className="aveart-world-kicker">THE ELEGANT CHIC POINT OF VIEW</p><h2>Polished,<br /><em>never predictable.</em></h2><p>{theme.storyCopy}</p><div className="aveart-world-feature-tags">{theme.featuredCategories.map((item) => <span key={item}>{item}</span>)}</div></div>
          </section>
        );
      case 'casual':
        return (
          <section id="aveart-style-story" className="aveart-world-story-template aveart-world-story-casual">
            <div><p className="aveart-world-kicker">THE CASUAL POINT OF VIEW</p><h2>Everyday,<br /><em>thoughtfully done.</em></h2></div>
            <div className="aveart-world-casual-story-copy"><p>{theme.storyCopy}</p><div className="aveart-world-feature-tags">{theme.featuredCategories.map((item) => <span key={item}>{item}</span>)}</div><button type="button" className="aveart-world-text-link" onClick={scrollToProducts}>Explore everyday dressing <ArrowRight size={15} /></button></div>
            <div className="aveart-world-casual-story-photo">{image(theme.detailImage, 'Casual style details', 'aveart-world-side-image')}</div>
          </section>
        );
      case 'business-casual':
        return (
          <section id="aveart-style-story" className="aveart-world-story-template aveart-world-story-business">
            <div className="aveart-world-business-story-head"><p className="aveart-world-kicker">THE BUSINESS CASUAL POINT OF VIEW</p><h2>A more relaxed<br /><em>kind of polish.</em></h2></div>
            <p>{theme.storyCopy}</p>
            <div className="aveart-world-business-pillars">{theme.featuredCategories.map((item, index) => <div key={item}><span>0{index + 1}</span><strong>{item}</strong><ArrowUpRight size={15} /></div>)}</div>
          </section>
        );
      case 'sporty':
      default:
        return (
          <section id="aveart-style-story" className="aveart-world-story-template aveart-world-story-sport">
            <div className="aveart-world-sport-story-head"><p className="aveart-world-kicker">THE SPORTY POINT OF VIEW</p><h2>Made to move<br /><em>through the day.</em></h2></div>
            <div className="aveart-world-sport-story-copy"><p>{theme.storyCopy}</p><div className="aveart-world-feature-tags">{theme.featuredCategories.map((item) => <span key={item}>{item}</span>)}</div></div>
            <div className="aveart-world-sport-steps"><span>MOVE</span><i /><span>LIVE</span><i /><span>REPEAT</span></div>
          </section>
        );
    }
  };

  const renderCategoryNavigation = () => {
    const actualCategories = categories.filter((item) => item !== 'all').slice(0, 6);
    const hasActualCategories = actualCategories.length > 0;
    const items = hasActualCategories ? actualCategories : theme.featuredCategories;
    return (
      <section className="aveart-world-category-editorial" aria-label={theme.title + ' featured categories'}>
        <div className="aveart-world-category-editorial-head">
          <p className="aveart-world-kicker">THE DETAILS THAT DEFINE THIS EDIT</p>
          <h2>Explore the<br /><em>building blocks.</em></h2>
          <p>{theme.categoryIntro}</p>
        </div>
        <div className="aveart-world-category-editorial-list">
          {items.map((item, index) => (
            hasActualCategories ? (
              <button key={item} type="button" onClick={() => { setSearch(''); setCategory(item); scrollToProducts(); }}>
                <span>0{index + 1}</span><strong>{item}</strong><ArrowUpRight size={16} />
              </button>
            ) : (
              <div key={item} className="aveart-world-category-label">
                <span>0{index + 1}</span><strong>{item}</strong><span className="aveart-world-category-label-mark" aria-hidden="true">✳</span>
              </div>
            )
          ))}
          <button type="button" className="aveart-world-category-all" onClick={() => { setSearch(''); setCategory('all'); scrollToProducts(); }}>
            <span>↗</span><strong>Browse every piece</strong><ArrowRight size={16} />
          </button>
        </div>
      </section>
    );
  };

  const renderLookbook = () => (
    <section id="aveart-style-lookbook" className={'aveart-world-lookbook-template aveart-world-lookbook-' + theme.layout + ' aveart-world-lookbook-' + theme.slug}>
      <div className="aveart-world-lookbook-heading">
        <div><p className="aveart-world-kicker">A WAY TO WEAR IT / {theme.title.toUpperCase()}</p><h2>{theme.slug === 'minimalist' ? <>A study in<br /><em>considered style.</em></> : theme.slug === 'streetwear' ? <>The look is<br /><em>the attitude.</em></> : theme.slug === 'old-money' ? <>The art of<br /><em>understatement.</em></> : theme.slug === 'y2k' ? <>A little more<br /><em>personality.</em></> : theme.slug === 'elegant-chic' ? <>The finishing<br /><em>touch.</em></> : theme.slug === 'casual' ? <>Naturally<br /><em>put together.</em></> : theme.slug === 'business-casual' ? <>Made for every<br /><em>part of your day.</em></> : <>Find your<br /><em>own rhythm.</em></>}</h2></div>
        <p>{theme.storyCopy}</p>
      </div>
      <div className="aveart-world-lookbook-images">
        <figure className="aveart-world-lookbook-image-main">{image(theme.detailImage, theme.title + ' lookbook detail', 'aveart-world-side-image')}<figcaption><span>01 / THE MOOD</span><strong>{theme.title}, considered.</strong></figcaption></figure>
        <figure className="aveart-world-lookbook-image-side">{image(theme.heroImage, theme.title + ' style expression', 'aveart-world-side-image', theme.imagePosition)}<figcaption><span>02 / THE EXPRESSION</span><strong>{theme.tagline}</strong></figcaption></figure>
      </div>
      <button type="button" className="aveart-world-lookbook-shop" onClick={scrollToProducts}>Shop the pieces <ArrowRight size={15} /></button>
    </section>
  );

  const renderCollection = () => (
    <section id="aveart-style-products" className={'aveart-world-collection-template aveart-world-products-' + theme.layout + ' aveart-world-products-' + theme.slug}>
      <div className="aveart-world-collection-heading">
        <div>
          <p className="aveart-world-kicker">THE {theme.title.toUpperCase()} COLLECTION</p>
          <h2>Selected for<br /><em>this point of view.</em></h2>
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
        <div className="aveart-style-product-grid">{[1, 2, 3, 4].map((index) => <div key={index} className="aveart-style-skeleton" />)}</div>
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
  );

  return (
    <div
      className={'aveart-style-page aveart-style-page--' + theme.slug + ' aveart-style-page--distinct'}
      data-style={theme.slug}
      data-layout={theme.layout}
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
      <div className="aveart-style-world-index aveart-style-world-index--distinct">
        <button type="button" onClick={() => onNavigate('home')}>← AVEART MAIN STORE</button>
        <span>STYLE EDITION / 0{styleIndex + 1} OF 08</span>
        <button type="button" onClick={() => onNavigate('styles')}>Explore all worlds <ArrowUpRight size={13} /></button>
      </div>

      {renderHero()}

      <nav className="aveart-world-section-nav" aria-label={theme.title + ' sections'}>
        <span>EXPLORE {theme.title.toUpperCase()}</span>
        <button type="button" onClick={scrollToStory}>The point of view</button>
        <button type="button" onClick={scrollToProducts}>Shop the edit</button>
        <button type="button" onClick={scrollToLookbook}>Lookbook</button>
        <button type="button" onClick={() => onNavigate('catalog')}>Full collection <ArrowUpRight size={13} /></button>
      </nav>

      {renderStory()}
      {renderCategoryNavigation()}
      {['y2k', 'streetwear', 'sporty'].includes(theme.slug) ? <>{renderCollection()}{renderLookbook()}</> : <>{renderLookbook()}{renderCollection()}</>}

      <section className="aveart-world-next-template">
        <div><p className="aveart-world-kicker">THE AVEART STYLE EDITION</p><h2>One wardrobe.<br /><em>More than one point of view.</em></h2><p>Move between distinct style destinations, all connected by the AVEART collection.</p></div>
        <div className="aveart-world-next-links">
          {FASHION_STYLES.filter((style) => style.slug !== theme.slug).slice(0, 4).map((style) => (
            <button key={style.slug} type="button" onClick={() => onNavigate('style', style.slug)}>
              <span>{style.title}</span><ArrowUpRight size={15} />
            </button>
          ))}
          <button type="button" className="aveart-world-all-styles" onClick={() => onNavigate('styles')}>Explore all style worlds <ArrowRight size={15} /></button>
        </div>
      </section>
    </div>
  );
};
