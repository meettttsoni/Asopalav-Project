import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { LUXE_EASE } from '../common/MotionPrimitives';
import { api } from '../../services/api';

function HeroCarousel() {
  const navigate = useNavigate();
  const [slides, setSlides] = useState([]);
  const [infoStrip, setInfoStrip] = useState([]);
  const [index, setIndex] = useState(0);
  const heroRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start']
  });

  const imgY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);

  useEffect(() => {
    let active = true;
    api
      .getSiteConfig()
      .then((res) => {
        if (!active) return;
        const cfg = res?.config || {};
        if (Array.isArray(cfg.heroSlides)) setSlides(cfg.heroSlides);
        if (Array.isArray(cfg.infoStrip)) setInfoStrip(cfg.infoStrip);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const slide = slides[index] || slides[0];

  const scrollToStores = () => {
    navigate('/stores');
  };

  return (
    <section ref={heroRef} className="in-hero-wrapper" aria-label="Featured collections">
      <div className="in-hero-stage">
        {slide && (
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              className="in-hero-slide"
              style={{ y: imgY }}
              initial={{ opacity: 0.2, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.15 }}
              transition={{ duration: 0.75, ease: LUXE_EASE }}
            >
              <Link to={slide.ctaTo} className="in-hero-link" aria-label={slide.alt}>
                <picture className="in-hero-picture">
                  <source media="(max-width: 749px)" srcSet={slide.mobileImage} />
                  <img
                    src={slide.desktopImage}
                    alt={slide.alt}
                    className={`in-hero-img ${slide.isArtwork ? 'is-artwork' : 'is-editorial'}`}
                  />
                </picture>

                {!slide.isArtwork && (
                  <div className="in-hero-overlay">
                    <div className="in-hero-overlay-copy">
                      <span className="in-hero-devanagari">{slide.devanagari}</span>
                      <span className="in-hero-sub">{slide.subtitle}</span>
                      <p className="in-hero-note">{slide.note}</p>
                      <span className="in-hero-cta">
                        {slide.ctaLabel}
                        <ArrowRight size={14} strokeWidth={1.7} />
                      </span>
                    </div>
                  </div>
                )}
              </Link>
            </motion.div>
          </AnimatePresence>
        )}

        {slides.length > 1 && (
          <div className="in-hero-controls">
            <div className="in-hero-dots">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  className={`in-hero-dot ${i === index ? 'active' : ''}`}
                  onClick={() => setIndex(i)}
                  aria-label={`Show slide ${i + 1}`}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {infoStrip.length > 0 && (
        <div className="in-info-strip">
          {infoStrip.map((item, i) => (
            <React.Fragment key={item.label}>
              {i > 0 && <span className="in-info-sep" aria-hidden="true" />}
              {item.action === 'stores' ? (
                <button type="button" className="in-info-item is-link" onClick={scrollToStores}>
                  {item.label}
                </button>
              ) : (
                <div className="in-info-item">{item.label}</div>
              )}
            </React.Fragment>
          ))}
        </div>
      )}
    </section>
  );
}

export default HeroCarousel;
