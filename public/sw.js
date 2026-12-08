const VERSION = "sprach-hero-ad51976202d9eaa1";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=b94118f3606d284d",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=70423441968b9868",
  "/backup.js?v=0c65c1d2f85b4285",
  "/card-image.js?v=770d84d18c7a59bf",
  "/categories.js?v=2e1343bfa84ed627",
  "/category-learning.js?v=0a90e5ffe4af9d19",
  "/collection.js?v=d8fca91a5f47e622",
  "/dashboard-hero.js?v=b4f1237b506c3382",
  "/data.js?v=8bf2f6992f138f35",
  "/dialogue-dashboard.js?v=db9d0ac8341d597c",
  "/dialogue-data.js?v=101bd3079251c3b4",
  "/dialogue-practice.js?v=932cefacd4499d3a",
  "/dialogue-status.js?v=eaefb4b93ff06f13",
  "/dialogues.js?v=e0bf2d4efbde3869",
  "/directions.js?v=6af60eca95de7773",
  "/example-pinyin.js?v=19519c124c151229",
  "/excel-core.js?v=5573c54fe33bd9a3",
  "/excel-ui.js?v=d7db9875013094ab",
  "/excel-workbook.js?v=6cd92b70e4c7e0c8",
  "/favicon-32.png",
  "/favicon-48.png",
  "/favorites.js?v=993bafb1c627d047",
  "/fflate.js?v=5c88bb8bb7d4d3e4",
  "/grammar-dashboard.js?v=5979c6dfaf5ac202",
  "/grammar-data.js?v=15b037778b52461c",
  "/grammar-extra.js?v=3ee2a6a9e72bccd1",
  "/grammar-library.js?v=e7636d773f6df691",
  "/grammar-progress.js?v=3ccc1a591f35144b",
  "/grammar.js?v=f56fd53c001ced9f",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/icon.svg",
  "/icons.js?v=769731e7ce533883",
  "/import-history.js?v=3387f24037ec3c42",
  "/index.html",
  "/insights.js?v=c4d82308310837f5",
  "/learning-areas.js?v=cd3e4c66b4b83c36",
  "/learning.js?v=e9a0d133e9e74a2b",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pinyin-pro.js?v=6edf45e75edbb065",
  "/pwa.js?v=14a5267ede60fea5",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=e1b7a3ee07d0b443",
  "/resets.js?v=58d961bedc218c22",
  "/session.js?v=96ee3870289e5b31",
  "/speech.js?v=31021ecd5dbbe837",
  "/state.js?v=289d15567c1985c7",
  "/storage.js?v=3303c735f78c8008",
  "/study-content.js?v=5361af4fe20da3a6",
  "/style.css?v=6a6833a142dc5882",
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
