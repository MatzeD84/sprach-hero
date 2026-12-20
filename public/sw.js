const VERSION = "sprach-hero-32fb4e8f81fece8f";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=364986161608aa41",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=70423441968b9868",
  "/backup.js?v=0c1a3971a84cfe75",
  "/card-image.js?v=770d84d18c7a59bf",
  "/categories.js?v=594539f2181aa62f",
  "/category-learning.js?v=eebd8920b9f274ad",
  "/collection.js?v=11eca393fa2e8631",
  "/daily-progress.js?v=951d64a0d5030624",
  "/dashboard-hero.js?v=5dd5d413ae03021f",
  "/data.js?v=8bf2f6992f138f35",
  "/dialogue-dashboard.js?v=9be52786d767fd5b",
  "/dialogue-data.js?v=101bd3079251c3b4",
  "/dialogue-practice.js?v=cf9dba656635de40",
  "/dialogue-status.js?v=febe2305395b2fd8",
  "/dialogues.js?v=9c66ec77c15823c5",
  "/directions.js?v=07e7909577d745d8",
  "/example-pinyin.js?v=19519c124c151229",
  "/excel-core.js?v=8ced658cdb5c3325",
  "/excel-ui.js?v=e6d8e89b415f6acd",
  "/excel-workbook.js?v=1e9403124769a522",
  "/favicon-32.png",
  "/favicon-48.png",
  "/favorites.js?v=b5a324e0037e83db",
  "/fflate.js?v=5c88bb8bb7d4d3e4",
  "/grammar-curriculum.js?v=3704868ad5c15a59",
  "/grammar-dashboard.js?v=c56d7b525b9cc13b",
  "/grammar-data.js?v=9051ed09c7c40b88",
  "/grammar-exercises-expanded.js?v=40944bca2d3ffe18",
  "/grammar-extra.js?v=c4ef3d79706b168d",
  "/grammar-hsk1-exercises.js?v=e7aa84ef4cf6316a",
  "/grammar-hsk1.js?v=5e2faabed9dde9bc",
  "/grammar-hsk2.js?v=4c484a35fa6e3dd3",
  "/grammar-hsk3.js?v=308571ed28f1788f",
  "/grammar-library.js?v=1b4bfde60a50d23b",
  "/grammar-pinyin.js?v=a78893fa47a106bb",
  "/grammar-progress.js?v=e851b5b837622e0b",
  "/grammar-transfer.js?v=008a8f9d02c6bca0",
  "/grammar.js?v=7b33f3506c5ab25c",
  "/hidden-pool.js?v=79884d5f6b3672db",
  "/hidden-vocabulary.js?v=45a800c1cdff5eee",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/icon.svg",
  "/icons.js?v=769731e7ce533883",
  "/import-history.js?v=3387f24037ec3c42",
  "/index.html",
  "/insights.js?v=fc934ce1858acdd4",
  "/learning-areas.js?v=cd3e4c66b4b83c36",
  "/learning.js?v=a667b8e776055796",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pinyin-pro.js?v=6edf45e75edbb065",
  "/pwa.js?v=14a5267ede60fea5",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=9fb16bd46363d63d",
  "/resets.js?v=58d961bedc218c22",
  "/session.js?v=3f0961b43981923e",
  "/speech.js?v=31021ecd5dbbe837",
  "/state.js?v=b1c9d42dba9164e6",
  "/storage.js?v=fee09d0bc1e4dc96",
  "/study-content.js?v=718e46d7de87018d",
  "/style.css?v=7a8cec19b10d0b84",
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
