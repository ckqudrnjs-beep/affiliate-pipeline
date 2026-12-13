/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// ZERO TO EQUITY — Zero-Cost Swappable Greybox Vertical Slice (v0.3)
// 100% original procedural greybox + WebAudio synthesizer; zero external or non-commercial assets.

const ASSET_THEME = {
  id: "zero_cost_greybox_v1",
  palettes: {
    1: { bg: "#1c2028", wall: "#2b313d", floor: "#14181f", accent: "#64748b" },
    2: { bg: "#27272a", wall: "#3f3f46", floor: "#1f1f23", accent: "#a1a1aa" },
    3: { bg: "#1e293b", wall: "#334155", floor: "#0f172a", accent: "#38bdf8" },
    4: { bg: "#1c1917", wall: "#292524", floor: "#0c0a09", accent: "#fbbf24" }
  }
};

const HOUSINGS = [
  { id: "street_box", tier: 1, ko: "거리 (박스집)", en: "Street (Box)", deposit: 0, weeklyRent: 0, stamRec: 25, hygDelta: -12, menDelta: -7, rep: 0 },
  { id: "goshiwon", tier: 2, ko: "고시원", en: "Goshiwon", deposit: 150000, weeklyRent: 85000, stamRec: 45, hygDelta: 10, menDelta: 3, rep: 5 },
  { id: "oneroom", tier: 2, ko: "원룸", en: "Studio", deposit: 1500000, weeklyRent: 120000, stamRec: 60, hygDelta: 20, menDelta: 8, rep: 15 },
  { id: "officetel", tier: 3, ko: "오피스텔", en: "Officetel", deposit: 6000000, weeklyRent: 250000, stamRec: 75, hygDelta: 25, menDelta: 15, rep: 35 },
  { id: "penthouse", tier: 4, ko: "펜트하우스", en: "Penthouse", deposit: 60000000, weeklyRent: 1200000, stamRec: 95, hygDelta: 30, menDelta: 25, rep: 80 }
];

const JOBS = [
  { id: "begging", maxTier: 1, ko: "구걸하기", en: "Begging", ap: 3, minHyg: 0, minCred: 0, payMin: 9000, payMax: 16000, stam: -12, hyg: -8, men: -10, rep: -1 },
  { id: "scrap", maxTier: 2, ko: "폐지 수거", en: "Scrap Collecting", ap: 3, minHyg: 0, minCred: 0, payMin: 12000, payMax: 20000, stam: -18, hyg: -10, men: -4, rep: 0 },
  { id: "delivery", maxTier: 2, ko: "도보 배달", en: "Foot Delivery", ap: 3, minHyg: 25, minCred: 0, payMin: 27000, payMax: 36000, stam: -20, hyg: -6, men: -3, rep: 1 },
  { id: "convenience", maxTier: 3, ko: "편의점 야간", en: "Night Store", ap: 6, minHyg: 50, minCred: 450, payMin: 65000, payMax: 78000, stam: -28, hyg: -5, men: -8, rep: 2 },
  { id: "construction", maxTier: 3, ko: "일용직 현장", en: "Day Labor", ap: 6, minHyg: 30, minCred: 0, payMin: 120000, payMax: 150000, stam: -45, hyg: -20, men: -6, rep: 2 },
  { id: "freelance_video", ko: "프리랜서 영상편집", en: "Freelance Video", ap: 3, minHyg: 35, minCred: 450, minRep: 10, payMin: 75000, payMax: 110000, stam: -18, hyg: -2, men: -6, rep: 4 },
  { id: "freelance_coding", ko: "웹/스크립트 외주", en: "Freelance Coding", ap: 6, minHyg: 40, minCred: 500, minRep: 25, reqIt: 25, payMin: 160000, payMax: 220000, stam: -25, hyg: -2, men: -10, rep: 6 },
  { id: "strategy_consulting", ko: "기업 전략 자문", en: "Strategy Consulting", ap: 6, minHyg: 65, minCred: 650, minRep: 45, reqEcon: 40, payMin: 180000, payMax: 240000, stam: -15, hyg: 0, men: -8, rep: 10 },
  { id: "startup_pm", minTier: 3, ko: "스타트업 PM 계약", en: "Startup PM Contract", ap: 6, minHyg: 60, minCred: 650, minRep: 60, reqIt: 40, payMin: 450000, payMax: 650000, stam: -25, hyg: -2, men: -12, rep: 8 },
  { id: "board_advisor", minTier: 4, ko: "이사회 자문", en: "Board Advisor", ap: 3, minHyg: 70, minCred: 750, minRep: 90, reqEcon: 60, payMin: 900000, payMax: 1400000, stam: -10, hyg: 0, men: -10, rep: 12 }
];

// 사는 곳별 먹기·씻기: 올라갈수록 시간(AP)은 덜, 돈은 더 든다. 급식소는 늘 비상구로 남는다.
const SURVIVAL = {
  street_box: { meal: { ko: "무료 급식소", en: "Soup Kitchen", ap: 3, cost: 0, stam: 25, men: 15 }, wash: { ko: "공중화장실 세면", en: "Public Restroom", ap: 3, cost: 0, hyg: 30 } },
  goshiwon: { meal: { ko: "공용 주방 라면", en: "Shared-Kitchen Ramen", ap: 2, cost: 3000, stam: 25, men: 8 }, wash: { ko: "공용 샤워실", en: "Shared Shower", ap: 2, cost: 0, hyg: 40 } },
  oneroom: { meal: { ko: "집밥 해 먹기", en: "Home Cooking", ap: 1, cost: 8000, stam: 30, men: 12 }, wash: { ko: "내 방 샤워", en: "Own Shower", ap: 1, cost: 0, hyg: 50 } },
  officetel: { meal: { ko: "배달 음식", en: "Delivery Food", ap: 1, cost: 20000, stam: 35, men: 15 }, wash: { ko: "헬스장 사우나", en: "Gym Sauna", ap: 1, cost: 10000, hyg: 60, men: 5 } },
  penthouse: { meal: { ko: "개인 셰프 만찬", en: "Private Chef", ap: 1, cost: 100000, stam: 40, men: 30 }, wash: null }
};

// 알바: 내 AP 없이 매일 일해 준다. 인건비가 나가고 가끔 사고가 난다.
const STAFF = { wage: 70000, payMin: 80000, payMax: 130000 };

// 시작 특성(판을 깨면 열린다)
const ORIGINS = [
  { id: "plain", ko: "흙수저", en: "Nobody", descKo: "아무것도 없이 박스집에서 시작.", unlock: null, apply: () => {} },
  { id: "exam", ko: "공시생 출신", en: "Ex-Exam Taker", descKo: "경제 지식 20·판단력 +5, 대신 정신력 40으로 시작.", unlock: "C", apply: (s) => { s.knowledge.economy = 20; s.judgment += 5; s.mental = 40; } },
  { id: "dev", ko: "망한 개발자", en: "Burnt-out Dev", descKo: "IT 지식 30, 대신 빚 300만 원.", unlock: "B", apply: (s) => { s.knowledge.it = 30; s.debt = 3000000; } },
  { id: "creator", ko: "유튜버 지망생", en: "Wannabe Creator", descKo: "미디어 지식 20·평판 15, 대신 위생 20.", unlock: "A", apply: (s) => { s.knowledge.media = 20; s.reputation = 15; s.hygiene = 20; } },
  { id: "heir", ko: "의절한 재벌 3세", en: "Disowned Heir", descKo: "현금 100만 원·문화 30, 대신 정신력 20·신용 450.", unlock: "S", apply: (s) => { s.cash = 1000000; s.culture = 30; s.mental = 20; s.credit = 450; } }
];
const RUN_DAYS = 60;
const GRADES = [["S", 50000000], ["A", 20000000], ["B", 10000000], ["C", 3000000], ["D", 500000], ["F", -Infinity]];
const META_KEY = "zero_to_equity_meta_v1";
function loadMeta() { try { return JSON.parse(localStorage.getItem(META_KEY)) || { best: null, runs: 0, unlocked: ["plain"] }; } catch (_) { return { best: null, runs: 0, unlocked: ["plain"] }; } }
function saveMeta(m) { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (_) {} }
// 모든 운은 시드에서 나온다: 같은 시드 + 같은 선택 = 같은 결과
function rand() {
  state.rngN = (state.rngN || 0) + 1;
  return mulberry(((state.seed || 1) * 9973 + state.rngN * 7919) >>> 0)();
}
function kstDay() { return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); }
function todaySeed() {
  const [y, m, d] = kstDay().split("-").map(Number);
  return (y * 10000 + m * 100 + d) % 900000 + 100000;
}
function gradeOf(nw) { return GRADES.find(([, v]) => nw >= v)[0]; }

const LUCK_CARDS = [
  { id: "scratch", tier: 1, ko: "1단계: 아이디어 공모전 응모", en: "T1: Idea Contest Entry", ap: 1, cost: 5000, prob: 0.04, mult: 15, reqK: 0, reqRep: 0, reqCul: 0, reqJudg: 0, minTier: 1, dailyLimit: 3, cooldown: 0 },
  { id: "resell", tier: 2, ko: "2단계(분주함): 중고 리셀 발품", en: "T2 Hustle: Resell Flip", ap: 3, cost: 50000, prob: 0.62, mult: 2.3, reqK: 10, reqRep: 10, reqCul: 0, reqJudg: 12, minTier: 2, dailyLimit: 2, cooldown: 0 },
  { id: "auction", tier: 3, ko: "3단계(준비됨): 저평가 경매", en: "T3 Prepared: Auction", ap: 3, cost: 500000, prob: 0.6, mult: 1.9, reqK: 35, reqRep: 25, reqCul: 10, reqJudg: 20, minTier: 2, dailyLimit: 1, cooldown: 2 },
  { id: "angel", tier: 4, ko: "4단계(찾아오는 운): VIP 엔젤 딜", en: "T4 Inbound: Angel Deal", ap: 3, cost: 2000000, prob: 0.55, mult: 2.6, reqK: 50, reqRep: 70, reqCul: 25, reqJudg: 30, minTier: 3, reqNpc: "npc_angel_han", reqTrust: 40, dailyLimit: 1, cooldown: 7 }
];

const ASSETS = [
  { id: "micro_saas", ko: "코드: 1인 자동화 SaaS", en: "Code: Micro SaaS", cost: 400000, baseRev: 80000, upkeep: 15000, reqK: 30, kType: "it", reqJudg: 15, minTier: 2 },
  { id: "vlog", ko: "미디어: 거지→부자 채널", en: "Media: Wealth Vlog", cost: 150000, baseRev: 30000, upkeep: 5000, reqK: 20, kType: "media", reqJudg: 12, minTier: 1 },
  { id: "ebook_course", ko: "미디어: 전자책·강의 자동판매", en: "Media: Digital Course", cost: 600000, baseRev: 100000, upkeep: 10000, reqK: 35, kType: "media", reqJudg: 18, minTier: 2 },
  { id: "kiosk", ko: "사업: 무인 키오스크 매장", en: "Biz: Unmanned Kiosk", cost: 15000000, baseRev: 1400000, upkeep: 300000, reqK: 40, kType: "economy", reqJudg: 25, reqRep: 40, reqCul: 20, reqCred: 650, minTier: 3 },
  { id: "angel_syndicate", ko: "자본: 엔젤 투자 조합", en: "Capital: Angel Syndicate", cost: 25000000, baseRev: 2200000, upkeep: 450000, reqK: 60, kType: "economy", reqJudg: 35, reqRep: 65, reqCul: 30, reqCred: 720, minTier: 3 }
];

const MACRO_CYCLES = [
  { id: "stable", ko: "안정기", en: "Stable", jobMult: 1.0, assetMult: 1.0, luckOffset: 0.0 },
  { id: "tech_boom", ko: "테크 호황", en: "Tech Boom", jobMult: 1.1, assetMult: 1.35, luckOffset: 0.05 },
  { id: "stagflation", ko: "고물가 침체", en: "Stagflation", jobMult: 0.9, assetMult: 0.75, luckOffset: -0.04 }
];

const CULTURE_ACTIVITIES = [
  { id: "library", ko: "공공도서관 독서 (0원)", en: "Public Library (₩0)", ap: 3, cost: 0, cul: 5, men: 10, judg: 1, rep: 0, stamMax: 0, minHyg: 15 },
  { id: "exhibition", ko: "인디 전시/공연 관람", en: "Indie Exhibition", ap: 3, cost: 25000, cul: 10, men: 18, judg: 0, rep: 4, stamMax: 0, minHyg: 40 },
  { id: "gym", ko: "복싱/체력 단련 (최대체력+2)", en: "Boxing Gym (MaxStam+2)", ap: 3, cost: 40000, cul: 4, men: 15, judg: 0, rep: 0, stamMax: 2, minHyg: 30 },
  { id: "salon", ko: "사교 살롱 네트워킹", en: "Social Salon", ap: 3, cost: 150000, cul: 12, men: 10, judg: 0, rep: 12, stamMax: 0, minHyg: 60, reqCul: 30, reqRep: 25 }
];

const CONTACTS = [
  { id: "npc_goshiwon_mgr", ko: "고시원 총무 박씨", en: "Manager Park", perkKo: "신뢰≥30: 월세 10% 감면", perkEn: "Trust≥30: 10% Rent Off", reqCul: 0 },
  { id: "npc_scrap_boss", ko: "고물상 김 사장", en: "Boss Kim", perkKo: "신뢰≥25: 행운 승률 +5%", perkEn: "Trust≥25: +5% Luck Odds", reqCul: 0 },
  { id: "npc_angel_han", ko: "엔젤투자자 한 대표", en: "Investor Han", perkKo: "신뢰≥40 & 문화≥25: VIP 딜", perkEn: "Trust≥40 & Cul≥25: VIP Deal", reqCul: 25 },
  { id: "npc_tax_jung", ko: "세무사 정 실장", en: "Tax Advisor Jung", perkKo: "신뢰≥30: 세무조사 방어", perkEn: "Trust≥30: Tax Audit Shield", reqCul: 10 }
];

const MARKET_ASSETS = [
  { id: "tbill_bond", ko: "국채 단기 채권 (BOND)", en: "Treasury Bond", base: 50000, sigma: 0.008, kappa: 0.25, fee: 0.001, yieldRate: 0.0012, minTier: 1 },
  { id: "meme_coin", ko: "서민 코인 (MEME)", en: "Meme Coin", base: 10000, sigma: 0.28, kappa: 0.08, fee: 0.015, yieldRate: 0, minTier: 1 },
  { id: "bluechip_etf", ko: "우량주 ETF (IDX)", en: "Bluechip ETF", base: 100000, sigma: 0.08, kappa: 0.12, fee: 0.005, yieldRate: 0.002, minTier: 2 },
  { id: "kr_tech_stock", ko: "반도체 성장주 (SEMI)", en: "Semiconductor Growth", base: 250000, sigma: 0.14, kappa: 0.10, fee: 0.008, yieldRate: 0.001, minTier: 2 },
  { id: "reit_unit", ko: "소형 리츠 (REIT)", en: "Commercial REIT", base: 1000000, sigma: 0.03, kappa: 0.15, fee: 0.02, yieldRate: 0.0035, minTier: 3 }
];

