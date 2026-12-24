/*
 * Service worker for features.offlineMode (registered by components/layout/offline-support.tsx
 * as /sw.js?locales=ur,en,bal).
 *
 * - Keeps the offline order screen (/<lang>/offline) and everything it needs on the tablet, so it
 *   opens with no internet at all.
 * - When a screen cannot load because there is no connection, the tablet is sent to the offline
 *   screen instead of the browser's "no internet" page (with ?from=<that screen>, so the waiter lands
 *   on the same table).
 * - Keeps build files, the logo and menu pictures, and the last menu answer from the API.
 * Orders and payments are never answered from here: writes always go to the server. Orders taken
 * offline are saved by the app itself (lib/offline/outbox.ts) and sent when the server is back.
 */
const CACHE = 'pos-v2';
const LOCALES = (new URL(self.location.href).searchParams.get('locales') || '')
  .split(',')
  .filter((l) => /^[a-z]{2,3}$/.test(l));

const offlinePath = (locale) => `/${locale}/offline`;
const localeOf = (pathname) => {
  const first = pathname.split('/')[1] || '';
  return LOCALES.includes(first) ? first : LOCALES[0];
};

/** Stores the offline screen for each language and the build files its page loads. */
async function precache() {
  const cache = await caches.open(CACHE);
  for (const locale of LOCALES) {
    try {
      const path = offlinePath(locale);
      const res = await fetch(path, { credentials: 'same-origin', cache: 'no-store' });
      // Logged out: the server sends the login page instead. Keep the copy we had.
      if (!res.ok || res.redirected || new URL(res.url).pathname !== path) continue;
      const html = await res.clone().text();
      await cache.put(path, res);
      await storeAssets(cache, html);
    } catch {
      // No connection right now: try again next time the app starts.
    }
  }
}

/** Build files (/_next/static/…) and the logo named in a page or a stylesheet. */
async function storeAssets(cache, text) {
  const urls = new Set(text.match(/\/(?:_next\/static|brand)\/[^"'\s)\\]+/g) || []);
  for (const url of urls) {
    if (await cache.match(url)) continue;
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      if (url.endsWith('.css')) await storeAssets(cache, await res.clone().text());
      await cache.put(url, res);
    } catch {
      // keep going: the rest is still useful
    }
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().finally(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'precache') event.waitUntil(precache());
});

/** Try the network, keep a copy, and fall back to the copy when the network fails. */
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put(request, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(request);
    if (hit) return hit;
    throw err;
  }
}

/** Build files never change under the same name, so a stored copy is always right. */
async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

/** Pictures: show the stored copy at once, refresh it in the background. */
async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  const fresh = fetch(request)
    .then((res) => {
      if (res.ok) cache.put(request, res.clone());
      return res;
    })
    .catch(() => hit || Response.error());
  return hit || fresh;
}

/** A screen is opened: from the server when possible, otherwise the offline order screen. */
async function navigate(request) {
  const url = new URL(request.url);
  const locale = localeOf(url.pathname);
  const isOffline = Boolean(locale) && url.pathname === offlinePath(locale);
  try {
    const res = await fetch(request);
    if (isOffline && res.ok && !res.redirected) (await caches.open(CACHE)).put(offlinePath(locale), res.clone());
    return res;
  } catch (err) {
    if (!locale) throw err;
    const page = await (await caches.open(CACHE)).match(offlinePath(locale));
    if (!page) throw err;
    if (isOffline) return page;
    const from = url.pathname + url.search;
    return Response.redirect(`${offlinePath(locale)}?from=${encodeURIComponent(from)}`, 302);
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin && req.mode === 'navigate') return event.respondWith(navigate(req));
  if (sameOrigin && url.pathname.startsWith('/_next/static/')) return event.respondWith(cacheFirst(req));
  if (sameOrigin && (url.pathname.startsWith('/brand/') || url.pathname.startsWith('/menu/'))) {
    return event.respondWith(staleWhileRevalidate(req));
  }
  // Screen data inside the app (RSC) is never served from a copy: when it fails, the app opens the
  // page the normal way, and navigate() above sends the tablet to the offline screen.
  // The menu only: live data (orders, tables, kitchen) must never be shown from an old copy.
  if (url.pathname.startsWith('/api/v1/menu')) return event.respondWith(networkFirst(req));
});
