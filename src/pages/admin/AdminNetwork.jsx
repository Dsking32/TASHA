import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, MapPin, Pencil, Plus, Route as RouteIcon, Tag } from 'lucide-react';
import {
  createFare,
  createLocation,
  createRoute,
  createTerminal,
  fetchFares,
  fetchLocations,
  fetchRoutes,
  updateFare,
  updateLocation,
  updateRoute,
  updateTerminal,
} from '../../api/admin';
import { MANAGERS, useAdminAuth } from '../../context/AdminAuthContext';
import useAdminQuery from '../../hooks/useAdminQuery';
import useForm from '../../components/admin/useForm';
import Button from '../../components/ui/Button';
import {
  AdminPageHeader,
  EmptyState,
  ErrorState,
  IconButton,
  Input,
  Modal,
  Notice,
  Panel,
  Segmented,
  Select,
  SkeletonRows,
  StatusPill,
  Table,
  TextArea,
  td,
} from '../../components/admin/ui';
import { duration, naira, shortDate, todayIso } from '../../utils/adminFormat';

const VEHICLE_TYPES = { bus: 'HiAce bus', car: 'Sienna' };

/* ───────────────────────── Routes ───────────────────────── */

function RouteForm({ open, route, locations, onClose, onSaved }) {
  const blank = {
    departure_location_id: '',
    arrival_location_id: '',
    boarding_terminal_id: '',
    dropoff_terminal_id: '',
    estimated_duration_mins: '',
    estimated_distance_km: '',
    name: '',
    status: 'active',
    notes: '',
  };
  const form = useForm(blank);
  const [openedFor, setOpenedFor] = useState(null);

  // Reset the form each time the modal opens for a different route.
  const key = open ? route?.id ?? 'new' : null;
  if (key !== openedFor) {
    setOpenedFor(key);
    form.reset(
      route
        ? Object.fromEntries(Object.keys(blank).map((k) => [k, route[k] ?? '']))
        : blank
    );
  }

  const { values } = form;
  const terminalsIn = (cityId) => locations.find((l) => String(l.id) === String(cityId))?.terminals || [];
  const from = locations.find((l) => String(l.id) === String(values.departure_location_id));
  const to = locations.find((l) => String(l.id) === String(values.arrival_location_id));

  const save = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v === '' ? null : v]));
    const res = await form.submit(() => (route ? updateRoute(route.id, payload) : createRoute(payload)));
    if (res) onSaved(res.message);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={route ? `Edit ${route.name}` : 'Add a route'}
      subtitle="A route is one direction between two cities. Add the return trip as its own route."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="route-form" loading={form.saving}>
            {route ? 'Save route' : 'Add route'}
          </Button>
        </>
      }
    >
      <form id="route-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Leaving from"
          {...form.bind('departure_location_id')}
          onChange={(e) => {
            form.set('departure_location_id', e.target.value);
            form.set('boarding_terminal_id', '');
          }}
          required
        >
          <option value="">Select city</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>{l.name}</option>
          ))}
        </Select>
        <Select
          label="Going to"
          {...form.bind('arrival_location_id')}
          onChange={(e) => {
            form.set('arrival_location_id', e.target.value);
            form.set('dropoff_terminal_id', '');
          }}
          required
        >
          <option value="">Select city</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id} disabled={String(l.id) === String(values.departure_location_id)}>
              {l.name}
            </option>
          ))}
        </Select>
        <Select label="Board at" {...form.bind('boarding_terminal_id')} disabled={!from} hint={from && !from.terminals.length ? `${from.name} has no terminals yet.` : undefined}>
          <option value="">{from ? 'Select terminal' : 'Pick a city first'}</option>
          {terminalsIn(values.departure_location_id).map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </Select>
        <Select label="Drop off at" {...form.bind('dropoff_terminal_id')} disabled={!to} hint={to && !to.terminals.length ? `${to.name} has no terminals yet.` : undefined}>
          <option value="">{to ? 'Select terminal' : 'Pick a city first'}</option>
          {terminalsIn(values.arrival_location_id).map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </Select>
        <Input
          label="Journey time (minutes)"
          type="number"
          min="1"
          inputMode="numeric"
          {...form.bind('estimated_duration_mins')}
          hint={values.estimated_duration_mins ? `About ${duration(Number(values.estimated_duration_mins))}` : 'Used to set arrival times on trips'}
        />
        <Input label="Distance (km)" type="number" min="0" step="0.1" inputMode="decimal" {...form.bind('estimated_distance_km')} />
        <Input
          label="Route name"
          {...form.bind('name')}
          placeholder={from && to ? `${from.name} to ${to.name}` : 'Filled in for you'}
          hint="Leave empty to use the city names"
        />
        {route && (
          <Select label="Status" {...form.bind('status')} hint="Inactive routes can't get new trips">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        )}
        <div className="sm:col-span-2">
          <TextArea label="Notes for staff" {...form.bind('notes')} placeholder="Checkpoints, rest stops, anything drivers should know" />
        </div>
        {form.formError && <div className="sm:col-span-2"><Notice tone="error">{form.formError}</Notice></div>}
      </form>
    </Modal>
  );
}

