/* 운명(運命) v12 Shrine One-line Q&A — EN
   Deterministic answers built from the birth chart (day pillar, elements, ten gods, stars, 2027 months, cycle). */
window.UNMYEONG_ASK = window.UNMYEONG_ASK || {};
window.UNMYEONG_ASK.en = {
  join: ' ',
  monthNames: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ui: {
    badge: 'Chart-based Reading',
    title: 'One-line Shrine Q&A',
    sub: '占事問答',
    lead: 'Ask in one line and the reading answers straight from your birth chart — day pillar, five elements, ten gods, stars, the 2027 monthly flow and your current cycle. No agent, no external AI.',
    ph: 'e.g. Sign a house contract?',
    inputAria: 'Type your question in one line',
    submit: 'See the reading',
    chipsTitle: 'Popular questions — tap to answer instantly',
    emptyTitle: 'What do you want to ask?',
    emptyBody: 'Tap a question above or type your own one-liner. The same chart and the same question always give the same answer.',
    emptyChart: '{alias} · {gz} day pillar · {strength} · useful element {yong} · 2027 score {year27} · now in the {dyGz} cycle',
    historyTitle: 'Recent Q&A',
    historyNote: 'Kept for this screen only · cleared on refresh',
    historyEmpty: 'No questions yet.',
    jumpTitle: 'Ask your chart directly',
    jumpSub: 'One-line question → instant answer from your birth chart',
    jumpGo: 'Ask tab →',
    emptyErr: 'Please write a one-line question.',
    qMark: 'Q.',
    doLabel: 'DO · one thing to do today',
    scoreUnit: 'pts',
    timingGoodLabel: '2027 opening months',
    timingWarnLabel: '2027 caution month',
    verdicts: { good: '🟢 Green light', mid: '🟡 Move with conditions', stop: '🔴 Hold one beat' },
    anchor: '{alias} · {gz} day pillar · {strength} · useful element {yong} · {cat} {score} pts',
    verdictLine: {
      good: 'The board is tilted your way, so nail down the decision you have been delaying in writing this week.',
      mid: 'Move only when the terms check out — read the papers, the numbers and the other side\'s words one more time before you commit.',
      stop: 'Hold one beat and tidy up first — defer signatures, promises and spending for this month.'
    },
    timing: 'In 2027, the opening months for this matter are {goodM1} and {goodM2}; slow down in {warnM}.',
    dy: 'You are in the {dyGz} cycle ({dySs} · {dyFav}) — {dyLine}.',
    dyLine: {
      good: 'a decade that rewards bold new moves and expansion',
      bad: 'a decade to hold ground and build skill — consolidation beats expansion',
      mid: 'a steady decade where keeping your routine is the safest play'
    },
    dyFav: { good: 'favourable cycle', bad: 'holding cycle', mid: 'steady cycle' },
    none: 'none',
    sinsalNone: 'a clean chart with no extra stars'
  },
  chips: [
    'Can I sign, buy or move house this year?',
    'Job change or startup — is now the time to move?',
    'Why does money keep leaking, and when will it pile up?',
    'Love and marriage — how is my bond flow this year?',
    'When will the benefactor who helps me appear?',
    'When should I watch out for gossip and conflict?',
    'My body and mind feel drained lately — what should I do?',
    'Which are the best and worst months of 2027?'
  ],
  kw: {
    docs: ['contract^3.2', 'buy a house^3', 'sign^1.9', 'house^1.8', 'apartment^2', 'real estate^3', 'property^2.8', 'deed^2.5', 'registration^2.4', 'document^2.5', 'deposit^2.2', 'lease^2.4', 'mortgage^2.4', 'guarantee^2.2', 'car^1.4', 'notary^2.2'],
    business: ['business^3', 'startup^3.2', 'start a business^3.2', 'shop^2.2', 'store^2', 'side hustle^2.4', 'franchise^2.4', 'partnership^1.8', 'company^1.6', 'launch^1.4'],
    move: ['job change^3.5', 'change job^3.5', 'new job^3.4', 'quit my job^3', 'resign^2.6', 'career change^3.2', 'move house^2.6', 'moving^2.2', 'relocate^2.8', 'transfer^1.8', 'abroad^1.8', 'immigrat^2.4'],
    money: ['money^3', 'wealth^3', 'invest^2.6', 'debt^2.8', 'loan^2.4', 'salary^2.2', 'income^2.2', 'expense^2.2', 'stock^2.4', 'crypto^2.4', 'saving^1.8', 'leak^1.8', 'pile up^1.8', 'profit^2', 'rich^2'],
    love: ['love^3.2', 'romance^3', 'marriage^3', 'marry^3', 'spouse^3.2', 'partner^2.4', 'breakup^2.8', 'break up^2.8', 'relationship^2.2', 'dating^2.6', 'crush^2.4', 'soulmate^2.6', 'girlfriend^2.4', 'boyfriend^2.4'],
    people: ['benefactor^3.6', 'mentor^3', 'helpful people^3.2', 'network^2.6', 'friend^2.4', 'colleague^2.2', 'boss^2.2', 'senior^2', 'connection^1.8', 'people^1.6', 'patron^2.8', 'help me^1.4'],
    dispute: ['gossip^3.4', 'lawsuit^3.4', 'conflict^3.2', 'dispute^3', 'argument^3', 'fight^2.2', 'rumor^3', 'legal^2.6', 'court^2.8', 'sue^2.8', 'misunderstanding^2.2', 'quarrel^2.8'],
    health: ['health^3.2', 'sick^2.4', 'hospital^2.4', 'surgery^2', 'energy level^2.4', 'mental^3', 'burnout^3', 'depress^2.6', 'insomnia^2.6', 'tired^2.4', 'exhaust^2.4', 'stress^2.6', 'body^1.8', 'fatigue^2.4', 'drained^2.6'],
    study: ['study^3', 'exam^3.2', 'certificate^3.2', 'certification^3', 'university^2.4', 'college^2.2', 'grade^2.2', 'test^2.8', 'scholarship^2.4', 'thesis^2.2', 'learning^2.2', 'pass the^2.4'],
    travel: ['travel^3.2', 'trip^2.8', 'vacation^2.4', 'overseas^2.8', 'abroad^2.4', 'flight^2.2', 'business trip^2.8', 'tour^2.2', 'backpacking^2.4'],
    family: ['family^3.2', 'home^1.6', 'child^3', 'children^3', 'kids^2.8', 'parent^3', 'mother^2.6', 'father^2.6', 'sibling^2.6', 'in-law^2.4', 'household^2.2'],
    timing: ['2027^2.6', 'this year^1.6', 'timing^2.6', 'when^1.2', 'best month^2.8', 'worst month^2.8', 'which month^2.6', 'month^0.8', 'next year^2', 'calendar^2', 'forecast^1.6', 'flow of the year^2.4'],
    self: ['personality^3', 'aptitude^3.2', 'career^2.6', 'talent^2.6', 'strength^2.2', 'weakness^2.2', 'who am i^3', 'my nature^3', 'character^2.4', 'what kind of person^2.8', 'constitution^2.4'],
    overall: ['fortune^2.6', 'overall^2.6', 'luck^2.2', 'general reading^2.4', 'how is my luck^2.4', 'recently^1', 'fate^2', 'destiny^2']
  },
  cats: {
    docs: {
      name: 'Contract & Deed',
      ev: '{alias} · {gz} day pillar — Resource {gcIn}, Officer {gcGwan}, Wealth {gcJae} in the chart, day branch {dayZhi} (combines {docsHe} · clashes {docsClash}), and stars: {sinsal}. Your hand for papers and contracts is finely tuned.',
      headline: {
        good: 'Sign it — the contract and deed flow is on your side; just keep every term in writing.',
        mid: 'It can go through, but one clause decides it — check the special terms and dates.',
        stop: 'Hold the pen — do not stamp anything on a verbal promise right now.'
      },
      do: 'Today: reread one special clause in the contract or deed, and stamp it tomorrow.'
    },
    business: {
      name: 'Business & Startup',
      ev: '{alias} · {gz} day pillar — Officer {gcGwan}, Output {gcSik}, Peer {gcBi}; the strongest ten god is {topGod} ({topGroup}). Your business board is built from {officer} and {output}.',
      headline: {
        good: 'Open the board — started now, the numbers come out on the black.',
        mid: 'Half a step ahead only — scaling without proof will widen the holes.',
        stop: 'This is a season to tidy, not expand — cut old costs before a new venture.'
      },
      do: 'Today: write one business idea into three boxes — revenue, cost, break-even.'
    },
    move: {
      name: 'Job Change & Move',
      ev: '{alias} · {gz} day pillar — {yima} Traveling Horse star(s), Water {cntSu} · Wood {cntMu}, day-branch clashes {docsClash}. The more you move, the more doors open.',
      headline: {
        good: 'Move — job change and moving house both open doors now.',
        mid: 'Move only with the papers ready — running without written terms costs you.',
        stop: 'Hold your ground this time — a rushed move only adds fatigue and bills.'
      },
      do: 'Today: list three terms of the new place (authority, pay, distance) and send one application only.'
    },
    money: {
      name: 'Money & Wealth',
      ev: '{alias} · {gz} day pillar — Wealth {gcJae}, your money element {wealth} {wealthCnt} char(s), useful element {yong} {yongCnt}. Earning is the easy part; the vessel that keeps it is the key.',
      headline: {
        good: 'Money is gathering — you know how to earn it, so just lock in the keeping.',
        mid: 'You earn, but it leaks — isolate 20% of every inflow before you touch it.',
        stop: 'Freeze spending now — no new investments, loans or guarantees this season.'
      },
      do: 'Today: auto-transfer 10% of income to another account and scan your subscription list once.'
    },
    love: {
      name: 'Love & Spouse',
      ev: '{alias} · {gz} day pillar — spouse element {spouse} {spouseCnt} char(s), {spouseGroup} {gcSpouse}, blossoms {blossoms}, day-branch combines {loveHe} · clashes {loveClash}.',
      headline: {
        good: 'The warmth in your bond is alive — if you feel it, say it first.',
        mid: 'Love is coming, slowly — do not decide before the third meeting.',
        stop: 'Feelings misfire easily — cool off for 12 hours before you speak.'
      },
      do: 'Today: send one short, uncalculated message to the person on your mind.'
    },
    people: {
      name: 'Benefactors & Network',
      ev: '{alias} · {gz} day pillar — Resource {gcIn}, Heavenly Noble Star {guiin}, stars: {sinsal}; strongest ten god {topGod} ({topGroup}).',
      headline: {
        good: 'A benefactor is close — reach out first and the door opens.',
        mid: 'Benefactors come when you go to them — ask for help instead of waiting.',
        stop: 'You tend to carry it alone — do not be ashamed to ask for a hand.'
      },
      do: 'Today: text one person you respect, and fix a date for the next meeting.'
    },
    dispute: {
      name: 'Gossip & Conflict',
      ev: '{alias} · {gz} day pillar — Hurting Officer {stShang} · Rival {stGeop} · Seven Killings {stPyeonGwan} vs Direct Officer {stJeongGwan} · Direct Resource {stJeongIn}; day-branch clashes {docsClash}. Words and papers are where things split.',
      headline: {
        good: 'You are safe from gossip — keep words short and records long.',
        mid: 'One slip of the tongue becomes a fight — reread the message before sending.',
        stop: 'Conflict sticks easily now — no guarantees, no joint deals, no angry replies.'
      },
      do: 'Today: save the angry message in drafts instead of sending it; reread it tomorrow.'
    },
    health: {
      name: 'Health & Mind',
      ev: '{alias} · {gz} day pillar — {strength}, useful element {yong} {yongCnt}, excess {excess} · lacking {lack}. An overloaded element always shows up in the body first.',
      headline: {
        good: 'Body and mind are in balance — keep the routine you have now.',
        mid: 'You need breathing room — protect sleep and meals first.',
        stop: 'Your body is signalling loudly — cut the heavy schedule and book rest and a check-up.'
      },
      do: 'Today: put the phone down 30 minutes before bed, drink a glass of water and walk for 10 minutes.'
    },
    study: {
      name: 'Study & Exams',
      ev: '{alias} · {gz} day pillar — Resource {gcIn} · Output {gcSik}, stars: {sinsal}, strongest ten god {topGod} ({topGroup}).',
      headline: {
        good: 'Your head opens the road — push on exams and certificates.',
        mid: 'Repetition wins — the same hour every day beats cramming.',
        stop: 'Tidy before speed — go back to basics with one subject.'
      },
      do: 'Today: 25 minutes focus, 5 minutes rest, one subject only; sum up each wrong answer in one line.'
    },
    travel: {
      name: 'Travel & Posting',
      ev: '{alias} · {gz} day pillar — {yima} Traveling Horse star(s), Water {cntSu} · Wood {cntMu}, useful element {yong} {yongCnt}. The farther you go, the more alive your luck becomes.',
      headline: {
        good: 'The farther you go, the better it flows — plan the trip, trip abroad or posting.',
        mid: 'Travel short and near — double the budget and schedule buffer.',
        stop: 'Long roads leave only fatigue — stay close or rest for now.'
      },
      do: 'Today: pick one place you want to go and write two lines — dates and budget.'
    },
    family: {
      name: 'Family & Home',
      ev: '{alias} · {gz} day pillar — Resource {gcIn} · Wealth {gcJae} · Officer {gcGwan} · Output {gcSik}, Earth {cntTo}, day-branch combines {loveHe} · clashes {loveClash}.',
      headline: {
        good: 'Warmth runs through the house — time with family multiplies your luck.',
        mid: 'Family knows only what you say — put the gratitude into words.',
        stop: 'Household matters may pile up — sleep on big decisions and drop the temper first.'
      },
      do: 'Today: say thank you out loud to one family member and lock in one shared meal this weekend.'
    },
    timing: {
      name: '2027 Timing',
      ev: '{alias} · {gz} day pillar — 2027 overall {year27}, year ten gods {y27ss} (stem) · {y27zhi} (branch), useful element {yong} · avoid element {gis}.',
      headline: {
        good: '2027 opens wide — catch the opening months and push the board.',
        mid: '2027 splits by month — surge in the good months, breathe in the caution month.',
        stop: '2027 rewards defence — dodge the caution month and rebuild your base first.'
      },
      do: 'Today: mark {goodM1} and {goodM2} on your 2027 calendar first, and keep {warnM} free of big contracts.'
    },
    self: {
      name: 'Innate Nature',
      ev: '{alias} · {gz} day pillar — {strength}, day master {dayElem}, strongest ten god {topGod} ({topGroup}), useful element {yong} · joyful {hui} · avoid {gis}.',
      headline: {
        good: 'Your natural vessel is balanced — push your strengths forward.',
        mid: 'Your strengths are clear, and so is the lean — tend to both.',
        stop: 'The energy leans hard to one side — stop copying others and find the road that fits your grain.'
      },
      do: 'Today: pick one strength of your {gz} day pillar and do one task that needs it.'
    },
    overall: {
      name: 'Overall Fortune',
      ev: '{alias} · {gz} day pillar — {strength}, eleven-fortune average {score}, 2027 score {year27}, now in the {dyGz} cycle ({dySs}).',
      headline: {
        good: 'The overall flow holds you up — pull out one long-delayed wish now.',
        mid: 'No wild swings — build one thing at a time and you win.',
        stop: 'A season to catch your breath — clean up before starting anything new.'
      },
      do: 'Today: list three things for this week and start the most-delayed one within 15 minutes.'
    }
  }
};
