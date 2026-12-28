/* ============================================================
   운명(運命) v18 — 시네마틱 연출 4종
   ------------------------------------------------------------
   ① 📜 한지 두루마리 + 황금 붓글씨 펼쳐지기 (#v18ScrollCard · v18.1 성우 음성과 한 장으로 통합)
      · 위→아래로 스르르 펼쳐지는 한지 두루마리(grid-template-rows 0fr→1fr) + 줄별 붓글씨 리빌
      · 카드 상단 슬림 바(#v18VoiceBar): 금빛 원형 마이크/재생/일시정지 아이콘 버튼 1개(글자 0) + ♀/♂ 토글만
      · 바의 data-cur/data-phase 를 MutationObserver 로 지켜보며 지금 읽는 문장에 황금 붓글씨
        (브러시 스윕 + 언더라인 글로우 + 자동 포커스)가 살아난다
      · 한지 문장을 누르면 그 줄이 선택되고(금빛 선택 강조) 마이크 버튼(읽어주기)으로 그 줄부터 낭독.
        재생 중 문장을 누르면 그 줄로 바로 점프.
      · '두루마리 펼치기' 단독 감상 API는 남기되 UI 버튼·상태 문장은 두지 않는다(미니멀).
   ② 🔮 오행 5기운 구슬 & SVG 레이더 (#v18RadarCard · '내 사주' 탭 맨 위)
      · 실제 사주 counts/ratios 로 순수 SVG 정오각 레이더 (0→실측값 애니메이션 + 금빛 꼭짓점)
      · 빛나는 오행 구슬 5개: 색·한자·개수·퍼센트·강/보완 뱃지 + 용신/희신 기반 개운 팁 한 줄
   ③ 🃏 재물·연애·건강 점괘 카드 3장 (#v18DeckCard)
      · 금박 문양(占 · 財/緣/康) 뒷면 → 탭하면 rotateY(180deg) 3D 플립 + 금빛 스파크
      · 2027 정미년 재물운·연애/인연운·건강/컨디션운 실제 계산 점수·키워드·한 줄 공개 + 모두 뒤집기
   ④ 🎴 내 사주 포스터 1080×1920 PNG (#v18PosterCard + #v18PosterModal)
      · 순수 Canvas API (서버 0원): 블랙·와인·로열골드·붉은 낙관 命 / 영화 포스터급
      · 미리보기 모달 + 이미지 저장(PNG) + 공유하기(Web Share files, 미지원 시 저장 안내)
   · 4개국어(KO·EN·JA·HI) 완역 · prefers-reduced-motion 존중 · 외부 요청 0
   ============================================================ */
