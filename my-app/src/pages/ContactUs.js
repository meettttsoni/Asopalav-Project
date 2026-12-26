import React, { useState, useEffect } from 'react';
import { Phone, Mail, Clock, CheckCircle2 } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { SectionHeading, Reveal } from '../components/common/MotionPrimitives';
import { api } from '../services/api';

function ContactUs() {
  const [formData, setFormData] = useState({ name: '', phone: '', email: '', comment: '' });
  const [stores, setStores] = useState([]);
  const [submitted, setSubmitted] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .getStores()
      .then((res) => {
        if (active && Array.isArray(res?.stores)) setStores(res.stores);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await api.submitContact(formData);
      setSubmitted(res.ticket || { id: 'SUBMITTED' });
      setFormData({ name: '', phone: '', email: '', comment: '' });
    } catch (err) {
      setSubmitError(err.message || 'Could not send message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="subpage-wrap">
        <div className="subpage-inner">
          <SectionHeading
            kicker="Client Concierge"
            title="Contact Us"
            subtitle="Questions about sizing, bridal orders, international shipping, or visiting our boutiques? Our team is happy to help."
          />

          <div className="contact-split">
            <Reveal className="panel-card">
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 28, fontWeight: 500, margin: '0 0 8px' }}>
                Write to Our Atelier
              </h2>
              <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', margin: '0 0 26px' }}>
                We typically reply within a few business hours.
              </p>

              {submitted ? (
                <div style={{ padding: 28, background: 'var(--bg-ivory)', border: '1px solid var(--success)', textAlign: 'center' }}>
                  <CheckCircle2 size={34} color="#2b6349" strokeWidth={1.5} style={{ margin: '0 auto 12px' }} />
                  <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, margin: '0 0 6px' }}>
                    Message Received
                  </h3>
                  <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', margin: '0 0 18px' }}>
                    Thank you for reaching out to Asopalav. Reference ID: <strong>{submitted?.id}</strong>. Our concierge will get back to you shortly.
                  </p>
                  <button className="btn-atelier-outline" onClick={() => setSubmitted(null)}>
                    Send Another Note
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  {submitError && <div className="auth-error-box">{submitError}</div>}
                  <div className="atelier-field">
                    <label>Full Name</label>
                    <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Your name" required />
                  </div>
                  <div className="atelier-field">
                    <label>Phone Number</label>
                    <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+91 98765 43210" required />
                  </div>
                  <div className="atelier-field">
                    <label>Email Address *</label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" required />
                  </div>
                  <div className="atelier-field">
                    <label>Message *</label>
                    <textarea name="comment" rows={5} value={formData.comment} onChange={handleChange} placeholder="Tell us how we can assist you..." required />
                  </div>
                  <button type="submit" disabled={submitting} className="btn-atelier-primary" style={{ width: '100%' }}>
                    {submitting ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              )}
            </Reveal>

            <Reveal delay={0.12} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div className="panel-card">
                <span className="editorial-kicker">Direct Desk</span>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 26, fontWeight: 500, margin: '0 0 16px' }}>
                  Online Inquiries
                </h3>
                <div className="store-detail-row">
                  <Phone size={16} strokeWidth={1.6} />
                  <a href="tel:+919856799113" style={{ textDecoration: 'none' }}>+91 98567 99113</a>
                </div>
                <div className="store-detail-row">
                  <Mail size={16} strokeWidth={1.6} />
                  <a href="mailto:cs@asopalav.com" style={{ textDecoration: 'none' }}>cs@asopalav.com</a>
                </div>
                <div className="store-detail-row" style={{ borderBottom: 'none' }}>
                  <Clock size={16} strokeWidth={1.6} />
                  <span>Monday to Sunday · 11:00 AM – 7:00 PM IST</span>
                </div>
              </div>

              <div className="panel-card">
                <span className="editorial-kicker">Gujarat Flagships</span>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 26, fontWeight: 500, margin: '0 0 14px' }}>
                  Boutique Directory
                </h3>
                {stores.map((s) => (
                  <div key={s.id} className="store-contact-row">
                    <div>
                      <strong style={{ display: 'block', fontSize: 14 }}>{s.shortName}</strong>
                      <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{s.city}</span>
                    </div>
                    <a
                      href={`tel:${s.phone.replace(/\s+/g, '')}`}
                      style={{ fontSize: 13, color: 'var(--maroon)', textDecoration: 'none' }}
                    >
                      {s.phone}
                    </a>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}

export default ContactUs;
