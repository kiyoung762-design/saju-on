/* ============================================================
   운명(運命) v19 — 맛보기 + 블러 잠금(PRO) + 복채 결제 브릿지
   ------------------------------------------------------------
   · 무료 공개 : 10초 신당 오프닝 · 정밀 만세력 사주 원국 8글자 ·
                 오행 5기운 레이더 · 오늘의 일진 · 성우 도입/일간 맛보기(첫 2클립) ·
                 각 운세 카드 상단 요약(점수·한 줄)
   · PRO 잠금 (unmyeong_pro_lifetime · ₩3,900 1회 결제 평생 소장)
       ① 11대 인생 총운 상세 풀이(요약 점수·한 줄은 보이고 본문 블러)
       ② 2027 정미년 열두 달 달력(1~2월 맛보기, 3~12월 블러)
       ③ 10년 대운 그래프 상세 해설(그래프 실루엣·현재 대운 요약만 무료)
       ④ 2인 궁합 상세 분석(케미 점수·한 줄 요약 무료, 상세·해법 블러)
       ⑤ 매운맛 팩트폭격 전체 진단(첫 한 방 팩폭만 무료, 나머지 블러)
       ⑥ 내 사주 포스터 PNG 저장 · 사주함 2명 이상 추가 → PRO 모달
   · 동작 모드
       - 기본 웹(GitHub Pages) + PROMO_FREE_OPEN: true → 전체 무료 + «무료 체험 중» 슬림 배너
       - 웹 미리보기 ?paywall=1 → 실제 3,900원 블러 잠금 화면 그대로 체험
       - Android 앱(window.__UNMYEONG_APP__ === true · window.UnmyeongBilling ·
         UA UnmyeongAndroid/19+ ) → 자동 페이월 ON + 네이티브 Play Billing 호출
       - ?paywall=0 → 브라우저에서 강제 해제(QA용)
   · 네이티브 결제 브릿지 계약 (v19.1 Android WebView)
       window.UnmyeongBilling = {
         getProductDetails(productId) -> JSON string {productId, formattedPrice, title} | null,
         purchase(productId)          -> void  (Play Billing 구매창 호출),
         restore()                    -> void  (기존 구매 조회)
       }
       window.__UNMYEONG_APP__ = true  (페이지 로드 전 주입)
       네이티브 → 웹 결과: window.UnmyeongPro.onBillingResult(json|object)
         성공 {ok:true, type:'purchase'|'restore', productId:'unmyeong_pro_lifetime',
               purchaseToken:'...', formattedPrice:'₩3,900'}
         취소 {ok:false, cancelled:true, code:'USER_CANCELED'}
         복원 없음 {ok:false, restored:false, code:'NO_PURCHASE'}
         실패 {ok:false, code:'...', message:'...'}
       가격 갱신: window.UnmyeongPro.onPrice('₩3,900')
   ============================================================ */
