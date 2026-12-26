import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/home';
  const checkoutState = location.state?.checkoutState;

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    setSubmitting(true);
    const result = await signIn(email, password);
    setSubmitting(false);
    if (result.success) {
      const target = location.state?.from
        ? redirectTo
        : result.user?.role === 'admin'
          ? '/admin'
          : '/home';
      navigate(target, checkoutState ? { state: checkoutState, replace: true } : { replace: true });
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="auth-split-page">
      <div className="auth-visual-side">
        <img
          src="https://asopalav.in/cdn/shop/files/PSAGH1997_651acf5a-71cf-443d-8452-7acd8960d3f5_1370x.jpg?v=1757057912"
          alt="Asopalav Couture"
        />
        <div className="auth-visual-overlay">
          <h2>Welcome back to Asopalav</h2>
          <p>Access your saved wishlist, track orders, and download GST invoices anytime.</p>
        </div>
      </div>

      <div className="auth-form-side">
        <form className="auth-form-card" onSubmit={onSubmit}>
          <Link to="/home" style={{ display: 'inline-block', marginBottom: 24 }}>
            <img
              src="https://asopalav.in/cdn/shop/files/Asopalav-logo-leaf1_300x.png?v=1748939234"
              alt="Asopalav"
              style={{ height: 42 }}
            />
          </Link>
          <span className="editorial-kicker">Member Access</span>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 34, fontWeight: 500, margin: '0 0 24px' }}>
            Sign In
          </h1>

          {error && <div className="auth-error-box">{error}</div>}

          <div className="atelier-field">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div className="atelier-field">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>

          <button type="submit" disabled={submitting} className="btn-atelier-primary" style={{ width: '100%', marginTop: 6 }}>
            {submitting ? 'Signing In...' : 'Sign In'}
            <ArrowRight size={15} />
          </button>

          <p style={{ marginTop: 22, fontSize: 13.5, color: 'var(--ink-muted)', textAlign: 'center' }}>
            New to Asopalav?{' '}
            <Link
              to="/signup"
              state={location.state}
              style={{ color: 'var(--maroon)', fontWeight: 500 }}
            >
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default SignIn;
