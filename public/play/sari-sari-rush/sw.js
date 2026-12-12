// Offline cache for Sari-Sari Rush. Bump VERSION on every release.
const VERSION = "ssr-v5";
const FILES = ["index.html", "game.html", "fonts.css", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png",
  "fonts/jetbrainsmono-latin-ext-a83f17.woff2","fonts/jetbrainsmono-latin-f70309.woff2","fonts/pixelifysans-latin-17c030.woff2","fonts/pixelifysans-latin-ext-39e3b5.woff2","fonts/sora-latin-4fa0aa.woff2","fonts/sora-latin-ext-f9e5e3.woff2"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
    return res;
  })));
});
