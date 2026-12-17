import React, { useState } from 'react';
import {
  ParkingSquare,
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  Cpu,
  CheckCircle2,
  UserPlus,
  Car,
  KeyRound,
} from 'lucide-react';

export default function LoginPage({
  onLogin,
  onNavigateRegister,
  onNavigateForgotPassword,
  onNavigateAdminLogin,
  initialNotice,
}) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const trimmedIdentifier = identifier.trim();
    if (!trimmedIdentifier) {
      setError('Please enter your registered email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await onLogin({
        identifier: trimmedIdentifier,
        password,
        portal: 'USER',
      });
      if (!result?.ok) {
        setError(result?.error || 'Invalid email or password.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-shell">
        <section className="login-brand-panel" aria-label="System overview">
          <div className="login-brand-top">
            <div className="login-brand-badge">
              <div className="brand-icon">
                <ParkingSquare size={22} />
              </div>
              <div>
                <div className="brand-name">ParkSmart</div>
                <div className="brand-tagline">Driver Portal</div>
              </div>
            </div>

            <div className="login-security-pill">
              <Car size={14} />
              <span>User Sign In</span>
            </div>
          </div>

          <div className="login-hero-copy">
            <h1>Smart Parking Slot Allocation System</h1>
            <p>
              Sign in with your registered user account to check real-time parking bay
              availability, reserve slots instantly, and manage your parking bookings.
            </p>
          </div>

          <div className="login-feature-list">
            <div className="login-feature-item">
              <div className="login-feature-icon">
                <Car size={16} />
              </div>
              <div>
                <strong>Instant Slot Reservation</strong>
                <span>Pick any available bay or use automated First-Fit slot selection.</span>
              </div>
            </div>
            <div className="login-feature-item">
              <div className="login-feature-icon">
                <Cpu size={16} />
              </div>
              <div>
                <strong>Live Capacity &amp; First-Fit Engine</strong>
                <span>Real-time slot tracking across Zones A, B, and C backed by MySQL.</span>
              </div>
            </div>
            <div className="login-feature-item">
              <div className="login-feature-icon">
                <CheckCircle2 size={16} />
              </div>
              <div>
                <strong>Personal Booking History</strong>
                <span>Track active parking sessions, cancel bookings, and update your profile.</span>
              </div>
            </div>
          </div>

          <div className="login-brand-footer">
            Administrator?{' '}
            <button type="button" className="inline-link-btn" onClick={onNavigateAdminLogin}>
              Go to Separate Admin Login
            </button>
          </div>
        </section>

        <section className="login-form-panel">
          <div className="login-card">
            <div className="login-card-header">
              <div className="login-card-eyebrow">
                <Car size={15} />
                <span>Registered Driver Sign In</span>
              </div>
              <h2>User Login</h2>
              <p>Sign in with your registered email and password.</p>
            </div>

            {initialNotice && !error && (
              <div className="inline-alert inline-alert--success" role="status">
                <CheckCircle2 size={16} />
                <span>{initialNotice}</span>
              </div>
            )}

            {error && (
              <div className="inline-alert inline-alert--error" role="alert">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form className="stack-form login-form" onSubmit={handleSubmit} noValidate>
              <div className="form-field">
                <label htmlFor="user-email">Email Address</label>
                <div className="input-with-icon">
                  <Mail size={16} className="input-icon" />
                  <input
                    id="user-email"
                    name="identifier"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your registered email"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (error) setError('');
                    }}
                    disabled={submitting}
                    autoFocus
                  />
                </div>
              </div>

              <div className="form-field">
                <div className="form-label-row">
                  <label htmlFor="user-password">Password</label>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={onNavigateForgotPassword}
                    disabled={submitting}
                  >
                    <KeyRound size={12} />
                    <span>Forgot password?</span>
                  </button>
                </div>
                <div className="input-with-icon input-with-trailing-action">
                  <Lock size={16} className="input-icon" />
                  <input
                    id="user-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    disabled={submitting}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-full login-submit-btn"
                disabled={submitting}
              >
                <LogIn size={17} />
                <span>{submitting ? 'Signing In...' : 'Sign In as User'}</span>
              </button>
            </form>

            <div className="auth-switch-box">
              <span>New visitor?</span>
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={onNavigateRegister}
                disabled={submitting}
              >
                <UserPlus size={16} />
                <span>Create a User Account</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onNavigateAdminLogin}
                disabled={submitting}
              >
                <ShieldCheck size={15} />
                <span>Separate Admin Login Portal</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
