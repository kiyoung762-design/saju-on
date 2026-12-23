/* 운명(運命) 서비스 워커 — 앱 껍데기와 이미지·만세력 엔진을 캐시해 오프라인에서도 열린다.
   생년월일시와 저장한 사주는 이 기기의 브라우저(localStorage)에만 있고 서버로 보내지 않는다. */
const CACHE = 'unmyeong-shell-v1';
const FILES = [
  './',
  './index.html',
  './privacy.html',
  './styles.css',
  './manifest.json',
  './vendor/lunar.js',
  './js/saju.js',
  './js/content.ko.js',
  './js/content.en.js',
  './js/content.ja.js',
  './js/content.hi.js',
  './js/app.js',
  './assets/hero-ko.jpg',
  './assets/hero-en.jpg',
  './assets/hero-ja.jpg',
  './assets/hero-hi.jpg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-512-maskable.png',
  './assets/apple-touch-icon.png',
  './assets/favicon.png',
  './assets/favicon-32.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()).catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 페이지 이동: 네트워크 우선(새 버전 반영) → 실패 시 캐시
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) (await caches.open(CACHE)).put(req, fresh.clone());
        return fresh;
      } catch (err) {
        return (await caches.match(req)) || (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  // 정적 자산: 캐시 우선 + 뒤에서 조용히 갱신
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) {
      fetch(req).then((fresh) => { if (fresh && fresh.ok) cache.put(req, fresh.clone()); }).catch(() => {});
      return hit;
    }
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) cache.put(req, fresh.clone());
      return fresh;
    } catch (err) {
      return Response.error();
    }
  })());
});
