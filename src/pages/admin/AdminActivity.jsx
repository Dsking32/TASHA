import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { fetchActivity } from '../../api/admin';
import useAdminQuery from '../../hooks/useAdminQuery';
import Button from '../../components/ui/Button';
import { AdminPageHeader, EmptyState, ErrorState, Panel, Segmented, SkeletonRows } from '../../components/admin/ui';
import { dateTime } from '../../utils/adminFormat';

const FILTERS = [
  { value: '', label: 'Everything' },
  { value: 'schedule', label: 'Trips' },
  { value: 'vehicle', label: 'Fleet' },
  { value: 'route', label: 'Routes' },
  { value: 'fare', label: 'Fares' },
  { value: 'staff', label: 'Staff' },
];

const FIELD_LABELS = {
  status: 'Status',
  adult_fare: 'Adult fare',
  child_fare: 'Child fare',
  service_charge: 'Service charge',
  reschedule_fee: 'Change-of-date fee',
  departure_time: 'Departs',
  departure_date: 'Date',
  maximum_passengers: 'Seats on sale',
  vehicle_id: 'Vehicle',
  role: 'Role',
  name: 'Name',
  notes: 'Notes',
  reason: 'Reason',
  premium_seat_fee: 'Front seat extra',
};

/** Turns the stored change set into short "Field: old → new" lines. */
function changeLines(changes) {
  if (!changes) return [];
  return Object.entries(changes)
    .filter(([key]) => key !== 'references' && !key.endsWith('_at'))
    .map(([key, value]) => {
      const label = FIELD_LABELS[key] || key.replaceAll('_', ' ');
      if (value && typeof value === 'object' && 'to' in value) {
        return `${label}: ${value.from ?? 'none'} → ${value.to ?? 'none'}`;
      }
      return `${label}: ${value}`;
    });
}

export default function AdminActivity() {
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);

  useEffect(() => {
    setPage(1);
    setItems([]);
  }, [action]);

  const { data, error, loading, reload } = useAdminQuery(
    () => fetchActivity({ page, per_page: 30, ...(action ? { action } : {}) }),
    [action, page]
  );

  useEffect(() => {
    if (data) setItems((prev) => (data.meta.current_page === 1 ? data.items : [...prev, ...data.items]));
  }, [data]);

  return (
    <div className="space-y-6">
      <AdminPageHeader eyebrow="Activity" title="Who changed what" subtitle="Every change made in the admin panel, newest first." />
      <Segmented options={FILTERS} value={action} onChange={setAction} />

      <Panel padded={false}>
        {loading && items.length === 0 && <div className="p-6"><SkeletonRows rows={6} /></div>}
        {error && <div className="p-6"><ErrorState message={error} onRetry={reload} /></div>}
        {!loading && !error && items.length === 0 && (
          <div className="p-6"><EmptyState icon={History} title="Nothing here yet" note="Changes staff make will be listed here." /></div>
        )}
        {items.length > 0 && (
          <ol className="divide-y divide-asphalt/6">
            {items.map((log) => {
              const lines = changeLines(log.changes);
              return (
                <li key={log.id} className="grid gap-1 px-5 py-4 sm:grid-cols-[150px_1fr] sm:gap-6 sm:px-6">
                  <time className="font-mono text-xs font-semibold text-slate sm:pt-0.5">{dateTime(log.created_at)}</time>
                  <div>
                    <p className="text-[15px] text-asphalt">
                      <strong>{log.user?.name || 'System'}</strong> {log.description.charAt(0).toLowerCase() + log.description.slice(1)}
                    </p>
                    {lines.length > 0 && (
                      <ul className="mt-1 space-y-0.5 text-sm text-slate">
                        {lines.map((l) => <li key={l}>{l}</li>)}
                      </ul>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Panel>

      {data && data.meta.current_page < data.meta.last_page && (
        <div className="flex justify-center">
          <Button variant="ghost" loading={loading} onClick={() => setPage((p) => p + 1)}>Show older</Button>
        </div>
      )}
    </div>
  );
}
