import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarPlus, CalendarX2, ChevronRight, X } from 'lucide-react';
import { createSchedules, fetchFares, fetchRoutes, fetchSchedules, fetchVehicles } from '../../api/admin';
import { MANAGERS, useAdminAuth } from '../../context/AdminAuthContext';
import useAdminQuery from '../../hooks/useAdminQuery';
import useForm from '../../components/admin/useForm';
import Button from '../../components/ui/Button';
import {
  AdminPageHeader,
  EmptyState,
  ErrorState,
  Input,
  LoadBar,
  Modal,
  Notice,
  Segmented,
  Select,
  SkeletonRows,
  StatusPill,
  TextArea,
} from '../../components/admin/ui';
import { addDaysIso, duration, longDate, naira, todayIso } from '../../utils/adminFormat';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'published', label: 'On sale' },
  { value: 'draft', label: 'Draft' },
  { value: 'closed', label: 'Sales stopped' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const RANGES = [
  { value: '1', label: 'Today' },
  { value: '7', label: 'Next 7 days' },
  { value: '30', label: 'Next 30 days' },
  { value: 'all', label: 'All upcoming' },
];

// Monday first, as people plan the week. Values match JS getDay() and the API.
const DAYS = [
  [1, 'Mon'],
  [2, 'Tue'],
  [3, 'Wed'],
  [4, 'Thu'],
  [5, 'Fri'],
  [6, 'Sat'],
  [0, 'Sun'],
];

const CUTOFFS = [
  [60, '1 hour before'],
  [120, '2 hours before'],
  [180, '3 hours before'],
  [360, '6 hours before'],
  [720, '12 hours before'],
];

/** Departures the form will create, worked out the same way as the API. */
function plannedDepartures({ start_date, end_date, departure_time, repeat, days }) {
  if (!start_date || !departure_time) return [];
  const last = repeat && end_date ? end_date : start_date;
  const out = [];
  for (let d = start_date; d <= last && out.length <= 200; d = addDaysIso(d, 1)) {
    const at = new Date(`${d}T${departure_time}`);
    if (repeat && !days.includes(at.getDay())) continue;
    if (at > new Date()) out.push(d);
  }
  return out;
}

function ScheduleForm({ open, onClose, onSaved }) {
  const routes = useAdminQuery(() => fetchRoutes({ status: 'active' }), [], (d) => d.routes);
  const vehicles = useAdminQuery(() => fetchVehicles({ status: 'approved' }), [], (d) => d.vehicles);
  const fares = useAdminQuery(() => fetchFares({ status: 'active' }), [], (d) => d.fares);

  const blank = {
    route_id: '',
    vehicle_id: '',
    departure_time: '07:00',
    duration_mins: '',
    start_date: addDaysIso(todayIso(), 1),
    end_date: addDaysIso(todayIso(), 14),
    repeat: false,
    days: [1, 2, 3, 4, 5, 6, 0],
    booking_types: ['individual'],
    booking_cutoff_mins: 120,
    publish: true,
    notes: '',
  };
  const form = useForm(blank);
  const { values } = form;
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) form.reset(blank);
  }

  const route = routes.data?.find((r) => String(r.id) === String(values.route_id));
  const vehicle = vehicles.data?.find((v) => String(v.id) === String(values.vehicle_id));
  const fare = route && vehicle && fares.data?.find((f) => f.route_id === route.id && f.vehicle_category === vehicle.category);
  const departures = useMemo(() => plannedDepartures(values), [values]);

  const pickRoute = (id) => {
    form.set('route_id', id);
    const r = routes.data?.find((x) => String(x.id) === String(id));
    form.set('duration_mins', r?.estimated_duration_mins ?? '');
  };

  const toggle = (key, item) =>
    form.set(key, values[key].includes(item) ? values[key].filter((x) => x !== item) : [...values[key], item]);

  const save = async (e) => {
    e.preventDefault();
    const payload = {
      route_id: values.route_id,
      vehicle_id: values.vehicle_id,
      departure_time: values.departure_time,
      duration_mins: values.duration_mins || null,
      start_date: values.start_date,
      end_date: values.repeat ? values.end_date : null,
      days: values.repeat ? values.days : null,
      booking_types: values.booking_types,
      booking_cutoff_mins: Number(values.booking_cutoff_mins),
      publish: values.publish,
      notes: values.notes || null,
    };
    const res = await form.submit(() => createSchedules(payload));
    if (res) onSaved(res.message);
  };

  const loadingOptions = routes.loading || vehicles.loading;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule trips"
      subtitle="Set it up once and repeat it across the days you run."
      size="lg"
      footer={
        <>
          <span className="mr-auto self-center text-sm text-slate">
            {departures.length === 0
              ? 'No trips match these dates yet'
              : `Creates ${departures.length} ${departures.length === 1 ? 'trip' : 'trips'}${values.publish ? ', on sale straight away' : ' as drafts'}`}
          </span>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="schedule-form" loading={form.saving} disabled={departures.length === 0 || values.booking_types.length === 0 || (route && vehicle && !fare)}>
            {departures.length > 1 ? `Schedule ${departures.length} trips` : 'Schedule trip'}
          </Button>
        </>
      }
    >
      {loadingOptions ? (
        <SkeletonRows rows={4} />
      ) : (
        <form id="schedule-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <Select label="Route" {...form.bind('route_id')} onChange={(e) => pickRoute(e.target.value)} required>
            <option value="">Select route</option>
            {(routes.data || []).map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </Select>
          <Select label="Vehicle" {...form.bind('vehicle_id')} required>
            <option value="">Select vehicle</option>
            {(vehicles.data || []).map((v) => (
              <option key={v.id} value={v.id}>
                {v.registration_number} · {v.model} · {v.total_seats} seats{v.branch ? ` · ${v.branch.name}` : ''}
              </option>
            ))}
          </Select>

          {route && vehicle && (
            <div className="sm:col-span-2">
              {fare ? (
                <Notice tone="info">
                  Seats sell at {naira(fare.adult_fare)} per adult on this route ({vehicle.category === 'car' ? 'Sienna' : 'HiAce'} fare).
                </Notice>
              ) : (
                <Notice tone="error">
                  There's no active {vehicle.category === 'car' ? 'Sienna' : 'HiAce'} fare on {route.name}.{' '}
                  <Link to="/admin/network?tab=fares" className="underline">Add one under Fares</Link> first.
                </Notice>
              )}
            </div>
          )}

          <Input label="Departs at" type="time" {...form.bind('departure_time')} required />
          <Input
            label="Journey time (minutes)"
            type="number"
            min="15"
            {...form.bind('duration_mins')}
            hint={values.duration_mins ? `Arrives about ${duration(Number(values.duration_mins))} later` : 'Taken from the route'}
          />

          <div className="sm:col-span-2">
            <Segmented
              options={[
                { value: false, label: 'One day' },
                { value: true, label: 'Repeat' },
              ]}
              value={values.repeat}
              onChange={(v) => form.set('repeat', v)}
            />
          </div>

          <Input label={values.repeat ? 'From' : 'Date'} type="date" min={todayIso()} {...form.bind('start_date')} required />
          {values.repeat && <Input label="Until" type="date" min={values.start_date} {...form.bind('end_date')} required />}

          {values.repeat && (
            <fieldset className="sm:col-span-2">
              <legend className="mb-1.5 text-[13px] font-bold text-asphalt">On these days</legend>
              <div className="flex flex-wrap gap-2">
                {DAYS.map(([day, label]) => {
                  const on = values.days.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle('days', day)}
                      className={`h-10 w-14 cursor-pointer rounded-full text-sm font-bold transition-colors duration-200 ${
                        on ? 'bg-asphalt text-white' : 'bg-paper-dim text-slate hover:text-asphalt'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
                <button type="button" onClick={() => form.set('days', [1, 2, 3, 4, 5])} className="cursor-pointer px-2 text-sm font-bold text-danfo hover:text-danfo-dark">
                  Weekdays
                </button>
                <button type="button" onClick={() => form.set('days', [1, 2, 3, 4, 5, 6, 0])} className="cursor-pointer px-2 text-sm font-bold text-danfo hover:text-danfo-dark">
                  Every day
                </button>
              </div>
              {form.errors.days && <span className="mt-1.5 block text-xs font-semibold text-alert">{form.errors.days[0]}</span>}
            </fieldset>
          )}

          <fieldset>
            <legend className="mb-1.5 text-[13px] font-bold text-asphalt">Passengers can</legend>
            <div className="space-y-2">
              {[
                ['individual', 'Book seats'],
                ['private', 'Hire the whole vehicle'],
              ].map(([type, label]) => (
                <label key={type} className="flex cursor-pointer items-center gap-2.5 text-[15px] font-medium text-asphalt">
                  <input
                    type="checkbox"
                    checked={values.booking_types.includes(type)}
                    onChange={() => toggle('booking_types', type)}
                    className="h-4 w-4 cursor-pointer accent-rose"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <Select label="Stop selling" {...form.bind('booking_cutoff_mins')}>
            {CUTOFFS.map(([mins, label]) => (
              <option key={mins} value={mins}>{label}</option>
            ))}
          </Select>

          <div className="sm:col-span-2">
            <TextArea label="Notes for staff" rows={2} {...form.bind('notes')} />
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-paper-dim px-4 py-3 sm:col-span-2">
            <input type="checkbox" checked={values.publish} onChange={(e) => form.set('publish', e.target.checked)} className="mt-1 h-4 w-4 cursor-pointer accent-rose" />
            <span>
              <span className="block text-[15px] font-semibold text-asphalt">Put on sale now</span>
              <span className="block text-sm text-slate">Untick to save as drafts and publish later.</span>
            </span>
          </label>

          {form.formError && <div className="sm:col-span-2"><Notice tone="error">{form.formError}</Notice></div>}
        </form>
      )}
    </Modal>
  );
}

function TripRow({ trip }) {
  return (
    <Link
      to={`/admin/trips/${trip.id}`}
      aria-label={`${trip.departure_time} ${trip.route.from} to ${trip.route.to}, ${trip.vehicle.registration_number}, ${trip.booked_seats} of ${trip.maximum_passengers} booked`}
      className="group grid grid-cols-[64px_1fr_auto] items-center gap-4 px-5 py-4 transition-colors hover:bg-paper-dim/60 sm:grid-cols-[72px_1.4fr_1fr_120px_130px_20px] sm:px-6"
    >
      <span className="font-display text-lg font-bold text-asphalt">{trip.departure_time}</span>
      <span className="min-w-0">
        <span className="block truncate font-semibold text-asphalt">{trip.route.from} → {trip.route.to}</span>
        <span className="block truncate text-xs text-slate">
          {trip.route.boarding_terminal || 'No terminal'} · arrives {trip.expected_arrival_time}
        </span>
      </span>
      <span className="hidden min-w-0 sm:block">
        <span className="block font-semibold text-asphalt">{trip.vehicle.registration_number}</span>
        <span className="block text-xs text-slate">{trip.vehicle.model}</span>
      </span>
      <span className="hidden sm:block"><LoadBar booked={trip.booked_seats} total={trip.maximum_passengers} /></span>
      <StatusPill status={trip.status} className="justify-self-end sm:justify-self-start" />
      <ChevronRight size={18} className="hidden text-slate transition-transform duration-300 ease-(--ease-out) group-hover:translate-x-0.5 sm:block" aria-hidden="true" />
    </Link>
  );
}

export default function AdminTrips() {
  const { can } = useAdminAuth();
  const canEdit = can(...MANAGERS);
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const range = params.get('range') || (params.get('unbooked') ? '7' : 'all');
  const vehicleId = params.get('vehicle_id') || '';
  const unbooked = params.get('unbooked') === '1';
  const [page, setPage] = useState(1);
  const [trips, setTrips] = useState([]);
  const [notice, setNotice] = useState('');
  const [creating, setCreating] = useState(params.get('new') === '1');

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('new');
    setParams(next, { replace: true });
  };

  const query = useMemo(() => {
    const q = { date_from: todayIso(), per_page: 40 };
    if (range !== 'all') q.date_to = addDaysIso(todayIso(), Number(range) - 1);
    if (status) q.status = status;
    if (vehicleId) q.vehicle_id = vehicleId;
    if (unbooked) q.unbooked = 1;
    return q;
  }, [range, status, vehicleId, unbooked]);

  // New filters start again from page 1.
  useEffect(() => {
    setPage(1);
    setTrips([]);
  }, [query]);

  const { data, error, loading, reload } = useAdminQuery(() => fetchSchedules({ ...query, page }), [query, page]);

  useEffect(() => {
    if (!data) return;
    setTrips((prev) => (data.meta.current_page === 1 ? data.items : [...prev, ...data.items]));
  }, [data]);

  const byDay = useMemo(() => {
    const groups = new Map();
    trips.forEach((t) => {
      if (!groups.has(t.departure_date)) groups.set(t.departure_date, []);
      groups.get(t.departure_date).push(t);
    });
    return [...groups.entries()];
  }, [trips]);

  const vehicleLabel = vehicleId && trips[0]?.vehicle?.registration_number;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Trips"
        title="Departures"
        subtitle="Every scheduled trip, how full it is, and who's on it."
        actions={canEdit && (
          <Button onClick={() => setCreating(true)}>
            <CalendarPlus size={16} aria-hidden="true" /> Schedule trips
          </Button>
        )}
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented options={STATUS_TABS} value={status} onChange={(v) => setParam('status', v)} />
        <select
          value={range}
          onChange={(e) => setParam('range', e.target.value === 'all' ? '' : e.target.value)}
          aria-label="Dates"
          className="cursor-pointer self-start rounded-full border border-transparent bg-white px-4 py-2.5 text-sm font-semibold text-asphalt ring-1 ring-asphalt/8 focus:border-danfo focus:outline-none focus:ring-4 focus:ring-sky/20"
        >
          {RANGES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </div>

      {(vehicleId || unbooked) && (
        <div className="flex flex-wrap gap-2">
          {vehicleId && (
            <button type="button" onClick={() => setParam('vehicle_id', '')} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-asphalt px-3 py-1.5 text-xs font-bold text-white">
              Vehicle {vehicleLabel || `#${vehicleId}`} <X size={13} aria-hidden="true" />
            </button>
          )}
          {unbooked && (
            <button type="button" onClick={() => setParam('unbooked', '')} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-asphalt px-3 py-1.5 text-xs font-bold text-white">
              No bookings yet <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {notice && <Notice onClose={() => setNotice('')}>{notice}</Notice>}
      {error && <ErrorState message={error} onRetry={reload} />}
      {loading && trips.length === 0 && <SkeletonRows rows={5} className="h-16" />}

      {!loading && !error && trips.length === 0 && (
        <EmptyState
          icon={CalendarX2}
          title="No trips match"
          note={status || vehicleId || unbooked || range !== 'all' ? 'Try a wider date range or another status.' : 'Schedule your first trips to put seats on sale.'}
          action={canEdit && <Button size="sm" onClick={() => setCreating(true)}>Schedule trips</Button>}
        />
      )}

      {byDay.map(([day, list]) => (
        <section key={day} className="overflow-hidden rounded-3xl bg-white ring-1 ring-asphalt/8 shadow-[0_18px_40px_-28px_rgba(10,31,60,0.35)]">
          <h2 className="flex items-center justify-between border-b border-asphalt/8 px-5 py-3 font-display text-base font-bold text-asphalt sm:px-6">
            {day === todayIso() ? 'Today' : longDate(day)}
            <span className="text-xs font-bold text-slate">{list.length} {list.length === 1 ? 'trip' : 'trips'}</span>
          </h2>
          <div className="divide-y divide-asphalt/6">
            {list.map((t) => <TripRow key={t.id} trip={t} />)}
          </div>
        </section>
      ))}

      {data && data.meta.current_page < data.meta.last_page && (
        <div className="flex justify-center">
          <Button variant="ghost" loading={loading} onClick={() => setPage((p) => p + 1)}>
            Show more trips
          </Button>
        </div>
      )}

      {canEdit && (
        <ScheduleForm
          open={creating}
          onClose={() => {
            setCreating(false);
            setParam('new', '');
          }}
          onSaved={(msg) => {
            setCreating(false);
            setParam('new', '');
            setNotice(msg);
            setPage(1);
            setTrips([]);
            reload();
          }}
        />
      )}
    </div>
  );
}
