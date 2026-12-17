import React from 'react';
import { ShieldAlert, ArrowLeft, LogOut } from 'lucide-react';

export default function AccessDeniedPage({ role, onGoHome, onLogout }) {
  return (
    <div className="login-page">
      <div className="access-denied-card">
        <div className="access-denied-icon">
          <ShieldAlert size={28} />
        </div>
        <span className="pill-tag pill-tag--navy">403 · Access Denied</span>
        <h1>Administrator Access Required</h1>
        <p>
          Your current account role (<strong>{role || 'USER'}</strong>) does not have permission
          to view Admin routes or system operations.
        </p>

        <div className="access-denied-actions">
          <button type="button" className="btn btn-primary" onClick={onGoHome}>
            <ArrowLeft size={16} />
            <span>Go to User Dashboard</span>
          </button>
          <button type="button" className="btn btn-outline-danger" onClick={onLogout}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );
}
