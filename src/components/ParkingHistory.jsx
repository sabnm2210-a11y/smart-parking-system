import React, { useState } from 'react';
import { Car, Bike, Download, LogOut } from 'lucide-react';
import { formatDateTime } from '../utils/parkingAlgorithm';

const STATUS_TABS = ['All', 'Active', 'Completed', 'Cancelled'];

export default function ParkingHistory({
  history,
  searchQuery,
  onReleaseSlot,
  limit = null,
  onViewAll = null,
}) {
  const [statusFilter, setStatusFilter] = useState('All');

  const query = searchQuery.trim().toLowerCase();

  const filtered = history.filter((item) => {
    if (statusFilter !== 'All' && item.status !== statusFilter) return false;
    if (!query) return true;
    return (
      item.vehicleNumber.toLowerCase().includes(query) ||
      item.ownerName.toLowerCase().includes(query) ||
      item.slotId.toLowerCase().includes(query) ||
      item.vehicleType.toLowerCase().includes(query)
    );
  });

  const displayed = limit ? filtered.slice(0, limit) : filtered;

  const handleExportCsv = () => {
    const headers = ['Vehicle Number', 'Owner', 'Type', 'Slot', 'Entry Time', 'Exit Time', 'Status'];
    const rows = filtered.map((row) => [
      row.vehicleNumber,
      row.ownerName,
      row.vehicleType,
      row.slotId,
      formatDateTime(row.entryTime),
      row.exitTime ? formatDateTime(row.exitTime) : 'Still Parked',
      row.status,
    ]);

    const csvContent = [headers, ...rows]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `parksmart-history-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="card history-card">
      <div className="card-header history-header">
        <div>
          <h2 className="card-title">Parking History</h2>
          <p className="card-subtitle">
            Vehicle entry and exit logs stored persistently in MySQL database
          </p>
        </div>

        <div className="history-controls">
          <div className="pill-group" role="group" aria-label="Filter history status">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                className={`filter-pill ${statusFilter === tab ? 'filter-pill--active' : ''}`}
                onClick={() => setStatusFilter(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>

          {onViewAll && filtered.length > (limit || 0) && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onViewAll}>
              View All ({filtered.length})
            </button>
          )}
        </div>
      </div>

      <div className="table-responsive">
        <table className="history-table">
          <thead>
            <tr>
              <th>Vehicle Number</th>
              <th>Owner</th>
              <th>Slot</th>
              <th>Entry Time</th>
              <th>Exit Time</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {displayed.length === 0 ? (
              <tr>
                <td colSpan="7" className="table-empty-cell">
                  No parking records match the current filter.
                </td>
              </tr>
            ) : (
              displayed.map((record) => {
                const Icon = record.vehicleType === 'Bike' ? Bike : Car;
                const isActive = record.status === 'Active';
                return (
                  <tr key={record.id}>
                    <td>
                      <div className="table-vehicle-cell">
                        <span className="vehicle-type-icon">
                          <Icon size={15} />
                        </span>
                        <div>
                          <div className="plate-mono">{record.vehicleNumber}</div>
                          <div className="table-subtext">{record.vehicleType}</div>
                        </div>
                      </div>
                    </td>
                    <td>{record.ownerName}</td>
                    <td>
                      <span className="slot-chip">{record.slotId}</span>
                    </td>
                    <td>{formatDateTime(record.entryTime)}</td>
                    <td>{record.exitTime ? formatDateTime(record.exitTime) : '—'}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          isActive
                            ? 'status-badge--active'
                            : record.status === 'Cancelled'
                            ? 'status-badge--cancelled'
                            : 'status-badge--completed'
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>
                      {isActive ? (
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-xs"
                          onClick={() => onReleaseSlot(record.vehicleNumber)}
                        >
                          <LogOut size={12} />
                          <span>Exit</span>
                        </button>
                      ) : (
                        <span className="table-subtext">Cleared</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
