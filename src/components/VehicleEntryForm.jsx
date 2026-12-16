import React, { useState } from 'react';
import {
  User,
  CreditCard,
  Car,
  Bike,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';

export default function VehicleEntryForm({ nextFitSlot, onAllocate }) {
  const [ownerName, setOwnerName] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleType, setVehicleType] = useState('Car');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const isLotFull = !nextFitSlot;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    const result = await onAllocate({
      ownerName,
      vehicleNumber,
      vehicleType,
    });

    setSubmitting(false);

    if (result.ok) {
      setFeedback({
        type: 'success',
        text: `Slot ${result.allocatedSlot.id} allocated via First Fit (scanned ${result.blocksChecked} block${
          result.blocksChecked === 1 ? '' : 's'
        }).`,
      });
      setOwnerName('');
      setVehicleNumber('');
    } else {
      setFeedback({
        type: 'error',
        text: result.error,
      });
    }
  };

  return (
    <section className="card operation-card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Vehicle Entry</h2>
          <p className="card-subtitle">
            Automatic First-Fit slot assignment on arrival
          </p>
        </div>
        <span className="pill-tag pill-tag--emerald">First-Fit Auto</span>
      </div>

      <div
        className={`first-fit-banner ${
          isLotFull ? 'first-fit-banner--full' : 'first-fit-banner--ready'
        }`}
      >
        {isLotFull ? (
          <>
            <AlertTriangle size={16} />
            <span>All 24 slots are occupied. Release a vehicle before new entry.</span>
          </>
        ) : (
          <>
            <Sparkles size={16} />
            <span>
              Next First-Fit slot: <strong>{nextFitSlot.slot.id}</strong> (
              {nextFitSlot.slot.zone}, Block #{nextFitSlot.slot.blockOrder})
            </span>
          </>
        )}
      </div>

      <form className="stack-form" onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="entry-owner">Owner Name</label>
          <div className="input-with-icon">
            <User size={16} className="input-icon" />
            <input
              id="entry-owner"
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="e.g. Aditya Kulkarni"
              required
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="entry-plate">Vehicle Registration Number</label>
          <div className="input-with-icon">
            <CreditCard size={16} className="input-icon" />
            <input
              id="entry-plate"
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

        <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
          <span>{submitting ? 'Allocating...' : 'Allocate First-Fit Slot'}</span>
          <ArrowRight size={16} />
        </button>
      </form>
    </section>
  );
}
