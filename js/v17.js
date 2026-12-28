/* ============================================================
   운명(運命) v17 → v18 — 10초 실사 신당 오프닝 영상 · 100% 성우 MP3 음성 풀이 · K사주
   ------------------------------------------------------------
   ① 오프닝 영상 (공통 1편 · 세로 9:16 · 약 10초 · 720×1280 · H.264 +faststart)
      · 세션 1회 재생(sessionStorage unmyeong_opening_v17) · ?opening=1 로 다시 보기
      · <video autoplay muted playsinline> 풀스크린 → 후반부 금빛 언어별 타이틀 → 우상단 건너뛰기
      · 오류·자동재생 차단·2.4초 무반응이면 기존 스플래시(introCover)로 안전 폴백
      · prefers-reduced-motion: 영상 없이 기존 스플래시 바로 표시
   ② 100% 성우 MP3 음성 풀이 (v18 개편 — 로봇 TTS 0%)
      · 브라우저 기본 음성(Web Speech) 완전 제거 — 로봇 목소리는 한 글자도 쓰지 않는다.
      · 실제 성우 MP3 클립 15종을 실제 사주 계산으로 골라 연결 재생:
        도입(intro) → 일간 오행(el-{dayElem}) → 보완 기운(need-{yongsin}) →
        2027 정미년 구간(year2027-{high|mid|care}) → 마무리(outro)
      · 남성 사주 → 여성 성우 (ko-f · ko-kr-storyteller-9 차분한 여성)
        여성 사주 → 남성 성우 (ko-m · ko-kr-assistant-5 따뜻한 남성) · 수동 토글 제공
      · EN/JA/HI → 따뜻한 성우 1세트 (Sulafat)
      · ended → 0.45초 숨 고르기 → 다음 클립, 다음 클립 미리 받기, 현재 문장 하이라이트
   ③ K사주 부제: 콘텐츠 meta/brandSub + 오프닝 타이틀 + 헤더 서브텍스트
   ============================================================ */
