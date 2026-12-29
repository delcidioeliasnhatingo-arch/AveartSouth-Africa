import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { CartItem, ServerCartCalculation } from '../types/index.ts';
import { trackStoreActivity } from '../utils/storeActivity.ts';

interface CartContextType {
  items: CartItem[];
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (variantId: string, quantity?: number, meta?: Partial<CartItem>, options?: { openDrawer?: boolean }) => void;
  removeItem: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;
  discountCode: string;
  setDiscountCode: (code: string) => void;
  shippingMethod: string;
  setShippingMethod: (method: string) => void;
  calculation: ServerCartCalculation | null;
  isCalculating: boolean;
  totalItemCount: number;
  recalculate: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'aveart_bag_items';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [discountCode, setDiscountCode] = useState<string>('');
  const [shippingMethod, setShippingMethod] = useState<string>('');
  const [calculation, setCalculation] = useState<ServerCartCalculation | null>(null);
  const [isCalculating, setIsCalculating] = useState<boolean>(false);

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage unavailable
    }
  }, [items]);

  // Send anonymous cart changes to the live AVEART activity feed.
  // The payload contains products and quantities only, never customer details.
  const previousItems = useRef<CartItem[] | null>(null);
  useEffect(() => {
    const previous = previousItems.current;
    previousItems.current = items;

    if (previous === null) {
      if (items.length) trackStoreActivity('cart_restored', { items, stage: 'cart' });
      return;
    }

    const before = new Map(previous.map((item) => [item.variantId, item]));
    const after = new Map(items.map((item) => [item.variantId, item]));
    let sent = false;

    for (const item of items) {
      const oldQuantity = Number(before.get(item.variantId)?.quantity || 0);
      const nextQuantity = Number(item.quantity || 0);
      if (nextQuantity > oldQuantity) {
        trackStoreActivity('cart_add', {
          items,
          productId: item.variantId,
          productName: item.productTitle,
          variantId: item.variantId,
          variantName: item.variantName,
          size: item.size,
          color: item.color,
          quantity: nextQuantity - oldQuantity,
          stage: 'cart',
        });
        sent = true;
      } else if (nextQuantity < oldQuantity) {
        trackStoreActivity(nextQuantity === 0 ? 'cart_remove' : 'cart_quantity_changed', {
          items,
          productId: item.variantId,
          productName: item.productTitle,
          variantId: item.variantId,
          variantName: item.variantName,
          size: item.size,
          color: item.color,
          quantity: oldQuantity - nextQuantity,
          stage: items.length ? 'cart' : 'browsing',
        });
        sent = true;
      }
    }

    for (const item of previous) {
      if (!after.has(item.variantId)) {
        trackStoreActivity('cart_remove', {
          items,
          productId: item.variantId,
          productName: item.productTitle,
          variantId: item.variantId,
          variantName: item.variantName,
          size: item.size,
          color: item.color,
          quantity: Number(item.quantity || 1),
          stage: items.length ? 'cart' : 'browsing',
        });
        sent = true;
      }
    }

    if (!sent) trackStoreActivity('cart_updated', { items, stage: items.length ? 'cart' : 'browsing' });
  }, [items]);

  // Server-authoritative calculation
  const recalculate = useCallback(async () => {
    if (items.length === 0) {
      setCalculation(null);
      return;
    }

    setIsCalculating(true);
    try {
      const res = await fetch('https://aveart-api.delcidioeliasnhatingo.workers.dev/api/cart/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          discountCode: discountCode.trim() || undefined,
          shippingMethod,
        }),
      });

      if (res.ok) {
        const data: ServerCartCalculation = await res.json();
        setCalculation(data);
      }
    } catch (err) {
      console.error('Failed to recalculate bag:', err);
    } finally {
      setIsCalculating(false);
    }
  }, [items, discountCode, shippingMethod]);

  useEffect(() => {
    recalculate();
  }, [recalculate]);

  const addItem = (variantId: string, quantity: number = 1, meta?: Partial<CartItem>, options: { openDrawer?: boolean } = {}) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === variantId);
      if (existing) {
        return prev.map((i) =>
          i.variantId === variantId ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [...prev, { variantId, quantity, ...meta }];
    });
    if (options.openDrawer !== false) setIsDrawerOpen(true);
  };

  const removeItem = (variantId: string) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  };

  const updateQuantity = (variantId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(variantId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.variantId === variantId ? { ...i, quantity } : i))
    );
  };

  const clearCart = () => {
    setItems([]);
    setDiscountCode('');
    setCalculation(null);
  };

  const totalItemCount = items.reduce((acc, curr) => acc + curr.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        discountCode,
        setDiscountCode,
        shippingMethod,
        setShippingMethod,
        calculation,
        isCalculating,
        totalItemCount,
        recalculate,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
