const VERSION = "sprach-hero-68f7d8daed4759ad";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=d749ffcc18b2745c",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=70423441968b9868",
  "/backup.js?v=db40dde6b4da6adc",
  "/categories.js?v=4f5e9c1ad9ea5932",
  "/collection.js?v=50fa1115b7aad41d",
  "/dashboard-hero.js?v=e8a9b0c0f36fc1b0",
  "/data.js?v=8bf2f6992f138f35",
  "/directions.js?v=37d3e4bc82b93ccb",
  "/example-pinyin.js?v=19519c124c151229",
  "/excel-core.js?v=a4a03c173078ba54",
  "/excel-ui.js?v=759d1b2b78740585",
  "/excel-workbook.js?v=908bd68877433057",
  "/favicon-32.png",
  "/favicon-48.png",
  "/favorites.js?v=c566d6e0ec5371e5",
  "/fflate.js?v=5c88bb8bb7d4d3e4",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/icon.svg",
  "/icons.js?v=3e16878486e18f81",
  "/import-history.js?v=3387f24037ec3c42",
  "/index.html",
  "/insights.js?v=7c1b1a520d919b0a",
  "/learning.js?v=e9a0d133e9e74a2b",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pinyin-pro.js?v=6edf45e75edbb065",
  "/pwa.js?v=14a5267ede60fea5",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=c81f4e12f25b7955",
  "/resets.js?v=38916ff527d1c20b",
  "/session.js?v=d7fdb9811a321b9d",
  "/speech.js?v=44452db2e01e68dd",
  "/state.js?v=c418829770a71609",
  "/storage.js?v=71787eba3efe93bb",
  "/study-content.js?v=cd35d4950caf7c25",
  "/style.css?v=9ca6b741c2acbe15",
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
