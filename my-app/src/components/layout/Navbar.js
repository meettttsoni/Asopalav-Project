import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  LogOut,
  Package,
  Copy,
  Check,
  Trash2,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { calculateGST, formatINR } from '../../utils/catalog';
import { LUXE_EASE } from '../common/MotionPrimitives';
import { api } from '../../services/api';

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileShopOpen, setMobileShopOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [annIndex, setAnnIndex] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);

  const searchInputRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isAdmin, userName, userEmail, signOut } = useAuth() || {};
  const { cartCount, addToCart } = useCart();
  const {
    wishlist,
    wishlistCount,
    removeFromWishlist,
    wishlistDrawerOpen,
    setWishlistDrawerOpen
  } = useWishlist();

  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Fetch search results live from backend whenever search drawer opens or query changes
  useEffect(() => {
    if (!searchOpen) return;
    let active = true;
    const timer = setTimeout(() => {
      setSearchLoading(true);
      api
        .getProducts({ search: searchQuery.trim() })
        .then((res) => {
          if (active) {
            setSearchResults((res?.products || []).slice(0, 12));
          }
        })
        .catch(() => {
          if (active) setSearchResults([]);
        })
        .finally(() => {
          if (active) setSearchLoading(false);
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchOpen, searchQuery]);

  const [announcements, setAnnouncements] = useState([]);
  const [popularSearches, setPopularSearches] = useState([]);
  const [shopLinks, setShopLinks] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .getSiteConfig()
      .then((res) => {
        if (!active) return;
        const cfg = res?.config || {};
        if (Array.isArray(cfg.announcements)) setAnnouncements(cfg.announcements);
        if (Array.isArray(cfg.popularSearches)) setPopularSearches(cfg.popularSearches);
      })
      .catch(() => {});

    api
      .getCategories()
      .then((res) => {
        if (active && Array.isArray(res?.categories)) {
          setShopLinks([
            ...res.categories.map((c) => ({ label: c.title, to: `/category/${c.slug}` })),
            { label: 'Explore All Collections', to: '/home' }
          ]);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (announcements.length <= 1) return;
    const timer = setInterval(() => {
      setAnnIndex((prev) => (prev + 1) % announcements.length);
    }, 4800);
    return () => clearInterval(timer);
  }, [announcements.length]);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 80);
    }
  }, [searchOpen]);

  useEffect(() => {
    const anyOverlay = searchOpen || mobileOpen || wishlistDrawerOpen;
    if (anyOverlay) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileOpen(false);
        setWishlistDrawerOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [searchOpen, mobileOpen, wishlistDrawerOpen, setWishlistDrawerOpen]);

  const goToStores = () => {
    setMobileOpen(false);
    navigate('/stores');
  };

  const openProduct = (product) => {
    localStorage.setItem('currentProduct', JSON.stringify(product));
    setSearchOpen(false);
    setWishlistDrawerOpen(false);
    setSearchQuery('');
    navigate(`/product/${product.id}`);
  };

  const handleCopyCoupon = (code) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleSignOut = () => {
    signOut();
    setUserMenuOpen(false);
    navigate('/');
  };

  const currentAnn = announcements[annIndex] || announcements[0] || { text: '', code: null };

  return (
    <>
      {/* Top Announcement Bar — Deep Forest Green (matching asopalav.in) */}
      <div className="announcement-bar">
        <span className="ann-side-spacer" />
        <AnimatePresence mode="wait">
          <motion.div
            key={annIndex}
            className="announcement-text"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35, ease: LUXE_EASE }}
          >
            <span>{currentAnn.text}</span>
            {currentAnn.code && (
              <button
                className="announcement-copy"
                onClick={() => handleCopyCoupon(currentAnn.code)}
                title="Copy coupon code"
              >
                {copiedCode ? <Check size={11} /> : <Copy size={11} />}
                {copiedCode ? 'Copied' : currentAnn.code}
              </button>
            )}
          </motion.div>
        </AnimatePresence>
        <span className="ann-right-label">India · INR</span>
      </div>

      {/* Main Sticky Header — Left Logo · Center Nav · Right Icons */}
      <header className={`atelier-nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="atelier-nav-inner">
          {/* Left: Hamburger (mobile) + Logo (desktop) */}
          <div className="nav-brand-slot">
            <button
              className="nav-hamburger"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={21} strokeWidth={1.6} />
            </button>
            <Link to="/home" className="nav-logo-link" aria-label="Asopalav Home">
              <img
                src="https://asopalav.in/cdn/shop/files/Asopalav-logo-leaf1_300x.png?v=1748939234"
                alt="Asopalav"
                className="nav-logo-img"
              />
            </Link>
          </div>

          {/* Center: Clean Sentence-Case Navigation */}
          <nav className="nav-center-links" aria-label="Main navigation">
            <Link
              to="/home"
              className={`nav-text-btn ${location.pathname === '/home' ? 'active' : ''}`}
            >
              Home
            </Link>

            <div
              className="nav-link-item"
              onMouseEnter={() => setShopOpen(true)}
              onMouseLeave={() => setShopOpen(false)}
            >
              <button
                className={`nav-text-btn ${location.pathname.startsWith('/category') ? 'active' : ''}`}
                onClick={() => setShopOpen((prev) => !prev)}
              >
                Shop
                <ChevronDown
                  size={13}
                  strokeWidth={1.8}
                  style={{
                    transform: shopOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.25s ease'
                  }}
                />
              </button>
              <AnimatePresence>
                {shopOpen && (
                  <motion.div
                    className="nav-mega-dropdown"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.22, ease: LUXE_EASE }}
                  >
                    {shopLinks.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        className="nav-drop-link"
                        onClick={() => setShopOpen(false)}
                      >
                        <span>{item.label}</span>
                        <ChevronRight size={13} strokeWidth={1.5} />
                      </Link>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link
              to="/category/lehenga"
              className="nav-text-btn"
            >
              Wedding Wardrobe
            </Link>

            <Link
              to="/stores"
              className={`nav-text-btn ${location.pathname.startsWith('/stores') ? 'active' : ''}`}
            >
              Our stores
            </Link>

            <Link
              to="/book-video-call"
              className={`nav-text-btn ${location.pathname === '/book-video-call' ? 'active' : ''}`}
            >
              Video call
            </Link>

            <Link
              to="/contact"
              className={`nav-text-btn ${location.pathname === '/contact' ? 'active' : ''}`}
            >
              Contact
            </Link>
          </nav>

          {/* Right Utility Actions */}
          <div className="nav-right-actions">
            <button
              className="nav-icon-btn"
              onClick={() => setSearchOpen(true)}
              aria-label="Search garments"
            >
              <Search size={19} strokeWidth={1.6} />
            </button>

            <button
              className="nav-icon-btn"
              onClick={() => setWishlistDrawerOpen(true)}
              aria-label="Saved wishlist"
            >
              <Heart size={19} strokeWidth={1.6} />
              <AnimatePresence>
                {wishlistCount > 0 && (
                  <motion.span
                    key={wishlistCount}
                    className="nav-count-badge"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0.5 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                  >
                    {wishlistCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {isAuthenticated ? (
              <div className="nav-user-wrap">
                <button
                  className="nav-user-pill"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                >
                  <User size={15} strokeWidth={1.6} />
                  <span className="nav-user-name">{userName || 'Account'}</span>
                </button>
                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      className="nav-user-menu"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="nav-user-email">{userEmail}</div>
                      <Link
                        to="/my-orders"
                        className="nav-user-item"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <Package size={15} strokeWidth={1.6} />
                        My Orders
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          className="nav-user-item"
                          style={{ color: '#07422d', fontWeight: 600 }}
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <ShieldCheck size={15} strokeWidth={1.8} />
                          Admin Panel
                        </Link>
                      )}
                      <button className="nav-user-item" onClick={handleSignOut}>
                        <LogOut size={15} strokeWidth={1.6} />
                        Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                className="nav-icon-btn"
                onClick={() => navigate('/signin')}
                aria-label="Sign in"
              >
                <User size={19} strokeWidth={1.6} />
              </button>
            )}

            <button
              className="nav-icon-btn"
              onClick={() => navigate('/cart')}
              aria-label="Shopping bag"
            >
              <ShoppingBag size={19} strokeWidth={1.6} />
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    className="nav-count-badge"
                    initial={{ scale: 0.45 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0.45 }}
                    transition={{ type: 'spring', stiffness: 480, damping: 18 }}
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>
      </header>

      {/* Search Overlay */}
      <AnimatePresence>
        {searchOpen && (
          <>
            <motion.div
              className="drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSearchOpen(false)}
            />
            <motion.div
              className="search-drawer-panel"
              initial={{ opacity: 0, y: -32 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.32, ease: LUXE_EASE }}
            >
              <div className="search-drawer-inner">
                <div className="search-bar-row">
                  <Search size={20} strokeWidth={1.6} color="#766c61" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    className="search-bar-input"
                    placeholder="Search sarees, patola, gharchola, kurtis..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <button
                    className="nav-icon-btn"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Close search"
                  >
                    <X size={20} strokeWidth={1.6} />
                  </button>
                </div>

                <div className="search-chips-row">
                  <span className="search-chips-label">Popular:</span>
                  {popularSearches.map((chip) => (
                    <button
                      key={chip}
                      className="search-chip"
                      onClick={() => setSearchQuery(chip)}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <div className="search-results-grid">
                  {searchLoading ? (
                    <p style={{ gridColumn: '1 / -1', color: '#766c61', padding: '24px 0' }}>
                      Searching catalog...
                    </p>
                  ) : searchResults.length > 0 ? (
                    searchResults.map((product) => (
                      <button
                        key={product.id}
                        className="search-result-card"
                        style={{ background: 'none', border: 'none', padding: 0 }}
                        onClick={() => openProduct(product)}
                      >
                        <img src={product.image} alt={product.title} />
                        <div className="search-result-name">{product.title}</div>
                        <div className="search-result-price">
                          {formatINR(calculateGST(product.price).totalPrice)}
                        </div>
                      </button>
                    ))
                  ) : (
                    <p style={{ gridColumn: '1 / -1', color: '#766c61', padding: '24px 0' }}>
                      No garments matched &ldquo;{searchQuery}&rdquo;. Try searching for silk, patola, or kurti.
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Wishlist Slide-Over Drawer */}
      <AnimatePresence>
        {wishlistDrawerOpen && (
          <>
            <motion.div
              className="drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setWishlistDrawerOpen(false)}
            />
            <motion.aside
              className="wishlist-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.36, ease: LUXE_EASE }}
              aria-label="Saved wishlist"
            >
              <div className="wishlist-drawer-head">
                <h3>Saved Pieces ({wishlistCount})</h3>
                <button
                  className="nav-icon-btn"
                  onClick={() => setWishlistDrawerOpen(false)}
                  aria-label="Close wishlist"
                >
                  <X size={20} strokeWidth={1.6} />
                </button>
              </div>
              <div className="wishlist-drawer-body">
                {wishlist.length === 0 ? (
                  <div className="wishlist-empty">
                    <Heart size={36} strokeWidth={1.2} color="#b89562" />
                    <p style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 22, color: 'var(--ink)' }}>
                      Your wishlist is empty
                    </p>
                    <p style={{ margin: 0, fontSize: 13 }}>
                      Tap the heart on any garment to save it for later.
                    </p>
                    <button
                      className="btn-atelier-outline"
                      style={{ marginTop: 10 }}
                      onClick={() => {
                        setWishlistDrawerOpen(false);
                        navigate('/category/sarees');
                      }}
                    >
                      Explore Sarees
                    </button>
                  </div>
                ) : (
                  wishlist.map((item) => (
                    <div key={item.id} className="wishlist-item-row">
                      <img
                        src={item.image}
                        alt={item.title}
                        onClick={() => openProduct(item)}
                      />
                      <div>
                        <div
                          className="wishlist-item-title"
                          onClick={() => openProduct(item)}
                        >
                          {item.title}
                        </div>
                        <div className="wishlist-item-price">
                          {formatINR(calculateGST(item.price).totalPrice)} (incl. GST)
                        </div>
                        <div className="wishlist-item-btns">
                          <button
                            className="btn-atelier-primary"
                            style={{ padding: '7px 12px', fontSize: 10 }}
                            onClick={() => {
                              addToCart(item, 1);
                              removeFromWishlist(item.id);
                            }}
                          >
                            Move to Bag
                          </button>
                          <button
                            className="nav-icon-btn"
                            style={{ width: 32, height: 32 }}
                            onClick={() => removeFromWishlist(item.id)}
                            aria-label="Remove from wishlist"
                          >
                            <Trash2 size={14} strokeWidth={1.6} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="mobile-drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.34, ease: LUXE_EASE }}
            >
              <div className="mobile-drawer-head">
                <img
                  src="https://asopalav.in/cdn/shop/files/Asopalav-logo-leaf1_300x.png?v=1748939234"
                  alt="Asopalav"
                />
                <button
                  className="nav-icon-btn"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                >
                  <X size={20} strokeWidth={1.6} />
                </button>
              </div>

              <Link
                to="/home"
                className="mobile-nav-link"
                onClick={() => setMobileOpen(false)}
              >
                <span>Home</span>
                <ArrowRight size={16} />
              </Link>

              <button
                className="mobile-nav-link"
                onClick={() => setMobileShopOpen((p) => !p)}
              >
                <span>Collections</span>
                <ChevronDown
                  size={18}
                  style={{
                    transform: mobileShopOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.25s ease'
                  }}
                />
              </button>
              {mobileShopOpen && (
                <div className="mobile-nav-sub">
                  {shopLinks.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}

              <button className="mobile-nav-link" onClick={goToStores}>
                <span>Our Stores</span>
                <ArrowRight size={16} />
              </button>
              <Link
                to="/book-video-call"
                className="mobile-nav-link"
                onClick={() => setMobileOpen(false)}
              >
                <span>Video Shopping</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/contact"
                className="mobile-nav-link"
                onClick={() => setMobileOpen(false)}
              >
                <span>Contact Us</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/my-orders"
                className="mobile-nav-link"
                onClick={() => setMobileOpen(false)}
              >
                <span>My Orders</span>
                <ArrowRight size={16} />
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="mobile-nav-link"
                  style={{ color: '#07422d', fontWeight: 600 }}
                  onClick={() => setMobileOpen(false)}
                >
                  <span>Admin Panel</span>
                  <ShieldCheck size={16} />
                </Link>
              )}

              <div style={{ marginTop: 'auto', paddingTop: 24 }}>
                {isAuthenticated ? (
                  <button
                    className="btn-atelier-outline"
                    style={{ width: '100%' }}
                    onClick={handleSignOut}
                  >
                    Sign Out ({userName})
                  </button>
                ) : (
                  <Link
                    to="/signin"
                    className="btn-atelier-primary"
                    style={{ width: '100%' }}
                    onClick={() => setMobileOpen(false)}
                  >
                    Sign In / Register
                  </Link>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export default Navbar;
