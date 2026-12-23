var VERSION = 'hqgroup-phone-v11';
var SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  /* Không đụng vào dữ liệu giá: Binance, Kraken luôn lấy trực tiếp */
  if (/binance|kraken/i.test(url.hostname)) return;
  var cdn = /cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(url.hostname);
  if (url.origin === location.origin && (req.mode === 'navigate' || /\.(html|webmanifest)$/.test(url.pathname))) {
    e.respondWith(fetch(req).then(function (r) {
      var cp = r.clone(); caches.open(VERSION).then(function (c) { c.put(req, cp); }); return r;
    }).catch(function () { return caches.match(req).then(function (m) { return m || caches.match('./index.html'); }); }));
    return;
  }
  if (cdn) {
    e.respondWith(caches.open(VERSION).then(function (c) {
      return c.match(req).then(function (m) {
        var net = fetch(req).then(function (r) { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(function () { return m; });
        return m || net;
      });
    }));
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req).then(function (m) {
      return m || fetch(req).then(function (r) { var cp = r.clone(); caches.open(VERSION).then(function (c) { c.put(req, cp); }); return r; });
    }));
  }
});
