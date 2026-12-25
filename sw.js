/* Keeps the app itself on the phone so it opens without internet. Saved map areas are stored separately by the app. */
const CACHE = 'geology-app-2';
const LIB = ['https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js', 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'];
const OWN = ['./', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([...OWN.map(u => new Request(u, { cache: 'reload' })), ...LIB.map(u => new Request(u, { mode: 'cors', credentials: 'omit' }))])));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('geology-app-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (LIB.includes(r.url)) return e.respondWith(caches.match(r.url).then(m => m || fetch(r)));
  if (u.origin !== location.origin) return;                       // map services are handled by the app
  const key = r.mode === 'navigate' ? './' : r;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), old = await c.match(key, { ignoreSearch: true });
    const fresh = fetch(r.url, { cache: 'no-cache' }).then(x => { if (x.ok && old) c.put(key, x.clone()); return x });
    if (!old) return fresh;
    fresh.catch(() => {});
    return Promise.race([fresh.then(x => x.ok ? x : old), new Promise(ok => setTimeout(ok, 3000, old))]).catch(() => old);
  })());
});
