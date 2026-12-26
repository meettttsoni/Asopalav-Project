import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart,
  ShoppingBag,
  Ruler,
  ChevronDown,
  ChevronRight,
  Truck,
  ShieldCheck,
  Video,
  Check,
  X
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import ProductCard from '../components/product/ProductCard';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import {
  getProductGallery,
  calculateGST,
  formatINR,
  inferFabric
} from '../utils/catalog';
import { SectionHeading, Reveal, LUXE_EASE } from '../components/common/MotionPrimitives';
import InteractiveZoomImage from '../components/common/InteractiveZoomImage';
import { api } from '../services/api';

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const ACCORDIONS = [
  {
    id: 'description',
    title: 'Craft & Description',
    content: (product) =>
      `Thoughtfully finished with authentic Indian craftsmanship, this ${product.title.toLowerCase()} balances timeless silhouette with modern comfort. Ideal for weddings, festive gatherings, and cherished family celebrations.`
  },
  {
    id: 'care',
    title: 'Fabric & Care Guide',
    content: () =>
      'Dry clean recommended for silk, embroidered, and zari garments. Store folded in soft muslin cloth away from direct sunlight and perfume sprays to preserve thread lustre.'
  },
  {
    id: 'shipping',
    title: 'Shipping & Returns',
    content: () =>
      'Dispatched within 2–3 business days from our Ahmedabad flagship. Complimentary insured pan-India shipping above ₹5,000. Easy size exchange within 7 days of delivery.'
  }
];

