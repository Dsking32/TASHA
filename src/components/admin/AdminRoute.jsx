import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { EmptyState } from './ui';
import { ShieldAlert } from 'lucide-react';

/** Staff only. Pass `roles` to narrow further (e.g. ['admin']). */
export default function AdminRoute({ roles }) {
  const { status, staff } = useAdminAuth();
  const location = useLocation();

  if (status === 'checking') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm font-semibold text-slate">
        <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-danfo border-t-transparent" />
        Checking your session…
      </div>
    );
  }

  if (status === 'guest') {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(staff.role)) {
    return (
      <div className="mx-auto max-w-6xl px-3 py-10 sm:px-6">
        <EmptyState
          icon={ShieldAlert}
          title="Admins only"
          note="Your role can't open this page. Ask an admin if you need access."
        />
      </div>
    );
  }

  return <Outlet />;
}
