const VERSION = "sprach-hero-b557854f67da9059";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=0650b9bfce6b4a28",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=f521b12ad4e364da",
  "/backup.js?v=a242066bb0009c22",
  "/categories.js?v=fb63a81916bd7436",
  "/collection.js?v=2b7bec2deea8b6e0",
  "/dashboard-hero.js?v=8d948d97341e4e93",
  "/data.js?v=719fdad2480d369c",
  "/excel-core.js?v=e784420886ac6f49",
  "/excel-ui.js?v=7ed77fab5ed388e1",
  "/excel-workbook.js?v=a032ef8efbd150d0",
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
  "/insights.js?v=d6bb008cdbe2e808",
  "/learning.js?v=bbe8842e94932bf7",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pwa.js?v=da00dd21bdb7ee81",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=561fb6f1eb0c2f51",
  "/resets.js?v=bfe4a0acc5632066",
  "/session.js?v=b78d3d9cc8fd3322",
  "/speech.js?v=8fec39d814416481",
  "/state.js?v=623392f1f9831c02",
  "/storage.js?v=9bef836bbc76ffe0",
  "/style.css?v=db1cf8c0b7a23a2c",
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
