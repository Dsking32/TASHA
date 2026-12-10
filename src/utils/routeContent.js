// Wording and structured data for the public route pages. Shared by the
// React pages and the build-time prerender script, so search engines and
// people see the same answers.
import { formatDuration } from './places.js';
import { naira, routeDescription, routeTitle, SITE_URL } from './seo.js';

export { routeTitle, routeDescription };

const list = (items) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

/** Short questions people search for, answered from live data. */
export function routeFaqs(r) {
  const from = r.from.name;
  const to = r.to.name;
  const faqs = [
    {
      q: `How much is a bus ticket from ${from} to ${to}?`,
      a: `Seats start from ${naira(r.price_from)} per adult${r.service_charge ? `, plus a ${naira(r.service_charge)} service charge at checkout` : ''}. You pay online with Paystack when you book.`,
    },
  ];
  if (r.duration_mins) {
    faqs.push({
      q: `How long is the bus trip from ${from} to ${to}?`,
      a: `About ${formatDuration(r.duration_mins)}${r.distance_km ? ` for roughly ${Math.round(r.distance_km)} km` : ''}, depending on traffic and stops.`,
    });
  }
  if (r.boarding_terminals?.length) {
    faqs.push({
      q: `Where does the ${from} to ${to} bus leave from?`,
      a: `${list(r.boarding_terminals.map((t) => `${t.name} (${t.address})`))}. Arrive at least 15 minutes before departure to check in.`,
    });
  }
  if (r.usual_times?.length) {
    faqs.push({
      q: `What time do buses leave ${from} for ${to}?`,
      a: `Buses usually leave at ${list(r.usual_times)}. Check the dates below for the trips on sale now.`,
    });
  }
  faqs.push({
    q: 'Do I need to print my ticket?',
    a: 'No. Show the ticket on your phone at the terminal. You can also open it later from Manage booking with your booking reference.',
  });
  return faqs;
}

/** schema.org data: breadcrumbs, the trip and the FAQ. */
export function routeJsonLd(r) {
  const url = `${SITE_URL}/routes/${r.slug}`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Bus routes', item: `${SITE_URL}/routes` },
        { '@type': 'ListItem', position: 3, name: `${r.from.name} to ${r.to.name}`, item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BusTrip',
      name: `${r.from.name} to ${r.to.name}`,
      url,
      provider: { '@type': 'Organization', name: 'TASHA Nigeria Limited', url: SITE_URL },
      departureBusStop: r.boarding_terminals?.[0]
        ? { '@type': 'BusStation', name: r.boarding_terminals[0].name, address: r.boarding_terminals[0].address }
        : { '@type': 'BusStation', name: r.from.name },
      arrivalBusStop: r.dropoff_terminals?.[0]
        ? { '@type': 'BusStation', name: r.dropoff_terminals[0].name, address: r.dropoff_terminals[0].address }
        : { '@type': 'BusStation', name: r.to.name },
      offers: { '@type': 'Offer', price: r.price_from, priceCurrency: 'NGN', url },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: routeFaqs(r).map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ];
}

/** The search link for a route on a given day. */
export const searchHref = (r, date) =>
  `/search?departure_location_id=${r.from.id}&arrival_location_id=${r.to.id}&departure_date=${date}&booking_type=individual&passenger_count=1`;
