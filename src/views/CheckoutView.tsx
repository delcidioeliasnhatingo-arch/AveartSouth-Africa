import React, { useState, useEffect } from 'react';
import { ShieldCheck, Lock, CreditCard, AlertCircle, ArrowLeft, CheckCircle2, Building2, Truck, PackageCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { Order, formatZAR } from '../types/index.ts';
import { trackStoreActivity } from '../utils/storeActivity.ts';

interface CheckoutViewProps {
  onBackToBag: () => void;
  onOrderComplete: (order: Order) => void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({ onBackToBag, onOrderComplete }) => {
  const { user, addresses } = useAuth();
  const { items, calculation, discountCode, setDiscountCode, clearCart } = useCart();

  // Contact & Address
  const defaultAddress = addresses.find((a) => a.is_default) || addresses[0];
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerName, setCustomerName] = useState(user?.name || defaultAddress?.recipient_name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [shippingStreet, setShippingStreet] = useState(defaultAddress?.street || '');
  const [shippingApartment, setShippingApartment] = useState(defaultAddress?.apartment || '');
  const [shippingCity, setShippingCity] = useState(defaultAddress?.city || '');
  const [shippingState, setShippingState] = useState(defaultAddress?.state || '');
  const [shippingPostalCode, setShippingPostalCode] = useState(defaultAddress?.postal_code || '');
  const [shippingCountry, setShippingCountry] = useState(defaultAddress?.country || 'South Africa');
  const [notes, setNotes] = useState('');

  // Payment Selection: Debito Pay (Primary SA rail) or Sandbox Card
  const paymentProvider: 'debito_pay' = 'debito_pay';
  const selectedBank = 'Capitec Pay';

  // Sandbox Card Inputs
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('888');
  const [cardPostal, setCardPostal] = useState('8001');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Shipping is temporarily free for every South African order; no carrier quote is required.


  useEffect(() => {
    if (user && !customerEmail) {
      setCustomerEmail(user.email);
      setCustomerName(user.name);
    }
  }, [user, customerEmail]);

  useEffect(() => {
    trackStoreActivity('checkout_started', { items, stage: 'checkout', value: calculation?.totalAmount });
  }, []);

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center space-y-4">
        <h2 className="text-2xl font-black text-slate-900">Your Shopping Bag is Empty</h2>
        <p className="text-sm text-slate-500">Please select items from the fashion collection before checkout.</p>
        <button
          onClick={onBackToBag}
          className="px-6 py-3.5 bg-[#87977D] text-white text-xs font-bold uppercase rounded-xl hover:bg-[#65775D] transition-colors shadow-md cursor-pointer"
        >
          Return to Fashion Collection
        </button>
      </div>
    );
  }

  const handleTestCardSelect = (card: string) => {
    setCardNumber(card);
    setErrorMessage(null);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    trackStoreActivity('checkout_submit_attempt', { items, stage: 'checkout', value: calculation?.totalAmount });

    try {
      if (calculation && !calculation.isValid) {
        throw new Error(calculation.errors?.join(" ") || "Please check the items in your bag and try again.");
      }
      if (!calculation || !Number.isFinite(calculation.totalAmount) || calculation.totalAmount <= 0) {
        throw new Error("The order total could not be calculated. Please refresh your bag and try again.");
      }
      // 1. Create order on backend (recalculates server-side in ZAR & reserves inventory)
      const orderPayload = {
        items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        discountCode: discountCode || undefined,
        shippingMethod: 'free',
        shippingCost: 0,
        shippingServiceCode: 'FREE',
        customerEmail,
        customerName,
        customerPhone,
        shippingStreet,
        shippingApartment,
        shippingCity,
        shippingState,
        shippingPostalCode,
        shippingCountry,
        paymentProvider,
        notes,
      };

      const token = localStorage.getItem('aveart_auth_token');
      const orderRes = await fetch('https://aveart-api.delcidioeliasnhatingo.workers.dev/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(orderPayload),
      });

      if (!orderRes.ok) {
        const rawError = await orderRes.text();
        let errorData: any = {};
        try { errorData = JSON.parse(rawError); } catch { /* API may return HTML when misconfigured */ }
        throw new Error([errorData.error, errorData.details].filter(Boolean).join(": ") || 'Could not create your order. Please check your details and try again.');
      }

      const orderData = await orderRes.json();
      const createdOrder: Order = orderData.order;
      trackStoreActivity('order_created', { items, stage: 'checkout', value: Number(createdOrder.total_amount || calculation.totalAmount) });

      // 2. Simulate Payment processing via adapter
      const paymentRes = await fetch('/api/payments/charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: createdOrder.id,
          provider: paymentProvider,
          details: {
            customerEmail,
            customerName,
            customerPhone,
            amount: createdOrder.total_amount,
            currency: 'ZAR',
          },
        }),
      });

      const paymentRaw = await paymentRes.text();
      let paymentData: any = {};
      try { paymentData = JSON.parse(paymentRaw); } catch { /* convert HTML/non-JSON failures to a readable message */ }

      if (!paymentRes.ok || !paymentData.success) {
        trackStoreActivity('payment_failed', { items, stage: 'checkout', value: Number(createdOrder.total_amount || calculation.totalAmount) });
        throw new Error(paymentData.error || 'Could not start Debito Pay checkout. Please try again.');
      }
      if (paymentData.checkout_url) {
        trackStoreActivity('payment_started', { items, stage: 'payment', value: Number(createdOrder.total_amount || calculation.totalAmount) });
        clearCart();
        window.location.assign(paymentData.checkout_url);
        return;
      }
      throw new Error('Debito Pay did not return a checkout link. Please try again.');
    } catch (err: any) {
      trackStoreActivity('checkout_error', { items, stage: 'checkout', value: calculation?.totalAmount });
      setErrorMessage(err.message || 'An error occurred during payment processing.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Top back button */}
      <button
        onClick={onBackToBag}
        className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-[#65775D] transition-colors mb-6 cursor-pointer font-bold"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Return to Shopping Bag</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        
        {/* Left Column: Checkout Inputs Form */}
        <form onSubmit={handleSubmitOrder} className="lg:col-span-7 space-y-6">
          
          {/* Step 1: Customer Contact */}
          <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs uppercase tracking-wider font-extrabold text-slate-900">
                01. Customer Contact
              </span>
              <span className="text-xs text-[#65775D] font-bold">
                {user ? `Signed in as ${user.email}` : 'Guest checkout'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-700 mb-1 font-bold">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#87977D] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Email Address *</label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#87977D] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-700 mb-1 font-bold">Delivery Contact Number (South Africa) *</label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#87977D] focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Shipping Destination */}
          <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs uppercase tracking-wider font-extrabold text-slate-900">
                02. South African Shipping Destination
              </span>
              <span className="text-xs text-slate-500 font-bold">Free standard delivery</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-slate-700 mb-1 font-bold">Street Address *</label>
                <input
                  type="text"
                  required
                  value={shippingStreet}
                  onChange={(e) => setShippingStreet(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#87977D] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Apartment, Suite or Building</label>
                <input
                  type="text"
                  value={shippingApartment}
                  onChange={(e) => setShippingApartment(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#87977D] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">City / Suburb *</label>
                <input
                  type="text"
                  required
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#87977D] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Province *</label>
                <select
                  value={shippingState}
                  onChange={(e) => setShippingState(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-[#87977D] focus:bg-white cursor-pointer"
                >
                  <option value="">Select province</option>
                  <option value="Western Cape">Western Cape</option>
                  <option value="Gauteng">Gauteng</option>
                  <option value="KwaZulu-Natal">KwaZulu-Natal</option>
                  <option value="Eastern Cape">Eastern Cape</option>
                  <option value="Free State">Free State</option>
                  <option value="Mpumalanga">Mpumalanga</option>
                  <option value="Limpopo">Limpopo</option>
                  <option value="North West">North West</option>
                  <option value="Northern Cape">Northern Cape</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Postal Code *</label>
                <input
                  type="text"
                  required
                  value={shippingPostalCode}
                  onChange={(e) => setShippingPostalCode(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#87977D] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-700 mb-1 font-bold">Special Delivery Notes</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Leave with gate reception, buzzer 402..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#87977D] focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Free delivery: no carrier quote or shipping fee is required. */}
          {/* Payment provider is fixed to Debito Pay; no gateway or bank selector is shown. */}
          <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-4">
            {/* Error Message */}
            {errorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>

          {/* Conversion trust strip: reassurance right above the pay button */}
          <div className="grid grid-cols-3 gap-2" aria-label="Checkout assurances">
            <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-3 px-1 text-center">
              <Lock className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wide text-slate-600">Secure checkout</span>
            </div>
            <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-3 px-1 text-center">
              <Truck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wide text-slate-600">Free SA delivery</span>
            </div>
            <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-3 px-1 text-center">
              <PackageCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wide text-slate-600">Order tracking</span>
            </div>
          </div>

          {/* Primary Action Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#87977D] text-white py-4 text-sm font-extrabold uppercase tracking-wider rounded-xl hover:bg-[#65775D] disabled:opacity-50 transition-all shadow-lg shadow-[#87977D]/20 hover:shadow-xl flex items-center justify-center gap-2 cursor-pointer active:scale-98"
          >
            <Lock className="w-4 h-4" />
            <span>
              {isSubmitting
                ? 'Processing Authorization...'
                : paymentProvider === 'debito_pay'
                ? `Pay with Debito Pay · ${formatZAR(calculation?.totalAmount || 0)}`
                : `Authorize Card · ${formatZAR(calculation?.totalAmount || 0)}`}
            </span>
          </button>

          <div className="space-y-3 text-center">
            <div className="text-xs text-slate-500 font-medium flex items-center justify-center gap-2 px-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>You’ll be redirected to Debito Pay to complete your payment.</span>
            </div>
            <div className="flex items-center justify-center gap-2" aria-label="Accepted payment methods">
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-slate-600"><CreditCard className="h-3 w-3" aria-hidden="true" />Card</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-slate-600"><Building2 className="h-3 w-3" aria-hidden="true" />Instant EFT</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-slate-600"><ShieldCheck className="h-3 w-3" aria-hidden="true" />Debito Pay</span>
            </div>
          </div>
        </form>

        {/* Right Column: Order Summary (Recalculated in ZAR) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-6">
          <h3 className="text-lg font-black text-slate-900 pb-3 border-b border-slate-100">
            Order Summary (ZAR)
          </h3>

          <div className="space-y-4 max-h-96 overflow-y-auto divide-y divide-slate-100">
            {(calculation?.lineItems || items).map((item: any) => (
              <div key={item.variantId} className="pt-3 first:pt-0 flex gap-3">
                <div className="w-16 h-20 bg-slate-100 rounded-xl overflow-hidden shrink-0 border border-slate-200">
                  <img
                    src={item.imageUrl || '/src/assets/images/fashion_women_linen_blazer_1792263530901.jpg'}
                    alt={item.productTitle}
                    className="w-full h-full object-cover object-top"
                  />
                </div>

                <div className="flex-1 flex flex-col justify-between text-xs">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 leading-tight">
                      {item.productTitle}
                    </h4>
                    <p className="text-slate-500 text-xs mt-0.5 font-medium">
                      {item.size ? `Size: ${item.size}` : ''} {item.color ? `· ${item.color}` : ''}
                    </p>
                    <span className="text-slate-500 font-medium">Qty: {item.quantity}</span>
                  </div>
                  <div className="font-mono tabular-nums font-black text-slate-900 text-right">
                    {formatZAR(item.unitPrice * item.quantity)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-xs text-slate-600 pt-4 border-t border-slate-100">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums font-bold text-slate-900">
                {formatZAR(calculation?.subtotal || 0)}
              </span>
            </div>

            {calculation?.appliedDiscount && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Discount ({calculation.appliedDiscount.code})</span>
                <span className="font-mono tabular-nums font-bold">
                  -{formatZAR(calculation.discountAmount)}
                </span>
              </div>
            )}

            <div className="flex justify-between">
              <span>Delivery (South Africa)</span>
              <span className="font-mono tabular-nums font-semibold">
                {formatZAR(0)}
              </span>
            </div>

            <div className="flex justify-between">
              <span>VAT (15% Included)</span>
              <span className="font-mono tabular-nums">
                {formatZAR(calculation?.taxAmount || 0)}
              </span>
            </div>

            <div className="flex justify-between text-base font-black text-slate-900 pt-3 border-t border-slate-100">
              <span>Total to Pay</span>
              <span className="font-mono tabular-nums text-xl text-[#65775D] font-black">
                {formatZAR(calculation?.totalAmount || 0)}
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-[#F0F3ED] border border-[#DCE4D7] px-3.5 py-2.5 text-[10px] font-bold text-[#4A5A44]">
              <Truck className="h-3.5 w-3.5 shrink-0 text-[#65775D]" aria-hidden="true" />
              <span>Free delivery to anywhere in South Africa is already included in this total.</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
