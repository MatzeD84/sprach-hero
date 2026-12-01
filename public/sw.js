const VERSION = "sprach-hero-cbd696c90358ea69";
const ASSETS = [
  "/",
  "/accessibility.js?v=944f36bdc05550c8",
  "/app.js?v=98e9de65031ecffe",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=f521b12ad4e364da",
  "/backup.js?v=d6b68f76d42c823a",
  "/categories.js?v=eabd99d88d242ef3",
  "/collection.js?v=fe1475a720d4d530",
  "/data.js?v=719fdad2480d369c",
  "/excel-core.js?v=4fa40d999684beca",
  "/excel-ui.js?v=ac4c6337aebb4b00",
  "/excel-workbook.js?v=ad9e20d70db2d81d",
  "/favicon-32.png",
  "/favicon-48.png",
  "/fflate.js?v=5c88bb8bb7d4d3e4",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/icon.svg",
  "/icons.js?v=51e65ab2d950e5c0",
  "/import-history.js?v=3387f24037ec3c42",
  "/index.html",
  "/insights.js?v=9d9de13792000cf3",
  "/learning.js?v=bbe8842e94932bf7",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pwa.js?v=da00dd21bdb7ee81",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=eb2ecd29dfadf08b",
  "/session.js?v=339f517bc3eabb46",
  "/speech.js?v=8fec39d814416481",
  "/state.js?v=78a00fdc5c5b8fdb",
  "/storage.js?v=1784fc7e8d2ed5ae",
  "/style.css?v=632a340fc6346213",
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
