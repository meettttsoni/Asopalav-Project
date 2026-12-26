import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingBag, Trash2, Truck, Tag, X, ArrowRight } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { calculateGST, formatINR } from '../utils/catalog';
import { SectionHeading } from '../components/common/MotionPrimitives';

const FREE_SHIPPING_THRESHOLD = 5000;

function Cart() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth() || {};
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    cartTotal,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    discountAmount,
    finalTotal,
    showNotification
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState(null);

  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - cartTotal);
  const progressPct = Math.min(100, (cartTotal / FREE_SHIPPING_THRESHOLD) * 100);

  const handleCouponSubmit = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = await applyCoupon(couponInput.trim());
    setCouponFeedback(res);
    if (res.success) setCouponInput('');
  };

  return (
    <>
      <Navbar />
      <div className="cart-page">
        <div className="cart-inner">
          <SectionHeading kicker="Your Selection" title="Shopping Bag" />

          {cartItems.length === 0 ? (
            <div className="empty-state-panel">
              <div className="empty-state-icon">
                <ShoppingBag size={26} strokeWidth={1.5} />
              </div>
              <h2>Your bag is empty</h2>
              <p>
                Discover handwoven sarees, bridal lehengas, and refined everyday kurtis crafted in Gujarat.
              </p>
              <button className="btn-atelier-primary" onClick={() => navigate('/home')}>
                Explore Collections
                <ArrowRight size={15} />
              </button>
            </div>
          ) : (
            <div className="cart-grid">
              <div>
                {/* Free Shipping Progress */}
                <div className="shipping-progress-card">
                  <div className="shipping-progress-text">
                    <Truck size={16} strokeWidth={1.6} color="#07422d" />
                    {remainingForFreeShip > 0 ? (
                      <span>
                        Add <strong>{formatINR(remainingForFreeShip)}</strong> more to unlock complimentary insured shipping.
                      </span>
                    ) : (
                      <span style={{ color: 'var(--success)', fontWeight: 500 }}>
                        You’ve unlocked complimentary insured shipping across India.
                      </span>
                    )}
                  </div>
                  <div className="shipping-track">
                    <motion.div
                      className="shipping-fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPct}%` }}
                      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                </div>

                {/* Items */}
                <div className="cart-list-card">
                  {cartItems.map((item) => {
                    const info = calculateGST(item.price);
                    const qty = item.quantity || 1;
                    const rowKey = `${item.id}-${item.selectedSize || 'Free Size'}`;
                    return (
                      <div key={rowKey} className="cart-row">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="cart-row-img"
                          onClick={() => navigate(`/product/${item.id}`)}
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                              <h3
                                style={{
                                  margin: '0 0 6px',
                                  fontFamily: 'var(--font-serif)',
                                  fontSize: 22,
                                  fontWeight: 500,
                                  cursor: 'pointer'
                                }}
                                onClick={() => navigate(`/product/${item.id}`)}
                              >
                                {item.title}
                              </h3>
                              <button
                                className="nav-icon-btn"
                                onClick={() => removeFromCart(item.id, item.selectedSize)}
                                aria-label="Remove item"
                              >
                                <Trash2 size={15} strokeWidth={1.6} />
                              </button>
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 8 }}>
                              Size: <strong>{item.selectedSize || 'Free Size'}</strong> · {formatINR(info.basePrice)} base + 12% GST
                            </div>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                            <div className="pdp-qty-row">
                              <button
                                onClick={() => updateQuantity(item.id, qty - 1, item.selectedSize)}
                                aria-label="Decrease quantity"
                              >
                                −
                              </button>
                              <span>{qty}</span>
                              <button
                                onClick={() => updateQuantity(item.id, qty + 1, item.selectedSize)}
                                aria-label="Increase quantity"
                              >
                                +
                              </button>
                            </div>
                            <div style={{ fontSize: 17, fontWeight: 600 }}>
                              {formatINR(info.totalPrice * qty, true)}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Order Summary */}
              <aside className="cart-summary-card">
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 26, fontWeight: 500, margin: '0 0 18px' }}>
                  Order Summary
                </h3>

                <div className="summary-row">
                  <span>Subtotal (incl. GST)</span>
                  <span>{formatINR(cartTotal, true)}</span>
                </div>
                <div className="summary-row">
                  <span>Shipping</span>
                  <span style={{ color: remainingForFreeShip === 0 ? 'var(--success)' : 'var(--ink-muted)' }}>
                    {remainingForFreeShip === 0 ? 'Complimentary' : 'Calculated at checkout'}
                  </span>
                </div>

                {/* Coupon */}
                <div className="cart-coupon-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--gold)' }}>
                    <Tag size={13} /> Promo Code
                  </div>
                  {appliedCoupon ? (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                      <span style={{ fontSize: 13, color: 'var(--success)', fontWeight: 600 }}>
                        {appliedCoupon.code} applied (−{formatINR(discountAmount, true)})
                      </span>
                      <button
                        onClick={() => { removeCoupon(); setCouponFeedback(null); }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}
                        aria-label="Remove coupon"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ) : (
                    <form className="cart-coupon-form" onSubmit={handleCouponSubmit}>
                      <input
                        type="text"
                        placeholder="WELCOME10 / FESTIVE25"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                      />
                      <button type="submit" className="btn-atelier-outline" style={{ padding: '8px 14px', fontSize: 11 }}>
                        Apply
                      </button>
                    </form>
                  )}
                  {couponFeedback && !appliedCoupon && (
                    <div style={{ fontSize: 12, marginTop: 8, color: couponFeedback.success ? 'var(--success)' : 'var(--danger)' }}>
                      {couponFeedback.message}
                    </div>
                  )}
                </div>

                {appliedCoupon && (
                  <div className="summary-row" style={{ color: 'var(--success)' }}>
                    <span>Discount ({appliedCoupon.code})</span>
                    <span>−{formatINR(discountAmount, true)}</span>
                  </div>
                )}

                <div className="summary-row total">
                  <span>Total</span>
                  <span>{formatINR(finalTotal, true)}</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 22 }}>
                  <button
                    className="btn-atelier-primary"
                    style={{ width: '100%' }}
                    onClick={() => {
                      if (!isAuthenticated) {
                        showNotification?.('Please sign in first to proceed to checkout.', 'info');
                        navigate('/signin', { state: { from: '/checkout' } });
                        return;
                      }
                      navigate('/checkout');
                    }}
                  >
                    Proceed to Checkout
                    <ArrowRight size={15} />
                  </button>
                  <button
                    className="btn-atelier-outline"
                    style={{ width: '100%' }}
                    onClick={() => navigate('/home')}
                  >
                    Continue Shopping
                  </button>
                </div>
              </aside>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}

export default Cart;
