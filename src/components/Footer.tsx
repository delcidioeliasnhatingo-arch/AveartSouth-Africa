import React from 'react';
import { ArrowUpRight, Instagram, Facebook, Youtube } from 'lucide-react';
import { Logo } from './Logo.tsx';

interface FooterProps {
  onNavigate: (view: string, param?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => (
  <footer id="aveart-footer" className="aveart-site-footer">
    <div className="aveart-footer-main">
      <div className="aveart-footer-brand">
        <button type="button" className="aveart-footer-wordmark" onClick={() => onNavigate('home')} aria-label="AVEART home">
          <Logo className="aveart-footer-logo" />
          <span>AVEART</span>
        </button>
        <p className="aveart-footer-kicker">STYLE EDITION</p>
        <p className="aveart-footer-description">Personal style, considered pieces and everyday expression. Find the pieces that feel like you.</p>
        <div className="aveart-footer-socials">
          <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={17}/></a>
          <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook size={17}/></a>
          <a href="https://www.youtube.com/" target="_blank" rel="noreferrer" aria-label="YouTube"><Youtube size={17}/></a>
        </div>
      </div>

      <div className="aveart-footer-column">
        <h3>Discover</h3>
        <button onClick={() => onNavigate('catalog_new')}>New arrivals <ArrowUpRight size={13}/></button>
        <button onClick={() => onNavigate('catalog_gender', 'women')}>Women <ArrowUpRight size={13}/></button>
        <button onClick={() => onNavigate('catalog_gender', 'men')}>Men <ArrowUpRight size={13}/></button>
        <button onClick={() => onNavigate('catalog_gender', 'accessories')}>Accessories <ArrowUpRight size={13}/></button>
        <button onClick={() => onNavigate('catalog_sale')}>Sale <ArrowUpRight size={13}/></button>
      </div>

      <div className="aveart-footer-column">
        <h3>Customer care</h3>
        <button onClick={() => onNavigate('track')}>Track your order <ArrowUpRight size={13}/></button>
        <button onClick={() => onNavigate('policy', 'shipping')}>Shipping information <ArrowUpRight size={13}/></button>
        <button onClick={() => onNavigate('policy', 'returns')}>Returns & exchanges <ArrowUpRight size={13}/></button>
        <button onClick={() => onNavigate('policy', 'size-guide')}>Size guide <ArrowUpRight size={13}/></button>
        <button onClick={() => onNavigate('account')}>My account <ArrowUpRight size={13}/></button>
      </div>

      <div className="aveart-footer-column">
        <h3>AVEART</h3>
        <button onClick={() => onNavigate('atelier')}>Our story <ArrowUpRight size={13}/></button>
        <button onClick={() => onNavigate('policy', 'privacy')}>Privacy & security <ArrowUpRight size={13}/></button>
        <button onClick={() => onNavigate('policy', 'cookies')}>Cookie preferences <ArrowUpRight size={13}/></button>
        <button onClick={() => onNavigate('policy', 'terms')}>Terms of service <ArrowUpRight size={13}/></button>
        <button onClick={() => onNavigate('policy', 'contact')}>Contact us <ArrowUpRight size={13}/></button>
      </div>
    </div>

    <div className="aveart-footer-bottom">
      <span>© {new Date().getFullYear()} AVEART. All rights reserved.</span>
      <span>Made for your everyday style.</span>
      <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Back to top ↑</button>
    </div>
  </footer>
);
