import React, { useState } from 'react';
import {
  Car,
  Bike,
  CheckCircle2,
  LogOut,
  X,
  Sparkles,
  Clock,
  User,
  Hash,
} from 'lucide-react';
import { formatDateTime, formatDuration } from '../utils/parkingAlgorithm';

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'available', label: 'Available' },
  { id: 'occupied', label: 'Occupied' },
];

export default function ParkingMap({
  slots,
  nextFitSlot,
  searchQuery,
  onReleaseSlot,
  compact = false,
}) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [zoneFilter, setZoneFilter] = useState('All Zones');
  const [selectedSlotId, setSelectedSlotId] = useState(null);

  const availableZones = Array.from(new Set(slots.map((s) => s.zone).filter(Boolean)));
  const zoneTabs = ['All Zones', ...(availableZones.length ? availableZones : ['Zone A', 'Zone B', 'Zone C'])];

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesSearch = (slot) => {
    if (!normalizedQuery) return false;
    if (slot.id.toLowerCase().includes(normalizedQuery)) return true;
    if (slot.vehicle) {
      return (
        slot.vehicle.vehicleNumber.toLowerCase().includes(normalizedQuery) ||
        slot.vehicle.ownerName.toLowerCase().includes(normalizedQuery)
      );
    }
    return false;
  };

  const filteredSlots = slots.filter((slot) => {
    if (zoneFilter !== 'All Zones' && slot.zone !== zoneFilter) return false;
    if (statusFilter !== 'all' && slot.status !== statusFilter) return false;
    return true;
  });

  const groupedByZone = availableZones
    .filter((zone) => zoneFilter === 'All Zones' || zone === zoneFilter)
    .map((zone) => ({
      zone,
      items: filteredSlots.filter((slot) => slot.zone === zone),
    }))
    .filter((group) => group.items.length > 0);

  const selectedSlot = slots.find((s) => s.id === selectedSlotId) || null;

  const handleReleaseFromInspector = (slot) => {
    if (!slot?.vehicle) return;
    onReleaseSlot(slot.vehicle.vehicleNumber);
    setSelectedSlotId(null);
  };

  return (
    <section className="card parking-map-card">
      <div className="card-header parking-map-header">
        <div>
          <h2 className="card-title">Interactive Parking Map</h2>
          <p className="card-subtitle">
            Click any bay to inspect vehicle details or release an occupied slot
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
          <span className="legend-item">
            <span className="legend-dot legend-dot--next" />
            Next First-Fit
          </span>
        </div>
      </div>

      <div className="map-toolbar">
        <div className="pill-group" role="group" aria-label="Filter slots by status">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              className={`filter-pill ${statusFilter === filter.id ? 'filter-pill--active' : ''}`}
              onClick={() => setStatusFilter(filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="pill-group" role="group" aria-label="Filter slots by zone">
          {zoneTabs.map((zone) => (
            <button
              key={zone}
              type="button"
              className={`filter-pill ${zoneFilter === zone ? 'filter-pill--active' : ''}`}
              onClick={() => setZoneFilter(zone)}
            >
              {zone}
            </button>
          ))}
        </div>
      </div>

      {groupedByZone.length === 0 ? (
        <div className="empty-state">
          No parking slots match the selected filters.
        </div>
      ) : (
        <div className="zones-stack">
          {groupedByZone.map(({ zone, items }) => (
            <div key={zone} className="zone-block">
              <div className="zone-header">
                <span className="zone-title">{zone}</span>
                <span className="zone-count">
                  {items.filter((s) => s.status === 'available').length} of {items.length} available
                </span>
              </div>
              <div className={`slots-grid ${compact ? 'slots-grid--compact' : ''}`}>
                {items.map((slot) => {
                  const isOccupied = slot.status === 'occupied';
                  const isNextFit = nextFitSlot?.slot?.id === slot.id;
                  const isHighlighted = matchesSearch(slot);
                  const isSelected = selectedSlotId === slot.id;
                  const VehicleIcon = slot.vehicle?.vehicleType === 'Bike' ? Bike : Car;

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={[
                        'slot-tile',
                        isOccupied ? 'slot-tile--occupied' : 'slot-tile--available',
                        isNextFit ? 'slot-tile--next-fit' : '',
                        isHighlighted ? 'slot-tile--search-match' : '',
                        isSelected ? 'slot-tile--selected' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      title={
                        isOccupied
                          ? `${slot.id} — Occupied by ${slot.vehicle.vehicleNumber}`
                          : `${slot.id} — Available`
                      }
                    >
                      <div className="slot-tile-top">
                        <span className="slot-id">{slot.id}</span>
                        <span className="slot-order">#{slot.blockOrder}</span>
                      </div>

                      {isOccupied ? (
                        <div className="slot-tile-body">
                          <div className="slot-vehicle-badge">
                            <VehicleIcon size={15} />
                            <span>{slot.vehicle.vehicleType}</span>
                          </div>
                          <div className="slot-plate">{slot.vehicle.vehicleNumber}</div>
                          <div className="slot-owner">{slot.vehicle.ownerName}</div>
                        </div>
                      ) : (
                        <div className="slot-tile-body slot-tile-body--free">
                          <CheckCircle2 size={18} className="slot-free-icon" />
                          <span className="slot-free-label">Available</span>
                          {isNextFit && (
                            <span className="next-fit-badge">
                              <Sparkles size={11} />
                              Next Fit
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedSlot && (
        <div className="slot-inspector" role="region" aria-label="Selected slot details">
          <div className="slot-inspector-header">
            <div className="slot-inspector-title-wrap">
              <span
                className={`status-badge ${
                  selectedSlot.status === 'occupied'
                    ? 'status-badge--occupied'
                    : 'status-badge--available'
                }`}
              >
                {selectedSlot.status === 'occupied' ? 'Occupied' : 'Available'}
              </span>
              <h3>
                Slot {selectedSlot.id} · {selectedSlot.zone} (First-Fit Block #{selectedSlot.blockOrder})
              </h3>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setSelectedSlotId(null)}
              aria-label="Close slot inspector"
            >
              <X size={16} />
            </button>
          </div>

          {selectedSlot.status === 'occupied' && selectedSlot.vehicle ? (
            <div className="slot-inspector-body">
              <div className="inspector-meta-grid">
                <div className="inspector-meta-item">
                  <Hash size={14} />
                  <span>Vehicle:</span>
                  <strong>{selectedSlot.vehicle.vehicleNumber}</strong>
                </div>
                <div className="inspector-meta-item">
                  <User size={14} />
                  <span>Owner:</span>
                  <strong>{selectedSlot.vehicle.ownerName}</strong>
                </div>
                <div className="inspector-meta-item">
                  {selectedSlot.vehicle.vehicleType === 'Bike' ? (
                    <Bike size={14} />
                  ) : (
                    <Car size={14} />
                  )}
                  <span>Type:</span>
                  <strong>{selectedSlot.vehicle.vehicleType}</strong>
                </div>
                <div className="inspector-meta-item">
                  <Clock size={14} />
                  <span>Parked:</span>
                  <strong>
                    {formatDateTime(selectedSlot.vehicle.entryTime)} (
                    {formatDuration(selectedSlot.vehicle.entryTime)})
                  </strong>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => handleReleaseFromInspector(selectedSlot)}
              >
                <LogOut size={15} />
                <span>Release Slot &amp; Exit</span>
              </button>
            </div>
          ) : (
            <div className="slot-inspector-body">
              <p className="inspector-free-text">
                This slot is vacant and ready for allocation.{' '}
                {nextFitSlot?.slot?.id === selectedSlot.id
                  ? 'It is currently the #1 target for the First-Fit allocation algorithm.'
                  : nextFitSlot
                  ? `First-Fit will fill ${nextFitSlot.slot.id} before reaching ${selectedSlot.id}.`
                  : ''}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
