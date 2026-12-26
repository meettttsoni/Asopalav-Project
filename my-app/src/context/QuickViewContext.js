import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Heart, ShoppingBag, ArrowUpRight, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from './CartContext';
import { useWishlist } from './WishlistContext';
import { calculateGST, formatINR, inferFabric, getProductGallery } from '../utils/catalog';
import InteractiveZoomImage from '../components/common/InteractiveZoomImage';
import { api } from '../services/api';

const QuickViewContext = createContext(null);

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export function QuickViewProvider({ children }) {
  const [product, setProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState('M');
  const [activeImage, setActiveImage] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const openQuickView = (prod) => {
    setProduct(prod);
    setSelectedSize('M');
    setActiveImage(0);
    setAddedFeedback(false);
    if (prod?.id) {
      api
        .getProductById(prod.id)
        .then((res) => {
          if (res?.product) {
            setProduct((prev) => (prev && prev.id === res.product.id ? { ...prev, ...res.product } : prev));
          }
        })
        .catch(() => {});
    }
  };

  const closeQuickView = () => setProduct(null);

  useEffect(() => {
    if (!product) return;
    const onKey = (e) => {
      if (e.key === 'Escape') closeQuickView();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [product]);

  const gallery = useMemo(() => getProductGallery(product), [product]);
  const currentView = gallery[activeImage] || gallery[0];

  const priceInfo = product ? calculateGST(product.price) : null;
  const saved = product ? isWishlisted(product.id) : false;

  const handleAdd = () => {
    if (!product) return;
    addToCart({ ...product, selectedSize }, 1);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleViewFull = () => {
    if (!product) return;
    localStorage.setItem('currentProduct', JSON.stringify(product));
    closeQuickView();
    navigate(`/product/${product.id}`);
  };

  return (
    <QuickViewContext.Provider value={{ openQuickView, closeQuickView }}>
      {children}
      <AnimatePresence>
        {product && (
          <motion.div
            className="qv-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={closeQuickView}
          >
            <motion.div
              className="qv-dialog"
              role="dialog"
              aria-modal="true"
              aria-label={product.title}
              initial={{ opacity: 0, y: 28, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="qv-close"
                onClick={closeQuickView}
                aria-label="Close quick view"
              >
                <X size={18} strokeWidth={1.6} />
              </button>

              <div className="qv-media">
                <div className="qv-main-img-wrap">
                  {currentView && (
                    <InteractiveZoomImage
                      src={currentView.src}
                      alt={product.title}
                      zoom={1.32}
                      showHint
                      hintText="Hover to zoom"
                    />
                  )}
                  {product.badge && (
                    <span className="qv-badge">{product.badge}</span>
                  )}
                </div>

                {gallery.length > 1 && (
                  <div className="qv-thumbs">
                    {gallery.map((view, i) => (
                      <button
                        key={view.src + i}
                        className={`qv-thumb ${activeImage === i ? 'active' : ''}`}
                        onClick={() => setActiveImage(i)}
                        aria-label={view.label}
                        title={view.label}
                      >
                        <img src={view.src} alt={view.label} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="qv-info">
                <span className="qv-kicker">
                  {product.categoryLabel || 'Asopalav Atelier'} · {inferFabric(product.title)}
                </span>
                <h2 className="qv-title">{product.title}</h2>

                {priceInfo && (
                  <div className="qv-price-block">
                    <span className="qv-price">{formatINR(priceInfo.totalPrice)}</span>
                    <span className="qv-price-meta">
                      Inclusive of 12% GST ({formatINR(priceInfo.basePrice)} base)
                    </span>
                  </div>
                )}

                <p className="qv-desc">
                  Thoughtfully finished with authentic Indian craftsmanship, designed for effortless drape and lasting comfort across festive and celebratory occasions.
                </p>

                <div className="qv-sizes">
                  <div className="qv-size-label">
                    <span>Select Size</span>
                    <span className="qv-size-active">{selectedSize}</span>
                  </div>
                  <div className="qv-size-grid">
                    {SIZES.map((sz) => (
                      <button
                        key={sz}
                        className={`qv-size-btn ${selectedSize === sz ? 'active' : ''}`}
                        onClick={() => setSelectedSize(sz)}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="qv-actions">
                  <button
                    className={`btn-atelier-primary qv-add-btn ${addedFeedback ? 'added' : ''}`}
                    onClick={handleAdd}
                  >
                    {addedFeedback ? (
                      <>
                        <Check size={16} strokeWidth={2} />
                        Added to Bag
                      </>
                    ) : (
                      <>
                        <ShoppingBag size={16} strokeWidth={1.6} />
                        Add to Bag
                      </>
                    )}
                  </button>
                  <button
                    className={`qv-wish-btn ${saved ? 'active' : ''}`}
                    onClick={() => toggleWishlist(product)}
                    aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                  >
                    <Heart size={18} strokeWidth={1.6} fill={saved ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <button className="qv-full-link" onClick={handleViewFull}>
                  View full garment details
                  <ArrowUpRight size={15} strokeWidth={1.6} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </QuickViewContext.Provider>
  );
}

export function useQuickView() {
  return useContext(QuickViewContext);
}
