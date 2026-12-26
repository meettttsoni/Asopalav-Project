import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { token } = useAuth() || {};
  const [wishlist, setWishlist] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState(() => {
    try {
      const saved = localStorage.getItem('asopalav_recently_viewed');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [wishlistDrawerOpen, setWishlistDrawerOpen] = useState(false);

  // Load wishlist strictly from backend API
  useEffect(() => {
    let active = true;
    api
      .getWishlist()
      .then((res) => {
        if (active && Array.isArray(res?.items)) {
          setWishlist(res.items);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    try {
      localStorage.setItem('asopalav_recently_viewed', JSON.stringify(recentlyViewed));
    } catch {
      // ignore storage quota errors
    }
  }, [recentlyViewed]);

  const isWishlisted = useCallback(
    (productId) => wishlist.some((item) => String(item.id) === String(productId)),
    [wishlist]
  );

  const toggleWishlist = useCallback(async (product) => {
    if (!product || !product.id) return false;
    try {
      const res = await api.toggleWishlist(product);
      if (Array.isArray(res?.items)) setWishlist(res.items);
      return Boolean(res?.added);
    } catch {
      return false;
    }
  }, []);

  const removeFromWishlist = useCallback(async (productId) => {
    try {
      const res = await api.removeWishlistItem(productId);
      if (Array.isArray(res?.items)) setWishlist(res.items);
    } catch {
      // ignore
    }
  }, []);

  const addRecentlyViewed = useCallback((product) => {
    if (!product || !product.id) return;
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((item) => String(item.id) !== String(product.id));
      return [product, ...filtered].slice(0, 8);
    });
  }, []);

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistCount: wishlist.length,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        recentlyViewed,
        addRecentlyViewed,
        wishlistDrawerOpen,
        setWishlistDrawerOpen
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}
