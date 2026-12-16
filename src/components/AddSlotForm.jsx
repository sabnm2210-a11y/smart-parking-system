import React, { useState } from 'react';
import { PlusSquare, MapPin, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function AddSlotForm({ onAddSlot }) {
  const [slotNumber, setSlotNumber] = useState('');
  const [zone, setZone] = useState('Zone D');
  const [slotType, setSlotType] = useState('ANY');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFeedback(null);

    const result = await onAddSlot({
      slotNumber,
      zone,
      slotType,
    });

    setSubmitting(false);

    if (result.ok) {
      setFeedback({
        type: 'success',
        text: `Parking slot ${result.slot.id} (${result.slot.zone}) saved to MySQL.`,
      });
      setSlotNumber('');
    } else {
      setFeedback({
        type: 'error',
        text: result.error,
      });
    }
  };

  return (
    <section className="card operation-card" style={{ marginTop: '20px' }}>
      <div className="card-header">
        <div>
          <h2 className="card-title">Add New Parking Slot</h2>
          <p className="card-subtitle">Create a new bay directly in the MySQL database</p>
        </div>
        <span className="pill-tag pill-tag--navy">Database Slot</span>
      </div>

      <form className="stack-form" onSubmit={handleSubmit}>
        <div className="operations-two-col">
          <div className="form-field">
            <label htmlFor="new-slot-number">Slot Number</label>
            <div className="input-with-icon">
              <PlusSquare size={16} className="input-icon" />
              <input
                id="new-slot-number"
                type="text"
                value={slotNumber}
                onChange={(e) => setSlotNumber(e.target.value.toUpperCase())}
                placeholder="e.g. D-01"
                className="input-uppercase"
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="new-slot-zone">Zone</label>
            <div className="input-with-icon">
              <MapPin size={16} className="input-icon" />
              <input
                id="new-slot-zone"
                type="text"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                placeholder="e.g. Zone D"
                required
              />
            </div>
          </div>
        </div>

        <div className="form-field">
          <label>Suitable Vehicle Type</label>
          <div className="type-toggle-grid">
            {['ANY', 'CAR', 'BIKE'].map((type) => (
              <button
                key={type}
                type="button"
                className={`type-option ${slotType === type ? 'type-option--active' : ''}`}
                onClick={() => setSlotType(type)}
              >
                <span>{type === 'ANY' ? 'Any (Car & Bike)' : type}</span>
              </button>
            ))}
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
          <span>{submitting ? 'Saving Slot...' : 'Add Parking Slot'}</span>
        </button>
      </form>
    </section>
  );
}
