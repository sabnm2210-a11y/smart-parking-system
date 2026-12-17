function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_URL || '/api').trim();
  if (raw === '/api') return raw;
  const withoutTrailingSlash = raw.replace(/\/+$/, '');
  return withoutTrailingSlash.endsWith('/api')
    ? withoutTrailingSlash
    : `${withoutTrailingSlash}/api`;
}

const API_BASE_URL = resolveApiBaseUrl();
const TOKEN_STORAGE_KEY = 'parksmart_auth_token';

export const AUTH_UNAUTHORIZED_EVENT = 'parksmart:unauthorized';

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export function clearAuthToken() {
  setAuthToken(null);
}

async function requestJson(path, options = {}) {
  const { skipUnauthorizedEvent = false, ...fetchOptions } = options;
  const token = getAuthToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(fetchOptions.headers || {}),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    ...fetchOptions,
    headers,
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
    if (response.status === 401 && !skipUnauthorizedEvent) {
      clearAuthToken();
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
    }
    const errorMessage =
      data?.message || data?.error || `Request failed with status ${response.status}`;
    const error = new Error(errorMessage);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export async function registerUser({ name, email, phone, vehicleNumber, password }) {
  const data = await requestJson('/auth/register', {
    method: 'POST',
    skipUnauthorizedEvent: true,
    body: JSON.stringify({
      name,
      email,
      phone,
      vehicleNumber,
      password,
    }),
  });
  if (data?.token) {
    setAuthToken(data.token);
  }
  return data;
}

export async function loginAccount({ identifier, password, portal }) {
  const data = await requestJson('/auth/login', {
    method: 'POST',
    skipUnauthorizedEvent: true,
    body: JSON.stringify({
      identifier,
      password,
      portal: portal || undefined,
    }),
  });
  if (data?.token) {
    setAuthToken(data.token);
  }
  return data;
}

export async function requestPasswordReset({ email }) {
  return requestJson('/auth/forgot-password', {
    method: 'POST',
    skipUnauthorizedEvent: true,
    body: JSON.stringify({ email }),
  });
}

export async function resetUserPassword({ email, resetCode, newPassword }) {
  return requestJson('/auth/reset-password', {
    method: 'POST',
    skipUnauthorizedEvent: true,
    body: JSON.stringify({ email, resetCode, newPassword }),
  });
}

export const loginAdmin = loginAccount;

export async function fetchCurrentAccount() {
  return requestJson('/auth/me', {
    skipUnauthorizedEvent: true,
  });
}

export const fetchCurrentAdmin = fetchCurrentAccount;

export async function updateUserProfile({
  name,
  phone,
  vehicleNumber,
  currentPassword,
  newPassword,
}) {
  return requestJson('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify({
      name,
      phone,
      vehicleNumber,
      currentPassword: currentPassword || undefined,
      newPassword: newPassword || undefined,
    }),
  });
}

export async function logoutAccount() {
  try {
    return await requestJson('/auth/logout', {
      method: 'POST',
      skipUnauthorizedEvent: true,
    });
  } finally {
    clearAuthToken();
  }
}

export const logoutAdmin = logoutAccount;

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
    userId: record.userId || null,
    userEmail: record.userEmail || null,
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

export async function updateParkingSlot(slotId, { slotNumber, zone, slotType }) {
  const data = await requestJson(`/parking-slots/${slotId}`, {
    method: 'PUT',
    body: JSON.stringify({
      slotNumber,
      zone: zone || undefined,
      slotType: slotType || 'ANY',
    }),
  });
  return mapSlotFromApi(data);
}

export async function deleteParkingSlot(slotId) {
  return requestJson(`/parking-slots/${slotId}`, {
    method: 'DELETE',
  });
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

export async function fetchMyBookings() {
  const data = await requestJson('/user/bookings');
  return Array.isArray(data) ? data.map(mapRecordFromApi) : [];
}

export async function bookUserSlot({ slotId, vehicleNumber, vehicleType, ownerName }) {
  return requestJson('/user/bookings', {
    method: 'POST',
    body: JSON.stringify({
      slotId: slotId || null,
      vehicleNumber,
      vehicleType: vehicleType.toUpperCase(),
      ownerName: ownerName || undefined,
    }),
  });
}

export async function cancelMyBooking(recordId) {
  const data = await requestJson(`/user/bookings/${recordId}/cancel`, {
    method: 'POST',
  });
  return mapRecordFromApi(data);
}

export async function fetchRegisteredUsers() {
  const data = await requestJson('/admin/users');
  return Array.isArray(data) ? data : [];
}

export async function toggleUserStatus(userId, enabled) {
  return requestJson(`/admin/users/${userId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ enabled }),
  });
}
