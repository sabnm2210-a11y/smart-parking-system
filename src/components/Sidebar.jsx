import React from 'react';
import {
  LayoutDashboard,
  Grid3X3,
  ArrowLeftRight,
  History,
  ParkingSquare,
  RotateCcw,
  Layers,
  Cpu,
  X,
  LogOut,
  ShieldCheck,
  Users,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'map', label: 'Parking Map', icon: Grid3X3 },
  { id: 'operations', label: 'Entry & Exit', icon: ArrowLeftRight },
  { id: 'history', label: 'Parking History', icon: History },
  { id: 'users', label: 'Registered Users', icon: Users },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  nextFitSlot,
  stats,
  onResetDemo,
  onFillAllSlots,
  onLogout,
  admin,
  mobileOpen,
  onCloseMobile,
}) {
  const handleNav = (id) => {
    onSelectTab(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} />}
      <aside className={`sidebar ${mobileOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand">
            <div className="brand-icon">
              <ParkingSquare size={22} />
            </div>
            <div>
              <div className="brand-name">ParkSmart</div>
              <div className="brand-tagline">Slot Allocation System</div>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn sidebar-close-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-section-label">Navigation</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'nav-item--active' : ''}`}
                onClick={() => handleNav(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.id === 'map' && (
                  <span className="nav-badge">{stats.availableSlots} free</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-algo-card">
          <div className="algo-card-header">
            <Cpu size={15} />
            <span>First-Fit Engine</span>
          </div>
          <p className="algo-card-desc">
            Scans slots A-01 → C-08 sequentially and assigns the lowest-index free block.
          </p>
          <div className="algo-card-status">
            <span>Next Target Block:</span>
            <strong className={nextFitSlot ? 'text-emerald' : 'text-danger'}>
              {nextFitSlot ? `${nextFitSlot.slot.id} (#${nextFitSlot.slot.blockOrder})` : 'FULL'}
            </strong>
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-section-label">Database &amp; Testing</div>
          <button
            type="button"
            className="sidebar-action-btn"
            onClick={onFillAllSlots}
            disabled={stats.availableSlots === 0}
            title="Occupy all remaining empty slots to test full-capacity error"
          >
            <Layers size={15} />
            <span>Simulate Full Lot</span>
          </button>
          <button
            type="button"
            className="sidebar-action-btn sidebar-action-btn--muted"
            onClick={onResetDemo}
          >
            <RotateCcw size={15} />
            <span>Refresh from MySQL</span>
          </button>
          <button
            type="button"
            className="sidebar-action-btn sidebar-action-btn--danger"
            onClick={onLogout}
          >
            <LogOut size={15} />
            <span>Logout ({admin?.name || 'Admin'})</span>
          </button>
          <div className="sidebar-meta">
            <ShieldCheck size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Connected to <code>Spring Boot + MySQL</code>
          </div>
        </div>
      </aside>
    </>
  );
}
