import React, { useState } from 'react';
import {
  Search,
  LogOut,
  Car,
  Bike,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { formatDuration } from '../utils/parkingAlgorithm';

export default function VehicleExitPanel({ slots, onRelease }) {
  const [plateQuery, setPlateQuery] = useState('');
  const [feedback, setFeedback] = useState(null);

  const occupiedSlots = slots.filter((slot) => slot.status === 'occupied' && slot.vehicle);

  const matchingActive = occupiedSlots.filter((slot) => {
    const q = plateQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      slot.vehicle.vehicleNumber.toLowerCase().includes(q) ||
      slot.vehicle.ownerName.toLowerCase().includes(q) ||
      slot.id.toLowerCase().includes(q)
    );
  });

  const handleExit = async (targetNumber) => {
    const result = await onRelease(targetNumber);
    if (result.ok) {
      setFeedback({
        type: 'success',
        text: `${result.exitingVehicle.vehicleNumber} exited. Slot ${result.releasedSlotId} is now available.`,
      });
      setPlateQuery('');
    } else {
      setFeedback({
        type: 'error',
        text: result.error,
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleExit(plateQuery);
  };

  return (
    <section className="card operation-card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Vehicle Exit</h2>
          <p className="card-subtitle">
            Search registration number to release its slot
          </p>
        </div>
        <span className="pill-tag pill-tag--navy">{occupiedSlots.length} active</span>
      </div>

      <form className="stack-form" onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="exit-plate">Search Vehicle Registration Number</label>
          <div className="exit-input-row">
            <div className="input-with-icon flex-1">
              <Search size={16} className="input-icon" />
              <input
                id="exit-plate"
                type="text"
                value={plateQuery}
                onChange={(e) => setPlateQuery(e.target.value.toUpperCase())}
                placeholder="e.g. MH-12-DE-4821"
                className="input-uppercase"
              />
            </div>
            <button
              type="submit"
              className="btn btn-danger"
              disabled={occupiedSlots.length === 0}
            >
              <LogOut size={16} />
              <span>Release</span>
            </button>
          </div>
        </div>
      </form>

      {feedback && (
        <div
          className={`inline-alert ${
            feedback.type === 'success' ? 'inline-alert--success' : 'inline-alert--error'
          }`}
          role="status"
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 size={16} />
          ) : (
            <AlertTriangle size={16} />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="active-parked-section">
        <div className="active-parked-header">
          <span>Currently Parked Vehicles</span>
          <span className="muted-count">{matchingActive.length} shown</span>
        </div>

        {occupiedSlots.length === 0 ? (
          <div className="empty-state empty-state--compact">
            All parking slots are currently empty.
          </div>
        ) : matchingActive.length === 0 ? (
          <div className="empty-state empty-state--compact">
            No parked vehicle matches "{plateQuery}".
          </div>
        ) : (
          <div className="active-vehicle-list">
            {matchingActive.map((slot) => {
              const Icon = slot.vehicle.vehicleType === 'Bike' ? Bike : Car;
              return (
                <div key={slot.id} className="active-vehicle-row">
                  <div className="active-vehicle-info">
                    <span className="slot-chip">{slot.id}</span>
                    <div>
                      <div className="active-plate">
                        <Icon size={14} />
                        <span>{slot.vehicle.vehicleNumber}</span>
                      </div>
                      <div className="active-owner">
                        {slot.vehicle.ownerName} · {formatDuration(slot.vehicle.entryTime)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => handleExit(slot.vehicle.vehicleNumber)}
                  >
                    Exit
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
