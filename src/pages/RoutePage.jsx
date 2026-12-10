import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Armchair, Bus, ChevronRight, Clock, Flag, MapPin, Route as RouteIcon } from 'lucide-react';
import { getRoute } from '../api/routes';
import usePageMeta from '../hooks/usePageMeta';
import { cityPhoto, img } from '../constants/images';
import { formatDuration, localDate, nearText } from '../utils/places';
import { naira } from '../utils/seo';
import { routeDescription, routeFaqs, routeJsonLd, routeTitle, searchHref } from '../utils/routeContent';

const dayLabel = (dateStr) => {
  if (dateStr === localDate()) return 'Today';
  if (dateStr === localDate(1)) return 'Tomorrow';
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' });
};

// Departures shown before "Show more".
const FIRST_TRIPS = 8;

function groupByDay(trips) {
  const days = new Map();
  trips.forEach((t) => days.set(t.date, [...(days.get(t.date) || []), t]));
  return [...days.entries()];
}

function RouteSkeleton() {
  return (
    <div className="px-3 pb-6 pt-4 sm:px-6" aria-busy="true">
      <div className="mx-auto max-w-6xl rounded-[32px] bg-asphalt px-6 py-12 sm:px-10">
        <div className="skeleton h-4 w-24 rounded-lg opacity-30" />
        <div className="skeleton mt-4 h-12 w-2/3 rounded-lg opacity-30" />
        <div className="skeleton mt-5 h-8 w-80 max-w-full rounded-full opacity-30" />
      </div>
      <div className="mx-auto mt-8 grid max-w-6xl gap-4 lg:grid-cols-[1fr_340px]">
        <div className="h-72 rounded-3xl bg-white ring-1 ring-asphalt/8"><div className="skeleton m-6 h-6 w-40 rounded-lg" /></div>
        <div className="h-72 rounded-3xl bg-white ring-1 ring-asphalt/8"><div className="skeleton m-6 h-6 w-32 rounded-lg" /></div>
      </div>
    </div>
  );
}

