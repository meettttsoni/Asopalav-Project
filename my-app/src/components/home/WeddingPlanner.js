import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShoppingBag, Heart } from 'lucide-react';
import { api } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { calculateGST, formatINR } from '../../utils/catalog';
import { LUXE_EASE } from '../common/MotionPrimitives';

function WeddingPlanner() {
  const navigate = useNavigate();
  const { addToCart, showNotification } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [celebrations, setCelebrations] = useState([]);
  const [role, setRole] = useState('bride');
  const [activeEvent, setActiveEvent] = useState('wedding');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  const [wardrobe, setWardrobe] = useState(() => {
    try {
      const saved = localStorage.getItem('asopalav_wedding_wardrobe');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Load celebration tabs strictly from backend API
  useEffect(() => {
    let active = true;
    api
      .getSiteConfig()
      .then((res) => {
        if (active && Array.isArray(res?.config?.celebrations)) {
          setCelebrations(res.config.celebrations);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('asopalav_wedding_wardrobe', JSON.stringify(wardrobe));
    } catch {
      // ignore storage quota errors
    }
  }, [wardrobe]);

  const currentEvent = celebrations.find((c) => c.key === activeEvent) || celebrations[0];
  const fetchCategory = currentEvent
    ? role === 'bride'
      ? currentEvent.brideCat
      : currentEvent.guestCat
    : null;

  // Fetch matching celebration outfits live from backend API
  useEffect(() => {
    if (!fetchCategory) return;
    let active = true;
    setLoading(true);
    api
      .getProducts({ category: fetchCategory })
      .then((res) => {
        if (active && Array.isArray(res?.products)) {
          setProducts(res.products.slice(0, 4));
        }
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchCategory]);

  if (celebrations.length === 0) return null;

  const selectForEvent = (product) => {
    setWardrobe((prev) => {
      const already = prev[activeEvent]?.id === product.id;
      if (already) {
        const next = { ...prev };
        delete next[activeEvent];
        return next;
      }
      return {
        ...prev,
        [activeEvent]: {
          ...product,
          eventLabel: currentEvent.label,
          eventKey: activeEvent
        }
      };
    });
  };

  const removeFromWardrobe = (eventKey) => {
    setWardrobe((prev) => {
      const next = { ...prev };
      delete next[eventKey];
      return next;
    });
  };

  const selectedEntries = celebrations
    .filter((c) => Boolean(wardrobe[c.key]))
    .map((c) => ({ ...c, product: wardrobe[c.key] }));

  const handleAddAllToBag = async () => {
    for (const entry of selectedEntries) {
      await addToCart(entry.product, 1);
    }
    showNotification?.(`Added ${selectedEntries.length} wedding looks to your bag!`, 'success');
  };

  return (
    <section className="in-section in-planner-section" aria-label="The Wedding Planner">
      <div className="in-planner-top">
        <div>
          <span className="in-kicker">THE WEDDING PLANNER</span>
          <h2 className="in-serif-heading">
            Dress for each <em>celebration</em>
          </h2>
        </div>

        <div className="in-role-toggle" role="tablist" aria-label="Shopping role">
          <button
            type="button"
            role="tab"
            aria-selected={role === 'bride'}
            className={`in-role-btn ${role === 'bride' ? 'active' : ''}`}
            onClick={() => setRole('bride')}
          >
            For the bride
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={role === 'guest'}
            className={`in-role-btn ${role === 'guest' ? 'active' : ''}`}
            onClick={() => setRole('guest')}
          >
            For the guest
          </button>
        </div>
      </div>

      <div className="in-event-tabs" role="tablist">
        {celebrations.map((ev) => {
          const isActive = ev.key === activeEvent;
          return (
            <button
              key={ev.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`in-event-tab ${isActive ? 'active' : ''}`}
              onClick={() => setActiveEvent(ev.key)}
            >
              <span className="in-event-num">{ev.num}</span>
              <span className="in-event-label">{ev.label}</span>
              {isActive && (
                <motion.span
                  layoutId="planner-tab-line"
                  className="in-event-active-bar"
                  transition={{ duration: 0.28, ease: LUXE_EASE }}
                />
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${role}-${activeEvent}`}
          className="in-planner-grid"
          style={{ opacity: loading ? 0.55 : 1 }}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: loading ? 0.55 : 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.32, ease: LUXE_EASE }}
        >
          {products.map((p) => {
            const isSelected = wardrobe[activeEvent]?.id === p.id;
            const wished = isWishlisted(p.id);
            const total = calculateGST(p.price).totalPrice;

            return (
              <div key={p.id} className="in-planner-card">
                <div className="in-planner-media" onClick={() => navigate(`/product/${p.id}`)}>
                  <img src={p.image} alt={p.title} loading="lazy" />
                  <button
                    type="button"
                    className={`in-card-heart ${wished ? 'active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWishlist(p);
                    }}
                    aria-label="Toggle wishlist"
                  >
                    <Heart size={16} strokeWidth={1.5} fill={wished ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div className="in-planner-meta" onClick={() => navigate(`/product/${p.id}`)}>
                  <h3 className="in-planner-title">{p.title}</h3>
                  <div className="in-planner-price">{formatINR(total, true)}</div>
                </div>

                <button
                  type="button"
                  className={`in-choose-btn ${isSelected ? 'selected' : ''}`}
                  onClick={() => selectForEvent(p)}
                >
                  {isSelected
                    ? `Selected for ${currentEvent.label}`
                    : `Choose for ${currentEvent.label}`}
                </button>
              </div>
            );
          })}
        </motion.div>
      </AnimatePresence>

      <div className="in-wardrobe-tray">
        <div className="in-wardrobe-summary">
          <div className="in-wardrobe-thumbs">
            {selectedEntries.slice(0, 4).map((entry) => (
              <img key={entry.key} src={entry.product.image} alt={entry.label} />
            ))}
          </div>
          <span className="in-wardrobe-count">
            {selectedEntries.length} of {celebrations.length} looks selected
          </span>
        </div>

        <div className="in-wardrobe-bar">
          <strong className="in-wardrobe-title">Your wedding wardrobe</strong>

          <div className="in-wardrobe-pills">
            {selectedEntries.length === 0 ? (
              <span className="in-wardrobe-empty">
                Select outfits above to build your complete celebration wardrobe.
              </span>
            ) : (
              selectedEntries.map((entry) => (
                <div key={entry.key} className="in-wardrobe-pill">
                  <img
                    src={entry.product.image}
                    alt={entry.product.title}
                    onClick={() => navigate(`/product/${entry.product.id}`)}
                  />
                  <div onClick={() => navigate(`/product/${entry.product.id}`)}>
                    <span className="in-wp-event">{entry.label}</span>
                    <span className="in-wp-name">{entry.product.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromWardrobe(entry.key)}
                    aria-label={`Remove ${entry.label} look`}
                  >
                    <X size={14} strokeWidth={1.7} />
                  </button>
                </div>
              ))
            )}
          </div>

          {selectedEntries.length > 0 && (
            <button
              type="button"
              className="btn-atelier-primary"
              style={{ flexShrink: 0, padding: '11px 18px', fontSize: 11 }}
              onClick={handleAddAllToBag}
            >
              <ShoppingBag size={14} />
              Add All ({selectedEntries.length})
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export default WeddingPlanner;
