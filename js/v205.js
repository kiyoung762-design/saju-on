/* ============================================================
   운명(運命) v20.5.3 — 조선 천문도 · 금박 패철(風水羅經) 아우라
   ① 첫 화면(표지 · 입력 화면): 표지(#introCover) 배경(신당 이미지 · 어두운 비네팅) '위',
      표지 타이틀·입력 카드·CTA 버튼 '뒤'(z-index 0 · pointer-events none)에서 같은 천문도가
      바깥 21s 순회전 · 안쪽 29s 역회전으로 천천히 돌아간다.
      → 표지가 걷히면 같은 자리·같은 회전 위상의 입력 화면 아우라(#v205InputAura)가 뒤에서 이어받는다(끊김 없는 교차).
   ② 결과 등장: 헤더/두루마리 카드 '뒤' 배경에서 극세 금박 헤어라인의
      천문도(동심원 · 24절기 눈금 · 12지지 · 별자리 · 木火土金水)가 아주 느리게 살아 숨쉬며 떠오른다.
      → z-index 0 (본문 .app z-index 1 아래) · pointer-events none · 두루마리 5줄/헤더/원국 글자 위를 절대 덮지 않는다.
   ③ 회전: 바깥 링 21s 순회전 · 안쪽 링 29s 역회전 (천천히 · 묵직하게 · linear infinite)
   ④ 중심: 전통 붉은 命 전각 코어 (과한 네온 발광 0 · 은은한 황금 후광만)
   ④ 미세 금박 티끌 22개 (저투명도 · 아주 느리게 떠오름 · 약 2.6초)
   ⑤ 아래 상세 섹션(원국 8글자·오행 카드·11대 총운·매운맛·10년 대운…)은
      화면에 들어올 때 순차 스태거 페이드+상승 (IntersectionObserver — 보이는 것만 애니메이션)
   · prefers-reduced-motion: reduce → 애니메이션 0 (JS·CSS 모두 무동작)
   · 모바일 390px — transform / opacity 만 사용, filter 미사용, DPR ≤ 2
   ============================================================ */
