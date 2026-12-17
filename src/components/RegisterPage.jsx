import React, { useState } from 'react';
import {
  ParkingSquare,
  UserPlus,
  User,
  Mail,
  Phone,
  CreditCard,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';

export default function RegisterPage({ onRegister, onNavigateLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await onRegister({
        name: trimmedName,
        email: trimmedEmail,
        phone: phone.trim(),
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        password,
      });
      if (!result?.ok) {
        setError(result?.error || 'Could not create account.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-shell">
        <section className="login-brand-panel" aria-label="User registration overview">
          <div className="login-brand-top">
            <div className="login-brand-badge">
              <div className="brand-icon">
                <ParkingSquare size={22} />
              </div>
              <div>
                <div className="brand-name">ParkSmart</div>
                <div className="brand-tagline">Driver Registration</div>
              </div>
            </div>

            <div className="login-security-pill">
              <ShieldCheck size={14} />
              <span>Standard User Account</span>
            </div>
          </div>

          <div className="login-hero-copy">
            <h1>Smart Parking Slot Allocation System</h1>
            <p>
              Register your driver profile in seconds to browse live parking bays, reserve your
              slot ahead of arrival, and track your booking history.
            </p>
          </div>

          <div className="login-feature-list">
            <div className="login-feature-item">
              <div className="login-feature-icon">
                <CheckCircle2 size={16} />
              </div>
              <div>
                <strong>Book Available Bays Instantly</strong>
                <span>Choose any free bay or let First-Fit pick the closest spot for you.</span>
              </div>
            </div>
            <div className="login-feature-item">
              <div className="login-feature-icon">
                <CreditCard size={16} />
              </div>
              <div>
                <strong>Saved Vehicle Profile</strong>
                <span>Store your registration plate for one-click parking reservations.</span>
              </div>
            </div>
          </div>

          <div className="login-brand-footer">
            All public registrations create standard User accounts protected by BCrypt hashing.
          </div>
        </section>

        <section className="login-form-panel">
          <div className="login-card">
            <div className="login-card-header">
              <div className="login-card-eyebrow">
                <UserPlus size={15} />
                <span>Create Account</span>
              </div>
              <h2>Driver Sign Up</h2>
              <p>Register to access the Smart Parking User Dashboard.</p>
            </div>

            {error && (
              <div className="inline-alert inline-alert--error" role="alert">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form className="stack-form login-form" onSubmit={handleSubmit} noValidate>
              <div className="form-field">
                <label htmlFor="reg-name">Full Name</label>
                <div className="input-with-icon">
                  <User size={16} className="input-icon" />
                  <input
                    id="reg-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="e.g. Aarav Sharma"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError('');
                    }}
                    disabled={submitting}
                    autoFocus
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="reg-email">Email Address</label>
                <div className="input-with-icon">
                  <Mail size={16} className="input-icon" />
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="e.g. aarav@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    disabled={submitting}
                  />
                </div>
              </div>

              <div className="register-two-col">
                <div className="form-field">
                  <label htmlFor="reg-phone">Phone (Optional)</label>
                  <div className="input-with-icon">
                    <Phone size={16} className="input-icon" />
                    <input
                      id="reg-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="e.g. 9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      disabled={submitting}
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="reg-vehicle">Vehicle No. (Optional)</label>
                  <div className="input-with-icon">
                    <CreditCard size={16} className="input-icon" />
                    <input
                      id="reg-vehicle"
                      name="vehicleNumber"
                      type="text"
                      placeholder="e.g. MH-12-AB-1234"
                      className="input-uppercase"
                      value={vehicleNumber}
                      onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                      disabled={submitting}
                    />
                  </div>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="reg-password">Password</label>
                <div className="input-with-icon input-with-trailing-action">
                  <Lock size={16} className="input-icon" />
                  <input
                    id="reg-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Minimum 6 characters"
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
                    disabled={submitting}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="reg-confirm-password">Confirm Password</label>
                <div className="input-with-icon">
                  <Lock size={16} className="input-icon" />
                  <input
                    id="reg-confirm-password"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (error) setError('');
                    }}
                    disabled={submitting}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-full login-submit-btn"
                disabled={submitting}
              >
                <UserPlus size={17} />
                <span>{submitting ? 'Creating Account...' : 'Create User Account'}</span>
              </button>
            </form>

            <div className="auth-switch-box">
              <span>Already have an account?</span>
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={onNavigateLogin}
                disabled={submitting}
              >
                <ArrowLeft size={16} />
                <span>Back to Sign In</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
