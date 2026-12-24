// Grove offline service worker: keeps the whole app available offline after the first visit.
// Bump V whenever any file below changes. If a qbank file changed, set QV in index.html to the same value.
// No apple-touch-icon.png here: it is not in the repo, and one 404 makes cache.addAll() reject.
const V = '19';
const CACHE = 'grove-v' + V;
const BANKS = [1, 2, 3, 4, 5, 6, 7, 8].map(n => './qbank' + n + '.js?v=' + V);
const SHELL = ['./', './index.html', './tired.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'];
const RUNTIME_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com'];
const WAIT = 3500; // ms before a slow connection gets the saved page instead

self.addEventListener('install', e => {
  // cache:'reload' skips the browser's own cache, so a new version never stores old files
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll([...SHELL, ...BANKS].map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Only Grove's own old caches: other apps on this domain keep theirs
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('grove-v') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const save = (req, res) => {
  if (res && (res.ok || res.type === 'opaque')) {
    const copy = res.clone();
    return caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
  }
  return Promise.resolve();
};
const saved = req => caches.open(CACHE).then(async c =>
  (await c.match(req)) || (await c.match(req, { ignoreSearch: true })) ||
  (req.mode === 'navigate' ? c.match('./index.html') : undefined));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  const own = url.origin === location.origin && req.url.startsWith(self.registration.scope);
  // Sign-in and sync traffic goes straight to the network and is never stored
  if (!own && !RUNTIME_HOSTS.includes(url.hostname)) return;

  // Versioned question banks, fonts and libraries never change: use the saved copy first
  if (!own || url.searchParams.has('v')) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req)).then(hit => hit ||
      fetch(req).then(r => { e.waitUntil(save(req, r)); return r; })
        .catch(() => saved(req).then(h => h || Response.error()))));
    return;
  }
  // The app itself: network first, saved copy when offline or slow
  const net = fetch(req).then(r => { e.waitUntil(save(req, r)); return r; });
  const slow = new Promise(r => setTimeout(r, WAIT)).then(() => saved(req)).then(h => h || net);
  e.waitUntil(net.catch(() => {}));
  e.respondWith(Promise.race([net, slow]).catch(() => saved(req).then(h => h || Response.error())));
});
