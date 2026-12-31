// Accuratech Ish markazi — telefonga o'rnatilgan ilova uchun. Faqat sahifa va belgilar saqlanadi;
// ma'lumotlar (vazifalar, mijozlar) hech qachon bu yerda saqlanmaydi — ular har doim serverdan olinadi.
var V = 'ish-markazi-v34';
var SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'favicon-32.png', 'badge-96.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V && k !== 'acc-nav'; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // server so'rovlari va boshqa saytlar — to'g'ridan-to'g'ri
  if (req.mode === 'navigate') {
    // sahifa: avval internetdan (yangi versiya darhol keladi), internet bo'lmasa — saqlangan nusxa
    // no-cache: brauzer eski nusxani 10 daqiqa ushlab turmasin, o'zgargan-o'zgarmaganini har safar so'raydi
    // internet 4,5 soniyada javob bermasa ham saqlangan nusxa ochiladi; javob keyinroq kelsa, keyingi ochilish uchun saqlab qo'yiladi
    var saq, net = fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) {
      if (!r || !r.ok) return r;
      var cp = r.clone();
      saq = caches.open(V).then(function (c) { return c.put('./', cp); }).catch(function () {});   // javob saqlanishini kutmaydi: sahifa kelishi bilan chiqa boshlaydi
      return r;
    });
    e.waitUntil(net.then(function () { return saq; }, function () {}));
    e.respondWith(new Promise(function (ok) {
      var tm = setTimeout(function () { caches.match('./').then(function (c) { if (c) ok(c); }); }, 4500);
      net.then(function (r) { clearTimeout(tm); ok(r); }, function () { clearTimeout(tm); ok(caches.match('./')); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (r) { return r || fetch(req); }));
});
// ---------- Telefonga bildirishnoma ----------
// Matn serverda shu qurilma uchun shifrlanadi, brauzer uni o'zi ochib beradi. Bosilganda kerakli sahifa ochiladi.
function safeLink(u) { return /^\?v=[\w-]+(&(id|c)=[\w-]+)*$/.test(String(u || '')) ? String(u) : ''; }
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = {}; }
  var o = { body: String(d.b || (d.t ? '' : 'Ilovada yangi xabar bor')), icon: 'icon-192.png', badge: 'badge-96.png', lang: 'uz', data: { u: safeLink(d.u) } };
  if (d.s) o.silent = true;
  e.waitUntil(Promise.all([
    self.registration.showNotification(String(d.t || 'Accuratech'), o),
    self.navigator && self.navigator.setAppBadge ? self.navigator.setAppBadge().catch(function () {}) : null
  ]));
});
self.addEventListener('notificationclick', function (e) {
  var u = safeLink(e.notification.data && e.notification.data.u);
  e.notification.close();
  e.waitUntil(
    // ayrim telefonlarda ilova bosh sahifadan ochilib ketadi — shuning uchun manzil qisqa vaqtga yozib ham qo'yiladi
    caches.open('acc-nav').then(function (c) { return c.put('nav', new Response(JSON.stringify({ u: u, at: Date.now() }))); }).catch(function () {})
      .then(function () { return self.clients.matchAll({ type: 'window', includeUncontrolled: true }); })
      .then(function (l) {
        var w = l.filter(function (c) { return c.focused; })[0] || l[0];
        if (!w) return self.clients.openWindow('./' + u);
        w.postMessage({ acc: 'open', u: u });
        return w.focus ? w.focus().catch(function () {}) : null;
      })
  );
});
