/* Groundwork service worker — capability detection, conservative caching.
 * Do NOT cache decrypted DMs, private attachments, campaign review docs,
 * or private-room data.
 */
const CACHE = "groundwork-public-v1";
const ALLOW = ["/manifest.webmanifest", "/icons/"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/manifest.webmanifest"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET") return;
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname.includes("messages")) return;
  const ok = ALLOW.some((p) => url.pathname.startsWith(p));
  if (!ok) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(event.request);
      if (hit) return hit;
      const res = await fetch(event.request);
      if (res.ok) cache.put(event.request, res.clone());
      return res;
    }),
  );
});
