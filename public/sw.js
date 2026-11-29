const VERSION = "sprach-hero-749e57ea4cd02603";
const ASSETS = [
  "/",
  "/app.js?v=b4e01917cfde483a",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=f521b12ad4e364da",
  "/categories.js?v=a9b00e57ed3794cc",
  "/collection.js?v=3c93cc67f9cb9129",
  "/data.js?v=e6de5bdad7451846",
  "/excel-core.js?v=43087f26fa8ec060",
  "/excel-ui.js?v=3867b48386012dda",
  "/excel-workbook.js?v=84c86f4e30c55b15",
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
  "/learning.js?v=bbe8842e94932bf7",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/pwa.js?v=ec11e9f644d16523",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=95764c9e598c4f92",
  "/session.js?v=98d699cffc110913",
  "/speech.js?v=840aee94c1f5442a",
  "/state.js?v=ea9101b1a7f9014a",
  "/storage.js?v=c8a8e432c15e673c",
  "/style.css?v=ae57b7858e4cc2bb",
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
