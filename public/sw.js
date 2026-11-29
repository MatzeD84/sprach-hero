const VERSION = "sprach-hero-a54a9a2da911f852";
const ASSETS = [
  "/",
  "/app.js?v=8112e9be4c3d4262",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=f521b12ad4e364da",
  "/categories.js?v=652d7e5d59468598",
  "/collection.js?v=ca9145daf12059ba",
  "/data.js?v=e6de5bdad7451846",
  "/excel-core.js?v=3b969df0dc7adbd6",
  "/excel-ui.js?v=bbe2bf351787eb57",
  "/excel-workbook.js?v=621c373ca7852423",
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
  "/learning.js?v=d745c04bd31d8e82",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/session.js?v=98d699cffc110913",
  "/speech.js?v=840aee94c1f5442a",
  "/state.js?v=c33ddfd0c8359419",
  "/storage.js?v=f10a053417212e69",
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
