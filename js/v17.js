/* ============================================================
   운명(運命) v17 → v18 — 10초 실사 신당 오프닝 영상 · 100% 성우 MP3 음성 풀이 · K사주
   ------------------------------------------------------------
   ① 오프닝 영상 (공통 1편 · 세로 9:16 · 약 10초 · 720×1280 · H.264 +faststart)
      · 세션 1회 재생(sessionStorage unmyeong_opening_v17) · ?opening=1 로 다시 보기
      · <video autoplay muted playsinline> 풀스크린 → 후반부 금빛 언어별 타이틀 → 우상단 건너뛰기
      · 오류·자동재생 차단·2.4초 무반응이면 기존 스플래시(introCover)로 안전 폴백
      · prefers-reduced-motion: 영상 없이 기존 스플래시 바로 표시
   ② 100% 성우 MP3 음성 풀이 (v18.1 — 한지 두루마리 하나로 통합 · 로봇 TTS 0%)
      · 브라우저 기본 음성(Web Speech) 완전 제거 — 로봇 목소리는 한 글자도 쓰지 않는다.
      · 실제 성우 MP3 클립 15종을 실제 사주 계산으로 골라 연결 재생:
        도입(intro) → 일간 오행(el-{dayElem}) → 보완 기운(need-{yongsin}) →
        2027 정미년 구간(year2027-{high|mid|care}) → 마무리(outro)
      · 남성 사주 → 여성 성우 (ko-f · ko-kr-storyteller-9 차분한 여성)
        여성 사주 → 남성 성우 (ko-m · ko-kr-assistant-5 따뜻한 남성) · ♀/♂ 작은 토글
      · EN/JA/HI → 따뜻한 성우 1세트 (Sulafat)
      · ended → 0.45초 숨 고르기 → 다음 클립, 다음 클립 미리 받기, 현재 문장 하이라이트
      · v18.1: 별도 음성 카드 없음 — 한지 두루마리(#v18ScrollCard) 안 슬림 바(#v18VoiceBar)에
        금빛 원형 마이크/재생/일시정지 아이콘 버튼 하나(글자 0 · aria-label 읽어주기)만 얹는다.
        한지 문장을 누르면 그 줄이 선택되고(초록→금빛 선택 강조) 읽어주기 버튼으로 그 줄부터 낭독.
   ③ K사주 부제: 콘텐츠 meta/brandSub + 오프닝 타이틀 + 헤더 서브텍스트
   ============================================================ */
