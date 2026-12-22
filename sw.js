// Grove offline service worker — precaches the whole app (shell + question banks + icons)
// so it works fully offline after the first visit / install.
// Bump CACHE whenever any precached file changes, or installed users keep the old copy.
// NOTE: no apple-touch-icon.png here — it is not in the Grove repo (404 live),
// and one 404 makes cache.addAll() reject, killing the whole precache.
const CACHE = 'grove-v17';
const PRECACHE = [
  './',
  './index.html',
  './tired.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './qbank1.js',
  './qbank2.js',
  './qbank3.js',
  './qbank4.js',
  './qbank5.js',
  './qbank6.js',
  './qbank7.js',
  './qbank8.js'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Network-first so updates land promptly; runtime-cache everything fetched
  // (including Google Fonts and the jsPDF CDN script) for offline reuse.
  e.respondWith(
    fetch(e.request)
      .then(r => {
        if (r && (r.ok || r.type === 'opaque')) {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        }
        return r;
      })
      .catch(() =>
        caches.match(e.request, { ignoreSearch: true }).then(hit => {
          if (hit) return hit;
          // Offline fallback: navigations get the cached app shell.
          if (e.request.mode === 'navigate') return caches.match('./index.html');
          return new Response('', { status: 504, statusText: 'Offline' });
        })
      )
  );
});
