export const naira = (n) => {
  const num = Number(n);
  return `₦${Number.isFinite(num) ? num.toLocaleString('en-NG', { maximumFractionDigits: 0 }) : '0'}`;
};

/** "Tue 10 Dec" */
export const shortDate = (iso) =>
  iso ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '';

/** "Tuesday, 10 December 2026" */
export const longDate = (iso) =>
  iso ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';

/** "10 Dec, 14:05" */
export const dateTime = (iso) =>
  iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

export const todayIso = () => new Date().toLocaleDateString('en-CA');

export const addDaysIso = (iso, days) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-CA');
};

/** "2h 30m" */
export const duration = (mins) => {
  if (!mins) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return [h && `${h}h`, m && `${m}m`].filter(Boolean).join(' ');
};

/** First error message for a field from a 422 response. */
export const fieldError = (errors, key) => errors?.[key]?.[0];
