/**
 * First Fit Memory Allocation Algorithm adapted for Smart Parking Slot Allocation.
 *
 * Scans contiguous parking blocks from index 0 to N - 1 and allocates the
 * very first slot whose status is "available".
 */

export function normalizeVehicleNumber(raw) {
  return raw.trim().toUpperCase().replace(/\s+/g, '-');
}

export function findFirstFitSlot(slots) {
  const index = slots.findIndex((slot) => slot.status === 'available');
  return index === -1 ? null : { slot: slots[index], index, blocksChecked: index + 1 };
}

export function allocateFirstFit(slots, history, { ownerName, vehicleNumber, vehicleType }) {
  const cleanOwner = ownerName.trim();
  const cleanNumber = normalizeVehicleNumber(vehicleNumber);

  if (!cleanOwner) {
    return {
      ok: false,
      error: 'Please enter the vehicle owner name.',
    };
  }

  if (!cleanNumber || cleanNumber.length < 4) {
    return {
      ok: false,
      error: 'Please enter a valid vehicle registration number (at least 4 characters).',
    };
  }

  const duplicate = slots.find(
    (slot) =>
      slot.status === 'occupied' &&
      slot.vehicle?.vehicleNumber.toUpperCase() === cleanNumber
  );

  if (duplicate) {
    return {
      ok: false,
      error: `Vehicle ${cleanNumber} is already parked in slot ${duplicate.id}.`,
    };
  }

  // First Fit scan: find the lowest-index available slot
  const match = findFirstFitSlot(slots);
  if (!match) {
    return {
      ok: false,
      error: 'Parking Full: All 24 parking slots are currently occupied. No slot available.',
      isFull: true,
    };
  }

  const entryTime = new Date().toISOString();
  const newVehicle = {
    ownerName: cleanOwner,
    vehicleNumber: cleanNumber,
    vehicleType,
    entryTime,
  };

  const updatedSlots = slots.map((slot, idx) =>
    idx === match.index
      ? {
          ...slot,
          status: 'occupied',
          vehicle: newVehicle,
        }
      : slot
  );

  const newRecord = {
    id: `REC-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    vehicleNumber: cleanNumber,
    ownerName: cleanOwner,
    vehicleType,
    slotId: match.slot.id,
    entryTime,
    exitTime: null,
    status: 'Active',
  };

  return {
    ok: true,
    allocatedSlot: updatedSlots[match.index],
    blocksChecked: match.blocksChecked,
    slots: updatedSlots,
    history: [newRecord, ...history],
  };
}

export function releaseVehicleSlot(slots, history, queryNumber) {
  const targetNumber = normalizeVehicleNumber(queryNumber);

  if (!targetNumber) {
    return {
      ok: false,
      error: 'Please enter or select a vehicle registration number to process exit.',
    };
  }

  const slotIndex = slots.findIndex(
    (slot) =>
      slot.status === 'occupied' &&
      slot.vehicle?.vehicleNumber.toUpperCase() === targetNumber
  );

  if (slotIndex === -1) {
    return {
      ok: false,
      error: `No active parked vehicle found with registration "${targetNumber}".`,
    };
  }

  const exitingSlot = slots[slotIndex];
  const exitingVehicle = exitingSlot.vehicle;
  const exitTime = new Date().toISOString();

  const updatedSlots = slots.map((slot, idx) =>
    idx === slotIndex
      ? {
          ...slot,
          status: 'available',
          vehicle: null,
        }
      : slot
  );

  let updatedExistingRecord = false;
  const updatedHistory = history.map((record) => {
    if (
      !updatedExistingRecord &&
      record.status === 'Active' &&
      record.vehicleNumber.toUpperCase() === targetNumber
    ) {
      updatedExistingRecord = true;
      return {
        ...record,
        exitTime,
        status: 'Completed',
      };
    }
    return record;
  });

  if (!updatedExistingRecord) {
    updatedHistory.unshift({
      id: `REC-${Date.now()}`,
      vehicleNumber: exitingVehicle.vehicleNumber,
      ownerName: exitingVehicle.ownerName,
      vehicleType: exitingVehicle.vehicleType,
      slotId: exitingSlot.id,
      entryTime: exitingVehicle.entryTime,
      exitTime,
      status: 'Completed',
    });
  }

  return {
    ok: true,
    releasedSlotId: exitingSlot.id,
    exitingVehicle,
    exitTime,
    slots: updatedSlots,
    history: updatedHistory,
  };
}

export function computeDashboardStats(slots, history) {
  const totalSlots = slots.length;
  const occupiedSlots = slots.filter((slot) => slot.status === 'occupied').length;
  const availableSlots = totalSlots - occupiedSlots;
  const occupancyRate = totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0;

  const carCount = slots.filter(
    (slot) => slot.status === 'occupied' && slot.vehicle?.vehicleType === 'Car'
  ).length;
  const bikeCount = slots.filter(
    (slot) => slot.status === 'occupied' && slot.vehicle?.vehicleType === 'Bike'
  ).length;

  const totalVehiclesLogged = history.length;
  const completedExits = history.filter((item) => item.status === 'Completed').length;

  return {
    totalSlots,
    availableSlots,
    occupiedSlots,
    occupancyRate,
    carCount,
    bikeCount,
    totalVehiclesLogged,
    completedExits,
  };
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDuration(entryIso, exitIso = null) {
  if (!entryIso) return '—';
  const start = new Date(entryIso).getTime();
  const end = exitIso ? new Date(exitIso).getTime() : Date.now();
  const diffMins = Math.max(1, Math.round((end - start) / 60000));
  if (diffMins < 60) return `${diffMins}m`;
  const hrs = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}
