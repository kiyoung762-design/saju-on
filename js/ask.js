/* ============================================================
   운명(運命) v12 — 신당 한 줄 문답 (점사 질문) 엔진
   · 외부 LLM·서버 없이, 실제 사주 원국(60갑자 일주·오행·십신·신살·
     11대 총운 점수·2027 1~12월 월운·현재 대운)으로 즉시 답한다.
   · 같은 사주 + 같은 질문 = 항상 100% 같은 답 (Math.random 0)
   · 죽음·중병·형벌 단정 문구 없음.
   ============================================================ */
(function () {
  'use strict';
  var S = window.UnmyeongSaju;
  var LANGS = ['ko', 'en', 'ja', 'hi'];
  var CATS = ['docs', 'business', 'move', 'money', 'love', 'people', 'dispute', 'health', 'study', 'travel', 'family', 'timing', 'self', 'overall'];
  var CAT_ICO = {
    docs: '📜', business: '⚒', move: '🧭', money: '💰', love: '❤', people: '🤝', dispute: '⚖',
    health: '🩺', study: '🎓', travel: '✈', family: '🏠', timing: '📅', self: '🪞', overall: '🔮'
  };
  var SCORE_KEY = {
    docs: 'docs', business: 'business', move: 'move', money: 'money', love: 'love', people: 'benefactor',
    dispute: 'dispute', health: 'health', study: 'study', travel: 'travel', family: 'family'
  };
  var ALL_KEYS = ['money', 'business', 'docs', 'love', 'health', 'travel', 'study', 'benefactor', 'move', 'family', 'dispute'];
  var VERDICT_EMOJI = { good: '🟢', mid: '🟡', stop: '🔴' };
  var MAX_HISTORY = 5;

  var state = { current: null, history: [] };
  var rerenderCb = null;
  var bound = false;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function fmt(tpl, vars) { return String(tpl == null ? '' : tpl).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] !== undefined && vars[k] !== null ? vars[k] : m; }); }
  function clampScore(n) { return Math.max(24, Math.min(97, Math.round(n))); }
  function cleanText(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function curLang() { var l = document.documentElement.getAttribute('data-lang'); return LANGS.indexOf(l) >= 0 ? l : 'ko'; }
  function pack(lang) { var A = window.UNMYEONG_ASK || {}; return A[lang] || A.en || A.ko || {}; }
  function monthName(lang, n) { var P = pack(lang); var arr = P.monthNames || []; return arr[(n - 1) % 12] || String(n); }

  /* ---------- 의도 분류 (4개 언어 키워드 통합, 가중치 합산) ---------- */
  function norm(s) { return cleanText(s).toLowerCase(); }
  function classify(text) {
    var q = norm(text);
    var scores = {};
    CATS.forEach(function (c) { scores[c] = 0; });
    if (!q) return { cat: null, scores: scores };
    LANGS.forEach(function (l) {
      var P = pack(l); var kw = P.kw || {};
      CATS.forEach(function (cid) {
        var arr = kw[cid] || [];
        for (var i = 0; i < arr.length; i++) {
          var parts = String(arr[i]).split('^');
          var term = norm(parts[0]);
          var w = parts.length > 1 ? (parseFloat(parts[1]) || 1) : 1;
          if (term && q.indexOf(term) >= 0) scores[cid] += w;
        }
      });
    });
    var best = null, bestScore = 0;
    CATS.forEach(function (cid) { if (scores[cid] > bestScore) { bestScore = scores[cid]; best = cid; } });
    if (!best) best = 'overall';
    return { cat: best, scores: scores, top: bestScore };
  }

  /* ---------- 사주 원국 → 답변 변수 ---------- */
  function buildCtx(chart, lang, fs) {
    var D = (window.UNMYEONG_DATA || {})[lang] || (window.UNMYEONG_DATA || {}).en || {};
    var U = (window.UNMYEONG_ULTRA || {})[lang] || {};
    var ui = D.ui || {};
    var P = pack(lang);
    var a = chart.analysis;
    var day = chart.pillars.day;
    var gz = day.gan + day.zhi;
    var g60 = (U.g60 || {})[gz] || {};
    var st = S.tenGodStats(chart);
    var yf = S.yearFortune(chart, 2027);
    var dy = S.dayunPlan(chart);
    var ssList = S.sinsalOf(chart).list || [];
    var monthNames = P.monthNames || [];
    var ds = D.elems || {};
    function elem(e) { return (ds[e] && ds[e].name) || e; }
    function god(g) { return (D.tenGodNames && D.tenGodNames[g]) || g; }
    var GN = { '비겁': ui.groupPeer || '비겁', '식상': ui.groupOutput || '식상', '재성': ui.groupWealth || '재성', '관성': ui.groupOfficer || '관성', '인성': ui.groupResource || '인성' };
    function grp(g) { return GN[g] || g; }
    function elemsOf(arr) { return (arr || []).map(elem).join(' · '); }
    var ssNames = ssList.map(function (x) { return ((U.sinsal || {})[x.id] && U.sinsal[x.id].name) || x.id; });
    var sum = 0; ALL_KEYS.forEach(function (k) { sum += (fs[k] || 0); });
    var overallScore = clampScore(Math.round(sum / ALL_KEYS.length));
    var spread = 0; S.ELEMS.forEach(function (e) { spread += Math.abs((chart.ratios[e] || 0) - 20); });
    var topGroup = st.topGroups[0];
    var selfScore = clampScore(52 + (a.hasLacking ? -6 : 6) + (a.excess.length ? -6 : 4) + (chart.counts[a.yongsin] >= 2 ? 8 : 0) + ((fs.gc && fs.gc[topGroup] >= 3) ? 8 : 0) + 2 - Math.round(spread / 10));
    var yongCnt = chart.counts[a.yongsin] || 0;
    var excess = elemsOf(a.excess) || P.ui.none;
    var lack = elemsOf(a.lacking) || P.ui.none;
    var sinsalText = ssNames.join(' · ') || P.ui.sinsalNone;
    var dyFav = dy ? (P.ui.dyFav[dy.fav] || P.ui.dyFav.mid) : '';
    var dyLine = dy ? (P.ui.dyLine[dy.fav] || P.ui.dyLine.mid) : '';
    var vars = {
      alias: g60.alias || gz, gz: gz,
      dayZhi: day.zhi, dayElem: elem(chart.dayElem),
      strength: a.strength === 'strong' ? ui.strengthStrong : ui.strengthWeak,
      yong: elem(a.yongsin), hui: elem(a.huisin), gis: elem(a.gisin), yongCnt: yongCnt,
      gcBi: fs.gc['비겁'], gcSik: fs.gc['식상'], gcJae: fs.gc['재성'], gcGwan: fs.gc['관성'], gcIn: fs.gc['인성'],
      gcSpouse: fs.gc[fs.spouseGroup] || 0,
      cntMu: chart.counts['목'], cntHwa: chart.counts['화'], cntTo: chart.counts['토'], cntGeum: chart.counts['금'], cntSu: chart.counts['수'],
      wealth: elem(fs.wealthElem), wealthCnt: chart.counts[fs.wealthElem] || 0,
      officer: elem(fs.officerElem), officerCnt: chart.counts[fs.officerElem] || 0,
      resource: elem(fs.resourceElem), resourceCnt: chart.counts[fs.resourceElem] || 0,
      output: elem(fs.outputElem), outputCnt: chart.counts[fs.outputElem] || 0,
      peer: elem(chart.dayElem), peerCnt: chart.counts[chart.dayElem] || 0,
      spouse: elem(fs.spouseElem), spouseGroup: grp(fs.spouseGroup), spouseCnt: chart.counts[fs.spouseElem] || 0,
      excess: excess, lack: lack, none: P.ui.none,
      topGod: god(st.topGods[0]), topGroup: grp(topGroup),
      yima: fs.yima, guiin: fs.guiin, blossoms: fs.blossoms,
      docsHe: fs.docsHe, docsClash: fs.docsClash, loveHe: fs.loveHe, loveClash: fs.loveClash,
      stShang: st.gods['상관'] || 0, stGeop: st.gods['겁재'] || 0, stPyeonGwan: st.gods['편관'] || 0,
      stJeongGwan: st.gods['정관'] || 0, stJeongIn: st.gods['정인'] || 0,
      sinsal: sinsalText,
      year27: yf.score, y27ss: god(yf.ganSS), y27zhi: god(yf.zhiSS),
      dyGz: dy ? dy.ganZhi : '', dySs: dy ? god(dy.ganSS) : '', dyFav: dyFav, dyLine: dyLine,
      dyLeft: dy ? dy.yearsLeft : 0, dyNextGz: (dy && dy.next) ? dy.next.ganZhi : '', dyNextYear: (dy && dy.next) ? dy.next.year : '',
      age: chart.daYun ? chart.daYun.nowAge : ''
    };
    return { chart: chart, lang: lang, fs: fs, D: D, U: U, ui: ui, P: P, yf: yf, dy: dy, st: st, vars: vars, overallScore: overallScore, selfScore: selfScore, months: S.months2027(chart) };
  }

  function scoreFor(cat, ctx) {
    if (cat === 'timing') return ctx.yf.score;
    if (cat === 'overall') return ctx.overallScore;
    if (cat === 'self') return ctx.selfScore;
    var k = SCORE_KEY[cat];
    return (k && ctx.fs[k]) || 60;
  }
  function verdictOf(score) { return score >= 68 ? 'good' : (score >= 55 ? 'mid' : 'stop'); }

  /* ---------- 2027 월운 — 질문 주제에 맞춘 월별 보정 ---------- */
  function catMonthScore(m, cat, chart) {
    var a = chart.analysis, yong = a.yongsin, hui = a.huisin, gis = a.gisin;
    var s = m.score, g = m.group;
    if (cat === 'money') { if (g === '재성') s += 8; if (g === '비겁') s -= 5; }
    else if (cat === 'business') { if (g === '관성' || g === '식상') s += 6; if (g === '비겁') s -= 3; }
    else if (cat === 'docs') { if (g === '인성' || g === '관성') s += 6; if (m.stemClash) s -= 4; }
    else if (cat === 'love') { if (m.he) s += 8; if (g === '식상' || g === '인성') s += 4; if (m.clash) s -= 10; if (m.harm) s -= 4; }
    else if (cat === 'people') { if (g === '인성') s += 6; if (g === '관성') s += 3; }
    else if (cat === 'dispute') { if (g === '관성' || g === '인성') s += 5; if (g === '식상' || g === '비겁') s -= 5; if (m.clash) s -= 6; }
    else if (cat === 'health') { if (g === '인성') s += 5; if (m.clash) s -= 8; if (m.harm) s -= 4; if (m.he) s += 4; }
    else if (cat === 'study') { if (g === '인성') s += 8; if (g === '식상') s += 3; }
    else if (cat === 'travel') { if (g === '식상' || g === '관성') s += 5; if (m.he) s += 5; if (m.clash) s -= 4; if ('寅申巳亥'.indexOf(m.zhi) >= 0) s += 6; }
    else if (cat === 'family') { if (m.he) s += 6; if (g === '재성' || g === '인성') s += 4; if (m.clash) s -= 6; }
    else if (cat === 'self') { if (m.ganElem === yong || m.zhiElem === yong) s += 8; if (m.ganElem === hui || m.zhiElem === hui) s += 4; if (m.ganElem === gis || m.zhiElem === gis) s -= 6; }
    else if (cat === 'overall') { if (m.ganElem === yong || m.zhiElem === yong) s += 4; if (m.clash) s -= 5; }
    return s;
  }
  function catMonths(cat, ctx) {
    var ranked = ctx.months.map(function (m) { return { m: m, s: catMonthScore(m, cat, ctx.chart), n: m.monthNum }; })
      .sort(function (x, y) { return y.s - x.s || x.n - y.n; });
    var good = [ranked[0], ranked[1]];
    var warn = ranked[ranked.length - 1];
    return { good: good, warn: warn };
  }

  /* ---------- 답변 생성 (결정론) ---------- */
  function build(chart, cat, lang, fs) {
    if (CATS.indexOf(cat) < 0) cat = 'overall';
    var ctx = buildCtx(chart, lang, fs);
    var P = ctx.P, u = P.ui, catDef = (P.cats || {})[cat] || {};
    var score = scoreFor(cat, ctx);
    var verdict = verdictOf(score);
    var cm = catMonths(cat, ctx);
    var vars = {};
    Object.keys(ctx.vars).forEach(function (k) { vars[k] = ctx.vars[k]; });
    vars.score = score;
    vars.cat = catDef.name || cat;
    vars.goodM1 = monthName(lang, cm.good[0].n);
    vars.goodM2 = monthName(lang, cm.good[1].n);
    vars.warnM = monthName(lang, cm.warn.n);
    vars.verdict = (u.verdicts && u.verdicts[verdict]) || verdict;
    var verdictLine = (u.verdictLine && u.verdictLine[verdict]) || '';
    var headline = (catDef.headline && catDef.headline[verdict]) || '';
    var evidence = fmt(catDef.ev || '', vars);
    var timingSentence = fmt(u.timing || '', vars);
    var dySentence = fmt(u.dy || '', vars);
    var doLine = fmt(catDef.do || '', vars);
    var anchor = fmt(u.anchor || '', vars);
    var join = P.join !== undefined ? P.join : ' ';
    var body = [evidence, verdictLine, timingSentence, dySentence].filter(function (x) { return x; }).join(join);
    return {
      cat: cat, catName: catDef.name || cat, ico: CAT_ICO[cat] || '🔮',
      score: score, verdict: verdict, verdictEmoji: VERDICT_EMOJI[verdict],
      verdictLabel: (u.verdicts && u.verdicts[verdict]) || '',
      headline: headline, anchor: anchor, body: body, doLabel: u.doLabel || '', doLine: doLine,
      goodMonths: [cm.good[0].n, cm.good[1].n], warnMonth: cm.warn.n,
      goodM1: vars.goodM1, goodM2: vars.goodM2, warnM: vars.warnM,
      timingGoodLabel: u.timingGoodLabel || '', timingWarnLabel: u.timingWarnLabel || '',
      badge: u.badge || '', qMark: u.qMark || 'Q.', scoreUnit: u.scoreUnit || '',
      vars: vars, ctx: ctx
    };
  }

  /* ---------- 렌더 ---------- */
  function jumpHtml(lang) {
    var P = pack(lang); var u = P.ui || {};
    if (!P.ui) return '';
    return '<button type="button" class="ask-jump" id="askJump">' +
      '<span class="aj-ico" aria-hidden="true">💬</span>' +
      '<span class="aj-txt"><b>' + esc(u.jumpTitle) + '</b><small>' + esc(u.jumpSub) + '</small></span>' +
      '<span class="aj-go">' + esc(u.jumpGo) + '</span>' +
    '</button>';
  }

  function heroHtml(ctx, curQ) {
    var u = ctx.P.ui || {};
    var chips = (ctx.P.chips || []).map(function (q, i) {
      var on = state.current && state.current.chip === i;
      return '<button type="button" class="ask-chip' + (on ? ' is-on' : '') + '" data-chip="' + i + '"' + (on ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + esc(q) + '</button>';
    }).join('');
    return '<section class="card ask-hero" id="askHero">' +
      '<div class="ask-hero-top">' +
        '<div class="ask-hero-titles">' +
          '<p class="ask-eyebrow"><span class="ask-badge">✦ ' + esc(u.badge) + '</span></p>' +
          '<h2 class="card-title ask-title">' + esc(u.title) + '<span class="hanja">' + esc(u.sub) + '</span></h2>' +
        '</div>' +
        '<span class="seal ask-seal" aria-hidden="true"><span>占</span></span>' +
      '</div>' +
      '<p class="ask-lead">' + esc(u.lead) + '</p>' +
      '<form class="ask-form" id="askForm" novalidate autocomplete="off">' +
        '<label class="ask-sr" for="askInput">' + esc(u.inputAria) + '</label>' +
        '<div class="ask-input-row">' +
          '<input id="askInput" class="input ask-input" type="text" maxlength="120" autocomplete="off" placeholder="' + esc(u.ph) + '" value="' + esc(curQ || '') + '" aria-label="' + esc(u.inputAria) + '">' +
          '<button type="submit" class="btn-primary ask-submit" id="askSubmit"><span class="ask-sub-ico" aria-hidden="true">🔮</span><span>' + esc(u.submit) + '</span></button>' +
        '</div>' +
        '<p class="ask-err" id="askErr" role="alert" hidden>' + esc(u.emptyErr) + '</p>' +
      '</form>' +
      '<div class="ask-chips-block">' +
        '<p class="ask-chips-title">' + esc(u.chipsTitle) + '</p>' +
        '<div class="ask-chips">' + chips + '</div>' +
      '</div>' +
    '</section>';
  }

  function emptyHtml(ctx) {
    var u = ctx.P.ui || {};
    var teaser = fmt(u.emptyChart || '', ctx.vars);
    return '<section class="card ask-empty" id="askEmpty">' +
      '<span class="ask-stamp ask-stamp-soft" aria-hidden="true">占</span>' +
      '<h3 class="ask-empty-title">' + esc(u.emptyTitle) + '</h3>' +
      '<p class="ask-empty-body">' + esc(u.emptyBody) + '</p>' +
      '<p class="ask-empty-chart">' + esc(teaser) + '</p>' +
    '</section>';
  }

  function answerHtml(ans, questionText) {
    var goodTxt = esc(ans.goodM1) + ' · ' + esc(ans.goodM2);
    return '<section class="card ask-answer v-' + ans.verdict + '" id="askAnswer" data-cat="' + esc(ans.cat) + '" data-verdict="' + ans.verdict + '" data-score="' + ans.score + '" data-good="' + ans.goodMonths.join(',') + '" data-warn="' + ans.warnMonth + '" aria-live="polite">' +
      '<span class="ask-stamp" aria-hidden="true">占</span>' +
      '<div class="ask-ans-top">' +
        '<span class="ask-cat"><span class="ask-cat-ico" aria-hidden="true">' + ans.ico + '</span>' + esc(ans.catName) + '</span>' +
        '<span class="ask-verdict">' + esc(ans.verdictLabel) + '</span>' +
        '<span class="ask-badge ask-badge-ans">✦ ' + esc(ans.badge) + '</span>' +
      '</div>' +
      '<p class="ask-q"><b class="ask-q-mark">' + esc(ans.qMark) + '</b><span>' + esc(questionText) + '</span></p>' +
      '<h3 class="ask-headline">' + esc(ans.headline) + '</h3>' +
      '<div class="ask-score-row">' +
        '<div class="ask-meter" aria-hidden="true"><i style="width:' + ans.score + '%"></i></div>' +
        '<span class="ask-score"><b>' + ans.score + '</b><small>' + esc(ans.scoreUnit) + '</small></span>' +
      '</div>' +
      '<p class="ask-anchor">' + esc(ans.anchor) + '</p>' +
      '<p class="ask-body">' + esc(ans.body) + '</p>' +
      '<div class="ask-timing">' +
        '<span class="ask-time good"><em>✦ ' + esc(ans.timingGoodLabel) + '</em><b>' + goodTxt + '</b></span>' +
        '<span class="ask-time warn"><em>⚠ ' + esc(ans.timingWarnLabel) + '</em><b>' + esc(ans.warnM) + '</b></span>' +
      '</div>' +
      '<div class="ask-do"><b>' + esc(ans.doLabel) + '</b><p>' + esc(ans.doLine) + '</p></div>' +
    '</section>';
  }

  function histHtml(ctx) {
    var u = ctx.P.ui || {};
    var items = state.history.map(function (ent, i) {
      var ans = build(ctx.chart, ent.cat, ctx.lang, ctx.fs);
      var qText = ent.chip !== null && ent.chip !== undefined ? ((ctx.P.chips || [])[ent.chip] || ent.q) : ent.q;
      var on = state.current === ent;
      return '<button type="button" class="ask-hist-item' + (on ? ' is-current' : '') + '" data-i="' + i + '" data-cat="' + esc(ent.cat) + '" data-verdict="' + ans.verdict + '">' +
        '<span class="ah-emoji" aria-hidden="true">' + ans.verdictEmoji + '</span>' +
        '<span class="ah-q">' + esc(qText) + '</span>' +
        '<span class="ah-meta">' + esc(ans.catName) + ' · <b>' + ans.score + '</b>' + esc(u.scoreUnit || '') + '</span>' +
      '</button>';
    }).join('');
    return '<section class="card ask-hist" id="askHist" data-count="' + state.history.length + '">' +
      '<div class="ask-hist-head"><h3 class="ask-hist-title">' + esc(u.historyTitle) + '</h3><span class="ask-hist-note">' + esc(u.historyNote) + '</span></div>' +
      '<div class="ask-hist-list">' + (items || '<p class="ask-hist-empty">' + esc(u.historyEmpty) + '</p>') + '</div>' +
    '</section>';
  }

  function tabHtml(chart, lang, fs) {
    if (!chart || !fs || !S) return '';
    var ctx = buildCtx(chart, lang, fs);
    var cur = state.current;
    var curQ = '';
    var inputVal = '';
    if (cur) {
      curQ = cur.chip !== null && cur.chip !== undefined ? ((ctx.P.chips || [])[cur.chip] || cur.q) : cur.q;
      if (cur.chip === null || cur.chip === undefined) inputVal = cur.q;
    }
    var ansBlock;
    if (cur) {
      var ans = build(chart, cur.cat, lang, fs);
      ansBlock = answerHtml(ans, curQ);
    } else {
      ansBlock = emptyHtml(ctx);
    }
    return '<div class="ask-layout" data-lang="' + esc(lang) + '">' + heroHtml(ctx, inputVal) + ansBlock + histHtml(ctx) + '</div>';
  }

  /* ---------- 상호작용 ---------- */
  function notify() { if (typeof rerenderCb === 'function') rerenderCb(); }

  function doAsk(text, chipIdx) {
    var lang = curLang();
    var P = pack(lang);
    var q = cleanText(text);
    var isChip = typeof chipIdx === 'number' && P.chips && P.chips[chipIdx];
    if (isChip) q = P.chips[chipIdx];
    if (!q) return null;
    q = q.slice(0, 120);
    var res = classify(q);
    var entry = { cat: res.cat, chip: isChip ? chipIdx : null, q: q };
    state.current = entry;
    state.history = [entry].concat(state.history.filter(function (e) {
      return !(e.cat === entry.cat && e.chip === entry.chip && e.q === entry.q);
    })).slice(0, MAX_HISTORY);
    notify();
    return entry;
  }

  function doSubmit() {
    var panel = document.getElementById('tab-ask');
    var input = panel && panel.querySelector('#askInput');
    var err = panel && panel.querySelector('#askErr');
    var val = cleanText(input ? input.value : '');
    if (!val) {
      if (err) { err.hidden = false; }
      if (input) { try { input.focus(); } catch (e) {} }
      return;
    }
    if (err) err.hidden = true;
    doAsk(val, null);
  }

  function bind(opts) {
    rerenderCb = (opts && opts.rerender) || null;
    if (bound) return;
    var panel = document.getElementById('tab-ask');
    if (!panel) return;
    bound = true;
    panel.addEventListener('submit', function (e) {
      if (e.target && e.target.id === 'askForm') { e.preventDefault(); doSubmit(); }
    });
    panel.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var chip = t.closest('.ask-chip');
      if (chip) { doAsk('', parseInt(chip.getAttribute('data-chip'), 10)); return; }
      var hi = t.closest('.ask-hist-item');
      if (hi) {
        var i = parseInt(hi.getAttribute('data-i'), 10);
        if (state.history[i]) { state.current = state.history[i]; notify(); }
        return;
      }
      var sub = t.closest('#askSubmit');
      if (sub) { e.preventDefault(); doSubmit(); }
    });
    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target && e.target.id === 'askInput') { e.preventDefault(); doSubmit(); }
    });
  }

  function reset() { state.current = null; state.history = []; }

  /* 공개 API (테스트·점프용) */
  window.UnmyeongAsk = {
    CATS: CATS,
    classify: classify,
    classifyAll: function (text) { return classify(text); },
    answer: function (chart, cat, lang, fs) { return build(chart, cat, lang, fs); },
    ask: doAsk,
    tabHtml: tabHtml,
    jumpHtml: jumpHtml,
    bind: bind,
    reset: reset,
    getState: function () { return state; }
  };
})();
