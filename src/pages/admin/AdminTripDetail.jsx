import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Ban, CheckCircle2, Clock, MapPin, Pencil, PlayCircle, Printer, StopCircle, Users } from 'lucide-react';
import { fetchSchedule, fetchVehicles, setScheduleStatus, updateSchedule } from '../../api/admin';
import { MANAGERS, useAdminAuth } from '../../context/AdminAuthContext';
import useAdminQuery from '../../hooks/useAdminQuery';
import useForm from '../../components/admin/useForm';
import Button from '../../components/ui/Button';
import Scribble from '../../components/ui/Scribble';
import {
  EmptyState,
  ErrorState,
  Input,
  LoadBar,
  Modal,
  Notice,
  Panel,
  Select,
  SkeletonRows,
  StatusPill,
  Table,
  TextArea,
  td,
} from '../../components/admin/ui';
import { dateTime, longDate, naira } from '../../utils/adminFormat';

const CATEGORY = { adult: 'Adult', child: 'Child', infant: 'Infant' };

function minutesBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 60000);
}

function EditTripForm({ open, trip, booked, onClose, onSaved }) {
  const vehicles = useAdminQuery(() => fetchVehicles({ status: 'approved' }), [], (d) => d.vehicles);
  const journey = minutesBetween(
    `${trip.departure_date}T${trip.departure_time}`,
    `${trip.expected_arrival_date}T${trip.expected_arrival_time}`
  );
  const initial = {
    departure_date: trip.departure_date,
    departure_time: trip.departure_time,
    duration_mins: String(journey),
    vehicle_id: String(trip.vehicle.id),
    maximum_passengers: String(trip.maximum_passengers),
    notes: trip.notes || '',
  };
  const form = useForm(initial);
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) form.reset(initial);
  }

  const locked = booked > 0;

  const save = async (e) => {
    e.preventDefault();
    // Only send what changed, so a booked trip can still get new notes.
    const changed = Object.fromEntries(
      Object.entries(form.values).filter(([k, v]) => String(v) !== String(initial[k]))
    );
    if (Object.keys(changed).length === 0) return onClose();
    const res = await form.submit(() => updateSchedule(trip.id, changed));
    if (res) onSaved(res.message);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit trip"
      subtitle={locked ? `${booked} seats are booked, so the time and vehicle are fixed. Cancel and reschedule to move it.` : 'Booking deadline and check-in times move with the departure.'}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="edit-trip-form" loading={form.saving}>Save trip</Button>
        </>
      }
    >
      <form id="edit-trip-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <Input label="Date" type="date" {...form.bind('departure_date')} disabled={locked} />
        <Input label="Departs at" type="time" {...form.bind('departure_time')} disabled={locked} />
        <Input label="Journey time (minutes)" type="number" min="15" {...form.bind('duration_mins')} disabled={locked} />
        <Select label="Vehicle" {...form.bind('vehicle_id')} disabled={locked}>
          {(vehicles.data || [{ id: trip.vehicle.id, registration_number: trip.vehicle.registration_number, model: trip.vehicle.model, total_seats: trip.vehicle.total_seats }]).map((v) => (
            <option key={v.id} value={v.id}>{v.registration_number} · {v.model} · {v.total_seats} seats</option>
          ))}
        </Select>
        <Input
          label="Seats on sale"
          type="number"
          min={Math.max(1, booked)}
          {...form.bind('maximum_passengers')}
          hint="Hold seats back for staff or walk-ins by lowering this"
        />
        <div className="sm:col-span-2">
          <TextArea label="Notes for staff" {...form.bind('notes')} />
        </div>
        {form.formError && <div className="sm:col-span-2"><Notice tone="error">{form.formError}</Notice></div>}
      </form>
    </Modal>
  );
}

