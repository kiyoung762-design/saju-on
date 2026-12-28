/* ============================================================
   운명 v15 풀패키지 — 4종 업그레이드
   ① 만세력 정밀도 옵션 (음력·윤달 안전 변환 · 진태양시 · 자시 기준)
   ② 오늘의 일진 · 행운 키 · 이달의 길일 달력
   ③ 우리 가족·모임 사주함 + 2인 궁합 진단 카드 (1080×1350 PNG)
   ④ 대운 10년 인생 그래프 + 삼재·아홉수·귀인 해 타임라인
   모든 계산은 기기 안에서 결정론적으로 (서버 요청 0).
   ============================================================ */
(function () {
  'use strict';
  var S = window.UnmyeongSaju;
  var LANGS = ['ko', 'en', 'ja', 'hi'];
  var LS_PREC = 'unmyeong_prec_v15';
  var LS_VAULT = 'unmyeong_vault_v15';
  var VAULT_MAX = 20;

  /* ---------- 공통 헬퍼 ---------- */
  function lang() { var l = document.documentElement.getAttribute('data-lang'); return LANGS.indexOf(l) >= 0 ? l : 'ko'; }
  function packRoot() { var P = window.UNMYEONG_V15 || {}; return P[lang()] || P.en || P.ko || { ui: {} }; }
  function ui() { return packRoot().ui || {}; }
  function pack() { return ui(); }
  function data() { return window.UNMYEONG_DATA[lang()] || window.UNMYEONG_DATA.ko; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function fmt(s, o) { return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] !== undefined ? o[k] : m; }); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function elemName(e) { return data().elems[e].name; }
  function tenGodName(ss) { return data().tenGodNames[ss] || ss; }
  var READ = {
    ko: { gan: ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'], zhi: ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'] },
    en: { gan: ['Gap', 'Eul', 'Byeong', 'Jeong', 'Mu', 'Gi', 'Gyeong', 'Sin', 'Im', 'Gye'], zhi: ['Ja', 'Chuk', 'In', 'Myo', 'Jin', 'Sa', 'O', 'Mi', 'Sin', 'Yu', 'Sul', 'Hae'] },
    ja: { gan: ['きのえ', 'きのと', 'ひのえ', 'ひのと', 'つちのえ', 'つちのと', 'かのえ', 'かのと', 'みずのえ', 'みずのと'], zhi: ['ね', 'うし', 'とら', 'う', 'たつ', 'み', 'うま', 'ひつじ', 'さる', 'とり', 'いぬ', 'い'] },
    hi: { gan: ['गप', 'उल', 'ब्योंग', 'जोंग', 'मु', 'गि', 'ग्योंग', 'सिन', 'इम', 'ग्ये'], zhi: ['जा', 'चुक', 'इन', 'म्यो', 'जिन', 'सा', 'ओ', 'मि', 'सिन', 'यु', 'सुल', 'हे'] }
  };
  function ganRead(g) { var r = READ[lang()] || READ.ko; var i = S.GAN.indexOf(g); return i >= 0 ? r.gan[i] : (g || ''); }
  function zhiRead(z) { var r = READ[lang()] || READ.ko; var i = S.ZHI.indexOf(z); return i >= 0 ? r.zhi[i] : (z || ''); }
  function groupLabel(key) {
    var d = data().ui;
    return ({ '비겁': d.groupPeer, '식상': d.groupOutput, '재성': d.groupWealth, '관성': d.groupOfficer, '인성': d.groupResource })[key] || key;
  }

  var api = null;

  /* ============================================================
     ① 만세력 정밀도 옵션
     ============================================================ */
  var CITIES = [
    { id: 'seoul', lon: 126.98, utc: 9 },
    { id: 'gwangju', lon: 126.85, utc: 9 },
    { id: 'busan', lon: 129.08, utc: 9 },
    { id: 'daegu', lon: 128.60, utc: 9 },
    { id: 'daejeon', lon: 127.42, utc: 9 },
    { id: 'jeju', lon: 126.53, utc: 9 },
    { id: 'tokyo', lon: 139.69, utc: 9 },
    { id: 'london', lon: -0.13, utc: 0 },
    { id: 'newyork', lon: -74.01, utc: -5 },
    { id: 'delhi', lon: 77.21, utc: 5.5 }
  ];
  function cityOf(id) { for (var i = 0; i < CITIES.length; i++) if (CITIES[i].id === id) return CITIES[i]; return CITIES[0]; }
  /* 입력한 출생지 표준시각 → 보정된 시각(분): 표준시→KST 절대시각 이동 + (진태양시면) 경도 보정 */
  function shiftMinFor(city, tst) {
    return Math.round((9 - city.utc) * 60 + (tst ? (city.lon - 135) * 4 : 0));
  }

  var prec = null;
  function loadPrec() {
    var p = { tst: true, city: 'seoul', jasi: 'unified' };
    try {
      var o = JSON.parse(localStorage.getItem(LS_PREC) || 'null');
      if (o && typeof o === 'object') {
        if (typeof o.tst === 'boolean') p.tst = o.tst;
        if (o.city && CITIES.some(function (c) { return c.id === o.city; })) p.city = o.city;
        if (o.jasi === 'split' || o.jasi === 'unified') p.jasi = o.jasi;
      }
    } catch (e) {}
    prec = p; return prec;
  }
  function getPrec() { if (!prec) loadPrec(); return prec; }
  function precSave() { try { localStorage.setItem(LS_PREC, JSON.stringify(getPrec())); } catch (e) {} }
  function setPrec(p) {
    var cur = getPrec();
    if (p && typeof p.tst === 'boolean') cur.tst = p.tst;
    if (p && p.city) cur.city = cityOf(p.city).id;
    if (p && (p.jasi === 'split' || p.jasi === 'unified')) cur.jasi = p.jasi;
    precSave();
  }

  function addMinutes(y, m, d, h, mi, delta) {
    var dt = new Date(0);
    dt.setUTCFullYear(y, m - 1, d); dt.setUTCHours(h, mi, 0, 0);
    var out = new Date(dt.getTime() + delta * 60000);
    return { y: out.getUTCFullYear(), m: out.getUTCMonth() + 1, d: out.getUTCDate(), h: out.getUTCHours(), mi: out.getUTCMinutes() };
  }
  function lunarLeapMonth(y) { try { return window.LunarYear.fromYear(y).getLeapMonth(); } catch (e) { return 0; } }
  function lunarDays(y, m, leap) {
    try { var lm = window.LunarMonth.fromYm(y, leap ? -m : m); if (lm) return lm.getDayCount(); } catch (e) {}
    return leap ? 29 : 30;
  }
  function toSolarBase(inp) {
    var cal = inp.cal === 'lunar' ? 'lunar' : 'solar';
    var y = +inp.y, m = +inp.m, d = +inp.d;
    if (!y || !m || !d) return null;
    if (cal === 'lunar') {
      var leap = !!inp.leap;
      if (leap && lunarLeapMonth(y) !== m) return null;
      try {
        var ls = window.Lunar.fromYmdHms(y, leap ? -m : m, d, 12, 0, 0);
        if (ls.getYear() !== y || ls.getMonth() !== (leap ? -m : m) || ls.getDay() !== d) return null;
        var so = ls.getSolar();
        return { y: so.getYear(), m: so.getMonth(), d: so.getDay() };
      } catch (e) { return null; }
    }
    var chk = window.Solar.fromYmdHms(y, m, d, 12, 0, 0);
    if (chk.getYear() !== y || chk.getMonth() !== m || chk.getDay() !== d) return null;
    return { y: y, m: m, d: d };
  }

  /* 사주 계산 — 정밀도 옵션 적용 (음력 변환 · 진태양시 · 자시 기준) */
  function compute(inp) {
    var p = getPrec();
    var hourUnknown = !!inp.hourUnknown || inp.hour === null || inp.hour === undefined;
    var cal = inp.cal === 'lunar' ? 'lunar' : 'solar';
    var leap = cal === 'lunar' && !!inp.leap;
    var y = +inp.y, m = +inp.m, d = +inp.d;
    var h = hourUnknown ? 12 : +inp.hour, mi = hourUnknown ? 0 : +inp.minute;
    var base;
    if (cal === 'lunar') {
      if (leap) {
        var lp = lunarLeapMonth(y);
        if (lp !== m) throw new Error(lp === 0 ? 'NO_LEAP_MONTH' : 'NO_LEAP_MONTH');
      }
      try { base = toSolarBase(inp); } catch (e) { base = null; }
      if (!base) throw new Error('INVALID_LUNAR_DATE');
    } else {
      base = toSolarBase(inp);
      if (!base) throw new Error('INVALID_SOLAR_DATE');
    }
    var city = cityOf(p.city);
    var shift = hourUnknown ? 0 : shiftMinFor(city, p.tst);
    var eff = addMinutes(base.y, base.m, base.d, h, mi, shift);
    var adjusted = {
      name: inp.name || '', gender: inp.gender === 'M' ? 'M' : 'F', cal: 'solar', leap: false,
      y: eff.y, m: eff.m, d: eff.d, hourUnknown: hourUnknown, hour: eff.h, minute: eff.mi, jasi: p.jasi
    };
    var chart = S.compute(adjusted);
    /* 표시용 원래 입력값 복원 — 화면·저장은 사용자가 넣은 그대로 보여 준다 */
    chart.input = { cal: cal, leap: leap, y: y, m: m, d: d, hour: hourUnknown ? null : h, minute: hourUnknown ? null : mi, hourUnknown: hourUnknown, gender: inp.gender === 'M' ? 'M' : 'F', name: String(inp.name || '').trim() };
    chart.solar = { y: base.y, m: base.m, d: base.d, h: h, mi: mi };
    chart.solarYear = base.y;
    chart.daYun.nowAge = new Date().getFullYear() - base.y;
    chart.prec = {
      tst: !!p.tst, city: city.id, lon: city.lon, utc: city.utc, jasi: p.jasi,
      shiftMin: shift, hourUnknown: hourUnknown, eff: eff, applied: !hourUnknown
    };
    return chart;
  }

  /* ---- 정밀도 컨트롤 HTML ---- */
  function jasiBtn(id, label, sub, cur) {
    return '<button type="button" class="prec-jbtn' + (cur === id ? ' is-on' : '') + '" data-v15-jasi="' + id + '" aria-pressed="' + (cur === id ? 'true' : 'false') + '"><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></button>';
  }
  function precControlsHtml() {
    var u = ui(), p = getPrec(), city = cityOf(p.city);
    var sh = shiftMinFor(city, p.tst);
    var cityNames = u.cityNames || {};
    var cname = cityNames[p.city] || p.city;
    var chips = CITIES.map(function (c) {
      return '<button type="button" class="prec-chip' + (c.id === p.city ? ' is-on' : '') + '" data-v15-city="' + c.id + '" aria-pressed="' + (c.id === p.city ? 'true' : 'false') + '">' + esc(cityNames[c.id] || c.id) + '</button>';
    }).join('');
    var shiftTxt = p.tst
      ? (sh === 0 ? u.precNoShift : fmt(u.precShiftFmt, { city: cname, sign: sh < 0 ? '−' : '+', min: Math.abs(sh) }))
      : u.precTstOff;
    return '' +
      '<div class="prec-row prec-row-tst">' +
        '<label class="toggle prec-toggle"><input type="checkbox" data-v15-tst' + (p.tst ? ' checked' : '') + '><span class="toggle-dot" aria-hidden="true"></span><span class="prec-toggle-lbl">' + esc(u.precTst) + '</span></label>' +
        '<span class="prec-shift' + (p.tst ? ' is-on' : '') + '" data-v15-shift>' + esc(shiftTxt) + '</span>' +
      '</div>' +
      '<div class="prec-row"><span class="prec-label">' + esc(u.precCityLbl) + '</span><div class="prec-chips" role="group" aria-label="' + esc(u.precCityAria) + '">' + chips + '</div></div>' +
      '<div class="prec-row"><span class="prec-label">' + esc(u.precJasiLbl) + '</span><div class="prec-jasi" role="group" aria-label="' + esc(u.precJasiAria) + '">' +
        jasiBtn('unified', u.jasiUnified, u.jasiUnifiedSub, p.jasi) + jasiBtn('split', u.jasiSplit, u.jasiSplitSub, p.jasi) +
      '</div></div>' +
      '<p class="prec-hint">' + esc(u.precTstHint) + '</p>';
  }
  function readFormInput() {
    var g = document.querySelector('input[name="gender"]:checked');
    var calEl = document.querySelector('input[name="cal"]:checked');
    var ySel = $('#yearSel'), mSel = $('#monthSel'), dSel = $('#daySel');
    if (!ySel || !mSel || !dSel) return null;
    return {
      name: ($('#nameInput') || {}).value || '', gender: g ? g.value : 'M', cal: calEl ? calEl.value : 'solar',
      leap: !!($('#leapChk') || {}).checked, y: +ySel.value, m: +mSel.value, d: +dSel.value,
      hourUnknown: !!($('#unknownChk') || {}).checked, hour: +($('#hourSel') || {}).value || 0, minute: +($('#minSel') || {}).value || 0
    };
  }
  function appliedNoteHtml(inp) {
    var u = ui(); if (!inp) return '';
    var p = getPrec(), city = cityOf(p.city), cityNames = u.cityNames || {};
    if (inp.hourUnknown) return '<span class="prec-applied-k">' + esc(u.precApplied) + '</span> ' + esc(u.precNoTime);
    var base = toSolarBase(inp); if (!base) return '';
    var sh = shiftMinFor(city, p.tst);
    var eff = addMinutes(base.y, base.m, base.d, +inp.hour, +inp.minute, sh);
    var shTxt = sh === 0 ? u.precNoShift : fmt(u.precShiftFmt, { city: cityNames[city.id] || city.id, sign: sh < 0 ? '−' : '+', min: Math.abs(sh) });
    return '<span class="prec-applied-k">' + esc(u.precApplied) + '</span> ' + esc(fmt(u.precAppliedFmt, {
      date: base.y + '.' + pad2(base.m) + '.' + pad2(base.d), time: pad2(+inp.hour) + ':' + pad2(+inp.minute),
      effDate: eff.y + '.' + pad2(eff.m) + '.' + pad2(eff.d), effTime: pad2(eff.h) + ':' + pad2(eff.mi), shift: shTxt
    }));
  }
  function renderFormPrec() {
    var box = document.getElementById('v15PrecBox'); if (!box) return;
    var u = ui();
    box.innerHTML = '' +
      '<div class="prec-head"><span class="prec-title"><span aria-hidden="true">⚙️</span> ' + esc(u.precTitle) + '</span><span class="prec-sub">' + esc(u.precSub) + '</span></div>' +
      '<div class="prec-controls" id="v15PrecControls">' + precControlsHtml() + '</div>' +
      '<p class="prec-applied" id="v15FormApplied">' + appliedNoteHtml(readFormInput()) + '</p>' +
      '<p class="prec-note">' + esc(u.precNote) + '</p>';
  }
  function updateFormNote() {
    var el = document.getElementById('v15FormApplied'); if (!el) return;
    el.innerHTML = appliedNoteHtml(readFormInput());
  }

  var precPanelOpen = false;
  function precBarHtml(c) {
    if (!c || !c.prec) return '';
    var u = ui(), pr = c.prec, cityNames = u.cityNames || {};
    var cname = cityNames[pr.city] || pr.city;
    var badges = [];
    var calBadge = c.input.cal === 'lunar' ? (u.precBadgeLunar + (c.input.leap ? ' · ' + u.precBadgeLeap : '')) : u.precBadgeSolar;
    badges.push('<span class="pb-badge is-cal" data-v15-pbadge="cal">' + esc(calBadge) + '</span>');
    if (pr.hourUnknown) {
      badges.push('<span class="pb-badge is-off" data-v15-pbadge="tst">' + esc(u.precBadgeNoTime) + '</span>');
    } else if (pr.tst) {
      badges.push('<span class="pb-badge is-on" data-v15-pbadge="tst">' + esc(fmt(u.precBadgeTstOn, { sign: pr.shiftMin < 0 ? '−' : '+', min: Math.abs(pr.shiftMin), city: cname })) + '</span>');
    } else {
      badges.push('<span class="pb-badge is-off" data-v15-pbadge="tst">' + esc(fmt(u.precBadgeTstOff, { city: cname })) + '</span>');
    }
    if (!pr.hourUnknown) badges.push('<span class="pb-badge is-jasi" data-v15-pbadge="jasi">' + esc(pr.jasi === 'split' ? u.precBadgeSplit : u.precBadgeUnified) + '</span>');
    var hp = c.pillars.hour ? c.pillars.hour.gan + c.pillars.hour.zhi : '—';
    badges.push('<span class="pb-badge is-gz" data-v15-pbadge="gz">' + esc(fmt(u.precBadgeFmt, { day: c.pillars.day.gan + c.pillars.day.zhi, hour: hp })) + '</span>');

    var applied;
    if (pr.hourUnknown) applied = '<b>' + esc(u.precApplied) + '</b> ' + esc(u.precNoTime);
    else {
      var inp = c.input, eff = pr.eff, shTxt = pr.shiftMin === 0 ? u.precNoShift : fmt(u.precShiftFmt, { city: cname, sign: pr.shiftMin < 0 ? '−' : '+', min: Math.abs(pr.shiftMin) });
      applied = '<b>' + esc(u.precApplied) + '</b> ' + esc(fmt(u.precAppliedFmt, {
        date: c.solar.y + '.' + pad2(c.solar.m) + '.' + pad2(c.solar.d), time: pad2(inp.hour) + ':' + pad2(inp.minute),
        effDate: eff.y + '.' + pad2(eff.m) + '.' + pad2(eff.d), effTime: pad2(eff.h) + ':' + pad2(eff.mi), shift: shTxt
      }));
    }
    return '' +
      '<section class="card prec-bar" id="precBar" data-city="' + pr.city + '" data-tst="' + (pr.tst ? '1' : '0') + '" data-jasi="' + pr.jasi + '" data-shift="' + pr.shiftMin + '" data-applied="' + (pr.applied ? 1 : 0) + '">' +
        '<div class="pb-head">' +
          '<div class="pb-title-wrap"><span class="pb-ico" aria-hidden="true">⚙️</span><b class="pb-title">' + esc(u.precTitle) + '</b><span class="pb-sub">' + esc(u.precSub) + '</span></div>' +
          '<button type="button" class="btn-sm pb-toggle" data-v15-act="prec-toggle" aria-expanded="' + (precPanelOpen ? 'true' : 'false') + '">' + esc(precPanelOpen ? u.precDone : u.precOpen) + '</button>' +
        '</div>' +
        '<div class="pb-badges">' + badges.join('') + '</div>' +
        '<p class="pb-applied">' + applied + '</p>' +
        '<div class="pb-panel"' + (precPanelOpen ? '' : ' hidden') + '>' + precControlsHtml() + '<p class="prec-note">' + esc(u.precNote) + '</p></div>' +
      '</section>';
  }

  function syncMainLunar() {
    var u = ui();
    var form = document.getElementById('form'); if (!form) return;
    var calEl = form.querySelector('input[name="cal"]:checked'); var cal = calEl ? calEl.value : 'solar';
    var leapField = document.getElementById('leapField'), leapChk = document.getElementById('leapChk'), note = document.getElementById('v15LunarNote');
    var ySel = document.getElementById('yearSel'), mSel = document.getElementById('monthSel'), dSel = document.getElementById('daySel');
    if (!ySel || !mSel || !dSel) return;
    if (leapField) leapField.hidden = cal !== 'lunar';
    if (cal !== 'lunar') {
      if (note) { note.hidden = true; note.textContent = ''; note.className = 'lunar-note'; }
      if (leapChk) leapChk.disabled = false;
      return;
    }
    var y = +ySel.value, m = +mSel.value;
    var lp = lunarLeapMonth(y);
    if (leapChk) {
      if (lp !== m) { leapChk.checked = false; leapChk.disabled = true; } else leapChk.disabled = false;
    }
    if (note) {
      note.hidden = false;
      if (lp === 0) { note.textContent = u.lunarLeapNone; note.className = 'lunar-note is-warn'; }
      else if (lp !== m) { note.textContent = fmt(u.lunarLeapOther, { m: lp }); note.className = 'lunar-note is-warn'; }
      else { note.textContent = fmt(u.lunarLeapOk, { y: y, m: m }); note.className = 'lunar-note is-ok'; }
    }
    var leap = !!(leapChk && leapChk.checked);
    var dim = lunarDays(y, m, leap);
    var curD = +dSel.value || 1, newD = Math.min(curD, dim);
    if (dSel.options.length !== dim || +dSel.value !== newD) {
      var html = '';
      for (var dd = 1; dd <= dim; dd++) html += '<option value="' + dd + '"' + (dd === newD ? ' selected' : '') + '>' + esc(dayLabelLocal(dd)) + '</option>';
      dSel.innerHTML = html; dSel.value = String(newD);
    }
    updateFormNote();
  }
  function dayLabelLocal(d) { var l = lang(); if (l === 'ko') return d + '일'; if (l === 'ja') return d + '日'; return String(d); }
  function yearLabelLocal(y) { var l = lang(); return l === 'ko' ? y + '년' : l === 'ja' ? y + '年' : String(y); }
  function monthLabelLocal(m) { var l = lang(); return l === 'ko' ? m + '월' : l === 'ja' ? m + '月' : String(m); }
  function hourLabelLocal(h) { var l = lang(); if (l === 'ko') return h + '시'; if (l === 'ja') return h + '時'; if (l === 'hi') return pad2(h) + ' घं'; return pad2(h) + ' h'; }
  function minuteLabelLocal(m) { var l = lang(); if (l === 'ko') return pad2(m) + '분'; if (l === 'ja') return pad2(m) + '分'; if (l === 'hi') return pad2(m) + ' मि'; return pad2(m) + ' min'; }

  /* ============================================================
     ② 오늘의 일진 · 길일 달력
     ============================================================ */
  var OFFICER_KEYS = ['建', '除', '滿', '平', '定', '執', '破', '危', '成', '收', '開', '閉'];
  var NOBLE = { '甲': ['丑', '未'], '戊': ['丑', '未'], '庚': ['丑', '未'], '乙': ['子', '申'], '己': ['子', '申'], '丙': ['亥', '酉'], '丁': ['亥', '酉'], '壬': ['卯', '巳'], '癸': ['卯', '巳'], '辛': ['寅', '午'] };
  var BRANCH_BREAK = ['子酉', '卯午', '辰丑', '未戌', '寅亥', '巳申'];
  var HYEONG_PAIRS = ['寅巳', '巳申', '申寅', '丑戌', '戌未', '未丑', '子卯'];
  var JAHYEONG = ['辰', '午', '酉', '亥'];
  var SAMHAP = [['申', '子', '辰'], ['寅', '午', '戌'], ['巳', '酉', '丑'], ['亥', '卯', '未']];
  var DOHWA_BR = ['子', '午', '卯', '酉'];
  var YEOKMA_BR = ['寅', '申', '巳', '亥'];
  var ELEM_HEX = { 목: '#5EE6A8', 화: '#FF6B5E', 토: '#F0B44A', 금: '#D5DCEA', 수: '#6FB6FF' };

  function triplePartner(z, bz) { if (z === bz) return false; for (var i = 0; i < SAMHAP.length; i++) { var g = SAMHAP[i]; if (g.indexOf(z) >= 0 && g.indexOf(bz) >= 0) return true; } return false; }
  function isHyeong(z, bz) { if (z === bz) return JAHYEONG.indexOf(z) >= 0; return HYEONG_PAIRS.indexOf(z + bz) >= 0; }
  function isPa(z, bz) { return BRANCH_BREAK.indexOf(z + bz) >= 0 || BRANCH_BREAK.indexOf(bz + z) >= 0; }
  function dowOf(y, m, d) { return new Date(y, m - 1, d).getDay(); }
  function daysInSolarMonth(y, m) { return new Date(y, m, 0).getDate(); }

  function dayGanInfo(y, m, d) {
    var so = window.Solar.fromYmdHms(y, m, d, 12, 0, 0);
    var lun = so.getLunar();
    var gz = lun.getDayInGanZhi();
    var mz = lun.getEightChar().getMonth().charAt(1);
    return { gz: gz, g: gz.charAt(0), z: gz.charAt(1), mz: mz, ganElem: S.GAN_ELEM[S.GAN.indexOf(gz.charAt(0))], zhiElem: S.ZHI_ELEM[S.ZHI.indexOf(gz.charAt(1))] };
  }

  var OFFICER_SCORE = {
    all: [0.3, 0.5, 0.4, 0, 0.4, 0.4, -1.2, 0, 0.8, 0.3, 0.9, -1.0],
    move: [0.2, 1.5, 0.2, 0, 0.2, 0.2, -1.2, 0, 0.6, 0.2, 1.0, -1.2],
    contract: [0.2, 0.2, 0.3, 0.1, 1.2, 1.2, -1.5, 0, 0.8, 0.4, 0.8, -1.0],
    open: [0.6, 0.2, 0.4, 0, 0.2, 0.2, -1.5, 0, 1.0, 0.3, 1.5, -1.5],
    love: [0.1, 0.1, 0.3, 0.2, 0.8, 0.2, -1.0, 0, 1.0, 0.2, 0.8, -0.8],
    travel: [0.2, 0.5, 0.2, 0.1, 0.2, 0.2, -1.0, 0.3, 0.8, 0.2, 1.0, -1.0],
    shop: [0.1, 0.1, 1.0, 0.1, 0.3, 0.3, -1.2, 0.1, 0.8, 1.0, 0.6, -0.8]
  };
  var GROUP_SCORE = {
    all: { '비겁': -0.3, '식상': 0.5, '재성': 0.6, '관성': 0.4, '인성': 0.5 },
    move: { '비겁': -0.3, '식상': 0.3, '재성': 0.3, '관성': 0.2, '인성': 0.5 },
    contract: { '비겁': -0.8, '식상': 0.4, '재성': 0.8, '관성': 0.6, '인성': 0.5 },
    open: { '비겁': -0.2, '식상': 0.5, '재성': 0.8, '관성': 0.5, '인성': 0.3 },
    love: { '비겁': -0.4, '식상': 0.9, '재성': 0.4, '관성': 0.3, '인성': 0.2 },
    travel: { '비겁': 0.1, '식상': 0.6, '재성': 0.3, '관성': -0.2, '인성': 0.3 },
    shop: { '비겁': -0.8, '식상': 0.5, '재성': 0.8, '관성': 0.0, '인성': 0.1 }
  };
  var TONE_RANK = { good: 0, neutral: 1, bad: 2 };

  function evalDay(c, y, m, d, purpose) {
    var gi0 = dayGanInfo(y, m, d);
    var g = gi0.g, z = gi0.z, mz = gi0.mz;
    var gi = S.GAN.indexOf(g), zi = S.ZHI.indexOf(z), mi = S.ZHI.indexOf(mz);
    var officerIdx = ((zi - mi) + 12) % 12;
    var ss = S.tenGod(c.dayGan, g);
    var grp = S.TEN_GOD_GROUP[ss];
    var ganElem = S.GAN_ELEM[gi], zhiElem = S.ZHI_ELEM[zi];
    var a = c.analysis, favs = [a.yongsin, a.huisin];
    var score = 0, reasons = [];
    if ((NOBLE[c.dayGan] || []).indexOf(z) >= 0) { score += 2.0; reasons.push({ code: 'noble', tone: 'good' }); }
    var bz = c.dayZhi;
    if (S.pairIn(S.BRANCH_HE6, z, bz)) { score += 1.6; reasons.push({ code: 'he', tone: 'good' }); }
    else if (S.pairIn(S.BRANCH_CLASH, z, bz)) { score -= 2.2; reasons.push({ code: 'clash', tone: 'bad' }); }
    else if (z === bz) { score += 0.3; reasons.push({ code: 'same', tone: 'neutral' }); }
    else if (triplePartner(z, bz)) { score += 1.0; reasons.push({ code: 'banhap', tone: 'good' }); }
    if (isHyeong(z, bz)) { score -= 1.0; reasons.push({ code: 'hyeong', tone: 'bad' }); }
    if (isPa(z, bz)) { score -= 0.8; reasons.push({ code: 'pa', tone: 'bad' }); }
    if (S.pairIn(S.BRANCH_HARM, z, bz)) { score -= 0.8; reasons.push({ code: 'hae', tone: 'bad' }); }
    if (favs.indexOf(ganElem) >= 0) { score += 0.9; reasons.push({ code: 'yong', tone: 'good' }); }
    else if (ganElem === a.gisin) { score -= 0.9; reasons.push({ code: 'gisin', tone: 'bad' }); }
    if (favs.indexOf(zhiElem) >= 0) score += 0.6; else if (zhiElem === a.gisin) score -= 0.6;
    var GT = GROUP_SCORE[purpose] || GROUP_SCORE.all;
    var gadd = GT[grp] || 0;
    score += gadd;
    if (ss === '겁재' && (purpose === 'shop' || purpose === 'contract' || purpose === 'all')) score -= 0.4;
    if (ss === '상관' && purpose === 'contract') score -= 0.4;
    var godTone = gadd > 0.2 ? 'good' : (gadd < -0.2 ? 'bad' : 'neutral');
    if (purpose === 'love' && DOHWA_BR.indexOf(z) >= 0) { score += 1.0; reasons.push({ code: 'dohwa', tone: 'good' }); }
    if ((purpose === 'travel' || purpose === 'move') && YEOKMA_BR.indexOf(z) >= 0) { score += 0.7; reasons.push({ code: 'yeokma', tone: 'good' }); }
    var T = OFFICER_SCORE[purpose] || OFFICER_SCORE.all;
    var oAdd = T[officerIdx] || 0;
    score += oAdd;
    reasons.push({ code: 'officer', key: officerIdx, tone: oAdd >= 0.5 ? 'good' : (oAdd <= -0.5 ? 'bad' : 'neutral') });
    reasons.push({ code: 'god', ss: ss, tone: godTone });
    reasons.sort(function (x, y2) { return TONE_RANK[x.tone] - TONE_RANK[y2.tone]; });
    var rating = score >= 2.1 ? 'good' : (score <= -0.9 ? 'caution' : 'neutral');
    return { y: y, m: m, d: d, gz: gi0.gz, g: g, z: z, ganElem: ganElem, zhiElem: zhiElem, ss: ss, grp: grp, officer: officerIdx, score: Math.round(score * 10) / 10, rating: rating, reasons: reasons };
  }

  function reasonChipHtml(r) {
    var u = ui(), text = '', cls = 'rc-' + r.tone;
    if (r.code === 'officer') text = fmt(u.calReasonOfficerFmt, { name: (u.calOfficers || [])[r.key] || '' });
    else if (r.code === 'god') text = fmt(u.calReasonGodFmt, { ss: tenGodName(r.ss) });
    else {
      var key = { noble: 'calReasonNoble', he: 'calReasonHe', banhap: 'calReasonBanhap', same: 'calReasonSame', clash: 'calReasonClash', hyeong: 'calReasonHyeong', pa: 'calReasonPa', hae: 'calReasonHae', yong: 'calReasonYong', gisin: 'calReasonGisin', dohwa: 'calReasonDohwa', yeokma: 'calReasonYeokma' }[r.code];
      text = key ? u[key] : r.code;
    }
    return '<span class="cal-chip ' + cls + '" data-reason="' + esc(r.code) + '">' + esc(text) + '</span>';
  }

  function todayRelations(c, g, z) {
    var rels = [];
    if (S.pairIn(S.STEM_HE, g, c.dayGan)) rels.push({ code: 'relStemHe', tone: 'good' });
    else if (S.pairIn(S.STEM_CLASH, g, c.dayGan)) rels.push({ code: 'relStemClash', tone: 'bad' });
    else if (g === c.dayGan) rels.push({ code: 'relStemSame', tone: 'neutral' });
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = c.pillars[k]; if (!p) return;
      if (S.pairIn(S.BRANCH_HE6, z, p.zhi)) rels.push({ code: 'relHe', tone: 'good', pillar: k });
      else if (S.pairIn(S.BRANCH_CLASH, z, p.zhi)) rels.push({ code: 'relClash', tone: 'bad', pillar: k });
      else if (z === p.zhi) rels.push({ code: 'relSame', tone: 'neutral', pillar: k });
      else if (triplePartner(z, p.zhi)) rels.push({ code: 'relBanhap', tone: 'good', pillar: k });
      if (isHyeong(z, p.zhi)) rels.push({ code: 'relHyeong', tone: 'bad', pillar: k });
      if (isPa(z, p.zhi)) rels.push({ code: 'relPa', tone: 'bad', pillar: k });
      if (S.pairIn(S.BRANCH_HARM, z, p.zhi)) rels.push({ code: 'relHae', tone: 'bad', pillar: k });
    });
    if ((NOBLE[c.dayGan] || []).indexOf(z) >= 0) rels.push({ code: 'relNoble', tone: 'good', star: true });
    if (DOHWA_BR.indexOf(z) >= 0) rels.push({ code: 'relDohwa', tone: 'good', star: true });
    if (YEOKMA_BR.indexOf(z) >= 0) rels.push({ code: 'relYeokma', tone: 'neutral', star: true });
    return rels;
  }
  function relChipHtml(r) {
    var u = ui(), d = data();
    var txt = u[r.code] || r.code;
    var who = '';
    if (r.pillar) who = fmt(u.todayRelPillarFmt, { pillar: d.ui[r.pillar + 'Pillar'] || '', gz: (function () { var p = curChart && curChart.pillars[r.pillar]; return p ? p.gan + p.zhi : ''; })() });
    return '<span class="rel-chip rel-' + r.tone + '" data-rel="' + esc(r.code) + '">' + (who ? '<b>' + esc(who) + '</b>' : '') + '<span>' + esc(txt) + '</span></span>';
  }

  var todayState = { ym: null, purpose: 'all', sel: null };
  var curChart = null;

  function todayTabHtml(c) {
    curChart = c;
    var u = ui(), p = pack();
    var now = new Date();
    var today = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
    if (!todayState.ym) todayState.ym = { y: today.y, m: today.m };
    if (!todayState.purpose) todayState.purpose = 'all';
    var dim = daysInSolarMonth(todayState.ym.y, todayState.ym.m);
    if (!todayState.sel || todayState.sel.y !== todayState.ym.y || todayState.sel.m !== todayState.ym.m) {
      todayState.sel = (todayState.ym.y === today.y && todayState.ym.m === today.m) ? { y: today.y, m: today.m, d: today.d } : { y: todayState.ym.y, m: todayState.ym.m, d: 1 };
    }
    if (todayState.sel.d > dim) todayState.sel.d = dim;

    /* --- 오늘의 일진 --- */
    var info = dayGanInfo(today.y, today.m, today.d);
    var tf = S.todayFortune(c, now);
    var ganSS = S.tenGod(c.dayGan, info.g);
    var zhiSS = S.tenGod(c.dayGan, S.hiddenOf(info.z)[0]);
    var grp = S.TEN_GOD_GROUP[ganSS];
    var band = tf.score >= 78 ? 'good' : (tf.score >= 58 ? 'mid' : 'low');
    var line = (((p.todayLines || {})[grp] || {})[band]) || '';
    var rels = todayRelations(c, info.g, info.z);
    var yong = c.analysis.yongsin, hui = c.analysis.huisin, d = data();
    var W = u.weekdays[dowOf(today.y, today.m, today.d)];
    var luckHtml = '' +
      '<div class="lk-item lk-color"><span class="lk-k">' + esc(u.todayLuckColor) + '</span>' +
        '<div class="lk-v"><span class="lk-swatch" style="background:' + ELEM_HEX[yong] + '" data-hex="' + ELEM_HEX[yong] + '"></span><b>' + esc(d.elems[yong].color) + '</b><code>' + ELEM_HEX[yong] + '</code></div>' +
        '<span class="lk-sub">' + esc(elemName(yong)) + '</span></div>' +
      '<div class="lk-item lk-color2"><span class="lk-k">' + esc(u.todayLuckColor2) + '</span>' +
        '<div class="lk-v"><span class="lk-swatch sm" style="background:' + ELEM_HEX[hui] + '" data-hex="' + ELEM_HEX[hui] + '"></span><b>' + esc(d.elems[hui].color) + '</b><code>' + ELEM_HEX[hui] + '</code></div>' +
        '<span class="lk-sub">' + esc(elemName(hui)) + '</span></div>' +
      '<div class="lk-item lk-num"><span class="lk-k">' + esc(u.todayLuckNumber) + '</span><div class="lk-v"><b class="lk-big">' + esc(d.elems[yong].numbers) + '</b></div><span class="lk-sub">' + esc(elemName(yong)) + '</span></div>' +
      '<div class="lk-item lk-dir"><span class="lk-k">' + esc(u.todayLuckDir) + '</span><div class="lk-v"><b class="lk-big">' + esc(d.elems[yong].dir) + '</b></div><span class="lk-sub">' + esc(elemName(yong)) + '</span></div>' +
      '<div class="lk-item lk-hour"><span class="lk-k">' + esc(u.todayLuckHour) + '</span><div class="lk-v"><b class="lk-big">' + esc((u.todayHours || {})[yong] || '') + '</b></div><span class="lk-sub">' + esc(elemName(yong)) + '</span></div>';

    var hero = '' +
      '<section class="card today-hero-card" id="todayV15Card" data-gz="' + info.gz + '" data-ss="' + ganSS + '" data-score="' + tf.score + '" data-band="' + band + '">' +
        '<div class="card-head"><h2 class="card-title">' + esc(u.todayTitle) + '<span class="hanja">' + esc(u.todaySub) + '</span></h2>' +
          '<span class="card-sub th-date">' + esc(fmt(u.todayDateFmt, { y: today.y, m: today.m, d: today.d, w: W })) + '</span></div>' +
        '<div class="th-main">' +
          '<div class="th-gz-wrap">' +
            '<span class="th-iljin-k">' + esc(u.todayIljinLbl) + '</span>' +
            '<div class="th-gz"><span class="th-gz-ch e-' + info.ganElem + '">' + info.g + '</span><span class="th-gz-ch e-' + info.zhiElem + '">' + info.z + '</span></div>' +
            '<div class="th-gz-meta"><span class="th-read">' + esc(ganRead(info.g)) + ' · ' + esc(zhiRead(info.z)) + '</span><span class="th-elems">' + esc(elemName(info.ganElem)) + ' · ' + esc(elemName(info.zhiElem)) + '</span></div>' +
          '</div>' +
          '<div class="th-score-box"><span class="th-score-k">' + esc(u.todayScoreLbl) + '</span>' +
            '<div class="th-score"><b>' + tf.score + '</b><small>' + esc(d.ui.scoreUnit || '') + '</small></div>' +
            '<span class="th-score-bar"><i style="width:' + tf.score + '%"></i></span></div>' +
        '</div>' +
        '<div class="th-pills">' +
          '<span class="th-pill"><small>' + esc(u.todayMyDayLbl) + '</small><b>' + esc(c.dayGan) + ' ' + esc(ganRead(c.dayGan)) + ' · ' + esc(elemName(c.dayElem)) + '</b></span>' +
          '<span class="th-pill"><small>' + esc(u.todayTenGodLbl) + '</small><b>' + esc(u.todayStemLbl) + ' ' + esc(tenGodName(ganSS)) + ' · ' + esc(u.todayBranchLbl) + ' ' + esc(tenGodName(zhiSS)) + '</b></span>' +
        '</div>' +
        '<p class="th-line"><span class="th-line-k">' + esc(u.todayLineLbl) + '</span>' + esc(line) + '</p>' +
        '<div class="subhead"><span class="sh-ico">⚖</span>' + esc(u.todayRelTitle) + '</div>' +
        (rels.length ? '<div class="th-rels">' + rels.map(relChipHtml).join('') + '</div>' : '<p class="th-rel-none">' + esc(u.todayRelNone) + '</p>') +
        '<div class="subhead"><span class="sh-ico">🍀</span>' + esc(u.todayLuckTitle) + '</div>' +
        '<div class="th-luck-grid">' + luckHtml + '</div>' +
      '</section>';

    /* --- 이달의 길일 달력 --- */
    var purpose = todayState.purpose;
    var ym = todayState.ym;
    var dim2 = daysInSolarMonth(ym.y, ym.m);
    var evals = [];
    for (var dd = 1; dd <= dim2; dd++) evals.push(evalDay(c, ym.y, ym.m, dd, purpose));
    var firstDow = dowOf(ym.y, ym.m, 1);
    var cells = '';
    for (var b = 0; b < firstDow; b++) cells += '<span class="cal-blank" aria-hidden="true"></span>';
    evals.forEach(function (ev) {
      var isSel = todayState.sel && todayState.sel.d === ev.d && todayState.sel.m === ev.m && todayState.sel.y === ev.y;
      var isToday = ev.y === today.y && ev.m === today.m && ev.d === today.d;
      var mark = ev.rating === 'good' ? '⭐' : (ev.rating === 'caution' ? '⚠' : '·');
      var label = fmt(u.calDetailFmt, { w: u.weekdays[dowOf(ev.y, ev.m, ev.d)], m: ev.m, d: ev.d, gz: ev.gz, gan: ganRead(ev.g), zhi: zhiRead(ev.z) }) + ' · ' + u.ratings[ev.rating];
      cells += '<button type="button" class="cal-cell is-' + ev.rating + (isSel ? ' is-sel' : '') + (isToday ? ' is-today' : '') + '" data-v15-day="' + ev.d + '" data-rating="' + ev.rating + '" data-score="' + ev.score + '" aria-pressed="' + (isSel ? 'true' : 'false') + '" aria-label="' + esc(label) + '">' +
        '<span class="cc-d">' + ev.d + '</span><span class="cc-gz">' + ev.gz + '</span><span class="cc-mark" aria-hidden="true">' + mark + '</span></button>';
    });
    var wkHead = u.weekdays.map(function (w, i) { return '<span class="cal-wk' + (i === 0 ? ' is-sun' : (i === 6 ? ' is-sat' : '')) + '">' + esc(w) + '</span>'; }).join('');
    var pkeys = ['all', 'move', 'contract', 'open', 'love', 'travel', 'shop'];
    var pChips = pkeys.map(function (k) {
      return '<button type="button" class="pchip' + (purpose === k ? ' is-on' : '') + '" data-v15-purpose="' + k + '" aria-pressed="' + (purpose === k ? 'true' : 'false') + '">' + esc(u.purposes[k]) + '</button>';
    }).join('');
    var selEv = evals.filter(function (ev) { return todayState.sel && ev.d === todayState.sel.d; })[0] || evals[0];
    var detail = '' +
      '<div class="cal-detail is-' + selEv.rating + '" id="calDetail" data-rating="' + selEv.rating + '" data-score="' + selEv.score + '" data-date="' + selEv.y + '-' + pad2(selEv.m) + '-' + pad2(selEv.d) + '" data-gz="' + selEv.gz + '" data-officer="' + OFFICER_KEYS[selEv.officer] + '">' +
        '<div class="cd-head"><b class="cd-date">' + esc(fmt(u.calDetailFmt, { w: u.weekdays[dowOf(selEv.y, selEv.m, selEv.d)], m: selEv.m, d: selEv.d, gz: selEv.gz, gan: ganRead(selEv.g), zhi: zhiRead(selEv.z) })) + '</b>' +
          '<span class="cd-badge">' + esc(u.ratingLong[selEv.rating]) + '</span></div>' +
        '<div class="cd-reasons">' + selEv.reasons.map(reasonChipHtml).join('') + '</div>' +
        '<p class="cd-tip">' + esc((((p.calTips || {})[purpose] || {})[selEv.rating]) || '') + '</p>' +
      '</div>';
    var legend = '' +
      '<div class="cal-legend"><span class="cl-item is-good">' + esc(u.calLegendGood) + '</span><span class="cl-item is-neutral">' + esc(u.calLegendNeutral) + '</span><span class="cl-item is-caution">' + esc(u.calLegendCaution) + '</span></div>';

    var cal = '' +
      '<section class="card cal-card" id="luckyCalCard" data-month="' + ym.y + '-' + pad2(ym.m) + '" data-purpose="' + purpose + '">' +
        '<div class="card-head"><h2 class="card-title">' + esc(u.calTitle) + '<span class="hanja">' + esc(u.calSub) + '</span></h2>' +
          '<div class="cal-nav"><button type="button" class="cal-nav-btn" data-v15-cal="-1" aria-label="' + esc(u.calPrev) + '">‹</button>' +
            '<b class="cal-month" id="calMonthLabel">' + esc(fmt(u.calMonthFmt, { y: ym.y, m: ym.m })) + '</b>' +
            '<button type="button" class="cal-nav-btn" data-v15-cal="1" aria-label="' + esc(u.calNext) + '">›</button></div></div>' +
        '<div class="cal-purposes"><span class="prec-label">' + esc(u.calPurposeLbl) + '</span><div class="pchips" role="group">' + pChips + '</div></div>' +
        '<div class="cal-grid" role="grid" aria-label="' + esc(u.calTitle) + '">' + wkHead + cells + '</div>' +
        legend + detail +
        '<p class="cal-note">' + esc(u.calNote) + '</p>' +
      '</section>';
    return '<div class="today-wrap" data-today="' + today.y + '-' + pad2(today.m) + '-' + pad2(today.d) + '">' + hero + cal + '</div>';
  }

  function navCal(dir) {
    if (!todayState.ym) return;
    var y = todayState.ym.y, m = todayState.ym.m + (dir > 0 ? 1 : -1);
    if (m < 1) { m = 12; y--; } else if (m > 12) { m = 1; y++; }
    if (y < 1900 || y > 2100) return;
    todayState.ym = { y: y, m: m };
    todayState.sel = null;
    if (api && api.rerenderToday) api.rerenderToday();
  }

  /* ============================================================
     ③ 우리 가족·모임 사주함 + 2인 궁합 진단 카드
     ============================================================ */
  var vaultCache = { key: '', url: '' };
  var vaultState = { formOpen: false, editId: null, draft: null, sel: [], mode: 'lover', formErr: '' };
  var vault = null;
  function loadVault() {
    if (vault) return vault;
    try { vault = JSON.parse(localStorage.getItem(LS_VAULT) || '[]'); if (!Array.isArray(vault)) vault = []; } catch (e) { vault = []; }
    return vault;
  }
  function persistVault() { try { localStorage.setItem(LS_VAULT, JSON.stringify(loadVault())); } catch (e) {} }
  function vaultInput(r) {
    return { name: r.name || '', gender: r.gender === 'M' ? 'M' : 'F', cal: r.cal === 'lunar' ? 'lunar' : 'solar', leap: !!r.leap, y: +r.y, m: +r.m, d: +r.d, hourUnknown: !!r.hourUnknown, hour: r.hour == null ? 12 : +r.hour, minute: r.minute == null ? 0 : +r.minute };
  }
  function emptyDraft() { return { name: '', relation: 'family', gender: 'F', cal: 'solar', leap: false, y: 1990, m: 1, d: 1, hour: 12, minute: 0, hourUnknown: false }; }
  function vaultMetaText(r) {
    var u = ui(), d = data().ui;
    var calTxt = r.cal === 'lunar' ? u.precBadgeLunar + ' ' + r.y + '.' + r.m + '.' + r.d + (r.leap ? ' (' + u.precBadgeLeap + ')' : '') : u.precBadgeSolar + ' ' + r.y + '.' + pad2(r.m) + '.' + pad2(r.d);
    var tTxt = r.hourUnknown ? d.timeUnknown : pad2(r.hour) + ':' + pad2(r.minute);
    return calTxt + ' · ' + tTxt + ' · ' + d[r.gender === 'M' ? 'male' : 'female'];
  }
  function vaultDay(r) {
    try { var ch = compute(vaultInput(r)); return { gz: ch.pillars.day.gan + ch.pillars.day.zhi, gan: ch.dayGan, elem: ch.dayElem }; }
    catch (e) { return null; }
  }
  function optHtml(arr, labelFn, sel) {
    return arr.map(function (v) { return '<option value="' + v + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(labelFn(v)) + '</option>'; }).join('');
  }
  function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; }

  function vaultItemHtml(r) {
    var u = ui(), day = vaultDay(r);
    var picked = vaultState.sel.indexOf(r.id) >= 0;
    var rel = r.relation || 'family';
    return '<div class="vlt-item' + (picked ? ' is-picked' : '') + '" data-vlt-id="' + esc(r.id) + '" data-rel="' + esc(rel) + '">' +
      '<div class="vlt-main">' +
        '<span class="vlt-av' + (day ? ' e-' + day.elem : '') + '" aria-hidden="true">' + (day ? day.gan : '·') + '</span>' +
        '<div class="vlt-info"><div class="vlt-name-row"><b class="vlt-name">' + esc(r.name || (u.vaultRels[rel] || '')) + '</b>' +
          '<span class="vlt-rel rel-' + esc(rel) + '">' + esc((u.vaultRels || {})[rel] || rel) + '</span></div>' +
          '<div class="vlt-meta">' + esc(vaultMetaText(r)) + (day ? ' · ' + esc(fmt(u.vaultDayPillarFmt, { gz: day.gz })) : '') + '</div></div>' +
      '</div>' +
      '<div class="vlt-acts">' +
        '<button type="button" class="btn-sm primary" data-vlt-act="load" data-id="' + esc(r.id) + '">' + esc(u.vaultLoad) + '</button>' +
        '<button type="button" class="btn-sm vlt-pick' + (picked ? ' is-picked' : '') + '" data-vlt-act="pick" data-id="' + esc(r.id) + '" aria-pressed="' + (picked ? 'true' : 'false') + '">' + esc(picked ? u.vaultPickOn : u.vaultPickBtn) + '</button>' +
        '<button type="button" class="btn-sm" data-vlt-act="edit" data-id="' + esc(r.id) + '">' + esc(u.vaultEdit) + '</button>' +
        '<button type="button" class="btn-sm danger" data-vlt-act="del" data-id="' + esc(r.id) + '">' + esc(u.vaultDel) + '</button>' +
      '</div></div>';
  }

  function vaultFormHtml(dr) {
    var u = ui(), ux = data().ui;
    var y = dr.y, m = dr.m;
    var lp = lunarLeapMonth(y);
    var canLeap = dr.cal === 'lunar' && lp === m;
    var leap = canLeap && dr.leap;
    var dim = dr.cal === 'lunar' ? lunarDays(y, m, leap) : daysInSolarMonth(y, m);
    var day = Math.min(dr.d || 1, dim);
    var rels = ['me', 'lover', 'spouse', 'family', 'friend', 'colleague'];
    var relChips = rels.map(function (k) {
      return '<label class="mode-chip"><input type="radio" name="vltRel" value="' + k + '"' + ((dr.relation || 'family') === k ? ' checked' : '') + '><span>' + esc(u.vaultRels[k]) + '</span></label>';
    }).join('');
    var yearNow = new Date().getFullYear();
    return '<form id="vaultForm" class="vlt-form" novalidate autocomplete="off" data-edit="' + esc(vaultState.editId || '') + '">' +
      '<div class="vlt-form-head"><b>' + esc(vaultState.editId ? u.vaultEditTitle : u.vaultNewTitle) + '</b><button type="button" class="btn-sm" data-vlt-act="form-close" aria-label="' + esc(u.vaultCancel) + '">✕</button></div>' +
      '<div class="field"><label class="field-label compact" for="vltName">' + esc(u.vaultNameLbl) + '</label><input class="input" id="vltName" type="text" maxlength="24" value="' + esc(dr.name || '') + '" placeholder="' + esc(u.vaultNamePh) + '"></div>' +
      '<div class="field"><span class="field-label compact">' + esc(u.vaultRelLbl) + '</span><div class="mode-chips" role="radiogroup" aria-label="' + esc(u.vaultRelLbl) + '">' + relChips + '</div></div>' +
      '<div class="field-row">' +
        '<div class="field"><span class="field-label compact">' + esc(ux.genderLabel) + '</span><div class="seg" role="radiogroup"><label class="seg-item"><input type="radio" name="vltGender" value="M"' + (dr.gender === 'M' ? ' checked' : '') + '><span>' + esc(ux.male) + '</span></label><label class="seg-item"><input type="radio" name="vltGender" value="F"' + (dr.gender !== 'M' ? ' checked' : '') + '><span>' + esc(ux.female) + '</span></label></div></div>' +
        '<div class="field"><span class="field-label compact">' + esc(ux.calLabel) + '</span><div class="seg" role="radiogroup"><label class="seg-item"><input type="radio" name="vltCal" value="solar"' + (dr.cal !== 'lunar' ? ' checked' : '') + '><span>' + esc(u.precBadgeSolar) + '</span></label><label class="seg-item"><input type="radio" name="vltCal" value="lunar"' + (dr.cal === 'lunar' ? ' checked' : '') + '><span>' + esc(u.precBadgeLunar) + '</span></label></div></div>' +
      '</div>' +
      (dr.cal === 'lunar' ? '<div class="field field-leap"><label class="toggle' + (canLeap ? '' : ' is-disabled') + '"><input type="checkbox" id="vltLeap"' + (leap ? ' checked' : '') + (canLeap ? '' : ' disabled') + '><span class="toggle-dot" aria-hidden="true"></span><span>' + esc(u.precBadgeLeap) + '</span></label>' +
        '<span class="lunar-note-inline">' + esc(lp === 0 ? u.lunarNoLeapShort : (lp === m ? fmt(u.lunarLeapOk, { y: y, m: m }) : fmt(u.lunarLeapOther, { m: lp }))) + '</span></div>' : '') +
      '<div class="field"><span class="field-label compact">' + esc(ux.dateLabel) + '</span><div class="date-row">' +
        '<select id="vltYear" class="select" aria-label="year">' + optHtml(range(1900, yearNow), yearLabelLocal, y) + '</select>' +
        '<select id="vltMonth" class="select" aria-label="month">' + optHtml(range(1, 12), monthLabelLocal, m) + '</select>' +
        '<select id="vltDay" class="select" aria-label="day">' + optHtml(range(1, dim), dayLabelLocal, day) + '</select></div></div>' +
      '<div class="field"><div class="field-head"><label class="field-label compact" for="vltHour">' + esc(ux.timeLabel) + '</label>' +
        '<label class="toggle toggle-sm"><input type="checkbox" id="vltUnknown"' + (dr.hourUnknown ? ' checked' : '') + '><span class="toggle-dot" aria-hidden="true"></span><span>' + esc(ux.timeUnknown) + '</span></label></div>' +
        '<div class="date-row time-row"><select id="vltHour" class="select" aria-label="hour"' + (dr.hourUnknown ? ' disabled' : '') + '>' + optHtml(range(0, 23), hourLabelLocal, dr.hour) + '</select>' +
        '<select id="vltMin" class="select" aria-label="minute"' + (dr.hourUnknown ? ' disabled' : '') + '>' + optHtml([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], minuteLabelLocal, Math.round((dr.minute || 0) / 5) * 5 % 60) + '</select></div></div>' +
      '<p class="form-error" id="vltError"' + (vaultState.formErr ? '' : ' hidden') + '>' + esc(vaultState.formErr || '') + '</p>' +
      '<div class="vlt-form-actions"><button type="submit" class="btn-primary vlt-submit"><span aria-hidden="true">💾</span><span>' + esc(u.vaultSave) + '</span></button></div>' +
    '</form>';
  }

  function chemOf(a, b) {
    if (S.GEN[a.dayElem] === b.dayElem || S.GEN[b.dayElem] === a.dayElem) return 'gen';
    if (S.CTRL[a.dayElem] === b.dayElem || S.CTRL[b.dayElem] === a.dayElem) return 'ctrl';
    return 'same';
  }
  function bandIdxOf(score) { var bands = data().compat.bands; for (var i = 0; i < bands.length; i++) if (score >= bands[i].min) return i; return bands.length - 1; }

  function vaultShareData() {
    if (vaultState.sel.length !== 2) return null;
    var list = loadVault();
    var a = null, b = null;
    list.forEach(function (r) { if (r.id === vaultState.sel[0]) a = r; if (r.id === vaultState.sel[1]) b = r; });
    if (!a || !b) return null;
    try {
      var cA = compute(vaultInput(a)), cB = compute(vaultInput(b));
      var res = S.compat(cA, cB);
      return { a: a, b: b, cA: cA, cB: cB, res: res, mode: vaultState.mode || 'lover' };
    } catch (e) { return null; }
  }
  function vaultPreviewUrl(sd) {
    var key = [sd.a.id, sd.b.id, sd.mode, lang(), JSON.stringify(getPrec()), sd.res.score, sd.a.ts, sd.b.ts].join('|');
    if (vaultCache.key === key && vaultCache.url) return vaultCache.url;
    var cv = drawCompatCard(sd.cA, sd.cB, sd.res, sd.mode);
    var url = cv.toDataURL('image/png');
    vaultCache = { key: key, url: url };
    return url;
  }
  function modeChipsHtml(name, cur, attr) {
    var modes = data().compat.modes || {};
    var keys = ['lover', 'crush', 'married', 'friend', 'partner'];
    return keys.map(function (k) {
      var m = modes[k] || { label: k };
      return '<label class="mode-chip"><input type="radio" name="' + name + '" value="' + k + '" ' + attr + (cur === k ? ' checked' : '') + '><span>' + esc(m.label) + '</span></label>';
    }).join('');
  }
  function vaultShareHtml() {
    var u = ui();
    if (!vaultState.sel.length) return '';
    if (vaultState.sel.length < 2) return '<p class="vlt-pick-note" id="vltPickNote">' + esc(u.vaultPickNeed) + '</p>';
    var sd = vaultShareData();
    if (!sd) return '<p class="vlt-pick-note" id="vltPickNote">' + esc(u.vaultErr) + '</p>';
    var url = vaultPreviewUrl(sd);
    var nmA = sd.a.name || (u.vaultRels[sd.a.relation || 'family'] || '');
    var nmB = sd.b.name || (u.vaultRels[sd.b.relation || 'family'] || '');
    return '<div class="vlt-share" id="vltShare" data-a="' + esc(sd.a.id) + '" data-b="' + esc(sd.b.id) + '" data-mode="' + esc(sd.mode) + '" data-score="' + sd.res.score + '">' +
      '<div class="vlt-share-head"><div class="vls-title"><b>' + esc(u.vaultShareTitle) + '</b><span>' + esc(u.vaultShareSub) + '</span></div>' +
        '<span class="vls-pair">' + esc(nmA) + ' ♡ ' + esc(nmB) + ' · <b>' + sd.res.score + '</b></span></div>' +
      '<div class="field"><span class="field-label compact">' + esc(u.vaultCardModeLbl) + '</span><div class="mode-chips" role="radiogroup" aria-label="' + esc(u.vaultCardModeLbl) + '">' + modeChipsHtml('vltMode', sd.mode, 'data-vlt-mode') + '</div></div>' +
      '<div class="vlt-prev"><img id="vltCardImg" src="' + url + '" alt="' + esc(u.vaultPreviewAlt) + '" width="1080" height="1350"></div>' +
      '<div class="share-actions"><button type="button" class="btn-sm primary" data-vlt-act="compat-go">' + esc(u.vaultCompatGo) + '</button>' +
        '<button type="button" class="btn-sm" data-vlt-act="card-save">' + esc(u.vaultCardSave) + '</button></div>' +
    '</div>';
  }

  function vaultHtml(c) {
    var u = ui(); var list = loadVault();
    if (!vaultState.draft) vaultState.draft = emptyDraft();
    return '<section class="card vlt-card" id="vaultCard" data-count="' + list.length + '">' +
      '<div class="card-head"><h2 class="card-title">' + esc(u.vaultTitle) + '<span class="hanja">' + esc(u.vaultSub) + '</span></h2>' +
        '<span class="card-sub vlt-count">' + esc(fmt(u.vaultCountFmt, { n: list.length, max: VAULT_MAX })) + '</span></div>' +
      '<div class="vlt-top"><button type="button" class="btn-sm primary" data-vlt-act="form-open">' + esc(u.vaultAdd) + '</button>' +
        '<span class="vlt-pick-hint">' + esc(u.vaultPickHint) + '</span></div>' +
      (list.length ? '<div class="vlt-list" id="vltList">' + list.map(vaultItemHtml).join('') + '</div>' : '<div class="saved-empty">' + esc(u.vaultEmpty) + '</div>') +
      (vaultState.formOpen ? vaultFormHtml(vaultState.draft) : '') +
      vaultShareHtml() +
    '</section>';
  }

  function captureVaultDraft() {
    var f = document.getElementById('vaultForm'); if (!f) return null;
    var d = vaultState.draft || emptyDraft();
    var el = document.getElementById('vltName'); if (el) d.name = el.value;
    var rel = f.querySelector('input[name="vltRel"]:checked'); if (rel) d.relation = rel.value;
    var g = f.querySelector('input[name="vltGender"]:checked'); if (g) d.gender = g.value;
    var cal = f.querySelector('input[name="vltCal"]:checked'); if (cal) d.cal = cal.value;
    var lp = document.getElementById('vltLeap'); if (lp) d.leap = !!lp.checked;
    var y = document.getElementById('vltYear'); if (y) d.y = +y.value;
    var m = document.getElementById('vltMonth'); if (m) d.m = +m.value;
    var dd = document.getElementById('vltDay'); if (dd) d.d = +dd.value;
    var hr = document.getElementById('vltHour'); if (hr) d.hour = +hr.value;
    var mn = document.getElementById('vltMin'); if (mn) d.minute = +mn.value;
    var unk = document.getElementById('vltUnknown'); if (unk) d.hourUnknown = !!unk.checked;
    vaultState.draft = d; return d;
  }
  function vaultFormStructuralChange() {
    captureVaultDraft();
    var d = vaultState.draft;
    if (d.cal === 'lunar' && d.leap && lunarLeapMonth(d.y) !== d.m) d.leap = false;
    var dim = d.cal === 'lunar' ? lunarDays(d.y, d.m, d.leap) : daysInSolarMonth(d.y, d.m);
    if (d.d > dim) d.d = dim;
    if (api && api.rerenderShare) api.rerenderShare({ keepScroll: true });
  }
  function vaultAct(act, id) {
    var u = ui(), list = loadVault();
    if (act === 'form-open') {
      vaultState.formOpen = true; vaultState.editId = null; vaultState.draft = emptyDraft(); vaultState.formErr = '';
      if (api) api.rerenderShare({ keepScroll: true });
      return;
    }
    if (act === 'form-close') {
      vaultState.formOpen = false; vaultState.editId = null; vaultState.draft = null; vaultState.formErr = '';
      if (api) api.rerenderShare({ keepScroll: true });
      return;
    }
    var rec = null; list.forEach(function (r) { if (r.id === id) rec = r; });
    if (act === 'edit' && rec) {
      vaultState.formOpen = true; vaultState.editId = rec.id; vaultState.formErr = '';
      vaultState.draft = { name: rec.name || '', relation: rec.relation || 'family', gender: rec.gender === 'M' ? 'M' : 'F', cal: rec.cal === 'lunar' ? 'lunar' : 'solar', leap: !!rec.leap, y: +rec.y, m: +rec.m, d: +rec.d, hour: rec.hour == null ? 12 : +rec.hour, minute: rec.minute == null ? 0 : +rec.minute, hourUnknown: !!rec.hourUnknown };
      if (api) api.rerenderShare({ keepScroll: true });
      return;
    }
    if (act === 'del' && rec) {
      vault = list.filter(function (r) { return r.id !== id; });
      vaultState.sel = vaultState.sel.filter(function (x) { return x !== id; });
      persistVault();
      if (vaultState.editId === id) { vaultState.formOpen = false; vaultState.editId = null; vaultState.draft = null; }
      if (api) { api.rerenderShare({ keepScroll: true }); api.toast(u.vaultDeletedToast); }
      return;
    }
    if (act === 'load' && rec) {
      if (api && api.openChartFromInput) {
        try { api.openChartFromInput(vaultInput(rec)); api.toast(u.vaultLoadedToast); }
        catch (e) { api.toast(u.vaultErr); }
      }
      return;
    }
    if (act === 'pick' && rec) {
      var i = vaultState.sel.indexOf(id);
      if (i >= 0) vaultState.sel.splice(i, 1);
      else if (vaultState.sel.length >= 2) { if (api) api.toast(u.vaultPickTooMany); return; }
      else vaultState.sel.push(id);
      if (api) api.rerenderShare({ keepScroll: true });
      return;
    }
    if (act === 'compat-go') {
      var sd = vaultShareData(); if (!sd) return;
      if (api && api.openCompatPair) api.openCompatPair(vaultInput(sd.a), vaultInput(sd.b), sd.mode);
      return;
    }
    if (act === 'card-save') {
      var sd2 = vaultShareData(); if (!sd2) return;
      var cv = drawCompatCard(sd2.cA, sd2.cB, sd2.res, sd2.mode);
      downloadCanvas(cv, compatCardFilename(sd2.a.name, sd2.b.name));
      if (api) api.toast(u.vaultCardToast);
      return;
    }
  }
  function compatCardFilename(na, nb) {
    var l = lang();
    var base = l === 'ko' ? '운명-궁합카드' : l === 'ja' ? '運命-相性カード' : l === 'hi' ? 'Niyati-Sambandh-Card' : 'Unmyeong-Bond-Card';
    return base + '.png';
  }
  function downloadCanvas(cv, filename) {
    var a = document.createElement('a');
    a.href = cv.toDataURL('image/png'); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
  }
  function submitVaultForm() {
    var u = ui();
    var d = captureVaultDraft(); if (!d) return;
    vaultState.formErr = '';
    var inp = { name: d.name || '', gender: d.gender, cal: d.cal, leap: !!d.leap, y: d.y, m: d.m, d: d.d, hourUnknown: !!d.hourUnknown, hour: d.hour, minute: d.minute };
    try { compute(inp); }
    catch (err) {
      var m = err && err.message;
      vaultState.formErr = (m === 'NO_LEAP_MONTH') ? u.errLeap : (m === 'INVALID_LUNAR_DATE' || m === 'INVALID_SOLAR_DATE') ? (m === 'INVALID_LUNAR_DATE' ? u.errLeap : u.vaultErr) : u.vaultErr;
      var e = document.getElementById('vltError'); if (e) { e.textContent = vaultState.formErr; e.hidden = false; }
      return;
    }
    var list = loadVault();
    if (vaultState.editId) {
      list.forEach(function (r) { if (r.id === vaultState.editId) { r.name = inp.name; r.relation = d.relation; r.gender = inp.gender; r.cal = inp.cal; r.leap = inp.leap; r.y = inp.y; r.m = inp.m; r.d = inp.d; r.hour = inp.hour; r.minute = inp.minute; r.hourUnknown = inp.hourUnknown; r.ts = Date.now(); } });
      vaultState.editId = null;
      vaultState.formOpen = false; vaultState.draft = null;
      persistVault(); vaultCache = { key: '', url: '' };
      if (api) { api.rerenderShare({ keepScroll: true }); api.toast(u.vaultUpdatedToast); }
      return;
    }
    if (list.length >= VAULT_MAX) { if (api) api.toast(u.vaultFull); return; }
    list.push({ id: 'v' + Date.now() + Math.floor(Math.random() * 900 + 100), name: inp.name, relation: d.relation || 'family', gender: inp.gender, cal: inp.cal, leap: inp.leap, y: inp.y, m: inp.m, d: inp.d, hour: inp.hour, minute: inp.minute, hourUnknown: inp.hourUnknown, ts: Date.now() });
    vaultState.formOpen = false; vaultState.draft = null;
    persistVault();
    if (api) { api.rerenderShare({ keepScroll: true }); api.toast(u.vaultSavedToast); }
  }

  /* ---------- 2인 궁합 진단 카드 (1080×1350 Canvas PNG) ---------- */
  var CARD_T = {
    ko: { bg: '#08040A', bg2: '#1B0812', accent: '#F6C84C', accent2: '#FFE08A', seal: '#EF3340', sealRGBA: 'rgba(239,51,64,.50)', accentRGBA: 'rgba(246,200,76,.30)', ink: '#F5EDE0', ink2: '#D9C9B4', muted: '#B59C86', panel: 'rgba(22,10,20,.74)' },
    en: { bg: '#05050B', bg2: '#12102A', accent: '#C9A6FF', accent2: '#E2E8F0', seal: '#A855F7', sealRGBA: 'rgba(168,85,247,.48)', accentRGBA: 'rgba(201,166,255,.28)', ink: '#F5EDE0', ink2: '#CDD1E4', muted: '#9A9EC0', panel: 'rgba(16,14,38,.76)' },
    ja: { bg: '#070305', bg2: '#1C0A0E', accent: '#FF4A3D', accent2: '#F2E4C6', seal: '#FF3B30', sealRGBA: 'rgba(255,59,48,.46)', accentRGBA: 'rgba(255,74,61,.28)', ink: '#F5EDE0', ink2: '#E2D0BC', muted: '#A59284', panel: 'rgba(26,8,10,.76)' },
    hi: { bg: '#05060F', bg2: '#141026', accent: '#FFB020', accent2: '#FFD77A', seal: '#E11D74', sealRGBA: 'rgba(225,29,116,.46)', accentRGBA: 'rgba(255,176,32,.28)', ink: '#F5EDE0', ink2: '#E3CCA8', muted: '#AE9A7E', panel: 'rgba(18,16,44,.76)' }
  };
  var FONT_SERIF = '"Noto Serif CJK KR","Noto Serif KR","Noto Serif JP","Noto Serif Devanagari","Nanum Myeongjo","AppleMyungjo","Batang",serif';
  var FONT_SANS = '"Noto Sans CJK KR","Noto Sans KR","Noto Sans JP","Noto Sans Devanagari","Apple SD Gothic Neo",sans-serif';

  function cRR(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + rr, y); ctx.lineTo(x + w - rr, y); ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr); ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h); ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr); ctx.arcTo(x, y, x + rr, y, rr); ctx.closePath();
  }
  function cWrap(ctx, text, maxW, maxLines) {
    text = String(text == null ? '' : text);
    var out = [], cur = '';
    if (ctx.measureText(text).width <= maxW) return [text];
    /* 문자 단위 (한글·일본어·힌디) / 공백 단위 (영어) 혼합 처리 */
    var words = text.split(' ');
    for (var wi = 0; wi < words.length; wi++) {
      var w = words[wi];
      var test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width <= maxW) { cur = test; continue; }
      if (cur) { out.push(cur); cur = ''; if (out.length >= maxLines) break; }
      if (ctx.measureText(w).width <= maxW) { cur = w; continue; }
      var piece = '';
      for (var ci = 0; ci < w.length; ci++) {
        var t2 = piece + w.charAt(ci);
        if (ctx.measureText(t2).width > maxW && piece) { out.push(piece); piece = w.charAt(ci); if (out.length >= maxLines) break; }
        else piece = t2;
      }
      cur = piece;
    }
    if (cur && out.length < maxLines) out.push(cur);
    return out.slice(0, maxLines);
  }
  function cFit(ctx, text, weight, size, font, maxW, minSize) {
    var sz = size;
    while (sz > minSize) { ctx.font = weight + ' ' + sz + 'px ' + font; if (ctx.measureText(text).width <= maxW) break; sz -= 2; }
    return sz;
  }

  function drawCompatCard(cA, cB, res, mode) {
    var u = ui(), d = data(), L = lang(), T = CARD_T[L] || CARD_T.ko;
    var W = 1080, H = 1350;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';

    /* 배경 */
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
    var g1 = ctx.createRadialGradient(W / 2, -60, 0, W / 2, -60, H * 0.85);
    g1.addColorStop(0, T.sealRGBA); g1.addColorStop(0.5, 'rgba(0,0,0,0)'); g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
    var g2 = ctx.createRadialGradient(W / 2, H + 60, 0, W / 2, H + 60, H * 0.6);
    g2.addColorStop(0, T.accentRGBA); g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
    /* 별가루 점 */
    for (var si = 0; si < 70; si++) {
      var sx = (si * 197.3 + 53) % W, sy = (si * 331.7 + 17) % H, sr = (si % 3) * 0.7 + 0.6;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.05 + (si % 5) * 0.035) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    /* 이중 프레임 */
    ctx.strokeStyle = T.seal; ctx.globalAlpha = 0.9; ctx.lineWidth = 3; cRR(ctx, 28, 28, W - 56, H - 56, 24); ctx.stroke();
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.4; cRR(ctx, 42, 42, W - 84, H - 84, 16); ctx.stroke();
    ctx.globalAlpha = 1;

    var nmA = (cA.input && cA.input.name) || d.ui.compatMe;
    var nmB = (cB.input && cB.input.name) || d.ui.compatPartner;

    function cBrand() { return d.ui.appName === '運命' ? '運命' : (d.ui.appName + ' 運命'); }
    /* 헤더 */
    ctx.textAlign = 'left';
    ctx.fillStyle = T.accent; ctx.font = '800 27px ' + FONT_SANS;
    ctx.fillText(cBrand(), 72, 100);
    ctx.textAlign = 'right'; ctx.fillStyle = T.ink2; ctx.font = '700 24px ' + FONT_SANS;
    ctx.fillText(u.vaultCardHead || '', W - 72, 100);
    ctx.textAlign = 'left';

    /* 이름 */
    var midY = 205;
    var szA = cFit(ctx, nmA, '900', 68, FONT_SERIF, 400, 26);
    ctx.font = '900 ' + szA + 'px ' + FONT_SERIF; ctx.fillStyle = T.ink; ctx.textAlign = 'center';
    ctx.fillText(nmA, 250, midY);
    var szB = cFit(ctx, nmB, '900', 68, FONT_SERIF, 400, 26);
    ctx.font = '900 ' + szB + 'px ' + FONT_SERIF; ctx.fillStyle = T.ink;
    ctx.fillText(nmB, 830, midY);
    ctx.textAlign = 'left';

    /* 두 노드 */
    var cy = 430, R = 118;
    function node(cx, ch, fill) {
      var ng = ctx.createRadialGradient(cx, cy - 30, 10, cx, cy, R);
      ng.addColorStop(0, 'rgba(255,255,255,.10)'); ng.addColorStop(1, 'rgba(255,255,255,.02)');
      ctx.fillStyle = ng; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = fill; ctx.lineWidth = 4; ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.strokeStyle = T.accent; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(cx, cy, R - 12, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.textAlign = 'center'; ctx.fillStyle = T.accent2; ctx.font = '900 76px ' + FONT_SERIF;
      ctx.fillText(ch.pillars.day.gan + ch.pillars.day.zhi, cx, cy + 12);
      var sub = elemName(ch.dayElem) + ' · ' + d.ui.dayMaster + ' ' + ch.dayGan;
      var subSz = cFit(ctx, sub, '700', 25, FONT_SANS, R * 2 - 28, 14);
      ctx.fillStyle = T.ink2; ctx.font = '700 ' + subSz + 'px ' + FONT_SANS;
      ctx.fillText(sub, cx, cy + 56);
      ctx.textAlign = 'left';
    }
    node(250, cA, T.accent);
    node(830, cB, T.accent);

    /* 붉은 실 */
    ctx.save();
    ctx.strokeStyle = T.seal; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.shadowColor = T.seal; ctx.shadowBlur = 30;
    ctx.beginPath(); ctx.moveTo(250 + R, cy); ctx.bezierCurveTo(460, cy - 150, 620, cy + 150, 830 - R, cy); ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = T.accent2; ctx.lineWidth = 2; ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.moveTo(250 + R, cy); ctx.bezierCurveTo(460, cy - 150, 620, cy + 150, 830 - R, cy); ctx.stroke();
    ctx.restore();
    /* 중심 하트 씰 */
    ctx.fillStyle = T.bg; ctx.beginPath(); ctx.arc(W / 2, cy, 46, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = T.accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, cy, 46, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = T.seal; ctx.font = '900 52px ' + FONT_SERIF; ctx.textAlign = 'center';
    ctx.fillText('♡', W / 2, cy + 18);
    ctx.textAlign = 'left';

    /* 오행 케미 */
    var chem = chemOf(cA, cB);
    var chemHead = u.vaultCardChemLbl + ' · ' + elemName(cA.dayElem) + (chem === 'gen' ? ' → ' : chem === 'ctrl' ? ' × ' : ' = ') + elemName(cB.dayElem);
    var chemDesc = chem === 'gen' ? u.vaultChemGen : chem === 'ctrl' ? u.vaultChemCtrl : u.vaultChemSame;
    ctx.textAlign = 'center';
    ctx.fillStyle = T.accent2; ctx.font = '800 29px ' + FONT_SANS; ctx.fillText(chemHead, W / 2, 636);
    ctx.fillStyle = T.ink2; ctx.font = '600 24px ' + FONT_SANS;
    var cl = cWrap(ctx, chemDesc, 880, 2);
    cl.forEach(function (ln, i) { ctx.fillText(ln, W / 2, 676 + i * 32); });
    ctx.textAlign = 'left';

    /* 모드 pill */
    var modeLbl = ((d.compat.modes || {})[mode] || {}).label || mode;
    ctx.font = '800 24px ' + FONT_SANS;
    var mw = ctx.measureText(modeLbl).width + 56;
    ctx.fillStyle = T.sealRGBA; cRR(ctx, W / 2 - mw / 2, 736, mw, 44, 22); ctx.fill();
    ctx.strokeStyle = T.seal; ctx.lineWidth = 1.6; cRR(ctx, W / 2 - mw / 2, 736, mw, 44, 22); ctx.stroke();
    ctx.fillStyle = T.accent2; ctx.textAlign = 'center'; ctx.fillText(modeLbl, W / 2, 767); ctx.textAlign = 'left';

    /* 점수 */
    ctx.textAlign = 'center';
    ctx.fillStyle = T.accent; ctx.font = '800 26px ' + FONT_SANS;
    ctx.fillText(u.vaultCardScoreLbl || '', W / 2, 828);
    ctx.fillStyle = T.accent2; ctx.font = '900 138px ' + FONT_SERIF;
    var sc = String(res.score);
    ctx.fillText(sc, W / 2 - 34, 960);
    var scw = ctx.measureText(sc).width;
    ctx.fillStyle = T.ink2; ctx.font = '700 30px ' + FONT_SANS; ctx.textAlign = 'left';
    ctx.fillText('/ 100', W / 2 - 34 + scw + 14, 950);
    ctx.textAlign = 'left';

    /* 한 줄 판정 (기존 궁합 밴드 문구) */
    var bandTxt = (d.compat.bands[bandIdxOf(res.score)] || {}).text || '';
    ctx.textAlign = 'center'; ctx.fillStyle = T.ink; ctx.font = '700 29px ' + FONT_SERIF;
    var bl = cWrap(ctx, bandTxt, 900, 2);
    bl.forEach(function (ln, i) { ctx.fillText(ln, W / 2, 1004 + i * 40); });
    ctx.textAlign = 'left';

    /* 5축 */
    var axes = res.axes || {};
    var keys = ['emotion', 'communication', 'trust', 'reality', 'endurance'];
    var axY = 1104;
    ctx.fillStyle = T.panel; cRR(ctx, 82, axY - 26, W - 164, 168, 20); ctx.fill();
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.35; ctx.lineWidth = 1.2; cRR(ctx, 82, axY - 26, W - 164, 168, 20); ctx.stroke(); ctx.globalAlpha = 1;
    keys.forEach(function (k, i) {
      var yy = axY + 6 + i * 29;
      var v = clamp(axes[k] || 0, 0, 100);
      ctx.fillStyle = T.ink2; ctx.font = '700 21px ' + FONT_SANS; ctx.textAlign = 'left';
      ctx.fillText((u.vaultCardAxes || {})[k] || k, 108, yy + 7);
      ctx.fillStyle = 'rgba(255,255,255,.10)'; cRR(ctx, 292, yy - 3, 560, 12, 6); ctx.fill();
      var fg = ctx.createLinearGradient(292, 0, 852, 0);
      fg.addColorStop(0, T.seal); fg.addColorStop(1, T.accent);
      ctx.fillStyle = fg; cRR(ctx, 292, yy - 3, Math.max(12, 560 * v / 100), 12, 6); ctx.fill();
      ctx.fillStyle = T.accent2; ctx.font = '800 22px ' + FONT_SANS; ctx.textAlign = 'right';
      ctx.fillText(String(v), 956, yy + 7);
    });
    ctx.textAlign = 'left';

    /* 하단 워터마크 — 운명 브랜드만 (주소 없음) */
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.4; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(140, 1258); ctx.lineTo(W - 140, 1258); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = T.muted; ctx.font = '700 26px ' + FONT_SANS; ctx.textAlign = 'center';
    ctx.fillText(cBrand(), W / 2, 1300);
    ctx.textAlign = 'left';
    return cv;
  }

  function compatShareBlockHtml(c, cp) {
    var u = ui();
    var cv;
    try { cv = drawCompatCard(c, cp.chart, { score: cp.score, items: cp.items, axes: cp.axes }, cp.mode || 'lover'); } catch (e) { cv = null; }
    var url = cv ? cv.toDataURL('image/png') : '';
    return '<div class="cshare" id="cshareBlock">' +
      '<div class="subhead"><span class="sh-ico">🖼</span>' + esc(u.vaultShareTitle) + '<span class="cshare-sub">' + esc(u.vaultShareSub) + '</span></div>' +
      (url ? '<div class="vlt-prev cshare-prev"><img id="cshareImg" src="' + url + '" alt="' + esc(u.vaultPreviewAlt) + '" width="1080" height="1350"></div>' : '') +
      '<div class="share-actions cshare-actions"><button type="button" class="btn-sm primary" id="cshareSaveBtn" data-v15-act="compat-card-save">' + esc(u.vaultCardSave) + '</button></div>' +
    '</div>';
  }
  function saveCompatCardFromState() {
    if (!api) return;
    var st = api.getState ? api.getState() : null;
    var c = st && st.chart, cp = st && st.compat;
    if (!c || !cp) return;
    var u = ui();
    try {
      var cv = drawCompatCard(c, cp.chart, { score: cp.score, items: cp.items, axes: cp.axes }, cp.mode || 'lover');
      downloadCanvas(cv, compatCardFilename((c.input && c.input.name) || '', (cp.input && cp.input.name) || ''));
      api.toast(u.vaultCardToast);
    } catch (e) { api.toast(u.vaultErr); }
  }

  /* ============================================================
     ④ 대운 10년 인생 그래프 + 삼재·아홉수·귀인 해 타임라인
     ============================================================ */
  var dgState = { sel: null };

  function samsaeGroup(yearZhi) {
    if (['申', '子', '辰'].indexOf(yearZhi) >= 0) return ['寅', '卯', '辰'];
    if (['寅', '午', '戌'].indexOf(yearZhi) >= 0) return ['申', '酉', '戌'];
    if (['巳', '酉', '丑'].indexOf(yearZhi) >= 0) return ['亥', '子', '丑'];
    return ['巳', '午', '未'];
  }
  function timelineEvents(c) {
    var birthYear = c.solarYear;
    var grp = samsaeGroup(c.pillars.year.zhi);
    var stages = ['deul', 'nul', 'nal'];
    var noble = NOBLE[c.dayGan] || [];
    var ev = [];
    for (var y = birthYear + 10; y <= birthYear + 80; y++) {
      var age = y - birthYear;
      var z = S.yearGanZhi(y).charAt(1);
      var si = grp.indexOf(z);
      if (si >= 0) ev.push({ year: y, age: age, type: 'samsae', stage: stages[si] });
      if (age % 10 === 9 && age >= 19 && age <= 79) ev.push({ year: y, age: age, type: 'ahun' });
      if (noble.indexOf(z) >= 0) ev.push({ year: y, age: age, type: 'noble' });
    }
    return ev;
  }

  function lifeCurve(c) {
    var dy = c.daYun; if (!dy || !dy.list || !dy.list.length) return null;
    var a = c.analysis, birthYear = c.solarYear, nowYear = dy.currentYear, nowAge = dy.nowAge;
    var favs = [a.yongsin, a.huisin];
    function ep(e, w) {
      if (e === a.yongsin) return w;
      if (e === a.huisin) return w * 0.55;
      if (e === a.gisin) return -w;
      if (e === a.peer || e === a.parent) return a.strength === 'weak' ? w * 0.3 : -w * 0.15;
      return 0;
    }
    var G_WEAK = { '인성': 8, '비겁': 6, '식상': -2, '재성': -3, '관성': -6 };
    var G_STRONG = { '식상': 8, '재성': 6, '관성': 5, '인성': -5, '비겁': -4 };
    var items = dy.list.map(function (d) {
      var s = 50;
      s += ep(d.ganElem, 20) + ep(d.zhiElem, 14);
      var grp = S.TEN_GOD_GROUP[d.ganSS];
      s += (a.strength === 'weak' ? G_WEAK : G_STRONG)[grp] || 0;
      if (S.pairIn(S.BRANCH_CLASH, d.zhi, c.dayZhi)) s -= 8;
      if (S.pairIn(S.BRANCH_HE6, d.zhi, c.dayZhi)) s += 6;
      if (S.pairIn(S.BRANCH_HARM, d.zhi, c.dayZhi)) s -= 3;
      var score = clamp(Math.round(s), 18, 96);
      var a1 = d.startYear - birthYear, a2 = d.endYear - birthYear;
      return {
        index: d.index, ganZhi: d.ganZhi, gan: d.gan, zhi: d.zhi, ganElem: d.ganElem, zhiElem: d.zhiElem, ganSS: d.ganSS, zhiSS: d.zhiSS,
        group: grp, startAge: d.startAge, endAge: d.endAge, startYear: d.startYear, endYear: d.endYear,
        a1: a1, a2: a2, midAge: clamp((a1 + a2) / 2, 10, 80), score: score,
        fav: score >= 60 ? 'good' : score >= 45 ? 'mid' : 'bad',
        isNow: d.index === dy.currentIndex,
        isPast: d.endYear < nowYear
      };
    });
    var curIdx = 0;
    items.forEach(function (it, i) { if (it.isNow) curIdx = i; });
    var daeunNum = Math.round(dy.startYears + dy.startMonths / 12 + dy.startDays / 365);
    return { items: items, curIdx: curIdx, nowAge: nowAge, nowYear: nowYear, birthYear: birthYear, daeunNum: daeunNum, events: timelineEvents(c), dy: dy };
  }
  function xOfAge(age) { return 14 + (clamp(age, 10, 80) - 10) / 70 * 312; }
  function yOfScore(s) { return 24 + (100 - clamp(s, 0, 100)) / 100 * 132; }
  function curveScoreAt(items, age) {
    if (age <= items[0].midAge) return items[0].score;
    for (var i = 0; i < items.length - 1; i++) {
      var p1 = items[i], p2 = items[i + 1];
      if (age <= p2.midAge) { var t = (age - p1.midAge) / Math.max(0.001, (p2.midAge - p1.midAge)); return p1.score + (p2.score - p1.score) * t; }
    }
    return items[items.length - 1].score;
  }
  function smoothPath(pts) {
    if (!pts.length) return '';
    var d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) /6;
      var c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
      d += ' C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ',' + c2y.toFixed(1) + ' ' + p2.x.toFixed(1) + ',' + p2.y.toFixed(1);
    }
    return d;
  }
  function graphSvg(cur, selIdx) {
    var u = ui();
    var pts = cur.items.map(function (it) { return { x: xOfAge(it.midAge), y: yOfScore(it.score), it: it }; });
    var line = smoothPath(pts);
    var area = line + ' L' + pts[pts.length - 1].x.toFixed(1) + ',158 L' + pts[0].x.toFixed(1) + ',158 Z';
    var grid = '';
    [25, 50, 75].forEach(function (v) {
      var y = yOfScore(v).toFixed(1);
      grid += '<line class="dg-grid" x1="14" x2="326" y1="' + y + '" y2="' + y + '"/>';
    });
    var ticks = '';
    [10, 20, 30, 40, 50, 60, 70, 80].forEach(function (age) {
      var x = xOfAge(age).toFixed(1);
      ticks += '<line class="dg-tick-line" x1="' + x + '" x2="' + x + '" y1="158" y2="162"/>' +
        '<text class="dg-tick" x="' + x + '" y="176" text-anchor="middle">' + esc(fmt(u.dgAgeFmt, { n: age })) + '</text>';
    });
    var dots = '', hits = '';
    pts.forEach(function (p, i) {
      var it = p.it;
      var cls = 'dg-pt is-' + it.fav + (it.isNow ? ' is-now' : '') + (i === selIdx ? ' is-sel' : '');
      dots += '<circle class="' + cls + '" data-pt="' + i + '" style="--pi:' + i + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (i === selIdx ? 7 : 4.6) + '"/>';
      if (it.isNow) dots += '<circle class="dg-now-ring" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="12"/>';
    });
    /* 10년 구간 클릭 영역 */
    var bounds = [10];
    cur.items.forEach(function (it) { bounds.push(it.a2); });
    cur.items.forEach(function (it, i) {
      var x1 = xOfAge(i === 0 ? 10 : (cur.items[i - 1].a2 + it.a1) / 2 < 10 ? 10 : (cur.items[i - 1].a2 + it.a1) / 2);
      var x2 = i === cur.items.length - 1 ? xOfAge(80) : xOfAge((it.a2 + cur.items[i + 1].a1) / 2);
      hits += '<rect class="dg-hit' + (i === selIdx ? ' is-sel' : '') + '" data-dg-idx="' + i + '" x="' + x1.toFixed(1) + '" y="10" width="' + Math.max(8, x2 - x1).toFixed(1) + '" height="150" tabindex="0" role="button" aria-label="' + esc(fmt(u.dgDetailFmt, { gz: it.ganZhi, a1: it.a1, a2: it.a2 })) + '"/>';
    });
    /* 현재 나이 황금 마커 */
    var nx = xOfAge(cur.nowAge), ny = yOfScore(curveScoreAt(cur.items, cur.nowAge));
    var nowMark = '' +
      '<line class="dg-now-line" x1="' + nx.toFixed(1) + '" x2="' + nx.toFixed(1) + '" y1="16" y2="158"/>' +
      '<circle class="dg-now-halo" cx="' + nx.toFixed(1) + '" cy="' + ny.toFixed(1) + '" r="15"/>' +
      '<path class="dg-now-star" d="M' + nx.toFixed(1) + ',' + (ny - 9).toFixed(1) + ' L' + (nx + 7.5).toFixed(1) + ',' + (ny + 7).toFixed(1) + ' L' + (nx - 7.5).toFixed(1) + ',' + (ny + 7).toFixed(1) + ' Z"/>' +
      '<rect class="dg-now-pill" x="' + clamp(nx - 27, 4, 286).toFixed(1) + '" y="2" width="54" height="15" rx="7.5"/>' +
      '<text class="dg-now-txt" x="' + clamp(nx, 31, 283).toFixed(1) + '" y="13" text-anchor="middle">' + esc(fmt(u.dgNowFmt, { age: cur.nowAge })) + '</text>';
    return '<svg class="dg-svg" viewBox="0 0 340 196" role="img" aria-label="' + esc(u.dgTitle) + '">' +
      '<defs>' +
        '<linearGradient id="dgArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".42"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient>' +
        '<linearGradient id="dgLine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--seal)"/><stop offset=".5" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent-2)"/></linearGradient>' +
      '</defs>' +
      grid + ticks +
      '<path class="dg-area" d="' + area + '" fill="url(#dgArea)"/>' +
      '<path class="dg-line" pathLength="1" d="' + line + '" stroke="url(#dgLine)"/>' +
      dots + nowMark + hits +
    '</svg>';
  }

  function timelineSvg(cur) {
    var u = ui();
    var lanes = { samsae: 14, ahun: 32, noble: 50 };
    var out = '<line class="tl-now-line" x1="' + xOfAge(cur.nowAge).toFixed(1) + '" x2="' + xOfAge(cur.nowAge).toFixed(1) + '" y1="4" y2="60"/>';
    [14, 32, 50].forEach(function (y) { out += '<line class="tl-lane" x1="14" x2="326" y1="' + y + '" y2="' + y + '"/>'; });
    cur.events.forEach(function (ev, evIdx) {
      var x = xOfAge(ev.age).toFixed(1);
      var label, tip;
      if (ev.type === 'samsae') { label = (u.tlSamsaeStages || {})[ev.stage] || ''; tip = (u.tlSamsaeTips || {})[ev.stage] || ''; }
      else if (ev.type === 'ahun') { label = u.tlAhunName || ''; tip = u.tlAhunDesc || ''; }
      else { label = u.tlNobleName || ''; tip = u.tlNobleDesc || ''; }
      var title = fmt(u.tlMarkerFmt, { year: ev.year, age: ev.age, label: label, tip: tip });
      var ti = ' style="--ti:' + evIdx + '"';
      if (ev.type === 'samsae') {
        out += '<g class="tl-mark tl-' + ev.type + '" data-year="' + ev.year + '" data-stage="' + ev.stage + '"' + ti + '><title>' + esc(title) + '</title>' +
          '<path d="M' + x + ',' + (lanes.samsae - 5.5) + ' L' + (+x + 5.2) + ',' + (lanes.samsae + 4.2) + ' L' + (+x - 5.2) + ',' + (lanes.samsae + 4.2) + ' Z"/></g>';
      } else if (ev.type === 'ahun') {
        out += '<g class="tl-mark tl-' + ev.type + '" data-year="' + ev.year + '"' + ti + '><title>' + esc(title) + '</title>' +
          '<circle cx="' + x + '" cy="' + lanes.ahun + '" r="4.6"/></g>';
      } else {
        out += '<g class="tl-mark tl-' + ev.type + '" data-year="' + ev.year + '"' + ti + '><title>' + esc(title) + '</title>' +
          '<text x="' + x + '" y="' + (lanes.noble + 4.4) + '" text-anchor="middle">✦</text></g>';
      }
    });
    return '<svg class="tl-svg" viewBox="0 0 340 66" role="img" aria-label="' + esc(u.tlTitle) + '">' + out + '</svg>';
  }
  function upcomingHtml(cur) {
    var u = ui();
    var nowY = new Date().getFullYear();
    var list = cur.events.filter(function (e) { return e.year >= nowY && e.year <= nowY + 8; });
    list.sort(function (a, b) { return a.year - b.year || ['samsae', 'ahun', 'noble'].indexOf(a.type) - ['samsae', 'ahun', 'noble'].indexOf(b.type); });
    if (!list.length) return '<p class="tl-up-none">' + esc(u.tlUpcomingNone) + '</p>';
    var chips = list.map(function (ev) {
      var label = ev.type === 'samsae' ? ((u.tlSamsaeStages || {})[ev.stage] || '') : ev.type === 'ahun' ? (u.tlAhunName || '') : (u.tlNobleName || '');
      return '<span class="tl-up-chip tl-' + ev.type + '" data-year="' + ev.year + '" data-type="' + ev.type + '">' + esc(fmt(u.tlUpFmt, { year: ev.year, age: ev.age, label: label })) + '</span>';
    }).join('');
    return '<div class="tl-up"><span class="tl-up-k">' + esc(u.tlUpcoming) + '</span><div class="tl-up-chips">' + chips + '</div></div>';
  }
  function daeunDetailHtml(cur, idx) {
    var u = ui(), p = pack();
    var it = cur.items[idx]; if (!it) return '';
    var grp = (p.dgGroups || {})[it.group] || { kw: '', wealth: '', love: '', health: '' };
    var favTxt = it.fav === 'good' ? u.dgFavGood : it.fav === 'mid' ? u.dgFavMid : u.dgFavBad;
    return '<div class="dg-detail is-' + it.fav + '" id="dgDetail" data-idx="' + idx + '" data-gz="' + it.ganZhi + '" data-score="' + it.score + '" data-fav="' + it.fav + '">' +
      '<div class="dgd-head">' +
        '<span class="dgd-gz e-' + it.ganElem + '">' + it.ganZhi + '</span>' +
        '<div class="dgd-meta"><b>' + esc(fmt(u.dgDetailFmt, { gz: it.ganZhi, a1: it.a1, a2: it.a2 })) + '</b>' +
          '<span>' + esc(fmt(u.dgYearsFmt, { y1: it.startYear, y2: it.endYear })) + ' · ' + esc(tenGodName(it.ganSS)) + ' · ' + esc(groupLabel(it.group)) + '</span></div>' +
        '<div class="dgd-score"><b>' + it.score + '</b><small>' + esc(u.dgScoreLbl) + '</small></div>' +
      '</div>' +
      '<div class="dgd-tags"><span class="dgd-fav">' + esc(favTxt) + '</span>' + (it.isNow ? '<span class="dgd-now-tag">' + esc(fmt(u.dgNowFmt, { age: cur.nowAge })) + '</span>' : '') + '</div>' +
      '<p class="dgd-kw"><span>' + esc(u.dgKeyword) + '</span>' + esc(grp.kw) + '</p>' +
      '<p class="dgd-tone">' + esc((p.dgTone || {})[it.fav] || '') + '</p>' +
      '<div class="dgd-grid">' +
        '<div class="dgd-row w"><b>💰 ' + esc(u.dgWealth) + '</b><p>' + esc(grp.wealth) + '</p></div>' +
        '<div class="dgd-row l"><b>❤ ' + esc(u.dgLove) + '</b><p>' + esc(grp.love) + '</p></div>' +
        '<div class="dgd-row h"><b>🩺 ' + esc(u.dgHealth) + '</b><p>' + esc(grp.health) + '</p></div>' +
      '</div>' +
    '</div>';
  }
  function daeunGraphHtml(c) {
    var u = ui();
    var cur = lifeCurve(c); if (!cur) return '';
    var selIdx = (dgState.sel != null && dgState.sel >= 0 && dgState.sel < cur.items.length) ? dgState.sel : cur.curIdx;
    var dirTxt = cur.dy.forward ? data().ui.daYunForward : data().ui.daYunBackward;
    var startTxt = fmt(u.dgStartFmt, { n: cur.daeunNum, date: cur.dy.startSolar, dir: dirTxt });
    return '<section class="card dg-card" id="daeunGraphCard" data-cur="' + cur.curIdx + '" data-sel="' + selIdx + '" data-now-age="' + cur.nowAge + '" data-daeun-num="' + cur.daeunNum + '">' +
      '<div class="card-head"><h2 class="card-title">' + esc(u.dgTitle) + '<span class="hanja">' + esc(u.dgSub) + '</span></h2></div>' +
      '<p class="dg-start">' + esc(startTxt) + '</p>' +
      graphSvg(cur, selIdx) +
      '<div class="dg-legend"><span class="dgl-item dgl-now"><i></i>' + esc(u.tlLegendNow) + '</span><span class="dgl-item dgl-good"><i></i>' + esc(u.dgFavGood) + '</span><span class="dgl-item dgl-mid"><i></i>' + esc(u.dgFavMid) + '</span><span class="dgl-item dgl-bad"><i></i>' + esc(u.dgFavBad) + '</span></div>' +
      '<p class="dg-hint">' + esc(u.dgTapHint) + '</p>' +
      daeunDetailHtml(cur, selIdx) +
      '<div class="subhead dg-tl-head"><span class="sh-ico">⏳</span>' + esc(u.tlTitle) + '</div>' +
      timelineSvg(cur) +
      '<div class="dg-tl-legend">' +
        '<span class="dg-tl-item tl-samsae"><i class="tri"></i>' + esc(u.tlSamsaeName) + '</span>' +
        '<span class="dg-tl-item tl-ahun"><i class="dot"></i>' + esc(u.tlAhunName) + '</span>' +
        '<span class="dg-tl-item tl-noble"><i class="star">✦</i>' + esc(u.tlNobleName) + '</span></div>' +
      '<div class="dg-tl-desc"><p><b>' + esc(u.tlSamsaeName) + '</b> ' + esc(u.tlSamsaeDesc) + '</p><p><b>' + esc(u.tlAhunName) + '</b> ' + esc(u.tlAhunDesc) + '</p><p><b>' + esc(u.tlNobleName) + '</b> ' + esc(u.tlNobleDesc) + '</p></div>' +
      '<div class="tl-stages">' + ['deul', 'nul', 'nal'].map(function (st) {
        return '<div class="tl-stage" data-stage="' + st + '"><b>' + esc((u.tlSamsaeStages || {})[st] || '') + '</b><span>' + esc((u.tlSamsaeTips || {})[st] || '') + '</span></div>';
      }).join('') + '</div>' +
      upcomingHtml(cur) +
      '<p class="dg-note">' + esc(u.tlNote) + '</p>' +
    '</section>';
  }
  function refreshDaeunGraph() {
    if (!api || !curChart) return;
    var el = document.getElementById('daeunGraphCard'); if (!el) return;
    var tmp = document.createElement('div'); tmp.innerHTML = daeunGraphHtml(curChart);
    var nu = tmp.firstChild; if (nu) {
      if (el.classList.contains('v16-in')) { nu.classList.add('v16-in'); nu.classList.add('v16-static'); }
      el.parentNode.replaceChild(nu, el);
    }
  }

  /* ============================================================
     이벤트 (위임 등록은 attach에서 한 번만)
     ============================================================ */
  function applyPrecChange() {
    precSave();
    renderFormPrec();
    if (api && api.isResult && api.isResult()) { if (api.recompute) api.recompute(); }
    else { updateFormNote(); syncMainLunar(); }
  }

  function attach(appApi) {
    api = appApi;
    loadPrec(); loadVault();
    renderFormPrec();
    syncMainLunar();

    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var el;
      if ((el = t.closest('[data-v15-city]'))) { setPrec({ city: el.getAttribute('data-v15-city') }); applyPrecChange(); return; }
      if ((el = t.closest('[data-v15-jasi]'))) { setPrec({ jasi: el.getAttribute('data-v15-jasi') }); applyPrecChange(); return; }
      if ((el = t.closest('[data-v15-act="prec-toggle"]'))) {
        precPanelOpen = !precPanelOpen;
        var bar = document.getElementById('precBar'); if (bar) {
          var pan = bar.querySelector('.pb-panel'); if (pan) pan.hidden = !precPanelOpen;
          el.setAttribute('aria-expanded', precPanelOpen ? 'true' : 'false');
          el.textContent = precPanelOpen ? ui().precDone : ui().precOpen;
        }
        return;
      }
      if ((el = t.closest('[data-v15-purpose]'))) { todayState.purpose = el.getAttribute('data-v15-purpose'); if (api.rerenderToday) api.rerenderToday(); return; }
      if ((el = t.closest('[data-v15-cal]'))) { navCal(+el.getAttribute('data-v15-cal')); return; }
      if ((el = t.closest('[data-v15-day]'))) {
        if (todayState.ym) { todayState.sel = { y: todayState.ym.y, m: todayState.ym.m, d: +el.getAttribute('data-v15-day') }; }
        if (api.rerenderToday) api.rerenderToday(); return;
      }
      if ((el = t.closest('[data-dg-idx]'))) { dgState.sel = +el.getAttribute('data-dg-idx'); refreshDaeunGraph(); return; }
      if ((el = t.closest('[data-v15-act="compat-card-save"]'))) { saveCompatCardFromState(); return; }
      if ((el = t.closest('[data-vlt-act]'))) { vaultAct(el.getAttribute('data-vlt-act'), el.getAttribute('data-id')); return; }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-dg-idx]')) { e.preventDefault(); dgState.sel = +t.getAttribute('data-dg-idx'); refreshDaeunGraph(); }
    });

    document.addEventListener('change', function (e) {
      var t = e.target; if (!t) return;
      if (t.matches && t.matches('input[data-v15-tst]')) { setPrec({ tst: !!t.checked }); applyPrecChange(); return; }
      if (t.matches && t.matches('input[name="vltMode"]')) { vaultState.mode = t.value; if (api.rerenderShare) api.rerenderShare({ keepScroll: true }); return; }
      if (t.closest && t.closest('#vaultForm')) {
        var nm = t.getAttribute && t.getAttribute('name');
        if (nm === 'vltLeap' || nm === 'vltCal' || t.id === 'vltLeap' || t.id === 'vltYear' || t.id === 'vltMonth' || t.id === 'vltDay') { vaultFormStructuralChange(); }
        else if (t.id === 'vltUnknown') { captureVaultDraft(); var h = document.getElementById('vltHour'), m = document.getElementById('vltMin'); if (h) h.disabled = !!t.checked; if (m) m.disabled = !!t.checked; }
        else captureVaultDraft();
        return;
      }
      if (t.closest && t.closest('#form')) {
        setTimeout(function () { syncMainLunar(); updateFormNote(); }, 0);
        return;
      }
    });

    document.addEventListener('submit', function (e) {
      var t = e.target;
      if (t && t.id === 'vaultForm') { e.preventDefault(); submitVaultForm(); }
    });
    document.addEventListener('input', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('#vaultForm') && t.id === 'vltName') captureVaultDraft();
    });
  }

  function onLang() {
    renderFormPrec();
    syncMainLunar();
    vaultCache = { key: '', url: '' };
  }
  function resetSession() {
    dgState.sel = null;
    todayState.ym = null; todayState.sel = null; todayState.purpose = 'all';
    vaultState.formErr = '';
  }

  window.UnmyeongV15 = {
    attach: attach, onLang: onLang, resetSession: resetSession,
    pui: ui, pack: pack,
    getPrec: getPrec, setPrec: setPrec, cities: CITIES, shiftMinFor: shiftMinFor, cityOf: cityOf,
    compute: compute, lunarLeapMonth: lunarLeapMonth, lunarDays: lunarDays,
    renderFormPrec: renderFormPrec, updateFormNote: updateFormNote, syncMainLunar: syncMainLunar,
    precBarHtml: precBarHtml,
    todayTabHtml: todayTabHtml, evalDay: evalDay, dayGanInfo: dayGanInfo,
    vaultHtml: vaultHtml, drawCompatCard: drawCompatCard, compatShareBlockHtml: compatShareBlockHtml,
    daeunGraphHtml: daeunGraphHtml, lifeCurve: lifeCurve, timelineEvents: timelineEvents,
    getVault: loadVault, clearVaultCache: function () { vault = null; vaultCache = { key: '', url: '' }; },
    __state: { today: todayState, vault: vaultState, dg: dgState }
  };
})();
