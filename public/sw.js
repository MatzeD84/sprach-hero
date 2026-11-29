const VERSION = "sprach-hero-d0e9668fe5f3b30e";
const ASSETS = [
  "/",
  "/app.js?v=ee9fc6c428c2d860",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=f521b12ad4e364da",
  "/categories.js?v=d650c717a40c9c53",
  "/collection.js?v=600f53451ad46138",
  "/data.js?v=8c8d6a8296790f25",
  "/excel-core.js?v=7e6ca32324e0625c",
  "/excel-ui.js?v=f2a4762f2c150b3a",
  "/excel-workbook.js?v=824c6f75a77a7aa2",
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
  "/learning.js?v=edb1e99cb48a02ab",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/session.js?v=98d699cffc110913",
  "/speech.js?v=840aee94c1f5442a",
  "/state.js?v=7c6afac5414598d8",
  "/storage.js?v=a947b6d73228af87",
  "/style.css?v=8a9c396fe179c886",
  "/webauthn.js?v=ab69e2d3f96a81bd"
];
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("sprach-hero-") && k !== VERSION)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (event) => {
  if (
    event.request.method !== "GET" ||
    new URL(event.request.url).pathname.startsWith("/api/") ||
    new URL(event.request.url).origin !== self.location.origin
  )
    return;
  event.respondWith(
    fetch(event.request).catch(() =>
      caches
        .match(event.request)
        .then(
          (hit) =>
            hit || new Response("Offline nicht verfügbar", { status: 503 }),
        ),
    ),
  );
});
