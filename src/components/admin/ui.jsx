import { useEffect, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import Button from '../ui/Button';

/* Small building blocks shared by the admin screens. They follow the same
   tokens as the passenger site: 12px inputs, 24px cards, pills for status. */

const STATUS = {
  // trips
  draft: ['Draft', 'bg-asphalt/8 text-slate'],
  published: ['On sale', 'bg-signal-soft text-signal'],
  closed: ['Sales stopped', 'bg-sky-soft text-danfo-dark'],
  completed: ['Completed', 'bg-asphalt/8 text-asphalt'],
  cancelled: ['Cancelled', 'bg-alert-soft text-alert'],
  // network, fleet, staff
  active: ['Active', 'bg-signal-soft text-signal'],
  inactive: ['Inactive', 'bg-asphalt/8 text-slate'],
  approved: ['In service', 'bg-signal-soft text-signal'],
  maintenance: ['Maintenance', 'bg-rose-soft text-rose-dark'],
  retired: ['Retired', 'bg-asphalt/8 text-slate'],
  suspended: ['Suspended', 'bg-alert-soft text-alert'],
  // bookings and check-in
  confirmed: ['Paid', 'bg-signal-soft text-signal'],
  pending_payment: ['Awaiting payment', 'bg-sky-soft text-danfo-dark'],
  checked_in: ['Checked in', 'bg-signal-soft text-signal'],
  not_open: ['Not checked in', 'bg-asphalt/8 text-slate'],
  open: ['Not checked in', 'bg-asphalt/8 text-slate'],
};

export function StatusPill({ status, className = '' }) {
  const [label, style] = STATUS[status] || [status, 'bg-asphalt/8 text-slate'];
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${style} ${className}`}>
      {label}
    </span>
  );
}

export function AdminPageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <span className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-rose">
            <span className="h-2 w-2 rounded-full bg-rose" aria-hidden="true" />
            {eyebrow}
          </span>
        )}
        <h1 className="mt-1.5 font-display text-3xl font-bold leading-tight text-asphalt sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-slate">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, actions, children, className = '', padded = true }) {
  return (
    <section className={`rounded-3xl bg-white ring-1 ring-asphalt/8 shadow-[0_18px_40px_-28px_rgba(10,31,60,0.35)] ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-asphalt/8 px-5 py-4 sm:px-6">
          {title && <h2 className="font-display text-lg font-bold text-asphalt">{title}</h2>}
          {actions}
        </div>
      )}
      <div className={padded ? 'p-5 sm:p-6' : ''}>{children}</div>
    </section>
  );
}

const inputClass =
  'w-full rounded-xl border bg-paper-dim px-4 py-3 text-[15px] font-medium text-asphalt placeholder:text-slate/60 transition-[border-color,background-color,box-shadow] duration-200 ease-(--ease-in-out) focus:border-danfo focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky/20 disabled:cursor-not-allowed disabled:opacity-60';

function FieldShell({ label, hint, error, children }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-[13px] font-bold text-asphalt">{label}</span>}
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs font-semibold text-alert">{error}</span>
      ) : (
        hint && <span className="mt-1.5 block text-xs text-slate">{hint}</span>
      )}
    </label>
  );
}

export function Input({ label, hint, error, className = '', ...props }) {
  return (
    <FieldShell label={label} hint={hint} error={error}>
      <input className={`${inputClass} ${error ? 'border-alert bg-alert-soft/40' : 'border-transparent'} ${className}`} {...props} />
    </FieldShell>
  );
}

export function Select({ label, hint, error, children, className = '', ...props }) {
  return (
    <FieldShell label={label} hint={hint} error={error}>
      <select className={`${inputClass} cursor-pointer ${error ? 'border-alert bg-alert-soft/40' : 'border-transparent'} ${className}`} {...props}>
        {children}
      </select>
    </FieldShell>
  );
}

export function TextArea({ label, hint, error, className = '', ...props }) {
  return (
    <FieldShell label={label} hint={hint} error={error}>
      <textarea rows={3} className={`${inputClass} resize-y ${error ? 'border-alert bg-alert-soft/40' : 'border-transparent'} ${className}`} {...props} />
    </FieldShell>
  );
}

