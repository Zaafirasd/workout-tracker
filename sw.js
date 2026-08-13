/* Service worker: precache the whole app shell so it runs with no connection.
   Bump CACHE when you change any file so the new version is picked up. */

const CACHE = 'workout-tracker-v1';

const SHELL = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-180.png'
];

// addAll is all-or-nothing; add individually so one bad file can't break the install.
function precache() {
  return caches.open(CACHE).then(cache => Promise.all(
    SHELL.map(url => cache.add(new Request(url, { cache: 'reload' })).catch(() => null))
  ));
}

self.addEventListener('install', event => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      // Re-fill if the cache was evicted under storage pressure, or if this worker
      // was resurrected without a fresh install — otherwise offline would break.
      .then(() => caches.open(CACHE).then(c => c.match('./index.html')))
      .then(hit => hit ? null : precache())
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // nothing external is used anyway

  // Navigations: network first (so updates land), fall back to the cached shell offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // Assets: cache first, refresh in the background.
  event.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
