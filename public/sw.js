const VERSION = "sprach-hero-bd369526060750e0";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=5505fa8262bc9076",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=70423441968b9868",
  "/backup.js?v=65aa8e1a232874b2",
  "/categories.js?v=c7afa736d671be48",
  "/collection.js?v=d4db9274f46fa687",
  "/dashboard-hero.js?v=b627eb702fbed118",
  "/data.js?v=8bf2f6992f138f35",
  "/directions.js?v=7cf675e95ada0687",
  "/excel-core.js?v=308679e0d1ada560",
  "/excel-ui.js?v=ab3334ead29c1753",
  "/excel-workbook.js?v=965f083bef7115a4",
  "/favicon-32.png",
  "/favicon-48.png",
  "/fflate.js?v=5c88bb8bb7d4d3e4",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/icon.svg",
  "/icons.js?v=51e65ab2d950e5c0",
  "/import-history.js?v=3387f24037ec3c42",
  "/index.html",
  "/insights.js?v=a249c348c3a41c4e",
  "/learning.js?v=e9a0d133e9e74a2b",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pwa.js?v=14a5267ede60fea5",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=0c0b124f35115284",
  "/resets.js?v=38916ff527d1c20b",
  "/session.js?v=1ba0ada9e20b7086",
  "/speech.js?v=44452db2e01e68dd",
  "/state.js?v=0b7dd7916ed9ac39",
  "/storage.js?v=e63fc0377cd250c1",
  "/study-content.js?v=09f1f0757983b00c",
  "/style.css?v=dfde9c7022da14d1",
  "/webauthn.js?v=ab69e2d3f96a81bd"
];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(ASSETS)));
});
self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const key = event.request.mode === "navigate" ? "/" : event.request;
    const hit = await cache.match(key) || await caches.match(key);
    if (hit) return hit;
    try { return await fetch(event.request); }
    catch { return new Response("Offline nicht verfügbar", { status: 503 }); }
  })());
});
