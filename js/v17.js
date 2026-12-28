/* ============================================================
   운명(運命) v17 — 10초 실사 신당 오프닝 영상 · 4개국 점술인 음성 풀이(하이브리드) · K사주
   ------------------------------------------------------------
   ① 오프닝 영상 (공통 1편 · 세로 9:16 · 약 10초 · 720×1280 · H.264 +faststart)
      · 세션 1회 재생(sessionStorage unmyeong_opening_v17) · ?opening=1 로 다시 보기
      · <video autoplay muted playsinline> 풀스크린 → 후반부 금빛 언어별 타이틀 → 우상단 건너뛰기
      · 오류·자동재생 차단·2.4초 무반응이면 기존 스플래시(introCover)로 안전 폴백
      · prefers-reduced-motion: 영상 없이 기존 스플래시 바로 표시
   ② 점술인 음성 풀이 (서버 0원 하이브리드)
      · 맨 앞: 입력한 이름 호칭 TTS("{이름}님, 지금부터 사주팔자를 펼쳐 보겠소.")
      · 가운데: 4개국 성우급 도입 mp3 (assets/voice/intro-{ko,en,ja,hi}.mp3, 약 4~5초)
      · 이어서: 실제 사주 결과(일주·오행·용신/기신·2027 정미년 총평·핵심 조언·매운맛 한 줄)
        를 Web Speech API(speechSynthesis)로 점술인 말투(rate 0.92 · pitch 0.82) 낭독
      · 재생/일시정지/중지 · 현재 문장 하이라이트 · 대본 목록 · 미지원 시 도입 mp3만 + 안내
      · localStorage 'unmyeong_sound_v1' 배경음 설정은 건드리지 않고 존중(꺼짐이면 안내 문구)
   ③ K사주 부제: 콘텐츠 meta/brandSub + 오프닝 타이틀 + 헤더 서브텍스트
   ============================================================ */
