import React, { useState, useEffect } from 'react';
import { SlidersHorizontal, RotateCcw, Search, ArrowRight } from 'lucide-react';
import { Product, Category } from '../types/index.ts';
import { ProductCard } from '../components/ProductCard.tsx';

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
      if (Array.isArray(data) || Array.isArray(data?.products) || Array.isArray(data?.data)) return response;
      lastError = new Error('Product API returned an invalid catalogue response');
    } catch (error: any) {
      if (error?.name === 'AbortError') throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Unable to load AVEART products');
}

interface CatalogViewProps {
  initialCategory?: string;
  initialGender?: 'women' | 'men' | 'accessories' | 'all';
  initialSearch?: string;
  initialSale?: boolean;
  onSelectProduct: (slug: string) => void;
  onBuyNow: () => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  initialCategory,
  initialGender,
  initialSearch,
  initialSale,
  onSelectProduct,
  onBuyNow,
}) => {
  const initialProductsKey = 'aveart:catalog:v1:' + (typeof window !== 'undefined' ? window.location.search : '');
  const [products, setProducts] = useState<Product[]>(() => {
    try { const value = localStorage.getItem(initialProductsKey); const parsed = value ? JSON.parse(value) : []; return Array.isArray(parsed) ? parsed.filter((product: any) => hasProductImage(product)) : []; }
    catch { return []; }
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(() => {
    try { return !Array.isArray(JSON.parse(localStorage.getItem(initialProductsKey) || 'null')); }
    catch { return true; }
  });

  // Filters state
  const [selectedGender, setSelectedGender] = useState<string>(initialGender || 'all');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'all');
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch || '');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [onlySale, setOnlySale] = useState<boolean>(initialSale || false);
  const [sortOption, setSortOption] = useState<string>('featured');
  const [priceRange, setPriceRange] = useState<string>('all');

  useEffect(() => {
    fetch('/api/categories')
      .then((r) => r.json())
      .then((data) => setCategories(data))
      .catch((err) => console.error('Error fetching categories:', err));
  }, []);

  useEffect(() => {
    if (initialGender) setSelectedGender(initialGender);
    if (initialCategory) setSelectedCategory(initialCategory);
    if (initialSearch) setSearchQuery(initialSearch);
    if (initialSale) setOnlySale(true);
  }, [initialGender, initialCategory, initialSearch, initialSale]);

  useEffect(() => {
    setLoading(true);

    const params = new URLSearchParams();
    if (selectedGender && selectedGender !== 'all') {
      if (selectedGender === 'accessories') {
        params.append('category', 'accessories');
      } else {
        params.append('gender', selectedGender);
      }
    }
    if (selectedCategory && selectedCategory !== 'all') {
      params.append('category', selectedCategory);
    }
    if (searchQuery.trim()) {
      params.append('search', searchQuery.trim());
    }
    if (inStockOnly) {
      params.append('inStockOnly', 'true');
    }
    if (onlySale) {
      params.append('onSale', 'true');
    }
    if (sortOption) {
      params.append('sort', sortOption);
    }

    if (priceRange === 'under1000') {
      params.append('maxPrice', '1000');
    } else if (priceRange === '1000to2500') {
      params.append('minPrice', '1000');
      params.append('maxPrice', '2500');
    } else if (priceRange === 'above2500') {
      params.append('minPrice', '2500');
    }

    const requestUrl = `/api/products?${params.toString()}`;
    const cacheKey = 'aveart:catalog:v1:' + requestUrl;
    try {
      const cached = localStorage.getItem(cacheKey);
      const parsed = cached ? JSON.parse(cached) : null;
      if (Array.isArray(parsed)) { setProducts(parsed.filter((product: any) => hasProductImage(product))); setLoading(false); }
    } catch {}
    const controller = new AbortController();
    fetchProductsWithFallback(requestUrl, controller.signal)
      .then((r) => {
        if (!r.ok) throw new Error(`Product catalogue returned HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        const liveProducts = Array.isArray(data)
          ? data
          : Array.isArray(data?.products)
          ? data.products
          : Array.isArray(data?.data)
          ? data.data
          : [];
        const productsWithImages = liveProducts.filter((product: any) => hasProductImage(product));
        try { localStorage.setItem(cacheKey, JSON.stringify(productsWithImages)); } catch {}
        setProducts(productsWithImages);
      })
      .catch((err) => { if (err?.name !== 'AbortError') console.error('Failed to load products:', err); })
      .finally(() => { setLoading(false); });
    return () => { controller.abort(); };
  }, [selectedGender, selectedCategory, searchQuery, inStockOnly, onlySale, sortOption, priceRange]);

  const resetFilters = () => {
    setSelectedGender('all');
    setSelectedCategory('all');
    setSearchQuery('');
    setInStockOnly(false);
    setOnlySale(false);
    setPriceRange('all');
    setSortOption('featured');
  };

  const hasActiveFilters =
    selectedGender !== 'all' ||
    selectedCategory !== 'all' ||
    searchQuery.trim() !== '' ||
    inStockOnly ||
    onlySale ||
    priceRange !== 'all';

  const departmentTabs = [
    { value: 'all', label: 'All pieces' },
    { value: 'women', label: 'Women' },
    { value: 'men', label: 'Men' },
    { value: 'accessories', label: 'Accessories' },
  ];

  return (
    <div className="aveart-storefront-catalog">
      <section className="aveart-catalog-intro">
        <div>
          <span className="aveart-kicker">AVEART / THE COLLECTION</span>
          <h1>{selectedGender === 'women' ? "Women's edit" : selectedGender === 'men' ? "Men's edit" : selectedGender === 'accessories' ? 'Accessories' : onlySale ? 'The sale edit' : 'Find your favourites.'}</h1>
          <p>Explore considered pieces for everyday style. All prices are shown in South African Rand (ZAR).</p>
        </div>
        <div className="aveart-catalog-count"><strong>{products.length.toLocaleString('en-ZA')}</strong><span>pieces to explore</span></div>
      </section>

      <section className="aveart-catalog-controls">
        <div className="aveart-catalog-departments">
          {departmentTabs.map((tab) => (
            <button key={tab.value} type="button" className={selectedGender === tab.value && !onlySale ? 'is-active' : ''}
              onClick={() => { setSelectedGender(tab.value); setSelectedCategory('all'); setOnlySale(false); }}>
              {tab.label}
            </button>
          ))}
          <button type="button" className={onlySale ? 'is-active aveart-sale-tab' : 'aveart-sale-tab'}
            onClick={() => { setOnlySale(true); setSelectedGender('all'); }}>
            Sale
          </button>
        </div>

        <div className="aveart-catalog-toolbar">
          <label className="aveart-catalog-search">
            <Search size={17}/>
            <input type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search by name, colour or style..." aria-label="Search catalogue"/>
            {searchQuery && <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search">×</button>}
          </label>

          <label className="aveart-catalog-select">
            <span>Category</span>
            <select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)}>
              <option value="all">All categories</option>
              {categories.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}
            </select>
          </label>

          <label className="aveart-catalog-select">
            <span>Price</span>
            <select value={priceRange} onChange={(event) => setPriceRange(event.target.value)}>
              <option value="all">All prices</option>
              <option value="under1000">Under R 1,000</option>
              <option value="1000to2500">R 1,000 – R 2,500</option>
              <option value="above2500">Over R 2,500</option>
            </select>
          </label>

          <label className="aveart-catalog-select">
            <span>Sort</span>
            <select value={sortOption} onChange={(event) => setSortOption(event.target.value)}>
              <option value="featured">Featured</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="newest">New arrivals</option>
            </select>
          </label>

          <label className="aveart-stock-toggle">
            <input type="checkbox" checked={inStockOnly} onChange={(event) => setInStockOnly(event.target.checked)}/>
            <span>In stock</span>
          </label>
        </div>

        {hasActiveFilters && (
          <div className="aveart-catalog-active-filters">
            <span>Filters applied</span>
            <button type="button" onClick={resetFilters}><RotateCcw size={13}/> Clear all</button>
          </div>
        )}
      </section>

      <div className="aveart-catalog-results"><span>Showing <strong>{products.length}</strong> {products.length === 1 ? 'piece' : 'pieces'}</span><span>South Africa · ZAR</span></div>

      {loading ? (
        <div className="aveart-catalog-grid">
          {[1,2,3,4,5,6,7,8].map((item) => <div key={item} className="aveart-product-placeholder"/> )}
        </div>
      ) : products.length === 0 ? (
        <div className="aveart-catalog-empty">
          <span className="aveart-catalog-empty-mark">A.</span>
          <h2>No pieces found.</h2>
          <p>Try a different search or remove some filters to explore the collection.</p>
          <button type="button" onClick={resetFilters} className="aveart-button-dark">Clear filters <ArrowRight size={15}/></button>
        </div>
      ) : (
        <div className="aveart-catalog-grid">
          {products.map((product) => <ProductCard key={product.id} product={product} onSelect={onSelectProduct} onBuyNow={onBuyNow}/>)}
        </div>
      )}
    </div>
  );
};
