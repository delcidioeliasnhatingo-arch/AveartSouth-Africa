import React, { useState } from 'react';
import { Search, ShoppingCart, ShoppingBag, User as UserIcon, Home as HomeIcon, Shield, X, Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useWishlist } from '../utils/wishlist.ts';
import { Logo } from './Logo.tsx';

interface NavbarProps {
  currentView: string;
  currentParam?: string;
  onNavigate: (view: string, param?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentView, currentParam, onNavigate }) => {
  const { user } = useAuth();
  const { openDrawer, totalItemCount } = useCart();
  const wishlistSlugs = useWishlist();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onNavigate('catalog', searchQuery.trim());
      setIsSearchOpen(false);
    }
  };

  const isStaff = user?.role === 'admin' || user?.role === 'store_manager';
  const isShopActive = currentView.startsWith('catalog') || currentView === 'product';
  const navItems = [
    { label: 'Home', view: 'home', active: currentView === 'home' },
    { label: 'Shop all', view: 'catalog', active: isShopActive },
    { label: 'Women', view: 'catalog_gender', param: 'women', active: currentView === 'catalog_gender' && currentParam === 'women' },
    { label: 'Men', view: 'catalog_gender', param: 'men', active: currentView === 'catalog_gender' && currentParam === 'men' },
    { label: 'Our story', view: 'atelier', active: currentView === 'atelier' },
    { label: 'Delivery', view: 'policy', param: 'shipping', active: currentView === 'policy' && (!currentParam || currentParam === 'shipping') },
  ];

  const renderNavItems = (mobile = false) => (
    <>
      {navItems.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={() => onNavigate(item.view, item.param)}
          aria-current={item.active ? 'page' : undefined}
          className={`relative shrink-0 py-3 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer
            ${item.active ? 'text-black' : 'text-[#666861] hover:text-black'}
            ${mobile ? 'px-1' : 'px-0'}`}
        >
          {item.label}
          {item.active && <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-black" />}
        </button>
      ))}
    </>
  );

  return (
    <>
      <div className="aveart-announcement w-full bg-black px-3 py-2 text-center text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
        <span>Free delivery in South Africa</span>
        <span className="mx-2 text-white/50">·</span>
        <span className="text-white/75">Discover the new season</span>
      </div>

      <header className="aveart-site-header sticky top-0 z-40 w-full border-b border-[#e9e9e6] bg-white/95 shadow-[0_2px_12px_rgba(0,0,0,0.035)] backdrop-blur-md">
        <div className="aveart-site-header-row mx-auto flex min-h-[66px] w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:min-h-[76px] sm:px-7 lg:px-10">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label="AVEART home"
            className="group flex shrink-0 items-center gap-2 text-left text-black transition-opacity hover:opacity-70"
          >
            <Logo size="clamp(36px, 3vw, 48px)" className="h-auto max-h-[30px] sm:max-h-[34px] object-contain" />
            <span className="text-[17px] font-bold tracking-[0.12em] sm:text-[20px] sm:tracking-[0.15em]">AVEART</span>
          </button>

          <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex xl:gap-9">
            {renderNavItems()}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search catalog"
              title="Search"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#343434] transition-colors hover:bg-[#f4f4f1] hover:text-black"
            >
              <Search className="h-[19px] w-[19px]" strokeWidth={1.7} />
            </button>

            {isStaff && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                aria-label="Admin Hub"
                title="Admin Hub"
                className={`flex h-10 items-center gap-1.5 rounded-full border px-3 text-[10px] font-bold uppercase tracking-wide transition-colors
                  ${currentView === 'admin' ? 'border-black bg-black text-white' : 'border-[#e4e4e0] text-[#454545] hover:border-black hover:text-black'}`}
              >
                <Shield className="h-4 w-4" />
                <span className="hidden xl:inline">Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('account')}
              aria-label="Customer account"
              title="Account"
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors
                ${currentView === 'account' ? 'bg-[#f1f1ee] text-black' : 'text-[#343434] hover:bg-[#f4f4f1] hover:text-black'}`}
            >
              <UserIcon className="h-[19px] w-[19px]" strokeWidth={1.7} />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('wishlist')}
              aria-label={`Wishlist, ${wishlistSlugs.length} saved pieces`}
              title="Wishlist"
              className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors
                ${currentView === 'wishlist' ? 'bg-[#f1f1ee] text-black' : 'text-[#343434] hover:bg-[#f4f4f1] hover:text-black'}`}
            >
              <Heart
                className={`h-[19px] w-[19px] ${wishlistSlugs.length ? 'fill-[#C94F4F] text-[#C94F4F]' : ''}`}
                strokeWidth={1.7}
              />
              {wishlistSlugs.length > 0 && (
                <span className="absolute right-0 top-0 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#C94F4F] px-1 text-[9px] font-bold text-white">
                  {wishlistSlugs.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Shopping bag, ${totalItemCount} items`}
              title="Shopping bag"
              className="relative flex h-10 items-center justify-center gap-2 rounded-full px-2.5 text-[#343434] transition-colors hover:bg-[#f4f4f1] hover:text-black sm:px-3"
            >
              <ShoppingCart className="h-[19px] w-[19px]" strokeWidth={1.7} />
              <span className="hidden text-[10px] font-semibold uppercase tracking-[0.1em] xl:inline">Bag</span>
              {totalItemCount > 0 && (
                <span className="absolute right-0 top-0 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-black px-1 text-[9px] font-bold text-white">
                  {totalItemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {!['admin', 'checkout', 'confirmation', 'payment-return'].includes(currentView) && (
          <nav aria-label="Mobile navigation" className="aveart-mobile-bottom-nav lg:hidden">
            <button type="button" onClick={() => onNavigate('home')} aria-current={currentView === 'home' ? 'page' : undefined}>
              <HomeIcon size={20} strokeWidth={1.8} />
              <span>Home</span>
            </button>
            <button type="button" onClick={() => setIsSearchOpen(true)}>
              <Search size={20} strokeWidth={1.8} />
              <span>Search</span>
            </button>
            <button type="button" onClick={openDrawer} aria-label={`Cart, ${totalItemCount} items`}>
              <span className="aveart-mobile-cart-icon"><ShoppingBag size={20} strokeWidth={1.8} />{totalItemCount > 0 && <i>{totalItemCount}</i>}</span>
              <span>Cart</span>
            </button>
            <button type="button" onClick={() => onNavigate('account')} aria-current={currentView === 'account' ? 'page' : undefined}>
              <UserIcon size={20} strokeWidth={1.8} />
              <span>Profile</span>
            </button>
          </nav>
        )}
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
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                aria-label="Close search"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#666] transition-colors hover:bg-[#f3f3f0] hover:text-black"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSearchSubmit} className="mt-5 flex gap-2">
              <input
                type="text"
                autoFocus
                placeholder="Search clothing, shoes and accessories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-w-0 flex-1 border border-[#deded9] bg-[#fafaf8] px-4 py-3 text-sm text-black placeholder:text-[#999] focus:border-black focus:outline-none"
              />
              <button type="submit" className="bg-black px-5 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#333]">
                Search
              </button>
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-[11px] text-[#666]">
              <span className="mr-1 font-semibold text-black">Popular:</span>
              {['Linen Blazer', 'Dresses', 'Denim', 'Cotton Shirt', 'Knitwear'].map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setSearchQuery(term);
                    onNavigate('catalog', term);
                    setIsSearchOpen(false);
                  }}
                  className="border border-[#e7e7e3] px-3 py-1.5 text-[#555] transition-colors hover:border-black hover:text-black"
                >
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
