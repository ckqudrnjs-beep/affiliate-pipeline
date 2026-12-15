// 인생 모드 1장 · 인생 길 'labor' (인력사무소 몸일) 전용 사건 줄기
// 10일째 "매일 새벽 인력사무소에 나가 얼굴을 판다"(c1r_labor)를 고른 사람만 본다.
// 인물: 곽 씨(봉고차 맨 뒷자리 오십 대 고참, 가르쳐 주는 사람), 도 반장(아파트 현장 반장, a 길), 태식이(봉고차 또래, b 길 팀 동료)
// 둘째 갈림: a = 도 반장 현장 직영(안정·서열) / b = 태식이와 철거 팀 '새벽철거'(단가·책임) / left
// 새 플래그: c1r_labor_kwak, c1r_labor_ledger, c1r_labor_back, c1r_labor_cough, c1r_labor_taesik, c1r_labor_gear,
//   c1r_labor_a, c1r_labor_b, c1r_labor_left, c1r_labor_edu, c1r_labor_a_wait, c1r_labor_noins, c1r_labor_signal,
//   c1r_labor_b_cut, c1r_labor_dust_job, c1r_labor_crew, c1r_labor_fund, c1r_labor_b_split, c1r_labor_co,
//   c1r_labor_reported, c1r_labor_hidden, c1r_labor_a_cold, c1r_labor_rested, c1r_labor_worn, c1r_labor_tools,
//   c1r_labor_ref, c1r_labor_prep, c1r_labor_care, c1r_labor_reserve, c1r_labor_win, c1r_labor_fall, c1r_labor_steady
var CH1 = (window.CH1 = window.CH1 || { events: [], quests: [] });
(function () {
  var has = function (s, f) { return (s.storyFlags || []).indexOf(f) >= 0; };
  var setF = function (s, f) { s.storyFlags = s.storyFlags || []; if (s.storyFlags.indexOf(f) < 0) s.storyFlags.push(f); };
  var stam = function (s, n) { s.stamina = Math.max(0, Math.min(s.maxStamina || 100, (s.stamina || 0) + n)); };
  var men = function (s, n) { s.mental = Math.max(0, Math.min(100, (s.mental || 0) + n)); };
  var hyg = function (s, n) { s.hygiene = Math.max(0, Math.min(100, (s.hygiene || 0) + n)); };
  var cash = function (s, n) { s.cash = Math.max(0, (s.cash || 0) + n); };
  var judg = function (s, n) { s.judgment = Math.max(0, (s.judgment || 0) + n); };
  var cred = function (s, n) { s.credit = Math.max(0, Math.min(1000, (s.credit || 0) + n)); };
  var rep = function (n) { if (typeof addRep === "function") addRep(n); };
  var tr = function (s, k, n) { s.trust = s.trust || {}; s.trust[k] = Math.max(0, Math.min(100, (s.trust[k] || 0) + n)); };
  var p = function (base, bonus) { return Math.max(0.1, Math.min(0.9, base + bonus)); }; // 확률은 10~90% 안
  var kn = function (s, k) { return (s.knowledge && s.knowledge[k]) || 0; };
  var addKn = function (s, k, n) { s.knowledge = s.knowledge || {}; s.knowledge[k] = (s.knowledge[k] || 0) + n; };
  // 갚을 돈 n: 가진 현금에서 먼저 빼고 모자라면 빚으로 남긴다. 결과 글귀("-₩a, 빚 +₩d")를 돌려준다.
  var debtOrPay = function (s, n) { var a = Math.min(s.cash || 0, n), d = n - a; cash(s, -a); if (d > 0) s.debt = (s.debt || 0) + d; return a > 0 ? ("-" + fmtKRW(a) + (d > 0 ? ", 빚 +" + fmtKRW(d) : "")) : ("빚 +" + fmtKRW(d)); };
  void hyg; void tr; void kn; void addKn;

  var L = function (s) { return has(s, "c1r_labor"); };
  var isA = function (s) { return has(s, "c1r_labor_a"); };
  var lane = function (s) { return L(s) && (has(s, "c1r_labor_a") || has(s, "c1r_labor_b")); };
  var unflag = function (s, f) { s.storyFlags = (s.storyFlags || []).filter(function (x) { return x !== f; }); };
  // 이 길에서 쌓은 것(+)과 몸·양심에 남은 빚(-). 결말 확률을 움직인다.
  var GOOD = ["c1r_job", "c1r_labor_kwak", "c1r_labor_gear", "c1r_labor_signal", "c1r_labor_crew", "c1r_labor_reported", "c1r_labor_tools", "c1r_labor_ref", "c1r_labor_prep", "c1r_labor_care", "c1r_labor_rested", "c1r_labor_ledger"];
  var BAD = ["c1r_labor_back", "c1r_labor_worn", "c1r_labor_co", "c1r_labor_dust_job", "c1r_labor_hidden", "c1r_labor_noins", "c1r_labor_b_split", "c1r_labor_cough"];
  var NAME = { c1r_job: "정식 서류", c1r_labor_kwak: "곽 씨의 가르침", c1r_labor_gear: "제대로 된 장비", c1r_labor_signal: "신호수 손", c1r_labor_crew: "팀원들의 믿음", c1r_labor_reported: "산재 신고를 도운 일", c1r_labor_tools: "곽 씨 공구", c1r_labor_ref: "곽 씨의 소개", c1r_labor_prep: "미리 써 본 서류", c1r_labor_care: "몸 관리", c1r_labor_rested: "제때 쉰 허리", c1r_labor_ledger: "현장 기록",
    c1r_labor_back: "계단에서 다친 허리", c1r_labor_worn: "주사로 버틴 허리", c1r_labor_co: "숯 난로 그날", c1r_labor_dust_job: "석면 야간 일", c1r_labor_hidden: "숨긴 사고", c1r_labor_noins: "보험 뺀 계약", c1r_labor_b_split: "떠난 팀원", c1r_labor_cough: "먼지 기침" };
  var names = function (s, list) { return list.filter(function (f) { return has(s, f); }).slice(0, 3).map(function (f) { return NAME[f]; }); };
  // 결말 글 끝에 붙는 '왜': 가진 것만 최대 3개씩
  var why = function (s, keep) { var g = names(s, GOOD), b = names(s, BAD); return (g.length ? " " + (keep ? "지켜 준 것: " : "도운 것: ") + g.join(", ") + "." : " 쌓아 둔 것이 없었다.") + (b.length ? " 발목 잡은 것: " + b.join(", ") + "." : ""); };
  // 이긴 확률: 쌓은 것 0이면 base(15~25%), 좋은 것 5~6개면 70~80%
  var winP = function (s, base, j) { var g = GOOD.filter(function (f) { return has(s, f); }).length, b = BAD.filter(function (f) { return has(s, f); }).length; return p(base, g * 0.1 - b * 0.08 + (j || 0) * 0.005); };
  var FINALS = ["ch1r_labor_a_final_allin", "ch1r_labor_b_final_allin", "ch1r_labor_final_keep"];
  var seenFinal = function (s) { return FINALS.some(function (id) { return (s.seenEvents || []).indexOf(id) >= 0; }); };
  var seenBongo = function (s) { return (s.seenEvents || []).indexOf("ch1r_labor_bongo") >= 0; };

  CH1.events.push(
    // ───────── 1막: 첫 주 ─────────
    { id: "ch1r_labor_bongo", act: 1, minDay: 11, card: "work", must: true, reqFlags: ["c1r_labor"],
      when: function (s) { return L(s); },
      titleKo: "봉고차 맨 뒷자리",
      descKo: "새벽 다섯 시 십 분. 인력사무소 앞 봉고차에 남은 자리는 맨 뒷줄 가운데뿐이다. 옆에는 무릎에 공구 가방을 올린 오십 대 아저씨. 목장갑 손등에 매직으로 '곽'이라고 써 있다. 오늘은 신축 현장 자재 정리, 일당 ₩130,000에서 소개비 10%를 뗀다.",
      choices: [
        { labelKo: "곽 씨에게 현장 얘기를 묻는다 (체력 -22)", stam: -22, lean: { t: 1 },
          fx: function (s) { cash(s, 117000); if (rand() < p(0.4, (s.reputation || 0) * 0.01 + ((s.hygiene || 0) - 40) * 0.005)) { setF(s, "c1r_labor_kwak"); return "곽 씨는 철거만 이십 년이라고 했다. \"장갑은 두 겹, 허리 말고 무릎으로 들어.\" 내릴 때 내일도 이 차 타라고 했다. +₩117,000"; } men(s, -2); return "곽 씨는 \"해 보면 알아\" 하고 모자를 눌러썼다. 현장에서 내내 그 사람 손만 훔쳐봤다. +₩117,000, 정신 -2"; } },
        { labelKo: "눈을 붙여 체력을 아낀다 (체력 -14)", stam: -14, lean: { t: -1 },
          fx: function (s) { cash(s, 117000); if (rand() < p(0.35, (50 - (s.stamina || 0)) * 0.01)) { stam(s, -12); men(s, -3); return "졸다 내리는 바람에 남은 일이 시멘트 몰탈 포대였다. 해 질 녘엔 손가락이 굽은 채 안 펴졌다. +₩117,000, 체력 -12, 정신 -3"; } return "사십 분을 잤다. 내리자마자 몸이 덜 굳어 있었다. 반장이 시킨 건 비닐 걷기였다. +₩117,000"; } },
        { labelKo: "현장 이름과 반장 번호를 적어 둔다 (체력 -22)", stam: -22, judg: 1, lean: { h: 1, s: 1 }, setFlags: ["c1r_labor_ledger"],
          fx: function (s) { cash(s, 117000); return "휴대폰 메모장에 날짜, 현장 주소, 반장 이름, 시작 05:40. 옆에서 곽 씨가 \"그거 나중에 돈 된다\" 했다. +₩117,000, 판단 +1"; } }
      ] },

    { id: "ch1r_labor_hoist", act: 1, minDay: 12, place: "jobcenter", card: "work",
      when: function (s) { return L(s) && seenBongo(s); },
      titleKo: "멈춘 호이스트",
      descKo: "신축 오피스텔 9층. 자재용 호이스트가 고장 나서 석고보드를 계단으로 올려야 한다. 한 장에 25킬로, 오늘 안에 300장. 앞사람들은 두 장씩 어깨에 얹고 뛰어 올라간다. 일당은 소개비 떼고 ₩117,000.",
      choices: [
        { labelKo: "짝을 지어 한 장씩 든다 (AP 6, 체력 -22)", ap: 6, stam: -22, lean: { s: 1, t: 1 },
          fx: function (s) { cash(s, 117000); if (has(s, "c1r_labor_kwak") || rand() < p(0.4, (s.reputation || 0) * 0.01)) { setF(s, "c1r_labor_kwak"); return "곽 씨가 보드 반대쪽 끝을 잡았다. 계단참마다 숨을 맞췄다. 느리다고 반장이 두 번 쳐다봤지만 저녁에 허리는 멀쩡했다. +₩117,000"; } stam(s, -8); return "짝 하겠다는 사람이 없었다. 혼자 한 장씩 이백 번 넘게 오르내렸다. +₩117,000, 체력 -8"; } },
        { labelKo: "두 장씩 지고 뛴다 (AP 6, 체력 -32)", ap: 6, stam: -32, lean: { s: -2 },
          fx: function (s) { cash(s, 117000); if (rand() < p(0.3, (s.stamina || 0) < 50 ? 0.25 : 0)) { setF(s, "c1r_labor_back"); men(s, -4); return "6층 계단참에서 허리가 뜨끔했다. 남은 시간은 반쯤 접힌 채 날랐다. +₩117,000, 정신 -4"; } cash(s, 20000); return "반장이 빨리 끝낸 셋한테 만 원짜리 두 장씩 더 쥐여 줬다. 밤에 허리가 뻐근했지만 그냥 잤다. +₩137,000"; } },
        { labelKo: "수리 기다리자고 한다 (AP 4, 체력 -10)", ap: 4, stam: -10, lean: { s: 2, h: 1 },
          fx: function (s) { if (rand() < p(0.35, (s.judgment || 0) * 0.02)) { cash(s, 117000); rep(2); return "점심 전에 수리 기사가 왔다. 남은 보드는 호이스트로 올라갔다. 반장이 \"말 잘했다\"며 내 이름을 다시 물었다. +₩117,000, 평판 +2"; } cash(s, 55000); men(s, -4); return "\"기다릴 사람은 집에 가.\" 반일 치 ₩55,000을 받고 내려왔다. 오후에 기사가 왔다는 얘기는 나중에 들었다. 정신 -4"; } }
      ] },

    { id: "ch1r_labor_dust", act: 1, minDay: 14, place: "jobcenter", card: "work",
      when: function (s) { return L(s) && seenBongo(s); },
      titleKo: "마스크 세 장",
      descKo: "상가 칸막이 철거 날. 벽돌을 깨면 하얀 가루가 천장까지 찬다. 반장 상자에 방진 마스크가 세 장 남았고 오늘 조는 다섯이다. 일당은 소개비 떼고 ₩126,000. 다들 상자 쪽을 힐끔거린다.",
      choices: [
        { labelKo: "마스크 하나를 먼저 집는다 (체력 -25)", stam: -25, lean: { t: -1, s: 1 },
          fx: function (s) { cash(s, 126000); if (rand() < 0.4) { rep(-2); return "늦게 온 사람이 내 얼굴을 한 번 보고 수건을 감았다. 점심때 그쪽 자리엔 아무도 안 앉았다. +₩126,000, 평판 -2"; } return "숨 쉴 때마다 필터가 빨려 들어왔다. 목은 깨끗했다. +₩126,000"; } },
        { labelKo: "마스크를 양보하고 젖은 수건을 쓴다 (체력 -25)", stam: -25, lean: { t: 2, s: -1 },
          fx: function (s) { cash(s, 126000); if (rand() < p(0.55, -((s.hygiene || 0) - 40) * 0.006)) { setF(s, "c1r_labor_cough"); stam(s, -6); return "저녁부터 마른기침이 났다. 침에 회색 가루가 섞여 나왔다. +₩126,000, 체력 -6"; } setF(s, "c1r_labor_kwak"); men(s, 4); return "곽 씨가 쉬는 시간에 자기 여벌 마스크를 던져 줬다. \"양보는 한 번만 해. 폐는 하나야.\" +₩126,000, 정신 +4"; } },
        { labelKo: "시장에서 마스크를 사 온다 (₩4,000, AP 2)", reqCash: 4000, cash: -4000, ap: 2, stam: -20, lean: { s: 2 },
          fx: function (s) { if (rand() < p(0.45, (s.reputation || 0) * 0.01)) { cash(s, 126000); return "뛰어갔다 왔다. 반장이 시계를 보더니 그냥 들어가라고 했다. 마스크 두 장을 산 김에 하나는 옆 사람 줬다. +₩126,000"; } cash(s, 63000); men(s, -3); return "삼십 분 늦었다고 반일로 쳤다. 목은 지켰고 일당은 반이 됐다. +₩63,000, 정신 -3"; } }
      ] },

    { id: "ch1r_labor_sore", act: 1, minDay: 15, place: "hospital", card: "health",
      when: function (s) { return L(s) && seenBongo(s); },
      titleKo: "팔이 안 올라간다",
      descKo: function (s) { return "사흘 연달아 현장을 나갔더니 아침에 팔이 어깨 위로 안 올라간다. 양말 신는 데 일 분이 걸렸다. 정형외과 벽에 '물리치료 본인부담 ₩6,000, 도수치료 ₩80,000'이 붙어 있다." + (has(s, "c1r_labor_back") ? " 계단에서 뜨끔했던 허리도 아직 시큰하다." : ""); },
      choices: [
        { labelKo: "물리치료 받고 하루 쉰다 (₩6,000, AP 4)", reqCash: 6000, cash: -6000, ap: 4, lean: { s: 1 },
          fx: function (s) { var g = s.housingId === "street_box" ? 8 : 18; stam(s, g); if (has(s, "c1r_labor_back") && rand() < 0.5) { unflag(s, "c1r_labor_back"); return "찜질팩에 전기 자극 이십 분. 의사가 허리는 근육이 놀란 거라고, 일주일 무리하지 말라 했다. 체력 +" + g; } return "찜질팩이 뜨거웠다. 하루 쉰 값은 일당 하나였다. 체력 +" + g; } },
        { labelKo: "파스 붙이고 일 나간다 (₩4,000, 체력 -20)", reqCash: 4000, cash: -4000, stam: -20, lean: { s: -1 },
          fx: function (s) { cash(s, 117000); if (rand() < p(0.3, (s.stamina || 0) < 40 ? 0.25 : 0)) { setF(s, "c1r_labor_back"); men(s, -3); return "파스 냄새 때문에 봉고차에서 다들 창문을 열었다. 오후에 허리가 한 번 걸렸다. +₩117,000, 정신 -3"; } return "두 시간쯤 지나니 몸이 풀렸다. 밤에는 다시 굳었다. +₩117,000"; } },
        { labelKo: "도수치료로 한 번에 푼다 (₩80,000, AP 3)", reqCash: 80000, cash: -80000, ap: 3, stam: 28, men: 3, lean: { s: 2 },
          fx: function (s) { unflag(s, "c1r_labor_back"); return "치료사가 엄지로 어깨뼈 밑을 눌렀다. 소리가 날 뻔했다. 나올 때 팔이 귀까지 올라갔다. 하루 일당 가까운 돈이었다. 체력 +28, 정신 +3"; } }
      ] },

    { id: "ch1r_labor_halfday", act: 1, minDay: 17, place: "jobcenter", card: "legal",
      when: function (s) { return L(s) && seenBongo(s); },
      titleKo: "반나절은 어디로",
      descKo: "어제 오전 열한 시에 비가 쏟아져 현장이 멈췄다. 반장은 \"반나절 치는 사무소에서 받아\" 했고 소장은 \"현장이 안 줬는데 어떻게 줘\" 한다. ₩65,000이 둘 사이에 끼었다. 옆에 봉고차에서 자주 본 또래 태식이가 같은 말을 듣고 서 있다.",
      choices: [
        { labelKo: "적어 둔 시간을 내민다 (현장 기록 있어야)", ap: 2, lean: { h: 1 }, req: function (s) { return has(s, "c1r_labor_ledger"); },
          fx: function (s) { if (rand() < p(0.55, (s.judgment || 0) * 0.02 + (s.reputation || 0) * 0.005)) { cash(s, 65000); return "메모를 본 소장이 반장한테 전화했다. 통화는 짧았다. 현금으로 ₩65,000. 태식이가 \"그거 나도 적을걸\" 했다."; } men(s, -4); return "\"메모는 니가 쓴 거잖아.\" 소장이 장부를 덮었다. 그래도 다음 날부터 내 이름 옆에 시간을 같이 적기 시작했다. 정신 -4"; } },
        { labelKo: "태식이랑 같이 따진다 (AP 2, 정신 -3)", ap: 2, men: -3, lean: { t: 2, h: 1 },
          fx: function (s) { setF(s, "c1r_labor_taesik"); if (rand() < p(0.4, (s.reputation || 0) * 0.01 + leanOf("t", s) * 0.05)) { cash(s, 65000); return "둘이 버티니까 소장이 귀찮은 얼굴로 봉투를 꺼냈다. ₩65,000씩. 태식이가 번호를 찍어 줬다. \"형 말 잘하네.\""; } rep(-2); return "\"둘 다 내일은 쉬어.\" 목소리가 커서 대기실이 조용해졌다. 태식이가 나가면서 번호를 줬다. 평판 -2"; } },
        { labelKo: "말없이 넘긴다 (정신 -5)", men: -5, lean: { s: 1, t: -1 },
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.01)) { rep(2); return "다음 날 소장이 첫 차에 내 이름을 불렀다. 조용한 사람이 편하단다. ₩65,000을 그렇게 샀다. 평판 +2"; } return "다음 날도 그다음 날도 소장은 아무 말 없었다. 반나절은 그냥 비 맞은 셈이 됐다."; } }
      ] },

    { id: "ch1r_labor_gear", act: 1, minDay: 19, place: "market", card: "market",
      when: function (s) { return L(s) && seenBongo(s) && !has(s, "c1r_labor_gear"); },
      titleKo: "작업용품 가게",
      descKo: function (s) { return "시장 끝 작업용품 가게. 천장에 코팅장갑 묶음, 무릎 보호대, 방한 내피가 매달려 있다. 주인 할아버지가 \"현장 다니면 손부터 간다\"며 장갑 열 켤레 묶음을 든다." + (has(s, "c1x_work_boots") ? " 안전화는 이미 발에 맞는 게 있다." : " 내 운동화 앞코가 시멘트 가루로 하얗다."); },
      choices: [
        { labelKo: "장갑·무릎 보호대·내피 한 벌 (₩48,000)", reqCash: 48000, cash: -48000, lean: { s: 2 }, setFlags: ["c1r_labor_gear"],
          msgKo: "봉투가 묵직했다. 할아버지가 내피는 한 치수 크게 입으라고, 땀이 식으면 그게 더 춥다고 했다. 다음 현장부터 무릎 꿇는 게 덜 무섭다." },
        { labelKo: "코팅장갑 묶음만 산다 (₩7,000)", reqCash: 7000, cash: -7000, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.3, (s.reputation || 0) * 0.01 + (has(s, "c1r_labor_kwak") ? 0.2 : 0))) { setF(s, "c1r_labor_gear"); return (has(s, "c1r_labor_kwak") ? "\"곽 씨랑 다니는 총각이구먼.\" " : "\"새벽마다 지나가는 총각이구먼.\" ") + "할아버지가 누가 맡기고 안 찾아간 무릎 보호대를 덤으로 얹었다."; } return "장갑만 챙겼다. 보호대는 다음 일당 들어오면 사기로 했다."; } },
        { labelKo: "찢어진 장갑으로 버틴다 (정신 -2)", men: -2, lean: { s: -2 },
          fx: function (s) { if (rand() < p(0.4, (s.stamina || 0) < 40 ? 0.2 : 0)) { stam(s, -10); return "이틀 뒤 철근 끝이 장갑 구멍으로 들어왔다. 보건소에서 세 바늘 꿰맸다. " + debtOrPay(s, 15000) + ", 체력 -10"; } return "엄지 구멍에 테이프를 세 바퀴 감았다. 이번 주는 이걸로 간다."; } }
      ] },

    { id: "ch1r_labor_lunchbox", act: 1, minDay: 13, place: "home", card: "food",
      when: function (s) { return L(s) && seenBongo(s); },
      titleKo: "새벽 네 시 반 밥",
      descKo: function (s) { return "알람이 네 시 반에 운다. 현장 함바집 밥값은 한 끼 ₩7,000, 반장이 일당에서 뗀다. " + (s.housingId === "street_box" ? "박스집엔 밥솥이 없다. 편의점 불빛만 멀리 보인다." : "어젯밤 밥을 해 뒀으면 도시락이 되고, 안 했으면 편의점이다.") + " 눈꺼풀이 붙어 있다."; },
      choices: [
        { labelKo: "도시락을 싸 간다 (방이 있어야, AP 2)", ap: 2, lean: { s: 1, t: -1 }, req: function (s) { return s.housingId !== "street_box"; },
          fx: function (s) { stam(s, 12); men(s, 2); return has(s, "c1r_labor_kwak") ? "밥에 김치, 멸치볶음. 곽 씨가 내 반찬통을 열어 보더니 멸치를 하나 집어 갔다. \"부지런하네.\" 체력 +12, 정신 +2" : "밥에 김치, 계란 하나. 컨테이너 구석에서 혼자 먹었다. 배는 든든했다. 체력 +12, 정신 +2"; } },
        { labelKo: "함바집에서 먹는다 (₩7,000)", reqCash: 7000, cash: -7000, stam: 15, lean: { t: 1 },
          fx: function (s) { if (rand() < p(0.35, (s.reputation || 0) * 0.01)) { rep(1); return "같은 상에 앉은 목수 아저씨가 다음 주 현장 얘기를 해 줬다. 반찬은 짜고 사람은 많았다. 체력 +15, 평판 +1"; } return "제육볶음에 시래깃국. 십 분 만에 먹고 일어나야 했다. 체력 +15"; } },
        { labelKo: "굶고 버틴다 (체력 -12)", stam: -12, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.35, (s.stamina || 0) < 40 ? 0.25 : 0)) { men(s, -4); return "열한 시쯤 눈앞이 하얘졌다. 반장이 사탕 두 개를 던져 주며 그늘에 앉아 있으라 했다. 체력 -12, 정신 -4"; } return "물로 배를 채웠다. 오후 세 시가 제일 길었다. 체력 -12"; } }
      ] },

    { id: "ch1r_labor_seat", act: 1, minDay: 16, place: "jobcenter", card: "work",
      when: function (s) { return L(s) && seenBongo(s); },
      titleKo: "한 자리 남은 봉고",
      descKo: "새벽 다섯 시 반. 봉고차에 딱 한 자리가 남았다. 남은 사람은 나와 머리가 하얀 할아버지. 할아버지는 \"손주 분유값\"이라고 혼잣말을 한다. 반장은 \"둘이 알아서 해\" 하고 운전석에 앉는다.",
      choices: [
        { labelKo: "할아버지께 양보한다 (정신 -2)", men: -2, lean: { t: 2, h: 1 },
          fx: function (s) { if (rand() < p(0.35, (s.reputation || 0) * 0.01 + (has(s, "c1r_labor_kwak") ? 0.15 : 0))) { cash(s, 55000); stam(s, -10); rep(2); return "소장이 보고 있었다. 오후에 반나절 짐 나르기를 붙여 줬다. +₩55,000, 체력 -10, 평판 +2, 정신 -2"; } return "봉고가 떠났다. 대기실 의자에서 아홉 시까지 앉아 있다 나왔다. 정신 -2"; } },
        { labelKo: "내가 먼저 탄다 (체력 -22)", stam: -22, lean: { t: -2 },
          fx: function (s) { cash(s, 117000); if (rand() < 0.4) { rep(-2); return "문을 닫는데 할아버지가 한 발 물러섰다. 대기실 사람 몇이 그걸 봤다. +₩117,000, 체력 -22, 평판 -2"; } return "할아버지는 다음 차를 기다리겠다고 했다. 창밖으로 손을 한 번 들었다. +₩117,000, 체력 -22"; } },
        { labelKo: "반장에게 정해 달라 한다 (AP 1)", ap: 1, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.01 + (has(s, "c1r_labor_ledger") ? 0.1 : 0))) { cash(s, 117000); stam(s, -22); return "반장이 \"젊은 놈 타\" 했다. 할아버지 얼굴은 못 봤다. +₩117,000, 체력 -22"; } men(s, -3); return "반장이 \"어르신 타세요\" 했다. 맞는 말 같아서 더 할 말이 없었다. 정신 -3"; } }
      ] },

    { id: "ch1r_labor_envelope", act: 1, minDay: 21, place: "bank", card: "money",
      when: function (s) { return L(s) && seenBongo(s); },
      titleKo: "일당 봉투 다섯 장",
      descKo: function (s) { return "일주일 치 일당 봉투가 가방 안주머니에 쌓였다. 봉투마다 소개비 뗀 금액이 볼펜으로 적혀 있다. ATM에 넣으면 통장에 날짜가 찍힌다." + (has(s, "c1r_labor_kwak") ? " 곽 씨는 \"그 줄이 나중에 너를 증명한다\"고 했다." : " 봉투째 들고 다니는 사람이 대부분이다."); },
      choices: [
        { labelKo: "입금하고 날짜별로 적어 둔다 (AP 2)", ap: 2, cred: 8, lean: { h: 1, s: 1 }, setFlags: ["c1r_labor_ledger"],
          fx: function (s) { return (s.housingId === "street_box" ? "통장 주소가 아직 예전 집이다. 그래도 입금은 됐다." : "봉투 다섯 장이 숫자 다섯 줄이 됐다.") + " 메모장에 현장 이름을 날짜 옆에 붙였다. 신용 +8"; } },
        { labelKo: "봉투째 들고 다닌다 (정신 -2)", men: -2, lean: { s: -1 },
          fx: function (s) { if (s.cash >= 30000 && rand() < (s.housingId === "street_box" ? 0.4 : 0.2)) { cash(s, -30000); return "봉고차에서 졸다 깼더니 봉투 하나가 비어 있었다. -₩30,000, 정신 -2"; } return "필요할 때 바로 꺼내 썼다. 얼마 남았는지는 세어 봐야 안다. 정신 -2"; } }
      ] },

    // ───────── 2막: 둘째 갈림길 ─────────
    { id: "ch1r_labor_fork2", act: 2, minDay: 37, card: "work", must: true, reqFlags: ["c1r_labor"],
      when: function (s) { return L(s) && !has(s, "c1r_labor_left") && !has(s, "c1_path_office") && !has(s, "c1_path_stall") && !has(s, "c1r_lane"); },
      titleKo: "어디에 붙나",
      descKo: function (s) { return "인력사무소 한 달째. 아파트 현장 도 반장이 \"직영으로 붙어. 매일 나오고 4대보험 들어 준다\" 했다. " + (has(s, "c1r_labor_taesik") ? "태식이는" : "봉고차에서 자주 본 태식이는") + " \"손 빠른 넷이면 철거 도급 따서 일당 두 배\"라며 나를 끼우자고 한다. " + (has(s, "c1r_labor_kwak") ? "곽 씨는 \"어느 쪽이든 몸이 먼저\"라고만 했다." : "둘 다 이번 주 안에 답을 달란다."); },
      choices: [
        { labelKo: "도 반장 밑 직영으로 붙는다 (정신 -3)", hintKo: "매달 같은 돈. 서열 맨 아래부터", stampKo: "직영 반에 들어갔다", men: -3, lean: { s: 2 }, setFlags: ["c1r_lane", "c1r_labor_a"],
          msgKo: "직영 막내 자리. 일당은 ₩130,000 그대로지만 소개비가 빠지고 아침마다 같은 현장으로 간다. 대신 도 반장 말이 곧 규칙이다.", chron: "도 반장 아파트 현장에 직영으로 붙었다" },
        { labelKo: "태식이와 철거 팀을 꾸린다 (체력 -8)", hintKo: "단가는 세다. 책임도 내 몫이다", stampKo: "철거 팀을 꾸렸다", stam: -8, lean: { s: -1, t: 2 }, setFlags: ["c1r_lane", "c1r_labor_b"],
          msgKo: "팀 이름은 '새벽철거'. 넷 중에 견적 계산할 줄 아는 사람이 나뿐이라 그 일은 내 몫이 됐다. 일이 없는 날엔 아무도 일당을 안 준다.", chron: "태식이와 철거 팀 '새벽철거'를 꾸렸다" },
        { labelKo: "인력사무소 일을 접는다 (정신 -6)", hintKo: "몸일 이야기는 여기서 끝난다", stampKo: "몸일을 접었다", men: -6, stam: 8, lean: { s: 1, t: -1 }, setFlags: ["c1r_labor_left"],
          fx: function (s) { if ((s.cash || 0) < 100000) men(s, -4); var where = has(s, "c1_oh_offer") ? "오 팀장 회사 면접 날짜를 달력에 적었다." : has(s, "c1_stall_offer") ? "동수가 말한 리어카 얘기를 다시 꺼내 봤다." : "고용센터 게시판을 처음부터 다시 봤다."; return "새벽 알람을 껐다. 몸은 하루 만에 가벼워졌는데 통장은 사흘 만에 바닥을 봤다. " + where + " 체력 +8" + ((s.cash || 0) < 100000 ? ", 모아 둔 돈이 얇아 정신 -4 더" : ""); },
          chron: "인력사무소 일을 접고 다른 길을 찾았다" }
      ] },

    // ───────── 2막 a: 직영 ─────────
    { id: "ch1r_labor_a_paper", act: 2, actTo: 3, minDay: 41, place: "jobcenter", card: "legal", reqFlags: ["c1r_labor_a"],
      when: function (s) { return L(s) && !has(s, "c1r_job") && !has(s, "c1r_labor_a_wait"); },
      titleKo: "서류 세 장",
      descKo: "도 반장이 종이 세 장을 내민다. 근로계약서, 4대보험 가입 동의서, 기초안전보건교육 이수증 사본 자리. \"이수증 없으면 다음 달부터 못 들여보내. 교육은 네 시간, ₩30,000.\" 옆 직영 형님은 \"그거 다 하면 손에 쥐는 게 줄어\" 한다.",
      choices: [
        { labelKo: "교육 받고 세 장 다 낸다 (₩30,000, AP 5)", reqCash: 30000, cash: -30000, ap: 5, lean: { h: 1, s: 2 }, setFlags: ["c1r_labor_edu"],
          fx: function (s) { cash(s, 390000); stam(s, -30); if (rand() < p(0.5, (has(s, "c1_id_done") ? 0.25 : -0.15) + (s.judgment || 0) * 0.01 + (s.housingId !== "street_box" ? 0.1 : -0.1))) { setF(s, "c1r_job"); cred(s, 15); return "일요일 교육장 의자에서 네 시간 버텼다. 계약서에 도장, 보험 가입 문자가 왔다. 내 이름이 처음으로 현장 명단 맨 아래 인쇄돼 있었다. 사흘 공수 +₩390,000, 체력 -30, 신용 +15"; } setF(s, "c1r_labor_a_wait"); men(s, -4); return "일요일에 이수증은 받았는데 계약서 주소란에서 막혔다. 반장이 \"주소 정리되면 다시 가져와\" 했다. 사흘 공수 +₩390,000, 체력 -30, 정신 -4"; } },
        { labelKo: "교육은 미루고 이번 주는 일만 한다 (체력 -35)", stam: -35, lean: { s: -1 },
          fx: function (s) { setF(s, "c1r_labor_a_wait"); if (rand() < p(0.4, (s.reputation || 0) * 0.01)) { cash(s, 390000); return "사흘 공수 +₩390,000. 서류는 반장 책상 서랍에 그대로 있다."; } cash(s, 260000); rep(-3); return "사흘째에 원청 안전 점검이 돌았다. 이수증 없는 사람은 컨테이너에서 대기. 이틀 치 +₩260,000, 평판 -3"; } },
        { labelKo: "보험 빼고 일당을 올려 달라 한다 (체력 -35)", stam: -35, lean: { h: -1, s: -2 },
          fx: function (s) { if (rand() < p(0.5, (s.reputation || 0) * 0.005)) { setF(s, "c1r_labor_noins"); cash(s, 420000); return "도 반장이 \"니 선택이다\" 하고 계약서를 접었다. 일당이 만 원 올랐다. 사흘 +₩420,000. 다치면 어디로 가야 하는지는 묻지 않았다."; } setF(s, "c1r_labor_a_wait"); cash(s, 260000); men(s, -5); return "\"보험 싫은 사람은 일용직 가.\" 이틀 치 +₩260,000만 받고 서류는 다시 내 손에 왔다. 정신 -5"; } }
      ] },

    { id: "ch1r_labor_a_rank", act: 2, minDay: 46, card: "work", reqFlags: ["c1r_labor_a"],
      when: function (s) { return L(s); },
      titleKo: "막내 직영의 저녁",
      descKo: "직영 3주째. 일이 끝나면 고참들은 컨테이너에서 장화를 벗고, 막내는 자재를 덮고 공구를 센다. 오늘 도 반장이 신호수 깃발을 들고 나를 불렀다. \"퇴근하고 삼십 분, 크레인 수신호 배워 볼래? 돈은 안 나와.\"",
      choices: [
        { labelKo: "남아서 신호를 배운다 (AP 3, 체력 -10)", ap: 3, stam: -10, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.03 + ((s.stamina || 0) > 50 ? 0.1 : 0))) { setF(s, "c1r_labor_signal"); judg(s, 1); return "주먹 쥐고 엄지 아래, 서서히 내려. 팔 각도가 처음으로 맞았다. 도 반장이 \"손이 정직하네\" 했다. 판단 +1"; } men(s, -3); return "정지와 천천히를 세 번 헷갈렸다. 도 반장이 깃발을 뺏어 들었다. \"내일 또 해.\" 정신 -3"; } },
        { labelKo: "막내 일만 하고 들어간다 (체력 -8)", stam: -8, lean: { t: -1, s: 1 },
          fx: function (s) { if (rand() < p(0.35, (s.reputation || 0) * 0.01)) { rep(2); return "공구 수를 한 번도 안 틀렸다. 고참 하나가 \"막내가 깔끔하다\"고 반장 앞에서 말했다. 평판 +2"; } men(s, 3); return "일곱 시에 샤워실이 비어 있었다. 그거면 됐다. 정신 +3"; } },
        { labelKo: "고참 대신 야간 자재 정리를 맡는다 (체력 -22)", stam: -22, lean: { t: 1, s: -1 },
          fx: function (s) { cash(s, 60000); if (rand() < p(0.3, (s.stamina || 0) < 40 ? 0.3 : 0)) { stam(s, -8); rep(-1); return "어두운 데서 파이프를 밟고 발목을 접질렸다. 도 반장이 왜 밤에 혼자 있었냐고 고참을 혼냈다. 야간수당 +₩60,000, 체력 -8, 평판 -1"; } return "고참이 야간수당을 그대로 넘겨줬다. 손전등 하나로 철근 길이를 다 맞췄다. +₩60,000"; } },
        { labelKo: "서류를 챙겨 낸다 (₩30,000, 계약 못 했으면)", reqCash: 30000, cash: -30000, ap: 3, lean: { h: 1, s: 1 },
          req: function (s) { return !has(s, "c1r_job"); },
          fx: function (s) { setF(s, "c1r_labor_edu"); if (rand() < p(0.55, (s.judgment || 0) * 0.02 + (has(s, "c1_id_done") ? 0.15 : 0) + (has(s, "c1r_labor_noins") ? -0.15 : 0))) { setF(s, "c1r_job"); cred(s, 15); unflag(s, "c1r_labor_noins"); return "교육 이수증, 주소 바뀐 등본, 도장. 반장이 서류를 한 장씩 넘기더니 원청에 올렸다. 다음 주 명세서에 4대보험 칸이 생겼다. 신용 +15"; } men(s, -5); return "이번엔 원청 담당자가 휴가였다. 서류는 반장 서랍으로 돌아갔다. 정신 -5"; } }
      ] },

    // ───────── 2막 b: 팀 ─────────
    { id: "ch1r_labor_b_deal", act: 2, actTo: 3, minDay: 41, place: "jobcenter", card: "legal", reqFlags: ["c1r_labor_b"],
      when: function (s) { return L(s) && !has(s, "c1r_job") && !has(s, "c1r_labor_b_cut"); },
      titleKo: "새벽철거 첫 도급",
      descKo: "태식이가 따 온 첫 일. 상가 두 칸 칸막이 철거, 넷이서 사흘, 총액 ₩1,800,000. 인테리어 업체 실장은 \"계약서는 무슨, 끝나면 바로 쏴 줄게\" 한다. 견적서는 내가 밤새 썼다. 실장은 그 종이를 펴 보지도 않았다.",
      choices: [
        { labelKo: "작업 확인서에 도장부터 받는다 (AP 3)", ap: 3, lean: { h: 1, s: 2 },
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.02 + (has(s, "c1r_labor_ledger") ? 0.15 : 0) + (has(s, "c1r_labor_taesik") ? 0.1 : 0))) { setF(s, "c1r_job"); cash(s, 450000); stam(s, -35); return "실장이 투덜대며 '새벽철거' 이름 옆에 도장을 찍었다. 사흘 뒤 대금이 들어왔고 넷으로 나눴다. 내 몫 +₩450,000, 체력 -35. 팀 이름으로 받은 첫 종이를 코팅해서 가방에 넣었다."; } men(s, -6); cash(s, 117000); stam(s, -25); return "\"그럼 딴 팀 쓸게.\" 실장이 전화를 끊었다. 그 주는 넷이 인력사무소로 흩어졌다. 일당 +₩117,000, 체력 -25, 정신 -6"; } },
        { labelKo: "말로 하고 바로 들어간다 (체력 -35)", stam: -35, lean: { s: -2 },
          fx: function (s) { if (rand() < p(0.5, (s.reputation || 0) * 0.005)) { cash(s, 450000); return "사흘 만에 끝냈다. 대금은 약속대로 들어왔다. 내 몫 +₩450,000. 우리 팀이 했다는 종이는 한 장도 없다."; } setF(s, "c1r_labor_b_cut"); cash(s, 300000); men(s, -5); return "\"마감이 별로네.\" 실장이 30%를 깎았다. 깎인 이유를 적은 종이도 없다. 내 몫 +₩300,000, 정신 -5"; } },
        { labelKo: "깎아 주고 확인서를 받는다 (AP 2, 체력 -35)", ap: 2, stam: -35, lean: { h: 1, s: 1 },
          fx: function (s) { cash(s, 400000); if (rand() < p(0.6, (s.judgment || 0) * 0.01)) { setF(s, "c1r_job"); return "₩200,000 깎아 준다니까 실장이 바로 도장을 찍었다. 넷이 ₩50,000씩 덜 받았다. 태식이가 \"이게 무슨 장사냐\" 했지만 종이는 남았다. 내 몫 +₩400,000"; } return "깎아 줬더니 도장은 '다음에 같이'란다. 돈만 깎였다. 내 몫 +₩400,000"; } }
      ] },

    { id: "ch1r_labor_b_gap", act: 2, minDay: 47, card: "work", reqFlags: ["c1r_labor_b"],
      when: function (s) { return L(s); },
      titleKo: "아흐레째 빈 전화",
      descKo: "도급 끝나고 아흐레째 전화가 안 온다. 넷이 인력사무소로 흩어지면 팀은 이름만 남는다. 태식이가 휴대폰을 내민다. \"오래된 건물 천장 뜯는 야간 일. 넷이 하루에 ₩1,200,000. 석면 조사 그런 건 안 했대.\"",
      choices: [
        { labelKo: "그 일을 받는다 (AP 4, 체력 -30)", ap: 4, stam: -30, lean: { s: -2, h: -1 }, setFlags: ["c1r_labor_dust_job"],
          fx: function (s) { if (rand() < p(0.5, -(s.judgment || 0) * 0.01)) { rep(-5); return "새벽 두 시에 구청 단속반이 왔다. 작업 중지, 업체는 전화를 껐다. 일당은 한 푼도 없고 팀 이름으로 과태료가 나왔다. 내 몫 " + debtOrPay(s, 200000) + ", 평판 -5"; } cash(s, 300000); return "밤새 천장 판을 뜯었다. 마스크 안이 하얗게 젖었다. 내 몫 +₩300,000. 그 천장재가 뭐였는지는 아무도 모른다."; } },
        { labelKo: "거절하고 각자 인력사무소로 (체력 -25)", stam: -25, lean: { s: 2 },
          fx: function (s) { cash(s, 117000); if (rand() < p(0.45, -leanOf("t", s) * 0.05)) { setF(s, "c1r_labor_b_split"); men(s, -4); return "일당 +₩117,000. 저녁에 팀원 하나가 단톡방을 나갔다. \"형들 착한 건 아는데 나 월세 내야 돼.\" 정신 -4"; } return "일당 +₩117,000. 넷이 다른 현장에서 일하고 밤에 국밥집에서 만났다. 아직 팀이다."; } },
        { labelKo: "팀원 셋 밥값을 내가 낸다 (₩36,000, AP 2)", reqCash: 36000, cash: -36000, ap: 2, lean: { t: 2 },
          fx: function (s) { setF(s, "c1r_labor_crew"); if (rand() < p(0.4, (s.reputation || 0) * 0.01)) { cash(s, 117000); return "국밥 네 그릇. 그 자리에서 팀원 하나가 사촌 형 현장을 이어 줬다. 다음 날 넷이 같은 현장을 뛰었다. 일당 +₩117,000"; } return "국밥 네 그릇에 공깃밥 둘 추가. 일은 안 생겼지만 아무도 단톡방을 나가지 않았다."; } },
        { labelKo: "팀 통장을 만들자 (태식이가 믿어 줄 때만)", lean: { t: 1, s: 1 }, men: -2,
          req: function (s) { return leanOf("t", s) >= 2 && has(s, "c1r_labor_taesik"); },
          fx: function (s) { setF(s, "c1r_labor_crew"); setF(s, "c1r_labor_fund"); cred(s, 5); return "태식이가 제일 먼저 이체했다. 통장 이름은 '새벽철거 비상금'. 빈 주가 와도 이번엔 버틸 숫자가 생겼다. 신용 +5, 정신 -2"; } }
      ] },

    { id: "ch1r_labor_b_payday", act: 2, minDay: 53, place: "bank", card: "bank", reqFlags: ["c1r_labor_b"],
      when: function (s) { return L(s); },
      titleKo: "팀원 일당 날",
      descKo: function (s) { return "두 번째 도급이 끝난 지 닷새. 업체 대금이 '다음 주 화요일'로 밀렸다. 팀원 셋은 오늘 일당이 들어올 줄 안다. 셋 몫을 합치면 ₩540,000, 내 몫은 ₩600,000." + (has(s, "c1r_labor_fund") ? " 팀 비상금 통장에도 얼마간 모여 있다." : " 은행 번호표가 손에서 구겨진다."); },
      choices: [
        { labelKo: "내 돈으로 셋 몫 먼저 (₩540,000, 평판 +2)", men: -5, rep: 2, lean: { t: 2, s: -1 },
          fx: function (s) { var r = debtOrPay(s, 540000); setF(s, "c1r_labor_crew"); if (rand() < p(0.5, (s.judgment || 0) * 0.015 + (has(s, "c1r_job") ? 0.15 : 0) + (has(s, "c1r_labor_ledger") ? 0.1 : 0))) { cash(s, 1140000); return "셋에게 먼저 쐈다(" + r + "). 화요일에 대금이 들어와 메운 돈과 내 몫이 같이 돌아왔다. +₩1,140,000. 태식이가 \"형이 사장 해\" 했다. 닷새 동안 잠은 설쳤다. 정신 -5"; } if (rand() < 0.5) { cash(s, 570000); return "셋에게 먼저 쐈다(" + r + "). 대금은 반만 들어왔다. +₩570,000. 내 몫은 거의 사라졌는데 팀은 그대로다. 정신 -5"; } men(s, -8); return "셋에게 먼저 쐈다(" + r + "). 화요일에 업체 번호가 꺼졌다. 셋은 일당을 받았고 나는 빈손이다. 태식이가 노동 상담 번호를 찾아 줬다. 정신 -8"; } },
        { labelKo: "화요일까지 기다려 달라 한다 (정신 -6)", men: -6, lean: { h: 2 },
          fx: function (s) { var q = rand() < p(0.5, (s.judgment || 0) * 0.015 + (has(s, "c1r_job") ? 0.15 : 0)); if (q && (leanOf("h", s) >= 2 || has(s, "c1r_labor_fund") || has(s, "c1r_labor_crew"))) { cash(s, 600000); return "\"형이 거짓말한 적 없잖아.\" 셋이 기다려 줬다. 화요일에 대금이 들어왔다. 내 몫 +₩600,000"; } if (q) { cash(s, 600000); setF(s, "c1r_labor_b_split"); return "대금은 들어왔다. 내 몫 +₩600,000. 그 사이 팀원 하나가 \"월세 날이라 어쩔 수 없다\"며 다른 팀으로 옮겼다."; } cash(s, 30000); setF(s, "c1r_labor_b_split"); return "대금이 반만 왔다. 셋 몫을 먼저 주고 나니 내 손엔 +₩30,000. 팀원 하나는 이미 연락이 안 됐다."; } },
        { labelKo: "셋 몫 반만 먼저 보낸다 (₩270,000)", reqCash: 270000, cash: -270000, lean: { t: 1, s: 1 },
          fx: function (s) { if (rand() < p(0.5, (s.judgment || 0) * 0.015 + (has(s, "c1r_job") ? 0.15 : 0))) { cash(s, 870000); return "반이라도 받은 셋은 화요일까지 기다렸다. 대금이 들어와 나머지를 보내고 내 몫까지 챙겼다. +₩870,000"; } if (rand() < 0.5) { cash(s, 300000); men(s, -5); return "대금이 반만 왔다. 셋에게 남은 반을 보내고 나니 내 몫은 ₩300,000(+₩300,000)뿐이었다. 정신 -5"; } setF(s, "c1r_labor_b_split"); men(s, -6); return "화요일에 업체 번호가 꺼졌다. 셋은 반만 받았고 나는 빈손이다. 한 사람은 그날로 단톡방을 나갔다. 정신 -6"; } }
      ] },

    // ───────── 3막: 한겨울 ─────────
    { id: "ch1r_labor_pour", act: 3, minDay: 63, card: "snow", reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s); },
      titleKo: "영하 11도 타설",
      descKo: function (s) { return (isA(s) ? "도 반장 현장 7층 슬래브 타설 날." : "태식이가 받아 온 창고 바닥 타설 날.") + " 새벽 기온 영하 11도. 레미콘이 줄 서 있고 한 번 붓기 시작하면 멈출 수 없다. 보양 천막 안에 누가 숯 난로를 들여놨다. 손끝은 벌써 감각이 없다."; },
      choices: [
        { labelKo: "끝까지 붓고 바깥에서 버틴다 (체력 -30)", stam: -30, lean: { s: 1 },
          fx: function (s) { var w = isA(s) ? 180000 : 240000; cash(s, w); if (has(s, "c1r_labor_gear")) { stam(s, 10); return "내피 덕에 손가락이 붙어 있었다. 밤 열 시에 마지막 차가 빠졌다. +" + fmtKRW(w) + ", 체력 +10"; } if (rand() < 0.45) { stam(s, -10); men(s, -4); return "발가락이 하얗게 질렸다. 세면대에 미지근한 물을 받아 한참 담갔다. +" + fmtKRW(w) + ", 체력 -10, 정신 -4"; } return "턱이 덜덜 떨려 말을 못 했다. 그래도 끝까지 섰다. +" + fmtKRW(w); } },
        { labelKo: "숯 난로 천막에서 몸을 녹인다 (체력 -15)", stam: -15, lean: { s: -2 },
          fx: function (s) { var w = isA(s) ? 180000 : 240000; if (rand() < p(0.5, (s.stamina || 0) < 40 ? 0.15 : 0)) { setF(s, "c1r_labor_co"); stam(s, -20); men(s, -6); cash(s, w / 2); return "머리가 깨질 듯 아프더니 토했다. 응급실에서 산소를 마셨다. " + debtOrPay(s, 45000) + ". 반일 치 +" + fmtKRW(w / 2) + ", 체력 -20, 정신 -6"; } cash(s, w); stam(s, -5); return "머리가 띵할 즈음 누가 천막을 확 걷었다. \"여기서 자면 안 일어나!\" +" + fmtKRW(w) + ", 체력 -5"; } },
        { labelKo: "교대조를 짜자고 말한다 (AP 2, 체력 -20)", ap: 2, stam: -20, lean: { t: 2, s: 1 },
          fx: function (s) { var w = isA(s) ? 180000 : 240000; cash(s, w); if (rand() < p(0.35, (s.reputation || 0) * 0.01 + (has(s, "c1r_labor_signal") ? 0.2 : 0) + (has(s, "c1r_labor_crew") ? 0.2 : 0))) { rep(3); stam(s, 8); return "삼십 분씩 돌아가며 컨테이너 난방기 앞에서 쉬었다. 끝나고 다들 내 등을 한 번씩 쳤다. +" + fmtKRW(w) + ", 평판 +3, 체력 +8"; } rep(-2); return "\"말이 많네. 붓기나 해.\" 그 말을 들은 사람이 몇이었는지 세 봤다. +" + fmtKRW(w) + ", 평판 -2"; } }
      ] },

    { id: "ch1r_labor_injury", act: 3, minDay: 68, place: "hospital", card: "health", reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s); },
      titleKo: "공상으로 하자",
      descKo: function (s) { return isA(s) ? "곽 씨가 비계에서 헛디뎌 발목이 꺾였다. 응급실 복도에서 도 반장이 내 팔을 잡는다. \"산재 넣으면 현장 점수 깎이고 다음 공사 못 받아. 치료비는 내가 현금으로 줄게. 너는 못 본 거야.\"" : "태식이 발등에 철거하던 벽돌이 떨어졌다. 원청 실장이 전화로 \"산재 올리면 너희 팀 다신 안 불러. 병원비 반은 줄게\" 한다. 깁스한 태식이가 나를 본다."; },
      choices: [
        { labelKo: "산재 신고를 돕는다 (AP 3, 정신 -5)", ap: 3, men: -5, lean: { h: 2, t: 1, s: 1 },
          fx: function (s) { var who = isA(s) ? "곽 씨" : "태식이"; setF(s, "c1r_labor_reported"); if (isA(s)) setF(s, "c1r_labor_a_cold"); else setF(s, "c1r_labor_b_cut"); if (rand() < p(0.4, leanOf("h", s) * 0.06 + (s.judgment || 0) * 0.01 + (has(s, "c1r_job") ? 0.15 : 0) - (has(s, "c1r_labor_noins") ? 0.1 : 0))) { men(s, 8); rep(4); return "확인서에 날짜, 시간, 비계 위치를 적었다. 3주 뒤 승인 문자가 왔다. 치료비와 쉬는 동안 돈이 나온다. " + who + "가 \"너 아니었으면 현금 몇 푼에 끝났다\" 했다. " + (isA(s) ? "도 반장은 그 뒤로 내 눈을 안 본다." : "그 실장 일은 끊겼다.") + " 정신 +8, 평판 +4"; } men(s, -4); return "증거가 모자란다고 보완 요청이 왔다. 서류는 두 달째 돌고 있다. " + (isA(s) ? "도 반장은 나를 야간조로 돌렸다." : "실장은 우리 팀 번호를 지웠다.") + " 정신 -4"; },
          chron: "다친 동료의 산재 신고를 도왔다" },
        { labelKo: "반장 말대로 현금 합의에 맞춘다 (정신 -8)", men: -8, lean: { h: -2, s: 1 }, setFlags: ["c1r_labor_hidden"],
          fx: function (s) { if (isA(s)) { rep(2); return "\"못 봤습니다.\" 도 반장이 내 어깨를 두 번 두드렸다. 곽 씨는 봉투를 받고 아무 말도 안 했다. 평판 +2"; } cash(s, 117000); setF(s, "c1r_labor_b_split"); return "실장이 병원비 반을 쐈고 다음 일도 줬다. 내 몫 일당 +₩117,000. 그날 밤 팀 단톡방에 태식이 한 줄이 올라왔다. \"형도 똑같네.\" 팀원 하나가 따라 나갔다."; } },
        { labelKo: "다친 사람이 정하게 하고 기록만 남긴다 (AP 2)", ap: 2, lean: { h: 1, t: 1 },
          fx: function (s) { var who = isA(s) ? "곽 씨" : "태식이"; judg(s, 1); if (rand() < p(0.45, leanOf("t", s) * 0.05 + (s.reputation || 0) * 0.005)) { setF(s, "c1r_labor_reported"); return "사진 열두 장, 작업일지 한 쪽. " + who + "는 그걸 보더니 신고하겠다고 했다. 내 이름은 맨 뒤에 들어갔다. 판단 +1"; } setF(s, "c1r_labor_hidden"); men(s, -4); return who + "는 현금을 골랐다. " + (isA(s) ? "\"애들 학원비가 급해.\"" : "\"월세 두 달 밀렸어. 동생 등록금도 있고.\"") + " 내 휴대폰 사진첩에 비계 사진 열두 장이 남았다. 판단 +1, 정신 -4"; } }
      ] },

    { id: "ch1r_labor_xray", act: 3, minDay: 74, place: "hospital", card: "health", reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s); },
      titleKo: "허리 사진 한 장",
      descKo: function (s) { return "아침마다 허리를 펴는 데 오 분이 걸린다. 정형외과 의사가 엑스레이를 가리킨다. \"4번 5번 사이가 좁아요. 지금 쉬면 돌아오고, 이대로 석 달이면 주사로도 안 돼요.\"" + (has(s, "c1r_labor_back") ? " 9층 계단에서 뜨끔했던 그 자리다." : "") + (has(s, "c1r_labor_dust_job") || has(s, "c1r_labor_cough") ? " 마른기침도 안 떨어졌다." : ""); },
      choices: [
        { labelKo: "열흘 쉬고 물리치료 다닌다 (₩60,000, AP 4)", reqCash: 60000, cash: -60000, ap: 4, stam: 40, men: 4, lean: { s: 2 }, setFlags: ["c1r_labor_rested"],
          fx: function (s) { unflag(s, "c1r_labor_back"); if (isA(s)) { if (!has(s, "c1r_labor_a_cold") || rand() < 0.4) return "도 반장이 \"자리는 비워 둘게\" 했다. 열흘 공수가 빠졌지만 허리가 다시 펴졌다. 체력 +40"; men(s, -5); return "돌아가 보니 내 자리에 새 막내가 있었다. 도 반장은 야간조라면 있다고 했다. 체력 +40, 정신 -5"; } if (has(s, "c1r_labor_crew") || rand() < 0.4) return "태식이가 열흘 팀을 굴렸다. 단톡방에 매일 현장 사진이 올라왔다. 체력 +40"; setF(s, "c1r_labor_b_split"); return "열흘 사이 팀원 하나가 다른 팀으로 갔다. 허리는 펴졌는데 팀은 셋이 됐다. 체력 +40"; } },
        { labelKo: "주사 맞고 계속 나간다 (₩50,000, 체력 -15)", reqCash: 50000, cash: -50000, stam: -15, lean: { s: -2 }, setFlags: ["c1r_labor_worn"],
          fx: function (s) { if (rand() < p(0.35, (has(s, "c1r_labor_back") ? 0.25 : 0) + ((s.stamina || 0) < 40 ? 0.15 : 0))) { cash(s, 130000); stam(s, -10); men(s, -6); return "통증이 거짓말처럼 빠졌다가 사흘째 아침 다리가 저려 계단에 주저앉았다. 구급차를 탔다. " + debtOrPay(s, 250000) + ". 하루 공수 +₩130,000, 체력 -10, 정신 -6"; } cash(s, 390000); return "통증이 거짓말처럼 빠졌다. 의사는 \"주사는 시간을 사는 거예요\" 했다. 사흘 공수 +₩390,000. 계단을 내려갈 때마다 그 말이 생각났다."; } },
        { labelKo: "가벼운 일로 바꾼다 (신호·서류 맡을 수 있으면)", ap: 2, lean: { s: 1, t: 1 },
          req: function (s) { return isA(s) ? has(s, "c1r_labor_signal") : has(s, "c1r_job"); },
          fx: function (s) { stam(s, 12); if (isA(s)) { cash(s, 130000); return "도 반장이 깃발을 내줬다. 하루는 크레인 밑에서 팔만 썼고 나머지는 쉬었다. 공수 +₩130,000, 체력 +12"; } if (rand() < p(0.5, (s.judgment || 0) * 0.02)) { cash(s, 200000); return "현장은 태식이가 맡고 나는 견적과 확인서를 돌았다. 새 업체 하나를 뚫었다. 내 몫 +₩200,000, 체력 +12"; } men(s, -4); return "사무 일은 돈이 안 됐다. 팀원들이 내 몫을 어떻게 나눌지 말이 길어졌다. 체력 +12, 정신 -4"; } }
      ] },

    { id: "ch1r_labor_kwak_bag", act: 3, minDay: 79, place: "jobcenter", card: "work", reqFlags: ["c1r_labor_kwak", "c1r_lane"],
      when: function (s) { return lane(s); },
      titleKo: "곽 씨의 공구 가방",
      descKo: function (s) { return (isA(s) && (has(s, "c1r_labor_reported") || has(s, "c1r_labor_hidden")) ? "발목 다친 뒤 곽 씨는 현장에 못 돌아왔다. " : "곽 씨가 무릎 때문에 이번 달로 접는단다. ") + "인력사무소 앞에서 낡은 공구 가방을 내민다. 함마드릴, 수평기, 손때 묻은 줄자. \"₩150,000만 줘. 새로 사면 백만 원 넘어.\"" + (has(s, "c1r_labor_hidden") ? " 곽 씨가 내 눈을 오래 본다." : ""); },
      choices: [
        { labelKo: "₩150,000에 산다", reqCash: 150000, cash: -150000, lean: { t: 1 }, setFlags: ["c1r_labor_tools"],
          fx: function (s) { if (has(s, "c1r_labor_hidden")) { men(s, -4); return "곽 씨는 돈을 세면서 나를 안 봤다. \"그날 너도 못 봤다며.\" 가방이 생각보다 무거웠다. 정신 -4"; } men(s, 5); if (!isA(s)) { cash(s, 120000); return "가방 안쪽에 쪽지가 있었다. '드릴 날 거꾸로 끼우지 마라. 무릎은 하나다.' 그 주에 함마드릴로 벽 뚫는 일을 하나 더 받았다. +₩120,000, 정신 +5"; } return "가방 안쪽에 쪽지가 있었다. '드릴 날 거꾸로 끼우지 마라. 무릎은 하나다.' 정신 +5"; } },
        { labelKo: "₩80,000만 있다고 흥정한다 (₩80,000)", reqCash: 80000, cash: -80000, lean: { h: -1 },
          fx: function (s) { if (rand() < p(0.35, leanOf("t", s) * 0.08 + (has(s, "c1r_labor_reported") ? 0.3 : 0) - (has(s, "c1r_labor_hidden") ? 0.3 : 0))) { setF(s, "c1r_labor_tools"); return "곽 씨가 웃었다. \"너한테 갈 거면 됐다.\" 가방째 넘겨줬다."; } men(s, -5); return "곽 씨가 함마드릴만 빼고 줄자와 수평기를 내줬다. \"반은 반이지.\" 정신 -5"; } },
        { labelKo: "공구 대신 밥을 산다 (₩12,000, AP 2)", reqCash: 12000, cash: -12000, ap: 2, lean: { t: 1, s: 1 },
          fx: function (s) { judg(s, 1); if (has(s, "c1r_labor_reported") || rand() < p(0.25, (s.reputation || 0) * 0.01)) { setF(s, "c1r_labor_ref"); return "곽 씨가 순댓국을 반쯤 남기고 휴대폰을 꺼냈다. 아는 현장소장 번호를 찍어 줬다. \"내 이름 대.\" 판단 +1"; } return "곽 씨는 현장 얘기만 두 시간 했다. 가방은 다른 사람이 사 갔다. 판단 +1"; } }
      ] },

    // ───────── 2~3막 일상 ─────────
    { id: "ch1r_labor_nail", act: 2, minDay: 50, place: "hospital", card: "health", reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s); },
      titleKo: "까만 엄지손톱",
      descKo: function (s) { return "어제 망치가 못 대신 엄지를 쳤다. 밤새 손톱 밑이 까맣게 차올라 맥박 칠 때마다 욱신거린다. 동네 의원은 아홉 시에 연다. " + (isA(s) ? "도 반장 현장 조회는 일곱 시다." : "태식이가 잡은 현장은 일곱 시 시작이다."); },
      choices: [
        { labelKo: "의원에서 피를 빼고 간다 (₩8,000, AP 2)", reqCash: 8000, cash: -8000, ap: 2, stam: -15, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.45, (has(s, "c1r_job") ? 0.2 : 0) + (s.reputation || 0) * 0.005)) { cash(s, 130000); return "의사가 달군 바늘로 손톱에 구멍을 냈다. 피가 빠지자 숨이 쉬어졌다. 두 시간 늦었는데 그대로 하루 치를 쳐 줬다. +₩130,000, 체력 -15"; } cash(s, 65000); return "손은 살았고 오전은 날아갔다. 반일 치 +₩65,000, 체력 -15"; } },
        { labelKo: "바늘을 달궈 직접 뚫는다 (체력 -18)", stam: -18, lean: { s: -2 },
          fx: function (s) { cash(s, 130000); if (rand() < p(0.35, ((40 - (s.hygiene || 0)) * 0.01))) { stam(s, -8); return "사흘 뒤 손가락 마디까지 부었다. 결국 의원에 갔다. " + debtOrPay(s, 20000) + ". 공수 +₩130,000, 체력 합계 -26"; } return "라이터 불에 바늘을 달궜다. 피가 튀었고 통증이 반으로 줄었다. 공수 +₩130,000, 체력 -18"; } },
        { labelKo: "테이프 감고 그냥 나간다 (체력 -20)", stam: -20, lean: { s: -1, t: -1 },
          fx: function (s) { cash(s, 130000); if (rand() < 0.4) { men(s, -4); return "점심때 장갑을 벗다가 손톱이 반쯤 들렸다. 남은 오후는 손을 심장보다 높이 들고 일했다. 공수 +₩130,000, 체력 -20, 정신 -4"; } return "망치를 왼손으로 바꿔 쥐었다. 느렸지만 하루가 갔다. 공수 +₩130,000, 체력 -20"; } }
      ] },

    { id: "ch1r_labor_newyear", act: 3, minDay: 66, place: "jobcenter", card: "work", reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s); },
      titleKo: "새해 첫 조회",
      descKo: function (s) { return isA(s) ? "새해 첫 출근. 원청 안전 조회에서 도 반장이 \"올해는 막내가 체조 구령 해\" 하며 나를 앞으로 민다. 안전모 백 개쯤이 나를 향해 있다. 입김이 하얗다." : "새해 첫 주, 휴대폰이 조용하다. 인력사무소 앞에서 태식이가 종이컵 커피를 돌리며 \"올해 목표 정하자\" 한다. 팀원 둘이 내 얼굴만 본다."; },
      choices: [
        { labelKo: "앞에 나서서 말한다 (정신 -4)", men: -4, lean: { t: 1, s: -1 },
          fx: function (s) { if (rand() < p(0.4, ((s.mental || 0) - 40) * 0.01 + (s.reputation || 0) * 0.005)) { rep(4); if (!isA(s)) setF(s, "c1r_labor_crew"); return isA(s) ? "목소리가 한 번 갈라졌는데 끝까지 셌다. 끝나고 크레인 기사가 \"구령 좋네\" 했다. 평판 +4, 정신 -4" : "\"올해 도급 열 건, 다치는 사람 0.\" 태식이가 종이컵을 들어 부딪쳤다. 평판 +4, 정신 -4"; } rep(-1); return isA(s) ? "하나 둘 셋 넷에서 박자를 놓쳤다. 뒤쪽에서 웃음이 났다. 평판 -1, 정신 -4" : "목표를 말했는데 다들 휴대폰만 봤다. 일이 없는 주에 하는 말은 가볍다. 평판 -1, 정신 -4"; } },
        { labelKo: "뒤로 빠진다 (평판 -1)", rep: -1, lean: { t: -1, s: 1 },
          fx: function (s) { men(s, 2); if (!isA(s) && rand() < 0.35) { setF(s, "c1r_labor_b_split"); return "태식이가 목표를 혼자 정했다. 그 주에 팀원 하나가 \"목표 없는 팀 같다\"며 나갔다. 평판 -1, 정신 +2"; } return "남이 하는 걸 보는 쪽이 편했다. 평판 -1, 정신 +2"; } },
        { labelKo: "말 대신 할 일 목록을 적어 온다 (AP 2)", ap: 2, lean: { h: 1, s: 1 },
          fx: function (s) { judg(s, 1); if (rand() < p(0.35, (s.judgment || 0) * 0.02)) { setF(s, "c1r_labor_prep"); return (isA(s) ? "체조 대신 '오늘 위험한 곳 세 군데'를 읽었다. 도 반장이 그 종이를 사무실 벽에 붙였다." : "견적 양식, 연락할 업체 열 곳, 장비 목록. 태식이가 사진을 찍어 갔다.") + " 판단 +1"; } return "밤새 적었는데 다음 날 아무도 묻지 않았다. 종이는 가방에 들어갔다. 판단 +1"; } }
      ] },

    { id: "ch1r_labor_slip", act: 3, minDay: 84, place: "bank", card: "bank", reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s); },
      titleKo: "소득 증빙 한 장",
      descKo: function (s) { return "은행 창구에서 적금 상담을 하려니 소득 증빙부터 달란다. " + (isA(s) ? (has(s, "c1r_job") ? "직영이라 원천징수 영수증을 떼면 된다는데 사이트 비밀번호부터 모른다." : "계약서가 없어서 일한 날마다 지급명세를 따로 모아야 한다.") : "팀 대금은 3.3% 떼고 들어왔다. 영수증은 신발 상자 하나에 뒤섞여 있다.") + " 번호표는 41번이다."; },
      choices: [
        { labelKo: "날짜별로 서류를 맞춰 낸다 (AP 4)", ap: 4, lean: { h: 1, s: 1 },
          fx: function (s) { if (rand() < p(0.4, (has(s, "c1r_labor_ledger") ? 0.25 : 0) + (has(s, "c1r_job") ? 0.2 : 0) + (s.judgment || 0) * 0.01)) { cred(s, 15); judg(s, 1); return "메모장 날짜와 통장 입금일이 하나씩 맞아떨어졌다. 창구 직원이 \"일용직인데 이렇게 정리된 분 드물어요\" 했다. 신용 +15, 판단 +1"; } men(s, -4); return "두 달이 비었다. 그때 현장 이름이 기억나지 않았다. 다음에 다시 오란다. 정신 -4"; } },
        { labelKo: "세무 상담 대행에 맡긴다 (₩30,000)", reqCash: 30000, cash: -30000, cred: 8, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.5, (has(s, "c1r_labor_ledger") ? 0.2 : 0))) return "대행 직원이 상자를 하루 만에 정리했다. 5월 신고 때 일부를 돌려받을 수 있다는 안내지를 받았다. 신용 +8"; return "정리는 됐는데 빠진 달은 그대로 비었다. 대행 직원도 없는 종이는 못 만든다. 신용 +8"; } },
        { labelKo: "다음에 한다 (정신 -2)", men: -2, lean: { s: -1 },
          fx: function (s) { if ((s.credit || 0) < 500 && rand() < 0.5) { cred(s, -5); return "적금 상담은 못 했다. 그 주에 카드 한도 조회 문자에 '소득 확인 불가'가 찍혔다. 신용 -5, 정신 -2"; } return "번호표를 쥔 채 은행을 나왔다. 종이는 다음 달의 내가 할 일이 됐다. 정신 -2"; } }
      ] },

    // ───────── 4막: 전조 ─────────
    { id: "ch1r_labor_omen", act: 4, minDay: 93, card: "work", force: true, reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s) && has(s, "c1r_allin") && !seenFinal(s); },
      titleKo: "명단과 견적서",
      descKo: function (s) { return isA(s) ? "원청 안전관리자가 작업반장 후보 명단에 내 이름이 있다며 묻는다. 신호수 교육은 이수했나, 작업계획서는 써 봤나. 대답을 고르는 사이 봉고차가 출발했다." : "중고 1톤 봉고 매물 ₩9,800,000, 36개월 할부 견적서가 휴대폰에 와 있다. 태식이는 벌써 차 옆면에 붙일 팀 이름 글씨체를 고르고 있다."; },
      choices: [
        { labelKo: "퇴근 후 서류부터 챙긴다 (AP 3, 체력 -8)", ap: 3, stam: -8, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.45, (s.judgment || 0) * 0.02 + (has(s, "c1r_job") ? 0.15 : 0))) { setF(s, "c1r_labor_prep"); return (isA(s) ? "밤마다 방바닥에 엎드려 작업계획서 양식을 베껴 썼다. 사흘째에 빈칸이 다 찼다." : "할부 견적 세 곳을 받아 이자를 비교했다. 제일 싼 곳은 처음 본 곳보다 달마다 ₩40,000 적었다.") + " 체력 -8"; } men(s, -3); return "양식을 열어 놓고 두 번 졸았다. 빈칸이 절반이다. 체력 -8, 정신 -3"; } },
        { labelKo: "곽 씨에게 전화해 묻는다 (AP 1)", ap: 1, lean: { t: 2 },
          fx: function (s) { if (has(s, "c1r_labor_kwak") && rand() < p(0.5, has(s, "c1r_labor_hidden") ? -0.3 : 0.1)) { setF(s, "c1r_labor_ref"); judg(s, 1); return (isA(s) ? "\"반장은 일 잘하는 놈 말고 안 다치게 하는 놈이 하는 거다.\"" : "\"차는 일이 있을 때 사는 거지 차가 일을 데려오진 않는다.\"") + " 곽 씨가 아는 소장 번호도 하나 줬다. 판단 +1"; } men(s, -2); return has(s, "c1r_labor_kwak") ? "곽 씨는 짧게 받았다. \"니가 정해.\" 통화는 일 분이었다. 정신 -2" : "곽 씨 번호는 저장해 둔 적이 없었다. 봉고차 맨 뒷자리가 생각났다. 정신 -2"; } },
        { labelKo: "밑천을 늘리려 야간을 잡는다 (체력 -28)", stam: -28, lean: { s: -2 },
          fx: function (s) { cash(s, 130000); if (rand() < p(0.35, has(s, "c1r_labor_worn") ? 0.25 : 0)) { setF(s, "c1r_labor_worn"); stam(s, -10); men(s, -4); return "주말 야간 하나 더. +₩130,000. 일요일 아침에 무릎이 안 굽혀졌다. 체력 합계 -38, 정신 -4"; } return "주말 야간 하나 더. +₩130,000. 버틸 만했다. 이번까지는. 체력 -28"; } }
      ] },

    { id: "ch1r_labor_omen_keep", act: 4, minDay: 93, card: "health", force: true, reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s) && has(s, "c1r_keep") && !seenFinal(s); },
      titleKo: "붓는 무릎",
      descKo: function (s) { return "아침마다 오른 무릎이 붓는다. 계단 앞에서 한 번 멈추게 된다. " + (isA(s) ? "도 반장 자리를 남이 받는 걸 봤다. 서운하진 않은데" : "태식이는 다른 팀 봉고를 부러워하지만") + " 지키기로 한 건 이 자리다. 문제는 이 무릎으로 몇 해를 더 가느냐다."; },
      choices: [
        { labelKo: "물리치료를 정기로 끊는다 (₩40,000)", reqCash: 40000, cash: -40000, stam: 15, lean: { s: 2 },
          fx: function (s) { if (!has(s, "c1r_labor_worn") || rand() < 0.4) { setF(s, "c1r_labor_care"); return "화·금 저녁 두 번. 치료사가 허벅지 앞 근육부터 키우라며 숙제를 줬다. 붓기가 반으로 줄었다. 체력 +15"; } return "주사로 버틴 자리는 치료로 바로 안 돌아왔다. 의사가 무리한 만큼 오래 간다고 했다. 체력 +15"; } },
        { labelKo: "쉬는 날을 달력에 박아 둔다 (정신 -2)", men: -2, lean: { s: 1, t: -1 },
          fx: function (s) { if (rand() < p(0.5, (s.reputation || 0) * 0.01)) { stam(s, 10); return "일요일엔 전화를 안 받기로 했다. 첫 주는 불안했고 둘째 주는 잤다. 체력 +10, 정신 -2"; } rep(-2); return (isA(s) ? "일요일 타설에 빠지자 고참이 \"막내가 벌써\" 했다." : "일요일 급한 일을 넘겼더니 태식이가 혼자 뛰었다.") + " 평판 -2, 정신 -2"; } },
        { labelKo: "있을 때 벌자며 일을 더 잡는다 (체력 -28)", stam: -28, lean: { s: -2 },
          fx: function (s) { cash(s, 130000); if (rand() < p(0.4, has(s, "c1r_labor_worn") ? 0.25 : 0)) { setF(s, "c1r_labor_worn"); stam(s, -10); return "+₩130,000. 사흘째에 무릎에 물이 찼다. 주사기로 노란 물을 뺐다. 체력 합계 -38"; } return "+₩130,000. 아직 무릎이 말을 듣는다. 체력 -28"; } }
      ] },

    { id: "ch1r_labor_sole", act: 4, minDay: 95, place: "market", card: "market", reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s) && (has(s, "c1r_allin") || has(s, "c1r_keep")) && !seenFinal(s); },
      titleKo: "갈라진 밑창",
      descKo: function (s) { return "작업용품 가게 할아버지가 내 안전화 밑창을 손가락으로 벌려 본다. \"이걸로 못 밟으면 바로 들어와.\" 무릎 보호대 찍찍이도 털이 다 빠졌다." + (has(s, "c1r_allin") ? " 새 자리에 들어가기 전에 발부터 봐야 한다." : " 봄까지 이 신발로 갈 수 있을지 모르겠다."); },
      choices: [
        { labelKo: "안전화와 보호대를 새로 산다 (₩65,000)", reqCash: 65000, cash: -65000, lean: { s: 2 }, setFlags: ["c1r_labor_gear"],
          msgKo: "새 안전화는 처음 사흘 뒤꿈치를 물었다. 할아버지가 헌 신발 깔창을 빼서 새 신발에 넣어 줬다. \"발은 그대로니까.\"" },
        { labelKo: "밑창만 붙인다 (₩12,000)", reqCash: 12000, cash: -12000, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.55, (s.judgment || 0) * 0.01)) return "본드 냄새가 하루 갔다. 두 달은 버틸 거라고 했다."; men(s, -3); return "사흘 만에 다시 벌어졌다. 현장 계단에서 신발이 입을 벌렸다. 정신 -3"; } },
        { labelKo: "그대로 신는다 (정신 -2)", men: -2, lean: { s: -2 },
          fx: function (s) { if (rand() < 0.4) { stam(s, -10); return "거푸집 못이 밑창을 뚫고 올라왔다. 보건소에서 파상풍 주사를 맞았다. " + debtOrPay(s, 30000) + ", 체력 -10, 정신 -2"; } return "아직 버틴다. 비 오는 날만 양말이 젖는다. 정신 -2"; } }
      ] },

    { id: "ch1r_labor_reserve", act: 4, minDay: 97, place: "bank", card: "bank", reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s) && (has(s, "c1r_allin") || has(s, "c1r_keep")) && !has(s, "c1r_labor_reserve") && !seenFinal(s); },
      titleKo: "떼어 둘 돈",
      descKo: function (s) { return has(s, "c1r_allin") ? "선금을 넣기 전 마지막 통장 정리. 넣을 돈과 떼어 둘 돈을 나눠야 한다. 창구 직원이 비상금 통장은 따로 두는 게 좋다며 안내지를 민다. 떼어 두면 넣을 돈이 작아진다." : "봄 공사 전 통장 정리. 겨울 동안 모은 일당이 줄줄이 찍혀 있다. 창구 직원이 자유적금을 권한다. 무릎은 내년에도 이 무릎이다."; },
      choices: [
        { labelKo: "석 달 생활비를 따로 묶는다 (AP 2)", ap: 2, cred: 10, lean: { s: 2 }, setFlags: ["c1r_labor_reserve"],
          fx: function (s) { return has(s, "c1r_allin") ? "넣을 수 있는 돈이 줄었다. 대신 바닥이 생겼다. 잘되면 덜 벌고, 잘못되면 덜 잃는다. 신용 +10" : "자유적금 통장 하나. 달마다 일당 이틀 치를 넣기로 했다. 신용 +10"; } },
        { labelKo: "떼어 두지 않고 다 쓴다 (정신 -2)", men: -2, lean: { s: -2 },
          fx: function (s) { if (rand() < p(0.3, (s.credit || 0) < 500 ? 0.2 : 0)) { cred(s, -10); return "통장을 비운 날 휴대폰 요금 자동이체가 빠지지 못했다. 연체 문자. 신용 -10, 정신 -2"; } return "통장엔 숫자 하나만 남았다. 다 거기 있다. 정신 -2"; } },
        { labelKo: "직원에게 계산을 부탁한다 (AP 3)", ap: 3, lean: { h: 1, s: 1 },
          fx: function (s) { judg(s, 1); if (rand() < p(0.5, (s.judgment || 0) * 0.02)) { setF(s, "c1r_labor_reserve"); return "직원이 계산기를 두드려 석 달 방값과 밥값을 적어 줬다. 그만큼을 따로 묶었다. 판단 +1"; } return "대기 번호가 밀려 상담 마감에 걸렸다. 안내지만 들고 나왔다. 판단 +1"; } }
      ] },

    // ───────── 4막: 결말 (갈래별) ─────────
    { id: "ch1r_labor_a_final_allin", act: 4, minDay: 100, card: "work", must: true, reqFlags: ["c1r_lane", "c1r_labor_a"],
      when: function (s) { return lane(s) && isA(s) && has(s, "c1r_allin"); },
      titleKo: "반장 자리 제안",
      descKo: "도 반장이 다른 현장으로 가며 내 이름을 원청에 올렸다. 작업반장 겸 신호수, 직영 일곱 명. 관리감독자 교육비와 무전기·안전대는 내 돈으로 먼저 낸다. 사고가 나면 정산에서 변상금을 뗀다. 잘못되면 반장은 최대 ₩900,000, 신호·안전만 맡으면 ₩400,000, 곽 씨와 나누면 ₩300,000을 잃는다.",
      choices: [
        { labelKo: "반장 자리를 받는다 (최대 -₩900,000)", men: -6, lean: { s: -2 },
          fx: function (s) { var res = has(s, "c1r_labor_reserve"); if (rand() < winP(s, 0.15, s.judgment)) { var w = 1500000 - (res ? 300000 : 0); setF(s, "c1r_labor_win"); cash(s, w); men(s, 10); return "반장 첫 달. 아침 조회에서 일곱 명 이름을 부르는데 목소리가 떨리지 않았다. 바람 센 날엔 내가 인양을 멈췄다. 골조가 사고 없이 올라갔고 원청이 무재해 수당과 반장 수당을 한꺼번에 줬다. 봉고차 맨 뒷자리에서 시작한 이름이 명단 맨 위에 있다. +" + fmtKRW(w) + (res ? "(떼어 둔 만큼 덜 넣었다)" : "") + ", 정신 합계 +4." + why(s); } setF(s, "c1r_labor_fall"); return "반장 3주째, 바람 센 날 인양을 멈추지 못했다. 내려오던 거푸집이 자재 차 지붕을 찍었다. 다친 사람은 없었다. 원청은 수리비 일부와 교육비를 내 정산에서 깠고 반장 자리는 다음 달 다른 사람에게 갔다. " + debtOrPay(s, res ? 600000 : 900000) + (res ? "(떼어 둔 비상금 덕에 덜 잃었다)" : "") + ", 정신 -6." + why(s); },
          chron: "원청 작업반장 자리를 맡았다" },
        { labelKo: "신호수·안전 담당만 맡는다 (최대 -₩400,000)", stam: -10, lean: { s: 1 },
          fx: function (s) { var res = has(s, "c1r_labor_reserve"); if (rand() < winP(s, 0.2, s.judgment)) { setF(s, "c1r_labor_win"); cash(s, 900000); men(s, 8); return "반장은 1년 뒤로 미루고 신호수와 안전 점검만 맡았다. 수당이 붙었다. 크레인 기사가 내 깃발만 보고 움직인다. 다음 반장 명단에 내 이름은 이미 올라가 있다. +₩900,000, 정신 +8, 체력 -10." + why(s); } setF(s, "c1r_labor_fall"); return "신호수 첫 주, 원청 점검에서 내가 맡은 작업 전 점검표 한 장이 비어 있었다. 내 이름으로 벌점, 수당은 석 달 정지. 미리 낸 교육비와 장비값은 그대로 날아갔다. " + debtOrPay(s, res ? 250000 : 400000) + ", 체력 -10." + why(s); },
          chron: "신호수·안전 담당을 맡았다" },
        { labelKo: "곽 씨와 나눠 맡는다 (곽 씨를 알 때만)", ap: 2, men: -3, lean: { t: 2 },
          req: function (s) { return has(s, "c1r_labor_kwak") && !has(s, "c1r_labor_hidden") && leanOf("t", s) >= 2; },
          fx: function (s) { if (rand() < winP(s, 0.2, s.judgment)) { setF(s, "c1r_labor_win"); cash(s, 1000000); men(s, 8); return "반장 자리는 내가, 안전 순찰은 곽 씨가 맡았다. 곽 씨는 지팡이를 짚고 비계 발판을 하나씩 밟아 봤다. 원청은 \"이 현장은 사고가 안 난다\"며 다음 공사까지 묶었다. 수당은 둘이 나눴는데도 남았다. +₩1,000,000, 정신 합계 +5." + why(s); } setF(s, "c1r_labor_fall"); return "둘이 나눠 맡아도 바람은 불었다. 조장 하나가 인양 신호를 놓쳤고 벌점과 변상금을 곽 씨와 반씩 냈다. 곽 씨는 \"그래도 사람은 안 다쳤다\" 했다. " + debtOrPay(s, 300000) + ", 정신 -3." + why(s); },
          chron: "곽 씨와 반장 일을 나눠 맡았다" }
      ] },

    { id: "ch1r_labor_b_final_allin", act: 4, minDay: 100, card: "work", must: true, reqFlags: ["c1r_lane", "c1r_labor_b"],
      when: function (s) { return lane(s) && has(s, "c1r_labor_b") && has(s, "c1r_allin"); },
      titleKo: "새벽철거를 키우는 날",
      descKo: "큰 철거 도급을 받으려면 차와 장비와 사람이 있어야 한다. 1톤 봉고 할부 선금, 브레이커 장비, 새 팀원 둘의 일당 선지급. 할부금은 일이 끊겨도 나간다. 잘못되면 봉고 할부는 최대 ₩900,000, 장비 임대는 ₩400,000, 태식이와 반씩 지면 ₩300,000을 잃는다.",
      choices: [
        { labelKo: "봉고를 할부로 들인다 (최대 -₩900,000)", men: -6, lean: { s: -2 },
          fx: function (s) { var res = has(s, "c1r_labor_reserve"); if (rand() < winP(s, 0.15, s.judgment)) { var w = 1800000 - (res ? 300000 : 0); setF(s, "c1r_labor_win"); cash(s, w); men(s, 10); return "옆면에 '새벽철거'를 붙인 봉고가 처음 큰 현장에 들어갔다. 여섯이 닷새 만에 상가 한 층을 비웠다. 작업 확인서에 도장을 받고 대금이 한 번에 들어왔다. 할부금을 빼고도 남았다. 태식이가 운전석에서 경적을 두 번 울렸다. +" + fmtKRW(w) + (res ? "(떼어 둔 만큼 덜 넣었다)" : "") + ", 정신 합계 +4." + why(s); } setF(s, "c1r_labor_fall"); return "할부 첫 달에 큰 업체가 부도났다. 받은 건 어음 한 장. 둘째 달엔 일이 끊겼고 할부금은 그대로 나갔다. 봉고는 산 값의 반에 넘겼다. 팀원 둘이 떠났다. " + debtOrPay(s, res ? 600000 : 900000) + (res ? "(떼어 둔 비상금 덕에 덜 잃었다)" : "") + ", 정신 -6." + why(s); },
          chron: "봉고를 할부로 들여 팀을 키웠다" },
        { labelKo: "장비만 빌려 쓴다 (최대 -₩400,000)", stam: -10, lean: { s: 1 },
          fx: function (s) { var res = has(s, "c1r_labor_reserve"); if (rand() < winP(s, 0.2, s.judgment)) { setF(s, "c1r_labor_win"); cash(s, 900000); men(s, 8); return "봉고는 빌리고 브레이커는 하루 단위로 임대했다. 다섯이 두 현장을 번갈아 뛰었다. 빚 없이 한 달이 남았다. 다음엔 우리 차다. +₩900,000, 정신 +8, 체력 -10." + why(s); } setF(s, "c1r_labor_fall"); return "장비 임대를 잡아 둔 주에 현장 두 곳이 같이 미뤄졌다. 임대료와 새 팀원 선지급은 내 통장에서 나갔다. " + debtOrPay(s, res ? 250000 : 400000) + ", 체력 -10." + why(s); },
          chron: "장비를 빌려 팀을 키웠다" },
        { labelKo: "태식이와 할부를 반씩 진다 (믿음이 있을 때만)", ap: 2, men: -3, lean: { t: 2 },
          req: function (s) { return leanOf("t", s) >= 3 && (has(s, "c1r_labor_crew") || has(s, "c1r_labor_taesik") || has(s, "c1r_labor_reported")); },
          fx: function (s) { if (rand() < winP(s, 0.2, s.judgment)) { setF(s, "c1r_labor_win"); cash(s, 1000000); men(s, 8); return "봉고 할부를 태식이와 반씩 졌다. 누가 아파도 차는 굴렀다. 큰 도급 두 건을 끝냈다. 내 몫은 혼자 들였을 때보다 작았다. 대신 아무도 떠나지 않았다. +₩1,000,000, 정신 합계 +5." + why(s); } setF(s, "c1r_labor_fall"); return "업체 대금이 석 달 밀렸고 할부금은 둘이 반씩 막았다. 태식이는 남 탓을 안 했다. 나도 안 했다. " + debtOrPay(s, 300000) + ", 정신 -3." + why(s); },
          chron: "태식이와 할부를 반씩 지고 팀을 키웠다" }
      ] },

    { id: "ch1r_labor_final_keep", act: 4, minDay: 100, card: "work", must: true, reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s) && has(s, "c1r_keep"); },
      titleKo: "지금 자리, 지금 몸",
      descKo: function (s) { return (isA(s) ? "직영 석 달째. 도 반장은 \"반장 얘기 없던 걸로 해도 서운해 안 한다\" 했다." : "'새벽철거'는 그대로다. 봉고는 없고 일은 인력사무소와 반반이다.") + " 겨울이 끝나 간다. 봄 공사가 몰리기 전에 무엇을 지킬지 하나만 고른다."; },
      choices: [
        { labelKo: "몸을 지킨다: 주 4일과 치료 (₩80,000)", reqCash: 80000, cash: -80000, stam: 25, men: 5, lean: { s: 2 }, chron: "자리를 지키며 몸부터 챙기기로 했다",
          fx: function (s) { setF(s, "c1r_labor_steady"); cash(s, 100000); var ok = has(s, "c1r_labor_care") || has(s, "c1r_labor_rested") || !has(s, "c1r_labor_worn"); if (ok) { stam(s, 10); return "화요일과 토요일은 치료실에 간다. 공수는 줄었는데 월요일 아침이 덜 무섭다. 계단을 한 번에 오른다. 주 4일 정산 +₩100,000, 체력 합계 +35, 정신 +5." + why(s, true); } return "치료를 다녀도 주사로 버틴 허리는 비 오는 날마다 신호를 보낸다. 그래도 더 나빠지진 않는다. 주 4일 정산 +₩100,000, 체력 +25, 정신 +5." + why(s, true); } },
        { labelKo: "사람을 지킨다: 막내 하나를 가르친다 (AP 3)", ap: 3, stam: -10, lean: { t: 2 }, chron: "자리를 지키며 막내 하나를 가르쳤다",
          fx: function (s) { setF(s, "c1r_labor_steady"); cash(s, 150000); var who = isA(s) ? "도 반장이 붙여 준 열아홉 살 막내" : "태식이가 데려온 스무 살 신참"; if (has(s, "c1r_labor_kwak") || rand() < p(0.4, (s.reputation || 0) * 0.01)) { rep(4); men(s, 8); return who + "에게 장갑은 두 겹, 허리 말고 무릎으로 들라고 했다. 들은 말을 그대로 돌려준 거다. 한 달 뒤 그 애가 다른 막내한테 같은 말을 하는 걸 들었다. 이달 정산 +₩150,000, 평판 +4, 정신 +8, 체력 -10." + why(s, true); } men(s, -3); return who + "는 사흘 만에 안 나왔다. 문자로 \"형 죄송해요\" 한 줄. 가르치는 것도 몸이 든다. 이달 정산 +₩150,000, 정신 -3, 체력 -10." + why(s, true); } },
        { labelKo: "다음 칸을 지킨다: 굴착기 학원 (₩50,000)", reqCash: 50000, cash: -50000, ap: 3, lean: { s: 1 }, chron: "자리를 지키며 굴착기 학원 문을 두드렸다",
          fx: function (s) { setF(s, "c1r_labor_steady"); cash(s, 150000); if (leanOf("s", s) >= 4 || rand() < p(0.3, (s.judgment || 0) * 0.02 + (has(s, "c1r_labor_reserve") ? 0.2 : 0))) { judg(s, 2); return "접수비를 내고 4월 주말반 자리를 잡았다. 몸으로 버는 돈을 기계로 옮기는 첫 칸이다. 상담 선생이 \"현장 경력 있으면 빨라요\" 했다. 이달 정산 +₩150,000, 판단 +2." + why(s, true); } men(s, -3); return "접수비는 냈는데 주말반이 꽉 찼다. 대기 번호 7번. 봄 공사와 겹칠까 걱정이다. 이달 정산 +₩150,000, 정신 -3." + why(s, true); } }
      ] },

    // ───────── 4막: 그 뒤 ─────────
    { id: "ch1r_labor_after_room", act: 4, minDay: 106, place: "home", card: "housing", reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s) && seenFinal(s) && (has(s, "c1r_labor_win") || has(s, "c1r_labor_fall") || has(s, "c1r_labor_steady")); },
      titleKo: "결과가 나온 밤",
      descKo: function (s) { if (has(s, "c1r_labor_win")) return isA(s) ? "반장 명찰이 책상 위에 있다. 플라스틱에 내 이름이 찍혀 있다. 씻고 누웠는데 잠이 안 온다. 내일 아침 일곱 명 이름을 또 불러야 한다." : "봉고 키가 열쇠고리에 걸려 있다. 차 옆면 '새벽철거' 글씨가 창밖 가로등에 비친다. 씻고 누웠는데 잠이 안 온다."; if (has(s, "c1r_labor_fall")) return "빚 독촉 문자가 두 통 와 있다. 방바닥에 앉아 계산기를 두드린다. 내일 새벽 다섯 시 인력사무소 봉고차가 다시 떠오른다. 이상하게 그 생각이 무섭지 않다."; return "평소처럼 퇴근했다. 무릎에 찜질팩을 올리고 누웠다. 휴대폰에 내일 현장 주소가 와 있다. 아무 일도 없는 밤이 이렇게 길었나 싶다."; },
      choices: [
        { labelKo: "엄마에게 전화한다 (AP 1)", ap: 1, lean: { t: 1, h: 1 },
          fx: function (s) { if (has(s, "c1r_labor_fall")) { if (rand() < p(0.4, leanOf("h", s) * 0.08 + ((s.mental || 0) - 40) * 0.005)) { men(s, 4); return "있는 그대로 말했다. 엄마는 \"다친 데는 없지\"만 세 번 물었다. 정신 +4"; } men(s, -3); return "잘 지낸다고 했다. 엄마는 목소리가 왜 그러냐고 했다. 정신 -3"; } men(s, 5); return has(s, "c1r_labor_win") ? "\"반장이 뭔데?\" 설명하다 웃었다. 엄마는 안전모 꼭 쓰라고 했다. 정신 +5" : "별일 없다고 했다. 엄마도 별일 없다고 했다. 그게 좋았다. 정신 +5"; },
          chron: "결과가 나온 밤 엄마에게 전화했다" },
        { labelKo: "오늘을 메모장에 적는다 (AP 1)", ap: 1, lean: { t: -1, s: 1 },
          fx: function (s) { judg(s, 1); return (has(s, "c1r_labor_fall") ? "잃은 돈, 잘못 읽은 것, 다시 할 때 바꿀 것 세 줄. 맨 아래에 '그래도 다친 사람 없음'." : has(s, "c1r_labor_win") ? "이번 일을 만든 것들을 적어 봤다. 첫 줄은 봉고차 맨 뒷자리였다." : "오늘 공수 하나, 무릎 괜찮음, 내일 현장. 같은 줄이 석 달째 이어진다.") + " 판단 +1"; } },
        { labelKo: "곽 씨에게 사진을 보낸다 (곽 씨를 알면)", ap: 1, lean: { t: 2 }, req: function (s) { return has(s, "c1r_labor_kwak"); },
          fx: function (s) { if (has(s, "c1r_labor_hidden") && rand() < 0.5) { men(s, -3); return "읽음 표시만 떴다. 그 겨울 응급실 복도가 아직 둘 사이에 있다. 정신 -3"; } men(s, 6); return (has(s, "c1r_labor_fall") ? "\"넘어졌으면 무릎부터 봐.\" 곽 씨다운 답장이었다." : "\"장갑은 두 겹이지?\" 곽 씨 답장은 그게 다였다.") + " 정신 +6"; } }
      ] },

    { id: "ch1r_labor_after_bongo", act: 4, minDay: 112, place: "jobcenter", card: "work", reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s) && seenFinal(s) && (has(s, "c1r_labor_win") || has(s, "c1r_labor_fall") || has(s, "c1r_labor_steady")); },
      titleKo: "다시 새벽 다섯 시",
      descKo: function (s) { if (has(s, "c1r_labor_win")) return (isA(s) ? "이제 봉고차 앞에서 명단을 부르는 건 나다." : "'새벽철거' 봉고가 인력사무소 앞에 선다. 한 사람이 더 필요하다.") + " 대기실 구석에 운동화 신은 스무 살쯤 된 애가 서 있다. 손에 낀 목장갑이 새것이다."; if (has(s, "c1r_labor_fall")) return "다시 인력사무소 대기실. 형광등도, 소장 얼굴도 그대로다. \"오랜만이네.\" 봉고차 맨 뒷자리에 운동화 신은 스무 살쯤 된 애가 앉아 있다. 그 자리는 내 자리였다."; return "같은 봉고, 같은 시간. 오늘 맨 뒷줄에 처음 보는 얼굴이 운동화를 신고 앉아 있다. 목장갑 손등에 이름도 안 썼다."; },
      choices: [
        { labelKo: "내 여벌 장갑을 건넨다 (체력 -20)", stam: -20, lean: { t: 2, h: 1 },
          fx: function (s) { cash(s, has(s, "c1r_labor_fall") ? 117000 : 130000); men(s, 6); rep(2); return "\"두 겹 껴. 허리 말고 무릎으로 들고.\" 그 애가 고개를 끄덕였다. 하루 일당 +" + fmtKRW(has(s, "c1r_labor_fall") ? 117000 : 130000) + ", 체력 -20, 정신 +6, 평판 +2"; },
          chron: "봉고차 맨 뒷자리에서 받은 것을 돌려줬다" },
        { labelKo: "내 일만 하고 눈을 붙인다 (체력 -14)", stam: -14, lean: { t: -1 },
          fx: function (s) { cash(s, has(s, "c1r_labor_fall") ? 117000 : 130000); if (rand() < 0.4) { men(s, -3); return "오후에 그 애가 포대를 허리로 드는 걸 봤다. 아무 말도 안 했다. 밤에 그게 생각났다. 하루 일당 +" + fmtKRW(has(s, "c1r_labor_fall") ? 117000 : 130000) + ", 체력 -14, 정신 -3"; } return "사십 분을 잤다. 하루가 조용히 갔다. 하루 일당 +" + fmtKRW(has(s, "c1r_labor_fall") ? 117000 : 130000) + ", 체력 -14"; },
          chron: "다시 새벽 봉고차에 올랐다" },
        { labelKo: "이름부터 물어본다 (체력 -20)", stam: -20, lean: { t: 1 },
          fx: function (s) { var w = has(s, "c1r_labor_fall") ? 117000 : 130000; cash(s, w); if (rand() < p(0.5, (s.reputation || 0) * 0.01)) { men(s, 5); return "\"민호요.\" 손등에 매직으로 써 주라고 했다. 내 손등엔 아직 지워지지 않은 내 이름이 있다. 하루 일당 +" + fmtKRW(w) + ", 체력 -20, 정신 +5"; } men(s, -2); return "그 애는 이어폰을 꽂은 채 고개만 까딱했다. 나도 처음엔 그랬다. 하루 일당 +" + fmtKRW(w) + ", 체력 -20, 정신 -2"; },
          chron: "새 얼굴에게 이름을 물었다" }
      ] }
  );
  // 결말 화면 글: 갈래(a 직영 / b 철거 팀)에 맞춰 나눈다
  var debtLine = function (s) { return (s.debt || 0) > 0 ? " 남은 빚 " + fmtKRW(s.debt) + "은 달력 옆에 적어 두었다." : ""; };
  CH1.routeEpi = CH1.routeEpi || {};
  CH1.routeEpi.labor = {
    win: function (s) { return isA(s)
      ? { titleKo: "명단 맨 윗줄", epiKo: "봉고차 맨 뒷자리에서 시작한 이름이 원청 명단 맨 윗줄에 찍혔다. 아침 조회 때 일곱 명 이름을 부르고, 바람 센 날엔 내가 인양을 멈춘다. 반장 명찰 뒤에 곽 씨 쪽지를 끼워 두었다. '무릎은 하나다.' 2장은 명단 맨 윗줄에서 시작한다." }
      : { titleKo: "새벽철거 봉고", epiKo: "옆면에 '새벽철거'를 붙인 봉고가 새벽 다섯 시 인력사무소 앞에 선다. 이번엔 내가 사람을 고른다. 태식이가 운전대를 잡고 나는 조수석에서 작업 확인서를 넘긴다. 할부금 날짜는 달력에 빨간 동그라미로 남아 있다." }; },
    fall: function (s) { return isA(s)
      ? { titleKo: "반납한 명찰", epiKo: "원청 정산서에 변상금과 벌점이 한 줄씩 찍혔다. 반장 수당은 멈췄고 명찰은 반납했다. 안전모는 그대로 쓰고 다음 날도 일곱 시 조회에 섰다. 이번엔 맨 뒷줄이다." + debtLine(s) }
      : { titleKo: "할부 고지서", epiKo: "봉고는 산 값의 반에 넘겼고 할부 고지서는 아직 온다. 팀원 둘은 다른 팀으로 갔다. 태식이와 나는 다시 인력사무소 대기실 의자에 나란히 앉았다. 단톡방 이름 '새벽철거'는 아직 안 지웠다." + debtLine(s) }; },
    steady: function (s) { var room = has(s, "c1_lease_signed") ? " 도장 찍은 방 열쇠가 작업복 주머니에서 짤랑거린다." : ""; return isA(s)
      ? { titleKo: "일곱 시 조회", epiKo: "직영 자리는 그대로다. 아침 일곱 시 조회에 서고 저녁엔 공구 수를 세고 퇴근한다. 화요일과 토요일엔 치료실 침대에 엎드린다." + room + " 무릎은 아직 내 편이다." }
      : { titleKo: "넷이 그대로", epiKo: "'새벽철거'는 봉고 없이 넷 그대로다. 일 있는 주엔 같이 뛰고 없는 주엔 인력사무소로 흩어진다. 팀 통장 숫자가 조금씩 오른다." + room + " 태식이는 여전히 차 옆면 글씨체를 고른다." }; }
  };
})();