export default function RoutePage() {
  const { slug } = useParams();
  const [route, setRoute] = useState(null);
  const [state, setState] = useState('loading');
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let live = true;
    setState('loading');
    setShowAll(false);
    getRoute(slug)
      .then((res) => {
        if (!live) return;
        setRoute(res.data);
        setState('ready');
      })
      .catch((err) => live && setState(err.status === 404 ? 'missing' : 'error'));
    return () => {
      live = false;
    };
  }, [slug]);

  usePageMeta(
    route && state === 'ready'
      ? {
          title: routeTitle(route),
          description: routeDescription(route),
          image: img(cityPhoto(route.to.name), 1200, 630),
          path: `/routes/${route.slug}`,
          jsonLd: routeJsonLd(route),
        }
      : { title: 'Bus routes | TASHA', noindex: state === 'missing' }
  );

  if (state === 'loading') return <RouteSkeleton />;

  if (state !== 'ready') {
    const missing = state === 'missing';
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <RouteIcon size={36} className="mx-auto text-sky" aria-hidden="true" />
        <h1 className="mt-4 font-display text-3xl font-bold text-asphalt">
          {missing ? "We don't run this route yet" : "This route didn't load"}
        </h1>
        <p className="mt-2 text-[15px] text-slate">
          {missing ? 'See the routes we run today, or search for another trip.' : 'Check your connection and try again.'}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          {missing ? (
            <Link to="/routes" className="inline-flex items-center gap-2 rounded-full bg-rose px-6 py-3 text-sm font-bold text-white hover:bg-rose-dark">
              All routes <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <button type="button" onClick={() => window.location.reload()} className="cursor-pointer rounded-full bg-rose px-6 py-3 text-sm font-bold text-white hover:bg-rose-dark">
              Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const from = route.from.name;
  const to = route.to.name;
  const firstTrip = route.upcoming[0];
  const faqs = routeFaqs(route);
  const shown = showAll ? route.upcoming : route.upcoming.slice(0, FIRST_TRIPS);

  return (
    <div className="px-3 pb-6 pt-4 sm:px-6">
      {/* Banner */}
      <section className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-asphalt px-6 py-10 text-white sm:px-10 sm:py-14">
        <img src={img(cityPhoto(to), 1600, 600)} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-45" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-asphalt via-asphalt/85 to-asphalt/30" aria-hidden="true" />

        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm font-semibold text-white/70">
          <Link to="/" className="hover:text-white">Home</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to="/routes" className="hover:text-white">Bus routes</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span className="text-white" aria-current="page">{from} to {to}</span>
        </nav>

        <h1 className="mt-4 font-display text-4xl font-bold leading-tight sm:text-6xl">
          {from} to {to} bus
        </h1>
        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm font-semibold">
          <span className="rounded-full bg-rose px-3.5 py-1.5">From {naira(route.price_from)}</span>
          {route.duration_mins && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 ring-1 ring-white/20">
              <Clock size="1.05em" aria-hidden="true" /> About {formatDuration(route.duration_mins)}
            </span>
          )}
          {route.distance_km && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 ring-1 ring-white/20">
              <RouteIcon size="1.05em" aria-hidden="true" /> {Math.round(route.distance_km)} km
            </span>
          )}
        </div>
        <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/80">
          Book your seat online, pick where you sit and show your ticket on your phone at the terminal.
        </p>
        <Link
          to={searchHref(route, firstTrip?.date || localDate())}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-rose px-6 py-3 text-sm font-bold text-white transition-[background-color,transform] duration-200 ease-(--ease-out) hover:-translate-y-px hover:bg-rose-dark"
        >
          {firstTrip ? `See seats for ${dayLabel(firstTrip.date).toLowerCase()}` : 'Search this route'} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>

      <div className="mx-auto mt-8 grid max-w-6xl gap-6 lg:grid-cols-[1fr_340px]">
        {/* Departures */}
        <section aria-labelledby="departures-heading" className="rounded-3xl bg-white p-6 ring-1 ring-asphalt/8 sm:p-8">
          <h2 id="departures-heading" className="font-display text-2xl font-bold text-asphalt">Next departures</h2>
          {route.upcoming.length === 0 ? (
            <div className="mt-5 rounded-xl border-2 border-dashed border-asphalt/15 p-8 text-center">
              <Bus size={28} className="mx-auto text-sky" aria-hidden="true" />
              <p className="mt-3 font-bold text-asphalt">No trips on sale for the next two weeks</p>
              <p className="mt-1 text-sm text-slate">New trips are added often. Search another date or check back soon.</p>
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              {groupByDay(shown).map(([date, trips]) => (
                <div key={date}>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-slate">{dayLabel(date)}</h3>
                  <ul className="mt-2 divide-y divide-asphalt/8">
                    {trips.map((t) => (
                      <li key={`${t.date}-${t.time}-${t.terminal}`}>
                        <Link
                          to={searchHref(route, t.date)}
                          className="group -mx-3 flex items-center gap-4 rounded-xl px-3 py-3 transition-colors hover:bg-paper-dim"
                        >
                          <span className="font-display text-2xl font-bold tabular-nums text-asphalt">{t.time}</span>
                          <span className="min-w-0 flex-1 text-sm">
                            <span className="block truncate font-semibold text-asphalt">{t.terminal || from}</span>
                            <span className={`inline-flex items-center gap-1 font-semibold ${t.seats_left <= 3 ? 'text-rose' : 'text-slate'}`}>
                              <Armchair size="1em" aria-hidden="true" />
                              {t.seats_left === 0 ? 'Full' : `${t.seats_left} ${t.seats_left === 1 ? 'seat' : 'seats'} left`}
                              {t.vehicle && <span className="text-slate"> · {t.vehicle}</span>}
                            </span>
                          </span>
                          <span className="font-display text-lg font-bold tabular-nums text-asphalt">{naira(t.price)}</span>
                          <ChevronRight size={18} className="text-slate transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {route.upcoming.length > shown.length && (
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className="w-full cursor-pointer rounded-full bg-paper-dim px-5 py-3 text-sm font-bold text-asphalt transition-colors hover:bg-sky-soft hover:text-danfo"
                >
                  Show {route.upcoming.length - shown.length} more departures
                </button>
              )}
            </div>
          )}
        </section>

        {/* Terminals */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <section aria-labelledby="terminals-heading" className="rounded-3xl bg-white p-6 ring-1 ring-asphalt/8">
            <h2 id="terminals-heading" className="font-display text-xl font-bold text-asphalt">Where you board and arrive</h2>
            <dl className="mt-4 space-y-4 text-sm">
              {route.boarding_terminals.map((t) => (
                <div key={`b-${t.name}`} className="flex gap-2.5">
                  <MapPin size={16} className="mt-0.5 shrink-0 text-danfo" aria-hidden="true" />
                  <div>
                    <dt className="font-bold text-asphalt">Board at {t.name}</dt>
                    <dd className="text-slate">{t.address}{t.landmark && ` (${nearText(t.landmark)})`}</dd>
                  </div>
                </div>
              ))}
              {route.dropoff_terminals.map((t) => (
                <div key={`d-${t.name}`} className="flex gap-2.5">
                  <Flag size={16} className="mt-0.5 shrink-0 text-danfo" aria-hidden="true" />
                  <div>
                    <dt className="font-bold text-asphalt">Arrive at {t.name}</dt>
                    <dd className="text-slate">{t.address}{t.landmark && ` (${nearText(t.landmark)})`}</dd>
                  </div>
                </div>
              ))}
              {!route.boarding_terminals.length && !route.dropoff_terminals.length && (
                <p className="text-slate">Terminal details show on your ticket.</p>
              )}
            </dl>
          </section>

          {route.more_from_city.length > 0 && (
            <section aria-labelledby="more-heading" className="rounded-3xl bg-white p-6 ring-1 ring-asphalt/8">
              <h2 id="more-heading" className="font-display text-xl font-bold text-asphalt">More buses from {from}</h2>
              <ul className="mt-3 divide-y divide-asphalt/8 text-sm">
                {route.more_from_city.map((r) => (
                  <li key={r.slug}>
                    <Link to={`/routes/${r.slug}`} className="flex items-center justify-between py-3 font-semibold text-asphalt hover:text-danfo">
                      <span>{from} to {r.to.name}</span>
                      <span className="tabular-nums text-slate">from {naira(r.price_from)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {/* FAQ */}
      <section aria-labelledby="faq-heading" className="mx-auto mt-6 max-w-6xl rounded-3xl bg-white p-6 ring-1 ring-asphalt/8 sm:p-8">
        <h2 id="faq-heading" className="font-display text-2xl font-bold text-asphalt">{from} to {to}: common questions</h2>
        <div className="mt-4 divide-y divide-asphalt/8">
          {faqs.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-asphalt">
                {f.q}
                <ChevronRight size={18} className="shrink-0 text-slate transition-transform duration-200 group-open:rotate-90" aria-hidden="true" />
              </summary>
              <p className="mt-2 text-[15px] leading-relaxed text-slate">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
