/* 운명(運命) 서비스 워커 — 앱 껍데기와 이미지·만세력 엔진을 캐시해 오프라인에서도 열린다.
   생년월일시와 저장한 사주는 이 기기의 브라우저(localStorage)에만 있고 서버로 보내지 않는다.
   새 버전은 즉시 활성화(skipWaiting + clients.claim)하고 구버전 캐시를 지운다.
   코드(HTML/CSS/JS)는 네트워크 우선, 이미지·아이콘은 캐시 우선.
   v17: 오프닝 실사 영상(약 10초·720×1280·약 3MB·+faststart)·4개국 도입 mp3·K사주 부제.
   v18.1: 성우 음성 + 한지 두루마리를 한 장(#v18ScrollCard)으로 통합 — 슬림 마이크 버튼 + ♀/♂ 토글, 문장 탭 선택.
   v19: 맛보기(간략 요약·점수) + 블러 잠금(PRO) + 복채 3,900원 결제 모달 + Play 앱 서명 assetlinks 갱신.
   v20: 건당 복채(unmyeong_reading_once ₩3,900 · 사주 1건/궁합 1쌍) 소모품 전환 — 프로필 키별 해금,
        무료는 기본만(8글자·오행 레이더·오늘 일진 1줄) 나머지 전부 블라인드,
        결제 시 궁합 1회 무료 크레딧(unmyeong_compat_free_credits) 보너스.
   v20.1: 성우 한지 두루마리(5줄·성우 5클립) 전체 무료 공개 · 블라인드 베일은 가격 문구 0개 + 작은 금빛 자물쇠 아이콘만(탭 → #proModal).
   v20.2: 신당 문 열림 효과음(assets/opening/door-open.mp3 · 10초 · 영상 동기 · 건너뛰기 페이드아웃 · v16용 door-open-short.mp3) 추가.
   v20.3: 무료는 «한지 두루마리 기본 풀이»(내 일간·오행·사주 원국 기본 + 두루마리 텍스트·성우 재생)만,
        나머지 심화·상세 섹션 전부 블라인드(금빛 자물쇠 배지 + 하단 고정 «전체 풀이 열기» 바).
        웹도 PROMO_FREE_OPEN=false 로 유료 블라인드 활성화.
   v20.4: 개별 블라인드 카드의 반복 가격 버튼 제거(깔끔한 금빛 자물쇠 아이콘만) · 가격·결제 버튼은 하단 고정 바 1곳 ·
        결제 후 «📥 전체 풀이 소장 다운로드» — A4 4장 프리미엄 감정서 HTML(오프라인·인쇄/PDF, 한지+고재 목판+금박+낙관)
        + 친구 공유(Google Play 스토어 링크 포함) · 잠금 상태에선 다운로드 차단.
   v20.5: 화려한 결과 등장 연출(오행 5기운 원형 파동·금빛 회전 링 → 한지 두루마리 붓결 → 카드 스태거 + 금박 가루 파티클 · js/v205.js)
        + 해금된 상세 풀이 카드에 옛 나무(고재 목판)·한지 인셋·금박 이중 헤어라인·모서리 전통 문양·붉은 전각 낙관(命) 테마
        + 친구 초대 코드(UM-XXXXXX · localStorage) · 초대 공유 메시지(초대 코드 + Play 링크 + 언어별 아는 언니 숏츠 URL) UI
        + 감정서 1면 생년월일시 메타 구분자 정리. · SW unmyeong-shell-v20-5
   v20.5.2: 핵심 풀이 가림 제거 — 등장 오버레이를 본문 뒤(z-index 0) '조선 천문도·금박 패철' 아우라로 재설계
        (극세 금박 헤어라인 · 24절기/12지지 눈금 · 별자리 · 木火土金水 · 붉은 命 전각 · 바깥 21s/안쪽 29s 느린 회전 · 미세 금박 티끌 22개)
        → 두루마리 5줄·헤더·원국 글자를 절대 덮지 않음. 두루마리 본문 가독성 상향(15px·굵게·#1e140c)
        · 해금 상세 카드(.pro-wood) 흰 한지 → 짙은 옛 나무(고재 흑단·옻칠) + 아이보리/금빛 글자(명암비 ≥ 9:1) + 옻칠 서브 패널. · SW unmyeong-shell-v20-5-2
   v20.5.3: 첫 화면(표지·입력)에도 같은 조선 천문도·금박 패철 회전 고리 — 표지 배경·비네팅 위, 타이틀·입력 카드·CTA 뒤(z-index 0 · pointer-events none),
        바깥 21s 순회전·안쪽 29s 역회전, 표지가 걷히면 같은 자리·위상의 입력 아우라가 끊김 없이 이어받아 결과 화면 아우라로 자연스럽게 넘어간다. · SW unmyeong-shell-v20-5-3
   v18: 100% 성우 MP3 클립(로봇 TTS 0% · 4개국 75클립 24kHz 모노 64kbps -17 LUFS) 음성 풀이,
        한지 두루마리 붓글씨 · 오행 5기운 레이더 · 점괘 카드 3장 · 내 사주 포스터(1080×1920 PNG).
        영상·음성(media/Range) 요청은 서비스 워커 캐시를 거치지 않고 브라우저에 그대로 넘긴다(성우 mp3 미캐시).
   v20.5.4: 앱 업데이트 안내 표준(js/daon-update.js?v=20270102a · version.json latestVersion 19.2.0) — 앱 진입 시 최신 버전보다 낮으면 딥네이비+로열골드 업데이트 모달. version.json은 캐시하지 않고 네트워크에서 새로 읽는다. · SW unmyeong-shell-v20-5-4
   v20.5.5: 하단 푸터(입력·결과 2곳)에 작은 「DAONSOFT 다른 앱」 링크 버튼 추가(apps.html · 새 탭 · 4개국 KO/EN/JA/HI) · styles.css?v=19 · SW unmyeong-shell-v20-5-5 */
