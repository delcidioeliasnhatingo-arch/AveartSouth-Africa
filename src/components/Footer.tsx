import React from 'react';
import { Logo } from './Logo.tsx';

interface FooterProps {
  onNavigate: (view: string, param?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => (
  <footer id="aveart-footer" className="aveart-reference-footer aveart-footer-compact">
    <div className="aveart-footer-compact-main">
      <button className="aveart-footer-wordmark" onClick={() => onNavigate('home')} aria-label="AVEART home">
        <Logo className="aveart-footer-logo" />
        <span>AVEART</span>
      </button>
      <p className="aveart-footer-compact-tagline">STYLE EDITION · Modern style, made for everyday expression.</p>
      <nav className="aveart-footer-compact-links" aria-label="Footer">
        <button onClick={() => onNavigate('catalog')}>Shop</button>
        <button onClick={() => onNavigate('track')}>Track order</button>
        <button onClick={() => onNavigate('policy', 'shipping')}>Delivery</button>
        <button onClick={() => onNavigate('policy', 'terms')}>Policies</button>
      </nav>
    </div>
    <div className="aveart-footer-bottom">
      <span>© {new Date().getFullYear()} AVEART. All rights reserved.</span>
    </div>
  </footer>
);
