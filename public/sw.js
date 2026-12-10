/* Service worker: abre o app sem internet e guarda as imagens dos exercícios */
const V = "sola-v4";
const SHELL = ["/", "/index.html", "/css/app.css", "/js/app.js", "/js/data.js", "/js/run.js", "/js/plano.js", "/js/cadastro.js", "/js/fb.js",
  "/js/firebase-config.js", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/__/") || u.pathname.startsWith("/strava/")) return;
  if (u.pathname.startsWith("/img/") || u.pathname.startsWith("/icons/")) {
    e.respondWith(caches.open(V).then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => {
      if (n.ok) c.put(e.request, n.clone());
      return n;
    }))));
    return;
  }
  e.respondWith(fetch(e.request).then(n => {
    if (n.ok) { const cp = n.clone(); caches.open(V).then(c => c.put(e.request, cp)); }
    return n;
  }).catch(() => caches.match(e.request).then(r => r || caches.match("/index.html"))));
});
