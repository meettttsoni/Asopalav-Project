import React, { useState } from 'react';
import { Video, CheckCircle2, Calendar, Sparkles } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { SectionHeading, Reveal } from '../components/common/MotionPrimitives';
import { api } from '../services/api';

const OCCASIONS = ['Bridal Saree', 'Wedding Lehenga', 'Sangeet Outfit', 'Festive Suit', 'Trousseau Styling'];
const TIME_SLOTS = ['11:30 AM IST', '2:00 PM IST', '4:30 PM IST', '6:30 PM IST'];

function BookVideoCall() {
  const [formData, setFormData] = useState({
    name: '',
    whatsapp: '',
    country: 'India',
    occasion: OCCASIONS[0],
    slot: TIME_SLOTS[1],
    notes: ''
  });
  const [booked, setBooked] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.bookVideoCall(formData);
      setBooked(res.booking || { bookingRef: 'VC-CONFIRMED' });
    } catch (err) {
      setError(err.message || 'Could not submit booking request.');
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
            kicker="Private Appointment"
            title="Video Shopping Experience"
            subtitle="Explore weaves, borders, and exact drape colours live from our Satellite flagship with a dedicated senior stylist."
          />

          <div className="contact-split">
            <Reveal className="panel-card">
              {booked ? (
                <div style={{ textAlign: 'center', padding: '28px 10px' }}>
                  <CheckCircle2 size={42} color="#2b6349" strokeWidth={1.4} style={{ margin: '0 auto 14px' }} />
                  <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 32, fontWeight: 500, margin: '0 0 10px' }}>
                    Appointment Requested
                  </h2>
                  <p style={{ fontSize: 14.5, color: 'var(--ink-soft)', lineHeight: 1.7, margin: '0 0 22px' }}>
                    Booking Ref: <strong>{booked?.bookingRef}</strong><br />
                    Thank you, <strong>{formData.name}</strong>. Our stylist will message you on WhatsApp (<strong>{formData.whatsapp}</strong>) to confirm your <strong>{formData.slot}</strong> session for <strong>{formData.occasion}</strong>.
                  </p>
                  <button
                    className="btn-atelier-outline"
                    onClick={() => {
                      setBooked(null);
                      setFormData((prev) => ({ ...prev, name: '', whatsapp: '', notes: '' }));
                    }}
                  >
                    Book Another Session
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  {error && <div className="auth-error-box">{error}</div>}
                  <div className="atelier-field">
                    <label>Your Name *</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Full name"
                      required
                    />
                  </div>
                  <div className="atelier-field">
                    <label>WhatsApp Number *</label>
                    <input
                      type="tel"
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                      placeholder="+91 / International number"
                      required
                    />
                  </div>
                  <div className="atelier-field">
                    <label>Country / City *</label>
                    <input
                      type="text"
                      value={formData.country}
                      onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                      placeholder="e.g. Ahmedabad, Mumbai, London"
                      required
                    />
                  </div>

                  <div className="atelier-field">
                    <label>What Are You Shopping For?</label>
                    <div className="slot-pills">
                      {OCCASIONS.map((item) => (
                        <button
                          type="button"
                          key={item}
                          className={`slot-pill ${formData.occasion === item ? 'active' : ''}`}
                          onClick={() => setFormData({ ...formData, occasion: item })}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="atelier-field">
                    <label>Preferred Time Slot</label>
                    <div className="slot-pills">
                      {TIME_SLOTS.map((slot) => (
                        <button
                          type="button"
                          key={slot}
                          className={`slot-pill ${formData.slot === slot ? 'active' : ''}`}
                          onClick={() => setFormData({ ...formData, slot })}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="atelier-field">
                    <label>Colour or Style Preferences (Optional)</label>
                    <textarea
                      rows={3}
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Share your wedding date, favourite colours, or budget range..."
                    />
                  </div>

                  <button type="submit" disabled={submitting} className="btn-atelier-primary" style={{ width: '100%' }}>
                    <Video size={15} strokeWidth={1.6} />
                    {submitting ? 'Submitting...' : 'Confirm Request'}
                  </button>
                </form>
              )}
            </Reveal>

            <Reveal delay={0.12} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div style={{ border: '1px solid var(--line-strong)', overflow: 'hidden' }}>
                <img
                  src="https://asopalav.in/cdn/shop/files/PSAGH1995_33139333-fbfe-4f20-850d-28ff00f0cdbc_1370x.jpg?v=1757058191"
                  alt="Video styling at Asopalav"
                  style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', objectPosition: 'center top' }}
                />
              </div>
              <div className="panel-card">
                <span className="editorial-kicker">How It Works</span>
                <div className="store-detail-row">
                  <Calendar size={16} strokeWidth={1.6} />
                  <span>Choose your preferred occasion and IST time window.</span>
                </div>
                <div className="store-detail-row">
                  <Video size={16} strokeWidth={1.6} />
                  <span>Our team connects on WhatsApp to confirm your live call link.</span>
                </div>
                <div className="store-detail-row" style={{ borderBottom: 'none' }}>
                  <Sparkles size={16} strokeWidth={1.6} />
                  <span>View real fabrics under daylight, shortlist pieces, and get tailored shipping worldwide.</span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}

export default BookVideoCall;
