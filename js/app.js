/* ============================================================
   운명(運命) — 앱 로직
   ============================================================ */
(function () {
  'use strict';
  var S = window.UnmyeongSaju;
  var V15 = window.UnmyeongV15;
  var DATA = window.UNMYEONG_DATA;
  var LANGS = ['ko', 'en', 'ja', 'hi'];
  var LS_LANG = 'unmyeong_lang_v1';
  var LS_SAVED = 'unmyeong_saved_v1';
  var LS_LANGMODE = 'unmyeong_langmode_v1';
  var LS_GEO = 'unmyeong_geo_v1';
  var LS_GEO_SRC = 'unmyeong_geo_src_v1';
  /* v20.4 — 「운명」 공식 구글 플레이 스토어 링크 (공유 텍스트 · 감정서 푸터 공통) */
  var PLAY_URL = 'https://play.google.com/store/apps/details?id=com.daonsoft.unmyeong';
  var PLAY_PHRASE = {
    ko: 'Google Play에서 「운명」 보기',
    en: 'Get UNMYEONG on Google Play',
    ja: 'Google Playで「運命」を見る',
    hi: 'Google Play पर नियति देखें'
  };

  /* v20.5 — 친구 초대 공유 메시지에 들어가는 62초 홍보 영상(아는 언니 숏츠) 링크 자리 (언어별 1줄).
     현재는 Play 승인 직후 공개 전환 예정인 «비공개» 숏츠 4개국 URL — 공개되면 그대로 노출된다. */
  var PROMO_VIDEO_URL = {
    ko: 'https://youtube.com/shorts/EmpOg-nyO5k',
    en: 'https://youtube.com/shorts/1nXAXTTQ6PA',
    ja: 'https://youtube.com/shorts/YQ1tzXoeewk',
    hi: 'https://youtube.com/shorts/o0xkHV4j8BQ'
  };

  /* ============================================================
     앱 설정 — 3개 앱(세모판·서식왕·운명) 통일 원칙
     PROMO_FREE_OPEN : «전체 무료 오픈» 스위치
       · true  → 모든 기능을 무료로 개방한다
       · false → (현재 상태 · v20.4) 무료는 «한지 두루마리 기본 풀이»(내 일간·오행·사주 원국 기본 +
                 두루마리 텍스트·성우 재생)만 열고, 나머지 심화·상세 섹션은 전부 블라인드 잠금
                 (건당 ₩3,900 · unmyeong_reading_once). 웹·Android 앱 모두 동일.
     ============================================================ */
  var CONFIG = window.UNMYEONG_CONFIG = window.UNMYEONG_CONFIG || {
    PROMO_FREE_OPEN: false,
    PROMO_VIDEO_URL: PROMO_VIDEO_URL
  };
  if (!CONFIG.PROMO_VIDEO_URL) CONFIG.PROMO_VIDEO_URL = PROMO_VIDEO_URL;

  var state = { lang: 'ko', chart: null, tab: 'chart', compat: null, view: 'input', roastMode: 'roast' };
  var geo = { region: 'global', src: 'lang', mode: 'auto', locating: false, lastErr: null, savedRegion: null, savedSrc: null };

  function D() { return DATA[state.lang]; }
  function det() { return (window.UNMYEONG_DETAIL && window.UNMYEONG_DETAIL[state.lang]) || {}; }
  function ultra() { return (window.UNMYEONG_ULTRA && window.UNMYEONG_ULTRA[state.lang]) || {}; }
  function ui() { return D().ui; }
  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] !== undefined ? o[k] : m; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function elemName(e) { return D().elems[e].name; }
  function tenGodName(ss) { return D().tenGodNames[ss] || ss; }
  function dishiName(d) { return D().dishiNames[d] || d; }

  /* 천간·지지의 언어별 독음 — 한글 독음은 ko에서만, EN 로마자 · JA 히라가나 · HI 데바나가리 */
  var READ = {
    ko: {
      gan: ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'],
      zhi: ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해']
    },
    en: {
      gan: ['Gap', 'Eul', 'Byeong', 'Jeong', 'Mu', 'Gi', 'Gyeong', 'Sin', 'Im', 'Gye'],
      zhi: ['Ja', 'Chuk', 'In', 'Myo', 'Jin', 'Sa', 'O', 'Mi', 'Sin', 'Yu', 'Sul', 'Hae']
    },
    ja: {
      gan: ['きのえ', 'きのと', 'ひのえ', 'ひのと', 'つちのえ', 'つちのと', 'かのえ', 'かのと', 'みずのえ', 'みずのと'],
      zhi: ['ね', 'うし', 'とら', 'う', 'たつ', 'み', 'うま', 'ひつじ', 'さる', 'とり', 'いぬ', 'い']
    },
    hi: {
      gan: ['गप', 'उल', 'ब्योंग', 'जोंग', 'मु', 'गि', 'ग्योंग', 'सिन', 'इम', 'ग्ये'],
      zhi: ['जा', 'चुक', 'इन', 'म्यो', 'जिन', 'सा', 'ओ', 'मि', 'सिन', 'यु', 'सुल', 'हे']
    }
  };
  function ganRead(g) { var r = READ[state.lang] || READ.ko; var i = S.GAN.indexOf(g); return i >= 0 ? r.gan[i] : (g || ''); }
  function zhiRead(z) { var r = READ[state.lang] || READ.ko; var i = S.ZHI.indexOf(z); return i >= 0 ? r.zhi[i] : (z || ''); }

  function syncSoundUi() {
    var btn = $('#soundToggle'); if (!btn) return;
    var muted = !!(window.UnmyeongSound && window.UnmyeongSound.isMuted());
    btn.setAttribute('aria-pressed', muted ? 'false' : 'true');
    btn.textContent = muted ? '🔇' : '🔊';
    var label = muted ? ui().soundOff : ui().soundOn;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  }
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

  /* ======================= GPS 국가 자동 전환 =======================
     · 외부 API 요청 0: 좌표 → 국가 판별은 기기 안의 오프라인 경계 박스로만 한다.
     · 1단계(즉시): 타임존(서울·도쿄·콜카타) → 언어, 그 외 navigator.languages → en
     · 2단계(GPS): 현재 좌표 → 국가(한국·일본·인도·미국·글로벌) → 언어·테마 자동 전환
     · 사용자가 언어 버튼을 직접 누르면 수동(langMode=manual)으로 기억해 GPS가 덮어쓰지 않는다.
     · 📍 배지를 누르면 수동을 풀고 다시 GPS 자동 모드로 맞춘다. */
  var GEO_REGIONS = ['ko', 'ja', 'hi', 'us', 'global'];
  var GEO_LANG = { ko: 'ko', ja: 'ja', hi: 'hi', us: 'en', global: 'en' };
  var GEO_TXT = {
    ko: {
      countries: { ko: '한국', ja: '일본', hi: '인도', us: '미국', global: '글로벌' },
      prefix: '📍 현위치 ', locating: '📍 위치 확인 중…',
      tipAuto: 'GPS 현위치 기준 · {c} — 누르면 다시 감지',
      tipTz: '시간대 기준 · {c} — 누르면 GPS로 정밀 감지',
      tipLang: '언어 설정 기준 · {c} — 누르면 GPS로 정밀 감지',
      tipManual: '수동 선택: {m} · 감지된 현위치: {c} — 누르면 현위치 기준 자동으로',
      tipLocating: '현위치를 확인하는 중…',
      tipNoPerm: '위치 권한 없음 · 시간대 기준 {c} — 눌러 다시 시도',
      tipFail: '위치 확인 실패 · 시간대 기준 {c} — 눌러 다시 시도',
      tipUnsupported: '이 기기는 위치 감지를 지원하지 않음 · 시간대 기준 {c}'
    },
    en: {
      countries: { ko: 'Korea', ja: 'Japan', hi: 'India', us: 'US', global: 'Global' },
      prefix: '📍 Location ', locating: '📍 Locating…',
      tipAuto: 'GPS location · {c} — tap to detect again',
      tipTz: 'Time zone · {c} — tap to refine with GPS',
      tipLang: 'Language setting · {c} — tap to refine with GPS',
      tipManual: 'Manual: {m} · Detected location: {c} — tap to follow location again',
      tipLocating: 'Checking your location…',
      tipNoPerm: 'Location permission off · time zone · {c} — tap to retry',
      tipFail: 'Location check failed · time zone · {c} — tap to retry',
      tipUnsupported: 'Location is not supported on this device · time zone · {c}'
    },
    ja: {
      countries: { ko: '韓国', ja: '日本', hi: 'インド', us: 'アメリカ', global: 'グローバル' },
      prefix: '📍 現在地 ', locating: '📍 位置を確認中…',
      tipAuto: 'GPS 現在地 · {c} — タップで再検出',
      tipTz: 'タイムゾーン基準 · {c} — タップで GPS 検出',
      tipLang: '言語設定基準 · {c} — タップで GPS 検出',
      tipManual: '手動選択: {m} · 検出した現在地: {c} — タップで位置基準の自動に戻す',
      tipLocating: '現在地を確認中…',
      tipNoPerm: '位置情報の権限なし · タイムゾーン基準 · {c} — タップで再試行',
      tipFail: '位置確認に失敗 · タイムゾーン基準 · {c} — タップで再試行',
      tipUnsupported: 'この端末は位置情報に対応していません · タイムゾーン基準 · {c}'
    },
    hi: {
      countries: { ko: 'कोरिया', ja: 'जापान', hi: 'भारत', us: 'अमेरिका', global: 'वैश्विक' },
      prefix: '📍 स्थान ', locating: '📍 स्थान पता कर रहे हैं…',
      tipAuto: 'GPS स्थान · {c} — दोबारा पहचानने के लिए टैप करें',
      tipTz: 'समय क्षेत्र आधारित · {c} — GPS से सटीक करने के लिए टैप करें',
      tipLang: 'भाषा सेटिंग आधारित · {c} — GPS से सटीक करने के लिए टैप करें',
      tipManual: 'मैनुअल: {m} · पहचाना गया स्थान: {c} — स्थान के अनुसार ऑटो के लिए टैप करें',
      tipLocating: 'स्थान जाँच रहे हैं…',
      tipNoPerm: 'स्थान अनुमति नहीं · समय क्षेत्र · {c} — दोबारा कोशिश के लिए टैप करें',
      tipFail: 'स्थान जाँच विफल · समय क्षेत्र · {c} — दोबारा कोशिश के लिए टैप करें',
      tipUnsupported: 'यह डिवाइस स्थान का समर्थन नहीं करता · समय क्षेत्र · {c}'
    }
  };
  function geoText() { return GEO_TXT[state.lang] || GEO_TXT.en; }
  function geoFill(s, c, m) { return String(s).replace(/\{c\}/g, c).replace(/\{m\}/g, m); }

  /* 오프라인 국가 경계 판별 — 좌표만으로, 서버 요청 없음 */
  function geoRegionFromCoords(lat, lon) {
    if (typeof lat !== 'number' || typeof lon !== 'number' || !isFinite(lat) || !isFinite(lon)) return null;
    /* 한국 박스 안에 들어오는 대마도·이키섬(일본 서남단)은 일본으로 우선 처리 */
    if (lat >= 33.0 && lat <= 34.8 && lon >= 128.6 && lon <= 130.0) return 'ja';
    if (lat >= 33.0 && lat <= 38.9 && lon >= 124.5 && lon <= 132.0) return 'ko';
    if (lat >= 24.0 && lat <= 45.7 && lon >= 122.9 && lon <= 146.0) return 'ja';
    if (lat >= 6.5 && lat <= 37.2 && lon >= 68.0 && lon <= 97.5) return 'hi';
    if (lat >= 24.0 && lat <= 50.0 && lon >= -125.0 && lon <= -66.0) return 'us';
    return 'global';
  }
  function geoLangOf(region) { return GEO_LANG[region] || 'en'; }

  /* 1단계: 타임존으로 즉시 추정 (첫 렌더 전에 적용해 깜빡임 없음) */
  function geoFromTimezone() {
    var tz = '';
    try { tz = String(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (e) {}
    if (tz === 'Asia/Seoul') return { lang: 'ko', region: 'ko', src: 'tz' };
    if (tz === 'Asia/Tokyo') return { lang: 'ja', region: 'ja', src: 'tz' };
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return { lang: 'hi', region: 'hi', src: 'tz' };
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    var lang = 'en';
    for (var i = 0; i < list.length; i++) {
      var l = String(list[i] || '').toLowerCase();
      if (l.indexOf('ko') === 0) { lang = 'ko'; break; }
      if (l.indexOf('ja') === 0) { lang = 'ja'; break; }
      if (l.indexOf('hi') === 0) { lang = 'hi'; break; }
      if (l.indexOf('en') === 0) { lang = 'en'; break; }
    }
    return { lang: lang, region: 'global', src: 'lang' };
  }

  function geoLoad() {
    try {
      geo.mode = localStorage.getItem(LS_LANGMODE) === 'manual' ? 'manual' : 'auto';
      var r = localStorage.getItem(LS_GEO);
      var s = localStorage.getItem(LS_GEO_SRC);
      geo.savedRegion = GEO_REGIONS.indexOf(r) >= 0 ? r : null;
      geo.savedSrc = (s === 'gps' || s === 'tz' || s === 'lang') ? s : null;
    } catch (e) {}
  }
  function geoSave() {
    try {
      if (geo.mode === 'manual') localStorage.setItem(LS_LANGMODE, 'manual');
      else localStorage.removeItem(LS_LANGMODE);
      if (GEO_REGIONS.indexOf(geo.region) >= 0) localStorage.setItem(LS_GEO, geo.region);
      localStorage.setItem(LS_GEO_SRC, geo.src);
    } catch (e) {}
  }

  function renderGeoUi() {
    var t = geoText();
    var cname = t.countries[geo.region] || t.countries.global;
    var label = geo.locating ? t.locating : (t.prefix + cname);
    var key = geo.mode === 'manual' ? 'tipManual'
      : geo.locating ? 'tipLocating'
      : geo.lastErr === 'denied' ? 'tipNoPerm'
      : geo.lastErr === 'unsupported' ? 'tipUnsupported'
      : geo.lastErr === 'fail' ? 'tipFail'
      : geo.src === 'gps' ? 'tipAuto' : geo.src === 'tz' ? 'tipTz' : 'tipLang';
    var tip = geoFill(t[key], cname, String(state.lang).toUpperCase());
    $$('.geo-pill').forEach(function (b) {
      b.textContent = label;
      b.title = tip;
      b.setAttribute('aria-label', tip);
      b.setAttribute('data-geo-region', geo.region);
      b.setAttribute('data-geo-mode', geo.mode);
      b.setAttribute('data-geo-src', geo.src);
      b.classList.toggle('is-manual', geo.mode === 'manual');
      b.classList.toggle('is-locating', !!geo.locating);
    });
  }

  function geoApplyLang(lang) {
    if (geo.mode === 'manual') return;
    if (LANGS.indexOf(lang) < 0) lang = 'ko';
    if (state.lang !== lang) applyLang(lang, { silent: true });
  }

  /* 2단계: GPS 현재 좌표 → 국가 확정. 거부·실패·타임아웃이면 1단계 결과를 조용히 유지 */
  function geoLocate() {
    if (!navigator.geolocation) { geo.locating = false; geo.lastErr = 'unsupported'; renderGeoUi(); return; }
    geo.locating = true; geo.lastErr = null; renderGeoUi();
    var done = false;
    function finish(region, errKind) {
      if (done) return; done = true;
      geo.locating = false;
      if (region) {
        geo.lastErr = null;
        geo.region = region; geo.src = 'gps';
        geoSave();
        geoApplyLang(geoLangOf(region));
      } else {
        geo.lastErr = errKind || 'fail';
        if (geo.mode !== 'manual') {
          var s1 = geoFromTimezone();
          geo.region = s1.region; geo.src = s1.src;
          geoSave();
          geoApplyLang(s1.lang);
        }
      }
      renderGeoUi();
    }
    try {
      navigator.geolocation.getCurrentPosition(function (pos) {
        var c = pos && pos.coords;
        var reg = c ? geoRegionFromCoords(c.latitude, c.longitude) : null;
        if (reg) finish(reg); else finish(null, 'fail');
      }, function (err) {
        finish(null, (err && err.code === 1) ? 'denied' : 'fail');
      }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 });
    } catch (e) { finish(null, 'fail'); }
  }

  function geoAskAndLocate() {
    if (geo.mode === 'manual') return;
    if (!navigator.geolocation) { geo.lastErr = 'unsupported'; renderGeoUi(); return; }
    function once() {
      var asked = false;
      try { asked = sessionStorage.getItem(LS_GEO + '_asked') === '1'; } catch (e) {}
      if (asked) { renderGeoUi(); return; } // prompt 상태에서는 첫 진입 1회만
      try { sessionStorage.setItem(LS_GEO + '_asked', '1'); } catch (e) {}
      geoLocate();
    }
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' }).then(function (p) {
        if (geo.mode === 'manual') return;
        if (p.state === 'granted') geoLocate();
        else if (p.state === 'denied') { geo.lastErr = 'denied'; renderGeoUi(); }
        else once();
      }).catch(function () { once(); });
    } else { once(); }
  }

  /* 📍 배지 탭: 수동 선택을 풀고 다시 자동 모드로 — 즉시 1단계, 이어서 GPS 정밀 판별 */
  function geoOnTap(e) {
    if (e) { e.stopPropagation(); if (e.preventDefault) e.preventDefault(); }
    if (geo.locating) return;
    geo.mode = 'auto'; geo.lastErr = null; geo.locating = false;
    var s1 = geoFromTimezone();
    geo.region = s1.region; geo.src = s1.src;
    geoSave();
    if (state.lang !== s1.lang) applyLang(s1.lang, { silent: true });
    renderGeoUi();
    if (!navigator.geolocation) { geo.lastErr = 'unsupported'; geoSave(); renderGeoUi(); return; }
    geoLocate();
  }

  /* ======================= THEME / LANGUAGE ======================= */
  var THEME_META = {
    ko: { themeColor: '#06040A' }, en: { themeColor: '#05050B' }, ja: { themeColor: '#070305' }, hi: { themeColor: '#05060F' }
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
    $$('a[href^="./privacy.html"]').forEach(function (a) { a.setAttribute('href', './privacy.html?lang=' + lang); });
    try { localStorage.setItem(LS_LANG, lang); } catch (e) {}
    buildMainSelects(true);
    if (window.UnmyeongSound) syncSoundUi();
    if (V15 && V15.onLang) V15.onLang();
    if (window.UnmyeongV16) window.UnmyeongV16.setTheme(lang);
    if (window.UnmyeongV17) window.UnmyeongV17.onLang(lang);
    if (window.UnmyeongV18) window.UnmyeongV18.onLang(lang);
    if (window.UnmyeongPro) window.UnmyeongPro.onLang(lang);
    if (state.chart) {
      renderResult();
      if (state.view === 'result') stampSeal(true);
    }
    renderGeoUi();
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
  function daysInMonth(y, m, cal, leap) {
    if (cal === 'lunar') { if (V15) return V15.lunarDays(y, m, !!leap); return 30; }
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
    if (V15 && V15.syncMainLunar) V15.syncMainLunar();
  }

  function onMainCalChange() {
    var cal = currentCal(document);
    $('#leapField').hidden = cal !== 'lunar';
    var y = +$('#yearSel').value, m = +$('#monthSel').value, d = +$('#daySel').value;
    var maxD = daysInMonth(y, m, cal);
    var dSel = $('#daySel');
    dSel.innerHTML = optionsHtml(range(1, maxD), dayLabel, Math.min(d, maxD));
    if (V15 && V15.syncMainLunar) V15.syncMainLunar();
  }
  function onMainDateChange() {
    var y = +$('#yearSel').value, m = +$('#monthSel').value, d = +$('#daySel').value;
    var cal = currentCal(document);
    var maxD = daysInMonth(y, m, cal);
    if (d > maxD) {
      var dSel = $('#daySel');
      dSel.innerHTML = optionsHtml(range(1, maxD), dayLabel, maxD);
    }
    if (V15 && V15.syncMainLunar) V15.syncMainLunar();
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
    var maxD = daysInMonth(inp.y, inp.m, inp.cal, inp.leap);
    $('#daySel').innerHTML = optionsHtml(range(1, maxD), dayLabel, Math.min(inp.d, maxD));
    $('#daySel').value = Math.min(inp.d, maxD);
    $('#hourSel').value = inp.hourUnknown ? 12 : inp.hour;
    $('#minSel').value = inp.minute != null ? (Math.round(inp.minute / 5) * 5) % 60 : 0;
    $('#unknownChk').checked = !!inp.hourUnknown;
    onUnknownChange();
    if (V15 && V15.syncMainLunar) V15.syncMainLunar();
  }

  function errText(err) {
    var m = err && err.message;
    if (m === 'INVALID_LUNAR_DATE') return ui().errInvalidLunar;
    if (m === 'INVALID_SOLAR_DATE' || m === 'INVALID_DATE') return ui().errInvalidDate;
    if (m === 'NO_LEAP_MONTH') { var vp = (window.UNMYEONG_V15 || {})[state.lang] || {}; return (vp.ui && vp.ui.errLeap) || ui().errInvalidLunar; }
    return ui().errGeneric;
  }

  function showLoading(cb) {
    var l = $('#loading');
    l.hidden = false;
    setTimeout(function () { l.hidden = true; cb(); }, 480);
  }

  /* ======================= RESULT RENDER ======================= */
  function stampSeal(quiet) {
    var seal = $('#resultSeal');
    seal.classList.remove('stamped');
    void seal.offsetWidth;
    setTimeout(function () {
      seal.classList.add('stamped');
      if (!quiet && window.UnmyeongSound) window.UnmyeongSound.stamp();
    }, 60);
  }

  function showResult(opts) {
    state.view = 'result';
    $('#viewInput').hidden = true;
    $('#viewResult').hidden = false;
    renderResult();
    window.scrollTo(0, 0);
    var defer = !!(opts && opts.deferSeal);
    if (!defer) stampSeal();
    if (window.UnmyeongV16) window.UnmyeongV16.onResultShown({ fromOpening: !!(opts && opts.fromOpening), deferredSeal: defer });
  }
  function showInput() {
    state.view = 'input';
    if (window.UnmyeongV17) window.UnmyeongV17.onLeave();
    if (window.UnmyeongV18) window.UnmyeongV18.onLeave();
    if (window.UnmyeongV205) window.UnmyeongV205.onLeave();
    if (window.UnmyeongPro) window.UnmyeongPro.onLeave();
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
    ['chart', 'yun', 'compat', 'share', 'ask', 'today'].forEach(function (k) {
      var panel = $('#tab-' + k);
      if (!panel) return;
      panel.hidden = k !== tab;
    });
    if (tab === 'share') drawSharePreview();
    if (tab === 'compat' && state.chart && !state.compat) { $('#tab-compat').innerHTML = compatTabHtml(state.chart); bindCompatForm(); if (window.UnmyeongV16) window.UnmyeongV16.onCompatRender(); if (window.UnmyeongPro && window.UnmyeongPro.refreshWood) window.UnmyeongPro.refreshWood(); }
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
    if (window.UnmyeongAsk) {
      $('#tab-ask').innerHTML = window.UnmyeongAsk.tabHtml(c, state.lang, lifeScores(c));
    }
    if (V15 && $('#tab-today')) $('#tab-today').innerHTML = V15.todayTabHtml(c);
    bindCompatForm();
    bindShareTab();
    bindPosterBtn();
    bindY2027();
    bindFortunes();
    switchTab(state.tab);
    if (window.UnmyeongV16) window.UnmyeongV16.onRender();
    if (window.UnmyeongV17) window.UnmyeongV17.onRender(c, state.lang);
    if (window.UnmyeongV18) window.UnmyeongV18.onRender(c, state.lang);
    if (window.UnmyeongPro) window.UnmyeongPro.onRender(c, state.lang);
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
  function pillarColumn(p, kind, idx) {
    var u = ui();
    var labelKey = { hour: 'hourPillar', day: 'dayPillar', month: 'monthPillar', year: 'yearPillar' }[kind];
    var hanjaKey = { hour: 'hourPillarHanja', day: 'dayPillarHanja', month: 'monthPillarHanja', year: 'yearPillarHanja' }[kind];
    var isDay = kind === 'day';
    var pi = typeof idx === 'number' ? idx : 0;
    return '' +
      '<div class="pillar ' + (isDay ? 'is-day ' : '') + 'e-' + p.ganElem + '" data-pillar="' + kind + '" style="--v16-i:' + pi + '">' +
        '<div class="pillar-head"><span class="pillar-name">' + esc(u[labelKey]) + '</span><span class="pillar-hanja">' + esc(u[hanjaKey]) + '</span></div>' +
        '<div class="pillar-cell e-' + p.ganElem + '">' +
          '<div class="pillar-god">' + (isDay ? '<span class="dm-badge">' + esc(u.dayMaster) + '</span>' : godHtml(p.ganShiShen)) + '</div>' +
          '<div class="pillar-char' + (isDay ? ' is-aura is-dm' : '') + '" data-elem="' + p.ganElem + '" style="--ci:' + (pi * 2) + '"><span class="ch">' + p.gan + '</span></div>' +
          '<div class="pillar-ko">' + esc(ganRead(p.gan)) + '</div>' +
          '<span class="elem-chip">' + esc(elemName(p.ganElem)) + '</span>' +
        '</div>' +
        '<div class="pillar-sep"><span>' + esc(u.branch) + '</span></div>' +
        '<div class="pillar-cell e-' + p.zhiElem + '">' +
          '<div class="pillar-god">' + godHtml(p.zhiShiShen) + '</div>' +
          '<div class="pillar-char" data-elem="' + p.zhiElem + '" style="--ci:' + (pi * 2 + 1) + '"><span class="ch">' + p.zhi + '</span></div>' +
          '<div class="pillar-ko">' + esc(zhiRead(p.zhi)) + '</div>' +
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
        '<div class="energy-glyph is-aura" data-elem="' + a.yongsin + '">' + S.ELEM_HANJA[a.yongsin] + '</div>' +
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

  /* ---------- 5대 인생 운세 (금전·사업·건강·여행·학업) ---------- */
  function groupCounts(c) {
    var gc = { '비겁': 0, '식상': 0, '재성': 0, '관성': 0, '인성': 0 };
    gc['비겁'] += 1;
    ['hour', 'day', 'month', 'year'].forEach(function (k) {
      var p = c.pillars[k]; if (!p) return;
      if (p.ganShiShen && p.ganShiShen !== '일간' && S.TEN_GOD_GROUP[p.ganShiShen]) gc[S.TEN_GOD_GROUP[p.ganShiShen]]++;
      if (p.zhiShiShen && S.TEN_GOD_GROUP[p.zhiShiShen]) gc[S.TEN_GOD_GROUP[p.zhiShiShen]]++;
    });
    return gc;
  }
  function clampScore(n) { return Math.max(24, Math.min(97, Math.round(n))); }
  function lifeScores(c) {
    var gc = groupCounts(c), a = c.analysis, cnt = c.counts, dayElem = c.dayElem, er = S.elemRank(c);
    var wealthElem = S.CTRL[dayElem], officerElem = S.CTRL_BY[dayElem], resourceElem = S.GEN_BY[dayElem], outputElem = S.GEN[dayElem], peerElem = dayElem;
    var yima = 0;
    ['hour', 'day', 'month', 'year'].forEach(function (k) { var p = c.pillars[k]; if (p && ['寅', '申', '巳', '亥'].indexOf(p.zhi) >= 0) yima++; });
    function fav(e) { return e === a.yongsin ? 1 : (e === a.huisin ? 0.5 : (e === a.gisin ? -1 : 0)); }
    var money = 46 + gc['재성'] * 8 + fav(wealthElem) * 12 - (cnt[wealthElem] === 0 ? 12 : 0) - (a.excess.indexOf(wealthElem) >= 0 ? 8 : 0) - (cnt[wealthElem] >= 4 ? 5 : 0);
    var business = 44 + gc['관성'] * 8 + gc['식상'] * 7 + gc['비겁'] * 3 + fav(officerElem) * 8 + fav(outputElem) * 4 - (cnt[officerElem] === 0 ? 8 : 0) - (gc['비겁'] >= 5 ? 6 : 0);
    var spread = 0;
    S.ELEMS.forEach(function (e) { spread += Math.abs((c.ratios[e] || 0) - 20); });
    var balance = Math.max(0, 100 - spread);
    var health = 54 + balance * 0.42 - a.excess.length * 8 - (a.hasLacking ? 6 : 0) + (cnt[a.yongsin] >= 2 ? 6 : 0) - (cnt[peerElem] >= 4 ? 4 : 0);
    var travel = 48 + cnt['수'] * 6 + cnt['목'] * 5 + fav('수') * 8 + fav('목') * 5 + yima * 6;
    var study = 45 + gc['인성'] * 10 + gc['식상'] * 5 + fav(resourceElem) * 10 + (gc['관성'] >= 2 ? 5 : 0) - (cnt[resourceElem] === 0 ? 10 : 0) - (gc['비겁'] >= 5 ? 5 : 0);
    // 문서운 — 인성·관성·재성 + 월건의 안정 십신 + 일지와 토지(辰戌丑未)·합충
    var dbranch = c.pillars.day.zhi;
    var earthBranches = ['辰', '戌', '丑', '未'];
    var monthGods = [c.pillars.month.ganShiShen, c.pillars.month.zhiShiShen];
    var stableGods = ['정관', '정인', '정재', '식신'], unstableGods = ['편관', '겁재', '상관', '편인'];
    var mGood = 0, mBad = 0;
    monthGods.forEach(function (g) { if (stableGods.indexOf(g) >= 0) mGood++; if (unstableGods.indexOf(g) >= 0) mBad++; });
    var docsHe = 0, docsClash = 0, loveHe = 0, loveClash = 0, loveHarm = 0;
    ['year', 'month', 'hour'].forEach(function (k) {
      var p = c.pillars[k]; if (!p) return;
      if (S.pairIn(S.BRANCH_HE6, dbranch, p.zhi)) { docsHe++; loveHe++; }
      if (S.pairIn(S.BRANCH_CLASH, dbranch, p.zhi)) { docsClash++; loveClash++; }
      if (S.pairIn(S.BRANCH_HARM, dbranch, p.zhi)) loveHarm++;
    });
    var docs = 48 + gc['인성'] * 8 + gc['관성'] * 8 + gc['재성'] * 4 + fav(resourceElem) * 6 + fav(officerElem) * 6 + mGood * 5 - mBad * 4
      + (earthBranches.indexOf(dbranch) >= 0 ? 4 : 0) - (cnt[resourceElem] === 0 ? 6 : 0) - (cnt[officerElem] === 0 ? 6 : 0)
      - docsClash * 4 + docsHe * 3 - (a.excess.indexOf(resourceElem) >= 0 ? 4 : 0);
    // 애정운 — 성별에 따른 배우자 별(남: 재성, 여: 관성) + 식상 표현력 + 일지 합충·도화
    var isMale = c.input.gender === 'M';
    var spouseElem = isMale ? wealthElem : officerElem;
    var spouseGroup = isMale ? '재성' : '관성';
    var blossoms = ['子', '午', '卯', '酉'].filter(function (z) {
      return ['year', 'month', 'hour', 'day'].some(function (k) { return c.pillars[k] && c.pillars[k].zhi === z; });
    }).length;
    var love = 48 + gc[spouseGroup] * 9 + fav(spouseElem) * 10 + gc['식상'] * 5 + (cnt[spouseElem] === 0 ? -8 : 0) + (cnt[spouseElem] >= 4 ? -4 : 0)
      + loveHe * 5 - loveClash * 7 - loveHarm * 3 + Math.min(6, blossoms * 2) - (gc['비겁'] >= 5 ? 4 : 0);
    // 귀인운 — 인성·천을귀인(日干 기준) + 월건 안정 십신 − 과한 비겁·식상
    var guiinMap = { '甲': ['丑', '未'], '戊': ['丑', '未'], '庚': ['丑', '未'], '乙': ['子', '申'], '己': ['子', '申'], '丙': ['亥', '酉'], '丁': ['亥', '酉'], '壬': ['卯', '巳'], '癸': ['卯', '巳'], '辛': ['寅', '午'] };
    var guiinBranches = guiinMap[c.dayGan] || [];
    var guiin = 0;
    ['hour', 'day', 'month', 'year'].forEach(function (k) { var p = c.pillars[k]; if (p && guiinBranches.indexOf(p.zhi) >= 0) guiin++; });
    var benefactor = 46 + gc['인성'] * 9 + gc['관성'] * 4 + guiin * 7 + fav(resourceElem) * 8 + (cnt[resourceElem] === 0 ? -8 : 0)
      - (a.excess.indexOf(resourceElem) >= 0 ? 4 : 0) - Math.max(0, gc['비겁'] - 3) * 3 - Math.max(0, gc['식상'] - 3) * 2 + mGood * 3 - mBad * 3;
    // 이동·이직운 — 역마 + 수·목 + 관성·식상 + 일지 충(변동)
    var move = 46 + yima * 8 + cnt['수'] * 4 + cnt['목'] * 4 + fav('수') * 6 + fav('목') * 4 + gc['관성'] * 5 + gc['식상'] * 5
      + docsClash * 4 - (a.gisin === officerElem ? 5 : 0) - (gc['비겁'] >= 5 ? 4 : 0) - (cnt['수'] === 0 ? 5 : 0);
    // 가정·자녀운 — 인성·재성·관성·식상(자녀) + 일지 토지·합 + 월건 안정
    var family = 50 + gc['인성'] * 6 + gc['재성'] * 5 + gc['관성'] * 4 + gc['식상'] * 5 + (earthBranches.indexOf(dbranch) >= 0 ? 4 : 0)
      + fav(resourceElem) * 4 - (a.excess.indexOf(officerElem) >= 0 ? 5 : 0) - (gc['비겁'] >= 5 ? 4 : 0) - loveClash * 3 + loveHe * 3
      - (cnt['토'] === 0 ? 5 : 0) - (a.gisin === resourceElem ? 4 : 0) + mGood * 2 - mBad * 2;
    // 구설·관재운(높을수록 탈이 적음) — 상관·겁재·편관 감점, 정관·정인·정재 가점, 일지 충 감점
    var stGods = S.tenGodStats(c).gods;
    var dispute = 58 + fav(resourceElem) * 4 - stGods['상관'] * 7 - stGods['겁재'] * 5 - stGods['편관'] * 6 + stGods['정관'] * 5 + stGods['정인'] * 4 + stGods['정재'] * 3
      - docsClash * 5 - (a.excess.indexOf(officerElem) >= 0 ? 4 : 0) + (stGods['상관'] === 0 ? 6 : 0);
    return {
      money: clampScore(money), business: clampScore(business), docs: clampScore(docs), love: clampScore(love), health: clampScore(health), travel: clampScore(travel), study: clampScore(study),
      benefactor: clampScore(benefactor), move: clampScore(move), family: clampScore(family), dispute: clampScore(dispute),
      gc: gc, wealthElem: wealthElem, officerElem: officerElem, outputElem: outputElem, resourceElem: resourceElem, yima: yima,
      strong: er.strong, weak: er.weak, spouseElem: spouseElem, spouseGroup: spouseGroup, docsHe: docsHe, docsClash: docsClash, loveHe: loveHe, loveClash: loveClash, blossoms: blossoms, guiin: guiin
    };
  }
  function fortuneCardHtml(c, fs, key, ico, open, idx) {
    var u = ui(), F = D().fortunes, f = F[key], score = fs[key];
    var bi = f.bands.length - 1;
    for (var fi = 0; fi < f.bands.length; fi++) { if (score >= f.bands[fi].min) { bi = fi; break; } }
    var band = f.bands[bi] || f.bands[f.bands.length - 1];
    var DTL = det(), L = DTL.labels || {};
    var fd = (((DTL.fortuneDeep || {})[key] || {}).bands || [])[bi] || {};
    var fvars = {
      strong: elemName(fs.strong), weak: elemName(fs.weak), yong: elemName(c.analysis.yongsin),
      wealth: elemName(fs.wealthElem), wealthCnt: c.counts[fs.wealthElem], wgc: fs.gc['재성'],
      off: elemName(fs.officerElem), ogc: fs.gc['관성'], out: elemName(fs.outputElem), sgc: fs.gc['식상'],
      peer: elemName(c.dayElem), bgc: fs.gc['비겁'], res: elemName(fs.resourceElem), igc: fs.gc['인성'],
      water: c.counts['수'], wood: c.counts['목'], yima: fs.yima,
      spouse: elemName(fs.spouseElem), spouseCnt: c.counts[fs.spouseElem], spouseGroup: groupLabel(fs.spouseGroup),
      docsHe: fs.docsHe, docsClash: fs.docsClash, loveHe: fs.loveHe, loveClash: fs.loveClash, blossoms: fs.blossoms, guiin: fs.guiin,
      outName: elemName(fs.outputElem), resName: elemName(fs.resourceElem), offName: elemName(fs.officerElem)
    };
    var meta = '';
    if (key === 'money') meta = u.groupWealth + ' ' + fs.gc['재성'] + ' · ' + elemName(fs.wealthElem) + ' ' + c.counts[fs.wealthElem];
    else if (key === 'business') meta = u.groupOfficer + ' ' + fs.gc['관성'] + ' · ' + u.groupOutput + ' ' + fs.gc['식상'] + ' · ' + u.groupPeer + ' ' + fs.gc['비겁'];
    else if (key === 'docs') meta = u.groupResource + ' ' + fs.gc['인성'] + ' · ' + u.groupOfficer + ' ' + fs.gc['관성'] + ' · ' + u.groupWealth + ' ' + fs.gc['재성'];
    else if (key === 'love') meta = u.groupOutput + ' ' + fs.gc['식상'] + ' · ' + elemName(fs.spouseElem) + ' ' + c.counts[fs.spouseElem] + ' · ' + u.groupWealth + ' ' + fs.gc['재성'] + ' / ' + u.groupOfficer + ' ' + fs.gc['관성'];
    else if (key === 'benefactor') meta = u.groupResource + ' ' + fs.gc['인성'] + ' · ' + u.groupOfficer + ' ' + fs.gc['관성'] + ' · ' + elemName(fs.resourceElem) + ' ' + c.counts[fs.resourceElem];
    else if (key === 'move') meta = u.fortuneYima + ' ' + fs.yima + ' · ' + elemName('수') + ' ' + c.counts['수'] + ' · ' + elemName('목') + ' ' + c.counts['목'] + ' · ' + u.groupOfficer + ' ' + fs.gc['관성'];
    else if (key === 'family') meta = u.groupResource + ' ' + fs.gc['인성'] + ' · ' + u.groupWealth + ' ' + fs.gc['재성'] + ' · ' + u.groupOutput + ' ' + fs.gc['식상'] + ' · ' + u.groupOfficer + ' ' + fs.gc['관성'];
    else if (key === 'dispute') meta = u.groupOfficer + ' ' + fs.gc['관성'] + ' · ' + u.groupOutput + ' ' + fs.gc['식상'] + ' · ' + u.groupPeer + ' ' + fs.gc['비겁'];
    else if (key === 'health') meta = elemName(c.analysis.yongsin) + ' ' + c.counts[c.analysis.yongsin] + ' · ' + elemName(c.dayElem) + ' ' + c.counts[c.dayElem];
    else if (key === 'travel') meta = elemName('수') + ' ' + c.counts['수'] + ' · ' + elemName('목') + ' ' + c.counts['목'] + ' · ' + u.fortuneYima + ' ' + fs.yima;
    else if (key === 'study') meta = u.groupResource + ' ' + fs.gc['인성'] + ' · ' + u.groupOutput + ' ' + fs.gc['식상'];
    return '<article class="fortune-card fc-' + key + (open ? ' is-open' : '') + '" data-fortune="' + key + '" data-score="' + score + '" style="--fi:' + (typeof idx === 'number' ? idx : 0) + '">' +
      '<span class="card-wm" aria-hidden="true"></span>' +
      '<div class="fc-head"><span class="fc-ico" aria-hidden="true">' + ico + '</span><h3 class="fc-name">' + esc(f.name) + '</h3><div class="fc-score"><b>' + score + '</b><small>/100</small></div></div>' +
      '<div class="fc-bar"><i style="width:' + score + '%"></i></div>' +
      '<div class="fc-meta">' + esc(meta) + '</div>' +
      '<p class="fc-insight">' + esc(band.insight) + '</p>' +
      (fd.detail ? '<div class="fc-deep"><b>' + esc(L.fcDeepLabel || '') + '</b><p class="fc-detail">' + esc(fmt(fd.detail, fvars)) + '</p></div>' : '') +
      (fd.do || fd.dont ? '<div class="fc-dodont">' +
        '<div class="fc-do"><b>✓ ' + esc(L.fcDo || 'DO') + '</b><p>' + esc(fmt(fd.do || '', fvars)) + '</p></div>' +
        '<div class="fc-dont"><b>✕ ' + esc(L.fcDont || "DON'T") + '</b><p>' + esc(fmt(fd.dont || '', fvars)) + '</p></div>' +
      '</div>' : '') +
      '<div class="fc-advice"><b>' + esc(F.adviceLabel) + '</b><p>' + esc(band.advice) + '</p></div>' +
      '<button type="button" class="fc-toggle" aria-expanded="' + (open ? 'true' : 'false') + '"><span class="fc-when-closed">▾ ' + esc(L.fcMore || '') + '</span><span class="fc-when-open">▴ ' + esc(L.fcLess || '') + '</span></button>' +
    '</article>';
  }
  function fortunesHtml(c) {
    var F = D().fortunes, fs = lifeScores(c), L = det().labels || {};
    var defs = [['money', '💰'], ['business', '🏢'], ['docs', '📄'], ['love', '❤️'], ['benefactor', '🤝'], ['move', '🚚'], ['family', '🏠'], ['dispute', '⚖️'], ['health', '🩺'], ['travel', '✈️'], ['study', '📚']];
    var ranked = defs.map(function (x) { return { k: x[0], s: fs[x[0]] }; }).sort(function (a, b) { return b.s - a.s; });
    var openKeys = {}; ranked.slice(0, 3).forEach(function (r) { openKeys[r.k] = true; });
    var summary = defs.map(function (x, i) {
      var f = F[x[0]] || {};
      return '<button type="button" class="fsum-item fc-' + x[0] + '" data-fortune="' + x[0] + '" data-score="' + fs[x[0]] + '" style="--fi:' + i + '"><span class="fsum-ico" aria-hidden="true">' + x[1] + '</span><span class="fsum-name">' + esc(f.name || x[0]) + '</span><b class="fsum-score">' + fs[x[0]] + '</b><span class="fsum-bar"><i style="width:' + fs[x[0]] + '%"></i></span></button>';
    }).join('');
    var cards = defs.map(function (x, i) { return fortuneCardHtml(c, fs, x[0], x[1], !!openKeys[x[0]], i); }).join('');
    return '<div class="fortunes-wrap" id="fortunesWrap">' +
      '<div class="section-head"><h2 class="section-title">' + esc(F.title) + '</h2><span class="section-sub">' + esc(F.sub) + '</span></div>' +
      '<div class="fsum-grid" id="fsumGrid" aria-label="' + esc(F.title) + '">' + summary + '</div>' +
      '<div class="fsum-actions"><button type="button" class="btn-sm fsum-expand" id="fortuneExpandAll" data-state="closed">' + esc(L.fcExpandAll || '') + '</button><span class="fsum-hint">' + esc(L.fcExpandHint || '') + '</span></div>' +
      '<div class="fortune-grid">' + cards + '</div>' +
    '</div>';
  }
  function bindFortunes() {
    var wrap = $('#fortunesWrap'); if (!wrap) return;
    var L = det().labels || {};
    function setOpen(card, open) {
      card.classList.toggle('is-open', !!open);
      var btn = $('.fc-toggle', card); if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    $$('.fc-toggle', wrap).forEach(function (btn) {
      btn.addEventListener('click', function () { var card = btn.closest('.fortune-card'); setOpen(card, !card.classList.contains('is-open')); });
    });
    $$('.fsum-item', wrap).forEach(function (item) {
      item.addEventListener('click', function () {
        var key = item.getAttribute('data-fortune');
        var card = wrap.querySelector('.fortune-card[data-fortune="' + key + '"]'); if (!card) return;
        setOpen(card, true);
        var top = card.getBoundingClientRect().top + window.scrollY - 130;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      });
    });
    var allBtn = $('#fortuneExpandAll', wrap);
    if (allBtn) allBtn.addEventListener('click', function () {
      var openAll = allBtn.getAttribute('data-state') !== 'open';
      $$('.fortune-card', wrap).forEach(function (card) { setOpen(card, openAll); });
      allBtn.setAttribute('data-state', openAll ? 'open' : 'closed');
      allBtn.textContent = openAll ? (L.fcCollapseAll || '') : (L.fcExpandAll || '');
    });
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
      return '<article class="read-card ' + cd.cls + '" data-card="' + cd.k + '"><span class="card-wm" aria-hidden="true"></span>' +
        '<div class="rc-head"><span class="rc-ico" aria-hidden="true">' + cd.ico + '</span><h3 class="rc-title">' + esc(cd.title) + '</h3></div>' +
        (cd.lead ? '<p class="rc-lead">' + esc(cd.lead) + '</p>' : '') +
        '<p class="rc-text">' + esc(cd.text) + '</p>' +
      '</article>';
    }).join('');
  }

  /* ============================================================
     심층 풀이 (운명 상세 리포트) — 일주 3층 · 오행 처방 · 십신 · 2027 · 대운 · 궁합
     모든 문구는 계산된 원국 값(일간·일주·오행 분포·십신·월별 점수)으로 고른다.
     같은 사주 = 항상 같은 리포트 (무작위 0)
     ============================================================ */
  function secHeadHtml(title, sub) {
    return '<div class="card-head"><h2 class="card-title">' + esc(title || '') + (sub ? '<span class="hanja">' + esc(sub) + '</span>' : '') + '</h2></div>';
  }
  function groupLabel(g) {
    var u = ui();
    return { '비겁': u.groupPeer, '식상': u.groupOutput, '재성': u.groupWealth, '관성': u.groupOfficer, '인성': u.groupResource }[g] || g;
  }

  /* ---------- 일주·타고난 본성 3층 분석 ---------- */
  function traitsHtml(c) {
    var L = det().labels || {}, T = det().traits || {};
    var g = (T.gan || {})[c.dayGan] || {}, z = (T.zhi || {})[c.dayZhi] || {};
    var layers = [
      { n: 1, ico: '🎭', k: L.traitL1, s: L.traitL1s, t: g.surface },
      { n: 2, ico: '🌑', k: L.traitL2, s: L.traitL2s, t: g.inner },
      { n: 3, ico: '🔥', k: L.traitL3, s: L.traitL3s, t: z.instinct }
    ].map(function (x) {
      return '<div class="trait-layer tl-' + x.n + '">' +
        '<div class="tl-head"><span class="tl-num" aria-hidden="true">' + x.n + '</span><div><div class="tl-k"><span aria-hidden="true">' + x.ico + '</span> ' + esc(x.k || '') + '</div><div class="tl-s">' + esc(x.s || '') + '</div></div></div>' +
        '<p class="tl-text">' + esc(x.t || '') + '</p>' +
      '</div>';
    }).join('');
    return '<section class="card trait-card" id="traitCard" data-gan="' + c.dayGan + '" data-zhi="' + c.dayZhi + '">' + secHeadHtml(L.traitTitle, L.traitSub) +
      '<div class="trait-pillar"><span class="tp-label">' + esc(L.traitPillarLabel || '') + '</span><b class="tp-gz">' + c.dayGan + c.dayZhi + '</b><span class="tp-name">' + esc(z.name || '') + '</span><span class="tp-elem">' + esc((D().dayMaster[c.dayGan] || {}).title || '') + '</span></div>' +
      '<div class="trait-layers">' + layers + '</div>' +
      '<div class="trait-pair">' +
        '<div class="trait-misread"><div class="tm-k">⚡ ' + esc(L.traitMisread || '') + '</div><p>' + esc(z.misread || '') + '</p></div>' +
        '<div class="trait-fix"><div class="tm-k">✓ ' + esc(L.traitFix || '') + '</div><p>' + esc(z.fix || '') + '</p></div>' +
      '</div>' +
    '</section>';
  }

  /* ---------- 오행 균형 상세 해석 + 실전 보완 처방 3줄 ---------- */
  function elemDeepHtml(c) {
    var L = det().labels || {}, ED = det().elemDeep || {}, E = D().elems, r = S.elemRank(c), a = c.analysis;
    var ys = E[a.yongsin], yd = ED[a.yongsin] || {};
    var sD = ED[r.strong] || {}, wD = ED[r.weak] || {};
    var sv = { name: E[r.strong].name, cnt: r.strongCnt, pct: r.strongPct };
    var wv = { name: E[r.weak].name, cnt: r.weakCnt, pct: r.weakPct };
    var rxRows = [
      ['🎨', L.rxColor, ys.color + ' — ' + (yd.colorTip || '')],
      ['🧭', L.rxDir, ys.dir + ' — ' + (yd.dirTip || '')],
      ['🪴', L.rxHabit, yd.habit || '']
    ].map(function (x, i) {
      return '<li class="rx-item"><span class="rx-n">' + (i + 1) + '</span><span class="rx-ico" aria-hidden="true">' + x[0] + '</span><div class="rx-body"><b>' + esc(x[1] || '') + '</b><p>' + esc(x[2]) + '</p></div></li>';
    }).join('');
    return '<section class="card elem-deep-card" id="elemDeepCard" data-strong="' + r.strong + '" data-weak="' + r.weak + '">' + secHeadHtml(L.elemDeepTitle, L.elemDeepSub) +
      '<div class="ed-pair">' +
        '<div class="ed-box ed-strong e-' + r.strong + '">' +
          '<div class="ed-k">▲ ' + esc(L.strongLabel || '') + '</div>' +
          '<div class="ed-name">' + esc(E[r.strong].name) + '</div>' +
          '<div class="ed-meta">' + esc(fmt(L.strongFmt || '{name} {cnt} · {pct}%', sv)) + '</div>' +
          '<div class="ed-block"><b>' + esc(L.meritLabel || '') + '</b><p>' + esc(sD.merit || '') + '</p></div>' +
          '<div class="ed-block ed-warn"><b>' + esc(L.overloadLabel || '') + '</b><p>' + esc(sD.overload || '') + '</p></div>' +
        '</div>' +
        '<div class="ed-box ed-weak e-' + r.weak + '">' +
          '<div class="ed-k">▽ ' + esc(L.weakLabel || '') + '</div>' +
          '<div class="ed-name">' + esc(E[r.weak].name) + '</div>' +
          '<div class="ed-meta">' + esc(fmt(L.weakFmt || '{name} {cnt} · {pct}%', wv)) + '</div>' +
          '<div class="ed-block"><b>' + esc(L.gapLabel || '') + '</b><p>' + esc(wD.gap || '') + '</p></div>' +
        '</div>' +
      '</div>' +
      '<div class="ed-rx"><div class="subhead"><span class="sh-ico">🧪</span>' + esc(L.rxLabel || '') + ' · ' + esc(ys.name) + '</div><ol class="rx-list">' + rxRows + '</ol></div>' +
    '</section>';
  }

  /* ---------- 십신(十神) 핵심 기질 ---------- */
  function tenGodHtml(c) {
    var L = det().labels || {}, TD = det().tenGod || {}, st = S.tenGodStats(c);
    var chips = st.topGods.map(function (g) {
      return '<span class="tg-god-chip">' + esc(tenGodName(g)) + ' <b>' + st.gods[g] + '</b></span>';
    }).join('');
    var cards = st.topGroups.map(function (g, i) {
      var d = TD[g] || {};
      return '<article class="tg-card tg-' + i + '" data-group="' + g + '">' +
        '<div class="tg-head"><span class="tg-rank">#' + (i + 1) + '</span><h3 class="tg-name">' + esc(groupLabel(g)) + '</h3><span class="tg-count">' + esc(fmt(L.tgCountFmt || '{n}', { n: st.groups[g] })) + '</span></div>' +
        '<p class="tg-tag">' + esc(d.tag || '') + '</p>' +
        '<div class="tg-row"><b>💰 ' + esc(L.tenGodMoney || '') + '</b><p>' + esc(d.money || '') + '</p></div>' +
        '<div class="tg-row"><b>⚒ ' + esc(L.tenGodWork || '') + '</b><p>' + esc(d.work || '') + '</p></div>' +
        '<div class="tg-row"><b>🤝 ' + esc(L.tenGodPeople || '') + '</b><p>' + esc(d.people || '') + '</p></div>' +
        (d.caution ? '<div class="tg-caution"><b>⚠ ' + esc(L.tenGodCaution || '') + '</b><span>' + esc(d.caution) + '</span></div>' : '') +
      '</article>';
    }).join('');
    return '<section class="card tengod-card" id="tenGodCard">' + secHeadHtml(L.tenGodTitle, L.tenGodSub) +
      '<div class="tg-chips"><span class="tg-chips-k">' + esc(L.tenGodTop || '') + '</span>' + chips + '</div>' +
      '<div class="tg-grid">' + cards + '</div>' +
    '</section>';
  }

  /* ---------- 60갑자 일주 전용 초정밀 풀이 (甲子~癸亥 60종) ---------- */
  function g60Html(c) {
    var U = ultra(), L = U.labels || {}, gz = c.dayGan + c.dayZhi;
    var G = (U.g60 || {})[gz] || {};
    var rows = [
      ['🧬', L.g60Core, G.core],
      ['💰', L.g60Money, G.money],
      ['💞', L.g60Love, G.love],
      ['🔄', L.g60Turn, G.turn]
    ].map(function (x, i) {
      return '<div class="g60-row gr-' + i + '"><div class="g60-k"><span aria-hidden="true">' + x[0] + '</span> ' + esc(x[1] || '') + '</div><p>' + esc(x[2] || '') + '</p></div>';
    }).join('');
    return '<section class="card g60-card" id="g60Card" data-gz="' + gz + '">' + secHeadHtml(L.g60Title, L.g60Sub) +
      '<div class="g60-hero">' +
        '<div class="g60-gz" aria-hidden="true"><span>' + c.dayGan + '</span><span>' + c.dayZhi + '</span></div>' +
        '<div class="g60-id">' +
          '<div class="g60-alias-k">' + esc(L.g60Alias || '') + '</div>' +
          '<h3 class="g60-alias">' + esc(G.alias || '') + '</h3>' +
          '<p class="g60-symbol">' + esc(G.symbol || '') + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="g60-grid">' + rows + '</div>' +
    '</section>';
  }

  /* ---------- 신살(神殺) 소름 풀이 — 실제 원국 간지로 정통 판정 ---------- */
  function sinsalHtml(c) {
    var U = ultra(), L = U.labels || {}, SD = U.sinsal || {}, u = ui();
    var ss = S.sinsalOf(c);
    var pname = { year: u.yearPillar, month: u.monthPillar, day: u.dayPillar, hour: u.hourPillar };
    var list = ss.list.length ? ss.list : [{ id: 'none', pillars: [] }];
    var items = list.map(function (s, i) {
      var d = s.id === 'none' ? (U.sinsalNone || {}) : (SD[s.id] || {});
      var pills = s.pillars.map(function (k) { return '<span class="ss-pill ss-p-' + k + '">' + esc(pname[k] || k) + '</span>'; }).join('');
      return '<article class="ss-item ss-' + i + '" data-sinsal="' + esc(s.id) + '">' +
        '<div class="ss-head">' +
          '<span class="ss-ico" aria-hidden="true">' + (s.id === 'none' ? '🕊' : (i === 0 ? '⚡' : '✦')) + '</span>' +
          '<div class="ss-title-wrap"><h3 class="ss-name">' + esc(d.name || s.id) + '<span class="ss-hanja">' + esc(d.hanja || s.hanja || '') + '</span></h3>' +
          '<p class="ss-tag">' + esc(d.tag || '') + '</p></div>' +
          (pills ? '<div class="ss-pills"><span class="ss-pills-k">' + esc(L.sinsalPillarLabel || '') + '</span>' + pills + '</div>' : '') +
        '</div>' +
        '<div class="ss-why"><div class="ss-k">☠ ' + esc(L.sinsalWhy || '') + '</div><p>' + esc(d.why || '') + '</p></div>' +
        '<div class="ss-flip"><div class="ss-k">🔱 ' + esc(L.sinsalFlip || '') + '</div><p>' + esc(d.flip || '') + '</p></div>' +
      '</article>';
    }).join('');
    return '<section class="card ss-card" id="sinsalCard" data-count="' + ss.list.length + '" data-sinsal-ids="' + esc(ss.list.map(function (s) { return s.id; }).join(',')) + '">' +
      secHeadHtml(L.sinsalTitle, L.sinsalSub) +
      '<div class="ss-list">' + items + '</div>' +
    '</section>';
  }

  /* ---------- 직업·사업 아이템 & 돈 새는 구멍 (십신·오행 분포 기반) ---------- */
  function careerLeakHtml(c) {
    var U = ultra(), L = U.labels || {}, CD = U.career || {}, u = ui();
    var cl = S.careerLeak(c), er = S.elemRank(c), a = c.analysis;
    var vars = {
      peer: cl.groups['비겁'], output: cl.groups['식상'], wealth: cl.groups['재성'], officer: cl.groups['관성'], resource: cl.groups['인성'],
      gPeer: groupLabel('비겁'), gOutput: groupLabel('식상'), gWealth: groupLabel('재성'), gOfficer: groupLabel('관성'), gResource: groupLabel('인성'),
      yong: elemName(a.yongsin), strongE: elemName(er.strong), weakE: elemName(er.weak), dayE: elemName(c.dayElem),
      strongCnt: er.strongCnt, weakCnt: er.weakCnt, yongCnt: c.counts[a.yongsin]
    };
    var jobs = cl.jobs.map(function (j, i) {
      var d = ((CD.jobs || {})[j.id]) || {};
      return '<li class="cr-job" data-job="' + j.id + '" data-score="' + j.score + '"><span class="cr-rank" aria-hidden="true">' + (i + 1) + '</span>' +
        '<div class="cr-body"><b class="cr-name">' + esc(d.name || j.id) + '</b><p>' + esc(fmt(d.why || '', vars)) + '</p></div></li>';
    }).join('');
    var biz = cl.biz.map(function (j, i) {
      var d = ((CD.biz || {})[j.id]) || {};
      return '<li class="cr-biz" data-biz="' + j.id + '" data-score="' + j.score + '"><span class="cr-brank" aria-hidden="true">' + (i + 1) + '</span>' +
        '<div class="cr-body"><b class="cr-name">' + esc(d.name || j.id) + '</b><p>' + esc(fmt(d.why || '', vars)) + '</p></div></li>';
    }).join('');
    var avoid = cl.avoid.map(function (j) {
      var d = ((CD.avoid || {})[j.id]) || {};
      return '<li class="cr-avoid-item" data-avoid="' + j.id + '"><b class="cr-avoid-name">✕ ' + esc(d.name || j.id) + '</b><p>' + esc(fmt(d.why || '', vars)) + '</p></li>';
    }).join('');
    var leaks = cl.leaks.map(function (j, i) {
      var d = ((CD.leaks || {})[j.id]) || {};
      return '<article class="cr-leak" data-leak="' + j.id + '" data-score="' + j.score + '">' +
        '<div class="cr-leak-head"><span class="cr-leak-n" aria-hidden="true">' + (i + 1) + '</span><h3 class="cr-leak-name">' + esc(d.name || j.id) + '</h3></div>' +
        '<p class="cr-leak-why">' + esc(fmt(d.why || '', vars)) + '</p>' +
        '<div class="cr-leak-fix"><b>🧰 ' + esc(L.leakFix || '') + '</b><p>' + esc(fmt(d.fix || '', vars)) + '</p></div>' +
      '</article>';
    }).join('');
    return '<section class="card career-card" id="careerLeakCard" data-jobs="' + esc(cl.jobs.map(function (j) { return j.id; }).join(',')) + '" data-leaks="' + esc(cl.leaks.map(function (j) { return j.id; }).join(',')) + '">' + secHeadHtml(L.careerTitle, L.careerSub) +
      '<div class="subhead"><span class="sh-ico">🎯</span>' + esc(L.jobTop || '') + '</div>' +
      '<ol class="cr-jobs">' + jobs + '</ol>' +
      '<div class="subhead"><span class="sh-ico">🚀</span>' + esc(L.jobBiz || '') + '</div>' +
      '<ol class="cr-bizlist">' + biz + '</ol>' +
      '<div class="subhead"><span class="sh-ico">☠</span>' + esc(L.jobAvoid || '') + '</div>' +
      '<ul class="cr-avoid">' + avoid + '</ul>' +
      '<div class="cr-leak-block">' +
        '<div class="cr-leak-title"><span aria-hidden="true">🕳</span> ' + esc(L.leakTitle || '') + '</div>' +
        '<div class="cr-leaks">' + leaks + '</div>' +
      '</div>' +
    '</section>';
  }

  /* ---------- 2027년 1~12월 열두 달 상세 운세 달력 ---------- */
  function cal12Html(c) {
    var U = ultra(), L = U.labels || {}, MD = U.months || {}, u = ui();
    var months = S.months2027(c).slice().sort(function (a, b) { return a.monthNum - b.monthNum; });
    function toneOf(m) {
      if (m.clash || m.score < 55) return 'caution';
      if (m.score >= 70 && !m.harm) return 'chance';
      return 'balance';
    }
    var tones = MD.tones || {};
    var ranked = months.slice().sort(function (a, b) { return b.score - a.score || a.monthNum - b.monthNum; });
    var openSet = {}; openSet[ranked[0].monthNum] = 1; openSet[ranked[1].monthNum] = 1;
    var cards = months.map(function (m) {
      var t = toneOf(m), ss = (MD.ss || {})[m.ss] || {}, tn = tones[t] || {};
      var flag = m.clash ? MD.clash : m.harm ? MD.harm : m.he ? MD.he : m.stemClash ? MD.stemClash : m.stemHe ? MD.stemHe : '';
      var seasonLine = (MD.byMonth || [])[m.monthNum - 1] || '';
      var detail = [ss.base, tn.line, seasonLine, flag].filter(function (x) { return x; }).join(' ');
      var badge = t === 'chance' ? (L.badgeChance || '') : t === 'caution' ? (L.badgeCaution || '') : (L.badgeBalance || '');
      var flagChips = '';
      if (m.clash) flagChips += '<span class="m12-flag f-warn">⚡ ' + esc(tenGodName(m.ss)) + '</span>';
      return '<details class="m12-item m12-' + t + '" data-month="' + m.monthNum + '" data-gz="' + m.ganZhi + '" data-tone="' + t + '" data-score="' + m.score + '"' + (openSet[m.monthNum] ? ' open' : '') + '>' +
        '<summary class="m12-sum">' +
          '<span class="m12-num"><b>' + esc(fmt(u.monthLabelFmt, { n: m.monthNum })) + '</b><i>' + esc(u.monthApprox[m.i] || '') + '</i></span>' +
          '<span class="m12-gz">' + m.ganZhi + '<small>' + esc(tenGodName(m.ss)) + '</small></span>' +
          '<span class="m12-score"><b>' + m.score + '</b><small>' + esc(u.scoreUnit || '') + '</small></span>' +
          '<span class="m12-badge">' + esc(badge) + '</span>' +
          '<span class="m12-chev" aria-hidden="true">▾</span>' +
        '</summary>' +
        '<div class="m12-body">' +
          '<div class="m12-bar"><i style="width:' + m.score + '%"></i></div>' +
          '<p class="m12-detail">' + esc(detail) + '</p>' +
          (ss.action ? '<div class="m12-act"><b>🎯 ' + esc(L.cal12Action || '') + '</b><p>' + esc(ss.action) + '</p></div>' : '') +
          (ss.caution ? '<div class="m12-caut"><b>⚠ ' + esc(L.cal12Caution || '') + '</b><p>' + esc(ss.caution) + '</p></div>' : '') +
          flagChips +
        '</div>' +
      '</details>';
    }).join('');
    return '<div class="m12-block" id="cal12">' +
      '<div class="subhead"><span class="sh-ico">📅</span>' + esc(L.cal12Title || '') + '<span class="m12-sub">' + esc(L.cal12Sub || '') + '</span></div>' +
      '<p class="m12-hint">' + esc(L.cal12Hint || '') + '</p>' +
      '<div class="m12-grid">' + cards + '</div>' +
    '</div>';
  }

  /* ======================= v14 정통 명리 지표 · 매운맛 팩트폭격 ======================= */
  function roastPack() { var R = window.UNMYEONG_ROAST || {}; return R[state.lang] || R.en || R.ko || {}; }
  function roastUiTxt(k) { return ((roastPack().ui) || {})[k] || ''; }

  function myeongriCardHtml(c) {
    var R = window.UnmyeongRoast; if (!R) return '';
    var B = R.build(c, state.lang), ui = B.ui, mr = B.mr, lv = mr.strength, g = mr.geuk, y = mr.yong;
    var E = function (e) { return D().elems[e].name; };
    var SL = B.pack.strengthLevels || {};
    var lvName = (SL[lv.level] || {}).name || lv.level;
    var lvTag = (SL[lv.level] || {}).tag || '';
    var geukName = ((B.pack.geuk || {})[g.key] || {}).name || g.key;
    function badge(on, label) {
      return '<span class="mr-badge ' + (on ? 'is-on' : 'is-off') + '" data-on="' + (on ? '1' : '0') + '"><span class="mr-badge-k">' + esc(label) + '</span><b>' + esc(on ? ui.gotLabel : ui.notLabel) + '</b></span>';
    }
    var TYPE_KEY = { '천간합': 'typeStemHe', '천간충': 'typeStemClash', '삼합': 'typeSamhap', '반합': 'typeBanhap', '육합': 'typeHe6', '육충': 'typeClash', '형': 'typeHyeong', '삼형': 'typeSamhyeong', '자형': 'typeJahyeong', '파': 'typePa', '해': 'typeHae' };
    var TYPE_CLS = { '천간합': 'he', '삼합': 'he', '반합': 'he', '육합': 'he', '천간충': 'clash', '육충': 'clash', '형': 'hyeong', '삼형': 'hyeong', '자형': 'hyeong', '파': 'pa', '해': 'hae' };
    var hcChips = mr.hapchung.items.map(function (it) {
      var tname = ui[TYPE_KEY[it.type]] || it.type;
      var elemTxt = it.elem ? ' (' + E(it.elem) + ')' : '';
      return '<span class="hc-chip hc-' + (TYPE_CLS[it.type] || 'he') + '" data-type="' + esc(it.type) + '">' + esc(tname) + ' <b>' + esc(it.code) + '</b>' + esc(elemTxt) + '</span>';
    }).join('');
    var hcHtml = hcChips || '<p class="mr-empty">' + esc(ui.hapchungNone || '') + '</p>';
    var mode = state.roastMode === 'classic' ? 'classic' : 'roast';
    var hcBasis = mr.basis === '4pillar' ? ui.hapchungBasis4 : ui.hapchungBasis3;
    return '' +
      '<section class="card myeongri-card" id="myeongriCard" data-geuk="' + esc(g.key) + '" data-level="' + esc(lv.level) + '" data-strength-score="' + lv.score + '" data-deuk="' + (lv.deukryeong ? 1 : 0) + '-' + (lv.deukji ? 1 : 0) + '-' + (lv.deukse ? 1 : 0) + '" data-hc="' + esc(mr.hapchung.items.map(function (x) { return x.type + ':' + x.code; }).join('|')) + '">' +
        '<div class="mr-head">' +
          '<div class="card-head"><h2 class="card-title">' + esc(ui.myeongriTitle || '') + '<span class="hanja">' + esc(ui.myeongriSub || '') + '</span></h2></div>' +
          '<div class="roast-mode" role="group" aria-label="' + esc(ui.modeGroup || '') + '">' +
            '<button type="button" class="rm-btn' + (mode === 'classic' ? ' is-on' : '') + '" data-roast-mode="classic" aria-pressed="' + (mode === 'classic' ? 'true' : 'false') + '">' + esc(ui.modeClassic || '') + '</button>' +
            '<button type="button" class="rm-btn rm-btn-hot' + (mode === 'roast' ? ' is-on' : '') + '" data-roast-mode="roast" aria-pressed="' + (mode === 'roast' ? 'true' : 'false') + '">' + esc(ui.modeRoast || '') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="mr-grid">' +
          '<div class="mr-block mr-strength">' +
            '<div class="mr-k">' + esc(ui.strengthTitle || '') + '</div>' +
            '<div class="mr-lv-row"><b class="mr-level">' + esc(lvName) + '</b><span class="mr-score"><b>' + lv.score + '</b><small>' + esc(ui.strengthUnit || '') + '</small></span></div>' +
            '<div class="mr-bar"><i style="width:' + Math.max(4, Math.min(100, lv.score)) + '%"></i></div>' +
            '<p class="mr-tag">' + esc(lvTag) + '</p>' +
            '<div class="mr-badges">' + badge(lv.deukryeong, ui.deukryeong) + badge(lv.deukji, ui.deukji) + badge(lv.deukse, ui.deukse) + '</div>' +
            '<p class="mr-note">' + esc(fmt(ui.supportLine || '', { s: lv.support, o: lv.oppose })) + '</p>' +
          '</div>' +
          '<div class="mr-block mr-geuk">' +
            '<div class="mr-k">' + esc(ui.geukTitle || '') + '</div>' +
            '<div class="mr-geuk-row"><b class="mr-geuk-name">' + esc(geukName) + '</b><span class="mr-geuk-hanja">' + esc(g.hanja || '') + '</span></div>' +
            '<p class="mr-geuk-basis">' + esc(B.texts.geukBasis) + '</p>' +
            '<p class="mr-geuk-status ' + (g.status === 'warn' ? 'is-warn' : 'is-ok') + '">' + esc(B.texts.geukStatus) + '</p>' +
          '</div>' +
          '<div class="mr-block mr-yong">' +
            '<div class="mr-k">' + esc(ui.yongTitle || '') + '</div>' +
            '<div class="mr-tri">' +
              '<span class="mr-elem is-yong e-' + y.yongsin + '"><i>' + esc(ui.yongLabel || '') + '</i><b>' + esc(E(y.yongsin)) + '</b></span>' +
              '<span class="mr-elem e-' + y.huisin + '"><i>' + esc(ui.huiLabel || '') + '</i><b>' + esc(E(y.huisin)) + '</b></span>' +
              '<span class="mr-elem e-' + y.gisin + '"><i>' + esc(ui.giLabel || '') + '</i><b>' + esc(E(y.gisin)) + '</b></span>' +
            '</div>' +
            '<p class="mr-yong-reason">' + esc(B.texts.yongReason) + '</p>' +
            '<p class="mr-johu"><b>' + esc(ui.johuTitle || '') + '</b> ' + esc(B.texts.johu) + '</p>' +
          '</div>' +
          '<div class="mr-block mr-hapchung">' +
            '<div class="mr-k">' + esc(ui.hapchungTitle || '') + '</div>' +
            '<div class="mr-hc-chips">' + hcHtml + '</div>' +
            '<p class="mr-note">' + esc(hcBasis || '') + '</p>' +
          '</div>' +
        '</div>' +
        '<p class="mr-limit">' + esc(B.texts.limit) + '</p>' +
      '</section>';
  }

  function roastRowsHtml(obj, ui) {
    return '<div class="ri-row ri-geo"><b>' + esc(ui.geoLabel || '') + '</b><p>' + esc(obj.geo) + '</p></div>' +
      '<div class="ri-row ri-act"><b>' + esc(ui.actLabel || '') + '</b><p>' + esc(obj.act) + '</p></div>' +
      '<div class="ri-row ri-boom"><b>' + esc(ui.roastLabel || '') + '</b><p>' + esc(obj.roast) + '</p></div>';
  }

  function roastBlockHtml(c) {
    var R = window.UnmyeongRoast; if (!R) return '';
    var B = R.build(c, state.lang), ui = B.ui;
    var personaHtml = B.persona.map(function (p, i) {
      return '<article class="roast-item" data-key="' + p.key + '">' +
        '<div class="ri-head"><span class="ri-num" aria-hidden="true">' + pad2(i + 1) + '</span><h4 class="ri-title">' + esc(p.title) + '</h4></div>' +
        roastRowsHtml(p, ui) + '</article>';
    }).join('');
    var top5Html = B.top5.map(function (t) {
      return '<li class="rt5-item" data-code="' + esc(t.code) + '"><span class="rt5-rank" aria-hidden="true">' + t.rank + '</span>' +
        '<div class="rt5-body"><div class="rt5-tag">' + esc(t.tag) + '</div><p class="rt5-text">' + esc(t.text) + '</p></div></li>';
    }).join('');
    var trio = B.trio;
    var trioHtml = ['stubborn', 'tired', 'hiddenFlaw'].map(function (k) {
      var t = trio[k];
      return '<article class="roast-item trio-item" data-key="' + k + '"><div class="ri-head"><span class="ri-num" aria-hidden="true">' + (k === 'stubborn' ? '✊' : k === 'tired' ? '😮‍💨' : '🫥') + '</span><h4 class="ri-title">' + esc(t.title) + '</h4></div>' + roastRowsHtml(t, ui) + '</article>';
    }).join('');
    var L = B.love, F = B.final;
    return '' +
      '<div class="roast-block" id="roastBlock">' +
        '<section class="roast-hero" id="roastHero">' +
          '<div class="rh-flame" aria-hidden="true">🔥</div>' +
          '<div class="rh-body"><p class="rh-eyebrow">' + esc(ui.roastEyebrow || '') + '</p>' +
            '<h2 class="roast-heading">' + esc(ui.roastTitle || '') + '</h2>' +
            '<p class="rh-warn"><b>' + esc(ui.roastWarnTitle || '') + '</b> ' + esc(ui.roastWarnBody || '') + '</p>' +
            '<span class="roast-badge">' + esc(ui.roastBadge || '') + '</span>' +
          '</div>' +
        '</section>' +
        '<section class="card roast-card" id="roastPersona">' +
          '<div class="card-head"><h2 class="card-title">' + esc(ui.personaTitle || '') + '<span class="hanja">' + esc(ui.personaSub || '') + '</span></h2></div>' +
          '<div class="roast-list">' + personaHtml + '</div>' +
        '</section>' +
        '<section class="card roast-card" id="roastTop5">' +
          '<div class="card-head"><h2 class="card-title">' + esc(ui.top5Title || '') + '<span class="hanja">' + esc(ui.top5Sub || '') + '</span></h2></div>' +
          '<ol class="rt5-list">' + top5Html + '</ol>' +
        '</section>' +
        '<section class="card roast-card" id="roastTrio">' +
          '<div class="card-head"><h2 class="card-title">' + esc(ui.trioTitle || '') + '</h2></div>' +
          '<div class="roast-list">' + trioHtml + '</div>' +
        '</section>' +
        '<section class="card roast-card roast-love" id="roastLove">' +
          '<div class="card-head"><h2 class="card-title">💔 ' + esc(ui.loveTitle || '') + '<span class="hanja">' + esc(ui.loveSub || '') + '</span></h2></div>' +
          '<div class="rl-pair">' +
            '<div class="rl-box rl-attract"><b>💘 ' + esc(ui.loveAttract || '') + '</b><p>' + esc(L.attract) + '</p></div>' +
            '<div class="rl-box rl-match"><b>💍 ' + esc(ui.loveMatch || '') + '</b><p>' + esc(L.match) + '</p></div>' +
          '</div>' +
          '<p class="rl-spouse">' + esc(L.spouseLine) + '</p>' +
          '<article class="roast-item" data-key="pattern"><div class="ri-head"><span class="ri-num" aria-hidden="true">💞</span><h4 class="ri-title">' + esc(ui.lovePatternTitle || '') + ' — <em class="rl-pat">' + esc(L.pattern.name) + '</em></h4></div>' + roastRowsHtml(L.pattern, ui) + '</article>' +
          '<article class="roast-item" data-key="repeat"><div class="ri-head"><span class="ri-num" aria-hidden="true">🔁</span><h4 class="ri-title">' + esc(ui.loveRepeatTitle || '') + '</h4></div>' + roastRowsHtml(L.repeat, ui) + '</article>' +
          '<article class="roast-item" data-key="social"><div class="ri-head"><span class="ri-num" aria-hidden="true">🗯</span><h4 class="ri-title">' + esc(ui.loveSocialTitle || '') + '</h4></div>' + roastRowsHtml(L.social, ui) + '</article>' +
          '<div class="rl-habit"><b>🛠 ' + esc(ui.loveHabitTitle || '') + '</b><p>' + esc(L.habit) + '</p></div>' +
        '</section>' +
        '<section class="card roast-card roast-final" id="roastFinal">' +
          '<div class="card-head"><h2 class="card-title">📌 ' + esc(ui.finalTitle || '') + '<span class="hanja">' + esc(ui.finalSub || '') + '</span></h2></div>' +
          '<p class="rf-summary">' + esc(F.summary) + '</p>' +
          '<div class="rf-block rf-pros"><h4 class="rf-h">✦ ' + esc(ui.prosTitle || '') + '</h4><ol class="rf-list">' + F.pros.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></div>' +
          '<div class="rf-block rf-cons"><h4 class="rf-h">☠ ' + esc(ui.consTitle || '') + '</h4><ol class="rf-list">' + F.cons.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></div>' +
          '<div class="rf-block rf-fixes"><h4 class="rf-h">🧰 ' + esc(ui.fixesTitle || '') + '</h4><ol class="rf-list rf-fixlist">' + F.fixes.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></div>' +
          '<div class="rf-sentence"><span class="rf-sent-k">🔥 ' + esc(ui.sentenceTitle || '') + '</span><p class="rf-sent">' + esc(F.sentence) + '</p></div>' +
          '<button type="button" class="rf-save" id="roastSaveBtn">' + esc(ui.saveBtn || '') + '</button>' +
        '</section>' +
      '</div>';
  }

  function chartTabHtml(c) {
    var u = ui();
    var order = c.pillars.hour ? ['hour', 'day', 'month', 'year'] : ['day', 'month', 'year'];
    var pillars = '<div class="pillars' + (order.length === 3 ? ' three' : '') + '">' + order.map(function (k, i) { return pillarColumn(c.pillars[k], k, i); }).join('') + '</div>';
    var note = c.pillars.hour ? '' : '<p class="unknown-note">⏳ ' + esc(u.timeUnknownNote) + '</p>';
    return '' +
      (V15 ? V15.precBarHtml(c) : '') +
      '<div class="chart-layout">' +
        '<section class="card chart-card" id="chartCard"><span class="card-wm" aria-hidden="true"></span>' +
          '<div class="card-head"><h2 class="card-title">' + esc(u.chartTitle) + '<span class="hanja">' + esc(u.chartSub) + '</span></h2>' +
          '<span class="card-sub">' + esc(u.dayMaster) + ' ' + c.dayGan + ' ' + esc(ganRead(c.dayGan)) + ' · ' + esc(elemName(c.dayElem)) + '</span></div>' +
          pillars + note +
          (window.UnmyeongAsk ? window.UnmyeongAsk.jumpHtml(state.lang) : '') +
        '</section>' +
        myeongriCardHtml(c) +
        (state.roastMode === 'classic' ? '' : roastBlockHtml(c)) +
        traitsHtml(c) +
        g60Html(c) +
        sinsalHtml(c) +
        '<section class="card balance-card" id="balanceCard">' +
          '<div class="card-head"><h2 class="card-title">' + esc(u.elementBalance) + '</h2><span class="card-sub">' + c.totalChars + esc(u.chars) + '</span></div>' +
          balanceHtml(c) +
        '</section>' +
        elemDeepHtml(c) +
        '<section class="card energy-card e-' + c.analysis.yongsin + '" id="energyCard">' +
          '<div class="card-head"><h2 class="card-title">' + esc(u.neededEnergy) + '</h2><span class="card-sub">' + esc(D().elems[c.analysis.yongsin].key) + '</span></div>' +
          energyHtml(c) +
        '</section>' +
        tenGodHtml(c) +
        careerLeakHtml(c) +
        '<div class="section-head"><h2 class="section-title">' + esc(u.deepReading) + '</h2><span class="section-sub">' + esc(u.deepReadingSub) + '</span></div>' +
        '<div class="advice-grid">' + readingCardsHtml(c) + '</div>' +
        fortunesHtml(c) +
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

  /* ---------- 2027 정미년 상세 리포트 (상·하반기 · 분기별 · 4대 영역) ---------- */
  function y27ReportHtml(c) {
    var L = det().labels || {}, YD = det().y27 || {}, u = ui();
    var p = S.year2027Plan(c), h = p.halves;
    function mTag(m) { return fmt(u.monthLabelFmt, { n: m }); }
    function toneLabel(t) { return t === 'strong' ? L.toneStrong : t === 'caution' ? L.toneCaution : L.toneSteady; }
    function halfCard(k, score, tone) {
      var cls = tone === 'strong' ? 'ok' : tone === 'caution' ? 'warn' : 'mid';
      var txt = (((YD.halves || {})[k] || {})[tone]) || '';
      return '<div class="half-card half-' + cls + '" data-half="' + k + '" data-tone="' + tone + '">' +
        '<div class="hc-head"><b>' + esc(k === 'h1' ? L.half1 : L.half2) + '</b><span class="hc-tone">' + esc(toneLabel(tone) || '') + '</span></div>' +
        '<div class="hc-score"><b>' + score + '</b><small>' + esc(u.scoreUnit || '') + '</small></div>' +
        '<div class="hc-bar"><i style="width:' + score + '%"></i></div>' +
        '<p class="hc-text">' + esc(txt) + '</p>' +
      '</div>';
    }
    var compareTpl = (((YD.halves || {}).compare || {})[h.trend]) || '';
    var compareTxt = fmt(compareTpl, { h1: h.h1, h2: h.h2, d: Math.abs(h.diff) });
    var qHtml = p.quarters.map(function (q) {
      var season = (YD.quarterSeasons || [])[q.q] || '';
      var groupTxt = fmt((YD.quarterGroups || {})[q.group] || '', { group: groupLabel(q.group) });
      var ms = q.months.slice().sort(function (x, y) { return x.monthNum - y.monthNum; });
      var chips = ms.map(function (m) {
        var cls = (m.clash || m.harm) ? ' is-warn' : (m.score >= 72 ? ' is-good' : '');
        return '<span class="qm-chip' + cls + '" data-month="' + m.monthNum + '" data-score="' + m.score + '" data-gz="' + m.ganZhi + '"><b>' + esc(mTag(m.monthNum)) + '</b><i>' + m.ganZhi + '</i><em>' + m.score + '</em></span>';
      }).join('');
      var toneCls = q.tone === 'strong' ? 'ok' : q.tone === 'caution' ? 'warn' : 'mid';
      var extra = [];
      if (q.clash) extra.push(YD.clashLine || '');
      else if (q.harm) extra.push(YD.harmLine || '');
      if (q.tone === 'strong') extra.push(YD.toneLineStrong || '');
      else if (q.tone === 'caution') extra.push(YD.toneLineCaution || '');
      var goodTxt = esc(mTag(q.good.monthNum)) + ' (' + q.good.ganZhi + ' · ' + q.good.score + ')';
      var warnTxt = esc(mTag(q.warn.monthNum)) + ' (' + q.warn.ganZhi + ' · ' + q.warn.score + ')';
      return '<article class="q-card q-' + toneCls + '" data-q="' + (q.q + 1) + '" data-group="' + q.group + '" data-avg="' + q.avg + '">' +
        '<div class="q-head"><h3 class="q-name">' + esc((L.qNames || [])[q.q] || '') + '</h3><span class="q-tone">' + esc(toneLabel(q.tone) || '') + '</span><span class="q-avg">' + esc(L.qAvg || '') + ' <b>' + q.avg + '</b></span></div>' +
        '<div class="qm-row">' + chips + '</div>' +
        '<p class="q-season">' + esc(season) + '</p>' +
        '<p class="q-text">' + esc(groupTxt) + '</p>' +
        (extra.length && extra.join('').trim() ? '<p class="q-extra">' + esc(extra.join(' ').trim()) + '</p>' : '') +
        '<div class="q-marks">' +
          '<div class="q-mark good"><span>✦ ' + esc(L.qGood || '') + '</span><b>' + goodTxt + '</b></div>' +
          '<div class="q-mark warn"><span>⚠ ' + esc(L.qWarn || '') + '</span><b>' + warnTxt + '</b></div>' +
        '</div>' +
      '</article>';
    }).join('');
    var er = S.elemRank(c), yf = S.yearFortune(c, 2027);
    var areaVars = { yong: elemName(c.analysis.yongsin), strong: elemName(er.strong), weak: elemName(er.weak), yg: tenGodName(yf.ganSS), zg: tenGodName(yf.zhiSS) };
    var areaDefs = [['wealth', '💰', L.areaWealth], ['work', '⚒', L.areaWork], ['love', '❤', L.areaLove], ['health', '🩺', L.areaHealth]];
    var areasHtml = areaDefs.map(function (d) {
      var lv = p.areas[d[0]] || 'neutral';
      var txt = fmt((((YD.areas || {})[d[0]] || {})[lv]) || '', areaVars);
      var lvLbl = lv === 'good' ? L.lvlGood : lv === 'caution' ? L.lvlCaution : L.lvlNeutral;
      return '<article class="area-card area-' + lv + '" data-area="' + d[0] + '" data-level="' + lv + '">' +
        '<div class="ar-head"><span class="ar-ico" aria-hidden="true">' + d[1] + '</span><h3>' + esc(d[2] || '') + '</h3><span class="ar-lv">' + esc(lvLbl || '') + '</span></div>' +
        '<p>' + esc(txt) + '</p></article>';
    }).join('');
    return '<section class="card r27-card" id="y27ReportCard" data-h1="' + h.h1 + '" data-h2="' + h.h2 + '" data-trend="' + h.trend + '">' + secHeadHtml(L.r27Title, L.r27Sub) +
      '<div class="subhead"><span class="sh-ico">⚖</span>' + esc(L.halfTitle || '') + '</div>' +
      '<div class="half-grid">' + halfCard('h1', h.h1, h.tone1) + halfCard('h2', h.h2, h.tone2) + '</div>' +
      '<p class="half-compare">' + esc(compareTxt) + '</p>' +
      '<div class="subhead"><span class="sh-ico">🗓</span>' + esc(L.quartersTitle || '') + '</div>' +
      '<div class="q-grid">' + qHtml + '</div>' +
      cal12Html(c) +
      '<div class="subhead"><span class="sh-ico">🧭</span>' + esc(L.areasTitle || '') + '</div>' +
      '<div class="area-grid">' + areasHtml + '</div>' +
    '</section>';
  }

  /* ---------- 현재 10년 대운 심층 해석 ---------- */
  function dayunDeepHtml(c) {
    var L = det().labels || {}, DD = det().dayun || {};
    var p = S.dayunPlan(c); if (!p) return '';
    var vars = { gz: p.ganZhi, a1: p.startAge, a2: p.endAge, y1: p.startYear, y2: p.endYear, age: p.next ? p.next.age : '', year: p.next ? p.next.year : '', n: p.yearsLeft, gzNext: p.next ? p.next.ganZhi : '', god: tenGodName(p.ganSS), yong: elemName(c.analysis.yongsin), strong: elemName(S.elemRank(c).strong), weak: elemName(S.elemRank(c).weak) };
    var favLbl = p.fav === 'good' ? (L.dyFavGood || '') : p.fav === 'bad' ? (L.dyFavBad || '') : (L.dyFavMid || '');
    var season = fmt((DD.seasons || {})[p.group] || '', vars);
    var push = fmt((DD.push || {})[p.group] || '', vars);
    var drop = fmt((DD.drop || {})[p.group] || '', vars);
    var favorLine = fmt((DD.favor || {})[p.fav] || '', vars);
    var nextBlock = p.next ? '<div class="dd-block dd-next"><div class="dd-k">⏭ ' + esc(L.dyNext || '') + '</div><p class="dd-next-line">' + esc(fmt(L.dyNextFmt || '', vars)) + '</p><p class="dd-text">' + esc(fmt((DD.next || {})[p.next.group] || '', vars)) + '</p></div>' : '';
    return '<section class="card dayun-deep-card" id="dayunDeepCard" data-gz="' + p.ganZhi + '" data-group="' + p.group + '" data-fav="' + p.fav + '">' +
      secHeadHtml(L.dyTitle, L.dySub) +
      '<div class="dd-top"><span class="dd-gz">' + p.ganZhi + '</span><div class="dd-meta">' +
        '<span class="dd-pill">' + esc(tenGodName(p.ganSS)) + ' · ' + esc(tenGodName(p.zhiSS)) + '</span>' +
        '<span class="dd-pill dd-fav dd-fav-' + p.fav + '">' + esc(favLbl) + '</span>' +
        '<span class="dd-range">' + esc(fmt(L.dyRangeFmt || '', vars)) + '</span>' +
        (p.yearsLeft > 0 ? '<span class="dd-left">' + esc(fmt(L.dyLeftFmt || '{n}', { n: p.yearsLeft })) + '</span>' : '') +
      '</div></div>' +
      (p.isPre ? '<p class="dd-pre">' + esc(L.dyPreNote || '') + '</p>' : '') +
      '<p class="dd-favor">' + esc(favorLine) + '</p>' +
      '<div class="dd-grid">' +
        '<div class="dd-block"><div class="dd-k">🌿 ' + esc(L.dySeason || '') + '</div><p class="dd-text">' + esc(season) + '</p></div>' +
        '<div class="dd-block dd-push"><div class="dd-k">🚀 ' + esc(L.dyPush || '') + '</div><p class="dd-text">' + esc(push) + '</p></div>' +
        '<div class="dd-block dd-drop"><div class="dd-k">🪓 ' + esc(L.dyDrop || '') + '</div><p class="dd-text">' + esc(drop) + '</p></div>' +
        nextBlock +
      '</div>' +
    '</section>';
  }

  function yunTabHtml(c) {
    var u = ui();
    var dy = c.daYun;
    var items = dy.list.map(function (d) {
      var now = d.index === dy.currentIndex;
      return '<div class="dy-item' + (now ? ' is-now' : '') + '" data-index="' + d.index + '" data-gz="' + d.ganZhi + '">' +
        (now ? '<span class="dy-now-tag">' + esc(u.daYunNow) + '</span>' : '') +
        '<div class="dy-gz e-' + d.ganElem + '">' + d.gan + d.zhi + '</div>' +
        '<div class="dy-ko">' + esc(ganRead(d.gan)) + (state.lang === 'ko' ? '·' : ' · ') + esc(zhiRead(d.zhi)) + '</div>' +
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
          '<div class="ring-side"><div class="gz-big">' + f.ganZhi + '<small>' + esc(elemName(f.ganElem)) + ' · ' + esc(elemName(f.zhiElem)) + '</small></div>' +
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
            '<div class="tm-gz">' + tf.ganZhi + ' <small style="font-size:12px;color:var(--muted)">' + esc(ganRead(tf.gan)) + (state.lang === 'ko' ? '·' : ' · ') + esc(zhiRead(tf.zhi)) + ' · ' + esc(tenGodName(tf.ganSS)) + '</small></div>' +
            '<div class="tm-advice">' + esc(D().ss[tf.ganSS].today) + '</div>' +
          '</div>' +
          '<div class="today-acts">' +
            '<div class="today-act do"><b>' + esc(u.todayDo) + '</b>' + esc(tg.activity) + '</div>' +
            '<div class="today-act avoid"><b>' + esc(u.todayAvoid) + '</b>' + esc(tg.avoid) + '</div>' +
          '</div>' +
        '</div>' +
      '</section>';

    return '<div class="poster-cta"><button type="button" class="btn-primary poster-btn" id="posterBtn"><span class="btn-ico" aria-hidden="true">📸</span><span>' + esc(u.posterBtn) + '</span></button></div>' +
      '<div class="year-grid">' + y27CardHtml(c) + y27ReportHtml(c) + dayunDeepHtml(c) + dayun + (V15 ? V15.daeunGraphHtml(c) : '') + year2027 + today + '</div>';
  }

  /* ======================= 2027 정미년 — 나의 한 장면 (v13 시네마틱) =======================
     사주(일간 오행 5종 · 2027 세운 기운 3종 · 나이대 · 성별)를 결정론적으로 조합해
     "그 사람의 2027년 한 장면"을 일러스트 + 시네마틱 Canvas 애니메이션으로 보여준다.
     v13: 다중 켄번즈 드리프트 + 볼류메트릭 빛줄기 + 회전 혼천의 링 + 오행 5종 풀스케일 FX
          + 丁未 낙관 충격파 시퀀스 + 인터랙티브 3D 패럴랙스 (기운 세기에 따라 밀도·속도 증가)
     · 같은 사람 = 항상 같은 그림·문구·파티클 (Math.random 금지: FNV-1a + mulberry32 고정 시드)
     · prefers-reduced-motion 이면 정적 포스터(1프레임 고정)로 표시하고 애니메이션을 켜지 않는다 */
  var Y27_IMG = {
    목: './assets/y2027-wood.jpg',
    화: './assets/y2027-fire.jpg',
    토: './assets/y2027-earth.jpg',
    금: './assets/y2027-metal.jpg',
    수: './assets/y2027-water.jpg'
  };
  var Y27_IMG_CACHE = {};
  function y27GetImg(elem) {
    if (!Y27_IMG_CACHE[elem]) {
      var im = new Image();
      im.src = Y27_IMG[elem];
      Y27_IMG_CACHE[elem] = im;
    }
    return Y27_IMG_CACHE[elem];
  }
  /* 오행별 시네마틱 팔레트 — 캔버스 FX·혼천의 링·빛줄기 공용 */
  var Y27_THEME = {
    목: { col: '120,214,160', col2: '255,222,140', hot: '236,255,236', beam: '196,236,150' },
    화: { col: '255,116,70', col2: '255,200,110', hot: '255,240,206', beam: '255,176,96' },
    토: { col: '238,196,120', col2: '255,226,160', hot: '255,244,208', beam: '255,220,150' },
    금: { col: '238,236,228', col2: '250,224,170', hot: '255,255,252', beam: '250,238,206' },
    수: { col: '130,184,255', col2: '196,218,255', hot: '240,248,255', beam: '188,214,255' }
  };
  var Y27_ELEM_ARC = ['132,214,160', '255,120,80', '238,196,120', '240,236,224', '140,186,255']; /* 목 화 토 금 수 */
  function fnv1a(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function y27Model(c) {
    var inp = c.input, f = S.yearFortune(c, 2027);
    var elem = c.dayElem;
    var mood = f.score >= 80 ? 'rise' : f.score >= 66 ? 'balance' : 'breakthrough';
    var age = c.daYun.nowAge;
    var band = age < 35 ? 0 : age < 50 ? 1 : age < 63 ? 2 : 3;
    var seed = fnv1a([
      inp.y, inp.m, inp.d,
      inp.hourUnknown ? 'x' : inp.hour, inp.hourUnknown ? 0 : (inp.minute || 0),
      inp.gender, c.dayGan, c.dayZhi,
      c.pillars.month.gan + c.pillars.month.zhi, c.pillars.year.gan + c.pillars.year.zhi
    ].join('|'));
    return { elem: elem, mood: mood, score: f.score, age: age, band: band, seed: seed, f: f };
  }
  function y27Texts(c) {
    var Y = D().y2027, m = y27Model(c);
    return {
      m: m, mood: Y.moods[m.mood],
      title: Y.sceneTitles[m.elem],
      prophet: Y.elemLines[m.elem] + ' ' + Y.moodLines[m.mood],
      keys: [Y.keywords[m.elem][0], Y.keywords[m.elem][1], Y.moodKeyword[m.mood]],
      age: Y.ages[m.band],
      elemName: D().elems[m.elem].name
    };
  }

  /* ---------- 회전하는 오행 혼천의 / 천문 마법진 링 (SVG) ---------- */
  function y27RingSvg() {
    var GANS = '甲乙丙丁戊己庚辛壬癸', ZHIS = '子丑寅卯辰巳午未申酉戌亥';
    var cx = 200, cy = 200, i, d, p0, p1, pp;
    function pt(r, deg) { var a = (deg - 90) * Math.PI / 180; return [(cx + Math.cos(a) * r).toFixed(2), (cy + Math.sin(a) * r).toFixed(2)]; }
    function arc(r, a0, a1) { var s = pt(r, a0), e = pt(r, a1); return 'M' + s[0] + ' ' + s[1] + 'A' + r + ' ' + r + ' 0 ' + ((a1 - a0) > 180 ? 1 : 0) + ' 1 ' + e[0] + ' ' + e[1]; }
    /* A: 바깥 환 — 지지 12각 + 24 눈금 (시계 방향 회전) */
    var A = '<circle cx="200" cy="200" r="190" fill="none" stroke="rgba(255,224,160,.36)" stroke-width="1.2"/>' +
      '<circle cx="200" cy="200" r="183" fill="none" stroke="rgba(255,224,160,.20)" stroke-width="1" stroke-dasharray="2 6"/>';
    for (i = 0; i < 24; i++) {
      d = i * 15; p0 = pt(i % 2 === 0 ? 175 : 181, d); p1 = pt(190, d);
      A += '<line x1="' + p0[0] + '" y1="' + p0[1] + '" x2="' + p1[0] + '" y2="' + p1[1] + '" stroke="rgba(255,224,160,' + (i % 2 === 0 ? '.62' : '.26') + ')" stroke-width="' + (i % 2 === 0 ? '1.5' : '1') + '"/>';
    }
    for (i = 0; i < 12; i++) { pp = pt(159, i * 30); A += '<text class="y27-rg" x="' + pp[0] + '" y="' + pp[1] + '" text-anchor="middle" dominant-baseline="central">' + ZHIS.charAt(i) + '</text>'; }
    /* B: 안쪽 환 — 오행 5색 호 + 천간 10각 + 내원 마름모 (반시계 방향 회전) */
    var B = '';
    for (i = 0; i < 5; i++) {
      var a0 = i * 72 + 8, a1 = i * 72 + 64, col = Y27_ELEM_ARC[i];
      B += '<path d="' + arc(140, a0, a1) + '" fill="none" stroke="rgba(' + col + ',.14)" stroke-width="13" stroke-linecap="round"/>';
      B += '<path d="' + arc(140, a0, a1) + '" fill="none" stroke="rgba(' + col + ',.74)" stroke-width="3" stroke-linecap="round"/>';
      pp = pt(158, (a0 + a1) / 2);
      B += '<circle cx="' + pp[0] + '" cy="' + pp[1] + '" r="3" fill="rgba(' + col + ',.9)"/>';
    }
    B += '<circle cx="200" cy="200" r="124" fill="none" stroke="rgba(255,224,160,.24)" stroke-width="1" stroke-dasharray="5 7"/>';
    for (i = 0; i < 10; i++) { pp = pt(106, i * 36); B += '<text class="y27-rg y27-rg-sm" x="' + pp[0] + '" y="' + pp[1] + '" text-anchor="middle" dominant-baseline="central">' + GANS.charAt(i) + '</text>'; }
    B += '<circle cx="200" cy="200" r="86" fill="none" stroke="rgba(255,224,160,.28)" stroke-width="1.2"/>';
    B += '<rect x="158" y="158" width="84" height="84" rx="3" fill="none" stroke="rgba(255,224,160,.26)" stroke-width="1.2" transform="rotate(45 200 200)"/>';
    B += '<rect x="170" y="170" width="60" height="60" rx="2" fill="none" stroke="rgba(255,224,160,.18)" stroke-width="1" transform="rotate(22.5 200 200)"/>';
    var C = '<circle cx="200" cy="200" r="62" fill="url(#y27CoreG)"/>';
    return '<svg class="y27-ring" viewBox="0 0 400 400" aria-hidden="true" focusable="false">' +
      '<defs><radialGradient id="y27CoreG"><stop offset="0" stop-color="rgba(255,238,196,.92)"/><stop offset=".38" stop-color="rgba(255,200,120,.40)"/><stop offset="1" stop-color="rgba(255,200,120,0)"/></radialGradient></defs>' +
      '<circle cx="200" cy="200" r="197" fill="none" stroke="rgba(255,224,160,.14)" stroke-width="1"/>' +
      '<g class="y27-ring-a">' + A + '</g>' +
      '<g class="y27-ring-b">' + B + '</g>' +
      '<g class="y27-ring-core">' + C + '</g>' +
    '</svg>';
  }

  function y27CardHtml(c) {
    var u = ui(), Y = D().y2027, tx = y27Texts(c), m = tx.m;
    return '<section class="card y27-card" id="year2027Visual" data-elem="' + m.elem + '" data-mood="' + m.mood + '" data-seed="' + m.seed + '" data-ganzhi="' + esc(m.f.ganZhi) + '" aria-label="' + esc(Y.ariaStage) + '">' +
      '<div class="y27-stage" id="y27Stage">' +
        '<div class="y27-bg" aria-hidden="true"><div class="y27-par" id="y27Par"><img id="y27Img" src="' + Y27_IMG[m.elem] + '" alt="" decoding="async"></div></div>' +
        '<div class="y27-scrim" aria-hidden="true"></div>' +
        '<canvas class="y27-fx" id="y27Canvas" aria-hidden="true"></canvas>' +
        '<div class="y27-ring-wrap" aria-hidden="true"><div class="y27-ring-pos" id="y27RingPar">' + y27RingSvg() + '</div></div>' +
        '<div class="y27-aura" aria-hidden="true"></div>' +
        '<div class="y27-content">' +
          '<div class="y27-top">' +
            '<span class="y27-chip y27-chip-elem">' + esc(tx.elemName) + '</span>' +
            '<span class="y27-chip y27-chip-mood">' + esc(tx.mood.label) + '</span>' +
            '<span class="y27-chip y27-chip-score">' + esc(u.yearScoreLabel) + ' <b>' + m.score + '</b></span>' +
          '</div>' +
          '<div class="y27-bottom">' +
            '<p class="y27-kicker">' + esc(Y.badge) + '</p>' +
            '<h3 class="y27-title">' + esc(tx.title) + '</h3>' +
            '<p class="y27-age">' + esc(tx.age) + '</p>' +
            '<p class="y27-moodtag">✦ ' + esc(tx.mood.tag) + '</p>' +
            '<p class="y27-prophecy">' + esc(tx.prophet) + '</p>' +
            '<div class="y27-keys">' + tx.keys.map(function (k) { return '<span class="y27-key">' + esc(k) + '</span>'; }).join('') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="y27-veil" aria-hidden="true"></div>' +
        '<div class="y27-shimmer" aria-hidden="true"></div>' +
        '<div class="y27-flash" aria-hidden="true"></div>' +
        '<div class="y27-shock" aria-hidden="true"><i></i><i></i></div>' +
        '<span class="y27-seal" aria-hidden="true"><span>丁未</span></span>' +
        '<div class="y27-actions">' +
          '<button type="button" class="y27-btn" id="y27Replay"><span aria-hidden="true">▶</span> ' + esc(Y.replay) + '</button>' +
          '<button type="button" class="y27-btn" id="y27Save"><span aria-hidden="true">📸</span> ' + esc(Y.save) + '</button>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* ---------- 스프라이트 캐시 (매 프레임 그라디언트 생성 금지 → 60fps) ---------- */
  var Y27_SPR_CACHE = {};
  function y27Sprite(key, w, h, draw) {
    if (Y27_SPR_CACHE[key]) return Y27_SPR_CACHE[key];
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); draw(x, w, h);
    Y27_SPR_CACHE[key] = c; return c;
  }
  function y27GlowSpr(rgb) {
    return y27Sprite('glow|' + rgb, 64, 64, function (x) {
      var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(' + rgb + ',1)');
      g.addColorStop(0.28, 'rgba(' + rgb + ',.62)');
      g.addColorStop(0.62, 'rgba(' + rgb + ',.16)');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    });
  }
  function y27BeamSpr(rgb) {
    return y27Sprite('beam|' + rgb, 96, 256, function (x, w, h) {
      var g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(' + rgb + ',.9)'); g.addColorStop(0.4, 'rgba(' + rgb + ',.3)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.globalCompositeOperation = 'destination-in';
      var h2 = x.createLinearGradient(0, 0, w, 0);
      h2.addColorStop(0, 'rgba(0,0,0,0)'); h2.addColorStop(0.5, 'rgba(0,0,0,1)'); h2.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = h2; x.fillRect(0, 0, w, h);
    });
  }
  function y27BladeSpr(rgb) {
    return y27Sprite('blade|' + rgb, 256, 64, function (x, w, h) {
      var g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(0.44, 'rgba(' + rgb + ',.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.98)'); g.addColorStop(0.56, 'rgba(' + rgb + ',.55)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.globalCompositeOperation = 'destination-in';
      var h2 = x.createLinearGradient(0, 0, w, 0);
      h2.addColorStop(0, 'rgba(0,0,0,0)'); h2.addColorStop(0.18, 'rgba(0,0,0,.9)'); h2.addColorStop(0.82, 'rgba(0,0,0,.9)'); h2.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = h2; x.fillRect(0, 0, w, h);
    });
  }
  function y27StarSpr(rgb) {
    return y27Sprite('star|' + rgb, 96, 96, function (x, w, h) {
      var c = w / 2;
      var g = x.createRadialGradient(c, c, 0, c, c, c);
      g.addColorStop(0, 'rgba(' + rgb + ',.85)'); g.addColorStop(0.4, 'rgba(' + rgb + ',.22)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
      x.fillStyle = g; x.beginPath(); x.arc(c, c, c, 0, 6.2832); x.fill();
      x.fillStyle = 'rgba(255,255,255,.96)';
      x.beginPath();
      for (var i = 0; i < 8; i++) {
        var a = i * Math.PI / 4 - Math.PI / 2, rr2 = i % 2 === 0 ? c * 0.9 : c * 0.09;
        var px = c + Math.cos(a) * rr2, py = c + Math.sin(a) * rr2;
        if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
      }
      x.closePath(); x.fill();
    });
  }
  function y27LeafSpr(a, b) {
    return y27Sprite('leaf|' + a + '|' + b, 64, 40, function (x, w, h) {
      var cy = h / 2, g = x.createLinearGradient(6, cy, w - 6, cy);
      g.addColorStop(0, a); g.addColorStop(1, b);
      x.fillStyle = g;
      x.beginPath(); x.moveTo(6, cy); x.quadraticCurveTo(w / 2, 2, w - 6, cy); x.quadraticCurveTo(w / 2, h - 2, 6, cy); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(30,74,52,.5)'; x.lineWidth = 1.6;
      x.beginPath(); x.moveTo(8, cy); x.lineTo(w - 8, cy); x.stroke();
    });
  }

  /* ---------- 대각선 볼류메트릭 빛줄기 (고정 시드 → 재현 가능) ---------- */
  function y27Rays(seed) {
    var rnd = mulberry32((seed ^ 0x7A11) >>> 0), arr = [];
    for (var i = 0; i < 5; i++) {
      arr.push({ x: 0.06 + (i + rnd() * 0.6) / 4.8 * 0.88, a: -0.44 + rnd() * 0.88, w: 0.10 + rnd() * 0.15, ph: rnd() * 6.2832, sp: 0.6 + rnd() * 0.9, al: 0.7 + rnd() * 0.5 });
    }
    return arr;
  }
  function y27DrawRays(ctx, W, H, rgb, rays, tt, mul) {
    var beam = y27BeamSpr(rgb);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < rays.length; i++) {
      var r = rays[i];
      var ang = r.a + Math.sin(tt * 0.22 * r.sp + r.ph) * 0.07;
      var bx = (r.x + Math.sin(tt * 0.17 * r.sp + r.ph * 1.3) * 0.03) * W;
      var ww = r.w * W * (0.9 + 0.15 * Math.sin(tt * 0.3 + r.ph));
      var al = (0.17 + 0.11 * Math.sin(tt * 0.45 * r.sp + r.ph)) * r.al * (mul || 1);
      if (al <= 0.004) continue;
      ctx.save(); ctx.translate(bx, -H * 0.06); ctx.rotate(ang); ctx.globalAlpha = Math.min(1, al);
      ctx.drawImage(beam, -ww / 2, 0, ww, H * 1.18);
      ctx.restore();
    }
    ctx.restore();
  }

  /* ---------- 스냅샷용 혼천의 링 (정지 각도) ---------- */
  function y27DrawRingCanvas(ctx, cx, cy, R, rotA, rotB) {
    var GANS = '甲乙丙丁戊己庚辛壬癸', ZHIS = '子丑寅卯辰巳午未申酉戌亥';
    function pt(r, deg) { var a = (deg - 90) * Math.PI / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,224,160,.34)'; ctx.lineWidth = Math.max(1.5, R * 0.008);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,224,160,.20)'; ctx.setLineDash([R * 0.012, R * 0.04]); ctx.lineWidth = Math.max(1.2, R * 0.006);
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.963, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rotA * Math.PI / 180); ctx.translate(-cx, -cy);
    for (var i = 0; i < 24; i++) {
      var d = i * 15, major = i % 2 === 0, p0 = pt(R * (major ? 0.92 : 0.95), d), p1 = pt(R, d);
      ctx.strokeStyle = 'rgba(255,224,160,' + (major ? '.62' : '.26') + ')'; ctx.lineWidth = major ? R * 0.011 : R * 0.006;
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,232,186,.82)'; ctx.font = '700 ' + Math.round(R * 0.13) + 'px ' + FONT_SERIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var j = 0; j < 12; j++) { var pp = pt(R * 0.84, j * 30); ctx.fillText(ZHIS.charAt(j), pp[0], pp[1]); }
    ctx.restore();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rotB * Math.PI / 180); ctx.translate(-cx, -cy);
    for (var k = 0; k < 5; k++) {
      var a0 = (k * 72 + 8 - 90) * Math.PI / 180, a1 = (k * 72 + 64 - 90) * Math.PI / 180;
      var col = Y27_ELEM_ARC[k];
      ctx.strokeStyle = 'rgba(' + col + ',.15)'; ctx.lineWidth = R * 0.07; ctx.beginPath(); ctx.arc(cx, cy, R * 0.735, a0, a1); ctx.stroke();
      ctx.strokeStyle = 'rgba(' + col + ',.74)'; ctx.lineWidth = R * 0.016; ctx.beginPath(); ctx.arc(cx, cy, R * 0.735, a0, a1); ctx.stroke();
      var dm = (a0 + a1) / 2;
      ctx.fillStyle = 'rgba(' + col + ',.9)'; ctx.beginPath(); ctx.arc(cx + Math.cos(dm) * R * 0.83, cy + Math.sin(dm) * R * 0.83, R * 0.018, 0, 6.2832); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,224,160,.24)'; ctx.lineWidth = Math.max(1.2, R * 0.006); ctx.setLineDash([R * 0.026, R * 0.036]);
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.65, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,232,186,.68)'; ctx.font = '700 ' + Math.round(R * 0.096) + 'px ' + FONT_SERIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var m2 = 0; m2 < 10; m2++) { var pm = pt(R * 0.565, m2 * 36); ctx.fillText(GANS.charAt(m2), pm[0], pm[1]); }
    ctx.strokeStyle = 'rgba(255,224,160,.28)'; ctx.lineWidth = Math.max(1.2, R * 0.007);
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.45, 0, 6.2832); ctx.stroke();
    var dR = R * 0.45 * 0.72; ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4); ctx.strokeRect(-dR, -dR, dR * 2, dR * 2); ctx.restore();
    ctx.restore();
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.42);
    g.addColorStop(0, 'rgba(255,236,190,.55)'); g.addColorStop(0.4, 'rgba(255,200,120,.22)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 0.42, 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  /* ---------- 2027 장면 스냅샷 (1080×1350 PNG) — 혼천의 링·빛줄기·파티클 합성 ---------- */
  function y27Snapshot(c) {
    var Y = D().y2027, tx = y27Texts(c);
    var CW = 1080, CH = 1350;
    var cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#0b0a10'; ctx.fillRect(0, 0, CW, CH);
    var im = y27GetImg(tx.m.elem);
    if (im && im.complete && im.naturalWidth) {
      var s = Math.max(CW / im.naturalWidth, CH / im.naturalHeight) * 1.1;
      var dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      ctx.drawImage(im, (CW - dw) / 2, (CH - dh) * 0.42, dw, dh);
    }
    var live = document.getElementById('y27Canvas');
    var hasLive = !!(live && live.width > 2 && live.height > 2);
    if (hasLive) {
      try { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.95; ctx.drawImage(live, 0, 0, CW, CH); ctx.restore(); } catch (e) { hasLive = false; }
    }
    if (!hasLive) y27DrawRays(ctx, CW, CH, (Y27_THEME[tx.m.elem] || Y27_THEME['목']).beam, y27Rays(tx.m.seed), 3.4, 1.3);
    /* 혼천의 링 (정지 각도) — 파티클 위에 합성 */
    y27DrawRingCanvas(ctx, CW / 2, CH * 0.41, CW * 0.43, -12, 16);
    var g = ctx.createLinearGradient(0, 0, 0, CH);
    g.addColorStop(0, 'rgba(8,6,12,.52)'); g.addColorStop(0.24, 'rgba(8,6,12,.06)'); g.addColorStop(0.46, 'rgba(8,6,12,.14)');
    g.addColorStop(0.62, 'rgba(8,6,12,.62)'); g.addColorStop(0.8, 'rgba(8,6,12,.90)'); g.addColorStop(1, 'rgba(6,5,10,.96)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
    /* 상단 칩 */
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.font = '800 30px ' + FONT_SANS;
    var chips = [tx.elemName, tx.mood.label, D().ui.yearScoreLabel + ' ' + tx.m.score];
    var x = 64;
    chips.forEach(function (txt, i) {
      var w = ctx.measureText(txt).width + 44;
      rr(ctx, x, 62, w, 58, 29);
      ctx.fillStyle = i === 0 ? 'rgba(255,220,140,.95)' : 'rgba(14,11,18,.62)'; ctx.fill();
      if (i !== 0) { ctx.strokeStyle = 'rgba(255,226,160,.55)'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.fillStyle = i === 0 ? '#1a1206' : '#fbeccd';
      ctx.fillText(txt, x + 22, 92);
      x += w + 16;
    });
    /* 낙관 + 충격파 잔상 */
    ctx.save();
    ctx.strokeStyle = 'rgba(255,224,150,.26)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(CW - 118, 118, 96, 0, 6.2832); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,224,150,.14)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(CW - 118, 118, 126, 0, 6.2832); ctx.stroke();
    ctx.translate(CW - 118, 118); ctx.rotate(-7 * Math.PI / 180);
    ctx.fillStyle = 'rgba(170,44,36,.94)'; rr(ctx, -54, -54, 108, 108, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,220,.85)'; ctx.lineWidth = 4; rr(ctx, -44, -44, 88, 88, 9); ctx.stroke();
    ctx.fillStyle = '#fff4e2'; ctx.textAlign = 'center'; ctx.font = '800 42px ' + FONT_SERIF;
    ctx.fillText('丁', 0, -20); ctx.fillText('未', 0, 22);
    ctx.restore();
    /* 하단 문구 */
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,226,170,.95)'; ctx.font = '800 30px ' + FONT_SANS;
    ctx.fillText(Y.badge, 64, CH - 480);
    var tl = wrapLines(ctx, tx.title, CW - 128, 2);
    ctx.fillStyle = '#fff8ea'; ctx.font = '800 74px ' + FONT_SERIF;
    var ty = CH - 410;
    tl.forEach(function (l) { ctx.fillText(l, 64, ty); ty += 88; });
    ctx.fillStyle = 'rgba(255,232,190,.86)'; ctx.font = '700 28px ' + FONT_SANS;
    ctx.fillText(tx.age, 64, ty); ty += 54;
    ctx.fillStyle = 'rgba(255,244,226,.96)'; ctx.font = '600 34px ' + FONT_SANS;
    var pl = wrapLines(ctx, tx.prophet, CW - 128, 4);
    pl.forEach(function (l) { ctx.fillText(l, 64, ty + 12); ty += 50; });
    ty += 34; x = 64;
    ctx.font = '800 30px ' + FONT_SANS;
    tx.keys.forEach(function (k) {
      var w = ctx.measureText(k).width + 56;
      rr(ctx, x, ty, w, 58, 29); ctx.fillStyle = 'rgba(255,214,120,.16)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,226,160,.7)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ffe9bd'; ctx.fillText(k, x + 28, ty + 30);
      x += w + 14;
    });
    return cv;
  }
  function saveY27Scene() {
    if (!state.chart) return;
    try {
      var Y = D().y2027;
      var cv = y27Snapshot(state.chart);
      var a = document.createElement('a');
      a.href = cv.toDataURL('image/png');
      a.download = (Y.saveName || 'unmyeong-2027') + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      showToast(Y.savedToast);
    } catch (e) { showToast(D().y2027.savedFail); }
  }

  /* ---------- 2027 장면 실시간 Canvas FX + 丁未 충격파 시퀀스 + 3D 패럴랙스 ---------- */
  var y27Run = null;
  function y27Stop() {
    if (!y27Run) return;
    if (y27Run.raf) { try { cancelAnimationFrame(y27Run.raf); } catch (e) {} }
    if (y27Run.io) { try { y27Run.io.disconnect(); } catch (e) {} }
    if (y27Run.onVis) document.removeEventListener('visibilitychange', y27Run.onVis);
    if (y27Run.cleanup) { try { y27Run.cleanup(); } catch (e) {} }
    clearTimeout(y27Run.sealTimer);
    clearTimeout(y27Run.offTimer);
    y27Run = null;
  }
  function bindY2027() {
    y27Stop();
    var card = $('#year2027Visual'); if (!card || !state.chart) return;
    var stage = $('#y27Stage', card), cv = $('#y27Canvas', card);
    if (!stage || !cv || !cv.getContext) return;
    var tx = y27Texts(state.chart), m = tx.m, elem = m.elem, mood = m.mood;
    var T = Y27_THEME[elem] || Y27_THEME['목'];
    y27GetImg(elem);
    var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var btnReplay = $('#y27Replay', card), btnSave = $('#y27Save', card);
    if (btnSave) btnSave.addEventListener('click', saveY27Scene);
    /* 기운 세기 → 밀도·속도 (점수 48~96 → 0.74~1.30배 / 0.86~1.36배) */
    var eNorm = Math.max(0, Math.min(1, (m.score - 48) / 48));
    var power = 0.74 + 0.56 * eNorm;
    var energy = 0.86 + 0.50 * eNorm;
    card.setAttribute('data-fx-power', power.toFixed(2));

    var ctx = cv.getContext('2d');
    var W = 0, H = 0, dpr = 1;
    function fit() {
      var r = stage.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    fit();

    var par = { x: 0, y: 0, tx: 0, ty: 0, sc: 0 };
    var parEls = { bg: $('#y27Par', card), ring: $('#y27RingPar', card) };
    var rays = y27Rays(m.seed);
    var baseN = elem === '화' ? 56 : elem === '목' ? 46 : elem === '수' ? 44 : 40;
    function mkParts() {
      var rnd = mulberry32((m.seed ^ 0x9E3779B9) >>> 0), arr = [];
      var N = Math.max(8, Math.round(baseN * power));
      for (var i = 0; i < N; i++) {
        arr.push({
          x: rnd(), y: rnd(), r: rnd(), ph: rnd() * 6.2832,
          sp: 0.45 + rnd() * 1.05, rot: rnd() * 6.2832, vr: (rnd() - 0.5) * 1.6,
          dx: (rnd() - 0.5) * 0.9, kind: Math.floor(rnd() * 4), z: 0.35 + rnd() * 0.9,
          hue: rnd()
        });
      }
      return arr;
    }
    var parts = mkParts();
    var bolts = [];
    if (mood === 'breakthrough') {
      var br = mulberry32(m.seed ^ 0x51ED);
      for (var b = 0; b < 4; b++) {
        var bx = 0.15 + br() * 0.7, pts = [[bx, -0.02]], by = 0;
        while (by < 0.60) { by += 0.06 + br() * 0.07; bx += (br() - 0.5) * 0.16; pts.push([Math.max(0.03, Math.min(0.97, bx)), by]); }
        bolts.push(pts);
      }
    }
    var elapsed = 0, lastNow = 0, running = false, inView = true, docVis = !document.hidden, frameTick = 0;
    var spd = (mood === 'rise' ? 1.3 : mood === 'balance' ? 0.9 : 1.12);
    var run = y27Run = { raf: 0, io: null, onVis: null, sealTimer: null, offTimer: null, cleanup: null };

    function glowImg(spr, x, y, w, h, alpha) {
      if (alpha <= 0.003) return;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(spr, x - w / 2, y - h / 2, w, h);
      ctx.globalAlpha = 1;
    }
    function pxOff(p) { return par.x * 10 * (p.z - 0.4); }
    function pyOff(p) { return par.y * 8 * (p.z - 0.4); }

    /* ---- 목(木): 초록-금빛 빛줄기 + 떠오르는 황금 잎 + 에메랄드 반딧불이 ---- */
    function drawWood(tt) {
      var i, p, X, Y, yy, xx, a, s, ang;
      var leafA = y27LeafSpr('rgba(130,220,160,.95)', 'rgba(250,224,136,.95)');
      var leafB = y27LeafSpr('rgba(250,220,130,.95)', 'rgba(150,230,170,.95)');
      var beams = y27BeamSpr('186,236,150'), beams2 = y27BeamSpr('255,224,140');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (i = 0; i < 3; i++) {
        var bxp = W * (0.2 + i * 0.3 + 0.05 * Math.sin(tt * 0.3 + i * 2.1));
        var bw = W * (0.16 + (i % 2) * 0.06) * (1 + 0.12 * Math.sin(tt * 0.5 + i * 1.3));
        ctx.save(); ctx.translate(bxp, -H * 0.05); ctx.rotate(0.08 - i * 0.08 + Math.sin(tt * 0.24 + i) * 0.05);
        ctx.globalAlpha = 0.22 + 0.10 * Math.sin(tt * 0.7 + i * 2.2);
        ctx.drawImage(i % 2 ? beams : beams2, -bw / 2, 0, bw, H * 0.78);
        ctx.restore();
      }
      ctx.restore();
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        yy = ((p.y - tt * (0.035 + 0.03 * p.sp)) % 1 + 1) % 1;
        xx = p.x + Math.sin(tt * 0.62 * p.sp + p.ph) * 0.04 + p.dx * 0.025 * Math.sin(tt * 0.27 + p.ph);
        X = xx * W + pxOff(p); Y = yy * H + pyOff(p);
        if (p.kind < 2) {
          s = (11 + p.r * 12) * p.z;
          ang = p.rot + Math.sin(tt * 0.8 + p.ph) * 0.7 + tt * p.vr * 0.35;
          a = Math.max(0.2, 0.62 + 0.32 * Math.sin(tt * 1.5 + p.ph)) * (0.5 + 0.5 * p.z);
          ctx.save(); ctx.translate(X, Y); ctx.rotate(ang); ctx.globalAlpha = Math.min(1, a);
          ctx.drawImage(p.hue > 0.5 ? leafA : leafB, -s / 2, -s * 0.31, s, s * 0.62);
          ctx.restore(); ctx.globalAlpha = 1;
        } else {
          var fs = (16 + p.r * 20) * p.z;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          var pulse = 0.42 + 0.36 * Math.sin(tt * (1.6 + p.sp) + p.ph);
          glowImg(p.hue > 0.5 ? y27GlowSpr(T.col2) : y27GlowSpr(T.col), X, Y, fs, fs, Math.max(0.06, pulse));
          ctx.globalAlpha = 0.85; ctx.fillStyle = 'rgba(232,255,238,.95)';
          ctx.beginPath(); ctx.arc(X, Y, 1.1 + p.r * 1.3, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
          ctx.restore();
        }
      }
    }

    /* ---- 화(火): 하단 소용돌이 불티·화염 잔향 + 주사색 펄스 플레어 ---- */
    function drawFire(tt) {
      var i, p, X, Y, xx, yy, a, s;
      var flare = y27GlowSpr('255,94,42'), flare2 = y27GlowSpr('255,160,70');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var fp = 0.5 + 0.5 * Math.sin(tt * 1.15);
      ctx.globalAlpha = Math.min(1, 0.34 + 0.14 * fp);
      ctx.drawImage(flare, W * 0.5 - W * 0.9 + Math.sin(tt * 0.45) * W * 0.03, H * 0.88, W * 1.8, H * 0.8);
      ctx.globalAlpha = Math.min(1, 0.16 + 0.10 * (1 - fp));
      ctx.drawImage(flare2, W * 0.5 - W * 0.5, H * 1.0, W, H * 0.52);
      ctx.restore();
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        var rise = ((p.y + tt * (0.05 + 0.085 * p.sp)) % 1 + 1) % 1; /* 0 바닥 → 1 천장 */
        var yy01 = 1 - rise;
        yy = 1 - rise * 1.04;
        var swirl = Math.sin(tt * 1.25 * p.sp + p.ph) * 0.05 * (0.35 + yy01) + Math.sin(yy01 * 8.5 + p.ph * 2) * 0.022;
        xx = p.x + swirl + p.dx * 0.03 * yy01;
        X = xx * W + pxOff(p); Y = yy * H + pyOff(p);
        var fade = Math.pow(Math.max(0, 1 - yy01), 0.75) * Math.min(1, yy01 * 9);
        var fl = 0.62 + 0.38 * Math.sin(tt * (4.5 + p.sp * 4) + p.ph);
        a = fade * fl;
        if (a <= 0.01) continue;
        if (p.kind === 0) {
          s = (10 + p.r * 12) * p.z * (0.75 + 0.5 * (1 - yy01));
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(X, Y);
          ctx.rotate(Math.sin(tt * 0.8 + p.ph) * 0.45);
          ctx.globalAlpha = Math.min(1, a * 0.85);
          ctx.drawImage(p.hue > 0.5 ? flare : flare2, -s * 0.5, -s * 0.95, s, s * 1.9);
          ctx.restore(); ctx.globalAlpha = 1;
        } else if (p.kind === 1) {
          s = (2.6 + p.r * 3.6) * p.z;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          glowImg(flare2, X, Y, s * 4.2, s * 4.2, a * 0.55);
          ctx.fillStyle = 'rgba(255,236,190,' + Math.min(1, a * 0.95).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(X, Y, s * 0.55, 0, 6.2832); ctx.fill();
          ctx.restore();
        } else {
          s = (8 + p.r * 10) * p.z;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          glowImg(flare, X, Y, s, s, a * 0.5);
          ctx.restore();
        }
      }
    }

    /* ---- 토(土): 장엄한 황금 지맥 동심원 파동 + 황금 먼지 상승 ---- */
    function drawEarth(tt) {
      var i, p, X, Y, xx, yy, s;
      var gold = y27GlowSpr('255,220,146'), goldHot = y27GlowSpr('255,240,190');
      var cx = W * 0.5 + par.x * 5, cy = H * 0.6 + par.y * 4;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var k = 0; k < 4; k++) {
        var rp = ((tt * 0.16 + k * 0.25) % 1 + 1) % 1;
        var rad = rp * W * 0.72 + 10;
        var al = Math.pow(1 - rp, 1.7) * 0.5;
        if (al <= 0.01) continue;
        ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.42);
        ctx.globalAlpha = al * 0.32; ctx.strokeStyle = 'rgba(255,220,146,1)'; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, 6.2832); ctx.stroke();
        ctx.globalAlpha = al; ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(255,240,196,1)';
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, 6.2832); ctx.stroke();
        ctx.restore();
      }
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.42);
      for (var sp = 0; sp < 8; sp++) {
        var ang = sp * Math.PI / 4 + tt * 0.05;
        var len = W * (0.46 + 0.1 * Math.sin(tt * 0.5 + sp * 1.7));
        var lg = ctx.createLinearGradient(Math.cos(ang) * W * 0.12, Math.sin(ang) * W * 0.12, Math.cos(ang) * len, Math.sin(ang) * len);
        lg.addColorStop(0, 'rgba(255,226,164,0)');
        lg.addColorStop(0.55, 'rgba(255,226,164,' + (0.16 + 0.08 * Math.sin(tt * 0.8 + sp)).toFixed(3) + ')');
        lg.addColorStop(1, 'rgba(255,226,164,0)');
        ctx.strokeStyle = lg; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(Math.cos(ang) * W * 0.1, Math.sin(ang) * W * 0.1); ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len); ctx.stroke();
      }
      ctx.restore(); ctx.globalAlpha = 1;
      ctx.restore();
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        yy = ((p.y + tt * (0.008 + 0.014 * p.sp)) % 1 + 1) % 1;
        xx = ((p.x + tt * 0.01 * p.dx * p.sp) % 1 + 1) % 1;
        X = xx * W + pxOff(p); Y = yy * H + pyOff(p);
        var tw = 0.5 + 0.5 * Math.sin(tt * (0.9 + p.sp) + p.ph);
        if (p.kind < 2) {
          s = (14 + p.r * 26) * p.z;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          glowImg(p.hue > 0.5 ? gold : goldHot, X, Y, s, s, 0.16 + 0.22 * tw);
          ctx.restore();
        } else if (p.kind === 2) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          glowImg(goldHot, X, Y, 9 + p.r * 9, 9 + p.r * 9, 0.4 + 0.35 * tw);
          ctx.restore();
        } else {
          ctx.globalAlpha = 0.45 + 0.35 * tw; ctx.fillStyle = 'rgba(255,240,200,.95)';
          ctx.beginPath(); ctx.arc(X, Y, 0.8 + p.r * 1.1, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
        }
      }
    }

    /* ---- 금(金): 번쩍이는 백은·금빛 슬래시 + 별빛 십자 섬광(Starburst) ---- */
    function drawMetal(tt) {
      var i, p, X, Y, s, tw;
      var starA = y27StarSpr('246,240,224'), starB = y27StarSpr('252,226,170'), glowM = y27GlowSpr('250,242,220');
      var cyc = (tt % 4.4) / 4.4;
      if (cyc < 0.36) {
        var rp = cyc / 0.36, sa = Math.sin(rp * Math.PI);
        var ang = -0.72 + (Math.floor(tt / 4.4) % 2) * -0.18;
        var blade = y27BladeSpr('255,240,206');
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.translate(W * (-0.25 + rp * 1.5), H * 0.42); ctx.rotate(ang);
        ctx.globalAlpha = Math.min(1, 0.9 * sa);
        ctx.drawImage(blade, -H * 0.95, -W * 0.05, H * 1.9, W * 0.1);
        ctx.globalAlpha = Math.min(1, 0.45 * sa);
        ctx.drawImage(blade, -H * 0.8, -W * 0.02, H * 1.6, W * 0.04);
        ctx.restore(); ctx.globalAlpha = 1;
      }
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        X = p.x * W + pxOff(p);
        tw = Math.pow(Math.abs(Math.sin(tt * (0.55 + p.sp * 0.8) + p.ph)), 4);
        if (p.kind < 2) {
          Y = p.y * H + pyOff(p);
          s = (16 + p.r * 26) * p.z * (0.4 + tw);
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.min(1, (0.25 + 0.75 * tw) * (0.55 + 0.45 * p.z));
          ctx.drawImage(p.hue > 0.5 ? starA : starB, X - s / 2, Y - s / 2, s, s);
          ctx.restore(); ctx.globalAlpha = 1;
        } else {
          var yy2 = ((p.y + tt * 0.01 * p.sp) % 1 + 1) % 1;
          Y = yy2 * H + pyOff(p);
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          glowImg(p.hue > 0.5 ? starA : glowM, X, Y, 8 + p.r * 8, 8 + p.r * 8, 0.22 + 0.3 * tw);
          ctx.restore();
          ctx.globalAlpha = 0.3 + 0.5 * tw; ctx.fillStyle = 'rgba(255,252,244,.95)';
          ctx.beginPath(); ctx.arc(X, Y, 0.6 + p.r * 0.8, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
        }
      }
    }

    /* ---- 수(水): 흐르는 은하수 오로라 웨이브 + 별빛 파문 + 별가루 ---- */
    function drawWater(tt) {
      var i, p, X, Y, xx, yy, s, tw, wv, x, x2;
      var star = y27GlowSpr('205,228,255'), goldStar = y27GlowSpr('250,236,200');
      var auraCols = ['140,224,255', '158,176,255', '126,236,216'];
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (wv = 0; wv < 3; wv++) {
        var baseY = H * (0.52 + wv * 0.105), amp = H * (0.045 + wv * 0.012);
        function waveY(xx3) {
          return baseY + Math.sin(xx3 * 0.016 * (1 + wv * 0.35) + tt * (0.62 - wv * 0.12) + wv * 1.9) * amp + Math.sin(xx3 * 0.0052 - tt * 0.38 + wv * 2.3) * amp * 1.25;
        }
        ctx.beginPath();
        for (x = 0; x <= W; x += 10) { if (x === 0) ctx.moveTo(x, waveY(x)); else ctx.lineTo(x, waveY(x)); }
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
        var gr = ctx.createLinearGradient(0, baseY - amp * 2, 0, baseY + H * 0.36);
        gr.addColorStop(0, 'rgba(' + auraCols[wv] + ',' + (0.30 - wv * 0.05).toFixed(3) + ')');
        gr.addColorStop(0.45, 'rgba(' + auraCols[wv] + ',' + Math.max(0, 0.12 - wv * 0.02).toFixed(3) + ')');
        gr.addColorStop(1, 'rgba(' + auraCols[wv] + ',0)');
        ctx.fillStyle = gr; ctx.fill();
        ctx.beginPath();
        for (x2 = 0; x2 <= W; x2 += 10) { if (x2 === 0) ctx.moveTo(x2, waveY(x2)); else ctx.lineTo(x2, waveY(x2)); }
        ctx.strokeStyle = 'rgba(' + auraCols[wv] + ',' + (0.55 - wv * 0.12).toFixed(3) + ')'; ctx.lineWidth = 1.6; ctx.stroke();
      }
      ctx.restore();
      var seeds = [[0.24, 0.3], [0.72, 0.22], [0.5, 0.44]];
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var q = 0; q < seeds.length; q++) {
        var cyc = ((tt * 0.22 + q * 0.37) % 1 + 1) % 1;
        var rx = seeds[q][0] * W + par.x * 6, ry = seeds[q][1] * H + par.y * 5;
        for (var w2 = 0; w2 < 2; w2++) {
          var rp = cyc - w2 * 0.16;
          if (rp <= 0) continue;
          var rad = rp * W * 0.18;
          var al = Math.pow(1 - rp, 1.5) * (w2 === 0 ? 0.62 : 0.36);
          ctx.strokeStyle = 'rgba(206,230,255,' + al.toFixed(3) + ')'; ctx.lineWidth = w2 === 0 ? 1.7 : 1.1;
          ctx.beginPath(); ctx.arc(rx, ry, rad, 0, 6.2832); ctx.stroke();
        }
        var starA = Math.max(0, 1 - cyc * 2.2);
        if (starA > 0.02) glowImg(y27StarSpr('210,232,255'), rx, ry, 40 * starA + 8, 40 * starA + 8, starA * 0.9);
      }
      ctx.restore();
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        yy = ((p.y - tt * (0.014 + 0.024 * p.sp)) % 1 + 1) % 1;
        xx = p.x + Math.sin(tt * 0.55 * p.sp + p.ph) * 0.03;
        X = xx * W + pxOff(p); Y = yy * H + pyOff(p);
        tw = 0.5 + 0.5 * Math.sin(tt * (1.1 + p.sp) + p.ph);
        s = (1.2 + p.r * 2.2) * p.z;
        if (p.kind < 2) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          glowImg(p.hue > 0.5 ? goldStar : star, X, Y, s * 8, s * 8, 0.2 + 0.34 * tw);
          ctx.restore();
          ctx.globalAlpha = 0.55 + 0.4 * tw; ctx.fillStyle = 'rgba(246,250,255,.96)';
          ctx.beginPath(); ctx.arc(X, Y, Math.max(0.6, s * 0.5), 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
        } else {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          glowImg(p.hue > 0.5 ? goldStar : star, X, Y, s * 9, s * 9, 0.16 + 0.26 * tw);
          ctx.restore();
        }
      }
    }

    function drawElem(tt) {
      if (elem === '목') drawWood(tt);
      else if (elem === '화') drawFire(tt);
      else if (elem === '토') drawEarth(tt);
      else if (elem === '금') drawMetal(tt);
      else drawWater(tt);
    }

    function drawMood(tt) {
      if (mood === 'rise') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var a = 0.16 + 0.10 * Math.sin(tt * 1.6);
        var g1 = ctx.createRadialGradient(W * 0.5, -H * 0.1, 0, W * 0.5, -H * 0.1, H * 0.95);
        g1.addColorStop(0, 'rgba(255,214,120,' + a.toFixed(3) + ')'); g1.addColorStop(0.5, 'rgba(255,190,90,' + (a * 0.35).toFixed(3) + ')'); g1.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
        ctx.translate(W * 0.5, -H * 0.05); ctx.rotate(tt * 0.05);
        for (var ri = 0; ri < 7; ri++) {
          ctx.rotate(6.2832 / 7);
          var rg2 = ctx.createLinearGradient(0, 0, 0, H * 1.05);
          rg2.addColorStop(0, 'rgba(255,230,160,' + (0.10 + 0.05 * Math.sin(tt * 1.2 + ri)).toFixed(3) + ')'); rg2.addColorStop(1, 'rgba(255,230,160,0)');
          ctx.fillStyle = rg2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-W * 0.09, H * 1.05); ctx.lineTo(W * 0.09, H * 1.05); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      } else if (mood === 'balance') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var cols = ['255,214,140', '150,230,200', '200,180,255'];
        for (var ai = 0; ai < 3; ai++) {
          var gx = W * (0.5 + 0.34 * Math.sin(tt * 0.35 + ai * 2.1));
          var gy = H * (0.28 + 0.16 * Math.cos(tt * 0.28 + ai * 1.7));
          glowImg(y27GlowSpr(cols[ai]), gx, gy, W * 0.72, W * 0.72, 0.10 + 0.05 * Math.sin(tt * 0.9 + ai));
        }
        ctx.restore();
      } else if (mood === 'breakthrough') {
        ctx.save();
        var fog = ctx.createLinearGradient(0, 0, 0, H);
        fog.addColorStop(0, 'rgba(8,6,10,' + (0.30 + 0.08 * Math.sin(tt * 0.7)).toFixed(3) + ')'); fog.addColorStop(0.55, 'rgba(8,6,10,0.10)'); fog.addColorStop(1, 'rgba(8,6,10,0.40)');
        ctx.fillStyle = fog; ctx.fillRect(0, 0, W, H); ctx.restore();
        var bc = (tt % 4.2) / 4.2, bp = (bc - 0.10) / 0.26;
        if (bp > 0 && bp < 1) {
          var ba = Math.sin(bp * Math.PI);
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          ctx.translate(W * (-0.25 + bp * 1.5), H * 0.42); ctx.rotate(0.62);
          var bg = ctx.createLinearGradient(0, -W * 0.3, 0, W * 0.3);
          bg.addColorStop(0, 'rgba(255,220,140,0)'); bg.addColorStop(0.5, 'rgba(255,228,160,' + (0.42 * ba).toFixed(3) + ')'); bg.addColorStop(1, 'rgba(255,220,140,0)');
          ctx.fillStyle = bg; ctx.fillRect(-H * 1.2, -W * 0.3, H * 2.4, W * 0.6);
          ctx.restore();
        }
        var lc = (tt + 2.3) % 3.2;
        if (lc < 0.26 && bolts.length) {
          var pts = bolts[Math.floor((tt + 2.3) / 3.2) % bolts.length], la = 1 - lc / 0.26;
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
          ctx.shadowColor = 'rgba(255,90,60,.95)'; ctx.shadowBlur = 18;
          ctx.strokeStyle = 'rgba(255,120,80,' + (0.85 * la).toFixed(3) + ')'; ctx.lineWidth = 2.4;
          ctx.beginPath(); pts.forEach(function (pt, idx) { var px = pt[0] * W, py = pt[1] * H; if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }); ctx.stroke();
          ctx.shadowBlur = 6; ctx.strokeStyle = 'rgba(255,240,220,' + (0.9 * la).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.stroke();
          ctx.restore();
        }
      }
    }

    function drawScene(tt) {
      ctx.clearRect(0, 0, W, H);
      drawElem(tt);
      drawMood(tt);
      y27DrawRays(ctx, W, H, T.beam, rays, tt, 1);
    }

    if (reduce) {
      card.classList.add('is-static');
      if (btnReplay) btnReplay.hidden = true;
      function still() { fit(); drawScene(3.4); }
      run.cleanup = function () { window.removeEventListener('resize', still); };
      window.addEventListener('resize', still);
      if ('IntersectionObserver' in window) {
        run.io = new IntersectionObserver(function (ents) { if (ents[0] && ents[0].isIntersecting) still(); }, { threshold: 0.02 });
        run.io.observe(card);
      }
      still();
      return;
    }

    function frame(now) {
      if (!cv.isConnected) { stop(); return; }
      if (lastNow) elapsed += Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;
      if (++frameTick % 24 === 0) { var r = stage.getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) fit(); }
      var k = 0.085;
      par.x += (par.tx - par.x) * k;
      par.y += ((par.ty + par.sc) - par.y) * k;
      if (parEls.bg) parEls.bg.style.transform = 'translate3d(' + (-par.x * 9).toFixed(2) + 'px,' + (-par.y * 7).toFixed(2) + 'px,0)';
      if (parEls.ring) parEls.ring.style.transform = 'translate3d(' + (par.x * 13).toFixed(2) + 'px,' + (par.y * 10).toFixed(2) + 'px,0)';
      var tt = elapsed * spd * energy;
      drawScene(tt);
      if (running) run.raf = requestAnimationFrame(frame);
    }

    function play() {
      card.classList.remove('is-playing', 'is-shock');
      void stage.offsetWidth;
      card.classList.add('is-playing');
      parts = mkParts();
      elapsed = 0; lastNow = 0;
      clearTimeout(run.sealTimer); clearTimeout(run.offTimer);
      run.sealTimer = setTimeout(function () {
        if (!card.isConnected) return;
        card.classList.add('is-shock');
        if (window.UnmyeongSound) window.UnmyeongSound.stamp();
      }, 1320);
      run.offTimer = setTimeout(function () { if (card.isConnected) card.classList.remove('is-shock'); }, 3300);
      if (!running) { running = true; run.raf = requestAnimationFrame(frame); }
    }
    var started = false;
    function startOnce() { if (started) return; started = true; play(); }
    function sync() {
      var should = inView && docVis;
      if (should && !started) startOnce();
      if (should && !running) { running = true; lastNow = 0; run.raf = requestAnimationFrame(frame); }
      else if (!should && running) { running = false; try { cancelAnimationFrame(run.raf); } catch (e) {} }
    }
    function stop() { running = false; try { cancelAnimationFrame(run.raf); } catch (e) {} }

    /* 인터랙티브 3D 패럴랙스 — 터치 이동 / 마우스 이동 / 스크롤 */
    function onMove(e) {
      var r = stage.getBoundingClientRect(); if (!r.width || !r.height) return;
      par.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      par.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    }
    function onLeave() { par.tx = 0; par.ty = 0; }
    function onUp(e) { if (e.pointerType !== 'mouse') onLeave(); }
    function onScroll() {
      var r = stage.getBoundingClientRect();
      var s = ((r.top + r.height / 2) - (window.innerHeight / 2)) / Math.max(1, window.innerHeight);
      par.sc = Math.max(-1, Math.min(1, s)) * 0.55;
    }
    stage.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerdown', onMove, { passive: true });
    stage.addEventListener('pointerleave', onLeave, { passive: true });
    stage.addEventListener('pointercancel', onLeave, { passive: true });
    stage.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    run.cleanup = function () {
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerdown', onMove);
      stage.removeEventListener('pointerleave', onLeave);
      stage.removeEventListener('pointercancel', onLeave);
      stage.removeEventListener('pointerup', onUp);
      window.removeEventListener('scroll', onScroll);
    };

    run.onVis = function () { docVis = !document.hidden; sync(); };
    document.addEventListener('visibilitychange', run.onVis);
    if ('IntersectionObserver' in window) {
      /* 카드가 실제로 화면에 들어오는 순간 시퀀스 시작 (탭 전환·스크롤 진입) */
      run.io = new IntersectionObserver(function (ents) { inView = !!(ents[0] && ents[0].isIntersecting); sync(); }, { threshold: 0.02 });
      run.io.observe(card);
    } else { startOnce(); sync(); }
    if (btnReplay) btnReplay.addEventListener('click', play);
    onScroll();
  }


  /* ---------- TAB 3: 인연♡ 궁합 ---------- */
  var COMPAT_AXES = ['emotion', 'communication', 'trust', 'reality', 'endurance'];
  var COMPAT_AXIS_UI = { emotion: 'axisEmotion', communication: 'axisCommunication', trust: 'axisTrust', reality: 'axisReality', endurance: 'axisEndurance' };

  function compatItemText(it) {
    if (state.lang !== 'ko' && (it.code === 'elemGen' || it.code === 'elemCtrl')) {
      var parts = String(it.text).split('>');
      if (parts.length === 2) return elemName(parts[0]) + (it.code === 'elemGen' ? ' → ' : ' ✕ ') + elemName(parts[1]);
    }
    return it.text;
  }

  function radarSvg(axes) {
    var u = ui();
    var cx = 210, cy = 160, R = 90;
    function pt(i, r) { var a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }
    var rings = [0.25, 0.5, 0.75, 1].map(function (f) {
      var pts = [0, 1, 2, 3, 4].map(function (i) { var p = pt(i, R * f); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      return '<polygon class="radar-ring' + (f === 1 ? ' outer' : '') + '" points="' + pts + '"/>';
    }).join('');
    var spokes = [0, 1, 2, 3, 4].map(function (i) {
      var p = pt(i, R);
      return '<line class="radar-axis" x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '"/>';
    }).join('');
    var dpts = COMPAT_AXES.map(function (k, i) {
      var v = Math.max(12, Math.min(100, axes[k] || 0));
      var p = pt(i, R * v / 100);
      return p[0].toFixed(1) + ',' + p[1].toFixed(1);
    });
    var dots = dpts.map(function (s, i) { var p = s.split(','); return '<circle class="radar-dot" style="--ri:' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="4"/>'; }).join('');
    var labels = COMPAT_AXES.map(function (k, i) {
      var p = pt(i, R + 24);
      var anchor = Math.abs(p[0] - cx) < 10 ? 'middle' : (p[0] > cx ? 'start' : 'end');
      return '<text class="radar-label" x="' + p[0].toFixed(1) + '" y="' + (p[1] + 4).toFixed(1) + '" text-anchor="' + anchor + '">' + esc(u[COMPAT_AXIS_UI[k]]) + '</text>';
    }).join('');
    return '<svg class="radar-svg" viewBox="0 0 420 320" role="img" aria-label="' + esc(u.compatChartTitle) + '">' +
      rings + spokes + '<polygon class="radar-data" points="' + dpts.join(' ') + '"/>' + dots + labels + '</svg>';
  }

  function compatTabHtml(c) {
    var u = ui();
    var cpm = D().compat;
    var modes = cpm.modes || {};
    var modeKeys = ['lover', 'crush', 'married', 'friend', 'partner'];
    if (!state.compat) {
      var dm = D().dayMaster[c.dayGan];
      return '<section class="card compat-form-card" id="compatFormCard">' +
        '<div class="card-head"><h2 class="card-title">' + esc(u.compatTitle) + '<span class="hanja">' + esc(u.compatSub) + '</span></h2></div>' +
        '<div class="compat-mini"><span>' + esc(u.compatMe) + '</span><span class="cm-gz">' + c.pillars.day.gan + c.pillars.day.zhi + '</span><span style="font-weight:700;color:var(--ink-2)">' + esc(dm.title) + '</span></div>' +
        '<p class="rc-text" style="margin-bottom:14px">' + esc(u.compatEmpty) + '</p>' +
        cpVaultPickerHtml() +
        '<form id="compatForm" class="compat-inputs" novalidate autocomplete="off">' +
          '<div class="field"><span class="field-label compact">' + esc(u.compatModeLabel) + '</span><div class="mode-chips" role="radiogroup" aria-label="' + esc(u.compatModeLabel) + '">' +
            modeKeys.map(function (mk) {
              var m = modes[mk] || { label: mk };
              return '<label class="mode-chip"><input type="radio" name="cpMode" value="' + mk + '"' + (mk === 'lover' ? ' checked' : '') + '><span>' + esc(m.label) + '</span></label>';
            }).join('') +
          '</div></div>' +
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
    var modeKey = (cp.mode && modes[cp.mode]) ? cp.mode : 'lover';
    var mode = modes[modeKey] || { label: modeKey, tag: '', attraction: '', mine: '', taboo: '', rules: [], flow: '' };
    var bandIdx = cpm.bands.length - 1;
    for (var bj = 0; bj < cpm.bands.length; bj++) { if (cp.score >= cpm.bands[bj].min) { bandIdx = bj; break; } }
    var band = cpm.bands[bandIdx] || cpm.bands[cpm.bands.length - 1];
    var good = cp.items.filter(function (it) { return it.type === 'good'; });
    var warn = cp.items.filter(function (it) { return it.type === 'warn'; });
    function itemLine(it) {
      var tpl = cpm.items[it.code] || '';
      return '<div class="cp-item ' + it.type + '"><span class="cp-ic">' + (it.type === 'good' ? '✦' : '⚡') + '</span><span>' + esc(fmt(tpl, { text: compatItemText(it) })) + '</span></div>';
    }
    var dmA = D().dayMaster[c.dayGan], dmB = D().dayMaster[cp.chart.dayGan];
    var nameA = c.input.name || u.compatMe;
    var nameB = cp.input.name || u.compatPartner;
    var axes = cp.axes || { emotion: 50, communication: 50, trust: 50, reality: 50, endurance: 50 };
    var axisRows = COMPAT_AXES.map(function (k, i) {
      var v = axes[k] || 0;
      return '<div class="ax-row" style="--ai:' + i + '"><span class="ax-k">' + esc(u[COMPAT_AXIS_UI[k]]) + '</span><span class="ax-track"><i style="width:' + Math.max(6, Math.min(100, v)) + '%"></i></span><b class="ax-v">' + v + '</b></div>';
    }).join('');
    var rulesHtml = (mode.rules || []).map(function (r, i) { return '<li><b>' + (i + 1) + '</b><span>' + esc(r) + '</span></li>'; }).join('');
    var threadD = 'M4 44 C 58 4, 92 78, 120 40 S 182 4, 236 40';
    var thread = '<div class="bond-thread">' +
      '<div class="bond-node"><span class="bn-name">' + esc(nameA) + '</span><b class="bn-gz">' + c.dayGan + c.dayZhi + '</b></div>' +
      '<div class="bond-mid" role="img" aria-label="' + esc(u.compatThreadLabel) + '">' +
        '<svg viewBox="0 0 240 80" preserveAspectRatio="none" aria-hidden="true"><path class="thread-glow" pathLength="1" d="' + threadD + '"/><path class="thread-path" pathLength="1" d="' + threadD + '"/><path class="thread-flow" d="' + threadD + '"/><circle class="thread-pulse" r="2.6"><animateMotion dur="2.4s" begin="1.25s" repeatCount="indefinite" path="' + threadD + '"/></circle></svg>' +
        '<span class="bond-heart" aria-hidden="true">♡</span>' +
      '</div>' +
      '<div class="bond-node right"><span class="bn-name">' + esc(nameB) + '</span><b class="bn-gz">' + cp.chart.dayGan + cp.chart.dayZhi + '</b></div>' +
    '</div>';
    return '<section class="card bond-card" id="compatResultCard"><span class="card-wm" aria-hidden="true"></span>' +
        '<div class="card-head"><h2 class="card-title">' + esc(u.compatTitle) + '<span class="hanja">' + esc(u.compatSub) + '</span></h2><span class="card-sub">' + esc(u.compatScore) + '</span></div>' +
        '<div class="bond-mode-badge"><b>' + esc(mode.label) + '</b><span>' + esc(mode.tag || '') + '</span></div>' +
        thread +
        '<div class="bond-top">' +
          '<div class="bond-radar">' + radarSvg(axes) + '</div>' +
          '<div class="bond-side">' +
            '<div class="compat-score-big">' + cp.score + '<small>/ 100</small></div>' +
            '<p class="compat-band">' + esc(band.text) + '</p>' +
            '<div class="bond-axes">' + axisRows + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="bond-analysis">' +
          '<div class="bond-block bb-sweet"><div class="bb-k">✦ ' + esc(u.compatSweetTitle) + '</div><p class="bb-v">' + esc(mode.attraction || '') + '</p></div>' +
          '<div class="bond-block bb-mine"><div class="bb-k">⚡ ' + esc(u.compatMineTitle) + '</div>' +
            '<div class="bb-line"><b>' + esc(u.compatMineBtn) + '</b><span>' + esc(mode.mine || '') + '</span></div>' +
            '<div class="bb-line"><b>' + esc(u.compatTaboo) + '</b><span>' + esc(mode.taboo || '') + '</span></div>' +
          '</div>' +
          '<div class="bond-block bb-rules"><div class="bb-k">◆ ' + esc(u.compatRulesTitle) + '</div><ol class="bond-rules">' + rulesHtml + '</ol></div>' +
          '<div class="bond-block bb-flow"><div class="bb-k">✦ ' + esc(u.compatFlowTitle) + '</div><p class="bb-v">' + esc(mode.flow || '') + '</p></div>' +
        '</div>' +
        compatDeepHtml(c, cp, axes, bandIdx) +
        (V15 && V15.compatShareBlockHtml ? V15.compatShareBlockHtml(c, cp) : '')
        + '<div class="subhead"><span class="sh-ico">✦</span>' + esc(u.compatGood) + '</div>' +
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

  /* ---------- 궁합 심층: 잘 맞는 현실 포인트 · 부딪히는 패턴 · 화해 공식 ---------- */
  function compatDeepHtml(c, cp, axes, bandIdx) {
    var L = det().labels || {}, CD = det().compatDeep || {}, u = ui();
    var vars = { a: c.input.name || u.compatMe, b: cp.input.name || u.compatPartner };
    var sorted = COMPAT_AXES.slice().sort(function (x, y) { return (axes[y] || 0) - (axes[x] || 0); });
    var top = sorted.slice(0, 2), low = sorted.slice(-2).reverse();
    function rows(keys, map, cls) {
      return keys.map(function (k) {
        var txt = (map || {})[k] || '';
        return '<div class="cd-row ' + cls + '" data-axis="' + k + '">' +
          '<div class="cd-row-head"><span class="cd-axis">' + esc(u[COMPAT_AXIS_UI[k]]) + '</span><b>' + (axes[k] || 0) + '</b></div>' +
          '<p>' + esc(fmt(txt, vars)) + '</p></div>';
      }).join('');
    }
    var recText = fmt((CD.reconcile || [])[bandIdx] || '', vars);
    return '<div class="compat-deep" id="compatDeepCard">' +
      '<div class="subhead"><span class="sh-ico">💞</span>' + esc(L.cdTitle || '') + '<span class="cd-sub">' + esc(L.cdSub || '') + '</span></div>' +
      '<div class="subhead sub-mini"><span class="sh-ico">✦</span>' + esc(L.cdGood || '') + '</div><div class="cd-list">' + rows(top, CD.good, 'cd-good') + '</div>' +
      '<div class="subhead sub-mini"><span class="sh-ico">⚡</span>' + esc(L.cdFric || '') + '</div><div class="cd-list">' + rows(low, CD.friction, 'cd-fric') + '</div>' +
      '<div class="subhead sub-mini"><span class="sh-ico">🤝</span>' + esc(L.cdRec || '') + '</div><div class="cd-rec"><p>' + esc(recText) + '</p></div>' +
    '</div>';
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

  function cpVaultPickerHtml() {
    if (!V15 || !V15.getVault) return '';
    var list = V15.getVault(); if (!list || !list.length) return '';
    var vu = V15.pui();
    return '<div class="cp-vault-pick" id="cpVaultPick"><span class="field-label compact">👨‍👩‍👧‍👦 ' + esc(vu.vaultTitle) + '</span><div class="pchips cp-vp-chips">' +
      list.map(function (r) { return '<button type="button" class="pchip" data-cp-pick="' + esc(r.id) + '">' + esc(r.name || (vu.vaultRels || {})[r.relation] || '') + '</button>'; }).join('') + '</div></div>';
  }

  function bindCompatForm() {
    var form = $('#compatForm');
    if (!form) {
      var reset = $('#cpReset');
      if (reset) reset.addEventListener('click', function () { state.compat = null; $('#tab-compat').innerHTML = compatTabHtml(state.chart); bindCompatForm(); if (window.UnmyeongV16) window.UnmyeongV16.onCompatRender(); });
      return;
    }
    fillCompatSelects();
    var cpVault = $('#cpVaultPick');
    if (cpVault && V15) cpVault.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-cp-pick]'); if (!btn) return;
      var rec = V15.getVault().filter(function (r) { return r.id === btn.getAttribute('data-cp-pick'); })[0]; if (!rec) return;
      var cal = rec.cal === 'lunar' ? 'lunar' : 'solar';
      $('#cpName').value = rec.name || '';
      $$('input[name="cpGender"]', form).forEach(function (r) { r.checked = r.value === (rec.gender === 'M' ? 'M' : 'F'); });
      $$('input[name="cpCal"]', form).forEach(function (r) { r.checked = r.value === cal; });
      $('#cpLeapField').hidden = cal !== 'lunar';
      $('#cpLeap').checked = cal === 'lunar' && !!rec.leap;
      $('#cpYear').innerHTML = optionsHtml(range(1900, CURRENT_YEAR), yearLabel, rec.y);
      $('#cpMonth').innerHTML = optionsHtml(range(1, 12), monthLabel, rec.m);
      var maxD = daysInMonth(rec.y, rec.m, cal, rec.leap);
      $('#cpDay').innerHTML = optionsHtml(range(1, maxD), dayLabel, Math.min(rec.d, maxD));
      $('#cpHour').innerHTML = optionsHtml(range(0, 23), hourLabel, rec.hourUnknown ? 12 : rec.hour);
      $('#cpMin').innerHTML = optionsHtml([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], minuteLabel, rec.hourUnknown ? 0 : (Math.round((rec.minute || 0) / 5) * 5) % 60);
      $('#cpUnknown').checked = !!rec.hourUnknown;
      $('#cpHour').disabled = !!rec.hourUnknown; $('#cpMin').disabled = !!rec.hourUnknown;
      form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    });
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
        var chartB = V15 ? V15.compute(inp) : S.compute(inp);
        var res = S.compat(state.chart, chartB);
        var modeEl = document.querySelector('input[name="cpMode"]:checked');
        state.compat = { chart: chartB, input: inp, score: res.score, items: res.items, axes: res.axes, mode: modeEl ? modeEl.value : 'lover' };
        $('#tab-compat').innerHTML = compatTabHtml(state.chart);
        bindCompatForm();
        if (window.UnmyeongV16) window.UnmyeongV16.onCompatRender();
        if (window.UnmyeongPro && window.UnmyeongPro.refreshWood) window.UnmyeongPro.refreshWood();
      } catch (err) {
        errEl.textContent = errText(err); errEl.hidden = false;
      }
    });
  }

  /* ---------- TAB 4: 저장 · 공유 ---------- */
  function shareTabHtml(c) {
    var u = ui();
    /* v20.5 — 친구 초대 카드(#inviteCard)를 저장·공유 탭 맨 앞에 — pro.js 가 4개국어로 채운다 */
    return '<section class="card invite-card" id="inviteCard" data-invite-card></section>' +
      (V15 && V15.vaultHtml ? V15.vaultHtml(c) : '') +
      '<section class="card" id="saveCard">' +
        '<div class="card-head"><h2 class="card-title">' + esc(u.saveTitle) + '</h2></div>' +
        '<div class="save-row"><button type="button" class="btn-sm primary" id="saveBtn">＋ ' + esc(u.saveBtn) + '</button></div>' +
        '<div class="subhead"><span class="sh-ico">🗂</span>' + esc(u.savedTitle) + '</div>' +
        '<div id="savedList"></div>' +
      '</section>' +
      '<section class="card" id="shareCard">' +
        '<div class="card-head"><h2 class="card-title">' + esc(u.shareTitle) + '<span class="hanja">' + esc(u.shareSub) + '</span></h2></div>' +
        '<div class="share-previews">' +
          '<div class="share-page"><span class="share-page-tag">1 / 2</span><img id="shareImg" alt="' + esc(u.sharePreviewAlt) + '"></div>' +
          '<div class="share-page"><span class="share-page-tag">2 / 2</span><img id="shareImg2" alt="' + esc(u.sharePreviewAlt) + '"></div>' +
        '</div>' +
        '<div class="share-actions"><button type="button" class="btn-sm primary" id="pngBtn">⬇ ' + esc(u.savePng1) + '</button><button type="button" class="btn-sm primary" id="pngBtn2">⬇ ' + esc(u.savePng2) + '</button><button type="button" class="btn-sm" id="pngBothBtn">📦 ' + esc(u.savePngBoth) + '</button><button type="button" class="btn-sm" id="copyBtn">📋 ' + esc(u.copyText) + '</button></div>' +
        '<div class="share-actions share-roast-action"><button type="button" class="btn-sm primary" id="roastPngBtn">' + esc(roastUiTxt('saveBtn')) + '</button></div>' +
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
    try {
      var im1 = $('#shareImg'), im2 = $('#shareImg2');
      if (im1) im1.src = drawPosterPage1(state.chart).toDataURL('image/png');
      if (im2) im2.src = drawPosterPage2(state.chart).toDataURL('image/png');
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
          state.chart = V15 ? V15.compute({
            name: rec.name, gender: rec.gender, cal: rec.cal, leap: rec.leap, y: rec.y, m: rec.m, d: rec.d,
            hourUnknown: rec.hourUnknown, hour: rec.hour, minute: rec.minute
          }) : S.compute({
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
    if (pngBtn) pngBtn.addEventListener('click', function () { downloadPoster(1); });
    var pngBtn2 = $('#pngBtn2');
    if (pngBtn2) pngBtn2.addEventListener('click', function () { downloadPoster(2); });
    var bothBtn = $('#pngBothBtn');
    if (bothBtn) bothBtn.addEventListener('click', function () { downloadBothPosters(); });
    var copyBtn = $('#copyBtn');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var text = buildShareText(state.chart);
      copyToClipboard(text).then(function () { showToast(ui().copiedToast); }).catch(function () { showToast(ui().copiedToast); });
    });
    var roastBtn = $('#roastPngBtn');
    if (roastBtn) roastBtn.addEventListener('click', function () { try { downloadRoastPoster(); } catch (e) { showToast(ui().errGeneric); } });
    drawSharePreview();
  }
  function posterFilename(page) {
    var base = state.lang === 'ko' ? '운명-사주-포스터' : state.lang === 'ja' ? '運命-四柱ポスター' : state.lang === 'hi' ? 'Niyati-Kundli-Poster' : 'Unmyeong-Poster';
    return base + '-' + page + '.png';
  }
  function downloadPoster(page, silent) {
    var cv = drawPosterPage(state.chart, page);
    var url = cv.toDataURL('image/png');
    var a = document.createElement('a');
    a.href = url;
    a.download = posterFilename(page);
    document.body.appendChild(a); a.click(); a.remove();
    if (!silent) showToast(ui().posterToast);
    return cv;
  }
  function downloadBothPosters() {
    try {
      downloadPoster(1, true);
      setTimeout(function () { downloadPoster(2, true); showToast(ui().bothToast || ui().posterToast); }, 350);
    } catch (e) { showToast(ui().errGeneric); }
  }
  function bindPosterBtn() {
    var btn = $('#posterBtn'); if (!btn) return;
    btn.addEventListener('click', function () { try { downloadPoster(2); } catch (e) { showToast(ui().errGeneric); } });
  }

  /* ======================= v14 매운맛 한 장 진단서 (1080×1350 Canvas PNG) ======================= */
  var ROAST_T = { bg: '#090407', bg2: '#1B050C', crimson: '#D91F3A', crimsonHot: '#FF5063', gold: '#F6C84C', gold2: '#FFE08A', ink: '#FBF3E6', ink2: '#E6CEC8', muted: '#C7A3A6' };

  function rpSeal(ctx, cx, cy, size, T, stamp) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(-6 * Math.PI / 180);
    ctx.fillStyle = 'rgba(217,31,58,.20)';
    rr(ctx, -size / 2, -size / 2, size, size, size * 0.16); ctx.fill();
    ctx.lineWidth = Math.max(3, size * 0.07); ctx.strokeStyle = T.crimsonHot;
    rr(ctx, -size / 2, -size / 2, size, size, size * 0.16); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.strokeStyle = T.gold; ctx.globalAlpha = 0.75;
    rr(ctx, -size / 2 + size * 0.13, -size / 2 + size * 0.13, size * 0.74, size * 0.74, size * 0.08); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = T.gold2; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var s = String(stamp || '診斷');
    var fsz = Math.round(size * (s.length > 2 ? 0.26 : 0.38));
    ctx.font = '900 ' + fsz + 'px ' + FONT_SERIF;
    if (s.length > 2) {
      ctx.fillText(s.slice(0, 2), 0, -size * 0.17);
      ctx.fillText(s.slice(2), 0, size * 0.20);
    } else {
      ctx.fillText(s, 0, 0);
    }
    ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  function rpLayout(ctx, B, ui, CW, availH) {
    var scales = [1, 0.94, 0.88, 0.82, 0.76, 0.70, 0.64];
    var res = null;
    for (var si = 0; si < scales.length; si++) {
      var sc = scales[si];
      var f = {
        sec: Math.round(26 * sc), item: Math.round(22.5 * sc), itemSm: Math.round(21.5 * sc), fix: Math.round(20.5 * sc),
        sentK: Math.round(19 * sc), sent: Math.round(44 * sc), itemGap: Math.round(11 * sc), headGap: Math.round(26 * sc)
      };
      f.ln = Math.round(f.item * 1.34); f.lnSm = Math.round(f.itemSm * 1.34); f.lnFix = Math.round(f.fix * 1.34); f.lnSent = Math.round(f.sent * 1.40);
      ctx.font = '700 ' + f.item + 'px ' + FONT_SANS;
      var prosL = B.final.pros.map(function (t) { return wrapLines(ctx, t, CW - 44, 2); });
      ctx.font = '600 ' + f.itemSm + 'px ' + FONT_SANS;
      var consL = B.final.cons.map(function (t) { return wrapLines(ctx, t, CW - 44, 2); });
      ctx.font = '600 ' + f.fix + 'px ' + FONT_SANS;
      var fixesL = B.final.fixes.map(function (t) { return wrapLines(ctx, t, CW - 50, 2); });
      ctx.font = '800 ' + f.sent + 'px ' + FONT_SERIF;
      var sentL = wrapLines(ctx, B.final.sentence, CW - 48, 3);
      function bh(lines, lh, gap) { return lines.reduce(function (a, l) { return a + Math.max(1, l.length) * lh + gap; }, 0); }
      var hPros = f.sec + 14 + bh(prosL, f.ln, f.itemGap);
      var hCons = f.sec + 14 + bh(consL, f.lnSm, f.itemGap);
      var hFix = f.sec + 14 + bh(fixesL, f.lnFix, f.itemGap);
      var hSent = f.sentK + 16 + Math.max(1, sentL.length) * f.lnSent + 40;
      var total = hPros + f.headGap + hCons + f.headGap + hFix + f.headGap + hSent;
      res = { f: f, prosL: prosL, consL: consL, fixesL: fixesL, sentL: sentL, total: total, h: { pros: hPros, cons: hCons, fix: hFix, sent: hSent } };
      if (total <= availH) break;
    }
    return res;
  }

  function drawRoastPoster(chart) {
    var R = window.UnmyeongRoast; if (!R || !chart) return null;
    var B = R.build(chart, state.lang), ui = B.ui;
    var T = ROAST_T, W = 1080, H = 1350;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    // 배경 — 칠흑 + 진홍 크림슨 글로우 + 아래 황금 여운
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
    var g1 = ctx.createRadialGradient(W * 0.5, -70, 0, W * 0.5, -70, H * 0.78);
    g1.addColorStop(0, 'rgba(217,31,58,.50)'); g1.addColorStop(0.42, 'rgba(128,14,32,.24)'); g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
    var g2 = ctx.createRadialGradient(W * 0.5, H + 90, 0, W * 0.5, H + 90, H * 0.55);
    g2.addColorStop(0, 'rgba(246,200,76,.16)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
    // 미세한 사선 해저드 텍스처 (상단)
    ctx.save(); ctx.globalAlpha = 0.05; ctx.strokeStyle = T.crimsonHot; ctx.lineWidth = 2;
    for (var hx = -H; hx < W; hx += 26) { ctx.beginPath(); ctx.moveTo(hx, 0); ctx.lineTo(hx + 160, 160); ctx.stroke(); }
    ctx.restore();
    // 이중 프레임 — 진홍 + 금실
    ctx.strokeStyle = T.crimson; ctx.globalAlpha = 0.95; ctx.lineWidth = 3; rr(ctx, 26, 26, W - 52, H - 52, 22); ctx.stroke();
    ctx.strokeStyle = T.gold; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.4; rr(ctx, 40, 40, W - 80, H - 80, 14); ctx.stroke();
    ctx.globalAlpha = 1;

    var PAD = 72, CW = W - PAD * 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    // 헤더
    ctx.fillStyle = T.gold; ctx.font = '800 24px ' + FONT_SANS;
    ctx.fillText(ui.posterHead || 'HARD ROAST', PAD, 96);
    ctx.fillStyle = T.ink; ctx.font = '800 46px ' + FONT_SERIF;
    ctx.fillText(wrapLines(ctx, ui.posterTitle || '', CW - 140, 1)[0] || '', PAD, 152);
    rpSeal(ctx, W - PAD - 44, 118, 86, T, ui.posterStamp || '診斷');
    // 요약 칩 — 일주 · 격국 · 신강약 · 용신
    var chips = [ui.chipG60 + ' ' + B.chips.g60, ui.chipGeuk + ' ' + B.chips.geuk, ui.chipStrength + ' ' + B.chips.strength, ui.chipYongsin + ' ' + B.chips.yongsin];
    var cxp = PAD, cyp = 176;
    ctx.font = '800 21px ' + FONT_SANS;
    chips.forEach(function (c) {
      var tw = ctx.measureText(c).width + 30;
      if (cxp + tw > W - PAD) { cxp = PAD; cyp += 42; }
      ctx.fillStyle = 'rgba(217,31,58,.26)'; rr(ctx, cxp, cyp, tw, 34, 17); ctx.fill();
      ctx.strokeStyle = 'rgba(255,80,99,.62)'; ctx.lineWidth = 1.5; rr(ctx, cxp, cyp, tw, 34, 17); ctx.stroke();
      ctx.fillStyle = T.gold2; ctx.fillText(c, cxp + 15, cyp + 24);
      cxp += tw + 10;
    });
    var bodyTop = cyp + 34 + 22;
    var bottomY = H - 82;
    var availH = bottomY - bodyTop - 8;
    var L = rpLayout(ctx, B, ui, CW, availH);
    var f = L.f, y = bodyTop;

    function sectionTitle(txt) {
      ctx.fillStyle = T.gold; ctx.font = '800 ' + f.sec + 'px ' + FONT_SANS; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(txt, PAD, y + f.sec);
      var tw = ctx.measureText(txt).width;
      ctx.strokeStyle = 'rgba(246,200,76,.42)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(PAD + tw + 16, y + f.sec * 0.62); ctx.lineTo(W - PAD, y + f.sec * 0.62); ctx.stroke();
      y += f.sec + 14;
    }

    // ① 핵심 장점 3
    sectionTitle('✦ ' + (ui.prosTitle || ''));
    B.final.pros.forEach(function (t, i) {
      ctx.font = '800 ' + f.item + 'px ' + FONT_SANS; ctx.fillStyle = T.gold2;
      ctx.fillText('✦', PAD, y + f.item);
      ctx.font = '700 ' + f.item + 'px ' + FONT_SANS; ctx.fillStyle = T.ink;
      L.prosL[i].forEach(function (ln, li) { ctx.fillText(ln, PAD + 42, y + f.item + li * f.ln); });
      y += Math.max(1, L.prosL[i].length) * f.ln + f.itemGap;
    });
    y += f.headGap - 4;

    // ② 뼈아픈 약점 5
    sectionTitle('☠ ' + (ui.consTitle || ''));
    B.final.cons.forEach(function (t, i) {
      ctx.font = '800 ' + f.itemSm + 'px ' + FONT_SANS; ctx.fillStyle = T.crimsonHot;
      ctx.fillText(String(i + 1), PAD, y + f.itemSm);
      ctx.font = '600 ' + f.itemSm + 'px ' + FONT_SANS; ctx.fillStyle = T.ink2;
      L.consL[i].forEach(function (ln, li) { ctx.fillText(ln, PAD + 40, y + f.itemSm + li * f.lnSm); });
      y += Math.max(1, L.consL[i].length) * f.lnSm + f.itemGap;
    });
    y += f.headGap - 4;

    // ③ 현실 행동 처방 5
    sectionTitle('🧰 ' + (ui.fixesTitle || ''));
    B.final.fixes.forEach(function (t, i) {
      var nb = Math.round(f.fix * 1.35);
      ctx.fillStyle = 'rgba(246,200,76,.16)'; rr(ctx, PAD, y + 1, nb, nb, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(246,200,76,.6)'; ctx.lineWidth = 1.2; rr(ctx, PAD, y + 1, nb, nb, 6); ctx.stroke();
      ctx.font = '800 ' + Math.round(f.fix * 0.95) + 'px ' + FONT_SANS; ctx.fillStyle = T.gold2; ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), PAD + nb / 2, y + 1 + nb * 0.72); ctx.textAlign = 'left';
      ctx.font = '600 ' + f.fix + 'px ' + FONT_SANS; ctx.fillStyle = T.ink;
      L.fixesL[i].forEach(function (ln, li) { ctx.fillText(ln, PAD + nb + 12, y + f.fix + li * f.lnFix); });
      y += Math.max(1, L.fixesL[i].length) * f.lnFix + f.itemGap;
    });
    y += f.headGap - 2;

    // ④ 가장 뼈아픈 한 문장 — 진홍-블랙 패널 + 명조 큰 글씨
    var sentH = L.h.sent;
    var px0 = PAD - 14, pw = CW + 28, py0 = y, ph = Math.max(sentH, bottomY - y);
    var sg = ctx.createLinearGradient(0, py0, 0, py0 + ph);
    sg.addColorStop(0, 'rgba(120,12,28,.62)'); sg.addColorStop(1, 'rgba(26,5,12,.88)');
    ctx.fillStyle = sg; rr(ctx, px0, py0, pw, ph, 18); ctx.fill();
    ctx.strokeStyle = T.crimsonHot; ctx.globalAlpha = 0.8; ctx.lineWidth = 2; rr(ctx, px0, py0, pw, ph, 18); ctx.stroke();
    ctx.strokeStyle = T.gold; ctx.globalAlpha = 0.45; ctx.lineWidth = 1; rr(ctx, px0 + 7, py0 + 7, pw - 14, ph - 14, 12); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = T.gold; ctx.font = '800 ' + f.sentK + 'px ' + FONT_SANS;
    ctx.fillText('🔥 ' + (ui.sentenceTitle || ''), px0 + 24, py0 + 18 + f.sentK);
    ctx.fillStyle = T.gold2; ctx.font = '800 ' + f.sent + 'px ' + FONT_SERIF;
    var sy = py0 + 18 + f.sentK + 16 + f.sent;
    var sentLines = L.sentL;
    var sentBlockH = sentLines.length * f.lnSent;
    var sentTop = py0 + 18 + f.sentK + 16 + Math.max(0, (ph - (18 + f.sentK + 16) - sentBlockH - 16) / 2);
    sentLines.forEach(function (ln, li) {
      ctx.fillStyle = li === sentLines.length - 1 ? T.gold2 : T.ink;
      ctx.fillText(ln, px0 + 24, sentTop + f.sent + li * f.lnSent);
    });
    y = py0 + ph;

    // ⑤ 하단 워터마크
    ctx.strokeStyle = 'rgba(246,200,76,.34)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(PAD, bottomY); ctx.lineTo(W - PAD, bottomY); ctx.stroke();
    ctx.fillStyle = T.muted; ctx.font = '600 19px ' + FONT_SANS; ctx.textAlign = 'center';
    ctx.fillText(wrapLines(ctx, ui.posterWatermark || '', CW, 1)[0] || '', W / 2, bottomY + 36);
    ctx.textAlign = 'left';
    return cv;
  }

  function roastPosterFilename() {
    var base = state.lang === 'ko' ? '운명-매운맛-진단서' : state.lang === 'ja' ? '運命-激辛診断書' : 'Unmyeong-Hard-Roast-Report';
    return base + '.png';
  }
  function downloadRoastPoster(silent) {
    var cv = drawRoastPoster(state.chart);
    if (!cv) return null;
    var url = cv.toDataURL('image/png');
    var a = document.createElement('a');
    a.href = url; a.download = roastPosterFilename();
    document.body.appendChild(a); a.click(); a.remove();
    if (!silent) showToast(roastUiTxt('saveToast') || ui().posterToast);
    return cv;
  }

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
    lines.push(u.dayMaster + ': ' + c.dayGan + '(' + ganRead(c.dayGan) + ' ' + elemName(c.dayElem) + ') · ' + d.dayMaster[c.dayGan].title);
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
    lines.push('▶ ' + (PLAY_PHRASE[state.lang] || PLAY_PHRASE.ko) + ': ' + PLAY_URL);
    lines.push('');
    lines.push(u.disclaimer);
    return lines.filter(function (l) { return l !== null; }).join('\n');
  }

  /* ======================= SHARE CARD (Canvas PNG) ======================= */
  var THEMES = {
    ko: { bg: '#0B0812', glow: 'rgba(245,190,66,.22)', card: '#1A0D1A', ink: '#F5EDE0', ink2: '#D9C9B4', muted: '#A8967F', accent: '#F6C84C', accent2: '#FFE08A', accentInk: '#F8D466', seal: '#EF3340', sealInk: '#FFF3EC', dark: true, deco: 'gold',
      elem: { 목: '#5EE6A8', 화: '#FF6B5E', 토: '#F0B44A', 금: '#D5DCEA', 수: '#6FB6FF' }, elemBg: { 목: 'rgba(94,230,168,.18)', 화: 'rgba(255,107,94,.18)', 토: 'rgba(240,180,74,.18)', 금: 'rgba(213,220,234,.16)', 수: 'rgba(111,182,255,.18)' } },
    en: { bg: '#05050B', glow: 'rgba(168,85,247,.24)', card: '#12102A', ink: '#F5EDE0', ink2: '#CDD1E4', muted: '#989CBC', accent: '#C9A6FF', accent2: '#E2E8F0', accentInk: '#DCC4FF', seal: '#A855F7', sealInk: '#140A24', dark: true, deco: 'stars',
      elem: { 목: '#6FE6B0', 화: '#FF7F9E', 토: '#F0C060', 금: '#DDE3F0', 수: '#7FB8FF' }, elemBg: { 목: 'rgba(111,230,176,.18)', 화: 'rgba(255,127,158,.18)', 토: 'rgba(240,192,96,.18)', 금: 'rgba(221,227,240,.16)', 수: 'rgba(127,184,255,.18)' } },
    ja: { bg: '#070305', glow: 'rgba(255,59,48,.22)', card: '#1C0A0E', ink: '#F5EDE0', ink2: '#E2D0BC', muted: '#A59284', accent: '#FF4A3D', accent2: '#F2E4C6', accentInk: '#FF8A7E', seal: '#FF3B30', sealInk: '#1C0503', dark: true, deco: 'wave',
      elem: { 목: '#5EE6A8', 화: '#FF6B5E', 토: '#F0B44A', 금: '#E2E4F0', 수: '#6FB6FF' }, elemBg: { 목: 'rgba(94,230,168,.18)', 화: 'rgba(255,107,94,.18)', 토: 'rgba(240,180,74,.18)', 금: 'rgba(226,228,240,.16)', 수: 'rgba(111,182,255,.18)' } },
    hi: { bg: '#060814', glow: 'rgba(255,176,32,.22)', card: '#141B3E', ink: '#F5EDE0', ink2: '#E3CCA8', muted: '#AE9A7E', accent: '#FFB020', accent2: '#FFD77A', accentInk: '#FFC552', seal: '#E11D74', sealInk: '#FFF3DD', dark: true, deco: 'lotus',
      elem: { 목: '#6FE6B0', 화: '#FF7F70', 토: '#FFC24A', 금: '#E2E0EA', 수: '#7FB8FF' }, elemBg: { 목: 'rgba(111,230,176,.18)', 화: 'rgba(255,127,112,.18)', 토: 'rgba(255,194,74,.18)', 금: 'rgba(226,224,234,.16)', 수: 'rgba(127,184,255,.18)' } }
  };

  var HERO_SRC = { ko: './assets/hero-ko.jpg', en: './assets/hero-en.jpg', ja: './assets/hero-ja.jpg', hi: './assets/hero-hi.jpg' };
  var HERO_IMGS = {};
  function preloadHeroes() {
    LANGS.forEach(function (l) {
      try { var im = new Image(); im.src = HERO_SRC[l]; HERO_IMGS[l] = im; } catch (e) {}
    });
  }
  function drawHeroWatermark(ctx, W, H, T, lang) {
    var im = HERO_IMGS[lang];
    if (!im || !im.complete || !im.naturalWidth) return;
    ctx.save();
    var s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    var dw = im.naturalWidth * s, dh = im.naturalHeight * s;
    var dx = (W - dw) / 2, dy = (H - dh) * 0.26;
    if (T.dark) { ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.12; }
    else { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.115; }
    try { ctx.drawImage(im, dx, dy, dw, dh); } catch (e) {}
    // fade the watermark out toward the bottom so text stays crisp
    ctx.globalCompositeOperation = 'source-over';
    var grad = ctx.createLinearGradient(0, H * 0.30, 0, H);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.55, hexToRgba(T.bg, T.dark ? 0.30 : 0.10));
    grad.addColorStop(1, hexToRgba(T.bg, 0.92));
    ctx.globalAlpha = 1;
    ctx.fillStyle = grad;
    ctx.fillRect(0, H * 0.30, W, H * 0.70);
    ctx.restore();
  }
  function hexToRgba(hex, a) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wrapLines(ctx, text, maxW, maxLines) {
    var str = String(text).replace(/\s+/g, ' ').trim();
    var lines = [], i = 0, guard = 0;
    while (i < str.length && lines.length < maxLines && guard++ < 200) {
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

  var FONT_SERIF = '"Noto Serif CJK KR","Noto Serif KR","Noto Serif JP","Noto Serif Devanagari","Nanum Myeongjo","AppleMyungjo","Batang",serif';
  var FONT_SANS = '"Noto Sans CJK KR","Noto Sans KR","Noto Sans JP","Noto Sans Devanagari","Apple SD Gothic Neo",sans-serif';

  function paintPosterBackground(ctx, W, H, T, lang) {
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
    var g = ctx.createRadialGradient(W / 2, -60, 0, W / 2, -60, H * 0.72);
    g.addColorStop(0, T.glow); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // hero watermark (current country's hero image, faint)
    drawHeroWatermark(ctx, W, H, T, lang);

    // theme deco
    if (T.deco === 'stars') {
      var seed = 7;
      function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
      for (var i = 0; i < 110; i++) {
        var px = rnd() * W, py = rnd() * H * 0.8, pr = 0.8 + rnd() * 1.8;
        ctx.globalAlpha = 0.22 + rnd() * 0.6; ctx.fillStyle = T.accent2;
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (T.deco === 'lotus') {
      ctx.strokeStyle = T.accent; ctx.lineWidth = 1.5;
      for (var k = 0; k < 5; k++) {
        ctx.globalAlpha = 0.14 - k * 0.022;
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

    // frame (double)
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.85; ctx.lineWidth = 3;
    rr(ctx, 26, 26, W - 52, H - 52, 26); ctx.stroke();
    ctx.globalAlpha = 0.35; ctx.lineWidth = 1.2;
    rr(ctx, 42, 42, W - 84, H - 84, 18); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function posterHeader(ctx, W, T, u, chart, page) {
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = T.ink; ctx.font = '800 60px ' + FONT_SERIF;
    ctx.fillText(u.appName, 92, 108);
    ctx.fillStyle = T.accent; ctx.font = '700 21px ' + FONT_SANS;
    ctx.fillText(u.shareCardSub, 94, 144);
    drawSeal(ctx, W - 148, 102, 88, T, -6 * Math.PI / 180);
    ctx.fillStyle = T.muted; ctx.font = '700 18px ' + FONT_SANS; ctx.textAlign = 'right';
    ctx.fillText('Page ' + page + ' / 2', W - 92, 172);
    ctx.textAlign = 'left';
    var nm = chart.input.name ? fmt(u.resultFor, { name: chart.input.name }) : u.resultForAnon;
    ctx.fillStyle = T.ink; ctx.font = '800 44px ' + FONT_SANS;
    ctx.fillText(wrapLines(ctx, nm, W - 200, 1)[0], 92, 214);
    ctx.fillStyle = T.ink2; ctx.font = '600 22px ' + FONT_SANS;
    ctx.fillText(wrapLines(ctx, [u[chart.input.gender === 'M' ? 'male' : 'female'], calText(chart), fmt(u.ageAt, { age: chart.daYun.nowAge })].join(' · '), W - 200, 1)[0], 94, 248);
  }

  function posterFooter(ctx, W, T, u, footY) {
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.35; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(92, footY); ctx.lineTo(W - 92, footY); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = T.muted; ctx.font = '600 18px ' + FONT_SANS;
    ctx.fillText(wrapLines(ctx, u.cardFooter, W - 200, 1)[0], 92, footY + 30);
    ctx.fillStyle = T.accent; ctx.font = '700 18px ' + FONT_SANS;
    ctx.fillText('kiyoung762-design.github.io/saju-on', 92, footY + 60);
  }

  /* ---------- PAGE 1: 사주 원국 · 성향 · 5대 운세 ---------- */
  function drawPosterPage1(chart) {
    var T = THEMES[state.lang] || THEMES.ko;
    var u = ui(), d = D();
    var W = 1080, H = 1920;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    paintPosterBackground(ctx, W, H, T, state.lang);
    posterHeader(ctx, W, T, u, chart, 1);

    // pillars
    var order = chart.pillars.hour ? ['hour', 'day', 'month', 'year'] : ['day', 'month', 'year'];
    var n = order.length, left = 90, top = 272, gap = 16, boxW = (W - 180 - gap * (n - 1)) / n, boxH = 312;
    var labelKey = { hour: 'hourPillar', day: 'dayPillar', month: 'monthPillar', year: 'yearPillar' };
    order.forEach(function (k, idx) {
      var p = chart.pillars[k];
      var x = left + idx * (boxW + gap);
      ctx.fillStyle = T.card; rr(ctx, x, top, boxW, boxH, 20); ctx.fill();
      ctx.strokeStyle = T.accent; ctx.globalAlpha = k === 'day' ? 0.95 : 0.4; ctx.lineWidth = k === 'day' ? 4 : 2;
      rr(ctx, x, top, boxW, boxH, 20); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.28; ctx.lineWidth = 1;
      rr(ctx, x + 7, top + 7, boxW - 14, boxH - 14, 14); ctx.stroke(); ctx.globalAlpha = 1;
      var cx = x + boxW / 2;
      ctx.textAlign = 'center';
      ctx.fillStyle = k === 'day' ? T.accentInk : T.ink2; ctx.font = '800 20px ' + FONT_SANS;
      ctx.fillText(u[labelKey[k]], cx, top + 30);
      // localized reading small at top right? keep clean
      ctx.fillStyle = k === 'day' ? T.elem[p.ganElem] : T.ink; ctx.font = '800 80px ' + FONT_SERIF;
      ctx.fillText(p.gan, cx, top + 112);
      ctx.fillStyle = T.elem[p.ganElem]; ctx.font = '800 17px ' + FONT_SANS;
      ctx.fillText(wrapLines(ctx, d.elems[p.ganElem].name, boxW - 14, 1)[0], cx, top + 138);
      ctx.fillStyle = T.ink2; ctx.font = '700 18px ' + FONT_SANS;
      var godTxt = k === 'day' ? u.dayMaster : tenGodName(p.ganShiShen);
      ctx.fillText(wrapLines(ctx, godTxt, boxW - 14, 1)[0], cx, top + 166);
      ctx.fillStyle = T.ink; ctx.font = '800 80px ' + FONT_SERIF;
      ctx.fillText(p.zhi, cx, top + 244);
      ctx.fillStyle = T.elem[p.zhiElem]; ctx.font = '800 17px ' + FONT_SANS;
      ctx.fillText(wrapLines(ctx, d.elems[p.zhiElem].name, boxW - 14, 1)[0], cx, top + 270);
      ctx.fillStyle = T.muted; ctx.font = '700 16px ' + FONT_SANS;
      ctx.fillText(wrapLines(ctx, dishiName(p.diShi), boxW - 14, 1)[0], cx, top + 294);
    });
    ctx.textAlign = 'left';

    // elements balance
    var ey = 624;
    ctx.fillStyle = T.ink2; ctx.font = '800 21px ' + FONT_SANS;
    ctx.fillText(u.elementBalance, 92, ey);
    var colW = (W - 180) / 5;
    S.ELEMS.forEach(function (e, i) {
      var x = 90 + i * colW, cnt = chart.counts[e];
      ctx.fillStyle = T.elem[e]; ctx.font = '800 20px ' + FONT_SANS;
      ctx.fillText(wrapLines(ctx, d.elems[e].name, colW - 16, 1)[0], x, ey + 36);
      ctx.fillStyle = T.ink; ctx.font = '800 38px ' + FONT_SERIF;
      ctx.fillText(String(cnt), x, ey + 76);
      ctx.fillStyle = T.elemBg[e]; rr(ctx, x, ey + 86, colW - 26, 11, 6); ctx.fill();
      if (cnt) { ctx.fillStyle = T.elem[e]; rr(ctx, x, ey + 86, Math.max(14, (colW - 26) * Math.min(1, cnt / chart.totalChars)), 11, 6); ctx.fill(); }
    });
    // warnings (excess / deficit / low)
    var a = chart.analysis;
    var warnParts = [];
    a.excess.forEach(function (e) { warnParts.push(u.excessWarn + ' ' + d.elems[e].name); });
    a.lacking.forEach(function (e) { if (chart.counts[e] === 0) warnParts.push(u.deficitWarn + ' ' + d.elems[e].name); else warnParts.push(u.lowWarn + ' ' + d.elems[e].name); });
    if (warnParts.length) {
      ctx.fillStyle = T.seal; ctx.font = '700 17px ' + FONT_SANS;
      var wl = wrapLines(ctx, '◆ ' + warnParts.join('  ·  '), W - 184, 2);
      wl.forEach(function (line, i) { ctx.fillText(line, 92, ey + 124 + i * 21); });
    }

    // yongsin + lucky strip
    var sy = 792;
    ctx.fillStyle = T.card; rr(ctx, 90, sy, W - 180, 92, 18); ctx.fill();
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.6; ctx.lineWidth = 2; rr(ctx, 90, sy, W - 180, 92, 18); ctx.stroke(); ctx.globalAlpha = 1;
    var yTxt = u.yongsin + '  ' + elemName(chart.analysis.yongsin);
    ctx.fillStyle = T.accentInk; ctx.font = '800 25px ' + FONT_SERIF;
    ctx.fillText(wrapLines(ctx, yTxt, 440, 1)[0], 116, sy + 36);
    var subY = (chart.analysis.strength === 'strong' ? u.strengthStrong : u.strengthWeak) + '  ·  ' + u.huisin + ' ' + elemName(chart.analysis.huisin);
    var sfs = 16;
    ctx.fillStyle = T.ink2; ctx.font = '700 ' + sfs + 'px ' + FONT_SANS;
    while (sfs > 11 && ctx.measureText(subY).width > 440) { sfs -= 1; ctx.font = '700 ' + sfs + 'px ' + FONT_SANS; }
    ctx.fillText(wrapLines(ctx, subY, 440, 1)[0], 116, sy + 68);
    var luckyA = u.luckyColor + ' ' + d.elems[chart.analysis.yongsin].color + '  ·  ' + u.luckyNumbers + ' ' + d.elems[chart.analysis.yongsin].numbers;
    var luckyB = u.luckyDir + ' ' + d.elems[chart.analysis.yongsin].dir;
    ctx.textAlign = 'right'; ctx.fillStyle = T.ink2;
    var lfs = 16;
    ctx.font = '700 ' + lfs + 'px ' + FONT_SANS;
    while (lfs > 11 && ctx.measureText(luckyA).width > 350) { lfs -= 1; ctx.font = '700 ' + lfs + 'px ' + FONT_SANS; }
    ctx.fillText(wrapLines(ctx, luckyA, 350, 1)[0], W - 116, sy + 40);
    ctx.font = '700 16px ' + FONT_SANS;
    ctx.fillText(wrapLines(ctx, luckyB, 350, 1)[0], W - 116, sy + 68);
    ctx.textAlign = 'left';

    // deep reading 2x2: core / mask / money leak / forbidden nerve
    var dm = d.dayMaster[chart.dayGan];
    var blocks = [
      { k: u.cardPersona, v: dm.title + ' — ' + dm.persona },
      { k: u.cardMask, v: dm.mask },
      { k: u.cardMoney, v: dm.money },
      { k: u.cardThorn, v: dm.thorn }
    ];
    var gx = 90, gw = W - 180, colGap = 14, blockW = (gw - colGap) / 2, blockTop = 902;
    var blkPlans = blocks.map(function (b) {
      ctx.font = '600 16px ' + FONT_SANS;
      return { k: b.k, lines: wrapLines(ctx, b.v, blockW - 32, 4) };
    });
    var rowHeights = [0, 0];
    blkPlans.forEach(function (bp, i) { rowHeights[Math.floor(i / 2)] = Math.max(rowHeights[Math.floor(i / 2)], bp.lines.length * 20 + 38); });
    var rowTops = [blockTop, blockTop + rowHeights[0] + 10];
    blkPlans.forEach(function (bp, i) {
      var bx = gx + (i % 2) * (blockW + colGap);
      var by = rowTops[Math.floor(i / 2)], bh = rowHeights[Math.floor(i / 2)];
      ctx.fillStyle = T.card; rr(ctx, bx, by, blockW, bh, 14); ctx.fill();
      ctx.strokeStyle = T.accent; ctx.globalAlpha = i === 3 ? 0.55 : 0.3; ctx.lineWidth = i === 3 ? 1.6 : 1.2;
      rr(ctx, bx, by, blockW, bh, 14); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = i === 3 ? T.seal : T.accentInk; ctx.font = '800 15px ' + FONT_SANS;
      ctx.fillText(bp.k, bx + 16, by + 24);
      ctx.fillStyle = i === 3 ? T.ink : T.ink2; ctx.font = '600 16px ' + FONT_SANS;
      bp.lines.forEach(function (ln, li) { ctx.fillText(ln, bx + 16, by + 47 + li * 20); });
    });
    var blocksBottom = rowTops[1] + rowHeights[1];

    // eleven life fortunes (compact score grid — 11대 인생 총운)
    var fs = lifeScores(chart), F = d.fortunes;
    var ftTitleY = Math.max(1150, blocksBottom + 32);
    ctx.fillStyle = T.ink; ctx.font = '800 27px ' + FONT_SERIF;
    ctx.fillText(F.title, 92, ftTitleY);
    var tw = ctx.measureText(F.title).width;
    ctx.fillStyle = T.accent; ctx.font = '700 15px ' + FONT_SANS;
    ctx.fillText(F.sub, 92 + tw + 14, ftTitleY - 1);

    var fkeys = [['money', '💰'], ['business', '🏢'], ['docs', '📄'], ['love', '❤️'], ['benefactor', '🤝'], ['move', '🚚'], ['family', '🏠'], ['dispute', '⚖️'], ['health', '🩺'], ['travel', '✈️'], ['study', '📚']];
    var fcols = 3, fgap = 12, fgridW = W - 180, fcellW = (fgridW - fgap * (fcols - 1)) / fcols, fcellH = 104;
    var fgy = ftTitleY + 20;
    fkeys.forEach(function (x, i) {
      var col = i % fcols, row = Math.floor(i / fcols);
      var x0 = 90 + col * (fcellW + fgap), y0 = fgy + row * (fcellH + fgap);
      var f = F[x[0]], score = fs[x[0]];
      if (!f) return;
      ctx.fillStyle = T.card; rr(ctx, x0, y0, fcellW, fcellH, 14); ctx.fill();
      ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.42; ctx.lineWidth = 1.2; rr(ctx, x0, y0, fcellW, fcellH, 14); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
      ctx.font = '16px ' + FONT_SANS; ctx.fillStyle = T.ink; ctx.fillText(x[1], x0 + 14, y0 + 27);
      ctx.font = '800 18px ' + FONT_SERIF; ctx.fillText(wrapLines(ctx, f.name, fcellW - 78, 1)[0], x0 + 42, y0 + 27);
      ctx.textAlign = 'right'; ctx.fillStyle = T.accentInk; ctx.font = '800 24px ' + FONT_SERIF; ctx.fillText(String(score), x0 + fcellW - 16, y0 + 28);
      ctx.textAlign = 'left';
      var fbw = fcellW - 28;
      ctx.fillStyle = T.bg; rr(ctx, x0 + 14, y0 + 42, fbw, 7, 4); ctx.fill();
      ctx.fillStyle = T.accent; rr(ctx, x0 + 14, y0 + 42, Math.max(10, fbw * score / 100), 7, 4); ctx.fill();
      var band = f.bands.filter(function (b) { return score >= b.min; })[0] || f.bands[f.bands.length - 1];
      ctx.fillStyle = T.ink2; ctx.font = '600 13px ' + FONT_SANS;
      wrapLines(ctx, band.insight, fbw, 2).forEach(function (ln, li) { ctx.fillText(ln, x0 + 14, y0 + 62 + li * 16); });
    });
    var frows = Math.ceil(fkeys.length / fcols);
    var fgridBottom = fgy + frows * fcellH + (frows - 1) * fgap;
    posterFooter(ctx, W, T, u, Math.min(H - 90, Math.max(1800, fgridBottom + 30)));
    return cv;
  }

  /* ---------- PAGE 2: 대운 흐름 · 2027 정미년 상세 · 오늘의 운세 ---------- */
  function planMonthChips(ctx, list, x, maxW, u) {
    var rows = [], curRow = [], curX = 0;
    ctx.font = '700 16px ' + FONT_SANS;
    list.forEach(function (w) {
      var n = ((w.i + 1) % 12) + 1;
      var line1 = fmt(u.monthLabelFmt, { n: n }) + '  ' + w.ganZhi + (w.clash ? ' ⚡' : '');
      var line2 = u.monthApprox[w.i] || '';
      ctx.font = '700 16px ' + FONT_SANS; var w1 = ctx.measureText(line1).width;
      ctx.font = '600 12.5px ' + FONT_SANS; var w2 = ctx.measureText(line2).width;
      var cw = Math.min(maxW, Math.max(w1, w2) + 28);
      if (curRow.length && curX + cw > maxW) { rows.push(curRow); curRow = []; curX = 0; }
      curRow.push({ x: curX, w: cw, line1: line1, line2: line2, clash: !!w.clash });
      curX += cw + 10;
    });
    if (curRow.length) rows.push(curRow);
    return rows;
  }
  function drawChipRows(ctx, rows, x, y, T, isWarn) {
    var cy = y;
    rows.forEach(function (row) {
      row.forEach(function (c) {
        var cx = x + c.x;
        ctx.fillStyle = T.bg; rr(ctx, cx, cy, c.w, 50, 12); ctx.fill();
        ctx.strokeStyle = isWarn ? T.seal : T.accent; ctx.globalAlpha = isWarn ? 0.6 : 0.5; ctx.lineWidth = 1.4;
        rr(ctx, cx, cy, c.w, 50, 12); ctx.stroke(); ctx.globalAlpha = 1;
        ctx.fillStyle = isWarn ? T.seal : T.accentInk; ctx.font = '700 16px ' + FONT_SANS;
        ctx.fillText(wrapLines(ctx, c.line1, c.w - 16, 1)[0], cx + 14, cy + 22);
        ctx.fillStyle = T.muted; ctx.font = '600 12.5px ' + FONT_SANS;
        ctx.fillText(wrapLines(ctx, c.line2, c.w - 16, 1)[0], cx + 14, cy + 41);
      });
      cy += 58;
    });
    return rows.length * 58 - 8;
  }

  function drawPosterPage2(chart) {
    var T = THEMES[state.lang] || THEMES.ko;
    var u = ui(), d = D();
    var W = 1080, H = 1920;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    paintPosterBackground(ctx, W, H, T, state.lang);
    posterHeader(ctx, W, T, u, chart, 2);

    var X = 90, CW = W - 180, pad = 30, ix = X + pad, ir = X + CW - pad, iw = CW - pad * 2;

    /* ----- DaYun card ----- */
    var dy = chart.daYun;
    var dyY = 272, dyH = 270;
    ctx.fillStyle = T.card; rr(ctx, X, dyY, CW, dyH, 22); ctx.fill();
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.55; ctx.lineWidth = 2; rr(ctx, X, dyY, CW, dyH, 22); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.22; ctx.lineWidth = 1; rr(ctx, X + 8, dyY + 8, CW - 16, dyH - 16, 16); ctx.stroke(); ctx.globalAlpha = 1;

    ctx.textAlign = 'left';
    ctx.fillStyle = T.ink; ctx.font = '800 27px ' + FONT_SERIF;
    ctx.fillText(u.daYunTitle, ix, dyY + 46);
    var tW = ctx.measureText(u.daYunTitle).width;
    ctx.fillStyle = T.accent; ctx.font = '700 15px ' + FONT_SANS;
    ctx.fillText(u.daYunSub, ix + tW + 12, dyY + 45);
    ctx.textAlign = 'right'; ctx.fillStyle = T.muted; ctx.font = '700 17px ' + FONT_SANS;
    ctx.fillText(fmt(u.daYunNowAge, { age: dy.nowAge }), ir, dyY + 44);
    ctx.textAlign = 'left';

    var startYearNum = parseInt(String(dy.startSolar).slice(0, 4), 10);
    var ageAtStart = Math.max(0, startYearNum - chart.solarYear);
    var infoTxt = (dy.forward ? '↻ ' + u.daYunForward : '↺ ' + u.daYunBackward) + '  ·  ' + u.daYunStart + ' ' + fmt(u.daYunStartFmt, { age: ageAtStart, year: startYearNum });
    ctx.fillStyle = T.ink2; ctx.font = '700 17px ' + FONT_SANS;
    ctx.fillText(wrapLines(ctx, infoTxt, iw, 1)[0], ix, dyY + 72);
    ctx.fillStyle = T.muted; ctx.font = '600 14.5px ' + FONT_SANS;
    ctx.fillText(wrapLines(ctx, u.daYunRule, iw, 1)[0], ix, dyY + 94);

    // choose current & neighboring cycles
    var list = dy.list || [];
    var pos = -1;
    for (var i = 0; i < list.length; i++) { if (dy.currentYear >= list[i].startYear && dy.currentYear <= list[i].endYear) { pos = i; break; } }
    if (pos < 0) pos = 0;
    var startIdx = Math.max(0, Math.min(pos - 1, Math.max(0, list.length - 4)));
    var shown = list.slice(startIdx, startIdx + 4);
    var sn = shown.length || 1;
    var gap = 12, itemW = (iw - gap * (sn - 1)) / sn, itemTop = dyY + 116, itemH = 122;
    shown.forEach(function (it, idx) {
      var ix0 = ix + idx * (itemW + gap);
      var isNow = it.index === dy.currentIndex || (dy.currentIndex < 0 && idx === 0);
      ctx.fillStyle = isNow ? T.elemBg['토'] : T.bg;
      rr(ctx, ix0, itemTop, itemW, itemH, 14); ctx.fill();
      ctx.strokeStyle = T.accent; ctx.globalAlpha = isNow ? 0.95 : 0.3; ctx.lineWidth = isNow ? 2.6 : 1.2;
      rr(ctx, ix0, itemTop, itemW, itemH, 14); ctx.stroke(); ctx.globalAlpha = 1;
      var cx0 = ix0 + itemW / 2;
      ctx.textAlign = 'center';
      if (isNow) {
        ctx.fillStyle = T.accentInk; ctx.font = '800 12px ' + FONT_SANS;
        ctx.fillText('◆ ' + u.daYunNow, cx0, itemTop + 18);
      }
      ctx.fillStyle = isNow ? T.accentInk : T.ink; ctx.font = '800 36px ' + FONT_SERIF;
      ctx.fillText(it.ganZhi, cx0, itemTop + 58);
      ctx.fillStyle = T.muted; ctx.font = '700 13px ' + FONT_SANS;
      ctx.fillText((state.lang === 'ko' ? it.ganKo + '·' + it.zhiKo : ganRead(it.gan) + ' · ' + zhiRead(it.zhi)), cx0, itemTop + 78);
      ctx.fillStyle = T.ink2; ctx.font = '800 14px ' + FONT_SANS;
      ctx.fillText(tenGodName(it.ganSS), cx0, itemTop + 97);
      ctx.fillStyle = T.muted; ctx.font = '700 12.5px ' + FONT_SANS;
      ctx.fillText(fmt(u.ageAt, { age: (it.startAge - 1) + '–' + (it.endAge - 1) }) + ' · ' + it.startYear + '–' + it.endYear, cx0, itemTop + 114);
    });
    ctx.textAlign = 'left';

    /* ----- 2027 card (measure first, then draw) ----- */
    var f = S.yearFortune(chart, 2027);
    var g27 = d.groups[f.group], ss27 = d.ss[f.ganSS];
    var Y0 = dyY + dyH + 16;
    var cur = Y0 + 112; // overall label baseline

    ctx.font = '600 20px ' + FONT_SANS;
    var overallLines = wrapLines(ctx, ss27.year, iw, 4);
    ctx.font = '600 18px ' + FONT_SANS;
    var colW2 = (iw - 28) / 2;
    var workLines = wrapLines(ctx, g27.work, colW2 - 28, 4);
    var moneyLines = wrapLines(ctx, g27.money, colW2 - 28, 4);
    var loveLines = wrapLines(ctx, g27.love, iw - 28, 3);
    ctx.font = '600 18px ' + FONT_SANS;
    var adviceLines = wrapLines(ctx, g27.advice, iw - 40, 3);
    var warnRows = planMonthChips(ctx, f.warnMonths || [], ix, iw, u);
    var goodRows = planMonthChips(ctx, f.goodMonths || [], ix, iw, u);
    var warnH = warnRows.length ? warnRows.length * 58 - 8 : 0;
    var goodH = goodRows.length ? goodRows.length * 58 - 8 : 0;

    // compute heights
    var overallStep = 32 + (overallLines.length - 1) * 28 + 30;
    var row1H = 30 + (Math.max(workLines.length, moneyLines.length) - 1) * 25 + 30;
    var loveH = 30 + (loveLines.length - 1) * 25 + 30;
    var watchH = warnRows.length ? 28 + warnH + 20 : 0;
    var goodH2 = goodRows.length ? 28 + goodH + 20 : 0;
    var advBoxH = 42 + (adviceLines.length - 1) * 26 + 40;
    var cardBottom = cur + overallStep + row1H + loveH + watchH + goodH2 + advBoxH + 22;
    var cardH = cardBottom - Y0;

    ctx.fillStyle = T.card; rr(ctx, X, Y0, CW, cardH, 22); ctx.fill();
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.55; ctx.lineWidth = 2; rr(ctx, X, Y0, CW, cardH, 22); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.22; ctx.lineWidth = 1; rr(ctx, X + 8, Y0 + 8, CW - 16, cardH - 16, 16); ctx.stroke(); ctx.globalAlpha = 1;

    // header
    ctx.textAlign = 'left';
    ctx.font = '800 26px ' + FONT_SERIF;
    var chipTxt = f.ganZhi, chipW = ctx.measureText(chipTxt).width + 28;
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.8; ctx.lineWidth = 1.6;
    rr(ctx, ix, Y0 + 20, chipW, 44, 10); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = T.accentInk; ctx.fillText(chipTxt, ix + 14, Y0 + 52);
    var titleX = ix + chipW + 14;
    var scoreTxt = String(f.score), unitTxt = u.scoreUnit || '';
    ctx.font = '800 60px ' + FONT_SERIF;
    var scoreW = ctx.measureText(scoreTxt).width;
    ctx.font = '700 20px ' + FONT_SANS;
    var unitW = ctx.measureText(unitTxt).width;
    var scoreStart = ir - scoreW - 8 - unitW;
    ctx.font = '800 60px ' + FONT_SERIF; ctx.fillStyle = T.accentInk;
    ctx.fillText(scoreTxt, scoreStart, Y0 + 64);
    ctx.font = '700 20px ' + FONT_SANS; ctx.fillStyle = T.muted;
    ctx.fillText(unitTxt, scoreStart + scoreW + 8, Y0 + 64);
    ctx.font = '800 28px ' + FONT_SERIF; ctx.fillStyle = T.ink;
    ctx.fillText(wrapLines(ctx, u.year2027Title, scoreStart - titleX - 20, 1)[0], titleX, Y0 + 54);
    ctx.fillStyle = T.muted; ctx.font = '600 15px ' + FONT_SANS; ctx.textAlign = 'right';
    ctx.fillText(wrapLines(ctx, u.yearScoreLabel, 240, 1)[0], ir, Y0 + 88);
    ctx.textAlign = 'left';
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.25; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(ix, Y0 + 98); ctx.lineTo(ir, Y0 + 98); ctx.stroke(); ctx.globalAlpha = 1;

    // overall
    cur = Y0 + 130;
    ctx.fillStyle = T.accent; ctx.font = '800 19px ' + FONT_SANS;
    ctx.fillText('◆ ' + u.overall, ix, cur);
    ctx.fillStyle = T.ink; ctx.font = '600 20px ' + FONT_SANS;
    overallLines.forEach(function (ln, i) { ctx.fillText(ln, ix, cur + 32 + i * 28); });
    cur += overallStep;

    // two columns: work | wealth
    function twoCol(lx, label, lines, yBase) {
      ctx.fillStyle = T.accent; ctx.font = '800 19px ' + FONT_SANS;
      ctx.fillText(label, lx, yBase);
      ctx.fillStyle = T.ink2; ctx.font = '600 18px ' + FONT_SANS;
      lines.forEach(function (ln, i) { ctx.fillText(ln, lx, yBase + 30 + i * 25); });
    }
    twoCol(ix, '◆ ' + u.work, workLines, cur);
    twoCol(ix + colW2 + 28, '◆ ' + u.wealth, moneyLines, cur);
    cur += row1H;
    // relationship full width
    ctx.fillStyle = T.accent; ctx.font = '800 19px ' + FONT_SANS;
    ctx.fillText('◆ ' + u.relationship, ix, cur);
    ctx.fillStyle = T.ink2; ctx.font = '600 18px ' + FONT_SANS;
    loveLines.forEach(function (ln, i) { ctx.fillText(ln, ix, cur + 30 + i * 25); });
    cur += loveH;

    // watch months
    if (warnRows.length) {
      ctx.fillStyle = T.seal; ctx.font = '800 19px ' + FONT_SANS;
      ctx.fillText('◆ ' + u.watchMonths, ix, cur);
      drawChipRows(ctx, warnRows, ix, cur + 12, T, true);
      cur += 28 + warnH + 20;
    }
    // good months
    if (goodRows.length) {
      ctx.fillStyle = T.accentInk; ctx.font = '800 19px ' + FONT_SANS;
      ctx.fillText('◆ ' + u.goodMonths, ix, cur);
      drawChipRows(ctx, goodRows, ix, cur + 12, T, false);
      cur += 28 + goodH + 20;
    }
    // advice (avoid) box
    ctx.fillStyle = T.elemBg['화']; ctx.globalAlpha = 0.95;
    rr(ctx, ix - 4, cur, iw + 8, advBoxH, 14); ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = T.seal; ctx.globalAlpha = 0.4; ctx.lineWidth = 1.4;
    rr(ctx, ix - 4, cur, iw + 8, advBoxH, 14); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = T.seal; ctx.font = '800 19px ' + FONT_SANS;
    ctx.fillText('◆ ' + u.yearAvoidLabel, ix + 12, cur + 28);
    ctx.fillStyle = T.ink; ctx.font = '600 18px ' + FONT_SANS;
    adviceLines.forEach(function (ln, i) { ctx.fillText(ln, ix + 12, cur + 58 + i * 26); });
    cur += advBoxH + 22;

    /* ----- Today card ----- */
    var tf = S.todayFortune(chart, new Date());
    var tg = d.groups[tf.group];
    var todayY = Y0 + cardH + 16;
    ctx.font = '600 18px ' + FONT_SANS;
    var todayLines = wrapLines(ctx, d.ss[tf.ganSS].today, iw - 170, 2);
    var todayH = 104 + (todayLines.length - 1) * 25 + 30;
    ctx.fillStyle = T.card; rr(ctx, X, todayY, CW, todayH, 22); ctx.fill();
    ctx.strokeStyle = T.accent; ctx.globalAlpha = 0.5; ctx.lineWidth = 2; rr(ctx, X, todayY, CW, todayH, 22); ctx.stroke(); ctx.globalAlpha = 1;

    ctx.textAlign = 'left';
    ctx.fillStyle = T.ink; ctx.font = '800 25px ' + FONT_SERIF;
    ctx.fillText(u.todayTitle, ix, todayY + 42);
    var tW2 = ctx.measureText(u.todayTitle).width;
    ctx.fillStyle = T.accent; ctx.font = '700 15px ' + FONT_SANS;
    ctx.fillText(u.todaySub || '', ix + tW2 + 12, todayY + 41);
    ctx.textAlign = 'right'; ctx.fillStyle = T.accentInk; ctx.font = '800 40px ' + FONT_SERIF;
    ctx.fillText(String(tf.score) + ' ' + (u.scoreUnit || ''), ir, todayY + 46);
    ctx.textAlign = 'left';
    var tj = tf.y + '.' + pad2(tf.m) + '.' + pad2(tf.d) + '  ·  ' + u.todayIljin + ' ' + tf.ganZhi + ' (' + ganRead(tf.gan) + (state.lang === 'ko' ? '·' : ' · ') + zhiRead(tf.zhi) + ')  ·  ' + tenGodName(tf.ganSS);
    ctx.fillStyle = T.ink2; ctx.font = '700 17px ' + FONT_SANS;
    ctx.fillText(wrapLines(ctx, tj, iw, 1)[0], ix, todayY + 74);
    ctx.fillStyle = T.ink; ctx.font = '600 18px ' + FONT_SANS;
    todayLines.forEach(function (ln, i) { ctx.fillText(ln, ix, todayY + 104 + i * 25); });
    var todayBottom = todayY + todayH;

    /* ----- disclaimer & footer ----- */
    var footY = Math.max(1766, todayBottom + 66);
    if (footY > 1812) footY = 1812;
    ctx.fillStyle = T.muted; ctx.font = '600 15.5px ' + FONT_SANS;
    var discLines = wrapLines(ctx, u.disclaimer, iw, 2);
    var discStart = footY - 20 - (discLines.length - 1) * 22 - 18;
    discLines.forEach(function (ln, i) { ctx.fillText(ln, ix, discStart + i * 22); });
    posterFooter(ctx, W, T, u, footY);
    return cv;
  }

  function drawShareCard(chart) { return drawPosterPage1(chart); }
  function drawPosterPage(chart, page) { return page === 2 ? drawPosterPage2(chart) : drawPosterPage1(chart); }

  /* ------------------------------------------------------------
     새로고침·재실행 시 첫 입력 화면으로 깔끔하게 초기화
     (저장한 사주 목록 localStorage unmyeong_saved_v1 과 언어 설정만 유지)
     ------------------------------------------------------------ */
  function resetMainForm() {
    var n = $('#nameInput'); if (n) n.value = '';
    $$('input[name="gender"]').forEach(function (r) { r.checked = r.value === 'M'; });
    $$('input[name="cal"]').forEach(function (r) { r.checked = r.value === 'solar'; });
    var lp = $('#leapChk'); if (lp) lp.checked = false;
    var lf = $('#leapField'); if (lf) lf.hidden = true;
    var un = $('#unknownChk'); if (un) un.checked = false;
    buildMainSelects(false);
    onUnknownChange();
    var err = $('#formError'); if (err) { err.hidden = true; err.textContent = ''; }
  }
  function resetSessionState() {
    state.chart = null; state.compat = null; state.tab = 'chart'; state.view = 'input';
    $$('#tabs .tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === 'chart';
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    ['chart', 'yun', 'compat', 'share', 'ask', 'today'].forEach(function (k) {
      var pnl = $('#tab-' + k);
      if (pnl) { pnl.hidden = k !== 'chart'; pnl.innerHTML = ''; }
    });
    if (window.UnmyeongAsk) window.UnmyeongAsk.reset();
    if (V15 && V15.resetSession) V15.resetSession();
    if (window.UnmyeongV16) window.UnmyeongV16.resetSession();
    $('#viewResult').hidden = true;
    $('#viewInput').hidden = false;
    resetMainForm();
    try { window.scrollTo(0, 0); } catch (e) {}
    try {
      ['unmyeong_chart_v1', 'unmyeong_result_v1', 'unmyeong_state_v1', 'unmyeong_last_v1', 'unmyeong_compat_v1'].forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
  }

  /* ======================= INTRO COVER (전면 표지) ======================= */
  function initIntroCover() {
    var cover = $('#introCover'); if (!cover) return;
    var dismissed = false;
    try { document.documentElement.classList.add('intro-open'); } catch (e) {}
    function dismiss() {
      if (dismissed || !cover || cover.hidden) return;
      dismissed = true;
      // 첫 사용자 제스처에서 앰비언트 사운드 시작
      if (window.UnmyeongSound) window.UnmyeongSound.ensure();
      cover.classList.add('is-leaving');
      cover.setAttribute('aria-hidden', 'true');
      try { document.documentElement.classList.remove('intro-open'); } catch (e) {}
      window.setTimeout(function () {
        cover.hidden = true;
        cover.classList.remove('is-leaving');
      }, 600);
    }
    // 표지 어디를 탭해도 시작(버튼 포함)
    cover.addEventListener('click', dismiss);
    document.addEventListener('keydown', function (e) {
      if (dismissed || cover.hidden) return;
      if (e.target && e.target.closest && e.target.closest('.geo-pill')) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); dismiss(); }
    });
  }

  /* ======================= INIT ======================= */
  function init() {
    try { document.documentElement.setAttribute('data-promo-free', CONFIG.PROMO_FREE_OPEN ? '1' : '0'); } catch (e) {}
    var savedLang = null;
    try { savedLang = localStorage.getItem(LS_LANG); } catch (e) {}
    if (LANGS.indexOf(savedLang) < 0) savedLang = null;

    // lang switch — 직접 고른 언어는 수동(manual): GPS 자동 전환이 덮어쓰지 않는다
    $('#langSwitch').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-lang]'); if (!b) return;
      geo.mode = 'manual'; geoSave();
      applyLang(b.getAttribute('data-lang'));
      renderGeoUi();
    });
    // 📍 현위치 배지 — 누르면 다시 GPS 자동 모드
    $$('.geo-pill').forEach(function (b) { b.addEventListener('click', geoOnTap); });
    // tabs
    $('#tabs').addEventListener('click', function (e) {
      var b = e.target.closest('.tab[data-tab]'); if (!b) return;
      switchTab(b.getAttribute('data-tab'));
    });
    // 내 사주 탭 — 「사주에 바로 물어보기」 배너 → 질문 탭 / v14 풀이 모드 전환 · 매운맛 진단서 저장
    $('#tab-chart').addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var j = t.closest('#askJump');
      if (j) {
        switchTab('ask');
        var tb = $('#tabs'); if (tb && tb.scrollIntoView) tb.scrollIntoView({ block: 'start' });
        return;
      }
      var m = t.closest('[data-roast-mode]');
      if (m) {
        var mode = m.getAttribute('data-roast-mode') === 'classic' ? 'classic' : 'roast';
        if (state.roastMode !== mode) {
          state.roastMode = mode;
          if (state.chart) { $('#tab-chart').innerHTML = chartTabHtml(state.chart); bindFortunes(); }
        }
        return;
      }
      var sv = t.closest('#roastSaveBtn');
      if (sv) { try { downloadRoastPoster(); } catch (err) { showToast(ui().errGeneric); } }
    });
    // 신당 한 줄 문답(질문 탭) 이벤트 위임 + 다시 그리기
    if (window.UnmyeongAsk) {
      window.UnmyeongAsk.bind({
        rerender: function () {
          if (!state.chart) return;
          $('#tab-ask').innerHTML = window.UnmyeongAsk.tabHtml(state.chart, state.lang, lifeScores(state.chart));
        }
      });
    }
    $('#editBtn').addEventListener('click', showInput);

    // sound toggle (Web Audio ambient)
    var soundBtn = $('#soundToggle');
    if (soundBtn) {
      soundBtn.addEventListener('click', function () {
        if (window.UnmyeongSound) window.UnmyeongSound.toggle();
        syncSoundUi();
      });
    }
    syncSoundUi();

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
      try { chart = V15 ? V15.compute(inp) : S.compute(inp); }
      catch (err) { errEl.textContent = errText(err); errEl.hidden = false; return; }
      if (window.UnmyeongSound) window.UnmyeongSound.ensure();
      showLoading(function () {
        if (window.UnmyeongAsk) window.UnmyeongAsk.reset();
        state.chart = chart; state.compat = null; state.tab = 'chart';
        var V16 = window.UnmyeongV16;
        if (V16 && V16.playOpening) {
          V16.playOpening({
            onStart: function () { showResult({ deferSeal: true, fromOpening: true }); },
            onStamp: function () { if (window.UnmyeongSound) window.UnmyeongSound.stamp(); },
            onEnd: function () { stampSeal(); }
          });
        } else {
          showResult();
        }
      });
    });

    preloadHeroes();
    if ('scrollRestoration' in history) { try { history.scrollRestoration = 'manual'; } catch (e) {} }
    // 언어 초기값: 수동 선택이 있으면 존중, 없으면 타임존으로 즉시(깜빡임 없이) 결정
    geoLoad();
    var s1 = geoFromTimezone();
    var startLang;
    if (geo.mode === 'manual' && savedLang) {
      startLang = savedLang;
      geo.region = geo.savedRegion || s1.region;
      geo.src = geo.savedSrc || (geo.savedRegion ? 'gps' : s1.src);
    } else {
      geo.mode = 'auto';
      startLang = s1.lang;
      geo.region = s1.region;
      geo.src = s1.src;
      geoSave();
    }
    applyLang(startLang, { silent: true });
    renderGeoUi();
    // 2단계: GPS 정밀 판별 (허용돼 있으면 팝업 없이, prompt면 첫 진입 1회만 시도)
    if (geo.mode === 'auto') geoAskAndLocate();

    resetSessionState();
    showInput();
    initIntroCover();
    if (V15 && V15.attach) V15.attach(v15api);

    // 뒤로가기 캐시(bfcache)로 돌아와도 첫 입력 화면으로 초기화
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) { resetSessionState(); showInput(); }
    });

    // PWA: 서비스 워커 등록(오프라인 캐시). 새 버전은 즉시 활성화.
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
          try { reg.update(); } catch (e) {}
          if (reg.waiting) { try { reg.waiting.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {} }
          reg.addEventListener('updatefound', function () {
            var nw = reg.installing;
            if (nw) nw.addEventListener('statechange', function () {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                try { nw.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {}
              }
            });
          });
        }).catch(function () {});
      });
    }
  }

  /* ======================= v15 연결 함수 ======================= */
  function openChartFromInput(inp) {
    var chart = V15 ? V15.compute(inp) : S.compute(inp);
    if (window.UnmyeongAsk) window.UnmyeongAsk.reset();
    try { writeMainInput({ name: inp.name || '', gender: inp.gender === 'M' ? 'M' : 'F', cal: inp.cal === 'lunar' ? 'lunar' : 'solar', leap: !!inp.leap, y: +inp.y, m: +inp.m, d: +inp.d, hourUnknown: !!inp.hourUnknown, hour: inp.hourUnknown ? 12 : +inp.hour, minute: inp.hourUnknown ? 0 : +inp.minute }); } catch (e) {}
    state.chart = chart; state.compat = null; state.tab = 'chart';
    showResult();
  }
  function openCompatPair(inpA, inpB, mode) {
    var cA = V15 ? V15.compute(inpA) : S.compute(inpA);
    var cB = V15 ? V15.compute(inpB) : S.compute(inpB);
    var res = S.compat(cA, cB);
    state.chart = cA;
    state.compat = { chart: cB, input: inpB, score: res.score, items: res.items, axes: res.axes, mode: mode || 'lover' };
    state.tab = 'compat';
    showResult();
  }
  function recomputeV15() {
    if (!state.chart) return;
    var orig = state.chart.input;
    state.chart = V15 ? V15.compute(orig) : S.compute(orig);
    if (state.compat) {
      var inpB = state.compat.input;
      var cB = V15 ? V15.compute(inpB) : S.compute(inpB);
      var res = S.compat(state.chart, cB);
      state.compat = { chart: cB, input: inpB, score: res.score, items: res.items, axes: res.axes, mode: state.compat.mode };
    }
    renderResult();
    if (V15) showToast(V15.pui().precApplyToast || '');
  }
  function rerenderShare(opts) {
    if (!state.chart || !V15) return;
    var keep = opts && opts.keepScroll;
    var vs = $('#vaultCard');
    if (vs && vs.parentNode) {
      var y = keep ? window.scrollY : null;
      var tmp = document.createElement('div');
      tmp.innerHTML = V15.vaultHtml(state.chart);
      if (tmp.firstChild) vs.parentNode.replaceChild(tmp.firstChild, vs);
      if (y != null) window.scrollTo(0, y);
    } else {
      $('#tab-share').innerHTML = shareTabHtml(state.chart);
      bindShareTab();
    }
  }
  function rerenderToday() {
    if (!state.chart || !V15) return;
    var box = $('#tab-today'); if (!box) return;
    var y = window.scrollY;
    box.innerHTML = V15.todayTabHtml(state.chart);
    window.scrollTo(0, y);
  }
  var v15api = {
    isResult: function () { return state.view === 'result' && !!state.chart; },
    getState: function () { return state; },
    recompute: recomputeV15,
    openChartFromInput: openChartFromInput,
    openCompatPair: openCompatPair,
    rerenderShare: rerenderShare,
    rerenderToday: rerenderToday,
    toast: function (msg) { if (msg) showToast(msg); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.UnmyeongApp = {
    config: CONFIG,
    PROMO_VIDEO_URL: CONFIG.PROMO_VIDEO_URL,
    getState: function () { return state; },
    lifeScores: lifeScores,
    switchTab: switchTab,
    applyLang: applyLang,
    drawShareCard: drawShareCard,
    drawPosterPage1: drawPosterPage1,
    drawPosterPage2: drawPosterPage2,
    drawRoastPoster: drawRoastPoster,
    buildShareText: buildShareText,
    showInput: showInput,
    showResult: showResult,
    openChartFromInput: openChartFromInput,
    openCompatPair: openCompatPair,
    recompute: recomputeV15,
    rerenderShare: rerenderShare,
    rerenderToday: rerenderToday,
    geo: function () { return { region: geo.region, src: geo.src, mode: geo.mode, locating: geo.locating, lastErr: geo.lastErr }; },
    geoRegionFromCoords: geoRegionFromCoords
  };
})();
