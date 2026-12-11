const VERSION = "sprach-hero-864715efcee116f6";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=509ae21c5ddfaf02",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=70423441968b9868",
  "/backup.js?v=5f5966cbf3b23818",
  "/card-image.js?v=770d84d18c7a59bf",
  "/categories.js?v=1b16afb13ca6fabd",
  "/category-learning.js?v=fbdb1508690b51fd",
  "/collection.js?v=05409a3e3cc48a88",
  "/dashboard-hero.js?v=bc46a6364b387810",
  "/data.js?v=8bf2f6992f138f35",
  "/dialogue-dashboard.js?v=db9d0ac8341d597c",
  "/dialogue-data.js?v=101bd3079251c3b4",
  "/dialogue-practice.js?v=932cefacd4499d3a",
  "/dialogue-status.js?v=eaefb4b93ff06f13",
  "/dialogues.js?v=daf51d1fbdd997d0",
  "/directions.js?v=6af60eca95de7773",
  "/example-pinyin.js?v=19519c124c151229",
  "/excel-core.js?v=26f6df0194d6ddf3",
  "/excel-ui.js?v=3f82532824057112",
  "/excel-workbook.js?v=d43d7a8211ebff70",
  "/favicon-32.png",
  "/favicon-48.png",
  "/favorites.js?v=6422d6ce920b8806",
  "/fflate.js?v=5c88bb8bb7d4d3e4",
  "/grammar-dashboard.js?v=88849c515f7b66de",
  "/grammar-data.js?v=15b037778b52461c",
  "/grammar-extra.js?v=3ee2a6a9e72bccd1",
  "/grammar-library.js?v=67c33f946d9af9dd",
  "/grammar-pinyin.js?v=a78893fa47a106bb",
  "/grammar-progress.js?v=3ccc1a591f35144b",
  "/grammar.js?v=8a3cf887cf422fff",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/icon.svg",
  "/icons.js?v=769731e7ce533883",
  "/import-history.js?v=3387f24037ec3c42",
  "/index.html",
  "/insights.js?v=592ef0e95c2a935b",
  "/learning-areas.js?v=cd3e4c66b4b83c36",
  "/learning.js?v=e9a0d133e9e74a2b",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pinyin-pro.js?v=6edf45e75edbb065",
  "/pwa.js?v=14a5267ede60fea5",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=8fc56a3270716b0d",
  "/resets.js?v=58d961bedc218c22",
  "/session.js?v=5c6584274804ff38",
  "/speech.js?v=31021ecd5dbbe837",
  "/state.js?v=6369242d34e847f5",
  "/storage.js?v=05b46cd4d533bbbb",
  "/study-content.js?v=5361af4fe20da3a6",
  "/style.css?v=e805b4e985f11a24",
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
