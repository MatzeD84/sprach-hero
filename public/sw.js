const VERSION = "sprach-hero-f02e871194454a59";
const ASSETS = [
  "/",
  "/app.js?v=516f665ea740e235",
  "/auth-ui.js?v=ae4240643d219c24",
  "/categories.js?v=d650c717a40c9c53",
  "/collection.js?v=ed5994485ae76936",
  "/data.js?v=8c8d6a8296790f25",
  "/icon.svg",
  "/index.html",
  "/learning.js?v=edb1e99cb48a02ab",
  "/manifest.webmanifest",
  "/session.js?v=98d699cffc110913",
  "/speech.js?v=840aee94c1f5442a",
  "/state.js?v=fb4dad21984303a8",
  "/storage.js?v=92283ff3995d7ce3",
  "/style.css?v=65fbddb9572a9679",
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