(function () {
  'use strict';

  var LANGS = ['ko', 'en', 'ja', 'hi'];
  var LS_SOUND = 'unmyeong_sound_v1';
  var SS_SEEN = 'unmyeong_opening_v17';
  var OPENING_VIDEO = './assets/opening/shrine.mp4';
  var OPENING_POSTER = './assets/opening/poster.jpg';
  var DOOR_SFX = './assets/opening/door-open.mp3';
  var DOOR_SFX_SHORT = './assets/opening/door-open-short.mp3';
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function fmt(s, o) {
    return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) {
      return o && o[k] !== undefined && o[k] !== null ? o[k] : m;
    });
  }
  function langNow() {
    var l = document.documentElement.getAttribute('data-lang');
    return LANGS.indexOf(l) >= 0 ? l : 'ko';
  }
  function pack(l) {
    var P = window.UNMYEONG_V17 || {};
    return P[l] || P.en || P.ko || {};
  }
  function vui(l) { return pack(l).voice || {}; }
  function oui(l) { return pack(l).opening || {}; }
  function reduceMQ() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  }
  function soundPrefOn() {
    try { return localStorage.getItem(LS_SOUND) !== '0'; } catch (e) { return true; }
  }
  function cleanText(s) {
    var out = String(s == null ? '' : s);
    try { out = out.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ''); } catch (e) {}
    return out.replace(/\s+/g, ' ').trim();
  }
  function cleanElem(s) {
    return String(s == null ? '' : s)
      .replace(/\s*[\(（][^)）]{0,16}[\)）]\s*/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  /* ============================================================
     ① 10초 실사 신당 오프닝 영상
     ============================================================ */
  var op = {
    el: null, video: null, skip: null, keyHandler: null,
    shown: false, closed: false, played: false, titleShown: false,
    state: 'idle', reason: '', timers: [], seenBefore: false, endedAt: 0
  };

  function hasForceOpening() {
    try { return /(^|[?&])opening=1(&|$)/.test(location.search); } catch (e) { return false; }
  }
  function sessionSeen() {
    try { return sessionStorage.getItem(SS_SEEN) === '1'; } catch (e) { return false; }
  }
  function markSessionSeen() {
    try { sessionStorage.setItem(SS_SEEN, '1'); } catch (e) {}
  }
  function clearOpTimers() {
    for (var i = 0; i < op.timers.length; i++) clearTimeout(op.timers[i]);
    op.timers = [];
  }

  /* ============================================================
     ①-b 신당 문 열림 효과음 (door-open.mp3 · 영상 시계와 동기)
     ------------------------------------------------------------
     · shrine.mp4 는 무음(muted) 유지 — 별도 MP3 를 영상 currentTime 에 맞춰 재생
       (mp4 에 소리를 넣으면 모바일 자동재생 정책에 막혀 영상 자체가 안 열릴 수 있다)
     · 문 틈 1.45s → 삐걱 1.5~4.1s → 활짝 4.1s → 타이틀 6.6s(징) 타임라인에 맞춘 10초 클립
     · 사운드 온/오프(localStorage unmyeong_sound_v1) 존중 — 꺼짐이면 재생 안 함
     · 자동재생 차단(play rejected)이면 조용히 무음으로 진행 (영상·오프닝은 그대로)
     · 건너뛰기·탭·에러 폴백 → 0.25초 페이드아웃 후 정지
     · v16 1.6초 문 열림 오프닝용 짧은 클립(door-open-short.mp3)도 같은 API 사용
     ============================================================ */
  var ds = { audio: null, state: 'idle', kind: '', plays: 0, lastError: '', fadeTimer: 0, syncTimer: 0 };

  function dsClearTimers() {
    if (ds.fadeTimer) { clearInterval(ds.fadeTimer); ds.fadeTimer = 0; }
    if (ds.syncTimer) { clearInterval(ds.syncTimer); ds.syncTimer = 0; }
  }
  function dsStop(fadeMs) {
    dsClearTimers();
    var a = ds.audio;
    if (!a) { ds.state = 'idle'; return; }
    var playing = false;
    try { playing = !a.paused && !a.ended; } catch (e) {}
    if (!playing || !(fadeMs > 0)) {
      try { a.pause(); } catch (e) {}
      try { a.currentTime = 0; } catch (e) {}
      try { a.volume = 1; } catch (e) {}
      ds.state = 'idle';
      return;
    }
    var v0 = a.volume, steps = Math.max(1, Math.round(fadeMs / 25)), i = 0;
    ds.state = 'fading';
    ds.fadeTimer = setInterval(function () {
      i++;
      try { a.volume = Math.max(0, v0 * (1 - i / steps)); } catch (e) {}
      if (i >= steps) {
        clearInterval(ds.fadeTimer); ds.fadeTimer = 0;
        try { a.pause(); } catch (e) {}
        try { a.currentTime = 0; } catch (e) {}
        try { a.volume = 1; } catch (e) {}
        ds.state = 'idle';
      }
    }, 25);
  }
  function dsPlay(url, opts) {
    opts = opts || {};
    if (typeof Audio === 'undefined') { ds.state = 'unsupported'; return; }
    if (!soundPrefOn()) { ds.state = 'muted'; return; }
    dsStop(0);
    var a;
    try { a = new Audio(url); } catch (e) { ds.state = 'error'; ds.lastError = String(e && e.message || e); return; }
    a.preload = 'auto';
    try { a.setAttribute('playsinline', ''); } catch (e) {}
    try { a.muted = false; } catch (e) {}
    a.volume = 1;
    ds.audio = a; ds.kind = opts.kind || 'main'; ds.lastError = '';
    var off = Math.max(0, Number(opts.offset) || 0);
    if (off > 0.25) { try { a.currentTime = off; } catch (e) {} }
    ds.state = 'starting';
    var pr;
    try { pr = a.play(); } catch (e) { ds.state = 'blocked'; ds.lastError = String(e && e.message || e); return; }
    if (pr && pr.then) {
      pr.then(function () {
        if (ds.audio !== a) return;
        ds.state = 'playing'; ds.plays++;
      }).catch(function (err) {
        if (ds.audio !== a) return;
        ds.state = 'blocked';
        ds.lastError = String((err && (err.name || err.message)) || err);
      });
    } else { ds.state = 'playing'; ds.plays++; }
  }
  function doorSfxState() {
    var a = ds.audio;
    var playing = false;
    try { playing = !!(a && !a.paused && !a.ended); } catch (e) {}
    return {
      src: a ? (a.src || '') : '', kind: ds.kind, state: ds.state, plays: ds.plays, lastError: ds.lastError,
      playing: playing, currentTime: a ? a.currentTime : 0,
      duration: a && isFinite(a.duration) ? a.duration : 0,
      volume: a ? a.volume : 0, soundPref: soundPrefOn()
    };
  }
  /* v17 오프닝 영상이 실제 재생을 시작할 때 — 영상 시계에 맞춰 효과음 시작 + 드리프트 보정 */
  function startDoorSfxForVideo() {
    var v = op.video;
    if (!v || op.closed) return;
    if (!soundPrefOn()) { ds.state = 'muted'; return; }
    if (ds.audio && ds.kind === 'main' && (ds.state === 'starting' || ds.state === 'playing' || ds.state === 'blocked' || ds.state === 'fading')) return;
    var off = 0;
    try { off = Math.max(0, v.currentTime || 0); } catch (e) {}
    if (off > 9.4) off = 0;
    dsPlay(DOOR_SFX, { kind: 'main', offset: off });
    if (ds.syncTimer) clearInterval(ds.syncTimer);
    ds.syncTimer = setInterval(function () {
      var a = ds.audio, vv = op.video;
      if (!a || op.closed || !vv || vv.paused || vv.ended) return;
      if (ds.state !== 'playing') return;
      var diff = a.currentTime - vv.currentTime;
      if (Math.abs(diff) > 0.3) {
        try { a.currentTime = Math.max(0, Math.min(Math.max(0, (a.duration || 10) - 0.06), vv.currentTime)); } catch (e) {}
      }
    }, 500);
  }

  function applyOpeningText() {
    var el = op.el || document.getElementById('v17Opening');
    if (!el) return;
    var l = langNow(), t = oui(l);
    var main = document.getElementById('v17OpeningTitleMain');
    var sub = document.getElementById('v17OpeningTitleSub');
    var skip = document.getElementById('v17OpeningSkip');
    if (main) main.textContent = t.title || '';
    if (sub) sub.textContent = t.sub || '';
    if (skip) {
      skip.innerHTML = esc(t.skip || 'Skip') + ' <span aria-hidden="true">›</span>';
      skip.setAttribute('aria-label', t.skip || 'Skip');
    }
    el.setAttribute('aria-label', t.aria || t.title || '');
  }

  function showOpTitle() {
    if (op.closed || !op.shown) return;
    op.titleShown = true;
    if (op.state === 'playing') op.state = 'title';
    if (op.el) op.el.classList.add('show-title');
  }

  function initOpening() {
    op.el = document.getElementById('v17Opening');
    op.video = document.getElementById('v17OpeningVideo');
    if (!op.el || !op.video) return;
    op.skip = document.getElementById('v17OpeningSkip');
    op.seenBefore = sessionSeen();
    if (!hasForceOpening() && op.seenBefore) {
      op.state = 'skipped-session'; op.reason = 'seen'; op.el.hidden = true;
      applyOpeningText();
      return;
    }
    if (reduceMQ()) {
      op.state = 'skipped-reduced'; op.reason = 'reduced'; op.el.hidden = true;
      applyOpeningText();
      return;
    }
    startOpening();
  }

  function startOpening() {
    var el = op.el, v = op.video;
    if (!el || !v) return;
    op.shown = true; op.closed = false; op.played = false; op.titleShown = false;
    op.state = 'loading'; op.reason = '';
    applyOpeningText();
    el.hidden = false;
    el.className = 'v17-opening is-live';
    document.documentElement.classList.add('v17-opening-open');

    if (!v.getAttribute('src')) {
      v.setAttribute('poster', OPENING_POSTER);
      v.setAttribute('src', OPENING_VIDEO);
    }
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    try { v.currentTime = 0; } catch (e) {}

    function onPlaying() {
      if (op.closed) return;
      clearOpTimers();
      op.played = true;
      if (op.state === 'loading') op.state = 'playing';
      markSessionSeen();
      el.classList.add('is-playing');
      startDoorSfxForVideo();
      var dur = (isFinite(v.duration) && v.duration > 0.5) ? v.duration : 10;
      /* 후반부(종료 약 3.4초 전)에 금빛 타이틀 등장 */
      var titleMs = Math.max(700, (dur - 3.4) * 1000);
      op.timers.push(setTimeout(showOpTitle, titleMs));
      /* ended 가 오지 않아도 영상 길이 뒤 안전 종료 */
      op.timers.push(setTimeout(function () { closeOpening('auto'); }, (dur + 0.45) * 1000));
    }
    v.addEventListener('playing', onPlaying);
    v.addEventListener('ended', function () { closeOpening('ended'); });
    v.addEventListener('error', function () { if (!op.played) fallbackOpening('error'); });

    /* 2.4초 안에 재생이 시작되지 않으면 기존 스플래시로 폴백 */
    op.timers.push(setTimeout(function () { if (!op.played) fallbackOpening('timeout'); }, 2400));

    if (op.skip) {
      op.skip.onclick = function (e) {
        e.stopPropagation(); e.preventDefault();
        closeOpening('skip');
      };
    }
    el.onclick = function (e) {
      if (op.skip && (e.target === op.skip || (op.skip.contains && op.skip.contains(e.target)))) return;
      closeOpening('tap');
    };
    op.keyHandler = function (e) {
      if (op.closed) return;
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        closeOpening('skip');
      }
    };
    document.addEventListener('keydown', op.keyHandler, true);

    try {
      var p = v.play();
      if (p && p.catch) p.catch(function () { if (!op.played) fallbackOpening('autoplay'); });
    } catch (e) { fallbackOpening('error'); }
  }

  function closeOpening(reason) {
    if (op.closed || !op.shown) return;
    op.closed = true;
    op.reason = reason || 'closed';
    op.endedAt = Date.now();
    clearOpTimers();
    dsStop(reason === 'ended' || reason === 'auto' ? 120 : 260);
    try { op.video.pause(); } catch (e) {}
    if (op.keyHandler) { document.removeEventListener('keydown', op.keyHandler, true); op.keyHandler = null; }
    document.documentElement.classList.remove('v17-opening-open');
    var el = op.el;
    if (!el) return;
    el.classList.remove('is-live', 'is-playing');
    el.classList.add('is-leaving');
    setTimeout(function () {
      el.hidden = true;
      el.className = 'v17-opening';
    }, 540);
  }

  /* 오류·자동재생 차단·타임아웃: 영상 레이어만 닫고 기존 스플래시(introCover)를 그대로 보여준다 */
  function fallbackOpening(reason) {
    if (op.closed) return;
    op.closed = true;
    op.state = 'fallback';
    op.reason = reason || 'error';
    op.endedAt = Date.now();
    clearOpTimers();
    dsStop(0);
    try { op.video.pause(); } catch (e) {}
    if (op.keyHandler) { document.removeEventListener('keydown', op.keyHandler, true); op.keyHandler = null; }
    document.documentElement.classList.remove('v17-opening-open');
    if (op.el) { op.el.hidden = true; op.el.className = 'v17-opening'; }
  }

  function openingState() {
    var v = op.video || document.getElementById('v17OpeningVideo');
    var main = document.getElementById('v17OpeningTitleMain');
    var skip = document.getElementById('v17OpeningSkip');
    return {
      state: op.state, reason: op.reason, shown: op.shown, closed: op.closed, played: op.played,
      titleShown: op.titleShown, sessionSeen: sessionSeen(), force: hasForceOpening(),
      titleVisible: !!(op.el && op.el.classList.contains('show-title')),
      titleText: main ? main.textContent : '',
      skipText: skip ? skip.textContent.trim() : '',
      hidden: op.el ? op.el.hidden : true,
      src: v ? v.getAttribute('src') || '' : '',
      poster: v ? v.getAttribute('poster') || '' : '',
      duration: v && isFinite(v.duration) ? v.duration : 0,
      currentTime: v ? v.currentTime : 0,
      muted: v ? !!v.muted : false,
      paused: v ? !!v.paused : true,
      doorSfx: doorSfxState()
    };
  }

  /* ============================================================
     ② 100% 성우 MP3 음성 풀이 — 로봇 TTS 완전 제거
     ------------------------------------------------------------
     · 클립 15종(도입 1 · 일간 오행 5 · 보완 기운 5 · 2027 구간 3 · 마무리 1)을
       실제 성우 MP3(assets/voice/{set}/{id}.mp3 · 24kHz 모노 64kbps · -17 LUFS)로
       조합해 차례로 연결 재생(ended → 0.45초 숨 고르기 → 다음 클립)
     · 남성 사주 → 여성 성우(ko-f: ko-kr-storyteller-9, 차분한 여성)
       여성 사주 → 남성 성우(ko-m: ko-kr-assistant-5, 따뜻한 남성) 자동 선택 + 수동 토글
     · EN/JA/HI = 따뜻한 성우 1세트(Sulafat)
     · 다음 클립 미리 받기 · 현재 문장 하이라이트 · 대본 목록
     · v18 두루마리(#v18ScrollCard)가 이 카드의 data-cur / data-phase 를 지켜보며 붓글씨 싱크
     · 브라우저 음성 합성 API → 이 파일 어디에도 없음(로봇 음성 0%)
     ============================================================ */
  var LS_VOICE = 'unmyeong_voice_v18';
  var VOICE_BASE = './assets/voice/';
  var ELEM_KEY = { 목: 'wood', 화: 'fire', 토: 'earth', 금: 'metal', 수: 'water' };
  var ELEM_ORDER = ['목', '화', '토', '금', '수'];
  var BREATH_MS = 450;
  var YEAR_BAND_HIGH = 74;
  var YEAR_BAND_MID = 60;
  var CLIP_ORDER = ['intro', 'el-wood', 'el-fire', 'el-earth', 'el-metal', 'el-water',
    'need-wood', 'need-fire', 'need-earth', 'need-metal', 'need-water',
    'year2027-high', 'year2027-mid', 'year2027-care', 'outro'];
  var SET_VOICE_NAMES = {
    'ko-f': 'ko-kr-storyteller-9', 'ko-m': 'ko-kr-assistant-5',
    en: 'Sulafat', ja: 'Sulafat', hi: 'Sulafat'
  };

  var vc = {
    card: null, chart: null, lang: 'ko', name: '', hasName: false,
    plan: [], voiceSet: '', autoSet: '', pref: null, gender: 'M',
    phase: 'idle', cur: -1, token: 0, pausedFromBreath: false, nextIdx: -1,
    audio: null, preload: null, preloadIdx: -1, breathTimer: 0,
    endedCount: 0, playCount: 0, errorCount: 0, events: []
  };

  function clipPack(l) { return pack(l).clips || {}; }
  function clipTagPack(l) { return pack(l).tags || {}; }
  function clipText(l, id) { return clipPack(l)[id] || ''; }
  function kindOf(id) {
    if (id === 'intro') return 'intro';
    if (id.indexOf('el-') === 0) return 'el';
    if (id.indexOf('need-') === 0) return 'need';
    if (id.indexOf('year2027-') === 0) return 'year';
    return 'outro';
  }
  function yearBand(score) {
    var s = Number(score) || 0;
    return s >= YEAR_BAND_HIGH ? 'high' : (s >= YEAR_BAND_MID ? 'mid' : 'care');
  }
  function loadVoicePref() {
    try {
      var v = localStorage.getItem(LS_VOICE);
      return (v === 'f' || v === 'm') ? v : null;
    } catch (e) { return null; }
  }
  function saveVoicePref(v) {
    try { if (v === 'f' || v === 'm') localStorage.setItem(LS_VOICE, v); else localStorage.removeItem(LS_VOICE); } catch (e) {}
  }
  /* 남성 사주 → 여성 성우 / 여성 사주 → 남성 성우 (자동). 수동 선택(pref)이 있으면 우선. */
  function voiceSetFor(chart, lang, pref) {
    if (lang === 'ko') {
      if (pref === 'f') return 'ko-f';
      if (pref === 'm') return 'ko-m';
      var g = chart && chart.input && chart.input.gender;
      return g === 'F' ? 'ko-m' : 'ko-f';
    }
    return (lang === 'en' || lang === 'ja' || lang === 'hi') ? lang : 'ko-f';
  }
  function buildPlan(chart, lang, pref) {
    var out = [];
    if (!chart) return out;
    var S = window.UnmyeongSaju || {};
    var set = voiceSetFor(chart, lang, pref);
    var dayElem = chart.dayElem || '목';
    var yong = (chart.analysis && chart.analysis.yongsin) || '목';
    var score = 60;
    try { var f = S.yearFortune ? S.yearFortune(chart, 2027) : null; if (f) score = f.score; } catch (e) {}
    var ids = ['intro', 'el-' + (ELEM_KEY[dayElem] || 'wood'), 'need-' + (ELEM_KEY[yong] || 'wood'), 'year2027-' + yearBand(score), 'outro'];
    var tags = clipTagPack(lang);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], kind = kindOf(id);
      out.push({
        i: i, id: id, kind: kind, tag: tags[kind] || '',
        url: VOICE_BASE + set + '/' + id + '.mp3',
        text: clipText(lang, id),
        page: (i + 1) + '/' + ids.length
      });
    }
    return out;
  }

  function clearBreath() {
    if (vc.breathTimer) { clearTimeout(vc.breathTimer); vc.breathTimer = 0; }
  }
  function noteEvent(name) {
    vc.events.push({ name: name, at: Date.now(), cur: vc.cur, lang: vc.lang, set: vc.voiceSet });
    if (vc.events.length > 80) vc.events.shift();
    if (vc.card) vc.card.setAttribute('data-last-event', name);
  }

  /* v18.1 — 별도 음성 카드(#v17VoiceCard) 폐지. 한지 두루마리(#v18ScrollCard) 안의 슬림 바
     (#v18VoiceBar)에 금빛 원형 마이크/재생/일시정지 아이콘 버튼 1개(글자 0) + ♀/♂ 토글만 얹는다.
     구구절절한 성우 안내 문구·배지·대본 박스·상태 문장은 모두 제거(미니멀). */
  var ICON_MIC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="8.6" y="2.6" width="6.8" height="11.6" rx="3.4" fill="currentColor" stroke="none"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3.2"/><path d="M8.4 21.2h7.2"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" focusable="false"><rect x="6.2" y="4.6" width="4.2" height="14.8" rx="1.5"/><rect x="13.6" y="4.6" width="4.2" height="14.8" rx="1.5"/></svg>';
  var ICON_PLAY = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 5.1v13.8c0 .9 1 1.4 1.7 1l10-6.9c.7-.5.7-1.5 0-2l-10-6.9C9 3.7 8 4.2 8 5.1z"/></svg>';

  function barEl() { return document.getElementById('v18VoiceBar'); }

  function ensureBar() {
    var bar = barEl();
    if (!bar) { vc.card = null; return null; }
    if (bar.getAttribute('data-built') !== '1') {
      bar.innerHTML = '' +
        '<button type="button" class="v18-vplay" id="v18VoicePlay" aria-pressed="false" data-icon="mic">' +
          '<span class="v18-vico" aria-hidden="true">' + ICON_MIC + '</span>' +
        '</button>' +
        '<div class="v18-vset-row" id="v18VoiceSetRow" role="group">' +
          '<button type="button" class="v18-vset" data-vset="f" aria-pressed="false"><span aria-hidden="true">♀</span></button>' +
          '<button type="button" class="v18-vset" data-vset="m" aria-pressed="false"><span aria-hidden="true">♂</span></button>' +
        '</div>';
      bar.setAttribute('data-built', '1');
      bar.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        if (t.closest('#v18VoicePlay')) { onPlayButton(); return; }
        if (t.closest('#v18VoiceStop')) { stopReading(); return; }
        var vs = t.closest('.v18-vset');
        if (vs) { setPref(vs.getAttribute('data-vset')); return; }
      });
    }
    vc.card = bar;
    return bar;
  }

  function renderVoiceCard() {
    var bar = barEl(); vc.card = bar;
    if (!bar) return;
    var t = vui(vc.lang);
    bar.setAttribute('aria-label', t.group || '');
    var row = $('#v18VoiceSetRow', bar);
    if (row) {
      row.hidden = vc.lang !== 'ko';
      var fb = row.querySelector('.v18-vset[data-vset="f"]'), mb = row.querySelector('.v18-vset[data-vset="m"]');
      if (fb) { fb.setAttribute('aria-label', t.women || ''); fb.setAttribute('aria-pressed', vc.voiceSet === 'ko-f' ? 'true' : 'false'); }
      if (mb) { mb.setAttribute('aria-label', t.men || ''); mb.setAttribute('aria-pressed', vc.voiceSet === 'ko-m' ? 'true' : 'false'); }
    }
  }

  function highlight(i) {
    var bar = barEl() || vc.card;
    if (bar) bar.setAttribute('data-cur', String(i));
  }

  function updateUi() {
    var bar = barEl() || vc.card;
    if (!bar) return;
    var t = vui(vc.lang);
    var playBtn = $('#v18VoicePlay', bar), ico = playBtn ? playBtn.querySelector('.v18-vico') : null;
    var ph = vc.phase;
    var playing = ph === 'playing' || ph === 'breath';
    var paused = ph === 'paused';

    if (playBtn) {
      playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      playBtn.setAttribute('aria-label', paused ? (t.resume || t.play || '') : playing ? (t.pause || t.play || '') : (t.play || ''));
      playBtn.setAttribute('data-icon', playing ? 'pause' : (paused ? 'play' : 'mic'));
    }
    if (ico) ico.innerHTML = playing ? ICON_PAUSE : (paused ? ICON_PLAY : ICON_MIC);
    bar.setAttribute('data-phase', ph);
    bar.setAttribute('data-cur', String(vc.cur));
    bar.setAttribute('data-voice', vc.voiceSet);
    bar.setAttribute('data-lang', vc.lang);
    var row = $('#v18VoiceSetRow', bar);
    if (row) {
      var fb = row.querySelector('.v18-vset[data-vset="f"]'), mb = row.querySelector('.v18-vset[data-vset="m"]');
      if (fb) fb.setAttribute('aria-pressed', vc.voiceSet === 'ko-f' ? 'true' : 'false');
      if (mb) mb.setAttribute('aria-pressed', vc.voiceSet === 'ko-m' ? 'true' : 'false');
    }
  }

  function preloadNext(i) {
    try {
      if (i < 0 || i >= vc.plan.length) return;
      if (vc.preloadIdx === i && vc.preload) return;
      var p = new Audio(vc.plan[i].url);
      p.preload = 'auto';
      try { p.load(); } catch (e) {}
      vc.preload = p; vc.preloadIdx = i;
    } catch (e) {}
  }

  function clearAudio() {
    if (vc.audio) {
      try { vc.audio.onended = null; vc.audio.onerror = null; vc.audio.pause(); } catch (e) {}
      vc.audio = null;
    }
    vc.preload = null; vc.preloadIdx = -1;
  }

  function playClipAt(i, token) {
    if (token !== vc.token) return;
    if (i >= vc.plan.length) { finishReading(); return; }
    clearBreath();
    var clip = vc.plan[i];
    vc.cur = i;
    vc.nextIdx = -1;
    vc.pausedFromBreath = false;
    vc.phase = 'playing';
    highlight(i);
    noteEvent('clip-start:' + clip.id);
    var a;
    try { a = new Audio(clip.url); } catch (e) { noteEvent('audio-ctor-error'); vc.errorCount++; breathThenNext(i + 1, token); return; }
    a.preload = 'auto';
    vc.audio = a;
    vc.plan[i].url = VOICE_BASE + vc.voiceSet + '/' + clip.id + '.mp3';
    a.onended = function () {
      if (token !== vc.token || vc.audio !== a) return;
      vc.endedCount++;
      noteEvent('clip-end:' + clip.id);
      vc.audio = null;
      breathThenNext(i + 1, token);
    };
    a.onerror = function () {
      if (token !== vc.token || vc.audio !== a) return;
      vc.errorCount++;
      noteEvent('clip-error:' + clip.id);
      vc.audio = null;
      breathThenNext(i + 1, token);
    };
    updateUi();
    preloadNext(i + 1);
    try {
      var pr = a.play();
      if (pr && pr.then) pr.then(function () { if (token === vc.token) vc.playCount++; }).catch(function (err) {
        if (token !== vc.token || vc.audio !== a) return;
        noteEvent('play-rejected');
        vc.errorCount++;
        vc.audio = null;
        vc.phase = 'error';
        updateUi();
      });
    } catch (e) {
      noteEvent('play-throw'); vc.errorCount++; vc.audio = null; vc.phase = 'error'; updateUi();
    }
  }

  /* 클립 종료 → 0.45초 숨 고르기 → 다음 클립 */
  function breathThenNext(next, token, ms) {
    if (token !== vc.token) return;
    clearBreath();
    if (next >= vc.plan.length) { finishReading(); return; }
    vc.nextIdx = next;
    vc.phase = 'breath';
    updateUi();
    noteEvent('breath:' + next);
    vc.breathTimer = setTimeout(function () {
      vc.breathTimer = 0;
      if (token !== vc.token) return;
      playClipAt(next, token);
    }, ms == null ? BREATH_MS : ms);
  }

  function finishReading() {
    clearBreath();
    clearAudio();
    vc.phase = vc.errorCount && !vc.endedCount ? 'error' : 'done';
    vc.cur = -1; vc.nextIdx = -1; vc.pausedFromBreath = false;
    highlight(-1);
    noteEvent('finish-' + vc.phase);
    updateUi();
  }

  function stopInternal(silent) {
    vc.token++;
    clearBreath();
    clearAudio();
    vc.cur = -1; vc.nextIdx = -1; vc.pausedFromBreath = false;
    vc.phase = 'idle';
    highlight(-1);
    if (!silent && vc.card) { noteEvent('stop'); updateUi(); }
    return vc.token;
  }

  function startReadingAt(from) {
    if (!vc.plan.length) return;
    var token = stopInternal(true);
    vc.errorCount = 0; vc.endedCount = 0; vc.playCount = 0;
    vc.events = [];
    noteEvent('start:' + vc.voiceSet);
    playClipAt(Math.max(0, Math.min(vc.plan.length - 1, from || 0)), token);
  }
  function startReading() { startReadingAt(0); }

  function pauseReading() {
    if (vc.phase === 'breath') {
      clearBreath();
      vc.pausedFromBreath = true;
      vc.phase = 'paused';
      noteEvent('pause-breath');
      updateUi();
      return;
    }
    if (vc.phase !== 'playing') return;
    vc.pausedFromBreath = false;
    vc.phase = 'paused';
    try { if (vc.audio) vc.audio.pause(); } catch (e) {}
    noteEvent('pause');
    updateUi();
  }

  function resumeReading() {
    if (vc.phase !== 'paused') return;
    if (vc.pausedFromBreath) {
      vc.pausedFromBreath = false;
      breathThenNext(vc.nextIdx, vc.token, 120);
      noteEvent('resume-breath');
      return;
    }
    vc.phase = 'playing';
    try { var p = vc.audio && vc.audio.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    noteEvent('resume');
    updateUi();
  }

  function stopReading() { stopInternal(false); }

  /* #v18Scroll[data-selected] — 한지 문장을 눌러 고른 시작 줄('' 없음 · 'all' 처음부터 · '0'~'4') */
  function selectedStart() {
    var sc = document.getElementById('v18Scroll');
    var v = sc ? sc.getAttribute('data-selected') : '';
    if (v === 'all') return 0;
    var n = parseInt(v, 10);
    return isNaN(n) ? 0 : Math.max(0, Math.min(vc.plan.length - 1, n));
  }
  function onPlayButton() {
    if (vc.phase === 'playing' || vc.phase === 'breath') { pauseReading(); return; }
    if (vc.phase === 'paused') { resumeReading(); return; }
    startReadingAt(selectedStart());
  }

  function setPref(pref) {
    var next = (pref === 'f' || pref === 'm') ? pref : null;
    var active = vc.phase === 'playing' || vc.phase === 'paused' || vc.phase === 'breath';
    var at = vc.cur >= 0 ? vc.cur : 0;
    vc.pref = next;
    saveVoicePref(next);
    vc.plan = buildPlan(vc.chart, vc.lang, vc.pref);
    vc.voiceSet = voiceSetFor(vc.chart, vc.lang, vc.pref);
    noteEvent('voice-set:' + vc.voiceSet);
    renderVoiceCard();
    if (active) startReadingAt(at);
    else { highlight(-1); updateUi(); }
  }

  /* app.js renderResult() 끝에서 호출 (v18.onRender 보다 먼저) — 상태·계획만 준비 */
  function onRender(chart, lang) {
    vc.lang = (typeof lang === 'string' && LANGS.indexOf(lang) >= 0) ? lang : langNow();
    stopInternal(true);
    vc.chart = chart || null;
    vc.gender = (chart && chart.input && chart.input.gender) || 'M';
    vc.pref = loadVoicePref();
    vc.autoSet = voiceSetFor(chart, vc.lang, null);
    vc.voiceSet = voiceSetFor(chart, vc.lang, vc.pref);
    vc.plan = buildPlan(chart, vc.lang, vc.pref);
    vc.phase = 'idle'; vc.cur = -1; vc.nextIdx = -1; vc.pausedFromBreath = false;
    vc.endedCount = 0; vc.playCount = 0; vc.errorCount = 0;
    vc.events = [];
    var rawName = String((chart && chart.input && chart.input.name) || '').trim();
    vc.hasName = !!rawName;
    vc.name = rawName || '';
    vc.card = ensureBar();
    renderVoiceCard();
    updateUi();
  }

  /* v18 이 통합 한지 두루마리(#v18ScrollCard)를 새로 그린 직후 호출 — 바(#v18VoiceBar)를 채우고 상태 반영 */
  function mountVoiceBar() {
    vc.card = ensureBar();
    if (!vc.card) return false;
    renderVoiceCard();
    updateUi();
    return true;
  }

  /* app.js applyLang() 에서 호출 */
  function onLang(lang) {
    applyOpeningText();
    if (typeof lang === 'string' && LANGS.indexOf(lang) >= 0 && vc.card && vc.chart) vc.lang = lang;
  }

  /* app.js showInput() 에서 호출 */
  function onLeave() {
    stopInternal(true);
    vc.phase = 'idle';
    var bar = barEl();
    if (bar) { bar.setAttribute('data-phase', 'idle'); bar.setAttribute('data-cur', '-1'); }
  }

  function voiceState() {
    var bar = document.getElementById('v18VoiceBar');
    var sc = document.getElementById('v18Scroll');
    var playBtn = bar ? $('#v18VoicePlay', bar) : null;
    var fb = bar ? $('.v18-vset[data-vset="f"]', bar) : null;
    var mb = bar ? $('.v18-vset[data-vset="m"]', bar) : null;
    var row = bar ? $('#v18VoiceSetRow', bar) : null;
    return {
      phase: vc.phase, cur: vc.cur, nextIdx: vc.nextIdx, lang: vc.lang, name: vc.name,
      voiceSet: vc.voiceSet, autoSet: vc.autoSet, pref: vc.pref, gender: vc.gender,
      plan: vc.plan.map(function (l) { return { i: l.i, id: l.id, kind: l.kind, tag: l.tag, url: l.url, text: l.text }; }),
      endedCount: vc.endedCount, playCount: vc.playCount, errorCount: vc.errorCount,
      events: vc.events.slice(-20),
      cardPresent: !!bar,
      barInScrollCard: !!(bar && bar.closest && bar.closest('#v18ScrollCard')),
      cardPhase: bar ? bar.getAttribute('data-phase') : null,
      cardCur: bar ? bar.getAttribute('data-cur') : null,
      cardVoice: bar ? bar.getAttribute('data-voice') : null,
      cardLang: bar ? bar.getAttribute('data-lang') : null,
      playPressed: playBtn ? playBtn.getAttribute('aria-pressed') : null,
      playLabel: playBtn ? playBtn.getAttribute('aria-label') : null,
      playIcon: playBtn ? playBtn.getAttribute('data-icon') : null,
      stopBtnPresent: !!(bar && document.getElementById('v18VoiceStop')),
      vsetPressedF: fb ? fb.getAttribute('aria-pressed') : null,
      vsetPressedM: mb ? mb.getAttribute('aria-pressed') : null,
      vsetRowHidden: row ? row.hidden : null,
      selected: sc ? (sc.getAttribute('data-selected') || '') : '',
      dupVoiceCards: document.querySelectorAll('#v17VoiceCard').length,
      soundPref: soundPrefOn()
    };
  }

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    initOpening();
    applyOpeningText();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.UnmyeongV17 = {
    init: init,
    onRender: onRender,
    onLang: onLang,
    onLeave: onLeave,
    openingState: openingState,
    skipOpening: function () { closeOpening('skip'); },
    /* 문 열림 효과음 — v16 1.6초 오프닝에서도 사용 */
    doorSfx: {
      play: function (offset) { dsPlay(DOOR_SFX, { kind: 'main', offset: offset || 0 }); },
      playShort: function () { dsPlay(DOOR_SFX_SHORT, { kind: 'short', offset: 0 }); },
      stop: function (fadeMs) { dsStop(fadeMs == null ? 0 : fadeMs); },
      state: doorSfxState
    },
    DOOR_SFX: DOOR_SFX,
    DOOR_SFX_SHORT: DOOR_SFX_SHORT,
    buildPlan: buildPlan,
    buildLines: function (chart, lang, pref) { return buildPlan(chart, lang, pref == null ? loadVoicePref() : pref); },
    voice: {
      play: startReading,
      playFrom: startReadingAt,
      toggle: onPlayButton,
      pause: pauseReading,
      resume: resumeReading,
      stop: stopReading,
      setVoice: setPref,
      mount: mountVoiceBar,
      state: voiceState,
      plan: function () { return vc.plan.slice(); },
      script: function () { return vc.plan.slice(); }
    },
    VOICE_BASE: VOICE_BASE,
    CLIP_ORDER: CLIP_ORDER,
    ELEM_KEY: ELEM_KEY,
    SET_VOICE_NAMES: SET_VOICE_NAMES,
    BREATH_MS: BREATH_MS,
    __state: { op: op, vc: vc }
  };
})();
