import React from 'react';
import {
  LayoutGrid,
  CheckCircle2,
  CarFront,
  Users,
  PieChart,
} from 'lucide-react';

export default function StatsGrid({ stats, nextFitSlot, registeredUsersCount = null }) {
  const occupancyBarClass =
    stats.occupancyRate >= 90
      ? 'progress-fill--danger'
      : stats.occupancyRate >= 70
      ? 'progress-fill--warning'
      : 'progress-fill--emerald';

  const cards = [
    {
      label: 'Total Parking Slots',
      value: stats.totalSlots,
      hint: 'Zones A, B & C bays',
      icon: LayoutGrid,
      tone: 'navy',
    },
    {
      label: 'Available Slots',
      value: stats.availableSlots,
      hint: nextFitSlot
        ? `Next First-Fit: ${nextFitSlot.slot.id}`
        : 'All slots occupied',
      icon: CheckCircle2,
      tone: 'emerald',
    },
    {
      label: 'Occupied Slots',
      value: stats.occupiedSlots,
      hint: `${stats.carCount} Cars · ${stats.bikeCount} Bikes`,
      icon: CarFront,
      tone: 'rose',
    },
    {
      label: 'Total Bookings',
      value: stats.totalVehiclesLogged,
      hint: `${stats.occupiedSlots} Active · ${stats.completedExits} Exited`,
      icon: Users,
      tone: 'indigo',
    },
  ];

  if (typeof registeredUsersCount === 'number') {
    cards.push({
      label: 'Registered Users',
      value: registeredUsersCount,
      hint: 'Public driver accounts',
      icon: Users,
      tone: 'emerald',
    });
  }

  return (
    <section className="stats-grid" aria-label="Dashboard statistics">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article key={card.label} className="stat-card">
            <div className="stat-card-top">
              <span className="stat-label">{card.label}</span>
              <span className={`stat-icon stat-icon--${card.tone}`}>
                <Icon size={18} />
              </span>
            </div>
            <div className="stat-value">{card.value}</div>
            <div className="stat-hint">{card.hint}</div>
          </article>
        );
      })}

      <article className="stat-card stat-card--occupancy">
        <div className="stat-card-top">
          <span className="stat-label">Occupancy Rate</span>
          <span className="stat-icon stat-icon--emerald">
            <PieChart size={18} />
          </span>
        </div>
        <div className="stat-value">{stats.occupancyRate}%</div>
        <div className="progress-track" aria-label={`Occupancy ${stats.occupancyRate}%`}>
          <div
            className={`progress-fill ${occupancyBarClass}`}
            style={{ width: `${stats.occupancyRate}%` }}
          />
        </div>
        <div className="stat-hint">
          {stats.occupiedSlots} of {stats.totalSlots} bays in use
        </div>
      </article>
    </section>
  );
}
