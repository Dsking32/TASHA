import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarPlus, CircleDashed, FileClock, Wallet } from 'lucide-react';
import { fetchDashboard } from '../../api/admin';
import { MANAGERS, useAdminAuth } from '../../context/AdminAuthContext';
import LiquidGlass from '../../components/ui/LiquidGlass';
import Scribble from '../../components/ui/Scribble';
import Button from '../../components/ui/Button';
import { EmptyState, ErrorState, LoadBar, Panel, SkeletonRows, StatusPill, Table, td } from '../../components/admin/ui';
import { img, PHOTOS } from '../../constants/images';
import { longDate, naira, todayIso } from '../../utils/adminFormat';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function AttentionCard({ icon: Icon, count, label, note, to }) {
  const quiet = count === 0;
  const Wrapper = to ? Link : 'div';
  return (
    <Wrapper
      {...(to ? { to } : {})}
      className={`group flex items-center gap-4 rounded-3xl bg-white p-5 ring-1 ring-asphalt/8 ${
        to ? 'transition-[transform,box-shadow] duration-200 ease-(--ease-out) hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-28px_rgba(10,31,60,0.45)]' : ''
      }`}
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${quiet ? 'bg-paper-dim text-slate' : 'bg-rose-soft text-rose'}`}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-2xl font-bold text-asphalt">{count}</span>
        <span className="block text-sm font-semibold text-asphalt">{label}</span>
        <span className="block text-xs text-slate">{note}</span>
      </span>
      {to && <ArrowRight size={18} className="text-slate transition-transform duration-300 ease-(--ease-out) group-hover:translate-x-0.5" aria-hidden="true" />}
    </Wrapper>
  );
}

export default function AdminOverview() {
  const { staff, can } = useAdminAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    fetchDashboard()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  const stats = data && [
    { label: 'Trips today', value: data.today.trips },
    { label: 'Passengers booked', value: `${data.today.passengers}`, sub: `of ${data.today.seats} seats` },
    { label: 'Bookings today', value: data.today.bookings },
    { label: 'Paid today', value: naira(data.today.revenue) },
  ];

  return (
    <div className="space-y-8">
      {/* Photo banner with today's numbers on glass */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-asphalt text-white">
        <img src={img(PHOTOS.hiace, 1600, 700)} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_60%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-asphalt via-asphalt/85 to-asphalt/30" aria-hidden="true" />
        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-sky">{longDate(todayIso())}</p>
            <h1 className="mt-2 font-display text-4xl font-bold leading-tight sm:text-5xl">
              {greeting()}, {staff?.first_name}. Here's <Scribble delay={400}>today</Scribble>.
            </h1>
            {can(...MANAGERS) && (
              <div className="mt-6 flex flex-wrap gap-2">
                <Link to="/admin/trips?new=1">
                  <Button>
                    <CalendarPlus size={16} aria-hidden="true" /> Schedule trips
                  </Button>
                </Link>
                <Link to="/admin/trips">
                  <Button variant="ghost-dark">See all trips</Button>
                </Link>
              </div>
            )}
          </div>

          <LiquidGlass radius={24} tint="rgba(10,31,60,0.35)" className="p-5 sm:p-6">
            {stats ? (
              <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
                {stats.map((s) => (
                  <div key={s.label}>
                    <dt className="text-xs font-bold uppercase tracking-wider text-white/70">{s.label}</dt>
                    <dd className="mt-1 font-display text-3xl font-bold">
                      {s.value}
                      {s.sub && <span className="ml-1.5 text-sm font-semibold text-white/70">{s.sub}</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : error ? (
              <p className="text-sm font-semibold text-white/80">Today's numbers aren't available.</p>
            ) : (
              <div className="grid grid-cols-2 gap-5">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-white/15" />
                ))}
              </div>
            )}
          </LiquidGlass>
        </div>
      </section>

      {error && <ErrorState message={error} onRetry={load} />}

      {data && (
        <section aria-labelledby="attention" className="space-y-3">
          <h2 id="attention" className="font-display text-xl font-bold text-asphalt">Needs attention</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <AttentionCard icon={FileClock} count={data.attention.draft_trips} label="Draft trips" note="Not on sale yet" to="/admin/trips?status=draft" />
            <AttentionCard icon={CircleDashed} count={data.attention.empty_trips} label="Trips with no bookings" note="On sale, next 7 days" to="/admin/trips?status=published&unbooked=1" />
            <AttentionCard icon={Wallet} count={data.attention.awaiting_payment} label="Awaiting payment" note="Lapse at the booking deadline" />
          </div>
        </section>
      )}

      <Panel
        title="Today's departures"
        padded={false}
        actions={
          data && (
            <span className="text-sm text-slate">
              Last 7 days: <strong className="text-asphalt">{naira(data.week.revenue)}</strong> from {data.week.bookings} bookings
            </span>
          )
        }
      >
        {!data && !error && (
          <div className="p-5 sm:p-6">
            <SkeletonRows rows={3} />
          </div>
        )}
        {data && data.departures.length === 0 && (
          <div className="p-5 sm:p-6">
            <EmptyState icon={CalendarPlus} title="No trips leave today" note="Trips you schedule for today will show here with how full they are." />
          </div>
        )}
        {data && data.departures.length > 0 && (
          <Table head={['Time', 'Route', 'Vehicle', 'Booked', 'Status', '']}>
            {data.departures.map((t) => (
              <tr key={t.id} className="transition-colors hover:bg-paper-dim/60">
                <td className={`${td} font-display text-base font-bold text-asphalt`}>{t.departure_time}</td>
                <td className={td}>
                  <span className="block font-semibold text-asphalt">{t.route.from} → {t.route.to}</span>
                  <span className="block text-xs text-slate">{t.route.boarding_terminal || 'No terminal set'}</span>
                </td>
                <td className={td}>
                  <span className="block font-semibold text-asphalt">{t.vehicle.registration_number}</span>
                  <span className="block text-xs text-slate">{t.vehicle.model}</span>
                </td>
                <td className={td}><LoadBar booked={t.booked_seats} total={t.maximum_passengers} /></td>
                <td className={td}><StatusPill status={t.status} /></td>
                <td className={`${td} text-right`}>
                  <Link to={`/admin/trips/${t.id}`} className="text-sm font-bold text-danfo hover:text-danfo-dark">
                    Manifest
                  </Link>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  );
}
