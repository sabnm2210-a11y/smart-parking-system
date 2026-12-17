import React, { useState } from 'react';
import {
  ParkingSquare,
  KeyRound,
  Mail,
  Lock,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { requestPasswordReset, resetUserPassword } from '../api/parkingApi';

export default function ForgotPasswordPage({ onNavigateLogin, onResetSuccess }) {
  const [step, setStep] = useState('request');
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [generatedCodeInfo, setGeneratedCodeInfo] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setError('');
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid registered email address.');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await requestPasswordReset({ email: trimmed });
      setGeneratedCodeInfo(
        resp.resetCode
          ? `Verification code: ${resp.resetCode} (valid for 15 minutes)`
          : resp.message
      );
      setStep('reset');
    } catch (err) {
      setError(err.message || 'Could not request password reset.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');

    if (!resetCode.trim()) {
      setError('Please enter the 6-digit reset code.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await resetUserPassword({
        email: email.trim(),
        resetCode: resetCode.trim(),
        newPassword,
      });
      onResetSuccess(resp.message || 'Password reset successful. Please sign in.');
    } catch (err) {
      setError(err.message || 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-shell">
        <section className="login-brand-panel" aria-label="Password recovery">
          <div className="login-brand-top">
            <div className="login-brand-badge">
              <div className="brand-icon">
                <ParkingSquare size={22} />
              </div>
              <div>
                <div className="brand-name">ParkSmart</div>
                <div className="brand-tagline">Account Recovery</div>
              </div>
            </div>

            <div className="login-security-pill">
              <ShieldCheck size={14} />
              <span>User Password Reset</span>
            </div>
          </div>

          <div className="login-hero-copy">
            <h1>Smart Parking Slot Allocation System</h1>
            <p>
              Recover access to your registered driver account using a time-limited verification
              code hashed on the Spring Boot backend.
            </p>
          </div>

          <div className="login-brand-footer">
            For security, Admin accounts cannot be reset from the public recovery form.
          </div>
        </section>

        <section className="login-form-panel">
          <div className="login-card">
            <div className="login-card-header">
              <div className="login-card-eyebrow">
                <KeyRound size={15} />
                <span>Forgot Password</span>
              </div>
              <h2>{step === 'request' ? 'Reset your password' : 'Enter verification code'}</h2>
              <p>
                {step === 'request'
                  ? 'Enter your registered user email to generate a reset code.'
                  : 'Enter the 6-digit code and choose a new password.'}
              </p>
            </div>

            {generatedCodeInfo && !error && (
              <div className="inline-alert inline-alert--success" role="status">
                <CheckCircle2 size={16} />
                <span>{generatedCodeInfo}</span>
              </div>
            )}

            {error && (
              <div className="inline-alert inline-alert--error" role="alert">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {step === 'request' ? (
              <form className="stack-form login-form" onSubmit={handleRequestCode} noValidate>
                <div className="form-field">
                  <label htmlFor="forgot-email">Registered Email Address</label>
                  <div className="input-with-icon">
                    <Mail size={16} className="input-icon" />
                    <input
                      id="forgot-email"
                      type="email"
                      placeholder="Enter your registered email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError('');
                      }}
                      disabled={submitting}
                      autoFocus
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-full login-submit-btn"
                  disabled={submitting}
                >
                  <KeyRound size={16} />
                  <span>{submitting ? 'Generating Code...' : 'Send Reset Code'}</span>
                </button>
              </form>
            ) : (
              <form className="stack-form login-form" onSubmit={handleResetPassword} noValidate>
                <div className="form-field">
                  <label htmlFor="reset-code">Verification Code</label>
                  <div className="input-with-icon">
                    <KeyRound size={16} className="input-icon" />
                    <input
                      id="reset-code"
                      type="text"
                      placeholder="6-digit code"
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      disabled={submitting}
                      autoFocus
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="reset-new-password">New Password</label>
                  <div className="input-with-icon">
                    <Lock size={16} className="input-icon" />
                    <input
                      id="reset-new-password"
                      type="password"
                      placeholder="Minimum 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      disabled={submitting}
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="reset-confirm-password">Confirm New Password</label>
                  <div className="input-with-icon">
                    <Lock size={16} className="input-icon" />
                    <input
                      id="reset-confirm-password"
                      type="password"
                      placeholder="Re-enter new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={submitting}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-full login-submit-btn"
                  disabled={submitting}
                >
                  <CheckCircle2 size={16} />
                  <span>{submitting ? 'Updating Password...' : 'Reset Password'}</span>
                </button>
              </form>
            )}

            <div className="auth-switch-box">
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={onNavigateLogin}
                disabled={submitting}
              >
                <ArrowLeft size={16} />
                <span>Back to User Login</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