const EVENTS = [
  {
    id: "evt_goshiwon_manager",
    minDay: 2,
    titleKo: "고시원 총무의 귀띔",
    titleEn: "Goshiwon Manager's Tip",
    descKo: "인근 고시원 총무가 '단정히 씻고 오면 입주 우선권을 주겠다'고 말한다.",
    descEn: "A local Goshiwon manager offers priority rooming if you show up clean.",
    choices: [
      { labelKo: "세면 후 정중히 인사한다 (AP 3)", labelEn: "Wash up & greet (3 AP)", ap: 3, hyg: 20, rep: 5, men: 5, setFlags: ["helped_goshiwon_mgr"], msgKo: "위생+20, 평판+5 (인연 기록됨)", msgEn: "+20 Hygiene, +5 Rep (Flagged)" },
      { labelKo: "당장 폐지를 줍는다 (+₩5,000)", labelEn: "Collect scrap instead (+₩5,000)", ap: 0, cash: 5000, hyg: -5, msgKo: "빈 병 수거 +₩5,000", msgEn: "Scrap +₩5,000" }
    ]
  },
  {
    id: "evt_used_laptop",
    minDay: 3,
    titleKo: "고물상 앞 고장난 노트북",
    titleEn: "Broken Laptop at Scrapyard",
    descKo: "전원만 안 들어오는 노트북이 ₩30,000에 나왔다. IT 지식이 높으면 부품을 감별할 수 있다.",
    descEn: "A broken laptop costs ₩30,000. Higher IT knowledge helps spot working parts.",
    choices: [
      { labelKo: "부품 감별 후 매입 (AP 2, ₩30,000)", labelEn: "Inspect & buy (2 AP, ₩30,000)", ap: 2, reqCash: 30000, cash: -30000, itCheck: 10, bonusCash: 95000, rep: 3, msgKo: "부품 감별 성공! +₩95,000", msgEn: "Parts resold! +₩95,000", failMsgKo: "침수품이었다 (-₩30,000)", failMsgEn: "Water damaged (-₩30,000)" },
      { labelKo: "불확실한 거래는 거른다 (+판단력 1)", labelEn: "Pass & save risk (+1 Judg)", ap: 0, judg: 1, msgKo: "판단력+1", msgEn: "+1 Judgment" }
    ]
  },
  {
    id: "evt_loan_shark",
    minDay: 4,
    titleKo: "무심사 급전 전단지",
    titleEn: "No-Check Instant Loan Flyer",
    descKo: "'신용불량 OK, 당일 ₩500,000 입금' 전단지가 눈에 띈다.",
    descEn: "'Bad credit OK, ₩500,000 cash today' flyer catches your eye.",
    choices: [
      { labelKo: "유혹을 뿌리친다 (+판단력 2)", labelEn: "Resist predatory loan (+2 Judg)", ap: 0, judg: 2, men: 5, msgKo: "판단력+2, 정신력+5", msgEn: "+2 Judgment, +5 Mental" },
      { labelKo: "급전을 빌린다 (+₩500,000 / 부채 +₩700,000)", labelEn: "Borrow (+₩500,000 / Debt +₩700,000)", ap: 0, cash: 500000, debt: 700000, cred: -40, judg: -3, setFlags: ["took_loan_shark"], msgKo: "현금 +₩500,000 / 부채 +₩700,000", msgEn: "Cash +₩500,000 / Debt +₩700,000" }
    ]
  },
  {
    id: "evt_viral_clip",
    minDay: 5,
    titleKo: "거리 인터뷰 카메라 포착",
    titleEn: "Street Interview Camera",
    descKo: "숏폼 크리에이터가 현대 사회 생존법에 대해 짧은 인터뷰를 요청했다.",
    descEn: "A short-form creator asks for a quick street interview on survival.",
    choices: [
      { labelKo: "재치 있게 응한다 (AP 2, 평판+12, 미디어+5)", labelEn: "Join interview (2 AP, +12 Rep, +5 Media)", ap: 2, rep: 12, media: 5, men: 5, setFlags: ["viral_interview"], msgKo: "클립 확산! 평판+12, 미디어+5", msgEn: "Clip trended! +12 Rep, +5 Media" },
      { labelKo: "조용히 피한다 (+정신력 3)", labelEn: "Decline politely (+3 Mental)", ap: 0, men: 3, msgKo: "정신력+3", msgEn: "+3 Mental" }
    ]
  },
  {
    id: "evt_fake_coin_group",
    minDay: 7,
    titleKo: "메신저 '원금 3배 보장' 리딩방",
    titleEn: "'3x Guaranteed' Signal Group",
    descKo: "오늘만 입장 가능하다는 익명 투자방 초대가 왔다.",
    descEn: "An anonymous chat promises 3x guaranteed crypto returns today only.",
    choices: [
      { labelKo: "사기 패턴을 간파하고 차단 (+판단력 3)", labelEn: "Spot scam & block (+3 Judg)", ap: 0, judg: 3, msgKo: "사기 차단! 판단력+3", msgEn: "Blocked scam! +3 Judg" },
      { labelKo: "₩100,000만 시험 삼아 넣어본다", labelEn: "Risk ₩100,000", ap: 1, reqCash: 100000, cash: -100000, men: -15, msgKo: "전형적 피싱 사기였다 (-₩100,000)", msgEn: "Scam vanished (-₩100,000)" }
    ]
  },
  {
    id: "evt_goshiwon_followup", chance: 0.7,
    minDay: 6,
    reqFlags: ["helped_goshiwon_mgr"],
    titleKo: "[나비효과] 고시원 총무의 건물주 소개",
    titleEn: "[Butterfly Effect] Landlord Introduction",
    descKo: "과거 총무에게 남긴 좋은 인상 덕분에 건물주가 관리 보조 일감을 제안합니다.",
    descEn: "Your earlier good impression led the landlord to offer a paid helper gig.",
    choices: [
      { labelKo: "관리 보조를 수락한다 (AP 3, +₩120,000, 평판+10)", labelEn: "Accept gig (3 AP, +₩120,000, +10 Rep)", ap: 3, cash: 120000, rep: 10, msgKo: "신뢰가 돈이 되었다! +₩120,000", msgEn: "Trust paid off! +₩120,000" }
    ]
  },
  {
    id: "evt_viral_scout", chance: 0.7,
    minDay: 8,
    reqFlags: ["viral_interview"],
    titleKo: "[나비효과] 1인 미디어 스카우트 DM",
    titleEn: "[Butterfly Effect] Creator Scout DM",
    descKo: "거리 인터뷰 클립을 본 소형 MCN이 채널 제작비 지원을 제안했습니다.",
    descEn: "A boutique MCN saw your interview clip and offers seed channel support.",
    choices: [
      { labelKo: "채널 기획을 시작한다 (AP 3, +₩100,000, 미디어+15)", labelEn: "Start channel (3 AP, +₩100,000, +15 Media)", ap: 3, cash: 100000, media: 15, rep: 10, msgKo: "미디어 레버리지 발판 확보!", msgEn: "Media leverage unlocked!" }
    ]
  },
  {
    id: "evt_loan_collector",
    minDay: 7,
    reqFlags: ["took_loan_shark"],
    titleKo: "[나비효과] 사채 추심 경고장",
    titleEn: "[Butterfly Effect] Debt Collector Warning",
    descKo: "빌린 급전의 이자가 불어나며 추심 압박이 들어왔습니다.",
    descEn: "Interest on the instant loan is compounding fast.",
    choices: [
      { labelKo: "이자 ₩150,000을 막는다", labelEn: "Pay ₩150,000", ap: 0, reqCash: 150000, cash: -150000, men: -5, msgKo: "급한 불을 껐다 (-₩150,000)", msgEn: "Paid interest (-₩150,000)" },
      { labelKo: "무료 법률구조 상담으로 감면받는다 (AP 3)", labelEn: "Free legal aid (3 AP)", ap: 3, debt: -200000, judg: 3, men: -10, msgKo: "불법 고금리 조정! 부채 -₩200,000", msgEn: "Illegal debt cut by ₩200,000!" }
    ]
  },
  {
    id: "evt_subway_wallet",
    minDay: 2,
    titleKo: "지하철 역사 앞 떨어진 지갑",
    titleEn: "Dropped Wallet at Subway",
    descKo: "현금 ₩80,000과 신분증이 든 지갑이 떨어져 있습니다.",
    descEn: "A wallet with ₩80,000 and an ID lies near the exit.",
    choices: [
      { labelKo: "역무실에 신고한다 (AP 1, 평판+8, 신용+10)", labelEn: "Turn in (1 AP, +8 Rep, +10 Cred)", ap: 1, rep: 8, cred: 10, judg: 1, setFlags: ["returned_wallet"], msgKo: "정직한 선택! 평판+8, 신용+10", msgEn: "Honest choice! +8 Rep, +10 Credit" },
      { labelKo: "현금만 챙긴다 (+₩80,000, 평판-5)", labelEn: "Pocket cash (+₩80,000, -5 Rep)", ap: 0, cash: 80000, men: -10, rep: -5, msgKo: "현금 +₩80,000 (찜찜함)", msgEn: "Took ₩80,000" }
    ]
  },
  {
    id: "evt_wallet_owner_reunion", chance: 0.6,
    minDay: 9,
    reqFlags: ["returned_wallet"],
    titleKo: "[나비효과] 지갑 주인의 IT 외주 제안",
    titleEn: "[Butterfly Effect] Wallet Owner's Gig",
    descKo: "과거 지갑을 찾아준 직장인이 중견 IT기업 인사 담당자였습니다.",
    descEn: "The wallet owner is an HR lead at an IT firm.",
    choices: [
      { labelKo: "단기 데이터 외주 수락 (AP 3, +₩180,000, IT+5)", labelEn: "Take gig (3 AP, +₩180,000, +5 IT)", ap: 3, cash: 180000, rep: 8, msgKo: "정직의 보답! +₩180,000", msgEn: "Honesty paid off! +₩180,000" }
    ]
  },
  {
    id: "evt_hackathon_invite",
    minDay: 10,
    titleKo: "주말 인디 해커톤 참가",
    titleEn: "Weekend Indie Hackathon",
    descKo: "48시간 프로토타입 경진대회가 열립니다.",
    descEn: "A 48-hour prototype hackathon is open.",
    choices: [
      { labelKo: "밤새 도전한다 (AP 6, 체력-30, +₩250,000)", labelEn: "Code all night (6 AP, +₩250,000)", ap: 6, stam: -30, cash: 250000, rep: 10, setFlags: ["hackathon_finisher"], msgKo: "입상 상금 +₩250,000!", msgEn: "Hackathon prize +₩250,000!" },
      { labelKo: "참관만 한다 (AP 2, 평판+4)", labelEn: "Spectate (2 AP, +4 Rep)", ap: 2, rep: 4, msgKo: "인맥 확장 +4 평판", msgEn: "Networked (+4 Rep)" }
    ]
  },
  {
    id: "evt_hidden_sponsorship",
    minDay: 12,
    reqFlags: ["viral_interview"],
    titleKo: "[나비효과] 고액 '뒷광고' 협찬 제의",
    titleEn: "[Butterfly Effect] Undisclosed Promo Offer",
    descKo: "미검증 코인이 표기 없는 홍보 영상에 ₩1,200,000을 제안합니다.",
    descEn: "Unverified token offers ₩1,200,000 for undisclosed promo.",
    choices: [
      { labelKo: "거절하고 폭로한다 (AP 2, 평판+18, 판단력+4)", labelEn: "Reject & warn (+18 Rep, +4 Judg)", ap: 2, rep: 18, judg: 4, setFlags: ["integrity_creator"], msgKo: "두터운 신뢰 확보!", msgEn: "Earned deep trust!" },
      { labelKo: "협찬비를 받는다 (+₩1,200,000, 평판-25)", labelEn: "Take cash (+₩1,200,000, -25 Rep)", ap: 1, cash: 1200000, rep: -25, cred: -30, setFlags: ["sold_out_promo"], msgKo: "현금 +₩1,200,000 / 평판 추락", msgEn: "Cash gained, reputation dropped" }
    ]
  },
  {
    id: "evt_burnout_warning", when: (s) => s.stamina < 30 || s.mental < 30,
    minDay: 11,
    titleKo: "만성 피로와 번아웃 신호",
    titleEn: "Burnout Warning",
    descKo: "연일 무리한 노동으로 몸이 한계를 호소합니다.",
    descEn: "Relentless hustle is taking a toll on your health.",
    choices: [
      { labelKo: "쉬며 회복한다 (AP 3, ₩30,000)", labelEn: "Rest (3 AP, ₩30,000)", ap: 3, reqCash: 30000, cash: -30000, stam: 35, men: 25, msgKo: "컨디션 회복!", msgEn: "Recovered!" },
      { labelKo: "버티고 계속 달린다 (체력-20, 정신-15)", labelEn: "Push through (-20 Stam, -15 Men)", ap: 0, stam: -20, men: -15, msgKo: "건강이 깎였다.", msgEn: "Lost health." }
    ]
  },
  {
    id: "evt_foreman_scout",
    minDay: 6,
    titleKo: "일용직 반장의 팀원 스카우트",
    titleEn: "Foreman's Crew Offer",
    descKo: "현장 반장이 고정 인력 팀 합류를 제안합니다.",
    descEn: "Site foreman offers a steady crew spot.",
    choices: [
      { labelKo: "고정 팀원으로 합류 (AP 6, +₩180,000, 체력-35)", labelEn: "Join crew (6 AP, +₩180,000)", ap: 6, cash: 180000, stam: -35, rep: 5, setFlags: ["joined_labor_crew"], msgKo: "고된 하루! +₩180,000", msgEn: "Tough shift! +₩180,000" },
      { labelKo: "체력을 아낀다", labelEn: "Save energy", ap: 0, men: 5, msgKo: "장기전을 위해 휴식", msgEn: "Saved energy" }
    ]
  },
  {
    id: "evt_labor_crew_lead",
    minDay: 17,
    reqFlags: ["joined_labor_crew"],
    titleKo: "[나비효과] 소규모 철거 도급 제안",
    titleEn: "[Butterfly Effect] Subcontract Lead",
    descKo: "성실함을 인정받아 도급 팀장 역할을 제안받았습니다.",
    descEn: "Offered a small subcontract lead role.",
    choices: [
      { labelKo: "도급 계약을 맡는다 (AP 6, +₩650,000, 평판+12)", labelEn: "Lead subcontract (+₩650,000)", ap: 6, cash: 650000, stam: -30, rep: 12, msgKo: "도급 수익 +₩650,000!", msgEn: "Subcontract +₩650,000!" }
    ]
  },
  {
    id: "evt_saas_server_spike", when: (s) => s.ownedAssets.includes("micro_saas"),
    minDay: 14,
    reqFlags: ["hackathon_finisher"],
    titleKo: "[나비효과] 해커톤 동기의 B2B 연결",
    titleEn: "[Butterfly Effect] B2B Client Referral",
    descKo: "해커톤 동료가 기업 고객에게 당신의 툴을 추천했습니다.",
    descEn: "Hackathon peer referred a B2B client.",
    choices: [
      { labelKo: "B2B 연간 계약 (AP 3, +₩900,000, 평판+12)", labelEn: "Close B2B deal (+₩900,000)", ap: 3, cash: 900000, rep: 12, judg: 3, msgKo: "첫 B2B 계약 +₩900,000!", msgEn: "Closed B2B +₩900,000!" }
    ]
  },
  {
    id: "evt_integrity_brand_deal", chance: 0.5,
    minDay: 19,
    reqFlags: ["integrity_creator"],
    titleKo: "[나비효과] 핀테크 공식 앰배서더 제안",
    titleEn: "[Butterfly Effect] Fintech Ambassador",
    descKo: "정직한 평판 덕분에 대형 핀테크 기업이 공식 캠페인을 제안했습니다.",
    descEn: "Major fintech offers official campaign.",
    choices: [
      { labelKo: "공식 계약 체결 (AP 3, +₩2,500,000, 평판+20)", labelEn: "Sign deal (+₩2,500,000)", ap: 3, cash: 2500000, rep: 20, msgKo: "평판 복리 +₩2,500,000!", msgEn: "Campaign +₩2,500,000!" }
    ]
  },
  {
    id: "evt_sold_out_lawsuit", chance: 0.6,
    minDay: 19,
    reqFlags: ["sold_out_promo"],
    titleKo: "[나비효과] 홍보 코인 러그풀 과징금",
    titleEn: "[Butterfly Effect] Promo Rug-Pull Fine",
    descKo: "과거 뒷광고 코인이 먹튀를 일으켜 과징금 압박을 받습니다.",
    descEn: "Promoted token vanished; fine demanded.",
    choices: [
      { labelKo: "합의금 납부 (-₩1,500,000, 평판-15)", labelEn: "Pay fine (-₩1,500,000)", ap: 3, cash: -1500000, rep: -15, cred: -40, msgKo: "과징금 -₩1,500,000", msgEn: "Paid fine -₩1,500,000" }
    ]
  },
  {
    id: "evt_tax_audit_shock",
    minDay: 15,
    titleKo: "[돌발] 급작스러운 세무 소명 요청",
    titleEn: "[Black Swan] Tax Audit Notice",
    descKo: "늘어난 부업·투자 수익에 대해 세무 소명 자료를 요청받았습니다.",
    descEn: "Tax office requested income documentation.",
    choices: [
      { labelKo: "세무 지식으로 정식 소명 (AP 3, 판단력+2)", labelEn: "Formal response (3 AP, +2 Judg)", ap: 3, judg: 2, rep: 5, msgKo: "가산세 없이 소명 완료!", msgEn: "Cleared audit cleanly!" },
      { labelKo: "지연 가산세 납부 (-₩300,000)", labelEn: "Pay penalty (-₩300,000)", ap: 0, reqCash: 300000, cash: -300000, cred: -20, msgKo: "가산세 -₩300,000", msgEn: "Paid ₩300,000 penalty" }
    ]
  },
  {
    id: "evt_art_auction_networking",
    minDay: 16,
    titleKo: "신진 작가 자선 경매 & 문화 살롱",
    titleEn: "Charity Art Auction & Salon",
    descKo: "상류층 커뮤니티의 자선 경매 초대장이 도착했습니다.",
    descEn: "Invitation to a charity art auction arrived.",
    choices: [
      { labelKo: "참석해 교양을 쌓는다 (AP 3, ₩200,000)", labelEn: "Attend (3 AP, ₩200,000)", ap: 3, reqCash: 200000, cash: -200000, rep: 15, judg: 3, setFlags: ["salon_insider"], msgKo: "살롱 인맥 확보!", msgEn: "Joined salon insiders!" },
      { labelKo: "시장 분석에 집중한다 (+판단력 2)", labelEn: "Analyze markets (+2 Judg)", ap: 0, judg: 2, msgKo: "판단력+2", msgEn: "+2 Judgment" }
    ]
  },
  {
    id: "evt_macro_insider_brief",
    minDay: 22,
    reqFlags: ["salon_insider"],
    titleKo: "[나비효과] 살롱 인맥의 거시 브리핑",
    titleEn: "[Butterfly Effect] Salon Macro Briefing",
    descKo: "경매에서 만난 애널리스트가 유동성 흐름 인사이트를 나눕니다.",
    descEn: "Salon analyst shares macro liquidity briefing.",
    choices: [
      { labelKo: "인사이트 학습 (AP 3, 판단력+8)", labelEn: "Study briefing (3 AP, +8 Judg)", ap: 3, judg: 8, msgKo: "판단력+8 상승!", msgEn: "+8 Judgment!" }
    ]
  },
  {
    id: "evt_free_clinic_checkup", when: (s) => s.stamina < 60,
    minDay: 13,
    titleKo: "보건소 무료 건강검진",
    titleEn: "Free Public Health Checkup",
    descKo: "지역 보건소에서 무료 기초 검진과 영양제를 지원합니다.",
    descEn: "Public clinic offers free checkup and vitamins.",
    choices: [
      { labelKo: "검진을 받는다 (AP 2, 체력+30, 정신+10)", labelEn: "Get checkup (+30 Stam, +10 Men)", ap: 2, stam: 30, men: 10, msgKo: "체력+30, 정신+10 회복", msgEn: "+30 Stam, +10 Men" }
    ]
  },
  {
    id: "evt_family_remittance",
    minDay: 20,
    titleKo: "옛 지인의 급한 병원비 부탁",
    titleEn: "Old Friend's Hospital Plea",
    descKo: "과거 도움을 주었던 지인이 ₩300,000을 급히 부탁합니다.",
    descEn: "An old friend asks for ₩300,000 for hospital bills.",
    choices: [
      { labelKo: "조건 없이 돕는다 (-₩300,000, 평판+10)", labelEn: "Help (-₩300,000, +10 Rep)", ap: 0, reqCash: 300000, cash: -300000, rep: 10, men: 15, setFlags: ["helped_old_friend"], msgKo: "인간적 품위를 지켰다.", msgEn: "Helped old friend." },
      { labelKo: "자본을 지키기 위해 거절한다", labelEn: "Decline", ap: 0, men: -10, judg: 1, msgKo: "자본 방어", msgEn: "Protected cash" }
    ]
  },
  {
    id: "evt_friend_gratitude", chance: 0.6,
    minDay: 26,
    reqFlags: ["helped_old_friend"],
    titleKo: "[나비효과] 지인의 진심 어린 보답",
    titleEn: "[Butterfly Effect] Friend's Gratitude",
    descKo: "회복한 지인이 원금과 사례금, 상가 매물 정보를 전합니다.",
    descEn: "Recovered friend repays with gratitude and tips.",
    choices: [
      { labelKo: "보답을 받는다 (+₩500,000, 판단력+5)", labelEn: "Accept (+₩500,000, +5 Judg)", ap: 0, cash: 500000, judg: 5, rep: 10, msgKo: "신뢰의 보답 +₩500,000!", msgEn: "Repaid +₩500,000!" }
    ]
  },
  {
    id: "evt_library_mentor",
    minDay: 4,
    titleKo: "도서관 옆자리 은퇴 교수의 메모",
    titleEn: "Retired Professor's Note",
    descKo: "도서관 노교수가 추천 도서 목록과 복리 조언을 건넵니다.",
    descEn: "A retired professor hands you a reading list.",
    choices: [
      { labelKo: "정독하고 복리 원리 정리 (AP 3, 경제+6, 판단+3)", labelEn: "Read deeply (+6 Econ, +3 Judg)", ap: 3, econ: 6, judg: 3, setFlags: ["met_library_mentor"], msgKo: "복리 원리 체득!", msgEn: "Learned compounding!" },
      { labelKo: "인사만 하고 일하러 간다 (+평판 2)", labelEn: "Greet (+2 Rep)", ap: 0, rep: 2, msgKo: "가볍게 인사", msgEn: "Polite greeting" }
    ]
  },
  {
    id: "evt_mentor_book_club",
    minDay: 15,
    reqFlags: ["met_library_mentor"],
    titleKo: "[나비효과] 은퇴 교수의 비공개 투자 스터디",
    titleEn: "[Butterfly Effect] Professor's Study Group",
    descKo: "도서관 노교수가 실전 투자자 스터디에 초대했습니다.",
    descEn: "Professor invites you to an investor study group.",
    choices: [
      { labelKo: "참석해 토론한다 (AP 3, 판단+6, 경제+8)", labelEn: "Join (+6 Judg, +8 Econ)", ap: 3, judg: 6, econ: 8, rep: 8, msgKo: "고급 투자 안목 획득!", msgEn: "Gained sharp judgment!" }
    ]
  },
  {
    id: "evt_kiosk_franchise_offer", when: (s) => s.ownedAssets.includes("kiosk"),
    minDay: 24,
    titleKo: "무인 매장 가맹 문의 쇄도",
    titleEn: "Unmanned Shop Franchise Inquiries",
    descKo: "예비 창업자들이 가맹 모델 오픈을 요청합니다.",
    descEn: "Aspiring owners ask to franchise your model.",
    choices: [
      { labelKo: "가맹비를 받는다 (AP 6, +₩3,000,000)", labelEn: "Franchise (+₩3,000,000)", ap: 6, cash: 3000000, rep: 15, setFlags: ["franchise_owner"], msgKo: "가맹 레버리지 +₩3,000,000!", msgEn: "Franchise +₩3,000,000!" },
      { labelKo: "직영 원칙 고수 (+판단 4)", labelEn: "Direct ops (+4 Judg)", ap: 0, judg: 4, rep: 5, msgKo: "품질 원칙 유지", msgEn: "Protected quality" }
    ]
  },
  {
    id: "evt_franchise_recall",
    minDay: 32,
    reqFlags: ["franchise_owner"],
    titleKo: "[나비효과] 가맹점 위생·AS 클레임",
    titleEn: "[Butterfly Effect] Franchise Claim",
    descKo: "일부 가맹점 관리 소홀로 브랜드 타격이 옵니다.",
    descEn: "Neglect at a branch hurts your brand.",
    choices: [
      { labelKo: "본사 비용으로 긴급 보수 (-₩1,200,000, 평판+10)", labelEn: "Fix (-₩1,200,000, +10 Rep)", ap: 3, reqCash: 1200000, cash: -1200000, rep: 10, msgKo: "책임감 있는 수습!", msgEn: "Crisis resolved!" },
      { labelKo: "점주 책임으로 돌린다 (평판-20)", labelEn: "Blame branch (-20 Rep)", ap: 0, rep: -20, men: -10, msgKo: "여론 악화", msgEn: "Backlash" }
    ]
  },
  {
    id: "evt_opensource_bounty",
    minDay: 12,
    titleKo: "오픈소스 보안 버그 바운티",
    titleEn: "Open-Source Bug Bounty",
    descKo: "유명 라이브러리의 치명적 버그에 현상금이 걸렸습니다.",
    descEn: "Critical bug bounty is open.",
    choices: [
      { labelKo: "패치 제출 (AP 6, +₩800,000)", labelEn: "Submit patch (+₩800,000)", ap: 6, cash: 800000, stam: -25, rep: 12, msgKo: "바운티 +₩800,000!", msgEn: "Bounty +₩800,000!" },
      { labelKo: "건강 우선 패스 (+체력 10)", labelEn: "Rest (+10 Stam)", ap: 0, stam: 10, msgKo: "컨디션 보호", msgEn: "Saved stamina" }
    ]
  },
  {
    id: "evt_shortform_copyright", when: (s) => s.ownedAssets.includes("vlog"),
    minDay: 16,
    titleKo: "채널 성장통: 저작권 클레임",
    titleEn: "Copyright Claim Warning",
    descKo: "과거 영상 배경음에 저작권 클레임이 들어왔습니다.",
    descEn: "Older video audio triggered a copyright claim.",
    choices: [
      { labelKo: "정식 라이선스 교체 (AP 2, ₩100,000)", labelEn: "Replace (-₩100,000)", ap: 2, reqCash: 100000, cash: -100000, judg: 3, msgKo: "저작권 리스크 해소", msgEn: "Cleared copyright" }
    ]
  },
  {
    id: "evt_angel_syndicate_pitch",
    minDay: 28,
    titleKo: "유망 AI 스타트업 시드 라운드",
    titleEn: "Startup Seed Round Invite",
    descKo: "검증된 초기 팀이 지분 2%를 ₩5,000,000에 제안합니다.",
    descEn: "Early team offers 2% equity for ₩5,000,000.",
    choices: [
      { labelKo: "시드 투자 참여 (-₩5,000,000)", labelEn: "Invest (-₩5,000,000)", ap: 3, reqCash: 5000000, cash: -5000000, rep: 15, setFlags: ["seed_angel_investor"], msgKo: "스타트업 지분 확보!", msgEn: "Acquired equity!" },
      { labelKo: "유동성 보류 (+판단 2)", labelEn: "Hold (+2 Judg)", ap: 0, judg: 2, msgKo: "현금 방어", msgEn: "Held cash" }
    ]
  },
  {
    id: "evt_seed_exit_dividend",
    minDay: 40,
    reqFlags: ["seed_angel_investor"],
    titleKo: "[나비효과] 시드 스타트업 시리즈 A 엑시트!",
    titleEn: "[Butterfly Effect] Series A Exit!",
    descKo: "투자했던 스타트업의 구주 매각 기회가 왔습니다.",
    descEn: "Secondary exit opportunity arrived.",
    choices: [
      { labelKo: "지분 매각 (+₩18,000,000)", labelEn: "Exit (+₩18,000,000)", ap: 2, cash: 18000000, rep: 20, msgKo: "지분 복리 +₩18,000,000!", msgEn: "Exit +₩18,000,000!" }
    ]
  },
  {
    id: "evt_charity_scholarship",
    minDay: 35,
    titleKo: "취약계층 청년 장학금 기부",
    titleEn: "Youth Scholarship Donation",
    descKo: "바닥에서 시작하는 청년들을 위한 장학 기금에 초대받았습니다.",
    descEn: "Invited to fund youth scholarships.",
    choices: [
      { labelKo: "₩2,000,000 기부 (평판+25, 정신+20)", labelEn: "Donate ₩2M (+25 Rep)", ap: 1, reqCash: 2000000, cash: -2000000, rep: 25, men: 20, msgKo: "선순환의 시작!", msgEn: "Virtuous cycle!" },
      { labelKo: "다음 기회로 미룬다", labelEn: "Defer", ap: 0, msgKo: "기부 보류", msgEn: "Deferred" }
    ]
  },
  {
    id: "evt_magazine_cover", when: (s) => calcNetWorth() >= 30000000,
    minDay: 42,
    titleKo: "경제지 '자수성가 인물' 표지 인터뷰",
    titleEn: "Business Magazine Cover",
    descKo: "경제지가 당신의 여정을 표지로 실으려 합니다.",
    descEn: "Business magazine features your journey.",
    choices: [
      { labelKo: "인터뷰 응함 (AP 3, 평판+30)", labelEn: "Accept (+30 Rep)", ap: 3, rep: 30, men: 15, msgKo: "표지 모델 등극!", msgEn: "Featured on cover!" }
    ]
  },
  {
    id: "evt_realestate_crash_test",
    minDay: 30,
    titleKo: "[돌발] 금리 급등 및 시장 조정",
    titleEn: "[Black Swan] Rate Hike Shock",
    descKo: "갑작스러운 금리 인상으로 유동성이 얼어붙습니다.",
    descEn: "Sudden rate hikes freeze liquidity.",
    choices: [
      { labelKo: "현금으로 방어 (-₩1,000,000, 판단+4)", labelEn: "Defend (-₩1M, +4 Judg)", ap: 2, reqCash: 1000000, cash: -1000000, judg: 4, msgKo: "유동성 방어 성공", msgEn: "Defended liquidity" },
      { labelKo: "신용으로 버틴다 (신용-40, 정신-15)", labelEn: "Absorb (-40 Cred)", ap: 0, cred: -40, men: -15, msgKo: "신용 하락", msgEn: "Credit dropped" }
    ]
  },
  {
    id: "evt_sleep_deprivation", when: (s) => s.stamina < 35,
    minDay: 25,
    titleKo: "수면 부족과 판단력 저하 경고",
    titleEn: "Sleep Deprivation Warning",
    descKo: "연속 야간 작업으로 집중력이 떨어지고 있습니다.",
    descEn: "Late-night grinds are hurting focus.",
    choices: [
      { labelKo: "하루 푹 잔다 (AP 6, 체력+40, 정신+20)", labelEn: "Sleep well (+40 Stam)", ap: 6, stam: 40, men: 20, msgKo: "맑은 정신 회복!", msgEn: "Restored focus!" },
      { labelKo: "카페인으로 버틴다 (판단-2)", labelEn: "Caffeine (-2 Judg)", ap: 0, judg: -2, men: -8, msgKo: "판단력 저하", msgEn: "Judgment dulled" }
    ]
  },
  {
    id: "evt_convenience_vip",
    minDay: 6,
    titleKo: "편의점 점주의 긴급 대타 요청",
    titleEn: "Urgent Store Shift Request",
    descKo: "근처 편의점 야간 알바가 펑크가 났습니다. 단정한 상태면 보너스를 받습니다.",
    descEn: "Nearby store needs an urgent night shift.",
    choices: [
      { labelKo: "긴급 대타 (AP 3, 위생≥35, +₩55,000)", labelEn: "Take shift (3 AP, +₩55,000)", ap: 3, cash: 55000, stam: -20, rep: 6, msgKo: "보너스 +₩55,000!", msgEn: "Bonus +₩55,000!" },
      { labelKo: "체력을 아낀다 (+체력 10)", labelEn: "Save stamina (+10 Stam)", ap: 0, stam: 10, msgKo: "휴식 선택", msgEn: "Rested" }
    ]
  },
  {
    id: "evt_tax_seminar",
    minDay: 8,
    titleKo: "구청 무료 창업·세무 특강",
    titleEn: "Free Startup & Tax Seminar",
    descKo: "지역 센터에서 무료 세무·사업자 특강을 엽니다.",
    descEn: "Free local seminar covers taxes and business.",
    choices: [
      { labelKo: "수강한다 (AP 3, 경제+8, 판단+4, 신용+15)", labelEn: "Attend (3 AP, +8 Econ, +4 Judg)", ap: 3, econ: 8, judg: 4, cred: 15, msgKo: "절세/사업 이해 +신용15", msgEn: "Learned tax basics!" },
      { labelKo: "건너뛴다", labelEn: "Skip", ap: 0, msgKo: "특강 스킵", msgEn: "Skipped" }
    ]
  },
  {
    id: "evt_angel_coffee",
    minDay: 10,
    titleKo: "초기 투자자의 커피 챗 제안",
    titleEn: "Early Investor Coffee Chat",
    descKo: "엔젤 투자자가 당신의 성실함을 보고 커피 챗을 제안했습니다.",
    descEn: "An angel investor asks for a coffee chat.",
    choices: [
      { labelKo: "미팅에 나간다 (AP 3, +₩300,000, 평판+15)", labelEn: "Pitch (3 AP, +₩300,000, +15 Rep)", ap: 3, cash: 300000, rep: 15, judg: 2, msgKo: "파일럿 지원금 +₩300,000!", msgEn: "Secured ₩300,000 grant!" },
      { labelKo: "정중히 미룬다 (+평판 3)", labelEn: "Defer (+3 Rep)", ap: 0, rep: 3, msgKo: "좋은 인상 유지", msgEn: "Left humble impression" }
    ]
  },
  {
    id: "evt_partner_dispute", when: (s) => s.ownedAssets.length > 0,
    minDay: 18,
    titleKo: "[돌발] 동업자 지분 배분 갈등",
    titleEn: "[Black Swan] Partner Equity Dispute",
    descKo: "초기 인력이 예상보다 큰 지분 정산을 요구합니다.",
    descEn: "Early collaborator demands larger equity.",
    choices: [
      { labelKo: "원칙대로 합의금 지급 (-₩500,000, 평판+15)", labelEn: "Settle (-₩500,000, +15 Rep)", ap: 2, reqCash: 500000, cash: -500000, rep: 15, judg: 3, msgKo: "깔끔한 정산!", msgEn: "Clean settlement!" },
      { labelKo: "결렬 후 독자 노선 (평판-15)", labelEn: "Walk away (-15 Rep)", ap: 0, rep: -15, men: -10, msgKo: "평판 하락", msgEn: "Lost reputation" }
    ]
  },
  {
    id: "evt_podcast_guest",
    minDay: 21,
    titleKo: "경제 팟캐스트 게스트 출연",
    titleEn: "Finance Podcast Guest",
    descKo: "중소형 경제 팟캐스트에서 생존 경제 주제의 게스트를 요청합니다.",
    descEn: "Finance podcast invites you to speak.",
    choices: [
      { labelKo: "출연 (AP 3, 평판+15, 미디어+8)", labelEn: "Appear (+15 Rep, +8 Media)", ap: 3, rep: 15, media: 8, msgKo: "호응 획득!", msgEn: "Resonated!" },
      { labelKo: "거절 (+정신 4)", labelEn: "Decline (+4 Men)", ap: 0, men: 4, msgKo: "휴식", msgEn: "Saved energy" }
    ]
  },
  {
    id: "evt_emergency_hospital", when: (s) => s.stamina < 25 || s.hygiene < 20,
    minDay: 14,
    titleKo: "갑작스러운 고열과 응급실",
    titleEn: "Sudden Fever & ER",
    descKo: "피로 누적으로 고열이 발생했습니다.",
    descEn: "Accumulated fatigue triggered a fever.",
    choices: [
      { labelKo: "진료 (-₩50,000, 체력+35)", labelEn: "Treat (-₩50,000, +35 Stam)", ap: 3, reqCash: 50000, cash: -50000, stam: 35, msgKo: "빠른 회복", msgEn: "Recovered" },
      { labelKo: "무료 보건소 (AP 6, 체력+20)", labelEn: "Free clinic (6 AP, +20 Stam)", ap: 6, stam: 20, msgKo: "무료 회복", msgEn: "Free recovery" }
    ]
  },
  {
    id: "evt_angel_co_invest",
    minDay: 34,
    titleKo: "한 대표의 공동 인수 제안",
    titleEn: "Co-Acquisition Deal",
    descKo: "저평가된 물류 자동화 업체를 함께 인수하자고 제안합니다.",
    descEn: "Proposes co-acquiring an undervalued firm.",
    choices: [
      { labelKo: "참여 (AP 6, -₩10,000,000)", labelEn: "Join (-₩10M)", ap: 6, reqCash: 10000000, cash: -10000000, rep: 25, setFlags: ["co_acquired_firm"], msgKo: "기업 지분 확보!", msgEn: "Co-acquired firm!" },
      { labelKo: "사양 (+판단 2)", labelEn: "Decline (+2 Judg)", ap: 0, judg: 2, msgKo: "리스크 관리", msgEn: "Conservative" }
    ]
  },
  {
    id: "evt_acquisition_ipo",
    minDay: 50,
    reqFlags: ["co_acquired_firm"],
    titleKo: "[나비효과] 공동 인수 기업 M&A 엑시트!",
    titleEn: "[Butterfly Effect] M&A Exit!",
    descKo: "인수했던 업체가 대형 유통사의 M&A 제안을 받아들였습니다.",
    descEn: "Your firm accepted a major M&A buyout!",
    choices: [
      { labelKo: "지분 매각 (+₩35,000,000)", labelEn: "Exit (+₩35M)", ap: 3, cash: 35000000, rep: 30, msgKo: "M&A 엑시트 +₩35,000,000!", msgEn: "M&A +₩35,000,000!" }
    ]
  },
  {
    id: "evt_ai_hype_bubble",
    minDay: 27,
    titleKo: "테마주 광풍과 FOMO 유혹",
    titleEn: "Market Mania & FOMO",
    descKo: "모두가 단기 급등주에 영끌하고 있습니다.",
    descEn: "Everyone is chasing hype assets.",
    choices: [
      { labelKo: "현금을 지킨다 (+판단 5)", labelEn: "Resist FOMO (+5 Judg)", ap: 0, judg: 5, men: 5, msgKo: "냉정한 판단력!", msgEn: "Cool judgment!" },
      { labelKo: "₩1,000,000 추격 매수", labelEn: "Chase ₩1M", ap: 1, reqCash: 1000000, cash: -600000, men: -10, msgKo: "고점 손절 -₩600,000", msgEn: "Lost ₩600,000" }
    ]
  },
  {
    id: "evt_volunteer_soup_kitchen",
    minDay: 23,
    titleKo: "무료 급식소 봉사 요청",
    titleEn: "Soup Kitchen Volunteer",
    descKo: "과거 신세 진 무료 급식소에서 일손을 구합니다.",
    descEn: "Soup kitchen needs weekend help.",
    choices: [
      { labelKo: "봉사 참여 (AP 3, 평판+12, 정신+20)", labelEn: "Volunteer (+12 Rep)", ap: 3, rep: 12, men: 20, msgKo: "초심 회복", msgEn: "Grounded" },
      { labelKo: "₩100,000 후원", labelEn: "Sponsor ₩100k", ap: 0, reqCash: 100000, cash: -100000, rep: 10, msgKo: "조용한 후원", msgEn: "Sponsored" }
    ]
  },
  {
    id: "evt_cyber_phishing_saas", when: (s) => s.ownedAssets.includes("micro_saas"),
    minDay: 29,
    titleKo: "[돌발] SaaS 관리자 피싱 공격",
    titleEn: "[Black Swan] Phishing Attack",
    descKo: "결제 모듈 사칭 피싱 메일이 도착했습니다.",
    descEn: "Phishing email targets your SaaS admin.",
    choices: [
      { labelKo: "2차 인증 차단 (AP 2, 판단+4)", labelEn: "Block (+4 Judg)", ap: 2, judg: 4, msgKo: "보안 방어 성공", msgEn: "Blocked breach" }
    ]
  },
  {
    id: "evt_global_conference", when: (s) => s.reputation >= 120,
    minDay: 38,
    titleKo: "글로벌 테크 컨퍼런스 패널",
    titleEn: "Global Tech Panel Invite",
    descKo: "해외 연사들과 함께하는 패널에 초청받았습니다.",
    descEn: "Invited to international speaker panel.",
    choices: [
      { labelKo: "무대 연설 (AP 6, 평판+25)", labelEn: "Speak (+25 Rep)", ap: 6, rep: 25, men: 10, msgKo: "글로벌 평판 상승!", msgEn: "Global rep!" }
    ]
  },
  {
    id: "evt_labor_union_fairness",
    minDay: 31,
    titleKo: "팀 성과급 배분 결정",
    titleEn: "Team Profit-Sharing",
    descKo: "초과 이익을 어떻게 나눌지 결정합니다.",
    descEn: "Decide how to share surge profits.",
    choices: [
      { labelKo: "성과급 지급 (-₩800,000, 평판+20)", labelEn: "Share (-₩800k, +20 Rep)", ap: 1, reqCash: 800000, cash: -800000, rep: 20, men: 10, msgKo: "팀 충성도 상승", msgEn: "Loyalty surged" },
      { labelKo: "사내 유보 (평판-8)", labelEn: "Retain (-8 Rep)", ap: 0, rep: -8, judg: 1, msgKo: "현금 유보", msgEn: "Retained cash" }
    ]
  },
  {
    id: "evt_legacy_foundation",
    minDay: 48,
    titleKo: "자립 청년 주거 재단 설립",
    titleEn: "Youth Housing Foundation",
    descKo: "도시 주거 빈곤 해결을 위한 재단 설립 제안이 옵니다.",
    descEn: "Invited to launch a housing foundation.",
    choices: [
      { labelKo: "재단 설립 (-₩10,000,000, 평판+40)", labelEn: "Launch (-₩10M, +40 Rep)", ap: 3, reqCash: 10000000, cash: -10000000, rep: 40, men: 30, setFlags: ["founded_charity"], msgKo: "새로운 사다리를 놓았다!", msgEn: "Built a new ladder!" }
    ]
  },
  {
    id: "evt_fx_dollar_surge",
    minDay: 28,
    titleKo: "글로벌 환율 급등 기회",
    titleEn: "FX Dollar Surge",
    descKo: "환율 급등으로 해외 결제 비중을 늘릴 기회입니다.",
    descEn: "FX spikes favor USD billing.",
    choices: [
      { labelKo: "해외 결제 확대 (AP 2, +₩450,000)", labelEn: "Expand USD (+₩450,000)", ap: 2, cash: 450000, judg: 2, msgKo: "환차익 +₩450,000!", msgEn: "FX +₩450,000!" }
    ]
  },
  {
    id: "evt_civic_policy_forum",
    minDay: 36,
    titleKo: "청년 주거 정책 공청회 패널",
    titleEn: "Civic Housing Forum",
    descKo: "시의회에서 주거 개선 공청회 패널을 요청했습니다.",
    descEn: "City council invites you to a policy forum.",
    choices: [
      { labelKo: "제언 참여 (AP 3, 평판+20)", labelEn: "Speak (+20 Rep)", ap: 3, rep: 20, men: 10, msgKo: "정책 제언 공감!", msgEn: "Earned support!" }
    ]
  },
  {
    id: "evt_family_marriage_talk",
    minDay: 44,
    titleKo: "인생의 동반자와의 미래 설계",
    titleEn: "Planning a Future Together",
    descKo: "소중한 인연과 함께 가정을 꾸릴지 고민합니다.",
    descEn: "Consider building a future together.",
    choices: [
      { labelKo: "신뢰 약속 (-₩2,000,000, 정신+30)", labelEn: "Commit (-₩2M, +30 Men)", ap: 3, reqCash: 2000000, cash: -2000000, men: 30, rep: 15, setFlags: ["family_committed"], msgKo: "든든한 동반자!", msgEn: "Lifelong partner!" },
      { labelKo: "커리어 집중 (+판단 2)", labelEn: "Focus (+2 Judg)", ap: 0, judg: 2, msgKo: "목표 집중", msgEn: "Focused" }
    ]
  },
  {
    id: "evt_patent_troll_lawsuit",
    minDay: 33,
    titleKo: "[돌발] 상표권 이의제기",
    titleEn: "[Black Swan] IP Challenge",
    descKo: "경쟁사가 유사 상표권으로 내용증명을 보냈습니다.",
    descEn: "Competitor sent a trademark challenge.",
    choices: [
      { labelKo: "정면 대응 (-₩600,000, 판단+4)", labelEn: "Defend (-₩600k, +4 Judg)", ap: 2, reqCash: 600000, cash: -600000, judg: 4, rep: 8, msgKo: "분쟁 종결!", msgEn: "Won IP dispute!" }
    ]
  },
  {
    id: "evt_algorithm_shadowban", when: (s) => s.ownedAssets.includes("vlog") || s.ownedAssets.includes("ebook_course"),
    minDay: 26,
    titleKo: "[돌발] 알고리즘 노출 급감",
    titleEn: "[Black Swan] Reach Drop",
    descKo: "플랫폼 정책 변경으로 노출이 절반 이하로 줄었습니다.",
    descEn: "Policy shift cut reach in half.",
    choices: [
      { labelKo: "직접 채널 분산 (AP 3, 미디어+10)", labelEn: "Direct channel (+10 Media)", ap: 3, media: 10, judg: 3, msgKo: "종속 리스크 완화", msgEn: "Reduced dependency" }
    ]
  },
  {
    id: "evt_mentor_retirement_gift",
    minDay: 45,
    reqFlags: ["met_library_mentor"],
    titleKo: "[나비효과] 은퇴 교수의 장서 기증",
    titleEn: "[Butterfly Effect] Professor's Library",
    descKo: "도서관 노교수가 평생 모은 고전 서적을 물려줍니다.",
    descEn: "Professor gifts his lifelong library.",
    choices: [
      { labelKo: "감사히 받는다 (경제+10, 판단+5)", labelEn: "Accept (+10 Econ, +5 Judg)", ap: 1, econ: 10, judg: 5, msgKo: "지적 복리 계승!", msgEn: "Inherited wisdom!" }
    ]
  },
  {
    id: "evt_vip_art_collection", when: (s) => getHousing().tier >= 3,
    minDay: 46,
    titleKo: "현대 미술 블루칩 경매",
    titleEn: "Bluechip Art Auction",
    descKo: "희귀 판화 작품이 경매에 나왔습니다.",
    descEn: "Rare modern print up for auction.",
    choices: [
      { labelKo: "낙찰 (-₩3,000,000, 평판+15)", labelEn: "Bid (-₩3M, +15 Rep)", ap: 2, reqCash: 3000000, cash: -3000000, rep: 15, men: 15, msgKo: "문화 자본 상승!", msgEn: "Culture elevated!" },
      { labelKo: "관람만 (+정신 5)", labelEn: "Admire (+5 Men)", ap: 0, men: 5, msgKo: "눈호강", msgEn: "Admired" }
    ]
  },
  {
    id: "evt_credit_rating_upgrade",
    minDay: 22,
    titleKo: "신용평가사 성실 상환 가점",
    titleEn: "Credit Positive Review",
    descKo: "연체 없는 이력이 신용등급에 반영됩니다.",
    descEn: "Clean history boosted credit.",
    choices: [
      { labelKo: "리포트 확인 (+신용 35)", labelEn: "Check (+35 Credit)", ap: 0, cred: 35, judg: 2, msgKo: "신용 +35!", msgEn: "Credit +35!" }
    ]
  },
  {
    id: "evt_health_marathon",
    minDay: 30,
    titleKo: "도시 하프 마라톤 완주",
    titleEn: "City Half-Marathon",
    descKo: "체력과 멘탈을 시험하는 마라톤 대회입니다.",
    descEn: "City half-marathon tests endurance.",
    choices: [
      { labelKo: "완주 도전 (AP 3, 체력-15, 정신+25)", labelEn: "Run (+25 Men)", ap: 3, stam: -15, men: 25, rep: 5, msgKo: "완주 성공!", msgEn: "Finished!" }
    ]
  },
  {
    id: "evt_documentary_offer", when: (s) => calcNetWorth() >= 50000000,
    minDay: 55,
    titleKo: "OTT 다큐멘터리 출연 제안",
    titleEn: "OTT Documentary Offer",
    descKo: "당신의 인생 역전 서사를 다큐로 제작하려 합니다.",
    descEn: "OTT wants to film your story.",
    choices: [
      { labelKo: "출연 (+₩5,000,000, 평판+35)", labelEn: "Feature (+₩5M, +35 Rep)", ap: 3, cash: 5000000, rep: 35, men: 20, msgKo: "다큐 방영 대박!", msgEn: "Global feature!" }
    ]
  },
  { id: "evt_night_school_diploma", minDay: 15, titleKo: "야간 평생교육원 수료", titleEn: "Night Diploma", descKo: "퇴근 후 야간 과정을 수료합니다.", descEn: "Complete a night course.", choices: [{ labelKo: "수강 (AP 3, -₩80,000, 판단+3)", labelEn: "Enroll (-₩80k)", ap: 3, reqCash: 80000, cash: -80000, judg: 3, econ: 5, msgKo: "수료증 취득!", msgEn: "Earned diploma!" }] },
  { id: "evt_street_busking_friend", minDay: 7, titleKo: "지하도 거리 악사", titleEn: "Subway Busker", descKo: "추운 밤 버스커와 이야기를 나눕니다.", descEn: "Busker shares a warm chat.", choices: [{ labelKo: "캔커피 나눔 (-₩3,000, 정신+12)", labelEn: "Coffee (-₩3k)", ap: 0, reqCash: 3000, cash: -3000, men: 12, rep: 2, msgKo: "작은 온기", msgEn: "Warmth" }, { labelKo: "지나간다", labelEn: "Walk past", ap: 0, msgKo: "이동", msgEn: "Walked" }] },
  { id: "evt_used_camera_find", minDay: 9, titleKo: "중고 미러리스 카메라", titleEn: "Used Camera Deal", descKo: "입문용 카메라가 ₩120,000에 나왔습니다.", descEn: "Clean camera listed for ₩120,000.", choices: [{ labelKo: "구매 (-₩120,000, 미디어+10)", labelEn: "Buy (-₩120k)", ap: 2, reqCash: 120000, cash: -120000, media: 10, rep: 4, msgKo: "영상 퀄리티 상승!", msgEn: "Quality jumped!" }, { labelKo: "패스", labelEn: "Pass", ap: 0, msgKo: "예산 절약", msgEn: "Saved" }] },
  { id: "evt_saas_competitor_clone", when: (s) => s.ownedAssets.includes("micro_saas"), minDay: 24, titleKo: "[돌발] 카피캣 등장", titleEn: "[Black Swan] Copycat", descKo: "경쟁 서비스가 저가로 치고 들어옵니다.", descEn: "Copycat undercuts your SaaS.", choices: [{ labelKo: "고도화 대응 (AP 6, 판단+4)", labelEn: "Upgrade (+4 Judg)", ap: 6, judg: 4, rep: 8, msgKo: "격차 유지!", msgEn: "Kept lead!" }] },
  { id: "evt_dividend_reinvest_day", when: (s) => getMarketPortfolioValue() >= 2000000, minDay: 30, titleKo: "분기 배당금 재투자", titleEn: "Dividend Reinvestment", descKo: "배당금을 다시 지분에 재투자합니다.", descEn: "Reinvest quarterly dividends.", choices: [{ labelKo: "전액 재투자 (+₩400,000, 판단+3)", labelEn: "Reinvest (+₩400k)", ap: 1, cash: 400000, judg: 3, msgKo: "복리 가속!", msgEn: "Snowball grew!" }] },
  { id: "evt_neighborhood_cleanup", minDay: 11, titleKo: "동네 골목 환경 봉사", titleEn: "Neighborhood Cleanup", descKo: "인근 상인회가 청소 봉사자를 모읍니다.", descEn: "Local shopkeepers organize cleanup.", choices: [{ labelKo: "참여 (AP 3, 평판+8, 위생+5)", labelEn: "Join (+8 Rep)", ap: 3, rep: 8, hyg: 5, msgKo: "상인회 친분!", msgEn: "Met locals!" }] },
  { id: "evt_mentor_tax_workshop", minDay: 25, titleKo: "법인 전환·절세 워크숍", titleEn: "Tax Workshop", descKo: "법인 전환 시기를 검토합니다.", descEn: "Evaluate incorporating.", choices: [{ labelKo: "검토 (-₩150,000, 판단+5)", labelEn: "Consult (-₩150k)", ap: 3, reqCash: 150000, cash: -150000, judg: 5, econ: 6, msgKo: "세무 구조 설계!", msgEn: "Tax planned!" }] },
  { id: "evt_university_guest_lecture", when: (s) => s.reputation >= 100, minDay: 39, titleKo: "대학 청년 특강 초청", titleEn: "University Lecture", descKo: "창업동아리 특강 연사로 초청받았습니다.", descEn: "University club invites you.", choices: [{ labelKo: "강연 (AP 3, 평판+18, 정신+15)", labelEn: "Speak (+18 Rep)", ap: 3, rep: 18, men: 15, msgKo: "뜨거운 박수!", msgEn: "Applause!" }] },
  { id: "evt_supply_chain_delay", when: (s) => s.ownedAssets.includes("kiosk"), minDay: 29, titleKo: "[돌발] 부품 수급 지연", titleEn: "[Black Swan] Supply Delay", descKo: "장비 유지보수 비용이 급등했습니다.", descEn: "Hardware upkeep spiked.", choices: [{ labelKo: "긴급 수리 (-₩400,000)", labelEn: "Repair (-₩400k)", ap: 2, reqCash: 400000, cash: -400000, judg: 2, msgKo: "가동 유지!", msgEn: "Kept running!" }] },
  { id: "evt_angel_alumni_dinner", when: (s) => getHousing().tier >= 3, minDay: 43, titleKo: "상위 1% 창업가 만찬", titleEn: "Founders Dinner", descKo: "자수성가 창업가 만찬에 초대받았습니다.", descEn: "Invited to founders dinner.", choices: [{ labelKo: "참석 (-₩500,000, 평판+20)", labelEn: "Attend (-₩500k)", ap: 3, reqCash: 500000, cash: -500000, rep: 20, judg: 5, msgKo: "최상위 네트워크!", msgEn: "Top network!" }] },
  { id: "evt_book_publishing_deal", minDay: 47, titleKo: "경제서 출간 계약 제의", titleEn: "Book Publishing Deal", descKo: "대형 출판사가 출간을 제안합니다.", descEn: "Publisher offers a book deal.", choices: [{ labelKo: "집필 (AP 6, +₩3,000,000)", labelEn: "Write (+₩3M)", ap: 6, cash: 3000000, rep: 20, media: 10, msgKo: "베스트셀러 저자!", msgEn: "Published author!" }] },
  { id: "evt_zen_temple_stay", minDay: 37, titleKo: "주말 템플스테이 휴식", titleEn: "Temple Stay Retreat", descKo: "차트에서 벗어나 내면을 정돈합니다.", descEn: "Reset your mind at a temple.", choices: [{ labelKo: "명상 (AP 6, -₩100,000, 정신+40)", labelEn: "Meditate (-₩100k)", ap: 6, reqCash: 100000, cash: -100000, men: 40, judg: 3, msgKo: "명료함 회복!", msgEn: "Restored calm!" }] },
  { id: "evt_neighborhood_bakery", minDay: 5, titleKo: "동네 빵집 마감 일손", titleEn: "Bakery Closing Help", descKo: "빵집 사장님이 박스 정리를 부탁합니다.", descEn: "Bakery needs quick box help.", choices: [{ labelKo: "도와준다 (AP 1, +₩8,000, 체력+10)", labelEn: "Help (+₩8k, +10 Stam)", ap: 1, cash: 8000, stam: 10, msgKo: "일당+빵 획득!", msgEn: "Got cash & bread!" }] },
  { id: "evt_secondhand_book_flip", minDay: 8, titleKo: "헌책방 절판 희귀본", titleEn: "Rare Book Find", descKo: "절판된 고전 경제 서적을 발견했습니다.", descEn: "Found an out-of-print classic.", choices: [{ labelKo: "구입 후 리셀 (+₩35,000)", labelEn: "Flip (+₩35k)", ap: 2, reqCash: 10000, cash: 35000, judg: 2, msgKo: "리셀 +₩35,000!", msgEn: "Flipped +₩35k!" }] },
  { id: "evt_freelance_retainer", minDay: 22, titleKo: "클라이언트 월정액 자문", titleEn: "Monthly Retainer", descKo: "고정 자문 계약을 제안받았습니다.", descEn: "Offered a recurring retainer.", choices: [{ labelKo: "계약 (AP 3, +₩600,000, 평판+10)", labelEn: "Sign (+₩600k)", ap: 3, cash: 600000, rep: 10, msgKo: "고정 수익 +₩600,000!", msgEn: "Retainer +₩600k!" }] },
  { id: "evt_media_collab_live", minDay: 26, titleKo: "유튜버 합동 라이브", titleEn: "Creator Collab", descKo: "10만 경제 유튜버가 합방을 제안합니다.", descEn: "100k creator invites collab.", choices: [{ labelKo: "출연 (AP 3, 평판+15, 미디어+10)", labelEn: "Join (+15 Rep)", ap: 3, rep: 15, media: 10, msgKo: "구독자 급증!", msgEn: "Audience surged!" }] },
  { id: "evt_cloud_cost_spike", when: (s) => s.ownedAssets.includes("micro_saas"), minDay: 31, titleKo: "[돌발] 클라우드 비용 급등", titleEn: "[Black Swan] Cloud Spike", descKo: "트래픽 증가로 서버 요금이 폭증했습니다.", descEn: "Server bills spiked.", choices: [{ labelKo: "코드 최적화 (AP 3, -₩150,000)", labelEn: "Optimize (-₩150k)", ap: 3, reqCash: 150000, cash: -150000, judg: 3, msgKo: "비용 방어 성공!", msgEn: "Optimized!" }] },
  { id: "evt_angel_mentee_help", minDay: 41, titleKo: "후배 창업가 멘토링", titleEn: "Junior Mentorship", descKo: "초기 시절과 닮은 창업가가 조언을 구합니다.", descEn: "Young founder asks advice.", choices: [{ labelKo: "멘토링 (AP 2, 평판+15, 정신+15)", labelEn: "Mentor (+15 Rep)", ap: 2, rep: 15, men: 15, msgKo: "보람찬 멘토링!", msgEn: "Mentored!" }] },
  { id: "evt_macro_deflation_opportunity", when: (s) => s.cash >= 3000000, minDay: 52, titleKo: "공포 투매 급매물 출현", titleEn: "Panic Selloff Dip", descKo: "우량 자산이 내재가치 이하로 쏟아집니다.", descEn: "Quality assets below value.", choices: [{ labelKo: "저평가 매입 (+₩4,500,000 순익)", labelEn: "Buy dip (+₩4.5M)", ap: 3, reqCash: 3000000, cash: 4500000, judg: 5, msgKo: "공포 매수 대성공!", msgEn: "Bought fear +₩4.5M!" }, { labelKo: "관망", labelEn: "Hold", ap: 0, msgKo: "현금 유지", msgEn: "Held cash" }] },
  { id: "evt_city_hall_award", when: (s) => calcNetWorth() >= 30000000, minDay: 60, titleKo: "모범 납세자·혁신 기업인 표창", titleEn: "Model Taxpayer Award", descKo: "투명한 납세 공로로 표창 후보에 올랐습니다.", descEn: "Nominated for clean taxes.", choices: [{ labelKo: "시상식 참석 (평판+35, 신용+50)", labelEn: "Attend (+35 Rep)", ap: 3, rep: 35, cred: 50, men: 20, msgKo: "신뢰의 아이콘!", msgEn: "Icon of trust!" }] }
];

