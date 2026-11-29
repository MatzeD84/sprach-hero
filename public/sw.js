const VERSION = "sprach-hero-b07bcbc8c446c0b4";
const ASSETS = [
  "/",
  "/app.js?v=4de3e8adef5e32f1",
  "/apple-touch-icon.png",
  "/auth-ui.js?v=f521b12ad4e364da",
  "/categories.js?v=d650c717a40c9c53",
  "/collection.js?v=5522012de5a24ed8",
  "/data.js?v=8c8d6a8296790f25",
  "/excel-core.js?v=63a54ba0e81b7e05",
  "/excel-ui.js?v=b71b5410736242ec",
  "/excel-workbook.js?v=86b34b4cd8803259",
  "/favicon-32.png",
  "/favicon-48.png",
  "/fflate.js?v=5c88bb8bb7d4d3e4",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/icon.svg",
  "/import-history.js?v=1000037f35b13087",
  "/index.html",
  "/learning.js?v=edb1e99cb48a02ab",
  "/logo-hero.png",
  "/manifest.webmanifest",
  "/session.js?v=98d699cffc110913",
  "/speech.js?v=840aee94c1f5442a",
  "/state.js?v=9d227b4a84d037ed",
  "/storage.js?v=774c7f27d18b8264",
  "/style.css?v=f322d29d6d18e4f6",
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
