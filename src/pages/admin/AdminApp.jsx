import { Route, Routes } from 'react-router-dom';
import { AdminAuthProvider } from '../../context/AdminAuthContext';
import usePageMeta from '../../hooks/usePageMeta';
import AdminLayout from '../../components/admin/AdminLayout';
import AdminRoute from '../../components/admin/AdminRoute';
import Placeholder from '../Placeholder';
import AdminLogin from './AdminLogin';
import AdminOverview from './AdminOverview';
import AdminNetwork from './AdminNetwork';
import AdminFleet from './AdminFleet';
import AdminTrips from './AdminTrips';
import AdminTripDetail from './AdminTripDetail';
import AdminStaff from './AdminStaff';
import AdminActivity from './AdminActivity';

/**
 * Everything under /admin. Loaded as its own bundle (see App.jsx), so
 * passengers on phones never download the admin screens.
 */
export default function AdminApp() {
  usePageMeta({ title: 'TASHA Admin', noindex: true });
  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="login" element={<AdminLogin />} />
        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="network" element={<AdminNetwork />} />
            <Route path="fleet" element={<AdminFleet />} />
            <Route path="trips" element={<AdminTrips />} />
            <Route path="trips/:id" element={<AdminTripDetail />} />
            <Route element={<AdminRoute roles={['admin']} />}>
              <Route path="staff" element={<AdminStaff />} />
              <Route path="activity" element={<AdminActivity />} />
            </Route>
            <Route path="*" element={<Placeholder title="Page not found" note="That admin page doesn't exist." />} />
          </Route>
        </Route>
      </Routes>
    </AdminAuthProvider>
  );
}