// ── 이야기: 동기 · 다섯 인물(박씨·김 사장·형·동수·지훈) · 출신 사건 · 결말 ──
// 아크 사건은 { arc, beat } 를 가진다. 앞 비트가 지나야 다음 비트가 열리고, bond(관계)·integ(양심)·flag 로 갈라진다.
const storyHas = (f) => (state.storyFlags || []).includes(f);
const storyFlag = (f) => { state.storyFlags = state.storyFlags || []; if (!state.storyFlags.includes(f)) state.storyFlags.push(f); };
const bondOf = (a) => ((state.bond || {})[a] || 0);
const addBond = (a, n) => { state.bond = state.bond || {}; state.bond[a] = (state.bond[a] || 0) + n; };
const ARC_NAMES = { gosi: "고시원 박씨", scrap: "고물상 김 사장", bro: "형", dongsu: "동수", jihun: "지훈" };

const MOTIVES = {
  plain: [
    { id: "mom", goal: "엄마 가게 보증금 천만 원을 메운다", need: 3,
      intro: "엄마 가게 보증금 천만 원, 내가 코인으로 날렸다.\n엄마는 아직 모른다. 재계약은 두 달 뒤다.\n60일. 그 안에 메운다.",
      ok: "엄마 통장에 보증금을 다시 채워 넣었다. 엄마는 끝내 몰랐다.", no: "엄마 번호를 눌렀다가 끊었다. 아직은 말 못 한다." },
    { id: "ex", goal: "그 결혼식에 고개 들고 간다", need: 2,
      intro: "청첩장이 왔다. 나한테 '넌 가능성이 없어'라던 사람이다.\n결혼식은 60일 뒤.\n그날, 고개 들고 들어가고 싶다.",
      ok: "식장에서 웃으며 봉투를 냈다. 두꺼웠다. 그 사람 눈이 커졌다.", no: "결혼식엔 못 갔다. 축의금 대신 '축하해' 세 글자를 보냈다." }
  ],
  exam: [{ id: "father", goal: "시험 말고 다른 길로 아버지에게 보여 준다", need: 3,
    intro: "공시 7년, 마지막 시험도 떨어졌다. 고시원비가 밀려 짐이 복도에 나왔다.\n아버지는 '공무원 아니면 집에 오지 마라' 했다.\n시험 말고, 다른 길로 보여 준다.",
    ok: "아버지한테서 처음으로 먼저 전화가 왔다. \"밥은 먹고 다니냐.\"", no: "아버지 생신에 문자만 보냈다. 읽음 표시만 떴다." }],
  dev: [{ id: "company", goal: "내 이름으로 된 회사를 세운다", need: 3,
    intro: "다니던 스타트업이 망했다. 대표는 잠수, 월급 대신 빚 300만 원이 남았다.\n남은 건 노트북 하나와 손가락 열 개.\n이번엔 내 이름으로 된 회사를 만든다.",
    ok: "내 이름이 박힌 사업자등록증을 액자에 넣었다. 첫 월급날이 무섭고 좋다.", no: "노트북을 덮고 구인 사이트를 열었다. '경력 무관'이 많았다." }],
  creator: [{ id: "channel", goal: "60일 생존기를 마지막 화까지 찍는다", need: 2,
    intro: "구독자 312명. '곧 뜬다'며 월세를 미루다 쫓겨났다.\n이제 찍을 건 내 인생밖에 없다.\n60일 생존기, 마지막 화까지 찍는다.",
    ok: "생존기 마지막 화, 조회수 100만. 댓글 1위: '이게 주작이면 상 줘야 함'.", no: "마지막 화는 끝내 못 올렸다. 편집할 기운이 없었다." }],
  heir: [{ id: "clean", goal: "아버지 돈 없이, 깨끗하게 선다", need: 3, clean: true,
    intro: "아버지 회사 비자금 장부를 검찰에 넘겼다. 그날로 집에서 쫓겨났다.\n카드는 다 끊겼고, 남은 건 백만 원.\n아버지 돈 없이, 깨끗하게 일어선다.",
    ok: "아버지 회사 앞을 지나갔다. 그 빌딩이 처음으로 작아 보였다.", no: "결국 아버지 비서실 번호를 눌렀다. 신호가 가기 전에 끊었다." }]
};
function getMotive() {
  const list = MOTIVES[state.origin] || MOTIVES.plain;
  return list.find((m) => m.id === state.motive) || null;
}

