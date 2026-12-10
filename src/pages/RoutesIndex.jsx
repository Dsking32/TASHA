import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Route as RouteIcon } from 'lucide-react';
import { listRoutes } from '../api/routes';
import usePageMeta from '../hooks/usePageMeta';
import PageHeader from '../components/ui/PageHeader';
import { formatDuration } from '../utils/places';
import { naira } from '../utils/seo';

export default function RoutesIndex() {
  const [routes, setRoutes] = useState([]);
  const [state, setState] = useState('loading');

  useEffect(() => {
    listRoutes()
      .then((res) => {
        setRoutes(res.data || []);
        setState('ready');
      })
      .catch(() => setState('error'));
  }, []);

  usePageMeta({
    title: 'Bus routes and ticket prices in Nigeria | TASHA',
    description: 'Every intercity bus route TASHA runs, with ticket prices, journey times and terminals. Book your seat online and travel with your ticket on your phone.',
    path: '/routes',
  });

  // Group by the city people leave from.
  const byCity = useMemo(() => {
    const groups = new Map();
    routes.forEach((r) => groups.set(r.from.name, [...(groups.get(r.from.name) || []), r]));
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [routes]);

  return (
    <div className="mx-auto max-w-6xl px-6 pb-6 pt-10 sm:pt-14">
      <PageHeader
        eyebrow="Bus routes"
        title="Where we go"
        subtitle="Ticket prices, journey times and terminals for every route. Prices are per adult seat."
      />

      <div className="mt-10" aria-live="polite" aria-busy={state === 'loading'}>
        {state === 'loading' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-3xl bg-white p-6 ring-1 ring-asphalt/8">
                <div className="skeleton h-6 w-2/3 rounded-lg" />
                <div className="skeleton mt-4 h-4 w-1/3 rounded-lg" />
              </div>
            ))}
          </div>
        )}

        {state === 'error' && (
          <div role="alert" className="rounded-3xl bg-alert-soft p-6 text-[15px] font-semibold text-alert">
            Routes didn't load. Check your connection and refresh the page.
          </div>
        )}

        {state === 'ready' && routes.length === 0 && (
          <div className="rounded-3xl border-2 border-dashed border-asphalt/15 bg-white p-10 text-center">
            <RouteIcon size={36} className="mx-auto text-sky" aria-hidden="true" />
            <p className="mt-4 font-display text-2xl font-bold text-asphalt">Routes are on the way</p>
            <p className="mt-2 text-[15px] text-slate">We're adding routes and prices. Check back soon.</p>
          </div>
        )}

        {state === 'ready' &&
          byCity.map(([city, list]) => (
            <section key={city} className="mb-10" aria-labelledby={`from-${city}`}>
              <h2 id={`from-${city}`} className="font-display text-2xl font-bold text-asphalt">From {city}</h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((r) => (
                  <li key={r.slug}>
                    <Link
                      to={`/routes/${r.slug}`}
                      className="group flex h-full flex-col rounded-3xl bg-white p-6 ring-1 ring-asphalt/8 transition-[box-shadow,transform] duration-300 ease-(--ease-out) hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-30px_rgba(10,31,60,0.5)]"
                    >
                      <span className="font-display text-xl font-bold text-asphalt">
                        {r.from.name} to {r.to.name}
                      </span>
                      <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate">
                        {r.duration_mins ? (
                          <>
                            <Clock size="1em" aria-hidden="true" /> About {formatDuration(r.duration_mins)}
                          </>
                        ) : (
                          r.to.state
                        )}
                      </span>
                      <span className="mt-6 flex items-end justify-between">
                        <span>
                          <span className="block text-xs font-semibold text-slate">From</span>
                          <span className="font-display text-2xl font-bold tabular-nums text-asphalt">{naira(r.price_from)}</span>
                        </span>
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-rose text-white transition-transform duration-200 group-hover:translate-x-0.5">
                          <ArrowRight size={18} aria-hidden="true" />
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </div>
  );
}
