// Hanya menyimpan berkas tampilan. Data dan gambar pribadi (/api/) tidak pernah disimpan di HP.
const N = "plp-hub-3", DASAR = ["/offline", "/logo.webp", "/logo-terang.webp", "/ikon-192.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(N).then((c) => c.addAll(DASAR)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== N).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (e.request.mode === "navigate") return e.respondWith(fetch(e.request).catch(() => caches.match("/offline")));
  if (u.pathname.startsWith("/assets/") || DASAR.includes(u.pathname)) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((x) => { if (x.ok) { const y = x.clone(); caches.open(N).then((c) => c.put(e.request, y)); } return x; })));
});
