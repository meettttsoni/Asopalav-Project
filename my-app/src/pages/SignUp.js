import React, { useState, useMemo } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, AlertCircle, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', color: '#d9d0be' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score: 25, label: 'Weak', color: '#9e2a2b' };
  if (score === 2) return { score: 50, label: 'Fair', color: '#b57b2a' };
  if (score === 3) return { score: 75, label: 'Good', color: '#3b6f57' };
  return { score: 100, label: 'Strong', color: '#07422d' };
}

function SignUp() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/home';
  const checkoutState = location.state?.checkoutState;

  const strength = useMemo(() => getPasswordStrength(password), [password]);
  const passwordRules = useMemo(
    () => [
      { label: 'At least 6 characters', met: password.length >= 6 },
      { label: 'One uppercase letter (A-Z)', met: /[A-Z]/.test(password) },
      { label: 'One special character (!@#$%)', met: /[^A-Za-z0-9]/.test(password) }
    ],
    [password]
  );

  const validate = () => {
    const errs = {};
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      errs.name = 'Please enter your full name (min 2 characters).';
    }
    if (!cleanEmail) {
      errs.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    } else if (!/[A-Z]/.test(password)) {
      errs.password = 'Include at least one uppercase letter (A-Z).';
    } else if (!/[^A-Za-z0-9]/.test(password)) {
      errs.password = 'Include at least one special character (e.g. @, #, $, !).';
    }
    if (!confirmPassword) {
      errs.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setSubmitting(true);
    const result = await signUp(name.trim(), email.trim().toLowerCase(), password);
    setSubmitting(false);

    if (result.success) {
      window.localStorage.setItem('asopalav_remembered_email', email.trim().toLowerCase());
      navigate(redirectTo, checkoutState ? { state: checkoutState, replace: true } : { replace: true });
    } else {
      setError(result.error);
    }
  };

  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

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
              Create Profile
            </div>
          </div>

          {error && (
            <div className="auth-error-box" style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <span>{error}</span>
                {error.toLowerCase().includes('already exists') && (
                  <div style={{ marginTop: 6 }}>
                    <Link
                      to="/signin"
                      state={location.state}
                      style={{ color: '#07422d', fontWeight: 600, textDecoration: 'underline' }}
                    >
                      Go to Sign In
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="atelier-field">
            <label htmlFor="signup-name">Full Name</label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: '' }));
              }}
              placeholder="Your full name"
              className={fieldErrors.name ? 'auth-input-error' : ''}
            />
            {fieldErrors.name && <div className="auth-field-error">{fieldErrors.name}</div>}
          </div>

          <div className="atelier-field">
            <label htmlFor="signup-email">Email</label>
            <input
              id="signup-email"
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
            <label htmlFor="signup-password">Password</label>
            <div className="auth-password-wrap">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                }}
                placeholder="At least 6 characters"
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
            {password.length > 0 && (
              <>
                <div className="auth-strength-wrap">
                  <div className="auth-strength-track">
                    <div
                      className="auth-strength-fill"
                      style={{ width: `${strength.score}%`, background: strength.color }}
                    />
                  </div>
                  <span style={{ color: strength.color }}>{strength.label}</span>
                </div>
                <ul className="auth-pw-rules">
                  {passwordRules.map((rule) => (
                    <li key={rule.label} className={rule.met ? 'is-met' : ''}>
                      <Check size={12} strokeWidth={2.4} />
                      <span>{rule.label}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {fieldErrors.password && <div className="auth-field-error">{fieldErrors.password}</div>}
          </div>

          <div className="atelier-field">
            <label htmlFor="signup-confirm">Confirm Password</label>
            <div className="auth-password-wrap">
              <input
                id="signup-confirm"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
                  }
                }}
                placeholder="Re-enter your password"
                className={fieldErrors.confirmPassword ? 'auth-input-error' : ''}
              />
              <button
                type="button"
                className="auth-eye-btn"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirmPassword ? <EyeOff size={17} strokeWidth={1.7} /> : <Eye size={17} strokeWidth={1.7} />}
              </button>
            </div>
            {passwordsMatch && (
              <div className="auth-field-ok">
                <Check size={13} strokeWidth={2.2} />
                <span>Passwords match</span>
              </div>
            )}
            {fieldErrors.confirmPassword && (
              <div className="auth-field-error">{fieldErrors.confirmPassword}</div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-atelier-primary"
            style={{ width: '100%', marginTop: 8 }}
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
            <ArrowRight size={15} />
          </button>

          <p style={{ marginTop: 22, fontSize: 13.5, color: 'var(--ink-muted)', textAlign: 'center' }}>
            Already have an account?{' '}
            <Link
              to="/signin"
              state={location.state}
              style={{ color: '#07422d', fontWeight: 600 }}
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
