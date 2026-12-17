import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ParkingSquare,
  LayoutDashboard,
  History,
  UserCog,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  AlertCircle,
  Car,
  Bike,
  Sparkles,
  CreditCard,
  Phone,
  Mail,
  Lock,
  User,
  Ban,
  RefreshCw,
  Info,
} from 'lucide-react';
import ToastContainer from './ToastContainer';
import {
  fetchAllSlots,
  fetchMyBookings,
  bookUserSlot,
  cancelMyBooking,
  updateUserProfile,
} from '../api/parkingApi';
import { findFirstFitSlot, formatDateTime, formatDuration } from '../utils/parkingAlgorithm';

const USER_NAV_ITEMS = [
  { id: 'book', label: 'Book Parking', icon: LayoutDashboard },
  { id: 'bookings', label: 'My Bookings', icon: History },
  { id: 'profile', label: 'My Profile', icon: UserCog },
];

const USER_TAB_TITLES = {
  book: {
    title: 'Book a Parking Slot',
    subtitle: 'Browse real-time parking bay availability and reserve your slot',
  },
  bookings: {
    title: 'My Parking Bookings',
    subtitle: 'View your active reservations, past exits, and cancel active bookings',
  },
  profile: {
    title: 'My Driver Profile',
    subtitle: 'Manage your contact details, default vehicle number, and password',
  },
};

const BOOKING_FILTERS = ['All', 'Active', 'Completed', 'Cancelled'];

