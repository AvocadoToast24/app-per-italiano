// Network first, saved copy second: you always get the newest version, and it still opens with no signal.
const NOME = "italiano";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(clients.claim()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(NOME);
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (err) { const s = await c.match(e.request, { ignoreSearch: true }); if (s) return s; throw err; }
  })());
});
