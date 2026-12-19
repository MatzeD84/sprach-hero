const VERSION = "sprach-hero-af9e53012a36d6ed";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=3e28dce7ebbdf5d0",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=70423441968b9868",
  "/backup.js?v=e2e53a4135b8f6ad",
  "/card-image.js?v=770d84d18c7a59bf",
  "/categories.js?v=fb4b87a179c88b79",
  "/category-learning.js?v=fbdb1508690b51fd",
  "/collection.js?v=3b748839ed7649a5",
  "/daily-progress.js?v=3ccc4f9130e2f698",
  "/dashboard-hero.js?v=5dd5d413ae03021f",
  "/data.js?v=8bf2f6992f138f35",
  "/dialogue-dashboard.js?v=c72ff91a25469fb9",
  "/dialogue-data.js?v=101bd3079251c3b4",
  "/dialogue-practice.js?v=cf9dba656635de40",
  "/dialogue-status.js?v=febe2305395b2fd8",
  "/dialogues.js?v=f8cfe464eb0d0e3b",
  "/directions.js?v=8be76f012eea161f",
  "/example-pinyin.js?v=19519c124c151229",
  "/excel-core.js?v=2ed365a4c65e041a",
  "/excel-ui.js?v=9b04c8c17967f63b",
  "/excel-workbook.js?v=12877a230e78b0b6",
  "/favicon-32.png",
  "/favicon-48.png",
  "/favorites.js?v=fa3352dcae3c09a1",
  "/fflate.js?v=5c88bb8bb7d4d3e4",
  "/grammar-curriculum.js?v=1d59cd1122d8f4f3",
  "/grammar-dashboard.js?v=9780062b50f2f541",
  "/grammar-data.js?v=fa792181421321d2",
  "/grammar-exercises-expanded.js?v=40944bca2d3ffe18",
  "/grammar-extra.js?v=c4ef3d79706b168d",
  "/grammar-hsk1-exercises.js?v=e7aa84ef4cf6316a",
  "/grammar-hsk1.js?v=5e2faabed9dde9bc",
  "/grammar-hsk2.js?v=4c484a35fa6e3dd3",
  "/grammar-library.js?v=d9d668a5e48f6308",
  "/grammar-pinyin.js?v=a78893fa47a106bb",
  "/grammar-progress.js?v=f1b854d0ebeb455c",
  "/grammar-transfer.js?v=008a8f9d02c6bca0",
  "/grammar.js?v=7abd7d73b9874ff5",
  "/hidden-pool.js?v=f5fcca5a6621f237",
  "/hidden-vocabulary.js?v=45a800c1cdff5eee",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/icon.svg",
  "/icons.js?v=769731e7ce533883",
  "/import-history.js?v=3387f24037ec3c42",
  "/index.html",
  "/insights.js?v=f7e206bca4a3b4dd",
  "/learning-areas.js?v=cd3e4c66b4b83c36",
  "/learning.js?v=a667b8e776055796",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pinyin-pro.js?v=6edf45e75edbb065",
  "/pwa.js?v=14a5267ede60fea5",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=0cc6996a82832193",
  "/resets.js?v=58d961bedc218c22",
  "/session.js?v=51a5d7aed38f0b69",
  "/speech.js?v=31021ecd5dbbe837",
  "/state.js?v=47834a01ab560a73",
  "/storage.js?v=4efaaa0d54ad020c",
  "/study-content.js?v=718e46d7de87018d",
  "/style.css?v=85dae1b1ad5f6f2b",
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
