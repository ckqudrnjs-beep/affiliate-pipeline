// 인생 모드 1장 「스물다섯, 바닥」 추가 사건: 사람과 동네
// 동수와의 자잘한 일, 엄마, 옛 동창, 고시원 옆방, 동네 할머니·아이·길고양이, 주운 물건, 겨울 동네, 품앗이, 서윤과의 소소한 돈 고민
// 다른 파일이 읽는 플래그: "c1x_ppl_padding_got" (ch1_more_live.js 의 패딩 사건이 when 으로 읽는다)
// 새 플래그는 c1x_ppl_ 로 시작하고 이 파일의 뒤따르는 사건이 읽는다.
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
  var noSyBreak = function (s) { return !has(s, "c1_sy_break"); };
  void cred;

  CH1.events.push(
    // ───────── 1막: 늦가을, 길바닥 ─────────
    { id: "ch1x_ppl_sleeping_bag", extra: true, act: 1, minDay: 8, place: "park", card: "park",
      reqFlags: ["c1_met_dongsu"], when: function (s) { return s.housingId === "street_box"; },
      titleKo: "지퍼가 나갔다",
      descKo: "동수가 사흘 빌려준 침낭을 돌려줄 날이다. 그런데 어젯밤 지퍼가 중간에서 벌어져 안 올라간다. 동수는 이 침낭 하나로 겨울을 난다고 했다.",
      choices: [
        { labelKo: "솔직히 말하고 같이 고친다 (AP 2, 정신 -3)", ap: 2, men: -3,
          fx: function (s) { if (rand() < p(0.45, (has(s, "c1_dongsu_close") ? 0.2 : 0) + (s.judgment || 0) * 0.02)) { men(s, 6); return "동수가 펜치로 지퍼 머리를 꾹 눌렀다. 두 번 만에 올라갔다. \"형, 이거 원래 그래.\" 정신 +6"; } men(s, -4); return "고리가 똑 부러졌다. 동수는 괜찮다며 옷핀 세 개로 여몄다. 그 옷핀이 자꾸 눈에 밟혔다. 정신 -4"; } },
        { labelKo: "지퍼를 통째로 갈아서 준다 (₩15,000, AP 1)", reqCash: 15000, cash: -15000, ap: 1, men: 3,
          msgKo: "수선집 할아버지가 지퍼를 통째로 갈았다. 동수는 새 지퍼를 몇 번 올렸다 내렸다 하더니 \"이거 원래보다 낫다\" 했다. 정신 +3" },
        { labelKo: "말없이 개어서 돌려준다", integ: -1,
          fx: function (s) { if (rand() < p(0.5, has(s, "c1_wary_dongsu") ? -0.15 : 0)) { men(s, -7); return "저녁에 동수가 침낭을 들고 왔다. \"형, 지퍼.\" 그 말뿐이었다. 정신 -7"; } men(s, -2); return "동수는 아무 말 없었다. 그날 밤 동수가 어떻게 잤을지 생각했다. 정신 -2"; } }
      ] },

    { id: "ch1x_ppl_mom_video", extra: true, act: 1, minDay: 14, place: "home", card: "parents",
      when: function (s) { return !has(s, "c1_told_mom") && s.housingId === "street_box"; },
      titleKo: "영상으로 보자",
      descKo: "엄마가 영상통화를 건다. 벌써 세 번째다. 화면을 켜면 뒤로 박스 벽이랑 지하도 형광등이 다 보인다. 엄마는 내가 원룸에서 회사 다니는 줄 안다.",
      choices: [
        { labelKo: "그대로 받는다 (정신 -8)", men: -8,
          fx: function (s) { if (rand() < 0.5) { cash(s, 30000); return "엄마가 화면 너머에서 말이 없었다. \"밥은?\" 그것만 물었다. 다음 날 3만 원이 들어왔다. +₩30,000"; } men(s, -5); return "엄마가 화면을 손으로 가렸다. 우는 소리만 들렸다. 끊고 나서 오래 앉아 있었다. 정신 -5"; } },
        { labelKo: "편의점 앞 밝은 데서 받는다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.25, (s.hygiene || 0) < 35 ? 0.35 : 0)) { men(s, -10); return "\"얼굴이 왜 그래. 어디 아프니?\" 머리를 못 감은 지 나흘째였다. 대답이 꼬였다. 정신 -10"; } setF(s, "c1x_ppl_mom_cover"); men(s, 4); return "간판 불빛 덕에 얼굴이 멀쩡해 보였다. 엄마는 \"살 빠졌네\" 하고 웃었다. 정신 +4"; } },
        { labelKo: "카메라가 고장 났다며 음성만 받는다", integ: -1, setFlags: ["c1x_ppl_mom_cover"],
          fx: function (s) { if (rand() < 0.5) { men(s, -3); return "\"그래, 목소리라도.\" 엄마 목소리가 조금 작아졌다. 정신 -3"; } men(s, 2); return "엄마는 반찬 얘기만 십 분을 했다. 주소를 알려 달라는 말에 다음에 문자로 준다고 했다. 정신 +2"; } }
      ] },

    { id: "ch1x_ppl_padding", extra: true, act: 1, minDay: 10, place: "community", card: "community",
      titleKo: "패딩 한 벌",
      descKo: "주민센터 마당에 헌옷 나눔 상자가 나왔다. 맨 밑에 두툼한 검정 패딩이 하나. 내가 잡은 순간, 지팡이 짚은 할아버지도 반대쪽 소매를 잡았다.",
      choices: [
        { labelKo: "할아버지께 드린다 (체력 -5)", stam: -5,
          fx: function (s) { if (rand() < 0.45) { stam(s, 8); rep(1); return "직원이 보고 있었다. 창고에서 솜 조끼 하나를 꺼내 줬다. 체력 +8, 평판 +1"; } stam(s, -4); men(s, 3); return "할아버지가 내 손등을 두 번 두드렸다. 저녁 바람은 그대로 등을 파고들었다. 체력 -4, 정신 +3"; } },
        { labelKo: "먼저 잡았다며 가져간다 (평판 -2)", rep: -2, stam: 12, setFlags: ["c1x_ppl_padding_got"],
          fx: function (s) { if (rand() < p(0.45, (s.reputation || 0) * 0.01)) { men(s, -6); return "줄 선 아주머니가 \"젊은 사람이\" 하고 혀를 찼다. 패딩은 따뜻했다 (체력 +12). 귀가 화끈거렸다. 정신 -6"; } men(s, -1); return "할아버지는 아무 말 없이 상자를 다시 뒤졌다. 지퍼를 끝까지 올렸다. 체력 +12, 정신 -1"; } },
      ] },

    { id: "ch1x_ppl_homework", extra: true, act: 1, minDay: 6, place: "library", card: "library",
      titleKo: "분수 나누기",
      descKo: "열람실 옆자리 초등학생이 문제집을 슬쩍 내 쪽으로 민다. \"삼촌, 분수 나누기는 어떻게 해요?\" 저쪽에서 아이 엄마가 이쪽을 본다. 내 바지엔 어제 흙이 그대로다.",
      choices: [
        { labelKo: "옆에 앉아 차근차근 알려 준다 (AP 2)", ap: 2,
          fx: function (s) { if ((s.hygiene || 0) >= 60 && rand() < 0.7) { cash(s, 20000); men(s, 6); return "풀이가 끝나자 아이 엄마가 다가왔다. \"혹시 주말에 한 시간씩 숙제 좀 봐 줄 수 있어요? 한 번에 만 원.\" 그 주 토요일, 일요일 이틀을 갔다. +₩20,000, 정신 +6"; } if (rand() < p(0.3, (s.hygiene || 0) < 35 ? 0.3 : 0)) { men(s, -8); rep(-1); return "아이 엄마가 와서 아이 손을 잡아끌었다. \"모르는 사람이랑 얘기하지 말랬지.\" 정신 -8, 평판 -1"; } men(s, 8); stam(s, 3); return "\"뒤집어서 곱하면 돼?\" 아이 눈이 커졌다. 아이 엄마가 귤 두 개를 놓고 갔다. 정신 +8, 체력 +3"; } },
        { labelKo: "종이에 풀이만 적어 준다 (AP 1, 판단 +1)", ap: 1, judg: 1,
          fx: function (s) { if (rand() < 0.45) { men(s, -2); return "아이가 종이를 뒤집어 보더니 \"이게 뭐예요\" 했다. 설명할 틈 없이 엄마가 불렀다. 정신 -2"; } men(s, 3); return "아이가 공책에 그대로 따라 적었다. 나가면서 고개를 꾸벅했다. 정신 +3"; } },
        { labelKo: "잘 모르겠다고 웃는다 (정신 -3)", men: -3,
          fx: function (s) { if (rand() < 0.4) { men(s, -3); return "아이는 \"삼촌도 몰라요?\" 하고 다른 데로 갔다. 사실 아는 문제였다. 정신 -3"; } return "아이 엄마가 고개를 끄덕이고 아이를 데려갔다. 괜히 내가 안심했다."; } }
      ] },

    { id: "ch1x_ppl_letters", extra: true, act: 1, minDay: 12, place: "scrapyard", card: "street",
      reqFlags: ["c1_kim_met"],
      titleKo: "편지 뭉치",
      descKo: "김 사장 저울 위 폐지 더미에서 고무줄로 묶은 편지 뭉치가 나왔다. 누렇게 바랜 봉투가 서른 통쯤. 받는 사람 주소는 이 동네 윗골목이다. 폐지 값으로는 몇백 원.",
      choices: [
        { labelKo: "주소 찾아 돌려주러 간다 (AP 3, 체력 -5)", ap: 3, stam: -5,
          fx: function (s) { if (rand() < 0.55) { setF(s, "c1x_ppl_letters_back"); men(s, 8); return "대문 앞 할머니가 봉투를 받자마자 주저앉았다. 돌아가신 영감님이 군대에서 보낸 편지란다. 아들이 집 정리하다 내놓은 거였다. 정신 +8"; } men(s, -3); return "그 집은 비어 있었다. 우편함에 전단만 꽉 찼다. 뭉치를 다시 들고 내려왔다. 정신 -3"; } },
        { labelKo: "김 사장에게 맡긴다 (AP 1)", ap: 1,
          fx: function (s) { if (((s.trust || {}).npc_scrap_boss || 0) >= 20 && rand() < 0.7) { tr(s, "npc_scrap_boss", 3); return "\"윗골목 박 영감네네. 내가 갖다줄게.\" 김 사장이 장부 사이에 끼워 뒀다. 김 사장 신뢰 +3"; } men(s, -2); return "김 사장이 뭉치를 책상 서랍에 툭 던져 넣었다. 그 서랍이 다시 열릴지 모르겠다. 정신 -2"; } },
        { labelKo: "폐지랑 같이 저울에 올린다", integ: -1,
          fx: function (s) { if (rand() < 0.35) { tr(s, "npc_scrap_boss", -3); return "김 사장이 저울 위를 보더니 \"그거 편지 아니냐\" 했다. 대답을 못 했다. 김 사장 신뢰 -3"; } cash(s, 600); return "저울 숫자가 조금 올라갔다. 600원. 고무줄이 끊어지며 봉투 몇 개가 흩어졌다. +₩600"; } }
      ] },

    // ───────── 2막: 12월, 연말 ─────────
    { id: "ch1x_ppl_classmate", extra: true, act: 2, minDay: 38, place: "cafe", card: "cafe",
      titleKo: "민재야?",
      descKo: "카페 창가에서 누가 내 이름을 부른다. 고등학교 같은 반 민재다. 정장에 사원증 줄. \"야, 진짜 오랜만이다. 요즘 뭐 해?\" 내 운동화 앞코가 눈에 들어온다.",
      choices: [
        { labelKo: "사실대로 근황을 말한다 (정신 -6)", men: -6, setFlags: ["c1x_ppl_classmate"],
          fx: function (s) { if (rand() < p(0.45, (s.reputation || 0) * 0.006)) { men(s, 7); return "민재는 끝까지 듣더니 \"너 원래 버티는 거 잘했잖아\" 했다. 동창 단톡방에 나를 넣었다. 정신 +7"; } men(s, -3); return "민재가 고개를 끄덕이다 시계를 봤다. \"힘내라.\" 커피값은 민재가 냈다. 정신 -3"; } },
        { labelKo: "잘 지낸다고 둘러댄다", integ: -1, setFlags: ["c1x_ppl_classmate", "c1x_ppl_bluffed"],
          fx: function (s) { if ((s.hygiene || 0) < 40 && rand() < 0.6) { men(s, -6); return "\"회사 다니지\" 하는데 민재 눈이 내 소매 끝에 머물렀다. 둘 다 못 본 척했다. 정신 -6"; } men(s, 3); return "민재는 \"역시\" 하고 웃었다. 단톡방에 초대한다며 번호를 찍어 갔다. 정신 +3"; } },
        { labelKo: "대답 대신 민재 근황부터 묻는다 (AP 1)", ap: 1, setFlags: ["c1x_ppl_classmate"],
          fx: function (s) { if (rand() < p(0.45, (s.judgment || 0) * 0.02)) { men(s, 3); judg(s, 1); return "민재는 회사 얘기를 사십 분 했다. 물류센터 신입이 자꾸 그만둔다는 말이 귀에 걸렸다. 나는 내 얘기를 한 줄도 안 했다. 정신 +3, 판단 +1"; } if (s.cash < 4500) { men(s, -6); return "민재 얘기만 한 시간. 일어서는데 민재가 \"이번엔 네가 사라\" 했다. 잔고가 모자라 카드가 두 번 튕겼다. 민재가 말없이 자기 카드를 내밀었다. 정신 -6"; } cash(s, -4500); men(s, -2); return "민재 얘기만 한 시간. 일어서는데 민재가 \"이번엔 네가 사라\" 했다. 내 커피값까지 둘이 4,500원. -₩4,500, 정신 -2"; } }
      ] },

    { id: "ch1x_ppl_scarf", extra: true, act: 2, minDay: 42, place: "park", card: "park",
      reqFlags: ["c1_met_dongsu", "c1_dongsu_back"],
      titleKo: "회색 목도리",
      descKo: "지난주 동수가 빌려 간 내 회색 목도리. 오늘 공원에서 보니 처음 보는 아저씨 목에 감겨 있다. 동수가 웃으며 다가온다. \"형, 저 아저씨가 너무 추워 보여서.\"",
      choices: [
        { labelKo: "내 거잖아, 하고 따진다 (정신 -5)", men: -5, setFlags: ["c1x_ppl_dongsu_spat"],
          fx: function (s) { if (rand() < p(0.5, (s.mental || 0) < 40 ? 0.15 : 0)) { men(s, -4); return "\"목도리 하나 갖고 진짜.\" 동수 목소리가 커졌다. 나도 같이 커졌다. 아저씨가 목도리를 풀어 벤치에 두고 갔다. 정신 -4"; } stam(s, 5); return "동수가 머리를 긁었다. \"미안, 물어봤어야 했는데.\" 목도리는 돌아왔는데 둘 사이가 어색했다. 체력 +5"; } },
        { labelKo: "웃고 넘어간다 (체력 -6)", stam: -6,
          fx: function (s) { if (rand() < 0.4) { stam(s, -5); return "목이 허전한 채로 사흘을 다녔다. 목이 칼칼해졌다. 체력 -5"; } men(s, 5); return "아저씨가 멀리서 고개를 숙였다. 동수가 내 어깨를 툭 쳤다. 정신 +5"; } },
        { labelKo: "아저씨께 말하고 돌려받는다 (AP 1, 평판 -1)", ap: 1, rep: -1, stam: 5,
          fx: function (s) { if (rand() < p(0.45, has(s, "c1_dongsu_close") ? -0.15 : 0.1)) { setF(s, "c1x_ppl_dongsu_spat"); men(s, -4); return "아저씨는 순순히 풀어 줬다. 목도리를 다시 둘렀다 (체력 +5). 동수는 말없이 리어카 쪽으로 가 버렸다. 정신 -4"; } men(s, 2); return "아저씨가 \"그럼요\" 하고 풀어 줬다. 동수가 \"형 말이 맞다\" 하고 웃었다. 체력 +5, 정신 +2"; } }
      ] },

    { id: "ch1x_ppl_parcel", extra: true, act: 2, minDay: 36, place: "home", card: "neighbor",
      when: function (s) { return s.housingId === "goshiwon"; },
      titleKo: "305호 택배",
      descKo: "택배 기사가 305호가 문을 안 연다며 스티로폼 상자를 내 품에 안긴다. \"냉동이에요. 오늘 안에 꼭 전해 줘요.\" 305호는 밤에 일하고 낮에 잔다. 내 방은 난방이 세다.",
      choices: [
        { labelKo: "지금 305호 문을 두드린다 (정신 -2)", men: -2,
          fx: function (s) { if (rand() < p(0.45, (s.reputation || 0) * 0.01)) { stam(s, 5); return "305호가 눈을 비비며 받았다. 다음 날 내 문고리에 만두 한 봉지가 걸려 있었다. 체력 +5"; } men(s, -4); return "\"자는 거 몰라요?\" 상자를 낚아채듯 받고 문이 닫혔다. 정신 -4"; } },
        { labelKo: "찬 계단참에 뒀다가 아침에 준다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.03)) { stam(s, 6); men(s, 2); return "복도 끝 비상구 계단참에 상자를 내놨다. 밤새 꽁꽁 얼었다. 305호가 만두를 반 덜어 줬다. 체력 +6, 정신 +2"; } if (s.cash < 8000) { men(s, -6); return "밤사이 누가 상자를 계단참 난방기 옆으로 옮겨 놨다. 녹은 만두를 보고 305호가 한숨을 쉬었다. 물어 줄 돈이 없어 고개만 숙였다. 정신 -6"; } cash(s, -8000); men(s, -3); return "밤사이 누가 상자를 계단참 난방기 옆으로 옮겨 놨다. 녹은 만두를 보고 305호가 한숨을 쉬었다. 반값은 내가 물었다. -₩8,000, 정신 -3"; } },
        { labelKo: "박씨에게 맡긴다 (AP 1)", ap: 1,
          fx: function (s) { if (((s.trust || {}).npc_goshiwon_mgr || 0) >= 20 && rand() < 0.75) { tr(s, "npc_goshiwon_mgr", 2); return "박씨가 사무실 냉동고에 넣었다. \"이런 건 나한테 가져와.\" 그 말투가 처음으로 부드러웠다. 총무 신뢰 +2"; } men(s, -4); return "박씨는 자리에 없었다. 사무실 문 앞에 상자를 두고 쪽지만 붙였다. 저녁에 305호가 물이 흥건한 상자를 들고 내 방을 쳐다봤다. 정신 -4"; } }
      ] },

    { id: "ch1x_ppl_prescription", extra: true, act: 2, minDay: 46, place: "hospital", card: "health",
      titleKo: "돋보기를 두고 와서",
      descKo: "동네 의원 대기실. 옆자리 할머니가 처방전을 내 쪽으로 들이민다. \"총각, 이거 하루 몇 번 먹으라는 거유? 돋보기를 두고 왔어.\" 약 이름만 다섯 줄이다.",
      choices: [
        { labelKo: "읽어 드리고 약국까지 모신다 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < p(0.45, (s.judgment || 0) * 0.03)) { men(s, 6); rep(2); return "약사가 봉투에 \"아침 저녁\"을 크게 적어 줬다. 할머니가 내 주머니에 사탕을 한 줌 넣었다. 정신 +6, 평판 +2"; } stam(s, -5); men(s, -2); return "약국 가는 길에 할머니는 손자 얘기를 한 시간 했다. 내 볼일은 내일로 밀렸다. 체력 -5, 정신 -2"; } },
        { labelKo: "겹치는 약이 있나 본다 (AP 1, 판단 8 이상)", ap: 1,
          req: function (s) { return (s.judgment || 0) >= 8; },
          fx: function (s) { if (rand() < 0.65) { men(s, 6); rep(2); judg(s, 1); return "두 줄이 할머니가 집에서 먹는 혈압약과 같은 성분이었다. 약사가 \"잘 보셨네\" 하고 하나를 뺐다. 정신 +6, 평판 +2, 판단 +1"; } men(s, -4); return "\"그건 같이 드셔도 돼요.\" 약사 한마디에 끝났다. 괜히 할머니만 불안하게 했다. 정신 -4"; } },
        { labelKo: "간호사에게 여쭤보시라 한다 (정신 -2)", men: -2,
          fx: function (s) { if (rand() < 0.45) { stam(s, -3); return "간호사는 전화 받느라 바빴다. 할머니가 다시 내 옆에 앉았다. 결국 내가 읽었다. 체력 -3"; } return "할머니는 \"그래야지\" 하고 접수대로 갔다. 내 이름이 먼저 불렸다."; } }
      ] },

    // ───────── 3막: 1월, 한겨울 ─────────
    { id: "ch1x_ppl_sy_coffee", extra: true, act: 3, minDay: 68, place: "cafe", card: "date",
      reqFlags: ["c1_sy_dating"], when: noSyBreak,
      titleKo: "이번 달만 네 번째",
      descKo: "서윤이 또 먼저 카드를 내민다. 이번 달만 네 번째다. 둘이 합쳐 1만 2천 원. 계산대 직원이 나를 한 번, 서윤을 한 번 본다.",
      choices: [
        { labelKo: "카드를 막고 내가 낸다 (₩12,000)", reqCash: 12000, cash: -12000,
          fx: function (s) { if (rand() < 0.3) { men(s, -4); return "서윤이 카드를 천천히 집어넣었다. \"나 불편하라고 그러는 거 아니지?\" 정신 -4"; } if ((s.cash || 0) < 40000) { stam(s, -8); men(s, 4); return "어깨는 펴졌다. 그날 저녁은 컵라면 하나로 버텼다. 체력 -8, 정신 +4"; } men(s, 6); return "서윤이 \"그럼 다음 건 내가\" 하고 웃었다. 정신 +6"; } },
        { labelKo: "번갈아 내자고 규칙을 정한다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < 0.6) { men(s, 6); judg(s, 1); return "서윤이 휴대폰 메모장에 '커피 장부'를 만들었다. 첫 줄에 내 이름. 정신 +6, 판단 +1"; } men(s, -4); return "\"그런 거 따지는 거 좀 싫은데.\" 서윤이 빨대만 돌렸다. 정신 -4"; } },
        { labelKo: "고맙다고 하고 얻어 마신다 (정신 -5)", men: -5,
          fx: function (s) { if (rand() < 0.5) { men(s, 4); return "서윤이 \"대신 이따 붕어빵\" 했다. 천 원에 세 개. 그건 내가 샀다. 정신 +4"; } men(s, -3); return "서윤은 아무렇지 않았다. 집에 오는 길에 나만 계산을 다시 했다. 정신 -3"; } }
      ] },

    { id: "ch1x_ppl_ice_pond", extra: true, act: 3, minDay: 70, place: "park", card: "snow",
      titleKo: "연못 얼음",
      descKo: "눈이 사흘째 왔다. 공원 연못이 하얗게 얼었고, 초등학생 셋이 가장자리를 넘어 얼음 위로 걸어 들어간다. '들어가지 마시오' 팻말은 눈에 반쯤 묻혀 있다.",
      choices: [
        { labelKo: "큰 소리로 불러낸다 (정신 -3)", men: -3,
          fx: function (s) { if (rand() < p(0.45, (s.reputation || 0) * 0.008)) { men(s, 5); return "\"얼음 깨진다!\" 아이들이 멈칫하더니 줄줄이 걸어 나왔다. 한 아이가 꾸벅했다. 정신 +5"; } men(s, -5); return "\"아저씨가 뭔데요.\" 아이들이 깔깔대며 반대편으로 더 들어갔다. 정신 -5"; } },
        { labelKo: "관리사무소로 뛰어간다 (AP 2, 체력 -6)", ap: 2, stam: -6,
          fx: function (s) { if (rand() < 0.6) { rep(2); men(s, 3); return "관리인이 호루라기를 불며 왔다. 연못 둘레에 줄을 쳤다. 평판 +2, 정신 +3"; } men(s, -4); return "같이 와 보니 아이들은 벌써 없었다. 관리인이 나를 위아래로 봤다. 정신 -4"; } },
        { labelKo: "직접 가서 끌어낸다 (체력 -10, 위생 -8)", stam: -10, hyg: -8,
          fx: function (s) { if (rand() < p(0.5, (s.stamina || 0) < 40 ? 0.15 : 0)) { stam(s, -14); men(s, -5); return "어른 몸무게는 얼음이 못 버텼다. 쩍 소리와 함께 허리까지 빠졌다. 아이들은 놀라 뛰어나갔고, 나는 관리인이 던진 밧줄을 잡고서야 나왔다. 젖은 옷으로 덜덜 떨며 돌아왔다. 체력 -14, 정신 -5"; } rep(2); men(s, 5); return "제일 작은 아이 손을 잡아 끌었다. 달려온 관리인이 아이들보다 나를 더 혼냈다. \"어른이 들어가면 같이 빠져요. 다음엔 119부터 불러요.\" 평판 +2, 정신 +5"; } }
      ] },

    { id: "ch1x_ppl_rice_cooker", extra: true, act: 3, minDay: 75, place: "home", card: "neighbor",
      when: function (s) { return s.housingId !== "street_box"; },
      titleKo: "두고 가는 밥솥",
      descKo: function (s) { return (s.housingId === "goshiwon" ? "306호 아저씨가 고시원을 나간다." : "아랫집 아저씨가 이사를 간다.") + " 복도에 내놓은 3인용 밥솥. \"쓸 거면 만 원만 줘. 아니면 짐 나르는 거 좀 도와주든가.\" 이삿짐 트럭은 오후 세 시다."; },
      choices: [
        { labelKo: "만 원 주고 산다 (₩10,000)", reqCash: 10000, cash: -10000,
          fx: function (s) { if (rand() < 0.65) { stam(s, 6); men(s, 5); return "그날 저녁 갓 지은 밥. 반찬은 김 한 봉지였는데 다 먹었다. 체력 +6, 정신 +5"; } men(s, -4); return "고무 패킹이 삭아서 김이 옆으로 샜다. 밥이 설익었다. 정신 -4"; } },
        { labelKo: "짐 나르고 받는다 (AP 3, 체력 -12)", ap: 3, stam: -12,
          fx: function (s) { if (rand() < 0.5) { stam(s, 8); men(s, 5); return "아저씨가 밥솥에 쌀 2킬로까지 얹어 줬다. \"잘 먹고 살아.\" 체력 +8, 정신 +5"; } stam(s, -6); return "냉장고를 계단으로 내리다 허리가 뜨끔했다. 밥솥은 받았다. 체력 -6"; } }
      ] },

    { id: "ch1x_ppl_dongsu_book", extra: true, act: 3, minDay: 66, place: "library", card: "library",
      reqFlags: ["c1_met_dongsu", "c1_dongsu_back"],
      titleKo: "비 맞은 책",
      descKo: "도서관에서 연체 문자가 왔다. 동수가 '딱 사흘'이라며 빌려 간 자격증 책. 동수는 리어카에 두다 진눈깨비를 맞았다며 퉁퉁 불은 책을 내민다. 변상가 2만 2천 원.",
      choices: [
        { labelKo: "내가 변상한다 (₩22,000)", reqCash: 22000, cash: -22000, setFlags: ["c1x_ppl_book_owed"],
          msgKo: "사서가 영수증을 끊어 줬다. 동수가 \"형, 이거 꼭 갚는다\" 하고 영수증 사진을 찍어 갔다. 언제일지는 둘 다 몰랐다." },
        { labelKo: "반씩 내자고 한다 (₩11,000, AP 1)", reqCash: 11000, cash: -11000, ap: 1,
          fx: function (s) { if (rand() < p(0.55, has(s, "c1_dongsu_close") ? 0.15 : 0)) { men(s, 3); return "\"당연하지.\" 동수가 동전까지 털어 반을 맞췄다. 정신 +3"; } men(s, -5); return "\"빌린 건 형 이름이잖아.\" 농담인지 아닌지 모를 말이었다. 정신 -5"; } },
        { labelKo: "같은 책을 중고로 구해 온다 (AP 3)", ap: 3,
          fx: function (s) { var k = s.knowledge || {}; if (rand() < p(0.4, ((k.it || 0) + (k.economy || 0)) * 0.03)) { cash(s, -8000); judg(s, 1); return "중고 거래로 같은 판을 8천 원에 구했다. 사서가 바코드를 찍고 끝. -₩8,000, 판단 +1"; } if (s.cash < 22000) { men(s, -6); cred(s, -5); return "구해 온 책은 작년 판이었다. 안 된단다. 변상할 돈이 모자라 대출 정지가 걸렸고 연체는 독촉 문자로 넘어갔다. 정신 -6, 신용 -5"; } cash(s, -22000); men(s, -4); return "구해 온 책은 작년 판이었다. 안 된단다. 결국 변상했다. -₩22,000, 정신 -4"; } },
        { labelKo: "사서에게 사정을 말한다 (AP 1, 판단 8 이상)", ap: 1,
          req: function (s) { return (s.judgment || 0) >= 8; },
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.01)) { men(s, 4); judg(s, 1); return "사서가 '파손 신고서'를 내밀었다. 빌린 사람 이름 옆에 쓴 사람 이름도 적는 칸이 있었다. 동수가 군말 없이 자기 이름을 썼고 변상은 동수 몫이 됐다. 정신 +4, 판단 +1"; } men(s, -5); return "\"대출자 본인이 변상하셔야 해요.\" 규정집까지 펼쳐 보였다. 내 이름 옆에 '미납'이 찍혔다. 정신 -5"; } }
      ] },

    { id: "ch1x_ppl_banchan_line", extra: true, act: 3, minDay: 80, place: "community", card: "community",
      titleKo: "반찬 나눔 줄",
      descKo: "설을 앞두고 주민센터 '이웃 반찬 나눔' 줄. 앞에서 세 번째가 편의점에서 자주 보는 알바생이다. 눈이 마주쳤다. 반찬 꾸러미 하나면 사흘은 버틴다.",
      choices: [
        { labelKo: "그냥 줄을 선다 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < 0.6) { stam(s, 12); if ((s.mental || 0) < 35) { men(s, -5); return "꾸러미는 받았다. 오는 길 내내 알바생 얼굴이 떠올랐다. 체력 +12, 정신 -5"; } men(s, 3); return "알바생이 먼저 \"저도 받아요\" 하고 웃었다. 꾸러미가 묵직했다. 체력 +12, 정신 +3"; } men(s, -5); return "내 앞 두 사람에서 끊겼다. 알바생이 자기 꾸러미를 볼 낯이 없다는 얼굴이었다. 정신 -5"; } },
        { labelKo: "봉사자로 들어가 돕는다 (AP 4, 체력 -8)", ap: 4, stam: -8, rep: 1,
          fx: function (s) { if (rand() < 0.55) { stam(s, 16); return "끝나고 남은 꾸러미 두 개를 봉사자 몫으로 받았다. 하나는 알바생 몫으로 남겨 뒀다. 체력 +16, 평판 +1"; } men(s, -3); return "끝나고 보니 남은 게 없었다. 고맙다는 말만 잔뜩 들었다. 정신 -3, 평판 +1"; } },
        { labelKo: "돌아서서 반찬가게로 간다 (₩9,000)", reqCash: 9000, cash: -9000, stam: 8, men: -2,
          msgKo: "가게 반찬은 짰다. 그래도 사흘 치가 확실히 손에 들렸다(체력 +8). 줄 서 있던 사람들 생각이 나서 정신 -2" }
      ] },

    // ───────── 4막: 2월, 설 지나고 ─────────
    { id: "ch1x_ppl_scrap_cat", extra: true, act: 4, minDay: 95, place: "scrapyard", card: "pet",
      reqFlags: ["c1_kim_met"],
      titleKo: "냉장고 박스 속",
      descKo: "김 사장 창고 구석, 냉장고 박스 안에서 길고양이가 새끼 넷을 낳았다. 김 사장은 \"다음 주에 그 박스 실어 가야 돼. 치워\" 하면서도 우유 접시는 자기가 놓는다.",
      choices: [
        { labelKo: "박스째 창고 안쪽으로 옮긴다 (AP 2, 체력 -6)", ap: 2, stam: -6,
          fx: function (s) { if (rand() < 0.45) { men(s, -5); return "다음 날 아침 박스가 비어 있었다. 어미가 새끼를 한 마리씩 물고 어디론가 갔다. 정신 -5"; } tr(s, "npc_scrap_boss", 3); men(s, 5); return "어미가 하루 경계하더니 다시 들어갔다. 김 사장이 접시를 옮겨 놨다. 김 사장 신뢰 +3, 정신 +5"; } },
        { labelKo: "동네 단톡방에 입양처를 구한다 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < p(0.3, (s.reputation || 0) * 0.012)) { rep(2); men(s, 6); return "\"그 고물상 총각이 올린 거면\" 하고 두 집이 연락해 왔다. 평판 +2, 정신 +6"; } men(s, -3); return "사진은 귀엽다는 답만 열 개 달렸다. 데려가겠다는 사람은 없었다. 정신 -3"; } },
        { labelKo: "박스 밑 구리선을 판다 (정신 -6, +₩15,000)", men: -6, cash: 15000, trust: { npc_scrap_boss: -3 },
          msgKo: "새끼들을 헌 담요째 담벼락 밑으로 옮겼다. 박스 밑에 깔려 있던 구리선 뭉치가 만오천 원이 됐다. 김 사장이 \"독하네\" 하고는 말없이 우유 접시를 그쪽으로 옮겼다. 김 사장 신뢰 -3" }
      ] },

    { id: "ch1x_ppl_guardian", extra: true, act: 4, minDay: 100, place: "hospital", card: "health",
      when: function (s) { return s.housingId !== "street_box"; },
      titleKo: "보호자 한 명",
      descKo: function (s) { return (s.housingId === "goshiwon" ? "302호" : "아랫집") + " 아저씨가 위내시경을 받는다. 수면이라 보호자가 있어야 한단다. \"가족이 다 지방이라서. 한 시간만 앉아 있어 주면 안 될까.\" 오전 열 시, 내 일정과 겹친다."; },
      choices: [
        { labelKo: "같이 가 준다 (AP 3, 체력 -4)", ap: 3, stam: -4, setFlags: ["c1x_ppl_guardian_went"],
          msgKo: "앞 순서가 밀려 두 시간을 대기실 의자에 앉아 있었다. 아저씨가 깨서 처음 한 말이 \"국밥은 다음에 내가 살게\"였다. 허리가 굳었다. 체력 -4" },
        { labelKo: "일 끝나고 데리러만 간다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < 0.5) { men(s, -5); rep(-1); return "보호자가 없어서 비수면으로 받았단다. 아저씨가 목을 쓰다듬으며 웃었다. 나는 할 말이 없었다. 정신 -5, 평판 -1"; } men(s, 3); return "간호사가 대기실에서 기다리게 해 줬다. 내가 갔을 땐 아저씨가 귤을 까고 있었다. 정신 +3"; } }
      ] },

    { id: "ch1x_ppl_sy_friends", extra: true, act: 4, minDay: 96, place: "cafe", card: "date",
      reqFlags: ["c1_sy_dating"], when: noSyBreak,
      titleKo: "서윤 친구들",
      descKo: "서윤 친구 생일 모임에 같이 가자고 한다. 브런치 카페, 한 사람에 2만 8천 원. 선물 돈은 따로 1만 원씩 걷는단다. \"다들 너 보고 싶대.\" 통장 잔고가 떠오른다.",
      choices: [
        { labelKo: "같이 간다 (₩38,000, AP 3)", reqCash: 38000, cash: -38000, ap: 3,
          fx: function (s) { if ((s.hygiene || 0) < 40 && rand() < 0.6) { men(s, -6); return "친구 하나가 내 소매 보풀을 보고 웃었다. 별 뜻 없었을 거다. 나는 별 뜻이 생겼다. 정신 -6"; } if (rand() < 0.65) { men(s, 10); rep(1); return "다들 서윤 얘기만 하다가 내 얘기도 물었다. 서윤이 테이블 밑으로 손을 잡았다. 정신 +10, 평판 +1"; } men(s, -3); return "대화가 회사 얘기로만 돌았다. 나는 빵만 잘랐다. 정신 -3"; } },
        { labelKo: "선물 돈만 보내고 빠진다 (₩10,000, 정신 -2)", reqCash: 10000, cash: -10000, men: -2,
          msgKo: "서윤이 케이크 사진을 보냈다. '다음엔 꼭 와.' 단체 사진에 내 자리만 비어 있는 것 같아 괜히 오래 봤다. 정신 -2" },
        { labelKo: "형편대로 빠지고 둘이 저녁 산다 (₩20,000)", reqCash: 20000, cash: -20000, integ: 1,
          fx: function (s) { if (rand() < p(0.5, (s.mental || 0) >= 50 ? 0.1 : -0.1)) { men(s, 7); return "\"솔직히 2만 8천은 나도 비싸.\" 서윤이 웃으며 김치찌개를 골랐다. 남은 돈으로 서윤 친구 선물 쪽지를 같이 썼다. 정신 +7"; } men(s, -5); return "저녁 내내 서윤 휴대폰에 모임 사진이 올라왔다. 서윤은 자꾸 화면을 내려다봤다. 찌개가 식었다. 정신 -5"; } }
      ] },

    { id: "ch1x_ppl_pumasi", extra: true, act: 4, minDay: 104, place: "community", card: "community",
      titleKo: "품앗이 게시판",
      descKo: "설 지나고 주민센터에 '동네 품앗이' 게시판이 생겼다. 도움 한 시간에 도장 하나, 도장 다섯 개면 다른 사람 도움 한 시간. 오늘 붙은 쪽지는 세 장이다.",
      choices: [
        { labelKo: "할아버지 컴퓨터 봐 드리기 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < p(0.3, ((s.knowledge || {}).it || 0) * 0.06)) { men(s, 6); rep(2); return "업데이트가 멈춰 있었을 뿐이었다. 손주 사진이 다시 떴다. 할아버지가 도장을 두 개 찍어 줬다. 정신 +6, 평판 +2"; } men(s, -5); rep(-1); return "이것저것 누르다 바탕화면 아이콘이 다 사라졌다. 할아버지가 \"원래대로만\" 했다. 정신 -5, 평판 -1"; } },
        { labelKo: "옥탑방 짐 나르기 (AP 3, 체력 -12)", ap: 3, stam: -12,
          fx: function (s) { if ((s.stamina || 0) < 40 && rand() < 0.6) { stam(s, -8); return "계단 네 층째에서 다리가 풀렸다. 장롱 모서리에 정강이를 찍었다. 체력 -8"; } stam(s, 6); rep(1); return "아주머니가 설에 남은 떡을 한 접시 내왔다. 도장 하나. 체력 +6, 평판 +1"; } },
        { labelKo: "구청 서류 대신 써 드리기 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.03)) { men(s, 5); judg(s, 1); rep(1); return "빠진 칸 하나를 찾아냈다. 지난번엔 그 칸 때문에 반려됐단다. 정신 +5, 판단 +1, 평판 +1"; } men(s, -4); rep(-2); return "주소를 옛 주소로 적었다. 할머니가 구청을 한 번 더 다녀와야 한단다. 정신 -4, 평판 -2"; } },
        { labelKo: "병원 같이 간 아저씨 일 (AP 2, 체력 -6)", ap: 2, stam: -6,
          req: function (s) { return has(s, "c1x_ppl_guardian_went"); },
          fx: function (s) { if (rand() < 0.75) { men(s, 6); rep(2); return "쪽지 주인은 그때 그 아저씨였다. '형광등이랑 냉장고.' 둘 다 끝내자 도장 두 개, 그리고 미뤄 둔 국밥 한 그릇. 정신 +6, 평판 +2"; } men(s, -2); return "가 보니 아저씨 아들이 올라와 벌써 다 해 놨다. 도장 대신 귤 세 개를 받았다. 계단만 오르내렸다. 정신 -2"; } }
      ] },

    // ───────── 뒤따르는 사건 ─────────
    { id: "ch1x_ppl_mom_address", extra: true, act: 2, minDay: 33, card: "parents",
      reqFlags: ["c1x_ppl_mom_cover"],
      titleKo: "주소 찍어 줘",
      descKo: "엄마 문자. '반찬 보내려는데 주소를 몰라서. 원룸 주소 찍어 줘.' 김치에 멸치볶음, 내복까지 싸 놨단다. 엄마가 아는 그 원룸은 나한테 없다.",
      choices: [
        { labelKo: "지금 사는 곳 주소를 보낸다 (정신 -5)", men: -5,
          fx: function (s) { var ask = s.housingId === "goshiwon" ? "\"고시원이 뭐야. 원룸이라며.\"" : s.housingId === "oneroom" ? "\"여기 동네가 왜 이래. 처음 말한 데가 아니잖아.\"" : "\"주민센터로 보내라는 게 무슨 소리야.\""; if (rand() < 0.5) { men(s, -5); stam(s, 10); return "엄마한테 바로 전화가 왔다. " + ask + " 나는 듣고만 있었다. 상자는 사흘 뒤 왔다. 정신 -5, 체력 +10"; } stam(s, 10); if (s.housingId === "goshiwon") { tr(s, "npc_goshiwon_mgr", 2); return "엄마는 아무것도 묻지 않았다. 상자는 박씨가 받아 사무실에 들여놨다. \"어머니가 김치를 잘 담그시네.\" 체력 +10, 총무 신뢰 +2"; } return "엄마는 아무것도 묻지 않았다. 상자 안 쪽지에 '방 좁아도 밥은 해 먹어'. 체력 +10"; } },
        { labelKo: "편의점 택배로 받는다 (₩3,000, AP 2)", reqCash: 3000, cash: -3000, ap: 2, integ: -1, stam: 10, men: -2,
          msgKo: "편의점 이름으로 받았다. 김치 국물이 새서 점원이 코를 막았다. 반찬은 무사했다(체력 +10). 엄마는 원룸 앞 편의점인 줄 안다. 그 생각에 정신 -2" },
        { labelKo: "보내지 말라고, 잘 먹는다고 한다 (정신 -4)", men: -4,
          fx: function (s) { if (rand() < 0.45) { cash(s, 50000); men(s, -3); return "'그럼 이걸로 사 먹어.' 5만 원이 들어왔다. 엄마 반찬보다 무거웠다. +₩50,000, 정신 -3"; } men(s, -4); return "'알았어.' 엄마 답장이 짧았다. 싸 놓은 반찬은 형네로 갔단다. 정신 -4"; } }
      ] },

    { id: "ch1x_ppl_letters_grandma", extra: true, act: 2, minDay: 35, card: "neighbor",
      reqFlags: ["c1x_ppl_letters_back"],
      titleKo: "영감님 공구 상자",
      descKo: "윗골목 할머니가 고물상까지 찾아왔다. \"편지 갖다준 총각 맞지?\" 영감님이 쓰던 공구 상자랑 라디오를 치워 달란다. 팔든 쓰든 알아서 하라고.",
      choices: [
        { labelKo: "김 사장에게 팔아 드린다 (AP 3, 체력 -6)", ap: 3, stam: -6,
          fx: function (s) { var r = rand(), t = ((s.trust || {}).npc_scrap_boss || 0); if (r < p(0.1, t >= 25 ? 0.3 : 0)) { men(s, 10); rep(2); return "김 사장이 공구를 하나하나 보더니 6만 원을 쳐 줬다. 할머니가 봉투를 내 손에 다시 쥐여 주려 했다. 끝까지 사양했다. 정신 +10, 평판 +2"; } if (r < 0.7) { men(s, 4); return "녹슨 게 많아 2만 5천 원. 할머니는 \"그것도 돈이지\" 하고 웃었다. 정신 +4"; } men(s, -4); return "\"이건 고철값이야.\" 8천 원. 할머니 앞에서 봉투를 내밀기가 민망했다. 할머니는 그래도 받았다. 정신 -4"; } },
        { labelKo: "공구는 내가 쓰고 값을 쳐 드린다 (₩20,000)", reqCash: 20000, cash: -20000,
          fx: function (s) { if (rand() < 0.55) { cash(s, 35000); return "공구 상자 덕에 김 사장이 맡기는 분해 일을 하나 더 받았다. +₩35,000"; } men(s, -3); return "열어 보니 반은 녹이 슬어 안 움직였다. 할머니한테는 말하지 않았다. 정신 -3"; } },
        { labelKo: "할머니 뜻대로 받아서 판다 (+₩30,000)", cash: 30000,
          fx: function (s) { if (rand() < 0.4) { rep(-3); men(s, -4); return "며칠 뒤 골목 슈퍼에서 들었다. \"할머니 물건 팔아 챙겼다며.\" 평판 -3, 정신 -4"; } men(s, 2); return "할머니는 라디오만 다시 달라고 했다. 영감님이 매일 아침 켜던 거란다. 정신 +2"; } }
      ] },

    { id: "ch1x_ppl_groupchat", extra: true, act: 3, minDay: 63, card: "holiday",
      reqFlags: ["c1x_ppl_classmate"], when: function (s) { return (s.day || 0) <= 70; },
      titleKo: "동창 단톡방",
      descKo: function (s) { return "고등학교 단톡방이 새해 인사로 시끄럽다. 1월 셋째 주 토요일 모임, 회비 3만 원. 민재가 나를 콕 집는다. \"너도 와라.\"" + (has(s, "c1x_ppl_bluffed") ? " 다들 내가 회사 잘 다니는 줄 안다." : " 다들 내 사정을 대충 안다."); },
      choices: [
        { labelKo: "가서 얼굴 본다 (₩30,000, AP 3)", reqCash: 30000, cash: -30000, ap: 3,
          fx: function (s) { var bluff = has(s, "c1x_ppl_bluffed"); if (rand() < (bluff ? 0.55 : 0.3)) { men(s, -8); return bluff ? "\"무슨 회사?\" \"연봉은?\" 질문이 계속 왔다. 대답이 점점 길어졌다. 정신 -8" : "다들 연봉 얘기만 했다. 내 차례가 오기 전에 화장실에 갔다. 정신 -8"; } men(s, 9); judg(s, 1); return "한 친구가 자기 회사 물류 쪽 단기 자리 얘기를 꺼냈다. 번호를 받았다. 오랜만에 실컷 웃었다. 정신 +9, 판단 +1"; } },
        { labelKo: "회비만 보내고 빠진다 (₩30,000)", reqCash: 30000, cash: -30000, rep: 1,
          msgKo: "모임 사진이 열두 장 올라왔다. 내 회비로 산 케이크도 있었다. 민재가 '회비 낸 사람은 다음에 밥 한 번 공짜'라고 적었다. 평판 +1" },
        { labelKo: "단톡방을 조용히 나간다 (정신 -4)", men: -4,
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.006)) { men(s, 5); return "민재한테 개인 문자가 왔다. '무슨 일 있냐. 밥 한번 먹자.' 정신 +5"; } men(s, -4); return "나간 지 사흘이 지나도 아무도 묻지 않았다. 정신 -4"; } }
      ] },

    { id: "ch1x_ppl_book_repay", extra: true, act: 4, minDay: 92, card: "money",
      reqFlags: ["c1x_ppl_book_owed"],
      titleKo: "얇은 봉투",
      descKo: "동수가 리어카를 세우고 봉투를 내민다. \"책값. 늦었지.\" 만 원짜리 한 장에 나머지는 천 원짜리와 동전이다. 다 세면 2만 2천 원. 동수 운동화 뒤축이 내 것보다 더 닳았다.",
      choices: [
        { labelKo: "다 받는다 (+₩22,000, 정신 -3)", cash: 22000, men: -3,
          msgKo: "동수가 동전까지 내 손바닥에 쏟았다. \"이제 빚 없다.\" 돈은 맞았다. 돌아서는 동수 운동화 뒤축이 자꾸 눈에 밟혔다. 정신 -3" },
        { labelKo: "만 원만 받고 나머진 됐다고 한다 (+₩10,000)", cash: 10000,
          fx: function (s) { if (rand() < p(0.45, has(s, "c1_dongsu_close") ? 0.25 : 0)) { men(s, 6); return "동수가 남은 돈으로 붕어빵 두 봉지를 사 와서 하나를 내 품에 넣었다. \"그럼 이걸로 퉁.\" 정신 +6"; } men(s, -5); return "동수 얼굴이 굳었다. \"형한테 신세 지기 싫어.\" 동전을 리어카 위에 내려놓고 갔다. 정신 -5"; } },
        { labelKo: "봉투째 돌려준다 (정신 -2)", men: -2, integ: 1,
          fx: function (s) { if (rand() < p(0.4, (s.mental || 0) >= 50 ? 0.15 : 0)) { men(s, 8); return "동수가 한참 봉투를 보다가 웃었다. \"그럼 봄에 장사 잘되면 밥 한 번.\" 정신 +8"; } cash(s, 22000); men(s, -4); return "동수는 봉투를 내 주머니에 도로 쑤셔 넣고 리어카를 끌고 갔다. 돈은 받은 셈인데 말은 못 섞었다. +₩22,000, 정신 -4"; } }
      ] },

    { id: "ch1x_ppl_dongsu_tteokguk", extra: true, act: 3, minDay: 62, card: "food",
      reqFlags: ["c1x_ppl_dongsu_spat"], when: function (s) { return (s.day || 0) <= 70; },
      titleKo: "떡국 두 그릇",
      descKo: "목도리 일 뒤로 동수랑 한 달 가까이 데면데면했다. 새해 첫 주, 동수 문자. '떡국 먹자. 내가 산다.' 시장 분식집, 한 그릇에 7천 원.",
      choices: [
        { labelKo: "가서 내가 산다고 우긴다 (₩14,000)", reqCash: 14000, cash: -14000, stam: 8,
          fx: function (s) { if (rand() < 0.5) { men(s, 10); return "\"그럼 다음 건 내 거다.\" 동수가 계란 지단을 내 그릇에 덜었다. 국물까지 다 마셨다. 체력 +8, 정신 +10"; } men(s, -3); return "\"내가 산다니까.\" 동수가 숟가락을 내려놨다. 사과하러 온 자리였는데 또 어긋났다. 떡국만 배에 찼다. 체력 +8, 정신 -3"; } },
        { labelKo: "가서 얻어먹는다 (AP 2)", ap: 2, stam: 8,
          fx: function (s) { if (has(s, "c1_dongsu_stall_ok") || rand() < 0.35) { men(s, 8); return "동수가 요즘 장사 괜찮다며 만두도 시켰다. \"목도리 값.\" 체력 +8, 정신 +8"; } men(s, -4); return "계산할 때 동수가 동전까지 세는 걸 봤다. 떡국은 뜨거웠고 목에 걸렸다. 체력 +8, 정신 -4"; } },
        { labelKo: "바쁘다고 다음에 하자 (정신 -5)", men: -5,
          fx: function (s) { if (rand() < p(0.45, (s.mental || 0) >= 50 ? 0.1 : 0)) { men(s, 8); stam(s, 3); return "다음 날 내 자리에 새 목도리가 놓여 있었다. 쪽지 대신 가격표 뒤에 삐뚤빼뚤한 글씨로 \"형\". 정신 +8, 체력 +3"; } men(s, -3); return "동수 답은 '그래' 한 글자였다. 정신 -3"; } }
      ] }
  );
})();
