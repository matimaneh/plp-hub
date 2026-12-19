// Hanya menyimpan berkas tampilan. Data dan gambar pribadi (/api/) tidak pernah disimpan di HP.
const N = "plp-hub-6", DASAR = ["/offline", "/logo.webp", "/logo-terang.webp", "/ikon-192.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(N).then((c) => c.addAll(DASAR)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== N).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (e.request.mode === "navigate") return e.respondWith(fetch(e.request).catch(() => caches.match("/offline")));
  if (u.pathname.startsWith("/assets/") || DASAR.includes(u.pathname)) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((x) => { if (x.ok) { const y = x.clone(); caches.open(N).then((c) => c.put(e.request, y)); } return x; })));
});

// Notifikasi HP. Isi push hanya judul, kalimat singkat, dan halaman tujuan.
const HAL = /^[a-z]{2,20}$/;
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch {}
  const judul = String(d.judul || "PLP HUB").slice(0, 80), hal = HAL.test(d.hal || "") ? d.hal : "beranda";
  const gambar = /^\/api\/notif\/gambar\/[a-f0-9-]{36}$/.test(d.gambar || "") ? d.gambar : undefined;
  e.waitUntil(self.registration.showNotification(judul, { body: String(d.isi || "").slice(0, 240), icon: "/ikon-192.png", badge: "/lencana-96.png", image: gambar, tag: String(d.tag || "plp").slice(0, 32), renotify: true, data: { hal } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const hal = HAL.test(e.notification.data?.hal || "") ? e.notification.data.hal : "beranda";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((L) => {
    const w = L.find((c) => new URL(c.url).origin === location.origin);
    if (w) { w.postMessage({ buka: hal }); return w.focus(); }
    return self.clients.openWindow(`/?buka=${hal}`);
  }));
});
