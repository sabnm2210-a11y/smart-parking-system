import React from 'react';
import { Users, ShieldCheck, Ban, CheckCircle2 } from 'lucide-react';
import { formatDateTime } from '../utils/parkingAlgorithm';

export default function AdminUsersPanel({ users, searchQuery, onToggleUserStatus }) {
  const query = (searchQuery || '').trim().toLowerCase();

  const filtered = users.filter((u) => {
    if (!query) return true;
    return (
      u.name?.toLowerCase().includes(query) ||
      u.email?.toLowerCase().includes(query) ||
      u.phone?.toLowerCase().includes(query) ||
      u.vehicleNumber?.toLowerCase().includes(query)
    );
  });

  return (
    <section className="card history-card">
      <div className="card-header history-header">
        <div>
          <h2 className="card-title">Registered Users</h2>
          <p className="card-subtitle">
            Manage driver accounts registered through public sign-up (Admins are isolated)
          </p>
        </div>

        <span className="pill-tag pill-tag--navy">
          <Users size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          {users.length} registered
        </span>
      </div>

      <div className="table-responsive">
        <table className="history-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Contact</th>
              <th>Default Vehicle</th>
              <th>Bookings</th>
              <th>Joined</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan="7" className="table-empty-cell">
                  No registered users found.
                </td>
              </tr>
            ) : (
              filtered.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="plate-mono" style={{ fontFamily: 'inherit' }}>
                      {user.name}
                    </div>
                    <div className="table-subtext">{user.email}</div>
                  </td>
                  <td>{user.phone || '—'}</td>
                  <td>
                    {user.vehicleNumber ? (
                      <span className="slot-chip">{user.vehicleNumber}</span>
                    ) : (
                      <span className="table-subtext">—</span>
                    )}
                  </td>
                  <td>
                    <strong>{user.totalBookings}</strong>{' '}
                    <span className="table-subtext">({user.activeBookings} active)</span>
                  </td>
                  <td>{formatDateTime(user.createdAt)}</td>
                  <td>
                    <span
                      className={`status-badge ${
                        user.enabled ? 'status-badge--active' : 'status-badge--occupied'
                      }`}
                    >
                      {user.enabled ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-xs ${
                        user.enabled ? 'btn-outline-danger' : 'btn-secondary'
                      }`}
                      onClick={() => onToggleUserStatus(user.id, !user.enabled)}
                    >
                      {user.enabled ? (
                        <>
                          <Ban size={12} />
                          <span>Disable</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={12} />
                          <span>Enable</span>
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
