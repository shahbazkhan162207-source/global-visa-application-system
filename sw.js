/* Viyora offline shell: app shell/static assets only, never API/account data. */
const CACHE = "viyora-shell-v1";
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(["./", "./index.html", "./manifest.webmanifest", "./icon.svg"])).then(() => self.skipWaiting()).catch(() => undefined));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()).catch(() => undefined));
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/actions")) return;
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((cache) => cache.put("./index.html", copy)).catch(() => undefined); return res; }).catch(() => caches.match("./index.html")));
    return;
  }
  event.respondWith(caches.match(req).then((cached) => {
    const network = fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => undefined); } return res; }).catch(() => cached);
    return cached || network;
  }));
});