function RoutesTab({ locations, canEdit, notify }) {
  const { data: routes, error, loading, reload } = useAdminQuery(fetchRoutes, [], (d) => d.routes);
  const [editing, setEditing] = useState(undefined); // undefined closed, null new, object edit

  return (
    <>
      <Panel
        title="Routes"
        padded={false}
        actions={canEdit && (
          <Button size="sm" onClick={() => setEditing(null)}>
            <Plus size={15} aria-hidden="true" /> Add route
          </Button>
        )}
      >
        {loading && !routes && <div className="p-6"><SkeletonRows /></div>}
        {error && <div className="p-6"><ErrorState message={error} onRetry={reload} /></div>}
        {routes && routes.length === 0 && (
          <div className="p-6">
            <EmptyState icon={RouteIcon} title="No routes yet" note="Add cities and terminals first, then connect them with a route." />
          </div>
        )}
        {routes && routes.length > 0 && (
          <Table head={['Route', 'Board → drop off', 'Journey', 'Fares', 'Upcoming trips', 'Status', '']}>
            {routes.map((r) => (
              <tr key={r.id} className="transition-colors hover:bg-paper-dim/60">
                <td className={td}>
                  <span className="block font-semibold text-asphalt">{r.name}</span>
                  <span className="block text-xs text-slate">{r.departure_location?.name} → {r.arrival_location?.name}</span>
                </td>
                <td className={`${td} text-slate`}>
                  {r.boarding_terminal?.name || <em className="not-italic text-alert">No boarding terminal</em>}
                  <span className="block text-xs">{r.dropoff_terminal?.name || 'No drop-off terminal'}</span>
                </td>
                <td className={`${td} font-mono`}>{duration(r.estimated_duration_mins) || '—'}</td>
                <td className={`${td} font-mono`}>{r.fares_count}</td>
                <td className={`${td} font-mono`}>{r.upcoming_trips_count}</td>
                <td className={td}><StatusPill status={r.status} /></td>
                <td className={`${td} text-right`}>
                  {canEdit && <IconButton icon={Pencil} label={`Edit ${r.name}`} onClick={() => setEditing(r)} />}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
      <RouteForm
        open={editing !== undefined}
        route={editing}
        locations={locations}
        onClose={() => setEditing(undefined)}
        onSaved={(msg) => {
          setEditing(undefined);
          notify(msg);
          reload();
        }}
      />
    </>
  );
}

/* ───────────────────────── Fares ───────────────────────── */

const FARE_FIELDS = [
  ['adult_fare', 'Adult fare', 'Per seat'],
  ['child_fare', 'Child fare', 'Ages 2–11'],
  ['infant_fare', 'Infant fare', 'Under 2, on a lap'],
  ['group_fare', 'Group fare', 'Per seat, for groups'],
  ['private_vehicle_fare', 'Hire the whole vehicle', 'Private trips'],
  ['service_charge', 'Service charge', 'Added to every booking'],
  ['reschedule_fee', 'Change-of-date fee', 'Charged when moving a booking'],
];

function FareForm({ open, fare, routes, onClose, onSaved }) {
  const blank = {
    route_id: '',
    vehicle_category: 'bus',
    adult_fare: '',
    child_fare: '',
    infant_fare: '0',
    group_fare: '',
    private_vehicle_fare: '',
    service_charge: '0',
    reschedule_fee: '',
    effective_start_date: todayIso(),
    effective_end_date: '',
    status: 'active',
  };
  const form = useForm(blank);
  const [openedFor, setOpenedFor] = useState(null);
  const key = open ? fare?.id ?? 'new' : null;
  if (key !== openedFor) {
    setOpenedFor(key);
    form.reset(fare ? Object.fromEntries(Object.keys(blank).map((k) => [k, fare[k] ?? ''])) : blank);
  }

  const save = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(Object.entries(form.values).map(([k, v]) => [k, v === '' ? null : v]));
    if (payload.service_charge === null) payload.service_charge = 0;
    const res = await form.submit(() => (fare ? updateFare(fare.id, payload) : createFare(payload)));
    if (res) onSaved(res.message);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={fare ? 'Edit fare' : 'Add a fare'}
      subtitle="New prices apply to trips you schedule after saving. Trips already on sale keep their price."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="fare-form" loading={form.saving}>{fare ? 'Save fare' : 'Add fare'}</Button>
        </>
      }
    >
      <form id="fare-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <Select label="Route" {...form.bind('route_id')} required disabled={!!fare}>
          <option value="">Select route</option>
          {routes.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </Select>
        <Select label="Vehicle" {...form.bind('vehicle_category')} disabled={!!fare}>
          <option value="bus">HiAce bus (14 seats)</option>
          <option value="car">Sienna (7 seats)</option>
        </Select>
        {FARE_FIELDS.map(([key, label, hint]) => (
          <Input
            key={key}
            label={`${label} (₦)`}
            type="number"
            min="0"
            step="50"
            inputMode="numeric"
            hint={hint}
            required={key === 'adult_fare'}
            {...form.bind(key)}
          />
        ))}
        <Input label="Valid from" type="date" {...form.bind('effective_start_date')} required />
        <Input label="Valid until" type="date" {...form.bind('effective_end_date')} hint="Leave empty to keep it running" />
        <Select label="Status" {...form.bind('status')} hint="Only active fares are used for new trips">
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="inactive">Inactive</option>
        </Select>
        {form.formError && <div className="sm:col-span-2"><Notice tone="error">{form.formError}</Notice></div>}
      </form>
    </Modal>
  );
}

function FaresTab({ canEdit, notify }) {
  const [routeId, setRouteId] = useState('');
  const { data: routes } = useAdminQuery(fetchRoutes, [], (d) => d.routes);
  const { data: fares, error, loading, reload } = useAdminQuery(
    () => fetchFares(routeId ? { route_id: routeId } : {}),
    [routeId],
    (d) => d.fares
  );
  const [editing, setEditing] = useState(undefined);

  return (
    <>
      <Panel
        title="Fares"
        padded={false}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={routeId}
              onChange={(e) => setRouteId(e.target.value)}
              aria-label="Filter by route"
              className="cursor-pointer rounded-full border border-transparent bg-paper-dim px-4 py-2 text-sm font-semibold text-asphalt focus:border-danfo focus:outline-none focus:ring-4 focus:ring-sky/20"
            >
              <option value="">All routes</option>
              {(routes || []).map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            {canEdit && (
              <Button size="sm" onClick={() => setEditing(null)} disabled={!routes?.length}>
                <Plus size={15} aria-hidden="true" /> Add fare
              </Button>
            )}
          </div>
        }
      >
        {loading && !fares && <div className="p-6"><SkeletonRows /></div>}
        {error && <div className="p-6"><ErrorState message={error} onRetry={reload} /></div>}
        {fares && fares.length === 0 && (
          <div className="p-6">
            <EmptyState icon={Tag} title="No fares here" note="A route needs an active fare for each vehicle type before you can schedule trips on it." />
          </div>
        )}
        {fares && fares.length > 0 && (
          <Table head={['Route', 'Vehicle', 'Adult', 'Child', 'Service charge', 'Change fee', 'Valid', 'Status', '']}>
            {fares.map((f) => (
              <tr key={f.id} className="transition-colors hover:bg-paper-dim/60">
                <td className={`${td} font-semibold text-asphalt`}>{f.route?.name}</td>
                <td className={`${td} text-slate`}>{VEHICLE_TYPES[f.vehicle_category] || f.vehicle_category}</td>
                <td className={`${td} font-mono font-bold text-asphalt`}>{naira(f.adult_fare)}</td>
                <td className={`${td} font-mono`}>{f.child_fare != null ? naira(f.child_fare) : '—'}</td>
                <td className={`${td} font-mono`}>{naira(f.service_charge)}</td>
                <td className={`${td} font-mono`}>{f.reschedule_fee != null ? naira(f.reschedule_fee) : '—'}</td>
                <td className={`${td} whitespace-nowrap text-xs text-slate`}>
                  {shortDate(f.effective_start_date)}
                  {f.effective_end_date ? ` – ${shortDate(f.effective_end_date)}` : ' onwards'}
                </td>
                <td className={td}><StatusPill status={f.status} /></td>
                <td className={`${td} text-right`}>
                  {canEdit && <IconButton icon={Pencil} label="Edit fare" onClick={() => setEditing(f)} />}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
      <FareForm
        open={editing !== undefined}
        fare={editing}
        routes={routes || []}
        onClose={() => setEditing(undefined)}
        onSaved={(msg) => {
          setEditing(undefined);
          notify(msg);
          reload();
        }}
      />
    </>
  );
}

/* ─────────────────── Cities and terminals ─────────────────── */

function CityForm({ open, city, onClose, onSaved }) {
  const blank = { name: '', state: '', status: 'active' };
  const form = useForm(blank);
  const [openedFor, setOpenedFor] = useState(null);
  const key = open ? city?.id ?? 'new' : null;
  if (key !== openedFor) {
    setOpenedFor(key);
    form.reset(city ? { name: city.name, state: city.state, status: city.status } : blank);
  }

  const save = async (e) => {
    e.preventDefault();
    const res = await form.submit((v) => (city ? updateLocation(city.id, v) : createLocation(v)));
    if (res) onSaved(res.message);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={city ? `Edit ${city.name}` : 'Add a city'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="city-form" loading={form.saving}>{city ? 'Save city' : 'Add city'}</Button>
        </>
      }
    >
      <form id="city-form" onSubmit={save} className="grid gap-4">
        <Input label="City" {...form.bind('name')} placeholder="e.g. Enugu" required />
        <Input label="State" {...form.bind('state')} placeholder="e.g. Enugu" required />
        {city && (
          <Select label="Status" {...form.bind('status')} hint="Inactive cities are hidden from passengers' search">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        )}
        {form.formError && <Notice tone="error">{form.formError}</Notice>}
      </form>
    </Modal>
  );
}

function TerminalForm({ open, terminal, cityId, locations, onClose, onSaved }) {
  const blank = { location_id: cityId || '', name: '', address: '', landmark: '', status: 'active' };
  const form = useForm(blank);
  const [openedFor, setOpenedFor] = useState(null);
  const key = open ? `${terminal?.id ?? 'new'}-${cityId}` : null;
  if (key !== openedFor) {
    setOpenedFor(key);
    form.reset(
      terminal
        ? { location_id: terminal.location_id, name: terminal.name, address: terminal.address, landmark: terminal.landmark || '', status: terminal.status }
        : blank
    );
  }

  const save = async (e) => {
    e.preventDefault();
    const res = await form.submit((v) => (terminal ? updateTerminal(terminal.id, v) : createTerminal(v)));
    if (res) onSaved(res.message);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={terminal ? `Edit ${terminal.name}` : 'Add a terminal'}
      subtitle="Where passengers board and get off. Passengers see the address and landmark on their ticket."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="terminal-form" loading={form.saving}>{terminal ? 'Save terminal' : 'Add terminal'}</Button>
        </>
      }
    >
      <form id="terminal-form" onSubmit={save} className="grid gap-4">
        <Select label="City" {...form.bind('location_id')} required>
          <option value="">Select city</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>{l.name}</option>
          ))}
        </Select>
        <Input label="Terminal name" {...form.bind('name')} placeholder="e.g. Jabi Motor Park" required />
        <Input label="Address" {...form.bind('address')} required />
        <Input label="Landmark" {...form.bind('landmark')} placeholder="e.g. Opposite Jabi Lake Mall" />
        {terminal && (
          <Select label="Status" {...form.bind('status')}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        )}
        {form.formError && <Notice tone="error">{form.formError}</Notice>}
      </form>
    </Modal>
  );
}

function CitiesTab({ locations, error, loading, reload, canEdit, notify }) {
  const [editingCity, setEditingCity] = useState(undefined);
  const [terminalModal, setTerminalModal] = useState(null); // { terminal, cityId }

  const saved = (msg) => {
    setEditingCity(undefined);
    setTerminalModal(null);
    notify(msg);
    reload();
  };

  return (
    <>
      <div className="flex justify-end">
        {canEdit && (
          <Button size="sm" onClick={() => setEditingCity(null)}>
            <Plus size={15} aria-hidden="true" /> Add city
          </Button>
        )}
      </div>
      {loading && !locations && <SkeletonRows rows={3} className="h-32" />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {locations && locations.length === 0 && <EmptyState icon={MapPin} title="No cities yet" note="Add the cities you run trips between." />}
      {locations && locations.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {locations.map((city) => (
            <Panel
              key={city.id}
              title={
                <span className="flex items-center gap-2">
                  {city.name}
                  <span className="text-sm font-semibold text-slate">{city.state}</span>
                </span>
              }
              actions={
                <div className="flex items-center gap-1">
                  {city.status !== 'active' && <StatusPill status={city.status} />}
                  {canEdit && <IconButton icon={Pencil} label={`Edit ${city.name}`} onClick={() => setEditingCity(city)} />}
                </div>
              }
            >
              {city.terminals.length === 0 ? (
                <p className="text-sm text-slate">No terminals yet.</p>
              ) : (
                <ul className="space-y-3">
                  {city.terminals.map((t) => (
                    <li key={t.id} className="flex items-start justify-between gap-3">
                      <span className="flex gap-3">
                        <Building2 size={18} className="mt-0.5 shrink-0 text-danfo" aria-hidden="true" />
                        <span>
                          <span className="block font-semibold text-asphalt">
                            {t.name} {t.status !== 'active' && <StatusPill status={t.status} className="ml-1" />}
                          </span>
                          <span className="block text-sm text-slate">{t.address}</span>
                          {t.landmark && <span className="block text-xs text-slate">{t.landmark}</span>}
                        </span>
                      </span>
                      {canEdit && (
                        <IconButton icon={Pencil} label={`Edit ${t.name}`} onClick={() => setTerminalModal({ terminal: { ...t, location_id: city.id }, cityId: city.id })} />
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setTerminalModal({ terminal: null, cityId: city.id })}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-sm font-bold text-danfo hover:text-danfo-dark"
                >
                  <Plus size={15} aria-hidden="true" /> Add terminal
                </button>
              )}
            </Panel>
          ))}
        </div>
      )}
      <CityForm open={editingCity !== undefined} city={editingCity} onClose={() => setEditingCity(undefined)} onSaved={saved} />
      <TerminalForm
        open={!!terminalModal}
        terminal={terminalModal?.terminal}
        cityId={terminalModal?.cityId}
        locations={locations || []}
        onClose={() => setTerminalModal(null)}
        onSaved={saved}
      />
    </>
  );
}

/* ───────────────────────── Page ───────────────────────── */

const TABS = [
  { value: 'routes', label: 'Routes' },
  { value: 'fares', label: 'Fares' },
  { value: 'cities', label: 'Cities and terminals' },
];

export default function AdminNetwork() {
  const { can } = useAdminAuth();
  const canEdit = can(...MANAGERS);
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'routes';
  const [notice, setNotice] = useState('');
  const cities = useAdminQuery(fetchLocations, [], (d) => d.locations);

  const activeCities = useMemo(() => (cities.data || []).filter((c) => c.status === 'active'), [cities.data]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Network"
        title="Routes, fares and terminals"
        subtitle="Where TASHA goes, where passengers board, and what each seat costs."
      />
      <Segmented options={TABS} value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })} />
      {notice && <Notice onClose={() => setNotice('')}>{notice}</Notice>}

      {tab === 'routes' && <RoutesTab locations={activeCities} canEdit={canEdit} notify={setNotice} />}
      {tab === 'fares' && <FaresTab canEdit={canEdit} notify={setNotice} />}
      {tab === 'cities' && (
        <CitiesTab
          locations={cities.data}
          error={cities.error}
          loading={cities.loading}
          reload={cities.reload}
          canEdit={canEdit}
          notify={(msg) => {
            setNotice(msg);
          }}
        />
      )}
    </div>
  );
}