const STORY_EVENTS = [
  // ── 고시원 총무 박씨 ──
  { id: "evt_arc_gosi_1", arc: "gosi", beat: 1, minDay: 3, card: "housing",
    titleKo: "[박씨] 304호 짐 정리",
    descKo: "고시원 총무 박씨가 식은 커피를 내려놓는다. \"304호 할아버지가 가셨어. 가족은 안 온대.\" 방을 비워야 하는데 혼자선 못 하겠단다.",
    choices: [
      { labelKo: "같이 짐을 싼다 (AP 3, 정신 -8)", ap: 3, men: -8, bond: 1, integ: 1, trust: { npc_goshiwon_mgr: 8 }, msgKo: "박씨가 컵라면을 하나 더 끓였다. 말은 없었다.", chron: "304호 짐을 박씨와 같이 쌌다" },
      { labelKo: "쓸 만한 걸 슬쩍 챙긴다", bond: -1, integ: -1, fx: () => { const g = rand() < 0.5 ? 40000 : 5000; state.cash += g; return `낡은 라디오와 동전통. ${fmtKRW(g)}어치였다. 박씨가 봤는지는 모르겠다.`; } },
      { labelKo: "바쁘다고 한다 (정신 -3)", men: -3, bond: -1, msgKo: "박씨가 혼자 계단을 오르내렸다. 304호 불은 밤늦게 꺼졌다." }
    ] },
  { id: "evt_arc_gosi_2", arc: "gosi", beat: 2, minDay: 12, card: "housing",
    titleKo: "[박씨] 총무의 장부",
    descKo: "건물주가 너를 불렀다. \"박씨가 월세 밀린 놈들을 몰래 재워 준다며? 명단만 주면 사례하지.\"",
    choices: [
      { labelKo: "모른다고 잡아뗀다 (정신 -5)", men: -5, bond: 1, msgKo: "\"글쎄요, 다들 잘 내던데요.\" 건물주가 네 얼굴을 오래 봤다." },
      { labelKo: "명단을 넘긴다 (+₩150,000)", cash: 150000, bond: -2, integ: -2, setFlags: ["gosi_snitch"], msgKo: "봉투는 얇았다. 그날 밤 옆방 학생이 짐을 쌌다.", chron: "건물주에게 박씨의 장부를 넘겼다" },
      { labelKo: "박씨에게 귀띔한다 (AP 1, 평판 -5)", ap: 1, rep: -5, bond: 2, trust: { npc_goshiwon_mgr: 10 }, setFlags: ["gosi_warned"], msgKo: "박씨가 장부를 태웠다. \"너 이러다 같이 잘린다.\" 건물주 눈빛이 달라졌다." }
    ] },
  { id: "evt_arc_gosi_3", arc: "gosi", beat: 3, minDay: 22, card: "housing",
    titleKo: "[박씨] 셰어하우스로 바뀐다",
    descKo: "고시원이 '프리미엄 셰어하우스'가 된단다. 월세는 두 배, 총무 자리는 없어진다. 박씨는 아무렇지 않은 척 화분에 물을 준다.",
    choices: [
      { labelKo: "세입자 서명을 모은다 (AP 4)", ap: 4, bond: 1, fx: () => { if (rand() < 0.6) { addRep(8); return "서명 41개. 건물주가 공사를 한 달 미뤘다. 평판 +8"; } state.mental = Math.max(0, state.mental - 10); return "서명은 12개. 다들 이사 갈 곳부터 알아본다. 정신 -10"; }, chron: "고시원 퇴거 반대 서명을 모았다" },
      { labelKo: "건물주 쪽 퇴거 안내 알바 (+₩400,000)", cash: 400000, bond: -2, integ: -1, setFlags: ["gosi_evictor"], msgKo: "문마다 안내문을 붙였다. 박씨 방 문에도.", chron: "고시원 퇴거 안내문을 돌렸다" },
      { labelKo: "내 코가 석 자다 (정신 -5)", men: -5, msgKo: "모른 척했다. 화분 물이 넘쳐 복도로 흘렀다." }
    ] },
  { id: "evt_arc_gosi_4a", arc: "gosi", beat: 4, minDay: 34, card: "housing", when: () => storyHas("gosi_snitch") || storyHas("gosi_evictor"),
    titleKo: "[박씨] \"너였지?\"",
    descKo: "박씨가 찾아왔다. \"장부도, 안내문도. 너였지?\" 화내지도 않는다. 그게 더 아프다.",
    choices: [
      { labelKo: "사과하고 받은 돈을 돌려준다 (-₩150,000)", reqCash: 150000, cash: -150000, bond: 2, integ: 1, msgKo: "박씨가 봉투를 받지 않고 네 주머니에 다시 꽂았다. \"됐어. 알면 됐어.\"" },
      { labelKo: "끝까지 잡아뗀다 (정신 -8)", men: -8, bond: -1, integ: -1, msgKo: "\"그래.\" 박씨는 그 말만 하고 돌아섰다." }
    ] },
  { id: "evt_arc_gosi_4b", arc: "gosi", beat: 4, minDay: 34, card: "health", when: () => !storyHas("gosi_snitch") && !storyHas("gosi_evictor"),
    titleKo: "[박씨] 응급실의 쪽지",
    descKo: "박씨가 쓰러졌다. 병원에서 쪽지에 적힌 딸 번호를 건넨다. \"연락은 하지 마. 그냥… 알고만 있어.\"",
    choices: [
      { labelKo: "병원비를 보탠다 (-₩300,000)", reqCash: 300000, cash: -300000, bond: 1, trust: { npc_goshiwon_mgr: 10 }, msgKo: "박씨가 천장만 봤다. \"이거 갚는다.\" 갚을지는 모르겠다." },
      { labelKo: "딸에게 몰래 연락한다 (AP 2)", ap: 2, setFlags: ["gosi_daughter"], fx: () => { if (rand() < 0.55) { addBond("gosi", 2); return "딸이 왔다. 박씨가 이불을 머리끝까지 덮었다. 울고 있었다."; } addBond("gosi", -1); return "\"그 사람 얘기 하지 마세요.\" 전화가 끊겼다. 박씨가 알았다."; } },
      { labelKo: "약속대로 가만히 있는다 (정신 -5)", men: -5, msgKo: "번호는 지갑에 넣었다. 꺼낼 일이 있을지는 모르겠다." }
    ] },
  { id: "evt_arc_gosi_5a", arc: "gosi", beat: 5, minDay: 46, card: "housing", when: () => bondOf("gosi") >= 3,
    titleKo: "[박씨] 총무의 마지막 출근",
    descKo: () => "박씨가 열쇠 꾸러미를 내민다. \"건물주가 관리인을 구한대. 내가 너 밀었다.\"" + (storyHas("gosi_daughter") ? " 뒤에 처음 보는 여자가 서 있다. 박씨 딸이다." : ""),
    choices: [
      { labelKo: "관리를 맡는다 (AP 4, +₩800,000)", ap: 4, cash: 800000, setFlags: ["ally_gosi"], msgKo: "열쇠가 생각보다 무거웠다.", chron: "박씨에게 고시원 열쇠를 물려받았다" },
      { labelKo: "사양하고 박씨에게 밥을 산다 (-₩50,000)", reqCash: 50000, cash: -50000, men: 20, setFlags: ["ally_gosi"], msgKo: "순댓국 두 그릇. 박씨가 처음으로 많이 웃었다.", chron: "박씨와 마지막 순댓국을 먹었다" }
    ] },
  { id: "evt_arc_gosi_5b", arc: "gosi", beat: 5, minDay: 46, card: "housing", when: () => bondOf("gosi") <= -1,
    titleKo: "[박씨] 비어 있는 총무실",
    descKo: "총무실 책상이 비었다. 화분만 남았다. 쪽지 한 장: '물은 사흘에 한 번.'",
    choices: [
      { labelKo: "화분을 챙긴다 (정신 -10)", men: -10, setFlags: ["lost_gosi"], msgKo: "사흘에 한 번. 그건 지킬 수 있을 것 같다.", chron: "박씨가 떠났다. 화분만 남았다" },
      { labelKo: "못 본 척 지나간다 (정신 -5)", men: -5, integ: -1, setFlags: ["lost_gosi"], msgKo: "일주일 뒤 화분은 말라 있었다.", chron: "박씨가 떠났다" }
    ] },
  { id: "evt_arc_gosi_5c", arc: "gosi", beat: 5, minDay: 46, card: "people", when: () => bondOf("gosi") >= 0 && bondOf("gosi") <= 2,
    titleKo: "[박씨] 고향 가는 버스",
    descKo: "\"고향 내려간다. 밥 잘 챙겨 먹어라.\" 박씨 문자는 늘 이렇게 짧다. 버스는 오늘 오후 3시.",
    choices: [
      { labelKo: "터미널로 배웅 간다 (AP 4)", ap: 4, men: 10, fx: () => { if (bondOf("gosi") >= 1) { storyFlag("ally_gosi"); return "박씨가 창문을 내리고 손을 흔들었다. \"놀러 와라. 진짜로.\""; } return "버스는 이미 떠났다. 5분 늦었다."; }, chron: "박씨를 배웅하러 터미널에 갔다" },
      { labelKo: "'형님도요' 답장만 한다 (정신 -3)", men: -3, msgKo: "읽음. 답은 없었다. 박씨답다." }
    ] },

  // ── 고물상 김 사장 ──
  { id: "evt_arc_scrap_1", arc: "scrap", beat: 1, minDay: 4, card: "work",
    titleKo: "[김 사장] 2kg 모자란 저울",
    descKo: "고물상 김 사장 저울은 늘 2kg 모자라다. 다들 알고, 아무도 말 안 한다. 오늘 네 박스도 2kg 빠졌다.",
    choices: [
      { labelKo: "따진다 (정신 -3)", men: -3, judg: 1, fx: () => { if (rand() < 0.6) { addBond("scrap", 1); state.trust.npc_scrap_boss = (state.trust.npc_scrap_boss || 0) + 5; state.cash += 3000; return "\"허, 눈 밝네.\" 2kg 값을 쳐 줬다. 다음부터 너만. +₩3,000"; } addBond("scrap", -1); return "\"싫으면 딴 데 가.\" 딴 데는 없다."; } },
      { labelKo: "박스에 물을 뿌려 온다 (위생 -5)", hyg: -5, cash: 12000, integ: -1, bond: 1, setFlags: ["scrap_cheat"], msgKo: "사장이 젖은 박스를 보고 웃었다. \"너, 장사 좀 하겠다.\" +₩12,000" },
      { labelKo: "그냥 받는다 (정신 -5)", men: -5, msgKo: "2kg은 원래 없던 걸로 치자. 오늘만." }
    ] },
  { id: "evt_arc_scrap_2", arc: "scrap", beat: 2, minDay: 13, card: "work",
    titleKo: "[김 사장] 한밤의 구리선",
    descKo: "사장이 트럭 열쇠를 던진다. \"새벽에 짐 하나만 옮겨. 묻지 말고.\" 덮개 밑으로 공사장 구리선이 보인다.",
    choices: [
      { labelKo: "옮긴다 (AP 3, 체력 -15, +₩200,000)", ap: 3, stam: -15, cash: 200000, integ: -2, bond: 2, setFlags: ["scrap_copper"], msgKo: "새벽 4시, 아무도 안 봤다. 아마도.", chron: "고물상 트럭으로 구리선을 옮겼다" },
      { labelKo: "못 본 척 거절한다 (정신 -5)", men: -5, bond: -1, msgKo: "\"그래, 너는 깨끗하게 살아라.\" 비꼬는 건지 모르겠다." },
      { labelKo: "경찰에 제보한다 (AP 2)", ap: 2, rep: 5, integ: 1, bond: -3, setFlags: ["scrap_report"], msgKo: "제보 접수. 사장은 아직 아무것도 모른다.", chron: "고물상 구리선을 제보했다" }
    ] },
  { id: "evt_arc_scrap_3a", arc: "scrap", beat: 3, minDay: 23, card: "legal", when: () => storyHas("scrap_copper"),
    titleKo: "[김 사장] \"트럭 운전한 사람\"",
    descKo: "경찰이 구리선 일로 너를 부른다. \"트럭 운전한 사람, 당신 맞죠?\" 창밖에서 사장이 먼 데만 본다.",
    choices: [
      { labelKo: "사장을 감싼다 (신용 -40)", cred: -40, integ: -1, bond: 2, setFlags: ["scrap_covered"], msgKo: "\"짐이 뭔지 몰랐습니다.\" 반은 진짜다. 사장이 고개를 숙였다." },
      { labelKo: "사실대로 말한다 (평판 -3)", rep: -3, integ: 1, bond: -2, msgKo: "사장이 벌금을 냈다. 그 뒤로 너를 보지 않는다." }
    ] },
  { id: "evt_arc_scrap_3b", arc: "scrap", beat: 3, minDay: 23, card: "people", when: () => storyHas("scrap_report"),
    titleKo: "[김 사장] 셔터 앞의 아이",
    descKo: "고물상에 단속이 떴다. 끌려가던 사장이 너를 봤다. 손자 민재가 셔터 앞에 혼자 앉아 있다.",
    choices: [
      { labelKo: "민재 밥을 챙긴다 (AP 2, -₩20,000)", ap: 2, reqCash: 20000, cash: -20000, men: 5, bond: 2, msgKo: "민재가 떡볶이를 반만 먹고 반은 싸 갔다. 할아버지 거란다." },
      { labelKo: "엮이지 않는다 (정신 -10)", men: -10, bond: -1, msgKo: "돌아보지 않았다. 등이 뜨거웠다." }
    ] },
  { id: "evt_arc_scrap_3c", arc: "scrap", beat: 3, minDay: 23, card: "work", when: () => !storyHas("scrap_copper") && !storyHas("scrap_report"),
    titleKo: "[김 사장] 허리 나간 사장",
    descKo: "사장이 허리를 다쳤다. \"사흘만 가게 봐 줘. 일당은 쳐 줄게… 아마.\"",
    choices: [
      { labelKo: "가게를 본다 (AP 5)", ap: 5, bond: 2, trust: { npc_scrap_boss: 10 }, fx: () => { const g = rand() < 0.5 ? 150000 : 50000; state.cash += g; return `사장이 꼬깃한 ${fmtKRW(g)}을 줬다. "다음 달에 더 줄게."`; } },
      { labelKo: "바빠서 못 한다 (정신 -5)", men: -5, bond: -1, msgKo: "고물상 문이 사흘 닫혔다. 동네 박스가 갈 데를 잃었다." }
    ] },
  { id: "evt_arc_scrap_4", arc: "scrap", beat: 4, minDay: 35, card: "invest",
    titleKo: "[김 사장] 재개발 보상금",
    descKo: "고물상 자리에 아파트가 들어선다. 보상금을 받은 사장이 말한다. \"중고 가전 고쳐 파는 가게 할 건데, 너 백만 원 넣을래? 반반.\"",
    choices: [
      { labelKo: "넣는다 (-₩1,000,000)", reqCash: 1000000, cash: -1000000, bond: 1, setFlags: ["scrap_partner"], msgKo: "계약서는 영수증 뒷면에 썼다. 사장 도장은 엄지손가락이다.", chron: "김 사장 리퍼 가게에 백만 원을 넣었다" },
      { labelKo: "몸으로 돕겠다 (AP 5, 체력 -20)", ap: 5, stam: -20, bond: 1, msgKo: "냉장고 열두 대를 3층까지 옮겼다. 지분은 없다." },
      { labelKo: "거절한다 (정신 -5)", men: -5, bond: -1, msgKo: "\"그래, 돈은 각자 굴리는 거지.\" 사장 목소리가 식었다." }
    ] },
  { id: "evt_arc_scrap_5a", arc: "scrap", beat: 5, minDay: 47, card: "money", when: () => storyHas("scrap_partner") && bondOf("scrap") >= 2,
    titleKo: "[김 사장] 리퍼 가게 정산일",
    descKo: "중고 냉장고가 날개 돋친 듯 팔린다. 사장이 정산서를 내민다. 저울 말고 장부는 정확하다.",
    choices: [
      { labelKo: "정산받는다 (AP 2, +₩2,500,000)", ap: 2, cash: 2500000, setFlags: ["ally_scrap"], msgKo: "\"2kg 안 뺐다.\" 사장이 처음으로 농담을 했다.", chron: "김 사장 리퍼 가게 첫 정산을 받았다" },
      { labelKo: "내 몫을 민재 학비로 돌린다 (평판 +15)", rep: 15, men: 20, integ: 1, setFlags: ["ally_scrap"], msgKo: "사장이 한참 말이 없다가 박스를 하나 더 접었다.", chron: "리퍼 가게 몫을 민재 학비로 돌렸다" }
    ] },
  { id: "evt_arc_scrap_5b", arc: "scrap", beat: 5, minDay: 47, card: "work", when: () => !storyHas("scrap_partner") && bondOf("scrap") >= 2,
    titleKo: "[김 사장] 저울을 물려받다",
    descKo: "사장이 은퇴한다. 그 저울을 너한테 준다. \"이거 2kg 맞춰 놨다.\"",
    choices: [
      { labelKo: "받는다 (판단력 +3, AP 2)", ap: 2, judg: 3, men: 15, setFlags: ["ally_scrap"], msgKo: "저울 바늘이 0에 딱 섰다.", chron: "김 사장에게 저울을 물려받았다" },
      { labelKo: "민재에게 주라고 한다 (정신 -3)", men: -3, rep: 8, setFlags: ["ally_scrap"], msgKo: "\"걔는 공부해야지.\" 사장이 저울을 도로 들고 갔다." }
    ] },
  { id: "evt_arc_scrap_5c", arc: "scrap", beat: 5, minDay: 47, card: "legal", when: () => bondOf("scrap") < 2 && storyHas("scrap_copper"),
    titleKo: "[김 사장] 장부에 적힌 이름",
    descKo: "사장이 장물 혐의로 구속됐다. 압수된 장부에 네 이름이 있다.",
    choices: [
      { labelKo: "벌금을 낸다 (-₩500,000)", fx: () => { payLoss(500000); return "벌금 ₩500,000. 사장은 면회를 거절했다."; }, setFlags: ["lost_scrap"], chron: "고물상 장부 때문에 벌금을 냈다" },
      { labelKo: "버틴다 (신용 -80, 평판 -10)", cred: -80, rep: -10, setFlags: ["lost_scrap"], msgKo: "재판은 길어진다. 동네에선 네가 장물아비란다.", chron: "고물상 장물 사건에 이름이 올랐다" }
    ] },
  { id: "evt_arc_scrap_5d", arc: "scrap", beat: 5, minDay: 47, card: "work", when: () => bondOf("scrap") < 2 && !storyHas("scrap_copper"),
    titleKo: "[김 사장] 내려간 셔터",
    descKo: "고물상 셔터에 '폐업' 두 글자. 사장 번호는 없는 번호가 됐다. 동네 박스가 쌓여만 간다.",
    choices: [
      { labelKo: "빈 자리에서 박스를 모아 판다 (AP 3, 위생 -10, +₩60,000)", ap: 3, hyg: -10, cash: 60000, setFlags: ["lost_scrap"], msgKo: "다른 고물상 저울은 3kg 모자랐다." },
      { labelKo: "그냥 지나간다 (정신 -5)", men: -5, setFlags: ["lost_scrap"], msgKo: "셔터에 누가 낙서를 했다. '사장님 어디 가셨어요'" }
    ] },

  // ── 형 ──
  { id: "evt_arc_bro_1", arc: "bro", beat: 1, minDay: 3, card: "people",
    titleKo: "[형] 새벽 2시의 문자",
    descKo: "형: \"어디냐. 엄마가 너 전화 안 받는다고 울더라.\" 화면 불빛에 박스 천장이 하얗게 보인다.",
    choices: [
      { labelKo: "사실대로 말한다 (정신 -5)", men: -5, bond: 1, integ: 1, setFlags: ["bro_knows"], msgKo: "\"…내일 갈게.\" 형은 그 말만 했다. 엄마한테도 말할까?" },
      { labelKo: "잘 지낸다고 한다 (정신 -8)", men: -8, integ: -1, msgKo: "'회사 잘 다녀. 바빠.' 보내고 한참 박스 천장을 봤다." },
      { labelKo: "읽고 답하지 않는다 (정신 -3)", men: -3, bond: -1, msgKo: "읽음 표시가 떴다. 형도 봤을 거다." }
    ] },
  { id: "evt_arc_bro_2", arc: "bro", beat: 2, minDay: 12, card: "people",
    titleKo: "[형] 편의점 앞 컵라면",
    descKo: () => (storyHas("bro_knows") ? "형이 진짜 왔다." : "엄마 생일이라며 형이 불러냈다.") + " 편의점 파라솔 아래 컵라면 두 개. \"엄마 약값이 좀 모자라. 그리고… 나 가게 하나 차린다.\"",
    choices: [
      { labelKo: "약값을 보탠다 (-₩100,000)", reqCash: 100000, cash: -100000, bond: 2, men: 5, msgKo: "형이 돈을 세지도 않고 주머니에 넣었다. 약값에 갈까, 가게에 갈까.", chron: "엄마 약값 10만 원을 형 손에 쥐여 줬다" },
      { labelKo: "가게 얘기에 찬물을 끼얹는다 (판단력 +2)", judg: 2, bond: -1, men: -5, msgKo: "\"형은 맨날 그래.\" 형이 국물을 다 들이켰다. 틀린 말은 아니었다." },
      { labelKo: "끝까지 들어 준다 (AP 3)", ap: 3, men: 8, bond: 1, msgKo: "무인 밀키트 가게란다. 듣다 보니 그럴듯했다. 그게 더 불안했다." }
    ] },
  { id: "evt_arc_bro_3", arc: "bro", beat: 3, minDay: 22, card: "people",
    titleKo: "[형] 보증 서 줄래?",
    descKo: () => `"이번 가게만 되면 다 갚는다." 형이 ${fmtKRW(Math.max(500000, Math.round(nwNow() * 0.3)))} 대출 보증을 부탁한다. 엄마는 모른다. 형 가게는 반반이다.`,
    choices: () => {
      const amt = Math.max(500000, Math.round(nwNow() * 0.3));
      return [
        { labelKo: "보증을 선다 (정신 +5)", men: 5, bond: 2, setFlags: ["bro_guaranteed"], fx: () => { state.broLoan = { amt }; return "형이 네 손을 오래 잡았다. 결과는 몇 주 뒤에 안다."; }, chron: `형의 대출 ${fmtKRW(amt)} 보증을 섰다` },
        { labelKo: "반만 서 준다 (경제 지식 15)", req: (s) => s.knowledge.economy >= 15, bond: 1, setFlags: ["bro_guaranteed"], fx: () => { state.broLoan = { amt: Math.round(amt / 2) }; return "\"반이라도… 고맙다.\" 형 목소리가 작아졌다."; }, chron: "형 보증을 반만 섰다" },
        { labelKo: "거절한다 (정신 -12)", men: -12, bond: -2, setFlags: ["bro_refused"], msgKo: "\"그래. 너도 힘들지.\" 형이 먼저 일어났다.", chron: "형의 보증 부탁을 거절했다" }
      ];
    } },
  { id: "evt_arc_bro_4a", arc: "bro", beat: 4, minDay: 34, card: "people", when: () => storyHas("bro_guaranteed"),
    onFire: () => {
      const l = state.broLoan || { amt: 500000 };
      const fail = rand() < (bondOf("bro") >= 3 ? 0.45 : 0.6);
      if (fail) { payLoss(l.amt); state.credit = Math.max(0, state.credit - 60); storyFlag("bro_guar_fail"); }
      else { state.cash += Math.round(l.amt * 0.2); storyFlag("bro_guar_ok"); }
      state.broLoanResult = fail ? -l.amt : Math.round(l.amt * 0.2);
    },
    titleKo: "[형] 보증의 결말",
    descKo: () => storyHas("bro_guar_fail")
      ? `형 가게가 문을 닫았다. 보증 빚 ${fmtKRW(-state.broLoanResult)}이 고스란히 네 앞으로 왔다(신용 -60). 형이 반지하 계단에 무릎을 꿇었다.`
      : `형 가게에 줄이 섰다. 형이 이자라며 ${fmtKRW(state.broLoanResult)}을 보냈다. 그리고 묻는다. "지분 10% 줄게. 백만 원 넣을래?"`,
    choices: () => storyHas("bro_guar_fail") ? [
      { labelKo: "일으켜 세운다 (정신 -10)", men: -10, bond: 2, msgKo: "형 어깨가 이렇게 좁았나. 빚은 그대로다." },
      { labelKo: "갚겠다는 각서를 받는다 (AP 1)", ap: 1, bond: -1, fx: () => { const back = rand() < 0.5 ? 300000 : 0; state.cash += back; return back ? "형이 첫 달 ₩300,000을 보냈다. 다음 달은 모르겠다." : "각서는 받았다. 형 전화는 꺼져 있다."; } },
      { labelKo: "연을 끊는다 (정신 -15)", men: -15, bond: -3, setFlags: ["bro_cut"], msgKo: "\"다시는 연락하지 마.\" 말하고 나니 손이 떨렸다.", chron: "형과 연을 끊었다" }
    ] : [
      { labelKo: "넣는다 (-₩1,000,000)", reqCash: 1000000, cash: -1000000, bond: 1, setFlags: ["bro_stake"], msgKo: "형 가게 계산대 옆에 네 이름이 작게 붙었다.", chron: "형 가게 지분 10%를 샀다" },
      { labelKo: "형 돈은 형 돈 (정신 -3)", men: -3, msgKo: "\"그래, 그게 맞다.\" 형이 웃었다. 살짝 서운한 얼굴로." },
      { labelKo: "엄마 생활비를 반씩 내자고 한다 (-₩300,000)", reqCash: 300000, cash: -300000, bond: 2, men: 8, msgKo: "형이 고개를 끄덕였다. 처음으로 둘이 같은 편 같았다." }
    ] },
  { id: "evt_arc_bro_4b", arc: "bro", beat: 4, minDay: 34, card: "scam", when: () => !storyHas("bro_guaranteed"),
    titleKo: "[형] 모르는 번호",
    descKo: "형이 결국 사채를 썼다. 모르는 번호로 문자가 온다. '형님 동생분 맞으시죠? 연락 주세요^^'",
    choices: [
      { labelKo: "일부를 갚아 준다 (-₩500,000)", reqCash: 500000, cash: -500000, bond: 3, men: -5, msgKo: "문자가 끊겼다. 한 달은.", chron: "형의 사채 일부를 갚아 줬다" },
      { labelKo: "형을 데리고 경찰서에 간다 (AP 3)", ap: 3, judg: 2, fx: () => { if (rand() < 0.5) { addBond("bro", 2); return "불법 추심 신고 접수. 형이 경찰서 앞에서 캔커피를 건넸다."; } addBond("bro", -1); return "형이 경찰서 앞에서 돌아섰다. \"일 키우지 마.\""; } },
      { labelKo: "번호를 차단한다 (정신 -10)", men: -10, bond: -1, msgKo: "차단했다. 엄마 번호로 전화가 왔다. 받지 않았다." }
    ] },
  { id: "evt_arc_bro_5a", arc: "bro", beat: 5, minDay: 46, card: "people", when: () => bondOf("bro") >= 3,
    titleKo: "[형] 엄마 생신상",
    descKo: () => "형이랑 엄마 생신상을 같이 차렸다. 미역국이 짰다. 엄마가 둘을 번갈아 본다." + (storyHas("bro_stake") ? " 형이 봉투를 내민다. 지분 배당이란다." : ""),
    choices: [
      { labelKo: "같이 웃는다 (AP 3)", ap: 3, men: 25, setFlags: ["ally_bro"], fx: () => storyHas("bro_stake") ? (state.cash += 1500000, "배당 ₩1,500,000. 형이 '내가 쏜다'며 치킨도 시켰다.") : "엄마가 미역국을 두 그릇 먹었다.", chron: "형과 엄마 생신상을 같이 차렸다" },
      { labelKo: "엄마한테 다 털어놓는다 (정신 -10)", men: -10, integ: 1, setFlags: ["ally_bro", "told_mom"], msgKo: "박스, 빚, 보증. 엄마는 끝까지 듣고 말했다. \"둘이 같이 왔으니 됐다.\"", chron: "엄마에게 다 털어놓았다" }
    ] },
  { id: "evt_arc_bro_5b", arc: "bro", beat: 5, minDay: 46, card: "people", when: () => bondOf("bro") <= -1,
    titleKo: "[형] 받지 않는 전화",
    descKo: "엄마가 전화했다. \"형이 연락이 안 돼. 너는 알지?\" 너는 모른다. 모르게 됐다.",
    choices: [
      { labelKo: "찾아 나선다 (AP 5)", ap: 5, fx: () => { if (rand() < 0.4) { addBond("bro", 2); return "찜질방 구석에서 형을 찾았다. 둘 다 말없이 식혜를 마셨다."; } storyFlag("lost_bro"); return "형이 살던 반지하엔 다른 사람이 산다."; }, chron: "형을 찾아 나섰다" },
      { labelKo: "모른다고 한다 (정신 -12)", men: -12, setFlags: ["lost_bro"], msgKo: "엄마가 한숨을 쉬었다. 수화기 너머로 TV 소리만 컸다.", chron: "형과 연락이 끊겼다" }
    ] },
  { id: "evt_arc_bro_5c", arc: "bro", beat: 5, minDay: 46, card: "people", when: () => bondOf("bro") >= 0 && bondOf("bro") <= 2,
    titleKo: "[형] 어색한 명절",
    descKo: "명절에 형과 마주 앉았다. 할 말이 많은데 TV 소리만 크다.",
    choices: [
      { labelKo: "먼저 잔을 채운다 (AP 2)", ap: 2, men: 8, fx: () => { if (bondOf("bro") >= 1 && rand() < 0.6) { storyFlag("ally_bro"); return "형이 잔을 부딪쳤다. \"우리 다시 해 보자.\""; } return "형이 잔을 받았다. 그게 다였다."; } },
      { labelKo: "일 핑계로 일찍 일어선다 (정신 -8)", men: -8, msgKo: "현관에서 엄마가 반찬통을 쥐여 줬다. 형 몫까지." }
    ] },

  // ── 첫 친구 동수 ──
  { id: "evt_arc_dongsu_1", arc: "dongsu", beat: 1, minDay: 3, card: "community",
    titleKo: "[동수] 옆 박스의 남자",
    descKo: "옆 박스 남자가 컵라면 반을 내민다. \"동수다. 여기 첫날이지? 바람은 저쪽에서 불어.\" 손톱 밑이 까맣다.",
    choices: [
      { labelKo: "같이 먹는다 (위생 -5)", hyg: -5, men: 10, stam: 5, bond: 1, msgKo: "국물이 미지근했다. 그래도 따뜻했다.", chron: "동수를 만났다. 컵라면 반 개" },
      { labelKo: "경계하고 자리를 옮긴다 (체력 -8)", stam: -8, judg: 1, bond: -1, msgKo: "바람 부는 쪽이었다. 동수 말이 맞았다." }
    ] },
  { id: "evt_arc_dongsu_2", arc: "dongsu", beat: 2, minDay: 12, card: "community",
    onFire: () => { const lost = Math.min(50000, Math.round(state.cash * 0.3)); state.cash -= lost; state.dongsuLost = lost; },
    titleKo: "[동수] 없어진 돈",
    descKo: () => `자고 일어나니 양말 속 돈 ${fmtKRW(state.dongsuLost || 0)}이 비었다. 오늘따라 동수가 순댓국을 산다.`,
    choices: [
      { labelKo: "동수를 추궁한다 (정신 -5)", men: -5, bond: -2, setFlags: ["dongsu_accused"], fx: () => { if (rand() < 0.3) { state.cash += state.dongsuLost || 0; return "동수가 말없이 돈을 던졌다. 자기 돈인지 네 돈인지는 모르겠다."; } return "\"내가 그럴 놈으로 보이냐.\" 동수가 박스를 들고 떠났다."; } },
      { labelKo: "모른 척 같이 먹는다 (체력 -10)", stam: -10, bond: 1, msgKo: "말 안 했다. 동수가 산 국밥이 목에 걸렸다." },
      { labelKo: "경찰에 신고한다 (AP 2)", ap: 2, bond: -3, setFlags: ["dongsu_accused"], rep: 2, msgKo: "경찰이 동수 가방을 뒤졌다. 아무것도 없었다. 동수가 너를 봤다." }
    ] },
  { id: "evt_arc_dongsu_3", arc: "dongsu", beat: 3, minDay: 22, card: "health",
    titleKo: "[동수] 쓰러진 동수",
    descKo: () => "공원 벤치에 동수가 쓰러져 있다. 입술이 파랗다." + (storyHas("dongsu_accused") ? " 옆 텐트 철이가 말한다. \"그때 그 돈? 쥐가 물어간 거 내가 봤어.\"" : " 며칠을 굶은 얼굴이다."),
    choices: [
      { labelKo: "병원까지 업고 간다 (AP 4, -₩100,000)", ap: 4, reqCash: 100000, cash: -100000, bond: 2, stam: -10, integ: 1, msgKo: "응급실 의사가 말했다. \"30분만 늦었으면.\"", chron: "쓰러진 동수를 업고 응급실에 갔다" },
      { labelKo: "119를 부르고 일하러 간다 (정신 -5)", men: -5, fx: () => rand() < 0.5 ? (addBond("dongsu", 1), "저녁에 동수가 문자를 보냈다. 'ㄱㅅ'") : "구급차가 왔는지 확인 못 했다. 그날 일이 손에 안 잡혔다." },
      { labelKo: "못 본 척 지나간다 (정신 -12)", men: -12, bond: -2, integ: -1, msgKo: "세 걸음 가다 돌아봤다. 누가 이미 부축하고 있었다. 내가 아니었다." }
    ] },
  { id: "evt_arc_dongsu_4", arc: "dongsu", beat: 4, minDay: 34, card: "community",
    titleKo: "[동수] 포장마차의 꿈",
    descKo: "동수가 마음을 다잡았단다. 20년 전 요리사 시절 칼을 꺼내 보인다. \"포장마차 하나면 돼. 백만 원이면 다시 시작한다.\"",
    choices: [
      { labelKo: "백만 원을 넣는다 (-₩1,000,000)", reqCash: 1000000, cash: -1000000, bond: 1, setFlags: ["dongsu_stall"], msgKo: "동수가 칼을 닦았다. 이번엔 정말 버틸까.", chron: "동수 포장마차에 백만 원을 넣었다" },
      { labelKo: "20만 원만 보탠다 (-₩200,000)", reqCash: 200000, cash: -200000, fx: () => { if (rand() < 0.5) { addBond("dongsu", 1); return "\"이걸로 칼이라도 간다.\" 동수가 웃었다."; } return "동수가 돈을 받았다. 그날 밤 편의점 앞에서 동수를 봤다. 손에 뭘 들었는지는 안 봤다."; } },
      { labelKo: "한 달 버티는 것부터 보여 달라 한다 (정신 -5)", men: -5, judg: 2, bond: -1, msgKo: "\"그래, 증명할게.\" 동수가 돌아섰다. 그 뒤로 동수 얼굴을 보기 어려웠다." }
    ] },
  { id: "evt_arc_dongsu_5a", arc: "dongsu", beat: 5, minDay: 46, card: "community", when: () => storyHas("dongsu_stall") && bondOf("dongsu") >= 2,
    titleKo: "[동수] 골목 명물 포장마차",
    descKo: "동수 포장마차에 줄이 선다. 메뉴판 맨 밑에 한 줄: '박스 출신 손님 – 컵라면 반 개 무료'.",
    choices: [
      { labelKo: "지분 몫을 받는다 (AP 2, +₩2,000,000)", ap: 2, cash: 2000000, men: 5, setFlags: ["ally_dongsu"], msgKo: "동수가 봉투에 '빌린 돈 아님'이라고 써 놨다.", chron: "동수 포장마차 몫을 받았다" },
      { labelKo: "몫 대신 노숙인 밥을 부탁한다 (평판 +25)", rep: 25, integ: 1, men: 15, setFlags: ["ally_dongsu", "hero_dongsu"], msgKo: "매일 밤 11시, 포장마차 뒤로 줄이 생긴다.", chron: "동수 포장마차에서 노숙인 밥을 나누기로 했다" }
    ] },
  { id: "evt_arc_dongsu_5b", arc: "dongsu", beat: 5, minDay: 46, card: "people", when: () => !(storyHas("dongsu_stall") && bondOf("dongsu") >= 2) && bondOf("dongsu") >= 2,
    titleKo: "[동수] 쉼터에서 온 편지",
    descKo: "동수가 무료급식소 주방장이 됐다. 삐뚤빼뚤한 편지: '덕분에 산다. 밥 먹으러 와라. 반 개 말고 한 개.'",
    choices: [
      { labelKo: "밥 먹으러 간다 (AP 3)", ap: 3, men: 20, stam: 15, setFlags: ["ally_dongsu"], msgKo: "동수가 국자를 들고 손을 흔들었다. 컵라면 한 개가 통째로 나왔다.", chron: "동수가 급식소 주방장이 됐다" },
      { labelKo: "답장만 쓴다 (정신 -3)", men: -3, setFlags: ["ally_dongsu"], msgKo: "'곧 갈게.' 곧이 언제일지는 모르겠다." }
    ] },
  { id: "evt_arc_dongsu_5c", arc: "dongsu", beat: 5, minDay: 46, card: "community", when: () => bondOf("dongsu") <= 1,
    titleKo: "[동수] 빈 박스",
    descKo: "동수 자리가 비었다. 박스 위에 컵라면 하나. 뚜껑에 볼펜으로: '잘 살아라'.",
    choices: [
      { labelKo: "수소문한다 (AP 4)", ap: 4, fx: () => { if (rand() < 0.35) { storyFlag("ally_dongsu"); return "쉼터에서 동수를 찾았다. \"뭘 찾아와, 쑥스럽게.\""; } storyFlag("lost_dongsu"); return "아무도 동수를 모른다. 이름이 동수인지도 모르겠다."; }, chron: "사라진 동수를 찾아다녔다" },
      { labelKo: "컵라면만 챙긴다 (정신 -10)", men: -10, setFlags: ["lost_dongsu"], msgKo: "그날 밤 컵라면을 반만 먹었다.", chron: "동수가 사라졌다" }
    ] },

  // ── 라이벌 지훈 ──
  { id: "evt_arc_jihun_1", arc: "jihun", beat: 1, minDay: 5, card: "media",
    titleKo: "[지훈] 광고판 속 후배",
    descKo: "지하철 광고판에 지훈이 웃고 있다. '청년 창업가 지훈, 투자 50억 유치.' 같은 팀 막내였다. 그날 DM이 온다. \"선배, 요즘 뭐 하세요?\"",
    choices: [
      { labelKo: "솔직하게 답한다 (정신 -10)", men: -10, bond: 1, integ: 1, setFlags: ["jihun_knows"], msgKo: "\"…헐. 선배 괜찮아요?\" 걱정인지 구경인지 모르겠다." },
      { labelKo: "'나도 사업 준비 중'이라고 한다 (정신 +5)", men: 5, integ: -1, setFlags: ["jihun_bluff"], msgKo: "보내고 나서 박스 위에서 이불을 걷어찼다. 언젠가 들킬 거다." },
      { labelKo: "읽지 않는다 (정신 -5)", men: -5, bond: -1, msgKo: "광고판을 지날 때마다 고개를 숙이게 됐다." }
    ] },
  { id: "evt_arc_jihun_2", arc: "jihun", beat: 2, minDay: 13, card: "work",
    titleKo: "[지훈] 던져 준 일감",
    descKo: () => storyHas("jihun_knows") ? "지훈이 외주를 던진다. \"선배 어려우시다길래. 단가는 좀 짜요.\" 시장가의 반이다." : "지훈 회사 외주 공고에 네 경력이 딱 맞다. 단가는 시장가의 반. 담당자 이름: 지훈.",
    choices: [
      { labelKo: "받는다 (AP 4, 정신 -10, +₩250,000)", ap: 4, men: -10, cash: 250000, bond: 1, msgKo: "납품하던 날, 지훈이 '역시 선배'라고 했다. 칭찬이 아팠다.", chron: "지훈 회사 외주를 반값에 받았다" },
      { labelKo: "단가 두 배를 부른다 (AP 1)", ap: 1, fx: () => { if (rand() < 0.4) { state.cash += 500000; addBond("jihun", 1); return "\"…콜. 선배는 선배네.\" +₩500,000"; } addBond("jihun", -1); state.mental = Math.max(0, state.mental - 5); return "읽씹. 일주일 뒤 다른 사람이 그 일을 했다."; } },
      { labelKo: "자존심이 허락 안 한다 (정신 -3)", men: -3, bond: -1, msgKo: "그날 저녁은 삼각김밥 하나였다. 자존심은 배를 못 채운다." }
    ] },
  { id: "evt_arc_jihun_3", arc: "jihun", beat: 3, minDay: 23, card: "legal",
    titleKo: "[지훈] 익명의 USB",
    descKo: "지훈 회사 퇴사자가 USB를 건넨다. \"매출 부풀린 장부예요. 지훈 대표, 투자자들 속이고 있어요.\" 진짜인지는 열어 봐야 안다.",
    choices: [
      { labelKo: "기자에게 넘긴다 (AP 2)", ap: 2, rep: 10, bond: -2, setFlags: ["jihun_exposed"], msgKo: "기자가 \"크로스체크하겠다\"고 했다. 터지면 크게 터진다.", chron: "지훈 회사 장부를 기자에게 넘겼다" },
      { labelKo: "지훈에게 직접 돌려준다 (정신 -8)", men: -8, bond: 2, integ: 1, setFlags: ["jihun_warned"], msgKo: "지훈 얼굴이 하얘졌다. \"선배… 왜 저한테 줘요?\" 고칠지는 지훈 몫이다.", chron: "지훈에게 장부 USB를 돌려줬다" },
      { labelKo: "입막음 값을 요구한다 (+₩1,500,000)", cash: 1500000, integ: -3, bond: -3, setFlags: ["jihun_blackmail"], msgKo: "지훈이 바로 입금했다. 너무 빨라서 오히려 무서웠다.", chron: "지훈에게 입막음 값을 받았다" }
    ] },
  { id: "evt_arc_jihun_4", arc: "jihun", beat: 4, minDay: 35, card: "invest",
    titleKo: "[지훈] 같은 투자자, 같은 날",
    descKo: () => "엔젤투자자 한 대표 앞 피칭. 바로 다음 순서가 지훈이다." + (storyHas("jihun_exposed") ? " 지훈은 기사 때문에 얼굴이 반쪽이 됐다." : ""),
    choices: [
      { labelKo: "정면 승부 (AP 4)", ap: 4, fx: () => { const p = Math.min(0.8, 0.3 + state.judgment / 100 + (storyHas("jihun_exposed") ? 0.25 : 0)); if (rand() < p) { storyFlag("jihun_beaten"); state.cash += 1000000; state.trust.npc_angel_han = (state.trust.npc_angel_han || 0) + 10; return `한 대표가 네 손을 들어 줬다. 투자 ₩1,000,000. (승률 ${Math.round(p * 100)}%)`; } state.mental = Math.max(0, state.mental - 10); return `한 대표가 지훈 쪽으로 의자를 돌렸다. 정신 -10 (승률 ${Math.round(p * 100)}%)`; }, chron: "한 대표 앞에서 지훈과 정면 승부했다" },
      { labelKo: "쉬는 시간에 지훈 험담을 흘린다", integ: -2, bond: -2, setFlags: ["jihun_beaten"], trust: { npc_angel_han: 5 }, msgKo: "한 대표가 고개를 끄덕였다. 지훈 피칭은 10분 만에 끝났다. 지훈이 복도에서 너를 봤다.", chron: "지훈 험담으로 투자 자리를 이겼다" },
      { labelKo: "지훈에게 공동 피칭을 제안한다 (평판 -5)", rep: -5, bond: 2, setFlags: ["jihun_coop"], msgKo: "\"선배랑요?\" 지훈이 웃었다. 한 대표는 '둘이 뭐 하는 거냐'는 표정이었다." }
    ] },
  { id: "evt_arc_jihun_5a", arc: "jihun", beat: 5, minDay: 46, card: "crisis_lawsuit", when: () => storyHas("jihun_blackmail"),
    titleKo: "[지훈] 내용증명",
    descKo: "지훈 쪽 변호사에게서 내용증명이 왔다. 공갈 혐의. 녹음 파일이 있단다.",
    choices: [
      { labelKo: "합의금을 낸다 (-₩2,000,000)", setFlags: ["lost_jihun"], fx: () => { payLoss(2000000); return "합의서에 도장을 찍었다. 지훈은 한 번도 얼굴을 보이지 않았다."; }, chron: "지훈에게 공갈로 고소당해 합의했다" },
      { labelKo: "맞고소한다 (AP 4, 평판 -10)", ap: 4, rep: -10, setFlags: ["lost_jihun"], fx: () => { if (rand() < 0.4) { storyFlag("jihun_beaten"); return "장부가 증거로 채택됐다. 둘 다 진흙탕이다. 그래도 이겼다."; } payLoss(3000000); return "패소. -₩3,000,000. 기사 댓글에 네 이름이 오르내린다."; }, chron: "지훈과 맞소송을 벌였다" }
    ] },
  { id: "evt_arc_jihun_5b", arc: "jihun", beat: 5, minDay: 46, card: "media", when: () => storyHas("jihun_exposed") && !storyHas("jihun_blackmail"),
    titleKo: "[지훈] 몰락 기사",
    descKo: "'청년 창업가 신화의 민낯.' 지훈 회사가 무너졌다. 네 이름은 기사 어디에도 없다. 지훈에게서 DM: \"선배였죠?\"",
    choices: [
      { labelKo: "\"그래, 나다.\" (정신 -10)", men: -10, integ: 1, setFlags: ["jihun_beaten", "lost_jihun"], msgKo: "\"…고마워요. 진짜로.\" 비꼬는 건지 아닌지, 끝내 모르겠다.", chron: "지훈 회사가 무너졌다. 내가 넘긴 장부 때문에" },
      { labelKo: "답하지 않는다 (정신 -5)", men: -5, setFlags: ["jihun_beaten"], msgKo: "광고판에서 지훈 얼굴이 내려갔다. 그 자리에 대출 광고가 붙었다.", chron: "지훈 회사가 무너졌다" }
    ] },
  { id: "evt_arc_jihun_5c", arc: "jihun", beat: 5, minDay: 46, card: "invest", when: () => !storyHas("jihun_exposed") && !storyHas("jihun_blackmail") && bondOf("jihun") >= 3,
    titleKo: "[지훈] 지훈의 제안",
    descKo: "지훈이 찾아왔다. \"선배, 저희 회사 들어와 주세요. 그때 USB… 덕분에 살았어요.\" 연봉은 크고, 네 사업은 접어야 한다.",
    choices: [
      { labelKo: "합류한다 (+₩1,500,000, 정신 -5)", cash: 1500000, men: -5, setFlags: ["ally_jihun"], msgKo: "명함에 '부사장'. 지훈 밑이다. 이상하게 괜찮았다.", chron: "지훈 회사에 부사장으로 합류했다" },
      { labelKo: "고맙지만 내 길을 간다 (정신 +10)", men: 10, setFlags: ["ally_jihun"], fx: () => rand() < 0.5 ? (state.cash += 500000, "지훈이 '그럼 투자라도'라며 ₩500,000을 보냈다.") : "지훈이 웃었다. \"선배답네요. 망하면 연락해요.\"", chron: "지훈의 영입 제안을 거절하고 친구로 남았다" }
    ] },
  { id: "evt_arc_jihun_5d", arc: "jihun", beat: 5, minDay: 46, card: "media", when: () => !storyHas("jihun_exposed") && !storyHas("jihun_blackmail") && bondOf("jihun") < 3,
    titleKo: "[지훈] 상장 뉴스",
    descKo: () => "지훈 회사가 상장했다. 축하 화환 사진 속 지훈은 여전히 웃는다." + (storyHas("jihun_beaten") ? " 그날 피칭에서 이긴 건 너였는데." : " 네 폰은 조용하다."),
    choices: [
      { labelKo: "축하 메시지를 보낸다 (정신 -5)", men: -5, fx: () => rand() < 0.5 ? (storyFlag("ally_jihun"), "\"선배! 밥 한번 사요. 진짜로.\" 이번엔 진짜 같았다.") : "읽음. 답은 사흘 뒤에 왔다. \"감사합니다^^\"" },
      { labelKo: "폰을 엎어 둔다 (정신 -10, 판단력 +2)", men: -10, judg: 2, msgKo: "그날 일을 두 배로 했다. 화가 연료가 됐다." }
    ] },

  // ── 출신별 사건: 공시생 ──
  { id: "evt_org_exam_notes", minDay: 6, when: (s) => s.origin === "exam", card: "study",
    titleKo: "[공시생] 7년 치 요약 노트",
    descKo: "수험 카페에 쪽지가 왔다. \"선배님 행정법 요약 노트, 팔 생각 있으세요?\" 7년이 노트 세 권에 들어 있다.",
    choices: [
      { labelKo: "판다 (+₩150,000, 정신 -10)", cash: 150000, men: -10, msgKo: "택배 상자를 테이프로 감는데 손이 안 떨어졌다." },
      { labelKo: "그냥 보내 준다 (택배비 -₩5,000)", reqCash: 5000, cash: -5000, integ: 1, fx: () => { if (rand() < 0.5) { addRep(8); state.mental = Math.min(100, state.mental + 10); return "\"합격하면 꼭 찾아갈게요.\" 카페에 감사 글이 올라왔다. 평판 +8"; } return "받았다는 말도 없다. 7년이 그렇게 갔다."; } },
      { labelKo: "불태운다 (AP 1, 정신 +5)", ap: 1, men: 5, judg: 1, msgKo: "생각보다 잘 안 탔다. 행정법은 끝까지 질기다." }
    ] },
  { id: "evt_org_exam_pass", minDay: 20, when: (s) => s.origin === "exam", card: "study",
    titleKo: "[공시생] 합격자 명단",
    descKo: "같이 독서실 다니던 동기가 합격했다. 단톡방에 축하가 쏟아진다. 다들 너를 기다린다.",
    choices: [
      { labelKo: "축하한다고 쓴다 (정신 -10)", men: -10, fx: () => rand() < 0.5 ? (addRep(5), "\"형 덕분이야. 밥 살게.\" 진심 같았다. 평판 +5") : "읽음 23. 답장은 없다." },
      { labelKo: "단톡방을 나간다 (정신 -5, 판단력 +2)", men: -5, judg: 2, msgKo: "'○○님이 나갔습니다.' 일곱 글자로 7년이 정리됐다." },
      { labelKo: "몰래 원서를 하나 더 낸다 (-₩30,000)", reqCash: 30000, cash: -30000, econ: 5, men: -5, setFlags: ["exam_again"], msgKo: "다시는 안 본다고 했는데. 접수 번호가 손에 익었다." }
    ] },
  { id: "evt_org_exam_tutor", minDay: 35, when: (s) => s.origin === "exam", card: "study",
    titleKo: "[공시생] 스터디 강사 제의",
    descKo: () => "학원에서 연락이 왔다. \"불합격 7번, 그 경험으로 오답 특강 하실래요?\"" + (storyHas("exam_again") ? " 내 시험은 2주 뒤다." : ""),
    choices: [
      { labelKo: "한다 (AP 5, 정신 -10, +₩600,000)", ap: 5, men: -10, cash: 600000, msgKo: "'떨어지는 법'을 가르쳤다. 수강생들이 가장 열심히 받아 적었다.", chron: "불합격 7번으로 특강을 했다" },
      { labelKo: "거절하고 시험을 잊는다 (정신 +5)", men: 5, fx: () => storyHas("exam_again") ? "시험 날, 수험표를 냉장고에 붙여 두고 일하러 갔다." : "학원 번호를 지웠다. 조금 아까웠다." }
    ] },

  // ── 출신별 사건: 망한 개발자 ──
  { id: "evt_org_dev_ceo", minDay: 7, when: (s) => s.origin === "dev", card: "legal",
    titleKo: "[개발자] 잠수 탄 대표의 새 회사",
    descKo: "월급 떼먹고 잠수 탄 대표가 새 회사를 차렸다. 채용 공고 기술 스택이 우리 서비스와 똑같다.",
    choices: [
      { labelKo: "노동청에 진정한다 (AP 3)", ap: 3, fx: () => { if (rand() < 0.5) { state.debt = Math.max(0, state.debt - 1000000); return "체불 임금 일부 인정. 빚 -₩1,000,000. 나머지는 '조사 중'."; } state.mental = Math.max(0, state.mental - 10); return "\"법인이 달라서요.\" 담당자가 서류를 돌려줬다. 정신 -10"; } },
      { labelKo: "개발자 커뮤니티에 폭로한다 (평판 +10, 신용 -20)", rep: 10, cred: -20, msgKo: "추천 800개. 다음 날 대표 쪽 변호사 메일이 왔다." },
      { labelKo: "잊는다 (정신 -8)", men: -8, msgKo: "잊었다. 매일 밤 잊었다." }
    ] },
  { id: "evt_org_dev_vuln", minDay: 18, when: (s) => s.origin === "dev", card: "tech",
    titleKo: "[개발자] 은행 앱 구멍",
    descKo: "PC방에서 은행 앱을 보다가 인증 우회 구멍을 찾았다. 제보하면 포상금, 다른 데 팔면… 훨씬 큰돈.",
    choices: [
      { labelKo: "제보한다 (AP 3)", ap: 3, it: 5, integ: 1, fx: () => { if (rand() < 0.6) { state.cash += 300000; addRep(10); return "포상금 ₩300,000, 감사장 한 장. 평판 +10"; } return "\"이미 알고 있던 건입니다.\" 감사 메일만 왔다."; } },
      { labelKo: "익명 시장에 판다 (+₩2,000,000)", cash: 2000000, integ: -3, men: -10, setFlags: ["dev_sold_vuln"], msgKo: "코인으로 입금됐다. 그 주에 은행 사고 뉴스가 떴다. 피해자 인터뷰를 끝까지 못 봤다.", chron: "은행 앱 취약점을 팔았다" },
      { labelKo: "모른 척 닫는다 (판단력 -1)", judg: -1, msgKo: "창을 닫았다. 그 구멍이 계속 머리에 남았다." }
    ] },
  { id: "evt_org_dev_oncall", minDay: 33, when: (s) => s.origin === "dev", card: "tech",
    titleKo: "[개발자] 새벽 3시 장애 호출",
    descKo: "옛 동료가 전화했다. \"서버 다 죽었어. 이 코드 아는 사람 너밖에 없어. 일당 두 배.\"",
    choices: [
      { labelKo: "살린다 (AP 4, 체력 -30, +₩800,000)", ap: 4, stam: -30, cash: 800000, it: 3, msgKo: "새벽 6시, 그래프가 초록색으로 돌아왔다. 주석에 내 이름이 아직 있었다." },
      { labelKo: "전화를 끈다 (정신 -5)", men: -5, fx: () => rand() < 0.5 ? "아침 뉴스에 그 서비스가 나왔다. 장애 9시간." : "다른 사람이 살렸단다. 나 없이도 돌아간다." }
    ] },

  // ── 출신별 사건: 유튜버 지망생 ──
  { id: "evt_org_creator_hate", minDay: 5, when: (s) => s.origin === "creator", card: "media",
    titleKo: "[유튜버] '노숙 컨셉 주작'",
    descKo: "생존기 첫 영상에 댓글 1위: '노숙 컨셉 주작ㅋ 집 있죠?' 좋아요 214개.",
    choices: [
      { labelKo: "반박 영상을 찍는다 (AP 2, 정신 -10)", ap: 2, men: -10, media: 5, fx: () => rand() < 0.5 ? (addRep(10), "박스 360도 영상. 조회수 3만. 주작 댓글이 사과했다. 평판 +10") : "반박 영상에 '반박도 주작'이라는 댓글이 달렸다." },
      { labelKo: "댓글을 고정해 판을 키운다 (평판 +5, 정신 -5)", rep: 5, men: -5, integ: -1, msgKo: "싸움 구경꾼이 몰려왔다. 조회수는 늘었고 잠은 줄었다." },
      { labelKo: "무시한다 (정신 -3)", men: -3, msgKo: "알림을 껐다. 숫자는 214에서 멈추지 않았다." }
    ] },
  { id: "evt_org_creator_ppl", minDay: 17, when: (s) => s.origin === "creator", card: "scam",
    titleKo: "[유튜버] 수상한 PPL",
    descKo: "\"'노숙하면서 3kg 빠진 비결'로 저희 보조제 소개해 주시면 50만 원.\" 성분표가 수상하다.",
    choices: [
      { labelKo: "받는다 (+₩500,000)", cash: 500000, integ: -2, setFlags: ["creator_ppl"], fx: () => rand() < 0.4 ? (addRep(-10), "한 달 뒤 그 보조제가 회수 조치됐다. 고정 댓글이 성지가 됐다. 평판 -10") : "조용히 지나갔다. 아직은." },
      { labelKo: "거절하고 폭로 영상을 찍는다 (AP 3)", ap: 3, integ: 1, media: 5, rep: 6, msgKo: "광고주가 차단했다. 구독자 몇 명이 '이 사람은 믿는다'고 했다." },
      { labelKo: "조용히 거절한다 (정신 -3)", men: -3, msgKo: "50만 원이 지나갔다. 이번 주 식비였다." }
    ] },
  { id: "evt_org_creator_dongsu", minDay: 32, when: (s) => s.origin === "creator", card: "media",
    titleKo: "[유튜버] \"옆 사람 찍어요\"",
    descKo: () => `편집자가 말한다. "옆자리 ${storyHas("ally_dongsu") || bondOf("dongsu") >= 1 ? "동수 아저씨" : "아저씨"} 우는 장면 하나면 100만 뷰예요. 70만 원 드릴게요."`,
    choices: [
      { labelKo: "찍는다 (+₩700,000)", cash: 700000, media: 10, integ: -2, bond: 0, fx: () => { addBond("dongsu", -2); return "100만 뷰. 동수는 영상을 보지 않았다고 했다. 정말일까."; }, chron: "옆자리 사람 눈물을 찍어 팔았다" },
      { labelKo: "동수에게 출연료를 주고 같이 찍는다 (-₩100,000, AP 3)", ap: 3, reqCash: 100000, cash: -100000, media: 5, fx: () => { addBond("dongsu", 1); return rand() < 0.5 ? (addRep(8), "동수가 레시피를 알려 주는 영상. 조회수는 적고 댓글은 따뜻했다. 평판 +8") : "조회수 1,200. 동수가 '나 스타냐'며 웃었다."; } },
      { labelKo: "거절한다 (정신 -5)", men: -5, msgKo: "편집자가 다른 채널로 갔다. 그 채널은 결국 찍었다." }
    ] },

  // ── 출신별 사건: 의절한 재벌 3세 ──
  { id: "evt_org_heir_card", minDay: 4, when: (s) => s.origin === "heir", card: "money",
    titleKo: "[3세] 안 끊긴 카드 한 장",
    descKo: "지갑 깊숙이 가족 카드가 한 장 남아 있다. 아직 승인이 난다. 아버지 비서가 문자를 보면 바로 안다.",
    choices: [
      { labelKo: "한 번만 긁는다 (+₩300,000)", cash: 300000, integ: -2, men: -5, setFlags: ["heir_used_card"], msgKo: "승인 문자 대신 비서 문자가 왔다. '회장님께 보고드렸습니다.'" },
      { labelKo: "가위로 자른다 (정신 -5, 판단력 +2)", men: -5, judg: 2, integ: 1, msgKo: "카드가 생각보다 질겼다. 손바닥에 자국이 남았다." }
    ] },
  { id: "evt_org_heir_envelope", minDay: 16, when: (s) => s.origin === "heir", card: "people",
    titleKo: "[3세] 어머니의 봉투",
    descKo: "어머니 운전기사가 골목에 차를 댔다. 두꺼운 봉투. \"사모님이 아버님 모르게…\"",
    choices: [
      { labelKo: "받는다 (+₩2,000,000)", cash: 2000000, integ: -2, men: -10, setFlags: ["heir_took_money"], msgKo: "봉투 안에 쪽지. '밥은 먹니.' 돈보다 그게 무거웠다.", chron: "어머니가 몰래 보낸 봉투를 받았다" },
      { labelKo: "돌려보내고 편지만 쓴다 (AP 1, 정신 -5)", ap: 1, men: -5, fx: () => rand() < 0.5 ? (state.mental = Math.min(100, state.mental + 15), "답장이 왔다. '네가 맞다.' 정신 +15") : "기사가 난처해했다. 어머니는 그날 울었다고 한다." }
    ] },
  { id: "evt_org_heir_testify", minDay: 36, when: (s) => s.origin === "heir", card: "crisis_lawsuit",
    titleKo: "[3세] 증인 출석 요구서",
    descKo: "아버지 재판에 증인으로 나와 달라는 요구서가 왔다. 같은 날, 아버지 변호사가 '합의금'을 제안한다.",
    choices: [
      { labelKo: "증언한다 (AP 5, 정신 -20)", ap: 5, men: -20, integ: 2, fx: () => { addRep(20); return rand() < 0.5 ? "법정에서 아버지와 눈이 마주쳤다. 아버지가 먼저 피했다. 평판 +20" : "증언은 짧았다. 기자들은 길었다. 평판 +20"; }, chron: "아버지 재판에서 증언했다" },
      { labelKo: "증언을 거부하고 합의금을 받는다 (+₩5,000,000)", cash: 5000000, integ: -3, men: -10, setFlags: ["heir_bought"], msgKo: "통장에 0이 많아졌다. 거울을 보기가 좀 어려워졌다.", chron: "아버지 쪽 합의금을 받고 증언을 접었다" }
    ] }
];
EVENTS.push(...STORY_EVENTS);

