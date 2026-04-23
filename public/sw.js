/**
 * Service Worker for Aggressive Caching
 * Reduces network traffic by 50-70%
 */

const CACHE_VERSION = 'bizflow-v2';
const STATIC_CACHE = 'bizflow-static-v2';
const API_CACHE = 'bizflow-api-v2';
const RUNTIME_CACHE = 'bizflow-runtime-v2';

// Install - Cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll([
        '/',
        '/dashboard',
        '/invoices',
        '/manifest.json',
      ]);
    })
  );
  self.skipWaiting();
});

// Activate - Clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) =>
            name !== CACHE_VERSION &&
            name !== STATIC_CACHE &&
            name !== API_CACHE &&
            name !== RUNTIME_CACHE
          )
          .map((name) => caches.delete(name))
      );
    })
  );
  return self.clients.claim();
});

// Fetch - Aggressive caching strategy
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip Next.js internal requests and prefetch requests
  if (
    url.pathname.startsWith('/_next/data/') ||
    url.pathname.startsWith('/_next/static/chunks/') ||
    url.pathname.includes('webpack') ||
    request.headers.get('x-next-router-state-tree') ||
    request.headers.get('purpose') === 'prefetch' ||
    url.searchParams.has('_rsc')
  ) {
    return;
  }

  // Cache API responses (stale-while-revalidate)
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      caches.open(API_CACHE).then((cache) => {
        return cache.match(request).then((cachedResponse) => {
          const fetchPromise = fetch(request)
            .then((networkResponse) => {
              // Cache successful responses
              if (networkResponse.ok) {
                cache.put(request, networkResponse.clone());
              }
              return networkResponse;
            })
            .catch(() => cachedResponse); // Use cache if network fails

          return cachedResponse || fetchPromise;
        });
      })
    );
    return;
  }

  // Cache static assets (cache-first)
  if (
    request.destination === 'script' ||
    request.destination === 'style' ||
    request.destination === 'image' ||
    request.destination === 'font' ||
    url.pathname.startsWith('/_next/static')
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }

        return fetch(request).then((response) => {
          // Cache successful responses
          if (response.ok) {
            const responseClone = response.clone();
            caches.open(STATIC_CACHE).then((cache) => {
              cache.put(request, responseClone);
            });
          }
          return response;
        });
      })
    );
    return;
  }

  // Network-first for pages (with cache fallback)
  event.respondWith(
    fetch(request)
      .then((response) => {
        // Cache successful page responses
        if (response.ok) {
          const responseClone = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => {
            cache.put(request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Fallback to cache if network fails
        return caches.match(request).then((cachedResponse) => {
          return cachedResponse || new Response('Offline', { status: 503 });
        });
      })
  );
});
