/**
 * Service Worker for Ski Conditions App
 * Caches trail map images for offline viewing
 * Uses cache-first strategy for trail maps
 */

const CACHE_NAME = 'ski-conditions-v2';
const TRAIL_MAPS_CACHE = 'trail-maps-v1';

// Cache-first strategy: Check cache first, then network
const cacheFirst = async (request) => {
  const cache = await caches.open(TRAIL_MAPS_CACHE);
  const cached = await cache.match(request);

  if (cached) {
    console.log('[SW] Serving from cache:', request.url);
    return cached;
  }

  console.log('[SW] Fetching from network:', request.url);
  const response = await fetch(request);

  // Cache successful responses
  if (response.ok) {
    cache.put(request, response.clone());
  }

  return response;
};

// Install event: Pre-cache essential files
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');

  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching app shell');
      // Cache basic app shell if needed
      return cache.addAll([
        '/',
        '/favicon.svg',
        '/manifest.webmanifest',
        '/icon-192.png',
      ]);
    }).then(() => {
      // Skip waiting to activate immediately
      return self.skipWaiting();
    })
  );
});

// Activate event: Clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');

  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => {
            // Delete old caches that don't match current version
            return name !== CACHE_NAME && name !== TRAIL_MAPS_CACHE;
          })
          .map((name) => {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    }).then(() => {
      // Take control of all pages immediately
      return self.clients.claim();
    })
  );
});

// Fetch event: Intercept network requests
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Don't handle external requests - let them fail naturally
  if (url.origin !== location.origin) {
    return;
  }

  // Cache-first strategy for trail map images
  if (url.pathname.startsWith('/trail-maps/')) {
    event.respondWith(
      cacheFirst(request).catch((error) => {
        console.error('[SW] Cache-first failed:', error);
        return fetch(request);
      })
    );
    return;
  }

  // Network-first for API calls - don't cache, just let them fail when offline
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // For app assets, try network first, fall back to cache
  event.respondWith(
    fetch(request)
      .then((response) => {
        // Cache successful responses for same-origin requests
        if (response.ok) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((c) => c.put(request, responseClone));
        }
        return response;
      })
      .catch(async () => {
        // If network fails, try cache
        const cached = await caches.match(request);
        if (cached) {
          return cached;
        }
        // For navigation requests, return the cached index.html
        if (request.mode === 'navigate') {
          const indexCached = await caches.match('/');
          if (indexCached) {
            return indexCached;
          }
        }
        // Return a proper error response instead of undefined
        return new Response('Offline - resource not cached', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain' }
        });
      })
  );
});

// Message event: Allow cache clearing from the app
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data && event.data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((name) => caches.delete(name))
        );
      }).then(() => {
        event.ports[0].postMessage({ success: true });
      })
    );
  }
});

console.log('[SW] Service worker loaded');
