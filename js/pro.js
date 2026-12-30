/* ============================================================
   운명(運命) v20 — 건당 복채(₩3,900 소모품) + 프로필별 해금 + 궁합 1회 무료 보너스
   ------------------------------------------------------------
   · 상품 : unmyeong_reading_once (₩3,900 · 사주 1명 또는 궁합 1쌍 전체 보기 · 반복 구매)
   · 해금 단위(프로필 키) : 생년월일시·달력·성별·이름을 정규화한 키
        예) saju:1980:3:12:solar:0:12:0:M:김기영
        궁합은 두 사람 조합 키  compat:<keyA>:<keyB>  (A/B 순서 무관)
   · 저장 : localStorage.unmyeong_unlocked_v20 (해금된 키 배열)
            localStorage.unmyeong_compat_free_credits (보너스 궁합 무료 크레딧)
            → 이미 결제한 사주/궁합은 다시 조회해도 계속 열림. 다른 사람 사주는 다시 블라인드.
   · 보너스 : 결제 때마다 compatFreeCredits += 1 → 궁합 1회 무료로 열기 가능
   · 무료 공개 (기본만!)
       ① 10초 신당 오프닝 ② 사주 원국 8글자 ③ 오행 5기운 레이더
       ④ 오늘의 일진 기본 1줄 ⑤ 성우 두루마리 도입 첫 1클립
   · 나머지 전부 블라인드 : 11대 총운(한 줄·상세 전부) · 2027 열두 달 전체 ·
       10년 대운 그래프·해설 · 2인 궁합 전체 · 매운맛 전체 · 점괘 카드 3장 ·
       사주 해석 카드 전부 · 포스터 PNG 저장 · 사주함 2명째 추가
   · v20.3 — 무료는 «한지 두루마리 기본 풀이»(내 일간·오행·사주 원국 기본 + 두루마리 텍스트·성우 재생)만
       나머지 심화·상세 섹션은 전부 블라인드(블러 + 금빛 자물쇠 배지 + «전체 풀이 열기 (₩3,900 · 궁합 1회 무료)» 버튼)
       + 하단 고정 «전체 풀이 열기» 버튼 바. 웹·Android 앱 모두 동일(PROMO_FREE_OPEN: false).
   · 동작 모드
       - 기본 웹(PROMO_FREE_OPEN: false) → 무료 두루마리 / 나머지 유료 블라인드
       - 웹 미리보기 ?paywall=1 → 실제 건당 복채 잠금 화면 그대로 체험
       - Android 앱(window.__UNMYEONG_APP__ === true · window.UnmyeongBilling ·
         UA UnmyeongAndroid/19+ ) → 자동 페이월 ON + 네이티브 Play Billing(consumeAsync) 호출
       - ?paywall=0 → 브라우저에서 강제 해제(QA용)
   · 네이티브 결제 브릿지 계약 (v19.2 Android WebView)
       window.UnmyeongBilling = {
         getProductDetails(productId) -> JSON string {productId, formattedPrice, title} | "",
         purchase(productId)          -> void  (Play Billing 구매창 호출, 소모품 consumeAsync),
         restore()                    -> void  (미소비 구매 조회·소비)
       }
       window.__UNMYEONG_APP__ = true  (페이지 로드 전 주입)
       네이티브 → 웹 결과: window.UnmyeongPro.onBillingResult(json|object)
         성공 {ok:true, type:'purchase'|'restore', productId:'unmyeong_reading_once',
               consumed:true, purchaseToken:'...', formattedPrice:'₩3,900'}
         취소 {ok:false, cancelled:true, code:'USER_CANCELED'}
         복원 없음 {ok:false, restored:false, code:'NO_PURCHASE'}
         실패 {ok:false, code:'...', message:'...'}
       가격 갱신: window.UnmyeongPro.onPrice('₩3,900')
   ============================================================ */