// ── 결말: 돈 등급 × 사람 × 양심 ──
const STORY_ENDINGS = [
  { id: "legend", card: "money", ko: "전설", test: (k) => k.rank >= 4 && k.allies >= 3 && k.integ >= 0,
    epi: () => "박스에서 시작해 꼭대기까지 왔다. 이상한 건, 올라오는 동안 아무도 밀어내지 않았다는 거다.\n동네에선 아직도 네 얘기를 한다. 조금씩 부풀려서." },
  { id: "scammer", card: "scam", ko: "사기꾼이 된 부자", test: (k) => k.rank >= 2 && k.integ <= -6,
    epi: () => "통장은 두껍고 이름은 더럽다. 네 이름을 검색하면 '피해자 모임'이 먼저 뜬다.\n돈은 남았다. 같이 밥 먹을 사람은 안 남았다." },
  { id: "bro", card: "people", ko: "형과 함께 일어섰다", test: (k) => k.flags.includes("ally_bro") && k.rank >= 2,
    epi: () => "형이랑 엄마 생신상을 같이 차렸다. 미역국이 짰다. 둘 다 아무 말 안 했다.\n빚도 상처도 남았지만, 이번엔 둘이서 갚는다." },
  { id: "rival", card: "invest", ko: "라이벌을 이겼지만…", test: (k) => k.flags.includes("jihun_beaten") && k.rank >= 3,
    epi: () => "지훈을 이겼다. 기사도 났다. 축하 문자가 서른 통 왔다.\n그런데 제일 먼저 자랑하고 싶었던 사람이 지훈이었다는 걸, 그날 밤에야 알았다." },
  { id: "alone", card: "housing", ko: "부자인데 혼자", test: (k) => k.rank >= 3 && k.allies <= 1,
    epi: () => "창밖 야경은 근사하다. 보여 줄 사람이 없을 뿐.\n올해 생일 축하는 은행 앱에서만 왔다." },
  { id: "hero", card: "community", ko: "가난하지만 동네 영웅", test: (k) => k.rank <= 2 && k.allies >= 2,
    epi: (k) => "통장은 여전히 얇다. 그래도 골목을 지나가면 다들 이름을 부른다.\n" + (k.flags.includes("ally_dongsu") ? "동수네 포장마차엔 네 자리가 늘 비어 있다." : "누가 아프면 다들 너한테 먼저 전화한다.") },
  { id: "ordinary", card: "luck", ko: "평범한 행복", test: (k) => k.rank >= 2,
    epi: () => "월세 내고, 적금 넣고, 금요일엔 치킨을 시킨다.\n박스에서 자던 때를 생각하면, 이 지루함이 사치다." },
  { id: "bottom", card: "crisis_cold", ko: "바닥에서 다시", test: () => true,
    epi: () => "60일이 지났고, 다시 박스 위다. 그래도 이번엔 어디가 바닥인지 안다.\n바닥을 아는 사람은 덜 무섭다." }
];
function evaluateStoryEnding(grade) {
  const flags = state.storyFlags || [];
  const k = {
    rank: ORIGIN_RANK.indexOf(grade),
    allies: Object.keys(ARC_NAMES).filter((a) => flags.includes(`ally_${a}`)).length,
    integ: state.integ || 0,
    rep: state.reputation || 0,
    flags
  };
  const e = STORY_ENDINGS.find((x) => x.test(k));
  const m = getMotive();
  const kept = m && k.rank >= m.need && (!m.clean || k.integ >= 0);
  return { id: e.id, ko: e.ko, card: e.card, epi: e.epi(k), motive: m ? `처음 다짐 — ${m.goal}\n${kept ? m.ok : m.no}` : "", allies: k.allies };
}

function getMarketPortfolioValue() {
  let total = 0;
  for (const m of MARKET_ASSETS) {
    const qty = ((state.marketHoldings || {})[m.id]) || 0;
    const price = ((state.marketPrices || {})[m.id]) || m.base;
    total += qty * price;
  }
  return total;
}

function bizValue() {
  const fresh = Math.max(0.15, Math.exp(-0.04 * Math.max(0, state.idleDays || 0)));
  return (state.ownedAssets || []).reduce((t, id) => { const a = ASSETS.find((x) => x.id === id); return t + (a ? Math.round(a.cost * 0.6 * (0.5 + 0.5 * fresh)) : 0); }, 0);
}
function calcNetWorth() {
  return state.cash + getMarketPortfolioValue() + (state.deposit || 0) + bizValue() - state.debt;
}

const ACHIEVEMENTS = [
  { id: "ach_escape_street", ko: "박스 탈출", en: "Out of the Box", check: (s) => getHousing().tier >= 2 },
  { id: "ach_first_leverage", ko: "잠자는 동안에도", en: "Earn While Sleeping", check: (s) => s.ownedAssets.length > 0 },
  { id: "ach_scam_spotter", ko: "공짜 점심은 없다", en: "No Free Lunch", check: (s) => s.judgment >= 15 },
  { id: "ach_culture_salon", ko: "교양 있는 자산가", en: "Cultured Builder", check: (s) => (s.culture || 0) >= 25 },
  { id: "ach_trusted_ally", ko: "신뢰의 복리", en: "Compounding Trust", check: (s) => Object.values(s.trust || {}).some((v) => v >= 30) },
  { id: "ach_networth_10m", ko: "첫 1,000만 원", en: "First 10M KRW", check: () => calcNetWorth() >= 10000000 },
  { id: "ach_demo_clear", ko: "14일의 생존", en: "14-Day Survivor", check: (s) => s.day >= 14 },
  { id: "ach_networth_100m", ko: "1억 자산가", en: "100M Club", check: () => calcNetWorth() >= 100000000 },
  { id: "ach_penthouse_king", ko: "스카이라인 정복", en: "Skyline Owner", check: () => getHousing().tier >= 4 },
  { id: "ach_50_days", ko: "인생의 반백일", en: "50 Days Strong", check: (s) => s.day >= 50 },
  { id: "ach_no_debt_purist", ko: "무차입 원칙주의자", en: "Zero-Debt Purist", check: (s) => s.challengeId === "no_debt_purist" && s.day >= 30 && s.debt === 0 },
  { id: "ach_100_days", ko: "백일의 여정", en: "100-Day Veteran", check: (s) => s.day >= 100 },
  { id: "ach_philanthropist", ko: "사다리의 수호자", en: "Ladder Guardian", check: (s) => (s.storyFlags || []).includes("founded_charity") },
  { id: "ach_diversified_5", ko: "포트폴리오 마스터", en: "Portfolio Master", check: (s) => Object.values(s.marketHoldings || {}).filter((v) => v > 0).length >= 3 },
  { id: "ach_high_judgment", ko: "흔들리지 않는 안목", en: "Iron Judgment", check: (s) => s.judgment >= 40 }
];

function evaluateEnding() {
  const net = calcNetWorth();
  const tier = getHousing().tier;
  if (net >= 500000000 && tier >= 4 && (state.culture || 0) >= 25) {
    return { ko: "자본의 정점: 스카이라인 모굴", en: "Apex of Capital: Skyline Mogul" };
  }
  if ((state.storyFlags || []).includes("founded_charity") && state.reputation >= 80) {
    return { ko: "사다리를 놓는 자: 공익 재단 설립자", en: "Ladder Builder: Foundation Patron" };
  }
  if (state.ownedAssets.includes("micro_saas") && net >= 5000000) {
    return { ko: "코드 레버리지: 1인 테크 창업가", en: "Code Leverage: Solo Tech Founder" };
  }
  if (state.ownedAssets.includes("vlog") && state.reputation >= 40) {
    return { ko: "미디어 레버리지: 시대의 스토리텔러", en: "Media Leverage: Voice of the Era" };
  }
  if (tier >= 2 && net >= 0) {
    return { ko: "작지만 단단한 일상: 소시민 안착", en: "Steady Ground: Honest Citizen" };
  }
  if (net >= 1000000) {
    return { ko: "위기의 생존자: 불굴의 재무 설계사", en: "Crisis Survivor: Resilient Strategist" };
  }
  return { ko: "다시 박스 위로: 개인회생과 재기", en: "Back to Square One: Reset & Grit" };
}

function showEndingAndAchievements() {
  const ending = evaluateEnding();
  const unlocked = ACHIEVEMENTS.filter((a) => a.check(state));
  const mktVal = getMarketPortfolioValue();
  const net = calcNetWorth();
  const achText = unlocked.length
    ? unlocked.map((a) => `✓ ${lang === "ko" ? a.ko : a.en}`).join(" | ")
    : (lang === "ko" ? "아직 달성한 업적이 없습니다." : "No achievements unlocked yet.");
  openModal(
    lang === "ko" ? `현재 인생 결산: ${ending.ko}` : `Life Summary: ${ending.en}`,
    lang === "ko"
      ? `Day ${state.day} | 순자산 ${fmtKRW(net)} (현금 ${fmtKRW(state.cash)} + 시장자산 ${fmtKRW(mktVal)} - 부채 ${fmtKRW(state.debt)}) | 주거: ${getHousing().ko} | 업적(${unlocked.length}/${ACHIEVEMENTS.length}): ${achText}`
      : `Day ${state.day} | Net Worth ${fmtKRW(net)} (Cash ${fmtKRW(state.cash)} + Market ${fmtKRW(mktVal)} - Debt ${fmtKRW(state.debt)}) | Housing: ${getHousing().en} | Achievements(${unlocked.length}/${ACHIEVEMENTS.length}): ${achText}`,
    [{ label: lang === "ko" ? "연대기 요약 복사" : "Copy Chronicle", onClick: () => {
      try { navigator.clipboard?.writeText((state.chronicle || []).slice(0, 10).join("\n")).catch(() => {}); } catch (_) {}
      addLog(lang === "ko" ? "인생 연대기 복사 완료" : "Chronicle copied", "good");
    }}, { label: lang === "ko" ? "계속 플레이" : "Continue", onClick: () => {} }]
  );
}

const STORAGE_KEY = "zero_to_equity_save_v2"; // 12/11 밸런스 바뀜 → 새 저장
let state = loadState();
let currentTab = "labor";
let lang = "ko";
let sfxEnabled = true;
let bgmEnabled = false;
let bgmTimer = null;
let audioCtx = null;

function toggleBgm() {
  bgmEnabled = !bgmEnabled;
  if (window.FX && FX.bgm) { FX.bgm(bgmEnabled); render(); return; }
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
  if (bgmEnabled) {
    const playChord = () => {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") audioCtx.resume();
        const tier = getHousing().tier;
        const freqs = tier >= 3 ? [261.63, 329.63, 392.0] : [220.0, 261.63, 329.63];
        const f = freqs[Math.floor(Math.random() * freqs.length)];
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, audioCtx.currentTime);
        g.gain.setValueAtTime(0.015, audioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0005, audioCtx.currentTime + 1.4);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 1.45);
      } catch (_) {}
    };
    playChord();
    bgmTimer = setInterval(playChord, 2200);
  }
  render();
}
let animTick = 0;
let floatingTexts = [];

function createInitialState(challengeId = "standard", seed = Math.floor(Math.random() * 900000) + 100000) {
  const base = {
    challengeId,
    seed,
    day: 1,
    ap: 12,
    cash: 0,
    debt: challengeId === "debt_start" ? 5000000 : 0,
    stamina: 70,
    hygiene: 40,
    mental: 60,
    credit: challengeId === "debt_start" ? 480 : 550,
    reputation: 0,
    judgment: 10,
    culture: 0,
    maxStamina: 100,
    macroIdx: 0,
    knowledge: { it: 0, media: 0, economy: 0 },
    housingId: "street_box",
    deposit: 0,
    visitedHousing: ["street_box"],
    burnoutDay: 0,
    ownedAssets: [],
    marketPrices: { tbill_bond: 50000, meme_coin: 10000, bluechip_etf: 100000, kr_tech_stock: 250000, reit_unit: 1000000 },
    marketHistory: { tbill_bond: [50000], meme_coin: [10000], bluechip_etf: [100000], kr_tech_stock: [250000], reit_unit: [1000000] },
    marketHoldings: { tbill_bond: 0, meme_coin: 0, bluechip_etf: 0, kr_tech_stock: 0, reit_unit: 0 },
    trust: { npc_goshiwon_mgr: 10, npc_scrap_boss: 5, npc_angel_han: 0, npc_tax_jung: 0 },
    dailyLuckUses: {},
    luckCooldownUntil: {},
    idleDays: 0,
    demoMode: true,
    storyFlags: [],
    arcBeat: {},
    arcDay: {},
    bond: {},
    integ: 0,
    chronicle: [`[D1] 시작 (${challengeId}, Seed #${seed})`],
    seenEvents: [],
    logs: []
  };
  return base;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...createInitialState(), ...JSON.parse(raw) };
  } catch (_) {}
  return createInitialState();
}

function checkNewAchievements() {
  state.unlockedAch = state.unlockedAch || [];
  for (const a of ACHIEVEMENTS) {
    if (!state.unlockedAch.includes(a.id) && a.check(state)) {
      state.unlockedAch.push(a.id);
      playSfx("fanfare");
      addLog(`[업적 해금] ${lang === "ko" ? a.ko : a.en}`, "warn");
      addChronicle(`업적 해금: ${a.ko}`);
    }
  }
}

function saveState() {
  checkNewAchievements();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

function playSfx(type) {
  if (!sfxEnabled) return;
  if (window.FX) {
    try {
      if (type === "cash" && FX.coin) return FX.coin(0);
      if (type === "fanfare" && FX.boom) return FX.boom();
      if (type === "warn" && FX.bust) return FX.bust();
      if (type === "click" && FX.click) return FX.click();
    } catch (_) {}
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;

    if (type === "event") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(783.99, now + 0.05);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === "fanfare") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      osc.frequency.setValueAtTime(783.99, now + 0.16);
      osc.frequency.setValueAtTime(1046.5, now + 0.24);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.42);
    } else if (type === "cash") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (type === "warn") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.setValueAtTime(140, now + 0.09);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  } catch (_) {}
}

function spawnFloatText(text, color = "#fbbf24") {
  const card = document.querySelector(".hero-card");
  if (!card) return;
  const el = document.createElement("div");
  el.className = "float-money";
  el.style.color = color;
  el.textContent = text;
  card.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

function fmtKRW(n) {
  return "₩" + Math.round(n).toLocaleString("en-US");
}

function addLog(msg, tone = "") {
  state.logs.unshift({ msg: `[D${state.day}] ${msg}`, tone });
  state.logs = state.logs.slice(0, 30);
}

function addChronicle(msg) {
  state.chronicle = state.chronicle || [];
  state.chronicle.unshift(`[D${state.day}] ${msg}`);
  state.chronicle = state.chronicle.slice(0, 40);
}

function getHousing() {
  return HOUSINGS.find((h) => h.id === state.housingId) || HOUSINGS[0];
}

// 평판: 높을수록 같은 행동으로 오르는 양이 줄어든다(무한 상승 방지). 깎이는 건 그대로.
function addRep(n) {
  if (!n) return;
  if (n > 0) n = Math.max(1, Math.round(n * 100 / (100 + Math.max(0, state.reputation))));
  state.reputation = Math.max(0, state.reputation + n);
}

// 정신력이 바닥이면 일 효율이 떨어진다.
function workEff() {
  if (state.mental <= 0) return 0.6;
  if (state.mental < 20) return 0.8;
  return 1;
}

// 주거별 하루 생활비(식비·통신비). 집이 좋을수록 고정비도 커진다.
const LIVING_COST = { street_box: 3000, goshiwon: 6000, oneroom: 12000, officetel: 25000, penthouse: 90000 };

function apMax() {
  return state.burnoutDay === state.day ? 6 : 12;
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function calcERI() {
  if (state.debt <= 0) return 0;
  const lev = state.debt / Math.max(1, state.cash);
  return Math.pow(lev, 1.5) / Math.max(1, state.judgment / 20);
}

function getMacro() {
  return MACRO_CYCLES[state.macroIdx % MACRO_CYCLES.length] || MACRO_CYCLES[0];
}

function calcDailyPassiveNet() {
  if (!state.ownedAssets.length) return 0;
  let total = 0;
  const mCap = 50000000;
  const macro = getMacro();
  for (const id of state.ownedAssets) {
    const a = ASSETS.find((x) => x.id === id);
    if (!a) continue;
    const sat = mCap / (mCap + a.baseRev * state.ownedAssets.length);
    const fresh = Math.max(0.15, Math.exp(-0.04 * Math.max(0, state.idleDays)));
    total += Math.round(a.baseRev * macro.assetMult * sat * fresh * (state.day < (state.recessionUntil || 0) ? 0.5 : 1) - a.upkeep);
  }
  return total;
}

function isJobLocked(j) {
  return (
    state.ap < j.ap ||
    getHousing().tier < (j.minTier || 1) ||
    state.stamina < -j.stam ||
    state.hygiene < j.minHyg ||
    state.credit < j.minCred ||
    state.reputation < (j.minRep || 0) ||
    state.knowledge.it < (j.reqIt || 0) ||
    state.knowledge.economy < (j.reqEcon || 0)
  );
}

const JOB_SCENE = { begging: "beg", scrap: "scrap", delivery: "delivery", convenience: "convenience", construction: "construction" };
function doJob(jobId) {
  const j = JOBS.find((x) => x.id === jobId);
  if (!j || isJobLocked(j)) return;
  state.ap -= j.ap;
  const macro = getMacro();
  state.jobUse = state.jobUse || {};
  const used = state.jobUse[j.id] || 0;
  const demand = Math.max(0.55, 1 - (j.payMin >= 150000 ? 0.2 : 0.12) * used);
  state.jobUse[j.id] = used + 1;
  const eff = workEff() * demand;
  const pay = Math.round((j.payMin + rand() * (j.payMax - j.payMin)) * macro.jobMult * eff * (state.day < (state.recessionUntil || 0) ? 0.7 : 1) * (1 + Math.min(0.2, Math.max(0, state.reputation) / 500)) * (state.mode === "life" ? 0.65 : 1));
  state.cash += pay;
  state.stamina = Math.max(0, Math.min(state.maxStamina || 100, state.stamina + j.stam));
  state.hygiene = Math.max(0, Math.min(100, state.hygiene + j.hyg));
  state.mental = Math.max(0, Math.min(100, state.mental + j.men));
  addRep(j.rep);
  state.dayEarn = (state.dayEarn || 0) + pay;
  if (window.FX && FX.coin && sfxEnabled) FX.coin(pay); else playSfx("cash");
  if (window.sceneAct) window.sceneAct(JOB_SCENE[j.id] || "office");
  if (window.sceneCoins) window.sceneCoins(pay); else spawnFloatText(`+${fmtKRW(pay)}`, "#34d399");
  const why = workEff() < 1 ? (lang === "ko" ? " (지쳐서 효율 ↓)" : " (exhausted)") : demand < 1 ? (lang === "ko" ? " (같은 일만 해서 일감 ↓)" : " (same job, less demand)") : "";
  addLog(`${lang === "ko" ? j.ko : j.en} +${fmtKRW(pay)}${why}`, why ? "warn" : "good");
  saveState();
  render();
}

function survivalOpt(type, emergency) {
  if (emergency) return type === "meal" ? SURVIVAL.street_box.meal : SURVIVAL.street_box.wash;
  return (SURVIVAL[state.housingId] || SURVIVAL.street_box)[type];
}

function doFreeSurvival(type, emergency = false) {
  const o = survivalOpt(type, emergency);
  if (!o || state.ap < o.ap || state.cash < o.cost) return;
  state.ap -= o.ap;
  state.cash -= o.cost;
  if (o.stam) state.stamina = Math.min(state.maxStamina || 100, state.stamina + o.stam);
  if (o.men) state.mental = Math.min(100, state.mental + o.men);
  if (o.hyg) state.hygiene = Math.min(100, state.hygiene + o.hyg);
  // 집이 있는데 급식소·공중화장실을 쓰면 아는 사람 눈에 띈다
  if (emergency && getHousing().tier >= 2) addRep(-3);
  if (window.sceneAct) window.sceneAct(type === "meal" ? "eat" : "wash");
  addLog(`${lang === "ko" ? o.ko : o.en}${o.cost ? ` -${fmtKRW(o.cost)}` : ""}`, "good");
  playSfx("click");
  saveState();
  render();
}

function hireStaff(delta) {
  const cap = Math.max(0, getHousing().tier - 1);
  const n = (state.staff || 0) + delta;
  if (n < 0 || n > cap || state.ap < 1) return;
  state.ap -= 1;
  state.staff = n;
  addLog(delta > 0 ? (lang === "ko" ? `알바 고용 (지금 ${n}명)` : `Hired (${n})`) : (lang === "ko" ? `알바 정리 (지금 ${n}명)` : `Let go (${n})`), "warn");
  saveState();
  render();
}

function isLuckLocked(c) {
  const maxK = Math.max(state.knowledge.it, state.knowledge.media, state.knowledge.economy);
  const hTier = getHousing().tier;
  const used = ((state.dailyLuckUses || {})[c.id]) || 0;
  const until = ((state.luckCooldownUntil || {})[c.id]) || 0;
  const npcOk = !c.reqNpc || (((state.trust || {})[c.reqNpc]) || 0) >= (c.reqTrust || 0);
  return (
    state.ap < c.ap ||
    state.cash < c.cost ||
    maxK < c.reqK ||
    state.reputation < c.reqRep ||
    (state.culture || 0) < (c.reqCul || 0) ||
    state.judgment < (c.reqJudg || 0) ||
    hTier < (c.minTier || 1) ||
    !npcOk ||
    (c.dailyLimit > 0 && used >= c.dailyLimit) ||
    state.day < until
  );
}

function doLuck(cardId) {
  const c = LUCK_CARDS.find((x) => x.id === cardId);
  if (!c || isLuckLocked(c)) return;
  const bossBonus = ((state.trust || {}).npc_scrap_boss || 0) >= 25 ? 0.05 : 0;
  const effProb = Math.max(0.01, Math.min(0.95, c.prob + bossBonus + getMacro().luckOffset - (state.mental < 20 ? 0.1 : 0)));
  state.ap -= c.ap;
  state.cash -= c.cost;
  state.dailyLuckUses = state.dailyLuckUses || {};
  state.luckCooldownUntil = state.luckCooldownUntil || {};
  state.dailyLuckUses[c.id] = (state.dailyLuckUses[c.id] || 0) + 1;
  if (c.cooldown > 0) state.luckCooldownUntil[c.id] = state.day + c.cooldown;
  if (window.sceneAct) window.sceneAct("luck");
  if (rand() <= effProb) {
    const win = Math.round(c.cost * c.mult);
    state.cash += win;
    state.dayEarn = (state.dayEarn || 0) + win - c.cost;
    if (window.sceneCoins) window.sceneCoins(win - c.cost);
    playSfx("cash");
    spawnFloatText(`+${fmtKRW(win - c.cost)}`, "#fbbf24");
    if (win - c.cost >= 1000000) bigMoment(lang === "ko" ? "대박!" : "JACKPOT!", `+${fmtKRW(win - c.cost)}`, "boom");
    addLog(`${lang === "ko" ? c.ko : c.en} SUCCESS! +${fmtKRW(win - c.cost)}`, "good");
  } else {
    playSfx("warn");
    spawnFloatText(`-${fmtKRW(c.cost)}`, "#f87171");
    if (c.cost >= 500000) bigMoment(lang === "ko" ? "폭망" : "BUST", `-${fmtKRW(c.cost)}`, "bust");
    addLog(`${lang === "ko" ? c.ko : c.en} MISS (-${fmtKRW(c.cost)})`, "bad");
  }
  saveState();
  render();
}

function isAssetLocked(a) {
  const hTier = getHousing().tier;
  return (
    state.ownedAssets.includes(a.id) ||
    state.ap < 6 ||
    state.cash < a.cost ||
    state.knowledge[a.kType] < a.reqK ||
    state.judgment < (a.reqJudg || 0) ||
    state.reputation < (a.reqRep || 0) ||
    (state.culture || 0) < (a.reqCul || 0) ||
    state.credit < (a.reqCred || 0) ||
    hTier < (a.minTier || 1)
  );
}

function buyAsset(assetId) {
  const a = ASSETS.find((x) => x.id === assetId);
  if (!a || isAssetLocked(a)) return;
  state.ap -= 6;
  state.cash -= a.cost;
  state.ownedAssets.push(a.id);
  addRep(15);
  state.idleDays = 0;
  playSfx("cash");
  addLog(`${lang === "ko" ? a.ko : a.en} 구축 완료!`, "good");
  saveState();
  render();
}

function maintainAssets() {
  if (!state.ownedAssets.length || state.ap < 3) return;
  state.ap -= 3;
  state.idleDays = 0;
  playSfx("click");
  addLog(lang === "ko" ? "레버리지 자산 유지보수 완료 (신선도 100%)" : "Assets maintained (100% freshness)", "good");
  saveState();
  render();
}

function upgradeHousing(hId) {
  const h = HOUSINGS.find((x) => x.id === hId);
  const refund = state.deposit || 0;
  if (!h || state.housingId === h.id || state.cash + refund < h.deposit) return;
  if (state.day < (state.moveBanUntil || 0)) { addLog(`보증금이 묶여 D${state.moveBanUntil}까지 이사할 수 없다`, "bad"); render(); return; }
  const fromId = state.housingId;
  // 옛 집 보증금을 돌려받고 새 집 보증금을 낸다. 보증금은 순자산에 그대로 남는다.
  state.cash = state.cash + refund - h.deposit;
  state.deposit = h.deposit;
  state.housingId = h.id;
  if (!(state.visitedHousing || []).includes(h.id)) {
    state.visitedHousing = [...(state.visitedHousing || []), h.id];
    addRep(h.rep);
  }
  playSfx("fanfare");
  addLog(`${lang === "ko" ? h.ko : h.en} 입주 완료!`, "good");
  if (window.sceneMove) window.sceneMove(fromId, h.id, h.ko);
  setTimeout(() => bigMoment(lang === "ko" ? `${h.ko} 입주!` : `Moved: ${h.en}`, lang === "ko" ? "새 집, 새 일거리" : "New home, new jobs", "boom"), window.sceneMove ? 1900 : 0);
  addChronicle(`${h.ko} 입주 달성`);
  saveState();
  render();
}

function studyKnowledge(kType) {
  if (state.ap < 3 || state.cash < 20000) return;
  state.ap -= 3;
  state.cash -= 20000;
  state.knowledge[kType] = Math.min(100, state.knowledge[kType] + 10);
  state.judgment += 2;
  playSfx("click");
  if (window.sceneAct) window.sceneAct("study");
  addLog(`${kType.toUpperCase()} +10, 판단력 +2`, "good");
  saveState();
  render();
}

function doCulture(actId) {
  const c = CULTURE_ACTIVITIES.find((x) => x.id === actId);
  if (!c || state.ap < c.ap || state.cash < c.cost || state.hygiene < (c.minHyg || 0)) return;
  if ((c.reqCul && (state.culture || 0) < c.reqCul) || (c.reqRep && state.reputation < c.reqRep)) return;
  state.ap -= c.ap;
  state.cash -= c.cost;
  state.culture = (state.culture || 0) + c.cul;
  state.mental = Math.max(0, Math.min(100, state.mental + c.men));
  state.judgment += c.judg;
  addRep(c.rep);
  if (c.stamMax) state.maxStamina = Math.min(130, (state.maxStamina || 100) + c.stamMax);
  playSfx("click");
  addLog(`${lang === "ko" ? c.ko : c.en} (문화+${c.cul})`, "good");
  saveState();
  render();
}

function meetContact(npcId) {
  const npc = CONTACTS.find((x) => x.id === npcId);
  if (!npc || state.ap < 3 || (state.culture || 0) < npc.reqCul || ((state.trust || {})[npc.id] || 0) >= 100) return;
  state.ap -= 3;
  state.trust = state.trust || {};
  state.trust[npc.id] = Math.min(100, (state.trust[npc.id] || 0) + 12);
  addRep(2);
  playSfx("click");
  addLog(`${lang === "ko" ? npc.ko : npc.en} 신뢰 +12 (${state.trust[npc.id]})`, "good");
  saveState();
  render();
}

function getLoanLimit() {
  if (state.challengeId === "no_debt_purist" || state.credit < 400) return 0;
  const t = getHousing().tier;
  // 주소지가 없으면(박스집) 은행 대출이 안 나온다.
  const mult = t === 1 ? 0 : t === 2 ? 1.0 : t === 3 ? 2.5 : 5.0;
  return Math.max(0, (state.credit - 400) * 50000 * mult);
}

function takeCreditLoan(amount) {
  const limit = getLoanLimit();
  if (state.debt + amount > limit || state.ap < 1 || state.day < (state.loanBanUntil || 0)) return;
  state.ap -= 1;
  state.cash += amount;
  state.debt += amount;
  playSfx("cash");
  state.loanDay = state.day;
  addLog(`${lang === "ko" ? "신용대출 실행" : "Credit Loan"} +${fmtKRW(amount)}`, "warn");
  addChronicle(`신용대출 ${fmtKRW(amount)} 차입`);
  saveState();
  render();
}

function filePersonalRehab() {
  if (state.ap < 6 || state.debt <= 0) return;
  state.ap -= 6;
  state.marketHoldings = { tbill_bond: 0, meme_coin: 0, bluechip_etf: 0, kr_tech_stock: 0, reit_unit: 0 };
  // 회생: 현금·보증금도 빚 갚는 데 먼저 쓰고, 남은 빚의 80%를 탕감. 30일 동안 대출 금지.
  const seized = Math.min(state.debt, state.cash + (state.deposit || 0));
  state.debt -= seized;
  state.cash = Math.max(0, state.cash + (state.deposit || 0) - seized);
  state.debt = Math.round(state.debt * 0.2);
  state.loanBanUntil = state.day + 30;
  state.housingId = "street_box";
  state.deposit = 0;
  state.credit = 420;
  state.reputation = Math.max(0, state.reputation - 20);
  playSfx("warn");
  addLog(lang === "ko" ? "개인회생 신청 완료 (부채 80% 탕감, 신용 420)" : "Personal Rehab filed (80% debt cut)", "warn");
  addChronicle("개인회생 신청 — 부채 80% 탕감 후 재기");
  saveState();
  render();
}

function buyMarketUnit(id, qty = 10) {
  const m = MARKET_ASSETS.find((x) => x.id === id);
  if (!m || state.ap < 1 || getHousing().tier < m.minTier) return;
  const price = (state.marketPrices || {})[id] || m.base;
  const unit = Math.round(price * (1 + m.fee));
  const n = Math.min(qty, Math.floor(state.cash / unit));
  if (n < 1) return;
  const cost = unit * n;
  state.ap -= 1;
  state.cash -= cost;
  state.marketHoldings = state.marketHoldings || {};
  state.marketHoldings[id] = (state.marketHoldings[id] || 0) + n;
  playSfx("click");
  if (window.sceneAct) window.sceneAct("buy");
  addLog(`${lang === "ko" ? m.ko : m.en} ${n}주 매수 (-${fmtKRW(cost)})`, "good");
  saveState();
  render();
}

function sellMarketUnit(id, qty = 10) {
  const m = MARKET_ASSETS.find((x) => x.id === id);
  const held = ((state.marketHoldings || {})[id]) || 0;
  if (!m || state.ap < 1 || held <= 0) return;
  const price = (state.marketPrices || {})[id] || m.base;
  const n = Math.min(qty, held);
  const net = Math.round(price * (1 - m.fee)) * n;
  state.ap -= 1;
  state.cash += net;
  state.marketHoldings[id] = held - n;
  playSfx("cash");
  if (window.sceneCoins) window.sceneCoins(net);
  addLog(`${lang === "ko" ? m.ko : m.en} ${n}주 매도 (+${fmtKRW(net)})`, "good");
  saveState();
  render();
}

function repayDebt(amount) {
  const pay = Math.min(state.cash, state.debt, amount);
  if (pay <= 0 || state.ap < 1) return;
  state.ap -= 1;
  state.cash -= pay;
  state.debt -= pay;
  // 신용은 하루 한 번만 오른다(빌리고 갚기 반복으로 신용 올리기 막기)
  // 빌린 지 3일이 안 됐으면 신용이 오르지 않는다(돌려막기 방지)
  const credUp = state.creditUpDay !== state.day && state.day - (state.loanDay || -99) >= 3;
  if (credUp) {
    state.creditUpDay = state.day;
    state.credit = Math.min(1000, state.credit + 15);
  }
  playSfx("cash");
  addLog(`${lang === "ko" ? "부채 상환" : "Debt Repaid"} -${fmtKRW(pay)}${credUp ? " (신용+15)" : ""}`, "good");
  saveState();
  render();
}

// 사건 종류 → 카드 그림
function cardKindFor(id) {
  const r = [
    [/crisis_15/, "crisis_cold"], [/crisis_30/, "crisis_crash"], [/crisis_45/, "crisis_lawsuit"],
    [/coin_group|loan_shark|loan_collector|phishing|shark/, "scam"],
    [/lawsuit|audit|patent|dispute|copyright|tax_/, "legal"],
    [/burnout|sleep|hospital|clinic|marathon|temple/, "health"],
    [/viral|sponsor|podcast|magazine|documentary|shortform|algorithm|brand|media|busking|camera/, "media"],
    [/laptop|hackathon|saas|opensource|cloud|server|cyber|ai_hype/, "tech"],
    [/angel|auction|art|ipo|acquisition|realestate|dividend|fx_|macro|seed_exit|deflation|vip/, "invest"],
    [/library|book|seminar|school|lecture|mentor|workshop/, "study"],
    [/family|friend|marriage|gratitude|alumni|mentee/, "people"],
    [/foreman|labor|convenience|freelance|union|kiosk|franchise|supply/, "work"],
    [/volunteer|cleanup|bakery|civic|award|charity|legacy|neighborhood|conference/, "community"],
    [/goshiwon|housing/, "housing"],
    [/wallet|scholarship|credit/, "money"]
  ];
  for (const [re, k] of r) if (re.test(id)) return k;
  return "luck";
}

// 사건 카드 모양
(function addCardCss() {
  const st = document.createElement("style");
  st.textContent = `
.modal-card.event-card{max-width:460px;border:3px solid #0b0f17;border-radius:10px;box-shadow:0 0 0 3px var(--card-accent),10px 10px 0 3px #0b0f17;background:linear-gradient(#262040,#1b1730);padding:14px 16px 16px;gap:10px}
.modal-card.event-card.deal{animation:card-deal .42s cubic-bezier(.2,1.4,.4,1) both}
.card-art{position:relative;border:3px solid #0b0f17;box-shadow:0 0 0 2px var(--card-accent);border-radius:6px;overflow:hidden;background:#0b0f17}
.card-art canvas{display:block;width:100%;aspect-ratio:128/80;image-rendering:pixelated}
.card-tag{position:absolute;left:8px;top:8px;padding:2px 8px;background:var(--card-accent);color:#14121f;font-family:Galmuri11,monospace;font-weight:700;font-size:12px;border:2px solid #0b0f17}
.event-card h2{text-align:center;font-size:20px}
.event-card p{text-align:center}
.event-card .btn-choice{border:2px solid #0b0f17;box-shadow:3px 3px 0 #0b0f17;border-radius:6px;background:#332b52;text-align:center}
.event-card .btn-choice:hover:not(:disabled){background:#3f3566;border-color:var(--card-accent);transform:translateY(-2px)}
@keyframes card-deal{0%{transform:translateY(60px) rotate(-8deg) scale(.7);opacity:0}100%{transform:none;opacity:1}}
@media (max-width:700px){.modal-card.event-card{max-width:94vw;padding:10px}.event-card h2{font-size:17px}}
@media (prefers-reduced-motion: reduce){.modal-card.event-card.deal{animation:none}}`;
  document.head.appendChild(st);
})();
let cardTimer = null;
function setModalCard(kind) {
  const card = document.querySelector("#modal-backdrop .modal-card");
  let art = document.getElementById("modal-art");
  if (cardTimer) { clearInterval(cardTimer); cardTimer = null; }
  if (!kind || !window.drawCard) {
    card.classList.remove("event-card");
    if (art) art.remove();
    return;
  }
  if (!art) {
    art = document.createElement("div");
    art.id = "modal-art";
    art.className = "card-art";
    art.innerHTML = `<canvas width="128" height="80"></canvas><span class="card-tag"></span>`;
    card.insertBefore(art, card.firstChild);
  }
  const meta = (window.CARD_KINDS || {})[kind] || {};
  card.classList.add("event-card");
  card.style.setProperty("--card-accent", meta.color || "#ffd45a");
  art.querySelector(".card-tag").textContent = meta.ko || "";
  const cv = art.querySelector("canvas");
  const t0 = performance.now();
  const draw = () => { try { window.drawCard(cv, kind, performance.now() - t0); } catch (_) {} };
  draw();
  cardTimer = setInterval(() => { if (document.getElementById("modal-backdrop").classList.contains("hidden")) { clearInterval(cardTimer); cardTimer = null; } else draw(); }, 125);
  card.classList.remove("deal");
  void card.offsetWidth;
  card.classList.add("deal");
  if (window.FX && FX.click && sfxEnabled) FX.click();
}

function openModal(title, desc, buttons, kind) {
  setModalCard(kind);
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-desc").textContent = desc;
  const actions = document.getElementById("modal-actions");
  actions.innerHTML = "";
  for (const b of buttons) {
    const btn = document.createElement("button");
    btn.className = "btn-choice";
    btn.type = "button";
    btn.textContent = b.label;
    btn.disabled = !!b.disabled;
    btn.addEventListener("click", () => {
      closeModal();
      b.onClick();
    });
    actions.appendChild(btn);
  }
  document.getElementById("modal-backdrop").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modal-backdrop").classList.add("hidden");
}

function eventEligible(e) {
  if (state.day < e.minDay || state.seenEvents.includes(e.id)) return false;
  if (e.act && window.Life && Life.actOf(state.day) !== e.act) return false;
  if (e.reqFlags && !e.reqFlags.every((f) => state.storyFlags.includes(f))) return false;
  if (e.when && !e.when(state)) return false;
  if (e.arc) {
    // 아크는 순서대로: 앞 비트가 끝나야 열리고, 같은 인물 비트 사이엔 최소 4일
    if (((state.arcBeat || {})[e.arc] || 0) !== e.beat - 1) return false;
    if (e.beat > 1 && state.day - ((state.arcDay || {})[e.arc] || 0) < 4) return false;
  }
  return true;
}
// 아크 비트는 기다릴수록 무게가 커진다(60일 안에 이야기가 끝나도록)
function eventWeight(e) {
  if (e.arc) {
    const since = state.day - Math.max(e.minDay, ((state.arcDay || {})[e.arc] || 0) + 4);
    // 결말 쪽 비트는 늦어지면 강하게 당긴다(맺음 없이 끝나지 않게)
    if (e.beat >= 4 && state.day >= 40 + (e.beat - 4) * 10) return 9;
    return Math.min(6, 1 + e.beat * 0.3 + Math.max(0, since) * 0.4);
  }
  if (e.when && /^evt_org_/.test(e.id)) return 3;
  return (e.reqFlags ? 3 : 1) * (state.day - e.minDay > 10 ? 0.5 : 1);
}

// 하루에 사건은 0~1개. 시드마다 순서가 달라지고, 지난 선택의 결과(나비효과)는 먼저 나올 확률이 높다.
// 결과가 늘 오는 건 아니다: chance 가 있는 후속 사건은 한 번 굴려서 실패하면 조용히 지나간다.
function pickEvent() {
  const rnd = mulberry((state.seed || 1) * 7919 + state.day * 104729);
  const pool = (state.mode === "life" && window.Life ? Life.pool() : EVENTS).filter(eventEligible);
  if (!pool.length) return null;
  const urgent = pool.filter((e) => e.when && /burnout|sleep|hospital/.test(e.id));
  if (urgent.length) return urgent[0];
  if (rnd() > 0.7) return null;
  const weights = pool.map(eventWeight);
  let r = rnd() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) {
      const e = pool[i];
      if (e.chance && rnd() > e.chance) {
        state.seenEvents.push(e.id);
        return null;
      }
      return e;
    }
  }
  return null;
}

