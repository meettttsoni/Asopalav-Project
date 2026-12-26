import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Leaf, Plus, Minus } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import HeroCarousel from '../components/home/HeroCarousel';
import CategorySlider from '../components/home/CategorySlider';
import WeddingPlanner from '../components/home/WeddingPlanner';
import Footer from '../components/layout/Footer';
import { Reveal, LUXE_EASE } from '../components/common/MotionPrimitives';
import { useWishlist } from '../context/WishlistContext';
import { calculateGST, formatINR } from '../utils/catalog';
import { api } from '../services/api';

function Home() {
  const navigate = useNavigate();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [featured, setFeatured] = useState({ sarees: [], salwar: [], lehenga: [], kurtis: [] });
  const [faqs, setFaqs] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .getFeatured()
      .then((res) => {
        if (active && res?.featuredProducts) {
          setFeatured(res.featuredProducts);
        }
      })
      .catch(() => {});

    api
      .getSiteConfig()
      .then((res) => {
        if (active && Array.isArray(res?.config?.faqs)) {
          setFaqs(res.config.faqs);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Build "New arrivals" horizontal strip blending all 4 categories
  const newArrivals = [
    featured.sarees?.[0],
    featured.lehenga?.[0],
    featured.salwar?.[0],
    featured.kurtis?.[0],
    featured.sarees?.[1],
    featured.lehenga?.[1]
  ].filter(Boolean);

  return (
    <div className="HomePage">
      <Navbar />
      <main>
        {/* 1. Full-Bleed Heritage Hero + 3-item Info Strip */}
        <HeroCarousel />

        {/* 2. Shop by Category */}
        <CategorySlider />

        <div className="in-hairline-divider" />

        {/* 3. The Wedding Planner — Dress for each celebration */}
        <WeddingPlanner />

        <div className="in-hairline-divider" />

        {/* 4. New Arrivals Horizontal Showcase */}
        <section id="new-arrivals-section" className="in-section">
          <div className="in-section-head">
            <h2 className="in-serif-heading">
              New <em>arrivals</em>
            </h2>
            <Link to="/category/sarees" className="in-underlined-link">
              View all
            </Link>
          </div>

          <div className="in-arrivals-scroller">
            {newArrivals.map((p, idx) => {
              const wished = isWishlisted(p.id);
              const total = calculateGST(p.price).totalPrice;
              const isHandpicked = idx % 2 === 1;

              return (
                <article
                  key={p.id}
                  className="in-arrival-card"
                  onClick={() => navigate(`/product/${p.id}`)}
                >
                  <div className="in-arrival-media">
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
                  <h3 className="in-arrival-title">{p.title}</h3>
                  <div className="in-arrival-price">{formatINR(total, true)}</div>
                  <span className={`in-tag-pill ${isHandpicked ? 'is-dark' : ''}`}>
                    {isHandpicked ? 'Handpicked' : 'New Arrival'}
                  </span>
                </article>
              );
            })}
          </div>
        </section>

        {/* 5. Personal Shopping Warm Cream Band */}
        <section className="in-personal-band">
          <Reveal>
            <div className="in-personal-leaf" aria-hidden="true">
              <Leaf size={30} strokeWidth={1.3} color="#b59255" />
            </div>
            <h2 className="in-serif-heading">Personal shopping</h2>
            <div className="in-personal-links">
              <a
                href="https://wa.me/919925008050"
                target="_blank"
                rel="noopener noreferrer"
                className="in-underlined-link"
              >
                Chat on WhatsApp
              </a>
              <Link to="/stores" className="in-underlined-link">
                Visit a store
              </Link>
            </div>
          </Reveal>
        </section>

        {/* 6. Shopping with Asopalav — 2-Column FAQ */}
        <section className="in-section in-faq-section">
          <div className="in-faq-grid">
            <div>
              <span className="in-kicker">AT YOUR SERVICE</span>
              <h2 className="in-serif-heading" style={{ marginBottom: 20 }}>
                Shopping with <em>Asopalav</em>
              </h2>
              <Link to="/stores" className="in-underlined-link">
                Visit a store
              </Link>
            </div>

            <div className="in-faq-list">
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="in-faq-item">
                    <button
                      type="button"
                      className="in-faq-btn"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    >
                      <span>{item.q}</span>
                      {isOpen ? <Minus size={16} strokeWidth={1.5} /> : <Plus size={16} strokeWidth={1.5} />}
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25, ease: LUXE_EASE }}
                          style={{ overflow: 'hidden' }}
                        >
                          <p className="in-faq-answer">{item.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default Home;
