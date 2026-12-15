/* TG SBTET Study Hub — Offline PWA Service Worker (v21.2) */
'use strict';

const CACHE_NAME = 'sbtet-hub-v21.2';
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/assets/styles.css',
  '/assets/modules/00-events.js',
  '/assets/modules/01-core.js',
  '/assets/modules/02-v13-circuits-3d.js',
  '/assets/modules/03-v13-v14-ui.js',
  '/assets/modules/04-v16-v21-engines.js',
  '/assets/data/core-data.js',
  '/assets/data/v6-data.js',
  '/assets/data/v11-official-syllabus.js',
  '/assets/data/v11-v12-svgs.js',
  '/assets/data/v13-wm-records.js',
  '/assets/data/wm-thumbs-map.js',
  '/assets/data/v19-ec.js',
  '/assets/data/v19-meta.js',
  '/assets/data/v20-data.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache dynamic AI or media searches
  if (url.pathname === '/api/ai' || url.pathname === '/api/media') return;

  // Network-first for bulletin updates and HTML navigations
  if (url.pathname === '/api/news' || req.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('/index.html') : undefined)))
    );
    return;
  }

  // Stale-while-revalidate for static assets, lazy branch JSON, and thumbnails
  if (url.pathname.startsWith('/assets/') || /\.(?:png|jpg|webp|svg|webmanifest)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const network = fetch(req)
          .then((resp) => {
            if (resp && resp.ok) {
              const copy = resp.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
            }
            return resp;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
  }
});
