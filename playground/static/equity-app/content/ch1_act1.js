// 인생 모드 1장 「스물다섯, 바닥」 — 1막 생존 (1~30일)
// 인물: 동수(친구), 고시원 총무 박씨, 고물상 김 사장, 엄마
// 1장 전용 플래그는 모두 c1_ 로 시작한다.
var CH1 = (window.CH1 = window.CH1 || { events: [], quests: [] });

CH1.events.push(
  // ───────── 첫 며칠: 잠자리·끼니·씻기 ─────────
  { id: "ch1a1_first_night", act: 1, minDay: 1, card: "crisis_cold", when: (s) => s.day <= 2, // 3R 비평 5: D4 에 '첫날 밤'이 나왔다
    titleKo: "첫 밤을 어디서", // 4R 비평 7: 아침 카드인데 '해가 지니까'였다 → 아침 시점
    descKo: "가방 하나, 휴대폰 배터리 12%. 어젯밤은 어디서 눈을 붙였는지도 흐릿하다. 오늘 밤 잘 곳은 해 지기 전에 정해야 한다.",
    choices: [
      { labelKo: "지하철역 지하도로 간다 (체력 -10)", stam: -10, setFlags: ["c1_slept_underpass"],
        fx: (s) => { if (rand() < 0.4) { s.mental = Math.max(0, s.mental - 8); return "새벽 1시, 역무원이 셔터를 내렸다. 계단참에서 쪼그려 잤다. 정신 -8"; } return "박스 두 장을 깔았다. 옆자리 아저씨가 신문지를 한 장 더 줬다."; } },
      { labelKo: "공원 정자에서 버틴다 (체력 -18, 위생 -5)", stam: -18, hyg: -5, setFlags: ["c1_slept_park"],
        fx: (s) => { if (rand() < 0.4) { s.stamina = Math.min(s.maxStamina || 100, s.stamina + 8); s.mental = Math.min(100, s.mental + 3); return "순찰 돌던 경비 아저씨가 핫팩 두 개를 쥐여 주고 갔다. 아무것도 묻지 않았다. 체력 +8"; } return "별은 많았다. 발가락 감각이 없어서 두 번 깼다."; } },
      { labelKo: "목욕탕 수면실 (₩12,000)", reqCash: 12000, cash: -12000, stam: 10, hyg: 15,
        fx: (s) => { if (rand() < 0.3) { s.stamina = Math.max(0, s.stamina - 6); s.mental = Math.max(0, s.mental - 3); return "수면실 코 고는 소리에 거의 못 잤다. 씻은 것만 남았다. 내일 밥값도 안 남았다."; } return "따뜻한 물에 한참 앉아 있었다. 내일 밥값은 남지 않았다."; } }
    ] },

  { id: "ch1a1_first_meal", act: 1, minDay: 1, place: "community", card: "community",
    titleKo: "급식소 줄",
    descKo: "주민센터 옆 골목, 무료 급식소 앞에 줄이 벌써 길다. 배식은 11시 반부터. 앞사람이 \"오늘 국 모자랄걸\" 한다.",
    choices: [
      { labelKo: "끝까지 줄을 선다 (AP 3)", ap: 3,
        fx: (s) => { if (rand() < 0.6) { s.stamina = Math.min(s.maxStamina || 100, s.stamina + 25); s.mental = Math.min(100, s.mental + 5); return "밥, 김치, 미역국. 국은 미지근했지만 끝까지 다 마셨다. 체력 +25"; } s.stamina = Math.min(s.maxStamina || 100, s.stamina + 10); return "국은 앞에서 끊겼다. 밥에 김치만 얹어 먹었다. 체력 +10"; } },
      { labelKo: "배식 정리를 돕겠다고 한다 (AP 5, 체력 -5)", ap: 5, stam: -5,
        fx: (s) => { if (rand() < 0.3) { s.stamina = Math.min(s.maxStamina || 100, s.stamina + 15); return "정리가 길어졌다. 끝나고 보니 반찬이 다 떨어져 밥에 국만 말았다. 체력 +15"; } s.stamina = Math.min(s.maxStamina || 100, s.stamina + 30); return "봉사자 아주머니가 남은 반찬을 따로 싸 줬다. \"내일도 올 거죠?\" 체력 +30"; } },
      { labelKo: "부끄러워서 돌아선다 (정신 -5)", men: -5, stam: -5,
        fx: (s) => { if (rand() < 0.3) { s.stamina = Math.min(s.maxStamina || 100, s.stamina + 8); return "편의점 사장이 막 기한 지난 삼각김밥을 내밀었다. \"버릴 거라.\" 체력 +8"; } return "편의점 앞에서 물만 마셨다. 줄 선 사람들 얼굴이 자꾸 떠올랐다."; } }
    ] },

  { id: "ch1a1_wash", act: 1, minDay: 2, place: "park", card: "health",
    titleKo: "찬물 세수",
    descKo: "공원 화장실 세면대. 물이 손이 아릴 만큼 차다. 머리까지 감을지 고민된다.",
    choices: [
      { labelKo: "머리까지 감는다 (AP 2, 위생 +20, 체력 -8)", ap: 2, hyg: 20, stam: -8,
        fx: (s) => { if (rand() < 0.35) { s.stamina = Math.max(0, s.stamina - 8); return "머리가 마르기 전에 바람이 불었다. 밤새 머리가 띵했다. 체력 추가 -8"; } return "젖은 머리를 수건으로 꾹꾹 눌렀다. 거울 속 얼굴이 조금 사람 같아졌다."; } },
      { labelKo: "얼굴과 손만 씻는다 (AP 1, 위생 +8)", ap: 1, hyg: 8, msgKo: "목 뒤가 근질거렸지만 참았다." },
      { labelKo: "도서관 화장실까지 걸어간다 (AP 3)", ap: 3, hyg: 12, setFlags: ["c1_library_wash"],
        fx: (s) => { if (rand() < 0.3) { s.reputation = Math.max(0, s.reputation - 2); return "온수는 나왔다. 청소하시는 분이 \"여기 씻는 데 아니에요\" 했다. 평판 -2"; } return "온수가 나왔다. 청소하시는 분이 한 번 쳐다보고 지나갔다."; } }
    ] },

  { id: "ch1a1_meet_dongsu", act: 1, minDay: 2, place: "park", card: "people",
    titleKo: "붕어빵 반 쪽",
    descKo: "벤치 끝에 앉은 또래 남자가 붕어빵 봉지를 내민다. \"두 개 샀는데 하나 남아서요. 동수예요.\" 운동화 앞코가 벌어져 있다.",
    choices: [
      { labelKo: "받고 같이 앉는다 (AP 2)", ap: 2, men: 6, hyg: 5, setFlags: ["c1_met_dongsu"],
        msgKo: "동수는 이 동네 석 달째라고 했다. 급식소 요일, 화장실 온수 나오는 곳까지 줄줄 알려 줬다.", chron: "공원에서 동수를 만났다" },
      { labelKo: "고맙다고만 하고 자리를 뜬다 (판단 +1)", judg: 1, men: -3, setFlags: ["c1_met_dongsu", "c1_wary_dongsu"],
        msgKo: "괜히 뭘 바라는 사람일까 봐. 뒤돌아보니 동수가 붕어빵을 혼자 먹고 있었다." },
      { labelKo: "내 쪽 남은 빵이랑 바꿔 먹자고 한다 (체력 -3)", stam: -3, men: 8, setFlags: ["c1_met_dongsu", "c1_dongsu_close"],
        fx: (s) => { if (rand() < 0.35) { s.stamina = Math.max(0, s.stamina - 5); return "\"형 빵 퍽퍽하다.\" 둘 다 웃었다. 저녁 먹을 빵까지 다 나눠서 밤엔 배가 고팠다."; } return "\"형 빵 퍽퍽하다.\" 둘 다 웃었다. 이 동네 와서 처음 웃었다."; }, chron: "동수와 빵을 나눠 먹었다" }
    ] },

  // ───────── 신분증 재발급 ─────────
  { id: "ch1a1_id_lost", act: 1, minDay: 3, place: "community", card: "legal",
    titleKo: "신분증이 없다",
    descKo: "주민센터 창구. \"재발급은 수수료 오천 원이고요, 사진 한 장 필요해요.\" 지갑을 잃어버린 게 언제였는지도 가물가물하다.",
    choices: [
      { labelKo: "즉석 사진 찍고 바로 신청 (₩13,000)", reqCash: 13000, cash: -13000, ap: 1, setFlags: ["c1_id_applied"],
        fx: (s) => { if (rand() < 0.25) { s.cash = Math.max(0, s.cash - 4000); return "첫 장은 눈을 감았다. 한 번 더 찍느라 4천 원이 더 들었다. 일주일 뒤에 찾으러 오란다."; } return "사진 속 얼굴이 낯설었다. 일주일 뒤에 찾으러 오란다."; } },
      { labelKo: "사정을 얘기해 본다 (AP 2, 정신 -4)", ap: 2, men: -4,
        fx: (s) => { if (rand() < 0.55) { s.storyFlags.push("c1_id_applied"); return "직원이 잠깐 자리를 비우더니 복지 담당을 불러왔다. 수수료는 면제, 사진은 창구에서 찍어 줬다."; } s.storyFlags.push("c1_id_delayed"); return "\"규정이라서요.\" 뒤에서 누가 한숨을 쉬었다. 다음에 다시 와야 한다."; } },
      { labelKo: "나중에 한다", setFlags: ["c1_id_delayed"], men: -2,
        msgKo: "당장 배고픈 게 먼저였다. 신분증은 나중 문제 같았다." }
    ] },

  { id: "ch1a1_id_pickup", act: 1, minDay: 8, place: "community", card: "legal", reqFlags: ["c1_id_applied"],
    when: (s) => !s.storyFlags.includes("c1_id_done"),
    titleKo: "새 주민등록증",
    descKo: "창구 직원이 플라스틱 카드를 내민다. \"주소지가 예전 집으로 돼 있네요. 전입 신고는 거주지 생기면 하세요.\"",
    choices: [
      { labelKo: "받아서 바로 주소 상담까지 (AP 3)", ap: 3, setFlags: ["c1_id_done", "c1_address_talk"], judg: 2,
        fx: (s) => { if (rand() < 0.5) { s.storyFlags.push("c1_aid_info"); return "복지 담당이 긴급생계지원 서류를 챙겨 줬다. 쉼터 주소로도 된단다."; } return "상담 순번이 밀려 한 시간을 기다렸다. 그래도 뭘 해야 할지는 알았다."; } },
      { labelKo: "받기만 하고 나온다 (AP 1)", ap: 1, setFlags: ["c1_id_done"], men: 5,
        msgKo: "주머니에 넣었다가 다시 꺼내 봤다. 이름 석 자가 또렷했다.", chron: "신분증을 다시 받았다" }
    ] },

  { id: "ch1a1_id_late", act: 1, minDay: 15, place: "community", card: "legal", reqFlags: ["c1_id_late"],
    when: (s) => !s.storyFlags.includes("c1_id_done"),
    titleKo: "다시 주민센터",
    descKo: "인력사무소에서도, 은행에서도 신분증을 물었다. 결국 다시 창구 앞이다. 오늘은 줄이 길다.",
    choices: [
      { labelKo: "기다려서 신청한다 (AP 4, ₩5,000)", ap: 4, reqCash: 5000, cash: -5000, setFlags: ["c1_id_applied"],
        msgKo: "번호표 87번. 이름이 불릴 때 졸다가 깼다." },
      { labelKo: "동수에게 대신 줄 서 달라고 한다 (AP 1)", ap: 1, req: (s) => s.storyFlags.includes("c1_met_dongsu"),
        fx: (s) => { s.storyFlags.push("c1_owe_dongsu"); if (rand() < 0.7) { s.storyFlags.push("c1_id_applied"); return "동수가 번호표를 들고 손을 흔들었다. 본인이 와야 해서 결국 같이 들어갔지만, 기다린 시간은 반이었다."; } return "동수가 자리를 비운 사이 순번이 지나갔다. 내일 다시."; } }
    ] },

  // ───────── 동수 ─────────
  { id: "ch1a1_cold_wave", act: 1, minDay: 5, card: "crisis_cold",
    titleKo: "한파 특보",
    descKo: "휴대폰에 재난 문자. 오늘 밤 영하 14도. 지하도 바닥에서 냉기가 올라온다.",
    choices: [
      { labelKo: "쉼터 긴급 잠자리로 간다 (AP 2)", ap: 2, stam: 15,
        fx: (s) => { if (rand() < 0.3) { s.cash = Math.max(0, s.cash - 8000); return "따뜻하게 잤다. 아침에 보니 신발 안에 넣어 둔 돈이 없었다. -₩8,000"; } return "철제 침대, 얇은 담요 두 장. 그래도 바람이 없었다."; } },
      { labelKo: "동수랑 박스를 겹쳐 버틴다 (체력 -15)", stam: -15, men: 6, req: (s) => s.storyFlags.includes("c1_met_dongsu"), setFlags: ["c1_cold_with_dongsu"],
        msgKo: "등을 맞대고 앉아 밤새 말을 했다. 졸면 안 된다고, 서로 깨웠다.", chron: "한파 밤을 동수와 버텼다" },
      { labelKo: "밤새 걷는다 (체력 -25)", stam: -25, hyg: -5,
        fx: (s) => { if (rand() < 0.4) { s.storyFlags.push("c1_cough_start"); return "새벽 다섯 시, 첫차가 다닐 때쯤 기침이 시작됐다."; } return "동이 텄다. 다리가 내 다리가 아닌 것 같았다."; } }
    ] },

  { id: "ch1a1_dongsu_cold_after", act: 1, minDay: 8, card: "people", reqFlags: ["c1_cold_with_dongsu"],
    titleKo: "그 밤 이후",
    descKo: "동수가 쪽지를 내민다. \"성당 쉼터에 자리 하나 났대요. 근데 하나뿐이래.\"",
    choices: [
      { labelKo: "동수에게 가라고 한다 (정신 +6)", men: 6, stam: -5, setFlags: ["c1_gave_bed_dongsu"],
        fx: (s) => { if (rand() < 0.5) { s.stamina = Math.min(s.maxStamina || 100, s.stamina + 5); return "동수가 한참 망설이다 갔다. 다음 날 아침, 쉼터에서 받은 빵을 반 갈라 왔다."; } s.stamina = Math.max(0, s.stamina - 5); return "동수가 한참 망설이다 갔다. 혼자 남은 밤, 기침이 멎지 않았다. 체력 -5"; }, chron: "쉼터 자리를 동수에게 양보했다" },
      { labelKo: "내가 간다 (체력 +15)", stam: 15, setFlags: ["c1_took_bed_dongsu"],
        fx: (s) => { if (rand() < 0.5) { s.mental = Math.max(0, s.mental - 6); return "따뜻했다. 근데 이불 속에서 동수 얼굴이 계속 생각났다. 정신 -6"; } return "\"잘했어요, 형 기침 심했잖아.\" 동수가 웃었다. 진짜 괜찮은 건지는 모르겠다."; } },
      { labelKo: "가위바위보로 정하자 (AP 1)", ap: 1,
        fx: (s) => { if (rand() < 0.5) { s.stamina = Math.min(s.maxStamina || 100, s.stamina + 15); return "이겼다. 동수가 \"삼세판!\" 하다가 웃고 보내 줬다. 체력 +15"; } s.mental = Math.min(100, s.mental + 3); return "졌다. 동수가 미안해하며 장갑 한 짝을 빌려줬다."; } }
    ] },

  { id: "ch1a1_dongsu_boots", act: 1, minDay: 10, card: "health", reqFlags: ["c1_met_dongsu"],
    titleKo: "동수의 발",
    descKo: "동수가 양말을 벗자 발가락 끝이 거무스름하다. \"괜찮아요, 원래 이래요.\" 운동화 바닥이 반쯤 떨어져 있다.",
    choices: [
      { labelKo: "털 장화를 사 준다 (₩30,000)", reqCash: 30000, cash: -30000, men: 8, setFlags: ["c1_dongsu_frostbite", "c1_dongsu_boots_done"],
        msgKo: "동수가 장화를 신고 제자리에서 두 번 뛰었다. 그날 내 저녁은 급식소 한 끼뿐이었다.", chron: "동수에게 장화를 사 줬다" },
      { labelKo: "같이 돈을 모아 보자고 한다", setFlags: ["c1_dongsu_frostbite"], men: 2,
        msgKo: "\"형 돈 없잖아요.\" \"그러니까 같이.\" 동수가 고개를 끄덕였다." },
      { labelKo: "보건소 가 보라고만 한다 (판단 +1)", judg: 1, setFlags: ["c1_dongsu_frostbite", "c1_dongsu_cold"],
        msgKo: "동수가 \"네네\" 했다. 갈 것 같지는 않았다." }
    ] },

  { id: "ch1a1_dongsu_boots_buy", act: 1, minDay: 12, place: "market", card: "people", reqFlags: ["c1_dongsu_frostbite"],
    when: (s) => !s.storyFlags.includes("c1_dongsu_boots_done"),
    titleKo: "시장 신발가게",
    descKo: "새 털 장화 3만 원. 가게 구석 중고 바구니엔 만 이천 원짜리도 있다. 주인이 \"중고는 교환 안 돼요\" 한다.",
    choices: [
      { labelKo: "새것으로 산다 (₩30,000)", reqCash: 30000, cash: -30000, setFlags: ["c1_dongsu_boots_done"], men: 6,
        msgKo: "상자째 건넸다. 동수가 상자를 버리지 않고 접어서 챙겼다." },
      { labelKo: "중고로 산다 (₩12,000)", reqCash: 12000, cash: -12000,
        fx: (s) => { s.storyFlags.push("c1_dongsu_boots_done"); if (rand() < 0.45) { s.storyFlags.push("c1_boots_leak"); return "사흘 만에 뒤꿈치로 물이 샜다. 동수는 비닐봉지를 덧신고 다녔다."; } return "조금 컸지만 양말 두 겹이면 됐다. 동수가 \"이거 명품이다\" 했다."; } },
      { labelKo: "주인에게 짐 나르기로 값을 깎는다 (AP 4, 체력 -15)", ap: 4, stam: -15,
        fx: (s) => { if (rand() < 0.6) { s.storyFlags.push("c1_dongsu_boots_done"); return "창고 박스를 다 옮기자 주인이 중고 하나를 그냥 줬다. \"친구 신발이면 좋은 거 가져가.\""; } return "일은 시켰는데 장화 얘기는 끝내 안 나왔다. 허리만 아팠다."; } }
    ] },

  { id: "ch1a1_dongsu_boots_fail", act: 1, minDay: 21, place: "hospital", card: "health", reqFlags: ["c1_dongsu_boots_fail"],
    titleKo: "진료소 복도",
    descKo: "동수가 절뚝거리다 결국 무료 진료소에 왔다. 의사가 \"조금만 늦었으면\" 하고 말을 줄인다. 약값이 만 원 나온다.",
    choices: [
      { labelKo: "약값을 내 준다 (₩10,000)", reqCash: 10000, cash: -10000, men: 3, setFlags: ["c1_dongsu_trust"],
        msgKo: "동수가 \"갚을게요\"를 세 번 했다. 나도 \"알았어\"를 세 번 했다." },
      { labelKo: "옆에만 있어 준다 (AP 3)", ap: 3, men: -4,
        fx: (s) => { if (rand() < 0.5) { s.storyFlags.push("c1_dongsu_trust"); return "돈은 없었다. 대기 의자에서 동수가 내 어깨에 기대 잠들었다. 깨서는 \"형 있어서 안 무서웠다\" 했다."; } return "돈은 없었다. 약은 결국 동수가 외상으로 받았다. 둘 다 말이 없었다."; } },
      { labelKo: "일하러 간다 (정신 -8)", men: -8, setFlags: ["c1_dongsu_cold"],
        fx: (s) => { s.cash += 15000; return "반나절 전단을 돌렸다. +₩15,000. 저녁에 동수는 아무것도 묻지 않았다."; } }
    ] },

  { id: "ch1a1_dongsu_borrow", act: 1, minDay: 15, card: "money", reqFlags: ["c1_met_dongsu"],
    when: (s) => s.cash >= 20000,
    titleKo: "이만 원만",
    descKo: "\"형, 이만 원만요. 동생 교통카드 충전해 줘야 해서. 주말에 꼭.\" 동수 눈이 바닥을 본다.",
    choices: [
      { labelKo: "빌려준다 (₩20,000)", reqCash: 20000, cash: -20000, setFlags: ["c1_lent_dongsu"],
        msgKo: "동수가 바로 어디론가 전화를 걸었다. 목소리가 갑자기 밝아졌다." },
      { labelKo: "만 원만 준다, 갚지 말라고 (₩10,000)", reqCash: 10000, cash: -10000, men: 2, setFlags: ["c1_gave_dongsu"],
        msgKo: "\"빌리는 거예요.\" \"아니, 주는 거야.\" 동수가 입을 다물었다." },
      { labelKo: "나도 빠듯하다고 한다 (정신 -4)", men: -4, setFlags: ["c1_refused_dongsu"],
        msgKo: "\"그쵸, 미안해요.\" 그날 동수는 일찍 자리를 떴다." }
    ] },

  { id: "ch1a1_dongsu_repay", act: 1, minDay: 21, card: "people", reqFlags: ["c1_lent_dongsu"],
    titleKo: "주말이 지났다",
    descKo: "동수가 뭔가 말하려다 만다. 이만 원 얘기는 아직 없다.",
    choices: [
      { labelKo: "먼저 묻는다 (정신 -3)", men: -3,
        fx: (s) => { if (rand() < 0.55) { s.cash += 25000; s.storyFlags.push("c1_dongsu_trust"); return "\"아 맞다!\" 동수가 꼬깃한 돈을 꺼냈다. 이만 오천 원. \"이자예요.\" +₩25,000"; } s.storyFlags.push("c1_dongsu_owes"); return "\"다음 주요, 진짜.\" 동수 얼굴이 빨개졌다. 둘 사이 공기가 좀 어색해졌다."; } },
      { labelKo: "모른 척 기다린다",
        fx: (s) => { if (rand() < 0.4) { s.cash += 20000; return "며칠 뒤, 가방 안에 봉투가 들어 있었다. '형 고마워요.' +₩20,000"; } s.mental = Math.max(0, s.mental - 4); s.storyFlags.push("c1_dongsu_owes"); return "말을 꺼낼 타이밍을 계속 놓쳤다. 정신 -4"; } }
    ] },

  // ───────── 고물상 김 사장 ─────────
  { id: "ch1a1_scrap_first", act: 1, minDay: 3, place: "scrapyard", card: "work",
    titleKo: "고물상 저울",
    descKo: "\"박스는 킬로에 백 원, 고철은 삼백.\" 김 사장이 장갑 낀 손으로 저울을 툭 친다. \"물 먹인 건 안 받아.\"",
    choices: [
      { labelKo: "하루 종일 줍는다 (AP 6, 체력 -18)", ap: 6, stam: -18, hyg: -6, setFlags: ["c1_kim_met"],
        fx: (s) => { const g = 6000 + Math.floor(rand() * 9) * 1000; s.cash += g; return `손수레도 없이 품에 안고 날랐다. ${fmtKRW(g)}. 김 사장이 이름을 물었다.`; } },
      { labelKo: "반나절만 줍는다 (AP 3, 체력 -8)", ap: 3, stam: -8, setFlags: ["c1_kim_met"],
        fx: (s) => { const g = 3000 + Math.floor(rand() * 4) * 1000; s.cash += g; return `${fmtKRW(g)}. 김 사장은 눈도 안 들었다.`; } },
      { labelKo: "시세만 묻고 나온다 (판단 +1)", judg: 1,
        msgKo: "옆에서 리어카 끄는 할머니들이 경쟁자라는 걸 알았다." }
    ] },

  { id: "ch1a1_grandma_box", act: 1, minDay: 7, place: "scrapyard", card: "people", reqFlags: ["c1_kim_met"],
    titleKo: "섞인 박스",
    descKo: "저울에 올린 내 박스 더미에 옆 할머니 박스 한 묶음이 섞였다. 김 사장은 못 본 눈치다. 할머니는 귀가 어둡다.",
    choices: [
      { labelKo: "할머니 몫이라고 말한다 (₩2,000 손해)", integ: 1, trust: { npc_scrap_boss: 6 }, setFlags: ["c1_kim_honest"],
        msgKo: "김 사장이 처음으로 나를 똑바로 봤다. \"너 내일도 와.\"" },
      { labelKo: "그냥 받는다 (+₩2,000)", cash: 2000, integ: -1, setFlags: ["c1_took_grandma_box"],
        msgKo: "할머니는 셈이 안 맞는다며 고개를 갸웃했다. 리어카를 끌고 천천히 나갔다." },
      { labelKo: "돈은 받고 할머니 리어카를 밀어 준다 (AP 2, 체력 -6)", ap: 2, stam: -6, cash: 2000,
        fx: (s) => { if (rand() < 0.5) { s.storyFlags.push("c1_grandma_friend"); return "언덕을 같이 올랐다. 할머니가 귤 두 개를 줬다. 마음이 좀 덜 불편했다."; } return "할머니가 \"됐어, 혼자 해\" 하고 손을 저었다. 괜히 민망했다."; } }
    ] },

  { id: "ch1a1_grandma_after", act: 1, minDay: 13, place: "scrapyard", card: "community", reqFlags: ["c1_took_grandma_box"],
    titleKo: "할머니의 장부",
    descKo: "김 사장 책상에 공책이 펼쳐져 있다. 할머니가 매일 무게를 적어 둔 거란다. \"며칠 전에 이 킬로가 비더라.\" 김 사장이 나를 본다.",
    choices: [
      { labelKo: "털어놓고 돌려준다 (₩2,000)", reqCash: 2000, cash: -2000, integ: 2, rep: -3, trust: { npc_scrap_boss: 4 },
        msgKo: "김 사장이 한숨을 쉬었다. \"말했으니 됐다.\" 할머니한테는 사장이 대신 건넸다." },
      { labelKo: "모르는 일이라고 한다", integ: -2,
        fx: (s) => { if (rand() < 0.5) { s.trust.npc_scrap_boss = Math.max(0, (s.trust.npc_scrap_boss || 0) - 10); s.storyFlags.push("c1_kim_doubt"); return "\"그래?\" 김 사장이 공책을 덮었다. 그날부터 내 짐은 두 번 달았다."; } return "김 사장이 고개를 끄덕였다. 넘어간 건지, 기억해 둔 건지 모르겠다."; } }
    ] },

  { id: "ch1a1_kim_cart", act: 1, minDay: 11, place: "scrapyard", card: "work", reqFlags: ["c1_kim_met"],
    when: (s) => !s.storyFlags.includes("c1_kim_cart") && !s.storyFlags.includes("c1_kim_doubt"),
    titleKo: "리어카 한 대",
    descKo: "\"리어카 하나 남는데. 보름 안에 고철로 300킬로 가져오면 너 고정으로 쳐 준다. 못 하면 도로 가져가고.\"",
    choices: [
      { labelKo: "해 보겠다고 한다", setFlags: ["c1_kim_cart"], trust: { npc_scrap_boss: 4 },
        msgKo: "바퀴 하나가 삐걱거렸다. 김 사장이 기름칠은 알아서 하란다.", chron: "김 사장에게 리어카를 빌렸다" },
      { labelKo: "보증으로 신분증을 맡기라면 거절한다", req: (s) => s.storyFlags.includes("c1_id_done"), judg: 2,
        fx: (s) => { if (rand() < 0.5) { s.storyFlags.push("c1_kim_cart"); return "\"그럼 그냥 가져가. 도망가면 찾으러 간다.\" 사장이 웃지도 않고 말했다."; } s.storyFlags.push("c1_kim_cart_refused"); return "\"그럼 말고.\" 리어카는 다른 사람에게 갔다."; } },
      { labelKo: "아직은 박스만 하겠다 (정신 +2)", men: 2, setFlags: ["c1_kim_cart_refused"],
        msgKo: "몸이 버틸 자신이 없었다. 김 사장은 어깨만 으쓱했다." }
    ] },

  { id: "ch1a1_kim_haul", act: 1, minDay: 14, place: "scrapyard", card: "work", reqFlags: ["c1_kim_cart"],
    when: (s) => !s.storyFlags.includes("c1_kim_300_done"),
    titleKo: "이사 간 집 앞",
    descKo: "빌라 앞에 철제 선반이랑 낡은 난로가 쌓여 있다. 이거면 단숨에 100킬로는 넘는다. 근데 버린 건지, 내놓은 건지 모르겠다.",
    choices: [
      { labelKo: "경비실에 물어보고 싣는다 (AP 4, 체력 -15)", ap: 4, stam: -15,
        fx: (s) => { if (rand() < 0.65) { s.storyFlags.push("c1_kim_300_done"); s.cash += 30000; return "\"가져가요, 딱지 붙일 돈 아꼈네.\" 세 번 왕복했다. 300킬로 넘었다. +₩30,000"; } return "주인한테 물어본다며 한 시간을 기다렸다. 결국 내일 다른 업자가 온단다."; } },
      { labelKo: "그냥 싣는다 (AP 3, 체력 -15)", ap: 3, stam: -15, integ: -1,
        fx: (s) => { if (rand() < 0.4) { s.reputation = Math.max(0, s.reputation - 5); s.storyFlags.push("c1_scrap_caught"); return "\"그거 우리 거예요!\" 주인이 뛰어나왔다. 다 내려놓았다. 평판 -5"; } s.storyFlags.push("c1_kim_300_done"); s.cash += 30000; return "아무도 나오지 않았다. 300킬로 넘었다. +₩30,000. 계단 창문에서 누가 보는 것 같았다."; } },
      { labelKo: "새벽에 골목을 돈다 (AP 6, 체력 -25)", ap: 6, stam: -25, hyg: -8,
        fx: (s) => { const g = 10000 + Math.floor(rand() * 10) * 1000; s.cash += g; if (rand() < 0.35) { s.storyFlags.push("c1_kim_300_done"); return `공사장 앞 쇠파이프 무더기를 만났다. 300킬로 채웠다. ${fmtKRW(g)}`; } return `${fmtKRW(g)}. 아직 300킬로는 멀었다.`; } }
    ] },

  { id: "ch1a1_kim_fail", act: 1, minDay: 27, place: "scrapyard", card: "work", reqFlags: ["c1_kim_300_fail"],
    titleKo: "리어카 반납",
    descKo: "김 사장이 리어카 손잡이를 잡는다. \"못 채웠으면 못 채운 거지.\" 그러다 한마디 덧붙인다. \"가게 볼 사람이 하루 필요한데.\"",
    choices: [
      { labelKo: "하루 가게를 본다 (AP 6)", ap: 6, trust: { npc_scrap_boss: 8 },
        fx: (s) => { const g = rand() < 0.5 ? 40000 : 25000; s.cash += g; return `저울 보는 법을 배웠다. 사장이 ${fmtKRW(g)}을 줬다. "다음엔 채워 와."`; } },
      { labelKo: "다른 고물상을 알아본다 (AP 2, 판단 +2)", ap: 2, judg: 2,
        fx: (s) => { if (rand() < 0.5) { s.storyFlags.push("c1_other_scrapyard"); return "두 정거장 떨어진 데는 킬로에 이십 원 더 쳐 줬다. 대신 멀다."; } return "다른 데는 아예 개인 물건을 안 받았다."; } }
    ] },

  // ───────── 쉼터 ─────────
  { id: "ch1a1_shelter_intake", act: 1, minDay: 4, place: "community", card: "housing",
    titleKo: "쉼터 입소 상담",
    descKo: "상담사가 규칙표를 내민다. 밤 9시 통금, 소지품 검사, 외박 두 번이면 퇴소. \"대신 밥 두 끼에 샤워실 있어요.\"",
    choices: [
      { labelKo: "입소한다 (AP 2)", ap: 2, stam: 10, hyg: 15, setFlags: ["c1_shelter"],
        fx: (s) => { if (rand() < 0.35) { s.mental = Math.max(0, s.mental - 5); return "9시 통금에 맞추느라 저녁 일 하나를 놓쳤다. 2층 침대 아래 칸에서 천장만 봤다. 정신 -5"; } return "2층 침대 아래 칸. 윗칸 아저씨가 밤새 뒤척였다."; }, chron: "쉼터에 들어갔다" },
      { labelKo: "규칙이 부담돼 거절한다 (정신 +3)", men: 3, setFlags: ["c1_shelter_refused"],
        msgKo: "자유는 남았다. 오늘 밤 잘 곳은 안 남았다." },
      { labelKo: "대기 명단에만 올린다 (AP 1)", ap: 1, setFlags: ["c1_shelter_wait"],
        fx: (s) => { if (rand() < 0.5) { s.storyFlags.push("c1_shelter"); return "그날 저녁에 전화가 왔다. 자리가 났단다."; } return "대기 열두 번째. 언제 될지는 모른단다."; } }
    ] },

  // ───────── 고시원 총무 박씨 ─────────
  { id: "ch1a1_park_flyer", act: 1, minDay: 6, card: "housing",
    titleKo: "전봇대 전단",
    descKo: "'고시원 즉시 입실 · 창문방 있음 · 총무 상주'. 아래 전화번호 쪽지가 두 장 남았다.",
    choices: [
      { labelKo: "바로 보러 간다 (AP 2, 위생 -3)", ap: 2, hyg: -3, setFlags: ["c1_park_met"],
        fx: (s) => { if (s.hygiene < 30) { s.trust.npc_goshiwon_mgr = Math.max(0, (s.trust.npc_goshiwon_mgr || 0) - 5); return "총무 박씨가 나를 위아래로 봤다. \"보증금 십오만, 주에 팔만 오천. 신분증 있지?\" 문을 반만 열고 말했다."; } return "총무 박씨가 슬리퍼를 끌고 나왔다. 방은 좁았지만 창문이 있었다. \"보증금 십오만, 주에 팔만 오천.\""; } },
      { labelKo: "쪽지만 떼어 둔다", setFlags: ["c1_park_note"], men: 2,
        msgKo: "주머니에 넣었다. 돈이 생기면 그때 가 보기로." }
    ] },

  { id: "ch1a1_park_note_call", act: 1, minDay: 12, card: "housing", reqFlags: ["c1_park_note"],
    when: (s) => !s.storyFlags.includes("c1_park_met"),
    titleKo: "쪽지 속 번호",
    descKo: "주머니에서 구겨진 쪽지가 나왔다. 전화를 걸까 하다가 손가락이 멈춘다.",
    choices: [
      { labelKo: "전화한다 (AP 1)", ap: 1, setFlags: ["c1_park_met"],
        fx: (s) => { if (rand() < 0.6) return "\"창문방은 나갔고, 안쪽 방은 있어. 와서 봐.\" 목소리가 퉁명했지만 끊지는 않았다."; s.mental = Math.max(0, s.mental - 3); return "\"지금 꽉 찼어요. 다음 주에 다시.\" 그래도 이름은 적어 둔단다."; } },
      { labelKo: "돈부터 모으고 하자 (판단 +1)", judg: 1, men: -2,
        msgKo: "쪽지를 다시 접었다. 모서리가 닳아 숫자 하나가 흐려졌다." }
    ] },

  { id: "ch1a1_park_offer", act: 1, minDay: 9, card: "people", reqFlags: ["c1_park_met"],
    when: (s) => !s.storyFlags.includes("c1_park_chores") && !s.storyFlags.includes("c1_park_no_chores"),
    titleKo: "박씨의 조건",
    descKo: "박씨가 담요를 개다 말고 말한다. \"지하 보일러실 좀 치워 줄 사람 찾는데. 해 주면 신뢰는 쌓이지. 돈은 못 줘.\"",
    choices: [
      { labelKo: "하겠다고 한다", setFlags: ["c1_park_chores"], trust: { npc_goshiwon_mgr: 3 },
        msgKo: "\"열쇠는 나한테 받아 가. 습기 차니까 마스크 쓰고.\"" },
      { labelKo: "돈 받는 일부터 하겠다고 한다 (정신 -2)", men: -2, setFlags: ["c1_park_no_chores"],
        msgKo: "\"그래, 그게 맞지.\" 박씨가 그렇게 말했지만 얼굴은 아니었다." }
    ] },

  { id: "ch1a1_park_boiler", act: 1, minDay: 12, card: "housing", reqFlags: ["c1_park_chores"],
    when: (s) => !s.storyFlags.includes("c1_park_boiler_done"),
    titleKo: "지하 보일러실",
    descKo: "문을 열자 곰팡이 냄새. 젖은 박스, 녹슨 의자, 누가 두고 간 여행 가방. 버릴지 말지 애매한 것들이 많다.",
    choices: [
      { labelKo: "하나하나 정리한다 (AP 5, 체력 -18, 위생 -10)", ap: 5, stam: -18, hyg: -10, setFlags: ["c1_park_boiler_done"], trust: { npc_goshiwon_mgr: 6 },
        fx: (s) => { if (rand() < 0.3) { s.stamina = Math.max(0, s.stamina - 6); return "여행 가방은 박씨에게 가져갔다. 박씨가 가방을 오래 쓰다듬었다. 곰팡이 먼지에 이틀 내내 목이 칼칼했다. 체력 -6"; } return "여행 가방은 버리지 않고 박씨에게 가져갔다. 박씨가 가방을 오래 쓰다듬었다."; }, chron: "고시원 보일러실을 치웠다" },
      { labelKo: "대충 쓸고 끝낸다 (AP 2, 체력 -6)", ap: 2, stam: -6,
        fx: (s) => { if (rand() < 0.5) { s.storyFlags.push("c1_park_boiler_done"); return "박씨가 손전등으로 한 번 비춰 보고 \"됐어\" 했다."; } s.trust.npc_goshiwon_mgr = Math.max(0, (s.trust.npc_goshiwon_mgr || 0) - 4); return "\"이게 치운 거야?\" 박씨가 구석의 젖은 박스를 발로 찼다. 다시 해야 한다."; } },
      { labelKo: "고철은 따로 빼서 고물상에 판다 (AP 5, 체력 -18)", ap: 5, stam: -18, hyg: -10, req: (s) => s.storyFlags.includes("c1_kim_met"),
        fx: (s) => { s.storyFlags.push("c1_park_boiler_done"); s.cash += 12000; if (rand() < 0.4) { s.trust.npc_goshiwon_mgr = Math.max(0, (s.trust.npc_goshiwon_mgr || 0) - 6); return "+₩12,000. 박씨가 나중에 알았다. \"그 의자 내가 고쳐 쓰려던 건데.\""; } return "+₩12,000. 박씨가 \"알뜰하네\" 하고 웃었다."; } }
    ] },

  { id: "ch1a1_park_boiler_fail", act: 1, minDay: 23, card: "people", reqFlags: ["c1_park_boiler_fail"],
    titleKo: "다른 사람이 치웠다",
    descKo: "보일러실 문이 열려 있다. 다른 방 학생이 치웠단다. 박씨가 나를 보더니 \"바빴나 보지\" 한다.",
    choices: [
      { labelKo: "사과하고 복도 청소를 자청한다 (AP 3, 체력 -8)", ap: 3, stam: -8, trust: { npc_goshiwon_mgr: 4 },
        msgKo: "박씨가 대걸레를 건넸다. 말은 없었는데 걸레가 새것이었다." },
      { labelKo: "사정을 설명한다 (정신 -3)", men: -3,
        fx: (s) => { if (rand() < 0.5) return "박씨가 \"알아, 다들 사정 있지\" 했다. 그런데 열쇠는 그 학생한테 맡겼다."; s.storyFlags.push("c1_park_distant"); return "박씨가 TV 소리를 키웠다. 대화는 거기까지였다."; } }
    ] },

  { id: "ch1a1_park_room", act: 1, minDay: 15, card: "housing", reqFlags: ["c1_park_met"],
    when: (s) => s.housingId === "street_box",
    titleKo: "방 하나 났어",
    descKo: (s) => s.storyFlags.includes("c1_park_boiler_done")
      ? "박씨가 먼저 연락했다. \"방 하나 났어. 너 생각나서.\" 보증금 십오만, 주에 팔만 오천."
      : "박씨가 전화를 받는다. \"방? 하나 있긴 한데, 내일 보러 오는 사람 있어.\" 보증금 십오만, 주에 팔만 오천.",
    choices: [
      { labelKo: "이번 주 안에 들어가겠다고 약속한다", setFlags: ["c1_park_room_hold"], trust: { npc_goshiwon_mgr: 5 },
        fx: (s) => { if (s.cash >= 235000) return "\"그래, 비워 둘게.\" 집 메뉴에서 고시원으로 옮길 수 있다."; s.storyFlags.push("c1_park_promise_short"); return "\"그래, 비워 둘게.\" 약속은 했다. 돈은 아직 모자란다."; } },
      { labelKo: "보증금을 깎아 달라고 한다 (정신 -3)", men: -3,
        fx: (s) => { const p = s.storyFlags.includes("c1_park_boiler_done") ? 0.7 : 0.3; if (rand() < p) { s.cash += 50000; return "박씨가 한참 계산기를 두드렸다. \"오만 원은 내가 메꿀게. 건물주한텐 말하지 마.\" +₩50,000 (보증금 보탬)"; } s.trust.npc_goshiwon_mgr = Math.max(0, (s.trust.npc_goshiwon_mgr || 0) - 4); return "\"나도 월급쟁이야.\" 박씨가 전화를 끊었다."; } },
      { labelKo: "아직은 거리에서 더 모은다 (판단 +2)", judg: 2, men: -5,
        msgKo: "한 달 치를 모아서 들어가는 게 안전했다. 오늘 밤도 박스를 폈다." }
    ] },

  { id: "ch1a1_park_rule", act: 1, minDay: 18, place: "home", card: "housing",
    when: (s) => s.housingId === "goshiwon",
    titleKo: "벽이 얇다",
    descKo: "옆방에서 벽을 두 번 친다. 밤 11시, 내 라면 냄새랑 비닐 소리 때문이란다. 아침에 박씨가 문 앞에 메모를 붙였다.",
    choices: [
      { labelKo: "옆방에 사과 쪽지와 귤을 둔다 (₩3,000)", reqCash: 3000, cash: -3000, men: 2,
        fx: (s) => { if (rand() < 0.6) { s.storyFlags.push("c1_neighbor_ok"); return "다음 날 내 문고리에 핫팩 두 개가 걸려 있었다."; } return "귤은 사라졌다. 벽 치는 소리는 그대로였다."; } },
      { labelKo: "박씨에게 억울하다고 한다 (정신 -3)", men: -3,
        fx: (s) => { if (rand() < 0.5) { s.trust.npc_goshiwon_mgr = Math.min(100, (s.trust.npc_goshiwon_mgr || 0) + 3); return "\"저 방 원래 예민해.\" 박씨가 귀마개를 하나 줬다."; } s.trust.npc_goshiwon_mgr = Math.max(0, (s.trust.npc_goshiwon_mgr || 0) - 3); return "\"여기 사는 사람 다 억울해.\" 박씨가 메모를 하나 더 붙였다."; } },
      { labelKo: "밤엔 도서관에서 버틴다 (AP 2, 체력 -6)", ap: 2, stam: -6, judg: 1,
        msgKo: "문 닫을 때까지 신문을 읽었다. 방에는 잠만 자러 들어갔다." }
    ] },

  // ───────── 첫 일당 ─────────
  { id: "ch1a1_first_wage", act: 1, minDay: 7, place: "jobcenter", card: "work",
    titleKo: "새벽 다섯 시 인력사무소",
    descKo: "형광등 아래 스무 명쯤 앉아 있다. 반장이 이름을 부르기 시작한다. 일당 12만 원, 소개비 10%. \"신분증 없는 사람은 뒤로.\"",
    choices: [
      { labelKo: "끝까지 기다린다 (AP 6)", ap: 6,
        fx: (s) => { const p = s.storyFlags.includes("c1_id_done") ? 0.6 : 0.25; if (rand() < p) { s.cash += 108000; s.stamina = Math.max(0, s.stamina - 30); s.storyFlags.push("c1_first_wage"); return "철거 현장 잔해 나르기. 손바닥이 다 까졌다. 봉투에 108,000원. 체력 -30"; } s.mental = Math.max(0, s.mental - 6); return "8시까지 이름이 안 불렸다. \"내일 일찍 와.\" 정신 -6"; } },
      { labelKo: "반장에게 커피를 건네며 인사한다 (₩1,500)", reqCash: 1500, cash: -1500, ap: 1, setFlags: ["c1_jobcenter_known"],
        fx: (s) => { if (rand() < 0.35) { s.cash += 50000; s.stamina = Math.max(0, s.stamina - 12); s.storyFlags.push("c1_first_wage"); return "반장이 컵을 받더니 오후 반나절 일을 붙여 줬다. 자재 나르기. +₩50,000, 체력 -12"; } return "반장이 컵을 받고 이름을 물었다. 오늘은 아니지만, 기억은 하겠단다."; } },
      { labelKo: "동수를 따라 이삿짐 일을 간다 (AP 6, 체력 -25)", ap: 6, stam: -25, req: (s) => s.storyFlags.includes("c1_met_dongsu"),
        fx: (s) => { if (rand() < 0.7) { s.cash += 70000; s.storyFlags.push("c1_first_wage"); return "현금으로 7만 원. 소개비는 없었지만 사장이 점심도 안 줬다. 동수가 김밥을 반 줄 나눠 줬다."; } s.cash += 30000; return "오후에 사장이 \"반나절만\" 하고 3만 원을 줬다. 동수가 대신 따졌다가 둘 다 쫓겨났다."; } }
    ] },

  { id: "ch1a1_market_carry", act: 1, minDay: 9, place: "market", card: "work",
    titleKo: "새벽 시장 하역",
    descKo: "채소 트럭이 들어왔다. 상회 사장이 \"두 시간 오만 원\" 외친다. 젊은 사람이 나밖에 없다.",
    choices: [
      { labelKo: "한다 (AP 4, 체력 -22)", ap: 4, stam: -22,
        fx: (s) => { s.storyFlags.push("c1_first_wage"); if (rand() < 0.3) { s.cash += 35000; s.storyFlags.push("c1_back_strain"); return "배추 상자를 들다 허리가 삐끗했다. 사장이 반만 하고 가라며 35,000원."; } s.cash += 50000; s.storyFlags.push("c1_market_regular"); return "\"내일도 와.\" 오만 원이 손에 있었다. 이 동네 와서 처음 번 돈다운 돈."; } },
      { labelKo: "대신 남은 채소를 받는다 (AP 3, 체력 -15)", ap: 3, stam: -15, men: 4,
        fx: (s) => { s.stamina = Math.min(s.maxStamina || 100, s.stamina + 15); if (rand() < 0.3) { s.storyFlags.push("c1_market_regular"); return "무, 시든 배춧잎, 귤 한 봉지. 사장이 \"돈 말고 채소 받는 놈은 처음 보네, 내일도 와\" 했다."; } return "무, 시든 배춧잎, 귤 한 봉지. 급식소에 절반 갖다 줬다."; } }
    ] },

  { id: "ch1a1_wage_fail", act: 1, minDay: 22, card: "work", reqFlags: ["c1_no_wage_yet"],
    titleKo: "전단 뭉치",
    descKo: "아직 제대로 일당을 받아 본 적이 없다. 동네 전봇대에 '전단 배포 · 당일 지급 · 4시간 3만 원'.",
    choices: [
      { labelKo: "한다 (AP 5, 체력 -12)", ap: 5, stam: -12,
        fx: (s) => { if (rand() < 0.75) { s.cash += 30000; s.storyFlags.push("c1_first_wage"); return "아파트 계단을 위아래로. 봉투에 3만 원. 적어도 거짓말은 아니었다."; } s.storyFlags.push("c1_wage_unpaid"); return "끝나고 전화하니 \"내일 입금\"이란다. 다음 날 번호가 꺼져 있었다."; } },
      { labelKo: "선입금 교육비 만 원 있다길래 거른다 (판단 +2)", judg: 2, men: -3,
        msgKo: "일하기 전에 돈부터 받는 데는 이상했다. 동수도 그렇다고 했다." }
    ] },

  // ───────── 통장·사기·엄마 ─────────
  { id: "ch1a1_bankbook", act: 1, minDay: 10, place: "bank", card: "bank",
    titleKo: "통장 하나",
    descKo: "은행 창구 직원이 말한다. \"한도 제한 계좌로 시작하셔야 해요. 하루 30만 원까지만 빠져요.\"",
    choices: [
      { labelKo: "개설한다 (AP 2)", ap: 2, req: (s) => s.storyFlags.includes("c1_id_done"),
        fx: (s) => { if (rand() < 0.3) { s.mental = Math.max(0, s.mental - 4); return "\"주소지 확인 서류가 더 있어야 해요.\" 번호표 한 시간 기다린 끝에 들은 말이다. 다음에 다시."; } s.credit = (s.credit || 0) + 10; s.storyFlags.push("c1_bankbook"); addChronicle("내 이름으로 통장을 만들었다"); return "통장 첫 줄에 0원. 이상하게 마음이 놓였다. 신용 +10"; } },
      { labelKo: "동수 통장으로 받기로 한다 (정신 +1, 신용 -5)", men: 1, cred: -5, req: (s) => s.storyFlags.includes("c1_met_dongsu"), setFlags: ["c1_dongsu_account"],
        msgKo: "\"형 돈 들어오면 바로 뽑아 줄게요.\" 편했다. 그런데 창구 직원이 한마디 했다. \"남의 통장으로 받으면 그 돈은 법으로는 그 사람 돈이에요. 그 통장에 무슨 일 생기면 같이 묶여요.\" 내 이름으로 남는 기록도 없다. 신용 -5" },
      { labelKo: "현금만 쓰기로 한다 (판단 +1)", judg: 1, cred: -5,
        msgKo: "신발 깔창 밑이 내 은행이었다." }
    ] },

  { id: "ch1a1_dongsu_account_trouble", act: 1, minDay: 20, card: "money", reqFlags: ["c1_dongsu_account"],
    titleKo: "통장이 묶였다",
    descKo: "동수가 얼굴이 하얘져서 왔다. \"형, 내 통장 정지됐대요. 예전 가게 빚 때문에.\" 거기 내 일당 6만 원이 들어 있다.",
    choices: [
      { labelKo: "괜찮다고 하고 기다린다 (정신 -6)", men: -6,
        fx: (s) => { if (rand() < 0.5) { s.cash += 60000; return "열흘 뒤 동수가 6만 원을 현금으로 가져왔다. 어디서 났는지는 묻지 않았다. +₩60,000"; } s.storyFlags.push("c1_dongsu_owes"); return "동수는 매일 미안하다고 했다. 돈은 아직이다."; } },
      { labelKo: "같이 은행에 가서 알아본다 (AP 3)", ap: 3, judg: 2,
        fx: (s) => { if (rand() < 0.4) { s.cash += 60000; return "창구 직원이 압류 안 되는 금액이 있다고 했다. 서류를 떼고 6만 원을 찾았다."; } return "\"본인 채무라서요.\" 동수 어깨가 더 내려갔다."; } },
      { labelKo: "화를 낸다 (정신 +2)", men: 2, setFlags: ["c1_dongsu_cold"],
        msgKo: "말이 먼저 나갔다. 동수는 대꾸하지 않았다. 다음 날 공원 벤치가 비어 있었다." }
    ] },

  { id: "ch1a1_aid_text", act: 1, minDay: 16, card: "phone_scam",
    titleKo: "긴급생계지원금 안내",
    descKo: "'[긴급지원] 귀하는 생계지원금 50만 원 지급 대상입니다. 본인 확인을 위해 아래 번호로 회신.' 발신 번호가 길다.",
    choices: [
      { labelKo: "회신해 본다", fx: (s) => { if (s.judgment >= 15 && rand() < 0.6) { s.judgment += 2; return "상대가 계좌 비밀번호를 물었다. 거기서 끊었다. 판단 +2"; } s.cash = Math.max(0, s.cash - 20000); s.mental = Math.max(0, s.mental - 8); s.storyFlags.push("c1_scammed_once"); return "'수수료 2만 원 먼저'라는 말에 송금해 버렸다. 그다음은 연락이 없었다. 정신 -8"; } },
      { labelKo: "주민센터에 직접 묻는다 (AP 2, 체력 -5)", ap: 2, stam: -5, judg: 3,
        fx: (s) => { if (s.storyFlags.includes("c1_id_done") && rand() < 0.5) { s.cash += 100000; s.storyFlags.push("c1_aid_real"); return "문자는 가짜였다. 대신 진짜 긴급지원 서류를 썼다. 열흘 뒤 10만 원이 들어왔다."; } return "\"그런 문자 안 보내요.\" 직원이 비슷한 문자 캡처를 벽에 붙이고 있었다."; } },
      { labelKo: "지운다", men: -1, msgKo: "50만 원이라는 숫자가 하루 종일 맴돌았다." }
    ] },

  { id: "ch1a1_mom_text", act: 1, minDay: 13, card: "parents",
    titleKo: "엄마 문자",
    descKo: "'밥은 먹고 다니니. 요즘 춥던데.' 두 달 만이다. 엄마는 내가 원룸에서 회사 다니는 줄 안다.",
    choices: [
      { labelKo: "잘 지낸다고 한다 (정신 -4)", men: -4, setFlags: ["c1_lied_mom"],
        msgKo: "'응 잘 먹어 회사도 괜찮아.' 전송 버튼 누르고 한참 화면을 봤다." },
      { labelKo: "사실대로 말한다 (정신 -10)", men: -10, setFlags: ["c1_told_mom"],
        fx: (s) => { if (rand() < 0.5) { s.cash += 50000; return "엄마가 전화를 걸었다. 아무 말 없이 울다가 5만 원을 보냈다. 엄마도 넉넉하지 않은데. +₩50,000"; } return "답장은 하루 뒤에 왔다. '집에 와라.' 갈 수 없는 이유를 설명할 자신이 없었다."; } },
      { labelKo: "읽기만 한다", men: -6, setFlags: ["c1_ignored_mom"],
        msgKo: "'1'이 사라졌다. 엄마는 그걸 봤을 거다." }
    ] },

  // ───────── 장소: 도서관·병원 ─────────
  { id: "ch1a1_library_warm", act: 1, minDay: 4, place: "library", card: "study",
    titleKo: "열람실 난방",
    descKo: "도서관은 따뜻하다. 의자에 앉자마자 눈이 감긴다. 사서가 이쪽을 한 번 봤다.",
    choices: [
      { labelKo: "신문을 펼친다 (AP 3, 경제 +3)", ap: 3, econ: 3, stam: 5,
        msgKo: "경제면 금리 기사. 반은 몰라도 반은 알 것 같았다." },
      { labelKo: "엎드려 잔다 (체력 +15)", stam: 15,
        fx: (s) => { if (rand() < 0.4) { s.reputation = Math.max(0, s.reputation - 3); s.storyFlags.push("c1_library_warned"); return "\"여기서 주무시면 안 돼요.\" 다들 고개를 들었다. 평판 -3"; } return "깨 보니 두 시간이 지났다. 아무도 깨우지 않았다."; } },
      { labelKo: "구인 게시판을 베낀다 (AP 2, 판단 +2)", ap: 2, judg: 2, setFlags: ["c1_job_list"],
        msgKo: "연락처 일곱 개. 절반은 '경력자'라고 적혀 있었다." }
    ] },

  { id: "ch1a1_cough", act: 1, minDay: 11, place: "hospital", card: "health",
    titleKo: "기침이 안 멎는다",
    descKo: (s) => s.storyFlags.includes("c1_cough_start") ? "한파 밤 이후 기침이 계속된다. 병원 접수대 앞에서 망설인다." : "며칠째 기침이 나온다. 밤에 더 심하다. 병원 접수대 앞에서 망설인다.",
    choices: [
      { labelKo: "진료를 받는다 (₩8,000, AP 3)", reqCash: 8000, cash: -8000, ap: 3, stam: 15, men: 3,
        msgKo: "기관지염이란다. 약 사흘 치. 의사가 \"잘 데는 있어요?\" 물었다." },
      { labelKo: "노숙인 무료 진료일을 기다린다 (AP 2)", ap: 2,
        fx: (s) => { if (rand() < 0.6) { s.stamina = Math.min(s.maxStamina || 100, s.stamina + 12); return "목요일 오후, 봉사 의사 선생님이 약을 챙겨 줬다. 체력 +12"; } s.storyFlags.push("c1_cough_ignored"); return "이번 주 진료는 취소됐단다. 기침은 그대로다."; } },
      { labelKo: "참는다 (체력 -8)", stam: -8, setFlags: ["c1_cough_ignored"],
        msgKo: "약값이면 이틀 밥값이었다." }
    ] },

  { id: "ch1a1_cough_worse", act: 1, minDay: 16, card: "crisis_cold", reqFlags: ["c1_cough_ignored"],
    titleKo: "열이 오른다",
    descKo: "새벽에 오한이 왔다. 이가 딱딱 부딪친다. 몸이 뜨거운데 춥다.",
    choices: [
      { labelKo: "응급실로 간다 (₩40,000)", reqCash: 40000, cash: -40000, stam: 20,
        msgKo: "링거 한 대. 아깝다는 생각보다 살았다는 생각이 먼저였다." },
      { labelKo: "동수에게 연락한다", req: (s) => s.storyFlags.includes("c1_met_dongsu"), stam: -10,
        fx: (s) => { if (s.storyFlags.includes("c1_dongsu_cold") && rand() < 0.6) { s.mental = Math.max(0, s.mental - 10); return "답이 없었다. 혼자 지하도 계단에 기대 아침을 기다렸다. 정신 -10"; } s.stamina = Math.min(s.maxStamina || 100, s.stamina + 15); s.storyFlags.push("c1_dongsu_trust"); return "동수가 죽이랑 해열제를 사 왔다. 밤새 옆에 있었다. 체력 +15"; } },
      { labelKo: "버틴다 (체력 -25, 정신 -10)", stam: -25, men: -10, setFlags: ["c1_sick_alone"],
        msgKo: "사흘을 누워 있었다. 그동안 아무것도 못 했다." }
    ] }
);

