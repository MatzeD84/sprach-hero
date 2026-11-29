const VERSION = "sprach-hero-afe6151588104af7";
const ASSETS = [
  "/",
  "/app.js?v=8715c33c2b4d2fa4",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=f521b12ad4e364da",
  "/categories.js?v=652d7e5d59468598",
  "/collection.js?v=ca9145daf12059ba",
  "/data.js?v=e6de5bdad7451846",
  "/excel-core.js?v=8cfa94f9cf4056df",
  "/excel-ui.js?v=bf60673a25912e18",
  "/excel-workbook.js?v=3e4797d46075b24a",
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
  "/learning.js?v=8fa108571b17b0fa",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/reports.css?v=5b5d94e607215cc0",
  "/reports.js?v=3fd238825121e863",
  "/session.js?v=98d699cffc110913",
  "/speech.js?v=840aee94c1f5442a",
  "/state.js?v=58adaf383a67f068",
  "/storage.js?v=4152113cb05a4be8",
  "/style.css?v=d24378f6d617e529",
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
