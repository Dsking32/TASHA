import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bus, CalendarDays, MapPin, Pencil, Plus } from 'lucide-react';
import { createVehicle, fetchLocations, fetchVehicles, updateVehicle } from '../../api/admin';
import { MANAGERS, useAdminAuth } from '../../context/AdminAuthContext';
import useAdminQuery from '../../hooks/useAdminQuery';
import useForm from '../../components/admin/useForm';
import Button from '../../components/ui/Button';
import {
  AdminPageHeader,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Notice,
  Segmented,
  Select,
  SkeletonRows,
  StatusPill,
} from '../../components/admin/ui';
import { img, PHOTOS } from '../../constants/images';
import { naira } from '../../utils/adminFormat';

const MODELS = {
  hiace: { name: 'Toyota HiAce', seats: 14, front: 2, photo: PHOTOS.hiace, note: '2 seats beside the driver, then 4 rows of 3' },
  sienna: { name: 'Toyota Sienna', seats: 7, front: 1, photo: PHOTOS.sienna, note: '1 seat beside the driver, then 2 rows of 3' },
};

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'approved', label: 'In service' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'retired', label: 'Retired' },
];

function VehicleForm({ open, vehicle, cities, onClose, onSaved }) {
  const blank = { model: 'hiace', registration_number: '', branch_id: '', year: '', color: '', premium_seat_fee: '1500', status: 'approved' };
  const form = useForm(blank);
  const [openedFor, setOpenedFor] = useState(null);
  const key = open ? vehicle?.id ?? 'new' : null;
  if (key !== openedFor) {
    setOpenedFor(key);
    form.reset(
      vehicle
        ? {
            registration_number: vehicle.registration_number,
            branch_id: vehicle.branch?.id ?? '',
            year: vehicle.year ?? '',
            color: vehicle.color ?? '',
            premium_seat_fee: vehicle.premium_seat_fee ?? '0',
            status: vehicle.status,
          }
        : blank
    );
  }

  const save = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(Object.entries(form.values).map(([k, v]) => [k, v === '' ? null : v]));
    if (payload.premium_seat_fee === null) payload.premium_seat_fee = 0;
    const res = await form.submit(() => (vehicle ? updateVehicle(vehicle.id, payload) : createVehicle(payload)));
    if (res) onSaved(res.message);
  };

  const model = MODELS[form.values.model];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={vehicle ? `Edit ${vehicle.registration_number}` : 'Add a vehicle'}
      subtitle={vehicle ? `${vehicle.make} ${vehicle.model}, ${vehicle.total_seats} seats` : 'The seat map is set up from the model you pick.'}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="vehicle-form" loading={form.saving}>{vehicle ? 'Save vehicle' : 'Add vehicle'}</Button>
        </>
      }
    >
      <form id="vehicle-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        {!vehicle && (
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-[13px] font-bold text-asphalt">Model</legend>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(MODELS).map(([value, m]) => {
                const selected = form.values.model === value;
                return (
                  <label
                    key={value}
                    className={`relative cursor-pointer overflow-hidden rounded-3xl ring-2 transition-[box-shadow,transform] duration-200 ease-(--ease-out) ${
                      selected ? 'ring-rose' : 'ring-transparent hover:-translate-y-0.5'
                    }`}
                  >
                    <input type="radio" name="model" value={value} checked={selected} onChange={() => form.set('model', value)} className="sr-only" />
                    <img src={img(m.photo, 600, 340)} alt="" className="h-24 w-full object-cover sm:h-28" />
                    <span className="block bg-paper-dim px-4 py-3">
                      <span className="block font-display font-bold text-asphalt">{m.name}</span>
                      <span className="block text-xs text-slate">{m.seats} passenger seats</span>
                    </span>
                    {selected && <span className="absolute right-3 top-3 h-3 w-3 rounded-full bg-rose ring-4 ring-white" aria-hidden="true" />}
                  </label>
                );
              })}
            </div>
            {form.errors.model && <span className="mt-1.5 block text-xs font-semibold text-alert">{form.errors.model[0]}</span>}
            <p className="mt-2 text-xs text-slate">{model.note}. Front seats are premium.</p>
          </fieldset>
        )}
        <Input label="Plate number" {...form.bind('registration_number')} placeholder="e.g. ABJ-123-XY" autoCapitalize="characters" required />
        <Select label="Home city" {...form.bind('branch_id')} required>
          <option value="">Select city</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
        <Input label="Year" type="number" min="1990" max={new Date().getFullYear() + 1} {...form.bind('year')} />
        <Input label="Colour" {...form.bind('color')} placeholder="e.g. White" />
        <Input
          label="Front seat extra (₦)"
          type="number"
          min="0"
          step="100"
          {...form.bind('premium_seat_fee')}
          hint="Added to the fare for seats beside the driver"
        />
        {vehicle && (
          <Select label="Status" {...form.bind('status')} hint="Only vehicles in service can get new trips">
            <option value="approved">In service</option>
            <option value="maintenance">Maintenance</option>
            <option value="retired">Retired</option>
          </Select>
        )}
        {form.formError && <div className="sm:col-span-2"><Notice tone="error">{form.formError}</Notice></div>}
      </form>
    </Modal>
  );
}

