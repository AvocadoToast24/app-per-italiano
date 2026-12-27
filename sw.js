// Network first, saved copy second: you always get the newest version, and it still opens with no signal.
// Audio is the opposite: clips never change much, so once played they come from the phone.
const NOME = "italiano", SUONI = "italiano-audio-1"; // new recordings? raise the number
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("italiano-audio") && k !== SUONI) await caches.delete(k);
  await clients.claim();
})()));

// iPhones ask for sound in pieces ("Range") and refuse a whole file as the answer, so cut the piece ourselves
async function suono(req) {
  const c = await caches.open(SUONI);
  let r = await c.match(req.url);
  if (!r) { r = await fetch(req.url); if (!r.ok) return r; await c.put(req.url, r.clone()).catch(() => {}); }
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || "");
  if (!m || (!m[1] && !m[2])) return r;
  const b = await r.arrayBuffer(), n = b.byteLength;
  const da = m[1] ? +m[1] : Math.max(0, n - +m[2]), a = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (da >= n || da > a) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${n}` } });
  return new Response(b.slice(da, a + 1), { status: 206, headers: { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes", "Content-Range": `bytes ${da}-${a}/${n}`, "Content-Length": String(a - da + 1) } });
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.endsWith(".mp3")) { e.respondWith(suono(e.request)); return; }
  e.respondWith((async () => {
    const c = await caches.open(NOME);
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (err) { const s = await c.match(e.request, { ignoreSearch: true }); if (s) return s; throw err; }
  })());
});