// 선택지·퀘스트 보상 효과를 state 에 적용한다
function applyChoice(c, candidate) {
  if (c.ap) state.ap -= c.ap;
  if (c.cash) state.cash = Math.max(0, state.cash + c.cash);
  if (c.debt) state.debt = Math.max(0, state.debt + c.debt);
  if (c.hyg) state.hygiene = Math.max(0, Math.min(100, state.hygiene + c.hyg));
  if (c.men) state.mental = Math.max(0, Math.min(100, state.mental + c.men));
  if (c.rep) addRep(c.rep);
  if (c.stam) state.stamina = Math.max(0, Math.min(state.maxStamina || 100, state.stamina + c.stam));
  if (c.econ) state.knowledge.economy += c.econ;
  if (c.it) state.knowledge.it += c.it;
  if (c.judg) state.judgment = Math.max(0, state.judgment + c.judg);
  if (c.cred) state.credit = Math.max(0, Math.min(1000, state.credit + c.cred));
  if (c.media) state.knowledge.media += c.media;
  if (c.integ) state.integ = (state.integ || 0) + c.integ;
  if (c.bond && candidate && candidate.arc) addBond(candidate.arc, c.bond);
  if (c.trust) for (const [k, v] of Object.entries(c.trust)) state.trust[k] = Math.max(0, Math.min(100, (state.trust[k] || 0) + v));
  if (c.setFlags) {
    for (const f of c.setFlags) {
      if (!state.storyFlags.includes(f)) state.storyFlags.push(f);
    }
  }

}

function triggerPendingEvent() {
  const candidate = pickEvent();
  if (!candidate) return;
  fireEvent(candidate);
}
function fireEvent(candidate) {
  // 다시 나오는 사건(이웃·문법·일상)은 본 목록에 쌓지 않는다
  if (!/^(nb_|ch1g_|ch1d_)/.test(candidate.id)) state.seenEvents.push(candidate.id);
  if (candidate.arc) {
    state.arcBeat = state.arcBeat || {};
    state.arcDay = state.arcDay || {};
    state.arcBeat[candidate.arc] = candidate.beat;
    state.arcDay[candidate.arc] = state.day;
    // 형 이야기가 시작되면 따로 오는 '보증' 충격은 이야기 안에서만 다룬다
    if (candidate.arc === "bro" && !state.seenEvents.includes("shock_guarantee")) state.seenEvents.push("shock_guarantee");
  }
  if (candidate.onFire) candidate.onFire(state);
  playSfx("event");
  const titleKo = candidate.titleKo;
  const descKo = typeof candidate.descKo === "function" ? candidate.descKo(state) : candidate.descKo;
  const list = typeof candidate.choices === "function" ? candidate.choices(state) : candidate.choices;
  openModal(
    lang === "ko" ? titleKo : (candidate.titleEn || titleKo),
    lang === "ko" ? descKo : (candidate.descEn || descKo),
    (list.length > 1 ? list : [...list, { labelKo: "이번엔 넘긴다", labelEn: "Pass this time", ap: 0, msgKo: "그냥 지나쳤다", msgEn: "Passed" }]).map((c) => ({
      label: lang === "ko" ? c.labelKo : (c.labelEn || c.labelKo),
      disabled: (c.ap && state.ap < c.ap) || (c.reqCash && state.cash < c.reqCash) || (c.req && !c.req(state)),
      onClick: () => {
        applyChoice(c, candidate);
        let logMsg = lang === "ko" ? c.msgKo : (c.msgEn || c.msgKo);
        if (c.fx) { const r = c.fx(state); if (r) logMsg = r; }
        if (c.chron) addChronicle(c.chron);
        if (c.itCheck) {
          if (state.knowledge.it >= c.itCheck) {
            state.cash += c.bonusCash;
            playSfx("cash");
          } else {
            logMsg = lang === "ko" ? c.failMsgKo : c.failMsgEn;
            playSfx("warn");
          }
        } else {
          playSfx("click");
        }
        addLog(logMsg, "warn");
        saveState();
        if (window.Life && state.mode === "life") Life.afterChoice(candidate);
        render();
        // 이야기 사건은 선택의 결과를 한 장 더 보여 준다
        if ((candidate.arc || /^(evt_org_|ch\d|nb_)/.test(candidate.id)) && logMsg && lang === "ko") {
          openModal(titleKo, logMsg, [{ label: "계속", onClick: () => {} }], candidate.card || cardKindFor(candidate.id));
        }
      }
    })),
    // 사기 그림은 답을 알려 주므로 사건 카드에서는 돈 그림으로 가린다
    (candidate.card || cardKindFor(candidate.id)) === "scam" ? "money" : (candidate.card || cardKindFor(candidate.id))
  );
}


// ── 대박·폭망 순간: 화면 전체를 덮는 큰 글씨 ──
function bigMoment(title, sub, kind = "boom") {
  const old = document.getElementById("big-moment");
  if (old) old.remove();
  const el = document.createElement("div");
  el.id = "big-moment";
  el.className = `big-moment ${kind}`;
  el.innerHTML = `<div class="bm-box"><div class="bm-title"></div><div class="bm-sub"></div><small>${lang === "ko" ? "눌러서 닫기" : "tap to close"}</small></div>`;
  el.querySelector(".bm-title").textContent = title;
  el.querySelector(".bm-sub").textContent = sub || "";
  el.addEventListener("click", () => el.remove());
  document.body.appendChild(el);
  document.body.classList.remove("shake");
  void document.body.offsetWidth;
  if (kind === "bust") document.body.classList.add("shake");
  playSfx(kind === "boom" ? "fanfare" : "warn");
  if (window.sceneBoom) window.sceneBoom(kind, 0);
  setTimeout(() => el.remove(), 1700);
}

// ── 위기 보스: 15일 한파, 30일 경기 침체, 45일 사기·소송. 피할 수 없고, 어떻게 넘기느냐가 판을 가른다 ──
const CRISES = [
  {
    day: 15,
    bigKo: "한파 경보",
    titleKo: "위기 ① 한파 경보 (영하 15도)",
    descKo: (s) => getHousing().tier <= 2
      ? "밤새 영하 15도. 박스나 고시원으로는 버티기 힘들다. 오늘 밤 어떻게 할까?"
      : "한파로 난방비가 폭등했다. 보일러를 계속 틀면 돈이 새고, 끄면 몸이 상한다.",
    choices: (s) => getHousing().tier <= 2 ? [
      { ko: `찜질방으로 피신 (${fmtKRW(Math.max(40000, Math.round(s.cash * 0.08)))})`, ok: s.cash >= 40000, run: () => { const c = Math.max(40000, Math.round(s.cash * 0.08)); s.cash -= c; return ["따뜻하게 버텼다", "boom", `-${fmtKRW(c)}`]; } },
      { ko: "이를 악물고 버틴다 (체력 -40, 정신 -25)", ok: true, run: () => { s.stamina = Math.max(0, s.stamina - 40); s.mental = Math.max(0, s.mental - 25); return ["얼어붙은 밤", "bust", "체력 -40 · 정신 -25"]; } },
      { ko: "고시원 총무에게 부탁 (신뢰 30 필요 · 신뢰 -15 · 내일 AP -3으로 일 도와주기)", ok: ((s.trust || {}).npc_goshiwon_mgr || 0) >= 30, run: () => { s.trust.npc_goshiwon_mgr -= 15; s.owedAp = (s.owedAp || 0) + 3; return ["빚을 졌다", "boom", "신뢰 -15 · 내일 AP -3"]; } }
    ] : [
      { ko: `난방 풀가동 (${fmtKRW(Math.max(getHousing().tier * 150000, Math.round(s.cash * 0.08)))})`, ok: s.cash >= getHousing().tier * 150000, run: () => { const c = Math.min(s.cash, Math.max(getHousing().tier * 150000, Math.round(s.cash * 0.08))); s.cash -= c; return ["따뜻한 집", "boom", `-${fmtKRW(c)}`]; } },
      { ko: "보일러 끄고 버틴다 (체력 -30, 정신 -15)", ok: true, run: () => { s.stamina = Math.max(0, s.stamina - 30); s.mental = Math.max(0, s.mental - 15); return ["추운 집", "bust", "체력 -30 · 정신 -15"]; } }
    ]
  },
  {
    day: 30,
    bigKo: "시장 폭락",
    titleKo: "위기 ② 경기 침체 — 시장 폭락",
    descKo: () => "뉴스 속보: 증시 -35%, 코인 -60%. 앞으로 7일 동안 일당 -30%, 가게 수입 -50%. 들고 있는 것을 어떻게 할까?",
    pre: (s) => {
      for (const m of MARKET_ASSETS) s.marketPrices[m.id] = Math.max(100, Math.round(s.marketPrices[m.id] * (m.id === "meme_coin" ? 0.4 : 0.65)));
      s.recessionUntil = s.day + 7;
      // 회복할지 더 빠질지는 아무도 모른다(시드로 정해짐)
      s.crashPath = rand() < 0.6 ? "recover" : "double";
    },
    choices: (s) => [
      { ko: "패닉 매도: 전부 판다", ok: true, run: () => { let got = 0; for (const m of MARKET_ASSETS) { got += (s.marketHoldings[m.id] || 0) * s.marketPrices[m.id]; s.marketHoldings[m.id] = 0; } s.cash += got; s.mental = Math.min(100, s.mental + 5); return ["손절", "bust", `${fmtKRW(got)} 회수 (손해 확정)`]; } },
      { ko: "버틴다 (정신 -15 · 더 빠질 수도 있다)", ok: true, run: () => { s.mental = Math.max(0, s.mental - 15); return ["존버", "bust", "정신 -15 · 다음 7일이 갈림길"]; } },
      { ko: "바닥이라고 믿고 산다: 현금 40%로 우량 ETF (경제 지식 30 · 바닥이 아닐 수도)", ok: s.knowledge.economy >= 30 && s.cash >= 100000, run: () => { const m = MARKET_ASSETS.find((x) => x.id === "bluechip_etf"); const n = Math.floor(s.cash * 0.4 / s.marketPrices[m.id]); s.cash -= n * s.marketPrices[m.id]; s.marketHoldings[m.id] = (s.marketHoldings[m.id] || 0) + n; return ["공포에 샀다", "boom", `우량 ETF ${n}주`]; } }
    ]
  },
  {
    day: 45,
    bigKo: "사기·소송",
    titleKo: "위기 ③ 사기·소송 폭풍",
    descKo: (s) => `동업하자던 사람이 잠적했다. 내 이름으로 계약서가 돌고, 내일 소장이 날아온다. 걸린 돈은 재산의 30%(${fmtKRW(Math.round(Math.max(0, calcNetWorth()) * 0.3))}).`,
    choices: (s) => {
      const half = Math.round(Math.max(0, calcNetWorth()) * 0.3);
      const fee = Math.max(300000, Math.round(half * 0.1));
      const win = Math.min(0.9, 0.25 + s.judgment / 100 + s.knowledge.economy / 200 + (((s.trust || {}).npc_tax_jung || 0) >= 30 ? 0.2 : 0));
      return [
        { ko: `빨리 합의한다 (-${fmtKRW(Math.round(half * 0.4))})`, ok: true, run: () => { const c = Math.round(half * 0.4); s.cash -= c; return ["합의", "bust", `-${fmtKRW(c)}`]; } },
        { ko: `변호사를 산다 (AP 4 · ${fmtKRW(fee)} · 이길 확률 ${Math.round(win * 100)}%)`, ok: s.ap >= 4 && s.cash >= fee, run: () => { s.ap -= 4; s.cash -= fee; s.mental = Math.max(0, s.mental - 10); if (rand() < win) { addRep(10); return ["승소!", "boom", "평판 +10 · 남은 돈 지킴"]; } payLoss(half); return ["패소", "bust", `-${fmtKRW(half)}`]; } },
        { ko: "무시한다 (반반)", ok: true, run: () => { if (rand() < 0.5) return ["흐지부지됐다", "boom", "아무 일도 없었다"]; payLoss(half); addRep(-15); return ["강제집행", "bust", `-${fmtKRW(half)} · 평판 -15`]; } }
      ];
    }
  }
];

function payLoss(amt) {
  const fromCash = Math.min(state.cash, amt);
  state.cash -= fromCash;
  if (amt > fromCash) state.debt += amt - fromCash;
}

function triggerCrisis() {
  if (!state.demoMode) return false;
  const c = CRISES.find((x) => x.day === state.day);
  const key = `crisis_${state.day}`;
  if (!c || state.seenEvents.includes(key)) return false;
  state.seenEvents.push(key);
  if (c.pre) c.pre(state);
  bigMoment(c.bigKo, lang === "ko" ? "피할 수 없는 날이 왔다" : "No way around it", "bust");
  const ch = c.choices(state);
  setTimeout(() => openModal(c.titleKo, c.descKo(state), ch.map((x) => ({
    label: x.ko,
    disabled: !x.ok,
    onClick: () => {
      const [t, kind, sub] = x.run();
      addLog(`${c.titleKo.split("—")[0].trim()}: ${t} (${sub})`, kind === "boom" ? "good" : "bad");
      addChronicle(`${c.titleKo.split("—")[0].trim()} → ${t}`);
      bigMoment(t, sub, kind);
      saveState();
      render();
    }
  })), cardKindFor(`crisis_${c.day}`)), 1500);
  saveState();
  return true;
}

// ── 알바: 매일 밤 각자 일당을 벌어 오고, 인건비를 받아 간다. 가끔 사고. ──
function settleStaff() {
  const n = state.staff || 0;
  if (!n) return;
  let net = 0;
  for (let i = 0; i < n; i++) {
    const pay = STAFF.payMin + Math.floor(rand() * (STAFF.payMax - STAFF.payMin));
    net += pay - STAFF.wage;
    if (rand() < 0.08) {
      net -= 150000;
      addLog(lang === "ko" ? "알바 사고! 손님 물건을 깨뜨렸다 (-₩150,000)" : "Staff accident (-₩150,000)", "bad");
    }
  }
  state.cash = Math.max(0, state.cash + net);
  if (receipt) receipt.push([`알바 ${n}명`, net]);
  addLog(`${lang === "ko" ? `알바 ${n}명 정산` : `Staff x${n}`}: ${net < 0 ? "-" : "+"}${fmtKRW(Math.abs(net))}`, net >= 0 ? "good" : "bad");
}


// ── 인생 변수: 부자도 한순간에 거지가 될 수 있다. 돈이 많을수록 노리는 것도 많다 ──
const nwNow = () => Math.max(0, calcNetWorth());
const insured = () => !!state.insured;
function lifeHit(amt) { payLoss(amt); }
function shockResult(title, sub, kind, cardKind) {
  addLog(`${title} (${sub})`, kind === "boom" ? "good" : "bad");
  addChronicle(`${title} — ${sub}`);
  bigMoment(title, sub, kind);
  saveState();
  render();
}
const SHOCKS = [
  {
    id: "guarantee", kind: "people", w: 3,
    when: (s) => nwNow() >= 3000000 && !s.guarantee,
    title: "형이 보증을 서 달라고 한다",
    desc: () => `"이번 사업만 되면 갚을게." 형이 ${fmtKRW(Math.round(nwNow() * 0.3))} 대출 보증을 부탁한다. 형 사업은 반반이다.`,
    choices: () => {
      const amt = Math.round(nwNow() * 0.3);
      return [
        { ko: "보증을 선다 (정신 +10)", ok: true, run: () => { state.mental = Math.min(100, state.mental + 10); state.guarantee = { amt, day: state.day + 5 + Math.floor(rand() * 8) }; return ["가족이니까", "boom", "형이 고마워한다"]; } },
        { ko: "거절한다 (정신 -15, 평판 -5)", ok: true, run: () => { state.mental = Math.max(0, state.mental - 15); addRep(-5); return ["모진 소리를 했다", "bust", "정신 -15"]; } }
      ];
    }
  },
  {
    id: "jeonse_fraud", kind: "housing", w: 2,
    when: (s) => (s.deposit || 0) >= 1500000 && !s.seenEvents.includes("shock_jeonse_fraud"),
    title: "집주인이 사라졌다 (전세사기)",
    desc: () => `집주인이 잠적했고 집은 경매로 넘어간다. 보증금 ${fmtKRW(state.deposit)}이 걸려 있다.${insured() ? " 보험이 있지만 처리에 2주가 걸린다." : ""}`,
    choices: () => {
      const d = state.deposit;
      const fee = Math.round(d * 0.1);
      const win = Math.min(0.8, 0.3 + state.judgment / 150 + state.knowledge.economy / 300);
      const buy = Math.round(d * 0.6);
      const out = [];
      if (insured()) out.push({ ko: "보험 처리 (70% 돌려받음 · 2주간 이사 금지)", ok: true, run: () => { state.deposit -= Math.round(d * 0.3); state.moveBanUntil = state.day + 14; return ["보험 처리 중", "boom", `보증금 -${fmtKRW(Math.round(d * 0.3))} · 2주 묶임`]; } });
      out.push({ ko: `소송한다 (변호사비 ${fmtKRW(fee)} · AP 4 · 3주간 이사 금지 · 이길 확률 ${Math.round(win * 100)}%)`, ok: state.ap >= 4 && state.cash >= fee, run: () => { state.ap -= 4; state.cash -= fee; state.moveBanUntil = state.day + 21; state.mental = Math.max(0, state.mental - 10); if (rand() < win) { const loss = Math.round(d * 0.15); state.deposit -= loss; return ["승소", "boom", `보증금 85% 지킴 · 3주 묶임`]; } state.deposit = Math.round(d * 0.1); return ["패소", "bust", `보증금 90% 잃음`]; } });
      out.push({ ko: "포기하고 최우선변제만 받는다 (20% 바로 회수)", ok: true, run: () => { state.cash += Math.round(d * 0.2); state.deposit = 0; const idx = HOUSINGS.findIndex((x) => x.id === state.housingId); state.housingId = HOUSINGS[Math.max(0, idx - 1)].id; state.deposit = 0; return ["빈손으로 이사", "bust", `${fmtKRW(Math.round(d * 0.2))}만 건짐 · 한 단계 아래 집`]; } });
      out.push({ ko: `경매로 이 집을 직접 산다 (현금 ${fmtKRW(buy)} 더 넣음 · 월세 0 · 현금 바닥)`, ok: state.cash >= buy, run: () => { state.cash -= buy; state.ownHome = state.housingId; state.deposit += buy; return ["내 집이 됐다", "boom", `-${fmtKRW(buy)} · 이 집 월세 0`]; } });
      return out;
    }
  },
  {
    id: "illness", kind: "health", w: 3,
    // 과로 때만 걸린다. 예전엔 순자산 500만↑이면 늘 후보라, 다른 사건을 다 본 뒤엔 수술만 반복됐다(테스터 12/11).
    when: (s) => (s.stamina < 40 || s.mental < 25) && s.day - (s.lastIll || -99) >= 30,
    title: "쓰러졌다. 큰 병이다",
    desc: () => `${state.lowStamDays >= 3 || state.stamina < 25 ? "며칠째 체력이 바닥이었다." : state.mental < 25 ? "마음이 먼저 무너지더니 몸이 따라갔다." : "무리한 날이 이어졌다."} 수술비 ${fmtKRW(Math.max(500000, Math.round(nwNow() * 0.15)))}${insured() ? " 중 보험이 80%를 낸다." : "."}`,
    choices: () => {
      const bill = Math.max(500000, Math.round(nwNow() * 0.15));
      const pay = insured() ? Math.round(bill * 0.2) : bill;
      return [
        { ko: `수술받는다 (-${fmtKRW(pay)}, 체력 회복)`, ok: true, run: () => { lifeHit(pay); state.lastIll = state.day; state.stamina = Math.min(state.maxStamina || 100, 80); return ["수술 성공", insured() ? "boom" : "bust", `-${fmtKRW(pay)}`]; } },
        { ko: "버틴다 (최대 체력 -20, 정신 -20)", ok: true, run: () => { state.lastIll = state.day; state.maxStamina = Math.max(50, (state.maxStamina || 100) - 20); state.stamina = Math.min(state.stamina, state.maxStamina); state.mental = Math.max(0, state.mental - 20); return ["골병이 들었다", "bust", "최대 체력 -20"]; } }
      ];
    }
  },
  {
    id: "fire", kind: "crisis_crash", w: 2,
    when: (s) => s.ownedAssets.length > 0,
    title: "가게에 불이 났다",
    desc: () => insured() ? "누전으로 불이 났다. 보험이 복구비를 댄다." : "누전으로 불이 났다. 보험이 없다. 사업 하나가 통째로 타 버렸다.",
    choices: () => insured() ? [
      { ko: "보험 처리한다 (5일 영업 중단)", ok: true, run: () => { state.idleDays += 5; return ["보험 처리", "boom", "며칠 영업 중단"]; } }
    ] : (() => {
      const id = state.ownedAssets[Math.floor(rand() * state.ownedAssets.length)];
      const a = ASSETS.find((x) => x.id === id) || { ko: "사업", cost: 0 };
      const fix = Math.round(a.cost * 0.6);
      return [
        { ko: `빚을 내서 복구한다 (부채 +${fmtKRW(fix)} · 신용 -30)`, ok: true, run: () => { state.debt += fix; state.credit = Math.max(0, state.credit - 30); state.idleDays += 7; return ["빚으로 다시 세웠다", "bust", `부채 +${fmtKRW(fix)}`]; } },
        { ko: `접는다 (${a.ko} 잃음)`, ok: true, run: () => { state.ownedAssets = state.ownedAssets.filter((x) => x !== id); return ["잿더미", "bust", `${a.ko} 잃음`]; } }
      ];
    })()
  },
  {
    id: "hot_tip", kind: "scam", w: 3,
    when: (s) => s.cash >= 1000000,
    title: "친구의 '확실한' 투자",
    desc: () => `"한 달에 30% 확정이야. 너한테만 말하는 거다." 판단력 ${state.judgment}.`,
    choices: () => {
      const bet = Math.round(state.cash * 0.5);
      const real = Math.min(0.45, 0.1 + state.judgment / 200) * (state.mental < 25 ? 0.6 : 1);
      return [
        { ko: `현금 절반(${fmtKRW(bet)})을 넣는다`, ok: true, run: () => { state.cash -= bet; if (rand() < real) { state.cash += bet * 3; return ["진짜였다!", "boom", `+${fmtKRW(bet * 2)}`]; } return ["폰지 사기였다", "bust", `-${fmtKRW(bet)}`]; } },
        { ko: `성의만 보인다 (${fmtKRW(Math.round(bet * 0.2))})`, ok: true, run: () => { const b = Math.round(bet * 0.2); state.cash -= b; if (rand() < real) { state.cash += b * 3; return ["조금 벌었다", "boom", `+${fmtKRW(b * 2)}`]; } return ["조금 잃었다", "bust", `-${fmtKRW(b)}`]; } },
        { ko: "거절한다 (친구가 서운해한다 · 정신 -8 · 평판 -3)", ok: true, run: () => { state.mental = Math.max(0, state.mental - 8); addRep(-3); state.judgment += 1; return ["거절했다", "bust", "정신 -8 · 평판 -3"]; } }
      ];
    }
  },
  {
    id: "expand", kind: "invest", w: 2,
    when: (s) => s.ownedAssets.length > 0 && nwNow() >= 5000000,
    title: "사업 확장 제안",
    desc: () => `2호점을 내자는 제안. 순자산 40%(${fmtKRW(Math.round(nwNow() * 0.4))})를 넣으면 수익이 두 배, 망하면 다 잃는다. 성공 확률 ${Math.round(Math.min(0.75, 0.35 + state.judgment / 150) * 100)}%.`,
    choices: () => {
      const bet = Math.round(nwNow() * 0.4);
      const p = Math.min(0.75, 0.35 + state.judgment / 150);
      return [
        { ko: "올인한다", ok: true, run: () => { lifeHit(bet); if (rand() < p) { state.cash += Math.round(bet * 2.2); return ["2호점 대박!", "boom", `+${fmtKRW(Math.round(bet * 1.2))}`]; } return ["2호점 폐업", "bust", `-${fmtKRW(bet)}`]; } },
        { ko: "지금에 만족한다 (경쟁자가 2호점을 낸다 · 손님 감소)", ok: true, run: () => { state.idleDays += 8; return ["경쟁자에게 자리를 내줬다", "bust", "가게 수입 감소"]; } }
      ];
    }
  },
  {
    id: "marriage", kind: "people", w: 2,
    when: (s) => nwNow() >= 10000000 && !s.married,
    title: "결혼하자는 사람이 생겼다",
    desc: () => "함께라면 정신력이 단단해진다. 대신 생활비가 1.5배가 되고, 사이가 나빠지면(정신력 낮음) 이혼할 수도 있다.",
    choices: () => [
      { ko: "결혼한다 (정신 +30, 생활비 1.5배)", ok: true, run: () => { state.married = state.day; state.mental = Math.min(100, state.mental + 30); return ["결혼!", "boom", "정신 +30"]; } },
      { ko: "아직은 아니다", ok: true, run: () => ["혼자가 편하다", "bust", "정신 -5"] }
    ]
  },
  {
    id: "divorce", kind: "legal", w: 4,
    when: (s) => s.married && s.mental < 30 && s.day - s.married > 5,
    title: "이혼 소장이 왔다",
    desc: () => `돈만 벌고 집에는 없었다. 재산 분할로 순자산 절반(${fmtKRW(Math.round(nwNow() * 0.5))})이 넘어간다.`,
    choices: () => [
      { ko: "합의한다 (재산 절반)", ok: true, run: () => { lifeHit(Math.round(nwNow() * 0.5)); state.married = 0; return ["이혼", "bust", "재산 절반"]; } },
      { ko: "상담을 받아 본다 (AP 4 · ₩500,000 · 반반: 다시 잘 지내거나 소송으로 60%)", ok: state.ap >= 4 && state.cash >= 500000, run: () => { state.ap -= 4; state.cash -= 500000; if (rand() < 0.5) { state.mental = Math.min(100, state.mental + 25); return ["다시 시작", "boom", "정신 +25"]; } lifeHit(Math.round(nwNow() * 0.6)); state.married = 0; return ["소송 끝에 이혼", "bust", "재산 60%"]; } }
    ]
  },
  {
    id: "inherit", kind: "money", w: 1,
    when: (s) => s.day >= 10,
    title: "먼 친척의 유산",
    desc: () => "얼굴도 모르는 큰아버지가 유산을 남겼다. 그런데 빚도 같이 왔다.",
    choices: () => {
      const k = state.mode === "life" ? 0.25 : 1; // 인생 모드는 스물다섯 바닥이라 규모를 줄인다
      const gain = Math.round((1000000 + Math.floor(rand() * 9000000)) * k);
      const debt = Math.round(Math.floor(rand() * 12000000) * k);
      return [
        { ko: "물려받는다 (빚도 같이, 얼마인지 모름)", ok: true, run: () => { state.cash += gain; state.debt += debt; const net = gain - debt; return [net >= 0 ? "횡재!" : "빚까지 물려받았다", net >= 0 ? "boom" : "bust", `${net >= 0 ? "+" : "-"}${fmtKRW(Math.abs(net))}`]; } },
        { ko: "상속 포기 (법원 서류 AP 2 · 친척들 눈총 평판 -3)", ok: state.ap >= 2, run: () => { state.ap -= 2; addRep(-3); return ["깔끔하게 포기", "bust", "AP -2 · 평판 -3"]; } }
      ];
    }
  },
  {
    id: "tax_probe", kind: "legal", w: 2,
    when: (s) => nwNow() >= 30000000,
    title: "세무조사 통지",
    desc: () => `국세청이 지난 거래를 본다. 추징금 ${fmtKRW(Math.round(nwNow() * 0.12))}.${((state.trust || {}).npc_tax_jung || 0) >= 30 ? " 세무사 정 선생이 도와준다." : ""}`,
    choices: () => {
      const amt = Math.round(nwNow() * 0.12 * (((state.trust || {}).npc_tax_jung || 0) >= 30 ? 0.3 : 1));
      return [
        { ko: `낸다 (-${fmtKRW(amt)})`, ok: true, run: () => { lifeHit(amt); return ["추징", "bust", `-${fmtKRW(amt)}`]; } },
        { ko: "이의신청한다 (AP 3 · 반반: 절반으로 줄거나 가산세 +30%)", ok: state.ap >= 3, run: () => { state.ap -= 3; if (rand() < 0.5) { lifeHit(Math.round(amt / 2)); return ["절반으로 줄었다", "boom", `-${fmtKRW(Math.round(amt / 2))}`]; } lifeHit(Math.round(amt * 1.3)); return ["가산세까지", "bust", `-${fmtKRW(Math.round(amt * 1.3))}`]; } }
      ];
    }
  }
];

