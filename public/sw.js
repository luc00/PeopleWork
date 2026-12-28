const CACHE_NAME = 'peoplework-shell-v1';

// Paths that must always go directly to the network and never be cached
function shouldBypassCache(request, url) {
  if (request.method !== 'GET') return true;
  if (url.origin !== self.location.origin) return true;
  if (request.headers.has('authorization')) return true;

  const p = url.pathname;
  if (
    p.startsWith('/api/') ||
    p.startsWith('/auth/') ||
    p.startsWith('/login') ||
    p.startsWith('/logout') ||
    p.startsWith('/oauth') ||
    p.startsWith('/@vite/') ||
    p.startsWith('/@react-refresh') ||
    p.startsWith('/@id/') ||
    p.startsWith('/@fs/') ||
    p.startsWith('/node_modules/') ||
    p.startsWith('/src/') ||
    p === '/sw.js'
  ) {
    return true;
  }

  return false;
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('peoplework-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (shouldBypassCache(request, url)) {
    return;
  }

  // Network-first strategy: always prefer fresh server responses,
  // caching only safe static/shell GET responses for offline resilience.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const cacheControl = response.headers.get('cache-control') || '';
          const noStore =
            cacheControl.includes('no-store') || cacheControl.includes('private');
          if (!noStore) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, copy).catch(() => {});
            });
          }
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === 'navigate') {
            return caches.match('/');
          }
          return Response.error();
        })
      )
  );
});
