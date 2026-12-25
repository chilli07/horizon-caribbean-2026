/* M/Y Horizon Dec 25 – Jan 4 scoped Service Worker */
const CACHE = "hz-2504-v2";
const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./Horizon-Dec25-Jan4-2026.gpx",
  "./Horizon-Dec25-Jan4-2026.kml",
  "./photos/route-map-dec25-jan4.svg",
  "./photos/aycm-marina.svg"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("hz-2504-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r && r.status === 200) {
      const cp = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, cp)).catch(() => {});
    }
    return r;
  }).catch(() => caches.match(e.request)));
});
