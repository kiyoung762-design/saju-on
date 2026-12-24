/* ============================================================
   운명(運命) — 사주팔자 계산 엔진
   의존: vendor/lunar.js (lunar-javascript v1.7.9, MIT, 저장소 내 번들)
   - 절기·간지는 lunar-javascript(중국 표준시 기준 절입 시각)를 사용하되,
     한국 표준시(KST = UTC+9)와의 1시간 차이를 보정해 년주·월주·대운을 계산한다.
   - 일주·시주는 입력한 KST 시각 그대로 계산한다.
   - 자시(23:00~23:59)는 子時 일체설에 따라 다음 날 일주로 계산한다(EightChar sect=1).
   - 시간 모름이면 시주를 생략한 3기둥(6자)으로 계산한다.
   ============================================================ */
(function (global) {
  'use strict';

  var GAN = '甲乙丙丁戊己庚辛壬癸'.split('');
  var ZHI = '子丑寅卯辰巳午未申酉戌亥'.split('');
  var GAN_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var ZHI_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var GAN_ELEM = ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'];
  var ZHI_ELEM = ['수', '토', '목', '목', '토', '화', '화', '토', '금', '금', '토', '수'];
  var ELEMS = ['목', '화', '토', '금', '수'];
  var ELEM_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };

  // 상생: GEN[X] = X가 생하는 오행 / 상극: CTRL[X] = X가 극하는 오행
  var GEN = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
  var GEN_BY = { 화: '목', 토: '화', 금: '토', 수: '금', 목: '수' };
  var CTRL = { 목: '토', 화: '금', 토: '수', 금: '목', 수: '화' };
  var CTRL_BY = { 토: '목', 금: '화', 수: '토', 목: '금', 화: '수' };

  var TEN_GODS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
  var TEN_GOD_HANJA = {
    비견: '比肩', 겁재: '劫財', 식신: '食神', 상관: '傷官', 편재: '偏財',
    정재: '正財', 편관: '偏官', 정관: '正官', 편인: '偏印', 정인: '正印'
  };
  var TEN_GOD_GROUP = {
    비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성',
    편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성'
  };

  var DISHI_KO = {
    '长生': '장생', '沐浴': '목욕', '冠带': '관대', '临官': '임관', '帝旺': '제왕', '衰': '쇠',
    '病': '병', '死': '사', '墓': '묘', '绝': '절', '胎': '태', '养': '양'
  };
  var DISHI_ORDER = ['장생', '목욕', '관대', '임관', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];

  // 합·충·형·해
  var STEM_HE = ['甲己', '乙庚', '丙辛', '丁壬', '戊癸'];
  var STEM_CLASH = ['甲庚', '乙辛', '丙壬', '丁癸'];
  var BRANCH_HE6 = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'];
  var BRANCH_CLASH = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
  var BRANCH_HARM = ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'];
  var BRANCH_TRIPLE = [['申', '子', '辰'], ['寅', '午', '戌'], ['巳', '酉', '丑'], ['亥', '卯', '未']];

  function pairIn(list, a, b) {
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if ((p.charAt(0) === a && p.charAt(1) === b) || (p.charAt(0) === b && p.charAt(1) === a)) return p;
    }
    return null;
  }
  function tripleOf(a, b) {
    for (var i = 0; i < BRANCH_TRIPLE.length; i++) {
      var t = BRANCH_TRIPLE[i];
      if (a !== b && t.indexOf(a) >= 0 && t.indexOf(b) >= 0) return t.join('');
    }
    return null;
  }

  function ganIdx(g) { return GAN.indexOf(g); }
  function zhiIdx(z) { return ZHI.indexOf(z); }
  function hiddenOf(z) {
    // lunar-javascript의 지장간 표를 그대로 사용 (본기 → 중기 → 여기 순)
    var h = (global.LunarUtil && global.LunarUtil.ZHI_HIDE_GAN && global.LunarUtil.ZHI_HIDE_GAN[z]) || [];
    return h.slice();
  }

  function tenGod(dayGan, otherGan) {
    var di = ganIdx(dayGan), oi = ganIdx(otherGan);
    if (di < 0 || oi < 0) return '';
    var de = GAN_ELEM[di], oe = GAN_ELEM[oi];
    var same = (di % 2) === (oi % 2);
    if (de === oe) return same ? '비견' : '겁재';
    if (GEN[de] === oe) return same ? '식신' : '상관';
    if (CTRL[de] === oe) return same ? '편재' : '정재';
    if (CTRL[oe] === de) return same ? '편관' : '정관';
    return same ? '편인' : '정인';
  }

  function diShi(dayGan, zIdx) {
    var di = ganIdx(dayGan);
    var offset = global.LunarUtil.CHANG_SHENG_OFFSET[dayGan];
    if (typeof offset !== 'number') return '';
    var idx = offset + (di % 2 === 0 ? zIdx : -zIdx);
    idx = ((idx % 12) + 12) % 12;
    var cn = global.LunarUtil.CHANG_SHENG[idx];
    return DISHI_KO[cn] || cn;
  }

  function buildPillar(gan, zhi, dayGan, isDay) {
    var gi = ganIdx(gan), zi = zhiIdx(zhi);
    var hidden = hiddenOf(zhi);
    var mainHidden = hidden[0] || null;
    return {
      gan: gan, zhi: zhi,
      ganKo: GAN_KO[gi], zhiKo: ZHI_KO[zi],
      ganElem: GAN_ELEM[gi], zhiElem: ZHI_ELEM[zi],
      ganHanja: gan, zhiHanja: zhi,
      ganShiShen: isDay ? '일간' : tenGod(dayGan, gan),
      zhiShiShen: mainHidden ? tenGod(dayGan, mainHidden) : '',
      hidden: hidden.map(function (g) {
        return { gan: g, ko: GAN_KO[ganIdx(g)], elem: GAN_ELEM[ganIdx(g)], shiShen: tenGod(dayGan, g) };
      }),
      diShi: diShi(dayGan, zi),
      diShiIdx: Math.max(0, DISHI_ORDER.indexOf(diShi(dayGan, zi)))
    };
  }

  /* ---------- 메인: 사주 원국 계산 ---------- */
  function compute(input) {
    if (!global.Solar || !global.Lunar) throw new Error('LUNAR_LIB_MISSING');
    var hourUnknown = !!input.hourUnknown || input.hour === null || input.hour === undefined;
    var h = hourUnknown ? 12 : Number(input.hour);
    var mi = hourUnknown ? 0 : Number(input.minute || 0);
    var y = Number(input.y), m = Number(input.m), d = Number(input.d);
    var cal = input.cal === 'lunar' ? 'lunar' : 'solar';
    var leap = cal === 'lunar' && !!input.leap;

    var solar, lunarSrc;
    if (cal === 'lunar') {
      try {
        lunarSrc = global.Lunar.fromYmdHms(y, leap ? -m : m, d, h, mi, 0);
      } catch (e) {
        throw new Error('INVALID_LUNAR_DATE');
      }
      // 존재하지 않는 음력 날짜(윤달 등) 검증
      if (lunarSrc.getYear() !== y || lunarSrc.getMonth() !== (leap ? -m : m) || lunarSrc.getDay() !== d) {
        throw new Error('INVALID_LUNAR_DATE');
      }
      solar = lunarSrc.getSolar();
    } else {
      solar = global.Solar.fromYmdHms(y, m, d, h, mi, 0);
      lunarSrc = solar.getLunar();
      if (solar.getYear() !== y || solar.getMonth() !== m || solar.getDay() !== d) {
        throw new Error('INVALID_SOLAR_DATE');
      }
    }

    // KST 기준 일주·시주
    var ecKst = solar.getLunar().getEightChar();
    ecKst.setSect(1);
    // 중국 표준시 기준(1시간 전)으로 년주·월주·대운 절입 경계를 보정
    var solarBj = global.Solar.fromJulianDay(solar.getJulianDay() - 1 / 24);
    var ecBj = solarBj.getLunar().getEightChar();
    ecBj.setSect(1);

    var yearGZ = ecBj.getYear(), monthGZ = ecBj.getMonth();
    var dayGZ = ecKst.getDay(), timeGZ = hourUnknown ? null : ecKst.getTime();

    var dayGan = dayGZ.charAt(0), dayZhi = dayGZ.charAt(1), dayElem = GAN_ELEM[ganIdx(dayGan)];

    var pillars = {
      hour: timeGZ ? buildPillar(timeGZ.charAt(0), timeGZ.charAt(1), dayGan, false) : null,
      day: buildPillar(dayGZ.charAt(0), dayGZ.charAt(1), dayGan, true),
      month: buildPillar(monthGZ.charAt(0), monthGZ.charAt(1), dayGan, false),
      year: buildPillar(yearGZ.charAt(0), yearGZ.charAt(1), dayGan, false)
    };
    var order = [pillars.hour, pillars.day, pillars.month, pillars.year].filter(Boolean);

    // 오행 개수 (시간 모름 = 6자, 시간 포함 = 8자)
    var counts = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    order.forEach(function (p) { counts[p.ganElem]++; counts[p.zhiElem]++; });
    var totalChars = order.length * 2;
    var ratios = {};
    ELEMS.forEach(function (e) { ratios[e] = totalChars ? Math.round((counts[e] / totalChars) * 1000) / 10 : 0; });

    // 신강·신약 및 용신(간이 전통 산정)
    var parent = GEN_BY[dayElem];   // 인성
    var child = GEN[dayElem];       // 식상
    var wealth = CTRL[dayElem];     // 재성
    var officer = CTRL_BY[dayElem]; // 관성
    var peer = dayElem;             // 비겁
    var support = counts[peer] + counts[parent];
    if (pillars.month.zhiElem === peer || pillars.month.zhiElem === parent) support += 1.5; // 득령 보정
    var strength = support >= totalChars / 2 ? 'strong' : 'weak';
    var yongsin, huisin, gisin, reason;
    if (strength === 'weak') {
      yongsin = parent; huisin = peer; gisin = officer; reason = 'weak-parent';
    } else if (counts[officer] === 0) {
      yongsin = child; huisin = wealth; gisin = parent; reason = 'strong-drain';
    } else {
      yongsin = officer; huisin = wealth; gisin = peer; reason = 'strong-control';
    }

    // 부족·과다 오행
    var minCount = Math.min.apply(null, ELEMS.map(function (e) { return counts[e]; }));
    var maxCount = Math.max.apply(null, ELEMS.map(function (e) { return counts[e]; }));
    var lacking = ELEMS.filter(function (e) { return counts[e] === minCount; });
    var excess = ELEMS.filter(function (e) { return counts[e] === maxCount && maxCount >= (totalChars >= 8 ? 4 : 3); });
    var hasLacking = minCount === 0;   // 결핍(아예 없음)
    var noLackingZero = !hasLacking && lacking.length > 0; // 상대적 부족

    // 대운 (성별·년간 음양으로 순행/역행)
    var gender = input.gender === 'M' ? 'M' : 'F';
    var yun = ecBj.getYun(gender === 'M' ? 1 : 0, 1);
    var dyAll = yun.getDaYun();
    var daYunList = dyAll.slice(1, 9).map(function (dd) {
      var gz = dd.getGanZhi();
      return {
        index: dd.getIndex(), ganZhi: gz, gan: gz.charAt(0), zhi: gz.charAt(1),
        ganKo: GAN_KO[ganIdx(gz.charAt(0))], zhiKo: ZHI_KO[zhiIdx(gz.charAt(1))],
        ganElem: GAN_ELEM[ganIdx(gz.charAt(0))], zhiElem: ZHI_ELEM[zhiIdx(gz.charAt(1))],
        ganSS: tenGod(dayGan, gz.charAt(0)),
        zhiSS: tenGod(dayGan, hiddenOf(gz.charAt(1))[0] || gz.charAt(1)),
        startAge: dd.getStartAge(), endAge: dd.getEndAge(),
        startYear: dd.getStartYear(), endYear: dd.getEndYear()
      };
    });
    var currentYear = new Date().getFullYear();
    var currentIndex = -1;
    var allWithPre = [{ index: 0, ganZhi: '', startAge: dyAll[0].getStartAge(), endAge: dyAll[0].getEndAge(), startYear: dyAll[0].getStartYear(), endYear: dyAll[0].getEndYear() }]
      .concat(daYunList.map(function (x) {
        return { index: x.index, ganZhi: x.ganZhi, startAge: x.startAge, endAge: x.endAge, startYear: x.startYear, endYear: x.endYear };
      }));
    for (var i = 0; i < allWithPre.length; i++) {
      if (currentYear >= allWithPre[i].startYear && currentYear <= allWithPre[i].endYear) { currentIndex = allWithPre[i].index; break; }
    }
    var nowAge = currentYear - solar.getYear();

    return {
      input: { cal: cal, leap: leap, y: y, m: m, d: d, hour: hourUnknown ? null : h, minute: hourUnknown ? null : mi, hourUnknown: hourUnknown, gender: gender, name: (input.name || '').trim() },
      solar: { y: solar.getYear(), m: solar.getMonth(), d: solar.getDay(), h: solar.getHour(), mi: solar.getMinute() },
      lunar: { y: lunarSrc.getYear(), m: Math.abs(lunarSrc.getMonth()), d: lunarSrc.getDay(), leap: lunarSrc.getMonth() < 0 },
      pillars: pillars, order: order,
      dayGan: dayGan, dayZhi: dayZhi, dayElem: dayElem,
      dayGanKo: GAN_KO[ganIdx(dayGan)], dayElemHanja: ELEM_HANJA[dayElem],
      counts: counts, ratios: ratios, totalChars: totalChars,
      analysis: {
        strength: strength, supportScore: support, reason: reason,
        yongsin: yongsin, huisin: huisin, gisin: gisin,
        lacking: lacking, excess: excess, hasLacking: hasLacking, minCount: minCount, maxCount: maxCount,
        parent: parent, child: child, wealth: wealth, officer: officer, peer: peer
      },
      daYun: {
        forward: yun.isForward(),
        startYears: yun.getStartYear(), startMonths: yun.getStartMonth(), startDays: yun.getStartDay(),
        startSolar: yun.getStartSolar().toYmd(),
        preEndYear: dyAll[0].getEndYear(), preEndAge: dyAll[0].getEndAge(),
        list: daYunList, currentIndex: currentIndex, currentYear: currentYear, nowAge: nowAge
      },
      solarYear: solar.getYear()
    };
  }

  /* ---------- 2027 정미년 신년운세 ---------- */
  function yearGanZhi(year) {
    return GAN[((year - 4) % 10 + 10) % 10] + ZHI[((year - 4) % 12 + 12) % 12];
  }

  var SCORE_BY_SS = { 비견: 64, 겁재: 55, 식신: 80, 상관: 69, 편재: 74, 정재: 82, 편관: 58, 정관: 78, 편인: 60, 정인: 76 };

  function monthList2027(year) {
    var gzYear = yearGanZhi(year || 2027);
    var yg = ganIdx(gzYear.charAt(0));
    var startGan = ((yg % 5) * 2 + 2) % 10;
    var mz = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'];
    return mz.map(function (z, i) {
      return { i: i, gan: GAN[(startGan + i) % 10], zhi: z, ganZhi: GAN[(startGan + i) % 10] + z };
    });
  }

  function yearFortune(chart, year) {
    year = year || 2027;
    var gz = yearGanZhi(year);
    var g = gz.charAt(0), z = gz.charAt(1);
    var gi = ganIdx(g), zi = zhiIdx(z);
    var ganSS = tenGod(chart.dayGan, g);
    var zhiMain = hiddenOf(z)[0];
    var zhiSS = tenGod(chart.dayGan, zhiMain);
    var ganElem = GAN_ELEM[gi], zhiElem = ZHI_ELEM[zi];
    var a = chart.analysis;
    var favorable = [a.yongsin, a.huisin];
    var score = SCORE_BY_SS[ganSS] || 65;
    if (favorable.indexOf(ganElem) >= 0) score += 6;
    if (favorable.indexOf(zhiElem) >= 0) score += 4;
    if (ganElem === a.gisin) score -= 4;
    var clashDay = pairIn(BRANCH_CLASH, z, chart.dayZhi);
    if (clashDay) score -= 8;
    if (pairIn(BRANCH_HE6, z, chart.dayZhi)) score += 4;
    score = Math.max(38, Math.min(96, score));

    // 주의할 달: 일지와 충하는 달 + 편관·겁재·상관이 겹치는 달
    var months = monthList2027(year);
    var warn = [];
    months.forEach(function (mo) {
      var ss = tenGod(chart.dayGan, mo.gan);
      var clash = pairIn(BRANCH_CLASH, mo.zhi, chart.dayZhi);
      var harm = pairIn(BRANCH_HARM, mo.zhi, chart.dayZhi);
      var badSS = ['편관', '겁재', '상관'].indexOf(ss) >= 0;
      var pts = (clash ? 3 : 0) + (badSS ? 1 : 0) + (harm ? 1 : 0);
      if (pts > 0) warn.push({ i: mo.i, ganZhi: mo.ganZhi, ss: ss, clash: !!clash, harm: !!harm, pts: pts });
    });
    warn.sort(function (x, y) { return y.pts - x.pts || x.i - y.i; });
    var warnMonths = warn.slice(0, 2).map(function (w) { return { i: w.i, ganZhi: w.ganZhi, ss: w.ss, clash: w.clash }; });
    // 길한 달: 용신·희신 기운이 들어오는 달
    var goodMonths = months.filter(function (mo) {
      return favorable.indexOf(GAN_ELEM[ganIdx(mo.gan)]) >= 0 || favorable.indexOf(ZHI_ELEM[zhiIdx(mo.zhi)]) >= 0;
    }).slice(0, 3).map(function (mo) { return { i: mo.i, ganZhi: mo.ganZhi }; });

    return {
      year: year, ganZhi: gz, gan: g, zhi: z, ganElem: ganElem, zhiElem: zhiElem,
      ganSS: ganSS, zhiSS: zhiSS, group: TEN_GOD_GROUP[ganSS],
      score: score, clashDay: !!clashDay, warnMonths: warnMonths, goodMonths: goodMonths
    };
  }

  /* ---------- 오늘의 운세 ---------- */
  function todayFortune(chart, date) {
    var dd = date || new Date();
    var y = dd.getFullYear(), m = dd.getMonth() + 1, d = dd.getDate();
    var solar = global.Solar.fromYmdHms(y, m, d, 12, 0, 0);
    var gz = solar.getLunar().getDayInGanZhi();
    var g = gz.charAt(0), z = gz.charAt(1);
    var gi = ganIdx(g), zi = zhiIdx(z);
    var ganSS = tenGod(chart.dayGan, g);
    var zhiSS = tenGod(chart.dayGan, hiddenOf(z)[0]);
    var a = chart.analysis;
    var favorable = [a.yongsin, a.huisin];
    var h = (ganIdx(chart.dayGan) * 7 + gi * 13 + zi * 5 + y * 372 + m * 31 + d) % 30;
    var score = 52 + h;
    if (favorable.indexOf(GAN_ELEM[gi]) >= 0) score += 12;
    if (favorable.indexOf(ZHI_ELEM[zi]) >= 0) score += 8;
    if (pairIn(BRANCH_CLASH, z, chart.dayZhi)) score -= 9;
    if (['편관', '겁재'].indexOf(ganSS) >= 0) score -= 5;
    if (['정관', '정재', '정인', '식신'].indexOf(ganSS) >= 0) score += 5;
    score = Math.max(35, Math.min(98, score));
    return {
      y: y, m: m, d: d, ganZhi: gz, gan: g, zhi: z, ganElem: GAN_ELEM[gi], zhiElem: ZHI_ELEM[zi],
      ganSS: ganSS, zhiSS: zhiSS, group: TEN_GOD_GROUP[ganSS], score: score,
      favorable: favorable.indexOf(GAN_ELEM[gi]) >= 0 || favorable.indexOf(ZHI_ELEM[zi]) >= 0
    };
  }

  /* ---------- 궁합 ---------- */
  function compat(a, b) {
    var score = 50;
    var items = []; // {type:'good'|'warn', code, text}

    // 일간 (천간)
    var sa = pairIn(STEM_HE, a.dayGan, b.dayGan);
    if (sa) { score += 15; items.push({ type: 'good', code: 'stemHe', text: sa }); }
    else if (pairIn(STEM_CLASH, a.dayGan, b.dayGan)) { score -= 11; items.push({ type: 'warn', code: 'stemClash', text: a.dayGan + b.dayGan }); }
    else if (a.dayGan === b.dayGan) { score += 4; items.push({ type: 'good', code: 'stemSame', text: a.dayGan }); }

    // 일간 오행 상생/상극
    var ea = a.dayElem, eb = b.dayElem;
    if (GEN[ea] === eb) { score += 7; items.push({ type: 'good', code: 'elemGen', text: ea + '>' + eb }); }
    else if (GEN[eb] === ea) { score += 6; items.push({ type: 'good', code: 'elemGen', text: eb + '>' + ea }); }
    else if (CTRL[ea] === eb) { score -= 7; items.push({ type: 'warn', code: 'elemCtrl', text: ea + '>' + eb }); }
    else if (CTRL[eb] === ea) { score -= 6; items.push({ type: 'warn', code: 'elemCtrl', text: eb + '>' + ea }); }
    else if (ea === eb) { score += 3; items.push({ type: 'good', code: 'elemSame', text: ea }); }

    // 일지
    var ha = pairIn(BRANCH_HE6, a.dayZhi, b.dayZhi);
    if (ha) { score += 13; items.push({ type: 'good', code: 'branchHe', text: ha }); }
    else if (pairIn(BRANCH_CLASH, a.dayZhi, b.dayZhi)) { score -= 13; items.push({ type: 'warn', code: 'branchClash', text: a.dayZhi + b.dayZhi }); }
    else if (pairIn(BRANCH_HARM, a.dayZhi, b.dayZhi)) { score -= 5; items.push({ type: 'warn', code: 'branchHarm', text: a.dayZhi + b.dayZhi }); }
    else if (a.dayZhi === b.dayZhi) { score += 2; items.push({ type: 'good', code: 'branchSame', text: a.dayZhi }); }
    else if (tripleOf(a.dayZhi, b.dayZhi)) { score += 6; items.push({ type: 'good', code: 'branchTriple', text: tripleOf(a.dayZhi, b.dayZhi) }); }

    // 그 밖의 지지 조합(년·월·시)
    var za = [], zb = [];
    ['year', 'month', 'hour'].forEach(function (k) {
      if (a.pillars[k]) za.push(a.pillars[k].zhi);
      if (b.pillars[k]) zb.push(b.pillars[k].zhi);
    });
    var heCount = 0, clashCount = 0;
    za.forEach(function (x) { zb.forEach(function (y) {
      if (pairIn(BRANCH_HE6, x, y)) heCount++;
      if (pairIn(BRANCH_CLASH, x, y)) clashCount++;
    }); });
    if (heCount) { score += heCount * 2; items.push({ type: 'good', code: 'extraHe', text: String(heCount) }); }
    if (clashCount) { score -= clashCount * 3; items.push({ type: 'warn', code: 'extraClash', text: String(clashCount) }); }

    // 오행 보완: 내가 부족한 오행을 상대가 채워주면 +
    var fillA = 0, fillB = 0;
    a.analysis.lacking.forEach(function (e) { if (b.counts[e] >= 2) fillA++; });
    b.analysis.lacking.forEach(function (e) { if (a.counts[e] >= 2) fillB++; });
    if (fillA + fillB > 0) { score += Math.min(10, (fillA + fillB) * 5); items.push({ type: 'good', code: 'fill', text: String(fillA + fillB) }); }

    // 같은 과다 오행이 겹치면 −
    var over = 0;
    a.analysis.excess.forEach(function (e) { if (b.analysis.excess.indexOf(e) >= 0) over++; });
    if (over) { score -= over * 4; items.push({ type: 'warn', code: 'overlap', text: String(over) }); }

    score = Math.max(12, Math.min(97, Math.round(score)));

    // 5각형 케미 축 (감정·소통·신뢰·현실·지속력) — 같은 신호를 축별로 재해석
    var ax = { emotion: 55, communication: 55, trust: 55, reality: 55, endurance: 55 };
    if (sa) { ax.emotion += 16; ax.communication += 10; ax.endurance += 8; }
    else if (pairIn(STEM_CLASH, a.dayGan, b.dayGan)) { ax.communication -= 14; ax.emotion -= 7; }
    else if (a.dayGan === b.dayGan) { ax.emotion += 6; ax.communication += 4; }
    if (GEN[ea] === eb || GEN[eb] === ea) { ax.emotion += 9; ax.trust += 6; ax.endurance += 4; }
    else if (CTRL[ea] === eb || CTRL[eb] === ea) { ax.communication -= 8; ax.reality -= 5; }
    else if (ea === eb) { ax.emotion += 3; ax.reality += 3; }
    if (ha) { ax.trust += 15; ax.endurance += 12; ax.emotion += 5; }
    else if (pairIn(BRANCH_CLASH, a.dayZhi, b.dayZhi)) { ax.endurance -= 15; ax.trust -= 7; ax.emotion -= 6; }
    else if (pairIn(BRANCH_HARM, a.dayZhi, b.dayZhi)) { ax.trust -= 8; ax.communication -= 6; }
    else if (a.dayZhi === b.dayZhi) { ax.reality += 5; ax.endurance += 3; }
    else if (tripleOf(a.dayZhi, b.dayZhi)) { ax.trust += 8; ax.endurance += 5; }
    ax.trust += Math.min(12, heCount * 3);
    ax.endurance -= Math.min(14, clashCount * 4);
    ax.reality += Math.min(10, (fillA + fillB) * 5);
    ax.reality -= Math.min(10, over * 5);
    ax.endurance -= Math.min(8, over * 3);
    var delta = (score - 55) * 0.28;
    Object.keys(ax).forEach(function (k) { ax[k] = Math.max(22, Math.min(98, Math.round(ax[k] + delta))); });

    return { score: score, items: items, fillA: fillA, fillB: fillB, heCount: heCount, clashCount: clashCount, axes: ax };
  }

  /* ============================================================
     심층 풀이용 계산 (결정론 · 같은 사주 = 항상 같은 결과)
     - tenGodStats: 원국의 십신·오행군 분포와 두드러지는 성향
     - elemRank: 가장 두꺼운 오행 / 가장 얇은 오행
     - year2027Plan: 2027 정미년 월별 점수 → 분기·상하반기·4대 영역
     - dayunPlan: 지금 지나고 있는 10년 대운과 다음 대운
     ============================================================ */
  var GROUP_ORDER = ['비겁', '식상', '재성', '관성', '인성'];

  function tenGodStats(chart) {
    var gods = {}; TEN_GODS.forEach(function (g) { gods[g] = 0; });
    var groups = { 비겁: 1, 식상: 0, 재성: 0, 관성: 0, 인성: 0 }; // 일간(나) = 비견 1
    ['hour', 'day', 'month', 'year'].forEach(function (k) {
      var p = chart.pillars[k]; if (!p) return;
      if (p.ganShiShen && p.ganShiShen !== '일간') { gods[p.ganShiShen]++; groups[TEN_GOD_GROUP[p.ganShiShen]]++; }
      if (p.zhiShiShen) { gods[p.zhiShiShen]++; groups[TEN_GOD_GROUP[p.zhiShiShen]]++; }
    });
    var sortedGroups = GROUP_ORDER.slice().sort(function (a, b) { return groups[b] - groups[a] || GROUP_ORDER.indexOf(a) - GROUP_ORDER.indexOf(b); });
    var sortedGods = TEN_GODS.slice().sort(function (a, b) { return gods[b] - gods[a] || TEN_GODS.indexOf(a) - TEN_GODS.indexOf(b); });
    return { gods: gods, groups: groups, topGroups: sortedGroups.slice(0, 2), topGods: sortedGods.slice(0, 2) };
  }

  function elemRank(chart) {
    var cnt = chart.counts, E = ELEMS;
    var strong = E[0], weak = E[0];
    E.forEach(function (e) {
      if (cnt[e] > cnt[strong]) strong = e;
      if (cnt[e] < cnt[weak]) weak = e;
    });
    if (chart.analysis.excess.length && cnt[chart.analysis.excess[0]] === cnt[strong]) strong = chart.analysis.excess[0];
    if (chart.analysis.lacking.length && cnt[chart.analysis.lacking[0]] === cnt[weak]) weak = chart.analysis.lacking[0];
    return { strong: strong, weak: weak, strongCnt: cnt[strong], weakCnt: cnt[weak], strongPct: chart.ratios[strong], weakPct: chart.ratios[weak] };
  }

  function monthScore2027(chart, mo) {
    var a = chart.analysis, fav = [a.yongsin, a.huisin];
    var ss = tenGod(chart.dayGan, mo.gan);
    var ge = GAN_ELEM[ganIdx(mo.gan)], ze = ZHI_ELEM[zhiIdx(mo.zhi)];
    var score = SCORE_BY_SS[ss] || 65;
    if (fav.indexOf(ge) >= 0) score += 8; else if (ge === a.gisin) score -= 6;
    if (fav.indexOf(ze) >= 0) score += 6; else if (ze === a.gisin) score -= 4;
    var clash = !!pairIn(BRANCH_CLASH, mo.zhi, chart.dayZhi);
    var harm = !!pairIn(BRANCH_HARM, mo.zhi, chart.dayZhi);
    var he = !!pairIn(BRANCH_HE6, mo.zhi, chart.dayZhi);
    var stemClash = !!pairIn(STEM_CLASH, mo.gan, chart.dayGan);
    var stemHe = !!pairIn(STEM_HE, mo.gan, chart.dayGan);
    if (clash) score -= 12;
    if (harm) score -= 5;
    if (he) score += 7;
    if (stemClash) score -= 5;
    if (stemHe) score += 6;
    if (pairIn(BRANCH_CLASH, mo.zhi, chart.pillars.month.zhi)) score -= 4;
    if (pairIn(BRANCH_CLASH, mo.zhi, chart.pillars.year.zhi)) score -= 2;
    score = Math.max(30, Math.min(96, Math.round(score)));
    return {
      i: mo.i, gan: mo.gan, zhi: mo.zhi, ganZhi: mo.ganZhi, monthNum: ((mo.i + 1) % 12) + 1,
      ss: ss, group: TEN_GOD_GROUP[ss], ganElem: ge, zhiElem: ze,
      clash: clash, harm: harm, he: he, stemClash: stemClash, stemHe: stemHe, score: score
    };
  }

  function year2027Plan(chart) {
    var months = monthList2027(2027).map(function (mo) { return monthScore2027(chart, mo); });
    var QUARTER_IDX = [[11, 0, 1], [2, 3, 4], [5, 6, 7], [8, 9, 10]]; // 1~3월 · 4~6월 · 7~9월 · 10~12월
    function avgOf(arr) { return Math.round(arr.reduce(function (s, x) { return s + x.score; }, 0) / arr.length); }
    function toneOf(avg) { return avg >= 67 ? 'strong' : avg >= 55 ? 'steady' : 'caution'; }
    var quarters = QUARTER_IDX.map(function (idxs, q) {
      var ms = idxs.map(function (i) { return months[i]; });
      var avg = avgOf(ms);
      var gc = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 };
      ms.forEach(function (m) { gc[m.group]++; });
      var bestMonth = ms.slice().sort(function (x, y) { return y.score - x.score || x.monthNum - y.monthNum; })[0];
      var dom = bestMonth.group, best = gc[dom];
      GROUP_ORDER.forEach(function (g) { if (gc[g] > best) { best = gc[g]; dom = g; } });
      var good = ms.slice().sort(function (x, y) { return y.score - x.score || x.monthNum - y.monthNum; })[0];
      var warn = ms.slice().sort(function (x, y) { return x.score - y.score || x.monthNum - y.monthNum; })[0];
      return {
        q: q, avg: avg, tone: toneOf(avg), group: dom, months: ms,
        clash: ms.some(function (m) { return m.clash; }),
        harm: ms.some(function (m) { return m.harm; }),
        he: ms.some(function (m) { return m.he; }),
        good: good, warn: warn
      };
    });
    var h1 = Math.round((quarters[0].avg + quarters[1].avg) / 2);
    var h2 = Math.round((quarters[2].avg + quarters[3].avg) / 2);
    var diff = h2 - h1;
    var halves = { h1: h1, h2: h2, tone1: toneOf(h1), tone2: toneOf(h2), diff: diff, trend: diff >= 4 ? 'rising' : diff <= -4 ? 'falling' : 'even' };

    var yf = yearFortune(chart, 2027), a = chart.analysis, fav = [a.yongsin, a.huisin];
    var gElem = yf.ganElem, zElem = yf.zhiElem;
    function lvl(n) { return n >= 64 ? 'good' : n >= 50 ? 'neutral' : 'caution'; }
    function favPts(e) { return fav.indexOf(e) >= 0 ? 12 : (e === a.gisin ? -12 : 0); }
    var yearHe = !!pairIn(BRANCH_HE6, yf.zhi, chart.dayZhi);
    var yearHarm = !!pairIn(BRANCH_HARM, yf.zhi, chart.dayZhi);
    var wealthScore = 52 + favPts(gElem) + favPts(zElem) * 0.6 + (yf.group === '재성' ? 12 : 0) + (yf.group === '비겁' ? -8 : 0) + (yf.ganSS === '겁재' ? -8 : 0) + (yf.zhiSS && TEN_GOD_GROUP[yf.zhiSS] === '재성' ? 8 : 0) + (yf.clashDay ? -8 : 0) + (chart.counts[a.wealth] >= 3 ? 5 : 0);
    var workScore = 54 + favPts(gElem) + (yf.group === '관성' ? 12 : 0) + (yf.group === '식상' ? 10 : 0) + (yf.group === '인성' ? 6 : 0) + (yf.group === '비겁' ? 2 : 0) + (yf.ganSS === '편관' ? -6 : 0) + (yf.clashDay ? -6 : 0) + (chart.counts[a.officer] >= 2 ? 4 : 0);
    var loveScore = 54 + favPts(gElem) * 0.5 + (yearHe ? 12 : 0) - (yf.clashDay ? 14 : 0) - (yearHarm ? 4 : 0) + ((yf.group === '인성' || yf.group === '식상') ? 6 : 0) + favPts(zElem) * 0.5;
    var healthScore = 56 + favPts(gElem) * 0.7 + favPts(zElem) * 0.5 - (yf.clashDay ? 14 : 0) - (yf.ganSS === '편관' ? 5 : 0) - (chart.counts[a.gisin] >= 4 ? 6 : 0) + (chart.counts[a.yongsin] >= 2 ? 5 : 0);
    var areas = { wealth: lvl(wealthScore), work: lvl(workScore), love: lvl(loveScore), health: lvl(healthScore) };
    return { months: months, quarters: quarters, halves: halves, areas: areas };
  }

  function dayunPlan(chart) {
    var dy = chart.daYun, list = dy.list || [];
    if (!list.length) return null;
    var cur = null, i;
    for (i = 0; i < list.length; i++) if (list[i].index === dy.currentIndex) { cur = list[i]; break; }
    var isPre = false;
    if (!cur) { cur = list[0]; isPre = true; }
    var next = null;
    for (i = 0; i < list.length; i++) if (list[i].index === cur.index + 1) { next = list[i]; break; }
    var a = chart.analysis, fav = [a.yongsin, a.huisin];
    var sc = 0;
    if (fav.indexOf(cur.ganElem) >= 0) sc += 2; else if (cur.ganElem === a.gisin) sc -= 2;
    if (fav.indexOf(cur.zhiElem) >= 0) sc += 2; else if (cur.zhiElem === a.gisin) sc -= 2;
    var favTone = sc > 0 ? 'good' : sc < 0 ? 'bad' : 'mid';
    return {
      isPre: isPre, index: cur.index, ganZhi: cur.ganZhi, gan: cur.gan, zhi: cur.zhi,
      ganSS: cur.ganSS, zhiSS: cur.zhiSS, group: TEN_GOD_GROUP[cur.ganSS], zhiGroup: TEN_GOD_GROUP[cur.zhiSS] || TEN_GOD_GROUP[cur.ganSS],
      fav: favTone, ganElem: cur.ganElem, zhiElem: cur.zhiElem,
      startAge: cur.startAge - 1, endAge: cur.endAge - 1, startYear: cur.startYear, endYear: cur.endYear,
      yearsLeft: Math.max(0, cur.endYear - dy.currentYear), nowAge: dy.nowAge,
      next: next ? { ganZhi: next.ganZhi, gan: next.gan, zhi: next.zhi, ganSS: next.ganSS, group: TEN_GOD_GROUP[next.ganSS], age: next.startAge - 1, year: next.startYear } : null
    };
  }

  var Saju = {
    GAN: GAN, ZHI: ZHI, GAN_KO: GAN_KO, ZHI_KO: ZHI_KO, GAN_ELEM: GAN_ELEM, ZHI_ELEM: ZHI_ELEM,
    ELEMS: ELEMS, ELEM_HANJA: ELEM_HANJA, GEN: GEN, GEN_BY: GEN_BY, CTRL: CTRL, CTRL_BY: CTRL_BY,
    TEN_GODS: TEN_GODS, TEN_GOD_HANJA: TEN_GOD_HANJA, TEN_GOD_GROUP: TEN_GOD_GROUP,
    DISHI_ORDER: DISHI_ORDER, SCORE_BY_SS: SCORE_BY_SS, GROUP_ORDER: GROUP_ORDER,
    STEM_HE: STEM_HE, STEM_CLASH: STEM_CLASH, BRANCH_HE6: BRANCH_HE6, BRANCH_CLASH: BRANCH_CLASH, BRANCH_HARM: BRANCH_HARM,
    compute: compute, tenGod: tenGod, yearFortune: yearFortune, todayFortune: todayFortune,
    compat: compat, yearGanZhi: yearGanZhi, monthList2027: monthList2027, pairIn: pairIn,
    hiddenOf: hiddenOf, diShi: diShi,
    tenGodStats: tenGodStats, elemRank: elemRank, year2027Plan: year2027Plan, dayunPlan: dayunPlan
  };

  global.UnmyeongSaju = Saju;
})(typeof window !== 'undefined' ? window : this);
