import adminClient, { adminTokenStore } from './client';

// Auth
export const adminLogin = async (payload) => {
  const res = await adminClient.post('/login', payload);
  adminTokenStore.set(res.data.access_token);
  return res;
};
export const adminLogout = () => adminClient.post('/logout').finally(() => adminTokenStore.clear());
export const fetchCurrentStaff = () => adminClient.get('/me');

// Overview
export const fetchDashboard = () => adminClient.get('/dashboard');

// Network
export const fetchLocations = () => adminClient.get('/locations');
export const createLocation = (data) => adminClient.post('/locations', data);
export const updateLocation = (id, data) => adminClient.patch(`/locations/${id}`, data);

export const fetchTerminals = (params) => adminClient.get('/terminals', { params });
export const createTerminal = (data) => adminClient.post('/terminals', data);
export const updateTerminal = (id, data) => adminClient.patch(`/terminals/${id}`, data);

export const fetchRoutes = (params) => adminClient.get('/routes', { params });
export const createRoute = (data) => adminClient.post('/routes', data);
export const updateRoute = (id, data) => adminClient.patch(`/routes/${id}`, data);

export const fetchFares = (params) => adminClient.get('/fares', { params });
export const createFare = (data) => adminClient.post('/fares', data);
export const updateFare = (id, data) => adminClient.patch(`/fares/${id}`, data);

// Fleet
export const fetchVehicles = (params) => adminClient.get('/vehicles', { params });
export const createVehicle = (data) => adminClient.post('/vehicles', data);
export const updateVehicle = (id, data) => adminClient.patch(`/vehicles/${id}`, data);

// Trips
export const fetchSchedules = (params) => adminClient.get('/schedules', { params });
export const fetchSchedule = (id) => adminClient.get(`/schedules/${id}`);
export const createSchedules = (data) => adminClient.post('/schedules', data);
export const updateSchedule = (id, data) => adminClient.patch(`/schedules/${id}`, data);
export const setScheduleStatus = (id, data) => adminClient.patch(`/schedules/${id}/status`, data);

// Staff and activity (admins only)
export const fetchStaff = (params) => adminClient.get('/staff', { params });
export const createStaff = (data) => adminClient.post('/staff', data);
export const updateStaff = (id, data) => adminClient.patch(`/staff/${id}`, data);
export const fetchActivity = (params) => adminClient.get('/activity', { params });
