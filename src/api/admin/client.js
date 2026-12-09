import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

// Staff sign in separately from passengers, with their own token, so
// signing out of one never signs you out of the other.
const TOKEN_KEY = 'tasha_admin_token';

export const adminTokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const adminClient = axios.create({
  baseURL: `${BASE_URL}/admin`,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

adminClient.interceptors.request.use((config) => {
  const token = adminTokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Same envelope as the passenger API: resolve with { data, message, success },
// reject with { status, message, errors }.
adminClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status || 0;
    const body = error.response?.data;

    if (status === 401) {
      adminTokenStore.clear();
      window.dispatchEvent(new Event('tasha:admin-unauthorized'));
    }

    return Promise.reject({
      status,
      message:
        status === 422
          ? body?.message || 'Please check the highlighted fields.'
          : body?.message || (status === 0 ? "Can't reach the server. Check your connection." : 'Something went wrong. Please try again.'),
      errors: body?.errors || {},
    });
  }
);

export default adminClient;
