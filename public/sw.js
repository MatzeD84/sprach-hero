const VERSION = "sprach-hero-a1c7b40730a6ad5e";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=fc40245d3278b811",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=70423441968b9868",
  "/backup.js?v=6977265e8a8b79a9",
  "/categories.js?v=ea679eaf254a807d",
  "/collection.js?v=e87959afbabaf327",
  "/dashboard-hero.js?v=8d948d97341e4e93",
  "/data.js?v=8bf2f6992f138f35",
  "/excel-core.js?v=d766863d230ff9ed",
  "/excel-ui.js?v=588476d70cd1dbda",
  "/excel-workbook.js?v=84836f4692c1c9e3",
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
  "/insights.js?v=78b25aa30dd2f5b5",
  "/learning.js?v=bbe8842e94932bf7",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pwa.js?v=14a5267ede60fea5",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=a7d1c35889381d90",
  "/resets.js?v=8a3f8f4ef0dc504b",
  "/session.js?v=d90de85372eb81c1",
  "/speech.js?v=44452db2e01e68dd",
  "/state.js?v=8cebdcd5ad647e6f",
  "/storage.js?v=adb52f44871d48a6",
  "/study-content.js?v=09f1f0757983b00c",
  "/style.css?v=1b2c3a0f4859a63c",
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
