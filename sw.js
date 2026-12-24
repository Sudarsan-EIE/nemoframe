// Our Frame: keeps the app itself on the phone so it opens fast (and even without signal).
// Messages always go to the relay; only the app's own files are kept here.
const CACHE = 'ourframe-v10';
const FILES = ['./', 'index.html', 'nfcrypto.js', 'nfphoto.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'map.jpg', 'map2.jpg', 'fonts/poppins-Regular.woff2', 'fonts/poppins-Medium.woff2', 'fonts/poppins-Bold.woff2', 'fonts/caveat.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;     // the relay: straight to the network
  e.respondWith(fetch(e.request).then((r) => {                                 // newest first, the kept copy without signal
    const copy = r.clone();
    caches.open(CACHE).then((c) => c.put(e.request, copy));
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