(function () {
  'use strict';

  var LANGS = ['ko', 'en', 'ja', 'hi'];
  var ELEMS = ['목', '화', '토', '금', '수'];
  var ELEM_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var ELEM_KEY = { 목: 'wood', 화: 'fire', 토: 'earth', 금: 'metal', 수: 'water' };
  var NUM_HANJA = ['一', '二', '三', '四', '五', '六'];

  var THEMES = {
    ko: {
      bg: '#0B0812', glow: 'rgba(245,190,66,.26)', glow2: 'rgba(200,24,48,.16)', card: '#1A0D1A', card2: '#24101F',
      ink: '#F5EDE0', ink2: '#D9C9B4', muted: '#A8967F', accent: '#F6C84C', accent2: '#FFE08A', accentInk: '#F8D466',
      seal: '#EF3340', sealInk: '#FFF3EC',
      elem: { 목: '#5EE6A8', 화: '#FF6B5E', 토: '#F0B44A', 금: '#D5DCEA', 수: '#6FB6FF' },
      elemBg: { 목: 'rgba(94,230,168,.20)', 화: 'rgba(255,107,94,.20)', 토: 'rgba(240,180,74,.20)', 금: 'rgba(213,220,234,.18)', 수: 'rgba(111,182,255,.20)' }
    },
    en: {
      bg: '#05050B', glow: 'rgba(168,85,247,.28)', glow2: 'rgba(60,36,160,.18)', card: '#12102A', card2: '#1A1740',
      ink: '#F5EDE0', ink2: '#CDD1E4', muted: '#989CBC', accent: '#C9A6FF', accent2: '#E2E8F0', accentInk: '#DCC4FF',
      seal: '#A855F7', sealInk: '#140A24',
      elem: { 목: '#6FE6B0', 화: '#FF7F9E', 토: '#F0C060', 금: '#DDE3F0', 수: '#7FB8FF' },
      elemBg: { 목: 'rgba(111,230,176,.20)', 화: 'rgba(255,127,158,.20)', 토: 'rgba(240,192,96,.20)', 금: 'rgba(221,227,240,.18)', 수: 'rgba(127,184,255,.20)' }
    },
    ja: {
      bg: '#070305', glow: 'rgba(255,59,48,.26)', glow2: 'rgba(255,160,90,.12)', card: '#1C0A0E', card2: '#2A0F13',
      ink: '#F5EDE0', ink2: '#E2D0BC', muted: '#A59284', accent: '#FF4A3D', accent2: '#F2E4C6', accentInk: '#FF8A7E',
      seal: '#FF3B30', sealInk: '#1C0503',
      elem: { 목: '#5EE6A8', 화: '#FF6B5E', 토: '#F0B44A', 금: '#E2E4F0', 수: '#6FB6FF' },
      elemBg: { 목: 'rgba(94,230,168,.20)', 화: 'rgba(255,107,94,.20)', 토: 'rgba(240,180,74,.20)', 금: 'rgba(226,228,240,.18)', 수: 'rgba(111,182,255,.20)' }
    },
    hi: {
      bg: '#060814', glow: 'rgba(255,176,32,.26)', glow2: 'rgba(225,29,116,.16)', card: '#141B3E', card2: '#1B224C',
      ink: '#F5EDE0', ink2: '#E3CCA8', muted: '#AE9A7E', accent: '#FFB020', accent2: '#FFD77A', accentInk: '#FFC552',
      seal: '#E11D74', sealInk: '#FFF3DD',
      elem: { 목: '#6FE6B0', 화: '#FF7F70', 토: '#FFC24A', 금: '#E2E0EA', 수: '#7FB8FF' },
      elemBg: { 목: 'rgba(111,230,176,.20)', 화: 'rgba(255,127,112,.20)', 토: 'rgba(255,194,74,.20)', 금: 'rgba(226,224,234,.18)', 수: 'rgba(127,184,255,.20)' }
    }
  };

  var F_SERIF = '"Noto Serif CJK KR","Noto Serif KR","Noto Serif JP","Noto Serif Devanagari","Nanum Myeongjo","AppleMyungjo","Batang",serif';
  var F_SANS = '"Noto Sans CJK KR","Noto Sans KR","Noto Sans JP","Noto Sans Devanagari","Apple SD Gothic Neo",sans-serif';

  var st = {
    lang: 'ko', chart: null, data: null, rendered: 0,
    reduce: false,
    /* scroll */
    demoOn: false, demoIdx: -1, demoTimer: 0, unrollTimer: 0, activeIdx: -1, activeSrc: '',
    mo: null, voiceDriving: false, selected: -1,
    /* radar */
    io: null, radarRaf: 0, radarProgress: 0, radarDone: false, radarFinal: null,
    /* deck */
    flipped: [false, false, false], flipTimers: [],
    /* poster */
    posterUrl: '', posterOpen: false, posterLayout: null, modalBuilt: false,
    toastTimer: 0
  };

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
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
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function langNow() {
    var l = document.documentElement.getAttribute('data-lang');
    return LANGS.indexOf(l) >= 0 ? l : 'ko';
  }
  function pack(l) { var P = window.UNMYEONG_V18 || {}; return P[l] || P.en || P.ko || {}; }
  function sec(name) { return pack(st.lang)[name] || {}; }
  function D() { return (window.UNMYEONG_DATA || {})[st.lang] || (window.UNMYEONG_DATA || {}).ko || {}; }
  function DET() { return (window.UNMYEONG_DETAIL || {})[st.lang] || {}; }
  function S() { return window.UnmyeongSaju || {}; }
  function V17() { return window.UnmyeongV17 || null; }
  function reduceMQ() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  }
  function shortElem(e) {
    var i = ELEMS.indexOf(e);
    var arr = sec('radar').short || [];
    return (i >= 0 && arr[i]) ? arr[i] : e;
  }
  function hexA(hex, a) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el || !msg) return;
    el.textContent = msg;
    el.hidden = false;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    clearTimeout(st.toastTimer);
    st.toastTimer = setTimeout(function () { el.hidden = true; }, 2200);
  }

  /* ---------- 공통 데이터 계산 (실제 사주 결과만 사용) ---------- */
  var LEVEL_MIN = { good: 64, neutral: 50 };
  function levelOf(score) { return score >= 64 ? 'good' : (score >= 50 ? 'neutral' : 'caution'); }
  function y27DomainScores(chart, yf) {
    var s = S(), a = chart.analysis || {};
    var fav = [a.yongsin, a.huisin];
    var gElem = yf.ganElem, zElem = yf.zhiElem;
    function favPts(e) { return fav.indexOf(e) >= 0 ? 12 : (e === a.gisin ? -12 : 0); }
    var yearHe = !!s.pairIn(s.BRANCH_HE6, yf.zhi, chart.dayZhi);
    var yearHarm = !!s.pairIn(s.BRANCH_HARM, yf.zhi, chart.dayZhi);
    var wealth = 52 + favPts(gElem) + favPts(zElem) * 0.6 + (yf.group === '재성' ? 12 : 0) + (yf.group === '비겁' ? -8 : 0)
      + (yf.ganSS === '겁재' ? -8 : 0) + (s.TEN_GOD_GROUP[yf.zhiSS] === '재성' ? 8 : 0)
      + (yf.clashDay ? -8 : 0) + (chart.counts[a.wealth] >= 3 ? 5 : 0);
    var love = 54 + favPts(gElem) * 0.5 + (yearHe ? 12 : 0) - (yf.clashDay ? 14 : 0) - (yearHarm ? 4 : 0)
      + ((yf.group === '인성' || yf.group === '식상') ? 6 : 0) + favPts(zElem) * 0.5;
    var health = 56 + favPts(gElem) * 0.7 + favPts(zElem) * 0.5 - (yf.clashDay ? 14 : 0) - (yf.ganSS === '편관' ? 5 : 0)
      - (chart.counts[a.gisin] >= 4 ? 6 : 0) + (chart.counts[a.yongsin] >= 2 ? 5 : 0);
    function cl(n) { n = Math.round(n); return Math.max(38, Math.min(96, n)); }
    return { wealth: cl(wealth), love: cl(love), health: cl(health) };
  }
  function firstSentence(txt) {
    var t = String(txt || '').replace(/\s+/g, ' ').trim();
    if (!t) return '';
    var m = t.match(/^.*?(?:。|।|\.(?=\s)|$)/);
    var out = m ? m[0] : t;
    return out.trim();
  }
  function buildData(chart) {
    var s = S(), d = D(), det = DET();
    var a = chart.analysis || {};
    var yf = s.yearFortune(chart, 2027);
    var plan = s.year2027Plan(chart);
    var er = s.elemRank(chart);
    var scores = y27DomainScores(chart, yf);
    var levels = plan && plan.areas ? plan.areas : { wealth: levelOf(scores.wealth), love: levelOf(scores.love), health: levelOf(scores.health) };
    var roastObj = null;
    try { roastObj = (window.UnmyeongRoast && window.UnmyeongRoast.build) ? window.UnmyeongRoast.build(chart, st.lang) : null; } catch (e) {}
    var roast = (roastObj && roastObj.final && roastObj.final.sentence) || '';
    var grp = (d.groups || {})[yf.group] || {};
    var y27 = (det.y27 || {}).areas || {};
    function areaTxt(key, lv, vars) {
      var t = (((y27[key] || {})[lv]) || '');
      return fmt(t, vars);
    }
    var yongName = (d.elems || {})[a.yongsin] ? d.elems[a.yongsin].name : (a.yongsin || '');
    var healthLine = firstSentence(areaTxt('health', levels.health, { yong: yongName, yg: yongName, zg: yongName }));
    return {
      yf: yf, scores: scores, levels: levels, er: er,
      counts: chart.counts, ratios: chart.ratios, totalChars: chart.totalChars,
      roast: roast,
      cards: {
        wealth: { score: scores.wealth, level: levels.wealth, text: grp.money || '' },
        love: { score: scores.love, level: levels.love, text: grp.love || '' },
        health: { score: scores.health, level: levels.health, text: healthLine || grp.advice || '' }
      },
      tip: {
        yong: shortElem(a.yongsin), hui: shortElem(a.huisin), gi: shortElem(a.gisin),
        remedy: ((d.elems || {})[a.yongsin] || {}).remedy || ''
      }
    };
  }

  /* ============================================================
     ① 한지 두루마리 + 황금 붓글씨
     ============================================================ */
  function scrollLines() {
    var plan = (st.data && st.data.planLines) || [];
    return plan;
  }
  function buildPlanLines() {
    var v17 = V17();
    var lines = [];
    if (v17 && v17.voice && v17.voice.plan) {
      try {
        lines = v17.voice.plan().map(function (p) { return { id: p.id, kind: p.kind, tag: p.tag, text: p.text }; });
      } catch (e) { lines = []; }
    }
    return lines;
  }

  function scrollHtml() {
    var u = sec('scroll');
    var name = (st.chart && st.chart.input && st.chart.input.name || '').trim();
    var nameTxt = name ? fmt(u.nameFmt || '{name}', { name: name }) : (u.nameAnon || '');
    var lines = scrollLines();
    var liHtml = '';
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      liHtml += '<li class="v18-line" role="button" tabindex="0" data-i="' + i + '" data-kind="' + esc(ln.kind) + '" data-clip="' + esc(ln.id) + '" style="--i:' + i + '">' +
        '<span class="v18-ln" aria-hidden="true">' + (NUM_HANJA[i] || (i + 1)) + '</span>' +
        '<div class="v18-lt-wrap"><span class="v18-lt-tag">' + esc(ln.tag || '') + '</span><span class="v18-lt">' + esc(ln.text) + '</span><i class="v18-brush-u" aria-hidden="true"></i></div>' +
      '</li>';
    }
    return '' +
      '<div class="v18-sc-head">' +
        '<div class="v18-titlewrap">' +
          '<p class="v18-eyebrow">' + esc(u.eyebrow || '') + '</p>' +
          '<h2 class="v18-h2"><span aria-hidden="true">📜</span> <span>' + esc(u.title || '') + '</span></h2>' +
        '</div>' +
      '</div>' +
      '<div class="v18-voicebar" id="v18VoiceBar" role="group" data-phase="idle" data-cur="-1" data-voice="" data-lang=""></div>' +
      '<div class="v18-scroll' + (st.reduce ? ' is-unrolled v18-reduced' : '') + '" id="v18Scroll" data-state="rolled" data-active="-1" data-src="" data-selected="">' +
        '<div class="v18-rod v18-rod-top" aria-hidden="true"><i></i></div>' +
        '<div class="v18-paper">' +
          '<div class="v18-paper-in">' +
            '<div class="v18-paper-head">' +
              '<span class="v18-paper-pre">' + esc(u.pre || '運命 四柱 鑑定') + '</span>' +
              '<span class="v18-paper-name">' + esc(nameTxt) + '</span>' +
              '<span class="v18-seal-mini" aria-hidden="true">命</span>' +
            '</div>' +
            '<ol class="v18-lines" id="v18ScrollLines">' + liHtml + '</ol>' +
            '<div class="v18-paper-foot" aria-hidden="true"><i></i><span>運命 · K四柱</span><i></i></div>' +
          '</div>' +
        '</div>' +
        '<div class="v18-rod v18-rod-bot" aria-hidden="true"><i></i></div>' +
      '</div>';
  }

  /* 문장/한지 탭 → 시작 줄 선택(재생 중이면 그 줄로 바로 점프) */
  function setSelectedLine(i, src) {
    var sc = document.getElementById('v18Scroll');
    if (!sc) return;
    var items = $$('.v18-line', sc);
    for (var k = 0; k < items.length; k++) items[k].classList.toggle('is-selected', k === i);
    st.selected = i;
    var attr = i >= 0 ? String(i) : (src === 'all' ? 'all' : '');
    sc.setAttribute('data-selected', attr);
    sc.setAttribute('data-selected-src', attr ? (src || 'tap') : '');
  }
  function clearSelected() {
    var sc = document.getElementById('v18Scroll');
    if (!sc) return;
    var items = $$('.v18-line', sc);
    for (var k = 0; k < items.length; k++) items[k].classList.remove('is-selected');
    st.selected = -1;
    sc.setAttribute('data-selected', '');
    sc.setAttribute('data-selected-src', '');
  }
  function onLineTap(i) {
    if (isNaN(i) || i < 0) return;
    var v17 = V17();
    if (isVoiceBusy()) {
      setSelectedLine(i, 'tap');
      if (v17 && v17.voice && v17.voice.playFrom) v17.voice.playFrom(i);
      return;
    }
    setSelectedLine(i, 'tap');
  }
  function onPaperTap() {
    if (isVoiceBusy()) return;
    setSelectedLine(-1, 'all');
  }

  function insertScrollCard() {
    var host = document.getElementById('viewResult');
    if (!host) return null;
    var old = document.getElementById('v18ScrollCard');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var secEl = document.createElement('section');
    secEl.id = 'v18ScrollCard';
    secEl.className = 'card v18-scroll-card';
    secEl.setAttribute('aria-label', sec('scroll').aria || '');
    secEl.innerHTML = scrollHtml();
    var head = host.querySelector('.result-head');
    if (head && head.parentNode) head.parentNode.insertBefore(secEl, head.nextSibling);
    else host.insertBefore(secEl, host.firstChild);
    secEl.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('.v18-voicebar')) return;
      var ln = t.closest('.v18-line');
      if (ln) { onLineTap(Number(ln.getAttribute('data-i'))); return; }
      if (t.closest('.v18-paper')) onPaperTap();
    });
    secEl.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target;
      if (!t || !t.classList || !t.classList.contains('v18-line')) return;
      e.preventDefault();
      onLineTap(Number(t.getAttribute('data-i')));
    });
    var list = document.getElementById('v18ScrollLines');
    if (list) list.addEventListener('scroll', updateLinesFade, { passive: true });
    updateLinesFade();
    return secEl;
  }

  function setScrollStatus(txt) {
    var el = document.getElementById('v18ScrollStatus');
    if (el) el.textContent = txt == null ? '' : txt;
  }

  /* 종이 안 문장 목록이 아래로 더 남았으면 아래쪽을 한지처럼 부드럽게 페이드 */
  function updateLinesFade() {
    var list = document.getElementById('v18ScrollLines');
    if (!list) return;
    var can = list.scrollHeight > list.clientHeight + 2;
    var atEnd = list.scrollTop + list.clientHeight >= list.scrollHeight - 4;
    list.classList.toggle('is-fade-b', can && !atEnd);
  }

  function setScrollActive(i, src) {
    var sc = document.getElementById('v18Scroll');
    if (!sc) return;
    var items = $$('.v18-line', sc);
    for (var k = 0; k < items.length; k++) {
      var on = k === i;
      if (on && (st.activeIdx !== i || src !== st.activeSrc)) {
        items[k].classList.remove('is-brush');
        void items[k].offsetWidth;
        items[k].classList.add('is-brush');
      }
      items[k].classList.toggle('is-active', on);
      if (on) items[k].setAttribute('aria-current', 'true'); else items[k].removeAttribute('aria-current');
    }
    st.activeIdx = i; st.activeSrc = src || '';
    sc.setAttribute('data-active', String(i));
    sc.setAttribute('data-src', src || '');
    if (i >= 0 && items[i]) {
      var list = document.getElementById('v18ScrollLines');
      if (list) {
        var top = items[i].offsetTop - list.offsetTop - (list.clientHeight - items[i].offsetHeight) / 2;
        top = Math.max(0, Math.min(list.scrollHeight - list.clientHeight, top));
        try {
          if (st.reduce) list.scrollTop = top;
          else if (list.scrollTo) list.scrollTo({ top: top, behavior: 'smooth' });
          else list.scrollTop = top;
        } catch (e) { list.scrollTop = top; }
        setTimeout(updateLinesFade, 420);
      }
    }
  }

  function scheduleScrollUnroll(delay) {
    clearTimeout(st.unrollTimer);
    var sc = document.getElementById('v18Scroll');
    if (!sc) return;
    if (st.reduce) { sc.classList.add('is-unrolled'); sc.setAttribute('data-state', 'unrolled'); return; }
    sc.classList.remove('is-unrolled');
    sc.setAttribute('data-state', 'rolled');
    st.unrollTimer = setTimeout(function () {
      var el = document.getElementById('v18Scroll');
      if (!el) return;
      el.classList.add('is-unrolled');
      el.setAttribute('data-state', 'unrolled');
      el.setAttribute('data-unroll-at', String(Date.now()));
      updateLinesFade();
    }, delay == null ? 380 : delay);
  }

  function stopDemo() {
    st.demoOn = false;
    if (st.demoTimer) { clearTimeout(st.demoTimer); st.demoTimer = 0; }
  }
  function startDemo() {
    stopDemo();
    var n = $$('.v18-line').length;
    if (!n) return;
    if (st.reduce) { setScrollActive(n - 1, 'demo'); return; }
    st.demoOn = true; st.demoIdx = -1;
    function step() {
      if (!st.demoOn) return;
      st.demoIdx++;
      if (st.demoIdx >= n) {
        st.demoOn = false;
        return;
      }
      setScrollActive(st.demoIdx, 'demo');
      st.demoTimer = setTimeout(step, 1150);
    }
    st.demoTimer = setTimeout(step, 520);
  }

  function replayScroll() {
    var sc = document.getElementById('v18Scroll');
    if (!sc) return;
    stopDemo();
    var voiceBusy = isVoiceBusy();
    if (st.reduce) {
      sc.classList.add('is-unrolled');
      setScrollActive(0, 'replay');
      return;
    }
    /* 되감기(전환·애니메이션 없이 0fr) → 한 프레임 뒤 다시 펼침 */
    sc.classList.add('is-resetting');
    sc.classList.remove('is-unrolled');
    void sc.offsetWidth;
    sc.classList.remove('is-resetting');
    void sc.offsetWidth;
    sc.classList.add('is-unrolled');
    sc.setAttribute('data-unroll-count', String((parseInt(sc.getAttribute('data-unroll-count'), 10) || 0) + 1));
    if (!voiceBusy) startDemo();
  }

  function isVoiceBusy() {
    var bar = document.getElementById('v18VoiceBar');
    if (!bar) return false;
    var ph = bar.getAttribute('data-phase');
    return ph === 'playing' || ph === 'breath' || ph === 'paused';
  }

  /* 통합 슬림 바(#v18VoiceBar)의 data-cur / data-phase / data-voice 를 지켜보며 붓글씨 싱크 */
  function bindVoiceObserver() {
    if (st.mo) { try { st.mo.disconnect(); } catch (e) {} st.mo = null; }
    var bar = document.getElementById('v18VoiceBar');
    if (!bar) return;
    if (window.MutationObserver) {
      st.mo = new MutationObserver(function () { updateScrollFromVoice(); });
      st.mo.observe(bar, { attributes: true, attributeFilter: ['data-cur', 'data-phase', 'data-voice'] });
    }
    updateScrollFromVoice();
  }

  function updateScrollFromVoice() {
    var bar = document.getElementById('v18VoiceBar');
    if (!bar) return;
    var cur = parseInt(bar.getAttribute('data-cur'), 10);
    if (isNaN(cur)) cur = -1;
    var ph = bar.getAttribute('data-phase') || 'idle';
    var active = (ph === 'playing' || ph === 'breath' || ph === 'paused') && cur >= 0;
    if (active) {
      if (st.demoOn) stopDemo();
      st.voiceDriving = true;
      clearSelected();
      setScrollActive(cur, 'voice');
    } else if (!st.demoOn) {
      if (st.voiceDriving || ph === 'idle' || ph === 'done') {
        if (st.activeSrc === 'voice') setScrollActive(-1, ph === 'done' ? 'done' : 'idle');
        st.voiceDriving = false;
        clearSelected();
      }
    }
    var sc = document.getElementById('v18Scroll');
    if (sc) sc.setAttribute('data-voice-cur', String(cur));
  }

  /* ============================================================
     ② 오행 5기운 구슬 & SVG 레이더
     ============================================================ */
  var RADAR = { cx: 170, cy: 152, R: 106 };
  function radarAngle(i) { return (-90 + i * 72) * Math.PI / 180; }
  function radarFractions() {
    var d = st.data; var tot = (d && d.totalChars) || 8;
    return ELEMS.map(function (e) {
      var c = (d && d.counts && d.counts[e]) || 0;
      var f = Math.min(1, c / tot / 0.4);   /* 20%(균형) = 0.5R, 40% 이상 = 바깥 링 */
      return f;
    });
  }
  function radarPoint(i, frac) {
    var a = radarAngle(i), r = RADAR.R * frac;
    return [RADAR.cx + Math.cos(a) * r, RADAR.cy + Math.sin(a) * r];
  }
  function radarHtml() {
    var u = sec('radar'), d = st.data;
    var counts = (d && d.counts) || {}, ratios = (d && d.ratios) || {};
    var er = (d && d.er) || { strong: '목', weak: '수' };
    var cx = RADAR.cx, cy = RADAR.cy, R = RADAR.R;
    var rings = '', spokes = '', labels = '', dots = '';
    for (var ring = 1; ring <= 4; ring++) {
      var pts = [];
      for (var i = 0; i < 5; i++) { var p = radarPoint(i, ring / 4); pts.push(p[0].toFixed(1) + ',' + p[1].toFixed(1)); }
      rings += '<polygon class="v18-radar-ring' + (ring === 4 ? ' outer' : '') + '" points="' + pts.join(' ') + '"/>';
    }
    for (var s = 0; s < 5; s++) {
      var e0 = radarPoint(s, 1);
      spokes += '<line class="v18-radar-axis" x1="' + cx + '" y1="' + cy + '" x2="' + e0[0].toFixed(1) + '" y2="' + e0[1].toFixed(1) + '"/>';
    }
    for (var l = 0; l < 5; l++) {
      var a = radarAngle(l);
      var lx = cx + Math.cos(a) * (R + 26), ly = cy + Math.sin(a) * (R + 26);
      var anchor = 'middle';
      if (l === 1 || l === 2) anchor = 'start';
      if (l === 3 || l === 4) anchor = 'end';
      if (l === 0) { lx = cx; ly = cy - R - 20; }
      if (l === 1) { lx = cx + Math.cos(a) * R + 16; ly = cy + Math.sin(a) * R - 4; }
      if (l === 2) { lx = cx + Math.cos(a) * R + 12; ly = cy + Math.sin(a) * R + 16; }
      if (l === 3) { lx = cx + Math.cos(a) * R - 12; ly = cy + Math.sin(a) * R + 16; }
      if (l === 4) { lx = cx + Math.cos(a) * R - 16; ly = cy + Math.sin(a) * R - 4; }
      var e = ELEMS[l];
      labels += '<text class="v18-radar-label e-' + e + '" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anchor + '" data-elem="' + e + '">' + esc(shortElem(e)) + '</text>';
      dots += '<circle class="v18-radar-dot e-' + e + '" data-i="' + l + '" data-elem="' + e + '" cx="' + cx + '" cy="' + cy + '" r="6.5"/>';
    }
    var orbs = '';
    for (var k = 0; k < 5; k++) {
      var ek = ELEMS[k], cnt = counts[ek] || 0, pct = ratios[ek] || 0;
      var isStrong = er.strong === ek, isWeak = er.weak === ek;
      orbs += '<div class="v18-orb e-' + ek + (isStrong ? ' is-strong' : '') + (isWeak ? ' is-weak' : '') + '" data-elem="' + ek + '" data-count="' + cnt + '" data-pct="' + pct + '" data-badge="' + (isStrong ? 'strong' : (isWeak ? 'weak' : '')) + '">' +
        '<span class="v18-orb-ball" aria-hidden="true"><i></i><b>' + ELEM_HANJA[ek] + '</b></span>' +
        '<span class="v18-orb-name">' + esc(shortElem(ek)) + '</span>' +
        '<span class="v18-orb-meta"><b>' + cnt + '</b>' + esc(fmt(u.countFmt || '{n}', { n: '' }).trim()) + ' · ' + pct + '%</span>' +
        (isStrong ? '<span class="v18-orb-badge is-strong">' + esc(u.strong || '') + '</span>' : '') +
        (isWeak && !isStrong ? '<span class="v18-orb-badge is-weak">' + esc(u.weak || '') + '</span>' : '') +
      '</div>';
    }
    var tip = (d && d.tip) || {};
    var tipTxt = fmt(u.tipFmt || '', { yong: tip.yong || '', hui: tip.hui || '', gi: tip.gi || '', remedy: tip.remedy || '' });
    return '' +
      '<section class="card v18-radar-card" id="v18RadarCard" data-progress="0" data-anim="idle" aria-label="' + esc(u.aria || '') + '">' +
        '<div class="v18-card-head">' +
          '<div class="v18-titlewrap">' +
            '<p class="v18-eyebrow">' + esc(u.eyebrow || '') + '</p>' +
            '<h2 class="v18-h2"><span aria-hidden="true">🔮</span> <span>' + esc(u.title || '') + '</span></h2>' +
          '</div>' +
          '<span class="v18-card-sub">' + esc(u.sub || '') + '</span>' +
        '</div>' +
        '<div class="v18-radar-stage">' +
          '<svg class="v18-radar-svg" id="v18RadarSvg" viewBox="0 0 340 300" role="img" aria-label="' + esc(u.aria || '') + '">' +
            '<defs>' +
              '<radialGradient id="v18RadarFill" cx="50%" cy="50%" r="60%">' +
                '<stop offset="0%" stop-color="var(--accent-2)" stop-opacity=".55"/>' +
                '<stop offset="100%" stop-color="var(--accent)" stop-opacity=".16"/>' +
              '</radialGradient>' +
            '</defs>' +
            '<g class="v18-radar-grid">' + rings + spokes + '</g>' +
            '<polygon class="v18-radar-area" id="v18RadarArea" points="' + cx + ',' + cy + ' ' + cx + ',' + cy + ' ' + cx + ',' + cy + ' ' + cx + ',' + cy + ' ' + cx + ',' + cy + '"/>' +
            '<g class="v18-radar-dots" id="v18RadarDots">' + dots + '</g>' +
            '<g class="v18-radar-labels">' + labels + '</g>' +
            '<circle class="v18-radar-core" cx="' + cx + '" cy="' + cy + '" r="3.2"/>' +
          '</svg>' +
          '<div class="v18-orbs" id="v18Orbs">' + orbs + '</div>' +
        '</div>' +
        '<p class="v18-tip" id="v18RadarTip"><b>' + esc(u.tipLabel || '') + '</b> ' + esc(tipTxt) + '</p>' +
      '</section>';
  }

  function paintRadar(t) {
    var card = document.getElementById('v18RadarCard');
    var poly = document.getElementById('v18RadarArea');
    var dots = $$('#v18RadarDots .v18-radar-dot');
    if (!poly) return;
    var fr = st.radarFinal || radarFractions();
    var pts = [];
    for (var i = 0; i < 5; i++) {
      var p = radarPoint(i, fr[i] * t);
      pts.push(p[0].toFixed(1) + ',' + p[1].toFixed(1));
      if (dots[i]) { dots[i].setAttribute('cx', p[0].toFixed(1)); dots[i].setAttribute('cy', p[1].toFixed(1)); dots[i].setAttribute('opacity', (t > 0.08 ? 1 : 0)); }
    }
    poly.setAttribute('points', pts.join(' '));
    st.radarProgress = t;
    if (card) {
      card.setAttribute('data-progress', String(Math.round(t * 100)));
      card.setAttribute('data-anim', t >= 1 ? 'final' : 'running');
    }
  }
  function startRadarAnim() {
    if (!document.getElementById('v18RadarArea') || !st.data) return;
    var fr = radarFractions();
    st.radarFinal = fr;
    if (st.radarRaf) { cancelAnimationFrame(st.radarRaf); st.radarRaf = 0; }
    if (st.reduce) { paintRadar(1); st.radarDone = true; return; }
    var card = document.getElementById('v18RadarCard');
    if (card) card.setAttribute('data-anim', 'running');
    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    var DUR = 950;
    function frame(now) {
      var t = Math.min(1, (now - t0) / DUR);
      var e = 1 - Math.pow(1 - t, 3);
      paintRadar(e);
      if (t < 1) st.radarRaf = requestAnimationFrame(frame);
      else { st.radarRaf = 0; st.radarDone = true; paintRadar(1); }
    }
    st.radarRaf = requestAnimationFrame(frame);
  }
  function setupRadarObserver() {
    if (st.io) { try { st.io.disconnect(); } catch (e) {} st.io = null; }
    var card = document.getElementById('v18RadarCard');
    if (!card) return;
    st.radarDone = false;
    if (st.reduce) { startRadarAnim(); return; }
    if (window.IntersectionObserver) {
      if (!st.radarObserver) {
        st.radarObserver = new IntersectionObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting && !st.radarDone) { startRadarAnim(); break; }
          }
        }, { threshold: 0.22 });
      }
      st.io = st.radarObserver;
      st.io.disconnect();
      st.io.observe(card);
    } else {
      startRadarAnim();
    }
  }

  /* ============================================================
     ③ 점괘 카드 3장
     ============================================================ */
  function deckHtml() {
    var u = sec('deck'), d = st.data;
    var cards = u.cards || [];
    var cardsHtml = '';
    var reveals = '';
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], info = (d && d.cards && d.cards[c.key]) || { score: 0, level: 'neutral', text: '' };
      var lvTxt = (u.levels || {})[info.level] || '';
      var backAria = fmt(u.ariaBackFmt || '{title}', { title: c.title });
      cardsHtml += '' +
        '<div class="v18-slot" data-slot="' + i + '" data-key="' + esc(c.key) + '" style="--i:' + i + '">' +
          '<button type="button" class="v18-fcard" id="v18Card' + i + '" data-slot="' + i + '" data-key="' + esc(c.key) + '" aria-pressed="false" aria-label="' + esc(backAria) + '">' +
            '<span class="v18-fcard-in">' +
              '<span class="v18-face v18-back" aria-hidden="true">' +
                '<span class="v18-back-frame"></span>' +
                '<span class="v18-back-seal">' + esc(c.glyph) + '</span>' +
                '<span class="v18-back-glow"></span>' +
                '<span class="v18-back-center">占</span>' +
                '<span class="v18-back-lines"><i></i><i></i><i></i></span>' +
                '<span class="v18-back-hint">' + esc(u.tapHint || '') + '</span>' +
              '</span>' +
              '<span class="v18-face v18-front">' +
                '<span class="v18-front-wm" aria-hidden="true">' + esc(c.glyph) + '</span>' +
                '<span class="v18-front-top"><span class="v18-front-seal">' + esc(c.glyph) + '</span><span class="v18-front-title">' + esc(c.title) + '</span></span>' +
                '<span class="v18-front-score"><b>' + info.score + '</b><small>' + esc(u.scoreUnit || '') + '</small></span>' +
                '<span class="v18-front-level lv-' + esc(info.level) + '">' + esc(lvTxt) + '</span>' +
                '<span class="v18-front-year">' + esc(u.yearTag || '') + '</span>' +
              '</span>' +
            '</span>' +
            '<span class="v18-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>' +
          '</button>' +
        '</div>';
      reveals += '' +
        '<div class="v18-reveal" id="v18Reveal' + i + '" data-slot="' + i + '" data-key="' + esc(c.key) + '" data-level="' + esc(info.level) + '" hidden>' +
          '<div class="v18-reveal-head">' +
            '<span class="v18-reveal-glyph" aria-hidden="true">' + esc(c.glyph) + '</span>' +
            '<b class="v18-reveal-title">' + esc(c.title) + '</b>' +
            '<span class="v18-reveal-score"><b>' + info.score + '</b> ' + esc(u.scoreUnit || '') + '</span>' +
            '<span class="v18-reveal-level lv-' + esc(info.level) + '">' + esc(lvTxt) + '</span>' +
          '</div>' +
          '<p class="v18-reveal-text">' + esc(info.text || '') + '</p>' +
        '</div>';
    }
    return '' +
      '<section class="card v18-deck-card" id="v18DeckCard" data-flipped="0" data-total="' + cards.length + '">' +
        '<div class="v18-card-head">' +
          '<div class="v18-titlewrap">' +
            '<p class="v18-eyebrow">' + esc(u.eyebrow || '') + '</p>' +
            '<h2 class="v18-h2"><span aria-hidden="true">🃏</span> <span>' + esc(u.title || '') + '</span></h2>' +
          '</div>' +
          '<button type="button" class="v18-btn v18-btn-ghost" id="v18DeckFlipAll" aria-pressed="false">' + esc(u.flipAll || '') + '</button>' +
        '</div>' +
        '<p class="v18-deck-sub">' + esc(u.sub || '') + '</p>' +
        '<div class="v18-deck-row" id="v18DeckRow">' + cardsHtml + '</div>' +
        '<p class="v18-deck-empty" id="v18DeckEmpty">' + esc(u.emptyHint || '') + '</p>' +
        '<div class="v18-reveals" id="v18DeckReveals">' + reveals + '</div>' +
      '</section>';
  }

  function sparkBurst(card) {
    if (st.reduce || !card) return;
    var sp = card.querySelector('.v18-sparks');
    if (!sp) return;
    sp.classList.remove('is-on');
    void sp.offsetWidth;
    sp.classList.add('is-on');
    setTimeout(function () { if (sp) sp.classList.remove('is-on'); }, 820);
  }

  function updateDeckUi() {
    var card = document.getElementById('v18DeckCard');
    if (!card) return;
    var total = st.flipped.length;
    var count = st.flipped.filter(Boolean).length;
    card.setAttribute('data-flipped', String(count));
    var u = sec('deck');
    var all = count === total;
    var btn = document.getElementById('v18DeckFlipAll');
    if (btn) {
      btn.textContent = all ? (u.flipAllBack || '') : (u.flipAll || '');
      btn.setAttribute('aria-pressed', all ? 'true' : 'false');
    }
    var empty = document.getElementById('v18DeckEmpty');
    if (empty) empty.hidden = count > 0;
    for (var i = 0; i < total; i++) {
      var rv = document.getElementById('v18Reveal' + i);
      if (rv) {
        rv.hidden = !st.flipped[i];
        if (st.flipped[i]) rv.classList.add('is-shown');
      }
    }
  }

  function flipCard(i, force) {
    var cards = sec('deck').cards || [];
    var c = cards[i]; if (!c) return;
    var next = force == null ? !st.flipped[i] : !!force;
    if (st.flipped[i] === next) { updateDeckUi(); return; }
    st.flipped[i] = next;
    var card = document.getElementById('v18Card' + i);
    if (card) {
      card.classList.toggle('is-flipped', next);
      card.setAttribute('aria-pressed', next ? 'true' : 'false');
      card.setAttribute('aria-label', fmt(next ? (sec('deck').ariaFrontFmt || '{title}') : (sec('deck').ariaBackFmt || '{title}'), { title: c.title }));
      if (next) sparkBurst(card);
    }
    updateDeckUi();
  }

  function flipAll() {
    var total = st.flipped.length;
    var all = st.flipped.filter(Boolean).length === total;
    var target = !all;
    for (var t = 0; t < st.flipTimers.length; t++) clearTimeout(st.flipTimers[t]);
    st.flipTimers = [];
    if (st.reduce) {
      for (var i = 0; i < total; i++) flipCard(i, target);
      return;
    }
    for (var k = 0; k < total; k++) {
      (function (idx) {
        st.flipTimers.push(setTimeout(function () { flipCard(idx, target); }, idx * 110));
      })(k);
    }
  }

  /* ============================================================
     ④ 내 사주 포스터 (1080×1920 Canvas PNG)
     ============================================================ */
  function posterHtml() {
    var u = sec('poster');
    return '' +
      '<section class="card v18-poster-card" id="v18PosterCard">' +
        '<div class="v18-card-head">' +
          '<div class="v18-titlewrap">' +
            '<p class="v18-eyebrow">' + esc(u.eyebrow || '') + '</p>' +
            '<h2 class="v18-h2"><span aria-hidden="true">🎴</span> <span>' + esc(u.title || '') + '</span></h2>' +
          '</div>' +
          '<span class="v18-card-sub">' + esc(u.sub || '') + '</span>' +
        '</div>' +
        '<button type="button" class="v18-btn v18-btn-gold v18-poster-btn" id="v18PosterBtn">' + esc(u.makeBtn || '') + '</button>' +
      '</section>';
  }

  function buildModal() {
    if (st.modalBuilt) return document.getElementById('v18PosterModal');
    var u = sec('poster');
    var el = document.createElement('div');
    el.id = 'v18PosterModal';
    el.className = 'v18-modal';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', u.modalTitle || '');
    el.innerHTML = '' +
      '<div class="v18-modal-backdrop" data-close="1"></div>' +
      '<div class="v18-modal-panel" role="document">' +
        '<div class="v18-modal-head">' +
          '<h3 class="v18-modal-title" id="v18PosterModalTitle">' + esc(u.modalTitle || '') + '</h3>' +
          '<button type="button" class="v18-modal-x" id="v18PosterClose" aria-label="' + esc(u.closeBtn || '') + '">✕</button>' +
        '</div>' +
        '<div class="v18-modal-imgwrap"><img id="v18PosterImg" alt="' + esc(u.aria || '') + '" width="1080" height="1920" decoding="async"></div>' +
        '<div class="v18-modal-actions">' +
          '<button type="button" class="v18-btn v18-btn-gold" id="v18PosterSave">' + esc(u.saveBtn || '') + '</button>' +
          '<button type="button" class="v18-btn" id="v18PosterShare">' + esc(u.shareBtn || '') + '</button>' +
        '</div>' +
        '<p class="v18-modal-note" id="v18PosterNote" role="status" aria-live="polite"></p>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-close]')) closePoster();
      else if (t.closest('#v18PosterClose')) closePoster();
      else if (t.closest('#v18PosterSave')) savePoster();
      else if (t.closest('#v18PosterShare')) sharePoster();
    });
    st.modalBuilt = true;
    return el;
  }

  function posterMeta(chart) {
    var d = D(), u = d.ui || {}, inp = chart.input || {};
    var timeTxt = inp.hourUnknown ? (u.timeUnknown || '') : (pad2(inp.hour) + ':' + pad2(inp.minute));
    var calTxt;
    if (inp.cal === 'lunar') {
      var sl = chart.solar || {};
      calTxt = (u.lunarShort || '') + ' ' + inp.y + '.' + inp.m + '.' + inp.d + ' → ' + (u.solarShort || '') + ' ' + sl.y + '.' + pad2(sl.m) + '.' + pad2(sl.d) + ' ' + timeTxt;
    } else {
      calTxt = (u.solarShort || '') + ' ' + inp.y + '.' + pad2(inp.m) + '.' + pad2(inp.d) + ' ' + timeTxt;
    }
    var bits = [u[inp.gender === 'M' ? 'male' : 'female'] || '', calTxt];
    if (chart.daYun && typeof u.ageAt === 'string') bits.push(fmt(u.ageAt, { age: chart.daYun.nowAge }));
    return bits.filter(Boolean).join('  ·  ');
  }

  function cRR(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function cWrap(ctx, text, maxW, maxLines) {
    var str = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    var lines = [], i = 0, guard = 0;
    while (i < str.length && lines.length < maxLines && guard++ < 240) {
      var j = i, lastSpace = -1;
      while (j < str.length && ctx.measureText(str.slice(i, j + 1)).width <= maxW) {
        if (str[j] === ' ') lastSpace = j;
        j++;
      }
      if (j >= str.length) { lines.push(str.slice(i).trim()); i = str.length; break; }
      var cut = lastSpace > i ? lastSpace : j;
      if (cut <= i) cut = i + 1;
      lines.push(str.slice(i, cut).trim());
      i = cut;
      while (i < str.length && str[i] === ' ') i++;
    }
    if (lines.length === maxLines && i < str.length) {
      var last = lines[maxLines - 1];
      while (last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = last.replace(/\s+$/, '') + '…';
    }
    return lines.filter(function (l) { return l !== ''; });
  }
  function fitFont(ctx, text, maxW, weight, size, family) {
    var s = size;
    ctx.font = weight + ' ' + s + 'px ' + family;
    while (s > 12 && ctx.measureText(text).width > maxW) { s -= 1; ctx.font = weight + ' ' + s + 'px ' + family; }
    return s;
  }
  function spacedText(ctx, text, cx, y, gap) {
    var chars = String(text).split('');
    var widths = chars.map(function (ch) { return ctx.measureText(ch).width; });
    var total = widths.reduce(function (a, b) { return a + b; }, 0) + gap * (chars.length - 1);
    var x = cx - total / 2;
    var prev = ctx.textAlign; ctx.textAlign = 'left';
    for (var i = 0; i < chars.length; i++) { ctx.fillText(chars[i], x, y); x += widths[i] + gap; }
    ctx.textAlign = prev;
  }
  function cSeal(ctx, cx, cy, size, T, rot, ch) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(rot || 0);
    ctx.shadowColor = hexA(T.seal, .55); ctx.shadowBlur = 26;
    ctx.fillStyle = T.seal; cRR(ctx, -size / 2, -size / 2, size, size, size * 0.17); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    ctx.strokeStyle = T.sealInk; ctx.globalAlpha = .92; ctx.lineWidth = Math.max(2, size * 0.035);
    cRR(ctx, -size / 2 + size * 0.09, -size / 2 + size * 0.09, size * 0.82, size * 0.82, size * 0.1); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = T.sealInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.round(size * 0.56) + 'px ' + F_SERIF;
    ctx.fillText(ch || '命', 0, size * 0.02);
    ctx.restore();
  }

  function drawPoster() {
    var T = THEMES[st.lang] || THEMES.ko;
    var P = sec('poster'), d = D(), s = S(), chart = st.chart, data = st.data;
    var W = 1080, H = 1920;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var X = 90, CW = W - 180, ix = X + 28, ir = X + CW - 28, iw = CW - 56;
    var L = { y: {}, W: W, H: H };

    /* ================= 측정 패스 (실제 텍스트로 높이 산출) ================= */
    var order = chart.pillars.hour ? ['hour', 'day', 'month', 'year'] : ['day', 'month', 'year'];
    var n = order.length, gap = 16, top = 372, boxW = (CW - gap * (n - 1)) / n, boxH = 332;
    var dm = (d.dayMaster || {})[chart.dayGan] || {};
    var yf = data.yf;
    ctx.font = '900 40px ' + F_SERIF; var tl2 = cWrap(ctx, dm.title || '', CW, 2);
    ctx.font = '600 25px ' + F_SANS; var pll = cWrap(ctx, dm.persona || '', CW, 3);
    ctx.font = '600 25px ' + F_SANS; var yl = cWrap(ctx, ((d.ss || {})[yf.ganSS] || {}).year || '', iw, 5);
    ctx.font = '800 28px ' + F_SERIF; var rl = cWrap(ctx, '「' + ((data && data.roast) || '') + '」', CW - 56, 3);

    var pillarsEnd = top + boxH;
    var g1 = 46, g2 = 52, g3 = 24, g4 = 44;
    var h27 = 132 + yl.length * 34 + 24;
    var roastBoxH = rl.length * 40 + 38;
    function layoutY(G1, G2, G3, G4) {
      var y0 = pillarsEnd + G1;                 /* 일주 캐릭터 라벨 baseline */
      var y1 = y0 + 52;                          /* 타이틀 첫 줄 baseline */
      var y2 = y1 + (tl2.length - 1) * 48 + 40;  /* persona 첫 줄 baseline */
      var y3 = y2 + (pll.length - 1) * 36;       /* persona 마지막 줄 */
      var y4 = y3 + G2;                          /* 오행 라벨 baseline */
      var y5 = y4 + 18;                          /* 오행 첫 줄 top */
      var y6 = y5 + 5 * 36;                      /* 오행 끝 */
      var y7 = y6 + G3;                          /* 2027 카드 top */
      var y8 = y7 + h27;                         /* 2027 카드 끝 */
      var y9 = y8 + G4;                          /* 매운맛 라벨 baseline */
      var y10 = y9 + 16;                         /* 매운맛 박스 top */
      return { dmLabel: y0, dmTitle: y1, dmPersona: y2, dmEnd: y3, elLabel: y4, elTop: y5, elEnd: y6, y27Top: y7, y27End: y8, roastLabel: y9, roastTop: y10, roastEnd: y10 + roastBoxH };
    }
    var LY = layoutY(g1, g2, g3, g4);
    var limit = H - 250;
    var slack = limit - LY.roastEnd;
    if (slack > 0) { var add = Math.min(slack, 160) / 4; g1 += add; g2 += add; g3 += add; g4 += add; LY = layoutY(g1, g2, g3, g4); }
    else if (slack < 0) {
      var cut = Math.min(-slack, 120) / 4;
      g1 = Math.max(22, g1 - cut); g2 = Math.max(26, g2 - cut); g3 = Math.max(12, g3 - cut); g4 = Math.max(22, g4 - cut);
      LY = layoutY(g1, g2, g3, g4);
    }

    /* ================= 배경 ================= */
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
    var gg1 = ctx.createRadialGradient(W / 2, 30, 0, W / 2, 30, H * 0.60);
    gg1.addColorStop(0, T.glow); gg1.addColorStop(0.45, T.glow2); gg1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gg1; ctx.fillRect(0, 0, W, H);
    var gg2 = ctx.createRadialGradient(W * 0.10, H * 0.84, 0, W * 0.10, H * 0.84, W * 0.8);
    gg2.addColorStop(0, hexA(T.seal, .22)); gg2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gg2; ctx.fillRect(0, 0, W, H);
    var seed = 20271228;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var sp = 0; sp < 150; sp++) {
      var px = rnd() * W, py = rnd() * H * 0.95, pr = 0.7 + rnd() * 2.2;
      ctx.globalAlpha = 0.08 + rnd() * 0.42; ctx.fillStyle = sp % 3 ? T.accent2 : T.accent;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.globalAlpha = 0.06; ctx.fillStyle = T.accent2; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 780px ' + F_SERIF; ctx.fillText('運', W / 2, H * 0.42); ctx.restore();
    ctx.strokeStyle = T.accent; ctx.globalAlpha = .9; ctx.lineWidth = 3.5; cRR(ctx, 28, 28, W - 56, H - 56, 30); ctx.stroke();
    ctx.globalAlpha = .34; ctx.lineWidth = 1.3; cRR(ctx, 46, 46, W - 92, H - 92, 20); ctx.stroke(); ctx.globalAlpha = 1;
    [[46, 46], [W - 46, 46], [46, H - 46], [W - 46, H - 46]].forEach(function (pt) {
      ctx.save(); ctx.translate(pt[0], pt[1]); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = T.accent; ctx.fillRect(-7, -7, 14, 14); ctx.restore();
    });

    /* ================= 상단 타이틀 ================= */
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = T.accent; ctx.font = '700 30px ' + F_SERIF;
    spacedText(ctx, '運命', W / 2, 128, 18);
    var tl = P.titleLine || '운명 · K사주';
    var tfs = fitFont(ctx, tl, W - 200, 900, 70, F_SERIF);
    var tg = ctx.createLinearGradient(0, 150, 0, 222);
    tg.addColorStop(0, T.accent2); tg.addColorStop(0.5, T.accent); tg.addColorStop(1, T.accentInk);
    ctx.fillStyle = tg; ctx.textAlign = 'center'; ctx.font = '900 ' + tfs + 'px ' + F_SERIF;
    ctx.shadowColor = hexA(T.accent, .45); ctx.shadowBlur = 22;
    ctx.fillText(tl, W / 2, 210);
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    ctx.strokeStyle = T.accent; ctx.globalAlpha = .75; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W / 2 - 190, 240); ctx.lineTo(W / 2 - 24, 240); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W / 2 + 24, 240); ctx.lineTo(W / 2 + 190, 240); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(W / 2, 240); ctx.rotate(Math.PI / 4); ctx.fillStyle = T.accent; ctx.fillRect(-7, -7, 14, 14); ctx.restore();
    var rawName = String((chart.input && chart.input.name) || '').trim();
    var subTxt = rawName ? fmt(P.subFmt || '{name}', { name: rawName }) : (P.subAnon || '');
    fitFont(ctx, subTxt, W - 220, 800, 40, F_SANS);
    ctx.fillStyle = T.ink; ctx.fillText(subTxt, W / 2, 302);
    ctx.fillStyle = T.muted; ctx.font = '600 22px ' + F_SANS;
    ctx.fillText(fitText(ctx, posterMeta(chart), W - 220), W / 2, 340);
    L.y.meta = 340;

    /* ================= 사주 8글자 카드 ================= */
    var pn = P.pillarNames || {};
    order.forEach(function (k, idx) {
      var p = chart.pillars[k];
      var x = X + idx * (boxW + gap);
      ctx.fillStyle = T.card; cRR(ctx, x, top, boxW, boxH, 20); ctx.fill();
      ctx.strokeStyle = T.accent; ctx.globalAlpha = k === 'day' ? 0.95 : 0.42; ctx.lineWidth = k === 'day' ? 4 : 2;
      cRR(ctx, x, top, boxW, boxH, 20); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.20; ctx.lineWidth = 1;
      cRR(ctx, x + 8, top + 8, boxW - 16, boxH - 16, 14); ctx.stroke(); ctx.globalAlpha = 1;
      var cx = x + boxW / 2;
      ctx.textAlign = 'center';
      ctx.fillStyle = k === 'day' ? T.accentInk : T.ink2; ctx.font = '800 24px ' + F_SANS;
      ctx.fillText(pn[k] || k, cx, top + 42);
      ctx.fillStyle = T.elem[p.ganElem]; ctx.font = '900 96px ' + F_SERIF;
      ctx.fillText(p.gan, cx, top + 138);
      ctx.font = '800 21px ' + F_SANS;
      ctx.fillText(shortElem(p.ganElem), cx, top + 164);
      ctx.strokeStyle = T.accent; ctx.globalAlpha = .3; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx - 26, top + 177); ctx.lineTo(cx + 26, top + 177); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = T.ink; ctx.font = '900 96px ' + F_SERIF;
      ctx.fillText(p.zhi, cx, top + 266);
      ctx.fillStyle = T.elem[p.zhiElem]; ctx.font = '800 21px ' + F_SANS;
      ctx.fillText(shortElem(p.zhiElem), cx, top + 308);
    });
    ctx.textAlign = 'left';
    L.y.pillars = [top, top + boxH];

    /* ================= 일주 캐릭터 ================= */
    var y = LY.dmLabel;
    ctx.fillStyle = T.accent; ctx.font = '800 24px ' + F_SANS;
    ctx.fillText(P.dayLabel || '', X, y);
    ctx.strokeStyle = T.accent; ctx.globalAlpha = .35; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(X + ctx.measureText(P.dayLabel || '').width + 16, y - 8); ctx.lineTo(W - X, y - 8); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = T.ink; ctx.font = '900 40px ' + F_SERIF;
    tl2.forEach(function (ln, i) { ctx.fillText(ln, X, LY.dmTitle + i * 48); });
    ctx.fillStyle = T.ink2; ctx.font = '600 25px ' + F_SANS;
    pll.forEach(function (ln, i) { ctx.fillText(ln, X, LY.dmPersona + i * 36); });
    L.y.dayMaster = [y, LY.dmEnd];

    /* ================= 오행 바 ================= */
    var yb = LY.elLabel;
    ctx.fillStyle = T.accent; ctx.font = '800 24px ' + F_SANS;
    ctx.fillText(P.elemLabel || '', X, yb);
    ctx.strokeStyle = T.accent; ctx.globalAlpha = .35; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(X + ctx.measureText(P.elemLabel || '').width + 16, yb - 8); ctx.lineTo(W - X, yb - 8); ctx.stroke(); ctx.globalAlpha = 1;
    var tot = chart.totalChars || 8;
    var tx = X + 150, tw = (W - X - 130) - tx, th = 14;
    for (var e = 0; e < 5; e++) {
      var ek = ELEMS[e], cnt = chart.counts[ek] || 0, pct = chart.ratios[ek] || 0;
      var ry = LY.elTop + e * 36;
      ctx.textAlign = 'left';
      ctx.fillStyle = T.elem[ek]; ctx.font = '800 25px ' + F_SANS;
      ctx.fillText(shortElem(ek), X, ry + 20);
      var sw = ctx.measureText(shortElem(ek)).width;
      ctx.fillStyle = T.elem[ek]; ctx.globalAlpha = .55; ctx.font = '700 18px ' + F_SERIF;
      ctx.fillText(ELEM_HANJA[ek], X + sw + 10, ry + 19); ctx.globalAlpha = 1;
      ctx.fillStyle = T.elemBg[ek]; cRR(ctx, tx, ry + 7, tw, th, 7); ctx.fill();
      if (cnt) { ctx.fillStyle = T.elem[ek]; cRR(ctx, tx, ry + 7, Math.max(18, tw * cnt / tot), th, 7); ctx.fill(); }
      ctx.textAlign = 'right'; ctx.fillStyle = T.ink; ctx.font = '800 23px ' + F_SANS;
      ctx.fillText(cnt + ' · ' + pct + '%', W - X, ry + 21);
    }
    ctx.textAlign = 'left';
    L.y.elem = [yb, LY.elEnd];

    /* ================= 2027 정미년 총운 카드 ================= */
    var y27 = LY.y27Top;
    ctx.fillStyle = T.card; cRR(ctx, X, y27, CW, h27, 22); ctx.fill();
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.6; ctx.lineWidth = 2; cRR(ctx, X, y27, CW, h27, 22); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.2; ctx.lineWidth = 1; cRR(ctx, X + 8, y27 + 8, CW - 16, h27 - 16, 16); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.textAlign = 'left'; ctx.fillStyle = T.accentInk; ctx.font = '900 33px ' + F_SERIF;
    ctx.fillText(P.yearLabel || '', ix, y27 + 52);
    var scTxt = String(yf.score);
    var unit = (d.ui || {}).scoreUnit || '';
    ctx.textAlign = 'right'; ctx.font = '800 26px ' + F_SANS; ctx.fillStyle = T.ink2;
    ctx.fillText(unit, ir, y27 + 56);
    var uw = ctx.measureText(unit).width;
    ctx.fillStyle = T.accent; ctx.font = '900 70px ' + F_SERIF;
    ctx.fillText(scTxt, ir - uw - 10, y27 + 62);
    var by = y27 + 78, bw = iw;
    ctx.fillStyle = T.bg; cRR(ctx, ix, by, bw, 12, 6); ctx.fill();
    ctx.fillStyle = T.accent; cRR(ctx, ix, by, Math.max(20, bw * yf.score / 100), 12, 6); ctx.fill();
    var tg2 = (d.tenGodNames || {})[yf.ganSS] || yf.ganSS;
    ctx.textAlign = 'left'; ctx.fillStyle = T.muted; ctx.font = '700 21px ' + F_SANS;
    ctx.fillText(yf.ganZhi + '  ·  ' + tg2, ix, y27 + 122);
    ctx.fillStyle = T.ink2; ctx.font = '600 25px ' + F_SANS;
    yl.forEach(function (ln, i) { ctx.fillText(ln, ix, y27 + 160 + i * 34); });
    L.y.year2027 = [y27, y27 + h27];

    /* ================= 매운맛 한 줄 ================= */
    var yr = LY.roastLabel;
    ctx.fillStyle = T.seal; ctx.font = '800 24px ' + F_SANS;
    ctx.fillText('🔥 ' + (P.roastLabel || ''), X, yr);
    ctx.fillStyle = hexA(T.seal, .12); cRR(ctx, X, LY.roastTop, CW, roastBoxH, 18); ctx.fill();
    ctx.strokeStyle = T.seal; ctx.globalAlpha = .6; ctx.lineWidth = 2; cRR(ctx, X, LY.roastTop, CW, roastBoxH, 18); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = T.ink; ctx.font = '800 28px ' + F_SERIF;
    rl.forEach(function (ln, i) { ctx.fillText(ln, X + 28, LY.roastTop + 46 + i * 40); });
    L.y.roast = [yr, LY.roastTop + roastBoxH];

    /* ================= 하단: 브랜드 + 붉은 낙관 命 ================= */
    var sealSize = 118, sealCx = W - 96 - sealSize / 2, sealCy = H - 104 - sealSize / 2;
    cSeal(ctx, sealCx, sealCy, sealSize, T, -7 * Math.PI / 180, P.sealChar || '命');
    ctx.textAlign = 'left'; ctx.fillStyle = T.accent; ctx.font = '900 30px ' + F_SERIF;
    ctx.fillText(P.titleLine || '', X, H - 144);
    ctx.fillStyle = T.muted; ctx.font = '700 21px ' + F_SANS;
    ctx.fillText('四柱命理  ·  2027 丁未', X, H - 104);
    L.y.seal = [sealCx, sealCy, sealSize];
    L.slack = slack;
    st.posterLayout = L;
    return cv;
  }
  function fitText(ctx, text, maxW) {
    var orig = ctx.font;
    var m = /([\d.]+)px/.exec(orig);
    var size = m ? parseFloat(m[1]) : 22;
    var t = String(text == null ? '' : text);
    while (size > 10 && ctx.measureText(t).width > maxW) {
      size -= 1; ctx.font = orig.replace(/[\d.]+px/, size + 'px');
    }
    return t;
  }

  function posterFilename() {
    var raw = String((st.chart && st.chart.input && st.chart.input.name) || '').trim().replace(/[\\/:*?"<>|\s]+/g, '');
    var base = sec('poster').filename || 'unmyeong-poster.png';
    if (!raw) return base;
    var dot = base.lastIndexOf('.');
    return base.slice(0, dot) + '-' + raw + base.slice(dot);
  }

  function downloadUrl(url, filename) {
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a); a.click();
    setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 400);
  }

  function dataUrlToFile(dataUrl, filename) {
    var parts = dataUrl.split(',');
    var mime = (/:(.*?);/.exec(parts[0]) || [null, 'image/png'])[1];
    var bin = atob(parts[1]);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    try { return new File([bytes], filename, { type: mime }); }
    catch (e) { return null; }
  }

  function openPoster() {
    if (!st.chart || !st.data) return;
    var modal = buildModal();
    var u = sec('poster');
    var img = document.getElementById('v18PosterImg');
    var note = document.getElementById('v18PosterNote');
    var title = document.getElementById('v18PosterModalTitle');
    if (title) title.textContent = u.modalTitle || '';
    if (note) note.textContent = '';
    modal.setAttribute('aria-label', u.modalTitle || '');
    var xb = document.getElementById('v18PosterClose'); if (xb) xb.setAttribute('aria-label', u.closeBtn || '');
    var sb = document.getElementById('v18PosterSave'); if (sb) sb.textContent = u.saveBtn || '';
    var shb = document.getElementById('v18PosterShare'); if (shb) shb.textContent = u.shareBtn || '';
    if (img) img.setAttribute('alt', u.aria || '');
    try {
      var cv = drawPoster();
      st.posterUrl = cv.toDataURL('image/png');
    } catch (e) {
      st.posterUrl = '';
      if (note) note.textContent = u.progress || '';
    }
    if (img && st.posterUrl) img.src = st.posterUrl;
    modal.hidden = false;
    document.documentElement.classList.add('v18-modal-open');
    st.posterOpen = true;
    modal.setAttribute('data-open', '1');
    var closeBtn = document.getElementById('v18PosterClose');
    if (closeBtn) { try { closeBtn.focus({ preventScroll: true }); } catch (e) {} }
    if (st.modalKeyHandler) document.removeEventListener('keydown', st.modalKeyHandler, true);
    st.modalKeyHandler = function (e) {
      if (e.key === 'Escape' && st.posterOpen) { e.preventDefault(); closePoster(); }
    };
    document.addEventListener('keydown', st.modalKeyHandler, true);
    return st.posterUrl;
  }

  function closePoster() {
    var modal = document.getElementById('v18PosterModal');
    if (!modal) return;
    modal.hidden = true;
    modal.removeAttribute('data-open');
    document.documentElement.classList.remove('v18-modal-open');
    st.posterOpen = false;
    if (st.modalKeyHandler) { document.removeEventListener('keydown', st.modalKeyHandler, true); st.modalKeyHandler = null; }
    var btn = document.getElementById('v18PosterBtn');
    if (btn) { try { btn.focus({ preventScroll: true }); } catch (e) {} }
  }

  function savePoster() {
    if (!st.posterUrl) {
      try { st.posterUrl = drawPoster().toDataURL('image/png'); } catch (e) { return false; }
    }
    downloadUrl(st.posterUrl, posterFilename());
    var note = document.getElementById('v18PosterNote');
    if (note) note.textContent = sec('poster').savedToast || '';
    return true;
  }

  function sharePoster() {
    var u = sec('poster');
    var note = document.getElementById('v18PosterNote');
    var raw = String((st.chart && st.chart.input && st.chart.input.name) || '').trim();
    var title = raw ? fmt(u.shareTitleFmt || '', { name: raw }) : (u.shareTitleAnon || '');
    var text = raw ? fmt(u.shareTextFmt || '', { name: raw }) : (u.shareTextAnon || '');
    var file = st.posterUrl ? dataUrlToFile(st.posterUrl, posterFilename()) : null;
    var nav = window.navigator || {};
    if (nav.share && nav.canShare && file && nav.canShare({ files: [file] })) {
      try {
        var pr = nav.share({ files: [file], title: title, text: text });
        if (pr && pr.then) pr.then(function () { if (note) note.textContent = ''; }).catch(function () {});
        return 'shared';
      } catch (e) {}
    }
    savePoster();
    if (note) note.textContent = u.shareFallback || '';
    return 'downloaded';
  }

  /* ============================================================
     렌더 / 정리 / 훅
     ============================================================ */
  function cleanup() {
    stopDemo();
    clearTimeout(st.unrollTimer); st.unrollTimer = 0;
    clearTimeout(st.openPoll); st.openPoll = 0;
    clearTimeout(st.ioTimer); st.ioTimer = 0;
    if (st.radarRaf) { cancelAnimationFrame(st.radarRaf); st.radarRaf = 0; }
    if (st.io) { try { st.io.disconnect(); } catch (e) {} }
    if (st.mo) { try { st.mo.disconnect(); } catch (e) {} st.mo = null; }
    for (var i = 0; i < st.flipTimers.length; i++) clearTimeout(st.flipTimers[i]);
    st.flipTimers = [];
    st.activeIdx = -1; st.activeSrc = ''; st.voiceDriving = false; st.selected = -1;
    st.posterUrl = '';
    if (st.posterOpen) closePoster();
  }

  function buildFxWrap() {
    var panel = document.getElementById('tab-chart');
    if (!panel) return null;
    var old = document.getElementById('v18FxWrap');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var wrap = document.createElement('div');
    wrap.id = 'v18FxWrap';
    wrap.className = 'v18-fx-wrap' + (st.reduce ? ' v18-reduced' : '');
    wrap.innerHTML = radarHtml() + deckHtml() + posterHtml();
    panel.insertBefore(wrap, panel.firstChild);
    for (var i = 0; i < st.flipped.length; i++) {
      (function (idx) {
        var card = document.getElementById('v18Card' + idx);
        if (card) card.addEventListener('click', function () { flipCard(idx); });
      })(i);
    }
    var fa = document.getElementById('v18DeckFlipAll');
    if (fa) fa.addEventListener('click', function () { flipAll(); });
    var pb = document.getElementById('v18PosterBtn');
    if (pb) pb.addEventListener('click', function () { openPoster(); });
    return wrap;
  }

  function onRender(chart, lang) {
    st.lang = (typeof lang === 'string' && LANGS.indexOf(lang) >= 0) ? lang : langNow();
    st.reduce = reduceMQ();
    st.chart = chart || null;
    cleanup();
    st.rendered++;
    st.flipped = [false, false, false];
    st.radarDone = false;
    if (!st.chart) { st.data = null; return; }
    st.data = buildData(st.chart);
    st.data.planLines = buildPlanLines();
    insertScrollCard();
    var v17 = V17();
    if (v17 && v17.voice && v17.voice.mount) v17.voice.mount();
    buildFxWrap();
    bindVoiceObserver();
    updateDeckUi();
    var openingNow = !!(window.UnmyeongV16 && window.UnmyeongV16.isOpening && window.UnmyeongV16.isOpening());
    if (st.reduce) {
      scheduleScrollUnroll(0);
      setupRadarObserver();
    } else if (openingNow) {
      /* v16 오프닝(약 1.6초)이 걷힌 뒤에 두루마리 펼침 — 가려진 채 지나가지 않게 */
      waitOpeningThenUnroll();
    } else {
      scheduleScrollUnroll(380);
      /* showResult 의 window.scrollTo(0,0) 뒤에 관찰 시작 */
      clearTimeout(st.ioTimer);
      st.ioTimer = setTimeout(setupRadarObserver, 140);
    }
  }

  function waitOpeningThenUnroll() {
    clearTimeout(st.openPoll);
    var start = Date.now();
    function chk() {
      var opening = window.UnmyeongV16 && window.UnmyeongV16.isOpening && window.UnmyeongV16.isOpening();
      if (opening && Date.now() - start < 4500) { st.openPoll = setTimeout(chk, 80); return; }
      st.openPoll = 0;
      scheduleScrollUnroll(240);
      setupRadarObserver();
    }
    st.openPoll = setTimeout(chk, 80);
  }

  function onLang(lang) {
    if (typeof lang === 'string' && LANGS.indexOf(lang) >= 0) st.lang = lang;
  }

  function onLeave() {
    cleanup();
  }

  /* ============================================================
     상태 조회 (QA·디버그)
     ============================================================ */
  function scrollState() {
    var sc = document.getElementById('v18Scroll');
    var lines = $$('.v18-line');
    var items = lines.map(function (el) {
      var r = el.getBoundingClientRect();
      return {
        i: Number(el.getAttribute('data-i')), clip: el.getAttribute('data-clip'), kind: el.getAttribute('data-kind'),
        text: (el.querySelector('.v18-lt') || {}).textContent || '',
        tag: (el.querySelector('.v18-lt-tag') || {}).textContent || '',
        active: el.classList.contains('is-active'), brush: el.classList.contains('is-brush'), selected: el.classList.contains('is-selected'),
        top: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width)
      };
    });
    var paper = document.querySelector('.v18-paper');
    var pin = document.querySelector('.v18-paper-in');
    var card = document.getElementById('v18ScrollCard');
    var bar = document.getElementById('v18VoiceBar');
    var rb = bar ? bar.getBoundingClientRect() : null;
    var cb = card ? card.getBoundingClientRect() : null;
    return {
      present: !!card, lines: items, lineCount: items.length,
      state: sc ? sc.getAttribute('data-state') : null,
      unrolled: !!(sc && sc.classList.contains('is-unrolled')),
      active: sc ? Number(sc.getAttribute('data-active')) : -1,
      src: sc ? sc.getAttribute('data-src') : '',
      voiceCur: sc ? sc.getAttribute('data-voice-cur') : null,
      selected: sc ? (sc.getAttribute('data-selected') || '') : '',
      selectedLines: $$('.v18-line.is-selected').length,
      selectedSrc: sc ? (sc.getAttribute('data-selected-src') || '') : '',
      voiceBar: !!bar,
      voiceBarBuilt: !!(bar && bar.getAttribute('data-built') === '1'),
      voiceBarInCard: !!(bar && bar.closest && bar.closest('#v18ScrollCard') === card),
      voiceBarH: rb ? Math.round(rb.height) : 0,
      voiceBarTop: rb ? Math.round(rb.top) : -1,
      dupVoiceCards: document.querySelectorAll('#v17VoiceCard').length,
      dupScriptBoxes: document.querySelectorAll('#v17VoiceLines, .vv-lines, #v17VoiceNow, #v17VoiceStatus').length,
      replayBtn: !!document.getElementById('v18ScrollReplay'),
      statusEl: !!document.getElementById('v18ScrollStatus'),
      chipBadge: !!document.querySelector('#v18ScrollCard .v18-chip'),
      cardText: card ? card.textContent.replace(/\s+/g, ' ').trim() : '',
      cardH: cb ? Math.round(cb.height) : 0, cardTop: cb ? Math.round(cb.top) : -1,
      cardsInResult: $$('#viewResult #v18ScrollCard').length,
      demoOn: st.demoOn,
      unrollCount: sc ? Number(sc.getAttribute('data-unroll-count') || 0) : 0,
      reduced: st.reduce,
      paperH: paper ? Math.round(paper.getBoundingClientRect().height) : 0,
      innerH: pin ? Math.round(pin.getBoundingClientRect().height) : 0,
      paperRows: paper ? getComputedStyle(paper).gridTemplateRows : '',
      status: (document.getElementById('v18ScrollStatus') || {}).textContent || '',
      cls: sc ? sc.className : ''
    };
  }
  function radarState() {
    var card = document.getElementById('v18RadarCard');
    var poly = document.getElementById('v18RadarArea');
    return {
      present: !!card,
      progress: card ? Number(card.getAttribute('data-progress')) : 0,
      anim: card ? card.getAttribute('data-anim') : '',
      points: poly ? poly.getAttribute('points') : '',
      fractions: st.radarFinal || radarFractions(),
      counts: (st.data && st.data.counts) || {},
      ratios: (st.data && st.data.ratios) || {},
      strong: (st.data && st.data.er) ? st.data.er.strong : '', weak: (st.data && st.data.er) ? st.data.er.weak : '',
      orbs: $$('#v18Orbs .v18-orb').map(function (el) {
        return { elem: el.getAttribute('data-elem'), count: Number(el.getAttribute('data-count')), pct: Number(el.getAttribute('data-pct')),
          badge: el.getAttribute('data-badge'), cls: el.className, text: el.textContent.replace(/\s+/g, ' ').trim() };
      }),
      labels: $$('#v18RadarLabels text, .v18-radar-label').map(function (t) { return t.textContent; }),
      tip: (document.getElementById('v18RadarTip') || {}).textContent || '',
      top: card ? Math.round(card.getBoundingClientRect().top) : -1,
      inTabChart: !!(card && card.closest && card.closest('#tab-chart')),
      svgViewBox: (document.getElementById('v18RadarSvg') || { getAttribute: function () { return ''; } }).getAttribute('viewBox')
    };
  }
  function deckState() {
    var card = document.getElementById('v18DeckCard');
    var cards = $$('.v18-fcard').map(function (el) {
      var inner = el.querySelector('.v18-fcard-in');
      var cs = inner ? getComputedStyle(inner) : null;
      return {
        i: Number(el.getAttribute('data-slot')), key: el.getAttribute('data-key'),
        flipped: el.classList.contains('is-flipped'), pressed: el.getAttribute('aria-pressed'),
        label: el.getAttribute('aria-label'),
        transform: cs ? cs.transform : '',
        backGlyph: (el.querySelector('.v18-back-seal') || {}).textContent || '',
        backCenter: (el.querySelector('.v18-back-center') || {}).textContent || '',
        frontScore: (el.querySelector('.v18-front-score b') || {}).textContent || '',
        frontLevel: (el.querySelector('.v18-front-level') || {}).textContent || '',
        frontTitle: (el.querySelector('.v18-front-title') || {}).textContent || '',
        sparksOn: !!el.querySelector('.v18-sparks.is-on')
      };
    });
    var reveals = $$('.v18-reveal').map(function (el) {
      return { i: Number(el.getAttribute('data-slot')), key: el.getAttribute('data-key'), hidden: el.hidden, level: el.getAttribute('data-level'),
        score: (el.querySelector('.v18-reveal-score b') || {}).textContent || '', text: (el.querySelector('.v18-reveal-text') || {}).textContent || '' };
    });
    return {
      present: !!card, flipped: st.flipped.slice(), flippedCount: card ? Number(card.getAttribute('data-flipped')) : 0,
      cards: cards, reveals: reveals,
      flipAllText: (document.getElementById('v18DeckFlipAll') || {}).textContent || '',
      flipAllPressed: (document.getElementById('v18DeckFlipAll') || { getAttribute: function () { return null; } }).getAttribute('aria-pressed'),
      emptyHidden: (document.getElementById('v18DeckEmpty') || {}).hidden,
      data: st.data ? st.data.cards : null, levels: st.data ? st.data.levels : null,
      sub: (document.querySelector('.v18-deck-sub') || {}).textContent || ''
    };
  }
  function posterState() {
    var modal = document.getElementById('v18PosterModal');
    var img = document.getElementById('v18PosterImg');
    var cv = null;
    try { if (st.posterOpen && st.posterUrl) cv = drawPoster(); } catch (e) {}
    var px = null;
    if (cv) {
      try {
        var ctx = cv.getContext('2d');
        var d = ctx.getImageData(0, 0, cv.width, cv.height).data;
        var nonBg = 0, gold = 0, red = 0, dark = 0, sampled = 0;
        var Th = THEMES[st.lang] || THEMES.ko;
        function rgbOf(hex) { var h = hex.replace('#', ''); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
        var A = rgbOf(Th.accent), Sn = rgbOf(Th.seal);
        function near(r, g, b, c, tol) { return Math.abs(r - c[0]) + Math.abs(g - c[1]) + Math.abs(b - c[2]) <= tol; }
        for (var i = 0; i < d.length; i += 4 * 97) {
          sampled++;
          var r = d[i], g = d[i + 1], b = d[i + 2];
          var lum = (r + g + b) / 3;
          if (lum < 40) dark++;
          if (near(r, g, b, A, 96)) gold++;
          if (near(r, g, b, Sn, 72)) red++;
          if (lum > 60) nonBg++;
        }
        px = { w: cv.width, h: cv.height, sampled: sampled, darkRatio: +(dark / sampled).toFixed(3), goldRatio: +(gold / sampled).toFixed(4), redRatio: +(red / sampled).toFixed(4), brightRatio: +(nonBg / sampled).toFixed(3), accentHex: Th.accent, sealHex: Th.seal };
      } catch (e) {}
    }
    return {
      present: !!document.getElementById('v18PosterCard'), btn: (document.getElementById('v18PosterBtn') || {}).textContent || '',
      open: st.posterOpen, modalHidden: modal ? modal.hidden : null,
      urlPrefix: st.posterUrl ? st.posterUrl.slice(0, 22) : '', urlLen: st.posterUrl.length,
      imgSrcPrefix: img ? String(img.src || '').slice(0, 22) : '', imgComplete: img ? img.complete : false, imgNaturalW: img ? img.naturalWidth : 0, imgNaturalH: img ? img.naturalHeight : 0,
      note: (document.getElementById('v18PosterNote') || {}).textContent || '',
      px: px, layout: st.posterLayout, filename: posterFilename(), layoutY: st.posterLayout ? st.posterLayout.y : null,
      modalTitle: (document.getElementById('v18PosterModalTitle') || {}).textContent || '',
      saveText: (document.getElementById('v18PosterSave') || {}).textContent || '',
      shareText: (document.getElementById('v18PosterShare') || {}).textContent || ''
    };
  }

  /* init: 없음( onRender 로만 동작 ) — 전역 노출 */
  window.UnmyeongV18 = {
    onRender: onRender, onLang: onLang, onLeave: onLeave,
    scroll: { replay: replayScroll, state: scrollState, setActive: setScrollActive },
    radar: { play: startRadarAnim, state: radarState },
    deck: { flip: flipCard, flipAll: flipAll, state: deckState },
    poster: { open: openPoster, close: closePoster, save: savePoster, share: sharePoster, draw: drawPoster, state: posterState,
      dataUrl: function () { if (!st.posterUrl) { try { st.posterUrl = drawPoster().toDataURL('image/png'); } catch (e) {} } return st.posterUrl; } },
    data: function () { return st.data; },
    buildData: function (chart) { return buildData(chart); },
    __state: st
  };
})();