(function () {
  'use strict';

  var BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var ELEMENTS = [
    ['木', '#b9d9a6'], ['火', '#e6a48e'], ['土', '#e2c07f'], ['金', '#f3e5c4'], ['水', '#a7c5e0']
  ];
  var DUST_COLORS = ['#f3d98f', '#d9b66a', '#fff3d0', '#e8c87e'];
  var DUST_N = 22;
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
  function r1(n) { return Math.round(n * 10) / 10; }

  var st = {
    playing: false, phase: 'idle', plays: 0, skipped: 0, lastAt: 0,
    raf: 0, last: 0, dust: null, endT: 0, tSetup: 0,
    revealed: 0, lastDelays: [], io: null, ioCount: 0, ioBatches: 0,
    ioSeen: {}, ioTimers: [], reduce: false, coverMO: null
  };

  /* ---------- 조선 천문도 · 금박 패철 SVG (외부 이미지 0 · filter 0) ---------- */
  function starPath(pts) {
    var d = '';
    for (var i = 0; i < pts.length; i++) d += (i ? 'L' : 'M') + r1(pts[i][0]) + ' ' + r1(pts[i][1]);
    return d;
  }
  function constellation(pts, rotDeg, radius) {
    var s = '<g transform="rotate(' + rotDeg + ' 200 200) translate(200 ' + (200 - radius) + ')" opacity=".5">';
    s += '<path d="' + starPath(pts) + '" fill="none" stroke="#e3c47e" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/>';
    for (var i = 0; i < pts.length; i++) s += '<circle cx="' + r1(pts[i][0]) + '" cy="' + r1(pts[i][1]) + '" r="1.5" fill="#f7e3ad"/>';
    s += '</g>';
    return s;
  }
  function outerChartSvg() {
    var s = '<svg class="v205-svg" viewBox="0 0 400 400" aria-hidden="true" focusable="false">';
    /* 극세 금박 동심원 */
    s += '<circle cx="200" cy="200" r="194" fill="none" stroke="#d9b66a" stroke-width=".8" opacity=".58"/>';
    s += '<circle cx="200" cy="200" r="188.5" fill="none" stroke="#f3d98f" stroke-width=".5" stroke-dasharray="0.9 3.3" opacity=".44"/>';
    /* 24절기 눈금 (12지지 = 긴 눈금 · 24절기 = 짧은 눈금) */
    for (var k = 0; k < 24; k++) {
      var a = (k * 15 - 90) * Math.PI / 180, maj = (k % 2 === 0);
      var r1v = maj ? 175 : 181, r2v = 187;
      s += '<line x1="' + r1(200 + Math.cos(a) * r1v) + '" y1="' + r1(200 + Math.sin(a) * r1v) +
        '" x2="' + r1(200 + Math.cos(a) * r2v) + '" y2="' + r1(200 + Math.sin(a) * r2v) +
        '" stroke="#e8c87e" stroke-width="' + (maj ? 1.05 : 0.6) + '" opacity="' + (maj ? .66 : .38) + '"/>';
    }
    /* 12지지 — 아주 작은 명조체 */
    for (var b = 0; b < 12; b++) {
      s += '<g transform="rotate(' + (b * 30) + ' 200 200)"><text x="200" y="36" text-anchor="middle" ' +
        'font-family="Noto Serif KR, Noto Serif CJK KR, Noto Serif JP, Georgia, serif" font-size="10.5" font-weight="600" ' +
        'fill="#d9b66a" opacity=".58">' + BRANCHES[b] + '</text></g>';
    }
    s += '<circle cx="200" cy="200" r="149" fill="none" stroke="#d9b66a" stroke-width=".6" opacity=".34"/>';
    /* 별자리 선 — 북두칠성 + 작은 삼각 별자리 */
    s += constellation([[-38, -6], [-22, 4], [-5, 0], [9, 8], [24, 5], [34, 16], [19, 21], [-38, -6]], 24, 120);
    s += constellation([[-16, 4], [-4, -6], [6, 4], [-16, 4]], 140, 122);
    s += constellation([[-12, -2], [0, 3], [10, -4]], 262, 121);
    /* 산재한 미세 별 */
    var stars = [[52, -128], [-70, -118], [96, -84], [-108, -40], [120, 34], [-118, 72], [40, 126], [-40, 130]];
    for (var j = 0; j < stars.length; j++) {
      var ang = j * 47 + 18;
      s += '<g transform="rotate(' + ang + ' 200 200)"><circle cx="200" cy="' + (200 - 118) + '" r=".9" fill="#f3d98f" opacity=".5"/></g>';
    }
    /* 오행 木火土金水 — 은은한 세리프 명조 */
    for (var i = 0; i < ELEMENTS.length; i++) {
      s += '<g transform="rotate(' + (i * 72 - 90) + ' 200 200)"><text x="200" y="86" text-anchor="middle" ' +
        'font-family="Noto Serif KR, Noto Serif CJK KR, Noto Serif JP, Georgia, serif" font-size="20" font-weight="700" ' +
        'fill="' + ELEMENTS[i][1] + '" opacity=".86">' + ELEMENTS[i][0] + '</text></g>';
    }
    s += '<circle cx="200" cy="200" r="92" fill="none" stroke="#d9b66a" stroke-width=".7" opacity=".46"/>';
    s += '<circle cx="200" cy="200" r="86" fill="none" stroke="#f3d98f" stroke-width=".5" stroke-dasharray="1 4" opacity=".34"/>';
    /* 28수 미세 눈금 */
    for (var m = 0; m < 28; m++) {
      var am = (m * 360 / 28 - 90) * Math.PI / 180;
      s += '<line x1="' + r1(200 + Math.cos(am) * 86) + '" y1="' + r1(200 + Math.sin(am) * 86) +
        '" x2="' + r1(200 + Math.cos(am) * 90.5) + '" y2="' + r1(200 + Math.sin(am) * 90.5) +
        '" stroke="#e8c87e" stroke-width=".7" opacity=".42"/>';
    }
    s += '</svg>';
    return s;
  }
  function innerChartSvg() {
    var s = '<svg class="v205-svg" viewBox="0 0 400 400" aria-hidden="true" focusable="false">';
    s += '<circle cx="200" cy="200" r="84" fill="none" stroke="#d9b66a" stroke-width=".7" opacity=".48"/>';
    s += '<circle cx="200" cy="200" r="76" fill="none" stroke="#f3d98f" stroke-width=".5" stroke-dasharray="1.1 3.6" opacity=".4"/>';
    for (var k = 0; k < 8; k++) {
      var a = (k * 45 - 90) * Math.PI / 180;
      s += '<line x1="' + r1(200 + Math.cos(a) * 76) + '" y1="' + r1(200 + Math.sin(a) * 76) +
        '" x2="' + r1(200 + Math.cos(a) * 84) + '" y2="' + r1(200 + Math.sin(a) * 84) +
        '" stroke="#e8c87e" stroke-width=".8" opacity=".5"/>';
    }
    s += constellation([[-14, 2], [-2, -7], [9, 1], [-14, 2]], 40, 58);
    s += '<circle cx="200" cy="200" r="46" fill="none" stroke="#d9b66a" stroke-width=".55" opacity=".34"/>';
    s += '<circle cx="200" cy="200" r="30" fill="none" stroke="#f3d98f" stroke-width=".5" opacity=".3"/>';
    s += '</svg>';
    return s;
  }

  function buildAura() {
    var old = document.getElementById('v205Rings');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var el = document.createElement('div');
    el.id = 'v205Rings';
    el.className = 'v205-rings';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<div class="v205-glow"></div>' +
      '<div class="v205-flash"></div>' +
      '<div class="v205-rot v205-rot-a">' + outerChartSvg() + '</div>' +
      '<div class="v205-rot v205-rot-b">' + innerChartSvg() + '</div>' +
      '<div class="v205-core"><span>命</span></div>';
    document.body.appendChild(el);
    return el;
  }

  /* ---------- v20.5.3 첫 화면(표지 · 입력) 천문도 아우라 — 결과 화면과 같은 SVG 재사용 ---------- */
  function coverAuraInner() {
    return '<div class="v205-glow"></div>' +
      '<div class="v205-rot v205-rot-a">' + outerChartSvg() + '</div>' +
      '<div class="v205-rot v205-rot-b">' + innerChartSvg() + '</div>' +
      '<div class="v205-core"><span>命</span></div>';
  }
  /* 표지(#introCover) 안 — 배경·비네팅 위, 타이틀·버튼(.intro-cover-inner z1) 뒤 */
  function buildCoverAura() {
    var cover = document.getElementById('introCover');
    if (!cover || cover.hidden || reduceMQ()) return null;
    var old = document.getElementById('v205CoverAura');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var el = document.createElement('div');
    el.id = 'v205CoverAura';
    el.className = 'v205-cover-aura';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = coverAuraInner();
    var inner = cover.querySelector('.intro-cover-inner');
    if (inner && inner.parentNode === cover) cover.insertBefore(el, inner);
    else cover.appendChild(el);
    return el;
  }
  /* 입력 화면 — body(z-index 0)에서 .app(z-index 1) 뒤. 표지와 같은 자리·크기·회전 위상으로 대기 */
  function buildInputAura() {
    if (reduceMQ()) return null;
    var vr = document.getElementById('viewResult');
    var vi = document.getElementById('viewInput');
    if (!vi || vi.hidden) return null;
    if (vr && !vr.hidden) return null;
    var old = document.getElementById('v205InputAura');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var el = document.createElement('div');
    el.id = 'v205InputAura';
    el.className = 'v205-rings v205-rings-input';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = coverAuraInner();
    document.body.appendChild(el);
    return el;
  }
  function removeInputAura() {
    var a = document.getElementById('v205InputAura');
    if (a && a.parentNode) a.parentNode.removeChild(a);
  }
  function initCoverAura() {
    var cover = document.getElementById('introCover');
    if (!cover) return;
    if (reduceMQ()) return;
    /* 표지 아우라와 입력 아우라를 같은 프레임에 세운다 → 같은 회전 위상 · 같은 자리에서 교차 페이드 */
    buildCoverAura();
    buildInputAura();
    if (window.MutationObserver && !st.coverMO) {
      st.coverMO = new MutationObserver(function () {
        if (cover.hidden) {
          var ca = document.getElementById('v205CoverAura');
          if (ca && ca.parentNode) ca.parentNode.removeChild(ca);
        }
      });
      st.coverMO.observe(cover, { attributes: true, attributeFilter: ['hidden', 'class'] });
    }
  }

  /* ---------- 미세 금박 티끌 (22개 · 저투명도 · 아주 느리게 떠오름) ---------- */
  function spawnDust(cx, cy) {
    var old = document.getElementById('v205Dust');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var cw = Math.round(window.innerWidth), ch = Math.min(Math.round(window.innerHeight), 560);
    var cv = document.createElement('canvas');
    cv.id = 'v205Dust';
    cv.className = 'v205-dust';
    cv.setAttribute('aria-hidden', 'true');
    cv.style.left = '0px'; cv.style.top = '0px'; cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    document.body.appendChild(cv);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(cw * dpr));
    cv.height = Math.max(1, Math.round(ch * dpr));
    var ctx = null;
    try { ctx = cv.getContext('2d'); } catch (e) {}
    if (!ctx) { if (cv.parentNode) cv.parentNode.removeChild(cv); return null; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var parts = [];
    for (var i = 0; i < DUST_N; i++) {
      var ang = Math.random() * Math.PI * 2;
      var rad = 26 + Math.random() * 168;
      var life = 1700 + Math.random() * 1100;
      parts.push({
        x: cx + Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad * 0.66,
        vx: (Math.random() - 0.5) * 5, vy: -(4 + Math.random() * 11),
        r: 0.6 + Math.random() * 0.9, life: life, max: life,
        a: 0.13 + Math.random() * 0.23, c: DUST_COLORS[i % DUST_COLORS.length], tw: Math.random() * 6.283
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
      p.vy -= 1.2 * dt / 1000;
      var t = p.life / p.max;
      var al = Math.min(1, t * 2.2) * p.a * (0.72 + 0.28 * Math.sin(now / 420 + p.tw));
      ctx.globalAlpha = Math.max(0, al);
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (alive > 0 && st.dust === d) {
      st.raf = requestAnimationFrame(dustFrame);
    } else {
      st.raf = 0;
      try { ctx.clearRect(0, 0, d.w, d.h); } catch (e) {}
      if (d.cv && d.cv.parentNode) d.cv.parentNode.removeChild(d.cv);
      if (st.dust === d) st.dust = null;
    }
  }
  function removeDust() {
    if (st.raf) { try { cancelAnimationFrame(st.raf); } catch (e) {} st.raf = 0; }
    if (st.dust && st.dust.cv && st.dust.cv.parentNode) st.dust.cv.parentNode.removeChild(st.dust.cv);
    st.dust = null;
    var dust = document.getElementById('v205Dust');
    if (dust && dust.parentNode) dust.parentNode.removeChild(dust);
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
    if (st.playing) return;
    var targets = $$(REVEAL_SEL, vr).filter(function (el) { return !el.closest('.pro-blind'); });
    if (!targets.length) return;
    if (st.io && st.ioTargets && st.ioTargets.length === targets.length && st.ioTargets[0] === targets[0] && st.ioTargets[st.ioTargets.length - 1] === targets[targets.length - 1]) return;
    $$('[data-v205-played]', vr).forEach(function (el) { el.removeAttribute('data-v205-played'); el.classList.remove('v205-in'); });
    setupScrollReveal();
  }

  /* ---------- 정리 ---------- */
  function clearTimers() {
    if (st.endT) { clearTimeout(st.endT); st.endT = 0; }
    if (st.tSetup) { clearTimeout(st.tSetup); st.tSetup = 0; }
  }
  /* 등장 연출만 정리 — 천문도 아우라는 배경에 남아 천천히 살아 숨쉰다 (스크롤 리빌 관찰 예약은 유지) */
  function settle() {
    if (st.endT) { clearTimeout(st.endT); st.endT = 0; }
    removeDust();
    st.playing = false;
    var vr = document.getElementById('viewResult');
    if (vr) vr.classList.remove('v205-enter');
    if (document.getElementById('v205Rings')) st.phase = 'aura';
    else st.phase = 'done';
  }
  /* 완전 제거 (결과 화면 이탈 · 재등장 준비) */
  function teardown() {
    clearTimers();
    removeDust();
    st.playing = false;
    st.last = 0;
    var rings = document.getElementById('v205Rings');
    if (rings && rings.parentNode) rings.parentNode.removeChild(rings);
    removeInputAura();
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
      teardown();
      disconnectScrollReveal();
      st.phase = 'reduced';
      return;
    }
    var vr = document.getElementById('viewResult');
    if (!vr || vr.hidden) return;

    teardown();
    $$('[data-v205-played]', vr).forEach(function (el) { el.removeAttribute('data-v205-played'); el.classList.remove('v205-in'); });

    buildAura();
    vr.classList.remove('v205-enter');
    void vr.offsetWidth;
    vr.classList.add('v205-enter');

    st.playing = true;
    st.phase = 'entrance';

    var cx = window.innerWidth / 2;
    var cy = window.innerHeight * 0.30;
    spawnDust(cx, cy);
    st.last = 0;
    st.raf = requestAnimationFrame(dustFrame);

    /* 한지 두루마리 펼침(v18 ≈1.5초)이 끝난 뒤 스크롤 리빌 관찰 시작 — 접힌 레이아웃에서 잘못 발동하지 않게 */
    disconnectScrollReveal();
    st.tSetup = setTimeout(function () { st.tSetup = 0; setupScrollReveal(); }, 1300);
    st.endT = setTimeout(function () { st.endT = 0; if (st.playing) settle(); }, 1250);
  }

  function skip() {
    if (!st.playing && !document.getElementById('v205Rings')) return false;
    st.skipped++;
    if (st.playing) settle();
    return true;
  }

  function onLeave() {
    teardown();
    disconnectScrollReveal();
    $$('[data-v205-played]').forEach(function (el) { el.removeAttribute('data-v205-played'); el.classList.remove('v205-in'); });
    st.phase = 'idle';
    /* 결과 → 입력 화면으로 돌아오면 천문도 아우라가 다시 입력 화면 뒤에 자리 잡는다 */
    setTimeout(buildInputAura, 30);
  }

  function spinDurations() {
    function dur(sel) {
      var e = document.querySelector(sel);
      if (!e) return '';
      try { return getComputedStyle(e).animationDuration; } catch (err) { return ''; }
    }
    return { a: dur('#v205Rings .v205-rot-a'), b: dur('#v205Rings .v205-rot-b') };
  }
  function coverSpinDurations() {
    function dur(sel) {
      var e = document.querySelector(sel);
      if (!e) return '';
      try { return getComputedStyle(e).animationDuration; } catch (err) { return ''; }
    }
    return { a: dur('#v205CoverAura .v205-rot-a'), b: dur('#v205CoverAura .v205-rot-b') };
  }

  function state() {
    var vr = document.getElementById('viewResult');
    var rings = document.getElementById('v205Rings');
    return {
      playing: st.playing, phase: st.phase, reduce: reduceMQ(),
      rings: !!rings, aura: !!(rings && rings.querySelector('.v205-rot-a')),
      orbit: document.querySelectorAll('#v205Rings .v205-rot').length,
      core: !!document.querySelector('#v205Rings .v205-core'),
      flash: !!document.querySelector('#v205Rings .v205-flash'),
      spin: spinDurations(),
      dust: !!document.getElementById('v205Dust'),
      dustN: st.dust ? st.dust.parts.length : 0,
      enter: !!(vr && vr.classList.contains('v205-enter')),
      plays: st.plays, skipped: st.skipped, lastAt: st.lastAt,
      revealed: st.revealed, ioBatches: st.ioBatches, ioWatching: st.io ? 1 : 0,
      delays: st.lastDelays.slice(0, 8),
      coverAura: !!document.getElementById('v205CoverAura'),
      coverSpin: coverSpinDurations(),
      inputAura: !!document.getElementById('v205InputAura')
    };
  }

  window.UnmyeongV205 = {
    onReveal: onReveal,
    onLeave: onLeave,
    skip: skip,
    rearm: rearm,
    replay: function () { onReveal(); },
    coverAura: buildCoverAura,
    inputAura: buildInputAura,
    state: state,
    isReduce: reduceMQ
  };

  /* 첫 화면(표지 · 입력) 천문도 아우라 — 스크립트는 body 끝에서 실행되므로 표지는 이미 DOM에 있다 */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCoverAura);
  else initCoverAura();
})();