function triggerShock() {
  if (state.day < 5) return false;
  // 보증 선 빚이 터지는 날
  if (state.guarantee && state.day >= state.guarantee.day) {
    const g = state.guarantee;
    state.guarantee = null;
    if (rand() < 0.6) {
      lifeHit(g.amt);
      state.credit = Math.max(0, state.credit - 80);
      playSfx("event");
      openModal("형의 사업이 망했다", `보증 선 ${fmtKRW(g.amt)}이 고스란히 내 빚이 됐다. 신용 -80.`, [{ label: "...", onClick: () => shockResult("보증 빚", `-${fmtKRW(g.amt)}`, "bust") }], "people");
    } else {
      state.cash += Math.round(g.amt * 0.2);
      openModal("형의 사업이 잘됐다", `형이 고맙다며 ${fmtKRW(Math.round(g.amt * 0.2))}을 보냈다.`, [{ label: "다행이다", onClick: () => shockResult("형이 갚았다", `+${fmtKRW(Math.round(g.amt * 0.2))}`, "boom") }], "people");
    }
    return true;
  }
  if ((state.lowStamDays || 0) >= 4 && state.day - (state.lastIll || -99) >= 20) {
    state.lowStamDays = 0;
    const ill = SHOCKS.find((x) => x.id === "illness");
    state.lastShock = state.day;
    playSfx("event");
    openModal("몸이 버티지 못했다", "경고를 넘겼다. 나흘째 체력이 바닥이었다. " + ill.desc().replace(/^[^.]*\. /, ""), ill.choices().map((x) => ({ label: x.ko, disabled: !x.ok, onClick: () => { const [t, k, sub] = x.run(); shockResult(t, sub, k); } })), "health");
    return true;
  }
  // 개연성(BK 12/12): 큰 사건은 갑자기 터지지 않는다. 고른 사건은 먼저 전조(로그)를 보이고 2일 뒤 터진다.
  // 그 사이 조건이 사라지면(돈을 뺐다, 마음을 추슬렀다) 사건도 없던 일이 된다.
  if (state.omen && state.day >= state.omen.day) {
    const o = state.omen; state.omen = null;
    const sh0 = SHOCKS.find((x) => x.id === o.id);
    if (sh0 && sh0.when(state) && state.shockBoost !== 0) return fireShock(sh0);
    addLog(SHOCK_OMEN_PASS[o.id] || "불안했던 일이 조용히 지나갔다.", "good");
    return false;
  }
  if (state.omen) return false;
  if (state.day - (state.lastShock || 0) < 3) return false;
  const tier = getHousing().tier;
  if (rand() > (0.12 + 0.04 * tier) * (state.shockBoost == null ? 1 : state.shockBoost)) return false;
  const pool = SHOCKS.filter((x) => x.when(state) && !(x.id !== "divorce" && x.id !== "illness" && x.id !== "hot_tip" && state.seenEvents.includes(`shock_${x.id}`)) && !(x.id === "hot_tip" && state.day - (state.lastTip || -99) < 30));
  if (!pool.length) return false;
  let r = rand() * pool.reduce((t, x) => t + x.w, 0);
  const sh = pool.find((x) => (r -= x.w) <= 0) || pool[0];
  if (SHOCK_OMEN[sh.id]) {
    state.omen = { id: sh.id, day: state.day + 2 };
    state.lastShock = state.day;
    addLog("❓ " + SHOCK_OMEN[sh.id], "warn");
    return false;
  }
  return fireShock(sh);
}

const SHOCK_OMEN = {
  guarantee: "형한테서 요즘 자꾸 전화가 온다. 목소리가 평소랑 다르다.",
  jeonse_fraud: "집주인이 며칠째 전화를 안 받는다. 이 건물이 경매에 나왔다는 소문이 돈다.",
  fire: "가게 차단기가 자꾸 내려간다. 벽 콘센트가 따뜻하다.",
  hot_tip: "친구가 요즘 차를 바꿨다며 밥을 산다고 한다.",
  expand: "단골들이 2호점 내라고 성화다. 옆 가게 자리가 비었다.",
  marriage: "요즘 자주 마주치는 사람이 있다. 연락이 기다려진다.",
  divorce: "집에 들어가면 대화가 없다. 배우자가 혼자 통화하는 일이 늘었다.",
  inherit: "모르는 번호로 법무사 사무실에서 전화가 왔다. 가족관계를 묻는다.",
  tax_probe: "거래처에 세무서 전화가 왔었다고 한다. 장부를 다시 보게 된다."
};
const SHOCK_OMEN_PASS = {
  divorce: "오랜만에 배우자와 저녁을 먹었다. 집 공기가 조금 풀렸다.",
  jeonse_fraud: "집주인이 연락이 됐다. 해외 출장이었다고 한다.",
  fire: "전기 기사를 불렀더니 오래된 배선을 갈아 줬다.",
  hot_tip: "친구 얘기는 흐지부지됐다.",
  guarantee: "형 전화가 뜸해졌다. 알아서 해결한 모양이다."
};

function fireShock(sh) {
  if (sh.id === "hot_tip") state.lastTip = state.day;
  state.seenEvents.push(`shock_${sh.id}`);
  state.lastShock = state.day;
  playSfx("event");
  const ch = sh.choices();
  openModal(sh.title, sh.desc(), ch.map((x) => ({
    label: x.ko,
    disabled: !x.ok,
    onClick: () => { const [t, kind, sub] = x.run(); shockResult(t, sub, kind); }
  })), sh.kind);
  return true;
}

// ── 타임어택: 5천만 원까지 며칠·몇 분 ──
const TA_GOAL = 50000000;
const TA_MAX_DAYS = 100;
function fmtClock(ms) { const t = Math.floor(ms / 1000); return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; }
setInterval(() => {
  if (!state || state.mode !== "ta" || state.taDone || document.hidden) return;
  if (!document.getElementById("modal-backdrop").classList.contains("hidden") && state.day === 1) return;
  state.taMs = (state.taMs || 0) + 1000;
  const el = document.getElementById("hud-day");
  if (el) el.textContent = `⏱ ${fmtClock(state.taMs)} · D${state.day}`;
}, 1000);
// ── 오늘의 랭킹전: 모두 같은 시드로 30일, 순자산(만 원 단위)이 점수 ──
const RANK_DAYS = 30;
function checkRank() {
  if (state.mode !== "rank" || state.rankDone || state.day <= RANK_DAYS) return false;
  state.rankDone = true;
  reportPlay();
  const nw = calcNetWorth();
  const score = Math.max(0, Math.floor(nw / 10000));
  const meta = loadMeta();
  meta.rank = meta.rank || {};
  const prev = meta.rank[state.rankDay] || 0;
  if (score > prev) meta.rank[state.rankDay] = score;
  saveMeta(meta);
  addChronicle(`오늘의 랭킹전 — 30일 순자산 ${fmtKRW(nw)} (${score.toLocaleString()}점)`);
  saveState();
  let sent = false;
  try { const P = window.parent; if (P !== window && score > 0 && typeof P.submitScore === "function" && state.rankDay === kstDay()) { P.submitScore(score); sent = true; } } catch (_) {}
  bigMoment(`${score.toLocaleString()}점`, `30일 순자산 ${fmtKRW(nw)}`, score > prev ? "boom" : "bust");
  setTimeout(() => openModal("🏆 오늘의 랭킹전 끝", `30일 동안 순자산 ${fmtKRW(nw)} → ${score.toLocaleString()}점 (만 원 = 1점)\n오늘 내 최고: ${Math.max(score, prev).toLocaleString()}점` + (sent ? "\n순위에 올렸어요." : "\n5락실에서 하면 전체 순위에 올라가요.") + "\n모두 같은 판(같은 사건·같은 시장)이라 실력 차이만 남습니다.",
    [
      { label: "인생 요약 카드 저장", onClick: () => { state.runOver = { nw, grade: `${score.toLocaleString()}점` }; saveLifeCard(); } },
      { label: "다시 도전 (같은 판)", onClick: () => startRank() },
      { label: "다른 모드", onClick: () => openOriginPicker() }
    ], "money"), 1500);
  return true;
}
function startRank(challengeId) {
  startRun("plain", challengeId, todaySeed());
  state.mode = "rank";
  state.rankDay = kstDay();
  state.chronicle.unshift(`[D1] 오늘의 랭킹전 (${state.rankDay})`);
  saveState();
  render();
}

function checkTimeAttack() {
  if (state.mode !== "ta" || state.taDone) return false;
  const nw = calcNetWorth();
  if (nw >= TA_GOAL || state.day > TA_MAX_DAYS) {
    const win = nw >= TA_GOAL;
    state.taDone = true;
    reportPlay();
    const meta = loadMeta();
    meta.ta = meta.ta || null;
    const better = win && (!meta.ta || state.day < meta.ta.day || (state.day === meta.ta.day && state.taMs < meta.ta.ms));
    if (better) meta.ta = { day: state.day, ms: state.taMs, seed: state.seed };
    saveMeta(meta);
    addChronicle(win ? `타임어택 5천만 달성 — D${state.day}, ${fmtClock(state.taMs)}` : "타임어택 실패 — 100일 안에 5천만 못 함");
    saveState();
    bigMoment(win ? "5천만 달성!" : "시간 초과", win ? `D${state.day} · ${fmtClock(state.taMs)}` : `순자산 ${fmtKRW(nw)}`, win ? "boom" : "bust");
    setTimeout(() => openModal(win ? `⏱ 5천만까지 ${state.day}일 (${fmtClock(state.taMs)})` : "⏱ 타임어택 실패",
      (better ? "새 최고 기록!\n" : "") + (meta.ta ? `최고 기록: ${meta.ta.day}일 · ${fmtClock(meta.ta.ms)} (시드 #${meta.ta.seed})` : "아직 기록 없음"),
      [
        { label: "인생 요약 카드 저장", onClick: () => { state.runOver = { nw, grade: win ? `${state.day}일` : "실패" }; saveLifeCard(); } },
        { label: "다시 도전", onClick: () => openOriginPicker() }
      ], win ? "money" : "crisis_crash"), 1500);
    return true;
  }
  // 중간 기록
  let marked = false;
  for (const [m, name] of [[1000000, "100만 원"], [10000000, "1천만 원"], [30000000, "3천만 원"]]) {
    if (nw >= m && !(state.taMarks || []).includes(m)) {
      state.taMarks = [...(state.taMarks || []), m];
      bigMoment(`${name} 돌파`, `D${state.day} · ${fmtClock(state.taMs || 0)}`, "boom");
      addChronicle(`${name} 돌파 (${fmtClock(state.taMs || 0)})`);
      marked = true;
    }
  }
  return marked ? "mark" : false;
}

// ── 한 판 끝: 등급, 시작 특성 해금, 인생 요약 카드 ──
// 5락실 안에서 열렸으면 판이 끝날 때 판 수를 알린다(/games/bottom60)
function reportPlay() { try { const P = window.parent; if (P !== window && P.Bonus && typeof P.Bonus.played === "function") P.Bonus.played("bottom60"); } catch (_) {} }
const ORIGIN_RANK = ["F", "D", "C", "B", "A", "S"];
function finishRun() {
  reportPlay();
  const nw = calcNetWorth();
  const g = gradeOf(nw);
  const meta = loadMeta();
  meta.runs = (meta.runs || 0) + 1;
  if (!meta.best || nw > meta.best.nw) meta.best = { nw, grade: g, day: state.day };
  const newly = [];
  for (const o of ORIGINS) {
    if (o.unlock && !meta.unlocked.includes(o.id) && ORIGIN_RANK.indexOf(g) >= ORIGIN_RANK.indexOf(o.unlock)) {
      meta.unlocked.push(o.id);
      newly.push(o.ko);
    }
  }
  const end = evaluateStoryEnding(g);
  meta.endings = meta.endings || [];
  const firstEnding = !meta.endings.includes(end.id);
  if (firstEnding) meta.endings.push(end.id);
  saveMeta(meta);
  state.runOver = { nw, grade: g, ending: end.ko, endingId: end.id };
  render();
  addChronicle(`결말: ${end.ko}`);
  addChronicle(`${RUN_DAYS}일 끝 — ${g}등급, 순자산 ${fmtKRW(nw)}`);
  saveState();
  bigMoment(`${g} 등급`, `순자산 ${fmtKRW(nw)}`, ORIGIN_RANK.indexOf(g) >= 3 ? "boom" : "bust");
  const next = GRADES.slice().reverse().find(([, v]) => v > nw);
  setTimeout(() => openModal(
    lang === "ko" ? `결말: ${end.ko} · ${g} 등급` : `${RUN_DAYS}-day result: ${g}`,
    `${end.epi}\n` +
      (end.motive ? `\n${end.motive}\n` : "") +
      `\n결말 ${meta.endings.length}/${STORY_ENDINGS.length}${firstEnding ? " (새 결말!)" : ""} · 곁에 남은 사람 ${end.allies}/5\n` +
      `순자산 ${fmtKRW(nw)} · ${getHousing().ko} · 평판 ${state.reputation}` +
      (next ? `\n다음 등급 ${next[0]}까지 ${fmtKRW(next[1] - nw)}` : "\n최고 등급!") +
      (newly.length ? `\n새 시작 특성 열림: ${newly.join(", ")}` : "") +
      `\n최고 기록 ${meta.best.grade} (${fmtKRW(meta.best.nw)}) · ${meta.runs}번째 인생`,
    [
      { label: lang === "ko" ? "인생 요약 카드 저장" : "Save life card", onClick: () => { saveLifeCard(); setTimeout(finishRunMenu, 300); } },
      { label: lang === "ko" ? "새 인생 시작" : "New life", onClick: () => openOriginPicker() },
      { label: lang === "ko" ? "이 인생 끝없이 계속" : "Keep playing", onClick: () => { state.demoMode = false; saveState(); render(); } }
    ],
    end.card
  ), 1500);
}
function finishRunMenu() {
  openModal(lang === "ko" ? "다음은?" : "Next?", "", [
    { label: lang === "ko" ? "새 인생 시작" : "New life", onClick: () => openOriginPicker() },
    { label: lang === "ko" ? "이 인생 끝없이 계속" : "Keep playing", onClick: () => { state.demoMode = false; saveState(); render(); } }
  ]);
}

function saveLifeCard() {
  const W = 540, H = 720;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  x.imageSmoothingEnabled = false;
  x.fillStyle = "#14121f"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#2b2540"; x.fillRect(12, 12, W - 24, H - 24);
  x.fillStyle = "#14121f"; x.fillRect(18, 18, W - 36, H - 36);
  const sc = document.querySelector("#scene canvas");
  if (sc) x.drawImage(sc, 30, 30, W - 60, Math.round((W - 60) * sc.height / sc.width));
  const r = state.runOver || { nw: calcNetWorth(), grade: gradeOf(calcNetWorth()) };
  const F = (sz, b) => `${b ? "bold " : ""}${sz}px Galmuri11, monospace`;
  x.textAlign = "center";
  x.fillStyle = "#ffd45a"; x.font = F(96, 1); x.fillText(r.grade, W / 2, 330);
  x.fillStyle = "#fff"; x.font = F(26, 1); x.fillText(`순자산 ${fmtKRW(r.nw)}`, W / 2, 380);
  x.fillStyle = "#b8b0d8"; x.font = F(16); x.fillText(`${state.originKo || "흙수저"} · ${getHousing().ko} · ${Math.min(state.day, RUN_DAYS)}일`, W / 2, 412);
  const endTitle = r.ending || (state.runOver && state.runOver.ending);
  if (endTitle) { x.fillStyle = "#ffd45a"; x.font = F(20, 1); x.fillText(`결말 · ${endTitle}`, W / 2, 442); }
  x.textAlign = "left"; x.font = F(15); x.fillStyle = "#e8e4ff";
  const all = (state.chronicle || []).slice().reverse();
  const key = all.filter((l) => !/업적 해금/.test(l));
  const lines = (key.length >= 6 ? key : all).slice(endTitle ? -7 : -8);
  lines.forEach((l, i) => {
    let t = String(l);
    while (x.measureText(t).width > W - 80 && t.length > 4) t = t.slice(0, -2);
    if (t !== String(l)) t = t.slice(0, -1) + "…";
    x.fillText(t, 40, (endTitle ? 478 : 460) + i * 26);
  });
  x.textAlign = "center"; x.fillStyle = "#7c74a8"; x.font = F(14);
  x.fillText(`바닥부터 60일 · 시드 #${state.seed}`, W / 2, H - 36);
  const a = document.createElement("a");
  a.download = `zero-to-equity-${r.grade}-${state.seed}.png`;
  a.href = cv.toDataURL("image/png");
  a.click();
}

function openOriginPicker(challengeId, cancelable) {
  const meta = loadMeta();
  const cancel = cancelable ? [{ label: lang === "ko" ? "취소 (지금 인생 계속)" : "Cancel", onClick: () => {} }] : [];
  openModal(
    lang === "ko" ? "어떤 인생으로 시작할까?" : "Choose your start",
    lang === "ko" ? `${RUN_DAYS}일 안에 최대한 부자가 되는 것이 목표. 15·30·45일에 피할 수 없는 위기가 온다.` : `Get as rich as you can in ${RUN_DAYS} days. Crises hit on days 15, 30, 45.`,
    ORIGINS.map((o) => {
      const open = meta.unlocked.includes(o.id);
      return {
        label: open ? `${o.ko} — ${o.descKo}` : `🔒 ${o.ko} (${o.unlock}등급 이상 달성 시 열림)`,
        disabled: !open,
        onClick: () => startRun(o.id, challengeId)
      };
    }).concat(window.Life ? [Life.pickerOption()] : []).concat([{ label: lang === "ko" ? `🏆 오늘의 랭킹전: 30일에 얼마 벌까? (모두 같은 판${(meta.rank || {})[kstDay()] ? ` · 오늘 최고 ${meta.rank[kstDay()].toLocaleString()}점` : ""})` : "🏆 Daily ranked: 30 days", onClick: () => startRank(challengeId) }, { label: lang === "ko" ? `⏱ 타임어택: 5천만 원까지 며칠? (흙수저${meta.ta ? ` · 최고 ${meta.ta.day}일 ${fmtClock(meta.ta.ms)}` : ""})` : "⏱ Time attack: ₩50M", onClick: () => { startRun("plain", challengeId); state.mode = "ta"; state.taMs = 0; state.chronicle.unshift("[D1] 타임어택 시작: 5천만 원까지"); saveState(); render(); } }, { label: lang === "ko" ? `📅 오늘의 판 (시드 #${todaySeed()}, 모두 같은 판 · 흙수저)` : `📅 Daily run (#${todaySeed()})`, onClick: () => startRun("plain", challengeId, todaySeed()) }]).concat(cancel)
  );
}
function startRun(originId, challengeId, seed) {
  const ch = challengeId || (document.getElementById("sel-challenge") || {}).value || "standard";
  state = createInitialState(ch, seed);
  const o = ORIGINS.find((x) => x.id === originId) || ORIGINS[0];
  o.apply(state);
  state.origin = o.id;
  state.originKo = o.ko;
  state.chronicle = [`[D1] ${o.ko}로 시작 (시드 #${state.seed}${seed ? " · 오늘의 판" : ""})`];
  state.daily = !!seed;
  // 왜 길바닥에 있는가, 무엇을 원하는가
  const ms = MOTIVES[o.id] || MOTIVES.plain;
  const mv = ms[state.seed % ms.length];
  state.motive = mv.id;
  state.chronicle.unshift(`[D1] 다짐: ${mv.goal}`);
  saveState();
  render();
  openModal(`${o.ko}의 첫날 밤`, mv.intro, [{ label: lang === "ko" ? `다짐한다: ${mv.goal}` : "Begin", onClick: () => {} }], "crisis_cold");
}


// 정산 영수증 모양 (style.css 와 따로 둔다)
(function addReceiptCss() {
  const st = document.createElement("style");
  st.textContent = `
.receipt{position:fixed;left:50%;top:6%;transform:translateX(-50%);z-index:9000;min-width:260px;padding:14px 18px 12px;background:#f4efe1;color:#2b2540;font-family:Galmuri11,monospace;font-size:15px;border:3px solid #0b0f17;box-shadow:6px 6px 0 #0b0f17;pointer-events:none;animation:rc-in .25s steps(4) both}
.receipt b{display:block;text-align:center;margin-bottom:8px;letter-spacing:2px;border-bottom:2px dashed #8f88b5;padding-bottom:6px}
.receipt div{display:flex;justify-content:space-between;gap:24px;padding:2px 0;opacity:0;animation:rc-line .2s steps(2) forwards}
.receipt .tot{border-top:2px dashed #8f88b5;margin-top:6px;padding-top:6px;font-weight:700;font-size:17px}
.receipt .pos{color:#1f8a4c}.receipt .neg{color:#c2334a}
.receipt.out{transition:opacity .4s;opacity:0}
@keyframes rc-in{from{transform:translate(-50%,-20px);opacity:0}to{transform:translate(-50%,0);opacity:1}}
@keyframes rc-line{to{opacity:1}}
@media (max-width:700px){.receipt{top:8%;font-size:13px;min-width:220px}}`;
  document.head.appendChild(st);
})();
let receipt = null;
function showReceipt(lines, nwBefore) {
  const old = document.getElementById("receipt");
  if (old) old.remove();
  const el = document.createElement("div");
  el.id = "receipt";
  el.className = "receipt";
  const d = calcNetWorth() - nwBefore;
  el.innerHTML = `<b>D${state.day - 1} 정산</b>` + lines.map(([k, v], i) => `<div style="animation-delay:${i * 0.12}s"><span>${k}</span><span class="${v < 0 ? "neg" : "pos"}">${v < 0 ? "-" : "+"}${fmtKRW(Math.abs(v))}</span></div>`).join("") +
    `<div class="tot" style="animation-delay:${lines.length * 0.12}s"><span>순자산</span><span class="${d < 0 ? "neg" : "pos"}">${d < 0 ? "▼" : "▲"} ${fmtKRW(Math.abs(d))}</span></div>`;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add("out"), 2300);
  setTimeout(() => el.remove(), 2700);
}

function endDay() {
  if (state.mode === "ta" && state.taDone) { openOriginPicker(); return; }
  if (state.mode === "rank" && state.rankDone) { openOriginPicker(); return; }
  if (state.mode === "life" && window.Life && Life.isOver()) { Life.finish(); return; }
  if (state.mode !== "ta" && state.mode !== "rank" && state.demoMode && state.day >= RUN_DAYS) {
    finishRun();
    return;
  }
  const nwBefore = calcNetWorth() - (state.dayEarn || 0);
  receipt = [];
  if (state.dayEarn) receipt.push(["오늘 번 돈", state.dayEarn]);
  state.dayEarn = 0;

  settleStaff();
  const passive = calcDailyPassiveNet();
  if (state.ownedAssets.length) {
    state.cash = Math.max(0, state.cash + passive);
    receipt.push(["자는 동안 번 돈", passive]);
    state.idleDays += 1;
    addLog(`${lang === "ko" ? "패시브 정산" : "Passive"}: ${fmtKRW(passive)}`, passive >= 0 ? "good" : "bad");
  }

  // Step market prices & daily compound debt interest
  const macro = getMacro();
  const drift = macro.id === "tech_boom" ? 0.04 : macro.id === "stagflation" ? -0.03 : 0.005;
  state.marketPrices = state.marketPrices || { meme_coin: 10000, bluechip_etf: 100000, reit_unit: 1000000 };
  state.marketHistory = state.marketHistory || { meme_coin: [10000], bluechip_etf: [100000], reit_unit: [1000000] };
  state.marketHoldings = state.marketHoldings || { meme_coin: 0, bluechip_etf: 0, reit_unit: 0 };
  const mr = mulberry(((state.seed || 1) * 131 + state.day * 977) >>> 0);
  const crashDrift = state.crashPath && state.day <= 38 ? (state.crashPath === "recover" ? 0.035 : -0.04) : 0;
  for (const m of MARKET_ASSETS) {
    const cur = state.marketPrices[m.id] || m.base;
    const z = (mr() + mr() + mr() - 1.5) * 1.4;
    const ret = drift + crashDrift + m.kappa * Math.log(m.base / Math.max(1, cur)) + m.sigma * z;
    const next = Math.max(100, Math.round(cur * Math.exp(ret)));
    state.marketPrices[m.id] = next;
    const hist = state.marketHistory[m.id] || [cur];
    hist.push(next);
    state.marketHistory[m.id] = hist.slice(-10);
    const held = state.marketHoldings[m.id] || 0;
    if (held > 0 && m.yieldRate > 0) {
      const div = Math.round(next * held * m.yieldRate);
      state.cash += div;
      addLog(`${lang === "ko" ? m.ko : m.en} 배당/임대 +${fmtKRW(div)}`, "good");
    }
  }
  if (state.debt > 0) {
    const dailyRate = (0.002 + 0.012 * Math.max(0, (850 - state.credit) / 450)) * (state.mode === "life" ? 0.5 : 1); // 인생 모드는 120일이라 복리를 반으로
    state.debt = Math.round(state.debt * (1 + dailyRate));
  }

  // 하루 생활비
  // 돈이 늘면 씀씀이도 는다(사치 관성), 결혼하면 1.5배
  const living = Math.round(((LIVING_COST[state.housingId] || 0) + Math.max(0, calcNetWorth()) * 0.0008) * (state.married ? 1.5 : 1));
  if (state.insured) {
    const prem = Math.max(5000, Math.round(Math.max(0, calcNetWorth()) * 0.0006));
    if (state.cash >= prem) { state.cash -= prem; receipt.push(["보험료", -prem]); } else { state.insured = false; addLog("보험료를 못 내서 보험이 해지됐다", "bad"); }
  }
  if (living > 0) {
    if (state.cash >= living) {
      state.cash -= living;
      receipt.push(["생활비", -living]);
    } else {
      state.cash = 0;
      state.mental = Math.max(0, state.mental - 10);
      state.stamina = Math.max(0, state.stamina - 10);
      addLog(lang === "ko" ? "생활비가 모자라 끼니를 걸렀다 (체력·정신 -10)" : "Skipped meals (-10 Stam/Men)", "bad");
    }
  }

  // 30일 누진세: 현금만이 아니라 시장자산까지 본다(주식으로 옮겨 피하기 방지)
  const taxBase = state.cash + getMarketPortfolioValue();
  if (state.day % 30 === 0 && taxBase > 1000000) {
    const taxRate = taxBase > 50000000 ? 0.15 : 0.06;
    const shield = ((state.trust || {}).npc_tax_jung || 0) >= 30 ? 0.5 : 1.0;
    const taxDue = Math.min(state.cash, Math.round(taxBase * taxRate * 0.5 * shield));
    state.cash = Math.max(0, state.cash - taxDue);
    receipt.push(["세금", -taxDue]);
    addLog(`${lang === "ko" ? "월간 누진세 정산" : "Monthly Tax"} -${fmtKRW(taxDue)}`, "warn");
  }

  // 빚 폭탄 & 강제 마진콜
  const eri = calcERI();
  // 빚 폭탄: 빚이 현금보다 훨씬 많을 때 드물게 터지는 큰 사고.
  // 예전엔 쿨다운 없이 매일 최대 45%라 빚이 쌓이면 연달아 터졌다(테스터 '너무 자주 뜬다' 12/11).
  // 이제: 한 번 터지면 25일 쉬고, 한 판에 최대 3번, 하루 확률 최대 15%. 위험 구간 첫날엔 경고만 한다.
  if (state.debt > 0 && eri > 1.2 && !state.swanWarned) {
    state.swanWarned = true;
    addLog(lang === "ko" ? "⚠ 빚이 현금보다 너무 많다. 이대로면 '빚 폭탄'이 터질 수 있다 (현금 1/4 손실·신용 하락)" : "⚠ Debt far exceeds cash: a Debt Bomb may hit", "warn");
  } else if (state.debt > 0 && eri > 1.2 && (state.swanCount || 0) < 3 && state.day - (state.lastSwan || -99) >= 25 && rand() < Math.min(0.15, 0.03 * eri)) {
    state.lastSwan = state.day;
    state.swanCount = (state.swanCount || 0) + 1;
    const loss = Math.round(state.cash * 0.25);
    state.cash = Math.max(0, state.cash - loss);
    state.credit = Math.max(0, state.credit - 60);
    playSfx("warn");
    addLog(lang === "ko" ? `빚 폭탄! 빚이 현금보다 너무 많아 일이 꼬였다 (-${fmtKRW(loss)}, 신용 -60)` : `Debt Bomb! (-${fmtKRW(loss)}, Credit -60)`, "bad");
    bigMoment(lang === "ko" ? "빚 폭탄" : "DEBT BOMB", lang === "ko" ? `빚이 현금보다 너무 많았다 · -${fmtKRW(loss)}` : `-${fmtKRW(loss)}`, "bust");

    if (eri >= 3.0 || state.credit < 450) {
      const seized = Math.round(getMarketPortfolioValue() * 0.95);
      if (seized > 0) {
        state.marketHoldings = { tbill_bond: 0, meme_coin: 0, bluechip_etf: 0, kr_tech_stock: 0, reit_unit: 0 };
        const paidDebt = Math.min(state.debt, seized);
        state.debt -= paidDebt;
        state.cash += Math.max(0, seized - paidDebt);
        addLog(lang === "ko" ? `강제 마진콜 발동! 시장자산 청산 → 부채 -${fmtKRW(paidDebt)}` : `Margin Call! Liquidated ${fmtKRW(paidDebt)}`, "bad");
        addChronicle("강제 마진콜 발동 — 보유 시장자산 청산");
      }
    }
  }

  let h = getHousing();
  if (state.day % 7 === 0) {
    state.macroIdx = Math.floor(mulberry(((state.seed || 1) * 17 + state.day) >>> 0)() * MACRO_CYCLES.length);
    addLog(`${lang === "ko" ? "경기 전환" : "Macro Shift"}: ${lang === "ko" ? getMacro().ko : getMacro().en}`, "warn");
  }
  if (state.day % 7 == 0 && h.weeklyRent > 0 && state.ownHome !== state.housingId) {
    const rentDiscount = ((state.trust || {}).npc_goshiwon_mgr || 0) >= 30 ? 0.9 : 1.0;
    const dueRent = Math.round(h.weeklyRent * rentDiscount);
    if (state.cash >= dueRent) {
      state.cash -= dueRent;
      receipt.push(["월세", -dueRent]);
      addLog(`${lang === "ko" ? "주간 월세 납부" : "Weekly Rent"} -${fmtKRW(dueRent)}`, "warn");
    } else {
      // 퇴거: 보증금에서 밀린 월세와 위약금(30%)을 떼고, 한 단계 아래 집으로 간다.
      const idx = HOUSINGS.findIndex((x) => x.id === state.housingId);
      const left = Math.max(0, Math.round((state.deposit || 0) * 0.7) - dueRent);
      let down = HOUSINGS[Math.max(0, idx - 1)];
      if (left < down.deposit) down = HOUSINGS[0];
      state.cash += left - down.deposit;
      state.deposit = down.deposit;
      state.housingId = down.id;
      state.credit = Math.max(0, state.credit - 50);
      h = getHousing();
      playSfx("warn");
      addLog(lang === "ko" ? `월세 미납으로 퇴거 → ${down.ko} (보증금 30% 손해, 신용 -50)` : `Evicted → ${down.en} (Credit -50)`, "bad");
      bigMoment(lang === "ko" ? "쫓겨났다" : "EVICTED", lang === "ko" ? `${down.ko}로 내려간다` : down.en, "bust");
      addChronicle(`월세 미납 퇴거 → ${down.ko}`);
    }
  }

  state.stamina = Math.max(0, Math.min(state.maxStamina || 100, state.stamina + h.stamRec));
  state.hygiene = h.id === "penthouse" ? 100 : Math.max(0, Math.min(100, state.hygiene + h.hygDelta));
  state.mental = Math.max(0, Math.min(100, state.mental + h.menDelta));
  // ── 수치끼리 서로 영향을 준다 ──
  if (state.hygiene < 20) { addRep(-2); state.mental = Math.max(0, state.mental - 3); addLog("씻지 못해 사람들이 피한다 (평판 -2, 정신 -3)", "bad"); }
  if (state.married) state.mental = Math.min(100, state.mental + 2);
  if ((state.storyFlags || []).some((f) => /^ally_/.test(f))) state.mental = Math.min(100, state.mental + 1);
  state.lowStamDays = state.stamina < 25 ? (state.lowStamDays || 0) + 1 : 0;
  // 병은 갑자기 오지 않는다: 쓰러지기 전에 몸이 먼저 신호를 보낸다.
  if (state.lowStamDays === 2) addLog("몸살 기운이 돈다. 이틀만 더 이러면 쓰러진다 (잘 먹고 쉬기·집 옮기기)", "warn");
  if (state.lowStamDays === 3) addLog("기침이 멎지 않는다. 내일도 무리하면 병원에 실려 간다", "bad");
  if (state.mental < 25 && state.cash > 100000 && rand() < 0.25) {
    const spend = Math.round(state.cash * 0.04);
    state.cash -= spend;
    receipt.push(["홧김 소비", -spend]);
    addLog(`마음이 허해서 홧김에 써 버렸다 (-${fmtKRW(spend)})`, "bad");
  }
  const burnout = state.mental <= 0;
  state.day += 1;
  if (burnout) {
    state.burnoutDay = state.day;
    state.mental = 15;
    playSfx("warn");
    addLog(lang === "ko" ? "번아웃! 몸이 안 움직인다. 오늘은 AP 6만 쓸 수 있다." : "Burnout! Only 6 AP today.", "bad");
    addChronicle("번아웃으로 하루를 반쯤 날림");
    bigMoment(lang === "ko" ? "번아웃" : "BURNOUT", lang === "ko" ? "오늘은 AP 6" : "6 AP today", "bust");
  }
  state.ap = Math.max(1, apMax() - (state.owedAp || 0));
  state.owedAp = 0;
  // 평판은 가만히 두면 식는다
  if (state.reputation > 0) state.reputation = Math.max(0, state.reputation - 2);
  state.dailyLuckUses = {};
  for (const k of Object.keys(state.jobUse || {})) state.jobUse[k] = Math.floor(state.jobUse[k] / 2);

  playSfx("click");
  saveState();
  render();
  if (receipt.length) showReceipt(receipt, nwBefore);
  if (window.sceneAct) window.sceneAct("sleep");
  if (checkRank()) return;
  if (state.mode === "life" && window.Life && Life.dayStart()) return;
  const ta = checkTimeAttack();
  if (ta === true) return;
  if (!triggerCrisis() && ta !== "mark" && !triggerShock()) triggerPendingEvent();
}

