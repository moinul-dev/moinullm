/* Vorniq offline PWA — tutor app shell + verified content precached.
   Homepage (/) is NOT precached (heavy, not needed offline); it is cached
   at runtime when visited. Model weights are NOT cached here. */
const CACHE = "vorniq-app-v4";
const ASSETS = [
  "/demo", "/demo.html", "/model-lab", "/model-lab.html",
  "/app.css", "/app.js", "/tutor.js",
  "/content/bhuler-lab.json", "/content/ghorer-lab.json", "/content/concepts.json",
  "/manifest.webmanifest", "/favicon.svg", "/logo.svg", "/icon-192.png"
];
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      /* Resilient precache: one missing asset must not fail the whole install. */
      .then((c) => Promise.allSettled(ASSETS.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  const isDocument = e.request.mode === "navigate" || e.request.destination === "document";
  const looksLikeAsset = /\.[a-z0-9]+$/i.test(url.pathname);
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      const net = fetch(e.request).then((res) => {
        const type = res.headers.get("content-type") || "";
        /* Never cache (or serve) an HTML fallback for an asset URL: a missing
           .js/.json must fail cleanly, not parse as HTML. */
        if (!isDocument && looksLikeAsset && type.includes("text/html")) {
          return hit || new Response("Not found", { status: 404, headers: { "content-type": "text/plain" } });
        }
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit || (isDocument ? caches.match("/demo") : undefined));
      /* Stale-while-revalidate: serve cache instantly, refresh in background. */
      return hit || net;
    })
  );
});
