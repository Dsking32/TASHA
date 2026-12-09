import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, LogOut, Menu, X } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';

const LINKS = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/trips', label: 'Trips' },
  { to: '/admin/fleet', label: 'Fleet' },
  { to: '/admin/network', label: 'Network' },
  { to: '/admin/staff', label: 'Staff', roles: ['admin'] },
  { to: '/admin/activity', label: 'Activity', roles: ['admin'] },
];

/**
 * Same floating pill as the passenger site (always solid white here), with
 * the admin sections in it. Pink dot marks the active section; on phones the
 * pink round button opens the menu card.
 */
function AdminNav() {
  const { staff, logout, can } = useAdminAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  const links = LINKS.filter((l) => !l.roles || can(...l.roles));

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      navigate('/admin/login', { replace: true });
    }
  };

  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6 sm:pt-4 print:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-full bg-white/95 py-2 pl-5 pr-2 shadow-[0_10px_30px_-12px_rgba(10,31,60,0.35)] ring-1 ring-asphalt/8 backdrop-blur-md sm:pl-6">
        <Link to="/admin" aria-label="TASHA admin home" className="flex shrink-0 items-center gap-2.5">
          <img src="/logo-wordmark.svg" alt="TASHA Nigeria Limited" className="h-7 w-auto sm:h-8" />
          <span className="rounded-full bg-asphalt px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">Admin</span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Admin">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `relative px-1 py-2 text-[15px] font-semibold transition-colors duration-200 ${isActive ? 'text-asphalt' : 'text-slate hover:text-asphalt'}`
              }
            >
              {({ isActive }) => (
                <>
                  {l.label}
                  <span
                    aria-hidden="true"
                    className={`absolute -bottom-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-rose transition-[opacity,transform] duration-300 ease-(--ease-out) ${
                      isActive ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                    }`}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-1 lg:flex">
          <span className="px-3 text-sm font-semibold text-asphalt">
            {staff?.first_name}
            <span className="ml-1.5 text-xs font-bold text-slate">{staff?.role_label}</span>
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-slate transition-colors hover:bg-asphalt/5 disabled:opacity-60"
          >
            {loggingOut ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <LogOut size="1.1em" aria-hidden="true" />
            )}
            Log out
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-rose text-white transition-transform duration-200 active:scale-95 lg:hidden"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="admin-menu"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="admin-menu"
          aria-label="Admin"
          className="mx-auto mt-2 max-w-6xl animate-[fade-up_0.3s_var(--ease-out)_both] rounded-3xl bg-white p-3 shadow-[0_20px_40px_-16px_rgba(10,31,60,0.4)] ring-1 ring-asphalt/8 lg:hidden"
        >
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-semibold ${
                  isActive ? 'bg-rose-soft text-rose' : 'text-asphalt hover:bg-paper-dim'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-asphalt/8 px-2 pt-3">
            <span className="text-sm font-semibold text-asphalt">
              {staff?.first_name} <span className="text-xs font-bold text-slate">{staff?.role_label}</span>
            </span>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-asphalt/15 px-4 py-2.5 text-sm font-semibold text-asphalt disabled:opacity-60"
            >
              <LogOut size={16} aria-hidden="true" /> Log out
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}

export default function AdminLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-paper-dim">
      <AdminNav />
      <main className="flex-1 px-3 pb-16 pt-6 sm:px-6 sm:pt-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
      <footer className="px-6 pb-8 text-center text-xs text-slate print:hidden">
        <a href="/" className="inline-flex items-center gap-1 font-semibold hover:text-asphalt">
          Open the booking site <ArrowUpRight size={13} aria-hidden="true" />
        </a>
      </footer>
    </div>
  );
}
