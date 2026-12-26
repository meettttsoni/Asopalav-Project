import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Leaf } from 'lucide-react';
import { api } from '../../services/api';

function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [subscribeMsg, setSubscribeMsg] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    try {
      const res = await api.subscribeNewsletter(email.trim());
      setSubscribeMsg(res.message || 'Welcome — you are on the list.');
      setSubscribed(true);
      setEmail('');
    } catch (err) {
      setError(err.message || 'Could not subscribe right now.');
    }
  };

  const scrollToStores = () => {
    navigate('/stores');
  };

  return (
    <footer className="in-footer">
      <div className="in-footer-inner">
        <div className="in-footer-grid">
          {/* Left: Leaf + Stay in touch + Underline Newsletter */}
          <div className="in-footer-brand">
            <div className="in-footer-leaf" aria-hidden="true">
              <Leaf size={26} strokeWidth={1.3} color="#c5a468" />
            </div>
            <h2 className="in-footer-heading">
              Stay in <em>touch</em>
            </h2>
            <p className="in-footer-sub">
              New collections and wedding edits, by email.
            </p>

            {subscribed ? (
              <div className="in-footer-success">
                <Check size={15} strokeWidth={2} />
                <span>{subscribeMsg}</span>
              </div>
            ) : (
              <form className="in-footer-form" onSubmit={handleSubscribe}>
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-label="Email address"
                />
                <button type="submit">Subscribe</button>
              </form>
            )}
            {error && <p className="in-footer-error">{error}</p>}
          </div>

          {/* Column 1: Collections */}
          <div>
            <h4 className="in-footer-col-title">COLLECTIONS</h4>
            <ul className="in-footer-list">
              <li><Link to="/home">New arrivals</Link></li>
              <li><Link to="/category/sarees">All sarees</Link></li>
              <li><Link to="/category/lehenga">All lehengas</Link></li>
              <li><Link to="/category/salwar">All salwar suits</Link></li>
              <li><Link to="/category/kurtis">Kurtis &amp; Tunics</Link></li>
            </ul>
          </div>

          {/* Column 2: Visit Asopalav */}
          <div>
            <h4 className="in-footer-col-title">VISIT ASOPALAV</h4>
            <ul className="in-footer-list">
              <li><Link to="/home">Our story</Link></li>
              <li><button type="button" onClick={scrollToStores}>Our stores</button></li>
              <li><Link to="/category/lehenga">Wedding wardrobe</Link></li>
              <li><a href="https://instagram.com" target="_blank" rel="noopener noreferrer">Instagram</a></li>
              <li><Link to="/contact">Contact us</Link></li>
            </ul>
          </div>

          {/* Column 3: Personal Shopping */}
          <div>
            <h4 className="in-footer-col-title">PERSONAL SHOPPING</h4>
            <ul className="in-footer-list">
              <li>
                <a href="https://wa.me/919925008050" target="_blank" rel="noopener noreferrer">
                  Chat on WhatsApp
                </a>
              </li>
              <li><a href="mailto:cs@asopalav.com">cs@asopalav.com</a></li>
              <li><Link to="/my-orders">My orders</Link></li>
              <li><Link to="/book-video-call">Book video call</Link></li>
              <li><Link to="/cart">Shopping bag</Link></li>
            </ul>
          </div>
        </div>

        <div className="in-footer-bottom">
          <span>© {new Date().getFullYear()} Asopalav</span>
          <div className="in-footer-policies">
            <Link to="/contact">Refund policy</Link>
            <Link to="/contact">Privacy policy</Link>
            <Link to="/contact">Terms of service</Link>
            <Link to="/contact">Shipping policy</Link>
            <Link to="/contact">Contact information</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
