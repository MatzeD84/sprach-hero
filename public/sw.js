const VERSION = "sprach-hero-09aea17ba22af634";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=d00f7bac4e00bdc2",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=70423441968b9868",
  "/backup.js?v=f1d523293e22ad68",
  "/card-image.js?v=770d84d18c7a59bf",
  "/categories.js?v=e20d0a1fa59cb699",
  "/category-learning.js?v=0a90e5ffe4af9d19",
  "/collection.js?v=085b9c63dc6cbaa7",
  "/dashboard-hero.js?v=b4f1237b506c3382",
  "/data.js?v=8bf2f6992f138f35",
  "/dialogue-dashboard.js?v=23a937d608b97e62",
  "/dialogue-data.js?v=101bd3079251c3b4",
  "/dialogue-practice.js?v=aa9ac53da2782470",
  "/dialogue-status.js?v=92575879bd922a17",
  "/dialogues.js?v=df0dad5bd8b390b4",
  "/directions.js?v=81a4ca61d0df8d12",
  "/example-pinyin.js?v=19519c124c151229",
  "/excel-core.js?v=98c39b17daf51620",
  "/excel-ui.js?v=2430cdcf36ff2b8b",
  "/excel-workbook.js?v=d88dcf7d30cffc07",
  "/favicon-32.png",
  "/favicon-48.png",
  "/favorites.js?v=a64f4f93ebff4aec",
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
  "/state.js?v=ea153bb37ae4a287",
  "/storage.js?v=938bc8ed5d4df859",
  "/study-content.js?v=5361af4fe20da3a6",
  "/style.css?v=a193c5f5a3fb8c0c",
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
