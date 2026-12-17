import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import StatsGrid from './StatsGrid';
import ParkingMap from './ParkingMap';
import VehicleEntryForm from './VehicleEntryForm';
import VehicleExitPanel from './VehicleExitPanel';
import ParkingHistory from './ParkingHistory';
import ToastContainer from './ToastContainer';
import AddSlotForm from './AddSlotForm';
import AdminUsersPanel from './AdminUsersPanel';
import {
  fetchAllSlots,
  fetchParkingHistory,
  fetchParkingStatistics,
  allocateParkingSlot,
  releaseParkingSlot,
  createParkingSlot,
  updateParkingSlot,
  deleteParkingSlot,
  fetchRegisteredUsers,
  toggleUserStatus,
} from '../api/parkingApi';
import {
  findFirstFitSlot,
  normalizeVehicleNumber,
} from '../utils/parkingAlgorithm';

const DEFAULT_STATS = {
  totalSlots: 0,
  availableSlots: 0,
  occupiedSlots: 0,
  occupancyRate: 0,
  carCount: 0,
  bikeCount: 0,
  totalVehiclesLogged: 0,
  completedExits: 0,
};

export default function ParkingDashboard({ admin, activeTab, onSelectTab, onLogout }) {
  const [slots, setSlots] = useState([]);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [users, setUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [resetVersion, setResetVersion] = useState(0);

  const entrySectionRef = useRef(null);

  const pushNotification = useCallback((type, title, message) => {
    const id = `MSG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const toast = { id, type, title, message };

    setToasts((prev) => [...prev, toast]);
    setNotifications((prev) => [
      { id, type, title, message, timestamp: new Date().toISOString(), read: false },
      ...prev.slice(0, 29),
    ]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const refreshFromBackend = useCallback(async () => {
    const [latestSlots, latestHistory, latestStats, latestUsers] = await Promise.all([
      fetchAllSlots(),
      fetchParkingHistory(),
      fetchParkingStatistics(),
      fetchRegisteredUsers(),
    ]);
    setSlots(latestSlots);
    setHistory(latestHistory);
    setStats(latestStats);
    setUsers(latestUsers);
    return { latestSlots, latestHistory, latestStats, latestUsers };
  }, []);

  useEffect(() => {
    let active = true;

    refreshFromBackend()
      .then(({ latestSlots }) => {
        if (!active) return;
        const nextSlot = findFirstFitSlot(latestSlots);
        setNotifications((prev) =>
          prev.length > 0
            ? prev
            : [
                {
                  id: 'NOTIF-INIT',
                  type: 'success',
                  title: 'Connected to MySQL',
                  message: nextSlot
                    ? `${latestSlots.length} parking slots loaded. Next First-Fit slot: ${nextSlot.slot.id}.`
                    : `${latestSlots.length} parking slots loaded. All slots are currently occupied.`,
                  timestamp: new Date().toISOString(),
                  read: false,
                },
              ]
        );
      })
      .catch((err) => {
        if (!active || err.status === 401) return;
        pushNotification(
          'error',
          'Backend Unreachable',
          err.message || 'Could not connect to backend server. Please check if the API service is running.'
        );
      });

    return () => {
      active = false;
    };
  }, [refreshFromBackend, pushNotification]);

  const nextFitSlot = useMemo(() => findFirstFitSlot(slots), [slots]);

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAllocateVehicle = async (payload) => {
    try {
      const allocation = await allocateParkingSlot(payload);
      await refreshFromBackend();

      pushNotification(
        'success',
        `Slot ${allocation.slotNumber} Assigned`,
        `${allocation.vehicleNumber} (${allocation.vehicleType}) allocated via First Fit.`
      );

      return {
        ok: true,
        allocatedSlot: {
          id: allocation.slotNumber,
          vehicle: {
            vehicleNumber: allocation.vehicleNumber,
            vehicleType: allocation.vehicleType,
            ownerName: allocation.ownerName,
          },
        },
        blocksChecked: allocation.blocksChecked,
      };
    } catch (err) {
      const message = err.message || 'Could not allocate parking slot.';
      const isFull = err.status === 409 && message.toLowerCase().includes('full');
      pushNotification('error', isFull ? 'Parking Full' : 'Allocation Blocked', message);
      return { ok: false, error: message, isFull };
    }
  };

  const handleReleaseVehicle = async (vehicleNumberOrRecordId) => {
    try {
      let targetRecordId = null;

      if (typeof vehicleNumberOrRecordId === 'number') {
        targetRecordId = vehicleNumberOrRecordId;
      } else {
        const targetNumber = normalizeVehicleNumber(String(vehicleNumberOrRecordId || ''));
        if (!targetNumber) {
          const msg = 'Please enter or select a vehicle registration number to process exit.';
          pushNotification('error', 'Exit Failed', msg);
          return { ok: false, error: msg };
        }

        const matchedSlot = slots.find(
          (slot) =>
            slot.status === 'occupied' &&
            slot.vehicle?.vehicleNumber?.toUpperCase() === targetNumber
        );
        const matchedRecord = history.find(
          (rec) =>
            rec.status === 'Active' &&
            rec.vehicleNumber?.toUpperCase() === targetNumber
        );

        targetRecordId = matchedSlot?.activeRecordId || matchedRecord?.recordId || null;
        if (!targetRecordId) {
          const msg = `No active parked vehicle found with registration "${targetNumber}".`;
          pushNotification('error', 'Exit Failed', msg);
          return { ok: false, error: msg };
        }
      }

      const released = await releaseParkingSlot(targetRecordId);
      await refreshFromBackend();

      pushNotification(
        'info',
        `Slot ${released.slotId} Released`,
        `${released.vehicleNumber} (${released.ownerName}) checked out.`
      );

      return {
        ok: true,
        releasedSlotId: released.slotId,
        exitingVehicle: {
          vehicleNumber: released.vehicleNumber,
          ownerName: released.ownerName,
        },
      };
    } catch (err) {
      const message = err.message || 'Failed to release parking slot.';
      pushNotification('error', 'Exit Failed', message);
      return { ok: false, error: message };
    }
  };

  const handleAddSlot = async (payload) => {
    try {
      const created = await createParkingSlot(payload);
      await refreshFromBackend();
      pushNotification(
        'success',
        `Slot ${created.id} Added`,
        `${created.id} in ${created.zone} saved to MySQL.`
      );
      return { ok: true, slot: created };
    } catch (err) {
      const message = err.message || 'Failed to add parking slot.';
      pushNotification('error', 'Add Slot Failed', message);
      return { ok: false, error: message };
    }
  };

  const handleUpdateSlot = async (slotDbId, payload) => {
    try {
      const updated = await updateParkingSlot(slotDbId, payload);
      await refreshFromBackend();
      pushNotification(
        'success',
        `Slot ${updated.id} Updated`,
        `${updated.id} (${updated.zone}, ${updated.slotType}) updated in MySQL.`
      );
      return { ok: true, slot: updated };
    } catch (err) {
      const message = err.message || 'Failed to update parking slot.';
      pushNotification('error', 'Update Slot Failed', message);
      return { ok: false, error: message };
    }
  };

  const handleDeleteSlot = async (slotDbId, slotNumber) => {
    try {
      await deleteParkingSlot(slotDbId);
      await refreshFromBackend();
      pushNotification('info', `Slot ${slotNumber} Deleted`, `Removed ${slotNumber} from MySQL.`);
      return { ok: true };
    } catch (err) {
      const message = err.message || 'Failed to delete parking slot.';
      pushNotification('error', 'Delete Slot Failed', message);
      return { ok: false, error: message };
    }
  };

  const handleRefreshDatabase = async () => {
    try {
      await refreshFromBackend();
      setSearchQuery('');
      setResetVersion((v) => v + 1);
      pushNotification(
        'info',
        'Synced with MySQL',
        'Latest parking slots, statistics, and history loaded from database.'
      );
    } catch (err) {
      pushNotification(
        'error',
        'Refresh Failed',
        err.message || 'Could not reach Spring Boot backend.'
      );
    }
  };

  const handleFillAllSlots = async () => {
    const sampleNames = [
      'Karan Malhotra',
      'Neha Kapoor',
      'Devansh Gupta',
      'Riya Chatterjee',
      'Varun Nair',
      'Tanvi Deshpande',
      'Pranav Joshi',
      'Shreya Menon',
      'Omkar Patil',
      'Zoya Khan',
      'Harshvardhan Roy',
      'Mitali Shah',
      'Yashwant Rao',
      'Simran Gill',
    ];

    const availableCount = slots.filter((s) => s.status === 'available').length;
    if (availableCount === 0) {
      pushNotification('error', 'Parking Full', `All ${slots.length} slots are already occupied.`);
      return;
    }

    let added = 0;
    let counter = 1;
    const stamp = String(Date.now()).slice(-3);

    while (added < availableCount) {
      const plate = `MH-${stamp}-DM-${String(1000 + counter).slice(-4)}`;
      const owner = sampleNames[(counter - 1) % sampleNames.length];
      const vehicleType = counter % 3 === 0 ? 'Bike' : 'Car';
      try {
        await allocateParkingSlot({ ownerName: owner, vehicleNumber: plate, vehicleType });
        added += 1;
        counter += 1;
      } catch {
        break;
      }
    }

    await refreshFromBackend();

    if (added > 0) {
      pushNotification(
        'error',
        'Lot Now at 100% Capacity',
        `Allocated ${added} remaining slot${added === 1 ? '' : 's'} in MySQL for full-capacity testing.`
      );
    } else {
      pushNotification('error', 'Parking Full', 'No available slots left to allocate.');
    }
  };

  const handleToggleUserStatus = async (userId, enabled) => {
    try {
      const updated = await toggleUserStatus(userId, enabled);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      pushNotification(
        'info',
        enabled ? 'User Enabled' : 'User Disabled',
        `${updated.name} (${updated.email}) is now ${enabled ? 'active' : 'disabled'}.`
      );
    } catch (err) {
      pushNotification('error', 'Update Failed', err.message || 'Could not update user status.');
    }
  };

  const handleQuickNavigateEntry = () => {
    if (activeTab !== 'overview' && activeTab !== 'operations') {
      onSelectTab('operations');
    }
    setTimeout(() => {
      entrySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      const ownerInput = document.getElementById('entry-owner');
      ownerInput?.focus();
    }, 60);
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        nextFitSlot={nextFitSlot}
        stats={stats}
        onResetDemo={handleRefreshDatabase}
        onFillAllSlots={handleFillAllSlots}
        onLogout={onLogout}
        admin={admin}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="main-area">
        <TopBar
          activeTab={activeTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          notifications={notifications}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((item) => ({ ...item, read: true })))
          }
          onClearNotifications={() => setNotifications([])}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickNavigateEntry={handleQuickNavigateEntry}
          admin={admin}
          onLogout={onLogout}
        />

        <main className="content-container">
          <StatsGrid
            stats={stats}
            nextFitSlot={nextFitSlot}
            registeredUsersCount={users.length}
          />

          {activeTab === 'overview' && (
            <>
              <div className="dashboard-main-grid">
                <div className="dashboard-map-col">
                  <ParkingMap
                    slots={slots}
                    nextFitSlot={nextFitSlot}
                    searchQuery={searchQuery}
                    onReleaseSlot={handleReleaseVehicle}
                    onUpdateSlot={handleUpdateSlot}
                    onDeleteSlot={handleDeleteSlot}
                    compact
                  />
                </div>
                <div className="dashboard-ops-col" ref={entrySectionRef}>
                  <VehicleEntryForm
                    key={`overview-entry-${resetVersion}`}
                    nextFitSlot={nextFitSlot}
                    onAllocate={handleAllocateVehicle}
                  />
                  <VehicleExitPanel
                    key={`overview-exit-${resetVersion}`}
                    slots={slots}
                    onRelease={handleReleaseVehicle}
                  />
                </div>
              </div>

              <ParkingHistory
                history={history}
                searchQuery={searchQuery}
                onReleaseSlot={handleReleaseVehicle}
                limit={8}
                onViewAll={() => onSelectTab('history')}
              />
            </>
          )}

          {activeTab === 'map' && (
            <>
              <ParkingMap
                slots={slots}
                nextFitSlot={nextFitSlot}
                searchQuery={searchQuery}
                onReleaseSlot={handleReleaseVehicle}
                onUpdateSlot={handleUpdateSlot}
                onDeleteSlot={handleDeleteSlot}
              />
              <AddSlotForm onAddSlot={handleAddSlot} />
            </>
          )}

          {activeTab === 'operations' && (
            <div className="operations-two-col" ref={entrySectionRef}>
              <VehicleEntryForm
                key={`ops-entry-${resetVersion}`}
                nextFitSlot={nextFitSlot}
                onAllocate={handleAllocateVehicle}
              />
              <VehicleExitPanel
                key={`ops-exit-${resetVersion}`}
                slots={slots}
                onRelease={handleReleaseVehicle}
              />
            </div>
          )}

          {activeTab === 'history' && (
            <ParkingHistory
              history={history}
              searchQuery={searchQuery}
              onReleaseSlot={handleReleaseVehicle}
            />
          )}

          {activeTab === 'users' && (
            <AdminUsersPanel
              users={users}
              searchQuery={searchQuery}
              onToggleUserStatus={handleToggleUserStatus}
            />
          )}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