function CancelTripForm({ open, trip, paidBookings, onClose, onSaved }) {
  const form = useForm({ reason: '' });
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) form.reset({ reason: '' });
  }

  const save = async (e) => {
    e.preventDefault();
    const res = await form.submit((v) => setScheduleStatus(trip.id, { status: 'cancelled', reason: v.reason }));
    if (res) onSaved(res.message);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cancel this trip?"
      subtitle={`${trip.route.from} to ${trip.route.to}, ${longDate(trip.departure_date)} at ${trip.departure_time}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Keep trip</Button>
          <Button variant="danger" type="submit" form="cancel-trip-form" loading={form.saving}>Cancel trip</Button>
        </>
      }
    >
      <form id="cancel-trip-form" onSubmit={save} className="space-y-4">
        <Notice tone={paidBookings ? 'error' : 'info'}>
          {paidBookings
            ? `${paidBookings} paid ${paidBookings === 1 ? 'booking gets' : 'bookings get'} an email with your reason. They keep their booking, and support moves them to another trip.`
            : 'Nobody has paid for this trip yet. Unpaid checkouts are cancelled.'}
        </Notice>
        <TextArea label="Reason passengers will see" {...form.bind('reason')} required placeholder="e.g. The bus failed its safety check this morning." />
        {form.formError && <Notice tone="error">{form.formError}</Notice>}
        <p className="text-sm text-slate">This can't be undone.</p>
      </form>
    </Modal>
  );
}

export default function AdminTripDetail() {
  const { id } = useParams();
  const { can } = useAdminAuth();
  const canEdit = can(...MANAGERS);
  const { data, error, loading, reload } = useAdminQuery(() => fetchSchedule(id), [id]);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');
  const [modal, setModal] = useState(null); // 'edit' | 'cancel'

  if (loading && !data) return <SkeletonRows rows={4} className="h-28" />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;

  const { schedule: trip, manifest } = data;
  const departed = new Date(`${trip.departure_date}T${trip.departure_time}`) < new Date();
  const finished = ['cancelled', 'completed'].includes(trip.status);

  const move = async (status) => {
    setBusy(status);
    setActionError('');
    try {
      const res = await setScheduleStatus(trip.id, { status });
      setNotice(res.message);
      reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy('');
    }
  };

  const done = (msg) => {
    setModal(null);
    setNotice(msg);
    reload();
  };

  const passengers = manifest.bookings.flatMap((b) => b.passengers.map((p) => ({ ...p, booking: b })));
  passengers.sort((a, b) => (a.seat_number || '99').localeCompare(b.seat_number || '99'));

  return (
    <div className="space-y-6">
      <Link to="/admin/trips" className="inline-flex items-center gap-1.5 text-sm font-bold text-slate hover:text-asphalt print:hidden">
        <ArrowLeft size={16} aria-hidden="true" /> All trips
      </Link>

      {/* Trip header */}
      <section className="rounded-3xl bg-asphalt p-6 text-white sm:p-8 print:bg-white print:p-0 print:text-asphalt">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-sky print:text-slate">
              {longDate(trip.departure_date)} · {trip.reference}
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold leading-tight sm:text-5xl">
              {trip.route.from} <span className="text-sky print:text-slate">→</span>{' '}
              {trip.status === 'cancelled' ? trip.route.to : <Scribble variant="underline" delay={300}>{trip.route.to}</Scribble>}
            </h1>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-white/85 print:text-asphalt">
              <span className="inline-flex items-center gap-2"><Clock size={16} className="text-sky" aria-hidden="true" /> {trip.departure_time} → {trip.expected_arrival_time}{trip.expected_arrival_date !== trip.departure_date ? ' next day' : ''}</span>
              <span className="inline-flex items-center gap-2"><MapPin size={16} className="text-sky" aria-hidden="true" /> {trip.route.boarding_terminal || 'No boarding terminal'}</span>
              <span className="inline-flex items-center gap-2"><Users size={16} className="text-sky" aria-hidden="true" /> {trip.vehicle.registration_number} · {trip.vehicle.model}</span>
            </div>
          </div>
          <StatusPill status={trip.status} className="text-sm" />
        </div>

        {canEdit && !finished && (
          <div className="mt-6 flex flex-wrap gap-2 print:hidden">
            {['draft', 'closed'].includes(trip.status) && !departed && (
              <Button loading={busy === 'published'} onClick={() => move('published')}>
                <PlayCircle size={16} aria-hidden="true" /> {trip.status === 'draft' ? 'Put on sale' : 'Reopen sales'}
              </Button>
            )}
            {trip.status === 'published' && (
              <Button variant="ghost-dark" loading={busy === 'closed'} onClick={() => move('closed')}>
                <StopCircle size={16} aria-hidden="true" /> Stop sales
              </Button>
            )}
            {departed && trip.status !== 'draft' && (
              <Button variant="ghost-dark" loading={busy === 'completed'} onClick={() => move('completed')}>
                <CheckCircle2 size={16} aria-hidden="true" /> Mark completed
              </Button>
            )}
            <Button variant="ghost-dark" onClick={() => setModal('edit')}>
              <Pencil size={16} aria-hidden="true" /> Edit
            </Button>
            {!departed && (
              <Button variant="ghost-dark" onClick={() => setModal('cancel')} className="hover:border-alert hover:bg-alert/20">
                <Ban size={16} aria-hidden="true" /> Cancel trip
              </Button>
            )}
          </div>
        )}
      </section>

      {notice && <Notice onClose={() => setNotice('')}>{notice}</Notice>}
      {actionError && <Notice tone="error" onClose={() => setActionError('')}>{actionError}</Notice>}

      {/* Numbers */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 print:hidden">
        <div className="rounded-3xl bg-white p-5 ring-1 ring-asphalt/8">
          <p className="text-xs font-bold uppercase tracking-wider text-slate">Seats booked</p>
          <p className="mt-1 font-display text-3xl font-bold text-asphalt">{trip.booked_seats}<span className="text-base text-slate">/{trip.maximum_passengers}</span></p>
          <div className="mt-2"><LoadBar booked={trip.booked_seats} total={trip.maximum_passengers} /></div>
        </div>
        <div className="rounded-3xl bg-white p-5 ring-1 ring-asphalt/8">
          <p className="text-xs font-bold uppercase tracking-wider text-slate">Checked in</p>
          <p className="mt-1 font-display text-3xl font-bold text-asphalt">{manifest.checked_in_count}<span className="text-base text-slate">/{manifest.passenger_count}</span></p>
          <p className="mt-1 text-xs text-slate">Check-in {dateTime(trip.check_in_opens_at)} – {dateTime(trip.check_in_closes_at).split(', ')[1]}</p>
        </div>
        <div className="rounded-3xl bg-white p-5 ring-1 ring-asphalt/8">
          <p className="text-xs font-bold uppercase tracking-wider text-slate">Awaiting payment</p>
          <p className="mt-1 font-display text-3xl font-bold text-asphalt">{manifest.awaiting_payment_count}</p>
          <p className="mt-1 text-xs text-slate">Sales close {dateTime(trip.booking_deadline)}</p>
        </div>
        <div className="rounded-3xl bg-white p-5 ring-1 ring-asphalt/8">
          <p className="text-xs font-bold uppercase tracking-wider text-slate">Adult fare</p>
          <p className="mt-1 font-display text-3xl font-bold text-asphalt">{naira(trip.fare?.adult_fare)}</p>
          <p className="mt-1 text-xs text-slate">{trip.available_booking_types.includes('private') ? 'Seats and whole-vehicle hire' : 'Seats only'}</p>
        </div>
      </div>

      {trip.notes && (
        <Notice tone="info">
          <strong>Notes:</strong> {trip.notes}
        </Notice>
      )}

      {/* Manifest */}
      <Panel
        title={`Passenger manifest · ${manifest.passenger_count}`}
        padded={false}
        actions={
          passengers.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => window.print()} className="print:hidden">
              <Printer size={15} aria-hidden="true" /> Print
            </Button>
          )
        }
      >
        {passengers.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={Users} title="No paid passengers yet" note="Passengers show here once their payment goes through." />
          </div>
        ) : (
          <Table head={['Seat', 'Passenger', 'Phone', 'Booking', 'Contact', 'Check-in']}>
            {passengers.map((p) => (
              <tr key={p.id}>
                <td className={`${td} font-display text-base font-bold text-asphalt`}>{p.seat_number || '—'}</td>
                <td className={td}>
                  <span className="block font-semibold text-asphalt">{p.name}</span>
                  <span className="block text-xs text-slate">
                    {CATEGORY[p.category] || p.category}
                    {p.special_assistance ? ` · Needs: ${p.special_assistance}` : ''}
                  </span>
                </td>
                <td className={`${td} font-mono`}>{p.phone_number}</td>
                <td className={td}>
                  <span className="block font-mono text-xs font-bold text-asphalt">{p.booking.reference}</span>
                  <span className="block text-xs text-slate">{p.booking.is_guest ? 'Guest' : 'Account'}</span>
                </td>
                <td className={td}>
                  <span className="block text-asphalt">{p.booking.contact_name}</span>
                  <span className="block font-mono text-xs text-slate">{p.booking.contact_phone}</span>
                </td>
                <td className={td}><StatusPill status={p.check_in_status} /></td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      {canEdit && (
        <>
          <EditTripForm open={modal === 'edit'} trip={trip} booked={trip.booked_seats} onClose={() => setModal(null)} onSaved={done} />
          <CancelTripForm
            open={modal === 'cancel'}
            trip={trip}
            paidBookings={manifest.bookings.length}
            onClose={() => setModal(null)}
            onSaved={done}
          />
        </>
      )}
    </div>
  );
}
