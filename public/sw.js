const VERSION = "sprach-hero-6c2fa9355792012d";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=c7ad889beeb7ba36",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=70423441968b9868",
  "/backup.js?v=19053a9527685ccf",
  "/categories.js?v=021030797bacdc82",
  "/category-learning.js?v=0a90e5ffe4af9d19",
  "/collection.js?v=f3787844447a41cb",
  "/dashboard-hero.js?v=3a53d3ac8259b363",
  "/data.js?v=8bf2f6992f138f35",
  "/directions.js?v=8db3bfb2042e4773",
  "/example-pinyin.js?v=19519c124c151229",
  "/excel-core.js?v=62a848d1b273c97e",
  "/excel-ui.js?v=b48044ea59722f08",
  "/excel-workbook.js?v=59166fa50ca957bd",
  "/favicon-32.png",
  "/favicon-48.png",
  "/favorites.js?v=f85ddaa1e0044984",
  "/fflate.js?v=5c88bb8bb7d4d3e4",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/icon.svg",
  "/icons.js?v=7a2efb3691ed4ccc",
  "/import-history.js?v=3387f24037ec3c42",
  "/index.html",
  "/insights.js?v=51a728642c34794f",
  "/learning.js?v=e9a0d133e9e74a2b",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pinyin-pro.js?v=6edf45e75edbb065",
  "/pwa.js?v=14a5267ede60fea5",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=8358bbc3d90fc546",
  "/resets.js?v=2e2a7d28459a7435",
  "/session.js?v=67e518c342af9f07",
  "/speech.js?v=44452db2e01e68dd",
  "/state.js?v=cc96b4e80be14aed",
  "/storage.js?v=58ccf5fd6a21523b",
  "/study-content.js?v=cd35d4950caf7c25",
  "/style.css?v=215376ae8b664ade",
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
