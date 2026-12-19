import React, { useState } from 'react';
import { Search, ShoppingBag, User as UserIcon, Shield, X, Menu, ArrowUpRight, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { Logo } from './Logo.tsx';

interface NavbarProps {
  currentView: string;
  onNavigate: (view: string, param?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentView, onNavigate }) => {
  const { user } = useAuth();
  const { openDrawer, totalItemCount } = useCart();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isStaff = user?.role === 'admin' || user?.role === 'store_manager';
  const navItems = [
    { label: 'New in', view: 'catalog_new', param: undefined },
    { label: 'Women', view: 'catalog_gender', param: 'women' },
    { label: 'Men', view: 'catalog_gender', param: 'men' },
    { label: 'Accessories', view: 'catalog_gender', param: 'accessories' },
    { label: 'Sale', view: 'catalog_sale', param: undefined },
    { label: 'The story', view: 'atelier', param: undefined },
  ];

  const navigate = (view: string, param?: string) => {
    onNavigate(view, param);
    setMobileMenuOpen(false);
    setIsSearchOpen(false);
  };

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (searchQuery.trim()) navigate('catalog', searchQuery.trim());
  };

  return (
    <>
      <div className="aveart-announcement-bar">
        <div className="aveart-announcement-inner">
          <span>Complimentary delivery across South Africa</span>
          <span className="aveart-announcement-divider" />
          <span>Secure checkout</span>
          <span className="aveart-announcement-divider" />
          <span>Style, your way</span>
        </div>
      </div>

      <header className="aveart-site-header">
        <div className="aveart-nav-shell">
          <button type="button" className="aveart-mobile-menu-trigger" onClick={() => setMobileMenuOpen((open) => !open)} aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={mobileMenuOpen}>
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>

          <button type="button" onClick={() => navigate('home')} className="aveart-nav-brand" aria-label="AVEART home">
            <Logo size="clamp(34px, 3.5vw, 48px)" className="aveart-nav-emblem" />
            <span>AVEART</span>
          </button>

          <nav className="aveart-desktop-nav" aria-label="Main navigation">
            <button type="button" onClick={() => navigate('home')} className={currentView === 'home' ? 'is-current' : ''}>Home</button>
            {navItems.map((item) => (
              <button key={item.label} type="button" onClick={() => navigate(item.view, item.param)}
                className={(currentView === item.view || (item.view === 'catalog_gender' && currentView === 'catalog')) ? 'is-current' : ''}>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="aveart-nav-actions">
            <button type="button" onClick={() => setIsSearchOpen(true)} className="aveart-search-trigger" aria-label="Search products">
              <Search size={17} /><span>Search the edit</span>
            </button>
            {isStaff && (
              <button type="button" onClick={() => navigate('admin')} className="aveart-nav-icon-button" aria-label="Admin hub" title="Admin Hub">
                <Shield size={19} />
              </button>
            )}
            <button type="button" onClick={() => navigate('account')} className={'aveart-nav-icon-button ' + (currentView === 'account' ? 'is-active' : '')} aria-label="Customer account" title="Account">
              <UserIcon size={19} />
            </button>
            <button type="button" onClick={openDrawer} className="aveart-bag-button" aria-label={'Shopping bag with ' + totalItemCount + ' items'}>
              <ShoppingBag size={19} /><span>Bag</span><b>{totalItemCount}</b>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="aveart-mobile-menu">
            <button type="button" onClick={() => navigate('home')} className={currentView === 'home' ? 'is-current' : ''}>Home <ArrowRight size={15}/></button>
            {navItems.map((item) => (
              <button key={item.label} type="button" onClick={() => navigate(item.view, item.param)}>
                {item.label}<ArrowRight size={15}/>
              </button>
            ))}
            <button type="button" onClick={() => navigate('track')}>Track an order <ArrowRight size={15}/></button>
            <button type="button" onClick={() => navigate('policy', 'shipping')}>Delivery & returns <ArrowRight size={15}/></button>
          </div>
        )}
      </header>

      {isSearchOpen && (
        <div className="aveart-search-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsSearchOpen(false); }}>
          <div className="aveart-search-panel" role="dialog" aria-modal="true" aria-label="Search AVEART">
            <div className="aveart-search-panel-heading">
              <div><span className="aveart-kicker">Find your next favourite</span><h2>Search the collection</h2></div>
              <button type="button" onClick={() => setIsSearchOpen(false)} aria-label="Close search"><X size={20}/></button>
            </div>
            <form onSubmit={handleSearchSubmit} className="aveart-search-form">
              <Search size={19}/>
              <input type="search" autoFocus placeholder="Try dresses, denim, linen, bags..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
              <button type="submit">Search <ArrowUpRight size={15}/></button>
            </form>
            <div className="aveart-search-trending">
              <span>Popular searches</span>
              {['Dresses', 'Matching sets', 'Sneakers', 'Bags'].map((term) => (
                <button key={term} type="button" onClick={() => { setSearchQuery(term); navigate('catalog', term); }}>{term}</button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
