/* Topic Studio — Offline PWA Service Worker (v22.0) */
'use strict';

const CACHE_NAME = 'topic-studio-v22.0';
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
  '/assets/modules/08-circuit-schematics.js',
  '/assets/modules/05-topic-studio.js',
  '/assets/modules/06-topic-studio-pro.js',
  '/assets/modules/07-topic-studio-extras.js',
  '/assets/modules/09-ueckd-explorer.js',
  '/assets/data/circuits/catalog.json',
  '/assets/data/circuits/explanations-custom.json',
  '/assets/data/core-data.js',
  '/assets/data/v6-data.js',
  '/assets/data/v11-official-syllabus.js',
  '/assets/data/v11-v12-svgs.js',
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

self.addEventListener('message', (event) => {
  if (event && event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache dynamic AI, feedback, or health endpoints
  if (url.pathname === '/api/ai' || url.pathname === '/api/feedback' || url.pathname === '/api/health') return;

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

  // Stale-while-revalidate for static assets and lazy branch JSON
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
