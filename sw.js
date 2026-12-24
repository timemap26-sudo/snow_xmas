// Big files (3D engine, tracking models, music, pictures) come from the cache after the first visit.
// Pages, scripts and styles are fetched fresh when online, so updates show up right away.
const C = 'snowxmas-v1', BIG = /\/(vendor|models|audio|assets)\//;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('snowxmas-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
const keep = (req, res) => { if (res.status === 200) { const copy = res.clone(); caches.open(C).then(c => c.put(req, copy)).catch(() => { }); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  e.respondWith(BIG.test(u.pathname) ? caches.match(r).then(h => h || fetch(r).then(x => keep(r, x))) : fetch(r).then(x => keep(r, x)).catch(() => caches.match(r).then(h => h || Response.error())));
});
