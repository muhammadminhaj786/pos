/*
 * Service worker for features.offlineMode (registered by components/layout/offline-support.tsx).
 * Lets a tablet reopen the app and see the menu while the connection is down.
 * Orders and payments are never answered from here: writes always go to the server, and the
 * app retries them with the same Idempotency-Key until the server answers.
 */
const CACHE = 'pos-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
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

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin && url.pathname.startsWith('/_next/static/')) return event.respondWith(cacheFirst(req));
  if (sameOrigin && (req.mode === 'navigate' || req.headers.get('RSC') === '1')) return event.respondWith(networkFirst(req));
  if (sameOrigin && url.pathname.startsWith('/brand/')) return event.respondWith(cacheFirst(req));
  // The menu only: live data (orders, tables, kitchen) must never be shown from an old copy.
  if (url.pathname.startsWith('/api/v1/menu')) return event.respondWith(networkFirst(req));
});