(function () {
  'use strict';

  var PRODUCT_ID = 'unmyeong_reading_once';
  var PRICE_KRW = 3900;
  var LS_UNLOCKED = 'unmyeong_unlocked_v20';
  var LS_CREDITS = 'unmyeong_compat_free_credits';
  var LS_PRICE = 'unmyeong_pro_price_v20';
  var LS_PENDING = 'unmyeong_pending_key_v20';
  var LS_TOKENS = 'unmyeong_seen_tokens_v20';
  var FREE_VOICE_CLIPS = 5; /* v20.1 — 두루마리 5줄·성우 5클립 전체 무료 */
  var LANGS = ['ko', 'en', 'ja', 'hi'];

  /* ---------- 4개국 문구 (EN/JA/HI 한글 0글자 · 건당 결제 문구) ---------- */
  var TXT = {
    ko: {
      banner: '✨ 무료 체험 중 — 모든 운세가 열려 있습니다',
      cta: '복채 3,900원으로 이 사주 열기',
      ctaFmt: '복채 {price}으로 이 사주 열기',
      compatCta: '복채 3,900원으로 이 궁합 열기',
      compatCtaFmt: '복채 {price}으로 이 궁합 열기',
      compatFreeFmt: '🎁 결제 혜택: 궁합 1회 무료로 열기 (남은 {n}회)',
      modalEyebrow: '운명 · 사주 1건 복채',
      modalTitle: '이 사주 전체 풀이 열기',
      modalEyebrowC: '운명 · 궁합 1쌍 복채',
      modalTitleC: '이 궁합 전체 풀이 열기',
      promo: '한 번 결제 시 나머지 사주풀이 전체 + 💞 궁합 1회 무료!',
      badgeFmt: '{price} · 이 사주 1건 (저장 후 재열람 가능)',
      badgeFmtC: '{price} · 이 궁합 1쌍 (저장 후 재열람 가능)',
      benefits: [
        '11대 인생 총운 — 상세 풀이 전부',
        '2027 정미년 열두 달 달력 전체',
        '매운맛 전체 · 대운 심층',
        '내 사주 포스터 PNG 저장 · 사주함 여러 명'
      ],
      benefitsC: [
        '케미 점수 · 5축 궁합 레이더 · 관계 분석 전체',
        '잘 맞는 점 · 부딪히는 패턴 전부',
        '화해 공식 · 갈등 해법 전체',
        '2인 궁합 카드 PNG 저장'
      ],
      restore: '구매 복원',
      close: '지금은 맛보기만 볼게요',
      secure: 'Google Play 인앱 결제 · 사주 1건당 1회 결제 · 구독 아님',
      notePreview: '미리보기 모드 — 실제 결제는 플레이 스토어 앱에서 진행됩니다.',
      noteBusy: '결제 창을 여는 중…',
      noteCancel: '결제가 취소되었습니다.',
      noteFail: '결제를 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.',
      noteNoPurchase: '복원할 구매 내역이 없습니다.',
      noteSoon: '결제 모듈을 준비 중입니다.',
      toastPro: '이 사주가 열렸습니다 — 전체 풀이를 볼 수 있습니다.',
      toastCompatPro: '이 궁합이 열렸습니다 — 전체 풀이를 볼 수 있습니다.',
      toastCompatFree: '🎁 무료 궁합이 열렸습니다 — 보너스 1회를 사용했습니다.',
      ariaLock: '잠금 — 눌러서 전체 풀이 보기',
      ariaLockC: '잠금 — 눌러서 궁합 전체 보기',
      ariaOpen: '이 사주 전체 풀이 열기 — 복채 3,900원',
      ariaOpenC: '이 궁합 전체 풀이 열기 — 복채 3,900원',
      ariaClose: '결제 창 닫기',
      unlockCta: '전체 풀이 열기 (₩3,900 · 궁합 1회 무료)',
      unlockCtaFmt: '전체 풀이 열기 ({price} · 궁합 1회 무료)',
      unlockBarAria: '전체 풀이 열기 — 복채 3,900원, 궁합 1회 무료'
    },
    en: {
      banner: '✨ Free trial — every reading is unlocked',
      cta: 'Unlock this reading for ₩3,900',
      ctaFmt: 'Unlock this reading for {price}',
      compatCta: 'Unlock this compatibility for ₩3,900',
      compatCtaFmt: 'Unlock this compatibility for {price}',
      compatFreeFmt: '🎁 Purchase bonus: open 1 compatibility free ({n} left)',
      modalEyebrow: 'UNMYEONG · ONE READING OFFERING',
      modalTitle: 'Unlock This Full Reading',
      modalEyebrowC: 'UNMYEONG · ONE COUPLE OFFERING',
      modalTitleC: 'Unlock This Full Compatibility',
      promo: '1 payment unlocks this full reading + 1 free couple compatibility!',
      badgeFmt: '{price} · This reading (1 of 1) · stays unlocked after saving',
      badgeFmtC: '{price} · This couple (1 pair) · stays unlocked after saving',
      benefits: [
        'All 11 life-fortune in-depth readings',
        'The full 12-month 2027 calendar',
        'Full roast diagnosis & decade-luck deep dive',
        'Save your saju poster PNG · add family to the vault'
      ],
      benefitsC: [
        'Chemistry score · 5-axis compatibility radar · full analysis',
        'What fits well · every friction pattern',
        'Reconciliation formula · full conflict fixes',
        'Save the couple compatibility card as PNG'
      ],
      restore: 'Restore purchase',
      close: 'Just browsing the preview',
      secure: 'Google Play in-app purchase · one payment per reading · not a subscription',
      notePreview: 'Preview mode — the real payment happens in the Play Store app.',
      noteBusy: 'Opening Google Play…',
      noteCancel: 'Purchase cancelled.',
      noteFail: 'Could not start the purchase. Please try again in a moment.',
      noteNoPurchase: 'No previous purchase found.',
      noteSoon: 'Billing is being prepared.',
      toastPro: 'This reading is unlocked — enjoy the full reading.',
      toastCompatPro: 'This compatibility is unlocked — enjoy the full reading.',
      toastCompatFree: '🎁 Free compatibility unlocked — 1 bonus credit used.',
      ariaLock: 'Locked — tap to view the full reading',
      ariaLockC: 'Locked — tap to view the full compatibility',
      ariaOpen: 'Unlock this full reading — ₩3,900',
      ariaOpenC: 'Unlock this full compatibility — ₩3,900',
      ariaClose: 'Close checkout',
      unlockCta: 'Unlock the full reading (₩3,900 · 1 free compatibility)',
      unlockCtaFmt: 'Unlock the full reading ({price} · 1 free compatibility)',
      unlockBarAria: 'Unlock the full reading — ₩3,900, 1 free compatibility'
    },
    ja: {
      banner: '✨ 無料体験中 — すべての鑑定が解放中',
      cta: '₩3,900でこの鑑定をすべて見る',
      ctaFmt: '{price}でこの鑑定をすべて見る',
      compatCta: '₩3,900でこの相性をすべて見る',
      compatCtaFmt: '{price}でこの相性をすべて見る',
      compatFreeFmt: '🎁 購入特典：相性診断1回を無料で解放（残り{n}回）',
      modalEyebrow: '運命 · 鑑定1件のご布施',
      modalTitle: 'この鑑定の全文を開く',
      modalEyebrowC: '運命 · 相性1組のご布施',
      modalTitleC: 'この相性の全文を開く',
      promo: '1回のお支払いで残りの鑑定すべて＋💞相性診断1回無料！',
      badgeFmt: '{price} · この鑑定1件（保存後も再閲覧可）',
      badgeFmtC: '{price} · この相性1組（保存後も再閲覧可）',
      benefits: [
        '十一大人生運の詳細鑑定すべて',
        '2027丁未年の十二ヶ月カレンダー全文',
        '辛口診断の全体・大運深層解説',
        '四柱ポスターPNG保存・保管庫に複数名'
      ],
      benefitsC: [
        '相性スコア・5軸レーダー・関係分析のすべて',
        '相性の良い点・ぶつかるパターンのすべて',
        '和解の公式・葛藤の対処法のすべて',
        '二人の相性カードPNG保存'
      ],
      restore: '購入の復元',
      close: '今はプレビューだけ見る',
      secure: 'Google Play アプリ内課金 · 1件ごとに1回払い · サブスクではありません',
      notePreview: 'プレビューモード — 実際の支払いはPlayストアアプリで行われます。',
      noteBusy: 'Google Playを開いています…',
      noteCancel: '購入がキャンセルされました。',
      noteFail: '購入を開始できませんでした。しばらくしてから再試行してください。',
      noteNoPurchase: '復元できる購入が見つかりません。',
      noteSoon: '決済モジュールを準備中です。',
      toastPro: 'この鑑定が開きました — 全文をお楽しみください。',
      toastCompatPro: 'この相性が開きました — 全文をお楽しみください。',
      toastCompatFree: '🎁 無料の相性鑑定が開きました — 特典1回を使用しました。',
      ariaLock: 'ロック中 — タップして全文を見る',
      ariaLockC: 'ロック中 — タップして相性の全文を見る',
      ariaOpen: 'この鑑定の全文を開く — ₩3,900',
      ariaOpenC: 'この相性の全文を開く — ₩3,900',
      ariaClose: '決済ウィンドウを閉じる',
      unlockCta: '全文を開く（₩3,900 · 相性1回無料）',
      unlockCtaFmt: '全文を開く（{price} · 相性1回無料）',
      unlockBarAria: '全文を開く — ₩3,900、相性1回無料'
    },
    hi: {
      banner: '✨ मुफ़्त परीक्षण — सभी फल खुले हैं',
      cta: '₩3,900 में यह पूरा फल खोलें',
      ctaFmt: '{price} में यह पूरा फल खोलें',
      compatCta: '₩3,900 में यह मिलान खोलें',
      compatCtaFmt: '{price} में यह मिलान खोलें',
      compatFreeFmt: '🎁 खरीद बोनस: 1 कुंडली मिलान मुफ़्त खोलें (शेष {n})',
      modalEyebrow: 'नियति · एक फल का शुल्क',
      modalTitle: 'यह पूरा फल खोलें',
      modalEyebrowC: 'नियति · एक जोड़ी का शुल्क',
      modalTitleC: 'यह पूरा मिलान खोलें',
      promo: '1 भुगतान में पूरा फल + 💞 1 कुंडली मिलान मुफ़्त!',
      badgeFmt: '{price} · यह फल 1 (सहेजने के बाद भी खुला रहेगा)',
      badgeFmtC: '{price} · यह जोड़ी 1 (सहेजने के बाद भी खुली रहेगी)',
      benefits: [
        'सभी 11 जीवन-भाग्य विस्तृत फल',
        '2027 के बारहों महीनों का पूरा कैलेंडर',
        'पूरा कड़वा विश्लेषण · दशा गहन विवेचन',
        'साजू पोस्टर PNG सहेजें · कई लोग जोड़ें'
      ],
      benefitsC: [
        'मिलन स्कोर · 5-अक्ष रडार · पूरा संबंध विश्लेषण',
        'अनुकूल बातें · टकराव के सभी पैटर्न',
        'सुलह सूत्र · पूरा संघर्ष समाधान',
        'युगल मिलन कार्ड PNG सहेजें'
      ],
      restore: 'खरीदारी बहाल करें',
      close: 'अभी केवल झलक देखूँगा',
      secure: 'Google Play इन-ऐप भुगतान · प्रति फल एक बार · सदस्यता नहीं',
      notePreview: 'झलक मोड — असली भुगतान Play Store ऐप में होता है।',
      noteBusy: 'Google Play खुल रहा है…',
      noteCancel: 'खरीदारी रद्द हुई।',
      noteFail: 'खरीदारी शुरू नहीं हो सकी। थोड़ी देर बाद फिर कोशिश करें।',
      noteNoPurchase: 'बहाल करने के लिए कोई खरीद नहीं मिली।',
      noteSoon: 'भुगतान मॉड्यूल तैयार हो रहा है।',
      toastPro: 'यह फल खुल गया — पूरा फल देखें।',
      toastCompatPro: 'यह मिलान खुल गया — पूरा फल देखें।',
      toastCompatFree: '🎁 मुफ़्त मिलान खुल गया — 1 बोनस प्रयोग हुआ।',
      ariaLock: 'लॉक — पूरा फल देखने के लिए टैप करें',
      ariaLockC: 'लॉक — पूरा मिलान देखने के लिए टैप करें',
      ariaOpen: 'यह पूरा फल खोलें — ₩3,900',
      ariaOpenC: 'यह पूरा मिलान खोलें — ₩3,900',
      ariaClose: 'भुगतान विंडो बंद करें',
      unlockCta: 'पूरा फल खोलें (₩3,900 · 1 मिलान मुफ़्त)',
      unlockCtaFmt: 'पूरा फल खोलें ({price} · 1 मिलान मुफ़्त)',
      unlockBarAria: 'पूरा फल खोलें — ₩3,900, 1 मिलान मुफ़्त'
    }
  };

  var st = {
    lang: 'ko', chart: null, applying: false, lastApplyEnd: 0, tick: 0, toastT: 0,
    modalReason: '', modalKind: 'main', buyKey: '', busy: false, obs: null, voiceMo: null, voiceBar: null,
    lastFocus: null, inited: false, chartKey: '', compatKey: ''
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

  /* ---------- 저장소 : 해금 키 · 보너스 크레딧 ---------- */
  function readArr(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(v)) return [];
      return v.filter(function (x) { return typeof x === 'string' && x; });
    } catch (e) { return []; }
  }
  function writeArr(key, arr) { try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) {} }
  function unlockedKeys() { return readArr(LS_UNLOCKED); }
  function isUnlocked(key) { return !!key && unlockedKeys().indexOf(key) >= 0; }
  function unlockKey(key) {
    if (!key) return false;
    var a = unlockedKeys();
    if (a.indexOf(key) >= 0) return false;
    a.push(key);
    writeArr(LS_UNLOCKED, a);
    return true;
  }
  function lockKey(key) {
    if (!key) return;
    writeArr(LS_UNLOCKED, unlockedKeys().filter(function (k) { return k !== key; }));
  }
  function compatCredits() {
    try {
      var n = parseInt(localStorage.getItem(LS_CREDITS) || '0', 10);
      return (isNaN(n) || n < 0) ? 0 : n;
    } catch (e) { return 0; }
  }
  function setCompatCredits(n) {
    n = Math.max(0, parseInt(n, 10) || 0);
    try { localStorage.setItem(LS_CREDITS, String(n)); } catch (e) {}
    return n;
  }
  function addCompatCredit(d) { return setCompatCredits(compatCredits() + (d == null ? 1 : d)); }
  function pendingKey() { try { return localStorage.getItem(LS_PENDING) || ''; } catch (e) { return ''; } }
  function setPendingKey(k) {
    try { if (k) localStorage.setItem(LS_PENDING, k); else localStorage.removeItem(LS_PENDING); } catch (e) {}
  }
  function markToken(tok) {
    if (!tok) return true;
    var a = readArr(LS_TOKENS);
    if (a.indexOf(tok) >= 0) return false;
    a.push(tok);
    if (a.length > 30) a = a.slice(-30);
    writeArr(LS_TOKENS, a);
    return true;
  }

  /* ---------- 프로필 키 (해금 단위) ---------- */
  function normName(s) { return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' '); }
  function chartInputKey(inp) {
    if (!inp || inp.y == null || inp.m == null || inp.d == null) return '';
    var cal = inp.cal === 'lunar' ? 'lunar' : 'solar';
    var leap = (cal === 'lunar' && inp.leap) ? 1 : 0;
    var hu = !!inp.hourUnknown;
    var hh = hu ? 'x' : String(parseInt(inp.hour, 10) || 0);
    var mm = hu ? 'x' : String(parseInt(inp.minute, 10) || 0);
    var g = inp.gender === 'F' ? 'F' : 'M';
    return ['saju', parseInt(inp.y, 10), parseInt(inp.m, 10), parseInt(inp.d, 10), cal, leap, hh, mm, g, normName(inp.name)].join(':');
  }
  function compatPairKey(a, b) {
    if (!a || !b) return '';
    return 'compat:' + (a <= b ? (a + ':' + b) : (b + ':' + a));
  }
  function appState() {
    try { return (window.UnmyeongApp && window.UnmyeongApp.getState) ? window.UnmyeongApp.getState() : null; } catch (e) { return null; }
  }
  function mainKeyNow() {
    var s = appState();
    var c = (s && s.chart) || st.chart;
    return chartInputKey(c && c.input) || st.chartKey;
  }
  function compatKeyNow() {
    var s = appState();
    if (s && s.chart && s.compat && s.compat.input) {
      var a = chartInputKey(s.chart.input), b = chartInputKey(s.compat.input);
      return compatPairKey(a, b);
    }
    return '';
  }
  function syncKeys() {
    var s = appState();
    var c = (s && s.chart) || st.chart;
    st.chartKey = chartInputKey(c && c.input);
    var ck = '';
    if (s && s.chart && s.compat && s.compat.input) {
      ck = compatPairKey(chartInputKey(s.chart.input), chartInputKey(s.compat.input));
    }
    st.compatKey = ck;
  }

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
  function hasMainUnlock() { return isUnlocked(mainKeyNow()); }
  function hasCompatUnlock() { var k = compatKeyNow(); return !k || isUnlocked(k); }
  function mainLocked() { return paywallForced() && !!mainKeyNow() && !hasMainUnlock(); }
  function compatLocked() { return paywallForced() && !!compatKeyNow() && !isUnlocked(compatKeyNow()); }
  function isActive() { return mainLocked(); }
  function isFreeOpenWeb() { return !paywallForced(); }

  /* ---------- 가격 ---------- */
  function currentPrice() {
    try { return localStorage.getItem(LS_PRICE) || ''; } catch (e) { return ''; }
  }
  function setPrice(formatted) {
    if (!formatted) return;
    try { localStorage.setItem(LS_PRICE, String(formatted)); } catch (e) {}
    updatePriceUi();
  }
  function priceText() { return currentPrice() || '₩3,900'; }
  /* Play 가격 문구가 있으면 그 가격으로 치환, 없으면 기본 문구(3,900원) 그대로 */
  function buyText() {
    var t = T(), c = currentPrice(), isC = st.modalKind === 'compat';
    if (!c) return isC ? t.compatCta : t.cta;
    return String(isC ? t.compatCtaFmt : t.ctaFmt).replace('{price}', c);
  }
  /* v20.3 — 블라인드 베일과 하단 고정 바에 늘 보이는 «전체 풀이 열기» 버튼 문구 */
  function unlockCtaText() {
    var t = T(), c = currentPrice();
    if (!c) return t.unlockCta;
    return String(t.unlockCtaFmt).replace('{price}', c);
  }
  function badgeText() {
    var t = T();
    return String(st.modalKind === 'compat' ? t.badgeFmtC : t.badgeFmt).replace('{price}', priceText());
  }
  function updatePriceUi() {
    var b = document.getElementById('proPriceBadge');
    if (b) {
      var bt = badgeText(), p = priceText();
      if (bt.indexOf(p) === 0) b.innerHTML = '<b>' + esc(p) + '</b>' + esc(bt.slice(p.length));
      else b.textContent = bt;
    }
    var buy = document.getElementById('proBuyBtn');
    if (buy && !st.busy) buy.textContent = buyText();
    /* 베일 · 하단 고정 바의 «전체 풀이 열기» 문구도 가격에 맞춰 갱신 */
    var cta = unlockCtaText();
    $$('.pro-cta-pill, #proCtaTxt').forEach(function (e) {
      if (e.textContent !== cta) e.textContent = cta;
    });
    var barBtn = document.getElementById('proCtaBtn');
    if (barBtn) barBtn.setAttribute('aria-label', T().unlockBarAria);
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
        '<div class="pro-m-promo" id="proPromo" role="note"></div>' +
        '<div class="pro-m-price" id="proPriceBadge"></div>' +
        '<ul class="pro-m-benefits" id="proBenefits"></ul>' +
        '<button type="button" class="pro-m-free" id="proFreeBtn" hidden></button>' +
        '<button type="button" class="pro-m-buy" id="proBuyBtn"></button>' +
        '<p class="pro-m-note" id="proModalNote" role="status" aria-live="polite"></p>' +
        '<button type="button" class="pro-m-restore" id="proRestoreBtn"></button>' +
        '<button type="button" class="pro-m-close" id="proCloseBtn"></button>' +
        '<p class="pro-m-secure" id="proSecure"></p>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) { if (e.target === el) closeModal(); });
    $('#proBuyBtn', el).addEventListener('click', onBuy);
    $('#proFreeBtn', el).addEventListener('click', useFreeCompatCredit);
    $('#proRestoreBtn', el).addEventListener('click', onRestore);
    $('#proCloseBtn', el).addEventListener('click', closeModal);
    return el;
  }

  function fillModalTexts() {
    var el = document.getElementById('proModal');
    if (!el) return;
    var t = T(), isC = st.modalKind === 'compat';
    el.setAttribute('data-lang', st.lang);
    el.setAttribute('data-kind', isC ? 'compat' : 'main');
    $('#proModalEyebrow', el).textContent = isC ? t.modalEyebrowC : t.modalEyebrow;
    $('#proModalTitle', el).textContent = isC ? t.modalTitleC : t.modalTitle;
    $('#proPromo', el).textContent = t.promo;
    updatePriceUi();
    var ul = $('#proBenefits', el);
    var bs = isC ? t.benefitsC : t.benefits;
    ul.innerHTML = bs.map(function (b, i) {
      return '<li><i aria-hidden="true">' + (i + 1) + '</i><span>' + esc(b) + '</span></li>';
    }).join('');
    var fb = $('#proFreeBtn', el);
    if (fb) {
      var cr = compatCredits();
      if (isC && cr >= 1) { fb.hidden = false; fb.textContent = t.compatFreeFmt.replace('{n}', String(cr)); }
      else { fb.hidden = true; fb.textContent = ''; }
    }
    $('#proRestoreBtn', el).textContent = t.restore;
    $('#proCloseBtn', el).textContent = t.close;
    $('#proCloseBtn', el).setAttribute('aria-label', t.ariaClose);
    $('#proSecure', el).textContent = t.secure;
    $('#proBuyBtn', el).textContent = st.busy ? t.noteBusy : buyText();
    $('#proBuyBtn', el).setAttribute('aria-label', isC ? t.ariaOpenC : t.ariaOpen);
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
    var fr = $('#proFreeBtn', el);
    if (buy) { buy.disabled = !!b; buy.textContent = b ? T().noteBusy : buyText(); }
    if (rs) rs.disabled = !!b;
    if (fr && !fr.hidden) fr.disabled = !!b;
  }

  function openModal(reason) {
    reason = reason || 'cta';
    var kind = reason === 'compat' ? 'compat' : 'main';
    var key = kind === 'compat' ? compatKeyNow() : mainKeyNow();
    if (kind === 'compat' && !key) { kind = 'main'; key = mainKeyNow(); }
    st.modalKind = kind;
    st.buyKey = key || '';
    var m = buildModal();
    st.lang = st.lang || langNow();
    fillModalTexts();
    setBusy(false);
    setNote('');
    st.modalReason = reason;
    m.setAttribute('data-reason', reason);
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
      try {
        setPendingKey(st.buyKey || mainKeyNow());
        B.purchase(PRODUCT_ID);
      } catch (e) { setBusy(false); setNote(t.noteFail); }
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
    if (ok) {
      var token = res.purchaseToken ? String(res.purchaseToken) : '';
      var fresh = markToken(token);
      var key = st.buyKey || pendingKey() || mainKeyNow();
      if (!fresh) { closeModal(); st.buyKey = ''; rerender(); return; }
      var added = unlockKey(key);
      addCompatCredit(1);
      setPendingKey('');
      var wasCompat = /^compat:/.test(key);
      closeModal();
      st.buyKey = '';
      rerender();
      toast(wasCompat ? t.toastCompatPro : t.toastPro);
      return;
    }
    if (res.cancelled || res.canceled || res.code === 'USER_CANCELED' || res.code === 'userCanceled') { setNote(t.noteCancel); return; }
    if (res.restored === false || res.code === 'NO_PURCHASE') { setNote(t.noteNoPurchase); return; }
    setNote(res.message || t.noteFail);
  }

  /* 보너스: 결제할 때마다 적립된 궁합 1회 무료 크레딧 사용 */
  function useFreeCompatCredit() {
    var t = T();
    var key = compatKeyNow();
    if (!key) return;
    if (compatCredits() < 1) { openModal('compat'); return; }
    setCompatCredits(compatCredits() - 1);
    unlockKey(key);
    closeModal();
    rerender();
    toast(t.toastCompatFree);
  }

  function setPro(on) {
    on = !!on;
    var k = mainKeyNow();
    if (on) unlockKey(k); else lockKey(k);
    rerender();
    return on;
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

  /* ---------- 잠금 DOM : 베일 · 존 · 카드 블라인드 ---------- */
  var LOCK_SVG = '<svg class="pro-lock-svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">' +
    '<path d="M17.2 10.2V7.6a5.2 5.2 0 0 0-10.4 0v2.6H6A1.9 1.9 0 0 0 4.1 12.1v7.1A1.9 1.9 0 0 0 6 21.1h12a1.9 1.9 0 0 0 1.9-1.9v-7.1A1.9 1.9 0 0 0 18 10.2h-.8zm-8.4 0V7.6a3.2 3.2 0 0 1 6.4 0v2.6H8.8z"/>' +
    '<circle cx="12" cy="15.4" r="1.7"/>' +
    '<rect x="11.1" y="15.8" width="1.8" height="3.4" rx=".9"/>' +
    '</svg>';

  /* v20.3 블라인드 베일 — 금빛 자물쇠 배지 + «전체 풀이 열기 (₩3,900 · 궁합 1회 무료)» 금빛 버튼.
     베일 어디를 눌러도 #proModal 이 열린다. */
  function makeVeil(sm, kind) {
    var t = T();
    var v = document.createElement('div');
    v.className = 'pro-veil' + (sm ? ' pro-veil-sm' : '');
    var k = kind || 'locked';
    v.setAttribute('data-pro-open', '1');
    v.setAttribute('data-pro-kind', k);
    v.setAttribute('role', 'button');
    v.setAttribute('tabindex', '-1');
    v.setAttribute('aria-label', k === 'compat' ? t.ariaLockC : t.ariaLock);
    v.innerHTML = '<span class="pro-veil-in">' +
      '<span class="pro-lock-badge" aria-hidden="true">' + LOCK_SVG + '</span>' +
      '<span class="pro-cta-pill">' + esc(unlockCtaText()) + '</span>' +
      '</span>';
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
    zone.appendChild(makeVeil(false, opt.kind));
    return zone;
  }

  /* 카드 전체를 블라인드(자식 이동 없이 blur 필터 + 베일 오버레이 + 높이 제한) */
  function blindCard(card, opt) {
    opt = opt || {};
    if (!card || card.getAttribute('data-pro-blind') === '1') return;
    card.setAttribute('data-pro-blind', '1');
    card.classList.add('pro-blind');
    if (opt.h) card.style.maxHeight = opt.h + 'px';
    if (opt.minH) card.style.minHeight = opt.minH + 'px';
    var v = makeVeil(!!opt.sm, opt.kind || 'locked');
    v.classList.add('pro-veil-card');
    card.appendChild(v);
  }

  /* 카드의 직접 자식을 앞뒤로 묶어 zone 처리 — keep 목록(선택자)에 맞는 자식은 그대로 둔다 */
  function lockCardExcept(card, keepSelectors, opt) {
    if (!card || card.getAttribute('data-pro-done') === '1') return;
    card.setAttribute('data-pro-done', '1');
    var kids = Array.prototype.slice.call(card.children).filter(function (k) {
      return k.classList && !k.classList.contains('pro-zone') && !k.classList.contains('pro-veil');
    });
    var keep = [];
    kids.forEach(function (k) {
      for (var i = 0; i < keepSelectors.length; i++) {
        try { if (k.matches && k.matches(keepSelectors[i])) { keep.push(k); break; } } catch (e) {}
      }
    });
    var group = [];
    function flush() {
      if (group.length) { makeZone(card, group, opt || { h: 300, minH: 170 }); group = []; }
    }
    kids.forEach(function (k) {
      if (keep.indexOf(k) >= 0) flush();
      else group.push(k);
    });
    flush();
  }

  /* ① 성우 한지 두루마리(5줄 + 성우 5클립)는 v20.1 부터 전체 무료 — 잠금 없음 */

  /* ② 11대 인생 총운 — 점수판·제목·점수는 보이고, 한 줄 핵심(.fc-insight)부터 상세 전부 블러 */
  function lockFortunes() {
    var wrap = document.getElementById('fortunesWrap');
    if (!wrap || wrap.getAttribute('data-pro-done') === '1') return;
    wrap.setAttribute('data-pro-done', '1');
    $$('.fortune-card', wrap).forEach(function (card) {
      var els = [];
      var ins = $('.fc-insight', card), d = $('.fc-deep', card), dd = $('.fc-dodont', card), ad = $('.fc-advice', card);
      if (ins) els.push(ins);
      if (d) els.push(d);
      if (dd) els.push(dd);
      if (ad) els.push(ad);
      if (!els.length) return;
      makeZone(card, els, { h: 236, minH: 132, kind: 'fortunes' });
    });
    var all = document.getElementById('fortuneExpandAll');
    if (all) { all.classList.add('pro-click-lock'); all.setAttribute('data-pro-lock', 'fortunes'); }
  }

  /* ③ 매운맛 팩트폭격 — 01~05 · TOP5 · 연애 · 종합 진단서 전부 블러 */
  function lockRoast() {
    var rb = document.getElementById('roastBlock');
    if (!rb || rb.getAttribute('data-pro-done') === '1') return;
    rb.setAttribute('data-pro-done', '1');
    var list = $('#roastPersona .roast-list', rb);
    if (list) {
      var items = $$(':scope > .roast-item', list);
      if (items.length) makeZone(list, items, { h: 270, minH: 170, kind: 'roast' });
    }
    var more = ['#roastTop5', '#roastTrio', '#roastLove', '#roastFinal'].map(function (id) { return $(id, rb); }).filter(Boolean);
    if (more.length) makeZone(rb, more, { h: 300, minH: 180, kind: 'roast' });
  }

  /* ④ 2027 정미년 열두 달 달력 — 1~12월 전체 블러 */
  function lockCal12() {
    var cal = document.getElementById('cal12');
    if (!cal || cal.getAttribute('data-pro-done') === '1') return;
    cal.setAttribute('data-pro-done', '1');
    $$('.m12-item', cal).forEach(function (it) {
      it.classList.add('pro-locked');
      it.open = true;
      it.setAttribute('data-pro-lock', 'months');
      var body = $('.m12-body', it);
      if (body && !$('.pro-veil', body)) body.appendChild(makeVeil(true, 'months'));
    });
  }

  /* ⑤ 10년 대운 — 대운 트랙 · 심층 해설 · 그래프/상세/타임라인 전부 블러 */
  function lockDaeun() {
    var dd = document.getElementById('dayunDeepCard');
    if (dd) lockCardExcept(dd, ['.card-head'], { h: 300, minH: 170, kind: 'daeun' });
    var dg = document.getElementById('daeunGraphCard');
    if (dg) {
      lockCardExcept(dg, ['.card-head'], { h: 330, minH: 190, kind: 'daeun' });
      $$('[data-dg-idx]', dg).forEach(function (h) { h.setAttribute('data-pro-lock', 'daeun'); });
    }
    var dc = document.getElementById('dayunCard');
    if (dc) lockCardExcept(dc, ['.card-head'], { h: 250, minH: 150, kind: 'daeun' });
  }

  /* ⑥ 2027 富 리포트 · 2027 한 장면 · 2027 세운 카드 — 2027 달력(cal12)만 따로 잠그고 나머지 블러 */
  function lockYear2027() {
    var rep = document.getElementById('y27ReportCard');
    if (rep) lockCardExcept(rep, ['#cal12'], { h: 320, minH: 170, kind: 'cal12' });
    var vis = document.getElementById('year2027Visual');
    if (vis) blindCard(vis, { h: 420, minH: 220, kind: 'cal12', sm: false });
    var yc = document.getElementById('year2027Card');
    if (yc) lockCardExcept(yc, ['.card-head'], { h: 280, minH: 160, kind: 'cal12' });
  }

  /* ⑦ 2인 궁합 — 결과 영역 전체 블라인드 (입력은 자유) · 조합 키별 해금 + 무료 크레딧 버튼 */
  function lockCompat() {
    var card = document.getElementById('compatResultCard');
    if (!card || card.getAttribute('data-pro-blind') === '1') return;
    blindCard(card, { h: 430, minH: 240, kind: 'compat' });
  }

  /* ⑧ 사주 해석 카드 전부 (명리 지표·성향·60갑자·신살·오행 균형·기운·십신·직업·깊은 풀이) — 무료는 사주 원국 8글자·오행 레이더까지 */
  var CHART_BLIND_IDS = ['myeongriCard', 'traitCard', 'g60Card', 'sinsalCard', 'balanceCard', 'elemDeepCard', 'energyCard', 'tenGodCard', 'careerLeakCard'];
  function lockChartExtra() {
    CHART_BLIND_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) blindCard(el, { h: 250, minH: 130, kind: 'locked' });
    });
    var grid = document.querySelector('#tab-chart .advice-grid');
    if (grid) blindCard(grid, { h: 300, minH: 170, kind: 'locked' });
  }

  /* ⑧-1 v18 연출 카드 중 심화 2종 — 점괘 카드 3장 · 내 사주 포스터 카드 (오행 레이더는 기본이라 열어 둠) */
  function lockV18Extra() {
    var deck = document.getElementById('v18DeckCard');
    if (deck) blindCard(deck, { h: 320, minH: 190, kind: 'deck' });
    var poster = document.getElementById('v18PosterCard');
    if (poster) blindCard(poster, { h: 260, minH: 170, kind: 'poster' });
  }

  /* ⑨ 오늘의 일진·이달 길일 달력 — 전부 블라인드 (무료는 두루마리 기본 풀이까지) */
  function lockToday() {
    var hero = document.getElementById('todayV15Card');
    if (hero) blindCard(hero, { h: 320, minH: 190, kind: 'locked' });
    var cal = document.getElementById('luckyCalCard');
    if (cal) blindCard(cal, { h: 380, minH: 210, kind: 'locked' });
    /* 대운·2027 탭 안의 «오늘» 카드도 빠짐없이 */
    var tcard = document.getElementById('todayCard');
    if (tcard) blindCard(tcard, { h: 260, minH: 150, kind: 'locked' });
    var pcta = document.querySelector('#tab-yun .poster-cta');
    if (pcta) blindCard(pcta, { h: 92, minH: 92, kind: 'poster', sm: true });
  }

  /* ⑨-1 저장·공유 탭 (사주함·저장·포스터 PNG 저장) — 전부 블라인드 */
  function lockShare() {
    ['vaultCard', 'saveCard', 'shareCard'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) blindCard(el, { h: 280, minH: 170, kind: 'locked' });
    });
  }

  /* ⑩ 질문 탭 — 블라인드 (탭 패널은 innerHTML 만 바뀌므로 자식을 zone 으로 묶는다) */
  function lockAsk() {
    var ask = document.getElementById('tab-ask');
    if (!ask || !ask.children.length) return;
    if (ask.querySelector(':scope > [data-pro-zone]')) return;
    var kids = Array.prototype.slice.call(ask.children).filter(function (k) {
      return k.classList && !k.classList.contains('pro-veil');
    });
    if (kids.length) makeZone(ask, kids, { h: 440, minH: 180, kind: 'locked' });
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

  /* ---------- v20.3 하단 고정 «전체 풀이 열기 (₩3,900 · 궁합 1회 무료)» 버튼 바 ---------- */
  function buildCtaBar() {
    var el = document.getElementById('proCtaBar');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'proCtaBar';
    el.className = 'pro-cta-bar';
    el.hidden = true;
    el.innerHTML = '<button type="button" class="pro-cta-btn" id="proCtaBtn">' +
      '<span class="pro-cta-ico" aria-hidden="true">' + LOCK_SVG + '</span>' +
      '<span class="pro-cta-txt" id="proCtaTxt"></span></button>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var tab = document.querySelector('#tabs .tab.is-active');
      var tname = tab ? tab.getAttribute('data-tab') : '';
      openModal((tname === 'compat' && compatLocked()) ? 'compat' : 'cta');
    });
    return el;
  }
  function updateCtaBar(show) {
    var el = buildCtaBar();
    if (!el) return;
    var txt = document.getElementById('proCtaTxt');
    if (txt) txt.textContent = unlockCtaText();
    var btn = document.getElementById('proCtaBtn');
    if (btn) btn.setAttribute('aria-label', T().unlockBarAria);
    el.setAttribute('data-lang', st.lang);
    el.hidden = !show;
    if (document.documentElement) document.documentElement.classList.toggle('pro-cta-on', !!show);
  }

  /* ---------- 전체 잠금 적용 ---------- */
  function apply() {
    if (st.applying) return;
    st.applying = true;
    try {
      ensureBanner();
      syncKeys();
      var forced = paywallForced();
      var mlock = mainLocked();
      var clock = compatLocked();
      if (document.documentElement) document.documentElement.classList.toggle('pro-lock-on', mlock);
      if (document.body) document.body.classList.toggle('pro-lock-on', mlock);
      var view = document.getElementById('viewResult');
      var viewOpen = !!(st.chart && view && !view.hidden);
      updateCtaBar(forced && viewOpen && (mlock || clock));
      if (!forced) return;
      if (!viewOpen) return;
      if (mlock) {
        lockFortunes();
        lockRoast();
        lockCal12();
        lockDaeun();
        lockYear2027();
        lockChartExtra();
        lockV18Extra();
        lockToday();
        lockAsk();
        lockShare();
      }
      if (clock) lockCompat();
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
      if (!paywallForced()) return;
      if (!mainLocked() && !compatLocked()) return;
      scheduleApply();
    });
    st.obs.observe(root, { childList: true, subtree: true });
  }

  /* ---------- 클릭·키보드 가로채기 (잠긴 항목 → PRO 모달) ---------- */
  var LOCKED_SEL = [
    '#v18PosterBtn', '#posterBtn', '#pngBtn', '#pngBtn2', '#pngBothBtn', '#roastPngBtn', '#roastSaveBtn',
    '#y27Save', '#y27Replay', '#cshareSaveBtn',
    '[data-v15-act="compat-card-save"]', '[data-vlt-act="card-save"]',
    '#fortuneExpandAll', '.fc-toggle',
    '.m12-item.pro-locked summary', '.m12-item.pro-locked .m12-body',
    '[data-dg-idx]',
    '.v18-fcard', '#v18DeckFlipAll', '#v18PosterCard'
  ].join(', ');

  function onDocClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var openEl = t.closest('[data-pro-open]');
    if (openEl) {
      e.preventDefault(); e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      if (openEl.getAttribute('data-pro-free') === '1') { useFreeCompatCredit(); return; }
      openModal(openEl.getAttribute('data-pro-kind') || openEl.getAttribute('data-pro-lock') || 'cta');
      return;
    }
    if (!mainLocked()) return;
    var locked = t.closest(LOCKED_SEL);
    if (locked) {
      e.preventDefault(); e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      var kind = locked.getAttribute('data-pro-lock') || 'locked';
      if (locked.classList.contains('v18-fcard') || locked.id === 'v18DeckFlipAll') kind = 'deck';
      if (locked.id === 'v18PosterCard' || locked.id === 'v18PosterBtn') kind = 'poster';
      openModal(kind);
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
    if (!mainLocked()) return;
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
    if (mainLocked() && t.closest('[data-dg-idx], .m12-item.pro-locked summary, .v18-fcard')) {
      e.preventDefault(); e.stopPropagation();
      openModal(t.closest('.v18-fcard') ? 'deck' : 'locked');
    }
  }

  /* ---------- 앱 라이프사이클 훅 ---------- */
  function onRender(chart, lang) {
    st.lang = normLang(lang || langNow());
    st.chart = chart || null;
    syncKeys();
    startObserver();
    apply();
  }
  function onLang(lang) {
    if (typeof lang === 'string' && LANGS.indexOf(lang) >= 0) st.lang = lang;
    var m = document.getElementById('proModal');
    if (m && !m.hidden) fillModalTexts();
    var bar = document.getElementById('proCtaBar');
    if (bar && !bar.hidden) updateCtaBar(true);
  }
  function onLeave() {
    closeModal();
    updateCtaBar(false);
    document.documentElement.classList.remove('pro-lock-on');
    if (document.body) document.body.classList.remove('pro-lock-on');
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
    LS_UNLOCKED: LS_UNLOCKED,
    LS_CREDITS: LS_CREDITS,
    isActive: isActive,
    isPro: hasMainUnlock,
    isApp: isApp,
    isPreview: function () { return qs('paywall') === '1'; },
    isFreeOpenWeb: isFreeOpenWeb,
    mainLocked: mainLocked,
    compatLocked: compatLocked,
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
    profileKey: chartInputKey,
    compatKey: function (a, b) { return compatPairKey(chartInputKey(a), chartInputKey(b)); },
    unlockKey: function (k) { var r = unlockKey(k); rerender(); return r; },
    addCompatCredit: function (n) { var v = addCompatCredit(n == null ? 1 : n); rerender(); return v; },
    compatCredits: compatCredits,
    unlockedKeys: unlockedKeys,
    state: function () {
      var m = document.getElementById('proModal');
      return {
        lang: st.lang,
        active: mainLocked(),
        locked: mainLocked() || compatLocked(),
        pro: hasMainUnlock(),
        app: isApp(),
        preview: qs('paywall') === '1',
        promoFree: promoFree(),
        price: priceText(),
        modalOpen: !!(m && !m.hidden),
        modalReason: m ? m.getAttribute('data-reason') : '',
        modalKind: m ? m.getAttribute('data-kind') : '',
        freeVoiceClips: FREE_VOICE_CLIPS,
        zones: $$('[data-pro-zone]').length,
        blinds: $$('[data-pro-blind]').length,
        veils: $$('.pro-veil').length,
        banner: !!document.getElementById('proFreeBanner'),
        ctaBar: (function () { var b = document.getElementById('proCtaBar'); return !!(b && !b.hidden); })(),
        ctaText: (function () { var t2 = document.getElementById('proCtaTxt'); return t2 ? t2.textContent : ''; })(),
        voiceLock: false,
        key: mainKeyNow(),
        unlocked: hasMainUnlock(),
        unlockedKeys: unlockedKeys(),
        compatKey: compatKeyNow(),
        compatUnlocked: hasCompatUnlock(),
        compatCredits: compatCredits(),
        buyKey: st.buyKey
      };
    }
  };
})();
