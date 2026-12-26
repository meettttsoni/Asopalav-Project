import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, userEmail } = useAuth() || {};
  const { cartItems, availableCoupons, clearCart, showNotification } = useCart();
  const isFromCart = !location.state?.items;
  
  const checkoutItems = location.state?.items || cartItems;

  useEffect(() => {
    if (!isAuthenticated) {
      showNotification?.('Please sign in first to checkout.', 'info');
      navigate('/signin', {
        replace: true,
        state: {
          from: '/checkout',
          checkoutState: location.state || null
        }
      });
    }
  }, [isAuthenticated, navigate, location.state, showNotification]);
  
  const [formData, setFormData] = useState({
    email: userEmail || '',
    emailNews: false,
    country: 'India',
    firstName: '',
    lastName: '',
    address: '',
    apartment: '',
    city: '',
    state: 'Gujarat',
    pincode: '',
    phone: '',
    saveInfo: false,
    paymentMethod: 'cod',
    billingAddress: 'same'
  });

  const [couponCode, setCouponCode] = useState('');
  const [couponMessage, setCouponMessage] = useState({ text: '', type: '' });
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const calculateGST = (priceString) => {
    const basePrice = parseFloat(priceString.replace('Rs.', '').replace(/,/g, '').replace('.00', ''));
    const gstAmount = basePrice * 0.12;
    const totalPrice = basePrice + gstAmount;
    return { basePrice, gstAmount, totalPrice };
  };

  const calculateSubtotal = () => {
    return checkoutItems.reduce((total, item) => {
      const { totalPrice } = calculateGST(item.price);
      return total + (totalPrice * (item.quantity || 1));
    }, 0);
  };

  const subtotal = calculateSubtotal();

  // Calculate discount based on checkout subtotal
  const calculateCheckoutDiscount = () => {
    if (!appliedCoupon) return 0;
    
    if (appliedCoupon.type === 'percentage') {
      return (subtotal * appliedCoupon.discount) / 100;
    } else {
      return appliedCoupon.discount;
    }
  };

  const discountAmount = calculateCheckoutDiscount();
  const checkoutTotal = Math.max(0, subtotal - discountAmount);

  const handleApplyCoupon = async (code = null) => {
    const codeToApply = (code || couponCode || '').trim();
    
    if (!codeToApply) {
      setCouponMessage({ text: 'Please enter a coupon code', type: 'error' });
      return;
    }

    try {
      const res = await api.validateCoupon(codeToApply, subtotal);
      setAppliedCoupon(res.coupon);
      setCouponMessage({ text: res.message, type: 'success' });
      setCouponCode('');
      setTimeout(() => setCouponMessage({ text: '', type: '' }), 4000);
    } catch (err) {
      setCouponMessage({ text: err.message || 'Invalid coupon code', type: 'error' });
      setTimeout(() => setCouponMessage({ text: '', type: '' }), 4000);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponMessage({ text: 'Coupon removed', type: 'info' });
    setTimeout(() => setCouponMessage({ text: '', type: '' }), 3000);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    let nextVal = type === 'checkbox' ? checked : value;
    if (name === 'pincode') {
      nextVal = String(value).replace(/\D/g, '').slice(0, 6);
    }
    if (name === 'phone') {
      nextVal = String(value).replace(/[^\d+\s-]/g, '').slice(0, 14);
    }
    setFormData(prev => ({
      ...prev,
      [name]: nextVal
    }));
    if (fieldErrors[name]) {
      setFieldErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const normalizePhone = (raw = '') => {
    const digits = String(raw).replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
    if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
    return digits;
  };

  const validateCheckoutForm = () => {
    const errs = {};
    const email = formData.email.trim();
    const first = formData.firstName.trim();
    const last = formData.lastName.trim();
    const addr = formData.address.trim();
    const city = formData.city.trim();
    const pin = formData.pincode.trim();
    const phoneDigits = normalizePhone(formData.phone);

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.email = 'Please enter a valid email address to receive your invoice.';
    }
    if (first.length < 2) {
      errs.firstName = 'First name is required (min 2 characters).';
    }
    if (last.length < 2) {
      errs.lastName = 'Last name is required (min 2 characters).';
    }
    if (addr.length < 6) {
      errs.address = 'Please enter your complete street address.';
    }
    if (city.length < 2) {
      errs.city = 'City name is required.';
    }
    if (!/^[1-9]\d{5}$/.test(pin)) {
      errs.pincode = 'Enter a valid 6-digit Indian PIN code.';
    }
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      errs.phone = 'Enter a valid 10-digit mobile number (e.g. 9876543210).';
    }
    return { errs, phoneDigits };
  };

  const handlePayNow = async (e) => {
    e.preventDefault();
    const { errs, phoneDigits } = validateCheckoutForm();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      showNotification?.(Object.values(errs)[0], 'error');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const payload = {
      items: checkoutItems,
      email: formData.email.trim(),
      paymentMethod: formData.paymentMethod,
      couponCode: appliedCoupon ? appliedCoupon.code : null,
      fromCart: isFromCart,
      shippingAddress: {
        country: formData.country,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        address: formData.address.trim(),
        apartment: formData.apartment.trim(),
        city: formData.city.trim(),
        state: formData.state,
        pincode: formData.pincode.trim(),
        phone: phoneDigits
      }
    };

    setPlacingOrder(true);
    try {
      const res = await api.placeOrder(payload);
      const savedOrder = res.order;
      const invoice = res.invoice;
      const notifications = res.notifications;

      if (isFromCart) {
        clearCart();
      }

      const existingOrders = JSON.parse(localStorage.getItem('userOrders') || '[]');
      existingOrders.unshift(savedOrder);
      localStorage.setItem('userOrders', JSON.stringify(existingOrders));

      navigate('/thank-you', {
        state: {
          orderDetails: savedOrder,
          invoice,
          notifications
        }
      });
    } catch (err) {
      if (err.data?.errors) {
        setFieldErrors(err.data.errors);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      showNotification?.(err.message || 'Could not place order. Please check your details.', 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (checkoutItems.length === 0) {
    return (
      <div className="CheckoutPage">
        <div className="CheckoutEmpty">
          <h2>No items to checkout</h2>
          <button onClick={() => navigate('/home')} className="PrimaryButton">
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="CheckoutPage">
      <div className="CheckoutContainer">
        {/* Left Side - Form */}
        <form className="CheckoutForm" onSubmit={handlePayNow} noValidate>
          <div className="CheckoutLogo" onClick={() => navigate('/home')}>
            <img 
              src="https://asopalav.in/cdn/shop/files/Asopalav-logo-leaf1_300x.png?v=1748939234" 
              alt="Asopalav Logo"
            />
          </div>

          {/* Contact Section */}
          <div className="CheckoutSection">
            <h2>Contact</h2>
            <input
              type="email"
              name="email"
              placeholder="Email address (for invoice confirmation) *"
              value={formData.email}
              onChange={handleInputChange}
              className={`CheckoutInput ${fieldErrors.email ? 'has-error' : ''}`}
            />
            {fieldErrors.email && <div className="field-error-text">{fieldErrors.email}</div>}
            <label className="CheckoutCheckbox">
              <input
                type="checkbox"
                name="emailNews"
                checked={formData.emailNews}
                onChange={handleInputChange}
              />
              <span>Email me with news and offers</span>
            </label>
          </div>

          {/* Delivery Section */}
          <div className="CheckoutSection">
            <h2>Delivery</h2>
            
            <div className="CheckoutInputGroup">
              <select
                name="country"
                value={formData.country}
                onChange={handleInputChange}
                className="CheckoutInput"
              >
                <option value="India">India</option>
              </select>
            </div>

            <div className="CheckoutInputRow">
              <div>
                <input
                  type="text"
                  name="firstName"
                  placeholder="First name *"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  className={`CheckoutInput ${fieldErrors.firstName ? 'has-error' : ''}`}
                />
                {fieldErrors.firstName && <div className="field-error-text">{fieldErrors.firstName}</div>}
              </div>
              <div>
                <input
                  type="text"
                  name="lastName"
                  placeholder="Last name *"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  className={`CheckoutInput ${fieldErrors.lastName ? 'has-error' : ''}`}
                />
                {fieldErrors.lastName && <div className="field-error-text">{fieldErrors.lastName}</div>}
              </div>
            </div>

            <input
              type="text"
              name="address"
              placeholder="Street address *"
              value={formData.address}
              onChange={handleInputChange}
              className={`CheckoutInput ${fieldErrors.address ? 'has-error' : ''}`}
            />
            {fieldErrors.address && <div className="field-error-text">{fieldErrors.address}</div>}

            <input
              type="text"
              name="apartment"
              placeholder="Apartment, suite, landmark (optional)"
              value={formData.apartment}
              onChange={handleInputChange}
              className="CheckoutInput"
            />

            <div className="CheckoutInputRow">
              <div>
                <input
                  type="text"
                  name="city"
                  placeholder="City *"
                  value={formData.city}
                  onChange={handleInputChange}
                  className={`CheckoutInput ${fieldErrors.city ? 'has-error' : ''}`}
                />
                {fieldErrors.city && <div className="field-error-text">{fieldErrors.city}</div>}
              </div>
              <select
                name="state"
                value={formData.state}
                onChange={handleInputChange}
                className="CheckoutInput"
              >
                <option value="Gujarat">Gujarat</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Delhi">Delhi</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
                <option value="Rajasthan">Rajasthan</option>
              </select>
              <div>
                <input
                  type="text"
                  name="pincode"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="PIN code (6 digits) *"
                  value={formData.pincode}
                  onChange={handleInputChange}
                  className={`CheckoutInput ${fieldErrors.pincode ? 'has-error' : ''}`}
                />
                {fieldErrors.pincode && <div className="field-error-text">{fieldErrors.pincode}</div>}
              </div>
            </div>

            <input
              type="tel"
              name="phone"
              inputMode="tel"
              placeholder="10-digit mobile number (for order SMS) *"
              value={formData.phone}
              onChange={handleInputChange}
              className={`CheckoutInput ${fieldErrors.phone ? 'has-error' : ''}`}
            />
            {fieldErrors.phone && <div className="field-error-text">{fieldErrors.phone}</div>}

            <label className="CheckoutCheckbox">
              <input
                type="checkbox"
                name="saveInfo"
                checked={formData.saveInfo}
                onChange={handleInputChange}
              />
              <span>Save this information for next time</span>
            </label>
          </div>

          {/* Shipping Method Section */}
          <div className="CheckoutSection">
            <h2>Shipping method</h2>
            <div className="ShippingMethodNote">
              Enter your shipping address to view available shipping methods.
            </div>
          </div>

          {/* Payment Section */}
          <div className="CheckoutSection">
            <h2>Payment</h2>
            <p className="PaymentSecure">All transactions are secure and encrypted.</p>
            
            <div className="PaymentOptions">
              <label className={`PaymentOption ${formData.paymentMethod === 'cod' ? 'active' : ''}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={formData.paymentMethod === 'cod'}
                  onChange={handleInputChange}
                />
                <span className="PaymentLabel">
                  <span>Cash on Delivery</span>
                  <span className="PaymentIcons">₹</span>
                </span>
              </label>
              
              {formData.paymentMethod === 'cod' && (
                <div className="PaymentMethodDetails">
                  <div className="CashOnDeliveryIcon">
                    <svg width="80" height="60" viewBox="0 0 80 60" fill="none">
                      <rect x="10" y="15" width="60" height="35" rx="2" stroke="#666" strokeWidth="1.5" fill="none"/>
                      <path d="M25 30 L35 30 M25 35 L40 35 M25 40 L30 40" stroke="#666" strokeWidth="1.5" strokeLinecap="round"/>
                      <circle cx="55" cy="35" r="8" stroke="#666" strokeWidth="1.5" fill="none"/>
                      <path d="M52 35 L54 37 L58 33" stroke="#666" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <p className="PaymentMethodNote">
                    Pay in cash when your order is delivered.
                  </p>
                </div>
              )}

              <label className={`PaymentOption ${formData.paymentMethod === 'upi' ? 'active' : ''}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="upi"
                  checked={formData.paymentMethod === 'upi'}
                  onChange={handleInputChange}
                />
                <span className="PaymentLabel">
                  <span>UPI (GPay, PhonePe, Paytm)</span>
                  <span className="PaymentIcons">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <rect width="24" height="24" rx="4" fill="#5f6368"/>
                      <text x="12" y="16" fontSize="10" fill="white" textAnchor="middle" fontWeight="bold">UPI</text>
                    </svg>
                  </span>
                </span>
              </label>

              {formData.paymentMethod === 'upi' && (
                <div className="PaymentMethodDetails">
                  <p className="PaymentMethodNote">
                    You will be redirected to complete payment via UPI apps like GPay, PhonePe, or Paytm.
                  </p>
                </div>
              )}

              <label className={`PaymentOption ${formData.paymentMethod === 'online' ? 'active' : ''}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="online"
                  checked={formData.paymentMethod === 'online'}
                  onChange={handleInputChange}
                />
                <span className="PaymentLabel">
                  <span>Online Payment (Cards, Net Banking)</span>
                  <span className="PaymentIcons">💳</span>
                </span>
              </label>

              {formData.paymentMethod === 'online' && (
                <div className="PaymentMethodDetails">
                  <p className="PaymentMethodNote">
                    Pay securely using Credit/Debit Cards or Net Banking.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Billing Address Section */}
          <div className="CheckoutSection">
            <h2>Billing address</h2>
            <div className="BillingOptions">
              <label className={`BillingOption ${formData.billingAddress === 'same' ? 'active' : ''}`}>
                <input
                  type="radio"
                  name="billingAddress"
                  value="same"
                  checked={formData.billingAddress === 'same'}
                  onChange={handleInputChange}
                />
                <span>Same as shipping address</span>
              </label>
              <label className={`BillingOption ${formData.billingAddress === 'different' ? 'active' : ''}`}>
                <input
                  type="radio"
                  name="billingAddress"
                  value="different"
                  checked={formData.billingAddress === 'different'}
                  onChange={handleInputChange}
                />
                <span>Use a different billing address</span>
              </label>
            </div>
          </div>

          {/* Place Order Button */}
          <button type="submit" disabled={placingOrder} className="PayNowBtn">
            {placingOrder ? 'Placing Order & Generating Bill...' : 'Place Order'}
          </button>

          {/* Footer Links */}
          <div className="CheckoutFooter">
            <a href="#refund">Refund policy</a>
            <a href="#shipping">Shipping</a>
            <a href="#privacy">Privacy policy</a>
            <a href="#terms">Terms of service</a>
            <a href="#contact">Contact</a>
          </div>
        </form>

        {/* Right Side - Order Summary */}
        <div className="CheckoutSummary">
          <div className="CheckoutSummaryContent">
            {checkoutItems.map((item, index) => {
              const { basePrice, gstAmount, totalPrice } = calculateGST(item.price);
              return (
                <div key={index} className="CheckoutItem">
                  <div className="CheckoutItemImage">
                    <img src={item.image} alt={item.title} />
                    <span className="CheckoutItemQuantity">{item.quantity || 1}</span>
                  </div>
                  <div className="CheckoutItemDetails">
                    <div className="CheckoutItemTitle">{item.title}</div>
                    {item.selectedSize && (
                      <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>
                        Size: {item.selectedSize}
                      </div>
                    )}
                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>
                      Quantity: {item.quantity || 1}
                    </div>
                    <div className="CheckoutItemPrice">
                      <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '2px' }}>
                        Base: ₹{basePrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </div>
                      <div style={{ fontSize: '11px', color: '#9ca3af', marginBottom: '2px' }}>
                        GST (12%): ₹{gstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </div>
                      <div style={{ fontSize: '14px', color: '#111827', fontWeight: '500' }}>
                        ₹{(totalPrice * (item.quantity || 1)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="CheckoutSummaryRow">
              <span>Subtotal</span>
              <span>₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>

            <div className="CheckoutSummaryRow">
              <span>Shipping</span>
              <span>Free</span>
            </div>

            {/* Available Offers Section */}
            <div className="CheckoutOffersSection">
              <h3 className="OffersTitle">AVAILABLE OFFERS</h3>
              <div className="CheckoutOffersContainer">
                {availableCoupons.map((coupon, index) => {
                  const isApplied = appliedCoupon && appliedCoupon.code === coupon.code;
                  const canApply = subtotal >= coupon.minAmount;
                  
                  return (
                    <div 
                      key={index} 
                      className={`CheckoutOfferCard ${
                        isApplied ? 'applied' : ''
                      } ${
                        !canApply ? 'disabled' : ''
                      }`}
                    >
                      <div className="CheckoutOfferBadge">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
                          <line x1="7" y1="7" x2="7.01" y2="7"/>
                        </svg>
                      </div>
                      <div className="CheckoutOfferContent">
                        <div className="CheckoutOfferCode">{coupon.code}</div>
                        <div className="CheckoutOfferDescription">{coupon.description}</div>
                        {coupon.minAmount > 0 && (
                          <div className="CheckoutOfferMinAmount">
                            Min. order: ₹{coupon.minAmount.toLocaleString('en-IN')}
                          </div>
                        )}
                      </div>
                      {isApplied ? (
                        <button 
                          type="button" 
                          onClick={handleRemoveCoupon} 
                          className="CheckoutOfferRemoveBtn"
                        >
                          Remove
                        </button>
                      ) : (
                        <button 
                          type="button" 
                          onClick={() => handleApplyCoupon(coupon.code)} 
                          className="CheckoutOfferApplyBtn"
                          disabled={!canApply}
                        >
                          Apply
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {couponMessage.text && (
                <div className={`CouponMessage CouponMessage-${couponMessage.type}`}>
                  {couponMessage.text}
                </div>
              )}
            </div>

            {appliedCoupon && (
              <div className="CheckoutSummaryRow CheckoutDiscount">
                <span>Discount ({appliedCoupon.code})</span>
                <span>-₹{discountAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            )}

            <div className="CheckoutSummaryDivider" />

            <div className="CheckoutSummaryRow CheckoutSummaryTotal">
              <span>Total</span>
              <span>
                <span className="TotalCurrency">INR </span>
                ₹{checkoutTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
