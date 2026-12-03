const VERSION = "sprach-hero-8af971d72897e3c2";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=e9799f1bcf236c05",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=f521b12ad4e364da",
  "/backup.js?v=46eacbac75a599ed",
  "/categories.js?v=fb63a81916bd7436",
  "/collection.js?v=d6715e1e49057343",
  "/dashboard-hero.js?v=8d948d97341e4e93",
  "/data.js?v=b6840d9a07e8edf5",
  "/excel-core.js?v=429802c4dfb3e12e",
  "/excel-ui.js?v=8dae9ce5f3682118",
  "/excel-workbook.js?v=4af158c62dae2954",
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
  "/pwa.js?v=fc2bee4a47efdb3e",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=561fb6f1eb0c2f51",
  "/resets.js?v=bfe4a0acc5632066",
  "/session.js?v=b78d3d9cc8fd3322",
  "/speech.js?v=b3b9b6454392c874",
  "/state.js?v=29420f98b86e7034",
  "/storage.js?v=282e41214f91088d",
  "/study-content.js?v=09f1f0757983b00c",
  "/style.css?v=34ca4974f7574db5",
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
