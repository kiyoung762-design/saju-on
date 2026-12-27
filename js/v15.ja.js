/* 運命 v15 — 日本語（JA）コンテンツ：暦の精度・今日の日辰と吉日カレンダー・四柱保管庫と相性カード・大運10年人生グラフ */
window.UNMYEONG_V15 = window.UNMYEONG_V15 || {};
window.UNMYEONG_V15.ja = {
  ui: {
    tabToday: '今日',
    cityNames: { seoul: 'ソウル', gwangju: '光州', busan: '釜山', daegu: '大邱', daejeon: '大田', jeju: '済州', tokyo: '東京', london: 'ロンドン', newyork: 'ニューヨーク', delhi: 'デリー' },
    precTitle: '暦の精度', precSub: '精密度', precOpen: '変更', precDone: '閉じる',
    precTst: '真太陽時補正', precTstOn: 'ON', precTstOff: 'OFF',
    precTstHint: '出生地の経度でオフライン補正・夏時間は未適用',
    precCityLbl: '出生地', precCityAria: '出生地を選ぶ',
    precJasiLbl: '子時（23:00〜01:00）の基準', precJasiAria: '子時の基準を選ぶ',
    jasiUnified: '一体説', jasiUnifiedSub: '夜子時＝翌日',
    jasiSplit: '正子時', jasiSplitSub: '00:00で日替わり',
    precApplied: '適用', precAppliedFmt: '{date} {time} → {effDate} {effTime} · {shift}',
    precShiftFmt: '{city} {sign}{min}分', precNoShift: '補正なし',
    precNoTime: '時刻不明 — 時刻補正と時柱は除外します',
    precBadgeSolar: '新暦', precBadgeLunar: '旧暦', precBadgeLeap: '閏月',
    precBadgeTstOn: '真太陽時 {sign}{min}分 · {city}', precBadgeTstOff: '標準時 · {city}',
    precBadgeUnified: '子時 一体説', precBadgeSplit: '正子時',
    precBadgeNoTime: '時刻不明 · 補正なし',
    precBadgeFmt: '日柱 {day} · 時柱 {hour}',
    precApplyToast: '暦の基準を変えて計算し直しました',
    precNote: '旧暦・閏月は lunar-javascript で正確に変換し、真太陽時は出生地の経度からオフラインで計算します。設定はこの端末にのみ保存されます。',
    errLeap: 'その年・月には閏月がありません',
    lunarLeapNone: 'この年は閏月がないため平月で計算します',
    lunarLeapOther: 'この年の閏月は{m}月です — 閏月はその月でのみ選べます',
    lunarLeapOk: '{y}年の{m}月は閏月のある月です',
    lunarMonthDays: 'この月は{n}日まであります',
    lunarNoLeapShort: '閏月なし',
    solarDayRange: '新暦', lunarDayRange: '旧暦',
    todayTitle: '今日の日辰', todaySub: '今日運気',
    todayDateFmt: '{y}年{m}月{d}日（{w}）',
    weekdays: ['日', '月', '火', '水', '木', '金', '土'],
    todayIljinLbl: '今日の日辰', todayMyDayLbl: 'あなたの日干',
    todayTenGodLbl: '今日の通変星', todayStemLbl: '天干', todayBranchLbl: '地支',
    todayScoreLbl: '今日の指数', todayLineLbl: '今日のひとこと',
    todayLuckTitle: '開運の鍵', todayLuckSub: '開運',
    todayLuckColor: 'ラッキーカラー', todayLuckColor2: '補助カラー', todayLuckNumber: 'ラッキーナンバー', todayLuckDir: '吉なる方角', todayLuckHour: 'おすすめの時間帯',
    todayHex: 'HEX',
    todayRelTitle: '日干・日辰の合衝関係',
    todayRelNone: '今日の日辰とあなたの日干・日支に特別な合衝はありません。穏やかに流れる日です。',
    todayRelPillarFmt: '{pillar} {gz}',
    relStemHe: '天干の合 — やわらかく解ける', relStemClash: '天干の衝 — ぶつかりやすい日', relStemSame: '天干が同じ — 自分の色がはっきり出る',
    relHe: '六合 — 人と噛み合う', relClash: '衝 — 変動・摩擦に注意', relHyeong: '刑 — 神経が尖りやすい', relPa: '破 — 物事が狂いやすい', relHae: '害 — 言葉が誤解されやすい', relBanhap: '半合 — 一つの方向へ集まる', relSame: '同じ地支 — 気が重なる',
    relNoble: '天乙貴人の日 — 助けが入る日', relDohwa: '桃花 — 魅力と縁が息を吹き返す日', relYeokma: '駅馬 — 動くと道が開ける日',
    todayHours: { 목: '05:00–09:00', 화: '09:00–13:00', 토: '07:00–11:00', 금: '15:00–19:00', 수: '21:00–01:00' },
    todayLines: {
      비겁: {
        good: '思いがけない仲間や情報が入ってくる日。ただし金の取引と共同作業は書類から整えて。',
        mid: '一人で押し切るより一拍置くと楽な日。他人との比べ合いは手放して。',
        low: '意地の張り合いと衝動買いが出やすい。財布は閉じて、反応は一拍遅らせて。'
      },
      식상: {
        good: '表現・企画・創作がすらすら進む。アイデアを一つでも外へ出して。',
        mid: '言葉で楽しむのに良い日。ただし直球すぎる一言は控えて。',
        low: '言葉が先走り誤解を招きやすい。送る前にもう一度読み返して。'
      },
      재성: {
        good: '現金の流れと機会が開く。良いものを一つだけ選んで集中して。',
        mid: '小さな収入と取引には無難な日。欲を一段下げれば安定する。',
        low: '出費と欲張りが膨らみやすい。大きな決済と掛けは後回しに。'
      },
      관성: {
        good: '責任と公式の場で認められる。ルールと礼儀がそのまま武器になる。',
        mid: 'やるべきことを落ち着いて片付ければ良い日。圧に追われないで。',
        low: '圧と小言が大きく感じられる。言い返すより結果と記録で語って。'
      },
      인성: {
        good: '学び・書類・休息がよく合う。貴人の助言が値打ちの日。',
        mid: '考えを整理し勉強するのに良い日。決断は急がないで。',
        low: '考えが多く体が重い。心配を書き出して、一つだけ残して。'
      }
    },
    calTitle: '今月の吉日カレンダー', calSub: '吉日暦',
    calMonthFmt: '{y}年{m}月', calPrev: '前の月', calNext: '次の月',
    calPurposeLbl: 'その日、何をしたいですか？',
    purposes: { all: 'すべて', move: '引っ越し', contract: '契約', open: '開業', love: '告白・お見合い', travel: '旅行', shop: '大型ショッピング' },
    ratings: { good: '良い日', neutral: '無難', caution: '注意' },
    ratingLong: { good: '⭐ 良い日', neutral: '● 無難', caution: '⚠ 注意の日' },
    calLegendGood: '⭐ 良い日', calLegendNeutral: '● 無難', calLegendCaution: '⚠ 注意の日',
    calReasonNoble: '天乙貴人', calReasonHe: '六合', calReasonBanhap: '半合', calReasonSame: '同じ気',
    calReasonClash: '衝', calReasonHyeong: '刑', calReasonPa: '破', calReasonHae: '害',
    calReasonYong: '用神の気', calReasonGisin: '忌神の気', calReasonDohwa: '桃花', calReasonYeokma: '駅馬',
    calReasonGodFmt: '通変星 {ss}', calReasonOfficerFmt: '{name}',
    calOfficers: ['建（たつ）', '除（のぞく）', '満（みつ）', '平（たいら）', '定（さだむ）', '執（とる）', '破（やぶる）', '危（あやう）', '成（なる）', '収（おさむ）', '開（ひらく）', '閉（とざす）'],
    calDetailHint: '日付をタップすると、その日の理由が表示されます。',
    calDetailFmt: '{m}月{d}日（{w}）· {gz}（{gan}・{zhi}）',
    calDetailOfficerFmt: '建除十二神 · {name}',
    calTips: {
      all: { good: '全体的に気が良い日 — 大事な約束を入れるのに向く。', neutral: '無難な日 — いつもの流れで過ごせばよい。', caution: '気が沈みやすい日 — 大きな決断は延ばし、体をいたわって。' },
      move: { good: '引っ越し・片付けに気が向く。午前に動くとさらにスムーズ。', neutral: '無難に進む日。急がず荷物リストを点検して。', caution: '衝・刑が重なりやすい日。契約変更や無理な移動は延ばして。' },
      contract: { good: '書類・契約に気が良い。条件をもう一度確認すると盤石。', neutral: '急がなければ無難。署名前に条項を読み直して。', caution: '衝・破の気があり弱点が露わになりやすい。署名は一日延ばして。' },
      open: { good: '扉を開くのに気が良い。開業・初売り・ローンチに向く。', neutral: '無難な出発。大きな催しより小さな始まりで。', caution: '破・閉の気が強い。開業式や大きな発表は別の日に延ばして。' },
      love: { good: '桃花と表現の気が生き、告白・お見合いに良い日。素直に気持ちを。', neutral: '無難な日。連絡は軽く、期待は低めなら楽。', caution: '衝・刑が重なり言葉が尖りやすい。告白は一拍延ばして。' },
      travel: { good: '駅馬が生き、出かけるのに良い日。予定に余裕をとるとさらに良し。', neutral: '無難な移動。持ち物さえ整えば大きな問題はない。', caution: '衝の気があり予定が狂いやすい。予約変更や無理な移動は避けて。' },
      shop: { good: '財星が生き、大きな買い物に気が良い。先にリストを決めると得。', neutral: '無難な出費。必要なものだけ買えば後悔は少ない。', caution: '劫財・衝が重なり衝動買いしやすい。大きな決済は延ばして。' }
    },
    calNote: '建除十二神・天乙貴人・合衝・通変星をあなたの四柱と照らして毎日計算し直します。参考としてご活用ください。',
    vaultTitle: '家族・仲間の四柱保管庫', vaultSub: '四柱保管',
    vaultCountFmt: '{n} / {max}人',
    vaultAdd: '＋ 人を追加', vaultEdit: '編集', vaultSave: '保存', vaultCancel: '取消', vaultDel: '削除', vaultLoad: '読み込む',
    vaultNameLbl: '名前', vaultNamePh: '名前またはニックネーム', vaultRelLbl: '関係',
    vaultRels: { me: '自分', lover: '恋人', spouse: '配偶者', family: '家族', friend: '友達', colleague: '同僚' },
    vaultEmpty: 'まだ誰も入っていません。家族・恋人・友達の生年月日時を入れておくと一瞬で読み込め、二人を選んで相性カードも作れます。',
    vaultFull: '保管庫がいっぱいです（最大20人）。一人削除してから追加してください。',
    vaultSavedToast: '保管庫に保存しました', vaultUpdatedToast: '編集しました', vaultDeletedToast: '保管庫から削除しました', vaultLoadedToast: '四柱を読み込みました', vaultErr: '日付と時刻を確認してください',
    vaultPickHint: '二人を選んで2人の相性診断カードを作りましょう',
    vaultPickNeed: '二人を選んでください', vaultPickTooMany: '選べるのは二人までです',
    vaultPickBtn: '相性に選ぶ', vaultPickOn: '選択済み ✓',
    vaultCompatGo: '縁♡相性画面で見る',
    vaultShareTitle: '2人の相性診断カード', vaultShareSub: '1080×1350',
    vaultPreviewAlt: '二人の相性診断カードのプレビュー',
    vaultCardSave: '⬇ 相性カードPNGを保存', vaultCardToast: '相性カードを保存しました',
    vaultCardHead: '2人の相性診断', vaultCardScoreLbl: '相性指数', vaultCardChemLbl: '五行ケミ',
    vaultCardModeLbl: '関係モード',
    vaultChemGen: '相生 — 片方がもう片方を活かす', vaultChemCtrl: '相剋 — 互いに押す力、主導権の調整が鍵', vaultChemSame: '同じ質 — 楽だが、一緒に熱くなると燃え上がる',
    vaultCardAxes: { emotion: '感情', communication: '会話', trust: '信頼', reality: '現実', endurance: '持続' },
    vaultEditTitle: '人を編集', vaultNewTitle: '人を追加',
    vaultDayPillarFmt: '日柱 {gz}',
    dgTitle: '大運10年 人生グラフ', dgSub: '大運曲線',
    dgStartFmt: '大運数 {n} · {date} 開始 · {dir}',
    dgAgeFmt: '{n}歳', dgNowFmt: '今 {age}歳',
    dgTapHint: '点をタップすると、その10年の流れを読み上げます',
    dgScoreLbl: '流れの指数',
    dgFavGood: '良い流れ', dgFavMid: '無難な流れ', dgFavBad: '整える流れ',
    dgDetailFmt: '{gz} 大運 · {a1}〜{a2}歳', dgYearsFmt: '{y1}〜{y2}年',
    dgWealth: '財', dgLove: '愛', dgHealth: '健康', dgKeyword: 'ひとこと要約',
    dgGroups: {
      비겁: {
        kw: '仲間と競い合いながら場を広げる10年',
        wealth: '共同投資や保証で金が漏れやすい時期。自分の名で主導し、一緒に稼ぐなら取り分を書面で決めて。',
        love: '主導権争いが関係を冷やす。我を半歩下げて表現を増やして。',
        health: '競争心と無理な運動で関節・筋肉を痛めやすい。ペースを分けて。'
      },
      식상: {
        kw: '才能を外へ出して名を得る10年',
        wealth: '技術・コンテンツ・言葉が金になる。稼ぐ分だけ出費も増えるので、一つの井戸を深く掘って。',
        love: '表現と演出が効く。ただし指摘と小言は逆効果。',
        health: '頭と神経が忙しい。言葉が増えるぶん、睡眠と喉を大事に。'
      },
      재성: {
        kw: '現金の流れが開き、機会が押し寄せる10年',
        wealth: '利益を作るのに良い時期。欲が先に出ると出費も膨らむので、掛けは分けて。',
        love: '現実の条件と魅力が一緒に動く。金の話で感情を傷つけないよう注意。',
        health: '仕事と計算が多く過労・胃腸に来やすい。食事を抜かないで。'
      },
      관성: {
        kw: '責任と立場が与えられ、試される10年',
        wealth: '規則・役職・資格が金を呼ぶ。契約書・書類・税を丁寧に。',
        love: '責任感が魅力になるが、柔軟さを欠くと息苦しくなる。二人で休む日を決めて。',
        health: '圧と緊張が積み重なり、血圧・睡眠・首が先に信号を出す。定期検診を。'
      },
      인성: {
        kw: '学び、整え、人を育てる10年',
        wealth: '書類・資格・不動産・研究が財につながる。考えるばかりでは機会を逃す。',
        love: '守る気持ちは膨らむが表現は減り、誤解が生まれやすい。言葉で確かめて。',
        health: '体は楽だが考えが多く眠りが浅い。心配を書き出して手放して。'
      }
    },
    dgTone: {
      good: '用神・喜神が入り息が通りやすい流れ — 押し切るより拡張に力を。',
      mid: '無理しなければ無難な流れ — 一つずつ整え、機会を選んで。',
      bad: '忌神が重なり流れが重い時期 — 新しく広げるより守り整えることに集中を。'
    },
    tlTitle: '三災・九数・貴人の年のタイムライン',
    tlLegendNow: '現在の年齢', tlLegendSamsae: '三災', tlLegendAhun: '九数', tlLegendNoble: '貴人の年',
    tlSamsaeName: '三災', tlAhunName: '九数', tlNobleName: '貴人の年',
    tlSamsaeDesc: '三年にわたり流れが揺れる区間。大きく広げるより、体・財布・関係を守り内実を整える年と捉えましょう。',
    tlSamsaeStages: { deul: '入り三災', nul: '中三災', nal: '出三災' },
    tlSamsaeTips: { deul: '変化が入る初年 — 立場と計画を整え直す', nul: '真ん中の年 — 感情の管理と健康が先', nal: '締めの年 — 新しいことは延ばし、収拾に集中' },
    tlAhunDesc: '9のつく年齢。大きく揺れるというより、息を整えて方向を見直す年と見ればよいでしょう。',
    tlNobleDesc: '天乙貴人の地支が入る年。人と機会が助ける側へ動くので、こちらから手を伸ばしてみて。',
    tlUpcoming: 'これからの年', tlUpcomingNone: '今後8年には特別な印がありません — 流れをつなぐのに良い時期です。',
    tlBadgeSamsaeFmt: '{stage}', tlBadgeAhunFmt: '{age}歳 九数', tlBadgeNobleFmt: '貴人の年',
    tlNote: 'タイムラインと年齢は生まれ年を基準に計算します。',
    tlUpFmt: '{year}年 · {age}歳 · {label}',
    tlMarkerFmt: '{year}年 {age}歳 · {label} — {tip}'
  }
};