(function () {
  'use strict';

  var LANGS = ['ko', 'en', 'ja', 'hi'];
  var LS_SOUND = 'unmyeong_sound_v1';
  var SS_SEEN = 'unmyeong_opening_v17';
  var OPENING_VIDEO = './assets/opening/shrine.mp4';
  var OPENING_POSTER = './assets/opening/poster.jpg';
  var VOICE_SRC = {
    ko: './assets/voice/intro-ko.mp3',
    en: './assets/voice/intro-en.mp3',
    ja: './assets/voice/intro-ja.mp3',
    hi: './assets/voice/intro-hi.mp3'
  };
  var TTS_LANG = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', hi: 'hi-IN' };
  /* 천간·지지 언어별 독음 — app.js READ 와 같은 표 (발음용) */
  var READ = {
    ko: {
      gan: ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'],
      zhi: ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해']
    },
    en: {
      gan: ['Gap', 'Eul', 'Byeong', 'Jeong', 'Mu', 'Gi', 'Gyeong', 'Sin', 'Im', 'Gye'],
      zhi: ['Ja', 'Chuk', 'In', 'Myo', 'Jin', 'Sa', 'O', 'Mi', 'Sin', 'Yu', 'Sul', 'Hae']
    },
    ja: {
      gan: ['きのえ', 'きのと', 'ひのえ', 'ひのと', 'つちのえ', 'つちのと', 'かのえ', 'かのと', 'みずのえ', 'みずのと'],
      zhi: ['ね', 'うし', 'とら', 'う', 'たつ', 'み', 'うま', 'ひつじ', 'さる', 'とり', 'いぬ', 'い']
    },
    hi: {
      gan: ['गप', 'उल', 'ब्योंग', 'जोंग', 'मु', 'गि', 'ग्योंग', 'सिन', 'इम', 'ग्ये'],
      zhi: ['जा', 'चुक', 'इन', 'म्यो', 'जिन', 'सा', 'ओ', 'मि', 'सिन', 'यु', 'सुल', 'हे']
    }
  };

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
  function spk(l) { return pack(l).script || {}; }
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
     ② 4개국 점술인 음성 풀이 — 하이브리드(이름 TTS → 도입 mp3 → 결과 TTS)
     ============================================================ */
  var vc = {
    card: null, chart: null, lang: 'ko', name: '', hasName: false,
    lines: [], phase: 'idle', ttsMode: 'ok',
    cur: -1, paused: false, prevPhase: '', token: 0,
    audio: null, utter: null, introPlayed: false, introEndedWhilePaused: false, speakingLine: false,
    watchdog: 0, sayCount: 0, events: []
  };

  function ttsSupported() {
    return typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';
  }
  function clearWatchdog() {
    if (vc.watchdog) { clearTimeout(vc.watchdog); vc.watchdog = 0; }
  }
  function noteEvent(name) {
    vc.events.push({ name: name, at: Date.now(), line: vc.cur, lang: vc.lang });
    if (vc.events.length > 60) vc.events.shift();
    if (vc.card) vc.card.setAttribute('data-last-event', name);
  }

  function dayGz(chart, lang) {
    var S = window.UnmyeongSaju || {};
    var r = READ[lang] || READ.ko;
    var gi = S.GAN ? S.GAN.indexOf(chart.dayGan) : -1;
    var zi = S.ZHI ? S.ZHI.indexOf(chart.dayZhi) : -1;
    var g = gi >= 0 ? r.gan[gi] : chart.dayGan;
    var z = zi >= 0 ? r.zhi[zi] : chart.dayZhi;
    if (lang === 'ko') return g + z;
    if (lang === 'ja') return g + '・' + z;
    return g + '-' + z;
  }

  function buildLines(chart, lang) {
    var out = [];
    if (!chart) return out;
    var D = ((window.UNMYEONG_DATA || {})[lang]) || {};
    var S = window.UnmyeongSaju || {};
    var sp = spk(lang);
    var rawName = String((chart.input && chart.input.name) || '').trim();
    var name = rawName || sp.defaultName || '';
    function push(kind, key, text) {
      var t = cleanText(text);
      if (t) out.push({ kind: kind, key: key, text: t });
    }
    function elem(e) {
      var E = D.elems || {};
      return cleanElem(E[e] ? E[e].name : e);
    }
    /* 0 — 이름 호칭 맨 앞 (이름 미입력 시 언어별 기본 호칭) */
    push('speak', 'greet', rawName ? fmt(sp.greet, { name: name }) : (sp.greetAnon || fmt(sp.greet, { name: name })));
    /* 1 — 성우급 도입 mp3 (브리지) */
    push('intro', 'intro', sp.introLine || '');
    /* 2 — 일주·일간 오행 */
    push('speak', 'dayPillar', fmt(sp.dayPillar, { gz: dayGz(chart, lang), elem: elem(chart.dayElem) }));
    /* 3 — 오행 밸런스(가장 두터운/얇은 기운) */
    var ELEMS = (S && S.ELEMS) || ['목', '화', '토', '금', '수'];
    var counts = chart.counts || {};
    var strongE = ELEMS[0], weakE = ELEMS[0];
    for (var i = 0; i < ELEMS.length; i++) {
      var e = ELEMS[i];
      if ((counts[e] || 0) > (counts[strongE] || 0)) strongE = e;
      if ((counts[e] || 0) < (counts[weakE] || 0)) weakE = e;
    }
    push('speak', 'balance', fmt(sp.balance, {
      strong: elem(strongE), strongN: counts[strongE] || 0,
      weak: elem(weakE), weakN: counts[weakE] || 0
    }));
    /* 4 — 용신·희신·기신 */
    var a = chart.analysis || {};
    push('speak', 'yongsin', fmt(sp.yongsin, {
      yong: elem(a.yongsin), hui: elem(a.huisin), gi: elem(a.gisin)
    }));
    /* 5 — 2027 정미년 총평 · 6 — 핵심 조언 */
    try {
      var f = S.yearFortune ? S.yearFortune(chart, 2027) : null;
      if (f) {
        var ssYear = (D.ss && D.ss[f.ganSS] && D.ss[f.ganSS].year) || '';
        push('speak', 'y2027', fmt(sp.y2027, { score: f.score, yearLine: ssYear }));
        var advice = (D.groups && D.groups[f.group] && D.groups[f.group].advice) || '';
        if (advice) push('speak', 'advice', fmt(sp.advice, { advice: advice }));
      }
    } catch (err) {}
    /* 7 — 매운맛 한 줄 (v14 HARD ROAST) */
    try {
      var R = (window.UnmyeongRoast && window.UnmyeongRoast.build) ? window.UnmyeongRoast.build(chart, lang) : null;
      var roast = R && R.final && R.final.sentence;
      if (roast) push('speak', 'roast', fmt(sp.roast, { roast: roast }));
    } catch (err2) {}
    /* 8 — 마무리 */
    push('speak', 'closing', rawName ? fmt(sp.closing, { name: name }) : (sp.closingAnon || fmt(sp.closing, { name: name })));
    return out;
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
          '<h2 class="vv-title"><span aria-hidden="true">🔊</span><span id="v17VoiceTitle"></span></h2>' +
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
    setCardText('#v17VoiceStopTxt', t.stop || '');
    setCardText('#v17VoiceMuted', t.mutedNote || '');
    setCardText('#v17VoiceScriptK', t.scriptLabel || '');
    var badge = card.querySelector('.vv-badge');
    if (badge) badge.textContent = (D.ui && D.ui.brandSub) || 'K-Saju';
    card.setAttribute('aria-label', t.title || '');
    var list = $('#v17VoiceLines', card);
    if (list) {
      var html = '';
      for (var i = 0; i < vc.lines.length; i++) {
        var ln = vc.lines[i];
        var tag = ln.kind === 'intro' ? (t.introTag || '') : '';
        html += '<li class="vv-line' + (ln.kind === 'intro' ? ' is-intro' : '') + '" data-i="' + i + '" data-kind="' + ln.kind + '" data-key="' + esc(ln.key) + '">' +
          '<span class="vv-line-n" aria-hidden="true">' + (i + 1) + '</span>' +
          '<p>' + (tag ? '<b class="vv-tag">' + esc(tag) + '</b> ' : '') + esc(ln.text) + '</p>' +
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
    var playing = ph === 'speaking' || ph === 'intro';
    var paused = ph === 'paused';
    var defaultName = vc.name || spk(vc.lang).defaultName || '';

    if (playBtn) {
      playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      playBtn.setAttribute('aria-label', paused ? (t.ariaResume || t.resume || '') : playing ? (t.ariaPause || t.pause || '') : (t.ariaPlay || t.play || ''));
    }
    if (playTxt) playTxt.textContent = playing ? (t.pause || '') : paused ? (t.resume || '') : (t.play || '');
    if (ico) ico.textContent = playing ? '⏸' : (paused ? '▶' : '🔊');
    if (stopBtn) {
      stopBtn.hidden = !(playing || paused);
      stopBtn.setAttribute('aria-label', t.ariaStop || t.stop || '');
    }
    if (statusEl) {
      var st;
      if (ph === 'intro') st = t.statusIntro;
      else if (ph === 'speaking') st = t.statusSpeaking;
      else if (ph === 'paused') st = t.statusPaused;
      else if (ph === 'done') st = t.statusDone;
      else if (ph === 'unsupported') st = t.statusUnsupported;
      else if (ph === 'novoice') st = t.statusNoVoice;
      else if (ph === 'error') st = t.statusError;
      else st = vc.hasName ? fmt(t.statusIdle || '', { name: defaultName }) : (t.statusIdleAnon || fmt(t.statusIdle || '', { name: defaultName }));
      statusEl.textContent = st || '';
    }
    if (nowBox && nowTxt) {
      var ln = vc.cur >= 0 ? vc.lines[vc.cur] : null;
      if (ln) {
        nowBox.hidden = false;
        var nk = $('#v17VoiceNowK', card);
        if (nk) nk.textContent = (t.nowLabel || '') + ' · ' + (vc.cur + 1) + '/' + vc.lines.length;
        nowTxt.textContent = ln.text;
      } else {
        nowBox.hidden = true;
      }
    }
    card.setAttribute('data-phase', ph);
    card.setAttribute('data-tts', vc.ttsMode);
    card.setAttribute('data-cur', String(vc.cur));
    card.setAttribute('data-lang', vc.lang);
  }

  function pickVoice(synth, lang) {
    try {
      if (!synth || !synth.getVoices) return null;
      var list = synth.getVoices() || [];
      var pref = (TTS_LANG[lang] || 'ko-KR').toLowerCase().slice(0, 2);
      var cands = [];
      for (var i = 0; i < list.length; i++) {
        var v = list[i];
        if (!v || !v.lang) continue;
        if (String(v.lang).toLowerCase().indexOf(pref) === 0) cands.push(v);
      }
      if (!cands.length) return null;
      for (var j = 0; j < cands.length; j++) {
        if (/google|microsoft|premium|enhanced/i.test(cands[j].name || '')) return cands[j];
      }
      return cands[0];
    } catch (e) { return null; }
  }

  function playIntroAudio(i, token) {
    vc.introPlayed = true;
    vc.introEndedWhilePaused = false;
    var src = VOICE_SRC[vc.lang] || VOICE_SRC.ko;
    var a;
    try { a = new Audio(src); } catch (e) { runLine(i + 1, token); return; }
    a.preload = 'auto';
    vc.audio = a;
    var done = false;
    function next() {
      if (done) return; done = true;
      if (token !== vc.token) return;
      if (vc.audio !== a) return;
      vc.audio = null;
      noteEvent('intro-end');
      runLine(i + 1, token);
    }
    a.onended = function () {
      if (done) return;
      if (token !== vc.token || vc.audio !== a) return;
      /* 일시정지와 동시에 도입 음성이 끝난 경우: 페이즈를 'paused' 에 붙들어 두고 resume 때 다음 줄로 넘긴다 */
      if (vc.phase === 'paused') { vc.introEndedWhilePaused = true; return; }
      next();
    };
    a.onerror = next;
    try { a.currentTime = 0; } catch (e) {}
    try {
      var p = a.play();
      if (p && p.catch) p.catch(function () { next(); });
    } catch (e) { next(); }
  }

  function speakLine(i, token) {
    var line = vc.lines[i];
    var synth = window.speechSynthesis;
    var U;
    try { U = new window.SpeechSynthesisUtterance(line.text); }
    catch (e) { markNoVoice(token); return; }
    U.lang = TTS_LANG[vc.lang] || 'ko-KR';
    U.rate = 0.92;
    U.pitch = 0.82;
    U.volume = 1;
    var voice = pickVoice(synth, vc.lang);
    if (voice) { try { U.voice = voice; } catch (e) {} }
    vc.utter = U;
    vc.speakingLine = false;
    var done = false;
    function next(ok) {
      if (done) return; done = true;
      clearWatchdog();
      if (token !== vc.token) return;
      if (vc.utter !== U) return;
      vc.utter = null;
      vc.speakingLine = false;
      noteEvent(ok ? 'utter-end' : 'utter-error');
      if (!ok) vc.ttsMode = 'novoice';
      runLine(i + 1, token);
    }
    U.onstart = function () {
      if (token !== vc.token || vc.utter !== U) return;
      vc.speakingLine = true;
      vc.sayCount++;
      clearWatchdog();
      noteEvent('utter-start');
    };
    U.onend = function () { next(true); };
    U.onerror = function (ev) {
      if (token !== vc.token || vc.utter !== U) return;
      var er = ev && ev.error;
      if (er === 'interrupted' || er === 'canceled') { done = true; return; }
      next(false);
    };
    try { synth.speak(U); }
    catch (e) { next(false); return; }
    /* 3.2초 안에 음성이 시작되지 않으면 엔진 없음으로 보고 다음 줄로 */
    vc.watchdog = setTimeout(function () {
      if (token !== vc.token || vc.utter !== U) return;
      if (!vc.speakingLine) {
        try { synth.cancel(); } catch (e) {}
        next(false);
      }
    }, 3200);
  }

  function markNoVoice(token) {
    if (token !== vc.token) return;
    vc.ttsMode = 'novoice';
    runLine(vc.cur + 1, token);
  }

  function runLine(i, token) {
    if (token !== vc.token) return;
    if (i >= vc.lines.length) { finishReading(); return; }
    var line = vc.lines[i];
    vc.cur = i;
    if (line.kind === 'intro') {
      if (vc.introPlayed) { runLine(i + 1, token); return; }
      highlight(i);
      vc.phase = 'intro';
      updateUi();
      noteEvent('intro-start');
      playIntroAudio(i, token);
      return;
    }
    if (vc.ttsMode !== 'ok') {
      highlight(i);
      runLine(i + 1, token);
      return;
    }
    highlight(i);
    vc.phase = 'speaking';
    updateUi();
    speakLine(i, token);
  }

  function finishReading() {
    clearWatchdog();
    if (vc.ttsMode === 'unsupported') vc.phase = 'unsupported';
    else if (vc.ttsMode === 'novoice') vc.phase = 'novoice';
    else vc.phase = 'done';
    vc.utter = null; vc.audio = null; vc.introPlayed = false;
    vc.speakingLine = false; vc.paused = false; vc.prevPhase = ''; vc.introEndedWhilePaused = false;
    vc.cur = -1;
    highlight(-1);
    noteEvent('finish-' + vc.phase);
    updateUi();
  }

  function stopInternal(silent) {
    vc.token++;
    clearWatchdog();
    var hadUtter = !!vc.utter || vc.phase === 'speaking' || vc.phase === 'paused';
    vc.utter = null;
    if (hadUtter) { try { if (window.speechSynthesis && window.speechSynthesis.cancel) window.speechSynthesis.cancel(); } catch (e) {} }
    if (vc.audio) {
      try { vc.audio.onended = null; vc.audio.onerror = null; vc.audio.pause(); vc.audio.currentTime = 0; } catch (e) {}
      vc.audio = null;
    }
    vc.introPlayed = false;
    vc.introEndedWhilePaused = false;
    vc.speakingLine = false;
    vc.paused = false;
    vc.prevPhase = '';
    vc.phase = 'idle';
    vc.cur = -1;
    highlight(-1);
    if (!silent && vc.card) { noteEvent('stop'); updateUi(); }
    return vc.token;
  }

  function startReading() {
    if (!vc.lines.length) return;
    var token = stopInternal(true);
    vc.ttsMode = ttsSupported() ? 'ok' : 'unsupported';
    vc.lastSoundPref = soundPrefOn();
    updateMutedNote();
    noteEvent('start-' + vc.ttsMode);
    updateUi();
    runLine(0, token);
  }

  function pauseReading() {
    if (vc.phase !== 'speaking' && vc.phase !== 'intro') return;
    vc.prevPhase = vc.phase;
    vc.paused = true;
    vc.phase = 'paused';
    if (vc.prevPhase === 'intro' && vc.audio) {
      try { vc.audio.pause(); } catch (e) {}
    } else {
      clearWatchdog();
      try { window.speechSynthesis.pause(); } catch (e) {}
    }
    noteEvent('pause');
    updateUi();
  }

  function resumeReading() {
    if (vc.phase !== 'paused') return;
    vc.paused = false;
    if (vc.prevPhase === 'intro' && vc.audio && !vc.introEndedWhilePaused) {
      vc.phase = 'intro';
      try {
        var p = vc.audio.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
      vc.prevPhase = '';
      noteEvent('resume');
      updateUi();
      return;
    }
    if (vc.prevPhase === 'intro' && vc.introEndedWhilePaused) {
      /* 일시정지 순간 도입 음성이 이미 끝났다면 → 다음 문장부터 재개 */
      try { if (vc.audio) { vc.audio.onended = null; vc.audio.onerror = null; vc.audio.pause(); vc.audio = null; } } catch (e) {}
      vc.introEndedWhilePaused = false;
      vc.prevPhase = '';
      noteEvent('resume');
      updateUi();
      runLine(vc.cur + 1, vc.token);
      return;
    }
    vc.phase = 'speaking';
    try { window.speechSynthesis.resume(); } catch (e) {}
    vc.prevPhase = '';
    noteEvent('resume');
    updateUi();
  }

  function stopReading() {
    stopInternal(false);
  }

  function onPlayButton() {
    if (vc.phase === 'speaking' || vc.phase === 'intro') { pauseReading(); return; }
    if (vc.phase === 'paused') { resumeReading(); return; }
    startReading();
  }

  /* app.js renderResult() 끝에서 호출 */
  function onRender(chart, lang) {
    vc.lang = (typeof lang === 'string' && LANGS.indexOf(lang) >= 0) ? lang : langNow();
    stopInternal(true);
    vc.card = ensureCard();
    if (!vc.card) return;
    vc.chart = chart || null;
    vc.lines = buildLines(chart, vc.lang);
    var rawName = String((chart && chart.input && chart.input.name) || '').trim();
    vc.hasName = !!rawName;
    vc.name = rawName || (spk(vc.lang).defaultName || '');
    vc.ttsMode = ttsSupported() ? 'ok' : 'unsupported';
    vc.phase = 'idle';
    vc.events = [];
    renderVoiceCard();
    updateUi();
  }

  /* app.js applyLang() 에서 호출 */
  function onLang(lang) {
    applyOpeningText();
    if (typeof lang === 'string' && LANGS.indexOf(lang) >= 0 && vc.card && vc.chart) {
      /* renderResult() 가 이어서 불리며 onRender 로 카드를 다시 그린다 */
      vc.lang = lang;
    }
  }

  /* app.js showInput() / 초기화에서 호출 */
  function onLeave() {
    stopInternal(true);
    vc.phase = 'idle';
    var card = document.getElementById('v17VoiceCard');
    if (card) { card.setAttribute('data-phase', 'idle'); card.setAttribute('data-cur', '-1'); }
  }

  function voiceState() {
    var card = document.getElementById('v17VoiceCard');
    return {
      phase: vc.phase, ttsMode: vc.ttsMode, cur: vc.cur, paused: vc.paused,
      lineCount: vc.lines.length, sayCount: vc.sayCount, lang: vc.lang, name: vc.name,
      lines: vc.lines.map(function (l) { return { kind: l.kind, key: l.key, text: l.text }; }),
      events: vc.events.slice(-12),
      cardPresent: !!card,
      cardPhase: card ? card.getAttribute('data-phase') : null,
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
      soundPref: soundPrefOn(),
      ttsSupported: ttsSupported(),
      hasSpeech: typeof window.speechSynthesis !== 'undefined'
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
    buildLines: buildLines,
    voice: {
      play: startReading,
      toggle: onPlayButton,
      pause: pauseReading,
      resume: resumeReading,
      stop: stopReading,
      state: voiceState,
      script: function () { return vc.lines.slice(); }
    },
    TTS_LANG: TTS_LANG,
    VOICE_SRC: VOICE_SRC,
    __state: { op: op, vc: vc }
  };
})();
