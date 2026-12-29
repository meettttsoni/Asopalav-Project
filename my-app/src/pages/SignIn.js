import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const REMEMBER_EMAIL_KEY = 'asopalav_remembered_email';

function SignIn() {
  const [email, setEmail] = useState(() => window.localStorage.getItem(REMEMBER_EMAIL_KEY) || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(
    () => Boolean(window.localStorage.getItem(REMEMBER_EMAIL_KEY))
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/home';
  const checkoutState = location.state?.checkoutState;

  const validate = () => {
    const errs = {};
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      errs.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!password) {
      errs.password = 'Password is required.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    const cleanEmail = email.trim().toLowerCase();
    setSubmitting(true);
    const result = await signIn(cleanEmail, password);
    setSubmitting(false);

    if (result.success) {
      if (rememberEmail) {
        window.localStorage.setItem(REMEMBER_EMAIL_KEY, cleanEmail);
      } else {
        window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }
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
        <form className="auth-form-card" onSubmit={onSubmit} noValidate>
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <Link to="/home" style={{ display: 'inline-block', marginBottom: 10 }}>
              <img
                src="https://asopalav.in/cdn/shop/files/Asopalav-logo-leaf1_300x.png?v=1748939234"
                alt="Asopalav"
                style={{ height: 48, display: 'block' }}
              />
            </Link>
            <div className="editorial-kicker" style={{ display: 'block', margin: 0 }}>
              Member Access
            </div>
          </div>

          {error && (
            <div className="auth-error-box" style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          <div className="atelier-field">
            <label htmlFor="signin-email">Email</label>
            <input
              id="signin-email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
              }}
              placeholder="you@example.com"
              className={fieldErrors.email ? 'auth-input-error' : ''}
            />
            {fieldErrors.email && <div className="auth-field-error">{fieldErrors.email}</div>}
          </div>

          <div className="atelier-field">
            <label htmlFor="signin-password">Password</label>
            <div className="auth-password-wrap">
              <input
                id="signin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                }}
                placeholder="Enter your password"
                className={fieldErrors.password ? 'auth-input-error' : ''}
              />
              <button
                type="button"
                className="auth-eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={17} strokeWidth={1.7} /> : <Eye size={17} strokeWidth={1.7} />}
              </button>
            </div>
            {fieldErrors.password && <div className="auth-field-error">{fieldErrors.password}</div>}
          </div>

          <label className="auth-remember-row">
            <input
              type="checkbox"
              checked={rememberEmail}
              onChange={(e) => setRememberEmail(e.target.checked)}
            />
            <span>Remember my email on this device</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="btn-atelier-primary"
            style={{ width: '100%', marginTop: 10 }}
          >
            {submitting ? 'Signing In...' : 'Sign In'}
            <ArrowRight size={15} />
          </button>

          <p style={{ marginTop: 22, fontSize: 13.5, color: 'var(--ink-muted)', textAlign: 'center' }}>
            New to Asopalav?{' '}
            <Link
              to="/signup"
              state={location.state}
              style={{ color: '#07422d', fontWeight: 600 }}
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
