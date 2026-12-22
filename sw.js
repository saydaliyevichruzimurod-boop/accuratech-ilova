// Accuratech Ish markazi — telefonga o'rnatilgan ilova uchun. Faqat sahifa va belgilar saqlanadi;
// ma'lumotlar (vazifalar, mijozlar) hech qachon bu yerda saqlanmaydi — ular har doim serverdan olinadi.
var V = 'ish-markazi-v10';
var SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'favicon-32.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // server so'rovlari va boshqa saytlar — to'g'ridan-to'g'ri
  if (req.mode === 'navigate') {
    // sahifa: avval internetdan (yangi versiya darhol keladi), internet bo'lmasa — saqlangan nusxa
    e.respondWith(fetch(req).then(function (r) {
      if (r && r.ok) { var cp = r.clone(); caches.open(V).then(function (c) { c.put('./', cp); }); }
      return r;
    }).catch(function () { return caches.match('./'); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (r) { return r || fetch(req); }));
});
