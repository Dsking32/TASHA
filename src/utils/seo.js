// Shared SEO values. The prerender script (scripts/prerender.mjs) uses the
// same wording so the HTML search engines see matches what the app shows.
// import.meta.env exists in the app; the prerender script runs in Node and
// passes the same value through process.env.
const env = import.meta.env || globalThis.process?.env || {};
export const SITE_URL = (env.VITE_SITE_URL || 'https://tasha-wurj.onrender.com').replace(/\/$/, '');

export const DEFAULT_META = {
  title: 'TASHA — Book intercity bus tickets in Nigeria',
  description: 'Search, book and pay for intercity bus seats across Nigeria. Pick your seat, pay with Paystack and show your ticket on your phone.',
  image: `${SITE_URL}/og-image.png`,
};

export const naira = (v) => `₦${Number(v).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`;

export const routeTitle = (r) => `${r.from.name} to ${r.to.name} bus: price, times and tickets | TASHA`;

export function routeDescription(r) {
  const hours = r.duration_mins ? ` The trip takes about ${Math.round(r.duration_mins / 60)} hours.` : '';
  return `Book a ${r.from.name} to ${r.to.name} bus seat from ${naira(r.price_from)}.${hours} Choose your seat, pay online and show your ticket on your phone.`;
}
