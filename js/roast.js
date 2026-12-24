/* ============================================================
   운명(運命) v14 — 매운맛 팩트폭격 (HARD ROAST) 엔진 + 정통 명리 지표 문구 조립
   · 외부 LLM·서버 없음 — 실제 사주 원국(일간·십신·격국·신강약·용신·합충형파해·신살)만으로
     결정론적으로 문장을 고른다. (같은 사주 + 같은 언어 = 항상 100% 같은 결과)
   · 문구는 js/roast.{ko,en,ja,hi}.js (window.UNMYEONG_ROAST[lang]) 에서 가져온다.
   · 정통 지표 계산은 js/saju.js 의 UnmyeongSaju.myeongri() / sinsalOf() 사용.
   ============================================================ */
(function () {
  'use strict';
  var S = window.UnmyeongSaju;
  var LANGS = ['ko', 'en', 'ja', 'hi'];

  function pack(lang) {
    var R = window.UNMYEONG_ROAST || {};
    return R[lang] || R.en || R.ko || {};
  }
  function fmt(tpl, vars) {
    return String(tpl == null ? '' : tpl).replace(/\{(\w+)\}/g, function (m, k) {
      return vars && vars[k] !== undefined && vars[k] !== null ? vars[k] : m;
    });
  }
  function dataOf(lang) { return (window.UNMYEONG_DATA || {})[lang] || {}; }
  function elemName(lang, e) {
    var D = dataOf(lang);
    return D.elems && D.elems[e] ? D.elems[e].name : e;
  }
  function pillarName(lang, k) {
    var u = dataOf(lang).ui || {};
    return { year: u.yearPillar, month: u.monthPillar, day: u.dayPillar, hour: u.hourPillar }[k] || k;
  }
  function groupName(lang, g) {
    var u = dataOf(lang).ui || {};
    return { '비겁': u.groupPeer, '식상': u.groupOutput, '재성': u.groupWealth, '관성': u.groupOfficer, '인성': u.groupResource }[g] || g;
  }

  function hasSab(sab, k) { return !!(sab[k] && sab[k] > 0); }

  function topScore(list, tieOrder) {
    var best = null;
    list.forEach(function (x, i) {
      if (!best) { best = x; return; }
      if (x.score > best.score + 1e-9) best = x;
      else if (Math.abs(x.score - best.score) <= 1e-9) {
        var ti = tieOrder ? tieOrder.indexOf(x.code) : i, bi = tieOrder ? tieOrder.indexOf(best.code) : 0;
        if (ti >= 0 && (bi < 0 || ti < bi)) best = x;
      }
    });
    return best;
  }

  function build(chart, lang) {
    if (LANGS.indexOf(lang) < 0) lang = 'ko';
    var P = pack(lang), ui = P.ui || {};
    var mr = S.myeongri(chart);
    var a = chart.analysis;
    var gc = mr.groups, gods = mr.gods;
    var ss = S.sinsalOf(chart);
    var sab = {};
    ss.list.forEach(function (s) { sab[s.id] = s.count; });
    var E = function (e) { return elemName(lang, e); };
    var level = mr.strength.level;
    var geukKey = mr.geuk.key;
    var topGroup = mr.topGroups[0], secondGroup = mr.topGroups[1];
    var topGod = mr.topGods[0];
    var yongElem = mr.yong.yongsin, huiElem = mr.yong.huisin, giElem = mr.yong.gisin;
    var er = S.elemRank(chart);
    var weakElem = er.weak, strongElem = er.strong;
    var peerElem = mr.yong.peer, parentElem = mr.yong.parent, childElem = mr.yong.child, wealthElem = mr.yong.wealth, officerElem = mr.yong.officer;
    var officerCnt = chart.counts[officerElem], wealthCnt = chart.counts[wealthElem], parentCnt = chart.counts[parentElem], gisinCnt = chart.counts[giElem];
    var hc = mr.hapchung, heCnt = hc.counts.he, clashCnt = hc.counts.clash, hyeongCnt = hc.counts.hyeong, paCnt = hc.counts.pa, haeCnt = hc.counts.hae;
    var dayClash = 0, dayHe = 0;
    ['year', 'month', 'hour'].forEach(function (k) {
      var p = chart.pillars[k]; if (!p) return;
      if (S.pairIn(S.BRANCH_CLASH, p.zhi, chart.dayZhi)) dayClash++;
      if (S.pairIn(S.BRANCH_HE6, p.zhi, chart.dayZhi)) dayHe++;
    });

    /* ---------- 정통 명리 지표 조립 문구 ---------- */
    var g = mr.geuk;
    var geukBasis = g.basis === 'tougan'
      ? fmt(ui.geukBasisTougan, { zhi: g.zhi, gan: g.gan, pillar: pillarName(lang, g.pillar) })
      : fmt(ui.geukBasisMain, { zhi: g.zhi, gan: g.gan });
    var geukWarnText = g.warnCode ? ((P.geukWarn || {})[g.warnCode] || '') : '';
    var geukStatusText = geukWarnText || ui.geukOk || '';
    var yongReasonText = fmt(((P.yongReason || {})[a.reason] || ''), {
      day: E(chart.dayElem), level: (P.strengthLevels[level] || {}).name || level, score: mr.strength.score,
      yong: E(yongElem), hui: E(huiElem), gi: E(giElem)
    });
    var johuText = '';
    var yj = mr.yong;
    if (yj.season === 'winter' || yj.season === 'summer') {
      johuText = fmt(yj.season === 'winter' ? ui.johuWinter : ui.johuSummer, { zhi: chart.pillars.month.zhi, johu: E(yj.johu) });
      johuText += ' ' + fmt(yj.johuMatches ? ui.johuMatch : ui.johuDiff, { johu: E(yj.johu), yong: E(yongElem) });
    } else {
      johuText = ui.johuNone || '';
    }
    var limitNote = ui.limitNote || '';
    if (mr.basis === '3pillar') limitNote = ui.hapchungBasis3 + ' — ' + limitNote;

    /* ---------- 1. 성격 팩트폭격 5장 ---------- */
    var hotKey = 'default';
    if (hasSab(sab, '양인살')) hotKey = '양인';
    else if (hasSab(sab, '괴강살')) hotKey = '괴강';
    else if (gods['편관'] >= 2) hotKey = '편관';
    else if (gods['상관'] >= 1) hotKey = '상관';
    else if (gods['겁재'] >= 2) hotKey = '겁재';
    else if (gods['편인'] >= 1) hotKey = '편인';
    else if (hasSab(sab, '홍염살')) hotKey = '홍염';
    else if (hasSab(sab, '화개살')) hotKey = '화개';
    var personaDefs = [
      { key: 'surface', src: 'surface', id: chart.dayGan },
      { key: 'pride', src: 'pride', id: topGroup },
      { key: 'emotion', src: 'emotion', id: hotKey },
      { key: 'paradox', src: 'paradox', id: secondGroup },
      { key: 'strengthFlaw', src: 'strengthFlaw', id: topGroup }
    ];
    var persona = personaDefs.map(function (d) {
      var t = ((P.persona || {})[d.src] || {})[d.id] || {};
      return { key: d.key, id: d.id, title: (ui.cards || {})[d.key] || d.key, geo: t.geo || '', act: t.act || '', roast: t.roast || '' };
    });

    /* ---------- 2. 골치 아픈 구조 TOP 5 ---------- */
    var cand = [];
    function push(code, score) { if (score > 0) cand.push({ code: code, score: Math.round(score * 100) / 100 }); }
    push('pyeongwan', gods['편관'] >= 2 ? 2.2 + gods['편관'] * 0.9 : 0);
    push('gisinOver', gisinCnt >= 3 ? 2.6 + gisinCnt * 0.5 : 0);
    push('gwanOver', gc['관성'] >= 3 ? 2.4 + gc['관성'] * 0.5 - (gods['편관'] >= 2 ? 1.5 : 0) : 0);
    push('yangin', sab['양인살'] ? 3.4 + (sab['양인살'] - 1) * 0.5 : 0);
    push('strongRoot', level === '극신강' ? 4.6 : 0);
    push('weakRoot', (level === '신약' || level === '극신약') ? (level === '극신약' ? 4.8 : 3.6) : 0);
    push('insungOver', gc['인성'] >= 3 ? gc['인성'] * 1.6 : 0);
    push('insungZero', parentCnt === 0 ? 3.0 : 0);
    push('siksangOver', gc['식상'] >= 3 ? gc['식상'] * 1.5 : 0);
    push('siksangZero', gc['식상'] === 0 ? 3.0 : 0);
    push('jaeOver', gc['재성'] >= 3 ? gc['재성'] * 1.4 : 0);
    push('jaeZero', wealthCnt === 0 ? 4.0 : 0);
    push('chungDay', dayClash ? 4.2 * dayClash : 0);
    push('chungAny', clashCnt ? 3.0 + clashCnt * 0.7 : 0);
    push('hyeong', hyeongCnt ? 3.5 + hyeongCnt * 0.8 : 0);
    push('hae', haeCnt ? 2.6 + haeCnt * 0.5 : 0);
    push('gwanZero', officerCnt === 0 ? 4.5 + (gc['비겁'] >= 3 ? 1.5 : 0) : 0);
    push('bigeopOver', gc['비겁'] >= 3 ? gc['비겁'] * 2.2 + (gods['겁재'] ? 1.5 : 0) : 0);
    push('sanggwan', gods['상관'] >= 1 ? 2.0 + gods['상관'] * 0.8 : 0);
    push('pyeonin', gods['편인'] >= 1 ? 2.0 + gods['편인'] * 0.8 : 0);
    push('dohwaHong', ((sab['도화살'] || 0) + (sab['홍염살'] || 0)) > 0 ? 2.4 + 0.6 * ((sab['도화살'] || 0) + (sab['홍염살'] || 0)) : 0);
    push('gwimun', hasSab(sab, '귀문관살') ? 2.8 : 0);
    var order = cand.map(function (c, i) { c.i = i; return c; });
    order.sort(function (x, y) { return y.score - x.score || x.i - y.i; });
    var topRaw = order.slice(0, 5);
    var probVars = {
      pyeongwan: { n: gods['편관'] }, gisinOver: { n: gisinCnt, e: E(giElem) }, gwanOver: { n: gc['관성'] },
      yangin: { n: sab['양인살'] || 0 }, insungOver: { n: gc['인성'] }, siksangOver: { n: gc['식상'] },
      jaeOver: { n: gc['재성'] }, bigeopOver: { n: gc['비겁'] }, chungDay: { n: dayClash },
      chungAny: { n: clashCnt }, hyeong: { n: hyeongCnt }, hae: { n: haeCnt }, sanggwan: { n: gods['상관'] },
      pyeonin: { n: gods['편인'] }
    };
    var top5 = topRaw.map(function (c, i) {
      var t = ((P.problems || {})[c.code] || {});
      var vars = probVars[c.code] || {};
      return {
        rank: i + 1, code: c.code, score: c.score,
        tag: fmt(t.tag || '', vars), text: fmt(t.text || '', vars), short: fmt(t.short || '', vars)
      };
    });

    /* ---------- 3. 고집 · 피곤 · 숨은 단점 ---------- */
    var stubKey = (level === '극신강' || level === '신강') ? 'strong' : (level === '중화' ? 'mid' : 'weak');
    var stubT = (((P.trio || {}).stubborn || {})[stubKey]) || {};
    var stubVars = { level: (P.strengthLevels[level] || {}).name || level };
    var stubborn = { key: stubKey, title: ui.stubbornTitle || '', geo: fmt(stubT.geo || '', stubVars), act: stubT.act || '', roast: stubT.roast || '' };
    var tiredT = (((P.trio || {}).tired || {})[topGroup]) || {};
    var tired = { key: topGroup, title: ui.tiredTitle || '', geo: tiredT.geo || '', act: tiredT.act || '', roast: tiredT.roast || '' };
    var hfT = (((P.trio || {}).hiddenFlaw || {})[weakElem]) || {};
    var hiddenFlaw = { key: weakElem, title: ui.hiddenFlawTitle || '', geo: hfT.geo || '', act: hfT.act || '', roast: hfT.roast || '' };

    /* ---------- 4. 연애 · 인간관계 ---------- */
    var byZhi = ((P.love || {}).byZhi || {})[chart.dayZhi] || {};
    var isMale = chart.input.gender === 'M';
    var spouseGroup = isMale ? '재성' : '관성';
    var spouseElem = isMale ? wealthElem : officerElem;
    var spouseN = chart.counts[spouseElem];
    var spouseTpl = spouseN === 0 ? (P.love || {}).spouseZero : (spouseN >= 3 ? (P.love || {}).spouseOver : (P.love || {}).spouseOk);
    var spouseLine = fmt(spouseTpl || '', { star: groupName(lang, spouseGroup), elem: E(spouseElem), n: spouseN });
    var patScores = {
      '집착': (sab['도화살'] ? 1.5 : 0) + (sab['홍염살'] ? 1.5 : 0) + gc['비겁'] * 0.7 + gods['상관'] * 0.4 + (dayHe ? 1 : 0),
      '회피': gc['인성'] * 0.9 + gods['편인'] * 0.8 + ((level === '신약' || level === '극신약') ? 1.5 : 0) + (sab['귀문관살'] ? 1 : 0),
      '통제': (sab['양인살'] ? 2 : 0) + (sab['괴강살'] ? 2 : 0) + gc['관성'] * 0.8 + gods['편관'] * 0.6
    };
    var patKey = topScore([{ code: '집착', score: patScores['집착'] }, { code: '회피', score: patScores['회피'] }, { code: '통제', score: patScores['통제'] }], ['집착', '회피', '통제']).code;
    var patT = (((P.love || {}).pattern || {})[patKey]) || {};
    var pattern = { key: patKey, name: patT.name || patKey, geo: patT.geo || '', act: patT.act || '', roast: patT.roast || '', scores: patScores };

    var repList = [
      { code: 'bigeop', score: gc['비겁'] * 1.4 + (gods['겁재'] ? 1 : 0) },
      { code: 'sanggwan', score: gods['상관'] * 1.2 + gc['식상'] * 0.6 },
      { code: 'pyeongwan', score: gods['편관'] * 1.1 + gc['관성'] * 0.5 },
      { code: 'insung', score: gc['인성'] * 1.0 + gods['편인'] * 1.2 },
      { code: 'jaeZero', score: wealthCnt === 0 ? 3.0 : 0 },
      { code: 'chung', score: dayClash ? 2.8 * dayClash : 0 },
      { code: 'dohwa', score: ((sab['도화살'] || 0) + (sab['홍염살'] || 0)) ? 2.2 : 0 },
      { code: 'default', score: 1.0 }
    ];
    var repKey = topScore(repList, ['bigeop', 'sanggwan', 'pyeongwan', 'insung', 'jaeZero', 'chung', 'dohwa', 'default']).code;
    var repT = (((P.love || {}).repeat || {})[repKey]) || {};
    var repeat = { key: repKey, geo: repT.geo || '', act: repT.act || '', roast: repT.roast || '' };
    var socT = (((P.love || {}).social || {})[secondGroup]) || {};
    var social = { key: secondGroup, geo: socT.geo || '', act: socT.act || '', roast: socT.roast || '' };
    var habit = (((P.love || {}).habit || {})[topGod]) || '';
    var love = {
      attract: byZhi.attract || '', match: byZhi.match || '', spouseLine: spouseLine,
      pattern: pattern, repeat: repeat, social: social, habit: habit
    };

    /* ---------- 5. 마무리 종합 + 한 장 진단서 ---------- */
    var summary = ((P.final || {}).summary || {})[geukKey] || '';
    var prosScore = {
      geoInnocent: sab['천을귀인'] ? 2.4 + 0.6 * sab['천을귀인'] : 0,
      siksangCharm: 0.6 + (gc['식상'] >= 2 ? 2.0 : 0) + (((sab['도화살'] || 0) + (sab['홍염살'] || 0)) ? 1.4 : 0),
      bigeopGrit: 0.5 + (gc['비겁'] >= 3 || level === '극신강' ? 2.4 : 0),
      officerTrust: 0.6 + (gc['관성'] >= 2 ? 1.6 + gc['관성'] * 0.3 : 0),
      resourceDepth: 0.6 + (gc['인성'] >= 2 ? 1.8 : 0),
      wealthSense: 0.6 + (gc['재성'] >= 2 ? 1.8 : 0),
      hwagaeTalent: ((sab['화개살'] || 0) + (sab['문창귀인'] || 0)) ? 2.2 + 0.4 * ((sab['화개살'] || 0) + (sab['문창귀인'] || 0)) : 0,
      yeokmaDrive: sab['역마살'] ? 2.4 : 0,
      honesty: (gc['관성'] >= 1 && gc['인성'] >= 1) ? 2.2 : 0,
      courage: ((sab['양인살'] || 0) + (sab['괴강살'] || 0)) ? 2.4 : 0,
      balance: level === '중화' ? 2.8 : 0,
      recover: chart.counts[yongElem] >= 2 ? 2.2 : 0,
      gwimunEye: sab['귀문관살'] ? 2.0 : 0
    };
    var prosOrder = Object.keys(prosScore).map(function (k, i) { return { code: k, score: prosScore[k], i: i }; })
      .sort(function (x, y) { return y.score - x.score || x.i - y.i; }).slice(0, 3);
    var pros = prosOrder.map(function (x) { return ((P.final || {}).pros || {})[x.code] || ''; });

    var cons = top5.map(function (t) { return t.short; });

    var fixScore = {};
    fixScore['yong' + yongElem] = 10;
    fixScore.gisinCut = 5 + gisinCnt;
    fixScore.boundary = 2.5 + (gc['비겁'] >= 3 ? 1.5 : 0) + (gods['정인'] ? 0.5 : 0);
    fixScore.bigeopHold = gc['비겁'] >= 3 ? 3 + gc['비겁'] * 0.5 : 0;
    fixScore.writeThree = (gc['인성'] >= 3 || gods['편인']) ? 3.0 : 0.5;
    fixScore.earlySleep = sab['귀문관살'] ? 3.2 : ((gods['편인'] || gods['편관']) ? 2.2 : 0.5);
    fixScore.saveTen = (gc['재성'] >= 3 || wealthCnt >= 3) ? 3.0 : 0.8;
    fixScore.spouseTime = dayClash ? 3.4 : 0;
    fixScore.sweat = (gc['관성'] >= 3 || level === '신약' || level === '극신약') ? 2.8 : 0.4;
    fixScore.mentor = parentCnt === 0 ? 3.2 : 0.4;
    fixScore.talkTen = gods['상관'] ? 3.0 : ((sab['양인살'] || 0) ? 2.6 : 0.3);
    fixScore.noCompare = gc['비겁'] >= 3 ? 2.8 : 0.3;
    var fixOrder = Object.keys(fixScore).map(function (k, i) { return { code: k, score: fixScore[k], i: i }; })
      .sort(function (x, y) { return y.score - x.score || x.i - y.i; }).slice(0, 5);
    var fixes = fixOrder.map(function (x) {
      return fmt(((P.final || {}).fixes || {})[x.code] || '', { gi: E(giElem), yong: E(yongElem) });
    });

    var sentScore = {
      sentBigeop: gc['비겁'] * 1.2 + (gods['겁재'] ? 0.8 : 0),
      sentPyeongwan: gods['편관'] * 1.3 + gc['관성'] * 0.6,
      sentSanggwan: gods['상관'] * 1.2 + gc['식상'] * 0.5,
      sentJaeseong: gc['재성'] * 1.2,
      sentInsung: gc['인성'] * 1.3 + gods['편인'] * 0.6,
      sentWeak: level === '극신약' ? 5 : (level === '신약' ? 3 : 0),
      sentStrong: level === '극신강' ? 4.6 : (level === '신강' ? 3.2 : 0),
      sentDohwa: ((sab['도화살'] || 0) + (sab['홍염살'] || 0)) ? 2.0 + 0.5 * ((sab['도화살'] || 0) + (sab['홍염살'] || 0)) : 0,
      sentGwimun: sab['귀문관살'] ? 2.6 : 0,
      sentGwanZero: officerCnt === 0 ? 3.5 : 0,
      sentHyeong: hyeongCnt ? 3.0 : 0,
      sentJaeZero: wealthCnt === 0 ? 3.2 : 0,
      sentChung: dayClash ? 2.8 * dayClash : 0,
      sentDefault: 0.5
    };
    var sentKey = topScore(Object.keys(sentScore).map(function (k, i) { return { code: k, score: sentScore[k], i: i }; }),
      ['sentPyeongwan', 'sentWeak', 'sentJaeseong', 'sentStrong', 'sentInsung', 'sentSanggwan', 'sentBigeop', 'sentGwanZero', 'sentJaeZero', 'sentChung', 'sentHyeong', 'sentGwimun', 'sentDohwa', 'sentDefault']).code;
    var sentence = (((P.final || {}).sentences || {})[sentKey]) || '';

    var finalObj = { summary: summary, pros: pros, cons: cons, fixes: fixes, sentence: sentence, sentenceKey: sentKey, prosCodes: prosOrder.map(function (x) { return x.code; }), fixCodes: fixOrder.map(function (x) { return x.code; }) };

    var chips = {
      g60: chart.dayGan + chart.dayZhi,
      geuk: ((P.geuk || {})[geukKey] || {}).name || geukKey,
      strength: (P.strengthLevels[level] || {}).name || level,
      yongsin: E(yongElem)
    };

    return {
      lang: lang, pack: P, ui: ui, packUi: ui,
      mr: mr, sab: sab, level: level, geukKey: geukKey, topGroup: topGroup, secondGroup: secondGroup, topGod: topGod,
      weakElem: weakElem, strongElem: strongElem,
      texts: {
        geukBasis: geukBasis, geukWarn: geukWarnText, geukStatus: geukStatusText, geukOk: ui.geukOk || '',
        yongReason: yongReasonText, johu: johuText, limit: limitNote
      },
      persona: persona, top5: top5,
      trio: { stubborn: stubborn, tired: tired, hiddenFlaw: hiddenFlaw },
      love: love, final: finalObj, chips: chips
    };
  }

  window.UnmyeongRoast = {
    build: build,
    pack: pack,
    ui: function (lang) { return (pack(lang) || {}).ui || {}; },
    fmt: fmt
  };
})();
