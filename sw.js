// Caché aislada por ruta de instalación; no modifica la versión visible.
const CACHE_PREFIX = 'moneditas:' + self.registration.scope + ':';
const CACHE = CACHE_PREFIX + '021alpha-achievements';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon.svg'];
const INDEX = new URL('./index.html', self.registration.scope).href;
const ASSET_URLS = new Set(FILES.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (!request.url.startsWith(self.registration.scope)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if (response.ok && ASSET_URLS.has(request.url)) {
          try { await cache.put(INDEX, response.clone()); } catch { /* La red sigue disponible. */ }
        }
        return response;
      } catch {
        return (await cache.match(INDEX)) || Response.error();
      }
    })());
  } else if (ASSET_URLS.has(request.url)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(request)) || fetch(request);
    })());
  }
});
