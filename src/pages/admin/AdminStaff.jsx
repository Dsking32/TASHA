import { useState } from 'react';
import { Pencil, UserPlus, Users } from 'lucide-react';
import { createStaff, fetchLocations, fetchStaff, updateStaff } from '../../api/admin';
import { useAdminAuth } from '../../context/AdminAuthContext';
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
  Select,
  SkeletonRows,
  StatusPill,
  Table,
  td,
} from '../../components/admin/ui';

const ROLES = [
  ['admin', 'Admin', 'Everything, including staff and the activity log'],
  ['operations', 'Operations', 'Trips, fleet, routes and fares'],
  ['support', 'Support', 'Can see trips and manifests, changes nothing'],
];

function RoleHelp() {
  return (
    <ul className="space-y-1.5 rounded-xl bg-paper-dim px-4 py-3 text-sm">
      {ROLES.map(([value, label, note]) => (
        <li key={value}>
          <strong className="text-asphalt">{label}:</strong> <span className="text-slate">{note}</span>
        </li>
      ))}
    </ul>
  );
}

function AddStaffForm({ open, cities, onClose, onSaved }) {
  const blank = { first_name: '', last_name: '', email: '', phone_number: '', role: 'operations', branch_id: '', password: '' };
  const form = useForm(blank);
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) form.reset(blank);
  }

  const save = async (e) => {
    e.preventDefault();
    const res = await form.submit((v) => createStaff({ ...v, branch_id: v.branch_id || null }));
    if (res) onSaved(res.message);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a staff member"
      subtitle="They sign in at /admin/login with this email and password."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="staff-form" loading={form.saving}>Add staff member</Button>
        </>
      }
    >
      <form id="staff-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <Input label="First name" {...form.bind('first_name')} required autoComplete="off" />
        <Input label="Last name" {...form.bind('last_name')} required autoComplete="off" />
        <Input label="Work email" type="email" {...form.bind('email')} required autoComplete="off" />
        <Input label="Phone number" type="tel" {...form.bind('phone_number')} required autoComplete="off" />
        <Select label="Role" {...form.bind('role')}>
          {ROLES.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </Select>
        <Select label="Branch" {...form.bind('branch_id')} hint="Optional. Where they mostly work.">
          <option value="">All branches</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
        <div className="sm:col-span-2">
          <Input
            label="First password"
            type="password"
            {...form.bind('password')}
            required
            autoComplete="new-password"
            hint="At least 8 characters with letters and numbers. Share it privately; they can change it with Forgot password."
          />
        </div>
        <div className="sm:col-span-2"><RoleHelp /></div>
        {form.formError && <div className="sm:col-span-2"><Notice tone="error">{form.formError}</Notice></div>}
      </form>
    </Modal>
  );
}

function EditStaffForm({ member, cities, onClose, onSaved }) {
  const initial = member ? { role: member.role, status: member.status, branch_id: member.branch?.id ?? '' } : {};
  const form = useForm(initial);
  const [openedFor, setOpenedFor] = useState(null);
  if ((member?.id ?? null) !== openedFor) {
    setOpenedFor(member?.id ?? null);
    if (member) form.reset(initial);
  }

  const save = async (e) => {
    e.preventDefault();
    const res = await form.submit((v) => updateStaff(member.id, { ...v, branch_id: v.branch_id || null }));
    if (res) onSaved(res.message);
  };

  return (
    <Modal
      open={!!member}
      onClose={onClose}
      title={member ? `Edit ${member.name}` : ''}
      subtitle={member?.email}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="edit-staff-form" loading={form.saving}>Save</Button>
        </>
      }
    >
      <form id="edit-staff-form" onSubmit={save} className="grid gap-4">
        <Select label="Role" {...form.bind('role')}>
          {ROLES.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </Select>
        <Select label="Branch" {...form.bind('branch_id')}>
          <option value="">All branches</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
        <Select label="Access" {...form.bind('status')} hint="Suspending signs them out everywhere straight away">
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </Select>
        <RoleHelp />
        {form.formError && <Notice tone="error">{form.formError}</Notice>}
      </form>
    </Modal>
  );
}

export default function AdminStaff() {
  const { staff: me } = useAdminAuth();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const list = useAdminQuery(() => fetchStaff({ per_page: 100 }), [], (d) => d.items);
  const cities = useAdminQuery(fetchLocations, [], (d) => d.locations.filter((c) => c.status === 'active'));

  const saved = (msg) => {
    setAdding(false);
    setEditing(null);
    setNotice(msg);
    list.reload();
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Staff"
        title="Who can sign in"
        subtitle="Give each person their own account so the activity log shows who did what."
        actions={
          <Button onClick={() => setAdding(true)}>
            <UserPlus size={16} aria-hidden="true" /> Add staff
          </Button>
        }
      />
      {notice && <Notice onClose={() => setNotice('')}>{notice}</Notice>}

      <Panel padded={false}>
        {list.loading && !list.data && <div className="p-6"><SkeletonRows /></div>}
        {list.error && <div className="p-6"><ErrorState message={list.error} onRetry={list.reload} /></div>}
        {list.data && list.data.length === 0 && (
          <div className="p-6"><EmptyState icon={Users} title="No staff yet" /></div>
        )}
        {list.data && list.data.length > 0 && (
          <Table head={['Name', 'Contact', 'Role', 'Branch', 'Access', '']}>
            {list.data.map((m) => (
              <tr key={m.id} className="transition-colors hover:bg-paper-dim/60">
                <td className={td}>
                  <span className="block font-semibold text-asphalt">
                    {m.name} {m.id === me.id && <span className="ml-1 text-xs font-bold text-rose">You</span>}
                  </span>
                </td>
                <td className={td}>
                  <span className="block text-asphalt">{m.email}</span>
                  <span className="block font-mono text-xs text-slate">{m.phone_number}</span>
                </td>
                <td className={`${td} font-semibold text-asphalt`}>{m.role_label}</td>
                <td className={`${td} text-slate`}>{m.branch?.name || 'All'}</td>
                <td className={td}><StatusPill status={m.status} /></td>
                <td className={`${td} text-right`}>
                  {m.id !== me.id && <IconButton icon={Pencil} label={`Edit ${m.name}`} onClick={() => setEditing(m)} />}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <AddStaffForm open={adding} cities={cities.data || []} onClose={() => setAdding(false)} onSaved={saved} />
      <EditStaffForm member={editing} cities={cities.data || []} onClose={() => setEditing(null)} onSaved={saved} />
    </div>
  );
}
