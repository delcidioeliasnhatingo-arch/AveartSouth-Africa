import React from 'react';
import { Logo } from './Logo.tsx';

interface FooterProps {
  onNavigate: (view: string, param?: string) => void;
}

type FooterLink = {
  label: string;
  view: string;
  param?: string;
};

const footerGroups: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Explore',
    links: [
      { label: 'Shop all', view: 'catalog' },
      { label: 'Women', view: 'catalog_gender', param: 'women' },
      { label: 'Men', view: 'catalog_gender', param: 'men' },
      { label: 'Sale', view: 'catalog_sale' },
    ],
  },
  {
    title: 'Customer care',
    links: [
      { label: 'Shipping & delivery', view: 'policy', param: 'shipping' },
      { label: 'Returns & exchanges', view: 'policy', param: 'returns' },
      { label: 'Track an order', view: 'track' },
      { label: 'My account', view: 'account' },
    ],
  },
  {
    title: 'Policies',
    links: [
      { label: 'Privacy policy', view: 'policy', param: 'privacy' },
      { label: 'Cookie policy', view: 'policy', param: 'cookies' },
      { label: 'Terms of service', view: 'policy', param: 'terms' },
    ],
  },
];

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => (
  <footer id="aveart-footer" className="aveart-reference-footer">
    <div className="aveart-footer-main aveart-footer-desktop">
      <div className="aveart-footer-brand">
        <button className="aveart-footer-wordmark" onClick={() => onNavigate('home')} aria-label="AVEART home">
          <Logo className="aveart-footer-logo" />
          <span>AVEART</span>
        </button>
        <p>STYLE EDITION<br />Modern, sophisticated and made for everyday expression.</p>
      </div>
      {footerGroups.map((group) => (
        <div className="aveart-footer-column" key={group.title}>
          <h3>{group.title}</h3>
          {group.links.map((link) => (
            <button key={link.label} onClick={() => onNavigate(link.view, link.param)}>
              {link.label}
            </button>
          ))}
        </div>
      ))}
    </div>

    <div className="aveart-footer-mobile">
      <div className="aveart-footer-mobile-brand">
        <button className="aveart-footer-wordmark" onClick={() => onNavigate('home')} aria-label="AVEART home">
          <Logo className="aveart-footer-logo" />
          <span>AVEART</span>
        </button>
        <p>STYLE EDITION · Modern, sophisticated and made for everyday expression.</p>
      </div>
      <div className="aveart-footer-mobile-groups">
        {footerGroups.map((group) => (
          <details className="aveart-footer-mobile-group" key={group.title}>
            <summary>{group.title}</summary>
            <nav className="aveart-footer-mobile-links" aria-label={group.title}>
              {group.links.map((link) => (
                <button key={link.label} onClick={() => onNavigate(link.view, link.param)}>
                  {link.label}
                </button>
              ))}
            </nav>
          </details>
        ))}
      </div>
    </div>

    <div className="aveart-footer-bottom">
      <span>© {new Date().getFullYear()} AVEART. All rights reserved.</span>
      <span>STYLE EDITION</span>
    </div>
  </footer>
);
