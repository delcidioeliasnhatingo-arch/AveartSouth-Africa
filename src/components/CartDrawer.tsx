import React, { useState } from 'react';
import { X, Trash2, ArrowRight, ShieldCheck, Truck, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';
import { formatZAR } from '../types/index.ts';

interface CartDrawerProps {
  onNavigateToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onNavigateToCheckout }) => {
  const {
    items, isDrawerOpen, closeDrawer, updateQuantity, removeItem, calculation,
    isCalculating, discountCode, setDiscountCode,
  } = useCart();
  const [inputCode, setInputCode] = useState(discountCode);
  if (!isDrawerOpen) return null;

  const subtotal = calculation ? calculation.subtotal : items.reduce((sum, item) => sum + (item.unitPrice || 0) * item.quantity, 0);
  const lines = calculation?.lineItems || items;

  const handleApplyDiscount = (event: React.FormEvent) => {
    event.preventDefault();
    setDiscountCode(inputCode.trim().toUpperCase());
  };

  return (
    <div className="aveart-cart-layer fixed inset-0 z-50 overflow-hidden">
      <button type="button" aria-label="Close shopping bag" onClick={closeDrawer} className="aveart-cart-backdrop absolute inset-0"/>
      <aside className="aveart-cart-panel fixed inset-y-0 right-0 flex w-full max-w-[500px] flex-col bg-white shadow-2xl" role="dialog" aria-modal="true" aria-label="Shopping bag">
        <div className="aveart-cart-heading">
          <div><span className="aveart-kicker">YOUR SELECTION</span><h2>Your bag <span>({items.length})</span></h2><p>Almost yours. Review your pieces below.</p></div>
          <button type="button" onClick={closeDrawer} aria-label="Close bag"><X size={20}/></button>
        </div>

        <div className="aveart-cart-shipping-note"><Truck size={17}/><span>Delivery is complimentary across South Africa.</span></div>

        <div className="aveart-cart-items">
          {items.length === 0 ? (
            <div className="aveart-cart-empty">
              <span><ShoppingBag size={25}/></span>
              <h3>Your bag is waiting.</h3>
              <p>Discover pieces that make everyday dressing feel easy.</p>
              <button type="button" onClick={closeDrawer} className="aveart-button-dark">Continue shopping <ArrowRight size={15}/></button>
            </div>
          ) : lines.map((item: any) => (
            <article key={item.variantId} className="aveart-cart-item">
              <div className="aveart-cart-item-image">
                <img src={item.imageUrl || '/src/assets/images/fashion_women_linen_blazer_1792263530901.jpg'} alt={item.productTitle} />
              </div>
              <div className="aveart-cart-item-copy">
                <div><h3>{item.productTitle}</h3><p>{[item.size ? 'Size ' + item.size : '', item.color || ''].filter(Boolean).join(' · ')}</p></div>
                <div className="aveart-cart-item-bottom">
                  <div className="aveart-quantity-control">
                    <button type="button" onClick={() => updateQuantity(item.variantId, item.quantity - 1)} aria-label="Decrease quantity">−</button>
                    <span>{item.quantity}</span>
                    <button type="button" onClick={() => updateQuantity(item.variantId, item.quantity + 1)} aria-label="Increase quantity">+</button>
                  </div>
                  <strong>{formatZAR(item.unitPrice * item.quantity)}</strong>
                  <button type="button" onClick={() => removeItem(item.variantId)} aria-label="Remove item" className="aveart-cart-remove"><Trash2 size={15}/></button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {items.length > 0 && (
          <div className="aveart-cart-summary">
            <form onSubmit={handleApplyDiscount} className="aveart-discount-form">
              <input type="text" placeholder="Discount code" value={inputCode} onChange={(event) => setInputCode(event.target.value)} />
              <button type="submit">Apply</button>
            </form>
            {calculation?.appliedDiscount && <p className="aveart-cart-alert is-success">Code {calculation.appliedDiscount.code} applied.</p>}
            {calculation?.errors?.length ? <p className="aveart-cart-alert">{calculation.errors[0]}</p> : null}

            <div className="aveart-cart-totals">
              <div><span>Subtotal</span><strong>{formatZAR(subtotal)}</strong></div>
              {calculation?.appliedDiscount && <div className="is-discount"><span>Discount ({calculation.appliedDiscount.code})</span><strong>−{formatZAR(calculation.discountAmount)}</strong></div>}
              <div><span>Delivery</span><strong>Complimentary</strong></div>
              <div><span>VAT included</span><strong>{formatZAR(calculation?.taxAmount || 0)}</strong></div>
              <div className="aveart-cart-total"><span>Total</span><strong>{formatZAR(calculation ? calculation.totalAmount : subtotal)}</strong></div>
            </div>
            <button type="button" disabled={isCalculating || (calculation !== null && !calculation.isValid)} onClick={() => { closeDrawer(); onNavigateToCheckout(); }} className="aveart-cart-checkout">
              Continue to checkout <ArrowRight size={16}/>
            </button>
            <div className="aveart-cart-secure"><ShieldCheck size={15}/> Secure checkout · Debito Pay & Instant EFT</div>
          </div>
        )}
      </aside>
    </div>
  );
};
