const VERSION = "sprach-hero-028479dbf72eac3a";
const ASSETS = [
  "/",
  "/app.js?v=43c8c8b97d82b98f",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=f521b12ad4e364da",
  "/categories.js?v=d650c717a40c9c53",
  "/collection.js?v=600f53451ad46138",
  "/data.js?v=8c8d6a8296790f25",
  "/excel-core.js?v=bc5b99f5b54ac4d2",
  "/excel-ui.js?v=7c3d77362c421642",
  "/excel-workbook.js?v=98ba5686e0d66ccd",
  "/favicon-32.png",
  "/favicon-48.png",
  "/fflate.js?v=5c88bb8bb7d4d3e4",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/icon.svg",
  "/icons.js?v=51e65ab2d950e5c0",
  "/import-history.js?v=1000037f35b13087",
  "/index.html",
  "/learning.js?v=edb1e99cb48a02ab",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/session.js?v=98d699cffc110913",
  "/speech.js?v=840aee94c1f5442a",
  "/state.js?v=ee4849647703efd8",
  "/storage.js?v=7fbbdeaa5662ab9c",
  "/style.css?v=3d85d73c6e28a1ff",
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
