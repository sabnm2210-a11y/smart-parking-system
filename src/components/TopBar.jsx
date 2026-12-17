import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Bell,
  Menu,
  X,
  CheckCheck,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Info,
  PlusCircle,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { formatDateTime } from '../utils/parkingAlgorithm';

const TAB_TITLES = {
  overview: {
    title: 'Parking Operations Overview',
    subtitle: 'Real-time slot capacity, First-Fit allocation, and vehicle movement logs',
  },
  map: {
    title: 'Interactive Parking Map',
    subtitle: '24 monitored bays across Zones A, B, and C with dynamic status updates',
  },
  operations: {
    title: 'Vehicle Entry & Exit Desk',
    subtitle: 'Automated First-Fit slot assignment and instant vehicle checkout',
  },
  history: {
    title: 'Parking Activity History',
    subtitle: 'Complete audit log of active parked vehicles and completed exits',
  },
  users: {
    title: 'Registered Users Management',
    subtitle: 'Monitor registered drivers, booking activity, and account access',
  },
};

export default function TopBar({
  activeTab,
  searchQuery,
  onSearchChange,
  notifications,
  onMarkAllRead,
  onClearNotifications,
  onOpenMobileMenu,
  onQuickNavigateEntry,
  admin,
  onLogout,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const popoverRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const pageInfo = TAB_TITLES[activeTab] || TAB_TITLES.overview;

  useEffect(() => {
    function handleOutsideClick(event) {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [notifOpen]);

  const renderNotifIcon = (type) => {
    if (type === 'error') return <AlertCircle size={16} className="notif-icon notif-icon--error" />;
    if (type === 'success')
      return <CheckCircle2 size={16} className="notif-icon notif-icon--success" />;
    return <Info size={16} className="notif-icon notif-icon--info" />;
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="topbar-title">{pageInfo.title}</h1>
          <p className="topbar-subtitle">{pageInfo.subtitle}</p>
        </div>
      </div>

      <div className="topbar-actions">
        <div className="search-box">
          <Search size={16} className="search-box-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search vehicle, owner, or slot..."
            aria-label="Search vehicles, owners, or slots"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary topbar-cta"
          onClick={onQuickNavigateEntry}
        >
          <PlusCircle size={16} />
          <span>Park Vehicle</span>
        </button>

        <div className="notif-wrapper" ref={popoverRef}>
          <button
            type="button"
            className="icon-btn notif-btn"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Toggle notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
          </button>

          {notifOpen && (
            <div className="notif-popover">
              <div className="notif-popover-header">
                <div>
                  <strong>Notifications</strong>
                  <span className="notif-count-label">{unreadCount} unread</span>
                </div>
                <div className="notif-header-actions">
                  <button
                    type="button"
                    className="text-btn"
                    onClick={onMarkAllRead}
                    disabled={unreadCount === 0}
                    title="Mark all as read"
                  >
                    <CheckCheck size={14} />
                    <span>Read all</span>
                  </button>
                  <button
                    type="button"
                    className="text-btn text-btn--danger"
                    onClick={onClearNotifications}
                    disabled={notifications.length === 0}
                    title="Clear notifications"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="notif-list">
                {notifications.length === 0 ? (
                  <div className="notif-empty">No notifications yet.</div>
                ) : (
                  notifications.slice(0, 10).map((item) => (
                    <div
                      key={item.id}
                      className={`notif-item ${!item.read ? 'notif-item--unread' : ''}`}
                    >
                      {renderNotifIcon(item.type)}
                      <div className="notif-content">
                        <div className="notif-title">{item.title}</div>
                        <div className="notif-message">{item.message}</div>
                        <div className="notif-time">{formatDateTime(item.timestamp)}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {admin && (
          <div className="admin-session-controls">
            <div className="admin-user-pill" title={admin.email}>
              <ShieldCheck size={14} className="admin-user-icon" />
              <span className="admin-user-name">{admin.name}</span>
            </div>
            <button
              type="button"
              className="btn btn-outline-danger btn-sm logout-btn"
              onClick={onLogout}
              aria-label="Logout"
              title="Sign out of Admin session"
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
