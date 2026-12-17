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
  ArrowLeft,
} from 'lucide-react';

export default function AdminLoginPage({ onLogin, onNavigateUserLogin, initialNotice }) {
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
      setError('Please enter your admin email or username.');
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
        portal: 'ADMIN',
      });
      if (!result?.ok) {
        setError(result?.error || 'Invalid admin credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-shell">
        <section className="login-brand-panel" aria-label="Admin portal overview">
          <div className="login-brand-top">
            <div className="login-brand-badge">
              <div className="brand-icon">
                <ParkingSquare size={22} />
              </div>
              <div>
                <div className="brand-name">ParkSmart</div>
                <div className="brand-tagline">Admin Control Portal</div>
              </div>
            </div>

            <div className="login-security-pill">
              <ShieldCheck size={14} />
              <span>Authorized Admin Only</span>
            </div>
          </div>

          <div className="login-hero-copy">
            <h1>Smart Parking Slot Allocation System</h1>
            <p>
              Dedicated administrator login for managing parking slots, monitoring live vehicle
              allocations, managing registered users, and viewing system reports.
            </p>
          </div>

          <div className="login-feature-list">
            <div className="login-feature-item">
              <div className="login-feature-icon">
                <Cpu size={16} />
              </div>
              <div>
                <strong>Full Slot &amp; Operations Control</strong>
                <span>Add, edit, or delete parking bays and monitor First-Fit assignments.</span>
              </div>
            </div>
            <div className="login-feature-item">
              <div className="login-feature-icon">
                <ShieldCheck size={16} />
              </div>
              <div>
                <strong>Strict Admin RBAC Enforcement</strong>
                <span>Normal user accounts are rejected here and blocked from Admin APIs.</span>
              </div>
            </div>
          </div>

          <div className="login-brand-footer">
            No public admin registration exists. Existing authorized Admin credentials are preserved.
          </div>
        </section>

        <section className="login-form-panel">
          <div className="login-card">
            <div className="login-card-header">
              <div className="login-card-eyebrow">
                <ShieldCheck size={15} />
                <span>Separate Admin Login</span>
              </div>
              <h2>Administrator Portal</h2>
              <p>Sign in with your authorized Admin email or username.</p>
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
                <label htmlFor="admin-identifier">Admin Email or Username</label>
                <div className="input-with-icon">
                  <Mail size={16} className="input-icon" />
                  <input
                    id="admin-identifier"
                    name="identifier"
                    type="text"
                    autoComplete="username"
                    placeholder="Enter admin email or username"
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
                <label htmlFor="admin-password">Password</label>
                <div className="input-with-icon input-with-trailing-action">
                  <Lock size={16} className="input-icon" />
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter admin password"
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
                <span>{submitting ? 'Authenticating...' : 'Sign In to Admin Dashboard'}</span>
              </button>
            </form>

            <div className="auth-switch-box">
              <span>Not an administrator?</span>
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={onNavigateUserLogin}
                disabled={submitting}
              >
                <ArrowLeft size={16} />
                <span>Go to User Login</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
