import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Logo } from './Logo.tsx';
import { getFashionStyle } from '../data/styleThemes.ts';

interface FooterProps {
  onNavigate: (view: string, param?: string) => void;
  styleSlug?: string;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, styleSlug }) => {
  const theme = getFashionStyle(styleSlug);
  const goHome = () => onNavigate(theme ? 'style' : 'home', theme?.slug);

  return (
    <footer id="aveart-footer" className={'aveart-reference-footer' + (theme ? ' aveart-style-footer' : '')} data-style={theme?.slug}>
      {theme && (
        <div className="aveart-style-footer-edition">
          <span>YOU ARE EXPLORING</span>
          <strong>{theme.title}</strong>
          <button type="button" onClick={() => onNavigate('styles')}>Discover another style world <ArrowUpRight size={14} /></button>
        </div>
      )}
      <div className="aveart-footer-main">
        <div className="aveart-footer-brand">
          <button className="aveart-footer-wordmark" onClick={goHome} aria-label="AVEART home">
            <Logo className="aveart-footer-logo" />
            <span>AVEART</span>
          </button>
          <p>STYLE EDITION<br />Modern, sophisticated and made for everyday expression.</p>
        </div>
        <div className="aveart-footer-column">
          <h3>Explore</h3>
          {theme && <button onClick={() => onNavigate('style', theme.slug)}>The {theme.title} edit</button>}
          <button onClick={() => onNavigate('catalog')}>Shop all</button>
          <button onClick={() => onNavigate('styles')}>All style worlds</button>
          <button onClick={() => onNavigate('catalog_gender', 'women')}>Women</button>
          <button onClick={() => onNavigate('catalog_gender', 'men')}>Men</button>
        </div>
        <div className="aveart-footer-column">
          <h3>Customer care</h3>
          <button onClick={() => onNavigate('policy', 'shipping')}>Shipping &amp; delivery</button>
          <button onClick={() => onNavigate('policy', 'returns')}>Returns &amp; exchanges</button>
          <button onClick={() => onNavigate('track')}>Track an order</button>
          <button onClick={() => onNavigate('account')}>My account</button>
        </div>
        <div className="aveart-footer-column">
          <h3>Policies</h3>
          <button onClick={() => onNavigate('policy', 'privacy')}>Privacy policy</button>
          <button onClick={() => onNavigate('policy', 'cookies')}>Cookie policy</button>
          <button onClick={() => onNavigate('policy', 'terms')}>Terms of service</button>
        </div>
      </div>
      <div className="aveart-footer-bottom">
        <span>© 2026 AVEART. All rights reserved.</span>
        <span>{theme ? theme.title.toUpperCase() + ' / STYLE EDITION' : 'STYLE EDITION'}</span>
      </div>
    </footer>
  );
};
