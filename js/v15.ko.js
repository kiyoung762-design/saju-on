/* 운명 v15 — 한국어(KO) 콘텐츠: 만세력 정밀도 · 오늘의 일진·길일 달력 · 사주함·궁합 카드 · 대운 인생 그래프 */
window.UNMYEONG_V15 = window.UNMYEONG_V15 || {};
window.UNMYEONG_V15.ko = {
  ui: {
    tabToday: '오늘',
    cityNames: { seoul: '서울', gwangju: '광주', busan: '부산', daegu: '대구', daejeon: '대전', jeju: '제주', tokyo: '도쿄', london: '런던', newyork: '뉴욕', delhi: '델리' },
    /* ---- 만세력 정밀도 ---- */
    precTitle: '만세력 정밀도', precSub: '精密度', precOpen: '변경', precDone: '접기',
    precTst: '진태양시 보정', precTstOn: 'ON', precTstOff: 'OFF',
    precTstHint: '출생지 경도 기준 오프라인 보정 · 서머타임 미적용',
    precCityLbl: '출생 도시', precCityAria: '출생 도시 선택',
    precJasiLbl: '자시(23:00~01:00) 기준', precJasiAria: '자시 기준 선택',
    jasiUnified: '일체설', jasiUnifiedSub: '야자시 = 다음 날',
    jasiSplit: '정자시', jasiSplitSub: '00:00에 날짜 전환',
    precApplied: '적용', precAppliedFmt: '{date} {time} → {effDate} {effTime} · {shift}',
    precShiftFmt: '{city} {sign}{min}분', precNoShift: '보정 없음',
    precNoTime: '시간 모름 — 시간 보정과 시주를 제외합니다',
    precBadgeSolar: '양력', precBadgeLunar: '음력', precBadgeLeap: '윤달',
    precBadgeTstOn: '진태양시 {sign}{min}분 · {city}', precBadgeTstOff: '표준시 · {city}',
    precBadgeUnified: '자시 일체설', precBadgeSplit: '정자시',
    precBadgeNoTime: '시간 모름 · 보정 제외',
    precBadgeFmt: '일주 {day} · 시주 {hour}',
    precApplyToast: '만세력 기준을 바꿔 다시 계산했습니다',
    precNote: '음력·윤달은 lunar-javascript로 정확히 변환하고, 진태양시는 출생지 경도로 오프라인 계산합니다. 설정은 이 기기에만 저장됩니다.',
    errLeap: '선택한 해·월에는 윤달이 없습니다',
    lunarLeapNone: '이 해는 윤달이 없어 평달로 계산합니다',
    lunarLeapOther: '이 해의 윤달은 {m}월입니다 — 윤달은 그 달에서만 고를 수 있습니다',
    lunarLeapOk: '{y}년 {m}월은 윤달이 있는 달입니다',
    lunarMonthDays: '이 달은 {n}일까지 있습니다',
    lunarNoLeapShort: '윤달 없음',
    solarDayRange: '양력', lunarDayRange: '음력',
    /* ---- 오늘의 일진 · 길일 달력 ---- */
    todayTitle: '오늘의 일진', todaySub: '今日運氣',
    todayDateFmt: '{y}년 {m}월 {d}일 {w}요일',
    weekdays: ['일', '월', '화', '수', '목', '금', '토'],
    todayIljinLbl: '오늘 일진', todayMyDayLbl: '나의 일간',
    todayTenGodLbl: '오늘의 십성', todayStemLbl: '천간', todayBranchLbl: '지지',
    todayScoreLbl: '오늘 지수', todayLineLbl: '오늘의 한 줄',
    todayLuckTitle: '행운의 열쇠', todayLuckSub: '開運',
    todayLuckColor: '행운의 색', todayLuckColor2: '보조 색', todayLuckNumber: '행운의 숫자', todayLuckDir: '길한 방위', todayLuckHour: '추천 시간대',
    todayHex: 'HEX',
    todayRelTitle: '일간·일진 합충 관계',
    todayRelNone: '오늘 일진과 내 일간·일지에 특별한 합충이 없습니다. 잔잔히 흐르는 날입니다.',
    todayRelPillarFmt: '{pillar} {gz}',
    relStemHe: '천간 합 — 부드럽게 풀린다', relStemClash: '천간 충 — 부딪히기 쉬운 날', relStemSame: '천간 같음 — 내 결이 또렷해진다',
    relHe: '육합 — 사람과 잘 맞는다', relClash: '충 — 변동·마찰 주의', relHyeong: '형 — 예민해지기 쉽다', relPa: '파 — 일이 틀어지기 쉬움', relHae: '해 — 말이 오해되기 쉬움', relBanhap: '반합 — 한 방향으로 모인다', relSame: '같은 지지 — 기운이 겹친다',
    relNoble: '천을귀인일 — 도움이 들어오는 날', relDohwa: '도화 — 매력·인연이 살아나는 날', relYeokma: '역마 — 움직이면 트이는 날',
    todayHours: { 목: '05:00–09:00', 화: '09:00–13:00', 토: '07:00–11:00', 금: '15:00–19:00', 수: '21:00–01:00' },
    todayLines: {
      비겁: {
        good: '뜻밖의 동료·정보가 들어오는 날. 다만 돈 거래와 공동 작업은 서류부터 챙겨라.',
        mid: '혼자 밀어붙이기보다 한 박자 쉬어 가면 편한 날. 남과의 비교는 덜어내라.',
        low: '자존심 싸움과 충동 지출이 나기 쉽다. 지갑을 닫고 반응을 한 박자 늦춰라.'
      },
      식상: {
        good: '표현·기획·창작이 술술 풀린다. 아이디어를 하나라도 밖으로 꺼내라.',
        mid: '말로 재미를 보기 좋은 날. 다만 지나친 직설은 삼가라.',
        low: '말이 앞서 오해를 살 수 있다. 보내기 전에 한 번 더 읽어라.'
      },
      재성: {
        good: '현금 흐름과 기회가 열린다. 좋은 것 하나만 골라 집중하라.',
        mid: '작은 수익과 거래에 무난한 날. 욕심을 한 칸 낮추면 안정적이다.',
        low: '지출과 과욕이 커지기 쉽다. 큰 결제와 베팅은 미뤄라.'
      },
      관성: {
        good: '책임과 공식 자리에서 인정받는다. 규칙과 예의가 그대로 무기다.',
        mid: '해야 할 일을 차분히 해내면 좋은 날. 압박에 쫓기지 말라.',
        low: '압박과 잔소리가 크게 느껴진다. 반박보다 결과와 기록으로 말하라.'
      },
      인성: {
        good: '배움·문서·휴식이 잘 맞는다. 귀인의 조언이 값진 날이다.',
        mid: '생각을 정리하고 공부하기 좋은 날. 결정은 서두르지 말라.',
        low: '생각이 많아지고 몸이 무겁다. 걱정을 적어 두고 하나만 남겨라.'
      }
    },
    calTitle: '이달의 길일 달력', calSub: '吉日曆',
    calMonthFmt: '{y}년 {m}월', calPrev: '이전 달', calNext: '다음 달',
    calPurposeLbl: '무엇을 하려는 날인가요?',
    purposes: { all: '전체', move: '이사', contract: '계약', open: '개업', love: '고백·소개팅', travel: '여행', shop: '큰 쇼핑' },
    ratings: { good: '좋은 날', neutral: '무난', caution: '조심' },
    ratingLong: { good: '⭐ 좋은 날', neutral: '● 무난', caution: '⚠ 조심할 날' },
    calLegendGood: '⭐ 좋은 날', calLegendNeutral: '● 무난', calLegendCaution: '⚠ 조심할 날',
    calReasonNoble: '천을귀인', calReasonHe: '육합', calReasonBanhap: '반합', calReasonSame: '같은 기운',
    calReasonClash: '충', calReasonHyeong: '형', calReasonPa: '파', calReasonHae: '해',
    calReasonYong: '용신 기운', calReasonGisin: '기신 기운', calReasonDohwa: '도화', calReasonYeokma: '역마',
    calReasonGodFmt: '십성 {ss}', calReasonOfficerFmt: '{name}',
    calOfficers: ['건(建)', '제(除)', '만(滿)', '평(平)', '정(定)', '집(執)', '파(破)', '위(危)', '성(成)', '수(收)', '개(開)', '폐(閉)'],
    calDetailHint: '날짜를 누르면 그날의 이유를 보여 드립니다.',
    calDetailFmt: '{m}월 {d}일 ({w}) · {gz} ({gan}·{zhi})',
    calDetailOfficerFmt: '건제12신 · {name}',
    calTips: {
      all: { good: '전반적으로 기운이 좋은 날 — 중요한 약속을 잡기 좋다.', neutral: '무난한 날 — 평소 루틴대로 흐르면 된다.', caution: '기운이 가라앉기 쉬운 날 — 큰 결정은 미루고 몸을 살펴라.' },
      move: { good: '이사·집 정리에 기운이 좋다. 오전에 움직이면 더 수월하다.', neutral: '무난하게 진행되는 날. 서두르지 말고 짐 목록을 점검하라.', caution: '충·형이 겹치기 쉬운 날. 계약 변경이나 무리한 이동은 미뤄라.' },
      contract: { good: '문서·계약에 기운이 좋다. 조건을 한 번 더 확인하면 탄탄하다.', neutral: '서두르지만 않으면 무난하다. 서명 전 조항을 다시 읽어라.', caution: '충·파의 기운이 있어 약점이 드러나기 쉽다. 서명은 하루 미뤄라.' },
      open: { good: '문을 여는 데 기운이 좋다. 개업·첫 영업·런칭에 잘 맞는다.', neutral: '무난한 출발. 큰 행사보다 작은 시작으로 정하라.', caution: '파·폐의 기운이 강하다. 개업식이나 큰 발표는 다른 날로 미뤄라.' },
      love: { good: '도화와 식상이 살아 고백·소개팅에 기운이 좋다. 마음을 솔직하게.', neutral: '무난한 날. 연락은 가볍게, 기대는 낮추면 편하다.', caution: '충·형이 겹쳐 말이 날카로워지기 쉽다. 고백은 한 박자 미뤄라.' },
      travel: { good: '역마가 살아 떠나기 좋은 날. 일정에 여유를 두면 더 좋다.', neutral: '무난한 이동. 준비물만 챙기면 별탈 없다.', caution: '충의 기운이 있어 일정이 틀어지기 쉽다. 예약 변경·무리한 이동은 피하라.' },
      shop: { good: '재성이 살아 큰 쇼핑에 기운이 좋다. 미리 목록을 정해 두면 더 이득.', neutral: '무난한 지출. 필요한 것만 사면 후회가 적다.', caution: '겁재·충이 겹쳐 충동 지출이 나기 쉽다. 큰 결제는 미뤄라.' }
    },
    calNote: '건제12신·천을귀인·합충·십성을 내 사주와 견줘 매일 다시 계산합니다. 참고용으로만 써 주세요.',
    /* ---- 사주함 · 궁합 카드 ---- */
    vaultTitle: '우리 가족·모임 사주함', vaultSub: '四柱保管',
    vaultCountFmt: '{n} / {max}명',
    vaultAdd: '＋ 새 사람 추가', vaultEdit: '수정', vaultSave: '저장', vaultCancel: '취소', vaultDel: '삭제', vaultLoad: '불러오기',
    vaultNameLbl: '이름', vaultNamePh: '이름 또는 별명', vaultRelLbl: '관계',
    vaultRels: { me: '나', lover: '연인', spouse: '배우자', family: '가족', friend: '친구', colleague: '동료' },
    vaultEmpty: '아직 아무도 없습니다. 가족·연인·친구의 생년월일시를 넣어 두면 1초 만에 불러오고, 둘을 골라 궁합 카드까지 만들 수 있습니다.',
    vaultFull: '사주함이 가득 찼습니다 (최대 20명). 하나를 지우고 추가해 주세요.',
    vaultSavedToast: '사주함에 저장했습니다', vaultUpdatedToast: '수정했습니다', vaultDeletedToast: '사주함에서 삭제했습니다', vaultLoadedToast: '사주를 불러왔습니다', vaultErr: '날짜와 시간을 확인해 주세요',
    vaultPickHint: '두 사람을 골라 2인 궁합 진단 카드를 만드세요',
    vaultPickNeed: '두 사람을 골라 주세요', vaultPickTooMany: '두 사람만 고를 수 있습니다',
    vaultPickBtn: '궁합 선택', vaultPickOn: '선택됨 ✓',
    vaultCompatGo: '인연♡ 궁합 화면에서 보기',
    vaultShareTitle: '2인 궁합 진단 카드', vaultShareSub: '1080×1350',
    vaultPreviewAlt: '두 사람 궁합 진단 카드 미리보기',
    vaultCardSave: '⬇ 궁합 카드 PNG 저장', vaultCardToast: '궁합 카드를 저장했습니다',
    vaultCardHead: '2인 궁합 진단', vaultCardScoreLbl: '궁합 지수', vaultCardChemLbl: '오행 케미',
    vaultCardModeLbl: '관계 모드',
    vaultChemGen: '상생 — 한쪽이 다른 쪽을 살린다', vaultChemCtrl: '상극 — 서로 누르는 힘, 주도권 조율이 열쇠', vaultChemSame: '같은 결 — 편하지만 함께 과열되면 불붙는다',
    vaultCardAxes: { emotion: '감정', communication: '대화', trust: '신뢰', reality: '현실', endurance: '지속' },
    vaultEditTitle: '사람 수정', vaultNewTitle: '새 사람 추가',
    vaultDayPillarFmt: '일주 {gz}',
    /* ---- 대운 인생 그래프 · 삼재·아홉수 ---- */
    dgTitle: '대운 10년 인생 그래프', dgSub: '大運曲線',
    dgStartFmt: '대운수 {n} · {date} 시작 · {dir}',
    dgAgeFmt: '{n}세', dgNowFmt: '지금 {age}세',
    dgTapHint: '점을 누르면 그 10년의 흐름을 풀어 드립니다',
    dgScoreLbl: '흐름 지수',
    dgFavGood: '좋은 흐름', dgFavMid: '무난한 흐름', dgFavBad: '다듬는 흐름',
    dgDetailFmt: '{gz} 대운 · {a1}–{a2}세', dgYearsFmt: '{y1}–{y2}년',
    dgWealth: '재물', dgLove: '애정', dgHealth: '건강', dgKeyword: '한 줄 요약',
    dgGroups: {
      비겁: {
        kw: '동료·경쟁과 함께 판을 키우는 10년',
        wealth: '공동 투자·보증에서 돈이 새기 쉬운 구간이다. 내 이름을 걸고 주도하되, 함께 벌면 몫은 문서로 못 박아라.',
        love: '주도권 다툼이 관계를 식힌다. 고집을 반 칸 내려놓고 표현을 늘려라.',
        health: '경쟁심과 무리한 운동으로 관절·근육이 상하기 쉽다. 페이스를 나눠라.'
      },
      식상: {
        kw: '재능을 밖으로 꺼내 이름을 얻는 10년',
        wealth: '기술·콘텐츠·말이 돈이 된다. 벌 줄 아는 만큼 지출도 커지니 한 우물을 파라.',
        love: '표현과 이벤트가 통한다. 다만 지적질과 잔소리는 역효과다.',
        health: '머리와 신경이 바쁘다. 말이 많아지니 잠과 목을 챙겨라.'
      },
      재성: {
        kw: '현금 흐름이 열리고 기회가 쏟아지는 10년',
        wealth: '수익을 만들기 좋은 구간이다. 욕심이 앞서면 지출도 같이 커지니 베팅은 나눠라.',
        love: '현실 조건과 매력이 함께 움직인다. 돈 이야기로 감정 상하지 않게 조심하라.',
        health: '일과 셈이 많아 과로·소화기 문제가 오기 쉽다. 끼니를 거르지 말라.'
      },
      관성: {
        kw: '책임과 자리가 주어지고 시험대에 오르는 10년',
        wealth: '규칙·직책·자격이 돈을 부른다. 계약서·서류·세금을 꼼꼼히 챙겨라.',
        love: '책임감이 매력이 되지만 융통성이 떨어지면 답답해진다. 함께 쉬는 날을 정해라.',
        health: '압박과 긴장이 쌓여 혈압·수면·목이 먼저 신호를 보낸다. 정기 검진을 챙겨라.'
      },
      인성: {
        kw: '배우고 정리하고 사람을 키우는 10년',
        wealth: '문서·자격·부동산·연구가 재물로 이어진다. 다만 생각만 크면 기회를 놓친다.',
        love: '보호심이 커지지만 표현이 줄어 오해가 생기기 쉽다. 말로 확인하라.',
        health: '몸은 편하나 생각이 많아 잠이 얕다. 걱정을 적어 내려놓아라.'
      }
    },
    dgTone: {
      good: '용신·희신이 들어와 숨통이 트이는 흐름 — 밀어붙이기보다 확장에 힘을 실어라.',
      mid: '무리하지 않으면 무난한 흐름 — 한 가지씩 다듬으며 기회를 골라라.',
      bad: '기신이 겹치고 흐름이 무거운 구간 — 새로 벌이기보다 지키고 다듬는 데 집중하라.'
    },
    tlTitle: '삼재 · 아홉수 · 귀인 해 타임라인',
    tlLegendNow: '현재 나이', tlLegendSamsae: '삼재', tlLegendAhun: '아홉수', tlLegendNoble: '귀인 해',
    tlSamsaeName: '삼재', tlAhunName: '아홉수', tlNobleName: '귀인 해',
    tlSamsaeDesc: '3년에 걸쳐 흐름이 흔들리는 구간. 크게 벌이기보다 몸·지갑·관계를 지키며 내실을 다지는 해로 삼으면 됩니다.',
    tlSamsaeStages: { deul: '들삼재', nul: '눌삼재', nal: '날삼재' },
    tlSamsaeTips: { deul: '변화가 들어오는 첫 해 — 자리와 계획을 새로 다듬는다', nul: '가운데 해 — 감정 관리와 건강이 먼저', nal: '마무리 해 — 새 일은 미루고 수습에 집중' },
    tlAhunDesc: '9가 붙는 나이. 크게 흔들리기보다 숨을 고르고 방향을 점검하는 해로 보면 됩니다.',
    tlNobleDesc: '천을귀인 지지가 들어오는 해. 사람과 기회가 돕는 쪽으로 움직이니 먼저 손을 내밀어 보세요.',
    tlUpcoming: '다가오는 해', tlUpcomingNone: '앞으로 8년 안에는 특별한 표시가 없습니다 — 흐름을 이어 가기 좋은 시기입니다.',
    tlBadgeSamsaeFmt: '{stage}', tlBadgeAhunFmt: '{age}세 아홉수', tlBadgeNobleFmt: '귀인 해',
    tlNote: '타임라인과 나이는 출생 연도를 기준으로 계산합니다.',
    tlUpFmt: '{year}년 · {age}세 · {label}',
    tlMarkerFmt: '{year}년 {age}세 · {label} — {tip}'
  }
};
