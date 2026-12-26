import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '../../services/api';
import { LUXE_EASE } from '../common/MotionPrimitives';

function CategorySlider() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getCategories()
      .then((res) => {
        if (active && Array.isArray(res?.categories)) {
          setCategories(res.categories);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section id="collections-section" className="in-section">
      <div className="in-section-head">
        <h2 className="in-serif-heading">
          Shop by <em>category</em>
        </h2>
        <a href="#new-arrivals-section" className="in-underlined-link">
          New arrivals
        </a>
      </div>

      {loading && categories.length === 0 ? (
        <div className="in-cat-grid">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="in-cat-card">
              <div className="in-cat-media in-skeleton" />
              <span className="in-skeleton-line" />
            </div>
          ))}
        </div>
      ) : (
        <div className="in-cat-grid">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.slug}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: idx * 0.06, ease: LUXE_EASE }}
            >
              <Link to={`/category/${cat.slug}`} className="in-cat-card">
                <div className="in-cat-media">
                  <img src={cat.image} alt={cat.title} />
                </div>
                <span className="in-cat-label">{cat.title}</span>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
}

export default CategorySlider;
