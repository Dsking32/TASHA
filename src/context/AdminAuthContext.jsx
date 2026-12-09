import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { adminTokenStore } from '../api/admin/client';
import { adminLogin, adminLogout, fetchCurrentStaff } from '../api/admin';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [staff, setStaff] = useState(null);
  const [status, setStatus] = useState('checking'); // checking | guest | authed

  const load = useCallback(async () => {
    try {
      const res = await fetchCurrentStaff();
      setStaff(res.data.user);
      setStatus('authed');
    } catch {
      adminTokenStore.clear();
      setStaff(null);
      setStatus('guest');
    }
  }, []);

  useEffect(() => {
    if (adminTokenStore.get()) load();
    else setStatus('guest');
  }, [load]);

  useEffect(() => {
    const onUnauthorized = () => {
      setStaff(null);
      setStatus('guest');
    };
    window.addEventListener('tasha:admin-unauthorized', onUnauthorized);
    return () => window.removeEventListener('tasha:admin-unauthorized', onUnauthorized);
  }, []);

  const login = async (payload) => {
    const res = await adminLogin(payload);
    setStaff(res.data.user);
    setStatus('authed');
    return res;
  };

  const logout = async () => {
    try {
      await adminLogout();
    } finally {
      setStaff(null);
      setStatus('guest');
    }
  };

  const can = (...roles) => !!staff && roles.includes(staff.role);

  return (
    <AdminAuthContext.Provider value={{ staff, status, login, logout, can }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  return ctx;
}

/** Roles allowed to change trips, fleet and network. */
export const MANAGERS = ['admin', 'operations'];
