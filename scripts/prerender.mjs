// Runs after `vite build`. Writes, into dist/:
//   routes/index.html and routes/<slug>/index.html: real HTML for each route
//     page, with its own title, description, share preview, structured data
//     and readable content, so search engines and WhatsApp/Facebook previews
//     don't depend on JavaScript. React replaces the content once it loads.
//   sitemap.xml and robots.txt.
// If the API can't be reached, the build still succeeds with a sitemap of the
// fixed pages only, and a warning.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { loadEnv } from 'vite';

const env = loadEnv(process.env.NODE_ENV || 'production', process.cwd(), 'VITE_');
Object.assign(process.env, env);

const { SITE_URL, DEFAULT_META, naira } = await import('../src/utils/seo.js');
const { routeTitle, routeDescription, routeFaqs, routeJsonLd } = await import('../src/utils/routeContent.js');
const { formatDuration } = await import('../src/utils/places.js');
const { img, cityPhoto } = await import('../src/constants/images.js');

const API = (env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '');
const dist = new URL('../dist/', import.meta.url);
const template = await readFile(new URL('index.html', dist), 'utf8');

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function api(path) {
  const res = await fetch(`${API}${path}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return (await res.json()).data;
}

/** The built index.html with this page's head tags and body content. */
function page({ title, description, path, image = DEFAULT_META.image, jsonLd = [], body }) {
  const url = `${SITE_URL}${path}`;
  const setMeta = (html, attr, key, value) =>
    html.replace(new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`), `$1${esc(value)}$2`);

  let html = template.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  html = setMeta(html, 'name', 'description', description);
  html = setMeta(html, 'property', 'og:title', title);
  html = setMeta(html, 'property', 'og:description', description);
  html = setMeta(html, 'property', 'og:image', image);
  html = setMeta(html, 'name', 'twitter:title', title);
  html = setMeta(html, 'name', 'twitter:description', description);
  html = setMeta(html, 'name', 'twitter:image', image);

  const extra = [
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    ...jsonLd.map((data) => `<script type="application/ld+json" data-page-jsonld>${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`),
  ].join('\n    ');

  return html
    .replace('</head>', `    ${extra}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
}

function routeBody(r) {
  const terminals = (list, verb) =>
    list.map((t) => `<li><strong>${verb} ${esc(t.name)}</strong>, ${esc(t.address)}</li>`).join('');
  const more = r.more_from_city
    .map((o) => `<li><a href="/routes/${esc(o.slug)}">${esc(r.from.name)} to ${esc(o.to.name)}</a> from ${esc(naira(o.price_from))}</li>`)
    .join('');

  return `
<main class="mx-auto max-w-6xl px-6 py-10">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/routes">Bus routes</a> › ${esc(r.from.name)} to ${esc(r.to.name)}</nav>
  <h1 class="mt-4 font-display text-4xl font-bold text-asphalt">${esc(r.from.name)} to ${esc(r.to.name)} bus</h1>
  <p>From ${esc(naira(r.price_from))} per adult${r.duration_mins ? `. About ${esc(formatDuration(r.duration_mins))}` : ''}${r.distance_km ? `, ${Math.round(r.distance_km)} km` : ''}.</p>
  <p>Book your seat online, pick where you sit and show your ticket on your phone at the terminal.</p>
  ${r.usual_times.length ? `<p>Usual departure times: ${r.usual_times.map(esc).join(', ')}.</p>` : ''}
  <h2>Where you board and arrive</h2>
  <ul>${terminals(r.boarding_terminals, 'Board at')}${terminals(r.dropoff_terminals, 'Arrive at')}</ul>
  <h2>${esc(r.from.name)} to ${esc(r.to.name)}: common questions</h2>
  ${routeFaqs(r).map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}
  ${more ? `<h2>More buses from ${esc(r.from.name)}</h2><ul>${more}</ul>` : ''}
</main>`;
}

function indexBody(routes) {
  const items = routes
    .map((r) => `<li><a href="/routes/${esc(r.slug)}">${esc(r.from.name)} to ${esc(r.to.name)}</a> from ${esc(naira(r.price_from))}${r.duration_mins ? `, about ${esc(formatDuration(r.duration_mins))}` : ''}</li>`)
    .join('');
  return `
<main class="mx-auto max-w-6xl px-6 py-10">
  <h1 class="font-display text-4xl font-bold text-asphalt">Bus routes and ticket prices</h1>
  <p>Ticket prices, journey times and terminals for every route TASHA runs. Prices are per adult seat.</p>
  <ul>${items}</ul>
</main>`;
}

async function write(path, html) {
  const dir = new URL(`.${path}/`, dist);
  await mkdir(dir, { recursive: true });
  await writeFile(new URL('index.html', dir), html);
}

const today = new Date().toISOString().slice(0, 10);
const sitemap = [
  { path: '/', lastmod: today, priority: '1.0' },
  { path: '/manage-booking', lastmod: today, priority: '0.5' },
];

let routes = [];
try {
  routes = await api('/routes');
} catch (err) {
  console.warn(`[prerender] Could not load routes from ${API}: ${err.message}. Route pages will render in the browser only.`);
}

if (routes.length) {
  await write(
    '/routes',
    page({
      title: 'Bus routes and ticket prices in Nigeria | TASHA',
      description: 'Every intercity bus route TASHA runs, with ticket prices, journey times and terminals. Book your seat online and travel with your ticket on your phone.',
      path: '/routes',
      body: indexBody(routes),
    })
  );
  sitemap.push({ path: '/routes', lastmod: today, priority: '0.8' });

  for (const summary of routes) {
    try {
      const r = await api(`/routes/${summary.slug}`);
      await write(
        `/routes/${r.slug}`,
        page({
          title: routeTitle(r),
          description: routeDescription(r),
          path: `/routes/${r.slug}`,
          image: img(cityPhoto(r.to.name), 1200, 630),
          jsonLd: routeJsonLd(r),
          body: routeBody(r),
        })
      );
      sitemap.push({ path: `/routes/${r.slug}`, lastmod: r.updated_at || today, priority: '0.9' });
    } catch (err) {
      console.warn(`[prerender] Skipped ${summary.slug}: ${err.message}`);
    }
  }
}

await writeFile(
  new URL('sitemap.xml', dist),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((u) => `  <url><loc>${SITE_URL}${u.path}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`
);

await writeFile(
  new URL('robots.txt', dist),
  `User-agent: *
Allow: /
Disallow: /admin
Disallow: /book/
Disallow: /book-private/
Disallow: /bookings/
Disallow: /dashboard/
Disallow: /payment/
Disallow: /profile
Disallow: /search
Disallow: /share/

Sitemap: ${SITE_URL}/sitemap.xml
`
);

console.log(`[prerender] ${sitemap.length} pages in sitemap.xml, ${Math.max(0, sitemap.length - 2)} route pages written.`);
