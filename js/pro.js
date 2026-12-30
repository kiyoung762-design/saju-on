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
       나머지 심화·상세 섹션은 전부 블라인드(블러 + 금빛 자물쇠 배지)
       + 하단 고정 «전체 풀이 열기 (₩3,900 · 궁합 1회 무료)» 버튼 바. 웹·Android 앱 모두 동일(PROMO_FREE_OPEN: false).
   · v20.4 — 개별 블라인드 카드의 반복 가격 버튼 제거(깔끔한 금빛 자물쇠 아이콘만, 탭 → #proModal) ·
       가격·결제 버튼은 하단 고정 CTA 바 단 1곳 ·
       결제(해금) 후 «📥 전체 풀이 소장 다운로드» — A4 4장 프리미엄 사주 감정서 HTML(오프라인·인쇄/PDF, 한지+고재 목판+금박+낙관)
       + 친구 공유(Google Play 스토어 링크 포함). 잠금 상태에선 다운로드 차단(탭 → #proModal).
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
      promo: '1회 결제로 이 사주 전체 풀이 + 💞 궁합 1회 무료 해금!',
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

  /* ---------- v20.4 다운로드 · A4 4장 감정서 리포트 · 친구 공유 (4개국) ---------- */
  var PLAY_URL = 'https://play.google.com/store/apps/details?id=com.daonsoft.unmyeong';
  var PLAY_PHRASE = {
    ko: 'Google Play에서 「운명」 보기',
    en: 'Get UNMYEONG on Google Play',
    ja: 'Google Playで「運命」を見る',
    hi: 'Google Play पर नियति देखें'
  };

  /* ---------- v20.5 친구 초대 코드 · 초대 공유 · 62초 홍보 영상 자리 (4개국) ----------
     PROMO_VIDEO_URL : app.js CONFIG.PROMO_VIDEO_URL (언어별 1줄 · 아는 언니 숏츠) —
     초대 공유 메시지에 ① 초대 코드 ② Google Play 링크 ③ (URL이 있을 때) 62초 홍보 영상 링크 자동 포함.
     초대 코드는 이 브라우저 localStorage 에만 보관(UM-XXXXXX) · 자동 지급/적립 표시 없음(투명 안내만). */
  var LS_INVITE = 'unmyeong_invite_code_v205';
  var INV_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var INV = {
    ko: {
      eyebrow: '운명 · 친구 초대',
      title: '🎁 친구 초대하고 1회 무료 받기',
      codeLabel: '내 초대 코드',
      copy: '복사',
      copyAria: '초대 코드 복사',
      copied: '초대 코드를 복사했습니다.',
      share: '📤 초대 메시지 보내기',
      shareAria: '친구에게 초대 메시지 보내기',
      shared: '초대 메시지를 복사했습니다. 친구에게 보내 보세요.',
      note: '친구가 초대 코드로 첫 결제하면 1회 무료 이용권이 지급돼요 (정식 출시 후 자동 적립 활성화)',
      msgTitle: '🎁 운명 — 친구 초대 코드',
      msgCode: '초대 코드: {code}',
      msgBody: '이 코드로 첫 결제하면 1회 무료 이용권이 지급돼요 (정식 출시 후 자동 적립 활성화).',
      msgVideo: '62초 홍보 영상 보기'
    },
    en: {
      eyebrow: 'UNMYEONG · INVITE A FRIEND',
      title: '🎁 Invite a friend, get 1 free reading',
      codeLabel: 'My invite code',
      copy: 'Copy',
      copyAria: 'Copy invite code',
      copied: 'Invite code copied.',
      share: '📤 Send invite message',
      shareAria: 'Send an invite message to a friend',
      shared: 'Invite message copied — send it to a friend.',
      note: 'When a friend makes their first purchase with your invite code, you get 1 free reading (auto-credit activates after the official launch)',
      msgTitle: '🎁 UNMYEONG — Friend Invite Code',
      msgCode: 'Invite code: {code}',
      msgBody: 'Use this code on your first purchase to get 1 free reading (auto-credit activates after the official launch).',
      msgVideo: 'Watch the 62-second promo video'
    },
    ja: {
      eyebrow: '運命 · 友達を招待',
      title: '🎁 友達を招待して1回無料で読む',
      codeLabel: 'あなたの招待コード',
      copy: 'コピー',
      copyAria: '招待コードをコピー',
      copied: '招待コードをコピーしました。',
      share: '📤 招待メッセージを送る',
      shareAria: '友達に招待メッセージを送る',
      shared: '招待メッセージをコピーしました。友達に送ってみてください。',
      note: '友達が招待コードで初回決済すると、1回無料利用券が付与されます（正式リリース後に自動付与が有効になります）',
      msgTitle: '🎁 運命 — 友達招待コード',
      msgCode: '招待コード: {code}',
      msgBody: 'このコードで初回決済すると、1回無料利用券が付与されます（正式リリース後に自動付与が有効になります）。',
      msgVideo: '62秒 PR映像を見る'
    },
    hi: {
      eyebrow: 'नियति · दोस्त को बुलाएँ',
      title: '🎁 दोस्त को बुलाएँ, 1 मुफ़्त फल पाएँ',
      codeLabel: 'मेरा निमंत्रण कोड',
      copy: 'कॉपी',
      copyAria: 'निमंत्रण कोड कॉपी करें',
      copied: 'निमंत्रण कोड कॉपी हो गया।',
      share: '📤 निमंत्रण संदेश भेजें',
      shareAria: 'दोस्त को निमंत्रण संदेश भेजें',
      shared: 'निमंत्रण संदेश कॉपी हो गया — दोस्त को भेजें।',
      note: 'जब कोई दोस्त आपके निमंत्रण कोड से पहली खरीदारी करता है, तो आपको 1 मुफ़्त फल मिलता है (आधिकारिक रिलीज़ के बाद स्वतः क्रेडिट चालू होगा)',
      msgTitle: '🎁 नियति — दोस्त निमंत्रण कोड',
      msgCode: 'निमंत्रण कोड: {code}',
      msgBody: 'पहली खरीदारी पर इस कोड से 1 मुफ़्त फल पाएँ (आधिकारिक रिलीज़ के बाद स्वतः क्रेडिट चालू होगा)।',
      msgVideo: '62 सेकंड का प्रोमो वीडियो देखें'
    }
  };
  var RPT = {
    ko: {
      dlBtn: '전체 풀이 소장 다운로드',
      dlBtnLocked: '결제 후 리포트 다운로드',
      dlAria: '전체 풀이 소장 다운로드 — A4 4장 리포트 · 인쇄/PDF',
      dlAriaLocked: '잠금 — 결제 후 전체 풀이 리포트 다운로드',
      sheetEyebrow: '운명 · 평생 소장',
      sheetTitle: '전체 풀이 소장 다운로드',
      sheetSub: '결제하신 사주 전체 풀이를 A4 4장 프리미엄 감정서로 평생 소장하세요.',
      optHtmlTitle: '소장용 리포트 파일 (A4 4장 · HTML)',
      optHtmlDesc: '오프라인에서도 폰·PC 브라우저로 열고 PDF로 인쇄할 수 있어요.',
      optPrintTitle: '인쇄 / PDF로 저장',
      optPrintDesc: '브라우저 인쇄 창에서 「PDF로 저장」을 고르세요.',
      optShareTitle: '친구에게 공유',
      optShareDesc: 'Google Play 스토어 링크와 함께 공유해요.',
      sheetClose: '닫기',
      dlToast: '리포트 파일을 내려받았습니다.',
      shareToast: '공유 문구를 복사했습니다. 친구에게 보내 보세요.',
      shareTitle: '운명 — K사주 · 사주팔자',
      docEyebrow: '運命 · 四柱 鑑定書',
      docTitle: '사주 감정 리포트',
      docSub: 'K사주 · 사주팔자 종합 풀이',
      rName: '이름', rBirth: '생년월일시', rBasis: '만세력 기준', rDate: '감정일',
      p1Label: '표지 · 원국과 기질',
      p1Chart: '사주 원국 8글자', p1Elems: '오행 5기운', p1Scroll: '한지 두루마리 핵심 풀이',
      p2Label: '11대 인생 총운 · 매운맛',
      p2Fortunes: '11대 인생 총운', p2Roast: '매운맛 직언 요약', p2RoastOne: '가장 뼈아픈 한 문장',
      p3Label: '2027 정미년 · 12개월 흐름',
      p3Year: '2027 정미년 한 해 핵심 총운', p3Months: '1월~12월 월별 운세', p3Warn: '조심할 달', p3Good: '기운이 트이는 달',
      p4Label: '10년 대운 · 개운과 마무리',
      p4Daewun: '10년 대운 흐름', p4Now: '현재',
      p4Lucky: '보완 기운 · 개운 팁', p4ClosingTitle: '마무리 헌사',
      p4Closing: '운명은 정해진 길이 아니라, 흐름을 아는 사람이 스스로 가다듬어 가는 것입니다. 이 감정서가 앞날의 등불이 되기를 바랍니다.',
      footerBrand: '다온소프트 · 운명',
      footerNote: '본 리포트는 사주 원국 간지·오행·십신에 근거한 참고용 풀이입니다.',
      anonName: '이름 없음',
      sealBig: '運命'
    },
    en: {
      dlBtn: 'Download Full Report',
      dlBtnLocked: 'Unlock to download report',
      dlAria: 'Download Full Report — 4-page A4 report · Print/PDF',
      dlAriaLocked: 'Locked — download the full report after purchase',
      sheetEyebrow: 'UNMYEONG · KEEP FOREVER',
      sheetTitle: 'Download Full Report',
      sheetSub: 'Keep your full reading as a 4-page A4 premium report — yours forever.',
      optHtmlTitle: 'Keepsake report file (4 A4 pages · HTML)',
      optHtmlDesc: 'Opens offline in any phone or PC browser and prints to PDF.',
      optPrintTitle: 'Print / Save as PDF',
      optPrintDesc: 'Choose “Save as PDF” in the browser print dialog.',
      optShareTitle: 'Share with a friend',
      optShareDesc: 'Shares with the Google Play Store link.',
      sheetClose: 'Close',
      dlToast: 'Report file downloaded.',
      shareToast: 'Share text copied — send it to a friend.',
      shareTitle: 'UNMYEONG — K-Saju · Four Pillars',
      docEyebrow: '運命 · 四柱 鑑定書',
      docTitle: 'Four Pillars Reading Report',
      docSub: 'K-Saju · Complete Four Pillars Reading',
      rName: 'Name', rBirth: 'Birth date & time', rBasis: 'Calendar basis', rDate: 'Date of reading',
      p1Label: 'Cover · Chart & Nature',
      p1Chart: 'Four Pillars · 8 Characters', p1Elems: 'Five Elements', p1Scroll: 'Core Reading · Silk Scroll',
      p2Label: '11 Life Readings · Hard Roast',
      p2Fortunes: 'The 11 Life Readings', p2Roast: 'Hard Roast Summary', p2RoastOne: 'The sharpest line',
      p3Label: '2027 Dingwei · 12-Month Flow',
      p3Year: '2027 Dingwei · Core Year Reading', p3Months: 'Month-by-Month · January to December', p3Warn: 'Caution months', p3Good: 'Favorable months',
      p4Label: '10-Year Luck · Remedy & Closing',
      p4Daewun: '10-Year Luck Flow', p4Now: 'Now',
      p4Lucky: 'Supporting Energy · Remedy Tips', p4ClosingTitle: 'Closing Words',
      p4Closing: 'Destiny is not a fixed road — those who know the flow shape it themselves. May this report light the road ahead.',
      footerBrand: 'Daonsoft · Unmyeong',
      footerNote: 'This report is a reference reading based on the four pillars, five elements and ten gods.',
      anonName: 'Unnamed',
      sealBig: '運命'
    },
    ja: {
      dlBtn: '全文を保存・ダウンロード',
      dlBtnLocked: 'ご購入後にレポートをダウンロード',
      dlAria: '全文を保存・ダウンロード — A4 4ページ鑑定書 · 印刷/PDF',
      dlAriaLocked: 'ロック中 — ご購入後に全文レポートをダウンロード',
      sheetEyebrow: '運命 · 永久保存',
      sheetTitle: '全文を保存・ダウンロード',
      sheetSub: 'ご購入いただいた四柱の全文を、A4 4ページのプレミアム鑑定書として永久保存できます。',
      optHtmlTitle: '保存用レポートファイル（A4 4ページ · HTML）',
      optHtmlDesc: 'オフラインでもスマホ・PCのブラウザで開け、PDF印刷もできます。',
      optPrintTitle: '印刷 / PDFで保存',
      optPrintDesc: 'ブラウザの印刷ダイアログで「PDFに保存」を選んでください。',
      optShareTitle: '友達にシェア',
      optShareDesc: 'Google Play ストアのリンクと一緒にシェアします。',
      sheetClose: '閉じる',
      dlToast: 'レポートファイルをダウンロードしました。',
      shareToast: 'シェア文をコピーしました。友達に送ってみてください。',
      shareTitle: '運命 — K四柱 · 四柱推命',
      docEyebrow: '運命 · 四柱 鑑定書',
      docTitle: '四柱鑑定レポート',
      docSub: 'K四柱 · 四柱推命 総合鑑定',
      rName: 'お名前', rBirth: '生年月日時', rBasis: '暦の基準', rDate: '鑑定日',
      p1Label: '表紙 · 原局と気質',
      p1Chart: '四柱原局（八字）', p1Elems: '五行の五気', p1Scroll: '巻物の核心鑑定',
      p2Label: '十一大運勢 · 辛口診断',
      p2Fortunes: '十一大人生運', p2Roast: '辛口直言まとめ', p2RoastOne: '最も痛い一言',
      p3Label: '2027丁未年 · 十二ヶ月の流れ',
      p3Year: '2027丁未年 一年の核心運', p3Months: '1月〜12月 月別運勢', p3Warn: '注意する月', p3Good: '運気の開ける月',
      p4Label: '十年大運 · 開運と結び',
      p4Daewun: '十年大運の流れ', p4Now: '現在',
      p4Lucky: '補完の気 · 開運のヒント', p4ClosingTitle: '結びの言葉',
      p4Closing: '運命は決められた道ではなく、流れを知る者が自ら整えていくものです。この鑑定書がこれからの道の灯りとなりますように。',
      footerBrand: 'Daonsoft · 運命',
      footerNote: '本レポートは四柱原局・五行・十神に基づく参考鑑定です。',
      anonName: 'お名前なし',
      sealBig: '運命'
    },
    hi: {
      dlBtn: 'पूरी रिपोर्ट डाउनलोड करें',
      dlBtnLocked: 'भुगतान के बाद रिपोर्ट डाउनलोड करें',
      dlAria: 'पूरी रिपोर्ट डाउनलोड करें — A4 4-पेज रिपोर्ट · प्रिंट/PDF',
      dlAriaLocked: 'लॉक — भुगतान के बाद पूरी रिपोर्ट डाउनलोड करें',
      sheetEyebrow: 'नियति · सदा के लिए सहेजें',
      sheetTitle: 'पूरी रिपोर्ट डाउनलोड करें',
      sheetSub: 'अपनी पूरी साजू रिपोर्ट को A4 4-पेज की प्रीमियम रिपोर्ट के रूप में हमेशा के लिए सहेजें।',
      optHtmlTitle: 'सहेजने योग्य रिपोर्ट फ़ाइल (A4 4 पेज · HTML)',
      optHtmlDesc: 'ऑफ़लाइन भी फ़ोन या PC ब्राउज़र में खुले और PDF में प्रिंट हो।',
      optPrintTitle: 'प्रिंट / PDF में सहेजें',
      optPrintDesc: 'ब्राउज़र के प्रिंट डायलॉग में “PDF में सहेजें” चुनें।',
      optShareTitle: 'दोस्त को शेयर करें',
      optShareDesc: 'Google Play Store लिंक के साथ शेयर करें।',
      sheetClose: 'बंद करें',
      dlToast: 'रिपोर्ट फ़ाइल डाउनलोड हो गई।',
      shareToast: 'शेयर संदेश कॉपी हो गया — दोस्त को भेजें।',
      shareTitle: 'नियति — K-साजू · कुंडली',
      docEyebrow: '運命 · 四柱 鑑定書',
      docTitle: 'साजू विश्लेषण रिपोर्ट',
      docSub: 'K-साजू · संपूर्ण कुंडली विश्लेषण',
      rName: 'नाम', rBirth: 'जन्म तिथि व समय', rBasis: 'पंचांग आधार', rDate: 'विश्लेषण तिथि',
      p1Label: 'आवरण · कुंडली व स्वभाव',
      p1Chart: 'साजू कुंडली (आठ अक्षर)', p1Elems: 'पाँच तत्व', p1Scroll: 'मुख्य फल · हान्जी पट',
      p2Label: '11 जीवन फल · कड़वा सच',
      p2Fortunes: '11 जीवन फल', p2Roast: 'कड़वा सच सारांश', p2RoastOne: 'सबसे तीखी बात',
      p3Label: '2027 दिंगवेई · 12 महीने',
      p3Year: '2027 दिंगवेई · वर्ष का मुख्य फल', p3Months: 'महीने-दर-महीने · जनवरी से दिसंबर', p3Warn: 'सावधानी के महीने', p3Good: 'अनुकूल महीने',
      p4Label: '10-वर्षीय दशा · उपाय व समापन',
      p4Daewun: '10-वर्षीय दशा प्रवाह', p4Now: 'वर्तमान',
      p4Lucky: 'पूरक ऊर्जा · उपाय', p4ClosingTitle: 'समापन संदेश',
      p4Closing: 'नियति कोई तय रास्ता नहीं — प्रवाह को जानने वाला उसे स्वयं संवारता है। यह रिपोर्ट आपके आगे के मार्ग की दीपक बने।',
      footerBrand: 'Daonsoft · Unmyeong',
      footerNote: 'यह रिपोर्ट चार स्तंभ, पाँच तत्व और दस देवताओं पर आधारित संदर्भ फल है।',
      anonName: 'अनाम',
      sealBig: '運命'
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

  /* ---------- v20.5 친구 초대 코드 (로컬 전용 · UM-XXXXXX · localStorage 보존) ---------- */
  function genInviteCode() {
    var out = 'UM-';
    var rnd = [];
    try {
      if (window.crypto && window.crypto.getRandomValues) {
        var buf = new Uint8Array(6);
        window.crypto.getRandomValues(buf);
        for (var i = 0; i < 6; i++) rnd.push(buf[i]);
      }
    } catch (e) {}
    for (var j = 0; j < 6; j++) {
      var v = rnd[j];
      if (v == null) v = Math.floor(Math.random() * 256);
      out += INV_ALPHABET.charAt(v % INV_ALPHABET.length);
    }
    return out;
  }
  function inviteCode() {
    var c = '';
    try { c = localStorage.getItem(LS_INVITE) || ''; } catch (e) {}
    if (!/^UM-[A-HJ-NP-Z2-9]{6}$/.test(c)) {
      c = genInviteCode();
      try { localStorage.setItem(LS_INVITE, c); } catch (e) {}
    }
    return c;
  }
  function promoVideoUrl(lang) {
    var cfg = window.UNMYEONG_CONFIG || {};
    var src = cfg.PROMO_VIDEO_URL;
    if (!src && window.UnmyeongApp) src = window.UnmyeongApp.PROMO_VIDEO_URL;
    if (!src) return '';
    if (typeof src === 'string') return src.trim();
    var v = src[lang] || src.en || src.ko || '';
    return String(v || '').trim();
  }
  function inviteMessage() {
    var lang = normLang(st.lang || langNow());
    var iv = INV[lang] || INV.ko;
    var code = inviteCode();
    var lines = [];
    lines.push(iv.msgTitle);
    lines.push(iv.msgCode.replace('{code}', code));
    lines.push(iv.msgBody);
    lines.push('');
    lines.push('▶ ' + (PLAY_PHRASE[lang] || PLAY_PHRASE.ko) + ': ' + PLAY_URL);
    var vurl = promoVideoUrl(lang);
    if (vurl) lines.push('▶ ' + iv.msgVideo + ': ' + vurl);
    return lines.join('\n');
  }
  function inviteInnerHtml(lang) {
    var iv = INV[lang] || INV.ko;
    var code = inviteCode();
    return '<div class="inv-box">' +
      '<p class="inv-eyebrow">' + esc(iv.eyebrow) + '</p>' +
      '<h3 class="inv-title">' + esc(iv.title) + '</h3>' +
      '<div class="inv-code-row">' +
        '<span class="inv-code-k">' + esc(iv.codeLabel) + '</span>' +
        '<b class="inv-code" data-inv-code>' + esc(code) + '</b>' +
        '<button type="button" class="inv-copy" data-inv-act="copy" aria-label="' + esc(iv.copyAria) + '">' + esc(iv.copy) + '</button>' +
      '</div>' +
      '<button type="button" class="inv-share" data-inv-act="share" aria-label="' + esc(iv.shareAria) + '">' + esc(iv.share) + '</button>' +
      '<p class="inv-note" role="note">' + esc(iv.note) + '</p>' +
      '</div>';
  }
  function fillInviteCards() {
    var lang = normLang(st.lang || langNow());
    var code = inviteCode();
    var sig = lang + '|' + code;
    ['inviteCard', 'proDlInvite'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (el.getAttribute('data-inv-sig') === sig && el.firstChild) return;
      el.setAttribute('data-lang', lang);
      el.setAttribute('data-inv-sig', sig);
      el.innerHTML = inviteInnerHtml(lang);
    });
  }
  function copyInviteCode() {
    var iv = INV[normLang(st.lang || langNow())] || INV.ko;
    var code = inviteCode();
    var done = function () { toast(iv.copied); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(done, function () { legacyCopyR(code); done(); });
    } else { legacyCopyR(code); done(); }
  }
  function shareInvite() {
    var lang = normLang(st.lang || langNow());
    var iv = INV[lang] || INV.ko;
    var msg = inviteMessage();
    if (navigator.share) {
      try {
        var p = navigator.share({ title: iv.msgTitle, text: msg });
        if (p && p.then) p.then(function () {}, function () {});
        return;
      } catch (e) {}
    }
    var ok = function () { toast(iv.shared); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(msg).then(ok, function () { legacyCopyR(msg); ok(); });
    } else { legacyCopyR(msg); ok(); }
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
    /* 하단 고정 바의 «전체 풀이 열기» 문구도 가격에 맞춰 갱신 (가격·버튼은 이 1곳뿐) */
    var cta = unlockCtaText();
    var ctaTxt = document.getElementById('proCtaTxt');
    if (ctaTxt && ctaTxt.textContent !== cta) ctaTxt.textContent = cta;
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

  /* v20.4 블라인드 베일 — 깔끔한 금빛 자물쇠 아이콘만(가격·버튼 문구 0).
     베일 어디를 눌러도 #proModal 이 열린다. 가격·결제 버튼은 하단 고정 CTA 바 딱 1곳뿐. */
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

  /* ============================================================
     v20.4 — 결제(해금) 후 «📥 전체 풀이 소장 다운로드»
     · 잠금 상태: 버튼 블라인드 + 탭 → #proModal (유출 0)
     · 해금 상태: A4 4장 프리미엄 감정서 HTML 다운로드 · 인쇄/PDF · 친구 공유(Play 링크)
     ============================================================ */
  function rptT() { return RPT[st.lang] || RPT.ko; }
  function pad2r(n) { return (n < 10 ? '0' : '') + n; }
  function todayDot() { var dt = new Date(); return dt.getFullYear() + '.' + pad2r(dt.getMonth() + 1) + '.' + pad2r(dt.getDate()); }
  function rpText(root, sel) {
    if (typeof root === 'string') { sel = root; root = document; }
    var el = !sel ? root : (root ? root.querySelector(sel) : null);
    return el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }
  function elemCls(k) { return ({ '목': 'wood', '화': 'fire', '토': 'earth', '금': 'metal', '수': 'water' })[k] || 'none'; }

  /* ---------- 다운로드 바 (결과 상단, 헤더 바로 아래) ---------- */
  function buildDownloadBar() {
    var view = document.getElementById('viewResult');
    if (!view) return null;
    var bar = document.getElementById('proDlBar');
    if (bar) return bar;
    bar = document.createElement('div');
    bar.id = 'proDlBar';
    bar.className = 'pro-dl-bar';
    bar.hidden = true;
    bar.innerHTML = '<button type="button" class="pro-dl-btn" id="proDlBtn">' +
      '<span class="pro-dl-ico" aria-hidden="true">📥</span>' +
      '<span class="pro-dl-txt" id="proDlTxt"></span>' +
      '<span class="pro-dl-lock" aria-hidden="true">' + LOCK_SVG + '</span></button>';
    var head = view.querySelector('.result-head');
    if (head && head.parentNode === view) view.insertBefore(bar, head.nextSibling);
    else view.insertBefore(bar, view.firstChild);
    var btn = bar.querySelector('#proDlBtn');
    btn.addEventListener('click', function (e) {
      if (mainLocked()) return;
      e.preventDefault(); e.stopPropagation();
      openDlSheet();
    });
    return bar;
  }
  function updateDownloadBar(show) {
    var bar = buildDownloadBar();
    if (!bar) return;
    if (!show) { bar.hidden = true; return; }
    var r = rptT(), locked = mainLocked();
    var txt = document.getElementById('proDlTxt'), btn = document.getElementById('proDlBtn');
    /* 결과 헤더 바로 아래에 항상 고정 — v18 두루마리 카드가 중간에 끼어도 다시 앞으로 */
    var view = document.getElementById('viewResult'), head = view ? view.querySelector('.result-head') : null;
    if (view && head && head.nextSibling !== bar) view.insertBefore(bar, head.nextSibling);
    bar.hidden = false;
    bar.setAttribute('data-lang', st.lang);
    bar.classList.toggle('is-locked', locked);
    if (txt) txt.textContent = locked ? r.dlBtnLocked : r.dlBtn;
    if (btn) {
      btn.classList.toggle('is-locked', locked);
      btn.setAttribute('aria-label', locked ? r.dlAriaLocked : r.dlAria);
      if (locked) { btn.setAttribute('data-pro-open', '1'); btn.setAttribute('data-pro-kind', 'cta'); }
      else { btn.removeAttribute('data-pro-open'); btn.removeAttribute('data-pro-kind'); }
    }
    if (locked && dlSheetOpen()) closeDlSheet();
  }

  /* ---------- 다운로드 선택 시트 (HTML · 인쇄/PDF · 친구 공유) ---------- */
  function buildDlSheet() {
    var el = document.getElementById('proDlSheet');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'proDlSheet';
    el.className = 'pro-modal pro-dl-sheet';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'proDlTitle');
    el.innerHTML = '<div class="pro-modal-card pro-dl-card" role="document">' +
      '<div class="pro-m-seal" aria-hidden="true">命</div>' +
      '<p class="pro-m-eyebrow" id="proDlEyebrow"></p>' +
      '<h2 class="pro-m-title" id="proDlTitle"></h2>' +
      '<p class="pro-dl-sub" id="proDlSub"></p>' +
      '<div class="pro-dl-opts">' +
        '<button type="button" class="pro-dl-opt" id="proDlHtmlBtn"><span class="pro-dl-opt-ico" aria-hidden="true">📄</span><span class="pro-dl-opt-tx"><b></b><small></small></span></button>' +
        '<button type="button" class="pro-dl-opt" id="proDlPrintBtn"><span class="pro-dl-opt-ico" aria-hidden="true">🖨</span><span class="pro-dl-opt-tx"><b></b><small></small></span></button>' +
        '<button type="button" class="pro-dl-opt" id="proDlShareBtn"><span class="pro-dl-opt-ico" aria-hidden="true">📤</span><span class="pro-dl-opt-tx"><b></b><small></small></span></button>' +
      '</div>' +
      '<div class="pro-dl-invite" id="proDlInvite"></div>' +
      '<button type="button" class="pro-m-close" id="proDlCloseBtn"></button>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) { if (e.target === el) closeDlSheet(); });
    document.getElementById('proDlHtmlBtn').addEventListener('click', function (e) { e.preventDefault(); downloadReportHtml(); });
    document.getElementById('proDlPrintBtn').addEventListener('click', function (e) { e.preventDefault(); printReport(); });
    document.getElementById('proDlShareBtn').addEventListener('click', function (e) { e.preventDefault(); shareFriend(); });
    document.getElementById('proDlCloseBtn').addEventListener('click', closeDlSheet);
    return el;
  }
  function fillDlSheet() {
    var el = document.getElementById('proDlSheet');
    if (!el) return;
    var r = rptT();
    el.setAttribute('data-lang', st.lang);
    var set = function (id, v) { var n = document.getElementById(id); if (n) n.textContent = v; };
    set('proDlEyebrow', r.sheetEyebrow); set('proDlTitle', '📥 ' + r.sheetTitle); set('proDlSub', r.sheetSub);
    set('proDlCloseBtn', r.sheetClose);
    var opt = [['proDlHtmlBtn', r.optHtmlTitle, r.optHtmlDesc], ['proDlPrintBtn', r.optPrintTitle, r.optPrintDesc], ['proDlShareBtn', r.optShareTitle, r.optShareDesc]];
    opt.forEach(function (o) {
      var b = document.getElementById(o[0]); if (!b) return;
      var bt = b.querySelector('b'), sm = b.querySelector('small');
      if (bt) bt.textContent = o[1]; if (sm) sm.textContent = o[2];
    });
    fillInviteCards();
  }
  function dlSheetOpen() { var el = document.getElementById('proDlSheet'); return !!(el && !el.hidden); }
  function openDlSheet() {
    if (mainLocked()) { openModal('cta'); return; }
    var el = buildDlSheet();
    st.lang = st.lang || langNow();
    fillDlSheet();
    el.hidden = false;
    document.documentElement.classList.add('pro-modal-open');
    requestAnimationFrame(function () { el.classList.add('is-open'); });
  }
  function closeDlSheet() {
    var el = document.getElementById('proDlSheet');
    if (!el || el.hidden) return;
    el.classList.remove('is-open');
    el.hidden = true;
    if (!(document.getElementById('proModal') && !document.getElementById('proModal').hidden)) {
      document.documentElement.classList.remove('pro-modal-open');
    }
  }

  /* ---------- 리포트 데이터 수집 (현재 언어 DOM 그대로 → 4개국 동일 품질) ---------- */
  function collectReportData() {
    var lang = normLang(st.lang || langNow());
    var r = RPT[lang] || RPT.ko;
    var app = appState();
    var c = (app && app.chart) || st.chart || null;
    var inp = (c && c.input) || {};
    var root = document.getElementById('viewResult') || document;
    var d = { lang: lang, r: r, name: inp.name || r.anonName, date: todayDot(), meta: rpText(root, '#resultMeta') };
    /* v20.5 오타 수정 — resultMeta 알약들을 구분자 ' · ' 로 이어 «남 · 양력 1980.03.12 12:00 · 만 46세» 처럼 선명하게 */
    var metaPills = $$('#resultMeta .meta-pill', root).map(function (el) { return rpText(el); }).filter(Boolean);
    if (metaPills.length) d.meta = metaPills.join(' · ');
    d.prec = $$('#precBar .pb-badge').map(function (el) { return rpText(el); }).filter(Boolean);
    /* 사주 원국 8글자 */
    d.chartSub = rpText('#chartCard .card-sub');
    d.pillars = $$('#chartCard .pillar').map(function (p) {
      return {
        name: rpText(p, '.pillar-name'), hanja: rpText(p, '.pillar-hanja'), isDay: p.classList.contains('is-day'),
        cells: $$('.pillar-cell', p).map(function (cell) {
          var chEl = cell.querySelector('.pillar-char');
          return { god: rpText(cell, '.pillar-god'), ch: rpText(cell, '.pillar-char .ch'), ko: rpText(cell, '.pillar-ko'), chip: rpText(cell, '.elem-chip'), elem: (chEl && chEl.getAttribute('data-elem')) || '' };
        }),
        stageLabel: rpText(p, '.pillar-stage span'), stage: rpText(p, '.pillar-stage b'),
        hiddenLabel: rpText(p, '.pillar-hidden span'),
        hidden: $$('.pillar-hidden i', p).map(function (i) { return String(i.textContent || '').trim(); })
      };
    });
    /* 오행 5기운 막대 */
    d.elems = $$('#balanceCard .bal-row').map(function (row) {
      var fill = row.querySelector('.bal-fill');
      var w = fill && fill.style ? parseFloat(fill.style.width) : 0;
      return { name: rpText(row, '.bal-name'), key: rpText(row, '.bal-key'), num: rpText(row, '.bal-num'), pct: isNaN(w) ? 0 : w, elem: row.getAttribute('data-elem') || '' };
    });
    /* 한지 두루마리 5줄 */
    d.scroll = $$('#v18ScrollLines .v18-line').map(function (li) {
      return { num: rpText(li, '.v18-ln'), tag: rpText(li, '.v18-lt-tag'), text: rpText(li, '.v18-lt') };
    });
    /* 11대 인생 총운 */
    d.fortunes = $$('#fortunesWrap .fortune-card').map(function (fc) {
      return { ico: rpText(fc, '.fc-ico'), name: rpText(fc, '.fc-name'), score: parseInt(fc.getAttribute('data-score'), 10) || 0, insight: rpText(fc, '.fc-insight'), advice: rpText(fc, '.fc-advice p') };
    });
    /* 매운맛 직언 요약 */
    d.roast = {
      persona: $$('#roastPersona .roast-item').map(function (it) {
        return { num: rpText(it, '.ri-num'), title: rpText(it, '.ri-title'), boom: rpText(it, '.ri-boom p') };
      }).filter(function (x) { return x.title && x.boom; }),
      summary: rpText('#roastFinal .rf-summary'),
      top5: $$('#roastTop5 .rt5-item').map(function (it) {
        return { rank: rpText(it, '.rt5-rank'), tag: rpText(it, '.rt5-tag'), text: rpText(it, '.rt5-text') };
      }).filter(function (x) { return x.tag || x.text; }),
      oneLabel: rpText('#roastFinal .rf-sent-k'), sentence: rpText('#roastFinal .rf-sent')
    };
    /* 2027 정미년 */
    var yc = document.getElementById('year2027Card');
    if (yc) {
      var gzEl = yc.querySelector('.gz-big');
      var gzMain = gzEl && gzEl.childNodes[0] ? String(gzEl.childNodes[0].textContent || '').trim() : '';
      var advEl = yc.querySelector('.advice-strip');
      var advLabel = rpText(advEl, 'b');
      var advTxt = advEl ? String(advEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
      if (advLabel && advTxt.indexOf(advLabel) === 0) advTxt = advTxt.slice(advLabel.length).trim();
      var rows = $$('#year2027Card .months-row');
      var chipsOf = function (row) {
        return row ? $$('.month-chip', row).map(function (ch) {
          var b = ch.querySelector('b'), s = ch.querySelector('small');
          return { main: b ? String(b.textContent || '').replace(/\s+/g, ' ').trim() : '', sub: s ? String(s.textContent || '').trim() : '' };
        }) : [];
      };
      d.y2027 = {
        score: rpText(yc, '.ring-center b'), unit: rpText(yc, '.ring-center small'),
        gz: gzMain, gzSub: rpText(yc, '.gz-big small'),
        chips: $$('.year-chip', yc).map(function (x) { return rpText(x); }),
        four: $$('.four-item', yc).map(function (fi) { return { k: rpText(fi, '.fi-k'), v: rpText(fi, '.fi-v') }; }),
        adviceLabel: advLabel, advice: advTxt, clash: rpText(yc, '.clash-note'),
        warn: chipsOf(rows[0]), good: chipsOf(rows[1])
      };
      /* 2027 상·하반기 (상세 리포트) */
      var orig = document.getElementById('y27ReportCard');
      d.y2027.halves = orig ? $$('.half-card', orig).map(function (h) {
        return { head: rpText(h, '.hc-head b'), tone: rpText(h, '.hc-tone'), score: rpText(h, '.hc-score b'), unit: rpText(h, '.hc-score small'), text: rpText(h, '.hc-text'), cls: h.className };
      }) : [];
      d.y2027.halfCompare = orig ? rpText(orig, '.half-compare') : '';
    }
    /* 2027 12개월 달력 */
    d.months = $$('#cal12 .m12-item').map(function (it) {
      var bEl = it.querySelector('.m12-num b'), rEl = it.querySelector('.m12-num i');
      return {
        m: parseInt(it.getAttribute('data-month'), 10) || 0, gz: it.getAttribute('data-gz') || '',
        tone: it.getAttribute('data-tone') || '', score: parseInt(it.getAttribute('data-score'), 10) || 0,
        monthLbl: bEl ? String(bEl.textContent || '').trim() : '', range: rEl ? String(rEl.textContent || '').trim() : '',
        ss: rpText(it, '.m12-gz small'), badge: rpText(it, '.m12-badge'), act: rpText(it, '.m12-act p'),
        detail: rpText(it, '.m12-detail'), caut: rpText(it, '.m12-caut p')
      };
    });
    /* 10년 대운 */
    d.daeun = $$('#dayunCard .dy-item').map(function (x) {
      return { now: x.classList.contains('is-now'), gz: rpText(x, '.dy-gz'), ko: rpText(x, '.dy-ko'), ss: rpText(x, '.dy-ss'), age: rpText(x, '.dy-age'), year: rpText(x, '.dy-year') };
    });
    d.daeunMeta = { dir: rpText('#dayunCard .dir-chip'), start: rpText('#dayunCard .dayun-start') };
    d.daeunDeep = {
      gz: rpText('#dayunDeepCard .dd-gz'),
      pills: $$('#dayunDeepCard .dd-pill').map(function (x) { return rpText(x); }),
      favor: rpText('#dayunDeepCard .dd-favor'),
      blocks: $$('#dayunDeepCard .dd-grid .dd-block').map(function (b) {
        return { k: rpText(b, '.dd-k'), text: rpText(b, '.dd-text'), next: b.classList.contains('dd-next') };
      }).filter(function (x) { return x.k && x.text; })
    };
    /* 보완 기운 · 개운 */
    d.energy = {
      glyph: rpText('#energyCard .energy-glyph'), label: rpText('#energyCard .mini-label'),
      name: rpText('#energyCard .energy-name'), key: rpText('#energyCard .energy-key'),
      badge: rpText('#energyCard .badge-strength'), strength: rpText('#energyCard .strength-line p'),
      tri: $$('#energyCard .tri-chip').map(function (x) { return { label: rpText(x, '.tri-label'), val: rpText(x, '.tri-val') }; }),
      lucky: $$('#energyCard .lucky-item').map(function (x) { return { k: rpText(x, '.lk'), v: rpText(x, '.lv') }; }),
      remedyLabel: rpText('#energyCard .remedy-box b'), remedy: rpText('#energyCard .remedy-box p')
    };
    return d;
  }

  /* ---------- 감정서 전용 CSS (한지 · 고재 목판 · 금박 헤어라인 · 전각 낙관 · 순수 CSS/SVG 패턴) ---------- */
  var REPORT_CSS = `
@page{size:A4 portrait;margin:14mm}
*{box-sizing:border-box}
html,body{margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{background:radial-gradient(120% 80% at 50% 0%,#1b2338 0%,#0b0f1a 55%,#05070c 100%);color:#1b2338;font-family:'Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Noto Sans JP','Noto Sans Devanagari',system-ui,sans-serif;font-size:9pt;line-height:1.45}
.rp-deck{display:flex;flex-direction:column;align-items:center;gap:22px;padding:24px 10px 40px}
.report-page{position:relative;width:182mm;height:268mm;flex:none;page-break-after:always;break-after:page;page-break-inside:avoid;break-inside:avoid;overflow:hidden;background:#f6eedb;box-shadow:0 24px 70px -20px rgba(0,0,0,.88),0 0 0 1px rgba(246,200,76,.28)}
.report-page:last-child{page-break-after:auto;break-after:auto}
.rp-frame{position:absolute;inset:0;padding:2.8mm;background:repeating-linear-gradient(91deg,rgba(20,8,2,.28) 0 1px,transparent 1px 4px,rgba(255,214,160,.05) 4px 5px,transparent 5px 11px),repeating-linear-gradient(88.5deg,transparent 0 13px,rgba(25,10,3,.32) 13px 14.5px,transparent 14.5px 27px),repeating-linear-gradient(93deg,transparent 0 31px,rgba(255,200,130,.05) 31px 32px,transparent 32px 55px),linear-gradient(135deg,#7a4d25 0%,#4f2f15 22%,#6d4320 46%,#3f2410 68%,#5e3a1c 86%,#4a2c14 100%);box-shadow:inset 0 0 0 1px rgba(20,8,2,.9),inset 0 0 8mm rgba(0,0,0,.58)}
.rp-frame::before{content:'';position:absolute;inset:1.1mm;border:1px solid rgba(246,200,76,.6);box-shadow:inset 0 0 0 1px rgba(60,32,10,.85);pointer-events:none}
.rp-paper{position:relative;width:100%;height:100%;padding:6.4mm 6.6mm 5.6mm;overflow:hidden;background:radial-gradient(120% 90% at 18% 0%,rgba(255,252,240,.95) 0%,rgba(255,250,235,0) 58%),radial-gradient(90% 70% at 100% 100%,rgba(180,140,70,.16) 0%,rgba(180,140,70,0) 62%),repeating-linear-gradient(0deg,rgba(120,90,40,.032) 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,rgba(120,90,40,.026) 0 1px,transparent 1px 4px),linear-gradient(180deg,#fbf6e8 0%,#f5ecd6 52%,#efe3c4 100%);box-shadow:inset 0 0 10mm rgba(90,55,18,.22),inset 0 0 0 2px rgba(246,200,76,.5)}
.rp-paper::before{content:'';position:absolute;inset:0;pointer-events:none;opacity:.55;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.4 0 0 0 0 0.3 0 0 0 0 0.12 0 0 0 0.09 0'/></filter><rect width='140' height='140' filter='url(%23n)'/></svg>")}
.rp-goldline{position:absolute;inset:2.2mm;border:1px solid rgba(170,122,26,.6);pointer-events:none}
.rp-goldline::before{content:'';position:absolute;inset:1.2mm;border:1px solid rgba(214,168,52,.36)}
.rp-corner{position:absolute;width:8.4mm;height:8.4mm;pointer-events:none;opacity:.96;z-index:5}
.rp-corner.tl{top:.7mm;left:.7mm}.rp-corner.tr{top:.7mm;right:.7mm;transform:scaleX(-1)}.rp-corner.bl{bottom:.7mm;left:.7mm;transform:scaleY(-1)}.rp-corner.br{bottom:.7mm;right:.7mm;transform:scale(-1,-1)}
.rp-seal{position:absolute;top:4.2mm;right:4.6mm;width:9.6mm;height:9.6mm;display:grid;place-items:center;border-radius:1.4mm;background:linear-gradient(145deg,#c3262f 0%,#8e1626 62%,#6d0f1c 100%);border:1.4px solid rgba(255,236,214,.88);color:#fff4e2;font-family:'Noto Serif KR','Noto Serif CJK KR',serif;font-weight:900;font-size:13pt;line-height:1;transform:rotate(-6deg);box-shadow:0 1.4mm 3mm -1.2mm rgba(142,22,38,.75),inset 0 0 0 1px rgba(0,0,0,.22);z-index:3}
.rp-top{display:flex;align-items:baseline;gap:2.4mm;padding-right:11mm;padding-bottom:1.4mm;margin-bottom:2.8mm;border-bottom:1px solid rgba(170,122,26,.48);font-size:6.8pt;letter-spacing:.14em;color:#8a6416;font-weight:800}
.rp-label{flex:1;color:#6b5230;letter-spacing:.04em;font-weight:700}
.rp-pg{font-family:'Noto Serif KR',serif;font-size:9pt;color:#8e1626;letter-spacing:.08em}
.rp-h2{display:flex;align-items:baseline;gap:1.8mm;margin:2.6mm 0 1.5mm;padding-bottom:.9mm;border-bottom:1px solid rgba(170,122,26,.5);font-family:'Noto Serif KR','Noto Serif CJK KR','Noto Serif JP',serif;font-size:12pt;font-weight:900;color:#131a2e;line-height:1.25}
.rp-h2 i{flex:none;width:2mm;height:2mm;background:linear-gradient(135deg,#c3262f,#8e1626);transform:rotate(45deg);margin-right:.4mm}
.rp-h2 small{margin-left:auto;font-family:'Noto Sans KR','Noto Sans CJK KR',sans-serif;font-size:7pt;font-weight:700;color:#7a5a2a;letter-spacing:0}
/* ---- 1면 ---- */
.cover{display:flex;align-items:center;gap:4mm;padding:.4mm 0 2.2mm}
.cover-seal{flex:none;width:15mm;height:15mm;display:grid;place-items:center;border-radius:2.2mm;background:linear-gradient(145deg,#c3262f 0%,#8e1626 58%,#5c0d18 100%);border:1.6px solid #f6d98a;color:#fff4e2;font-family:'Noto Serif KR','Noto Serif CJK KR',serif;font-weight:900;font-size:12pt;line-height:1.05;letter-spacing:.02em;text-align:center;transform:rotate(-4deg);box-shadow:0 2mm 5mm -1.6mm rgba(142,22,38,.7),inset 0 0 0 1px rgba(255,236,180,.35)}
.cover-eyebrow{margin:0;font-size:7pt;letter-spacing:.2em;color:#8a6416;font-weight:800}
.cover-title{margin:.6mm 0 .4mm;font-family:'Noto Serif KR','Noto Serif CJK KR','Noto Serif JP',serif;font-size:22pt;font-weight:900;color:#131a2e;letter-spacing:-.01em;line-height:1.15}
.cover-name{margin:0;font-size:10pt;font-weight:800;color:#5a4423}
.meta-grid{display:grid;grid-template-columns:1fr 1fr;gap:1.4mm 2.6mm;margin:1.4mm 0 .6mm}
.meta-cell{display:flex;flex-direction:column;gap:.3mm;padding:1.1mm 2.2mm;background:rgba(255,252,242,.74);border:1px solid rgba(170,122,26,.36);border-left:2.4px solid #b8860b;border-radius:1.2mm}
.meta-k{font-size:6.4pt;font-weight:800;color:#8a6416;letter-spacing:.08em}
.meta-v{font-size:8pt;font-weight:800;color:#1b2338;line-height:1.34}
.pil-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:2.2mm}
.pil{border:1px solid rgba(170,122,26,.6);border-radius:1.8mm;overflow:hidden;background:rgba(255,252,242,.76);box-shadow:0 1mm 2.4mm -1.2mm rgba(60,35,10,.38)}
.pil-head{display:flex;justify-content:space-between;align-items:baseline;padding:.8mm 1.8mm;background:linear-gradient(135deg,#18203a,#0e1526);color:#f6d98a;font-size:7.6pt;font-weight:800}
.pil.is-day .pil-head{background:linear-gradient(135deg,#8e1626,#5c0f1c);color:#fff1d0}
.pil-cell{display:flex;flex-direction:column;align-items:center;gap:.2mm;padding:1.2mm 1mm 1mm;border-bottom:1px dashed rgba(170,122,26,.4);text-align:center}
.pil-god{min-height:2.6mm;font-size:6.4pt;font-weight:800;color:#7a5a2a}
.pil-ch{font-family:'Noto Serif KR','Noto Serif CJK KR',serif;font-size:23pt;font-weight:900;line-height:1.05;color:#131a2e}
.pil-ko{font-size:7pt;color:#5a4423;font-weight:700}
.pil-chip{display:inline-block;padding:.15mm 1.5mm;border-radius:999px;background:#8a6a2a;color:#fff;font-size:6.2pt;font-weight:800}
.el-wood .pil-ch{color:#2e7d32}.el-wood .pil-chip{background:#2e7d32}
.el-fire .pil-ch{color:#c62828}.el-fire .pil-chip{background:#c62828}
.el-earth .pil-ch{color:#8d6a2f}.el-earth .pil-chip{background:#8d6a2f}
.el-metal .pil-ch{color:#a8821a}.el-metal .pil-chip{background:#a8821a}
.el-water .pil-ch{color:#1f5fa8}.el-water .pil-chip{background:#1f5fa8}
.pil-foot{display:flex;justify-content:space-between;gap:1mm;padding:.8mm 1.6mm;background:rgba(170,122,26,.09);font-size:6.2pt;color:#6b5230;font-weight:700}
.pil-hid i{font-style:normal;margin-left:.8mm;font-family:'Noto Serif KR',serif;font-weight:900;color:#8e1626}
.el-grid{display:grid;grid-template-columns:1fr 1fr;gap:1.2mm 4mm}
.el-top{display:flex;align-items:baseline;gap:1.2mm;font-size:7.2pt;line-height:1.3}
.el-name{flex:none;min-width:11mm;font-weight:900;color:#131a2e;font-size:7.6pt}
.el-key{flex:1;font-size:6.4pt;color:#7a5a2a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.el-num{flex:none;font-weight:800;font-size:6.8pt;color:#1b2338}
.el-track{height:1.9mm;margin-top:.5mm;border-radius:999px;background:rgba(120,90,40,.15);overflow:hidden}
.el-track i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#b8860b,#e7c25a)}
.el-row.el-wood .el-track i{background:linear-gradient(90deg,#2e7d32,#6bbf70)}
.el-row.el-fire .el-track i{background:linear-gradient(90deg,#c62828,#f08a6a)}
.el-row.el-earth .el-track i{background:linear-gradient(90deg,#8d6a2f,#d4a95a)}
.el-row.el-metal .el-track i{background:linear-gradient(90deg,#a8821a,#f0d27a)}
.el-row.el-water .el-track i{background:linear-gradient(90deg,#1f5fa8,#6aa8e8)}
.el-row.el-wood .el-name{color:#2e7d32}.el-row.el-fire .el-name{color:#c62828}.el-row.el-earth .el-name{color:#8d6a2f}.el-row.el-metal .el-name{color:#a8821a}.el-row.el-water .el-name{color:#1f5fa8}
.sc-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:1.2mm}
.sc-line{display:flex;gap:1.8mm;padding:1.2mm 2mm;background:linear-gradient(90deg,rgba(255,252,244,.94),rgba(250,242,222,.72));border:1px solid rgba(170,122,26,.35);border-left:2.4px solid #b8860b;border-radius:1.2mm}
.sc-num{flex:none;width:4.6mm;text-align:center;font-family:'Noto Serif KR','Noto Serif CJK KR',serif;font-size:10.5pt;font-weight:900;color:#8e1626;line-height:1.3}
.sc-body{margin:0;font-size:7.8pt;line-height:1.5;color:#1b2338;font-weight:600}
.sc-body b{font-size:6.6pt;font-weight:900;color:#8a6416;letter-spacing:.04em;margin-right:1.4mm}
/* ---- 2면 ---- */
.fc-grid{display:grid;grid-template-columns:1fr 1fr;gap:1.3mm 2.2mm}
.fc{border:1px solid rgba(170,122,26,.45);border-radius:1.4mm;padding:1mm 1.8mm 1.1mm;background:rgba(255,252,243,.76)}
.fc-top{display:flex;align-items:center;gap:1.1mm;font-size:7.6pt;font-weight:900;color:#131a2e}
.fc-ico{font-size:8.4pt;line-height:1}
.fc-name{flex:1}
.fc-score b{font-family:'Noto Serif KR',serif;font-size:10.5pt;color:#8e1626}
.fc-score small{font-size:5.8pt;color:#8a6416;font-weight:800}
.fc-bar{height:1.2mm;margin:.6mm 0 .8mm;border-radius:999px;background:rgba(120,90,40,.15);overflow:hidden}
.fc-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#b8860b,#f0c552)}
.fc-ins{margin:0;font-size:6.7pt;line-height:1.36;color:#2a3145;font-weight:600}
.roast-box{margin-top:1.2mm;border:1px solid rgba(142,22,38,.32);border-radius:1.8mm;background:linear-gradient(180deg,rgba(255,247,235,.86),rgba(250,235,220,.7));padding:1.3mm 2.2mm}
.roast-item{display:flex;gap:1.6mm;padding:.65mm 0;border-bottom:1px dashed rgba(142,22,38,.2)}
.roast-item:last-of-type{border-bottom:0}
.roast-num{flex:none;font-family:'Noto Serif KR',serif;color:#8e1626;font-weight:900;font-size:8pt;line-height:1.35}
.roast-t{font-weight:800;color:#131a2e;margin-right:1.4mm;font-size:6.9pt}
.roast-b{color:#4a1a22;font-weight:700;font-size:6.9pt;line-height:1.4}
.roast-one{display:flex;gap:1.8mm;align-items:baseline;margin-top:1.1mm;padding:1.1mm 2mm;border-radius:1.4mm;background:linear-gradient(135deg,#8e1626,#4a0c18);color:#ffe9bc;font-size:7.2pt;font-weight:800;line-height:1.42}
.roast-one b{flex:none;color:#f6c84c;font-size:6pt;letter-spacing:.06em}
.roast-sum{margin:0 0 .8mm;padding-bottom:.7mm;border-bottom:1px solid rgba(142,22,38,.25);font-size:7.2pt;font-weight:800;color:#5a1420;line-height:1.42}
.rt5-list{margin-top:.7mm}
.rt5{display:flex;gap:1.6mm;padding:.45mm 0;border-bottom:1px dashed rgba(142,22,38,.18);font-size:6.5pt;line-height:1.38}
.rt5:last-child{border-bottom:0}
.rt5-n{flex:none;width:3.2mm;font-family:'Noto Serif KR',serif;font-weight:900;color:#8e1626;font-size:7.4pt}
.rt5-t{font-weight:800;color:#131a2e;margin-right:1.2mm}
.rt5-x{color:#4a2830;font-weight:600}
/* ---- 3면 ---- */
.y27-card{border:1px solid rgba(170,122,26,.5);border-radius:1.8mm;padding:1.8mm 2.4mm;background:rgba(255,252,243,.78);display:flex;flex-direction:column;gap:1.3mm}
.y27-head{display:flex;align-items:center;gap:2.6mm}
.y27-gz{font-family:'Noto Serif KR','Noto Serif CJK KR',serif;font-size:19pt;font-weight:900;color:#131a2e;line-height:1}
.y27-gz small{display:block;margin-top:.5mm;font-family:'Noto Sans KR',sans-serif;font-size:6.4pt;color:#7a5a2a;font-weight:700}
.y27-score{font-family:'Noto Serif KR',serif;font-size:17pt;font-weight:900;color:#8e1626;line-height:1}
.y27-score small{font-size:6.6pt;color:#8a6416;font-weight:800}
.y27-chips{display:flex;flex-wrap:wrap;gap:1mm;margin-left:auto;justify-content:flex-end}
.y27-chip{padding:.3mm 1.6mm;border-radius:999px;background:rgba(170,122,26,.14);border:1px solid rgba(170,122,26,.35);font-size:6.2pt;font-weight:800;color:#6b4a14}
.four-grid{display:grid;grid-template-columns:1fr 1fr;gap:1mm 2.2mm}
.four-item{padding:.9mm 1.7mm;border:1px solid rgba(170,122,26,.28);border-radius:1.1mm;background:rgba(255,255,250,.66)}
.fi-k{font-size:6.6pt;font-weight:900;color:#8a6416}
.fi-v{font-size:7.2pt;font-weight:600;color:#1b2338;line-height:1.42}
.advice-strip{padding:.9mm 1.8mm;border-left:2.4px solid #8e1626;border-radius:1mm;background:rgba(142,22,38,.07);font-size:7.2pt;font-weight:700;color:#3a1a20;line-height:1.42}
.advice-strip b{color:#8e1626;margin-right:1.4mm}
.clash-note{margin:0;font-size:6.6pt;color:#6b5230;line-height:1.4}
.m12-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:1.2mm}
.m12{display:flex;flex-direction:column;gap:.35mm;padding:.9mm 1.3mm 1mm;border:1px solid rgba(170,122,26,.42);border-radius:1.2mm;background:rgba(255,252,243,.72)}
.m12.is-caution{border-color:rgba(142,22,38,.5);background:rgba(142,22,38,.055)}
.m12.is-chance{border-color:rgba(46,125,50,.42);background:rgba(46,125,50,.05)}
.m12-top{display:flex;align-items:baseline;gap:.8mm;font-size:7.2pt;font-weight:900;color:#131a2e}
.m12-gz{font-size:6.2pt;color:#6b4a14;font-weight:800}
.m12-sc{margin-left:auto;font-family:'Noto Serif KR',serif;font-size:9.4pt;color:#8e1626;font-weight:900;line-height:1}
.m12-badge{align-self:flex-start;padding:.1mm 1.4mm;border-radius:999px;font-size:5.6pt;font-weight:900;color:#fff;background:#8a6a2a}
.m12-badge.is-chance{background:#2e7d32}.m12-badge.is-caution{background:#8e1626}.m12-badge.is-balance{background:#5a5f78}
.m12-act{margin:.3mm 0 0;font-size:6.4pt;line-height:1.36;color:#2a3145;font-weight:600}
.m12-det{margin:.3mm 0 0;font-size:6pt;line-height:1.36;color:#46506a;font-weight:600}
.half-grid{display:grid;grid-template-columns:1fr 1fr;gap:1.4mm;margin-top:.8mm}
.half{border:1px solid rgba(170,122,26,.45);border-radius:1.4mm;padding:1.1mm 1.8mm;background:rgba(255,252,243,.74)}
.half-warn{border-color:rgba(142,22,38,.45);background:rgba(142,22,38,.045)}
.half-head{display:flex;align-items:baseline;gap:1.4mm;font-size:7.8pt;font-weight:900;color:#131a2e}
.half-tone{padding:.1mm 1.4mm;border-radius:999px;background:#2e7d32;color:#fff;font-size:5.8pt;font-weight:900}
.half-warn .half-tone{background:#8e1626}.half-mid .half-tone{background:#5a5f78}
.half-sc{margin-left:auto;font-family:'Noto Serif KR',serif;font-size:9.6pt;color:#8e1626;font-weight:900}
.half-p{margin:.6mm 0 0;font-size:6.9pt;line-height:1.45;color:#2a3145;font-weight:600}
.half-cmp{margin:.9mm 0 0;padding-left:1.8mm;border-left:2.4px solid #b8860b;font-size:6.8pt;line-height:1.42;color:#5a4423;font-weight:700}
.hl-row{display:flex;gap:1.4mm;align-items:baseline;margin-top:1mm;font-size:6.8pt}
.hl-row b{flex:none;min-width:21mm;color:#8a6416;font-weight:900;font-size:6.6pt}
.hl-chips{display:flex;flex-wrap:wrap;gap:1mm}
.hl-chip{padding:.3mm 1.7mm;border-radius:999px;font-weight:800;font-size:6.4pt;border:1px solid rgba(170,122,26,.35);background:rgba(170,122,26,.1);color:#5a4423}
.hl-chip i{font-style:normal;font-weight:600;opacity:.8;margin-left:.8mm}
.hl-chip.warn{background:rgba(142,22,38,.1);border-color:rgba(142,22,38,.42);color:#8e1626}
.hl-chip.good{background:rgba(46,125,50,.1);border-color:rgba(46,125,50,.42);color:#1f5f27}
/* ---- 4면 ---- */
.dy-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:1.2mm}
.dy{display:flex;flex-direction:column;gap:.25mm;padding:1mm 1.4mm;border:1px solid rgba(170,122,26,.42);border-radius:1.2mm;background:rgba(255,252,243,.72)}
.dy.is-now{border-color:#b8860b;background:linear-gradient(135deg,rgba(246,200,76,.3),rgba(255,250,235,.82));box-shadow:0 0 0 1px rgba(184,134,11,.45)}
.dy-now{align-self:flex-start;padding:.1mm 1.4mm;border-radius:999px;background:#8e1626;color:#fff;font-size:5.6pt;font-weight:900}
.dy-gz{font-family:'Noto Serif KR','Noto Serif CJK KR',serif;font-size:12pt;font-weight:900;color:#131a2e;line-height:1.15}
.dy-ss{font-size:6.4pt;color:#8a6416;font-weight:800}
.dy-meta{font-size:6.2pt;color:#4a3a22;line-height:1.35}
.dd-note{margin:1.3mm 0 0;font-size:7.1pt;line-height:1.45;color:#4a3a22;font-weight:600}
.dd-note b{color:#8e1626;margin-right:1.2mm}
.dy-start{margin:0 0 .9mm;font-size:6.8pt;color:#5a4423;font-weight:700}
.dd-grid{display:grid;grid-template-columns:1fr 1fr;gap:1.1mm 2.2mm;margin-top:1.2mm}
.dd-b{border:1px solid rgba(170,122,26,.35);border-radius:1.2mm;padding:.9mm 1.5mm;background:rgba(255,252,243,.68)}
.dd-b.is-next{border-color:rgba(142,22,38,.35);background:rgba(142,22,38,.045)}
.dd-k{font-size:6.6pt;font-weight:900;color:#8a6416}
.dd-t{margin:.3mm 0 0;font-size:6.7pt;line-height:1.42;color:#2a3145;font-weight:600}
.lucky-card{margin-top:1.4mm;border:1px solid rgba(170,122,26,.5);border-radius:1.8mm;padding:1.8mm 2.4mm;background:rgba(255,252,243,.78)}
.en-hero{display:flex;align-items:center;gap:2.2mm}
.en-glyph{flex:none;width:12.5mm;height:12.5mm;display:grid;place-items:center;border-radius:2mm;background:radial-gradient(120% 120% at 30% 20%,#3a7ec4,#14345e);border:1px solid #b8860b;color:#fff;font-family:'Noto Serif KR','Noto Serif CJK KR',serif;font-size:21pt;font-weight:900;box-shadow:inset 0 0 0 1px rgba(255,236,180,.3)}
.en-label{font-size:6.4pt;font-weight:900;color:#8a6416;letter-spacing:.08em}
.en-name{font-family:'Noto Serif KR',serif;font-size:12pt;font-weight:900;color:#131a2e;line-height:1.2}
.en-key{font-size:6.8pt;color:#7a5a2a;font-weight:700}
.en-badge{display:inline-block;margin-left:1.4mm;padding:.15mm 1.5mm;border-radius:999px;background:#8e1626;color:#fff;font-size:6.2pt;font-weight:900}
.en-strength{margin-left:auto;max-width:72mm;font-size:6.8pt;line-height:1.4;color:#4a3a22;font-weight:600}
.tri-row{display:flex;gap:1.2mm;margin-top:1.3mm}
.tri{flex:1;padding:.7mm 1mm;text-align:center;border:1px solid rgba(170,122,26,.4);border-radius:1.1mm;background:rgba(255,255,250,.62)}
.tri span{display:block;font-size:5.8pt;color:#8a6416;font-weight:800}
.tri b{font-size:8.6pt;color:#131a2e}
.lucky-grid{display:grid;grid-template-columns:1fr 1fr;gap:.4mm 3mm;margin-top:1.3mm}
.lk-item{display:flex;align-items:baseline;gap:1.4mm;padding:.5mm 0;border-bottom:1px dashed rgba(170,122,26,.35)}
.lk-item span{flex:none;min-width:17mm;font-size:6.4pt;font-weight:800;color:#8a6416}
.lk-item b{font-size:7.4pt;color:#1b2338}
.remedy{margin-top:1.3mm;padding:1.3mm 1.9mm;border:1px solid rgba(142,22,38,.28);border-radius:1.3mm;background:linear-gradient(135deg,rgba(142,22,38,.08),rgba(255,250,235,.72));font-size:7.4pt;line-height:1.45;color:#2a1a1e;font-weight:600}
.remedy b{color:#8e1626;margin-right:1.4mm}
.closing{display:flex;gap:2.4mm;align-items:center;margin-top:2mm;padding:1.8mm 2.4mm;border:1px solid rgba(170,122,26,.55);border-radius:1.8mm;background:linear-gradient(135deg,rgba(255,251,240,.92),rgba(246,232,200,.72))}
.closing-seal{flex:none;width:9.6mm;height:9.6mm;display:grid;place-items:center;border-radius:1.4mm;background:linear-gradient(145deg,#c3262f,#8e1626);border:1.3px solid rgba(255,236,214,.88);color:#fff4e2;font-family:'Noto Serif KR',serif;font-size:12pt;font-weight:900;transform:rotate(-5deg)}
.closing-t{margin:0 0 .4mm;font-family:'Noto Serif KR','Noto Serif CJK KR','Noto Serif JP',serif;font-size:9.6pt;font-weight:900;color:#131a2e}
.closing-p{margin:0;font-size:7.8pt;line-height:1.55;color:#2a3145;font-weight:600}
.rp-footer{position:absolute;left:6.6mm;right:6.6mm;bottom:4.4mm;display:flex;flex-wrap:wrap;align-items:center;gap:.6mm 3mm;padding-top:1.1mm;border-top:1px solid rgba(170,122,26,.45);font-size:6pt;color:#7a6644;line-height:1.4}
.rp-fb{font-weight:900;color:#8e1626;letter-spacing:.05em;font-size:6.6pt}
.rp-play{color:#8a6416;font-weight:800;text-decoration:none;border-bottom:1px solid rgba(170,122,26,.6)}
.rp-fn{flex-basis:100%;font-size:5.6pt;color:#8a7a5a}
@media print{body{background:#fff !important}.rp-deck{display:block;padding:0;gap:0}.report-page{width:182mm;height:268mm;margin:0;box-shadow:none}.report-page:last-child{page-break-after:auto}}
`;

  /* ---------- A4 4장 프리미엄 감정서 HTML 빌더 ---------- */
  function buildReportHtml() {
    if (mainLocked()) return '';
    var d = collectReportData(), r = d.r, lang = d.lang, e = esc;
    var playUrl = e(PLAY_URL), playPhrase = e(PLAY_PHRASE[lang] || PLAY_PHRASE.ko);
    var corner = '<svg class="rp-corner tl" viewBox="0 0 64 64" aria-hidden="true"><path d="M3 61V17C3 9 9 3 17 3h44" fill="none" stroke="#b8860b" stroke-width="2.4"/><path d="M8 61V20C8 13 13 8 20 8h41" fill="none" stroke="#d9a72c" stroke-width="1"/><path d="M14 48c0-13 5-19 13-24 5-3 4-9-1-9s-6 4-2 7" fill="none" stroke="#a9771a" stroke-width="1.5" stroke-linecap="round"/><circle cx="14" cy="14" r="2.6" fill="#b8860b"/></svg>';
    var frame = function (inner) {
      return '<div class="rp-frame">' + corner + corner.replace('tl', 'tr') + corner.replace('tl', 'bl') + corner.replace('tl', 'br') +
        '<div class="rp-paper"><div class="rp-goldline"></div>' + inner + '</div></div>';
    };
    var firstSent = function (s) {
      s = String(s || '').trim();
      if (!s) return '';
      var m = s.match(/^[^.。।!?！？]{1,160}[.。।!?！？]?/);
      return (m ? m[0] : s).trim();
    };
    var top = function (n, label) {
      return '<header class="rp-top"><span class="rp-kicker">' + e(r.docEyebrow) + '</span><span class="rp-label">' + e(label) + '</span><span class="rp-pg">0' + n + ' / 04</span></header><div class="rp-seal" aria-hidden="true">命</div>';
    };

    /* ----- PAGE 1 : 표지 & 원국·기질 ----- */
    var metaHtml = '<div class="meta-grid">' +
      '<div class="meta-cell"><span class="meta-k">' + e(r.rName) + '</span><span class="meta-v">' + e(d.name) + '</span></div>' +
      '<div class="meta-cell"><span class="meta-k">' + e(r.rDate) + '</span><span class="meta-v">' + e(d.date) + '</span></div>' +
      '<div class="meta-cell"><span class="meta-k">' + e(r.rBirth) + '</span><span class="meta-v">' + e(d.meta) + '</span></div>' +
      '<div class="meta-cell"><span class="meta-k">' + e(r.rBasis) + '</span><span class="meta-v">' + e(d.prec.join(' · ')) + '</span></div>' +
      '</div>';
    var pilHtml = d.pillars.map(function (p) {
      return '<div class="pil' + (p.isDay ? ' is-day' : '') + '">' +
        '<div class="pil-head"><b>' + e(p.name) + '</b><span>' + e(p.hanja) + '</span></div>' +
        p.cells.map(function (c) {
          return '<div class="pil-cell el-' + elemCls(c.elem) + '">' +
            '<span class="pil-god">' + e(c.god) + '</span>' +
            '<span class="pil-ch">' + e(c.ch) + '</span>' +
            '<span class="pil-ko">' + e(c.ko) + '</span>' +
            '<span class="pil-chip">' + e(c.chip) + '</span></div>';
        }).join('') +
        '<div class="pil-foot"><span>' + e(p.stageLabel) + ' ' + e(p.stage) + '</span><span class="pil-hid">' + e(p.hiddenLabel) + ' ' + p.hidden.map(function (h) { return '<i>' + e(h) + '</i>'; }).join('') + '</span></div>' +
        '</div>';
    }).join('');
    var elHtml = d.elems.map(function (x) {
      return '<div class="el-row el-' + elemCls(x.elem) + '"><div class="el-top"><b class="el-name">' + e(x.name) + '</b><span class="el-key">' + e(x.key) + '</span><span class="el-num">' + e(x.num) + '</span></div>' +
        '<div class="el-track"><i style="width:' + Math.max(0, Math.min(100, x.pct)) + '%"></i></div></div>';
    }).join('');
    var scHtml = d.scroll.map(function (ln) {
      return '<li class="sc-line"><span class="sc-num">' + e(ln.num) + '</span><p class="sc-body"><b>' + e(ln.tag) + '</b>' + e(ln.text) + '</p></li>';
    }).join('');
    var page1 = frame(top(1, r.p1Label) +
      '<div class="cover"><div class="cover-seal" aria-hidden="true">' + e(r.sealBig) + '</div>' +
        '<div><p class="cover-eyebrow">' + e(r.docSub) + '</p><h1 class="cover-title">' + e(r.docTitle) + '</h1><p class="cover-name">' + e(d.name) + '</p></div></div>' +
      metaHtml +
      '<h2 class="rp-h2"><i></i>' + e(r.p1Chart) + (d.chartSub ? '<small>' + e(d.chartSub) + '</small>' : '') + '</h2>' +
      '<div class="pil-grid">' + pilHtml + '</div>' +
      '<h2 class="rp-h2"><i></i>' + e(r.p1Elems) + '</h2>' +
      '<div class="el-grid">' + elHtml + '</div>' +
      '<h2 class="rp-h2"><i></i>' + e(r.p1Scroll) + '</h2>' +
      '<ol class="sc-list">' + scHtml + '</ol>');

    /* ----- PAGE 2 : 11대 인생 총운 & 매운맛 ----- */
    var fcHtml = d.fortunes.map(function (f) {
      return '<div class="fc"><div class="fc-top"><span class="fc-ico">' + e(f.ico) + '</span><span class="fc-name">' + e(f.name) + '</span><span class="fc-score"><b>' + f.score + '</b><small>/100</small></span></div>' +
        '<div class="fc-bar"><i style="width:' + Math.max(0, Math.min(100, f.score)) + '%"></i></div>' +
        '<p class="fc-ins">' + e(f.insight) + '</p></div>';
    }).join('');
    var roastHtml = d.roast.persona.map(function (x) {
      return '<div class="roast-item"><span class="roast-num">' + e(x.num) + '</span><div><b class="roast-t">' + e(x.title) + '</b><span class="roast-b">' + e(x.boom) + '</span></div></div>';
    }).join('');
    var rt5Html = (d.roast.top5 || []).map(function (x) {
      return '<div class="rt5"><span class="rt5-n">' + e(x.rank) + '</span><div><b class="rt5-t">' + e(x.tag) + '</b><span class="rt5-x">' + e(x.text) + '</span></div></div>';
    }).join('');
    var page2 = frame(top(2, r.p2Label) +
      '<h2 class="rp-h2"><i></i>' + e(r.p2Fortunes) + '</h2>' +
      '<div class="fc-grid">' + fcHtml + '</div>' +
      '<h2 class="rp-h2"><i></i>' + e(r.p2Roast) + '</h2>' +
      '<div class="roast-box">' +
        (d.roast.summary ? '<p class="roast-sum">' + e(d.roast.summary) + '</p>' : '') +
        roastHtml +
        (rt5Html ? '<div class="rt5-list">' + rt5Html + '</div>' : '') +
        (d.roast.sentence ? '<div class="roast-one"><b>' + e(d.roast.oneLabel || '🔥') + '</b><span>' + e(d.roast.sentence) + '</span></div>' : '') +
      '</div>');

    /* ----- PAGE 3 : 2027 정미년 & 12개월 흐름 ----- */
    var y = d.y2027 || { four: [], chips: [], warn: [], good: [] };
    var fourHtml = (y.four || []).map(function (x) {
      return '<div class="four-item"><div class="fi-k">' + e(x.k) + '</div><div class="fi-v">' + e(x.v) + '</div></div>';
    }).join('');
    var yChips = (y.chips || []).map(function (t) { return '<span class="y27-chip">' + e(t) + '</span>'; }).join('');
    var mHtml = d.months.map(function (m) {
      var det = firstSent(m.detail);
      return '<div class="m12 is-' + e(m.tone) + '">' +
        '<div class="m12-top"><b>' + e(m.monthLbl) + '</b><span class="m12-gz">' + e(m.gz) + (m.ss ? ' · ' + e(m.ss) : '') + '</span><span class="m12-sc">' + m.score + '</span></div>' +
        '<span class="m12-badge is-' + e(m.tone) + '">' + e(m.badge) + '</span>' +
        (det ? '<p class="m12-det">' + e(det) + '</p>' : '') +
        '<p class="m12-act">' + e(m.act) + '</p></div>';
    }).join('');
    var halvesHtml = (y.halves && y.halves.length) ? '<div class="half-grid">' + y.halves.map(function (h) {
      var cls = /warn/.test(h.cls) ? ' half-warn' : (/mid/.test(h.cls) ? ' half-mid' : '');
      return '<div class="half' + cls + '"><div class="half-head"><b>' + e(h.head) + '</b><span class="half-tone">' + e(h.tone) + '</span><span class="half-sc">' + e(h.score) + e(h.unit) + '</span></div><p class="half-p">' + e(h.text) + '</p></div>';
    }).join('') + '</div>' + (y.halfCompare ? '<p class="half-cmp">' + e(y.halfCompare) + '</p>' : '') : '';
    var hlChips = function (arr, cls) {
      return (arr || []).map(function (ch) {
        return '<span class="hl-chip ' + cls + '">' + e(ch.main) + (ch.sub ? '<i>' + e(ch.sub) + '</i>' : '') + '</span>';
      }).join('');
    };
    var page3 = frame(top(3, r.p3Label) +
      '<h2 class="rp-h2"><i></i>' + e(r.p3Year) + '</h2>' +
      '<div class="y27-card">' +
        '<div class="y27-head"><div class="y27-gz">' + e(y.gz || '') + (y.gzSub ? '<small>' + e(y.gzSub) + '</small>' : '') + '</div>' +
          '<div class="y27-score">' + e(y.score || '') + '<small>' + e(y.unit || '') + '</small></div>' +
          '<div class="y27-chips">' + yChips + '</div></div>' +
        '<div class="four-grid">' + fourHtml + '</div>' +
        (y.advice ? '<div class="advice-strip"><b>' + e(y.adviceLabel || '') + '</b>' + e(y.advice) + '</div>' : '') +
        (y.clash ? '<p class="clash-note">' + e(y.clash) + '</p>' : '') +
      '</div>' +
      halvesHtml +
      '<h2 class="rp-h2"><i></i>' + e(r.p3Months) + '</h2>' +
      '<div class="m12-grid">' + mHtml + '</div>' +
      ((y.warn && y.warn.length) || (y.good && y.good.length) ?
        '<div class="hl-row"><b>⚠ ' + e(r.p3Warn) + '</b><div class="hl-chips">' + hlChips(y.warn, 'warn') + '</div></div>' +
        '<div class="hl-row"><b>✦ ' + e(r.p3Good) + '</b><div class="hl-chips">' + hlChips(y.good, 'good') + '</div></div>' : ''));

    /* ----- PAGE 4 : 10년 대운 & 개운·마무리 ----- */
    var dyHtml = d.daeun.map(function (x) {
      return '<div class="dy' + (x.now ? ' is-now' : '') + '">' + (x.now ? '<span class="dy-now">' + e(r.p4Now) + '</span>' : '') +
        '<span class="dy-gz">' + e(x.gz) + '</span><span class="dy-ss">' + e(x.ss) + '</span>' +
        '<span class="dy-meta">' + e(x.ko) + '</span><span class="dy-meta">' + e(x.age) + '</span><span class="dy-meta">' + e(x.year) + '</span></div>';
    }).join('');
    var en = d.energy || { tri: [], lucky: [] };
    var triHtml = (en.tri || []).map(function (t) { return '<div class="tri"><span>' + e(t.label) + '</span><b>' + e(t.val) + '</b></div>'; }).join('');
    var luckHtml = (en.lucky || []).map(function (x) { return '<div class="lk-item"><span>' + e(x.k) + '</span><b>' + e(x.v) + '</b></div>'; }).join('');
    var dd = d.daeunDeep || {};
    var ddBlocks = (dd.blocks && dd.blocks.length) ? '<div class="dd-grid">' + dd.blocks.map(function (b) {
      return '<div class="dd-b' + (b.next ? ' is-next' : '') + '"><div class="dd-k">' + e(b.k) + '</div><p class="dd-t">' + e(b.text) + '</p></div>';
    }).join('') + '</div>' : '';
    var page4 = frame(top(4, r.p4Label) +
      '<h2 class="rp-h2"><i></i>' + e(r.p4Daewun) + (d.daeunMeta.dir ? '<small>' + e(d.daeunMeta.dir) + '</small>' : '') + '</h2>' +
      (d.daeunMeta.start ? '<p class="dy-start">' + e(d.daeunMeta.start) + '</p>' : '') +
      '<div class="dy-grid">' + dyHtml + '</div>' +
      (dd.favor || (dd.pills && dd.pills.length) ? '<p class="dd-note">' + (dd.pills && dd.pills.length ? '<b>' + e(dd.pills.join(' · ')) + '</b>' : '') + e(dd.favor || '') + '</p>' : '') +
      ddBlocks +
      '<h2 class="rp-h2"><i></i>' + e(r.p4Lucky) + '</h2>' +
      '<div class="lucky-card">' +
        '<div class="en-hero"><div class="en-glyph">' + e(en.glyph || '') + '</div>' +
          '<div><span class="en-label">' + e(en.label || '') + '</span> <span class="en-badge">' + e(en.badge || '') + '</span>' +
            '<div class="en-name">' + e(en.name || '') + '</div><div class="en-key">' + e(en.key || '') + '</div></div>' +
          (en.strength ? '<div class="en-strength">' + e(en.strength) + '</div>' : '') + '</div>' +
        '<div class="tri-row">' + triHtml + '</div>' +
        '<div class="lucky-grid">' + luckHtml + '</div>' +
        (en.remedy ? '<div class="remedy"><b>' + e(en.remedyLabel || '') + '</b>' + e(en.remedy) + '</div>' : '') +
      '</div>' +
      '<div class="closing"><div class="closing-seal" aria-hidden="true">命</div><div><h3 class="closing-t">' + e(r.p4ClosingTitle) + '</h3><p class="closing-p">' + e(r.p4Closing) + '</p></div></div>' +
      '<footer class="rp-footer"><span class="rp-fb">' + e(r.footerBrand) + '</span>' +
        '<a class="rp-play" href="' + playUrl + '" target="_blank" rel="noopener">▶ ' + playPhrase + '</a>' +
        '<span class="rp-fn">' + e(r.footerNote) + '</span></footer>');

    return '<!DOCTYPE html>\n<html lang="' + e(lang) + '">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + e(r.docTitle) + ' — ' + e(d.name) + '</title>\n<style>' + REPORT_CSS + '</style>\n</head>\n<body>\n<div class="rp-deck">\n' +
      '<section class="report-page" data-page="1">' + page1 + '</section>\n' +
      '<section class="report-page" data-page="2">' + page2 + '</section>\n' +
      '<section class="report-page" data-page="3">' + page3 + '</section>\n' +
      '<section class="report-page" data-page="4">' + page4 + '</section>\n' +
      '</div>\n</body>\n</html>';
  }

  function reportFileName() {
    var dt = new Date(), lang = normLang(st.lang || langNow());
    return 'unmyeong-report-' + dt.getFullYear() + '-' + pad2r(dt.getMonth() + 1) + '-' + pad2r(dt.getDate()) + '-' + lang + '.html';
  }
  function downloadReportHtml() {
    if (mainLocked()) { openModal('cta'); return false; }
    var html = buildReportHtml();
    if (!html) return false;
    try {
      var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = reportFileName(); a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { if (a.parentNode) a.parentNode.removeChild(a); } catch (e) {} try { URL.revokeObjectURL(url); } catch (e) {} }, 4000);
      toast(rptT().dlToast);
      closeDlSheet();
      return true;
    } catch (e) { return false; }
  }
  function printReport() {
    if (mainLocked()) { openModal('cta'); return false; }
    var html = buildReportHtml();
    if (!html) return false;
    var old = document.getElementById('proPrintFrame');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var fr = document.createElement('iframe');
    fr.id = 'proPrintFrame'; fr.setAttribute('aria-hidden', 'true');
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
    document.body.appendChild(fr);
    try {
      var doc = fr.contentWindow.document;
      doc.open(); doc.write(html); doc.close();
      closeDlSheet();
      setTimeout(function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) {} }, 450);
      return true;
    } catch (e) { return false; }
  }
  function shareMessage() {
    var lang = normLang(st.lang || langNow());
    var chart = (appState() && appState().chart) || st.chart;
    var msg = '';
    try { if (chart && window.UnmyeongApp && window.UnmyeongApp.buildShareText) msg = window.UnmyeongApp.buildShareText(chart); } catch (e) {}
    if (!msg || msg.indexOf(PLAY_URL) < 0) {
      var rr = RPT[lang] || RPT.ko;
      msg = (msg ? msg + '\n\n' : rr.shareTitle + '\n') + (PLAY_PHRASE[lang] || PLAY_PHRASE.ko) + '\n' + PLAY_URL;
    }
    return msg;
  }
  function legacyCopyR(text) {
    try {
      var ta = document.createElement('textarea'); ta.value = text;
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    } catch (e) {}
  }
  function shareFriend() {
    var lang = normLang(st.lang || langNow());
    var rr = RPT[lang] || RPT.ko;
    var msg = shareMessage();
    if (navigator.share) {
      try {
        var p = navigator.share({ title: rr.shareTitle, text: msg, url: PLAY_URL });
        if (p && p.then) p.then(function () { closeDlSheet(); }, function () {});
        return;
      } catch (e) {}
    }
    var ok = function () { toast(rr.shareToast); closeDlSheet(); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(msg).then(ok, function () { legacyCopyR(msg); ok(); });
    } else { legacyCopyR(msg); ok(); }
  }

  /* ============================================================
     v20.5 — 옛 나무(고재 목판) + 한지 인셋 프리미엄 풀이 카드 테마
     · 해금된 상세 풀이 카드에만 입힌다 (잠금 상태의 깔끔 블라인드는 그대로 유지)
     · 순수 CSS/SVG — 외부 이미지 0 · 금박 이중 헤어라인 · 모서리 전통 문양 · 붉은 전각 낙관(命)
     ============================================================ */
  var WOOD_SELECTORS = [
    '#myeongriCard', '#traitCard', '#g60Card', '#sinsalCard', '#elemDeepCard', '#energyCard',
    '#tenGodCard', '#careerLeakCard', '.advice-grid > .read-card',
    '#fortunesWrap', '#roastBlock', '#v18DeckCard', '#v18PosterCard',
    '#y27ReportCard', '#dayunDeepCard', '#dayunCard', '#daeunGraphCard', '#year2027Card', '#todayCard',
    '#todayV15Card', '#luckyCalCard'
  ];
  var WOOD_SELECTOR = WOOD_SELECTORS.join(', ');
  var WOOD_SEAL_HTML = '<span class="wood-seal" aria-hidden="true"><span>命</span></span>';

  function stripWood(el) {
    if (!el) return;
    el.classList.remove('pro-wood');
    el.removeAttribute('data-pro-wood');
    var s = el.querySelector(':scope > .wood-seal');
    if (s && s.parentNode) s.parentNode.removeChild(s);
  }
  function dressWood(el) {
    if (!el || el.classList.contains('pro-wood')) return;
    if (el.classList.contains('pro-blind') || el.classList.contains('pro-zone') || el.closest('.pro-blind') || el.closest('.pro-zone')) return;
    el.classList.add('pro-wood');
    el.setAttribute('data-pro-wood', '1');
    if (!el.querySelector(':scope > .wood-seal')) el.insertAdjacentHTML('beforeend', WOOD_SEAL_HTML);
  }
  function applyWood(mainOn, compatOn) {
    var root = document.getElementById('viewResult');
    if (!root) return;
    $$(WOOD_SELECTOR, root).forEach(function (el) {
      if (mainOn) dressWood(el); else stripWood(el);
    });
    var cc = document.getElementById('compatResultCard');
    if (cc) { if (compatOn) dressWood(cc); else stripWood(cc); }
    fillInviteCards();
  }
  function refreshWood() {
    var view = document.getElementById('viewResult');
    var viewOpen = !!(st.chart && view && !view.hidden);
    applyWood(viewOpen && !mainLocked(), viewOpen && !compatLocked());
    if (window.UnmyeongV205 && window.UnmyeongV205.rearm) window.UnmyeongV205.rearm();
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
      updateDownloadBar(viewOpen);
      if (forced && viewOpen) {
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
      }
      /* v20.5 — 해금된 상세 풀이 카드에 옛 나무·한지 테마 입히기 + 친구 초대 카드 채우기 */
      applyWood(viewOpen && !mlock, viewOpen && !clock);
      /* 해금·재잠금·언어 전환으로 DOM·블라인드가 바뀌면 스크롤 등장 연출 재장전 */
      if (window.UnmyeongV205 && window.UnmyeongV205.rearm) window.UnmyeongV205.rearm();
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

  /* v20.5 — 친구 초대 코드 복사 · 초대 메시지 공유 */
  function onInviteClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var btn = t.closest('[data-inv-act]'); if (!btn) return;
    e.preventDefault(); e.stopPropagation();
    var act = btn.getAttribute('data-inv-act');
    if (act === 'copy') copyInviteCode();
    else if (act === 'share') shareInvite();
  }

  function onDocKey(e) {
    if (e.key === 'Escape') {
      if (dlSheetOpen()) { e.preventDefault(); closeDlSheet(); return; }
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
    var view = document.getElementById('viewResult');
    if (view && !view.hidden) updateDownloadBar(true);
    if (dlSheetOpen()) fillDlSheet();
    fillInviteCards();
  }
  function onLeave() {
    closeModal();
    closeDlSheet();
    updateCtaBar(false);
    updateDownloadBar(false);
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
    document.addEventListener('click', onInviteClick, false);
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
    /* v20.4 — 소장 다운로드 · A4 4장 감정서 · 친구 공유 */
    reportHtml: buildReportHtml,
    downloadReport: downloadReportHtml,
    printReport: printReport,
    openDownloadSheet: openDlSheet,
    closeDownloadSheet: closeDlSheet,
    shareMessage: shareMessage,
    shareFriend: shareFriend,
    reportData: collectReportData,
    PLAY_URL: PLAY_URL,
    /* v20.5 — 친구 초대 코드 · 초대 메시지 · 62초 홍보 영상 자리 · 옛 나무 테마 */
    LS_INVITE: LS_INVITE,
    PROMO_VIDEO_URL: (window.UNMYEONG_CONFIG && window.UNMYEONG_CONFIG.PROMO_VIDEO_URL) || (window.UnmyeongApp && window.UnmyeongApp.PROMO_VIDEO_URL) || { ko: '', en: '', ja: '', hi: '' },
    inviteCode: inviteCode,
    inviteMessage: inviteMessage,
    inviteShare: shareInvite,
    copyInviteCode: copyInviteCode,
    promoVideoUrl: promoVideoUrl,
    refreshWood: refreshWood,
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
        buyKey: st.buyKey,
        /* v20.5 */
        wood: $$('.pro-wood').length,
        woodSeals: $$('.wood-seal').length,
        inviteCode: inviteCode(),
        promoVideoUrl: promoVideoUrl(st.lang),
        inviteTab: !!document.querySelector('#inviteCard .inv-code'),
        inviteSheet: !!document.querySelector('#proDlInvite .inv-code')
      };
    }
  };
})();
