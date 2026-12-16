function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_URL || '/api').trim();
  if (raw === '/api') return raw;
  const withoutTrailingSlash = raw.replace(/\/+$/, '');
  return withoutTrailingSlash.endsWith('/api')
    ? withoutTrailingSlash
    : `${withoutTrailingSlash}/api`;
}

const API_BASE_URL = resolveApiBaseUrl();

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || data?.error || `Request failed with status ${response.status}`;
    const error = new Error(errorMessage);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function mapSlotFromApi(slot) {
  return {
    id: slot.slotNumber,
    dbId: slot.id,
    zone: slot.zone,
    blockOrder: slot.blockOrder,
    slotType: slot.slotType,
    status: slot.availabilityStatus === 'OCCUPIED' ? 'occupied' : 'available',
    activeRecordId: slot.activeRecordId,
    vehicle: slot.vehicle
      ? {
          vehicleId: slot.vehicle.vehicleId,
          vehicleNumber: slot.vehicle.vehicleNumber,
          vehicleType: slot.vehicle.vehicleType,
          ownerName: slot.vehicle.ownerName || 'Guest Driver',
          entryTime: slot.vehicle.entryTime,
        }
      : null,
  };
}

export function mapRecordFromApi(record) {
  return {
    id: record.recordId,
    recordId: record.recordId,
    slotDbId: record.slotId,
    slotId: record.slotNumber,
    zone: record.zone,
    vehicleId: record.vehicleId,
    vehicleNumber: record.vehicleNumber,
    vehicleType: record.vehicleType,
    ownerName: record.ownerName || 'Guest Driver',
    entryTime: record.entryTime,
    exitTime: record.exitTime,
    status: record.parkingStatus,
  };
}

export async function fetchAllSlots() {
  const data = await requestJson('/parking-slots');
  return Array.isArray(data) ? data.map(mapSlotFromApi) : [];
}

export async function fetchAvailableSlots() {
  const data = await requestJson('/parking-slots/available');
  return Array.isArray(data) ? data.map(mapSlotFromApi) : [];
}

export async function createParkingSlot({ slotNumber, zone, slotType }) {
  const data = await requestJson('/parking-slots', {
    method: 'POST',
    body: JSON.stringify({
      slotNumber,
      zone: zone || undefined,
      slotType: slotType || 'ANY',
    }),
  });
  return mapSlotFromApi(data);
}

export async function allocateParkingSlot({ ownerName, vehicleNumber, vehicleType }) {
  return requestJson('/parking/allocate', {
    method: 'POST',
    body: JSON.stringify({
      ownerName,
      vehicleNumber,
      vehicleType: vehicleType.toUpperCase(),
    }),
  });
}

export async function releaseParkingSlot(recordId) {
  const data = await requestJson(`/parking/release/${recordId}`, {
    method: 'POST',
  });
  return mapRecordFromApi(data);
}

export async function fetchParkingHistory() {
  const data = await requestJson('/parking/history');
  return Array.isArray(data) ? data.map(mapRecordFromApi) : [];
}

export async function fetchParkingStatistics() {
  return requestJson('/parking/statistics');
}