function VehicleCard({ vehicle, canEdit, onEdit }) {
  const photo = vehicle.model_key === 'sienna' ? PHOTOS.sienna : PHOTOS.hiace;
  const muted = vehicle.status !== 'approved';
  return (
    <article className="overflow-hidden rounded-3xl bg-white ring-1 ring-asphalt/8 shadow-[0_18px_40px_-28px_rgba(10,31,60,0.35)]">
      <div className="relative h-32">
        <img src={img(photo, 700, 300)} alt="" className={`h-full w-full object-cover ${muted ? 'grayscale' : ''}`} />
        <div className="absolute inset-0 bg-gradient-to-t from-asphalt/80 to-transparent" aria-hidden="true" />
        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
          <span>
            <span className="block font-display text-2xl font-bold tracking-wide">{vehicle.registration_number}</span>
            <span className="block text-sm text-white/80">{vehicle.make} {vehicle.model}{vehicle.color ? `, ${vehicle.color}` : ''}{vehicle.year ? ` (${vehicle.year})` : ''}</span>
          </span>
        </div>
        <StatusPill status={vehicle.status} className="absolute right-3 top-3" />
      </div>
      <dl className="grid grid-cols-3 gap-2 px-4 py-4 text-sm">
        <div>
          <dt className="text-xs text-slate">Seats</dt>
          <dd className="font-display text-lg font-bold text-asphalt">{vehicle.total_seats}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate">Front seat extra</dt>
          <dd className="font-display text-lg font-bold text-asphalt">{naira(vehicle.premium_seat_fee)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate">Upcoming trips</dt>
          <dd className="font-display text-lg font-bold text-asphalt">{vehicle.upcoming_trips_count}</dd>
        </div>
      </dl>
      <div className="flex items-center justify-between gap-2 border-t border-asphalt/8 px-4 py-3">
        <span className="inline-flex items-center gap-1.5 text-sm text-slate">
          <MapPin size={15} aria-hidden="true" /> {vehicle.branch?.name || 'No home city'}
        </span>
        <span className="flex items-center gap-1">
          <Link
            to={`/admin/trips?vehicle_id=${vehicle.id}`}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold text-danfo hover:bg-sky-soft"
          >
            <CalendarDays size={15} aria-hidden="true" /> Trips
          </Link>
          {canEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold text-asphalt hover:bg-paper-dim"
            >
              <Pencil size={15} aria-hidden="true" /> Edit
            </button>
          )}
        </span>
      </div>
    </article>
  );
}

export default function AdminFleet() {
  const { can } = useAdminAuth();
  const canEdit = can(...MANAGERS);
  const [status, setStatus] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(undefined);
  const vehicles = useAdminQuery(() => fetchVehicles(status ? { status } : {}), [status], (d) => d.vehicles);
  const cities = useAdminQuery(fetchLocations, [], (d) => d.locations.filter((c) => c.status === 'active'));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Fleet"
        title="Vehicles"
        subtitle="HiAce buses and Siennas, with their seat layouts and where they're based."
        actions={canEdit && (
          <Button onClick={() => setEditing(null)}>
            <Plus size={16} aria-hidden="true" /> Add vehicle
          </Button>
        )}
      />
      <Segmented options={FILTERS} value={status} onChange={setStatus} />
      {notice && <Notice onClose={() => setNotice('')}>{notice}</Notice>}

      {vehicles.loading && !vehicles.data && <SkeletonRows rows={2} className="h-56" />}
      {vehicles.error && <ErrorState message={vehicles.error} onRetry={vehicles.reload} />}
      {vehicles.data && vehicles.data.length === 0 && (
        <EmptyState
          icon={Bus}
          title={status ? 'No vehicles with this status' : 'No vehicles yet'}
          note={status ? 'Try another filter.' : 'Add your HiAce buses and Siennas to start scheduling trips.'}
        />
      )}
      {vehicles.data && vehicles.data.length > 0 && (
        <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 transition-opacity ${vehicles.loading ? 'opacity-60' : ''}`}>
          {vehicles.data.map((v) => (
            <VehicleCard key={v.id} vehicle={v} canEdit={canEdit} onEdit={() => setEditing(v)} />
          ))}
        </div>
      )}

      <VehicleForm
        open={editing !== undefined}
        vehicle={editing}
        cities={cities.data || []}
        onClose={() => setEditing(undefined)}
        onSaved={(msg) => {
          setEditing(undefined);
          setNotice(msg);
          vehicles.reload();
        }}
      />
    </div>
  );
}