(function () {
  'use strict';

  var PRODUCT_ID = 'unmyeong_pro_lifetime';
  var PRICE_KRW = 3900;
  var LS_PRO = 'unmyeong_pro_v19';
  var LS_PRICE = 'unmyeong_pro_price_v19';
  var FREE_VOICE_CLIPS = 2;
  var LANGS = ['ko', 'en', 'ja', 'hi'];

  /* ---------- 4개국 문구 (EN/JA/HI 한글 0글자) ---------- */
  var TXT = {
    ko: {
      banner: '✨ 무료 체험 중 — 모든 운세가 열려 있습니다',
      veilSub: '블러 잠금 · 복채 한 번으로 평생',
      lockShort: '전체 풀이 보기',
      voiceLock: '성우 풀이는 도입·일간 맛보기까지 — 나머지 3클립은 PRO',
      modalEyebrow: '운명 · 평생 소장 PRO',
      modalTitle: '복채 한 번으로 내 운명 평생 보기',
      badgeFmt: '{price} · 1회 결제 평생 소장',
      cta: '복채 3,900원으로 전체 보기',
      ctaFmt: '복채 {price}으로 전체 보기',
      benefits: [
        '11대 인생 총운 — 상세 풀이 전부',
        '2027 정미년 열두 달 달력 전체',
        '매운맛 팩트폭격 · 대운 심층 해설 · 2인 궁합 상세',
        '내 사주 포스터 PNG 저장 · 사주함 여러 명'
      ],
      restore: '구매 복원',
      close: '지금은 맛보기만 볼게요',
      secure: 'Google Play 인앱 결제 · 1회 결제 · 평생 소장',
      notePreview: '미리보기 모드 — 실제 결제는 플레이 스토어 앱에서 진행됩니다.',
      noteBusy: '결제 창을 여는 중…',
      noteCancel: '결제가 취소되었습니다.',
      noteFail: '결제를 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.',
      noteNoPurchase: '복원할 구매 내역이 없습니다.',
      noteSoon: '결제 모듈을 준비 중입니다.',
      toastPro: 'PRO가 열렸습니다 — 모든 운세를 평생 볼 수 있습니다.',
      ariaOpen: '프리미엄 잠금 — 복채 3,900원으로 전체 보기',
      ariaClose: 'PRO 결제 창 닫기'
    },
    en: {
      banner: '✨ Free trial — every reading is unlocked',
      veilSub: 'Locked · one offering, yours forever',
      lockShort: 'Unlock full reading',
      voiceLock: 'Voice reading teaser ends here — 3 more clips with PRO',
      modalEyebrow: 'UNMYEONG · LIFETIME PRO',
      modalTitle: 'Unlock Your Full Destiny Forever',
      badgeFmt: '{price} · One-time payment · Lifetime access',
      cta: 'Unlock All for ₩3,900',
      ctaFmt: 'Unlock All for {price}',
      benefits: [
        'All 11 life-fortune in-depth readings',
        'The full 12-month 2027 calendar',
        'Full roast diagnosis, decade luck & couple compatibility',
        'Save your saju poster PNG · add more people to the vault'
      ],
      restore: 'Restore purchase',
      close: 'Just browsing the preview',
      secure: 'Google Play in-app purchase · one-time · keep forever',
      notePreview: 'Preview mode — the real payment happens in the Play Store app.',
      noteBusy: 'Opening Google Play…',
      noteCancel: 'Purchase cancelled.',
      noteFail: 'Could not start the purchase. Please try again in a moment.',
      noteNoPurchase: 'No previous purchase found.',
      noteSoon: 'Billing is being prepared.',
      toastPro: 'PRO unlocked — every reading is yours forever.',
      ariaOpen: 'Premium lock — unlock everything for ₩3,900',
      ariaClose: 'Close PRO checkout'
    },
    ja: {
      banner: '✨ 無料体験中 — すべての鑑定が解放中',
      veilSub: 'ぼかしロック · 一度のご布施で永久',
      lockShort: '全文を見る',
      voiceLock: '音声鑑定は導入・日干の試聴まで — 残り3編はPRO',
      modalEyebrow: '運命 · 生涯プレミアム',
      modalTitle: '生涯プレミアム解除',
      badgeFmt: '{price} · 一回払い・永久保存',
      cta: '₩3,900で全文を解放',
      ctaFmt: '{price}で全文を解放',
      benefits: [
        '十一大人生運の詳細鑑定すべて',
        '2027年十二ヶ月カレンダー全文',
        '辛口診断・大運深層解説・二人の相性詳細',
        '四柱ポスターPNG保存・保管庫に複数名'
      ],
      restore: '購入の復元',
      close: '今はプレビューだけ見る',
      secure: 'Google Play アプリ内課金 · 一回払い · 永久保存',
      notePreview: 'プレビューモード — 実際の支払いはPlayストアアプリで行われます。',
      noteBusy: 'Google Playを開いています…',
      noteCancel: '購入がキャンセルされました。',
      noteFail: '購入を開始できませんでした。しばらくしてから再試行してください。',
      noteNoPurchase: '復元できる購入が見つかりません。',
      noteSoon: '決済モジュールを準備中です。',
      toastPro: 'PRO解放 — すべての鑑定を永久に。',
      ariaOpen: 'プレミアムロック — ₩3,900で全文を見る',
      ariaClose: 'PRO決済ウィンドウを閉じる'
    },
    hi: {
      banner: '✨ मुफ़्त परीक्षण — सभी फल खुले हैं',
      veilSub: 'धुंधला लॉक · एक बार में सदा के लिए',
      lockShort: 'पूरा फल देखें',
      voiceLock: 'वॉइस पाठ की झलक यहीं तक — शेष 3 क्लिप PRO में',
      modalEyebrow: 'नियति · आजीवन PRO',
      modalTitle: 'आजीवन पूर्ण फल अनलॉक करें',
      badgeFmt: '{price} · एक बार भुगतान · आजीवन',
      cta: '₩3,900 में पूरा फल देखें',
      ctaFmt: '{price} में पूरा फल देखें',
      benefits: [
        'सभी 11 जीवन-भाग्य विस्तृत फल',
        '2027 के बारहों महीनों का पूरा कैलेंडर',
        'पूरा कड़वा विश्लेषण, दशक भाग्य व दो-व्यक्ति अनुकूलता',
        'साजू पोस्टर PNG सहेजें · कई लोग जोड़ें'
      ],
      restore: 'खरीदारी बहाल करें',
      close: 'अभी केवल झलक देखूँगा',
      secure: 'Google Play इन-ऐप भुगतान · एक बार · आजीवन',
      notePreview: 'झलक मोड — असली भुगतान Play Store ऐप में होता है।',
      noteBusy: 'Google Play खुल रहा है…',
      noteCancel: 'खरीदारी रद्द हुई।',
      noteFail: 'खरीदारी शुरू नहीं हो सकी। थोड़ी देर बाद फिर कोशिश करें।',
      noteNoPurchase: 'बहाल करने के लिए कोई खरीद नहीं मिली।',
      noteSoon: 'भुगतान मॉड्यूल तैयार हो रहा है।',
      toastPro: 'PRO खुला — सभी फल सदा के लिए आपके।',
      ariaOpen: 'प्रीमियम लॉक — ₩3,900 में पूरा फल देखें',
      ariaClose: 'PRO भुगतान विंडो बंद करें'
    }
  };

  var st = {
    lang: 'ko', chart: null, applying: false, lastApplyEnd: 0, tick: 0, toastT: 0,
    modalReason: '', busy: false, obs: null, voiceMo: null, voiceBar: null,
    lastFocus: null, inited: false
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function normLang(l) { return LANGS.indexOf(l) >= 0 ? l : 'ko'; }
  function langNow() {
    var l = document.documentElement.getAttribute('data-lang');
    return LANGS.indexOf(l) >= 0 ? l : 'ko';
  }
  function T() { return TXT[st.lang] || TXT.ko; }
  function qs(name) {
    try { return new URLSearchParams(location.search).get(name); } catch (e) { return null; }
  }
  function userAgent() { return (typeof navigator !== 'undefined' && navigator.userAgent) || ''; }

  /* ---------- 상태 판정 ---------- */
  function isApp() {
    if (window.__UNMYEONG_APP__ === true) return true;
    if (window.UnmyeongBilling) return true;
    return /UnmyeongAndroid\/(19|2\d)/i.test(userAgent());
  }
  function promoFree() {
    var cfg = window.UNMYEONG_CONFIG;
    return !(cfg && cfg.PROMO_FREE_OPEN === false);
  }
  function paywallForced() {
    var q = qs('paywall');
    if (q === '0') return false;
    if (q === '1') return true;
    if (isApp()) return true;
    return !promoFree();
  }
  function isPro() {
    if (window.__UNMYEONG_PRO__ === true) return true;
    try { if (localStorage.getItem(LS_PRO) === '1') return true; } catch (e) {}
    return false;
  }
  function isActive() { return paywallForced() && !isPro(); }
  function isFreeOpenWeb() { return !paywallForced(); }

  function currentPrice() {
    try { return localStorage.getItem(LS_PRICE) || ''; } catch (e) { return ''; }
  }
  function setPrice(formatted) {
    if (!formatted) return;
    try { localStorage.setItem(LS_PRICE, String(formatted)); } catch (e) {}
    updatePriceUi();
  }
  function priceText() { return currentPrice() || '₩3,900'; }
  function buyText() {
    var t = T(), c = currentPrice();
    return c ? t.ctaFmt.replace('{price}', c) : t.cta;
  }
  function badgeText() {
    var t = T();
    return t.badgeFmt.replace('{price}', priceText());
  }
  function updatePriceUi() {
    var b = document.getElementById('proPriceBadge');
    if (b) b.innerHTML = '<b>' + esc(priceText()) + '</b>' + esc(badgeText().slice(priceText().length));
    var buy = document.getElementById('proBuyBtn');
    if (buy && !st.busy) buy.textContent = buyText();
    var kickerPrice = document.getElementById('proKickerPrice');
    if (kickerPrice) kickerPrice.textContent = priceText();
  }

  /* ---------- 토스트 ---------- */
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(st.toastT);
    st.toastT = setTimeout(function () { el.hidden = true; }, 2800);
  }

  /* ---------- 모달 ---------- */
  function buildModal() {
    var el = document.getElementById('proModal');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'proModal';
    el.className = 'pro-modal';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'proModalTitle');
    el.innerHTML = '' +
      '<div class="pro-modal-card" id="proModalCard" role="document" tabindex="-1">' +
        '<div class="pro-m-seal" aria-hidden="true">命</div>' +
        '<p class="pro-m-eyebrow" id="proModalEyebrow"></p>' +
        '<h2 class="pro-m-title" id="proModalTitle"></h2>' +
        '<div class="pro-m-price" id="proPriceBadge"></div>' +
        '<ul class="pro-m-benefits" id="proBenefits"></ul>' +
        '<button type="button" class="pro-m-buy" id="proBuyBtn"></button>' +
        '<p class="pro-m-note" id="proModalNote" role="status" aria-live="polite"></p>' +
        '<button type="button" class="pro-m-restore" id="proRestoreBtn"></button>' +
        '<button type="button" class="pro-m-close" id="proCloseBtn"></button>' +
        '<p class="pro-m-secure" id="proSecure"></p>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) { if (e.target === el) closeModal(); });
    $('#proBuyBtn', el).addEventListener('click', onBuy);
    $('#proRestoreBtn', el).addEventListener('click', onRestore);
    $('#proCloseBtn', el).addEventListener('click', closeModal);
    return el;
  }

  function fillModalTexts() {
    var el = document.getElementById('proModal');
    if (!el) return;
    var t = T();
    el.setAttribute('data-lang', st.lang);
    $('#proModalEyebrow', el).textContent = t.modalEyebrow;
    $('#proModalTitle', el).textContent = t.modalTitle;
    updatePriceUi();
    var ul = $('#proBenefits', el);
    ul.innerHTML = t.benefits.map(function (b, i) {
      return '<li><i aria-hidden="true">' + (i + 1) + '</i><span>' + esc(b) + '</span></li>';
    }).join('');
    $('#proRestoreBtn', el).textContent = t.restore;
    $('#proCloseBtn', el).textContent = t.close;
    $('#proCloseBtn', el).setAttribute('aria-label', t.ariaClose);
    $('#proSecure', el).textContent = t.secure;
    $('#proBuyBtn', el).textContent = st.busy ? t.noteBusy : buyText();
    $('#proBuyBtn', el).setAttribute('aria-label', t.ariaOpen);
  }

  function setNote(msg, ok) {
    var n = document.getElementById('proModalNote');
    if (!n) return;
    n.textContent = msg || '';
    n.classList.toggle('is-ok', !!ok);
  }
  function setBusy(b) {
    st.busy = !!b;
    var el = document.getElementById('proModal');
    if (!el) return;
    var buy = $('#proBuyBtn', el), rs = $('#proRestoreBtn', el);
    if (buy) { buy.disabled = !!b; buy.textContent = b ? T().noteBusy : buyText(); }
    if (rs) rs.disabled = !!b;
  }

  function openModal(reason) {
    var m = buildModal();
    st.lang = st.lang || langNow();
    fillModalTexts();
    setBusy(false);
    setNote('');
    st.modalReason = reason || '';
    m.setAttribute('data-reason', st.modalReason);
    st.lastFocus = document.activeElement;
    m.hidden = false;
    document.documentElement.classList.add('pro-modal-open');
    var card = document.getElementById('proModalCard');
    requestAnimationFrame(function () {
      m.classList.add('is-open');
      if (card) { try { card.focus({ preventScroll: true }); } catch (e) {} }
    });
  }

  function closeModal() {
    var m = document.getElementById('proModal');
    if (!m || m.hidden) return;
    m.classList.remove('is-open');
    m.hidden = true;
    document.documentElement.classList.remove('pro-modal-open');
    if (st.lastFocus && st.lastFocus.focus) { try { st.lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    st.lastFocus = null;
  }

  /* ---------- 결제 · 복원 (네이티브 브릿지) ---------- */
  function onBuy() {
    var t = T();
    if (!isApp()) { setNote(t.notePreview); return; }
    var B = window.UnmyeongBilling;
    if (B && typeof B.purchase === 'function') {
      setBusy(true); setNote(t.noteBusy);
      try { B.purchase(PRODUCT_ID); }
      catch (e) { setBusy(false); setNote(t.noteFail); }
      return;
    }
    setNote(t.noteSoon);
  }

  function onRestore() {
    var t = T();
    if (!isApp()) { setNote(t.notePreview); return; }
    var B = window.UnmyeongBilling;
    if (B && typeof B.restore === 'function') {
      setBusy(true); setNote(t.noteBusy);
      try { B.restore(); }
      catch (e) { setBusy(false); setNote(t.noteFail); }
      return;
    }
    setNote(t.noteSoon);
  }

  function onBillingResult(res) {
    if (typeof res === 'string') { try { res = JSON.parse(res); } catch (e) { res = {}; } }
    res = res || {};
    if (res.formattedPrice) setPrice(res.formattedPrice);
    setBusy(false);
    var t = T();
    var ok = res.ok === true || res.owned === true || res.purchased === true || res.state === 'purchased';
    var isRestore = res.type === 'restore' || res.restore === true || res.restored === true;
    if (ok) {
      var was = isPro();
      closeModal();
      if (!was) setPro(true); else rerender();
      toast(t.toastPro);
      return;
    }
    if (res.cancelled || res.canceled || res.code === 'USER_CANCELED' || res.code === 'userCanceled') { setNote(t.noteCancel); return; }
    if (res.restored === false || res.code === 'NO_PURCHASE' || (isRestore && !ok)) { setNote(t.noteNoPurchase); return; }
    setNote(res.message || t.noteFail);
  }

  function setPro(on) {
    on = !!on;
    window.__UNMYEONG_PRO__ = on;
    try { if (on) localStorage.setItem(LS_PRO, '1'); else localStorage.removeItem(LS_PRO); } catch (e) {}
    rerender();
  }

  function rerender() {
    try {
      var lang = st.lang || langNow();
      if (window.UnmyeongApp && window.UnmyeongApp.applyLang) window.UnmyeongApp.applyLang(lang, { silent: true });
      else apply();
    } catch (e) { apply(); }
  }

  function initPrice() {
    try {
      var B = window.UnmyeongBilling;
      if (!B) return;
      var fn = B.getProductDetails || B.getProduct || B.queryProduct;
      if (typeof fn !== 'function') return;
      var r = fn.call(B, PRODUCT_ID);
      if (typeof r === 'string' && r) { try { r = JSON.parse(r); } catch (e) { if (r.indexOf('₩') >= 0) setPrice(r); return; } }
      if (r && r.formattedPrice) setPrice(r.formattedPrice);
    } catch (e) {}
  }

  /* ---------- 잠금 DOM ---------- */
  function makeVeil(sm, textKey) {
    var t = T();
    var v = document.createElement('div');
    v.className = 'pro-veil' + (sm ? ' pro-veil-sm' : '');
    v.setAttribute('data-pro-open', '1');
    v.innerHTML = '<span class="pro-kicker">🔒 PRO</span>' +
      (sm ? '' : '<span class="pro-veil-sub">' + esc(t.veilSub) + '</span>') +
      '<button type="button" class="pro-cta" data-pro-open="1">' + esc(t.lockShort) + '</button>';
    return v;
  }

  function makeZone(parent, els, opt) {
    opt = opt || {};
    if (!parent || !els || !els.length) return null;
    var zone = document.createElement('div');
    zone.className = 'pro-zone' + (opt.cls ? ' ' + opt.cls : '');
    zone.setAttribute('data-pro-zone', '1');
    if (opt.h) zone.style.setProperty('--pro-h', opt.h + 'px');
    if (opt.minH) zone.style.minHeight = opt.minH + 'px';
    parent.insertBefore(zone, els[0]);
    for (var i = 0; i < els.length; i++) zone.appendChild(els[i]);
    zone.appendChild(makeVeil(false));
    return zone;
  }

  /* ① 11대 인생 총운 — 점수·한 줄(insight)은 보이고 본문은 블러 */
  function lockFortunes() {
    var wrap = document.getElementById('fortunesWrap');
    if (!wrap || wrap.getAttribute('data-pro-done') === '1') return;
    wrap.setAttribute('data-pro-done', '1');
    $$('.fortune-card', wrap).forEach(function (card) {
      var els = [];
      var d = $('.fc-deep', card), dd = $('.fc-dodont', card), ad = $('.fc-advice', card);
      if (d) els.push(d); if (dd) els.push(dd); if (ad) els.push(ad);
      if (!els.length) return;
      makeZone(card, els, { h: 188, minH: 124 });
    });
    var all = document.getElementById('fortuneExpandAll');
    if (all) { all.classList.add('pro-click-lock'); all.setAttribute('data-pro-lock', 'fortunes'); }
  }

  /* ⑤ 매운맛 팩트폭격 — 첫 한 방(01)만 무료, 나머지 블러 */
  function lockRoast() {
    var rb = document.getElementById('roastBlock');
    if (!rb || rb.getAttribute('data-pro-done') === '1') return;
    rb.setAttribute('data-pro-done', '1');
    var list = $('#roastPersona .roast-list', rb);
    if (list) {
      var items = $$(':scope > .roast-item', list);
      if (items.length > 1) makeZone(list, items.slice(1), { h: 228, minH: 160 });
    }
    var more = ['#roastTop5', '#roastTrio', '#roastLove', '#roastFinal'].map(function (id) { return $(id, rb); }).filter(Boolean);
    if (more.length) makeZone(rb, more, { h: 252, minH: 160 });
  }

  /* ② 2027 정미년 열두 달 달력 — 1~2월 맛보기, 3~12월 블러 */
  function lockCal12() {
    var cal = document.getElementById('cal12');
    if (!cal || cal.getAttribute('data-pro-done') === '1') return;
    cal.setAttribute('data-pro-done', '1');
    $$('.m12-item', cal).forEach(function (it) {
      var m = parseInt(it.getAttribute('data-month'), 10) || 0;
      if (m <= 2) { it.open = true; return; }
      it.classList.add('pro-locked');
      it.open = true;
      it.setAttribute('data-pro-lock', 'months');
      var body = $('.m12-body', it);
      if (body && !$('.pro-veil', body)) body.appendChild(makeVeil(true));
    });
  }

  /* ③ 10년 대운 그래프 상세 해설 — 그래프 실루엣·현재 대운 요약만 무료 */
  function lockDaeun() {
    var dd = document.getElementById('dayunDeepCard');
    if (dd && dd.getAttribute('data-pro-done') !== '1') {
      dd.setAttribute('data-pro-done', '1');
      var grid = $('.dd-grid', dd);
      if (grid) makeZone(dd, [grid], { h: 236, minH: 150 });
    }
    var dg = document.getElementById('daeunGraphCard');
    if (dg && dg.getAttribute('data-pro-done') !== '1') {
      dg.setAttribute('data-pro-done', '1');
      var detail = $('.dg-detail', dg) || document.getElementById('dgDetail');
      if (detail) makeZone(dg, [detail], { h: 206, minH: 132 });
      var tl = [];
      var a = $('.dg-tl-desc', dg), b = $('.tl-stages', dg), c = $('.tl-up', dg);
      if (a) tl.push(a); if (b) tl.push(b); if (c) tl.push(c);
      if (tl.length) makeZone(dg, tl, { h: 214, minH: 140 });
      var hits = $$('[data-dg-idx]', dg);
      hits.forEach(function (h) { h.setAttribute('data-pro-lock', 'daeun'); });
      var hint = $('.dg-hint', dg);
      if (hint) hint.classList.add('pro-click-lock');
    }
  }

  /* ④ 2인 궁합 상세 분석 — 케미 점수·한 줄 요약(.bond-top)만 무료 */
  function lockCompat() {
    var card = document.getElementById('compatResultCard');
    if (!card || card.getAttribute('data-pro-done') === '1') return;
    card.setAttribute('data-pro-done', '1');
    var kids = Array.prototype.slice.call(card.children);
    var topIdx = -1;
    for (var i = 0; i < kids.length; i++) if (kids[i].classList && kids[i].classList.contains('bond-top')) { topIdx = i; break; }
    if (topIdx < 0) return;
    var els = [];
    for (var j = topIdx + 1; j < kids.length; j++) {
      var k = kids[j];
      if (!k.classList) continue;
      if (k.classList.contains('compat-actions')) continue;
      if (k.classList.contains('pro-zone')) continue;
      els.push(k);
    }
    if (els.length) makeZone(card, els, { h: 292, minH: 180 });
  }

  /* 성우 풀이 — 도입·일간(첫 2클립)만 무료, 나머지 3줄 블러 */
  function lockVoice() {
    var sc = document.getElementById('v18ScrollCard');
    if (!sc || sc.getAttribute('data-pro-done') === '1') return;
    sc.setAttribute('data-pro-done', '1');
    var t = T();
    $$('.v18-line', sc).forEach(function (ln) {
      var i = parseInt(ln.getAttribute('data-i'), 10) || 0;
      if (i >= FREE_VOICE_CLIPS) {
        ln.classList.add('pro-line-locked');
        ln.classList.remove('is-selected');
        ln.setAttribute('aria-disabled', 'true');
        ln.setAttribute('data-pro-lock', 'voice');
        if (!$('.pro-line-mark', ln)) {
          var mark = document.createElement('span');
          mark.className = 'pro-line-mark';
          mark.setAttribute('aria-hidden', 'true');
          mark.textContent = '🔒 PRO';
          ln.appendChild(mark);
        }
      }
    });
    var scrollEl = document.getElementById('v18Scroll');
    if (scrollEl) {
      var selVal = scrollEl.getAttribute('data-selected');
      if (selVal && selVal !== 'all' && parseInt(selVal, 10) >= FREE_VOICE_CLIPS) {
        scrollEl.setAttribute('data-selected', '');
        scrollEl.setAttribute('data-selected-src', '');
      }
    }
    var lock = document.getElementById('proVoiceLock');
    if (!lock && scrollEl && scrollEl.parentNode) {
      lock = document.createElement('div');
      lock.id = 'proVoiceLock';
      lock.className = 'pro-voice-lock';
      lock.innerHTML = '<span class="pro-kicker">🔒 PRO</span>' +
        '<span class="pro-voice-k">' + esc(t.voiceLock) + '</span>' +
        '<button type="button" class="pro-cta" data-pro-open="1">' + esc(t.lockShort) + '</button>';
      scrollEl.parentNode.insertBefore(lock, scrollEl.nextSibling);
    }
  }

  /* 첫 2클립(도입·일간)만 무료 — 둘째 클립이 끝나 숨 고르기(breath)에 들어가면
     셋째 클립을 시작하기 전에 멈추고 PRO 모달을 연다. */
  function voiceGate(bar) {
    if (!isActive() || !bar) return;
    var cur = parseInt(bar.getAttribute('data-cur'), 10);
    var phase = bar.getAttribute('data-phase');
    var hit = (!isNaN(cur) && cur >= FREE_VOICE_CLIPS) ||
      (phase === 'breath' && !isNaN(cur) && cur >= FREE_VOICE_CLIPS - 1);
    if (!hit) return;
    try { if (window.UnmyeongV17 && window.UnmyeongV17.voice && window.UnmyeongV17.voice.stop) window.UnmyeongV17.voice.stop(); } catch (e) {}
    openModal('voice');
  }

  function attachVoiceObserver() {
    var bar = document.getElementById('v18VoiceBar');
    if (!bar) return;
    if (st.voiceBar === bar && st.voiceMo) return;
    if (st.voiceMo) { try { st.voiceMo.disconnect(); } catch (e) {} st.voiceMo = null; }
    st.voiceBar = bar;
    if (!window.MutationObserver) return;
    st.voiceMo = new MutationObserver(function () { voiceGate(bar); });
    st.voiceMo.observe(bar, { attributes: true, attributeFilter: ['data-cur', 'data-phase'] });
  }

  /* ---------- 무료 체험 중 배너 ---------- */
  function ensureBanner() {
    var view = document.getElementById('viewResult');
    if (!view) return;
    var existing = document.getElementById('proFreeBanner');
    if (!isFreeOpenWeb()) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (!existing) {
      existing = document.createElement('div');
      existing.id = 'proFreeBanner';
      existing.className = 'pro-free-banner';
      existing.setAttribute('role', 'note');
      view.insertBefore(existing, view.firstChild);
    }
    var t = T();
    if (existing.textContent !== t.banner) existing.textContent = t.banner;
    existing.setAttribute('data-lang', st.lang);
  }

  /* ---------- 전체 잠금 적용 ---------- */
  function apply() {
    if (st.applying) return;
    st.applying = true;
    try {
      ensureBanner();
      var active = isActive();
      document.documentElement.classList.toggle('pro-lock-on', active);
      if (document.body) document.body.classList.toggle('pro-lock-on', active);
      if (!active) return;
      var view = document.getElementById('viewResult');
      if (!st.chart || !view || view.hidden) return;
      lockVoice();
      lockFortunes();
      lockRoast();
      lockCal12();
      lockDaeun();
      lockCompat();
      attachVoiceObserver();
    } finally {
      st.applying = false;
      st.lastApplyEnd = Date.now();
    }
  }

  function scheduleApply() {
    clearTimeout(st.tick);
    st.tick = setTimeout(function () {
      if (st.applying) return;
      st.lang = st.lang || langNow();
      apply();
    }, 70);
  }

  function startObserver() {
    if (st.obs || !window.MutationObserver) return;
    var root = document.getElementById('viewResult');
    if (!root) return;
    st.obs = new MutationObserver(function () {
      if (st.applying) return;
      if (Date.now() - st.lastApplyEnd < 140) return;
      if (!isActive()) return;
      scheduleApply();
    });
    st.obs.observe(root, { childList: true, subtree: true });
  }

  /* ---------- 클릭·키보드 가로채기 (잠긴 항목 → PRO 모달) ---------- */
  var LOCKED_SEL = [
    '#v18PosterBtn', '#posterBtn', '#pngBtn', '#pngBtn2', '#pngBothBtn', '#roastPngBtn', '#roastSaveBtn',
    '[data-v15-act="compat-card-save"]', '[data-vlt-act="card-save"]',
    '#fortuneExpandAll', '.fc-toggle',
    '.m12-item.pro-locked summary', '.m12-item.pro-locked .m12-body',
    '[data-dg-idx]', '.v18-line.pro-line-locked'
  ].join(', ');

  function onDocClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var openEl = t.closest('[data-pro-open]');
    if (openEl) {
      e.preventDefault(); e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      openModal(openEl.getAttribute('data-pro-lock') || 'cta');
      return;
    }
    if (!isActive()) return;
    var locked = t.closest(LOCKED_SEL);
    if (locked) {
      e.preventDefault(); e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      openModal(locked.classList.contains('pro-line-locked') ? 'voice' : (locked.getAttribute('data-pro-lock') || 'locked'));
      return;
    }
    var vlt = t.closest('[data-vlt-act="form-open"]');
    if (vlt) {
      var vc = document.getElementById('vaultCard');
      var cnt = vc ? parseInt(vc.getAttribute('data-count'), 10) || 0 : 0;
      if (cnt >= 1) {
        e.preventDefault(); e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        openModal('vault');
      }
    }
  }

  function onDocSubmit(e) {
    if (!isActive()) return;
    var f = e.target;
    if (f && f.id === 'vaultForm') {
      var edit = f.getAttribute('data-edit') || '';
      var vc = document.getElementById('vaultCard');
      var cnt = vc ? parseInt(vc.getAttribute('data-count'), 10) || 0 : 0;
      if (!edit && cnt >= 1) {
        e.preventDefault(); e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        openModal('vault');
      }
    }
  }

  function onDocKey(e) {
    if (e.key === 'Escape') {
      var m = document.getElementById('proModal');
      if (m && !m.hidden) { e.preventDefault(); closeModal(); }
      return;
    }
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target; if (!t || !t.closest) return;
    if (isActive() && t.closest('[data-dg-idx], .v18-line.pro-line-locked, .m12-item.pro-locked summary')) {
      e.preventDefault(); e.stopPropagation();
      openModal('locked');
    }
  }

  /* ---------- 앱 라이프사이클 훅 ---------- */
  function onRender(chart, lang) {
    st.lang = normLang(lang || langNow());
    st.chart = chart || null;
    startObserver();
    apply();
  }
  function onLang(lang) {
    if (typeof lang === 'string' && LANGS.indexOf(lang) >= 0) st.lang = lang;
    var m = document.getElementById('proModal');
    if (m && !m.hidden) fillModalTexts();
  }
  function onLeave() {
    closeModal();
    document.documentElement.classList.remove('pro-lock-on');
  }

  function init() {
    if (st.inited) return;
    st.inited = true;
    st.lang = langNow();
    initPrice();
    buildModal();
    document.addEventListener('click', onDocClick, true);
    document.addEventListener('submit', onDocSubmit, true);
    document.addEventListener('keydown', onDocKey, true);
    startObserver();
    ensureBanner();
    // 브라우저 뒤로가기 등으로 결과 화면이 복원된 경우
    setTimeout(function () {
      if (window.UnmyeongApp && window.UnmyeongApp.getState && window.UnmyeongApp.getState().view === 'result') {
        var s = window.UnmyeongApp.getState();
        st.chart = s.chart;
        apply();
      }
    }, 60);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ============================================================
     공개 API — QA · 네이티브 브릿지
     ============================================================ */
  window.UnmyeongPro = {
    PRODUCT_ID: PRODUCT_ID,
    PRICE_KRW: PRICE_KRW,
    FREE_VOICE_CLIPS: FREE_VOICE_CLIPS,
    isActive: isActive,
    isPro: isPro,
    isApp: isApp,
    isPreview: function () { return qs('paywall') === '1'; },
    isFreeOpenWeb: isFreeOpenWeb,
    openModal: openModal,
    closeModal: closeModal,
    purchase: onBuy,
    restore: onRestore,
    refresh: apply,
    setPro: setPro,
    onPrice: setPrice,
    onBillingResult: onBillingResult,
    onRender: onRender,
    onLang: onLang,
    onLeave: onLeave,
    texts: function () { return T(); },
    state: function () {
      var m = document.getElementById('proModal');
      return {
        lang: st.lang,
        active: isActive(),
        pro: isPro(),
        app: isApp(),
        preview: qs('paywall') === '1',
        promoFree: promoFree(),
        price: priceText(),
        modalOpen: !!(m && !m.hidden),
        modalReason: m ? m.getAttribute('data-reason') : '',
        freeVoiceClips: FREE_VOICE_CLIPS,
        zones: $$('[data-pro-zone]').length,
        veils: $$('.pro-veil').length,
        banner: !!document.getElementById('proFreeBanner'),
        voiceLock: !!document.getElementById('proVoiceLock')
      };
    }
  };
})();
