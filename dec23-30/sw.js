/* Horizon East Caribbean Cruise 23-30 Dec 2026 - lightweight service worker.
   - Navigation, index.html, manifest: network-first, cached copy only as offline fallback.
   - assets/* and icons/*: cache-first (content-hashed or static).
   - Everything cross-origin (Open-Meteo, Windy, Esri tiles, buoy data, any external API): network-only, never cached. */
var VERSION = 'hz-2330-v1';
var SHELL = ['./', './index.html', './manifest.webmanifest', '../icons/icon-180.png', '../icons/icon-192.png', '../icons/icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function put(req, res) {
  if (res && res.ok && res.type === 'basic') { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
  return res;
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* network-only for external APIs, maps and embeds */
  var path = url.pathname;
  var isNav = req.mode === 'navigate' || /\/(index\.html)?$/.test(path) || /manifest\.webmanifest$/.test(path);
  if (isNav) {
    e.respondWith(fetch(req).then(function (res) { return put(req, res); }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('./index.html'); });
    }));
    return;
  }
  if (/\/(assets|icons)\//.test(path)) {
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) { return put(req, res); });
    }));
    return;
  }
  /* other same-origin files (sw itself, robots, gpx): default network */
});
