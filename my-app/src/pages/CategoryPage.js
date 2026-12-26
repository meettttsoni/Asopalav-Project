import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  SlidersHorizontal,
  X,
  Plus,
  Minus,
  LayoutGrid,
  Grid3x3,
  Columns2
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import ProductCard from '../components/product/ProductCard';
import { LUXE_EASE } from '../components/common/MotionPrimitives';
import { api } from '../services/api';

function CategoryPage() {
  const { slug } = useParams();
  const categoryName = (slug || 'sarees').toLowerCase();

  const [categories, setCategories] = useState([]);
  const [filterMeta, setFilterMeta] = useState({
    priceRanges: [],
    sizes: [],
    colours: [],
    fabrics: [],
    works: []
  });
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState(4);
  const [sortBy, setSortBy] = useState('featured');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState('colour');

  const [selectedPriceRanges, setSelectedPriceRanges] = useState([]);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [selectedColours, setSelectedColours] = useState([]);
  const [selectedFabrics, setSelectedFabrics] = useState([]);
  const [selectedWorks, setSelectedWorks] = useState([]);

  // Fetch categories & live filter options (with real DB counts) from backend
  useEffect(() => {
    let active = true;
    api
      .getCategories()
      .then((res) => {
        if (active && Array.isArray(res?.categories)) {
          setCategories(res.categories);
        }
      })
      .catch(() => {});

    api
      .getFilters(categoryName)
      .then((res) => {
        if (active && res?.success) {
          setFilterMeta({
            priceRanges: res.priceRanges || [],
            sizes: res.sizes || [],
            colours: res.colours || [],
            fabrics: res.fabrics || [],
            works: res.works || []
          });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [categoryName]);

  useEffect(() => {
    setSelectedPriceRanges([]);
    setSelectedSizes([]);
    setSelectedColours([]);
    setSelectedFabrics([]);
    setSelectedWorks([]);
  }, [categoryName]);

  useEffect(() => {
    let active = true;
    const keywordTypes = [...selectedColours, ...selectedFabrics, ...selectedWorks];
    setLoading(true);
    api
      .getProducts({
        category: categoryName,
        types: keywordTypes.join(','),
        priceRanges: selectedPriceRanges.join(','),
        sort: sortBy === 'featured' ? '' : sortBy
      })
      .then((res) => {
        if (active) setProducts(res?.products || []);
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
  }, [categoryName, selectedPriceRanges, selectedColours, selectedFabrics, selectedWorks, sortBy]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    const onKey = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  const toggleIn = (setter, value) => {
    setter((prev) => (prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value]));
  };

  const clearAll = () => {
    setSelectedPriceRanges([]);
    setSelectedSizes([]);
    setSelectedColours([]);
    setSelectedFabrics([]);
    setSelectedWorks([]);
    setSortBy('featured');
  };

  const openDrawerTo = (group) => {
    setOpenGroup(group);
    setDrawerOpen(true);
  };

  const meta = categories.find((c) => c.slug === categoryName) || {
    slug: categoryName,
    title: categoryName.charAt(0).toUpperCase() + categoryName.slice(1),
    description: '',
    count: products.length
  };

  const activeChips = [
    ...selectedPriceRanges.map((id) => ({
      label: filterMeta.priceRanges.find((r) => r.id === id)?.label || id,
      remove: () => toggleIn(setSelectedPriceRanges, id)
    })),
    ...selectedSizes.map((s) => ({ label: `Size: ${s}`, remove: () => toggleIn(setSelectedSizes, s) })),
    ...selectedColours.map((c) => ({ label: c, remove: () => toggleIn(setSelectedColours, c) })),
    ...selectedFabrics.map((f) => ({ label: f, remove: () => toggleIn(setSelectedFabrics, f) })),
    ...selectedWorks.map((w) => ({ label: w, remove: () => toggleIn(setSelectedWorks, w) }))
  ];

  return (
    <div className="cat-page">
      <Navbar />

      <section className="in-cat-header">
        <div className="in-cat-header-top">
          <div className="in-cat-title-line">
            <h1 className="in-cat-h1">{meta.title}</h1>
            <span className="in-cat-count">{loading ? '…' : `${products.length} styles`}</span>
          </div>
          <p className="in-cat-desc">{meta.description}</p>
        </div>

        <div className="in-cat-pills-row">
          {categories.map((c) => (
            <Link
              key={c.slug}
              to={`/category/${c.slug}`}
              className={`in-cat-circle-pill ${c.slug === categoryName ? 'active' : ''}`}
            >
              <img src={c.image} alt={c.title} />
              <span>{c.title}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="in-filter-bar">
        <div className="in-filter-bar-left">
          <button
            type="button"
            className="in-filter-trigger"
            onClick={() => openDrawerTo('colour')}
          >
            <SlidersHorizontal size={15} strokeWidth={1.6} />
            <span>Filters</span>
            {activeChips.length > 0 && (
              <span className="in-filter-count-dot">{activeChips.length}</span>
            )}
          </button>

          <span className="in-info-sep" />

          <div className="in-quick-filter-links">
            <button type="button" onClick={() => openDrawerTo('price')}>Price</button>
            <button type="button" onClick={() => openDrawerTo('size')}>Size</button>
            <button type="button" onClick={() => openDrawerTo('colour')}>Colour</button>
            <button type="button" onClick={() => openDrawerTo('fabric')}>Fabric</button>
            <button type="button" onClick={() => openDrawerTo('work')}>Work</button>
          </div>
        </div>

        <div className="in-filter-bar-right">
          <label className="in-sort-wrap">
            <span>Sort by</span>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="featured">Featured</option>
              <option value="price-low">Price, low to high</option>
              <option value="price-high">Price, high to low</option>
              <option value="name-az">Alphabetically, A–Z</option>
              <option value="name-za">Alphabetically, Z–A</option>
            </select>
          </label>

          <div className="cat-view-toggle" role="group" aria-label="Grid columns">
            <button
              className={`cat-view-btn ${viewMode === 2 ? 'active' : ''}`}
              onClick={() => setViewMode(2)}
              aria-label="2 columns"
            >
              <Columns2 size={15} strokeWidth={1.6} />
            </button>
            <button
              className={`cat-view-btn ${viewMode === 3 ? 'active' : ''}`}
              onClick={() => setViewMode(3)}
              aria-label="3 columns"
            >
              <Grid3x3 size={15} strokeWidth={1.6} />
            </button>
            <button
              className={`cat-view-btn ${viewMode === 4 ? 'active' : ''}`}
              onClick={() => setViewMode(4)}
              aria-label="4 columns"
            >
              <LayoutGrid size={15} strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </div>

      <div className="in-cat-grid-wrap">
        {activeChips.length > 0 && (
          <div className="active-chips-bar">
            {activeChips.map((chip) => (
              <button key={chip.label} className="active-chip" onClick={chip.remove}>
                {chip.label} <X size={12} />
              </button>
            ))}
            <button className="clear-all-link" onClick={clearAll}>
              Clear all
            </button>
          </div>
        )}

        {loading ? (
          <div className="cat-empty-state">
            <p style={{ margin: 0, color: 'var(--ink-muted)' }}>Loading designs...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="cat-empty-state">
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 28, margin: '0 0 10px' }}>
              No garments match these filters
            </h3>
            <p style={{ color: 'var(--ink-muted)', margin: '0 0 22px', fontSize: 14 }}>
              Try removing a colour, fabric, or price filter.
            </p>
            <button className="btn-atelier-primary" onClick={clearAll}>
              Reset Filters
            </button>
          </div>
        ) : (
          <motion.div layout className={`cat-products-grid cols-${viewMode}`}>
            <AnimatePresence mode="popLayout">
              {products.map((p, idx) => (
                <motion.div
                  layout
                  key={p.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.3, delay: Math.min(idx * 0.02, 0.16), ease: LUXE_EASE }}
                >
                  <ProductCard
                    id={p.id}
                    title={p.title}
                    price={p.price}
                    image={p.image}
                    hoverImage={p.hoverImage}
                    images={p.images}
                    category={categoryName}
                    categoryLabel={meta.title}
                    index={idx}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* API-Driven Slide-Over Filters Drawer with Live Counts */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              className="drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              className="in-filter-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.32, ease: LUXE_EASE }}
              aria-label="Filters"
            >
              <div className="in-fd-head">
                <h2>Filters</h2>
                <button
                  type="button"
                  className="nav-icon-btn"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close filters"
                >
                  <X size={20} strokeWidth={1.6} />
                </button>
              </div>

              <div className="in-fd-body">
                {/* Price */}
                <div className="in-fd-group">
                  <button
                    type="button"
                    className="in-fd-trigger"
                    onClick={() => setOpenGroup(openGroup === 'price' ? '' : 'price')}
                  >
                    <span>Price</span>
                    {openGroup === 'price' ? <Minus size={16} /> : <Plus size={16} />}
                  </button>
                  {openGroup === 'price' && (
                    <div className="in-fd-options single-col">
                      {filterMeta.priceRanges.map((r) => (
                        <label key={r.id} className="in-fd-check" style={{ justifyContent: 'space-between' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                            <input
                              type="checkbox"
                              checked={selectedPriceRanges.includes(r.id)}
                              onChange={() => toggleIn(setSelectedPriceRanges, r.id)}
                            />
                            <span>{r.label}</span>
                          </span>
                          <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{r.count}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {/* Size */}
                <div className="in-fd-group">
                  <button
                    type="button"
                    className="in-fd-trigger"
                    onClick={() => setOpenGroup(openGroup === 'size' ? '' : 'size')}
                  >
                    <span>Size</span>
                    {openGroup === 'size' ? <Minus size={16} /> : <Plus size={16} />}
                  </button>
                  {openGroup === 'size' && (
                    <div className="in-fd-options">
                      {filterMeta.sizes.map((sz) => (
                        <label key={sz} className="in-fd-check">
                          <input
                            type="checkbox"
                            checked={selectedSizes.includes(sz)}
                            onChange={() => toggleIn(setSelectedSizes, sz)}
                          />
                          <span>{sz}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {/* Colour with Live Counts */}
                <div className="in-fd-group">
                  <button
                    type="button"
                    className="in-fd-trigger"
                    onClick={() => setOpenGroup(openGroup === 'colour' ? '' : 'colour')}
                  >
                    <span>Colour</span>
                    {openGroup === 'colour' ? <Minus size={16} /> : <Plus size={16} />}
                  </button>
                  {openGroup === 'colour' && (
                    <div className="in-fd-options">
                      {filterMeta.colours.map((col) => (
                        <label key={col.name} className="in-fd-check" style={{ justifyContent: 'space-between' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            <input
                              type="checkbox"
                              checked={selectedColours.includes(col.name)}
                              onChange={() => toggleIn(setSelectedColours, col.name)}
                            />
                            <i className="in-colour-swatch" style={{ backgroundColor: col.hex }} />
                            <span>{col.name}</span>
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{col.count}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {/* Fabric with Live Counts */}
                <div className="in-fd-group">
                  <button
                    type="button"
                    className="in-fd-trigger"
                    onClick={() => setOpenGroup(openGroup === 'fabric' ? '' : 'fabric')}
                  >
                    <span>Fabric</span>
                    {openGroup === 'fabric' ? <Minus size={16} /> : <Plus size={16} />}
                  </button>
                  {openGroup === 'fabric' && (
                    <div className="in-fd-options">
                      {filterMeta.fabrics.map((f) => (
                        <label key={f.name} className="in-fd-check" style={{ justifyContent: 'space-between' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            <input
                              type="checkbox"
                              checked={selectedFabrics.includes(f.name)}
                              onChange={() => toggleIn(setSelectedFabrics, f.name)}
                            />
                            <span>{f.name}</span>
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{f.count}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {/* Work with Live Counts */}
                <div className="in-fd-group">
                  <button
                    type="button"
                    className="in-fd-trigger"
                    onClick={() => setOpenGroup(openGroup === 'work' ? '' : 'work')}
                  >
                    <span>Work</span>
                    {openGroup === 'work' ? <Minus size={16} /> : <Plus size={16} />}
                  </button>
                  {openGroup === 'work' && (
                    <div className="in-fd-options">
                      {filterMeta.works.map((w) => (
                        <label key={w.name} className="in-fd-check" style={{ justifyContent: 'space-between' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            <input
                              type="checkbox"
                              checked={selectedWorks.includes(w.name)}
                              onChange={() => toggleIn(setSelectedWorks, w.name)}
                            />
                            <span>{w.name}</span>
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{w.count}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="in-fd-footer">
                <button type="button" className="btn-atelier-outline" style={{ flex: 1 }} onClick={clearAll}>
                  Clear all
                </button>
                <button type="button" className="btn-atelier-primary" style={{ flex: 1 }} onClick={() => setDrawerOpen(false)}>
                  View {products.length}
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}

export default CategoryPage;
