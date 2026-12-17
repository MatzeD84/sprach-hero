const VERSION = "sprach-hero-4264f7c3e989132a";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=547e7d8bbeab0659",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=70423441968b9868",
  "/backup.js?v=76ad073d5bc0a79f",
  "/card-image.js?v=770d84d18c7a59bf",
  "/categories.js?v=2a5236d33f5fef03",
  "/category-learning.js?v=fbdb1508690b51fd",
  "/collection.js?v=2cc2cfd53e70ad8e",
  "/daily-progress.js?v=a488552e89691682",
  "/dashboard-hero.js?v=201c0e7c8f069411",
  "/data.js?v=8bf2f6992f138f35",
  "/dialogue-dashboard.js?v=9034e15c739486ef",
  "/dialogue-data.js?v=101bd3079251c3b4",
  "/dialogue-practice.js?v=cf9dba656635de40",
  "/dialogue-status.js?v=febe2305395b2fd8",
  "/dialogues.js?v=051198cc6c77d7a3",
  "/directions.js?v=5d160ef0c02b0a62",
  "/example-pinyin.js?v=19519c124c151229",
  "/excel-core.js?v=9a579bedcdfd4efc",
  "/excel-ui.js?v=f614ba803452edd2",
  "/excel-workbook.js?v=414dc455f5afc734",
  "/favicon-32.png",
  "/favicon-48.png",
  "/favorites.js?v=4c8326c2d103e146",
  "/fflate.js?v=5c88bb8bb7d4d3e4",
  "/grammar-curriculum.js?v=1d59cd1122d8f4f3",
  "/grammar-dashboard.js?v=e44c1f60bfc72675",
  "/grammar-data.js?v=fa792181421321d2",
  "/grammar-exercises-expanded.js?v=40944bca2d3ffe18",
  "/grammar-extra.js?v=c4ef3d79706b168d",
  "/grammar-hsk1-exercises.js?v=e7aa84ef4cf6316a",
  "/grammar-hsk1.js?v=5e2faabed9dde9bc",
  "/grammar-hsk2.js?v=4c484a35fa6e3dd3",
  "/grammar-library.js?v=82ad5fbea1b6eea5",
  "/grammar-pinyin.js?v=a78893fa47a106bb",
  "/grammar-progress.js?v=e410b3f1acbbe210",
  "/grammar-transfer.js?v=008a8f9d02c6bca0",
  "/grammar.js?v=1d95048609f56646",
  "/hidden-pool.js?v=0b7df774ca991b60",
  "/hidden-vocabulary.js?v=7dcd5944c3bd602c",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/icon.svg",
  "/icons.js?v=769731e7ce533883",
  "/import-history.js?v=3387f24037ec3c42",
  "/index.html",
  "/insights.js?v=bb510edeededb2f7",
  "/learning-areas.js?v=cd3e4c66b4b83c36",
  "/learning.js?v=a667b8e776055796",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pinyin-pro.js?v=6edf45e75edbb065",
  "/pwa.js?v=14a5267ede60fea5",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=3203bd1568fc40d0",
  "/resets.js?v=58d961bedc218c22",
  "/session.js?v=0225edca19ab5e6c",
  "/speech.js?v=31021ecd5dbbe837",
  "/state.js?v=9ea159636a0828c3",
  "/storage.js?v=be1791b9d8648eb8",
  "/study-content.js?v=48f6967ef8a140b6",
  "/style.css?v=7e223dd0d6c7006b",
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
