/* ============================================================
   운명(運命) — 앱 로직
   ============================================================ */
(function () {
  'use strict';
  var S = window.UnmyeongSaju;
  var DATA = window.UNMYEONG_DATA;
  var LANGS = ['ko', 'en', 'ja', 'hi'];
  var LS_LANG = 'unmyeong_lang_v1';
  var LS_SAVED = 'unmyeong_saved_v1';

  var state = { lang: 'ko', chart: null, tab: 'chart', compat: null, view: 'input' };

  function D() { return DATA[state.lang]; }
  function ui() { return D().ui; }
  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] !== undefined ? o[k] : m; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function elemName(e) { return D().elems[e].name; }
  function tenGodName(ss) { return D().tenGodNames[ss] || ss; }
  function dishiName(d) { return D().dishiNames[d] || d; }
  function godHtml(ss) {
    if (!ss) return '';
    if (ss === '일간') return '';
    var hanja = S.TEN_GOD_HANJA[ss] || '';
    var name = tenGodName(ss);
    if (!hanja || hanja === name) return '<span>' + esc(name) + '</span>';
    return '<span>' + esc(name) + '</span><small>' + esc(hanja) + '</small>';
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2000);
  }

  /* ======================= THEME / LANGUAGE ======================= */
  var THEME_META = {
    ko: { themeColor: '#faf6ef' }, en: { themeColor: '#100f17' }, ja: { themeColor: '#f5f3ee' }, hi: { themeColor: '#150b11' }
  };

  function applyLang(lang, opts) {
    if (LANGS.indexOf(lang) < 0) lang = 'ko';
    state.lang = lang;
    var d = D();
    document.documentElement.lang = d.meta.htmlLang;
    document.documentElement.setAttribute('data-lang', lang);
    document.title = d.meta.title;
    var tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', THEME_META[lang].themeColor);
    $$('#langSwitch button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false'); });
    $$('[data-i18n]').forEach(function (el) { var k = el.getAttribute('data-i18n'); if (ui()[k] !== undefined) el.textContent = ui()[k]; });
    $$('[data-i18n-ph]').forEach(function (el) { var k = el.getAttribute('data-i18n-ph'); if (ui()[k] !== undefined) el.setAttribute('placeholder', ui()[k]); });
    try { localStorage.setItem(LS_LANG, lang); } catch (e) {}
    buildMainSelects(true);
    if (state.chart) {
      renderResult();
      if (state.view === 'result') stampSeal();
    }
    if (!opts || !opts.silent) { /* no-op */ }
  }

  /* ======================= FORM SELECTS ======================= */
  function yearLabel(y) { return state.lang === 'ko' ? y + '년' : state.lang === 'ja' ? y + '年' : String(y); }
  function monthLabel(m) { return state.lang === 'ko' ? m + '월' : state.lang === 'ja' ? m + '月' : String(m); }
  function dayLabel(d) { return state.lang === 'ko' ? d + '일' : state.lang === 'ja' ? d + '日' : String(d); }
  function hourLabel(h) {
    if (state.lang === 'ko') return h + '시';
    if (state.lang === 'ja') return h + '時';
    if (state.lang === 'hi') return pad2(h) + ' घं';
    return pad2(h) + ' h';
  }
  function minuteLabel(m) {
    if (state.lang === 'ko') return pad2(m) + '분';
    if (state.lang === 'ja') return pad2(m) + '分';
    if (state.lang === 'hi') return pad2(m) + ' मि';
    return pad2(m) + ' min';
  }
  function daysInMonth(y, m, cal) {
    if (cal === 'lunar') return 30;
    return new Date(y, m, 0).getDate();
  }
  function optionsHtml(arr, labelFn, selected) {
    return arr.map(function (v) { return '<option value="' + v + '"' + (String(v) === String(selected) ? ' selected' : '') + '>' + esc(labelFn(v)) + '</option>'; }).join('');
  }
  function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; }
  var CURRENT_YEAR = new Date().getFullYear();

  function currentCal(formRoot) {
    var c = formRoot.querySelector('input[name="cal"]:checked');
    return c ? c.value : 'solar';
  }

  function buildMainSelects(keep) {
    var ySel = $('#yearSel'), mSel = $('#monthSel'), dSel = $('#daySel'), hSel = $('#hourSel'), miSel = $('#minSel');
    var cal = currentCal(document);
    var y = keep && ySel.value ? +ySel.value : 1990;
    var m = keep && mSel.value ? +mSel.value : 1;
    var d = keep && dSel.value ? +dSel.value : 1;
    var h = keep && hSel.value !== '' ? +hSel.value : 12;
    var mi = keep && miSel.value !== '' ? +miSel.value : 0;
    ySel.innerHTML = optionsHtml(range(1900, CURRENT_YEAR), yearLabel, y);
    mSel.innerHTML = optionsHtml(range(1, 12), monthLabel, m);
    var maxD = daysInMonth(y, m, cal);
    dSel.innerHTML = optionsHtml(range(1, maxD), dayLabel, Math.min(d, maxD));
    hSel.innerHTML = optionsHtml(range(0, 23), hourLabel, h);
    miSel.innerHTML = optionsHtml([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], minuteLabel, mi);
  }

  function onMainCalChange() {
    var cal = currentCal(document);
    $('#leapField').hidden = cal !== 'lunar';
    var y = +$('#yearSel').value, m = +$('#monthSel').value, d = +$('#daySel').value;
    var maxD = daysInMonth(y, m, cal);
    var dSel = $('#daySel');
    dSel.innerHTML = optionsHtml(range(1, maxD), dayLabel, Math.min(d, maxD));
  }
  function onMainDateChange() {
    var y = +$('#yearSel').value, m = +$('#monthSel').value, d = +$('#daySel').value;
    var cal = currentCal(document);
    var maxD = daysInMonth(y, m, cal);
    if (d > maxD) {
      var dSel = $('#daySel');
      dSel.innerHTML = optionsHtml(range(1, maxD), dayLabel, maxD);
    }
  }
  function onUnknownChange() {
    var unk = $('#unknownChk').checked;
    $('#hourSel').disabled = unk;
    $('#minSel').disabled = unk;
  }

  function readMainInput() {
    return {
      name: $('#nameInput').value.trim(),
      gender: document.querySelector('input[name="gender"]:checked').value,
      cal: currentCal(document),
      leap: $('#leapChk').checked,
      y: +$('#yearSel').value, m: +$('#monthSel').value, d: +$('#daySel').value,
      hourUnknown: $('#unknownChk').checked,
      hour: +$('#hourSel').value, minute: +$('#minSel').value
    };
  }
  function writeMainInput(inp) {
    $('#nameInput').value = inp.name || '';
    $$('input[name="gender"]').forEach(function (r) { r.checked = r.value === inp.gender; });
    $$('input[name="cal"]').forEach(function (r) { r.checked = r.value === inp.cal; });
    $('#leapChk').checked = !!inp.leap;
    $('#leapField').hidden = inp.cal !== 'lunar';
    buildMainSelects(false);
    $('#yearSel').value = inp.y; $('#monthSel').value = inp.m;
    var maxD = daysInMonth(inp.y, inp.m, inp.cal);
    $('#daySel').innerHTML = optionsHtml(range(1, maxD), dayLabel, Math.min(inp.d, maxD));
    $('#daySel').value = Math.min(inp.d, maxD);
    $('#hourSel').value = inp.hourUnknown ? 12 : inp.hour;
    $('#minSel').value = inp.minute != null ? (Math.round(inp.minute / 5) * 5) % 60 : 0;
    $('#unknownChk').checked = !!inp.hourUnknown;
    onUnknownChange();
  }

  function errText(err) {
    var m = err && err.message;
    if (m === 'INVALID_LUNAR_DATE') return ui().errInvalidLunar;
    if (m === 'INVALID_SOLAR_DATE' || m === 'INVALID_DATE') return ui().errInvalidDate;
    return ui().errGeneric;
  }

  function showLoading(cb) {
    var l = $('#loading');
    l.hidden = false;
    setTimeout(function () { l.hidden = true; cb(); }, 480);
  }

  /* ======================= RESULT RENDER ======================= */
  function stampSeal() {
    var seal = $('#resultSeal');
    seal.classList.remove('stamped');
    void seal.offsetWidth;
    setTimeout(function () { seal.classList.add('stamped'); }, 60);
  }

  function showResult() {
    state.view = 'result';
    $('#viewInput').hidden = true;
    $('#viewResult').hidden = false;
    renderResult();
    window.scrollTo(0, 0);
    stampSeal();
  }
  function showInput() {
    state.view = 'input';
    $('#viewResult').hidden = true;
    $('#viewInput').hidden = false;
    window.scrollTo(0, 0);
  }

  function switchTab(tab) {
    state.tab = tab;
    $$('#tabs .tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === tab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    ['chart', 'yun', 'compat', 'share'].forEach(function (k) {
      var panel = $('#tab-' + k);
      if (!panel) return;
      panel.hidden = k !== tab;
    });
    if (tab === 'share') drawSharePreview();
  }

  function renderResult() {
    var c = state.chart; if (!c) return;
    var u = ui();
    // head
    var nameLabel = c.input.name ? fmt(u.resultFor, { name: c.input.name }) : u.resultForAnon;
    $('#resultName').textContent = nameLabel;
    $('#resultEyebrow').textContent = D().meta.sub;
    var metaBits = [];
    metaBits.push('<span class="meta-pill">' + esc(u[c.input.gender === 'M' ? 'male' : 'female']) + '</span>');
    metaBits.push('<span class="meta-pill">' + esc(calText(c)) + '</span>');
    metaBits.push('<span class="meta-pill">' + esc(fmt(u.ageAt, { age: c.daYun.nowAge })) + '</span>');
    $('#resultMeta').innerHTML = metaBits.join('');
    // panels
    $('#tab-chart').innerHTML = chartTabHtml(c);
    $('#tab-yun').innerHTML = yunTabHtml(c);
    $('#tab-compat').innerHTML = compatTabHtml(c);
    $('#tab-share').innerHTML = shareTabHtml(c);
    bindCompatForm();
    bindShareTab();
    switchTab(state.tab);
  }

  function calText(c) {
    var u = ui();
    var inp = c.input;
    var timeTxt = inp.hourUnknown ? u.timeUnknown : pad2(inp.hour) + ':' + pad2(inp.minute);
    if (inp.cal === 'lunar') {
      var s = c.solar;
      return u.lunarShort + ' ' + inp.y + '.' + inp.m + '.' + inp.d + (inp.leap ? '(' + u.leapShort + ')' : '') + ' → ' + u.solarShort + ' ' + s.y + '.' + pad2(s.m) + '.' + pad2(s.d) + ' ' + timeTxt;
    }
    return u.solarShort + ' ' + inp.y + '.' + pad2(inp.m) + '.' + pad2(inp.d) + ' ' + timeTxt;
  }

  /* ---------- TAB 1: 내 사주 ---------- */
  function pillarColumn(p, kind) {
    var u = ui();
    var labelKey = { hour: 'hourPillar', day: 'dayPillar', month: 'monthPillar', year: 'yearPillar' }[kind];
    var hanjaKey = { hour: 'hourPillarHanja', day: 'dayPillarHanja', month: 'monthPillarHanja', year: 'yearPillarHanja' }[kind];
    var isDay = kind === 'day';
    return '' +
      '<div class="pillar ' + (isDay ? 'is-day ' : '') + 'e-' + p.ganElem + '" data-pillar="' + kind + '">' +
        '<div class="pillar-head"><span class="pillar-name">' + esc(u[labelKey]) + '</span><span class="pillar-hanja">' + esc(u[hanjaKey]) + '</span></div>' +
        '<div class="pillar-cell e-' + p.ganElem + '">' +
          '<div class="pillar-god">' + (isDay ? '<span class="dm-badge">' + esc(u.dayMaster) + '</span>' : godHtml(p.ganShiShen)) + '</div>' +
          '<div class="pillar-char"><span class="ch">' + p.gan + '</span></div>' +
          '<div class="pillar-ko">' + p.ganKo + '</div>' +
          '<span class="elem-chip">' + esc(elemName(p.ganElem)) + '</span>' +
        '</div>' +
        '<div class="pillar-sep"><span>' + esc(u.branch) + '</span></div>' +
        '<div class="pillar-cell e-' + p.zhiElem + '">' +
          '<div class="pillar-god">' + godHtml(p.zhiShiShen) + '</div>' +
          '<div class="pillar-char"><span class="ch">' + p.zhi + '</span></div>' +
          '<div class="pillar-ko">' + p.zhiKo + '</div>' +
          '<span class="elem-chip">' + esc(elemName(p.zhiElem)) + '</span>' +
        '</div>' +
        '<div class="pillar-foot">' +
          '<div class="pillar-stage"><span>' + esc(u.twelveStage) + '</span><b>' + esc(dishiName(p.diShi)) + '</b></div>' +
          '<div class="pillar-hidden"><span>' + esc(u.hiddenStem) + '</span>' + p.hidden.map(function (h) {
            return '<i class="hstem e-' + h.elem + '" title="' + esc(tenGodName(h.shiShen)) + '">' + h.gan + '</i>';
          }).join('') + '</div>' +
        '</div>' +
      '</div>';
  }

  function balanceHtml(c) {
    var u = ui(), E = D().elems, a = c.analysis;
    var rows = S.ELEMS.map(function (e) {
      var cnt = c.counts[e], pct = c.ratios[e];
      var badge = '';
      if (a.excess.indexOf(e) >= 0) badge = '<span class="badge badge-excess">' + esc(u.excessWarn) + '</span>';
      else if (cnt === 0) badge = '<span class="badge badge-deficit">' + esc(u.deficitWarn) + '</span>';
      else if (a.lacking.indexOf(e) >= 0) badge = '<span class="badge badge-low">' + esc(u.lowWarn) + '</span>';
      return '<div class="bal-row e-' + e + (cnt === 0 ? ' is-zero' : '') + '" data-elem="' + e + '" data-count="' + cnt + '">' +
        '<div class="bal-top"><span class="bal-name">' + esc(E[e].name) + '</span><span class="bal-key">' + esc(E[e].key) + '</span>' + badge +
        '<span class="bal-num"><b>' + cnt + '</b><small>' + esc(u.chars) + ' · ' + pct + '%</small></span></div>' +
        '<div class="bal-track"><div class="bal-fill" style="width:' + (cnt ? Math.max(pct, 6) : 0) + '%"></div></div>' +
      '</div>';
    }).join('');
    var warns = '';
    a.excess.forEach(function (e) {
      warns += '<div class="warn-item excess"><b>' + esc(u.excessWarn) + ' · ' + esc(E[e].name) + '</b><span>' + esc(E[e].excess) + '</span></div>';
    });
    a.lacking.forEach(function (e) {
      if (c.counts[e] === 0) warns += '<div class="warn-item deficit"><b>' + esc(u.deficitWarn) + ' · ' + esc(E[e].name) + '</b><span>' + esc(E[e].deficit) + '</span></div>';
    });
    return '<div class="balance">' + rows + '</div>' + (warns ? '<div class="warn-box">' + warns + '</div>' : '');
  }

  function energyHtml(c) {
    var u = ui(), E = D().elems, a = c.analysis;
    var y = E[a.yongsin];
    var reasonKey = { 'weak': 'yongsinReasonWeak', 'strong-drain': 'yongsinReasonStrongDrain', 'strong-control': 'yongsinReasonStrongControl' }[a.reason];
    var strengthLabel = a.strength === 'strong' ? u.strengthStrong : u.strengthWeak;
    var strengthExplain = a.strength === 'strong' ? u.strengthExplainStrong : u.strengthExplainWeak;
    var lackNames = a.lacking.map(function (e) { return E[e].name; }).join(' · ');
    return '' +
      '<div class="energy-hero e-' + a.yongsin + '">' +
        '<div class="energy-glyph">' + S.ELEM_HANJA[a.yongsin] + '</div>' +
        '<div><span class="mini-label">' + esc(u.yongsin) + '</span><div class="energy-name">' + esc(y.name) + '</div><div class="energy-key">' + esc(y.key) + '</div></div>' +
      '</div>' +
      '<div class="strength-line"><span class="badge badge-strength">' + esc(strengthLabel) + '</span><p>' + esc(strengthExplain) + '</p></div>' +
      '<div class="tri-chips">' +
        '<div class="tri-chip yong e-' + a.yongsin + '"><span class="tri-label">' + esc(u.yongsin) + '</span><span class="tri-val" style="color:var(--ec)">' + esc(elemName(a.yongsin)) + '</span></div>' +
        '<div class="tri-chip e-' + a.huisin + '"><span class="tri-label">' + esc(u.huisin) + '</span><span class="tri-val" style="color:var(--ec)">' + esc(elemName(a.huisin)) + '</span></div>' +
        '<div class="tri-chip e-' + a.gisin + '"><span class="tri-label">' + esc(u.gisin) + '</span><span class="tri-val" style="color:var(--ec)">' + esc(elemName(a.gisin)) + '</span></div>' +
      '</div>' +
      '<p class="energy-desc">' + esc(u[reasonKey]) + ' ' + esc(fmt(u.elemLackSentence, { elems: lackNames })) + '</p>' +
      '<div class="lucky-grid">' +
        '<div class="lucky-item"><span class="lk">' + esc(u.luckyColor) + '</span><span class="lv">' + esc(y.color) + '</span></div>' +
        '<div class="lucky-item"><span class="lk">' + esc(u.luckyNumbers) + '</span><span class="lv">' + esc(y.numbers) + '</span></div>' +
        '<div class="lucky-item"><span class="lk">' + esc(u.luckyDir) + '</span><span class="lv">' + esc(y.dir) + '</span></div>' +
        '<div class="lucky-item"><span class="lk">' + esc(u.todayDo) + '</span><span class="lv">' + esc(y.activity) + '</span></div>' +
      '</div>' +
      '<div class="remedy-box"><b>' + esc(u.remedy) + '</b><p>' + esc(y.remedy) + '</p></div>';
  }

  function readingCardsHtml(c) {
    var u = ui(), dm = D().dayMaster[c.dayGan];
    var cards = [
      { k: 'persona', cls: 'rc-persona', ico: '🌳', title: u.cardPersona, text: dm.persona, lead: dm.title },
      { k: 'mask', cls: 'rc-mask', ico: '🎭', title: u.cardMask, text: dm.mask },
      { k: 'money', cls: 'rc-money', ico: '💸', title: u.cardMoney, text: dm.money },
      { k: 'relation', cls: 'rc-relation', ico: '⛓', title: u.cardRelation, text: dm.relation },
      { k: 'thorn', cls: 'rc-thorn', ico: '🩸', title: u.cardThorn, text: dm.thorn },
      { k: 'work', cls: 'rc-work', ico: '⚒', title: u.cardWork, text: dm.work },
      { k: 'love', cls: 'rc-love', ico: '❤', title: u.cardLove, text: dm.love },
      { k: 'health', cls: 'rc-health', ico: '✚', title: u.cardHealth, text: dm.health }
    ];
    return cards.map(function (cd) {
      return '<article class="read-card ' + cd.cls + '" data-card="' + cd.k + '">' +
        '<div class="rc-head"><span class="rc-ico" aria-hidden="true">' + cd.ico + '</span><h3 class="rc-title">' + esc(cd.title) + '</h3></div>' +
        (cd.lead ? '<p class="rc-lead">' + esc(cd.lead) + '</p>' : '') +
        '<p class="rc-text">' + esc(cd.text) + '</p>' +
      '</article>';
    }).join('');
  }

  function chartTabHtml(c) {
    var u = ui();
    var order = c.pillars.hour ? ['hour', 'day', 'month', 'year'] : ['day', 'month', 'year'];
    var pillars = '<div class="pillars' + (order.length === 3 ? ' three' : '') + '">' + order.map(function (k) { return pillarColumn(c.pillars[k], k); }).join('') + '</div>';
    var note = c.pillars.hour ? '' : '<p class="unknown-note">⏳ ' + esc(u.timeUnknownNote) + '</p>';
    return '' +
      '<div class="chart-layout">' +
        '<section class="card chart-card" id="chartCard">' +
          '<div class="card-head"><h2 class="card-title">' + esc(u.chartTitle) + '<span class="hanja">' + esc(u.chartSub) + '</span></h2>' +
          '<span class="card-sub">' + esc(u.dayMaster) + ' ' + c.dayGan + ' ' + c.dayGanKo + ' · ' + esc(elemName(c.dayElem)) + '</span></div>' +
          pillars + note +
        '</section>' +
        '<section class="card balance-card" id="balanceCard">' +
          '<div class="card-head"><h2 class="card-title">' + esc(u.elementBalance) + '</h2><span class="card-sub">' + c.totalChars + esc(u.chars) + '</span></div>' +
          balanceHtml(c) +
        '</section>' +
        '<section class="card energy-card e-' + c.analysis.yongsin + '" id="energyCard">' +
          '<div class="card-head"><h2 class="card-title">' + esc(u.neededEnergy) + '</h2><span class="card-sub">' + esc(D().elems[c.analysis.yongsin].key) + '</span></div>' +
          energyHtml(c) +
        '</section>' +
        '<div class="section-head"><h2 class="section-title">' + esc(u.deepReading) + '</h2><span class="section-sub">' + esc(u.deepReadingSub) + '</span></div>' +
        '<div class="advice-grid">' + readingCardsHtml(c) + '</div>' +
      '</div>';
  }

  /* ---------- TAB 2: 대운 · 2027 ---------- */
  function ringSvg(score, centerLabel) {
    var r = 46, cc = 2 * Math.PI * r, off = cc * (1 - Math.max(0, Math.min(100, score)) / 100);
    return '<div class="ring"><svg viewBox="0 0 112 112" aria-hidden="true"><defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent-2)"/><stop offset="1" stop-color="var(--seal)"/></linearGradient></defs>' +
      '<circle class="ring-bg" cx="56" cy="56" r="46"/>' +
      '<circle class="ring-fg" cx="56" cy="56" r="46" stroke-dasharray="' + cc.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg>' +
      '<div class="ring-center"><b>' + score + '</b><small>' + esc(centerLabel) + '</small></div></div>';
  }

  function monthChip(i, extra, cls) {
    var u = ui();
    var n = ((i + 1) % 12) + 1;
    return '<div class="month-chip ' + (cls || '') + '"><b>' + esc(fmt(u.monthLabelFmt, { n: n })) + ' <span style="opacity:.75">' + extra + '</span></b><small>' + esc(u.monthApprox[i]) + '</small></div>';
  }

  function yunTabHtml(c) {
    var u = ui();
    var dy = c.daYun;
    var items = dy.list.map(function (d) {
      var now = d.index === dy.currentIndex;
      return '<div class="dy-item' + (now ? ' is-now' : '') + '" data-index="' + d.index + '" data-gz="' + d.ganZhi + '">' +
        (now ? '<span class="dy-now-tag">' + esc(u.daYunNow) + '</span>' : '') +
        '<div class="dy-gz e-' + d.ganElem + '">' + d.gan + d.zhi + '</div>' +
        '<div class="dy-ko">' + d.ganKo + '·' + d.zhiKo + '</div>' +
        '<div class="dy-ss">' + esc(tenGodName(d.ganSS)) + '</div>' +
        '<div class="dy-age">' + esc(fmt(u.ageAt, { age: (d.startAge - 1) + '–' + (d.endAge - 1) })) + '</div>' +
        '<div class="dy-year">' + d.startYear + '–' + d.endYear + '</div>' +
      '</div>';
    }).join('');
    var startYearNum = parseInt(String(dy.startSolar).slice(0, 4), 10);
    var ageAtStart = Math.max(0, startYearNum - c.solarYear);
    var dayun = '' +
      '<section class="card" id="dayunCard">' +
        '<div class="card-head"><h2 class="card-title">' + esc(u.daYunTitle) + '<span class="hanja">' + esc(u.daYunSub) + '</span></h2><span class="card-sub">' + esc(fmt(u.daYunNowAge, { age: dy.nowAge })) + '</span></div>' +
        '<div class="dayun-direction"><span class="dir-chip">' + (dy.forward ? '↻ ' + esc(u.daYunForward) : '↺ ' + esc(u.daYunBackward)) + '</span><span class="dayun-rule">' + esc(u.daYunRule) + '</span></div>' +
        '<p class="dayun-start">' + esc(u.daYunStart) + ': <b>' + esc(fmt(u.daYunStartFmt, { age: ageAtStart, year: startYearNum })) + '</b> · ' + esc(u.daYunPre) + ' ' + c.solarYear + '–' + dy.preEndYear + '</p>' +
        '<div class="dayun-track" id="dayunTrack">' + items + '</div>' +
      '</section>';

    // 2027
    var f = S.yearFortune(c, 2027);
    var g = D().groups[f.group];
    var ss = D().ss[f.ganSS];
    var warn = f.warnMonths.map(function (w) { return monthChip(w.i, w.ganZhi + (w.clash ? ' ⚡' : ''), 'warn'); }).join('');
    var good = f.goodMonths.map(function (w) { return monthChip(w.i, w.ganZhi, 'good'); }).join('');
    var year2027 = '' +
      '<section class="card" id="year2027Card">' +
        '<div class="card-head"><h2 class="card-title">' + esc(u.year2027Title) + '<span class="hanja">' + esc(f.ganZhi) + '</span></h2><span class="card-sub">' + esc(u.yearScoreLabel) + '</span></div>' +
        '<div class="ring-wrap">' + ringSvg(f.score, u.scoreUnit) +
          '<div class="ring-side"><div class="gz-big">' + f.ganZhi + '<small>' + esc(f.ganElem) + ' · ' + esc(f.zhiElem) + '</small></div>' +
          '<div class="year-chips"><span class="year-chip">' + esc(u.tenGod) + ' ' + esc(tenGodName(f.ganSS)) + '</span><span class="year-chip">' + f.zhi + ' ' + esc(tenGodName(f.zhiSS)) + '</span>' +
          (f.clashDay ? '<span class="year-chip warn">⚡ ' + esc(u.watchMonths) + '</span>' : '') + '</div></div>' +
        '</div>' +
        '<div class="four-grid">' +
          '<div class="four-item"><div class="fi-k">🔮 ' + esc(u.overall) + '</div><div class="fi-v">' + esc(ss.year) + '</div></div>' +
          '<div class="four-item"><div class="fi-k">💰 ' + esc(u.wealth) + '</div><div class="fi-v">' + esc(g.money) + '</div></div>' +
          '<div class="four-item"><div class="fi-k">⚒ ' + esc(u.work) + '</div><div class="fi-v">' + esc(g.work) + '</div></div>' +
          '<div class="four-item"><div class="fi-k">❤ ' + esc(u.relationship) + '</div><div class="fi-v">' + esc(g.love) + '</div></div>' +
        '</div>' +
        '<div class="advice-strip"><b>' + esc(u.yearAvoidLabel) + '</b>' + esc(g.advice) + '</div>' +
        '<p class="clash-note">' + esc(f.clashDay ? u.clashNote : u.noClashNote) + '</p>' +
        (warn ? '<div class="subhead"><span class="sh-ico">⚠</span>' + esc(u.watchMonths) + '</div><div class="months-row">' + warn + '</div>' : '') +
        (good ? '<div class="subhead"><span class="sh-ico">✦</span>' + esc(u.goodMonths) + '</div><div class="months-row">' + good + '</div>' : '') +
      '</section>';

    // today
    var tf = S.todayFortune(c, new Date());
    var tg = D().groups[tf.group];
    var today = '' +
      '<section class="card" id="todayCard">' +
        '<div class="card-head"><h2 class="card-title" style="font-size:16px">' + esc(u.todayTitle) + '</h2></div>' +
        '<div class="today-card">' +
          '<div class="today-score"><b>' + tf.score + '</b><small>' + esc(u.scoreUnit) + '</small></div>' +
          '<div class="today-main">' +
            '<div class="tm-date">' + tf.y + '.' + pad2(tf.m) + '.' + pad2(tf.d) + ' · ' + esc(u.todayIljin) + '</div>' +
            '<div class="tm-gz">' + tf.ganZhi + ' <small style="font-size:12px;color:var(--muted)">' + (state.lang === 'ko' ? (S.GAN_KO[S.GAN.indexOf(tf.gan)] + S.ZHI_KO[S.ZHI.indexOf(tf.zhi)] + ' · ') : '') + esc(tenGodName(tf.ganSS)) + '</small></div>' +
            '<div class="tm-advice">' + esc(D().ss[tf.ganSS].today) + '</div>' +
          '</div>' +
          '<div class="today-acts">' +
            '<div class="today-act do"><b>' + esc(u.todayDo) + '</b>' + esc(tg.activity) + '</div>' +
            '<div class="today-act avoid"><b>' + esc(u.todayAvoid) + '</b>' + esc(tg.avoid) + '</div>' +
          '</div>' +
        '</div>' +
      '</section>';

    return '<div class="year-grid">' + dayun + year2027 + today + '</div>';
  }

  /* ---------- TAB 3: 궁합 ---------- */
  function compatTabHtml(c) {
    var u = ui();
    if (!state.compat) {
      var dm = D().dayMaster[c.dayGan];
      return '<section class="card compat-form-card" id="compatFormCard">' +
        '<div class="card-head"><h2 class="card-title">' + esc(u.compatTitle) + '<span class="hanja">' + esc(u.compatSub) + '</span></h2></div>' +
        '<div class="compat-mini"><span>' + esc(u.compatMe) + '</span><span class="cm-gz">' + c.pillars.day.gan + c.pillars.day.zhi + '</span><span style="font-weight:700;color:var(--ink-2)">' + esc(dm.title) + '</span></div>' +
        '<p class="rc-text" style="margin-bottom:14px">' + esc(u.compatEmpty) + '</p>' +
        '<form id="compatForm" class="compat-inputs" novalidate autocomplete="off">' +
          '<div class="field"><label class="field-label compact" for="cpName">' + esc(u.compatPartner) + ' · ' + esc(u.nameLabel) + '</label><input class="input" id="cpName" type="text" maxlength="24" placeholder="' + esc(u.compatNamePh) + '"></div>' +
          '<div class="field-row">' +
            '<div class="field"><span class="field-label compact">' + esc(u.genderLabel) + '</span><div class="seg" role="radiogroup">' +
              '<label class="seg-item"><input type="radio" name="cpGender" value="M"><span>' + esc(u.male) + '</span></label>' +
              '<label class="seg-item"><input type="radio" name="cpGender" value="F" checked><span>' + esc(u.female) + '</span></label></div></div>' +
            '<div class="field"><span class="field-label compact">' + esc(u.calLabel) + '</span><div class="seg" role="radiogroup">' +
              '<label class="seg-item"><input type="radio" name="cpCal" value="solar" checked><span>' + esc(u.solar) + '</span></label>' +
              '<label class="seg-item"><input type="radio" name="cpCal" value="lunar"><span>' + esc(u.lunar) + '</span></label></div></div>' +
          '</div>' +
          '<div class="field" id="cpLeapField" hidden><label class="toggle"><input type="checkbox" id="cpLeap"><span class="toggle-dot" aria-hidden="true"></span><span>' + esc(u.leap) + '</span></label></div>' +
          '<div class="field"><span class="field-label compact">' + esc(u.dateLabel) + '</span><div class="date-row">' +
            '<select id="cpYear" class="select" aria-label="year"></select><select id="cpMonth" class="select" aria-label="month"></select><select id="cpDay" class="select" aria-label="day"></select></div></div>' +
          '<div class="field"><div class="field-head"><label class="field-label compact" for="cpHour">' + esc(u.timeLabel) + '</label>' +
            '<label class="toggle toggle-sm"><input type="checkbox" id="cpUnknown"><span class="toggle-dot" aria-hidden="true"></span><span>' + esc(u.timeUnknown) + '</span></label></div>' +
            '<div class="date-row time-row"><select id="cpHour" class="select" aria-label="hour"></select><select id="cpMin" class="select" aria-label="minute"></select></div></div>' +
          '<p class="form-error" id="cpError" role="alert" hidden></p>' +
          '<button type="submit" class="btn-primary" id="cpSubmit" style="height:52px;font-size:15px"><span class="btn-ico">💞</span><span>' + esc(u.compatSubmit) + '</span></button>' +
        '</form>' +
      '</section>';
    }
    var cp = state.compat;
    var cpm = D().compat;
    var band = cpm.bands.filter(function (b) { return cp.score >= b.min; })[0] || cpm.bands[cpm.bands.length - 1];
    var good = cp.items.filter(function (it) { return it.type === 'good'; });
    var warn = cp.items.filter(function (it) { return it.type === 'warn'; });
    function itemLine(it) {
      var tpl = cpm.items[it.code] || '';
      return '<div class="cp-item ' + it.type + '"><span class="cp-ic">' + (it.type === 'good' ? '✦' : '⚡') + '</span><span>' + esc(fmt(tpl, { text: it.text })) + '</span></div>';
    }
    var dmA = D().dayMaster[c.dayGan], dmB = D().dayMaster[cp.chart.dayGan];
    var nameA = c.input.name || u.compatMe;
    var nameB = cp.input.name || u.compatPartner;
    return '<section class="card" id="compatResultCard">' +
        '<div class="card-head"><h2 class="card-title">' + esc(u.compatTitle) + '<span class="hanja">' + esc(u.compatSub) + '</span></h2><span class="card-sub">' + esc(u.compatScore) + '</span></div>' +
        '<div class="compat-result-head">' + ringSvg(cp.score, u.scoreUnit) +
          '<div><div class="compat-score-big">' + cp.score + '<small>/ 100</small></div><p class="compat-band">' + esc(band.text) + '</p></div></div>' +
        '<div class="compat-people">' +
          '<span class="cp-person">' + esc(nameA) + ' <b>' + c.dayGan + c.dayZhi + '</b></span><span class="cp-heart">💞</span>' +
          '<span class="cp-person">' + esc(nameB) + ' <b>' + cp.chart.dayGan + cp.chart.dayZhi + '</b></span>' +
        '</div>' +
        '<div class="subhead"><span class="sh-ico">✦</span>' + esc(u.compatGood) + '</div>' +
        '<div class="cp-list">' + (good.length ? good.map(itemLine).join('') : '<div class="cp-item good"><span class="cp-ic">✦</span><span>' + esc(u.compatFallbackGood) + '</span></div>') + '</div>' +
        '<div class="subhead"><span class="sh-ico">⚡</span>' + esc(u.compatWarn) + '</div>' +
        '<div class="cp-list">' + (warn.length ? warn.map(itemLine).join('') : '<div class="cp-item warn"><span class="cp-ic">⚡</span><span>' + esc(u.compatFallbackWarn) + '</span></div>') + '</div>' +
        '<div class="subhead"><span class="sh-ico">🩸</span>' + esc(u.compatThorn) + '</div>' +
        '<div class="thorn-grid">' +
          '<div class="thorn-box"><div class="tb-k">' + esc(nameA) + '</div><div class="tb-v">' + esc(dmA.thorn) + '</div></div>' +
          '<div class="thorn-box"><div class="tb-k">' + esc(nameB) + '</div><div class="tb-v">' + esc(dmB.thorn) + '</div></div>' +
        '</div>' +
        '<div class="compat-actions"><button type="button" class="btn-ghost" id="cpReset">' + esc(u.editInput) + '</button></div>' +
      '</section>';
  }

  function fillCompatSelects() {
    var ySel = $('#cpYear'); if (!ySel) return;
    var cal = (document.querySelector('input[name="cpCal"]:checked') || { value: 'solar' }).value;
    var prevY = +ySel.value || 1992, prevM = +$('#cpMonth').value || 1, prevD = +$('#cpDay').value || 1;
    $('#cpYear').innerHTML = optionsHtml(range(1900, CURRENT_YEAR), yearLabel, prevY);
    $('#cpMonth').innerHTML = optionsHtml(range(1, 12), monthLabel, prevM);
    var maxD = daysInMonth(prevY, prevM, cal);
    $('#cpDay').innerHTML = optionsHtml(range(1, maxD), dayLabel, Math.min(prevD, maxD));
    $('#cpHour').innerHTML = optionsHtml(range(0, 23), hourLabel, 12);
    $('#cpMin').innerHTML = optionsHtml([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], minuteLabel, 0);
  }

  function bindCompatForm() {
    var form = $('#compatForm');
    if (!form) {
      var reset = $('#cpReset');
      if (reset) reset.addEventListener('click', function () { state.compat = null; $('#tab-compat').innerHTML = compatTabHtml(state.chart); bindCompatForm(); });
      return;
    }
    fillCompatSelects();
    $$('input[name="cpCal"]', form).forEach(function (r) {
      r.addEventListener('change', function () {
        var cal = currentCal(form);
        $('#cpLeapField').hidden = cal !== 'lunar';
        var y = +$('#cpYear').value, m = +$('#cpMonth').value, d = +$('#cpDay').value;
        var maxD = daysInMonth(y, m, cal);
        $('#cpDay').innerHTML = optionsHtml(range(1, maxD), dayLabel, Math.min(d, maxD));
      });
    });
    $('#cpYear').addEventListener('change', function () {
      var cal = currentCal(form), y = +$('#cpYear').value, m = +$('#cpMonth').value, d = +$('#cpDay').value;
      var maxD = daysInMonth(y, m, cal);
      if (d > maxD) $('#cpDay').innerHTML = optionsHtml(range(1, maxD), dayLabel, maxD);
    });
    $('#cpMonth').addEventListener('change', function () {
      var cal = currentCal(form), y = +$('#cpYear').value, m = +$('#cpMonth').value, d = +$('#cpDay').value;
      var maxD = daysInMonth(y, m, cal);
      if (d > maxD) $('#cpDay').innerHTML = optionsHtml(range(1, maxD), dayLabel, maxD);
    });
    $('#cpUnknown').addEventListener('change', function () {
      $('#cpHour').disabled = this.checked; $('#cpMin').disabled = this.checked;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var errEl = $('#cpError'); errEl.hidden = true;
      var inp = {
        name: $('#cpName').value.trim(),
        gender: (document.querySelector('input[name="cpGender"]:checked') || { value: 'F' }).value,
        cal: (document.querySelector('input[name="cpCal"]:checked') || { value: 'solar' }).value,
        leap: $('#cpLeap').checked,
        y: +$('#cpYear').value, m: +$('#cpMonth').value, d: +$('#cpDay').value,
        hourUnknown: $('#cpUnknown').checked,
        hour: +$('#cpHour').value, minute: +$('#cpMin').value
      };
      try {
        var chartB = S.compute(inp);
        var res = S.compat(state.chart, chartB);
        state.compat = { chart: chartB, input: inp, score: res.score, items: res.items };
        $('#tab-compat').innerHTML = compatTabHtml(state.chart);
        bindCompatForm();
      } catch (err) {
        errEl.textContent = errText(err); errEl.hidden = false;
      }
    });
  }

  /* ---------- TAB 4: 저장 · 공유 ---------- */
  function shareTabHtml(c) {
    var u = ui();
    return '<section class="card" id="saveCard">' +
        '<div class="card-head"><h2 class="card-title">' + esc(u.saveTitle) + '</h2></div>' +
        '<div class="save-row"><button type="button" class="btn-sm primary" id="saveBtn">＋ ' + esc(u.saveBtn) + '</button></div>' +
        '<div class="subhead"><span class="sh-ico">🗂</span>' + esc(u.savedTitle) + '</div>' +
        '<div id="savedList"></div>' +
      '</section>' +
      '<section class="card" id="shareCard">' +
        '<div class="card-head"><h2 class="card-title">' + esc(u.shareTitle) + '<span class="hanja">' + esc(u.shareSub) + '</span></h2></div>' +
        '<div class="share-preview"><img id="shareImg" alt="' + esc(u.sharePreviewAlt) + '"></div>' +
        '<div class="share-actions"><button type="button" class="btn-sm primary" id="pngBtn">⬇ ' + esc(u.savePng) + '</button><button type="button" class="btn-sm" id="copyBtn">📋 ' + esc(u.copyText) + '</button></div>' +
      '</section>';
  }

  function loadSaved() {
    try { return JSON.parse(localStorage.getItem(LS_SAVED) || '[]'); } catch (e) { return []; }
  }
  function persistSaved(list) { try { localStorage.setItem(LS_SAVED, JSON.stringify(list)); } catch (e) {} }

  function savedMeta(r) {
    var u = ui();
    var cal = r.cal === 'lunar' ? u.lunarShort + ' ' + r.y + '.' + r.m + '.' + r.d + (r.leap ? '(' + u.leapShort + ')' : '') : u.solarShort + ' ' + r.y + '.' + pad2(r.m) + '.' + pad2(r.d);
    var t = r.hourUnknown ? u.timeUnknown : pad2(r.hour) + ':' + pad2(r.minute);
    return cal + ' · ' + t + ' · ' + u[r.gender === 'M' ? 'male' : 'female'];
  }

  function renderSavedList() {
    var box = $('#savedList'); if (!box) return;
    var u = ui(), list = loadSaved();
    if (!list.length) { box.innerHTML = '<div class="saved-empty">' + esc(u.savedEmpty) + '</div>'; return; }
    box.innerHTML = '<div class="saved-list">' + list.map(function (r) {
      return '<div class="saved-item" data-id="' + r.id + '">' +
        '<div class="saved-info"><div class="saved-name">' + esc(r.name || u.resultForAnon) + '</div><div class="saved-meta">' + esc(savedMeta(r)) + '</div></div>' +
        '<button type="button" class="btn-sm" data-act="load" data-id="' + r.id + '">' + esc(u.load) + '</button>' +
        '<button type="button" class="btn-sm danger" data-act="del" data-id="' + r.id + '">' + esc(u.del) + '</button>' +
      '</div>';
    }).join('') + '</div>';
  }

  function drawSharePreview() {
    if (!state.chart) return;
    var img = $('#shareImg'); if (!img) return;
    try {
      var cv = drawShareCard(state.chart);
      img.src = cv.toDataURL('image/png');
    } catch (e) { /* ignore */ }
  }

  function bindShareTab() {
    renderSavedList();
    var saveBtn = $('#saveBtn');
    if (saveBtn) saveBtn.addEventListener('click', function () {
      var inp = state.chart.input;
      var list = loadSaved();
      list.unshift({
        id: 's' + Date.now() + Math.floor(Math.random() * 1000),
        name: inp.name || '', gender: inp.gender, cal: inp.cal, leap: inp.leap,
        y: inp.y, m: inp.m, d: inp.d, hour: inp.hourUnknown ? 12 : inp.hour, minute: inp.hourUnknown ? 0 : inp.minute, hourUnknown: !!inp.hourUnknown, ts: Date.now()
      });
      if (list.length > 30) list.length = 30;
      persistSaved(list);
      renderSavedList();
      showToast(ui().savedToast);
    });
    var savedList = $('#savedList');
    if (savedList) savedList.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]'); if (!btn) return;
      var id = btn.getAttribute('data-id');
      var list = loadSaved();
      var rec = list.filter(function (r) { return r.id === id; })[0];
      if (!rec) return;
      if (btn.getAttribute('data-act') === 'del') {
        persistSaved(list.filter(function (r) { return r.id !== id; }));
        renderSavedList();
        showToast(ui().deletedToast);
      } else if (btn.getAttribute('data-act') === 'load') {
        writeMainInput(rec);
        try {
          state.chart = S.compute({
            name: rec.name, gender: rec.gender, cal: rec.cal, leap: rec.leap, y: rec.y, m: rec.m, d: rec.d,
            hourUnknown: rec.hourUnknown, hour: rec.hour, minute: rec.minute
          });
          state.compat = null; state.tab = 'chart';
          showResult();
          showToast(ui().loadedToast);
        } catch (err) { showToast(errText(err)); }
      }
    });
    var pngBtn = $('#pngBtn');
    if (pngBtn) pngBtn.addEventListener('click', function () {
      var cv = drawShareCard(state.chart);
      var a = document.createElement('a');
      a.href = cv.toDataURL('image/png');
      a.download = state.lang === 'ko' ? '운명-사주팔자.png' : state.lang === 'ja' ? '運命-四柱推命.png' : state.lang === 'hi' ? 'Niyati-Kundli.png' : 'Unmyeong-K-Four-Pillars.png';
      document.body.appendChild(a); a.click(); a.remove();
      imgReady(cv.toDataURL('image/png'));
    });
    var copyBtn = $('#copyBtn');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var text = buildShareText(state.chart);
      copyToClipboard(text).then(function () { showToast(ui().copiedToast); }).catch(function () { showToast(ui().copiedToast); });
    });
    drawSharePreview();
  }
  function imgReady(url) { var img = $('#shareImg'); if (img && !img.src) img.src = url; }

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove(); resolve();
    });
  }

  function buildShareText(c) {
    var u = ui(), d = D();
    var lines = [];
    var nm = c.input.name ? fmt(u.resultFor, { name: c.input.name }) : u.resultForAnon;
    lines.push(u.appName + ' — ' + d.meta.tagline);
    lines.push(nm + ' · ' + [u[c.input.gender === 'M' ? 'male' : 'female'], calText(c), fmt(u.ageAt, { age: c.daYun.nowAge })].join(' · '));
    var order = c.pillars.hour ? ['hour', 'day', 'month', 'year'] : ['day', 'month', 'year'];
    var pn = { hour: u.hourPillar, day: u.dayPillar, month: u.monthPillar, year: u.yearPillar };
    lines.push(order.map(function (k) { return pn[k] + ' ' + c.pillars[k].gan + c.pillars[k].zhi; }).join(' | '));
    lines.push(u.dayMaster + ': ' + c.dayGan + '(' + c.dayGanKo + ' ' + elemName(c.dayElem) + ') · ' + d.dayMaster[c.dayGan].title);
    lines.push(d.elems ? '' : '');
    var el = S.ELEMS.map(function (e) { return d.elems[e].name + ' ' + c.counts[e]; }).join(' · ');
    lines.push(u.elementBalance + ': ' + el);
    lines.push(u.yongsin + ': ' + elemName(c.analysis.yongsin) + ' · ' + (c.analysis.strength === 'strong' ? u.strengthStrong : u.strengthWeak) + ' · ' + u.luckyColor + ' ' + d.elems[c.analysis.yongsin].color + ' · ' + u.luckyNumbers + ' ' + d.elems[c.analysis.yongsin].numbers);
    lines.push('');
    lines.push('[' + u.cardMask + '] ' + d.dayMaster[c.dayGan].mask);
    lines.push('[' + u.cardThorn + '] ' + d.dayMaster[c.dayGan].thorn);
    var f = S.yearFortune(c, 2027);
    lines.push('');
    lines.push('[' + u.year2027Title + '] ' + f.score + u.scoreUnit + ' — ' + d.ss[f.ganSS].year);
    var tf = S.todayFortune(c, new Date());
    lines.push('[' + u.todayTitle + '] ' + tf.score + u.scoreUnit + ' — ' + d.ss[tf.ganSS].today);
    lines.push('');
    lines.push(u.disclaimer);
    return lines.filter(function (l) { return l !== null; }).join('\n');
  }

  /* ======================= SHARE CARD (Canvas PNG) ======================= */
  var THEMES = {
    ko: { bg: '#faf6ef', glow: 'rgba(184,139,61,.22)', card: '#fffdf8', ink: '#1a1714', ink2: '#4a4136', muted: '#8a7d69', accent: '#b88b3d', accent2: '#d8b36a', accentInk: '#7d5a20', seal: '#b2332a', sealInk: '#fff7ec', dark: false, deco: 'gold',
      elem: { 목: '#3d7a5c', 화: '#c14e37', 토: '#a87626', 금: '#6f7c88', 수: '#2e4a6d' }, elemBg: { 목: '#e3efe7', 화: '#fbe8e3', 토: '#f6ecd6', 금: '#edf0f3', 수: '#e4ebf3' } },
    en: { bg: '#121118', glow: 'rgba(226,190,120,.20)', card: '#1d192a', ink: '#f4ecdc', ink2: '#cfc2a6', muted: '#9b8f7b', accent: '#e2be78', accent2: '#f7e0ab', accentInk: '#f0d18f', seal: '#8e2f3c', sealInk: '#f8e9d2', dark: true, deco: 'stars',
      elem: { 목: '#7fd0a3', 화: '#ff8f76', 토: '#e6b866', 금: '#c9d2dc', 수: '#8fb6e8' }, elemBg: { 목: 'rgba(127,208,163,.16)', 화: 'rgba(255,143,118,.17)', 토: 'rgba(230,184,102,.17)', 금: 'rgba(201,210,220,.15)', 수: 'rgba(143,182,232,.17)' } },
    ja: { bg: '#f5f3ee', glow: 'rgba(30,52,84,.10)', card: '#fffefb', ink: '#1c2230', ink2: '#3f4757', muted: '#7c828e', accent: '#1e3454', accent2: '#35578a', accentInk: '#1e3454', seal: '#c44536', sealInk: '#fffaf3', dark: false, deco: 'wave',
      elem: { 목: '#3a7a63', 화: '#c14e46', 토: '#a37b2f', 금: '#6e7b8a', 수: '#2c4c7a' }, elemBg: { 목: '#e4efe9', 화: '#f9e8e5', 토: '#f5ecd8', 금: '#ecf0f4', 수: '#e4ebf4' } },
    hi: { bg: '#160c12', glow: 'rgba(224,159,45,.22)', card: '#23121a', ink: '#fdf1dd', ink2: '#e2cbaa', muted: '#ac8f76', accent: '#e09f2d', accent2: '#f8cb72', accentInk: '#f4bc50', seal: '#c0392b', sealInk: '#fff3dd', dark: true, deco: 'lotus',
      elem: { 목: '#8fd6a0', 화: '#ff9270', 토: '#e9bd63', 금: '#d9d2cc', 수: '#8ab8ea' }, elemBg: { 목: 'rgba(143,214,160,.15)', 화: 'rgba(255,146,112,.17)', 토: 'rgba(233,189,99,.17)', 금: 'rgba(217,210,204,.14)', 수: 'rgba(138,184,234,.17)' } }
  };

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wrapLines(ctx, text, maxW, maxLines) {
    var words = String(text).split(/\s+/);
    var lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var test = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = words[i]; if (lines.length === maxLines) break; }
      else cur = test;
    }
    if (lines.length < maxLines && cur) lines.push(cur);
    if (lines.length === maxLines) {
      var joined = lines.join(' ');
      if (joined.length < String(text).replace(/\s+/g, ' ').length) {
        var last = lines[maxLines - 1];
        while (last.length > 2 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
        lines[maxLines - 1] = last + '…';
      }
    }
    return lines;
  }

  function drawSeal(ctx, cx, cy, size, T, rotate) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(rotate || -6 * Math.PI / 180);
    ctx.lineWidth = Math.max(4, size * 0.075); ctx.strokeStyle = T.seal;
    rr(ctx, -size / 2, -size / 2, size, size, size * 0.14); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = T.seal;
    rr(ctx, -size / 2 + size * 0.12, -size / 2 + size * 0.12, size * 0.76, size * 0.76, size * 0.08); ctx.stroke();
    ctx.fillStyle = T.seal; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 ' + Math.round(size * 0.4) + 'px "Noto Serif CJK KR","Noto Serif KR","Nanum Myeongjo",serif';
    ctx.fillText('運', 0, -size * 0.19);
    ctx.fillText('命', 0, size * 0.21);
    ctx.restore();
  }

  function drawShareCard(chart) {
    var T = THEMES[state.lang] || THEMES.ko;
    var u = ui(), d = D();
    var W = 1080, H = 1350;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var FONT_SERIF = '"Noto Serif CJK KR","Noto Serif KR","Nanum Myeongjo","AppleMyungjo","Batang",serif';
    var FONT_SANS = '"Noto Sans CJK KR","Noto Sans KR","Noto Sans Devanagari","Apple SD Gothic Neo",sans-serif';

    // background
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
    var g = ctx.createRadialGradient(W / 2, -60, 0, W / 2, -60, H * 0.85);
    g.addColorStop(0, T.glow); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // theme deco
    if (T.deco === 'stars') {
      var seed = 7;
      function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
      for (var i = 0; i < 70; i++) {
        var px = rnd() * W, py = rnd() * H * 0.55, pr = 0.8 + rnd() * 1.8;
        ctx.globalAlpha = 0.25 + rnd() * 0.6; ctx.fillStyle = T.accent2;
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (T.deco === 'lotus') {
      ctx.strokeStyle = T.accent; ctx.lineWidth = 1.5;
      for (var k = 0; k < 4; k++) {
        ctx.globalAlpha = 0.14 - k * 0.025;
        ctx.beginPath(); ctx.arc(W / 2, 120, 180 + k * 70, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (T.deco === 'wave') {
      ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.10; ctx.lineWidth = 1.5;
      for (var wy = 0; wy < 3; wy++) { ctx.beginPath(); ctx.moveTo(0, 110 + wy * 12); ctx.lineTo(W, 110 + wy * 12); ctx.stroke(); }
      ctx.globalAlpha = 1;
    } else {
      ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.25; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 240, 0, Math.PI / 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 260, 0, Math.PI / 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // frame
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.85; ctx.lineWidth = 3;
    rr(ctx, 26, 26, W - 52, H - 52, 26); ctx.stroke();
    ctx.globalAlpha = 0.35; ctx.lineWidth = 1.2;
    rr(ctx, 42, 42, W - 84, H - 84, 18); ctx.stroke();
    ctx.globalAlpha = 1;

    // header
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = T.ink; ctx.font = '800 68px ' + FONT_SERIF;
    ctx.fillText(u.appName, 92, 136);
    ctx.fillStyle = T.accent; ctx.font = '700 24px ' + FONT_SANS;
    ctx.fillText(u.shareCardSub, 94, 176);
    drawSeal(ctx, W - 148, 132, 104, T, -6 * Math.PI / 180);

    // name/meta
    var nm = chart.input.name ? fmt(u.resultFor, { name: chart.input.name }) : u.resultForAnon;
    ctx.fillStyle = T.ink; ctx.font = '800 50px ' + FONT_SANS;
    ctx.fillText(wrapLines(ctx, nm, W - 200, 1)[0], 92, 270);
    ctx.fillStyle = T.ink2; ctx.font = '600 25px ' + FONT_SANS;
    ctx.fillText([u[chart.input.gender === 'M' ? 'male' : 'female'], calText(chart), fmt(u.ageAt, { age: chart.daYun.nowAge })].join(' · '), 94, 314);

    // pillars
    var order = chart.pillars.hour ? ['hour', 'day', 'month', 'year'] : ['day', 'month', 'year'];
    var n = order.length, left = 90, top = 366, gap = 18, boxW = (W - 180 - gap * (n - 1)) / n, boxH = 366;
    var labelKey = { hour: 'hourPillar', day: 'dayPillar', month: 'monthPillar', year: 'yearPillar' };
    order.forEach(function (k, idx) {
      var p = chart.pillars[k];
      var x = left + idx * (boxW + gap);
      ctx.fillStyle = T.card; rr(ctx, x, top, boxW, boxH, 22); ctx.fill();
      ctx.strokeStyle = T.accent; ctx.globalAlpha = k === 'day' ? 0.95 : 0.4; ctx.lineWidth = k === 'day' ? 4 : 2;
      rr(ctx, x, top, boxW, boxH, 22); ctx.stroke(); ctx.globalAlpha = 1;
      var cx = x + boxW / 2;
      ctx.textAlign = 'center';
      ctx.fillStyle = k === 'day' ? T.accentInk : T.ink2; ctx.font = '800 23px ' + FONT_SANS;
      ctx.fillText(u[labelKey[k]], cx, top + 42);
      // stem
      ctx.fillStyle = k === 'day' ? T.elem[p.ganElem] : T.ink; ctx.font = '800 86px ' + FONT_SERIF;
      ctx.fillText(p.gan, cx, top + 138);
      ctx.fillStyle = T.elem[p.ganElem]; ctx.font = '800 20px ' + FONT_SANS;
      ctx.fillText(d.elems[p.ganElem].name, cx, top + 168);
      ctx.fillStyle = T.ink2; ctx.font = '700 21px ' + FONT_SANS;
      var godTxt = k === 'day' ? u.dayMaster : tenGodName(p.ganShiShen);
      ctx.fillText(godTxt, cx, top + 202);
      // branch
      ctx.fillStyle = T.ink; ctx.font = '800 86px ' + FONT_SERIF;
      ctx.fillText(p.zhi, cx, top + 296);
      ctx.fillStyle = T.elem[p.zhiElem]; ctx.font = '800 20px ' + FONT_SANS;
      ctx.fillText(d.elems[p.zhiElem].name, cx, top + 326);
      ctx.fillStyle = T.muted; ctx.font = '700 19px ' + FONT_SANS;
      ctx.fillText(dishiName(p.diShi), cx, top + 352);
    });
    ctx.textAlign = 'left';

    // elements row
    var ey = 790;
    ctx.fillStyle = T.ink2; ctx.font = '800 22px ' + FONT_SANS;
    ctx.fillText(u.elementBalance, 92, ey);
    var colW = (W - 180) / 5;
    S.ELEMS.forEach(function (e, i) {
      var x = 90 + i * colW, cnt = chart.counts[e];
      ctx.fillStyle = T.elem[e]; ctx.font = '800 24px ' + FONT_SANS;
      ctx.fillText(d.elems[e].name, x, ey + 48);
      ctx.fillStyle = T.ink; ctx.font = '800 44px ' + FONT_SERIF;
      ctx.fillText(String(cnt), x, ey + 98);
      ctx.fillStyle = T.elemBg[e]; rr(ctx, x, ey + 114, colW - 26, 12, 6); ctx.fill();
      if (cnt) { ctx.fillStyle = T.elem[e]; rr(ctx, x, ey + 114, Math.max(14, (colW - 26) * Math.min(1, cnt / chart.totalChars)), 12, 6); ctx.fill(); }
    });

    // yongsin strip
    var sy = 968;
    ctx.fillStyle = T.card; rr(ctx, 90, sy, W - 180, 84, 18); ctx.fill();
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.6; ctx.lineWidth = 2; rr(ctx, 90, sy, W - 180, 84, 18); ctx.stroke(); ctx.globalAlpha = 1;
    var rightTxt = u.luckyColor + ' ' + d.elems[chart.analysis.yongsin].color;
    ctx.font = '700 22px ' + FONT_SANS; var rw = ctx.measureText(rightTxt).width;
    ctx.textAlign = 'right'; ctx.fillStyle = T.ink2;
    ctx.fillText(rightTxt, W - 116, sy + 52);
    ctx.textAlign = 'left';
    var leftTxt = u.yongsin + '  ' + elemName(chart.analysis.yongsin) + '  ·  ' + (chart.analysis.strength === 'strong' ? u.strengthStrong : u.strengthWeak);
    var maxLeft = W - 116 - 116 - rw - 28;
    var lf = 30;
    ctx.font = '800 ' + lf + 'px ' + FONT_SERIF;
    while (lf > 22 && ctx.measureText(leftTxt).width > maxLeft) { lf -= 2; ctx.font = '800 ' + lf + 'px ' + FONT_SERIF; }
    if (ctx.measureText(leftTxt).width > maxLeft) leftTxt = wrapLines(ctx, leftTxt, maxLeft, 1)[0];
    ctx.fillStyle = T.accentInk;
    ctx.fillText(leftTxt, 116, sy + 53);

    // headline + persona
    var dm = d.dayMaster[chart.dayGan];
    ctx.fillStyle = T.ink; ctx.font = '800 31px ' + FONT_SERIF;
    ctx.fillText(wrapLines(ctx, dm.title, W - 200, 1)[0], 92, 1104);
    ctx.fillStyle = T.ink2; ctx.font = '600 27px ' + FONT_SANS;
    var pl = wrapLines(ctx, dm.mask, W - 200, 2);
    pl.forEach(function (line, i) { ctx.fillText(line, 92, 1150 + i * 40); });

    // footer
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.35; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(92, 1244); ctx.lineTo(W - 92, 1244); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = T.muted; ctx.font = '600 20px ' + FONT_SANS;
    ctx.fillText(wrapLines(ctx, u.cardFooter, W - 200, 1)[0], 92, 1284);
    ctx.fillStyle = T.accent; ctx.font = '700 20px ' + FONT_SANS;
    ctx.fillText('kiyoung762-design.github.io/saju-on', 92, 1316);
    return cv;
  }

  /* ======================= INIT ======================= */
  function init() {
    var savedLang = null;
    try { savedLang = localStorage.getItem(LS_LANG); } catch (e) {}
    if (LANGS.indexOf(savedLang) < 0) savedLang = 'ko';

    // lang switch
    $('#langSwitch').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-lang]'); if (!b) return;
      applyLang(b.getAttribute('data-lang'));
    });
    // tabs
    $('#tabs').addEventListener('click', function (e) {
      var b = e.target.closest('.tab[data-tab]'); if (!b) return;
      switchTab(b.getAttribute('data-tab'));
    });
    $('#editBtn').addEventListener('click', showInput);

    // form listeners
    $$('input[name="cal"]').forEach(function (r) { r.addEventListener('change', onMainCalChange); });
    $('#yearSel').addEventListener('change', onMainDateChange);
    $('#monthSel').addEventListener('change', onMainDateChange);
    $('#unknownChk').addEventListener('change', onUnknownChange);
    $('#form').addEventListener('submit', function (e) {
      e.preventDefault();
      var errEl = $('#formError'); errEl.hidden = true;
      var inp = readMainInput();
      var chart;
      try { chart = S.compute(inp); }
      catch (err) { errEl.textContent = errText(err); errEl.hidden = false; return; }
      showLoading(function () {
        state.chart = chart; state.compat = null; state.tab = 'chart';
        showResult();
      });
    });

    applyLang(savedLang, { silent: true });
    showInput();

    // PWA: 서비스 워커 등록(오프라인 캐시). 실패해도 앱 동작에는 영향 없음.
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.UnmyeongApp = {
    getState: function () { return state; },
    applyLang: applyLang,
    drawShareCard: drawShareCard,
    buildShareText: buildShareText,
    showInput: showInput,
    showResult: showResult
  };
})();
