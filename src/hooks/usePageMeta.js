import { useEffect } from 'react';
import { DEFAULT_META, SITE_URL } from '../utils/seo';

function upsert(selector, create, attrs) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement(create);
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  return el;
}

function apply({ title, description, image, path, noindex, jsonLd }) {
  document.title = title;
  const url = `${SITE_URL}${path}`;
  upsert('meta[name="description"]', 'meta', { name: 'description', content: description });
  upsert('meta[name="robots"]', 'meta', { name: 'robots', content: noindex ? 'noindex, nofollow' : 'index, follow' });
  upsert('link[rel="canonical"]', 'link', { rel: 'canonical', href: url });
  upsert('meta[property="og:title"]', 'meta', { property: 'og:title', content: title });
  upsert('meta[property="og:description"]', 'meta', { property: 'og:description', content: description });
  upsert('meta[property="og:url"]', 'meta', { property: 'og:url', content: url });
  upsert('meta[property="og:image"]', 'meta', { property: 'og:image', content: image });
  upsert('meta[name="twitter:title"]', 'meta', { name: 'twitter:title', content: title });
  upsert('meta[name="twitter:description"]', 'meta', { name: 'twitter:description', content: description });
  upsert('meta[name="twitter:image"]', 'meta', { name: 'twitter:image', content: image });

  // Replaces the build-time copy (scripts/prerender.mjs) as well as our own.
  document.head.querySelectorAll('script[data-page-jsonld]').forEach((el) => el.remove());
  [].concat(jsonLd || []).forEach((data) => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.pageJsonld = '';
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  });
}

/**
 * Sets the tab title, description, share preview and canonical link for a
 * page, and puts the defaults back when the page closes. Pass noindex for
 * private pages (bookings, tickets) so search engines skip them.
 */
export default function usePageMeta({ title, description, image, path, noindex = false, jsonLd } = {}) {
  const key = JSON.stringify({ title, description, image, path, noindex, jsonLd });

  useEffect(() => {
    const meta = JSON.parse(key);
    apply({
      title: meta.title || DEFAULT_META.title,
      description: meta.description || DEFAULT_META.description,
      image: meta.image || DEFAULT_META.image,
      path: meta.path ?? window.location.pathname,
      noindex: meta.noindex,
      jsonLd: meta.jsonLd,
    });
    return () => apply({ ...DEFAULT_META, path: '/', noindex: false });
  }, [key]);
}
