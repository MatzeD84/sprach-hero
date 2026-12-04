const VERSION = "sprach-hero-90a31e4817c1d09b";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=3a7dfb9834c4ccf7",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=70423441968b9868",
  "/backup.js?v=3fcf55fdb39d1fd5",
  "/categories.js?v=bc685f9a25bb337b",
  "/category-learning.js?v=0a90e5ffe4af9d19",
  "/collection.js?v=08c71d4f90e9f799",
  "/dashboard-hero.js?v=afb46c8536160291",
  "/data.js?v=8bf2f6992f138f35",
  "/dialogue-dashboard.js?v=10de0222fdde6886",
  "/dialogue-data.js?v=63559ac652ede5bd",
  "/dialogue-practice.js?v=2a64caf803524fa5",
  "/dialogue-status.js?v=e99636a797ab7681",
  "/dialogues.js?v=6ddbb6f2e808f294",
  "/directions.js?v=81a4ca61d0df8d12",
  "/example-pinyin.js?v=19519c124c151229",
  "/excel-core.js?v=86f14ed755e335ab",
  "/excel-ui.js?v=b5fdac9e763a920b",
  "/excel-workbook.js?v=557760c04b4302f5",
  "/favicon-32.png",
  "/favicon-48.png",
  "/favorites.js?v=03b7db4274b0961a",
  "/fflate.js?v=5c88bb8bb7d4d3e4",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/icon.svg",
  "/icons.js?v=5dfa09f9ff0f44fd",
  "/import-history.js?v=3387f24037ec3c42",
  "/index.html",
  "/insights.js?v=054c3cf9dc8ccc91",
  "/learning.js?v=e9a0d133e9e74a2b",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pinyin-pro.js?v=6edf45e75edbb065",
  "/pwa.js?v=14a5267ede60fea5",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=2a6dc1bc010b9bd8",
  "/resets.js?v=58d961bedc218c22",
  "/session.js?v=5663804049eba942",
  "/speech.js?v=31021ecd5dbbe837",
  "/state.js?v=5729fcd54eb75aea",
  "/storage.js?v=abd4b0d134b47080",
  "/study-content.js?v=cd35d4950caf7c25",
  "/style.css?v=30cf8afda2a42907",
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
