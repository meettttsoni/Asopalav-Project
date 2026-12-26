import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Phone, Clock, ExternalLink, Video, ChevronRight, ArrowLeft } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { Reveal } from '../components/common/MotionPrimitives';
import { api } from '../services/api';

function StoresPage() {
  const { id } = useParams();

  const [stores, setStores] = useState([]);
  const [selectedStore, setSelectedStore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeCity, setActiveCity] = useState('All');

  useEffect(() => {
    let active = true;
    setLoading(true);
    window.scrollTo({ top: 0, behavior: 'instant' });

    if (id) {
      api
        .getStoreById(id)
        .then((res) => {
          if (active) {
            setSelectedStore(res?.store || null);
            setStores(res?.others || []);
          }
        })
        .catch(() => {
          if (active) {
            setSelectedStore(null);
            setStores([]);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      setSelectedStore(null);
      api
        .getStores()
        .then((res) => {
          if (active) setStores(res?.stores || []);
        })
        .catch(() => {
          if (active) setStores([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
    };
  }, [id]);

  // Individual Store Detail View (/stores/:id)
  if (id) {
    return (
      <div className="cat-page">
        <Navbar />
        <main className="in-section" style={{ paddingTop: 36, minHeight: '70vh' }}>
          <nav className="cat-breadcrumb" style={{ marginBottom: 24 }}>
            <Link to="/home">Home</Link>
            <ChevronRight size={13} />
            <Link to="/stores">Our stores</Link>
            {selectedStore && (
              <>
                <ChevronRight size={13} />
                <span style={{ color: 'var(--ink)' }}>{selectedStore.name}</span>
              </>
            )}
          </nav>

          {loading ? (
            <div className="cat-empty-state">
              <p style={{ margin: 0, color: 'var(--ink-muted)' }}>Loading store details...</p>
            </div>
          ) : !selectedStore ? (
            <div className="cat-empty-state">
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 32, margin: '0 0 12px' }}>
                Store not found
              </h2>
              <Link to="/stores" className="btn-atelier-primary">
                <ArrowLeft size={14} /> View all stores
              </Link>
            </div>
          ) : (
            <>
              <Reveal>
                <div className="store-spotlight">
                  <img
                    src={selectedStore.image}
                    alt={selectedStore.name}
                    className="store-spotlight-img"
                  />
                  <div className="store-spotlight-info">
                    <span className="in-kicker">{selectedStore.city}, Gujarat</span>
                    <h1 className="in-serif-heading" style={{ marginBottom: 10 }}>
                      {selectedStore.name}
                    </h1>
                    <p style={{ margin: '0 0 20px', fontSize: 14, color: 'var(--gold)' }}>
                      {selectedStore.specialty}
                    </p>

                    <div className="store-detail-row">
                      <MapPin size={16} strokeWidth={1.6} />
                      <span>{selectedStore.address}</span>
                    </div>
                    <div className="store-detail-row">
                      <Phone size={16} strokeWidth={1.6} />
                      <a
                        href={`tel:${selectedStore.phone.replace(/\s+/g, '')}`}
                        style={{ textDecoration: 'none' }}
                      >
                        {selectedStore.phone}
                      </a>
                    </div>
                    <div className="store-detail-row" style={{ borderBottom: 'none', marginBottom: 22 }}>
                      <Clock size={16} strokeWidth={1.6} />
                      <span>{selectedStore.hours}</span>
                    </div>

                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      <a
                        href={selectedStore.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-atelier-primary"
                      >
                        Get Directions
                        <ExternalLink size={14} strokeWidth={1.6} />
                      </a>
                      <Link to="/book-video-call" className="btn-atelier-outline">
                        <Video size={14} strokeWidth={1.6} />
                        Book Video Call
                      </Link>
                    </div>
                  </div>
                </div>
              </Reveal>

              {/* Other Gujarat Boutiques */}
              {stores.length > 0 && (
                <section style={{ marginTop: 64 }}>
                  <h2 className="in-serif-heading" style={{ marginBottom: 28 }}>
                    Other <em>boutiques</em>
                  </h2>
                  <div className="in-stores-grid">
                    {stores.map((store) => (
                      <article key={store.id} className="in-store-card">
                        <h3 className="in-store-card-title">{store.name}</h3>
                        <p className="in-store-card-addr">{store.address}</p>
                        <p className="in-store-card-hours">{store.hours}</p>
                        <div className="in-store-card-row">
                          <a href={`tel:${store.phone.replace(/\s+/g, '')}`} className="in-store-phone">
                            {store.phone}
                          </a>
                          <a
                            href={store.mapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="in-underlined-link"
                          >
                            Directions
                          </a>
                        </div>
                        <Link
                          to={`/stores/${store.id}`}
                          className="in-underlined-link in-store-explore"
                        >
                          Explore store
                        </Link>
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  // All Stores Directory Page (/stores)
  const cities = ['All', ...Array.from(new Set(stores.map((s) => s.city)))];
  const visibleStores = activeCity === 'All' ? stores : stores.filter((s) => s.city === activeCity);

  return (
    <div className="cat-page">
      <Navbar />
      <main className="in-section" style={{ paddingTop: 44, minHeight: '70vh' }}>
        <div style={{ textAlign: 'center', marginBottom: 38 }}>
          <span className="in-kicker">Visit Our Flagships</span>
          <h1 className="in-serif-heading" style={{ marginBottom: 12 }}>
            Our <em>stores</em>
          </h1>
          <p style={{ margin: '0 auto', maxWidth: 540, fontSize: 14.5, color: 'var(--ink-soft)', lineHeight: 1.65 }}>
            Step into any of our Gujarat boutiques for personal fittings, bridal trousseau curation, and warm hospitality.
          </p>
        </div>

        {/* City Filter Pills */}
        {cities.length > 1 && (
          <div className="store-tabs" style={{ marginBottom: 36 }}>
            {cities.map((city) => (
              <button
                key={city}
                type="button"
                className={`store-tab ${activeCity === city ? 'active' : ''}`}
                onClick={() => setActiveCity(city)}
              >
                {city}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="cat-empty-state">
            <p style={{ margin: 0, color: 'var(--ink-muted)' }}>Loading boutiques...</p>
          </div>
        ) : (
          <div className="in-stores-grid">
            {visibleStores.map((store) => (
              <article key={store.id} className="in-store-card">
                <Link to={`/stores/${store.id}`} className="in-store-card-img-link">
                  <img src={store.image} alt={store.name} className="in-store-card-img" loading="lazy" />
                </Link>
                <h2 className="in-store-card-title">{store.name}</h2>
                <p className="in-store-card-addr">{store.address}</p>
                <p className="in-store-card-hours">{store.hours}</p>
                <div className="in-store-card-row">
                  <a href={`tel:${store.phone.replace(/\s+/g, '')}`} className="in-store-phone">
                    {store.phone}
                  </a>
                  <a
                    href={store.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="in-underlined-link"
                  >
                    Directions
                  </a>
                </div>
                <Link to={`/stores/${store.id}`} className="in-underlined-link in-store-explore">
                  Explore store
                </Link>
              </article>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default StoresPage;
