import { useEffect, useState } from 'react';

const WISHLIST_KEY = 'aveart_wishlist_slugs';
const WISHLIST_EVENT = 'aveart:wishlist-changed';

export function getWishlist(): string[] {
  try {
    const stored = localStorage.getItem(WISHLIST_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

export function isWishlisted(slug: string): boolean {
  return getWishlist().includes(slug);
}

export function toggleWishlist(slug: string): boolean {
  const current = getWishlist();
  const next = current.includes(slug)
    ? current.filter((s) => s !== slug)
    : [slug, ...current];
  try {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
  } catch {
    // storage full or unavailable — keep the UI state anyway
  }
  window.dispatchEvent(new CustomEvent(WISHLIST_EVENT));
  return next.includes(slug);
}

export function useWishlist(): string[] {
  const [slugs, setSlugs] = useState<string[]>(getWishlist);

  useEffect(() => {
    const update = () => setSlugs(getWishlist());
    window.addEventListener(WISHLIST_EVENT, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(WISHLIST_EVENT, update);
      window.removeEventListener('storage', update);
    };
  }, []);

  return slugs;
}