/** Segmented control, same look as the booking-type switch on the passenger side. */
export function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={`inline-flex flex-wrap gap-1 rounded-full bg-paper-dim p-1 ${className}`} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-200 ${
            value === o.value ? 'bg-white text-asphalt shadow-sm ring-1 ring-asphalt/8' : 'text-slate hover:text-asphalt'
          }`}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 text-xs font-bold text-slate">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Notice({ tone = 'success', children, onClose }) {
  const tones = {
    success: 'bg-signal-soft text-signal',
    error: 'bg-alert-soft text-alert',
    info: 'bg-sky-soft text-danfo-dark',
  };
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex items-start justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${tones[tone]}`}>
      <span>{children}</span>
      {onClose && (
        <button type="button" onClick={onClose} className="cursor-pointer opacity-70 hover:opacity-100" aria-label="Dismiss">
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, note, action }) {
  return (
    <div className="flex flex-col items-center rounded-3xl bg-paper-dim px-6 py-12 text-center">
      {Icon && (
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-danfo ring-1 ring-asphalt/8">
          <Icon size={22} aria-hidden="true" />
        </span>
      )}
      <p className="mt-4 font-display text-lg font-bold text-asphalt">{title}</p>
      {note && <p className="mt-1 max-w-sm text-sm text-slate">{note}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center rounded-3xl bg-alert-soft/60 px-6 py-10 text-center">
      <AlertTriangle className="text-alert" size={24} aria-hidden="true" />
      <p className="mt-3 font-semibold text-asphalt">{message || "Couldn't load this."}</p>
      {onRetry && (
        <Button variant="ghost" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function SkeletonRows({ rows = 4, className = 'h-14' }) {
  return (
    <div className="space-y-2.5">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`skeleton rounded-xl ${className}`} />
      ))}
    </div>
  );
}

/**
 * Centered dialog on desktop, bottom sheet on phones. Closes on Escape and
 * on backdrop click; focus starts on the first field.
 */
export function Modal({ open, title, subtitle, onClose, children, footer, size = 'md' }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    const first = panelRef.current?.querySelector('input, select, textarea');
    first?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  const widths = { md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-[fade-in_0.2s_var(--ease-out)_both] bg-asphalt/50 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={panelRef}
        className={`relative flex max-h-[92vh] w-full animate-[fade-up_0.3s_var(--ease-out)_both] flex-col rounded-t-3xl bg-white shadow-[0_30px_80px_-30px_rgba(10,31,60,0.6)] sm:rounded-3xl ${widths[size]}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-asphalt/8 px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-display text-xl font-bold text-asphalt">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-slate">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="-mr-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate hover:bg-paper-dim hover:text-asphalt" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-asphalt/8 px-5 py-4 sm:px-6">{footer}</div>}
      </div>
    </div>
  );
}

/** Small round icon button for row actions. */
export function IconButton({ icon: Icon, label, className = '', ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate transition-colors hover:bg-paper-dim hover:text-asphalt disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      {...props}
    >
      <Icon size={17} aria-hidden="true" />
    </button>
  );
}

/** Table wrapper: scrolls sideways on phones instead of squashing columns. */
export function Table({ head, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-asphalt/8 text-xs font-bold uppercase tracking-wider text-slate">
            {head.map((h, i) => (
              <th key={i} className={`px-5 py-3 font-bold first:pl-6 last:pr-6 ${h.className || ''}`}>
                {h.label ?? h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-asphalt/6">{children}</tbody>
      </table>
    </div>
  );
}

export const td = 'px-5 py-3.5 align-middle first:pl-6 last:pr-6';

/** Booked seats against capacity, as a thin bar. */
export function LoadBar({ booked, total }) {
  const pct = total ? Math.min(100, Math.round((booked / total) * 100)) : 0;
  return (
    <div className="flex items-center gap-2.5">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-asphalt/8">
        <div
          className={`h-full rounded-full transition-[width] duration-700 ease-(--ease-out) ${pct >= 100 ? 'bg-rose' : 'bg-danfo'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="font-mono text-xs font-bold text-asphalt">
        {booked}/{total}
      </span>
    </div>
  );
}
