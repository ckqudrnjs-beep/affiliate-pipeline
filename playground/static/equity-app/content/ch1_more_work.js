// 인생 모드 1장 「스물다섯, 바닥」 · 덧붙인 사건: 일터
// 인력사무소 새벽, 일용직 현장 텃세, 고물상 분류, 시장 좌판·주방·떡집, 편의점 주휴수당, 사무실 잡일·청소·이삿날.
// 새 플래그: c1x_work_cvs, c1x_work_forklift_try, c1x_work_boots, c1x_work_kang, c1x_work_cut, c1x_work_fishstall, c1x_work_weekly_ask, c1x_work_weekly_proof, c1x_work_card, c1x_work_ricecake, c1x_work_forklift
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
  var p = function (base, bonus) { return Math.max(0.1, Math.min(0.9, base + bonus)); };
  var office = function (s) { return has(s, "c1_job_office") || has(s, "c1_path_office"); };

  CH1.events.push(
    // ───────── 1막 ─────────
    { id: "ch1x_work_stall_watch", extra: true, act: 1, minDay: 4, place: "market", card: "market",
      titleKo: "잠깐만 봐 줘",
      descKo: "생선 좌판 할머니가 \"화장실 좀 다녀올게, 잠깐만 봐 줘\" 하고 가 버렸다. 고등어 한 손에 얼마인지도 모르는데 손님이 벌써 좌판 앞에 서 있다.",
      choices: [
        { labelKo: "옆 가격표 보고 어림해서 판다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.35, (s.judgment || 0) * 0.04)) { cash(s, 3000); stam(s, 6); setF(s, "c1x_work_fishstall"); return "할머니가 돌아와 돈통을 세 보더니 \"제값 받았네\" 했다. 천 원 세 장이랑 동태 머리 한 봉지. +₩3,000, 체력 +6"; } men(s, -5); rep(-1); return "삼천 원을 덜 받았다. 할머니는 아무 말 없이 돈통만 들여다봤다. 정신 -5, 평판 -1"; } },
        { labelKo: "손님한테 기다려 달라고 한다 (정신 -2)", men: -2,
          fx: function (s) { if (rand() < 0.5) { men(s, -3); return "손님은 \"됐어요\" 하고 옆 좌판으로 갔다. 할머니는 \"그럴 수도 있지\" 했지만 목소리가 작았다. 정신 -3"; } stam(s, 5); return "손님이 핸드폰을 보며 기다려 줬다. 할머니가 고맙다며 어묵 한 꼬치를 사 줬다. 체력 +5"; } }
      ] },

    { id: "ch1x_work_boots", extra: true, act: 1, minDay: 6, place: "jobcenter", card: "work",
      titleKo: "안전화 없는 사람",
      descKo: "새벽 인력사무소. 반장이 봉고차 문을 열다 내 운동화를 내려다본다. \"현장 들어가려면 안전화. 없으면 오늘은 빠져.\" 구석 상자에 남이 두고 간 안전화가 몇 켤레 굴러다닌다.",
      choices: [
        { labelKo: "헌 안전화를 빌려 신는다 (₩3,000, 위생 -5)", reqCash: 3000, cash: -3000, hyg: -5,
          fx: function (s) { if (rand() < p(0.4, ((s.stamina || 0) - 40) * 0.008)) { cash(s, 45000); stam(s, -15); return "치수가 하나 컸다. 양말 두 켤레를 겹쳐 신고 반나절 자재를 날랐다. +₩45,000, 체력 -15"; } stam(s, -8); men(s, -4); return "발이 신발 안에서 놀았다. 계단에서 한 번 미끄러지자 반장이 \"내일 와\" 했다. 체력 -8, 정신 -4"; } },
        { labelKo: "운동화로 우겨 본다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.25, (s.reputation || 0) * 0.01)) { cash(s, 35000); stam(s, -10); return "반장이 내 발을 두 번 보더니 \"바깥 자재 정리만 해\" 했다. +₩35,000, 체력 -10"; } men(s, -5); return "봉고차가 내 앞에서 문을 닫았다. 배기가스 냄새만 남았다. 정신 -5"; } },
        { labelKo: "시장에서 안전화를 산다 (₩25,000, AP 2)", reqCash: 25000, cash: -25000, ap: 2, setFlags: ["c1x_work_boots"],
          msgKo: "작업화 가게에서 발에 꼭 맞는 걸 골랐다. 오늘 일은 놓쳤지만, 다음 현장부터는 반장이 내 발을 내려다볼 일이 없다." }
      ] },

    { id: "ch1x_work_wire", extra: true, act: 1, minDay: 9, place: "scrapyard", card: "work", reqFlags: ["c1_kim_met"],
      titleKo: "전선 껍질",
      descKo: "김 사장이 전선 뭉치를 발로 민다. \"껍질 벗기면 구리값 쳐 줄게. 킬로에 사천.\" 커터칼 한 자루. 목장갑은 검지에 구멍이 나 있다.",
      choices: [
        { labelKo: "칼로 쭉쭉 빠르게 벗긴다 (AP 3, 체력 -8)", ap: 3, stam: -8,
          fx: function (s) { if (rand() < p(0.5, (s.judgment || 0) * 0.02)) { cash(s, 14000); return "손이 금방 요령을 찾았다. 구리가 반짝반짝 쌓였다. +₩14,000"; } cash(s, 6000); men(s, -4); setF(s, "c1x_work_cut"); return "칼이 미끄러져 검지를 그었다. 장갑 구멍으로 피가 배어 나왔다. 반만 하고 멈췄다. +₩6,000, 정신 -4"; } },
        { labelKo: "새 장갑 사서 천천히 한다 (₩2,000, AP 4)", reqCash: 2000, cash: -2000, ap: 4,
          fx: function (s) { stam(s, -6); if (((s.trust || {}).npc_scrap_boss || 0) >= 20 || rand() < 0.5) { cash(s, 10000); tr(s, "npc_scrap_boss", 3); return "김 사장이 지나가다 \"느려도 깔끔하네\" 했다. 쭈그려 앉은 무릎이 저렸다. +₩10,000, 김 사장 신뢰 +3, 체력 -6"; } cash(s, 5000); return "해가 일찍 졌다. 절반밖에 못 했는데 허리는 하루 치로 아팠다. +₩5,000, 체력 -6"; } },
        { labelKo: "할머니들처럼 밟아서 꺾는다 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < 0.5) { cash(s, 7000); judg(s, 1); return "옆 할머니가 발뒤꿈치로 비트는 법을 보여 줬다. 칼보다 느리지만 손은 멀쩡했다. +₩7,000, 판단 +1"; } cash(s, 3000); tr(s, "npc_scrap_boss", -2); return "구리가 중간에 툭툭 끊어졌다. 김 사장이 \"이건 값 반\" 했다. +₩3,000, 김 사장 신뢰 -2"; } }
      ] },

    { id: "ch1x_work_bandage", extra: true, act: 1, minDay: 11, card: "health", reqFlags: ["c1x_work_cut"],
      titleKo: "검지 붕대",
      descKo: "전선 껍질 벗기다 벤 검지가 밤새 욱신거렸다. 붕대 밑이 누렇게 젖었다. 주머니엔 칠천 원. 이 돈을 손가락에 쓸지, 오늘 일에 쓸지 정해야 한다.",
      choices: [
        { labelKo: "보건소에서 소독받는다 (₩3,000, AP 4)", reqCash: 3000, cash: -3000, ap: 4, stam: 6,
          msgKo: "대기 번호 서른두 번. 반나절을 기다려 간호사가 고름을 짜내고 연고를 듬뿍 발랐다. \"이틀은 물 대지 마요.\" 오늘 일은 끝났지만 손가락의 열은 빠졌다(체력 +6)." },
        { labelKo: "약국 소독약과 붕대를 산다 (₩6,000)", reqCash: 6000, cash: -6000,
          fx: function (s) { if (rand() < p(0.45, ((s.hygiene || 0) - 50) * 0.006 + (s.housingId === "street_box" ? -0.15 : 0))) { return "세면대에서 씻고 새 붕대를 감았다. 저녁쯤 열감이 빠졌다. 육천 원이 제값을 했다."; } stam(s, -10); hyg(s, -5); return "약은 샀는데 씻을 데가 마땅찮았다. 밤에 손가락이 빨갛게 부었다. 체력 -10, 위생 -5"; } },
        { labelKo: "방수 밴드랑 고무장갑 사서 일 간다 (₩2,500)", reqCash: 2500, cash: -2500,
          fx: function (s) { if (rand() < p(0.4, ((s.trust || {}).npc_scrap_boss || 0) * 0.006)) { cash(s, 12000); tr(s, "npc_scrap_boss", 2); return "김 사장이 내 손을 보더니 가벼운 박스만 맡겼다. 일당 만 이천 원(+₩12,000)에 김 사장 신뢰 +2"; } cash(s, 8000); stam(s, -10); men(s, -5); return "고무장갑 속에서 손가락이 맥박처럼 뛰었다. 반나절 만에 손을 들었다. +₩8,000, 체력 -10, 정신 -5"; } }
      ] },

    { id: "ch1x_work_cement", extra: true, act: 1, minDay: 13, place: "jobcenter", card: "work",
      titleKo: "막내는 포대",
      descKo: "이틀짜리 철거 현장, 둘째 날. 일당은 소개비 떼고 ₩65,000. 고참 강 씨가 시멘트 포대만 내 쪽으로 민다. \"막내가 들어야지.\" 다른 사람들은 각목을 쉬엄쉬엄 나른다. 어깨가 벌써 화끈하다.",
      choices: [
        { labelKo: "말없이 다 나른다 (체력 -16)", stam: -16, cash: 65000,
          fx: function (s) { if (rand() < p(0.4, has(s, "c1x_work_boots") ? 0.2 : 0)) { setF(s, "c1x_work_kang"); men(s, 5); return "점심 때 강 씨가 자기 국에서 고기를 덜어 내 그릇에 넣었다. \"신발은 제대로 신고 왔네.\" 저녁에 일당 육만오천 원(+₩65,000)을 받으며 처음으로 웃었다. 정신 +5"; } men(s, -5); stam(s, -5); return "끝날 때까지 아무도 말을 안 걸었다. 일당 +₩65,000. 밤에 팔이 안 올라갔다. 정신 -5, 체력 -5"; } },
        { labelKo: "반장에게 일 좀 나눠 달라고 한다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.35, (s.reputation || 0) * 0.01)) { cash(s, 65000); stam(s, -6); return "반장이 각목 조와 바꿔 줬다. 강 씨가 한 번 흘겨봤다. 일당 +₩65,000, 체력 -6"; } cash(s, 32000); men(s, -7); rep(-1); return "\"힘들면 반만 하고 가.\" 반장 목소리가 커서 다 들었다. 점심 먹고 반일당 삼만이천 원(+₩32,000)을 받아 나왔다. 정신 -7, 평판 -1"; } },
        { labelKo: "강 씨에게 드는 요령부터 묻는다 (정신 -3)", men: -3, cash: 65000,
          fx: function (s) { if (rand() < 0.5) { setF(s, "c1x_work_kang"); stam(s, -8); judg(s, 1); return "강 씨가 피식 웃더니 포대를 허벅지에 걸쳐 올리는 법을 보여 줬다. \"허리로 들면 한 달 못 가.\" 일당 +₩65,000, 체력 -8, 판단 +1"; } stam(s, -14); return "\"요령은 무슨, 그냥 들어.\" 결국 포대는 내 몫이었다. 일당 +₩65,000, 체력 -14"; } }
      ] },

    { id: "ch1x_work_kang_call", extra: true, act: 1, minDay: 18, card: "work", reqFlags: ["c1x_work_kang"],
      titleKo: "강 씨의 귀띔",
      descKo: "인력사무소 앞에서 강 씨가 부른다. \"내일 빌라 내부 철거 반나절. 반장 안 끼고 집주인한테 직접 받는 거라 소개비 없어. 현금 육만.\" 근데 반장 명단에 내 이름은 벌써 올라가 있다.",
      choices: [
        { labelKo: "강 씨를 따른다 (AP 4, 체력 -20, 정신 -3)", ap: 4, stam: -20, men: -3,
          fx: function (s) { var r = rand(); if (r < p(0.45, (s.reputation || 0) * 0.01)) { cash(s, 60000); return "타일 깨는 소리가 하루 종일 귀에 남았다. 집주인이 봉투를 바로 줬다. +₩60,000"; } if (r < 0.8) { cash(s, 60000); rep(-2); return "돈은 받았다. 다음 날 반장이 \"어제 어디 갔어?\" 하며 명단 맨 끝에 내 이름을 적었다. +₩60,000, 평판 -2"; } cash(s, 20000); men(s, -4); return "윗집 민원으로 공사가 오전에 멈췄다. 집주인은 이만 원만 줬다. +₩20,000, 정신 -4"; } },
        { labelKo: "반장 쪽 일에 그대로 간다 (AP 4, 체력 -20)", ap: 4, stam: -20,
          fx: function (s) { if (rand() < 0.7) { cash(s, 54000); return "소개비 떼고 오만사천 원(+₩54,000)이 손에 들어왔다. 강 씨는 다음 날 나를 보고도 고개만 까딱했다. \"다음에.\" 그 다음이 올지는 모르겠다."; } cash(s, 10000); men(s, -5); return "현장이 비 때문에 취소됐다. 교통비 만 원만 받고 돌아섰다. +₩10,000, 정신 -5"; } }
      ] },

    // ───────── 2막 ─────────
    { id: "ch1x_work_cvs", extra: true, act: 2, minDay: 31, place: "market", card: "work",
      titleKo: "주말 야간 구함",
      descKo: "시장 입구 편의점 유리문에 '주말 야간 구함, 토·일 밤 10시~아침 8시'. 사장이 \"이번 주 토요일부터 되면 바로 써\" 한다. 받으면 주말 밤이 통째로 없어지고, 월요일 새벽 인력사무소 줄은 눈 붙일 틈 없이 서야 한다.",
      choices: [
        { labelKo: "토요일부터 나간다 (체력 -20, 정신 -6)", stam: -20, men: -6, cash: 70000, setFlags: ["c1x_work_cvs"],
          fx: function (s) { if (s.housingId === "street_box") { stam(s, -5); return "첫 주말 스무 시간을 서서 보냈다. 낮에 잘 데가 없어 지하도 계단에서 졸다 깨다 했다(체력 -5). 월요일에 첫 주급 칠만 원(+₩70,000)이 들어왔다. 야간 수당은 \"수습 끝나면\"이란다."; } return "첫 주말 스무 시간을 서서 보냈다. 새벽 네 시에 들어오는 물류 상자를 정리하면서 졸았다. 월요일에 첫 주급 칠만 원(+₩70,000)이 들어왔다. 야간 수당은 \"수습 끝나면\"이란다."; } },
        { labelKo: "주말엔 자고 월요일 새벽 줄에 선다 (AP 3)", ap: 3, stam: 6, cash: 50000,
          msgKo: "\"그래, 그럼 딴 사람 쓰지.\" 사장은 벌써 유리문 종이를 다시 붙이고 있었다. 주말 밤엔 푹 잤다(체력 +6). 월요일 새벽 인력사무소 줄 맨 앞에 섰더니 반장이 제일 좋은 자리부터 줬다. 일당 오만 원(+₩50,000)." }
      ] },

    { id: "ch1x_work_suit", extra: true, act: 2, minDay: 31, place: "jobcenter", card: "interview",
      titleKo: "면접에 입을 옷",
      descKo: "다음 주 면접이 두 군데다. 가진 옷은 후드티 둘에 목 늘어난 니트 하나. 고용센터 게시판에 '청년 정장 무료 대여, 예약제'. 오늘 몫은 마감이라고 빨간 펜으로 적혀 있다.",
      choices: [
        { labelKo: "취소 자리 날 때까지 기다린다 (AP 4)", ap: 4,
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.01)) { men(s, 5); rep(2); return "오후 네 시에 취소가 하나 났다. 어깨가 맞았다. 면접관이 이력서보다 나를 먼저 봤다. 정신 +5, 평판 +2"; } men(s, -5); rep(-1); return "끝내 자리가 안 났다. 후드티 위에 니트를 겹쳐 입고 면접에 갔다. 정신 -5, 평판 -1"; } },
        { labelKo: "구제 옷가게에서 산다 (₩38,000, AP 1)", reqCash: 38000, cash: -38000, ap: 1,
          fx: function (s) { if (rand() < 0.35) { men(s, -2); return "어깨가 한 치수 컸다. 거울 앞에서 몇 번이고 소매를 당겼다. 정신 -2"; } men(s, 3); rep(2); return "바지 기장만 맞추니 남 같았다. 면접에서 자세가 저절로 펴졌다. 정신 +3, 평판 +2"; } },
        { labelKo: "있는 옷을 빨아 다려 입는다 (₩4,000, AP 1)", reqCash: 4000, cash: -4000, ap: 1,
          fx: function (s) { if ((s.hygiene || 0) >= 50 && rand() < 0.65) { rep(1); return "빨래방에서 말린 셔츠에 니트를 겹쳤다. 면접관은 옷 얘기를 안 했다. 평판 +1"; } men(s, -4); rep(-1); return "보풀이 형광등 아래서 하얗게 일어났다. 대답하는 내내 소매만 만졌다. 정신 -4, 평판 -1"; } }
      ] },

    { id: "ch1x_work_water", extra: true, act: 2, minDay: 34, place: "office", card: "work",
      when: function (s) { return !office(s); },
      titleKo: "생수 스무 묶음",
      descKo: "택배 영업소 하루짜리 배송 보조, 일당 ₩60,000. 마지막 집은 사무실 4층, 엘리베이터는 점검 중. 생수 스무 묶음을 계단으로 다 올렸더니 직원이 \"온 김에 이것도 창고로...\" 하며 복사지 상자를 가리킨다.",
      choices: [
        { labelKo: "말없이 옮겨 준다 (AP 1, 체력 -10)", ap: 1, stam: -10, cash: 60000,
          fx: function (s) { if (rand() < p(0.35, (s.reputation || 0) * 0.01)) { setF(s, "c1x_work_card"); stam(s, 4); return "직원이 캔커피를 건네고 명함을 줬다. \"이사 같은 거 할 때 사람 필요하면 연락할게요.\" 저녁에 일당 +₩60,000, 캔커피에 체력 +4"; } men(s, -4); return "고맙다는 말도 없이 문이 닫혔다. 계단을 내려오는데 다리가 후들거렸다. 일당 +₩60,000, 정신 -4"; } },
        { labelKo: "배송 건만 하겠다고 한다 (정신 -2)", men: -2, cash: 60000,
          fx: function (s) { if (rand() < 0.35) { rep(-2); return "일당 육만 원(+₩60,000)을 받는데 영업소 반장이 \"4층에서 불친절하다고 전화 왔더라\" 했다. 평판 -2"; } cash(s, 8000); return "영업소로 일찍 돌아갔더니 반장이 남은 동네 몇 집을 더 얹어 줬다. 일당에 팔천 원이 붙었다. +₩68,000"; } },
        { labelKo: "추가로 만 원 되냐고 묻는다 (AP 1, 체력 -10)", ap: 1, stam: -10, cash: 60000,
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.02)) { cash(s, 10000); return "직원이 잠깐 머뭇하더니 지갑을 열었다. \"그게 맞죠.\" 일당까지 +₩70,000"; } rep(-1); men(s, -3); return "\"아, 그럼 됐어요.\" 이미 생수 올리느라 다리는 다 쓴 뒤였다. 일당 +₩60,000, 평판 -1, 정신 -3"; } }
      ] },

    { id: "ch1x_work_weekly", extra: true, act: 2, minDay: 52, place: "jobcenter", card: "legal", reqFlags: ["c1x_work_cvs"],
      titleKo: "주휴수당이요?",
      descKo: "시장 입구 편의점 주말 야간 3주째. 토요일 일요일 열 시간씩이다. 명세서에 주휴수당 칸이 없다. 상담사는 \"주 15시간 넘으면 받을 수 있어요. 사장님께 먼저 말해 보세요\" 했다. 문제는 뭐라고 꺼내느냐다.",
      choices: [
        { labelKo: "\"주휴가 빠진 것 같아요\" 바로 말한다 (정신 -4)", men: -4, setFlags: ["c1x_work_weekly_ask"],
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.01)) { men(s, 3); return "사장이 계산기를 두드리다 \"아, 그게 그렇게 되나\" 했다. 다음 주에 정리하잔다. 정신 +3"; } men(s, -3); return "\"알바가 별걸 다 아네.\" 사장은 그 말만 하고 창고로 들어갔다. 그날 밤 시재가 유난히 오래 걸렸다. 정신 -3"; } },
        { labelKo: "\"친구가 그러던데요\" 하고 돌려 묻는다", setFlags: ["c1x_work_weekly_ask"],
          fx: function (s) { if (rand() < 0.5) { return "사장이 웃었다. \"친구가 그래? 알아볼게.\" 말투는 가벼웠다. 알아본다는 게 언제인지는 몰랐다."; } men(s, -5); rep(-1); return "\"그 친구한테 받아.\" 농담인지 아닌지 몰라 따라 웃었다. 집에 오는 길에 그 웃음이 계속 걸렸다. 정신 -5, 평판 -1"; } },
        { labelKo: "말없이 근무표부터 모은다 (AP 2, 정신 -2)", ap: 2, men: -2, setFlags: ["c1x_work_weekly_ask", "c1x_work_weekly_proof"],
          msgKo: "사장이 창고에 들어간 틈마다 벽의 근무표를 찍었다. 교대 문자, 시재 확인 사진까지. 폴더 하나가 생겼다. 쓸 일이 없으면 좋겠지만, 말은 이걸 다 모은 다음에 꺼내기로 했다." }
      ] },

    { id: "ch1x_work_dishes", extra: true, act: 2, minDay: 38, place: "market", card: "food",
      titleKo: "국밥집 설거지",
      descKo: "시장 국밥집 점심 장사 세 시간, ₩36,000. 고무장갑은 하나뿐이라 주방 이모가 끼고 있다. 맨손을 뜨거운 물에 넣자 손등이 금세 벌겋게 달아올랐다.",
      choices: [
        { labelKo: "맨손으로 버틴다 (체력 -10)", stam: -10, cash: 36000,
          fx: function (s) { if ((s.hygiene || 0) >= 60) { rep(2); return "물에 손을 넣기도 전에 사장이 나를 위아래로 보더니 \"홀 애가 안 나왔어. 너 깔끔하네, 나와\" 했다. 설거지 대신 쟁반을 들었다. 국밥 마흔 그릇을 날랐다. +₩36,000, 평판 +2"; } if (rand() < 0.45) { men(s, -6); hyg(s, -5); return "손등이 갈라져 밤새 쓰렸다. 이불에 피가 묻었다. +₩36,000, 정신 -6, 위생 -5"; } rep(1); return "이모가 \"손 빠르네, 내일도 와\" 했다. +₩36,000, 평판 +1"; } },
        { labelKo: "장갑을 사 온다 (장갑 ₩3,000, AP 1)", reqCash: 3000, cash: -3000, ap: 1,
          fx: function (s) { cash(s, 30000); return "앞 가게에서 삼천 원짜리 장갑을 사 왔다. 장갑값 -₩3,000. 사장이 \"늦은 만큼 뺀다\" 하며 일당 삼만육천 원에서 육천 원을 깠다. 장갑 끼니 물이 뜨거운 줄도 몰랐다. 손은 멀쩡했고 받은 돈은 삼만 원(+₩30,000)."; } },
        { labelKo: "이모에게 장갑을 같이 쓰자고 한다 (정신 -2)", men: -2,
          fx: function (s) { cash(s, 36000); if (rand() < p(0.45, (s.reputation || 0) * 0.01)) { stam(s, 6); return "이모가 서랍에서 여분을 꺼내 줬다. 끝나고 깍두기 한 통까지 싸 줬다. +₩36,000, 체력 +6"; } men(s, -4); rep(-1); return "\"나는 맨손으로 이십 년 했어.\" 그 뒤로 이모는 말을 안 걸었다. +₩36,000, 정신 -4, 평판 -1"; } }
      ] },

    { id: "ch1x_work_copier", extra: true, act: 2, minDay: 40, place: "office", card: "office", reqFlags: ["c1_job_office"],
      titleKo: "복사기 앞 신입",
      descKo: "복사기에 종이가 걸리면 다들 나를 부른다. 오늘은 오 팀장 보고서 마감 30분 전. 옆 팀 과장이 \"이거 쉰 장만 먼저\" 하며 서류 뭉치를 올려놓는다.",
      choices: [
        { labelKo: "과장 것부터 해 준다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < 0.5) { rep(-2); men(s, -4); return "팀장 보고서가 5분 늦었다. 오 팀장은 시계를 한 번 보고 아무 말도 하지 않았다. 평판 -2, 정신 -4"; } rep(2); return "둘 다 맞췄다. 과장이 \"센스 있네\" 하고 내 이름을 처음 불렀다. 평판 +2"; } },
        { labelKo: "팀장 마감이 먼저라고 말한다 (정신 -3)", men: -3,
          fx: function (s) { if (rand() < p(0.45, (s.reputation || 0) * 0.01)) { rep(1); return "\"아, 그래요. 그럼 이따 해 줘요.\" 별일 아니었다. 과장은 나가면서 내 쪽에 엄지를 들었다. 평판 +1"; } rep(-2); men(s, -3); return "과장 얼굴이 굳었다. 탕비실에서 \"신입이 벌써\" 하는 소리를 들었다. 평판 -2, 정신 -3"; } },
        { labelKo: "3층 복사기로 돌린다 (AP 1, 판단 8 이상)", ap: 1, req: function (s) { return (s.judgment || 0) >= 8; },
          fx: function (s) { if (rand() < 0.6) { rep(3); return "3층 총무팀 복사기는 오전 내내 논다는 걸 알고 있었다. 과장 서류를 거기 걸어 두고 내려와 팀장 보고서를 뽑았다. 둘 다 10분 남기고 끝. 평판 +3"; } rep(-1); men(s, -3); return "둘 다 제때 나갔다. 오후에 총무팀이 \"누가 우리 복사기 썼어요?\" 하고 돌았다. 내 사번이 찍혀 있었다. 평판 -1, 정신 -3"; } }
      ] },

    { id: "ch1x_work_weekly_reply", extra: true, act: 2, minDay: 56, card: "money", reqFlags: ["c1x_work_weekly_ask"],
      titleKo: "사장의 계산",
      descKo: "마감 때 편의점 사장이 불렀다. \"3주 치 주휴, 계산해 보니 12만 원이더라. 반 줄게. 대신 다음 달부터 주 14시간으로 줄이자. 그럼 서로 깔끔하잖아.\" 돈은 줄고 잠은 는다.",
      choices: [
        { labelKo: "그 조건을 받아들인다 (정신 -3)", men: -3, cash: 60000,
          fx: function (s) { if (rand() < 0.5) { stam(s, 10); return "6만 원이 바로 들어왔다(+₩60,000). 줄어든 시간만큼 낮에 잠을 잤다. 체력 +10"; } men(s, -4); cash(s, -20000); return "6만 원은 들어왔다(+₩60,000). 그다음 주 급여는 줄어든 시간만큼 2만 원 적게 찍혔다(-₩20,000). 정신 -4"; } },
        { labelKo: "12만 원 다 받고 시간은 그대로 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.3, (s.judgment || 0) * 0.015)) { cash(s, 120000); men(s, 5); return "날짜와 시간을 하나하나 불러 줬다. 사장이 계산기를 두드리다 말고 \"알았어, 그대로 해.\" +₩120,000, 정신 +5"; } cash(s, 60000); men(s, -10); return "6만 원만 보내 왔다. \"그럼 다른 사람 구할게.\" 그 주가 마지막 근무였다. +₩60,000, 정신 -10"; } },
        { labelKo: "노동청 진정 얘기를 꺼낸다 (정신 -6)", men: -6,
          fx: function (s) { if (rand() < 0.4) { cash(s, 120000); judg(s, 1); rep(1); return "사장은 3주 치를 다 계산해 보냈다. 시간은 그대로 두잔다. 그 뒤로 명세서에 주휴 칸이 생겼다. +₩120,000, 판단 +1, 평판 +1"; } rep(-2); men(s, -4); return "\"증거 있어?\" 할 말이 없었다. 다음 주 근무표에 내 칸이 비어 있었다. 평판 -2, 정신 -4"; } },
        { labelKo: "모아 둔 근무표를 내민다 (정신 -6, 평판 -2)", req: function (s) { return has(s, "c1x_work_weekly_proof"); }, men: -6, rep: -2, cash: 120000,
          msgKo: "폴더를 열어 3주 치 사진을 한 장씩 넘겼다. 사장은 끝까지 보고 12만 원(+₩120,000)을 다 보냈다. 시간도 그대로다. 대신 그날부터 사장은 나한테 농담을 하지 않았다. 계산대 뒤 공기가 얼음 같았다. 정신 -6, 평판 -2" }
      ] },

    { id: "ch1x_work_copper", extra: true, act: 2, minDay: 46, place: "scrapyard", card: "work", reqFlags: ["c1_kim_met"],
      titleKo: "구리냐 황동이냐",
      descKo: "김 사장이 비철 더미를 맡겼다. \"빨간 건 구리, 누런 건 황동. 섞이면 황동 값 받는다.\" 해 지기 전 끝내면 ₩50,000. 근데 더미 절반은 색이 바래 다 비슷해 보인다.",
      choices: [
        { labelKo: "줄로 긁어 하나하나 본다 (AP 4, 체력 -8)", ap: 4, stam: -8,
          fx: function (s) { if (rand() < p(0.45, (s.judgment || 0) * 0.03)) { cash(s, 50000); tr(s, "npc_scrap_boss", 4); return "긁은 자리가 분홍빛이면 구리였다. 해 지기 직전에 끝냈다. +₩50,000, 김 사장 신뢰 +4"; } cash(s, 25000); men(s, -3); return "해가 먼저 떨어졌다. 절반 남은 더미 위에 천막을 덮었다. +₩25,000, 정신 -3"; } },
        { labelKo: "눈대중으로 빨리 나눈다 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < p(0.45, ((s.trust || {}).npc_scrap_boss || 0) * 0.004)) { cash(s, 50000); return "점심 전에 끝났다. 김 사장은 무게만 보고 돈을 셌다. +₩50,000"; } cash(s, 20000); tr(s, "npc_scrap_boss", -6); men(s, -4); return "납품처에서 \"섞였다\"며 전화가 왔다. 김 사장이 내 몫에서 뺐다. +₩20,000, 김 사장 신뢰 -6, 정신 -4"; } },
        { labelKo: "김 사장한테 구분법부터 배운다 (AP 3)", ap: 3, judg: 1,
          fx: function (s) { if (((s.trust || {}).npc_scrap_boss || 0) >= 25 && rand() < 0.7) { cash(s, 50000); return "자석 대 보고, 무게 재 보고, 소리 들어 보고. \"됐어, 다 쳐 줄게.\" +₩50,000, 판단 +1"; } cash(s, 35000); return "배우는 시간만큼 빼고 준다고 했다. 대신 이제 눈에 보인다. +₩35,000, 판단 +1"; } }
      ] },

    // ───────── 3막 ─────────
    { id: "ch1x_work_scale_alone", extra: true, act: 3, minDay: 62, place: "scrapyard", card: "work", reqFlags: ["c1_kim_met"],
      titleKo: "사장 없는 저울",
      descKo: "김 사장이 허리를 다쳐 누웠다. 전화로 \"저울 좀 봐 줘. 시세는 칠판에 있어. 일당 사만.\" 아침부터 리어카 할머니들이 줄을 섰다. 칠판 날짜는 그저께다.",
      choices: [
        { labelKo: "칠판 시세대로 쳐 준다 (AP 4)", ap: 4, cash: 40000,
          fx: function (s) { if (rand() < p(0.45, -((s.trust || {}).npc_scrap_boss || 0) * 0.003)) { tr(s, "npc_scrap_boss", -5); men(s, -5); return "밤에 김 사장이 장부를 보고 전화했다. \"오늘 값 내렸는데. 오만 원 넘게 더 나갔다.\" +₩40,000, 김 사장 신뢰 -5, 정신 -5"; } tr(s, "npc_scrap_boss", 4); rep(2); return "할머니들이 \"오늘은 젊은 사장이네\" 했다. 장부 숫자도 맞았다. +₩40,000, 김 사장 신뢰 +4, 평판 +2"; } },
        { labelKo: "전화로 하나하나 묻는다 (AP 5, 정신 -4)", ap: 5, men: -4, cash: 40000,
          fx: function (s) { if (rand() < 0.35) { tr(s, "npc_scrap_boss", -3); return "열 번째 전화에 김 사장이 \"아파서 누웠는데 좀 알아서 해\" 했다. +₩40,000, 김 사장 신뢰 -3"; } tr(s, "npc_scrap_boss", 6); judg(s, 1); return "통화 끝에 김 사장이 \"너 이제 저울 볼 줄 아네\" 했다. +₩40,000, 김 사장 신뢰 +6, 판단 +1"; } },
        { labelKo: "오늘은 문 닫는다고 한다 (평판 -2, 정신 -4)", rep: -2, men: -4, trust: { npc_scrap_boss: 3 },
          msgKo: "박스를 가득 실은 할머니가 언덕을 도로 내려갔다. 그 등이 오래 남았다. 일당은 없었다. 밤에 김 사장이 \"모르면 닫는 게 맞아\" 했다. 김 사장 신뢰 +3" }
      ] },

    { id: "ch1x_work_forklift", extra: true, act: 3, minDay: 64, place: "jobcenter", card: "study",
      titleKo: "지게차 과정",
      descKo: "고용센터에 국비 지게차 과정 공고. 3주, 평일 낮, 자부담 ₩45,000. 따면 물류 일당이 이삼만 원 오른다는데, 실기는 3주 뒤에야 본다. 저녁반은 대기자가 줄을 섰다.",
      choices: [
        { labelKo: "낮반에 신청한다 (₩45,000, AP 3)", reqCash: 45000, cash: -45000, ap: 3, judg: 1, setFlags: ["c1x_work_forklift_try"],
          msgKo: "접수증 한 장과 교재 한 권. 첫날 시동을 걸자 의자 밑에서 엔진이 웅웅 울렸다. 붙을지는 실기 날 가 봐야 안다. 판단 +1" },
        { labelKo: "저녁반을 기다린다 (AP 1, 되면 ₩25,000)", ap: 1, reqCash: 25000,
          fx: function (s) { if (rand() < p(0.3, (s.reputation || 0) * 0.01)) { cash(s, -25000); setF(s, "c1x_work_forklift_try"); return "저녁반 취소 자리가 났다. 지원이 더 붙어 이만오천 원(-₩25,000)만 냈다. 낮엔 일하고 밤엔 시동을 건다. 실기는 3주 뒤."; } men(s, -4); return "대기 번호 14번. 이번 기수는 안 될 것 같다. 정신 -4"; } },
        { labelKo: "지금은 일당이 먼저다 (AP 4, 체력 -15)", ap: 4, stam: -15, cash: 45000,
          msgKo: "그 주에 상하차 이틀을 했다. +₩45,000. 옆에서 지게차 모는 사람 일당이 나보다 삼만 원 많았다. 그 사람은 앉아서 일했다." }
      ] },

    { id: "ch1x_work_forklift_exam", extra: true, act: 3, actTo: 4, minDay: 84, card: "exam", reqFlags: ["c1x_work_forklift_try"],
      titleKo: "지게차 실기 날",
      descKo: "실기 시험장. 콘 사이로 팔레트를 들고 S자로 빠져나와 2단 선반에 올리면 끝이다. 앞 사람이 콘을 건드려 바로 내려왔다. 접수처 옆에 '시험 전 연습 30분 ₩15,000' 종이가 붙어 있다.",
      choices: [
        { labelKo: "연습 30분을 끊는다 (₩15,000)", reqCash: 15000, cash: -15000,
          fx: function (s) { if (rand() < p(0.6, (s.judgment || 0) * 0.015 + ((s.stamina || 0) - 50) * 0.004)) { setF(s, "c1x_work_forklift"); men(s, 8); rep(2); return "연습장에서 포크 높이를 손에 익혔다. 실기에서 팔레트가 한 번에 올라갔다. 감독관이 물류센터 구인 번호를 적어 줬다. 지갑에 작은 카드가 생겼다. 정신 +8, 평판 +2"; } men(s, -6); return "연습 땐 됐는데 실기에서 콘 하나를 스쳤다. 다음 기수에 다시 오라고 했다. 정신 -6"; } },
        { labelKo: "그냥 바로 본다 (정신 -2)", men: -2,
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.015 + ((s.stamina || 0) - 50) * 0.004)) { setF(s, "c1x_work_forklift"); men(s, 6); return "핸들을 쥔 손이 젖었다. 그래도 팔레트는 선반 위에 얌전히 앉았다. 카드는 작고, 손바닥엔 핸들 자국이 남았다. 정신 +6"; } if (s.cash < 15000) { men(s, -8); return "실기에서 팔레트를 기울였다. 재시험 접수비 만오천 원이 없어 다음 기수로 밀렸다. 정신 -8"; } cash(s, -15000); men(s, -5); return "실기에서 팔레트를 기울였다. 그 자리에서 재시험 접수비를 또 냈다. -₩15,000, 정신 -5"; } }
      ] },

    { id: "ch1x_work_shred", extra: true, act: 3, minDay: 66, place: "office", card: "office",
      titleKo: "파쇄 대상 상자",
      descKo: function (s) { return (office(s) ? "야근 끝난 사무실. 파쇄기가 고장 나 '파쇄 대상' 상자 세 개가 복도에 쌓였다. 맨 위 서류에 거래처 사람들 이름과 전화번호가 그대로 보인다." : "하루 대타로 들어간 새벽 건물 청소. 4층 복도에 '파쇄 대상' 상자 세 개가 있다. 맨 위 서류엔 남의 이름과 전화번호가 빼곡하다.") + " 파쇄 업체는 내일 오후에 온다. 복도는 밤새 열려 있다."; },
      choices: [
        { labelKo: "지금 손으로 다 찢는다 (AP 3, 체력 -5)", ap: 3, stam: -5, integ: 1,
          fx: function (s) { if (rand() < 0.4) { rep(-2); men(s, -5); return "다음 날 \"그 상자에 보관용이 섞여 있었다\"는 말이 돌았다. 내가 찢었다고는 말하지 못했다. 평판 -2, 정신 -5"; } men(s, 3); return "손끝이 얼얼해질 때까지 찢었다. 누구 이름인지는 끝까지 안 읽었다. 정신 +3"; } },
        { labelKo: "내일 업체가 올 때까지 둔다 (정신 -2)", men: -2,
          fx: function (s) { if (rand() < 0.35) { rep(-3); men(s, -4); return "아침에 와 보니 상자가 두 개뿐이었다. 하나는 폐지 수거 리어카에 실려 갔단다. 밤에 그 복도를 마지막으로 지난 게 나였다. 평판 -3, 정신 -4"; } return "다음 날 오후 업체 직원이 상자 세 개를 수레에 실었다. 테이프 소리 세 번에 끝났다. 어제 고민한 게 머쓱했다."; } },
        { labelKo: "경비실에 맡기고 간다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.45, (s.reputation || 0) * 0.01)) { rep(3); return "경비 아저씨가 \"이게 왜 복도에 있어\" 하며 상자를 잠긴 창고에 넣었다. 다음 날 관리 담당이 고맙다고 전해 왔다. 평판 +3"; } men(s, -3); return "\"그거 내 일 아니에요.\" 아저씨가 손을 저었다. 상자를 도로 복도에 내려놓고 나왔다. 정신 -3"; } }
      ] },

    { id: "ch1x_work_ricecake", extra: true, act: 3, minDay: 68, place: "market", card: "market",
      titleKo: "가래떡 새벽 네 시",
      descKo: function (s) { return "시장 떡집 셔터에 '새벽 보조 구함, 4시~9시, ₩50,000'. 할아버지가 \"젊은 손이 필요해. 근데 늦으면 그날은 없던 걸로\" 한다. " + (s.housingId === "street_box" ? "박스 자리에서 걸어서 십 분." : "방에서 걸어서 25분."); },
      choices: [
        { labelKo: "알람 세 개 맞추고 나간다 (AP 4, 체력 -12)", ap: 4, stam: -12,
          fx: function (s) { if (rand() < p(0.55, ((s.stamina || 0) - 50) * 0.006)) { cash(s, 50000); setF(s, "c1x_work_ricecake"); return "김이 펄펄 나는 가래떡을 끊어 상자에 담았다. 할아버지가 끝 토막 하나를 입에 물려 줬다. +₩50,000"; } men(s, -6); return "알람 세 개를 다 끄고 잤다. 떡집 셔터는 반쯤 내려가 있었다. 정신 -6"; } },
        { labelKo: "가게 앞에서 밤을 새운다 (체력 -18, 위생 -6)", stam: -18, hyg: -6, cash: 50000, setFlags: ["c1x_work_ricecake"],
          fx: function (s) { if (rand() < 0.4) { stam(s, -6); return "늦을 일은 없었다. 대신 새벽바람에 목이 칼칼해졌다. +₩50,000, 체력 -6"; } return "할아버지가 셔터를 올리다 나를 보고 고개를 저었다. \"독하네.\" +₩50,000"; } },
        { labelKo: "주 두 번만 되냐고 흥정한다 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.01)) { cash(s, 25000); setF(s, "c1x_work_ricecake"); return "\"화요일, 금요일. 대신 그날은 칼같이.\" +₩25,000"; } men(s, -3); return "\"매일 아니면 안 돼.\" 할아버지는 바로 다른 사람한테 전화를 걸었다. 정신 -3"; } }
      ] },

    // ───────── 4막 ─────────
    { id: "ch1x_work_seol_rush", extra: true, act: 4, minDay: 91, card: "market", reqFlags: ["c1x_work_ricecake"],
      when: function (s) { return s.day <= 98; },
      titleKo: "설 대목 떡집",
      descKo: "설 앞 주, 떡집 할아버지 전화. \"대목이야. 설 전 이틀만 새벽 네 시부터 밤까지 해 주면 ₩140,000. 대신 그 이틀은 다른 일 못 해.\" 귀에 아직 가래떡 기계 소리가 남아 있다.",
      choices: [
        { labelKo: "이틀 다 한다 (AP 8, 체력 -25)", ap: 8, stam: -25,
          fx: function (s) { if (rand() < p(0.5, ((s.stamina || 0) - 50) * 0.008)) { cash(s, 140000); return "떡 써는 기계 앞에서 이틀을 보냈다. 마지막 날 할아버지가 봉투에 떡국 떡 한 봉지를 얹었다. +₩140,000"; } cash(s, 80000); stam(s, -10); men(s, -6); return "첫날 밤 손목이 부었다. 둘째 날 오후부턴 할아버지 손자가 대신 섰다. 반 조금 넘게 받았다. +₩80,000, 체력 -10, 정신 -6"; } },
        { labelKo: "새벽 반나절씩만 한다 (AP 4, 체력 -10)", ap: 4, stam: -10,
          fx: function (s) { if (rand() < 0.55) { cash(s, 60000); stam(s, 6); return "\"그것도 어디야.\" 이틀 새벽 떡판을 날랐다. 육만 원(+₩60,000)에 떡국 떡 한 봉지가 따라왔다. 떡국 두 그릇에 체력 +6"; } cash(s, 30000); men(s, -4); return "둘째 날은 할아버지가 다른 사람을 들였다. 내 반나절은 하루로 끝났다. +₩30,000, 정신 -4"; } },
        { labelKo: "원래 일에 간다 (AP 4, 체력 -8, 정신 -3)", ap: 4, stam: -8, men: -3, cash: 50000,
          msgKo: "원래 현장에서 하루 일당 오만 원을 받았다(+₩50,000). 돌아오는 길에 떡집 앞을 지났다. 줄이 골목 끝까지 있었다. 할아버지는 \"그래, 내년에\" 했다." }
      ] },

    { id: "ch1x_work_record", extra: true, act: 4, minDay: 93, place: "jobcenter", card: "legal",
      titleKo: "근로내역 확인서",
      descKo: "고용센터 창구. 지난 석 달 남짓 일한 곳을 다 적으면 일용직 근로내역이 경력으로 잡히고 훈련 우선순위도 오른다. 문제는 현금으로 받은 날이 절반이라는 거다.",
      choices: [
        { labelKo: "기억나는 대로 다 적는다 (AP 3)", ap: 3, judg: 1,
          fx: function (s) { if (rand() < p(0.4, has(s, "c1x_work_kang") ? 0.2 : 0)) { cred(s, 15); rep(2); return (has(s, "c1x_work_kang") ? "강 씨가 현장 날짜를 문자로 다 불러 줬다. " : "") + "석 달 남짓이 종이 두 장에 줄줄이 찍혔다. 신용 +15, 평판 +2, 판단 +1"; } men(s, -4); return "\"신고 안 된 날은 인정이 안 돼요.\" 적은 날의 절반이 지워졌다. 정신 -4, 판단 +1"; } },
        { labelKo: "신고된 날만 깔끔하게 적는다 (AP 1)", ap: 1, cred: 5,
          fx: function (s) { if (rand() < 0.5) { men(s, -4); return "\"이 정도로는 우선순위가 안 돼요.\" 서류는 얇았다. 신용 +5, 정신 -4"; } return "빠르고 깔끔했다. 석 달 중 한 달 반만 남았다. 신용 +5"; } },
        { labelKo: "현금 준 사장들께 전화한다 (AP 4, 정신 -6)", ap: 4, men: -6,
          fx: function (s) { if (rand() < p(0.3, (s.reputation || 0) * 0.01)) { cred(s, 20); judg(s, 1); return "두 곳이 \"그 정도야 해 주지\" 하며 신고를 넣어 줬다. 신용 +20, 판단 +1"; } rep(-3); return "\"그거 신고하면 나 세금 나와.\" 한 사장은 \"다시는 부르지 말라\"며 끊었다. 평판 -3"; } }
      ] },

    { id: "ch1x_work_newbie", extra: true, act: 4, minDay: 95, place: "scrapyard", card: "work", reqFlags: ["c1_kim_met"],
      titleKo: "열아홉 살 신참",
      descKo: "고물상에 열아홉쯤 된 애가 왔다. 점퍼 소매 끝이 다 해져 있다. 김 사장이 \"네가 좀 가르쳐. 품삯은 반 떼서 걔 줄 거야\" 한다. 가르치면 오늘 내 몫이 줄어든다.",
      choices: [
        { labelKo: "하루 붙어서 다 가르친다 (AP 4, 체력 -6)", ap: 4, stam: -6, cash: 15000,
          fx: function (s) { if (rand() < p(0.4, ((s.trust || {}).npc_scrap_boss || 0) * 0.005)) { cash(s, 15000); tr(s, "npc_scrap_boss", 5); men(s, 6); return "해 질 녘 김 사장이 \"됐다, 둘 다 제값\" 하며 만오천 원을 더 줬다. 애가 꾸벅 인사했다. +₩30,000, 김 사장 신뢰 +5, 정신 +6"; } men(s, -6); return "애는 점심 먹고 사라졌다. 리어카만 덩그러니 남았다. +₩15,000, 정신 -6"; } },
        { labelKo: "요령만 알려 준다 (AP 3, 체력 -10)", ap: 3, stam: -10, cash: 30000,
          fx: function (s) { if (rand() < 0.4) { tr(s, "npc_scrap_boss", -4); return "애가 물 먹인 박스를 저울에 올리다 걸렸다. 김 사장이 나를 봤다. \"누가 가르쳤어?\" +₩30,000, 김 사장 신뢰 -4"; } men(s, 2); return "애가 박스 접는 법 하나는 확실히 배웠다. +₩30,000, 정신 +2"; } },
        { labelKo: "거절한다 (AP 3, 체력 -12, 사장 신뢰 -3)", ap: 3, stam: -12, trust: { npc_scrap_boss: -3 }, cash: 36000,
          fx: function (s) { if (rand() < 0.5) { men(s, -7); return "오후에 애가 혼자 리어카를 끌다 언덕에서 넘어졌다. 달려가 일으켰다. 그 뒤로 일이 손에 안 잡혔다. 혼자 리어카를 두 번 더 돌린 몫은 받았다. +₩36,000, 정신 -7"; } return "김 사장이 직접 데리고 다녔다. 나는 혼자 리어카를 두 번 더 돌렸다. 허리가 뻐근했다. +₩36,000"; } }
      ] },

    { id: "ch1x_work_side_dish", extra: true, act: 4, minDay: 101, place: "market", card: "market",
      titleKo: "돈통이 모자라",
      descKo: "설 지나 반찬가게 사장님이 허리를 다쳐 계산대를 일주일 맡겼다. 하루 ₩60,000. 첫날 마감, 돈통이 장부보다 ₩23,000 모자란다. 거스름을 잘못 준 건지, 누가 꺼내 간 건지 모르겠다.",
      choices: [
        { labelKo: "내 돈으로 채워 넣는다 (₩23,000, 정신 -3)", reqCash: 23000, cash: -23000, men: -3,
          fx: function (s) { cash(s, 60000); return "내 지갑에서 이만삼천 원을 꺼내 돈통에 넣었다. 저녁에 일당 육만 원을 받았으니 손에 남은 건 삼만칠천 원(+₩37,000). 장부는 맞았다. 이 일은 나만 안다."; } },
        { labelKo: "사장님께 있는 그대로 말한다 (정신 -5)", men: -5, integ: 1,
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.01 + (has(s, "c1x_work_fishstall") ? 0.2 : 0))) { cash(s, 60000); rep(2); return (has(s, "c1x_work_fishstall") ? "생선 좌판 할머니가 \"그 총각 셈 바르더라\" 거들었다. " : "") + "사장님이 \"첫날은 다 그래\" 하며 일당 육만 원을 다 줬다. +₩60,000, 평판 +2"; } cash(s, 37000); return "\"그럼 일당에서 빼자.\" 말투는 부드러웠는데 육만 원에서 이만삼천 원이 빠졌다. +₩37,000"; } },
        { labelKo: "영수증 더미로 다시 맞춰 본다 (AP 3)", ap: 3,
          fx: function (s) { if (rand() < p(0.3, (s.judgment || 0) * 0.03)) { cash(s, 60000); judg(s, 1); return "카드 결제 하나가 현금 칸에 두 번 적혀 있었다. 돈통은 맞았다. 일당 +₩60,000, 판단 +1"; } cash(s, 37000); men(s, -4); return "밤 열 시까지 들여다봤지만 못 찾았다. 결국 일당에서 이만삼천 원을 뺐다. +₩37,000, 정신 -4"; } }
      ] },

    { id: "ch1x_work_office_move", extra: true, act: 4, minDay: 104, place: "office", card: "moving",
      titleKo: "사무실 이삿날",
      descKo: function (s) { if (office(s)) return "토요일, 회사가 두 층 아래로 사무실을 옮긴다. 이삿짐 업체는 월요일부터라 오 팀장 말로는 '자율 참여'. 단체방엔 '저 갑니다'가 다섯 개. 건물 뒤 하역장엔 관리실 지게차가 서 있다."; return (has(s, "c1x_work_card") ? "생수 배달 때 명함을 준 그 직원에게서 연락이 왔다. " : "용달 사장이 하루 일을 불렀다. ") + "작은 회사 사무실 이사, 일당 ₩100,000. 엘리베이터는 하나, 캐비닛은 열두 개. 하역장에 지게차가 한 대 서 있다."; },
      choices: [
        { labelKo: "캐비닛부터 맡는다 (AP 3, 체력 -15)", ap: 3, stam: -15,
          fx: function (s) { var o = office(s), c = has(s, "c1x_work_card"); if (rand() < 0.3) { stam(s, -8); if (o) { rep(1); return "캐비닛 모서리에 허리를 찧었다. 그래도 오 팀장이 \"고생했다\" 했다. 체력 -8, 평판 +1"; } cash(s, 70000); return "캐비닛 모서리가 벽을 찍었다. 도배값 삼만 원을 뺐다. +₩70,000, 체력 -8"; } if (o) { rep(3); return "제일 무거운 걸 먼저 끝냈다. 다들 나를 다시 봤다. 평판 +3"; } cash(s, 100000); if (c) { rep(2); return "열두 개를 다 내렸다. 그 직원이 \"다음에도 부를게요\" 하며 다른 팀에도 내 번호를 돌렸다. +₩100,000, 평판 +2"; } return "열두 개를 다 내렸다. 용달 사장이 봉투를 세어 보지도 않고 줬다. +₩100,000"; } },
        { labelKo: "짐 목록 적는 일을 맡는다 (AP 2)", ap: 2,
          fx: function (s) { var o = office(s); if (rand() < p(0.45, (s.judgment || 0) * 0.03)) { if (o) { rep(2); return "상자마다 번호를 붙였다. 월요일에 아무도 물건을 안 찾았다. 평판 +2"; } cash(s, 80000); return "목록 덕에 짐이 제자리를 찾았다. 힘을 덜 쓴 만큼 덜 받았다. +₩80,000"; } if (o) { rep(-2); return "번호가 두 개씩 겹쳤다. 월요일 아침 내내 \"이 상자 누구 거야\"가 들렸다. 평판 -2"; } cash(s, 60000); men(s, -3); return "목록이 꼬여 다시 옮겼다. \"일을 두 번 했네\" 하며 덜 줬다. +₩60,000, 정신 -3"; } },
        { labelKo: "오전만 하고 빠진다 (AP 1, 정신 -3)", ap: 1, men: -3,
          fx: function (s) { if (office(s)) { rep(-2); return "단체방에 올라온 이사 끝 사진에 나만 없었다. 평판 -2"; } cash(s, 40000); return "반나절 값 사만 원(+₩40,000)만 받았다. 오후 짐이 더 무거웠다는 얘기를 나중에 들었다."; } },
        { labelKo: "지게차로 내린다 (AP 2, 지게차 자격이 있을 때)", ap: 2, req: function (s) { return has(s, "c1x_work_forklift"); },
          fx: function (s) { if (office(s)) { rep(4); return "관리실에 자격증을 보여 주고 지게차 키를 받았다. 캐비닛을 팔레트째 내렸다. 오 팀장이 \"그런 것도 할 줄 알아?\" 했다. 평판 +4"; } cash(s, 120000); return "지게차 카드를 보여 주자 관리실이 키를 내줬다. 캐비닛 열두 개가 한 시간 만에 내려왔다. 사장이 이만 원을 얹어 줬다. +₩120,000"; } }
      ] }
  );
})();
