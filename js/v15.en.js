/* Unmyeong v15 — English (EN) content: calendar precision · today's daily pillar & lucky-day calendar · soul vault & bond card · 10-year life curve */
window.UNMYEONG_V15 = window.UNMYEONG_V15 || {};
window.UNMYEONG_V15.en = {
  ui: {
    tabToday: 'Today',
    cityNames: { seoul: 'Seoul', gwangju: 'Gwangju', busan: 'Busan', daegu: 'Daegu', daejeon: 'Daejeon', jeju: 'Jeju', tokyo: 'Tokyo', london: 'London', newyork: 'New York', delhi: 'Delhi' },
    precTitle: 'Calendar Precision', precSub: '精密度', precOpen: 'Change', precDone: 'Close',
    precTst: 'True solar time', precTstOn: 'ON', precTstOff: 'OFF',
    precTstHint: 'Offline longitude correction for the birth city · no daylight saving',
    precCityLbl: 'Birth city', precCityAria: 'Choose birth city',
    precJasiLbl: 'Zi hour (23:00–01:00) rule', precJasiAria: 'Choose zi hour rule',
    jasiUnified: 'Unified', jasiUnifiedSub: 'Late zi = next day',
    jasiSplit: 'Split', jasiSplitSub: 'Day flips at 00:00',
    precApplied: 'Applied', precAppliedFmt: '{date} {time} → {effDate} {effTime} · {shift}',
    precShiftFmt: '{city} {sign}{min} min', precNoShift: 'No correction',
    precNoTime: 'Time unknown — time correction and hour pillar are skipped',
    precBadgeSolar: 'Solar', precBadgeLunar: 'Lunar', precBadgeLeap: 'Leap',
    precBadgeTstOn: 'True solar {sign}{min} min · {city}', precBadgeTstOff: 'Standard time · {city}',
    precBadgeUnified: 'Zi unified', precBadgeSplit: 'Zi split',
    precBadgeNoTime: 'Time unknown · uncorrected',
    precBadgeFmt: 'Day {day} · Hour {hour}',
    precApplyToast: 'Recalculated with the new calendar settings',
    precNote: 'Lunar and leap dates are converted exactly with lunar-javascript; true solar time is computed offline from the birth-city longitude. Settings stay on this device only.',
    errLeap: 'There is no leap month in that year and month',
    lunarLeapNone: 'This year has no leap month — using the regular month',
    lunarLeapOther: 'The leap month of this year is month {m} — a leap month can only be picked there',
    lunarLeapOk: 'Month {m} of {y} has a leap month',
    lunarMonthDays: 'This month has {n} days',
    lunarNoLeapShort: 'No leap month',
    solarDayRange: 'Solar', lunarDayRange: 'Lunar',
    todayTitle: "Today's Daily Pillar", todaySub: '今日運氣',
    todayDateFmt: '{w} · {y}.{m}.{d}',
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    todayIljinLbl: "Today's pillar", todayMyDayLbl: 'Your day master',
    todayTenGodLbl: "Today's ten god", todayStemLbl: 'Stem', todayBranchLbl: 'Branch',
    todayScoreLbl: "Today's index", todayLineLbl: 'One line for today',
    todayLuckTitle: 'Lucky keys', todayLuckSub: '開運',
    todayLuckColor: 'Lucky color', todayLuckColor2: 'Bonus color', todayLuckNumber: 'Lucky number', todayLuckDir: 'Favorable direction', todayLuckHour: 'Best hours',
    todayHex: 'HEX',
    todayRelTitle: 'Day master × today: harmony & clash',
    todayRelNone: 'No special harmony or clash between today’s pillar and your stem or branch. A calm, steady day.',
    todayRelPillarFmt: '{pillar} {gz}',
    relStemHe: 'Stem harmony — things loosen up gently', relStemClash: 'Stem clash — easy to butt heads today', relStemSame: 'Same stem — your own tone is sharp and clear',
    relHe: 'Six harmony — you click with people', relClash: 'Clash — watch for sudden changes and friction', relHyeong: 'Punishment — nerves run thin', relPa: 'Break — plans slip out of place', relHae: 'Harm — words are easily misread', relBanhap: 'Half trine — pieces pull one way', relSame: 'Same branch — energies stack up',
    relNoble: 'Noble day — help comes your way', relDohwa: 'Peach blossom — charm and romance wake up', relYeokma: 'Travel horse — moving opens doors',
    todayHours: { 목: '05:00–09:00', 화: '09:00–13:00', 토: '07:00–11:00', 금: '15:00–19:00', 수: '21:00–01:00' },
    todayLines: {
      비겁: {
        good: 'Unexpected allies and useful news arrive. For money deals and joint work, put it in writing first.',
        mid: 'Easier if you pause one beat instead of pushing alone. Drop the comparisons.',
        low: 'Pride battles and impulse spending come easily. Close the wallet and slow your reactions.'
      },
      식상: {
        good: 'Expression, planning and creation flow. Put at least one idea out into the world.',
        mid: 'A good day to win with words. Just skip the overly blunt remark.',
        low: 'Words may run ahead and cause misunderstanding. Read it once more before sending.'
      },
      재성: {
        good: 'Cash flow and opportunities open. Pick the one good thing and focus on it.',
        mid: 'Workable for small earnings and deals. Lower greed a notch and it stays steady.',
        low: 'Spending and greed swell easily. Postpone big payments and bets.'
      },
      관성: {
        good: 'You are recognized where responsibility and official matters sit. Rules and courtesy are your weapon today.',
        mid: 'A good day if you calmly finish what you must. Do not let pressure chase you.',
        low: 'Pressure and nagging feel loud. Answer with results and records rather than arguments.'
      },
      인성: {
        good: 'Learning, documents and rest fit well. Advice from a benefactor is worth gold.',
        mid: 'Good for sorting thoughts and studying. Do not rush decisions.',
        low: 'Too many thoughts, heavy body. Write the worries down and keep just one.'
      }
    },
    calTitle: 'Lucky-Day Calendar', calSub: '吉日曆',
    calMonthFmt: '{y}.{m}', calPrev: 'Previous month', calNext: 'Next month',
    calPurposeLbl: 'What do you want to do that day?',
    purposes: { all: 'All', move: 'Moving', contract: 'Contract', open: 'Opening', love: 'Confession · Date', travel: 'Travel', shop: 'Big shopping' },
    ratings: { good: 'Good day', neutral: 'Neutral', caution: 'Careful' },
    ratingLong: { good: '⭐ Good day', neutral: '● Neutral', caution: '⚠ Careful day' },
    calLegendGood: '⭐ Good day', calLegendNeutral: '● Neutral', calLegendCaution: '⚠ Careful day',
    calReasonNoble: 'Noble helper', calReasonHe: 'Six harmony', calReasonBanhap: 'Half trine', calReasonSame: 'Same energy',
    calReasonClash: 'Clash', calReasonHyeong: 'Punishment', calReasonPa: 'Break', calReasonHae: 'Harm',
    calReasonYong: 'Favorable element', calReasonGisin: 'Unfavorable element', calReasonDohwa: 'Peach blossom', calReasonYeokma: 'Travel horse',
    calReasonGodFmt: 'Ten god {ss}', calReasonOfficerFmt: '{name}',
    calOfficers: ['Establish 建', 'Remove 除', 'Full 滿', 'Balance 平', 'Steady 定', 'Hold 執', 'Break 破', 'Danger 危', 'Success 成', 'Harvest 收', 'Open 開', 'Close 閉'],
    calDetailHint: 'Tap a date to see why.',
    calDetailFmt: '{w} · {m}/{d} · {gz} ({gan} · {zhi})',
    calDetailOfficerFmt: '12 officers · {name}',
    calTips: {
      all: { good: 'Strong energy overall — a good day to set an important appointment.', neutral: 'A neutral day — follow your usual routine.', caution: 'Energy sags easily — postpone big decisions and check in on your body.' },
      move: { good: 'Good energy for moving and clearing out. Moving in the morning goes smoother.', neutral: 'Proceeds fine. Do not rush; check the box list.', caution: 'Clash and punishment stack easily. Postpone contract changes or forced travel.' },
      contract: { good: 'Good energy for documents and contracts. One more read of the terms makes it solid.', neutral: 'Fine as long as you do not rush. Re-read the clauses before signing.', caution: 'Clash and break expose weak spots. Push the signature back a day.' },
      open: { good: 'Good energy for opening doors — a launch, first sale or new opening fits.', neutral: 'A workable start. Choose a small beginning over a big event.', caution: 'Break and close run strong. Move the opening or big announcement to another day.' },
      love: { good: 'Peach blossom and expression are alive — good for a confession or date. Speak honestly.', neutral: 'A neutral day. Keep the message light and expectations low.', caution: 'Clash and punishment sharpen words. Hold the confession one beat longer.' },
      travel: { good: 'The travel horse is awake — a good day to leave. Leave some slack in the plan.', neutral: 'Smooth travel. Pack your essentials and nothing much goes wrong.', caution: 'Clash energy can scramble schedules. Avoid changing bookings or forced trips.' },
      shop: { good: 'Wealth star is alive — good for a big purchase. Decide the list first and you gain more.', neutral: 'Neutral spending. Buy only what you need and regret little.', caution: 'Rival and clash stack — impulse spending looms. Postpone big payments.' }
    },
    calNote: 'The twelve officers, noble helper, harmony/clash and ten gods are recalculated each day against your chart. Use it for reference only.',
    vaultTitle: 'Family & Circle Soul Vault', vaultSub: '四柱保管',
    vaultCountFmt: '{n} / {max}',
    vaultAdd: '＋ Add a person', vaultEdit: 'Edit', vaultSave: 'Save', vaultCancel: 'Cancel', vaultDel: 'Delete', vaultLoad: 'Load',
    vaultNameLbl: 'Name', vaultNamePh: 'Name or nickname', vaultRelLbl: 'Relation',
    vaultRels: { me: 'Me', lover: 'Partner', spouse: 'Spouse', family: 'Family', friend: 'Friend', colleague: 'Colleague' },
    vaultEmpty: 'Nobody here yet. Store the birth date and time of family, partner or friends to load them in a second — then pick two to make a bond card.',
    vaultFull: 'The vault is full (20 people max). Delete one and add again.',
    vaultSavedToast: 'Saved to the vault', vaultUpdatedToast: 'Updated', vaultDeletedToast: 'Removed from the vault', vaultLoadedToast: 'Chart loaded', vaultErr: 'Please check the date and time',
    vaultPickHint: 'Pick two people to make a 2-person bond card',
    vaultPickNeed: 'Pick two people', vaultPickTooMany: 'You can pick only two people',
    vaultPickBtn: 'Pick for bond', vaultPickOn: 'Picked ✓',
    vaultCompatGo: 'Open in the Bond tab',
    vaultShareTitle: '2-Person Bond Card', vaultShareSub: '1080×1350',
    vaultPreviewAlt: 'Preview of the two-person bond card',
    vaultCardSave: '⬇ Save bond card PNG', vaultCardToast: 'Bond card saved',
    vaultCardHead: '2-PERSON BOND READING', vaultCardScoreLbl: 'Bond index', vaultCardChemLbl: 'Element chemistry',
    vaultCardModeLbl: 'Relationship mode',
    vaultChemGen: 'Nourishing — one feeds the other', vaultChemCtrl: 'Controlling — mutual pressure; the key is balancing who leads', vaultChemSame: 'Same grain — easy together, but heats up fast',
    vaultCardAxes: { emotion: 'Emotion', communication: 'Talk', trust: 'Trust', reality: 'Reality', endurance: 'Durability' },
    vaultEditTitle: 'Edit person', vaultNewTitle: 'Add a person',
    vaultDayPillarFmt: 'Day pillar {gz}',
    dgTitle: '10-Year Life Curve (Daeun)', dgSub: '大運曲線',
    dgStartFmt: 'Daeun start {n} · begins {date} · {dir}',
    dgAgeFmt: '{n}', dgNowFmt: 'Now {age}',
    dgTapHint: 'Tap a point to open that decade’s reading',
    dgScoreLbl: 'Flow index',
    dgFavGood: 'Favorable flow', dgFavMid: 'Steady flow', dgFavBad: 'Refining flow',
    dgDetailFmt: '{gz} decade · age {a1}–{a2}', dgYearsFmt: '{y1}–{y2}',
    dgWealth: 'Wealth', dgLove: 'Love', dgHealth: 'Health', dgKeyword: 'In one line',
    dgGroups: {
      비겁: {
        kw: 'A decade of growing the board with peers and rivals',
        wealth: 'Money leaks easily through joint deals and guarantees. Lead under your own name, and if you earn together, pin the shares down in writing.',
        love: 'Tug-of-war cools the bond. Lower stubbornness half a step and add expression.',
        health: 'Competitive drive and overtraining strain joints and muscles. Pace yourself.'
      },
      식상: {
        kw: 'A decade of putting your talent out and earning your name',
        wealth: 'Skill, content and words turn into money. The more you earn, the more you spend — dig one well deep.',
        love: 'Expression and little gestures work. Nitpicking and nagging backfire.',
        health: 'Head and nerves stay busy. You talk more, so guard sleep and throat.'
      },
      재성: {
        kw: 'A decade of cash flow opening and chances pouring in',
        wealth: 'A strong stretch for making profit. Greed grows spending too — split your bets.',
        love: 'Practical terms and attraction move together. Do not bruise feelings with money talk.',
        health: 'Work and counting pile up — burnout and digestion complain. Do not skip meals.'
      },
      관성: {
        kw: 'A decade of duty, position and being tested',
        wealth: 'Rules, titles and qualifications call money. Watch contracts, papers and taxes closely.',
        love: 'Responsibility becomes attractive, but rigidity makes it stuffy. Set shared rest days.',
        health: 'Pressure stacks — blood pressure, sleep and neck signal first. Keep regular checkups.'
      },
      인성: {
        kw: 'A decade of learning, sorting and growing people',
        wealth: 'Documents, licences, property and research lead to wealth. Thinking big without action loses chances.',
        love: 'Protectiveness grows but expression shrinks, so misreads happen. Confirm in words.',
        health: 'Body is comfortable but the head runs — sleep is shallow. Write worries down and set them aside.'
      }
    },
    dgTone: {
      good: 'Favorable elements arrive and the breath opens — lean into expansion rather than force.',
      mid: 'Steady if you do not overreach — refine one thing at a time and choose your openings.',
      bad: 'Unfavorable energy stacks and the flow is heavy — focus on guarding and refining rather than starting new things.'
    },
    tlTitle: 'Samjae · Nine-Year · Noble-Year Timeline',
    tlLegendNow: 'Current age', tlLegendSamsae: 'Samjae', tlLegendAhun: 'Nine-year', tlLegendNoble: 'Noble year',
    tlSamsaeName: 'Samjae', tlAhunName: 'Nine-year', tlNobleName: 'Noble year',
    tlSamsaeDesc: 'A 3-year stretch where the flow shakes. Rather than expanding, guard your body, wallet and relationships and steady the foundations.',
    tlSamsaeStages: { deul: 'Entering samjae', nul: 'Middle samjae', nal: 'Final samjae' },
    tlSamsaeTips: { deul: 'First year — change comes in; rework your place and plans', nul: 'Middle year — emotions and health come first', nal: 'Final year — defer new ventures and focus on tidying up' },
    tlAhunDesc: 'An age ending in 9. Rather than a big tremor, see it as a year to breathe and check your direction.',
    tlNobleDesc: 'A year carrying your Noble Helper branch. People and chances move to help you — reach out first.',
    tlUpcoming: 'Upcoming years', tlUpcomingNone: 'No special markers in the next 8 years — a good stretch to keep the flow going.',
    tlBadgeSamsaeFmt: '{stage}', tlBadgeAhunFmt: 'Age {age} · Nine-year', tlBadgeNobleFmt: 'Noble year',
    tlNote: 'Timeline and ages are counted from the birth year.',
    tlUpFmt: '{year} · age {age} · {label}',
    tlMarkerFmt: '{year}, age {age} · {label} — {tip}'
  }
};
