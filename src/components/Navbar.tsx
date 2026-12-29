import React, { useState } from 'react';
import { Search, ShoppingCart, User as UserIcon, Shield, X, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { Logo } from './Logo.tsx';
import { getFashionStyle } from '../data/styleThemes.ts';

interface NavbarProps {
  currentView: string;
  currentParam?: string;
  styleSlug?: string;
  onNavigate: (view: string, param?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentView, currentParam, styleSlug, onNavigate }) => {
  const { user } = useAuth();
  const { openDrawer, totalItemCount } = useCart();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const activeStyle = getFashionStyle(styleSlug) || (currentView === 'style' ? getFashionStyle(currentParam) : undefined);
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onNavigate('catalog', searchQuery.trim());
      setIsSearchOpen(false);
    }
  };

  const isStaff = user?.role === 'admin' || user?.role === 'store_manager';
  const isShopActive = currentView.startsWith('catalog') || currentView === 'product';
  const standardNavItems = [
    { label: 'Home', view: 'home', active: currentView === 'home' },
    { label: 'Shop all', view: 'catalog', active: isShopActive },
    { label: 'Styles', view: 'styles', active: currentView === 'styles' || currentView === 'style' },
    { label: 'Women', view: 'catalog_gender', param: 'women', active: currentView === 'catalog_gender' && currentParam === 'women' },
    { label: 'Men', view: 'catalog_gender', param: 'men', active: currentView === 'catalog_gender' && currentParam === 'men' },
    { label: 'Our story', view: 'atelier', active: currentView === 'atelier' },
    { label: 'Delivery', view: 'policy', param: 'shipping', active: currentView === 'policy' && (!currentParam || currentParam === 'shipping') },
  ];
  const styleNavItems = activeStyle ? [
    { label: 'The edit', view: 'style', param: activeStyle.slug, active: currentView === 'style' },
    { label: 'Shop all', view: 'catalog', active: isShopActive },
    { label: 'All styles', view: 'styles', active: false },
    { label: 'Women', view: 'catalog_gender', param: 'women', active: currentView === 'catalog_gender' && currentParam === 'women' },
    { label: 'Men', view: 'catalog_gender', param: 'men', active: currentView === 'catalog_gender' && currentParam === 'men' },
  ] : [];
  const navItems = activeStyle ? styleNavItems : standardNavItems;

  const renderNavItems = (mobile = false) => (
    <>
      {navItems.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={() => onNavigate(item.view, item.param)}
          aria-current={item.active ? 'page' : undefined}
          className={(activeStyle ? 'aveart-style-nav-link ' : 'relative shrink-0 py-3 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer ') +
            (item.active ? 'aveart-nav-active' : 'aveart-nav-idle') + (mobile ? ' px-1' : '')}
        >
          {item.label}
          {item.active && <span className="aveart-style-nav-indicator" />}
        </button>
      ))}
    </>
  );

  return (
    <>
      {activeStyle ? (
        <div className="aveart-style-promo" data-style={activeStyle.slug}>
          <span>Complimentary delivery in South Africa</span>
          <i aria-hidden="true" />
          <span>{activeStyle.title} / Style Edition</span>
          <button type="button" onClick={() => onNavigate('styles')}>Explore all worlds <ArrowUpRight size={12} /></button>
        </div>
      ) : (
        <div className="w-full bg-black px-3 py-2 text-center text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
          <span>Free delivery in South Africa</span>
          <span className="mx-2 text-white/50">·</span>
          <span className="text-white/75">Discover the new season</span>
        </div>
      )}

      <header className={activeStyle ? 'aveart-style-global-header' : 'sticky top-0 z-40 w-full border-b border-[#e9e9e6] bg-white/95 shadow-[0_2px_12px_rgba(0,0,0,0.035)] backdrop-blur-md'} data-style={activeStyle?.slug}>
        <div className={activeStyle ? 'aveart-style-header-main' : 'mx-auto flex min-h-[66px] w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:min-h-[76px] sm:px-7 lg:px-10'}>
          <button
            type="button"
            onClick={() => onNavigate(activeStyle ? 'style' : 'home', activeStyle?.slug)}
            aria-label={activeStyle ? activeStyle.title + ' style home' : 'AVEART home'}
            className={activeStyle ? 'aveart-style-brand' : 'group flex shrink-0 items-center gap-2 text-left text-black transition-opacity hover:opacity-70'}
          >
            <Logo size="clamp(36px, 3vw, 48px)" className="h-auto max-h-[30px] sm:max-h-[34px] object-contain" />
            <span>AVEART</span>
            {activeStyle && <small>{activeStyle.title}</small>}
          </button>

          <nav aria-label={activeStyle ? activeStyle.title + ' navigation' : 'Main navigation'} className={activeStyle ? 'aveart-style-main-nav' : 'hidden items-center gap-7 lg:flex xl:gap-9'}>
            {renderNavItems()}
          </nav>

          <div className={activeStyle ? 'aveart-style-header-actions' : 'ml-auto flex shrink-0 items-center gap-1 sm:gap-2'}>
            <button type="button" onClick={() => setIsSearchOpen(true)} aria-label="Search catalog" title="Search" className={activeStyle ? 'aveart-style-icon-button' : 'flex h-10 w-10 items-center justify-center rounded-full text-[#343434] transition-colors hover:bg-[#f4f4f1] hover:text-black'}>
              <Search className="h-[19px] w-[19px]" strokeWidth={1.7} />
            </button>

            {isStaff && (
              <button type="button" onClick={() => onNavigate('admin')} aria-label="Admin Hub" title="Admin Hub" className={activeStyle ? 'aveart-style-admin-link' : 'flex h-10 items-center gap-1.5 rounded-full border px-3 text-[10px] font-bold uppercase tracking-wide transition-colors border-[#e4e4e0] text-[#454545] hover:border-black hover:text-black'}>
                <Shield className="h-4 w-4" /><span className="hidden xl:inline">Admin</span>
              </button>
            )}

            <button type="button" onClick={() => onNavigate('account')} aria-label="Customer account" title="Account" className={activeStyle ? 'aveart-style-icon-button' : 'flex h-10 w-10 items-center justify-center rounded-full text-[#343434] transition-colors hover:bg-[#f4f4f1] hover:text-black'}>
              <UserIcon className="h-[19px] w-[19px]" strokeWidth={1.7} />
            </button>

            <button type="button" onClick={openDrawer} aria-label={'Shopping bag, ' + totalItemCount + ' items'} title="Shopping bag" className={activeStyle ? 'aveart-style-bag-button' : 'relative flex h-10 items-center justify-center gap-2 rounded-full px-2.5 text-[#343434] transition-colors hover:bg-[#f4f4f1] hover:text-black sm:px-3'}>
              <ShoppingCart className="h-[19px] w-[19px]" strokeWidth={1.7} />
              <span className={activeStyle ? 'aveart-style-bag-word' : 'hidden text-[10px] font-semibold uppercase tracking-[0.1em] xl:inline'}>Bag</span>
              {totalItemCount > 0 && <span className={activeStyle ? 'aveart-style-bag-count' : 'absolute right-0 top-0 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-black px-1 text-[9px] font-bold text-white'}>{totalItemCount}</span>}
            </button>
          </div>
        </div>

        <nav aria-label="Mobile navigation" className={activeStyle ? 'aveart-style-mobile-nav' : 'border-t border-[#f0f0ed] lg:hidden'}>
          <div className={activeStyle ? 'aveart-style-mobile-nav-inner' : 'mx-auto flex w-full max-w-[1440px] items-center justify-center gap-5 overflow-x-auto px-4 scrollbar-none sm:gap-8'}>
            {renderNavItems(true)}
          </div>
        </nav>
      </header>

      {isSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-20 backdrop-blur-sm sm:pt-28"
          role="dialog"
          aria-modal="true"
          aria-labelledby="aveart-search-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsSearchOpen(false);
          }}
        >
          <div className="w-full max-w-[620px] rounded-sm border border-[#e8e8e4] bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between border-b border-[#ededeb] pb-4">
              <div>
                <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-[#777]">AVEART / Find your style</p>
                <h2 id="aveart-search-title" className="text-lg font-semibold tracking-tight text-black">Search the collection</h2>
              </div>
              <button type="button" onClick={() => setIsSearchOpen(false)} aria-label="Close search" className="flex h-9 w-9 items-center justify-center rounded-full text-[#666] transition-colors hover:bg-[#f3f3f0] hover:text-black">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSearchSubmit} className="mt-5 flex gap-2">
              <input type="text" autoFocus placeholder="Search clothing, shoes and accessories..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="min-w-0 flex-1 border border-[#deded9] bg-[#fafaf8] px-4 py-3 text-sm text-black placeholder:text-[#999] focus:border-black focus:outline-none" />
              <button type="submit" className="bg-black px-5 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#333]">Search</button>
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-[11px] text-[#666]">
              <span className="mr-1 font-semibold text-black">Popular:</span>
              {['Linen Blazer', 'Dresses', 'Denim', 'Cotton Shirt', 'Knitwear'].map((term) => (
                <button key={term} type="button" onClick={() => { setSearchQuery(term); onNavigate('catalog', term); setIsSearchOpen(false); }} className="border border-[#e7e7e3] px-3 py-1.5 text-[#555] transition-colors hover:border-black hover:text-black">
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
