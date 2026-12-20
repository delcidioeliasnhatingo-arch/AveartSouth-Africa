import type { CartItem } from '../types/index.ts';

const ACTIVITY_API = 'https://aveart-api.delcidioeliasnhatingo.workers.dev';
const SESSION_KEY = 'aveart_activity_session_v1';

export interface StoreActivityOptions {
  items?: CartItem[];
  currentView?: string;
  productId?: string;
  productName?: string;
  variantId?: string;
  variantName?: string;
  size?: string;
  color?: string;
  quantity?: number;
  value?: number;
  stage?: string;
}

function getSessionId(): string {
  try {
    const existing = localStorage.getItem(SESSION_KEY);
    if (existing && /^[a-f0-9-]{36}$/i.test(existing)) return existing;
    const generated = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = Math.random() * 16 | 0;
          return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
        });
    localStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }
}

function safeText(value: unknown, max = 120): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().replace(/[\u0000-\u001f]/g, '');
  return trimmed ? trimmed.slice(0, max) : undefined;
}

export function trackStoreActivity(eventType: string, options: StoreActivityOptions = {}): void {
  if (typeof window === 'undefined') return;

  const items = (options.items || []).slice(0, 25).map((item) => ({
    productId: safeText(item.variantId, 100),
    productName: safeText(item.productTitle, 120) || 'Product',
    variantName: safeText(item.variantName, 100),
    size: safeText(item.size, 40),
    color: safeText(item.color, 60),
    quantity: Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1))),
    unitPrice: Math.max(0, Math.min(1000000, Number(item.unitPrice) || 0)),
  }));

  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = Number(items.reduce((total, item) => total + item.unitPrice * item.quantity, 0).toFixed(2));
  const payload = {
    sessionId: getSessionId(),
    eventType,
    pagePath: safeText(window.location.pathname, 180) || '/',
    currentView: safeText(options.currentView, 60),
    stage: safeText(options.stage, 30),
    productId: safeText(options.productId, 100),
    productName: safeText(options.productName, 120),
    variantId: safeText(options.variantId, 100),
    variantName: safeText(options.variantName, 100),
    size: safeText(options.size, 40),
    color: safeText(options.color, 60),
    quantity: options.quantity == null ? undefined : Math.max(1, Math.min(99, Math.floor(Number(options.quantity) || 1))),
    value: options.value == null ? undefined : Math.max(0, Math.min(1000000, Number(options.value) || 0)),
    itemCount,
    cartTotal,
    items,
  };

  try {
    void fetch(ACTIVITY_API + '/api/activity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
      credentials: 'omit',
    }).catch(() => {
      // Activity tracking is best-effort and must never interrupt shopping.
    });
  } catch {
    // Ignore browser/network restrictions; checkout must remain unaffected.
  }
}
