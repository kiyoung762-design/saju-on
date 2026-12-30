/* ============================================================
   운명(運命) v16 — 시네마틱 애니메이션 4종
   ① 풀이 시작 '신당 문 열림 + 팔괘 회전 + 命 낙관 쾅!' 오프닝 (약 1.6초 · 탭/클릭/Esc 스킵)
   ② 사주 8글자 스태거 등장 + 먹/금박 스윕 + 일간·용신 오행 오라 (CSS, chartCard.v16-enter)
   ③ 대운 그래프 · 11대 인생 총운 바 · 궁합 붉은 실 · 5각 레이더 — IntersectionObserver 트리거
   ④ 4개국 배경 Canvas FX (KO 향 연기+금가루 · EN 촛불+달빛 먼지 · JA 벚꽃잎+노을 입자 · HI 강가 등불+만다라)
       + 탭/클릭 위치 터치 파동(오행 순환색, pointer-events:0)
   · prefers-reduced-motion: reduce 자동 존중 (오프닝 즉시 스킵 · 배경/파동/모션 정지)
   · 탭 비활성(document.hidden) 시 rAF 일시정지 · 모바일 DPR 상한 2.0 · 외부 요청 0
   ============================================================ */
(function () {
  'use strict';

  var LANGS = ['ko', 'en', 'ja', 'hi'];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function currentLang() {
    var l = document.documentElement.getAttribute('data-lang');
    return LANGS.indexOf(l) >= 0 ? l : 'ko';
  }
  function ui() {
    var P = window.UNMYEONG_V16 || {};
    var p = P[currentLang()] || P.en || P.ko || {};
    return p.ui || {};
  }
  function reduceMQ() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  var st = {
    lang: 'ko',
    reduce: false,
    opening: null,          // 진행 중 오프닝 핸들
    keySkip: null,
    lastOpening: null,      // { played, skipped, reason, at }
    entered: false,         // 현재 결과에서 8글자 등장 연출이 이미 시작됐는지
    pendingReveal: false,   // 오프닝 뒤로 결과 등장 연출을 미뤄둔 상태
    io: null,
    reveal: { graph: false, fortunes: false, compat: false },
    rippleCount: 0,
    ringBuilt: false,
    clickBlockUntil: 0
  };

  /* ============================================================
     ① 신당 문 열림 + 팔괘 회전 + 命 낙관 오프닝
     ============================================================ */
  var RING_ZHI = '子丑寅卯辰巳午未申酉戌亥'.split('');
  var RING_GAN = '甲乙丙丁戊己庚辛壬癸'.split('');
  var RING_TRIGRAMS = [
    [1, 1, 1], [0, 1, 1], [1, 0, 1], [0, 0, 1],
    [1, 1, 0], [0, 1, 0], [1, 0, 0], [0, 0, 0]
  ];

  function buildRing() {
    var box = document.getElementById('v16OpRing');
    if (!box) return;
    if (st.ringBuilt && box.getAttribute('data-built') === '1') return;
    var cx = 120, cy = 120;
    var s = '<svg viewBox="0 0 240 240" aria-hidden="true">';
    s += '<circle class="v16-ro" cx="120" cy="120" r="112"/>';
    s += '<circle class="v16-ro2" cx="120" cy="120" r="104"/>';
    s += '<circle class="v16-ro2" cx="120" cy="120" r="56"/>';
    /* 바깥 링: 12지지 + 36틱 */
    s += '<g class="v16-ring-outer">';
    for (var t = 0; t < 36; t++) {
      var ta = (t * 10 - 90) * Math.PI / 180;
      var tr1 = t % 3 === 0 ? 105.5 : 108.5;
      s += '<line class="v16-ro-tick" x1="' + (cx + Math.cos(ta) * tr1).toFixed(1) + '" y1="' + (cy + Math.sin(ta) * tr1).toFixed(1) +
        '" x2="' + (cx + Math.cos(ta) * 112).toFixed(1) + '" y2="' + (cy + Math.sin(ta) * 112).toFixed(1) + '"/>';
    }
    for (var i = 0; i < 12; i++) {
      var a1 = (i * 30 - 90) * Math.PI / 180;
      s += '<text class="v16-ring-ch" x="' + (cx + Math.cos(a1) * 91).toFixed(1) + '" y="' + (cy + Math.sin(a1) * 91).toFixed(1) + '">' + RING_ZHI[i] + '</text>';
    }
    s += '</g>';
    /* 안쪽 링: 10천간 */
    s += '<g class="v16-ring-inner">';
    for (var j = 0; j < 10; j++) {
      var a2 = (j * 36 - 72) * Math.PI / 180;
      s += '<text class="v16-ring-gan" x="' + (cx + Math.cos(a2) * 76).toFixed(1) + '" y="' + (cy + Math.sin(a2) * 76).toFixed(1) + '">' + RING_GAN[j] + '</text>';
    }
    s += '</g>';
    /* 중앙 팔괘 8괘 */
    s += '<g class="v16-ring-bagua">';
    for (var b = 0; b < 8; b++) {
      var tri = RING_TRIGRAMS[b];
      s += '<g transform="rotate(' + (b * 45) + ' ' + cx + ' ' + cy + ') translate(' + cx + ' ' + (cy - 44) + ')">';
      for (var k = 0; k < 3; k++) {
        var y = (k - 1) * 5.6 - 1.2;
        if (tri[k]) {
          s += '<rect class="v16-tri-bar" x="-9" y="' + y.toFixed(1) + '" width="18" height="2.7" rx="1.2"/>';
        } else {
          s += '<rect class="v16-tri-bar" x="-9" y="' + y.toFixed(1) + '" width="7.4" height="2.7" rx="1.2"/>';
          s += '<rect class="v16-tri-bar" x="1.6" y="' + y.toFixed(1) + '" width="7.4" height="2.7" rx="1.2"/>';
        }
      }
      s += '</g>';
    }
    s += '</g>';
    s += '</svg>';
    box.innerHTML = s;
    box.setAttribute('data-built', '1');
    st.ringBuilt = true;
  }

  function openingText() {
    var u = ui();
    var cap = document.getElementById('v16OpCap');
    var skip = document.getElementById('v16OpSkip');
    if (cap) cap.textContent = u.openingCap || '';
    if (skip) skip.textContent = u.openingSkip || '';
  }

  var OPEN_T = { doors: 110, stamp: 900, out: 1290, end: 1600 };

  function playOpening(opts) {
    opts = opts || {};
    st.reduce = reduceMQ();
    var ov = document.getElementById('v16Opening');
    if (st.reduce || !ov) {
      st.lastOpening = { played: false, skipped: true, reason: 'reduced', at: Date.now() };
      if (opts.onStart) { try { opts.onStart(); } catch (e) {} }
      if (opts.onEnd) { try { opts.onEnd(); } catch (e) {} }
      if (st.pendingReveal) startReveal();
      return Promise.resolve({ played: false, skipped: true, reason: 'reduced' });
    }
    if (st.opening) finishOpening('interrupt');
    buildRing();
    openingText();

    return new Promise(function (resolve) {
      var cur = { resolve: resolve, timers: [], onSkip: null, opts: opts };
      st.opening = cur;

      ov.hidden = false;
      ov.className = 'v16-opening is-live';
      ov.setAttribute('data-phase', 'live');
      ov.setAttribute('aria-hidden', 'true');
      void ov.offsetWidth;

      if (opts.onStart) { try { opts.onStart(); } catch (e) {} }
      /* v20.2 — 신당 문 열림 효과음(실제 나무 문 삐걱 + 공기 + 황동 징 · 1.75초 클립).
         효과음 API 가 없을 때만 기존 합성 gong() 으로 폴백. 음소거·자동재생 차단은 내부에서 조용히 처리. */
      var doorSfx = window.UnmyeongV17 && window.UnmyeongV17.doorSfx;
      if (doorSfx && doorSfx.playShort) { try { doorSfx.playShort(); } catch (e) { doorSfx = null; } }
      else if (window.UnmyeongSound && window.UnmyeongSound.gong) { try { window.UnmyeongSound.gong(); } catch (e) {} }

      cur.timers.push(setTimeout(function () {
        if (st.opening !== cur) return;
        ov.classList.add('is-doors');
        ov.setAttribute('data-phase', 'doors');
      }, OPEN_T.doors));

      cur.timers.push(setTimeout(function () {
        if (st.opening !== cur) return;
        ov.classList.add('is-stamp');
        ov.setAttribute('data-phase', 'stamp');
        if (opts.onStamp) { try { opts.onStamp(); } catch (e) {} }
        else if (window.UnmyeongSound && window.UnmyeongSound.stamp) { try { window.UnmyeongSound.stamp(); } catch (e) {} }
      }, OPEN_T.stamp));

      cur.timers.push(setTimeout(function () {
        if (st.opening !== cur) return;
        ov.classList.add('is-out');
        ov.setAttribute('data-phase', 'out');
      }, OPEN_T.out));

      cur.timers.push(setTimeout(function () { finishOpening('auto'); }, OPEN_T.end));

      /* 탭/클릭/Esc 로 스킵 */
      cur.onSkip = function (e) {
        if (e && e.type !== 'keydown') {
          /* 스킵 탭이 아래 버튼을 누르지 않게 잠금 */
          st.clickBlockUntil = Date.now() + 420;
        } else if (e && e.cancelable) { e.preventDefault(); }
        finishOpening('user');
      };
      ov.addEventListener('pointerdown', cur.onSkip);
      ov.addEventListener('click', cur.onSkip);
      st.keySkip = function (e) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          finishOpening('user');
        }
      };
      document.addEventListener('keydown', st.keySkip, true);

      /* 스킵 직후 따라오는 click 한 번 차단 */
      if (!st.clickBlocker) {
        st.clickBlocker = function (e) {
          if (Date.now() <= st.clickBlockUntil) { e.stopPropagation(); e.preventDefault(); st.clickBlockUntil = 0; }
        };
        document.addEventListener('click', st.clickBlocker, true);
      }
    });
  }

  function finishOpening(reason) {
    var cur = st.opening; if (!cur) return;
    st.opening = null;
    for (var i = 0; i < cur.timers.length; i++) clearTimeout(cur.timers[i]);
    /* v20.2 문 열림 효과음 — 스킵/인터럽트는 즉시 페이드아웃, 정상 종료는 짧게 여운 */
    if (window.UnmyeongV17 && window.UnmyeongV17.doorSfx) {
      try { window.UnmyeongV17.doorSfx.stop(reason === 'auto' ? 120 : 220); } catch (e) {}
    }
    var ov = document.getElementById('v16Opening');
    if (ov) {
      ov.removeEventListener('pointerdown', cur.onSkip);
      ov.removeEventListener('click', cur.onSkip);
    }
    if (st.keySkip) { document.removeEventListener('keydown', st.keySkip, true); st.keySkip = null; }

    var skipped = reason === 'user' || reason === 'interrupt';
    st.lastOpening = { played: !skipped, skipped: skipped, reason: reason, at: Date.now() };

    if (ov) {
      ov.classList.add('is-out');
      ov.classList.remove('is-doors', 'is-stamp');
      if (reason === 'auto') {
        ov.hidden = true;
        ov.className = 'v16-opening';
        ov.setAttribute('data-phase', 'done');
      } else {
        setTimeout(function () {
          if (st.opening) return;
          ov.hidden = true;
          ov.className = 'v16-opening';
          ov.setAttribute('data-phase', 'done');
        }, 110);
      }
    }
    if (cur.opts && cur.opts.onEnd) { try { cur.opts.onEnd(); } catch (e) {} }
    if (st.pendingReveal) startReveal();
    cur.resolve({ played: !skipped, skipped: skipped, reason: reason });
  }

  function isOpening() { return !!st.opening; }

  /* ============================================================
     ②③ 결과 등장 · IntersectionObserver 리빌
     ============================================================ */
  var REVEAL_TARGETS = [
    { sel: '#daeunGraphCard', key: 'graph' },
    { sel: '#fortunesWrap', key: 'fortunes' },
    { sel: '#compatResultCard', key: 'compat' }
  ];
  var enterTimer = null;

  function onResultShown(opts) {
    opts = opts || {};
    st.reduce = reduceMQ();
    st.reveal = { graph: false, fortunes: false, compat: false };
    st.entered = false;
    if (enterTimer) { clearTimeout(enterTimer); enterTimer = null; }
    if (opts.fromOpening) { st.pendingReveal = true; return; }
    startReveal();
  }

  function startReveal() {
    st.pendingReveal = false;
    st.entered = true;
    st.reduce = reduceMQ();
    var chart = document.getElementById('chartCard');
    if (chart && !st.reduce) {
      chart.classList.remove('v16-enter');
      void chart.offsetWidth;
      chart.classList.add('v16-enter');
      if (enterTimer) clearTimeout(enterTimer);
      enterTimer = setTimeout(function () {
        enterTimer = null;
        if (chart && chart.isConnected) chart.classList.remove('v16-enter');
      }, 2400);
    }
    bindReveals();
    /* v20.5 — 오행 원형 파동·금빛 회전 링 → 한지 두루마리 → 카드 스태거 (화려한 결과 등장 연출) */
    if (window.UnmyeongV205 && window.UnmyeongV205.onReveal) { try { window.UnmyeongV205.onReveal(); } catch (e) {} }
  }

  function bindReveals() {
    if (st.pendingReveal) return;
    if (st.io) { try { st.io.disconnect(); } catch (e) {} st.io = null; }
    var list = [];
    for (var i = 0; i < REVEAL_TARGETS.length; i++) {
      var t = REVEAL_TARGETS[i];
      var el = document.querySelector(t.sel);
      if (!el) continue;
      el.setAttribute('data-v16-key', t.key);
      if (st.reveal[t.key]) { el.classList.add('v16-in', 'v16-static'); continue; }
      list.push(el);
    }
    if (!list.length) return;
    if (st.reduce || !('IntersectionObserver' in window)) {
      for (var r = 0; r < list.length; r++) {
        var key = list[r].getAttribute('data-v16-key');
        st.reveal[key] = true;
        list[r].classList.add('v16-in');
      }
      return;
    }
    st.io = new IntersectionObserver(function (ents) {
      for (var n = 0; n < ents.length; n++) {
        var en = ents[n];
        if (!en.isIntersecting) continue;
        var el = en.target;
        var k = el.getAttribute('data-v16-key');
        if (!k) continue;
        st.reveal[k] = true;
        el.classList.add('v16-in');
        try { st.io.unobserve(el); } catch (e) {}
      }
    }, { threshold: 0.02 });
    for (var m = 0; m < list.length; m++) st.io.observe(list[m]);
  }

  /* renderResult 재실행(언어 전환·재계산 등) 뒤 재부착 */
  function onRender() {
    if (st.pendingReveal) return;
    if (!st.entered) return;
    bindReveals();
  }

  /* 궁합 결과가 새로 계산/초기화될 때 */
  function onCompatRender() {
    st.reveal.compat = false;
    bindReveals();
  }

  function resetSession() {
    if (st.opening) finishOpening('interrupt');
    if (st.io) { try { st.io.disconnect(); } catch (e) {} st.io = null; }
    st.reveal = { graph: false, fortunes: false, compat: false };
    st.entered = false;
    st.pendingReveal = false;
  }

  /* ============================================================
     ④ 배경 Canvas FX — 4개국 테마
     ============================================================ */
  var BG = {
    cv: null, ctx: null, raf: 0, running: false,
    w: 0, h: 0, dpr: 1, theme: 'ko', parts: [],
    t: 0, last: 0, frames: 0, resizeTimer: null
  };
  var SPR = {};

  function makeSprite(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); draw(x, w, h); return c;
  }
  function sGlow(rgb) {
    var k = 'glow:' + rgb;
    if (SPR[k]) return SPR[k];
    SPR[k] = makeSprite(64, 64, function (x) {
      var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(' + rgb + ',1)');
      g.addColorStop(0.35, 'rgba(' + rgb + ',.55)');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    });
    return SPR[k];
  }
  function sSmoke() {
    if (SPR.smoke) return SPR.smoke;
    SPR.smoke = makeSprite(128, 128, function (x) {
      var g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
      g.addColorStop(0, 'rgba(240,214,182,.55)');
      g.addColorStop(0.42, 'rgba(206,166,138,.24)');
      g.addColorStop(1, 'rgba(150,112,106,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    });
    return SPR.smoke;
  }
  function sPetal(i, a, b) {
    var k = 'petal:' + i;
    if (SPR[k]) return SPR[k];
    SPR[k] = makeSprite(40, 40, function (x) {
      x.translate(20, 20);
      var g = x.createLinearGradient(-14, -10, 14, 12);
      g.addColorStop(0, a); g.addColorStop(1, b);
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(0, -15);
      x.bezierCurveTo(13, -12, 16, 2, 4, 15);
      x.bezierCurveTo(2, 16, 0, 14, 0, 12);
      x.bezierCurveTo(0, 14, -2, 16, -4, 15);
      x.bezierCurveTo(-16, 2, -13, -12, 0, -15);
      x.fill();
      x.fillStyle = 'rgba(255,242,248,.45)';
      x.beginPath(); x.ellipse(-3.5, -4, 3, 5, 0.5, 0, 6.2832); x.fill();
    });
    return SPR[k];
  }
  function sBokeh(rgb) {
    var k = 'bokeh:' + rgb;
    if (SPR[k]) return SPR[k];
    SPR[k] = makeSprite(96, 96, function (x) {
      var g = x.createRadialGradient(48, 48, 0, 48, 48, 48);
      g.addColorStop(0, 'rgba(' + rgb + ',.9)');
      g.addColorStop(0.5, 'rgba(' + rgb + ',.42)');
      g.addColorStop(0.8, 'rgba(' + rgb + ',.18)');
      g.addColorStop(0.9, 'rgba(' + rgb + ',.34)');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      x.fillStyle = g; x.fillRect(0, 0, 96, 96);
    });
    return SPR[k];
  }

  function buildParts(theme) {
    var parts = [], i, n;
    if (theme === 'ko') {
      /* KO 사천왕: 향 연기 8줄기 + 금가루 34 */
      for (i = 0; i < 8; i++) {
        parts.push({ kind: 'smoke', x: rand(0.08, 0.92), age: Math.random(), spd: rand(0.026, 0.048), baseR: rand(80, 170), sway: rand(0.025, 0.07), ph: rand(0, 6.283) });
      }
      for (i = 0; i < 34; i++) {
        parts.push({ kind: 'dust', x: Math.random(), y: Math.random(), vx: rand(-0.012, 0.012), vy: rand(-0.03, -0.008), r: rand(1.0, 3.2), ph: rand(0, 6.283), tw: rand(0.6, 1.8), spr: '255,214,120', core: 'rgba(255,246,222,.92)' });
      }
    } else if (theme === 'en') {
      /* EN 달빛 고딕: 촛불 플리커 글로우 3 + 달빛 먼지 36 */
      var glows = [
        { x: 0.10, y: 0.86, r: 0.46, ph: 0 },
        { x: 0.91, y: 0.80, r: 0.40, ph: 2.1 },
        { x: 0.52, y: 1.03, r: 0.55, ph: 4.2 }
      ];
      for (i = 0; i < glows.length; i++) {
        parts.push({ kind: 'candle', x: glows[i].x, y: glows[i].y, r: glows[i].r, ph: glows[i].ph });
      }
      for (i = 0; i < 36; i++) {
        parts.push({
          kind: 'dust', x: Math.random(), y: Math.random(), vx: rand(-0.008, 0.005), vy: rand(0.006, 0.02), r: rand(0.9, 2.6),
          ph: rand(0, 6.283), tw: rand(0.5, 1.5), spr: i % 2 ? '201,166,255' : '226,232,240', core: 'rgba(240,242,255,.9)'
        });
      }
    } else if (theme === 'ja') {
      /* JA 황혼 신사: 벚꽃잎 22 + 노을 금빛 입자 22 */
      var pinks = [
        ['rgba(255,196,214,.95)', 'rgba(255,150,180,.8)'],
        ['rgba(255,224,234,.95)', 'rgba(255,176,198,.8)'],
        ['rgba(255,182,200,.92)', 'rgba(240,128,158,.75)']
      ];
      for (i = 0; i < 24; i++) {
        parts.push({
          kind: 'petal', x: Math.random(), y: rand(-0.2, 1), vy: rand(0.032, 0.075), vx: rand(-0.012, 0.02),
          sway: rand(0.03, 0.075), ph: rand(0, 6.283), rot: rand(0, 6.283), vr: rand(-1.3, 1.3),
          size: rand(12, 24), sprIdx: i % 3
        });
      }
      for (i = 0; i < 22; i++) {
        parts.push({ kind: 'dust', x: Math.random(), y: Math.random(), vx: rand(-0.006, 0.006), vy: rand(-0.02, -0.006), r: rand(0.9, 2.4), ph: rand(0, 6.283), tw: rand(0.8, 2.0), spr: '255,196,120', core: 'rgba(255,232,196,.9)' });
      }
    } else {
      /* HI 바라나시 강가: 강가 등불 보케 16 + 황금 만다라 회전 글로우 1 */
      var bcols = ['255,170,64', '255,208,118', '255,128,86'];
      for (i = 0; i < 16; i++) {
        parts.push({
          kind: 'bokeh', x: Math.random(), y: rand(0.56, 1.0), r: rand(12, 40), vx: rand(-0.022, 0.022), vy: rand(-0.008, 0.008),
          ph: rand(0, 6.283), fl: rand(0.5, 1.3), spr: bcols[i % 3]
        });
      }
      parts.push({ kind: 'mandala', x: 0.5, y: 0.34 });
    }
    return parts;
  }

  function sizeBg() {
    if (!BG.cv) return;
    var w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    /* 모바일 DPR 상한 2.0 — 발열·메모리 최소화 */
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    BG.w = w; BG.h = h; BG.dpr = dpr;
    BG.cv.width = Math.round(w * dpr); BG.cv.height = Math.round(h * dpr);
    if (BG.ctx) BG.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    BG.cv.setAttribute('data-dpr', dpr.toFixed(2));
    BG.cv.setAttribute('data-w', String(w));
    BG.cv.setAttribute('data-h', String(h));
  }

  function drawSmoke(p, dt, t, W, H) {
    p.age += p.spd * dt;
    if (p.age >= 1) { p.age -= 1; p.x = rand(0.08, 0.92); p.ph = rand(0, 6.283); }
    var a = p.age;
    var yy = 1.04 - a * 1.26;
    var xx = p.x + Math.sin(t * 0.32 + p.ph) * p.sway + Math.sin(a * 7 + p.ph) * 0.03;
    var X = xx * W, Y = yy * H;
    var R = p.baseR * (0.55 + a * 2.1);
    var al = Math.pow(Math.sin(Math.PI * clamp(a, 0, 1)), 1.4) * 0.2;
    if (al <= 0.004) return;
    var ctx = BG.ctx;
    ctx.save(); ctx.globalAlpha = al;
    ctx.drawImage(sSmoke(), X - R, Y - R, R * 2, R * 2);
    ctx.restore();
  }

  function drawDust(p, dt, t, W, H) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
    if (p.y > 1.05) { p.y = -0.05; p.x = Math.random(); }
    if (p.x < -0.05) p.x = 1.05; else if (p.x > 1.05) p.x = -0.05;
    var X = p.x * W, Y = p.y * H;
    var tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * p.tw + p.ph), 1.5);
    var ctx = BG.ctx;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var s = p.r * 7.5;
    ctx.globalAlpha = Math.min(1, tw * 0.55);
    ctx.drawImage(sGlow(p.spr), X - s / 2, Y - s / 2, s, s);
    ctx.globalAlpha = Math.min(1, tw * 0.9);
    ctx.fillStyle = p.core;
    ctx.beginPath(); ctx.arc(X, Y, Math.max(0.5, p.r * 0.42), 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  function drawCandle(p, dt, t, W, H) {
    var ctx = BG.ctx;
    var m = Math.min(W, H);
    var fl = 0.13 + 0.05 * Math.sin(t * 7.4 + p.ph) + 0.035 * Math.sin(t * 12.7 + p.ph * 1.7) + 0.025 * Math.sin(t * 3.1 + p.ph);
    var R = p.r * m * (1 + 0.03 * Math.sin(t * 5.2 + p.ph * 2));
    var X = p.x * W, Y = p.y * H;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(fl, 0.03, 0.4);
    var sw = sGlow('255,168,92');
    ctx.drawImage(sw, X - R, Y - R, R * 2, R * 2);
    ctx.globalAlpha = clamp(fl * 0.9, 0.03, 0.35);
    var sw2 = sGlow('255,224,170');
    ctx.drawImage(sw2, X - R * 0.32, Y - R * 0.32, R * 0.64, R * 0.64);
    ctx.restore();
  }

  function drawPetal(p, dt, t, W, H) {
    p.y += p.vy * dt;
    p.x += p.vx * dt + Math.sin(t * 0.8 + p.ph) * p.sway * dt;
    if (p.y > 1.12) { p.y = -0.1; p.x = Math.random(); }
    if (p.x < -0.06) p.x = 1.06; else if (p.x > 1.06) p.x = -0.06;
    var X = p.x * W, Y = p.y * H;
    var ang = p.rot + t * p.vr;
    var a = 0.58 + 0.3 * Math.sin(t * 1.1 + p.ph);
    var ctx = BG.ctx;
    ctx.save();
    ctx.translate(X, Y); ctx.rotate(ang);
    var s = p.size;
    if (ctx.scale) ctx.scale(1, Math.abs(Math.cos(ang * 0.7)) * 0.55 + 0.45);
    ctx.globalAlpha = clamp(a, 0.12, 0.82);
    var pk = [['rgba(255,196,214,.95)', 'rgba(255,150,180,.8)'], ['rgba(255,224,234,.95)', 'rgba(255,176,198,.8)'], ['rgba(255,182,200,.92)', 'rgba(240,128,158,.75)']][p.sprIdx];
    ctx.drawImage(sPetal(p.sprIdx, pk[0], pk[1]), -s / 2, -s / 2, s, s);
    ctx.restore();
  }

  function drawBokeh(p, dt, t, W, H) {
    p.x += p.vx * dt; p.y += p.vy * dt + Math.sin(t * 0.5 + p.ph) * 0.004 * dt;
    if (p.x < -0.08) p.x = 1.08; else if (p.x > 1.08) p.x = -0.08;
    if (p.y < 0.5) p.y = 0.5; else if (p.y > 1.04) p.y = 1.04;
    var X = p.x * W, Y = p.y * H;
    var al = 0.18 + 0.14 * Math.sin(t * p.fl + p.ph);
    if (al <= 0.02) return;
    var ctx = BG.ctx;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(al, 0.02, 0.42);
    var s = p.r * 2 * (1 + 0.06 * Math.sin(t * p.fl * 1.7 + p.ph));
    ctx.drawImage(sBokeh(p.spr), X - s / 2, Y - s / 2, s, s);
    ctx.restore();
  }

  function drawMandala(t, W, H) {
    var ctx = BG.ctx;
    var R = Math.min(W, H) * 0.34;
    var cx = W * 0.5, cy = H * 0.34;
    var pulse = 1 + 0.03 * Math.sin(t * 0.8);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    ctx.globalCompositeOperation = 'lighter';
    /* 중심 글로우 */
    var gg = sGlow('255,196,96');
    var gs = R * 1.5;
    ctx.globalAlpha = 0.1 + 0.04 * Math.sin(t * 0.9);
    ctx.drawImage(gg, -gs / 2, -gs / 2, gs, gs);
    ctx.globalAlpha = 1;
    /* 바깥 링 회전 */
    ctx.save(); ctx.rotate(t * 0.05);
    ctx.strokeStyle = 'rgba(255,196,96,1)';
    var rings = [R, R * 0.82, R * 0.58, R * 0.3];
    for (var r = 0; r < rings.length; r++) {
      ctx.globalAlpha = 0.055 + 0.02 * Math.sin(t * 0.6 + r);
      ctx.lineWidth = r === 0 ? 2 : 1.2;
      ctx.beginPath(); ctx.arc(0, 0, rings[r], 0, 6.2832); ctx.stroke();
    }
    /* 12꽃잎 */
    ctx.globalAlpha = 0.06;
    ctx.lineWidth = 1.3;
    for (var i = 0; i < 12; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.28);
      ctx.bezierCurveTo(R * 0.16, -R * 0.5, R * 0.16, -R * 0.78, 0, -R * 0.99);
      ctx.bezierCurveTo(-R * 0.16, -R * 0.78, -R * 0.16, -R * 0.5, 0, -R * 0.28);
      ctx.stroke();
      ctx.restore();
    }
    /* 24 광점 */
    ctx.fillStyle = 'rgba(255,214,130,1)';
    for (var d = 0; d < 24; d++) {
      var a = d * Math.PI / 12;
      ctx.globalAlpha = 0.1 + 0.05 * Math.sin(t * 1.2 + d);
      ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9, 2.2, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
    /* 안쪽 역회전 8꽃잎 */
    ctx.save(); ctx.rotate(-t * 0.08);
    ctx.strokeStyle = 'rgba(255,214,130,1)';
    ctx.globalAlpha = 0.075; ctx.lineWidth = 1.2;
    for (var j = 0; j < 8; j++) {
      ctx.save(); ctx.rotate(j * Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.14);
      ctx.quadraticCurveTo(R * 0.14, -R * 0.34, 0, -R * 0.56);
      ctx.quadraticCurveTo(-R * 0.14, -R * 0.34, 0, -R * 0.14);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();
  }

  function renderBg(dt) {
    var ctx = BG.ctx; if (!ctx) return;
    var W = BG.w, H = BG.h, t = BG.t;
    ctx.clearRect(0, 0, W, H);
    var theme = BG.theme;
    var i;
    if (theme === 'ko') {
      for (i = 0; i < BG.parts.length; i++) if (BG.parts[i].kind === 'smoke') drawSmoke(BG.parts[i], dt, t, W, H);
      for (i = 0; i < BG.parts.length; i++) if (BG.parts[i].kind === 'dust') drawDust(BG.parts[i], dt, t, W, H);
    } else if (theme === 'en') {
      for (i = 0; i < BG.parts.length; i++) if (BG.parts[i].kind === 'candle') drawCandle(BG.parts[i], dt, t, W, H);
      for (i = 0; i < BG.parts.length; i++) if (BG.parts[i].kind === 'dust') drawDust(BG.parts[i], dt, t, W, H);
    } else if (theme === 'ja') {
      for (i = 0; i < BG.parts.length; i++) if (BG.parts[i].kind === 'dust') drawDust(BG.parts[i], dt, t, W, H);
      for (i = 0; i < BG.parts.length; i++) if (BG.parts[i].kind === 'petal') drawPetal(BG.parts[i], dt, t, W, H);
    } else {
      for (i = 0; i < BG.parts.length; i++) if (BG.parts[i].kind === 'mandala') drawMandala(t, W, H);
      for (i = 0; i < BG.parts.length; i++) if (BG.parts[i].kind === 'bokeh') drawBokeh(BG.parts[i], dt, t, W, H);
    }
  }

  function bgFrame(ts) {
    if (!BG.running) return;
    BG.raf = requestAnimationFrame(bgFrame);
    if (document.documentElement.classList.contains('intro-open')) { BG.last = 0; return; }
    var dt = BG.last ? Math.min(0.05, (ts - BG.last) / 1000) : 0.016;
    BG.last = ts;
    BG.t += dt;
    BG.frames++;
    renderBg(dt);
    if (BG.cv) BG.cv.setAttribute('data-frames', String(BG.frames));
  }

  function startBg() {
    if (!BG.cv || !BG.ctx) return;
    if (BG.running) return;
    if (reduceMQ()) return;
    BG.running = true;
    BG.last = 0;
    BG.raf = requestAnimationFrame(bgFrame);
    if (BG.cv) BG.cv.setAttribute('data-running', '1');
  }
  function stopBg() {
    BG.running = false;
    if (BG.raf) { try { cancelAnimationFrame(BG.raf); } catch (e) {} BG.raf = 0; }
    if (BG.cv) BG.cv.setAttribute('data-running', '0');
  }

  function setTheme(lang) {
    if (LANGS.indexOf(lang) < 0) lang = currentLang();
    st.lang = lang;
    st.reduce = reduceMQ();
    BG.theme = lang;
    BG.parts = buildParts(lang);
    if (BG.cv) {
      BG.cv.setAttribute('data-theme', lang);
      BG.cv.setAttribute('data-parts', String(BG.parts.length));
    }
    openingText();
    if (st.entered && !st.pendingReveal) bindReveals();
    if (BG.cv && BG.ctx && !st.reduce) startBg(); else stopBg();
  }

  function onResize() {
    sizeBg();
    /* 리사이즈 후에도 같은 테마 파티클 유지 */
    if (BG.cv && BG.ctx && !reduceMQ()) { renderBg(0); }
  }

  function initBg() {
    BG.cv = document.getElementById('v16Bg');
    if (!BG.cv || !BG.cv.getContext) return;
    BG.ctx = BG.cv.getContext('2d');
    sizeBg();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopBg();
      else if (!reduceMQ()) startBg();
    });
    window.addEventListener('resize', function () {
      if (BG.resizeTimer) clearTimeout(BG.resizeTimer);
      BG.resizeTimer = setTimeout(onResize, 140);
    }, { passive: true });
  }

  /* ============================================================
     ④ 터치 파동 (오행 5색 순환 + 금빛)
     ============================================================ */
  var RIP_COLORS = ['var(--e-mok)', 'var(--e-hwa)', 'var(--e-to)', 'var(--e-geum)', 'var(--e-su)'];

  function initRipple() {
    var layer = document.getElementById('v16RippleLayer');
    if (!layer) return;
    var idx = 0;
    document.addEventListener('pointerdown', function (e) {
      if (reduceMQ()) return;
      if (st.opening) return;
      if (e.button !== undefined && e.button !== 0) return;
      var x = e.clientX, y = e.clientY;
      if (typeof x !== 'number' || typeof y !== 'number') return;
      if (x === 0 && y === 0) return;
      var sp = document.createElement('span');
      sp.className = 'v16-ripple';
      sp.style.left = x + 'px';
      sp.style.top = y + 'px';
      sp.style.setProperty('--rip', RIP_COLORS[idx % RIP_COLORS.length]);
      sp.setAttribute('data-rip-color', String(idx % RIP_COLORS.length));
      idx++;
      layer.appendChild(sp);
      st.rippleCount++;
      var kill = function () { if (sp.parentNode) sp.parentNode.removeChild(sp); };
      sp.addEventListener('animationend', kill);
      setTimeout(kill, 1100);
    }, { capture: true, passive: true });
  }

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    st.reduce = reduceMQ();
    st.lang = currentLang();
    try { document.documentElement.classList.add('v16-js'); } catch (e) {}
    initBg();
    initRipple();
    buildRing();
    openingText();
    setTheme(st.lang);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.UnmyeongV16 = {
    init: init,
    playOpening: playOpening,
    isOpening: isOpening,
    skipOpening: function () { finishOpening('user'); },
    onResultShown: onResultShown,
    startReveal: startReveal,
    onRender: onRender,
    onCompatRender: onCompatRender,
    resetSession: resetSession,
    bindReveals: bindReveals,
    setTheme: setTheme,
    isReduce: reduceMQ,
    openingUi: ui,
    bgInfo: function () {
      var kinds = {};
      for (var i = 0; i < BG.parts.length; i++) kinds[BG.parts[i].kind] = (kinds[BG.parts[i].kind] || 0) + 1;
      return { theme: BG.theme, running: BG.running, frames: BG.frames, dpr: BG.dpr, w: BG.w, h: BG.h, parts: BG.parts.length, kinds: kinds, reduce: reduceMQ() };
    },
    __state: st,
    __bg: BG
  };
})();
