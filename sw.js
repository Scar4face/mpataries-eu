/* Κρατά τη σελίδα στον υπολογιστή ώστε να ανοίγει αμέσως και χωρίς σύνδεση */
var BOX = 'mpataries-1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin || u.searchParams.has('t')) return;
  e.respondWith((async function () {
    var c = await caches.open(BOX), hit = await c.match(e.request); if (hit && u.searchParams.has('h')) return hit;
    try {
      var r = await fetch(e.request);
      if (r.ok) { var k = await c.keys(); await Promise.all(k.filter(function (q) { var x = new URL(q.url); return x.pathname === u.pathname && x.search !== u.search; }).map(function (q) { return c.delete(q); })); await c.put(e.request, r.clone()); }
      return r;
    } catch (x) { return hit || (e.request.mode === 'navigate' && await c.match(self.registration.scope)) || Response.error(); }
  })());
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close(); var id = e.notification.data && e.notification.data.id;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (a) { if (a.length) { if (id) a[0].postMessage({ open: id }); return a[0].focus(); } return self.clients.openWindow(self.registration.scope + (id ? '#' + encodeURIComponent(id) : '')); }));
});
