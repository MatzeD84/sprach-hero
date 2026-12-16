const VERSION = "sprach-hero-f571f113880726cc";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=2f11aeae441ddd94",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=70423441968b9868",
  "/backup.js?v=5f5966cbf3b23818",
  "/card-image.js?v=770d84d18c7a59bf",
  "/categories.js?v=51b6136a030e42df",
  "/category-learning.js?v=fbdb1508690b51fd",
  "/collection.js?v=6cfcd43011306e10",
  "/daily-progress.js?v=60651d4ac091e7c8",
  "/dashboard-hero.js?v=201c0e7c8f069411",
  "/data.js?v=8bf2f6992f138f35",
  "/dialogue-dashboard.js?v=a8889b3e0c5cff88",
  "/dialogue-data.js?v=101bd3079251c3b4",
  "/dialogue-practice.js?v=a0dcec822e077ef3",
  "/dialogue-status.js?v=026d4d21a86aeaf1",
  "/dialogues.js?v=9e89d98980df314c",
  "/directions.js?v=d1afd6799637d43a",
  "/example-pinyin.js?v=19519c124c151229",
  "/excel-core.js?v=26f6df0194d6ddf3",
  "/excel-ui.js?v=db7c253a82045c8c",
  "/excel-workbook.js?v=d43d7a8211ebff70",
  "/favicon-32.png",
  "/favicon-48.png",
  "/favorites.js?v=01e756289e39f3b5",
  "/fflate.js?v=5c88bb8bb7d4d3e4",
  "/grammar-curriculum.js?v=1d59cd1122d8f4f3",
  "/grammar-dashboard.js?v=63b4ff1e0b4178c3",
  "/grammar-data.js?v=fa792181421321d2",
  "/grammar-exercises-expanded.js?v=40944bca2d3ffe18",
  "/grammar-extra.js?v=c4ef3d79706b168d",
  "/grammar-hsk1-exercises.js?v=e7aa84ef4cf6316a",
  "/grammar-hsk1.js?v=5e2faabed9dde9bc",
  "/grammar-hsk2.js?v=4c484a35fa6e3dd3",
  "/grammar-library.js?v=7040f304ec15c5c4",
  "/grammar-pinyin.js?v=a78893fa47a106bb",
  "/grammar-progress.js?v=91930dfee89f3aba",
  "/grammar-transfer.js?v=008a8f9d02c6bca0",
  "/grammar.js?v=ad3c12acd5995a5e",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/icon.svg",
  "/icons.js?v=769731e7ce533883",
  "/import-history.js?v=3387f24037ec3c42",
  "/index.html",
  "/insights.js?v=a29eebb266b0f3e3",
  "/learning-areas.js?v=cd3e4c66b4b83c36",
  "/learning.js?v=bbaeb754805c88d8",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pinyin-pro.js?v=6edf45e75edbb065",
  "/pwa.js?v=14a5267ede60fea5",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=6cdf0d87eed62e48",
  "/resets.js?v=58d961bedc218c22",
  "/session.js?v=95fae56c1e289019",
  "/speech.js?v=31021ecd5dbbe837",
  "/state.js?v=6369242d34e847f5",
  "/storage.js?v=05b46cd4d533bbbb",
  "/study-content.js?v=48f6967ef8a140b6",
  "/style.css?v=fa941da738b03263",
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