function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, showNotification } = useCart();
  const { isAuthenticated } = useAuth() || {};
  const { isWishlisted, toggleWishlist, recentlyViewed, addRecentlyViewed } = useWishlist();

  const [product, setProduct] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedSize, setSelectedSize] = useState('M');
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [showLightbox, setShowLightbox] = useState(false);
  const [openAccordion, setOpenAccordion] = useState('description');
  const [pincode, setPincode] = useState('');
  const [deliveryResult, setDeliveryResult] = useState(null);
  const [addedAnim, setAddedAnim] = useState(false);

  // Fetch product, server-computed GST pricing, and related pieces strictly from backend API
  useEffect(() => {
    let active = true;
    window.scrollTo({ top: 0, behavior: 'instant' });
    setLoading(true);
    setActiveImage(0);
    setQuantity(1);
    setDeliveryResult(null);

    api
      .getProductById(id)
      .then((res) => {
        if (!active) return;
        const p = res?.product || null;
        setProduct(p);
        setPricing(res?.pricing || null);
        setRelated(res?.related || []);
        if (p) {
          addRecentlyViewed(p);
        }
      })
      .catch(() => {
        if (active) {
          setProduct(null);
          setPricing(null);
          setRelated([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, addRecentlyViewed]);

  const gallery = useMemo(() => getProductGallery(product), [product]);
  const currentView = gallery[activeImage] || gallery[0];

  const recentOthers = useMemo(
    () => recentlyViewed.filter((p) => String(p.id) !== String(product?.id)).slice(0, 4),
    [recentlyViewed, product?.id]
  );

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="cart-page">
          <div className="empty-state-panel">
            <p style={{ margin: 0, color: 'var(--ink-muted)' }}>Loading garment details...</p>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (!product) {
    return (
      <>
        <Navbar />
        <div className="cart-page">
          <div className="empty-state-panel">
            <h2>Garment not found</h2>
            <p>This piece may have moved or is currently unavailable.</p>
            <button className="btn-atelier-primary" onClick={() => navigate('/home')}>
              Return to Boutique
            </button>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  const priceInfo = pricing
    ? { basePrice: pricing.unitBase, gstAmount: pricing.unitGst, totalPrice: pricing.unitTotal }
    : calculateGST(product.price);
  const saved = isWishlisted(product.id);
  const fabric = product.fabric || inferFabric(product.title);

  const handleAddToCart = () => {
    addToCart({ ...product, selectedSize }, quantity);
    setAddedAnim(true);
    setTimeout(() => setAddedAnim(false), 1800);
  };

  const handleBuyNow = () => {
    const checkoutState = {
      items: [{ ...product, selectedSize, quantity }]
    };

    if (!isAuthenticated) {
      showNotification?.('Please sign in first to buy this item.', 'info');
      navigate('/signin', {
        state: {
          from: '/checkout',
          checkoutState
        }
      });
      return;
    }

    navigate('/checkout', { state: checkoutState });
  };

  const handleCheckPincode = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode.trim())) {
      setDeliveryResult({ error: true, text: 'Enter a valid 6-digit Indian pincode.' });
      return;
    }
    try {
      const res = await api.checkDelivery(pincode.trim());
      setDeliveryResult({ error: false, text: res.message });
    } catch (err) {
      setDeliveryResult({ error: true, text: err.message || 'Could not check delivery.' });
    }
  };

  return (
    <div className="pdp-page">
      <Navbar />
      <div className="pdp-inner" style={{ paddingTop: 28 }}>
        <nav className="cat-breadcrumb" style={{ marginBottom: 26 }}>
          <Link to="/home">Home</Link>
          <ChevronRight size={13} />
          {product.category && (
            <>
              <Link to={`/category/${product.category}`}>
                {product.categoryTitle || product.category}
              </Link>
              <ChevronRight size={13} />
            </>
          )}
          <span style={{ color: 'var(--ink)' }}>{product.title}</span>
        </nav>

        <div className="pdp-grid">
          <div className={`pdp-gallery ${gallery.length <= 1 ? 'single-image' : ''}`}>
            {gallery.length > 1 && (
              <div className="pdp-thumbs">
                {gallery.map((view, i) => (
                  <button
                    key={view.src + i}
                    className={`pdp-thumb ${activeImage === i ? 'active' : ''}`}
                    onClick={() => setActiveImage(i)}
                    aria-label={view.label}
                  >
                    <img src={view.src} alt={`${product.title} — ${view.label}`} />
                  </button>
                ))}
              </div>
            )}
            <div className="pdp-main-frame">
              {currentView && (
                <InteractiveZoomImage
                  src={currentView.src}
                  alt={product.title}
                  zoom={1.35}
                  showHint
                  hintText="Hover to zoom · Click to expand"
                  onClick={() => setShowLightbox(true)}
                />
              )}
              {product.badge && <span className="prod-badge">{product.badge}</span>}
            </div>
          </div>

          <Reveal className="pdp-info-panel">
            <span className="pdp-kicker">
              {product.categoryTitle || 'Asopalav Atelier'} · {fabric}
            </span>
            <h1 className="pdp-title">{product.title}</h1>

            <div className="pdp-price-box">
              <div className="pdp-price-main">{formatINR(priceInfo.totalPrice, true)}</div>
              <div className="pdp-price-breakdown">
                Base price {formatINR(priceInfo.basePrice, true)} + GST (12%) {formatINR(priceInfo.gstAmount, true)}
              </div>
            </div>

            <div className="pdp-block">
              <div className="pdp-label-row">
                <span className="pdp-label">Select Size: {selectedSize}</span>
                <button
                  className="btn-atelier-link"
                  style={{ fontSize: 11 }}
                  onClick={() => setShowSizeChart(true)}
                >
                  <Ruler size={13} strokeWidth={1.6} />
                  Size Guide
                </button>
              </div>
              <div className="pdp-size-grid">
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

            <div className="pdp-block">
              <span className="pdp-label" style={{ display: 'block', marginBottom: 10 }}>
                Quantity
              </span>
              <div className="pdp-qty-row">
                <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease">−</button>
                <span>{quantity}</span>
                <button onClick={() => setQuantity((q) => q + 1)} aria-label="Increase">+</button>
              </div>
            </div>

            <div className="pdp-actions">
              <button
                className="btn-atelier-primary"
                style={addedAnim ? { background: 'var(--success)', borderColor: 'var(--success)' } : {}}
                onClick={handleAddToCart}
              >
                {addedAnim ? <Check size={16} /> : <ShoppingBag size={16} strokeWidth={1.6} />}
                {addedAnim ? 'Added' : 'Add to Bag'}
              </button>
              <button className="btn-atelier-outline" onClick={handleBuyNow}>Buy Now</button>
              <motion.button
                className={`qv-wish-btn ${saved ? 'active' : ''}`}
                onClick={() => toggleWishlist(product)}
                whileTap={{ scale: 0.85 }}
                aria-label="Toggle wishlist"
              >
                <Heart size={18} strokeWidth={1.6} fill={saved ? 'currentColor' : 'none'} />
              </motion.button>
            </div>

            <div className="pdp-pincode-box">
              <span className="pdp-label" style={{ fontSize: 11 }}>Check Delivery Estimate</span>
              <form className="pdp-pincode-form" onSubmit={handleCheckPincode}>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Enter 6-digit pincode"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                />
                <button type="submit" className="btn-atelier-outline" style={{ padding: '8px 16px', fontSize: 11 }}>
                  Check
                </button>
              </form>
              {deliveryResult && (
                <div
                  className="pdp-pincode-result"
                  style={{ color: deliveryResult.error ? 'var(--danger)' : 'var(--success)' }}
                >
                  {!deliveryResult.error && <Truck size={14} />}
                  <span>{deliveryResult.text}</span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginBottom: 22, fontSize: 12, color: 'var(--ink-muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={14} color="#9a7643" /> Authentic Craft
              </span>
              <Link
                to="/book-video-call"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', color: 'var(--maroon)' }}
              >
                <Video size={14} /> View on Video Call
              </Link>
            </div>

            <div>
              {ACCORDIONS.map((item) => {
                const isOpen = openAccordion === item.id;
                return (
                  <div key={item.id} className="pdp-accordion-item">
                    <button
                      className="pdp-accordion-btn"
                      onClick={() => setOpenAccordion(isOpen ? '' : item.id)}
                    >
                      <span>{item.title}</span>
                      <ChevronDown
                        size={16}
                        style={{
                          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.25s ease'
                        }}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: LUXE_EASE }}
                          style={{ overflow: 'hidden' }}
                        >
                          <div className="pdp-accordion-body">{item.content(product)}</div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>

        {related.length > 0 && (
          <section style={{ marginBottom: 72 }}>
            <SectionHeading kicker="Complete the Look" title="You May Also Adore" />
            <div className="atelier-prod-grid-4">
              {related.map((p, i) => (
                <ProductCard key={p.id} {...p} index={i} />
              ))}
            </div>
          </section>
        )}

        {recentOthers.length > 0 && (
          <section>
            <SectionHeading kicker="Your Trail" title="Recently Viewed" />
            <div className="atelier-prod-grid-4">
              {recentOthers.map((p, i) => (
                <ProductCard key={p.id} {...p} index={i} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Fullscreen Lightbox Zoom Modal */}
      <AnimatePresence>
        {showLightbox && currentView && (
          <motion.div
            className="lightbox-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowLightbox(false)}
          >
            <button
              className="lightbox-close"
              onClick={() => setShowLightbox(false)}
              aria-label="Close expanded view"
            >
              <X size={20} strokeWidth={1.6} />
            </button>
            <motion.div
              className="lightbox-frame"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.3, ease: LUXE_EASE }}
              onClick={(e) => e.stopPropagation()}
            >
              <InteractiveZoomImage
                src={currentView.src}
                alt={product.title}
                zoom={1.45}
                showHint
                hintText="Move cursor to inspect details"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Size Chart Modal */}
      <AnimatePresence>
        {showSizeChart && (
          <motion.div
            className="qv-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowSizeChart(false)}
          >
            <motion.div
              className="size-modal-card"
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 30, margin: 0, fontWeight: 500 }}>
                  Size Guide
                </h2>
                <button className="nav-icon-btn" onClick={() => setShowSizeChart(false)}>
                  <X size={20} />
                </button>
              </div>
              <p style={{ fontSize: 13, color: 'var(--ink-muted)', margin: '6px 0 0' }}>
                All measurements are in inches. For custom bridal tailoring, book a video session.
              </p>
              <table className="size-table">
                <thead>
                  <tr><th>Size</th><th>Bust</th><th>Waist</th><th>Hip</th></tr>
                </thead>
                <tbody>
                  {[
                    ['XS', '32–34', '26–28', '34–36'],
                    ['S', '34–36', '28–30', '36–38'],
                    ['M', '36–38', '30–32', '38–40'],
                    ['L', '38–40', '32–34', '40–42'],
                    ['XL', '40–42', '34–36', '42–44'],
                    ['XXL', '42–44', '36–38', '44–46']
                  ].map((row) => (
                    <tr key={row[0]}>
                      <td><strong>{row[0]}</strong></td>
                      <td>{row[1]}</td>
                      <td>{row[2]}</td>
                      <td>{row[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}

export default ProductDetail;
