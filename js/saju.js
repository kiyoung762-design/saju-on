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

    // 자시 기준: unified(일체설 · 야자시=다음 날) | split(정자시 · 00:00에 날짜 전환)
    var jasi = input.jasi === 'split' ? 'split' : 'unified';
    // KST 기준 일주·시주
    var ecKst = solar.getLunar().getEightChar();
    ecKst.setSect(jasi === 'split' ? 2 : 1);
    // 중국 표준시 기준(1시간 전)으로 년주·월주·대운 절입 경계를 보정
    var solarBj = global.Solar.fromJulianDay(solar.getJulianDay() - 1 / 24);
    var ecBj = solarBj.getLunar().getEightChar();
    ecBj.setSect(1);

    var yearGZ = ecBj.getYear(), monthGZ = ecBj.getMonth();
    var dayGZ = ecKst.getDay();
    var timeGZ = null;
    if (!hourUnknown) {
      if (jasi === 'split' && h === 23) {
        // 정자시: 23:00~23:59 시주의 천간은 같은 날 일간으로 산출
        timeGZ = GAN[((ganIdx(dayGZ.charAt(0)) % 5) * 2 + zhiIdx('子')) % 10] + '子';
      } else {
        timeGZ = ecKst.getTime();
      }
    }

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
      jasi: jasi,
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

  /* ============================================================
     v11 초정밀 — ① 신살(神殺) 정통 판정 · ② 60갑자 일주 키 · ③ 12달 · ④ 직업·돈 새는 구멍
     모두 원국(년·월·일·시 간지)과 십신·오행 분포에서 결정론적으로 산출한다.
     ============================================================ */
  var NOBLE_BRANCH = { '甲': ['丑', '未'], '戊': ['丑', '未'], '庚': ['丑', '未'], '乙': ['子', '申'], '己': ['子', '申'], '丙': ['亥', '酉'], '丁': ['亥', '酉'], '壬': ['卯', '巳'], '癸': ['卯', '巳'], '辛': ['寅', '午'] };
  var WENCHANG_BRANCH = { '甲': '巳', '乙': '午', '丙': '申', '戊': '申', '丁': '酉', '己': '酉', '庚': '亥', '辛': '子', '壬': '寅', '癸': '卯' };
  var YANGREN_BRANCH = { '甲': '卯', '乙': '寅', '丙': '午', '戊': '午', '丁': '巳', '己': '巳', '庚': '酉', '辛': '申', '壬': '子', '癸': '亥' };
  var BACKHO_BRANCH = { '甲': '辰', '乙': '未', '丙': '戌', '丁': '丑', '戊': '辰', '己': '未', '庚': '戌', '辛': '丑', '壬': '辰', '癸': '未' };
  var KUIGANG_PILLARS = { '庚辰': 1, '庚戌': 1, '壬辰': 1, '戊戌': 1 };
  var SAMHAP_GROUP = { '申': '수', '子': '수', '辰': '수', '寅': '화', '午': '화', '戌': '화', '巳': '금', '酉': '금', '丑': '금', '亥': '목', '卯': '목', '未': '목' };
  var DOHWA_BRANCH = { '수': '酉', '화': '卯', '금': '午', '목': '子' };
  var YEOKMA_BRANCH = { '수': '寅', '화': '申', '금': '亥', '목': '巳' };
  var HWAGAE_BRANCH = { '수': '辰', '화': '戌', '금': '丑', '목': '未' };
  var PILLAR_KEYS = ['year', 'month', 'day', 'hour'];
  // v14 정통 신살 2종 — 홍염살(일간 기준) · 귀문관살(일지 기준 짝지지)
  var HONGYEOM_BRANCH = { '甲': '午', '乙': '申', '丙': '寅', '丁': '未', '戊': '辰', '己': '辰', '庚': '戌', '辛': '酉', '壬': '子', '癸': '申' };
  var GWIMUN_PAIR = { '子': '酉', '丑': '午', '寅': '未', '卯': '申', '辰': '亥', '巳': '戌', '午': '丑', '未': '寅', '申': '卯', '酉': '子', '戌': '巳', '亥': '辰' };
  // v14 합충형파해 표
  var STEM_HE_ELEM = { '甲己': '토', '乙庚': '금', '丙辛': '수', '丁壬': '목', '戊癸': '화' };
  var BRANCH_HE6_ELEM = { '子丑': '토', '寅亥': '목', '卯戌': '화', '辰酉': '금', '巳申': '수', '午未': '토' };
  var BRANCH_SAMHAP_ELEM = { '申子辰': '수', '寅午戌': '화', '巳酉丑': '금', '亥卯未': '목' };
  var BRANCH_BREAK = ['子酉', '卯午', '辰丑', '未戌', '寅亥', '巳申'];
  var BRANCH_HYEONG_TRI = [['寅', '巳', '申'], ['丑', '戌', '未']];
  var BRANCH_HYEONG_PAIR = ['寅巳', '巳申', '申寅', '丑戌', '戌未', '未丑', '子卯'];
  var BRANCH_JAHYEONG = ['辰', '午', '酉', '亥'];

  function pillarsWithZhi(chart, target) {
    return PILLAR_KEYS.filter(function (k) { return chart.pillars[k] && chart.pillars[k].zhi === target; });
  }
  function samhapPillars(chart, map) {
    var hit = [];
    ['year', 'day'].forEach(function (base) {
      var b = chart.pillars[base] && chart.pillars[base].zhi;
      if (!b) return;
      var target = map[SAMHAP_GROUP[b]];
      if (!target) return;
      pillarsWithZhi(chart, target).forEach(function (k) { if (hit.indexOf(k) < 0) hit.push(k); });
    });
    return PILLAR_KEYS.filter(function (k) { return hit.indexOf(k) >= 0; });
  }
  function sinsalOf(chart) {
    var out = [];
    function push(id, hanja, pillars) {
      if (pillars && pillars.length) out.push({ id: id, hanja: hanja, pillars: pillars, count: pillars.length });
    }
    var day = chart.pillars.day;
    var noble = NOBLE_BRANCH[chart.dayGan] || [];
    push('천을귀인', '天乙貴人', PILLAR_KEYS.filter(function (k) { return chart.pillars[k] && noble.indexOf(chart.pillars[k].zhi) >= 0; }));
    push('도화살', '桃花殺', samhapPillars(chart, DOHWA_BRANCH));
    push('역마살', '驛馬殺', samhapPillars(chart, YEOKMA_BRANCH));
    push('화개살', '華蓋殺', samhapPillars(chart, HWAGAE_BRANCH));
    // 백호대살 — 일주(日柱) 간지가 甲辰·乙未·丙戌·丁丑·戊辰·己未·庚戌·辛丑·壬辰·癸未
    if (BACKHO_BRANCH[chart.dayGan] === chart.dayZhi) push('백호대살', '白虎大殺', ['day']);
    // 괴강살 — 일주가 庚辰·庚戌·壬辰·戊戌
    if (KUIGANG_PILLARS[chart.dayGan + chart.dayZhi]) push('괴강살', '魁罡殺', ['day']);
    var wc = WENCHANG_BRANCH[chart.dayGan];
    push('문창귀인', '文昌貴人', wc ? pillarsWithZhi(chart, wc) : []);
    var yr = YANGREN_BRANCH[chart.dayGan];
    push('양인살', '羊刃殺', yr ? pillarsWithZhi(chart, yr) : []);
    // v14 — 홍염살(紅艶殺): 일간 기준 짝지지 지지
    var hy = HONGYEOM_BRANCH[chart.dayGan];
    push('홍염살', '紅艶殺', hy ? pillarsWithZhi(chart, hy) : []);
    // v14 — 귀문관살(鬼門關殺): 일지의 귀문 짝이 다른 주(년·월·시)에 있을 때
    var gw = GWIMUN_PAIR[chart.pillars.day.zhi];
    push('귀문관살', '鬼門關殺', gw ? PILLAR_KEYS.filter(function (k) { return k !== 'day' && chart.pillars[k] && chart.pillars[k].zhi === gw; }) : []);
    return { list: out, none: out.length === 0 };
  }

  /* ============================================================
     v14 정통 명리 핵심 지표 (결정론 · 같은 사주 = 항상 같은 결과)
     ① 신강·신약: 득령(得令)·득지(得地)·득세(得勢) + 억부 가중 점수 → 극신강/신강/중화/신약/극신약
     ② 격국(格局): 월지 지장간 투간(透干)·본기 기준 십신 격국 + 성립/파격 힌트
     ③ 용신·희신·기신: 억부용신(기존 analysis와 100% 동일) + 조후(調候) 보조
     ④ 천간합·천간충·지지 삼합·반합·육합·육충·형(삼형·자형)·파·해
     ※ 시주 미입력이면 3주(6자) 기준으로만 계산하고 basis='3pillar'로 정직 표기.
     ============================================================ */
  function hapchungOf(chart) {
    var keys = PILLAR_KEYS.filter(function (k) { return !!chart.pillars[k]; });
    var items = [], seen = {};
    function add(type, code, pillars, elem, extra) {
      var id = type + '|' + code;
      if (seen[id]) return;
      seen[id] = 1;
      var it = { type: type, code: code, pillars: pillars.slice() };
      if (elem) it.elem = elem;
      if (extra) { Object.keys(extra).forEach(function (k) { it[k] = extra[k]; }); }
      items.push(it);
    }
    var i, j, k;
    // 천간 (일간 포함)
    for (i = 0; i < keys.length; i++) for (j = i + 1; j < keys.length; j++) {
      var ka = keys[i], kb = keys[j];
      var ga = chart.pillars[ka].gan, gb = chart.pillars[kb].gan;
      var he = pairIn(STEM_HE, ga, gb);
      if (he) add('천간합', he, [ka, kb], STEM_HE_ELEM[he]);
      else { var sc = pairIn(STEM_CLASH, ga, gb); if (sc) add('천간충', sc, [ka, kb]); }
    }
    // 삼형(寅巳申 · 丑戌未) 먼저 판정
    var triDone = {};
    BRANCH_HYEONG_TRI.forEach(function (t) {
      var hit = keys.filter(function (x) { return t.indexOf(chart.pillars[x].zhi) >= 0; });
      var zs = {}; hit.forEach(function (x) { zs[chart.pillars[x].zhi] = 1; });
      if (Object.keys(zs).length === 3) {
        add('삼형', t.join(''), hit);
        triDone[t.join('|')] = 1;
      }
    });
    function inTri(a, b) {
      return BRANCH_HYEONG_TRI.some(function (t) { return t.indexOf(a) >= 0 && t.indexOf(b) >= 0 && triDone[t.join('|')]; });
    }
    // 지지 쌍
    for (i = 0; i < keys.length; i++) for (j = i + 1; j < keys.length; j++) {
      var k1 = keys[i], k2 = keys[j];
      var z1 = chart.pillars[k1].zhi, z2 = chart.pillars[k2].zhi;
      if (z1 === z2) continue;
      var h6 = pairIn(BRANCH_HE6, z1, z2);
      if (h6) { add('육합', h6, [k1, k2], BRANCH_HE6_ELEM[h6]); continue; }
      var cl = pairIn(BRANCH_CLASH, z1, z2);
      if (cl) { add('육충', cl, [k1, k2]); continue; }
      var hy = pairIn(BRANCH_HYEONG_PAIR, z1, z2);
      if (hy) { if (!inTri(z1, z2)) add('형', hy, [k1, k2]); continue; }
      var pb = pairIn(BRANCH_BREAK, z1, z2);
      if (pb) { add('파', pb, [k1, k2]); continue; }
      var hm = pairIn(BRANCH_HARM, z1, z2);
      if (hm) { add('해', hm, [k1, k2]); }
    }
    // 삼합 · 반합
    BRANCH_TRIPLE.forEach(function (t) {
      var hit = keys.filter(function (x) { return t.indexOf(chart.pillars[x].zhi) >= 0; });
      var zs = [];
      hit.forEach(function (x) { if (zs.indexOf(chart.pillars[x].zhi) < 0) zs.push(chart.pillars[x].zhi); });
      if (zs.length === 3) add('삼합', t.join(''), hit, BRANCH_SAMHAP_ELEM[t.join('')]);
      else if (zs.length === 2) {
        var code = t.filter(function (x) { return zs.indexOf(x) >= 0; }).join('');
        add('반합', code, hit, BRANCH_SAMHAP_ELEM[t.join('')]);
      }
    });
    // 자형(自刑): 辰辰 · 午午 · 酉酉 · 亥亥
    BRANCH_JAHYEONG.forEach(function (z) {
      var hit = keys.filter(function (x) { return chart.pillars[x].zhi === z; });
      if (hit.length >= 2) add('자형', z + z, hit);
    });
    var counts = { he: 0, clash: 0, hyeong: 0, pa: 0, hae: 0 };
    items.forEach(function (it) {
      if (it.type === '천간합' || it.type === '삼합' || it.type === '반합' || it.type === '육합') counts.he++;
      else if (it.type === '천간충' || it.type === '육충') counts.clash++;
      else if (it.type === '형' || it.type === '삼형' || it.type === '자형') counts.hyeong++;
      else if (it.type === '파') counts.pa++;
      else if (it.type === '해') counts.hae++;
    });
    return { items: items, counts: counts, basis: keys.length === 4 ? '4pillar' : '3pillar' };
  }

  function myeongri(chart) {
    var a = chart.analysis;
    var dayElem = chart.dayElem;
    var peer = dayElem, parent = GEN_BY[dayElem], child = GEN[dayElem], wealth = CTRL[dayElem], officer = CTRL_BY[dayElem];
    var keys = PILLAR_KEYS.filter(function (k) { return !!chart.pillars[k]; });
    var st = tenGodStats(chart), gc = st.groups, gods = st.gods;

    /* ① 신강·신약 — 득령·득지·득세 + 가중 억부 점수 */
    var monthHidden = hiddenOf(chart.pillars.month.zhi);
    var monthMainGan = monthHidden[0] || chart.pillars.month.gan;
    var monthMainElem = GAN_ELEM[ganIdx(monthMainGan)];
    var dayHidden = hiddenOf(chart.pillars.day.zhi);
    var dayMainGan = dayHidden[0] || chart.pillars.day.gan;
    var dayMainElem = GAN_ELEM[ganIdx(dayMainGan)];
    function isSupport(e) { return e === peer || e === parent; }
    var deukryeong = isSupport(monthMainElem);
    var deukji = isSupport(dayMainElem);
    var supCount = chart.counts[peer] + chart.counts[parent];
    var deukse = supCount / chart.totalChars >= 0.5;
    var wSup = 0, wOpp = 0;
    keys.forEach(function (k) {
      var p = chart.pillars[k];
      if (k !== 'day') { if (isSupport(p.ganElem)) wSup += 1; else wOpp += 1; } // 일간은 '나' 자신이라 제외
      var w = k === 'month' ? 3 : (k === 'day' ? 1.5 : 1);
      if (isSupport(p.zhiElem)) wSup += w; else wOpp += w;
    });
    if (deukryeong) wSup += 1; // 득령(월지) 가산 — 월령을 얻은 뿌리는 한 자리 값어치를 더한다
    var wRatio = (wSup + wOpp) ? (wSup / (wSup + wOpp)) * 100 : 50;
    var cRatio = chart.totalChars ? (supCount / chart.totalChars) * 100 : 50;
    var sScore = Math.round(0.5 * cRatio + 0.5 * wRatio);
    var level;
    if (a.strength === 'strong') level = sScore >= 72 ? '극신강' : (sScore >= 57 ? '신강' : '중화');
    else level = sScore <= 28 ? '극신약' : (sScore <= 43 ? '신약' : '중화');
    var strength = {
      score: sScore, level: level, deukryeong: deukryeong, deukji: deukji, deukse: deukse,
      support: Math.round(supCount * 10) / 10, oppose: Math.round((chart.totalChars - supCount) * 10) / 10,
      weightedSupport: Math.round(wSup * 10) / 10, weightedOppose: Math.round(wOpp * 10) / 10
    };

    /* ② 격국 — 월지 지장간 투간 → 본기 */
    var stemsOther = ['year', 'month', 'hour'].filter(function (k) { return !!chart.pillars[k]; })
      .map(function (k) { return { k: k, gan: chart.pillars[k].gan }; });
    var geukShi = null, geukBasis = 'main', geukGan = null, geukPillar = null, geukHiddenIdx = 0;
    var orderH = [monthHidden[0], monthHidden[1], monthHidden[2]];
    for (var hi = 0; hi < 3 && !geukShi; hi++) {
      var hg = orderH[hi]; if (!hg) continue;
      for (var si = 0; si < stemsOther.length; si++) {
        if (stemsOther[si].gan === hg) {
          geukShi = tenGod(chart.dayGan, hg); geukBasis = 'tougan'; geukGan = hg; geukPillar = stemsOther[si].k; geukHiddenIdx = hi; break;
        }
      }
    }
    if (!geukShi) { geukGan = monthMainGan; geukHiddenIdx = 0; geukShi = tenGod(chart.dayGan, monthMainGan); }
    var GEUK_MAP = { '정관': '정관격', '편관': '편관격', '정재': '정재격', '편재': '편재격', '식신': '식신격', '상관': '상관격', '정인': '정인격', '편인': '편인격', '비견': '건록격', '겁재': '양인격' };
    var geukKey = GEUK_MAP[geukShi] || '건록격';
    var geukStatus = 'ok', geukWarn = null;
    if (geukKey === '정관격') {
      if (gods['상관'] > 0) { geukStatus = 'warn'; geukWarn = '관격-상관'; }
      else if (gc['재성'] === 0) { geukStatus = 'warn'; geukWarn = '관격-무재'; }
    } else if (geukKey === '편관격') {
      if (gods['식신'] > 0) geukWarn = '관격-식신제살';
      else if (gc['재성'] === 0) { geukStatus = 'warn'; geukWarn = '관격-무재'; }
    } else if (geukKey === '정재격' || geukKey === '편재격') {
      if (gc['비겁'] >= 2 || gods['겁재'] > 0) { geukStatus = 'warn'; geukWarn = '재격-비겁'; }
    } else if (geukKey === '정인격' || geukKey === '편인격') {
      if (gc['재성'] >= 2) { geukStatus = 'warn'; geukWarn = '인격-재성'; }
    } else if (geukKey === '식신격' || geukKey === '상관격') {
      if (gods['편인'] > 0) { geukStatus = 'warn'; geukWarn = '식상-편인'; }
    } else if (geukKey === '건록격' || geukKey === '양인격') {
      if (gc['관성'] >= 1) geukWarn = '양인-가관';
      else { geukStatus = 'warn'; geukWarn = '양인-무관'; }
    }
    var geuk = {
      key: geukKey, shiShen: geukShi, basis: geukBasis, zhi: chart.pillars.month.zhi,
      gan: geukGan, pillar: geukPillar, hiddenIdx: geukHiddenIdx, hiddenCount: monthHidden.length,
      status: geukStatus, warnCode: geukWarn, hanja: (GEUK_HANJA[geukKey] || '')
    };

    /* ③ 용신·희신·기신 — 억부용신(기존 analysis와 동일) + 조후 보조 */
    var seasonOf = { '亥': 'winter', '子': 'winter', '丑': 'winter', '巳': 'summer', '午': 'summer', '未': 'summer' };
    var season = seasonOf[chart.pillars.month.zhi] || null;
    var johu = season === 'winter' ? '화' : (season === 'summer' ? '수' : null);
    var yong = {
      yongsin: a.yongsin, huisin: a.huisin, gisin: a.gisin, reasonCode: a.reason,
      season: season, johu: johu, johuMatches: !!johu && johu === a.yongsin,
      peer: peer, parent: parent, child: child, wealth: wealth, officer: officer
    };

    /* ④ 합충형파해 */
    var hc = hapchungOf(chart);

    return {
      basis: keys.length === 4 ? '4pillar' : '3pillar', hasHour: keys.length === 4,
      strength: strength, geuk: geuk, yong: yong, hapchung: hc,
      groups: gc, gods: gods, topGroups: st.topGroups, topGods: st.topGods,
      yongsin: a.yongsin, huisin: a.huisin, gisin: a.gisin
    };
  }
  var GEUK_HANJA = { '정관격': '正官格', '편관격': '偏官格', '정재격': '正財格', '편재격': '偏財格', '식신격': '食神格', '상관격': '傷官格', '정인격': '正印格', '편인격': '偏印格', '건록격': '建祿格', '양인격': '羊刃格' };

  function months2027(chart) {
    return monthList2027(2027).map(function (mo) { return monthScore2027(chart, mo); });
  }

  /* ---------- 직업·사업 아이템 & 돈 새는 구멍 (십신·오행·신살 분포 기반 결정론) ---------- */
  var ELEM_KEYS = { '목': 1, '화': 2, '토': 3, '금': 4, '수': 5 };
  var JOB_DEFS = [
    { id: 'sales', g: { 재성: 2.4, 식상: 1.6, 비겁: 0.4 }, e: { 화: 0.6, 금: 0.5 }, s: { 도화살: 4, 역마살: 3, 편재: 0 }, sw: { strong: 1 } },
    { id: 'field', g: { 관성: 1.8, 비겁: 1.2, 식상: 0.8 }, e: { 토: 1.4, 금: 1.0 }, s: { 양인살: 5, 역마살: 3, 괴강살: 4, 백호대살: 2 }, sw: { strong: 2, weak: 1 } },
    { id: 'engineering', g: { 인성: 2.2, 관성: 1.2, 식상: 0.6 }, e: { 목: 0.8, 화: 0.8, 금: 0.6 }, s: { 문창귀인: 5, 화개살: 2 }, sw: { weak: 2 } },
    { id: 'it', g: { 식상: 2.2, 인성: 1.4, 관성: 0.5 }, e: { 화: 1.0, 수: 0.6 }, s: { 문창귀인: 5, 도화살: 1 }, sw: { strong: 2 } },
    { id: 'creative', g: { 식상: 2.6, 인성: 0.8, 재성: 0.6 }, e: { 화: 1.0, 목: 0.6 }, s: { 도화살: 4, 화개살: 4, 문창귀인: 2 }, sw: { strong: 1 } },
    { id: 'media', g: { 식상: 2.4, 재성: 1.0, 비겁: 0.5 }, e: { 화: 1.2 }, s: { 도화살: 6, 양인살: 1 }, sw: { strong: 1 } },
    { id: 'education', g: { 인성: 2.4, 식상: 1.4, 관성: 0.6 }, e: { 목: 0.6, 토: 0.4 }, s: { 문창귀인: 5, 화개살: 2, 천을귀인: 2 }, sw: { weak: 1 } },
    { id: 'medical', g: { 인성: 2.0, 관성: 1.2, 식상: 0.8 }, e: { 수: 0.6, 토: 0.6 }, s: { 천을귀인: 4, 화개살: 2 }, sw: {} },
    { id: 'finance', g: { 재성: 2.4, 관성: 1.3, 인성: 0.8 }, e: { 금: 1.4, 수: 0.6 }, s: { 문창귀인: 2 }, sw: { strong: 1 } },
    { id: 'trade', g: { 재성: 1.8, 식상: 1.0, 관성: 0.6 }, e: { 수: 1.4, 금: 0.8 }, s: { 역마살: 6 }, sw: {} },
    { id: 'public', g: { 관성: 2.6, 인성: 1.2, 비겁: 0.4 }, e: { 토: 0.8, 금: 0.8 }, s: { 괴강살: 2, 천을귀인: 2 }, sw: { weak: 1 } },
    { id: 'service', g: { 식상: 2.0, 재성: 1.2, 비겁: 0.6 }, e: { 화: 1.2, 토: 0.6 }, s: { 도화살: 5 }, sw: {} },
    { id: 'craft', g: { 식상: 2.2, 인성: 1.0, 비겁: 0.6 }, e: { 금: 1.2, 목: 0.8, 토: 0.6 }, s: { 화개살: 5, 문창귀인: 2 }, sw: {} },
    { id: 'logistics', g: { 비겁: 1.2, 재성: 1.2, 관성: 0.8 }, e: { 수: 1.6, 금: 0.6 }, s: { 역마살: 6 }, sw: {} },
    { id: 'realty', g: { 재성: 1.8, 관성: 1.2, 인성: 0.8 }, e: { 토: 2.0 }, s: { 역마살: 2, 양인살: 2 }, sw: {} },
    { id: 'consulting', g: { 인성: 1.6, 관성: 1.4, 식상: 1.4 }, e: { 금: 0.6, 수: 0.6 }, s: { 문창귀인: 3, 천을귀인: 3 }, sw: {} },
    { id: 'art', g: { 식상: 2.4, 인성: 0.8, 재성: 0.4 }, e: { 화: 0.8, 목: 0.8 }, s: { 화개살: 6, 도화살: 4 }, sw: {} },
    { id: 'startup', g: { 비겁: 2.0, 식상: 1.4, 재성: 1.2 }, e: { 화: 0.6, 목: 0.4 }, s: { 양인살: 3, 괴강살: 2 }, sw: { strong: 2 } }
  ];
  var BIZ_DEFS = [
    { id: 'onlineStore', g: { 재성: 2.0, 식상: 1.6, 비겁: 0.5 }, e: { 화: 0.8, 금: 0.6 }, s: { 도화살: 3, 역마살: 2 }, sw: { strong: 1 } },
    { id: 'contentCh', g: { 식상: 2.6, 인성: 0.8, 재성: 0.8 }, e: { 화: 1.0 }, s: { 도화살: 4, 화개살: 2, 문창귀인: 2 }, sw: { strong: 1 } },
    { id: 'appSaaS', g: { 식상: 2.4, 인성: 1.4, 관성: 0.4 }, e: { 화: 1.0, 수: 0.6 }, s: { 문창귀인: 4, 화개살: 2 }, sw: {} },
    { id: 'consulting', g: { 인성: 2.0, 관성: 1.4, 식상: 1.2 }, e: { 금: 0.8, 수: 0.6 }, s: { 문창귀인: 3, 천을귀인: 4 }, sw: {} },
    { id: 'resale', g: { 재성: 2.0, 비겁: 0.6, 식상: 1.0 }, e: { 금: 1.0, 토: 0.6 }, s: { 역마살: 2 }, sw: {} },
    { id: 'importTrade', g: { 재성: 2.0, 관성: 1.0, 식상: 1.0 }, e: { 수: 1.2, 금: 0.8 }, s: { 역마살: 4 }, sw: {} },
    { id: 'academy', g: { 인성: 2.4, 식상: 1.6, 관성: 0.6 }, e: { 목: 0.8 }, s: { 문창귀인: 4 }, sw: { weak: 1 } },
    { id: 'food', g: { 식상: 2.2, 재성: 1.4, 비겁: 0.8 }, e: { 화: 1.2, 토: 0.8 }, s: { 도화살: 3 }, sw: {} },
    { id: 'craftStudio', g: { 식상: 2.2, 인성: 1.2, 비겁: 0.6 }, e: { 금: 1.2, 목: 1.0 }, s: { 화개살: 6 }, sw: {} },
    { id: 'agency', g: { 재성: 1.8, 식상: 1.4, 관성: 0.8 }, e: { 화: 0.6 }, s: { 도화살: 4, 역마살: 2 }, sw: {} },
    { id: 'rentSpace', g: { 재성: 1.8, 인성: 1.0, 관성: 1.0 }, e: { 토: 1.8 }, s: {}, sw: { strong: 1 } },
    { id: 'healthFit', g: { 식상: 1.4, 비겁: 1.4, 관성: 0.8 }, e: { 목: 1.0, 화: 0.6 }, s: { 양인살: 4 }, sw: {} },
    { id: 'petBiz', g: { 식상: 1.8, 인성: 1.0, 재성: 0.8 }, e: { 목: 0.8, 토: 0.6 }, s: { 천을귀인: 2, 도화살: 2 }, sw: {} },
    { id: 'farmBiz', g: { 식상: 1.4, 인성: 1.0, 재성: 1.0 }, e: { 목: 1.6, 토: 1.4 }, s: { 화개살: 2 }, sw: {} },
    { id: 'localBiz', g: { 비겁: 1.4, 식상: 1.2, 관성: 1.0 }, e: { 토: 1.0, 금: 0.8 }, s: { 역마살: 2, 양인살: 2 }, sw: {} },
    { id: 'digitalAsset', g: { 식상: 2.0, 인성: 1.6, 재성: 0.8 }, e: { 화: 0.6, 수: 0.6 }, s: { 문창귀인: 4 }, sw: {} }
  ];
  var AVOID_DEFS = [
    { id: 'leverage', when: function (c, gc, st, sab, er) { return gc['비겁'] * 1.6 + (c.analysis.strength === 'strong' ? 3 : 0) + sab['양인살'] * 2; } },
    { id: 'guarantee', when: function (c, gc, st, sab) { return st.gods['겁재'] * 2.4 + gc['비겁'] * 0.9 + sab['도화살'] * 0.6; } },
    { id: 'partnership', when: function (c, gc, st, sab) { return gc['비겁'] * 1.7 + st.gods['비견'] * 0.8 + Math.max(0, 2 - gc['관성']) * 1.5 + sab['도화살'] * 0.8; } },
    { id: 'cryptoTrade', when: function (c, gc, st) { return st.gods['편재'] * 1.8 + st.gods['겁재'] * 1.2 + Math.max(0, gc['재성'] - 2) * 1.0 + (c.analysis.strength === 'weak' ? 1.5 : 0); } },
    { id: 'heavyFranchise', when: function (c, gc) { return Math.max(0, 2 - gc['관성']) * 2.2 + Math.max(0, 3 - gc['인성']) * 0.8 + Math.max(0, 4 - gc['비겁']) * 0.4; } },
    { id: 'privateLending', when: function (c, gc, st, sab) { return st.gods['정인'] * 1.6 + st.gods['편인'] * 1.2 + gc['인성'] * 0.8 + sab['천을귀인'] * 0.8; } },
    { id: 'impulseStartup', when: function (c, gc, st, sab) { return st.gods['상관'] * 2.0 + gc['식상'] * 0.8 + sab['도화살'] * 1.0 + sab['역마살'] * 0.5; } },
    { id: 'familyBiz', when: function (c, gc, st) { return gc['인성'] * 1.2 + gc['비겁'] * 1.0 + st.gods['정인'] * 1.0 + st.gods['비견'] * 0.8; } }
  ];
  var LEAK_DEFS = [
    { id: 'impulse', when: function (c, gc, st, sab) { return st.gods['상관'] * 1.6 + st.gods['편재'] * 1.8 + sab['도화살'] * 1.0 + (c.analysis.strength === 'strong' ? 1 : 0); } },
    { id: 'people', when: function (c, gc, st, sab) { return gc['비겁'] * 1.6 + st.gods['겁재'] * 1.2 + sab['도화살'] * 1.2 + sab['천을귀인'] * 0.4; } },
    { id: 'guarantee', when: function (c, gc, st) { return st.gods['겁재'] * 2.2 + gc['비겁'] * 1.0 + st.gods['편관'] * 0.8; } },
    { id: 'overexpand', when: function (c, gc, st, sab) { return st.gods['편재'] * 1.8 + gc['식상'] * 0.5 + gc['재성'] * 0.8 + sab['역마살'] * 0.8 + (c.analysis.strength === 'strong' ? 1.2 : 0); } },
    { id: 'emotion', when: function (c, gc, st, sab) { return st.gods['상관'] * 1.4 + st.gods['편관'] * 1.4 + st.gods['편인'] * 1.4 + sab['양인살'] * 1.2; } },
    { id: 'face', when: function (c, gc, st, sab) { return st.gods['상관'] * 1.4 + sab['도화살'] * 2.0 + st.gods['정관'] * 0.4 + gc['식상'] * 0.4; } },
    { id: 'family', when: function (c, gc, st) { return gc['인성'] * 1.3 + gc['비겁'] * 1.2 + st.gods['정인'] * 1.0 + st.gods['비견'] * 0.8; } },
    { id: 'gamble', when: function (c, gc, st, sab) { return st.gods['편재'] * 1.6 + st.gods['겁재'] * 1.6 + st.gods['편관'] * 0.8 + (c.analysis.strength === 'strong' ? 1 : 0); } },
    { id: 'subscription', when: function (c, gc, st, sab) { return st.gods['정인'] * 1.0 + st.gods['식신'] * 1.0 + gc['인성'] * 0.8 + gc['식상'] * 0.6 + (sab['화개살'] > 0 ? 1 : 0); } },
    { id: 'sunkCost', when: function (c, gc, st) { return st.gods['편인'] * 1.6 + st.gods['정인'] * 1.0 + gc['인성'] * 0.8 + gc['비겁'] * 0.4; } }
  ];
  function scoreJob(def, chart, gc, sab) {
    var sc = 50;
    Object.keys(def.g || {}).forEach(function (g) { sc += def.g[g] * gc[g]; });
    Object.keys(def.e || {}).forEach(function (e) { sc += def.e[e] * (chart.counts[e] - 1.5); });
    Object.keys(def.s || {}).forEach(function (k) { sc += (sab[k] || 0) * def.s[k]; });
    if (chart.analysis.strength === 'strong') sc += (def.sw && def.sw.strong) || 0;
    else sc += (def.sw && def.sw.weak) || 0;
    return sc;
  }
  function rankDefs(defs, chart, gc, sab) {
    return defs.map(function (d, i) { return { id: d.id, score: Math.round(scoreJob(d, chart, gc, sab) * 10) / 10, i: i }; })
      .sort(function (a, b) { return b.score - a.score || a.i - b.i; });
  }
  function careerLeak(chart) {
    var st = tenGodStats(chart), gc = st.groups, ss = sinsalOf(chart);
    var sab = { '천을귀인': 0, '도화살': 0, '역마살': 0, '화개살': 0, '백호대살': 0, '괴강살': 0, '문창귀인': 0, '양인살': 0 };
    ss.list.forEach(function (s) { sab[s.id] = s.count; });
    var jobs = rankDefs(JOB_DEFS, chart, gc, sab).slice(0, 4);
    var biz = rankDefs(BIZ_DEFS, chart, gc, sab).slice(0, 3);
    var avoid = AVOID_DEFS.map(function (d, i) { return { id: d.id, score: d.when(chart, gc, st, sab), i: i }; })
      .sort(function (a, b) { return b.score - a.score || a.i - b.i; }).slice(0, 2);
    var leaks = LEAK_DEFS.map(function (d, i) { return { id: d.id, score: d.when(chart, gc, st, sab), i: i }; })
      .sort(function (a, b) { return b.score - a.score || a.i - b.i; }).slice(0, 3);
    return { jobs: jobs, biz: biz, avoid: avoid, leaks: leaks, groups: gc, gods: st.gods };
  }

  var Saju = {
    GAN: GAN, ZHI: ZHI, GAN_KO: GAN_KO, ZHI_KO: ZHI_KO, GAN_ELEM: GAN_ELEM, ZHI_ELEM: ZHI_ELEM, 
    sinsalOf: sinsalOf, months2027: months2027, careerLeak: careerLeak,
    ELEMS: ELEMS, ELEM_HANJA: ELEM_HANJA, GEN: GEN, GEN_BY: GEN_BY, CTRL: CTRL, CTRL_BY: CTRL_BY,
    TEN_GODS: TEN_GODS, TEN_GOD_HANJA: TEN_GOD_HANJA, TEN_GOD_GROUP: TEN_GOD_GROUP,
    DISHI_ORDER: DISHI_ORDER, SCORE_BY_SS: SCORE_BY_SS, GROUP_ORDER: GROUP_ORDER,
    STEM_HE: STEM_HE, STEM_CLASH: STEM_CLASH, BRANCH_HE6: BRANCH_HE6, BRANCH_CLASH: BRANCH_CLASH, BRANCH_HARM: BRANCH_HARM,
    myeongri: myeongri, hapchungOf: hapchungOf, GEUK_HANJA: GEUK_HANJA,
    compute: compute, tenGod: tenGod, yearFortune: yearFortune, todayFortune: todayFortune,
    compat: compat, yearGanZhi: yearGanZhi, monthList2027: monthList2027, pairIn: pairIn,
    hiddenOf: hiddenOf, diShi: diShi,
    tenGodStats: tenGodStats, elemRank: elemRank, year2027Plan: year2027Plan, dayunPlan: dayunPlan
  };

  global.UnmyeongSaju = Saju;
})(typeof window !== 'undefined' ? window : this);
