/* ============================================================
   운명(運命) v20.5 — 화려한 결과 등장 연출
   ① 오행 5기운 원형 파동 + 금빛 회전 링(천간12지 틱 · 오행 5글자) + 황금 섬광
   ② 한지 두루마리 붓결 펼쳐짐은 v18 이 담당 (이 연출과 같은 순간에 시작)
   ③ 아래 상세 섹션(원국 8글자·오행 카드·11대 총운·매운맛·10년 대운…)은
      화면에 들어올 때 순차 스태거 페이드+상승 (IntersectionObserver — 보이는 것만 애니메이션)
   ④ 은은한 금박 가루 파티클 (경량 Canvas 1장 · 42개 · 약 1.7초)
   · prefers-reduced-motion: reduce → 애니메이션 0 (JS·CSS 모두 무동작)
   · 모바일 390px 60fps — transform / opacity / clip-path 만 사용, DPR ≤ 2
   ============================================================ */
(function () {
  'use strict';

  var RING_GLYPHS = [['木', '#5EE6A8'], ['火', '#FF6B5E'], ['土', '#F0B44A'], ['金', '#F2E7C8'], ['水', '#6FB6FF']];
  var DUST_COLORS = ['#FFE9B0', '#F6C84C', '#FFD77A', '#FFF6DC', '#E9B95C'];
  /* 스크롤 진입 스태거 대상 — 상세 풀이 카드 전부 (탭 전환 시에도 같은 연출) */
  var REVEAL_SEL = [
    '#chartCard', '#balanceCard', '#v18RadarCard', '#v18DeckCard', '#v18PosterCard',
    '#precBar', '#myeongriCard', '#roastBlock', '#traitCard', '#g60Card', '#sinsalCard',
    '#elemDeepCard', '#energyCard', '#tenGodCard', '#careerLeakCard', '.advice-grid > .read-card',
    '#fortunesWrap', '#y27ReportCard', '#year2027Visual', '#dayunDeepCard', '#dayunCard',
    '#daeunGraphCard', '#year2027Card', '#todayCard', '#todayV15Card', '#luckyCalCard', '#compatResultCard'
  ].join(', ');

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function reduceMQ() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  }

  var st = {
    playing: false, phase: 'idle', plays: 0, skipped: 0, lastAt: 0,
    raf: 0, last: 0, dust: null, endT: 0, t1: 0, t2: 0, t3: 0, tSetup: 0,
    revealed: 0, lastDelays: [], io: null, ioCount: 0, ioBatches: 0,
    ioSeen: {}, ioTimers: [], reduce: false
  };

  /* ---------- 금빛 회전 링 (SVG · 외부 이미지 0 · filter 미사용으로 경량) ---------- */
  function ringSvg() {
    var s = '<svg class="v205-orbit-svg" viewBox="0 0 240 240" aria-hidden="true" focusable="false">';
    s += '<defs><linearGradient id="v205GoldGrad" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#FFF1C4"/><stop offset=".48" stop-color="#F6C84C"/><stop offset="1" stop-color="#D99A22"/>' +
      '</linearGradient></defs>';
    s += '<circle cx="120" cy="120" r="99" fill="none" stroke="#FFE9B0" stroke-width="11" opacity=".13"/>';
    s += '<circle cx="120" cy="120" r="113" fill="none" stroke="url(#v205GoldGrad)" stroke-width="1.8" stroke-dasharray="2.6 6.2" opacity=".92"/>';
    s += '<circle cx="120" cy="120" r="99" fill="none" stroke="url(#v205GoldGrad)" stroke-width="3.4" opacity="1"/>';
    s += '<circle cx="120" cy="120" r="92" fill="none" stroke="#FFE9B0" stroke-width="1" opacity=".6"/>';
    for (var t = 0; t < 24; t++) {
      var a = (t * 15 - 90) * Math.PI / 180;
      var r1 = t % 2 === 0 ? 103 : 106, r2 = 112;
      s += '<line x1="' + (120 + Math.cos(a) * r1).toFixed(1) + '" y1="' + (120 + Math.sin(a) * r1).toFixed(1) +
        '" x2="' + (120 + Math.cos(a) * r2).toFixed(1) + '" y2="' + (120 + Math.sin(a) * r2).toFixed(1) +
        '" stroke="#F6C84C" stroke-width="' + (t % 2 === 0 ? 2.2 : 1.4) + '" opacity="' + (t % 2 === 0 ? .95 : .6) + '"/>';
    }
    for (var i = 0; i < RING_GLYPHS.length; i++) {
      var ga = (i * 72 - 90) * Math.PI / 180;
      var gx = 120 + Math.cos(ga) * 78, gy = 120 + Math.sin(ga) * 78;
      s += '<text x="' + gx.toFixed(1) + '" y="' + (gy + 7).toFixed(1) + '" text-anchor="middle" font-size="22" font-weight="900" ' +
        'font-family="Noto Serif KR, Noto Serif CJK KR, Noto Serif JP, serif" fill="' + RING_GLYPHS[i][1] + '" ' +
        'stroke="#fff8e6" stroke-width=".6" stroke-opacity=".5">' + RING_GLYPHS[i][0] + '</text>';
    }
    s += '</svg>';
    return s;
  }

  function buildRings() {
    var old = document.getElementById('v205Rings');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var el = document.createElement('div');
    el.id = 'v205Rings';
    el.className = 'v205-rings';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="v205-flash"></div>' +
      '<div class="v205-glow"></div>' +
      '<span class="v205-ring v205-ring-wood"></span>' +
      '<span class="v205-ring v205-ring-fire"></span>' +
      '<span class="v205-ring v205-ring-earth"></span>' +
      '<span class="v205-ring v205-ring-metal"></span>' +
      '<span class="v205-ring v205-ring-water"></span>' +
      '<div class="v205-orbit">' + ringSvg() + '</div>' +
      '<div class="v205-orbit v205-orbit-b"><svg class="v205-orbit-svg" viewBox="0 0 240 240" aria-hidden="true" focusable="false">' +
        '<circle cx="120" cy="120" r="56" fill="none" stroke="#FFE9B0" stroke-width="2" stroke-dasharray="9 7" opacity=".9"/>' +
        '<circle cx="120" cy="120" r="44" fill="none" stroke="url(#v205GoldGrad)" stroke-width="1.4" opacity=".75"/>' +
      '</svg></div>' +
      '<div class="v205-core"><span>命</span></div>';
    document.body.appendChild(el);
    return el;
  }

  /* ---------- 금박 가루 파티클 (링 주변 한정 캔버스 — 전체 화면 clear 안 함) ---------- */
  function spawnDust(cx, cy) {
    var old = document.getElementById('v205Dust');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var w = Math.min(window.innerWidth, 440), h = Math.min(window.innerHeight, 560);
    var left = Math.max(0, Math.round(cx - w / 2)), top = Math.max(0, Math.round(cy - h / 2));
    var cw = Math.min(Math.round(w), Math.round(window.innerWidth - left)), ch = Math.min(Math.round(h), Math.round(window.innerHeight - top));
    var cv = document.createElement('canvas');
    cv.id = 'v205Dust';
    cv.className = 'v205-dust';
    cv.setAttribute('aria-hidden', 'true');
    cv.style.left = left + 'px'; cv.style.top = top + 'px'; cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    document.body.appendChild(cv);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(cw * dpr));
    cv.height = Math.max(1, Math.round(ch * dpr));
    var ctx = null;
    try { ctx = cv.getContext('2d'); } catch (e) {}
    if (!ctx) { if (cv.parentNode) cv.parentNode.removeChild(cv); return null; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var parts = [];
    var N = 42;
    var ox = cx - left, oy = cy - top;
    for (var i = 0; i < N; i++) {
      var ang = Math.random() * Math.PI * 2;
      var rad = 22 + Math.random() * 66;
      var spd = 24 + Math.random() * 88;
      var life = 700 + Math.random() * 950;
      parts.push({
        x: ox + Math.cos(ang) * rad, y: oy + Math.sin(ang) * rad * 0.72,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd * 0.72 - 16 - Math.random() * 26,
        r: 1.1 + Math.random() * 2.1, life: life, max: life,
        a: 0.52 + Math.random() * 0.48, c: DUST_COLORS[i % DUST_COLORS.length], tw: Math.random() * 6.283
      });
    }
    st.dust = { cv: cv, ctx: ctx, parts: parts, w: cw, h: ch };
    return st.dust;
  }

  function dustFrame(now) {
    var d = st.dust;
    if (!d) return;
    if (!st.last) st.last = now;
    var dt = Math.min(40, Math.max(0, now - st.last));
    st.last = now;
    var ctx = d.ctx;
    ctx.clearRect(0, 0, d.w, d.h);
    var alive = 0;
    for (var i = 0; i < d.parts.length; i++) {
      var p = d.parts[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) continue;
      alive++;
      p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000;
      p.vy += 22 * dt / 1000; p.vx *= 0.994;
      var t = p.life / p.max;
      var al = Math.min(1, t * 1.8) * p.a * (0.78 + 0.22 * Math.sin(now / 90 + p.tw));
      ctx.globalAlpha = Math.max(0, al);
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (alive > 0 && st.playing) {
      st.raf = requestAnimationFrame(dustFrame);
    } else {
      st.raf = 0;
      try { ctx.clearRect(0, 0, d.w, d.h); } catch (e) {}
      if (d.cv && d.cv.parentNode) d.cv.parentNode.removeChild(d.cv);
      st.dust = null;
    }
  }

  /* ---------- 스크롤 진입 스태거 리빌 (보이는 카드만 · 탭 전환 포함) ---------- */
  function byDom(a, b) {
    if (a === b) return 0;
    var pos = a.compareDocumentPosition(b);
    return (pos & 4) ? -1 : ((pos & 2) ? 1 : 0);
  }
  function playCardReveal(el) {
    if (!el || el.getAttribute('data-v205-played') === '1') return;
    el.setAttribute('data-v205-played', '1');
    st.ioSeen[el.id || el.className] = true;
    st.revealed++;
    el.classList.remove('v205-in');
    void el.offsetWidth;
    el.classList.add('v205-in');
    /* 원국 8글자 — 카드가 처음 보일 때 v16 필러 스태거를 다시 켠다 */
    if (el.id === 'chartCard') {
      el.classList.remove('v16-enter'); void el.offsetWidth; el.classList.add('v16-enter');
      st.ioTimers.push(setTimeout(function () { if (el.isConnected) el.classList.remove('v16-enter'); }, 2200));
    }
    st.ioTimers.push(setTimeout(function () { if (el.isConnected) el.classList.remove('v205-in'); }, 1500));
  }
  function disconnectScrollReveal() {
    if (st.io) { try { st.io.disconnect(); } catch (e) {} st.io = null; }
    st.ioTargets = null;
    for (var i = 0; i < st.ioTimers.length; i++) clearTimeout(st.ioTimers[i]);
    st.ioTimers = [];
  }
  function setupScrollReveal() {
    disconnectScrollReveal();
    var vr = document.getElementById('viewResult');
    if (!vr || reduceMQ() || !('IntersectionObserver' in window)) return;
    var targets = $$(REVEAL_SEL, vr).filter(function (el) { return !el.closest('.pro-blind'); });
    if (!targets.length) return;
    st.ioBatches = 0;
    st.io = new IntersectionObserver(function (ents) {
      var batch = [];
      for (var i = 0; i < ents.length; i++) if (ents[i].isIntersecting) batch.push(ents[i].target);
      if (!batch.length) return;
      batch.sort(byDom);
      st.ioBatches++;
      batch.forEach(function (el, idx) {
        try { st.io.unobserve(el); } catch (e) {}
        var d = idx * 70;
        st.lastDelays.push((el.id || el.className.split(' ')[0]) + ':' + d);
        (function (target, delay) {
          st.ioTimers.push(setTimeout(function () { playCardReveal(target); }, delay));
        })(el, d);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    st.ioTargets = targets;
    targets.forEach(function (el) { st.io.observe(el); });
  }

  /* 해금·재잠금·언어 전환 등으로 DOM 이 바뀌거나 블라인드가 걷힌 뒤 다시 관찰 (pro.apply/refreshWood 에서 호출) */
  function rearm() {
    var vr = document.getElementById('viewResult');
    if (!vr || vr.hidden) return;
    if (reduceMQ()) return;
    if (st.playing) return; /* 연출 중이면 tSetup 타이머가 현재 DOM 으로 다시 건다 */
    var targets = $$(REVEAL_SEL, vr).filter(function (el) { return !el.closest('.pro-blind'); });
    if (!targets.length) return;
    if (st.io && st.ioTargets && st.ioTargets.length === targets.length && st.ioTargets[0] === targets[0] && st.ioTargets[st.ioTargets.length - 1] === targets[targets.length - 1]) return;
    /* 해금·재잠금·재렌더 — 새로 나타난 카드가 다시 한 번 스태거로 떠오르도록 관찰 기록 초기화 */
    $$('[data-v205-played]', vr).forEach(function (el) { el.removeAttribute('data-v205-played'); el.classList.remove('v205-in'); });
    setupScrollReveal();
  }

  /* ---------- 정리 ---------- */
  function finish() {
    if (st.endT) { clearTimeout(st.endT); st.endT = 0; }
    if (st.t1) { clearTimeout(st.t1); st.t1 = 0; }
    if (st.t2) { clearTimeout(st.t2); st.t2 = 0; }
    if (st.t3) { clearTimeout(st.t3); st.t3 = 0; }
    if (st.tSetup) { clearTimeout(st.tSetup); st.tSetup = 0; }
    if (st.raf) { try { cancelAnimationFrame(st.raf); } catch (e) {} st.raf = 0; }
    st.playing = false;
    st.last = 0;
    if (st.dust && st.dust.cv && st.dust.cv.parentNode) st.dust.cv.parentNode.removeChild(st.dust.cv);
    st.dust = null;
    var dust = document.getElementById('v205Dust');
    if (dust && dust.parentNode) dust.parentNode.removeChild(dust);
    var rings = document.getElementById('v205Rings');
    if (rings && rings.parentNode) rings.parentNode.removeChild(rings);
    var vr = document.getElementById('viewResult');
    if (vr) vr.classList.remove('v205-enter');
    st.phase = 'done';
  }

  /* ---------- 결과 등장 시작 (v16.startReveal 에서 호출) ---------- */
  function onReveal() {
    st.reduce = reduceMQ();
    st.lastAt = Date.now();
    st.plays++;
    st.revealed = 0;
    st.lastDelays = [];
    st.ioSeen = {};
    if (st.reduce) {
      finish();
      disconnectScrollReveal();
      st.phase = 'reduced';
      return;
    }
    if (st.playing) finish();
    var vr = document.getElementById('viewResult');
    if (!vr || vr.hidden) return;

    /* 이전 스크롤 리빌 흔적 초기화 (재계산·언어 전환 후) */
    $$('[data-v205-played]', vr).forEach(function (el) { el.removeAttribute('data-v205-played'); el.classList.remove('v205-in'); });

    buildRings();
    vr.classList.remove('v205-enter');
    void vr.offsetWidth;
    vr.classList.add('v205-enter');

    st.playing = true;
    st.phase = 'rings';

    var cx = window.innerWidth / 2;
    var cy = window.innerHeight * 0.36;
    spawnDust(cx, cy);
    st.last = 0;
    st.raf = requestAnimationFrame(dustFrame);

    /* 한지 두루마리 펼침(v18 ≈1.5초)이 끝난 뒤 스크롤 리빌 관찰 시작 — 접힌 레이아웃에서 잘못 발동하지 않게 */
    disconnectScrollReveal();
    st.tSetup = setTimeout(function () { st.tSetup = 0; setupScrollReveal(); }, 1400);

    st.t1 = setTimeout(function () { if (st.playing) st.phase = 'scroll'; }, 760);
    st.t2 = setTimeout(function () { if (st.playing) st.phase = 'stagger'; }, 1320);
    st.t3 = setTimeout(function () { if (st.playing) st.phase = 'dust'; }, 1850);
    st.endT = setTimeout(function () { st.endT = 0; if (st.playing) finish(); }, 2800);
  }

  function skip() {
    if (!st.playing && !document.getElementById('v205Rings')) return false;
    st.skipped++;
    finish();
    return true;
  }

  function onLeave() {
    finish();
    disconnectScrollReveal();
    $$('[data-v205-played]').forEach(function (el) { el.removeAttribute('data-v205-played'); el.classList.remove('v205-in'); });
    st.phase = 'idle';
  }

  function state() {
    var vr = document.getElementById('viewResult');
    return {
      playing: st.playing, phase: st.phase, reduce: reduceMQ(),
      rings: !!document.getElementById('v205Rings'),
      dust: !!document.getElementById('v205Dust'),
      orbit: !!document.querySelector('#v205Rings .v205-orbit-svg'),
      enter: !!(vr && vr.classList.contains('v205-enter')),
      plays: st.plays, skipped: st.skipped, lastAt: st.lastAt,
      revealed: st.revealed, ioBatches: st.ioBatches, ioWatching: st.io ? 1 : 0,
      delays: st.lastDelays.slice(0, 8)
    };
  }

  window.UnmyeongV205 = {
    onReveal: onReveal,
    onLeave: onLeave,
    skip: skip,
    rearm: rearm,
    replay: function () { onReveal(); },
    state: state,
    isReduce: reduceMQ
  };
})();