function drawPixelRect(ctx, x, y, w, h, fill, stroke = "#0b0f17") {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
}

const HOUSING_SVGS = {
  street_box: `<svg viewBox="0 0 48 48" width="46" height="46" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 38h32M12 38l4-16h16l4 16M16 22l8-6 8 6"/><circle cx="37" cy="12" r="3" stroke="#64748b"/></svg>`,
  goshiwon: `<svg viewBox="0 0 48 48" width="46" height="46" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="10" width="28" height="28" rx="2"/><rect x="16" y="16" width="8" height="8"/><path d="M14 38v-8h10v8"/></svg>`,
  oneroom: `<svg viewBox="0 0 48 48" width="46" height="46" fill="none" stroke="#34d399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22l18-12 18 12v18H6V22z"/><rect x="14" y="26" width="8" height="8"/><path d="M28 40V28h6v12"/></svg>`,
  officetel: `<svg viewBox="0 0 48 48" width="46" height="46" fill="none" stroke="#60a5fa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="6" width="24" height="36" rx="2"/><path d="M18 13h4M26 13h4M18 20h4M26 20h4M18 27h4M26 27h4M20 42v-7h8v7"/></svg>`,
  penthouse: `<svg viewBox="0 0 48 48" width="46" height="46" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 40h32M12 40V16l12-8 12 8v24"/><path d="M18 22h12M18 29h12M24 8v-4M18 6l2 2M30 6l-2 2"/></svg>`
};

function drawWorldCanvas() {
  // Minimal Dark-Modern UI mode: updates Hero Net Worth, SVG Tier Emblem, Badges & 6-Axis breakdown.
  const nwEl = document.getElementById("hud-networth");
  const mktEl = document.getElementById("hud-mktval");
  const debtTopEl = document.getElementById("hud-debt-top");
  const seedEl = document.getElementById("hud-seed");
  const knowEl = document.getElementById("val-know");
  const svgEl = document.getElementById("hero-tier-svg");
  const badgeEl = document.getElementById("hero-badges");

  if (nwEl) {
    const target = calcNetWorth();
    const from = drawWorldCanvas.shown ?? target;
    drawWorldCanvas.shown = target;
    if (from !== target) {
      nwEl.classList.remove("bump");
      void nwEl.offsetWidth;
      nwEl.classList.add("bump");
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 450);
        nwEl.textContent = fmtKRW(from + (target - from) * (1 - Math.pow(1 - k, 3)));
        if (k < 1 && drawWorldCanvas.shown === target) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    } else nwEl.textContent = fmtKRW(target);
  }
  const depEl = document.getElementById("hud-deposit");
  if (depEl) depEl.textContent = fmtKRW(state.deposit || 0);
  const livEl = document.getElementById("hud-living");
  if (livEl) livEl.textContent = `${fmtKRW(LIVING_COST[state.housingId] || 0)}/${lang === "ko" ? "일" : "day"}`;
  const sceneEl = document.getElementById("scene");
  if (sceneEl && window.renderScene) window.renderScene(state, state.housingId);
  if (mktEl) mktEl.textContent = fmtKRW(getMarketPortfolioValue());
  if (debtTopEl) debtTopEl.textContent = fmtKRW(state.debt);
  if (seedEl) seedEl.textContent = `#${state.seed || 0}`;
  if (knowEl) knowEl.textContent = `지식 IT${state.knowledge.it}·M${state.knowledge.media}·E${state.knowledge.economy}`;
  if (badgeEl) {
    const unlocked = ACHIEVEMENTS.filter((a) => a.check(state));
    badgeEl.innerHTML = unlocked.slice(0, 6).map((a) => `<span class="ach-badge">★ ${lang === "ko" ? a.ko : a.en}</span>`).join("");
  }
}

function renderSparklineSvg(history) {
  const pts = history && history.length >= 2 ? history : [1, 1];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = Math.max(1, max - min);
  const coords = pts.map((v, i) => {
    const x = Math.round((i / (pts.length - 1)) * 72);
    const y = Math.round(22 - ((v - min) / span) * 18);
    return `${x},${y}`;
  }).join(" ");
  const up = pts[pts.length - 1] >= pts[0];
  return `<svg viewBox="0 0 72 24" width="72" height="24" style="vertical-align:middle;margin-left:6px"><polyline fill="none" stroke="${up ? "#34d399" : "#f87171"}" stroke-width="2" points="${coords}"/></svg>`;
}

function renderPhoneBody() {
  const body = document.getElementById("phone-body");
  body.innerHTML = "";

  if (currentTab === "labor") {
    const sv = (o, type, emergency) => {
      const eff = [o.stam ? `체력 +${o.stam}` : "", o.men ? `정신 +${o.men}` : "", o.hyg ? `위생 +${o.hyg}` : ""].filter(Boolean).join(", ");
      body.appendChild(makeCard(
        `${lang === "ko" ? o.ko : o.en}${emergency ? (lang === "ko" ? " (비상)" : " (emergency)") : ""}`,
        `${o.ap} AP • ${o.cost ? fmtKRW(o.cost) : "0원"} • ${eff}${emergency ? " • 평판 -3" : ""}`,
        type === "meal" ? (lang === "ko" ? "먹기" : "Eat") : (lang === "ko" ? "씻기" : "Wash"),
        state.ap < o.ap || state.cash < o.cost,
        () => doFreeSurvival(type, emergency)
      ));
    };
    const tierNow = getHousing().tier;
    const mealO = survivalOpt("meal"), washO = survivalOpt("wash");
    sv(mealO, "meal", false);
    if (washO) sv(washO, "wash", false);
    else body.appendChild(makeCard(lang === "ko" ? "가사도우미" : "Housekeeper", lang === "ko" ? "씻기·청소는 저절로 (생활비에 포함, 매일 위생 100)" : "Auto hygiene", "✓", true, () => {}));
    if (tierNow >= 2 && state.cash < mealO.cost) sv(SURVIVAL.street_box.meal, "meal", true);
    let shownLocked = 0;
    for (const j of JOBS) {
      if (j.maxTier && tierNow > j.maxTier) continue;
      const locked = isJobLocked(j);
      const reqLocked = tierNow < (j.minTier || 1) || state.credit < j.minCred || state.reputation < (j.minRep || 0) || state.knowledge.it < (j.reqIt || 0) || state.knowledge.economy < (j.reqEcon || 0);
      if (reqLocked && shownLocked++ >= 1) continue;
      const reqs = `체력≥${-j.stam}, 위생≥${j.minHyg}${j.minRep ? `, 평판≥${j.minRep}` : ""}${j.reqIt ? `, IT≥${j.reqIt}` : ""}${j.reqEcon ? `, 경제≥${j.reqEcon}` : ""}`;
      body.appendChild(makeCard(
        (reqLocked ? "🔒 다음: " : "") + (lang === "ko" ? j.ko : j.en),
        `${j.ap} AP • ${fmtKRW(j.payMin)}~${fmtKRW(j.payMax)}${((state.jobUse || {})[j.id] || 0) > 0 ? ` • 일감 ${Math.round(Math.max(0.55, 1 - (j.payMin >= 150000 ? 0.2 : 0.12) * state.jobUse[j.id]) * 100)}%` : ""} (${reqs})`,
        lang === "ko" ? "실행" : "Work",
        locked,
        () => doJob(j.id)
      ));
    }
  } else if (currentTab === "luck") {
    const maxK = Math.max(state.knowledge.it, state.knowledge.media, state.knowledge.economy);
    const bossBonus = ((state.trust || {}).npc_scrap_boss || 0) >= 25 ? 0.05 : 0;
    const macroOffset = getMacro().luckOffset;
    for (const c of LUCK_CARDS) {
      const locked = isLuckLocked(c);
      const used = ((state.dailyLuckUses || {})[c.id]) || 0;
      const until = ((state.luckCooldownUntil || {})[c.id]) || 0;
      const cdLeft = Math.max(0, until - state.day);
      let tag = "";
      if (c.tier === 3 && maxK >= c.reqK) tag = lang === "ko" ? " [저평가 해독]" : " [Undervalued]";
      if (c.tier === 4 && !locked) tag = lang === "ko" ? " [VIP 인바운드]" : " [VIP Inbound]";
      if (cdLeft > 0) tag += ` [CD ${cdLeft}d]`;
      else if (c.dailyLimit > 0) tag += ` [${used}/${c.dailyLimit}]`;
      const effProb = Math.max(0.01, Math.min(0.95, c.prob + bossBonus + macroOffset));
      const reqs = `지식≥${c.reqK}, 평판≥${c.reqRep}, 판단≥${c.reqJudg}, 계층≥T${c.minTier}${c.reqCul ? `, 문화≥${c.reqCul}` : ""}${c.reqNpc ? `, 한대표 신뢰≥${c.reqTrust}` : ""}`;
      body.appendChild(makeCard(
        (lang === "ko" ? c.ko : c.en) + tag,
        `${c.ap} AP • 비용 ${fmtKRW(c.cost)} • 승률 ${Math.round(effProb * 100)}% • x${c.mult} (${reqs})`,
        cdLeft > 0 ? `${cdLeft}d` : (lang === "ko" ? "도전" : "Try"),
        locked,
        () => doLuck(c.id)
      ));
    }
  } else if (currentTab === "market") {
    const hTier = getHousing().tier;
    const hintAcc = Math.round(Math.min(0.88, 0.45 + 0.008 * state.judgment) * 100);
    for (const m of MARKET_ASSETS) {
      const price = ((state.marketPrices || {})[m.id]) || m.base;
      const hist = ((state.marketHistory || {})[m.id]) || [price];
      const held = ((state.marketHoldings || {})[m.id]) || 0;
      const locked = hTier < m.minTier;
      const buyCost = Math.round(price * (1 + m.fee));
      const meanSignal = price < m.base * 0.95 ? (lang === "ko" ? "저평가" : "Under") : price > m.base * 1.1 ? (lang === "ko" ? "과열" : "Hot") : (lang === "ko" ? "중립" : "Fair");
      const el = document.createElement("div");
      el.className = "card";
      el.innerHTML = `<div class="card-info"><strong>${lang === "ko" ? m.ko : m.en} (${held}주) ${renderSparklineSvg(hist)}</strong><small>시세 ${fmtKRW(price)} • ${state.judgment >= 20 ? `[판단: ${meanSignal}]` : `[힌트 ${hintAcc}%]`} • 계층≥T${m.minTier}</small></div>`;
      const btnWrap = document.createElement("div");
      btnWrap.style.display = "flex";
      btnWrap.style.gap = "4px";
      const bBuy = document.createElement("button");
      bBuy.className = "btn-act";
      bBuy.textContent = "매수 10";
      bBuy.disabled = locked || state.ap < 1 || state.cash < buyCost;
      bBuy.addEventListener("click", () => buyMarketUnit(m.id));
      const bSell = document.createElement("button");
      bSell.className = "btn-act";
      bSell.textContent = "매도 10";
      bSell.disabled = state.ap < 1 || held <= 0;
      bSell.addEventListener("click", () => sellMarketUnit(m.id));
      btnWrap.append(bBuy, bSell);
      el.appendChild(btnWrap);
      body.appendChild(el);
    }
    const loanLim = getLoanLimit();
    body.appendChild(makeCard(
      lang === "ko" ? `신용대출 (한도 ${fmtKRW(loanLim)})` : `Credit Loan (Limit ${fmtKRW(loanLim)})`,
      state.day < (state.loanBanUntil || 0)
        ? (lang === "ko" ? `개인회생 뒤 대출 금지 (D${state.loanBanUntil}까지)` : `Loans banned until D${state.loanBanUntil}`)
        : (lang === "ko" ? "1 AP • ₩200,000 차입 • 집 주소·신용≥400 필요" : "1 AP • Borrow ₩200,000 • Needs address & Credit≥400"),
      lang === "ko" ? "대출" : "Borrow",
      state.debt + 200000 > loanLim || state.ap < 1 || state.day < (state.loanBanUntil || 0),
      () => takeCreditLoan(200000)
    ));
    if (state.debt > 0) {
      body.appendChild(makeCard(
        lang === "ko" ? "개인회생 신청 (소프트락 방지)" : "File Personal Rehab",
        lang === "ko" ? "6 AP • 부채 80% 탕감 / 거리 강등 / 신용 420" : "6 AP • 80% debt cut / Street reset",
        lang === "ko" ? "신청" : "File",
        state.ap < 6,
        filePersonalRehab
      ));
    }
  } else if (currentTab === "leverage") {
    const cap = Math.max(0, getHousing().tier - 1);
    const n = state.staff || 0;
    if (cap > 0 || n > 0) {
      body.appendChild(makeCard(
        lang === "ko" ? `알바 고용 (${n}/${cap}명)` : `Hire staff (${n}/${cap})`,
        lang === "ko" ? `1 AP • 내 AP 없이 매일 ₩80,000~130,000 벌어 옴 • 인건비 ₩70,000 • 가끔 사고` : `1 AP • earns ₩80k-130k/day • wage ₩70k • accidents`,
        lang === "ko" ? "고용" : "Hire",
        state.ap < 1 || n >= cap,
        () => hireStaff(1)
      ));
      if (n > 0) body.appendChild(makeCard(lang === "ko" ? "알바 한 명 정리" : "Let one go", "1 AP", lang === "ko" ? "정리" : "Fire", state.ap < 1, () => hireStaff(-1)));
    } else {
      body.appendChild(makeCard(lang === "ko" ? "알바 고용 (원룸부터)" : "Hire staff (from One-room)", lang === "ko" ? "집이 원룸 이상이면 사람을 쓸 수 있다" : "Needs One-room+", "🔒", true, () => {}));
    }
    if (state.ownedAssets.length) {
      body.appendChild(makeCard(
        lang === "ko" ? "보유 자산 유지보수" : "Maintain Assets",
        `3 AP • 방치 ${state.idleDays}일째 → 수입 ${Math.round(Math.max(0.15, Math.exp(-0.04 * state.idleDays)) * 100)}%`,
        lang === "ko" ? "관리" : "Maintain",
        state.ap < 3,
        maintainAssets
      ));
    }
    for (const a of ASSETS) {
      const owned = state.ownedAssets.includes(a.id);
      const locked = isAssetLocked(a);
      const reqText = `${a.kType.toUpperCase()}≥${a.reqK}, 판단≥${a.reqJudg}, 계층≥T${a.minTier}${a.reqCred ? `, 신용≥${a.reqCred}` : ""}`;
      body.appendChild(makeCard(
        lang === "ko" ? a.ko : a.en,
        owned ? (lang === "ko" ? "운영 중" : "Active") : `6 AP • ${fmtKRW(a.cost)} • ${reqText}`,
        owned ? "OK" : (lang === "ko" ? "구축" : "Build"),
        locked,
        () => buyAsset(a.id)
      ));
    }
  } else if (currentTab === "life") {
    body.appendChild(makeCard(
      state.insured ? "🛡 종합 보험 (가입 중)" : "🛡 종합 보험 가입",
      `1 AP • 매일 순자산 0.06% (지금 ${fmtKRW(Math.max(5000, Math.round(Math.max(0, calcNetWorth()) * 0.0006)))}) • 병원비 80%·화재·전세사기 70% 막아 줌`,
      state.insured ? "해지" : "가입",
      state.ap < 1,
      () => { state.ap -= 1; state.insured = !state.insured; addLog(state.insured ? "종합 보험 가입" : "보험 해지", "warn"); saveState(); render(); }
    ));
    if (state.debt > 0) {
      body.appendChild(makeCard(
        lang === "ko" ? `부채 상환 (${fmtKRW(state.debt)})` : `Repay Debt (${fmtKRW(state.debt)})`,
        lang === "ko" ? "1 AP • ₩100,000씩 상환 • 신용 +15(하루 1번)" : "1 AP • Repay ₩100,000 • Credit +15 (once a day)",
        lang === "ko" ? "상환" : "Pay",
        state.cash < 100000 || state.ap < 1,
        () => repayDebt(100000)
      ));
    }
    for (const k of ["it", "media", "economy"]) {
      if (state.knowledge[k] >= 100) continue;
      body.appendChild(makeCard(
        `${k.toUpperCase()} ${lang === "ko" ? "독학" : "Study"} (${state.knowledge[k]})`,
        `3 AP • ₩20,000 • +10 ${k.toUpperCase()}, +2 판단력`,
        lang === "ko" ? "학습" : "Study",
        state.ap < 3 || state.cash < 20000,
        () => studyKnowledge(k)
      ));
    }
    for (const c of CULTURE_ACTIVITIES) {
      const locked = state.ap < c.ap || state.cash < c.cost || state.hygiene < (c.minHyg || 0) || (c.reqCul && (state.culture || 0) < c.reqCul) || (c.reqRep && state.reputation < c.reqRep);
      body.appendChild(makeCard(
        lang === "ko" ? c.ko : c.en,
        `${c.ap} AP • ${fmtKRW(c.cost)} • 문화+${c.cul}, 정신+${c.men}`,
        lang === "ko" ? "체험" : "Do",
        locked,
        () => doCulture(c.id)
      ));
    }
    for (const n of CONTACTS) {
      const tr = ((state.trust || {})[n.id]) || 0;
      const locked = state.ap < 3 || (state.culture || 0) < n.reqCul || tr >= 100;
      body.appendChild(makeCard(
        `${lang === "ko" ? n.ko : n.en} (신뢰 ${tr})`,
        lang === "ko" ? n.perkKo : n.perkEn,
        lang === "ko" ? "교류(3AP)" : "Meet(3AP)",
        locked,
        () => meetContact(n.id)
      ));
    }
    for (const h of HOUSINGS) {
      if (h.id === "street_box") continue;
      const current = state.housingId === h.id;
      const locked = current || state.cash + (state.deposit || 0) < h.deposit;
      body.appendChild(makeCard(
        lang === "ko" ? h.ko : h.en,
        `보증금 ${fmtKRW(h.deposit)}(지금 보증금은 돌려받음) • 주세 ${fmtKRW(h.weeklyRent)} • 생활비 ${fmtKRW(LIVING_COST[h.id] || 0)}/일`,
        current ? (lang === "ko" ? "거주중" : "Current") : (lang === "ko" ? "이사" : "Move"),
        locked,
        () => upgradeHousing(h.id)
      ));
    }
    const chronText = (state.chronicle || []).slice(0, 4).join(" / ");
    body.appendChild(makeCard(
      lang === "ko" ? "인생 연대기 (최근 기록)" : "Life Chronicle",
      chronText || "-",
      lang === "ko" ? "결산" : "View",
      false,
      showEndingAndAchievements
    ));
    if (getHousing().tier < 3) {
      body.appendChild(makeCard(
        "[잠김] ??? — 상위 사교계 & VIP 딜",
        "조건 힌트: 오피스텔(Tier 3) + 문화 25 + 평판 70 달성 시 해금",
        "잠김",
        true,
        () => {}
      ));
    }
  }
}

function makeCard(title, sub, btnText, disabled, onClick) {
  const el = document.createElement("div");
  el.className = "card";
  el.innerHTML = `<div class="card-info"><strong>${title}</strong><small>${sub}</small></div>`;
  const btn = document.createElement("button");
  btn.className = "btn-act";
  btn.type = "button";
  btn.textContent = btnText;
  btn.disabled = disabled;
  btn.addEventListener("click", onClick);
  el.appendChild(btn);
  return el;
}

function render() {
  const h = getHousing();
  if (window.Life) Life.renderUi();
  document.getElementById("hud-day").textContent = state.mode === "ta" ? `⏱ ${fmtClock(state.taMs || 0)} · D${state.day}` : state.mode === "rank" ? `🏆 Day ${Math.min(state.day, RANK_DAYS)} / ${RANK_DAYS}` : state.mode === "life" && window.Life ? Life.hud() : state.demoMode ? `Day ${state.day} / ${RUN_DAYS}` : `Day ${state.day}`;
  document.getElementById("hud-ap").textContent = `AP ${state.ap}/${apMax()}`;
  document.getElementById("hud-cash").textContent = fmtKRW(state.cash);
  const pv = calcDailyPassiveNet();
  document.getElementById("hud-passive").textContent = `${pv < 0 ? "-" : "+"}${fmtKRW(Math.abs(pv))}/${lang === "ko" ? "일" : "day"}`;
  document.getElementById("hud-passive").style.color = pv < 0 ? "var(--danger)" : "";
  document.getElementById("hud-macro").textContent = `${lang === "ko" ? "경기" : "Macro"}: ${lang === "ko" ? getMacro().ko : getMacro().en}`;
  document.getElementById("ui-housing-name").textContent = lang === "ko" ? h.ko : h.en;
  const ko = lang === "ko";
  document.getElementById("btn-mode").textContent = state.demoMode ? (ko ? `${RUN_DAYS}일 한 판` : `${RUN_DAYS}-day run`) : (ko ? "끝없이 모드" : "Endless mode");
  document.getElementById("btn-bgm").textContent = bgmEnabled ? (ko ? "음악 켬" : "Music on") : (ko ? "음악 끔" : "Music off");
  document.getElementById("btn-sfx").textContent = sfxEnabled ? (ko ? "효과음 켬" : "SFX on") : (ko ? "효과음 끔" : "SFX off");

  document.getElementById("bar-stamina").style.width = `${state.stamina}%`;
  {
    const mx = state.maxStamina || 100, vs = document.getElementById("val-stamina"), hh = getHousing();
    vs.textContent = mx < 100 ? `${state.stamina}/${mx}` : state.stamina;
    const why = `밤마다 집에서 체력 +${hh.stamRec} (${hh.ko})` + (mx < 100 ? ` · 최대 체력 ${mx} (큰 병을 버텨서 줄었다)` : "");
    vs.title = why; const bar = document.getElementById("bar-stamina"); if (bar && bar.parentElement) bar.parentElement.title = why;
  }
  document.getElementById("bar-hygiene").style.width = `${state.hygiene}%`;
  document.getElementById("val-hygiene").textContent = state.hygiene;
  document.getElementById("bar-mental").style.width = `${state.mental}%`;
  document.getElementById("val-mental").textContent = state.mental;

  document.getElementById("val-credit").textContent = `${lang === "ko" ? "신용" : "Credit"} ${state.credit}`;
  document.getElementById("val-rep").textContent = `${lang === "ko" ? "평판" : "Rep"} ${state.reputation}`;
  document.getElementById("val-judg").textContent = `${lang === "ko" ? "판단력" : "Judg"} ${state.judgment}`;
  document.getElementById("val-culture").textContent = `${lang === "ko" ? "문화" : "Culture"} ${state.culture || 0}`;
  const eri = calcERI();
  document.getElementById("val-eri").textContent = eri > 1.2 ? (lang === "ko" ? `⚠ 빚 위험 ${eri.toFixed(1)}` : `Risk ERI ${eri.toFixed(1)}`) : (lang === "ko" ? "빚 위험 없음" : "Risk Safe");
  document.getElementById("phone-debt").textContent = `${lang === "ko" ? "부채" : "Debt"} ${fmtKRW(state.debt)}`;

  const slotIdx = Math.min(3, Math.floor((apMax() - state.ap) / 3) + (apMax() === 6 ? 2 : 0));
  const slotsKo = ["09:00 • 오전", "13:00 • 오후", "18:00 • 야간", "23:00 • 심야"];
  const slotsEn = ["09:00 • Morning", "13:00 • Afternoon", "18:00 • Evening", "23:00 • Late"];
  document.getElementById("phone-time").textContent = lang === "ko" ? slotsKo[slotIdx] : slotsEn[slotIdx];

  const ps = document.getElementById("phone-stats");
  if (ps) {
    const bar = (k, v, c) => `<span class="ps"><i>${k}</i><b style="width:${Math.max(0, Math.min(100, v))}%;background:${c}"></b><em>${v}</em></span>`;
    ps.innerHTML = bar(ko ? "체력" : "STA", state.stamina, "#34d399") + bar(ko ? "위생" : "HYG", state.hygiene, "#38bdf8") + bar(ko ? "정신" : "MEN", state.mental, "#a78bfa") + `<span class="ps cash">${fmtKRW(state.cash)}</span>`;
  }
  const logEl = document.getElementById("event-log");
  logEl.innerHTML = state.logs.map((l) => `<div class="log-entry ${l.tone}">${l.msg}</div>`).join("");

  const teaserEl = document.getElementById("next-teaser");
  if (teaserEl) {
    const nextH = HOUSINGS[HOUSINGS.findIndex((x) => x.id === state.housingId) + 1];
    let msgKo, msgEn;
    const rentDue = state.day % 7 === 0 && getHousing().weeklyRent > 0;
    if (rentDue && state.cash < getHousing().weeklyRent) {
      msgKo = `오늘 밤 월세 ${fmtKRW(getHousing().weeklyRent)}! 못 내면 퇴거돼요. (지금 현금 ${fmtKRW(state.cash)})`;
      msgEn = `Rent ${fmtKRW(getHousing().weeklyRent)} due tonight!`;
    } else if (state.burnoutDay === state.day) {
      msgKo = "번아웃 중: 오늘은 무리하지 말고 급식소·도서관으로 정신력을 채우세요.";
      msgEn = "Burnout: rest today, refill Mental.";
    } else if (state.mental < 20) {
      msgKo = "정신력이 바닥이에요. 0이 되면 다음 날 번아웃(AP 절반)이 옵니다.";
      msgEn = "Mental is low. At 0 you burn out tomorrow (half AP).";
    } else if (!state.ownedAssets.length && state.housingId !== "street_box") {
      msgKo = "다음 목표: 미디어 20(거지→부자 채널) 또는 IT 30(1인 SaaS)으로 '자는 동안 버는 돈'을 여세요.";
      msgEn = "Next: Media 20 or IT 30 to unlock passive income.";
    } else if (nextH) {
      const need = Math.max(0, nextH.deposit - state.cash - (state.deposit || 0));
      msgKo = need > 0 ? `다음 목표: '${nextH.ko}' 보증금까지 ${fmtKRW(need)} 남음.` : `'${nextH.ko}'(으)로 이사할 수 있어요! 생활 탭에서 이사하세요.`;
      msgEn = need > 0 ? `Next: ${fmtKRW(need)} more for ${nextH.en}.` : `You can move to ${nextH.en}!`;
    } else {
      msgKo = "펜트하우스 도착. 이제 남은 건 어떤 부자로 끝낼지입니다(결산·업적).";
      msgEn = "Penthouse reached. Choose what kind of rich you become.";
    }
    teaserEl.textContent = lang === "ko" ? msgKo : msgEn;
  }

  drawWorldCanvas();
  renderPhoneBody();
}

document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentTab = btn.dataset.tab;
    playSfx("click");
    renderPhoneBody();
  });
});

document.getElementById("btn-end-day").addEventListener("click", () => {
  if (!document.getElementById("modal-backdrop").classList.contains("hidden")) return;
  endDay();
});
document.getElementById("btn-menu").addEventListener("click", (e) => {
  const open = document.getElementById("controls-area").classList.toggle("open");
  e.currentTarget.setAttribute("aria-expanded", String(open));
});
document.getElementById("btn-toggle-phone").addEventListener("click", () => {
  document.getElementById("phone-bezel").classList.toggle("collapsed");
});
document.getElementById("btn-bgm").addEventListener("click", toggleBgm);
document.getElementById("btn-ending").addEventListener("click", showEndingAndAchievements);
document.getElementById("btn-export").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `zero_to_equity_day${state.day}.json`;
  a.click();
});
document.getElementById("btn-import").addEventListener("click", () => {
  document.getElementById("file-import").click();
});
document.getElementById("file-import").addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (typeof parsed.day !== "number" || typeof parsed.cash !== "number") throw new Error("Invalid save");
      state = { ...createInitialState(), ...parsed };
      saveState();
      render();
      addLog("세이브 불러오기 완료", "good");
    } catch (_) {
      addLog("세이브 파일 형식 오류 (기존 상태 유지)", "bad");
      render();
    }
  };
  reader.readAsText(file);
});
document.getElementById("btn-sfx").addEventListener("click", () => {
  sfxEnabled = !sfxEnabled;
  render();
});
document.getElementById("btn-lang").addEventListener("click", () => {
  lang = lang === "ko" ? "en" : "ko";
  render();
});
document.getElementById("btn-mode").addEventListener("click", () => {
  state.demoMode = !state.demoMode;
  saveState();
  render();
});
document.getElementById("btn-reset").addEventListener("click", () => {
  openOriginPicker(document.getElementById("sel-challenge").value || "standard", true);
});
document.getElementById("sel-challenge").addEventListener("change", (e) => {
  openOriginPicker(e.target.value || "standard", true);
});

window.addEventListener("keydown", (e) => {
  if (e.code === "Tab") {
    e.preventDefault();
    document.getElementById("phone-bezel").classList.toggle("collapsed");
  }
  if (e.code === "Space" && e.target.tagName !== "BUTTON" && document.getElementById("modal-backdrop").classList.contains("hidden") && !document.getElementById("big-moment")) {
    e.preventDefault();
    endDay();
  }
  const tabKeys = { Digit1: "labor", Digit2: "luck", Digit3: "market", Digit4: "leverage", Digit5: "life" };
  if (tabKeys[e.code]) {
    currentTab = tabKeys[e.code];
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === currentTab));
    renderPhoneBody();
  }
});

render();
if (!localStorage.getItem(STORAGE_KEY) || state.day === 1 && !state.origin) openOriginPicker();
else if (state.runOver && state.demoMode) finishRunMenu();