CH1.quests.push(
  { id: "ch1q_a1_winter", act: 1, type: "main", npc: "없음",
    titleKo: "겨울을 넘겨라",
    descKo: "30일 안에 거리를 벗어나 지붕 있는 방(고시원 이상)에 들어간다.",
    goal: { kind: "housing", key: "goshiwon", value: 1 },
    deadline: 30,
    rewardKo: "정신 +15, 평판 +5. 2막을 방에서 시작한다.",
    reward: { men: 15, rep: 5, chron: "겨울을 넘겼다. 지붕 있는 방에서." },
    failKo: "겨울이 끝나도 아직 거리다. 2막은 쉼터와 거리에서 시작한다.",
    fail: { men: -10, chron: "한 달이 지났다. 아직 거리다." },
    doneFlag: "c1_winter_done", failFlag: "c1_winter_fail" },

  { id: "ch1q_a1_id", act: 1, type: "side", npc: "없음",
    titleKo: "이름 석 자 되찾기",
    descKo: "주민센터에서 신분증을 다시 받는다. 일도, 통장도, 방도 신분증부터다.",
    goal: { kind: "flag", key: "c1_id_done", value: 1 },
    deadline: 14,
    rewardKo: "신용 +20, 판단 +2",
    reward: { cred: 20, judg: 2 },
    failKo: "신분증 없이 두 주가 지났다. 일자리마다 뒤로 밀린다.",
    fail: { men: -5 },
    doneFlag: "c1_id_quest_done", failFlag: "c1_id_late" },

  { id: "ch1q_a1_dongsu_boots", act: 1, type: "side", npc: "동수",
    titleKo: "동수에게 장화를",
    descKo: "동수의 발가락이 얼었다. 열흘 안에 겨울 신발을 구해 준다.",
    startFlag: "c1_dongsu_frostbite",
    goal: { kind: "flag", key: "c1_dongsu_boots_done", value: 1 },
    deadline: 20,
    rewardKo: "정신 +10, 동수가 형이라고 부르기 시작한다",
    reward: { men: 10, setFlags: ["c1_dongsu_brother"], chron: "동수가 나를 형이라고 불렀다" },
    failKo: "동수가 절뚝거리기 시작했다.",
    fail: { men: -6 },
    doneFlag: "c1_dongsu_boots_q_done", failFlag: "c1_dongsu_boots_fail" },

  { id: "ch1q_a1_park_boiler", act: 1, type: "side", npc: "고시원 총무 박씨",
    titleKo: "박씨의 보일러실",
    descKo: "고시원 지하 보일러실을 치워 준다. 돈은 없다. 박씨의 마음이 걸려 있다.",
    startFlag: "c1_park_chores",
    goal: { kind: "flag", key: "c1_park_boiler_done", value: 1 },
    deadline: 22,
    rewardKo: "박씨 신뢰 +20 (신뢰 30부터 월세 10% 감면)",
    reward: { trust: { npc_goshiwon_mgr: 20 }, setFlags: ["c1_park_friend"] },
    failKo: "다른 사람이 치웠다. 박씨가 말수를 줄였다.",
    fail: { trust: { npc_goshiwon_mgr: -8 } },
    doneFlag: "c1_park_boiler_q_done", failFlag: "c1_park_boiler_fail" },

  { id: "ch1q_a1_kim_300", act: 1, type: "side", npc: "고물상 김 사장",
    titleKo: "고철 300킬로",
    descKo: "김 사장이 빌려준 리어카로 보름 안에 고철 300킬로를 채운다. 채우면 고정 거래처가 된다.",
    startFlag: "c1_kim_cart",
    goal: { kind: "flag", key: "c1_kim_300_done", value: 1 },
    deadline: 26,
    rewardKo: "김 사장 신뢰 +15, 현금 +₩30,000, 고정 거래처",
    reward: { cash: 30000, trust: { npc_scrap_boss: 15 }, setFlags: ["c1_kim_regular"], chron: "김 사장 고물상의 고정 거래처가 됐다" },
    failKo: "리어카를 돌려줘야 한다.",
    fail: { trust: { npc_scrap_boss: -5 }, men: -4 },
    doneFlag: "c1_kim_300_q_done", failFlag: "c1_kim_300_fail" },

  { id: "ch1q_a1_first_wage", act: 1, type: "side", npc: "없음",
    titleKo: "첫 일당",
    descKo: "3주 안에 하루 일하고 하루 치 돈을 받아 본다. 인력사무소, 시장, 빌딩 청소 어디든.",
    goal: { kind: "flag", key: "c1_first_wage", value: 1 },
    deadline: 21,
    rewardKo: "정신 +8, 판단 +2",
    reward: { men: 8, judg: 2, chron: "처음으로 내 손으로 일당을 받았다" },
    failKo: "아직 제대로 된 일당을 받아 본 적이 없다.",
    fail: { men: -5 },
    doneFlag: "c1_first_wage_done", failFlag: "c1_no_wage_yet" }
);