const CACHE = 'unmyeong-shell-v20-5-5';
const FILES = [
  './',
  './index.html',
  './privacy.html',
  './styles.css?v=19',
  './pro.css?v=8',
  './manifest.json',
  './vendor/lunar.js',
  './js/saju.js?v=7',
  './js/content.ko.js',
  './js/content.en.js',
  './js/content.ja.js',
  './js/content.hi.js',
  './js/detail.ko.js?v=1',
  './js/detail.en.js?v=1',
  './js/detail.ja.js?v=1',
  './js/detail.hi.js?v=1',
  './js/ultra.ko.js?v=1',
  './js/ultra.en.js?v=1',
  './js/ultra.ja.js?v=1',
  './js/ultra.hi.js?v=1',
  './js/sound.js',
  './js/ask.ko.js?v=1',
  './js/ask.en.js?v=1',
  './js/ask.ja.js?v=1',
  './js/ask.hi.js?v=1',
  './js/ask.js?v=1',
  './js/roast.ko.js?v=1',
  './js/roast.en.js?v=1',
  './js/roast.ja.js?v=1',
  './js/roast.hi.js?v=1',
  './js/roast.js?v=1',
  './js/v15.ko.js?v=1',
  './js/v15.en.js?v=1',
  './js/v15.ja.js?v=1',
  './js/v15.hi.js?v=1',
  './js/v15.js?v=2',
  './js/v16.ko.js?v=1',
  './js/v16.en.js?v=1',
  './js/v16.ja.js?v=1',
  './js/v16.hi.js?v=1',
  './js/v16.js?v=3',
  './js/v17.ko.js?v=3',
  './js/v17.en.js?v=3',
  './js/v17.ja.js?v=3',
  './js/v17.hi.js?v=3',
  './js/v17.js?v=4',
  './js/v18.ko.js?v=2',
  './js/v18.en.js?v=2',
  './js/v18.ja.js?v=2',
  './js/v18.hi.js?v=2',
  './js/v18.js?v=2',
  './js/v205.js?v=4',
  './js/app.js?v=17',
  './js/pro.js?v=7',
  './js/daon-update.js?v=20270102a',
  './assets/og-cover.jpg',
  './assets/splash-bg.jpg',
  './assets/splash-wide.jpg',
  './assets/hero-ko.jpg',
  './assets/hero-en.jpg',
  './assets/hero-ja.jpg',
  './assets/hero-hi.jpg',
  './assets/y2027-wood.jpg',
  './assets/y2027-fire.jpg',
  './assets/y2027-earth.jpg',
  './assets/y2027-metal.jpg',
  './assets/y2027-water.jpg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-512-maskable.png',
  './assets/apple-touch-icon.png',
  './assets/favicon.png',
  './assets/favicon-32.png',
  './assets/opening/poster.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    try {
      const c = await caches.open(CACHE);
      await Promise.all(FILES.map(async (f) => {
        try {
          const r = await fetch(f, { cache: 'reload' });
          if (r && r.ok) await c.put(f, r.clone());
        } catch (err) { /* 파일 하나 실패해도 설치 자체는 진행 */ }
      }));
    } catch (err) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  const d = e.data;
  if (d === 'SKIP_WAITING' || (d && d.type === 'SKIP_WAITING')) self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const path = url.pathname;

  /* v20.5.4: version.json(업데이트 안내 기준)은 서비스 워커 캐시를 거치지 않고 항상 네트워크에서 새로 읽는다 */
  if (/\/version\.json$/i.test(path)) return;

  /* v17: 영상·음성(media)과 Range(부분 요청)는 서비스 워커 캐시를 우회 — 스트리밍·구간 요청 보호 */
  let hasRange = false;
  try { hasRange = !!req.headers.get('range'); } catch (err) {}
  if (hasRange || req.destination === 'video' || req.destination === 'audio' || /\.(mp4|webm|m4v|mov|mp3|ogg|wav)$/i.test(path)) return;

  const isCode = req.mode === 'navigate' || req.destination === 'document' || req.destination === 'script' ||
    req.destination === 'style' || req.destination === 'worker' ||
    /\.(html|css|js|json)$/.test(path) || path.endsWith('/');

  if (isCode) {
    // 코드·문서·HTML: 네트워크 우선(새 버전 즉시 반영) → 실패 시 캐시
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: 'no-store' });
        if (fresh && fresh.ok) { const c = await caches.open(CACHE); c.put(req, fresh.clone()).catch(() => {}); }
        return fresh;
      } catch (err) {
        const hit = await caches.match(req);
        if (hit) return hit;
        if (req.mode === 'navigate') {
          const idx = await caches.match('./index.html');
          if (idx) return idx;
        }
        return Response.error();
      }
    })());
    return;
  }

  // 이미지·아이콘 등 정적 자산: 캐시 우선 + 뒤에서 조용히 갱신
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
