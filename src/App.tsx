import React, { useState, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext.tsx';
import { CartProvider, useCart } from './context/CartContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Order } from './types/index.ts';
import { CookieConsent } from './components/CookieConsent.tsx';
import { trackStoreActivity } from './utils/storeActivity.ts';
import { getFashionStyle } from './data/styleThemes.ts';

const HomeView = React.lazy(() => import('./views/HomeView.tsx').then((m) => ({ default: m.HomeView })));
const CatalogView = React.lazy(() => import('./views/CatalogView.tsx').then((m) => ({ default: m.CatalogView })));
const StyleExperienceView = React.lazy(() => import('./views/StyleExperienceView.tsx').then((m) => ({ default: m.StyleExperienceView })));
const ProductDetailView = React.lazy(() => import('./views/ProductDetailView.tsx').then((m) => ({ default: m.ProductDetailView })));
const CheckoutView = React.lazy(() => import('./views/CheckoutView.tsx').then((m) => ({ default: m.CheckoutView })));
const OrderConfirmationView = React.lazy(() => import('./views/OrderConfirmationView.tsx').then((m) => ({ default: m.OrderConfirmationView })));
const PaymentReturnView = React.lazy(() => import('./views/PaymentReturnView.tsx').then((m) => ({ default: m.PaymentReturnView })));
const CustomerAccountView = React.lazy(() => import('./views/CustomerAccountView.tsx').then((m) => ({ default: m.CustomerAccountView })));
const OrderTrackingView = React.lazy(() => import('./views/OrderTrackingView.tsx').then((m) => ({ default: m.OrderTrackingView })));
const PolicyView = React.lazy(() => import('./views/PolicyView.tsx').then((m) => ({ default: m.PolicyView })));
const AtelierView = React.lazy(() => import('./views/AtelierView.tsx').then((m) => ({ default: m.AtelierView })));
const AdminHubView = React.lazy(() => import('./views/AdminHubView.tsx').then((m) => ({ default: m.AdminHubView })));

const ActivityHeartbeat: React.FC<{ currentView: string; viewParam?: string }> = ({ currentView, viewParam }) => {
  const { items } = useCart();

  useEffect(() => {
    trackStoreActivity(currentView === 'product' ? 'product_view' : 'page_view', {
      items,
      currentView,
      productId: currentView === 'product' ? viewParam : undefined,
      stage: currentView === 'checkout' ? 'checkout' : items.length ? 'cart' : 'browsing',
    });
  }, [currentView, viewParam]);

  useEffect(() => {
    const sendHeartbeat = () => trackStoreActivity('heartbeat', {
      items,
      currentView,
      productId: currentView === 'product' ? viewParam : undefined,
      stage: currentView === 'checkout' ? 'checkout' : items.length ? 'cart' : 'browsing',
    });
    sendHeartbeat();
    const timer = window.setInterval(sendHeartbeat, 25000);
    return () => window.clearInterval(timer);
  }, [currentView, viewParam, items]);

  return null;
};

export default function App() {
  const [currentView, setCurrentView] = useState<string>(() =>
    window.location.pathname.replace(/\/+$/, '') === '/payment-return' ? 'payment-return' : 'home'
  );
  const [viewParam, setViewParam] = useState<string | undefined>(undefined);
  const [previousView, setPreviousView] = useState<string>('catalog');
  const [previousParam, setPreviousParam] = useState<string | undefined>(undefined);
  const [styleContextSlug, setStyleContextSlug] = useState<string | undefined>(undefined);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentView, viewParam]);

  const handleNavigate = (view: string, param?: string) => {
    if (view === 'style' && param) {
      setStyleContextSlug(param);
    } else if (view === 'home' || view === 'styles' || view === 'admin' || view === 'payment-return') {
      setStyleContextSlug(undefined);
    }
    setCurrentView(view);
    setViewParam(param);
  };

  const handleSelectProduct = (slug: string) => {
    if (currentView !== 'product') {
      setPreviousView(currentView);
      setPreviousParam(viewParam);
    }
    setCurrentView('product');
    setViewParam(slug);
  };

  const handleOrderComplete = (order: Order) => {
    setConfirmedOrder(order);
    setCurrentView('confirmation');
  };

  // Preserve the selected editorial world through product details, the shared bag,
  // checkout, confirmation, account and order tracking. It is cleared only when the
  // shopper deliberately returns to the main AVEART home or all-styles directory.
  const activeThemeSlug = styleContextSlug;
  const activeTheme = activeThemeSlug ? getFashionStyle(activeThemeSlug) : undefined;
  const themeClassName = activeThemeSlug ? 'aveart-store-theme aveart-style-' + activeThemeSlug : '';
  const themeVariables = activeTheme ? {
    '--style-bg': activeTheme.palette.background,
    '--style-surface': activeTheme.palette.surface,
    '--style-text': activeTheme.palette.text,
    '--style-muted': activeTheme.palette.muted,
    '--style-accent': activeTheme.palette.accent,
    '--style-accent-text': activeTheme.palette.accentText,
    '--style-border': activeTheme.palette.border,
  } as React.CSSProperties : undefined;

  return (
    <AuthProvider>
      <CartProvider>
        <ActivityHeartbeat currentView={currentView} viewParam={viewParam} />
        <div style={themeVariables} className={'min-h-screen w-full flex flex-col bg-[#F8FAFC] text-[#0F172A] overflow-x-hidden ' + themeClassName}>
          <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-white focus:px-4 focus:py-3 focus:text-black focus:shadow-lg">Skip to content</a>
          <Navbar
            currentView={currentView === 'product' && previousView === 'style' ? 'style' : currentView}
            currentParam={currentView === 'product' && previousView === 'style' ? previousParam : viewParam}
            styleSlug={activeThemeSlug}
            onNavigate={handleNavigate}
          />

          <main id="main-content" tabIndex={-1} className="flex-1 w-full outline-none">
            <React.Suspense fallback={<div className="min-h-[40vh] flex items-center justify-center text-sm text-slate-500">Loading collection…</div>}>
              <div key={currentView + ':' + (viewParam || '')} className="aveart-page-transition">
                {currentView === 'payment-return' && (
                  <PaymentReturnView onNavigateHome={() => handleNavigate('home')} />
                )}
                {currentView === 'home' && (
                  <HomeView onNavigate={handleNavigate} onBuyNow={() => setCurrentView('checkout')} />
                )}
                {currentView === 'styles' && (
                  <StyleExperienceView onNavigate={handleNavigate} onSelectProduct={handleSelectProduct} onBuyNow={() => setCurrentView('checkout')} />
                )}
                {currentView === 'style' && (
                  <StyleExperienceView styleSlug={viewParam} onNavigate={handleNavigate} onSelectProduct={handleSelectProduct} onBuyNow={() => setCurrentView('checkout')} />
                )}
                {currentView === 'catalog' && (
                  <CatalogView initialSearch={viewParam} onSelectProduct={handleSelectProduct} onBuyNow={() => setCurrentView('checkout')} />
                )}
                {currentView === 'catalog_new' && (
                  <CatalogView onSelectProduct={handleSelectProduct} onBuyNow={() => setCurrentView('checkout')} />
                )}
                {currentView === 'catalog_gender' && (
                  <CatalogView initialGender={viewParam as any} onSelectProduct={handleSelectProduct} onBuyNow={() => setCurrentView('checkout')} />
                )}
                {currentView === 'catalog_sale' && (
                  <CatalogView initialSale={true} onSelectProduct={handleSelectProduct} onBuyNow={() => setCurrentView('checkout')} />
                )}
                {currentView === 'catalog_category' && (
                  <CatalogView initialCategory={viewParam} onSelectProduct={handleSelectProduct} onBuyNow={() => setCurrentView('checkout')} />
                )}
                {currentView === 'product' && viewParam && (
                  <ProductDetailView
                    slug={viewParam}
                    onBack={() => { setCurrentView(previousView || 'catalog'); setViewParam(previousParam); }}
                    onSelectProduct={handleSelectProduct}
                    onNavigateToCategory={(cat) => handleNavigate('catalog_category', cat)}
                    onBuyNow={() => setCurrentView('checkout')}
                  />
                )}
                {currentView === 'checkout' && (
                  <div className="aveart-style-checkout">
                    <CheckoutView onBackToBag={() => setCurrentView('catalog')} onOrderComplete={handleOrderComplete} />
                  </div>
                )}
                {currentView === 'confirmation' && confirmedOrder && (
                  <OrderConfirmationView
                    order={confirmedOrder}
                    onNavigateHome={() => handleNavigate('home')}
                    onTrackOrder={(num) => handleNavigate('track', num)}
                  />
                )}
                {currentView === 'account' && (
                  <CustomerAccountView onTrackOrder={(num) => handleNavigate('track', num)} />
                )}
                {currentView === 'track' && (
                  <OrderTrackingView initialOrderNumber={viewParam} />
                )}
                {currentView === 'policy' && (
                  <PolicyView initialTab={viewParam || 'shipping'} onNavigateCatalog={() => handleNavigate('catalog')} />
                )}
                {currentView === 'atelier' && (
                  <AtelierView onNavigateCatalog={() => handleNavigate('catalog')} />
                )}
                {currentView === 'admin' && (
                  <AdminHubView onNavigateHome={() => handleNavigate('home')} />
                )}
              </div>
            </React.Suspense>
          </main>

          <CartDrawer onNavigateToCheckout={() => setCurrentView('checkout')} />
          <CookieConsent onNavigate={handleNavigate} />
          <Footer onNavigate={handleNavigate} styleSlug={activeThemeSlug} />
        </div>
      </CartProvider>
    </AuthProvider>
  );
}
