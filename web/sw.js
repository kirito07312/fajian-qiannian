const CACHE = "fazhi-quiz-v59";
const MUSIC_CACHE = "fazhi-music-v2";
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
  "./data/cases.js", "./data/archives.js", "./audio.js",
  "./scenes.js", "./covers.js", "./cards.js", "./lore.js", "./subjective.js", "./app.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
  "./themes/T_cloisonne.jpg", "./themes/T_baroque.jpg", "./themes/T_dunhuang.jpg",
  "./themes/T_xianqin.jpg", "./themes/T_qinhan.jpg", "./themes/T_weijin.jpg", "./themes/T_suitang.jpg",
  "./themes/T_songyuan.jpg", "./themes/T_mingqing.jpg", "./themes/T_jindai.jpg",
  "./themes/F_ur.png", "./themes/F_ssr.png", "./themes/F_sr.png",
  "./portraits/C01.jpg", "./portraits/C02.jpg", "./portraits/C03.jpg", "./portraits/C04.jpg", "./portraits/C05.jpg",
  "./portraits/C06.jpg", "./portraits/C07.jpg", "./portraits/C08.jpg", "./portraits/C09.jpg", "./portraits/C10.jpg",
  "./portraits/C11.jpg", "./portraits/C12.jpg", "./portraits/C13.jpg", "./portraits/C14.jpg", "./portraits/C15.jpg",
  "./portraits/C16.jpg", "./portraits/C17.jpg", "./portraits/C18.jpg", "./portraits/C19.jpg", "./portraits/C20.jpg",
  "./portraits/C21.jpg", "./portraits/C22.jpg", "./portraits/C23.jpg", "./portraits/C24.jpg", "./portraits/C25.jpg",
  "./portraits/C26.jpg", "./portraits/C27.jpg", "./portraits/C28.jpg", "./portraits/C29.jpg", "./portraits/C30.jpg",
  "./portraits/C31.jpg", "./portraits/C32.jpg", "./portraits/C33.jpg", "./portraits/C34.jpg", "./portraits/C35.jpg",
  "./portraits/C36.jpg", "./portraits/C37.jpg", "./portraits/C38.jpg", "./portraits/C39.jpg", "./portraits/C40.jpg",
  "./portraits/C41.jpg", "./portraits/C42.jpg", "./portraits/C43.jpg", "./portraits/C44.jpg", "./portraits/C45.jpg",
  "./portraits/C46.jpg", "./portraits/C47.jpg", "./portraits/C48.jpg", "./portraits/C49.jpg", "./portraits/C50.jpg",
  "./portraits/C51.jpg", "./portraits/C52.jpg", "./portraits/C53.jpg", "./portraits/C54.jpg", "./portraits/C55.jpg",
  "./portraits/C56.jpg",
  "./portraits/C57.jpg", "./portraits/C58.jpg", "./portraits/C59.jpg", "./portraits/C60.jpg", "./portraits/C61.jpg",
  "./portraits/C62.jpg", "./portraits/C63.jpg", "./portraits/C64.jpg", "./portraits/C65.jpg", "./portraits/C66.jpg",
  "./portraits/C67.jpg", "./portraits/C68.jpg", "./portraits/C69.jpg", "./portraits/C70.jpg",
  "./portraits/C71.jpg", "./portraits/C72.jpg", "./portraits/C73.jpg", "./portraits/C74.jpg", "./portraits/C75.jpg",
  "./portraits/C76.jpg", "./portraits/C77.jpg", "./portraits/C78.jpg", "./portraits/C79.jpg", "./portraits/C80.jpg",
  "./portraits/C81.jpg", "./portraits/C82.jpg", "./portraits/C83.jpg", "./portraits/C84.jpg", "./portraits/C85.jpg",
  "./portraits/C86.jpg", "./portraits/C87.jpg", "./portraits/C88.jpg", "./portraits/C89.jpg", "./portraits/C90.jpg",
  "./portraits/C91.jpg", "./portraits/C92.jpg", "./portraits/C93.jpg", "./portraits/C94.jpg", "./portraits/C95.jpg",
  "./portraits/C96.jpg", "./portraits/C97.jpg", "./portraits/C98.jpg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map(path => new Request(new URL(path, self.registration.scope), {cache:"reload"})))).then(() => self.skipWaiting()));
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
  if (url.pathname.endsWith(".mobileconfig")) return;
  if (((url.pathname.includes("/music/") || url.pathname.includes("/voices/")) && url.pathname.endsWith(".mp3")) ||
      (url.pathname.includes("/posters/") && url.pathname.endsWith(".mp4"))) {
    // 48 kHz 交响/奏鸣曲按需流式缓存，不阻塞首屏安装
    if (e.request.headers.has("range")) {
      e.respondWith(fetch(e.request));
      return;
    }
    e.respondWith(caches.open(MUSIC_CACHE).then(async (mc) => {
      const hit = await mc.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res && res.status === 200) mc.put(e.request, res.clone()).catch(() => {});
      return res;
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(e.request, {ignoreSearch: true});
    return hit || fetch(e.request);
  }));
});

