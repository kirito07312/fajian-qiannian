const CACHE = "fazhi-quiz-v6";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./questions.js",
  "./data/xianqin.js",
  "./data/qinhan.js",
  "./data/weijin.js",
  "./data/suitang.js",
  "./data/songyuan.js",
  "./data/mingqing.js",
  "./data/jindai.js",
  "./data/cases.js", "./audio.js",
  "./scenes.js", "./app.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("fazhi-quiz-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(e.request, {ignoreSearch: true});
    return hit || fetch(e.request);
  }));
});