(function () {
  'use strict';

  var LANGS = ['ko', 'en', 'ja', 'hi'];
  var LS_SOUND = 'unmyeong_sound_v1';
  var SS_SEEN = 'unmyeong_opening_v17';
  var OPENING_VIDEO = './assets/opening/shrine.mp4';
  var OPENING_POSTER = './assets/opening/poster.jpg';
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
      paused: v ? !!v.paused : true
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

  function ensureCard() {
    var host = document.getElementById('viewResult');
    if (!host) return null;
    var card = document.getElementById('v17VoiceCard');
    if (card) return card;
    var head = host.querySelector('.result-head');
    card = document.createElement('section');
    card.id = 'v17VoiceCard';
    card.className = 'card v17-voice';
    card.innerHTML = '' +
      '<div class="vv-head">' +
        '<div class="vv-title-wrap">' +
          '<p class="vv-eyebrow" id="v17VoiceEyebrow"></p>' +
          '<h2 class="vv-title"><span aria-hidden="true">🎙️</span><span id="v17VoiceTitle"></span></h2>' +
          '<p class="vv-engine" id="v17VoiceEngine"><span aria-hidden="true">🎧</span> <span id="v17VoiceEngineTxt"></span></p>' +
        '</div>' +
        '<span class="vv-badge" aria-hidden="true"></span>' +
      '</div>' +
      '<div class="vv-controls">' +
        '<button type="button" class="vv-play" id="v17VoicePlay" aria-pressed="false">' +
          '<span class="vv-ico" aria-hidden="true">🔊</span><span id="v17VoicePlayTxt"></span>' +
        '</button>' +
        '<button type="button" class="vv-stop" id="v17VoiceStop" hidden>' +
          '<span aria-hidden="true">⏹</span><span id="v17VoiceStopTxt"></span>' +
        '</button>' +
      '</div>' +
      '<div class="vv-voices" id="v17VoiceSetRow" role="group">' +
        '<button type="button" class="vv-vset" data-vset="f" aria-pressed="false"><span aria-hidden="true">♀</span> <span class="vv-vset-t"></span></button>' +
        '<button type="button" class="vv-vset" data-vset="m" aria-pressed="false"><span aria-hidden="true">♂</span> <span class="vv-vset-t"></span></button>' +
        '<p class="vv-vnote" id="v17VoiceVNote"></p>' +
      '</div>' +
      '<p class="vv-status" id="v17VoiceStatus" role="status" aria-live="polite"></p>' +
      '<p class="vv-muted-note" id="v17VoiceMuted" hidden></p>' +
      '<div class="vv-now" id="v17VoiceNow" hidden>' +
        '<span class="vv-now-k" id="v17VoiceNowK"></span>' +
        '<p class="vv-now-t" id="v17VoiceNowText"></p>' +
      '</div>' +
      '<div class="vv-lines-wrap">' +
        '<p class="vv-lines-k" id="v17VoiceScriptK"></p>' +
        '<ol class="vv-lines" id="v17VoiceLines"></ol>' +
      '</div>';
    if (head && head.parentNode) head.parentNode.insertBefore(card, head.nextSibling);
    else host.insertBefore(card, host.firstChild);
    card.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#v17VoicePlay')) { onPlayButton(); return; }
      if (t.closest('#v17VoiceStop')) { stopReading(); return; }
      var vs = t.closest('.vv-vset');
      if (vs) { setPref(vs.getAttribute('data-vset')); return; }
    });
    return card;
  }

  function setCardText(sel, txt) {
    var el = vc.card ? $(sel, vc.card) : null;
    if (el) el.textContent = txt == null ? '' : txt;
  }

  function renderVoiceCard() {
    var card = vc.card; if (!card) return;
    var t = vui(vc.lang);
    var D = ((window.UNMYEONG_DATA || {})[vc.lang]) || {};
    setCardText('#v17VoiceEyebrow', t.eyebrow || '');
    setCardText('#v17VoiceTitle', t.title || '');
    setCardText('#v17VoiceEngineTxt', t.engineBadge || '');
    setCardText('#v17VoiceStopTxt', t.stop || '');
    setCardText('#v17VoiceMuted', t.mutedNote || '');
    setCardText('#v17VoiceScriptK', t.scriptLabel || '');
    setCardText('#v17VoiceVNote', vc.lang === 'ko' ? (t.autoNote || '') : (t.singleNote || ''));
    var badge = card.querySelector('.vv-badge');
    if (badge) badge.textContent = (D.ui && D.ui.brandSub) || 'K-Saju';
    card.setAttribute('aria-label', t.title || '');
    var row = $('#v17VoiceSetRow', card);
    if (row) {
      row.classList.toggle('is-single', vc.lang !== 'ko');
      var fb = row.querySelector('.vv-vset[data-vset="f"]'), mb = row.querySelector('.vv-vset[data-vset="m"]');
      if (fb) { var ft = fb.querySelector('.vv-vset-t'); if (ft) ft.textContent = t.women || ''; fb.setAttribute('aria-label', t.women || ''); fb.setAttribute('aria-pressed', vc.voiceSet === 'ko-f' ? 'true' : 'false'); fb.hidden = vc.lang !== 'ko'; }
      if (mb) { var mt = mb.querySelector('.vv-vset-t'); if (mt) mt.textContent = t.men || ''; mb.setAttribute('aria-label', t.men || ''); mb.setAttribute('aria-pressed', vc.voiceSet === 'ko-m' ? 'true' : 'false'); mb.hidden = vc.lang !== 'ko'; }
    }
    var list = $('#v17VoiceLines', card);
    if (list) {
      var html = '';
      for (var i = 0; i < vc.plan.length; i++) {
        var ln = vc.plan[i];
        html += '<li class="vv-line" data-i="' + i + '" data-kind="' + esc(ln.kind) + '" data-clip="' + esc(ln.id) + '">' +
          '<span class="vv-line-n" aria-hidden="true">' + (i + 1) + '</span>' +
          '<p>' + (ln.tag ? '<b class="vv-tag">' + esc(ln.tag) + '</b> ' : '') + esc(ln.text) + '</p>' +
        '</li>';
      }
      list.innerHTML = html;
    }
    updateMutedNote();
  }

  function updateMutedNote() {
    var el = document.getElementById('v17VoiceMuted');
    if (!el) return;
    el.hidden = soundPrefOn();
  }

  function highlight(i) {
    var list = document.getElementById('v17VoiceLines');
    if (list) {
      var items = list.querySelectorAll('.vv-line');
      for (var k = 0; k < items.length; k++) {
        var on = k === i;
        items[k].classList.toggle('is-speaking', on);
        if (on) items[k].setAttribute('data-speaking', '1');
        else items[k].removeAttribute('data-speaking');
      }
      if (i >= 0 && items[i]) {
        try { items[i].scrollIntoView({ block: 'nearest' }); } catch (e) {}
      }
    }
    var card = document.getElementById('v17VoiceCard');
    if (card) card.setAttribute('data-cur', String(i));
  }

  function updateUi() {
    var card = vc.card || document.getElementById('v17VoiceCard');
    if (!card) return;
    var t = vui(vc.lang);
    var playBtn = $('#v17VoicePlay', card), stopBtn = $('#v17VoiceStop', card);
    var playTxt = $('#v17VoicePlayTxt', card), ico = playBtn ? playBtn.querySelector('.vv-ico') : null;
    var statusEl = $('#v17VoiceStatus', card);
    var nowBox = $('#v17VoiceNow', card), nowTxt = $('#v17VoiceNowText', card);
    var ph = vc.phase;
    var playing = ph === 'playing' || ph === 'breath';
    var paused = ph === 'paused';

    if (playBtn) {
      playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      playBtn.setAttribute('aria-label', paused ? (t.ariaResume || t.resume || '') : playing ? (t.ariaPause || t.pause || '') : (t.ariaPlay || t.play || ''));
    }
    if (playTxt) playTxt.textContent = playing ? (t.pause || '') : paused ? (t.resume || '') : (t.play || '');
    if (ico) ico.textContent = playing ? '⏸' : (paused ? '▶' : '🎙️');
    if (stopBtn) {
      stopBtn.hidden = !(playing || paused);
      stopBtn.setAttribute('aria-label', t.ariaStop || t.stop || '');
    }
    if (statusEl) {
      var st;
      var n = vc.plan.length;
      if (ph === 'playing') st = fmt(t.statusPlaying || '', { i: vc.cur + 1, n: n });
      else if (ph === 'breath') st = fmt(t.statusBreath || '', { i: Math.min(n, vc.nextIdx + 1), n: n });
      else if (ph === 'paused') st = t.statusPaused;
      else if (ph === 'done') st = t.statusDone;
      else if (ph === 'error') st = t.statusError;
      else st = fmt(t.statusIdle || '', { n: n });
      statusEl.textContent = st || '';
    }
    if (nowBox && nowTxt) {
      var ln = vc.cur >= 0 ? vc.plan[vc.cur] : null;
      if (ln) {
        nowBox.hidden = false;
        var nk = $('#v17VoiceNowK', card);
        if (nk) nk.textContent = (t.nowLabel || '') + ' · ' + (vc.cur + 1) + '/' + n;
        nowTxt.textContent = ln.text;
      } else {
        nowBox.hidden = true;
      }
    }
    card.setAttribute('data-phase', ph);
    card.setAttribute('data-cur', String(vc.cur));
    card.setAttribute('data-voice', vc.voiceSet);
    card.setAttribute('data-lang', vc.lang);
    var row = $('#v17VoiceSetRow', card);
    if (row) {
      var fb = row.querySelector('.vv-vset[data-vset="f"]'), mb = row.querySelector('.vv-vset[data-vset="m"]');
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

  function onPlayButton() {
    if (vc.phase === 'playing' || vc.phase === 'breath') { pauseReading(); return; }
    if (vc.phase === 'paused') { resumeReading(); return; }
    startReading();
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

  /* app.js renderResult() 끝에서 호출 (v17.onRender 다음) */
  function onRender(chart, lang) {
    vc.lang = (typeof lang === 'string' && LANGS.indexOf(lang) >= 0) ? lang : langNow();
    stopInternal(true);
    vc.card = ensureCard();
    if (!vc.card) return;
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
    renderVoiceCard();
    updateUi();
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
    var card = document.getElementById('v17VoiceCard');
    if (card) { card.setAttribute('data-phase', 'idle'); card.setAttribute('data-cur', '-1'); }
  }

  function voiceState() {
    var card = document.getElementById('v17VoiceCard');
    return {
      phase: vc.phase, cur: vc.cur, nextIdx: vc.nextIdx, lang: vc.lang, name: vc.name,
      voiceSet: vc.voiceSet, autoSet: vc.autoSet, pref: vc.pref, gender: vc.gender,
      plan: vc.plan.map(function (l) { return { i: l.i, id: l.id, kind: l.kind, tag: l.tag, url: l.url, text: l.text }; }),
      endedCount: vc.endedCount, playCount: vc.playCount, errorCount: vc.errorCount,
      events: vc.events.slice(-20),
      cardPresent: !!card,
      cardPhase: card ? card.getAttribute('data-phase') : null,
      cardCur: card ? card.getAttribute('data-cur') : null,
      cardVoice: card ? card.getAttribute('data-voice') : null,
      statusText: card && $('#v17VoiceStatus', card) ? $('#v17VoiceStatus', card).textContent : '',
      nowText: card && $('#v17VoiceNowText', card) ? $('#v17VoiceNowText', card).textContent : '',
      nowHidden: card && $('#v17VoiceNow', card) ? $('#v17VoiceNow', card).hidden : true,
      speakingIdx: card ? (function () {
        var el = card.querySelector('.vv-line.is-speaking');
        return el ? Number(el.getAttribute('data-i')) : -1;
      })() : -1,
      playPressed: card && $('#v17VoicePlay', card) ? $('#v17VoicePlay', card).getAttribute('aria-pressed') : null,
      playLabel: card && $('#v17VoicePlay', card) ? $('#v17VoicePlay', card).getAttribute('aria-label') : null,
      stopHidden: card && $('#v17VoiceStop', card) ? $('#v17VoiceStop', card).hidden : null,
      mutedNoteHidden: card && $('#v17VoiceMuted', card) ? $('#v17VoiceMuted', card).hidden : null,
      engineBadge: card && $('#v17VoiceEngineTxt', card) ? $('#v17VoiceEngineTxt', card).textContent : '',
      vsetPressedF: card && $('.vv-vset[data-vset="f"]', card) ? $('.vv-vset[data-vset="f"]', card).getAttribute('aria-pressed') : null,
      vsetPressedM: card && $('.vv-vset[data-vset="m"]', card) ? $('.vv-vset[data-vset="m"]', card).getAttribute('aria-pressed') : null,
      vsetHiddenF: card && $('.vv-vset[data-vset="f"]', card) ? $('.vv-vset[data-vset="f"]', card).hidden : null,
      vsetHiddenM: card && $('.vv-vset[data-vset="m"]', card) ? $('.vv-vset[data-vset="m"]', card).hidden : null,
      vnote: card && $('#v17VoiceVNote', card) ? $('#v17VoiceVNote', card).textContent : '',
      soundPref: soundPrefOn()
    };
  }

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    initOpening();
    var st = document.getElementById('soundToggle');
    if (st) st.addEventListener('click', function () { setTimeout(updateMutedNote, 0); });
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
