// Offline support: app files load from the network when possible, cache otherwise.
// The pose library and model are cached after first use so the swing tab works offline.
const C = 'lefty-caddie-v3';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin === location.origin) {
    e.respondWith(
      // no-cache: always check GitHub for a newer copy instead of using the browser's 10-minute cache
      fetch(e.request, { cache: 'no-cache' }).then(r => {
        const cp = r.clone();
        caches.open(C).then(c => c.put(e.request, cp));
        return r;
      }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
    );
  } else if (/cdn\.jsdelivr\.net|storage\.googleapis\.com|cdnjs\.cloudflare\.com/.test(u.host)) {
    e.respondWith(
      caches.match(e.request).then(r => r || fetch(e.request).then(res => {
        const cp = res.clone();
        caches.open(C).then(c => c.put(e.request, cp));
        return res;
      }))
    );
  }
});