export default function UserDashboard({ user, activeTab, onSelectTab, onUserUpdated, onLogout }) {
  const [slots, setSlots] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Booking form state
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [ownerName, setOwnerName] = useState(user?.name || '');
  const [vehicleNumber, setVehicleNumber] = useState(user?.vehicleNumber || '');
  const [vehicleType, setVehicleType] = useState('Car');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingFeedback, setBookingFeedback] = useState(null);

  // Bookings filter & detail state
  const [bookingFilter, setBookingFilter] = useState('All');
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Profile form state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileVehicle, setProfileVehicle] = useState(user?.vehicleNumber || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileSubmitting, setProfileSubmitting] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState(null);

  useEffect(() => {
    setProfileName(user?.name || '');
    setProfilePhone(user?.phone || '');
    setProfileVehicle(user?.vehicleNumber || '');
    if (!ownerName && user?.name) setOwnerName(user.name);
    if (!vehicleNumber && user?.vehicleNumber) setVehicleNumber(user.vehicleNumber);
  }, [user]);

  const pushToast = useCallback((type, title, message) => {
    const id = `USR-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const loadData = useCallback(async () => {
    const [latestSlots, latestBookings] = await Promise.all([
      fetchAllSlots(),
      fetchMyBookings(),
    ]);
    setSlots(latestSlots);
    setBookings(latestBookings);
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingData(true);
    loadData()
      .catch((err) => {
        if (!active || err.status === 401) return;
        pushToast('error', 'Load Failed', err.message || 'Could not fetch parking data.');
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [loadData, pushToast]);

  const availableSlots = useMemo(
    () => slots.filter((slot) => slot.status === 'available'),
    [slots]
  );
  const nextFitSlot = useMemo(() => findFirstFitSlot(slots), [slots]);
  const selectedSlot = useMemo(
    () => availableSlots.find((s) => s.dbId === selectedSlotId) || null,
    [availableSlots, selectedSlotId]
  );

  const groupedZones = useMemo(() => {
    const zones = Array.from(new Set(slots.map((s) => s.zone).filter(Boolean)));
    return zones.map((zone) => ({
      zone,
      items: slots.filter((s) => s.zone === zone),
    }));
  }, [slots]);

  const activeBookingsCount = useMemo(
    () => bookings.filter((b) => b.status === 'Active').length,
    [bookings]
  );

  const filteredBookings = useMemo(() => {
    if (bookingFilter === 'All') return bookings;
    return bookings.filter((b) => b.status === bookingFilter);
  }, [bookings, bookingFilter]);

  const handleBookSlot = async (e) => {
    e.preventDefault();
    if (bookingSubmitting) return;
    setBookingFeedback(null);

    if (!vehicleNumber.trim() || vehicleNumber.trim().length < 4) {
      setBookingFeedback({
        type: 'error',
        text: 'Please enter a valid vehicle registration number (at least 4 characters).',
      });
      return;
    }

    setBookingSubmitting(true);
    try {
      const allocation = await bookUserSlot({
        slotId: selectedSlot ? selectedSlot.dbId : null,
        vehicleNumber: vehicleNumber.trim(),
        vehicleType,
        ownerName: ownerName.trim() || user.name,
      });

      await loadData();
      setSelectedSlotId(null);
      setBookingFeedback({
        type: 'success',
        text: `Slot ${allocation.slotNumber} (${allocation.zone}) booked for ${allocation.vehicleNumber}.`,
      });
      pushToast(
        'success',
        `Slot ${allocation.slotNumber} Booked`,
        `${allocation.vehicleNumber} is now reserved in ${allocation.zone}.`
      );
    } catch (err) {
      const msg = err.message || 'Could not complete slot booking.';
      setBookingFeedback({ type: 'error', text: msg });
      pushToast('error', 'Booking Failed', msg);
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleCancelBooking = async (recordId) => {
    try {
      const cancelled = await cancelMyBooking(recordId);
      await loadData();
      pushToast(
        'info',
        `Booking Cancelled`,
        `Slot ${cancelled.slotId} is now released and available.`
      );
    } catch (err) {
      pushToast('error', 'Cancel Failed', err.message || 'Could not cancel booking.');
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (profileSubmitting) return;
    setProfileFeedback(null);

    if (profileName.trim().length < 2) {
      setProfileFeedback({ type: 'error', text: 'Name must be at least 2 characters.' });
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setProfileFeedback({
        type: 'error',
        text: 'New password must be at least 6 characters long.',
      });
      return;
    }
    if (newPassword && !currentPassword) {
      setProfileFeedback({
        type: 'error',
        text: 'Please enter your current password to set a new password.',
      });
      return;
    }

    setProfileSubmitting(true);
    try {
      const updated = await updateUserProfile({
        name: profileName.trim(),
        phone: profilePhone.trim(),
        vehicleNumber: profileVehicle.trim().toUpperCase(),
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      });

      onUserUpdated(updated);
      setCurrentPassword('');
      setNewPassword('');
      setOwnerName(updated.name);
      if (updated.vehicleNumber) setVehicleNumber(updated.vehicleNumber);
      setProfileFeedback({ type: 'success', text: 'Profile updated successfully.' });
      pushToast('success', 'Profile Saved', 'Your driver profile details were updated.');
    } catch (err) {
      setProfileFeedback({ type: 'error', text: err.message || 'Failed to update profile.' });
    } finally {
      setProfileSubmitting(false);
    }
  };

  const pageInfo = USER_TAB_TITLES[activeTab] || USER_TAB_TITLES.book;

  return (
    <div className="app-shell">
      {mobileMenuOpen && (
        <div className="sidebar-backdrop" onClick={() => setMobileMenuOpen(false)} />
      )}

      <aside className={`sidebar ${mobileMenuOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand">
            <div className="brand-icon">
              <ParkingSquare size={22} />
            </div>
            <div>
              <div className="brand-name">ParkSmart</div>
              <div className="brand-tagline">Driver Portal</div>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn sidebar-close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-section-label">Driver Menu</div>
        <nav className="sidebar-nav" aria-label="User navigation">
          {USER_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'nav-item--active' : ''}`}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileMenuOpen(false);
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.id === 'book' && (
                  <span className="nav-badge">{availableSlots.length} free</span>
                )}
                {item.id === 'bookings' && activeBookingsCount > 0 && (
                  <span className="nav-badge">{activeBookingsCount} active</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-algo-card">
          <div className="algo-card-header">
            <Sparkles size={15} />
            <span>Quick Availability</span>
          </div>
          <p className="algo-card-desc">
            Select any green bay on the map or use First-Fit to grab the nearest open slot.
          </p>
          <div className="algo-card-status">
            <span>Next First-Fit Slot:</span>
            <strong className={nextFitSlot ? 'text-emerald' : 'text-danger'}>
              {nextFitSlot ? nextFitSlot.slot.id : 'FULL'}
            </strong>
          </div>
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-action-btn sidebar-action-btn--muted"
            onClick={() => loadData()}
          >
            <RefreshCw size={15} />
            <span>Refresh Slots</span>
          </button>
          <button
            type="button"
            className="sidebar-action-btn sidebar-action-btn--danger"
            onClick={onLogout}
          >
            <LogOut size={15} />
            <span>Logout ({user?.name || 'User'})</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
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
            <div className="admin-session-controls">
              <div className="admin-user-pill" title={user?.email}>
                <User size={14} className="admin-user-icon" />
                <span className="admin-user-name">{user?.name}</span>
              </div>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm logout-btn"
                onClick={onLogout}
                aria-label="Logout"
              >
                <LogOut size={15} />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </header>

        <main className="content-container">
          <section className="user-welcome-banner" aria-label="Welcome banner">
            <div>
              <h2>Welcome back, {user?.name || 'Driver'}!</h2>
              <p>
                Signed in as <strong>{user?.email}</strong>
                {user?.vehicleNumber ? ` · Default vehicle: ${user.vehicleNumber}` : ''}
              </p>
            </div>
            <span className="pill-tag pill-tag--emerald">USER DASHBOARD</span>
          </section>

          <section className="user-stats-grid" aria-label="User summary">
            <article className="stat-card">
              <div className="stat-card-top">
                <span className="stat-label">Available Slots</span>
                <span className="stat-icon stat-icon--emerald">
                  <CheckCircle2 size={18} />
                </span>
              </div>
              <div className="stat-value">{availableSlots.length}</div>
              <div className="stat-hint">Out of {slots.length} total bays</div>
            </article>

            <article className="stat-card">
              <div className="stat-card-top">
                <span className="stat-label">My Active Bookings</span>
                <span className="stat-icon stat-icon--indigo">
                  <Car size={18} />
                </span>
              </div>
              <div className="stat-value">{activeBookingsCount}</div>
              <div className="stat-hint">Currently parked / reserved</div>
            </article>

            <article className="stat-card">
              <div className="stat-card-top">
                <span className="stat-label">My Total Bookings</span>
                <span className="stat-icon stat-icon--navy">
                  <History size={18} />
                </span>
              </div>
              <div className="stat-value">{bookings.length}</div>
              <div className="stat-hint">Account role: USER</div>
            </article>
          </section>

          {activeTab === 'book' && (
            <div className="dashboard-main-grid">
              <section className="card">
                <div className="card-header parking-map-header">
                  <div>
                    <h2 className="card-title">Live Parking Availability</h2>
                    <p className="card-subtitle">
                      Click any green available bay to choose it, or leave on Auto First-Fit
                    </p>
                  </div>
                  <div className="map-legend">
                    <span className="legend-item">
                      <span className="legend-dot legend-dot--available" />
                      Available
                    </span>
                    <span className="legend-item">
                      <span className="legend-dot legend-dot--occupied" />
                      Occupied
                    </span>
                  </div>
                </div>

                {loadingData ? (
                  <div className="empty-state">Loading live parking slots...</div>
                ) : (
                  <div className="zones-stack">
                    {groupedZones.map(({ zone, items }) => (
                      <div key={zone} className="zone-block">
                        <div className="zone-header">
                          <span className="zone-title">{zone}</span>
                          <span className="zone-count">
                            {items.filter((s) => s.status === 'available').length} of {items.length}{' '}
                            available
                          </span>
                        </div>
                        <div className="slots-grid slots-grid--compact">
                          {items.map((slot) => {
                            const isOccupied = slot.status === 'occupied';
                            const isSelected = selectedSlotId === slot.dbId;
                            return (
                              <button
                                key={slot.id}
                                type="button"
                                disabled={isOccupied}
                                onClick={() =>
                                  setSelectedSlotId((prev) =>
                                    prev === slot.dbId ? null : slot.dbId
                                  )
                                }
                                className={[
                                  'slot-tile',
                                  isOccupied ? 'slot-tile--occupied' : 'slot-tile--available',
                                  isSelected ? 'slot-tile--selected slot-tile--next-fit' : '',
                                ]
                                  .filter(Boolean)
                                  .join(' ')}
                              >
                                <div className="slot-tile-top">
                                  <span className="slot-id">{slot.id}</span>
                                  <span className="slot-order">{slot.slotType}</span>
                                </div>
                                <div className="slot-tile-body slot-tile-body--free">
                                  <span className="slot-free-label">
                                    {isOccupied
                                      ? 'Occupied'
                                      : isSelected
                                      ? 'Selected'
                                      : 'Available'}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="card operation-card">
                <div className="card-header">
                  <div>
                    <h2 className="card-title">Reserve a Slot</h2>
                    <p className="card-subtitle">Book immediately under your account</p>
                  </div>
                  <span className="pill-tag pill-tag--emerald">
                    {selectedSlot ? `Slot ${selectedSlot.id}` : 'Auto First-Fit'}
                  </span>
                </div>

                <div
                  className={`first-fit-banner ${
                    availableSlots.length === 0
                      ? 'first-fit-banner--full'
                      : 'first-fit-banner--ready'
                  }`}
                >
                  <Sparkles size={16} />
                  <span>
                    {availableSlots.length === 0
                      ? 'All parking slots are currently occupied.'
                      : selectedSlot
                      ? `Selected slot: ${selectedSlot.id} (${selectedSlot.zone})`
                      : `Auto First-Fit will assign ${nextFitSlot?.slot?.id || 'next open slot'}`}
                  </span>
                </div>

                <form className="stack-form" onSubmit={handleBookSlot}>
                  <div className="form-field">
                    <label htmlFor="user-book-owner">Driver Name</label>
                    <div className="input-with-icon">
                      <User size={16} className="input-icon" />
                      <input
                        id="user-book-owner"
                        type="text"
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="Driver name"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="user-book-plate">Vehicle Registration Number</label>
                    <div className="input-with-icon">
                      <CreditCard size={16} className="input-icon" />
                      <input
                        id="user-book-plate"
                        type="text"
                        value={vehicleNumber}
                        onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                        placeholder="e.g. MH-12-AB-1234"
                        className="input-uppercase"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <label>Vehicle Type</label>
                    <div className="type-toggle-grid">
                      <button
                        type="button"
                        className={`type-option ${vehicleType === 'Car' ? 'type-option--active' : ''}`}
                        onClick={() => setVehicleType('Car')}
                      >
                        <Car size={18} />
                        <span>Car</span>
                      </button>
                      <button
                        type="button"
                        className={`type-option ${vehicleType === 'Bike' ? 'type-option--active' : ''}`}
                        onClick={() => setVehicleType('Bike')}
                      >
                        <Bike size={18} />
                        <span>Bike</span>
                      </button>
                    </div>
                  </div>

                  {selectedSlot && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedSlotId(null)}
                    >
                      Clear Slot Selection (Use First-Fit)
                    </button>
                  )}

                  {bookingFeedback && (
                    <div
                      className={`inline-alert ${
                        bookingFeedback.type === 'success'
                          ? 'inline-alert--success'
                          : 'inline-alert--error'
                      }`}
                      role="status"
                    >
                      {bookingFeedback.type === 'success' ? (
                        <CheckCircle2 size={16} />
                      ) : (
                        <AlertCircle size={16} />
                      )}
                      <span>{bookingFeedback.text}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary btn-full"
                    disabled={bookingSubmitting || availableSlots.length === 0}
                  >
                    <span>{bookingSubmitting ? 'Booking Slot...' : 'Book Parking Slot'}</span>
                  </button>
                </form>
              </section>
            </div>
          )}

          {activeTab === 'bookings' && (
            <section className="card history-card">
              <div className="card-header history-header">
                <div>
                  <h2 className="card-title">My Booking History</h2>
                  <p className="card-subtitle">
                    Only bookings created under {user?.email} are visible here
                  </p>
                </div>

                <div className="pill-group" role="group" aria-label="Filter booking status">
                  {BOOKING_FILTERS.map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      className={`filter-pill ${
                        bookingFilter === tab ? 'filter-pill--active' : ''
                      }`}
                      onClick={() => setBookingFilter(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="table-responsive">
                <table className="history-table">
                  <thead>
                    <tr>
                      <th>Vehicle</th>
                      <th>Slot</th>
                      <th>Booked At</th>
                      <th>Ended / Cancelled</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="table-empty-cell">
                          No bookings found. Reserve a slot from Book Parking to get started.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((booking) => {
                        const isActive = booking.status === 'Active';
                        const badgeClass = isActive
                          ? 'status-badge--active'
                          : booking.status === 'Cancelled'
                          ? 'status-badge--cancelled'
                          : 'status-badge--completed';

                        return (
                          <tr key={booking.recordId}>
                            <td>
                              <div className="plate-mono">{booking.vehicleNumber}</div>
                              <div className="table-subtext">
                                {booking.vehicleType} · {booking.ownerName}
                              </div>
                            </td>
                            <td>
                              <span className="slot-chip">{booking.slotId}</span>
                              <div className="table-subtext">{booking.zone}</div>
                            </td>
                            <td>
                              {formatDateTime(booking.entryTime)}
                              {isActive && (
                                <div className="table-subtext">
                                  {formatDuration(booking.entryTime)} active
                                </div>
                              )}
                            </td>
                            <td>{booking.exitTime ? formatDateTime(booking.exitTime) : '—'}</td>
                            <td>
                              <span className={`status-badge ${badgeClass}`}>{booking.status}</span>
                            </td>
                            <td>
                              <div className="booking-row-actions">
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-xs"
                                  onClick={() =>
                                    setSelectedBooking((prev) =>
                                      prev?.recordId === booking.recordId ? null : booking
                                    )
                                  }
                                >
                                  <Info size={12} />
                                  <span>Details</span>
                                </button>
                                {isActive && (
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger btn-xs"
                                    onClick={() => handleCancelBooking(booking.recordId)}
                                  >
                                    <Ban size={12} />
                                    <span>Cancel</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {selectedBooking && (
                <div className="slot-inspector" role="region" aria-label="Booking details">
                  <div className="slot-inspector-header">
                    <div className="slot-inspector-title-wrap">
                      <span
                        className={`status-badge ${
                          selectedBooking.status === 'Active'
                            ? 'status-badge--active'
                            : selectedBooking.status === 'Cancelled'
                            ? 'status-badge--cancelled'
                            : 'status-badge--completed'
                        }`}
                      >
                        {selectedBooking.status}
                      </span>
                      <h3>
                        Booking #{selectedBooking.recordId} · Slot {selectedBooking.slotId} (
                        {selectedBooking.zone})
                      </h3>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => setSelectedBooking(null)}
                      aria-label="Close booking details"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="inspector-meta-grid">
                    <div className="inspector-meta-item">
                      <span>Vehicle Number:</span>
                      <strong>{selectedBooking.vehicleNumber}</strong>
                    </div>
                    <div className="inspector-meta-item">
                      <span>Vehicle Type:</span>
                      <strong>{selectedBooking.vehicleType}</strong>
                    </div>
                    <div className="inspector-meta-item">
                      <span>Driver Name:</span>
                      <strong>{selectedBooking.ownerName}</strong>
                    </div>
                    <div className="inspector-meta-item">
                      <span>Booked At:</span>
                      <strong>{formatDateTime(selectedBooking.entryTime)}</strong>
                    </div>
                    <div className="inspector-meta-item">
                      <span>Ended / Cancelled:</span>
                      <strong>
                        {selectedBooking.exitTime
                          ? formatDateTime(selectedBooking.exitTime)
                          : 'Currently Active'}
                      </strong>
                    </div>
                    <div className="inspector-meta-item">
                      <span>Duration:</span>
                      <strong>
                        {formatDuration(selectedBooking.entryTime, selectedBooking.exitTime)}
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {activeTab === 'profile' && (
            <section className="card profile-card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Driver Profile Settings</h2>
                  <p className="card-subtitle">
                    Update your personal details. Account role is permanently locked to USER.
                  </p>
                </div>
                <span className="pill-tag pill-tag--emerald">Role: {user?.role}</span>
              </div>

              <form className="stack-form" onSubmit={handleProfileSave}>
                <div className="operations-two-col">
                  <div className="form-field">
                    <label htmlFor="prof-name">Full Name</label>
                    <div className="input-with-icon">
                      <User size={16} className="input-icon" />
                      <input
                        id="prof-name"
                        type="text"
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="prof-email">Email Address (Read-only)</label>
                    <div className="input-with-icon">
                      <Mail size={16} className="input-icon" />
                      <input id="prof-email" type="email" value={user?.email || ''} disabled />
                    </div>
                  </div>
                </div>

                <div className="operations-two-col">
                  <div className="form-field">
                    <label htmlFor="prof-phone">Phone Number</label>
                    <div className="input-with-icon">
                      <Phone size={16} className="input-icon" />
                      <input
                        id="prof-phone"
                        type="tel"
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                        placeholder="e.g. 9876543210"
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="prof-vehicle">Default Vehicle Number</label>
                    <div className="input-with-icon">
                      <CreditCard size={16} className="input-icon" />
                      <input
                        id="prof-vehicle"
                        type="text"
                        className="input-uppercase"
                        value={profileVehicle}
                        onChange={(e) => setProfileVehicle(e.target.value.toUpperCase())}
                        placeholder="e.g. MH-12-AB-1234"
                      />
                    </div>
                  </div>
                </div>

                <div className="operations-two-col">
                  <div className="form-field">
                    <label htmlFor="prof-cur-pass">Current Password (only to change)</label>
                    <div className="input-with-icon">
                      <Lock size={16} className="input-icon" />
                      <input
                        id="prof-cur-pass"
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="prof-new-pass">New Password (Optional)</label>
                    <div className="input-with-icon">
                      <Lock size={16} className="input-icon" />
                      <input
                        id="prof-new-pass"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                      />
                    </div>
                  </div>
                </div>

                {profileFeedback && (
                  <div
                    className={`inline-alert ${
                      profileFeedback.type === 'success'
                        ? 'inline-alert--success'
                        : 'inline-alert--error'
                    }`}
                    role="status"
                  >
                    {profileFeedback.type === 'success' ? (
                      <CheckCircle2 size={16} />
                    ) : (
                      <AlertCircle size={16} />
                    )}
                    <span>{profileFeedback.text}</span>
                  </div>
                )}

                <div>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={profileSubmitting}
                  >
                    <span>{profileSubmitting ? 'Saving...' : 'Save Profile Changes'}</span>
                  </button>
                </div>
              </form>
            </section>
          )}
        </main>
      </div>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
      />
    </div>
  );
}
