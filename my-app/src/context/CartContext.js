import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Info, AlertCircle, ShoppingBag } from 'lucide-react';
import { parsePrice } from '../utils/catalog';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { token } = useAuth() || {};
  const [cartItems, setCartItems] = useState([]);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [notification, setNotification] = useState(null);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [toastTimer, setToastTimer] = useState(null);
  const [cartLoading, setCartLoading] = useState(true);

  const showNotification = useCallback((message, type = 'success', image = null) => {
    setNotification({ message, type, image, id: Date.now() });
    setToastTimer((prev) => {
      if (prev) clearTimeout(prev);
      return setTimeout(() => setNotification(null), 3200);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer) clearTimeout(toastTimer);
    };
  }, [toastTimer]);

  const refreshCart = useCallback(async () => {
    try {
      const res = await api.getCart();
      setCartItems(Array.isArray(res?.items) ? res.items : []);
    } catch {
      // keep current state if server unreachable
    } finally {
      setCartLoading(false);
    }
  }, []);

  // Load cart and coupons strictly from backend API
  useEffect(() => {
    let active = true;
    setCartLoading(true);
    api
      .getCart()
      .then((res) => {
        if (active) setCartItems(Array.isArray(res?.items) ? res.items : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCartLoading(false);
      });

    api
      .getCoupons()
      .then((res) => {
        if (active && Array.isArray(res?.coupons)) {
          setAvailableCoupons(res.coupons);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [token]);

  const addToCart = useCallback(
    async (product, qty = 1) => {
      if (!product || !product.id) return;
      const quantityToAdd = Math.max(1, Number(qty) || 1);
      const size = product.selectedSize || 'Free Size';

      try {
        const res = await api.addCartItem({
          productId: product.id,
          quantity: quantityToAdd,
          selectedSize: size
        });
        if (Array.isArray(res?.items)) {
          setCartItems(res.items);
        }
        showNotification(
          quantityToAdd > 1
            ? `${quantityToAdd} × ${product.title} added to bag`
            : `Added to bag — ${product.title}`,
          'success',
          product.image
        );
      } catch (err) {
        showNotification(err.message || 'Could not add item to bag.', 'error');
      }
    },
    [showNotification]
  );

  const removeFromCart = useCallback(
    async (productId, selectedSize) => {
      try {
        const res = await api.removeCartItem(productId, selectedSize);
        if (Array.isArray(res?.items)) setCartItems(res.items);
      } catch (err) {
        showNotification(err.message || 'Could not remove item.', 'error');
      }
    },
    [showNotification]
  );

  const updateQuantity = useCallback(
    async (productId, quantity, selectedSize) => {
      if (quantity <= 0) {
        return removeFromCart(productId, selectedSize);
      }
      try {
        const res = await api.updateCartItem(productId, { quantity, selectedSize });
        if (Array.isArray(res?.items)) setCartItems(res.items);
      } catch (err) {
        showNotification(err.message || 'Could not update quantity.', 'error');
      }
    },
    [removeFromCart, showNotification]
  );

  const clearCart = useCallback(async () => {
    setCartItems([]);
    setAppliedCoupon(null);
    try {
      await api.clearCart();
    } catch {
      // ignore
    }
  }, []);

  const cartCount = cartItems.reduce((total, item) => total + (item.quantity || 1), 0);

  const cartTotal = cartItems.reduce((total, item) => {
    const basePrice = parsePrice(item.price);
    const priceWithGST = basePrice + basePrice * 0.12;
    return total + priceWithGST * (item.quantity || 1);
  }, 0);

  const getDiscountForCoupon = (coupon, amount) => {
    if (!coupon) return 0;
    return coupon.type === 'percentage' ? (amount * coupon.discount) / 100 : coupon.discount;
  };

  const discountAmount = getDiscountForCoupon(appliedCoupon, cartTotal);
  const finalTotal = Math.max(0, cartTotal - discountAmount);

  const applyCoupon = async (couponCode) => {
    try {
      const res = await api.validateCoupon(couponCode, cartTotal);
      setAppliedCoupon(res.coupon);
      showNotification(
        `Code ${res.coupon.code} applied — you saved ₹${Math.round(res.discount).toLocaleString('en-IN')}`,
        'success'
      );
      return { success: true, message: res.message, coupon: res.coupon, discount: res.discount };
    } catch (err) {
      return { success: false, message: err.message || 'Invalid coupon code' };
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
  };

  const ToastIcon =
    notification?.type === 'error'
      ? AlertCircle
      : notification?.type === 'info'
      ? Info
      : Check;

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartLoading,
        refreshCart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        cartTotal,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        discountAmount,
        finalTotal,
        availableCoupons,
        showNotification
      }}
    >
      {children}
      <AnimatePresence>
        {notification && (
          <motion.div
            key={notification.id}
            className={`atelier-toast toast-${notification.type}`}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            role="status"
          >
            {notification.image ? (
              <img src={notification.image} alt="" className="toast-thumb" />
            ) : (
              <span className="toast-icon-wrap">
                {notification.type === 'success' ? (
                  <ShoppingBag size={14} strokeWidth={1.7} />
                ) : (
                  <ToastIcon size={15} strokeWidth={1.8} />
                )}
              </span>
            )}
            <span className="toast-text">{notification.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
