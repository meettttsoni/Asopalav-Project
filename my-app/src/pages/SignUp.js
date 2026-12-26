import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function SignUp() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/home';
  const checkoutState = location.state?.checkoutState;

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name || !email || !password) {
      setError('Please complete all fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    const result = await signUp(name, email, password);
    setSubmitting(false);
    if (result.success) {
      navigate(redirectTo, checkoutState ? { state: checkoutState, replace: true } : { replace: true });
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="auth-split-page">
      <div className="auth-visual-side">
        <img
          src="https://asopalav.in/cdn/shop/files/PSKDGI1563_6f07fa36-81a2-4658-8adb-045cbe5e3ac5_1370x.jpg?v=1758805564"
          alt="Asopalav Bridal"
        />
        <div className="auth-visual-overlay">
          <h2>Join the Asopalav Circle</h2>
          <p>Receive early access to bridal launches, private trunk shows, and festive offers.</p>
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
          <span className="editorial-kicker">Create Profile</span>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 34, fontWeight: 500, margin: '0 0 24px' }}>
            Sign Up
          </h1>

          {error && <div className="auth-error-box">{error}</div>}

          <div className="atelier-field">
            <label>Full Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </div>
          <div className="atelier-field">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div className="atelier-field">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" />
          </div>

          <button type="submit" disabled={submitting} className="btn-atelier-primary" style={{ width: '100%', marginTop: 6 }}>
            {submitting ? 'Creating Account...' : 'Create Account'}
            <ArrowRight size={15} />
          </button>

          <p style={{ marginTop: 22, fontSize: 13.5, color: 'var(--ink-muted)', textAlign: 'center' }}>
            Already have an account?{' '}
            <Link
              to="/signin"
              state={location.state}
              style={{ color: 'var(--maroon)', fontWeight: 500 }}
            >
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default SignUp;
