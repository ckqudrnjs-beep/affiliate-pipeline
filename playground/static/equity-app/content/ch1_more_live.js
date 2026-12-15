// 인생 모드 1장 「스물다섯, 바닥」 곁가지 사건: 먹고 자고 씻고 버티기
// 1막은 길바닥 생활, 2막부터는 고시원 살림. 새 플래그는 c1x_live_ 로 시작한다.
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
  var mgr = function (s) { return (s.trust && s.trust.npc_goshiwon_mgr) || 0; };

  CH1.events.push(
    // ───────── 1막: 길바닥 ─────────
    { id: "ch1x_live_charge", extra: true, act: 1, minDay: 2, place: "community", card: "community",
      when: function (s) { return s.housingId === "street_box"; },
      titleKo: "충전함 앞 30분",
      descKo: "주민센터 로비 휴대폰 충전함. 칸은 넷, 한 칸에 30분. 배터리는 4%다. 오늘 인력사무소 문자가 올지도 모르는데 칸은 다 찼고, 앞에 두 사람이 서 있다.",
      choices: [
        { labelKo: "로비에서 줄 서서 기다린다 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < 0.7) { stam(s, 4); men(s, 2); return "난방 도는 로비에서 30분, 58%. 신문도 처음부터 끝까지 읽었다. 체력 +4, 정신 +2"; } men(s, -4); setF(s, "c1x_live_phone_off"); return "내 차례 직전에 점심시간이라며 로비 불이 꺼졌다. 충전함도 같이 꺼졌다. 정신 -4"; } },
        { labelKo: "편의점 음료 사고 충전 부탁 (₩2,500)", reqCash: 2500, cash: -2500,
          fx: function (s) { if ((s.hygiene || 0) >= 60) { cash(s, 7500); stam(s, -3); return "사장이 내 얼굴을 보더니 \"안에서 꽂아요\" 하며 창고로 불렀다. 충전하는 동안 음료 상자 내리는 걸 거들었다. 사장이 캔커피 값에 오천 원을 얹어 돌려줬다 (+₩7,500). 허리는 좀 뻐근했다. 체력 -3"; } var no = (s.hygiene || 0) < 35 ? 0.5 : 0.15; if (rand() < no) { men(s, -3); setF(s, "c1x_live_phone_off"); return "사장이 내 소매를 한 번 보더니 \"여긴 콘센트 안 돼요.\" 캔커피만 들고 나왔다. 정신 -3"; } return "사장이 계산대 옆에 꽂아 줬다. 캔커피를 아껴 마시는 동안 37%."; } },
        { labelKo: "꺼 두고 배터리를 아낀다 (정신 -3)", men: -3,
          fx: function (s) { if (rand() < 0.6) { setF(s, "c1x_live_phone_off"); return "전원을 껐다. 주머니 속 휴대폰이 돌멩이 같았다."; } return "밤에 잠깐 켜 보니 온 문자는 없었다. 하루 종일 괜히 졸였다."; } }
      ] },

    { id: "ch1x_live_missed_calls", extra: true, act: 1, minDay: 5, card: "work", reqFlags: ["c1x_live_phone_off"],
      titleKo: "부재중 세 통",
      descKo: "휴대폰을 켜자 같은 번호로 부재중 세 통. 인력사무소다. 문자도 하나 와 있다. '내일 새벽 현장 가능하면 회신 바람.' 보낸 시각은 어제 오후 네 시.",
      choices: [
        { labelKo: "배터리가 나갔었다고 그대로 말한다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.35, (s.reputation || 0) * 0.02)) { men(s, 5); return "실장이 한숨을 쉬었다. \"그럼 모레 와요. 전화 좀 켜 두고.\" 정신 +5"; } men(s, -5); return "\"전화 안 되는 사람은 못 써요.\" 3초 만에 끊겼다. 정신 -5"; } },
        { labelKo: "다른 현장에 있었다고 둘러댄다 (AP 1)", ap: 1, integ: -1,
          fx: function (s) { if (rand() < p(0.4, -(s.reputation || 0) * 0.01)) { rep(-2); men(s, -5); return "\"어느 현장? 그 동네 사무소는 다 우리랑 통하는데.\" 할 말이 없었다. 평판 -2, 정신 -5"; } cash(s, 45000); stam(s, -8); return "\"바쁜 사람이네.\" 다음 날 새벽 자재 정리 자리가 나왔다. 반나절 일하고 +₩45,000, 체력 -8"; } },
        { labelKo: "다음 자리는 언제 나는지 묻는다 (AP 1)", ap: 1, judg: 1,
          fx: function (s) { if (rand() < 0.5) { men(s, 2); return "\"목요일에 하나 있긴 한데.\" 실장이 내 번호 옆에 별표를 쳤다. 정신 +2, 판단 +1"; } men(s, -3); return "\"그건 그날 새벽에 알아요.\" 물어본 게 머쓱했다. 정신 -3, 판단 +1"; } }
      ] },

    { id: "ch1x_live_socks", extra: true, act: 1, minDay: 4, place: "market", card: "market",
      titleKo: "양말 세 켤레",
      descKo: "어제 비에 운동화가 젖었다. 양말은 신은 한 켤레뿐이다. 시장 좌판에 '양말 3켤레 ₩5,000'. 주머니엔 만 원 남짓. 옆 가게 앞엔 비닐봉지가 수북하다.",
      choices: [
        { labelKo: "세 켤레를 산다 (₩5,000)", reqCash: 5000, cash: -5000, hyg: 6, stam: 4,
          msgKo: "마른 양말을 신자 발이 내 발 같았다. 남은 두 켤레는 비닐에 싸서 가방 맨 밑에 넣었다. 위생 +6, 체력 +4" },
        { labelKo: "좌판 정리를 거들고 얻는다 (AP 3)", ap: 3,
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.03)) { hyg(s, 6); men(s, 3); return "아주머니가 두 켤레를 쥐여 줬다. \"내일도 지나가면 들러.\" 위생 +6, 정신 +3"; } hyg(s, 2); return "한 시간 박스를 날랐다. 받은 건 짝짝이 한 켤레. 위생 +2"; } },
        { labelKo: "비닐봉지를 덧신고 버틴다 (위생 -4)", hyg: -4,
          fx: function (s) { if (rand() < p(0.35, (40 - (s.hygiene || 0)) * 0.01)) { setF(s, "c1x_live_foot_sore"); stam(s, -3); return "발은 안 젖었다. 대신 밤새 땀이 찼다. 발가락 사이가 허옇게 불었다. 체력 -3"; } return "비닐이 걸을 때마다 바스락거렸다. 그래도 발은 마른 채였다. 오천 원은 주머니에 남았다."; } }
      ] },

    { id: "ch1x_live_foot", extra: true, act: 1, minDay: 9, card: "health", reqFlags: ["c1x_live_foot_sore"],
      when: function (s) { return s.housingId === "street_box"; },
      titleKo: "마지막 번호표",
      descKo: "발가락 사이가 갈라져 걸을 때마다 쓰라리다. 보건소 무료 진료 마지막 번호표가 내 손에 있다. 의자 끝에 옆 박스 자리 최씨 아저씨가 앉아 있다. 한발 늦었다. 양말 위로 본 아저씨 발등은 내 것보다 두 배는 부었다.",
      choices: [
        { labelKo: "번호대로 내가 진료받는다 (AP 3, 정신 -3)", ap: 3, men: -3, stam: 6, hyg: 5,
          msgKo: "의사가 연고 샘플과 양말 두 켤레를 챙겨 줬다. \"발은 말려야 나아요.\" 나와 보니 의자 끝이 비어 있었다. 체력 +6, 위생 +5, 정신 -3" },
        { labelKo: "아저씨에게 번호표를 준다 (AP 1, 체력 -5)", ap: 1, stam: -5, setFlags: ["c1x_live_foot_gave"],
          fx: function (s) { if (rand() < 0.5) { men(s, 4); return "나온 아저씨가 받은 연고를 반 짜서 내 손바닥에 덜어 줬다. \"신세 졌네.\" 정신 +4"; } return "아저씨는 고개만 까딱하고 들어갔다. 내 발은 그날 밤에도 쓰라렸다."; } },
        { labelKo: "둘 다 봐 달라고 조른다 (AP 4)", ap: 4,
          fx: function (s) { if (rand() < p(0.35, ((s.hygiene || 0) - 40) * 0.01 + (s.reputation || 0) * 0.01)) { stam(s, 5); hyg(s, 3); setF(s, "c1x_live_foot_gave"); return "간호사가 한숨을 쉬더니 마감 뒤에 둘을 한꺼번에 불렀다. 아저씨가 나가면서 내 어깨를 두 번 두드렸다. 체력 +5, 위생 +3"; } men(s, -5); rep(-1); return "\"다른 분들도 다 기다렸어요.\" 뒷줄 눈총 속에 둘 다 내일 다시 오라는 말만 들었다. 정신 -5, 평판 -1"; } }
      ] },

    { id: "ch1x_live_bag", extra: true, act: 1, minDay: 6, place: "park", card: "park",
      when: function (s) { return s.housingId === "street_box"; },
      titleKo: "가방을 어디 둘까",
      descKo: "짐 가방을 메고 상담 창구에 갈 순 없다. 지하철역 보관함은 하루 ₩2,000. 공원 화장실 뒤 수풀엔 누가 봐도 모를 틈이 있다. 청소 아저씨가 아침마다 그 길을 돈다.",
      choices: [
        { labelKo: "역 보관함에 넣는다 (₩2,000, AP 1)", reqCash: 2000, cash: -2000, ap: 1, men: 3,
          msgKo: "열쇠 하나만 주머니에 넣고 걸었다. 어깨가 가벼우니 창구에서도 허리가 펴졌다(정신 +3)." },
        { labelKo: "수풀 틈에 숨겨 두고 맨몸으로 간다",
          fx: function (s) { if (rand() < p(0.35, -(s.judgment || 0) * 0.02)) { men(s, -8); hyg(s, -5); return "돌아오니 지퍼가 열려 있었다. 내복 한 벌과 충전기가 없다. 정신 -8, 위생 -5"; } return "가방은 있던 자리에 있었다. 낙엽 몇 장이 더 얹혀 있었다."; } }
      ] },

    { id: "ch1x_live_cut", extra: true, act: 1, minDay: 8, place: "hospital", card: "health",
      titleKo: "손바닥의 철사",
      descKo: "박스를 접다 묶음 철사에 손바닥이 찢겼다. 피는 멎었는데 살이 벌어져 있다. 무료 진료소는 줄이 길다. 약국 밴드는 ₩3,000. 접던 박스는 아직 반이 남았다.",
      choices: [
        { labelKo: "무료 진료소 줄을 선다 (AP 3)", ap: 3, stam: 3,
          msgKo: "세 시간 기다려 간호사가 세 바늘 꿰매 줬다. \"파상풍 주사는 언제 맞았어요?\" 기억이 안 났다. 남은 박스는 내일 접는다. 체력 +3" },
        { labelKo: "약국 밴드와 소독약 (₩3,000)", reqCash: 3000, cash: -3000,
          fx: function (s) { if (rand() < p(0.25, (40 - (s.hygiene || 0)) * 0.01)) { stam(s, -8); men(s, -3); return "이틀 뒤 상처 둘레가 벌겋게 부었다. 결국 진료소에 갔다. 체력 -8, 정신 -3"; } return "밴드를 두 번 갈았다. 딱지가 앉았다."; } },
        { labelKo: "손수건으로 싸매고 마저 접는다 (위생 -3)", hyg: -3,
          fx: function (s) { cash(s, 6000); if (rand() < p(0.4, (40 - (s.hygiene || 0)) * 0.01)) { stam(s, -12); men(s, -4); return "박스 값은 받았다. 밤새 손이 화끈거려 못 잤다. +₩6,000, 체력 -12, 정신 -4"; } return "박스 값을 받았다. 흉은 남겠지만 아물었다. +₩6,000"; } }
      ] },

    { id: "ch1x_live_windbreak", extra: true, act: 1, minDay: 12, place: "home", card: "crisis_cold",
      when: function (s) { return s.housingId === "street_box"; },
      titleKo: "박스집 바람막이",
      descKo: "밤 기온이 영하로 내려가기 시작했다. 박스 틈으로 바람이 칼처럼 든다. 철물점 은박 돗자리는 ₩6,000. 시장 뒤엔 생선 상자로 쓰던 스티로폼이 쌓여 있다.",
      choices: [
        { labelKo: "은박 돗자리를 산다 (₩6,000)", reqCash: 6000, cash: -6000, stam: 6, men: -1,
          msgKo: "바닥에서 올라오던 냉기가 반은 줄었다. 체력 +6. 뒤척일 때마다 바스락 소리에 옆자리 아저씨가 투덜대서 정신 -1" },
        { labelKo: "스티로폼을 주워 온다 (AP 2, 위생 -5)", ap: 2, hyg: -5,
          fx: function (s) { if (rand() < p(0.45, (s.judgment || 0) * 0.02)) { stam(s, 10); return "냄새 덜 나는 놈으로 골라 두 겹 깔았다. 바닥이 꽤 따뜻했다. 체력 +10"; } men(s, -4); stam(s, -3); return "비린내가 박스에 배었다. 밤새 고양이가 기웃거렸고 바닥은 여전히 찼다. 정신 -4, 체력 -3"; } },
        { labelKo: "최씨 단열재 (AP 1, 위생 -3, 번호표 준 사이)", ap: 1, hyg: -3, stam: 8,
          req: function (s) { return has(s, "c1x_live_foot_gave"); },
          msgKo: "보건소 일을 기억한 아저씨가 자기 박스 뒤에서 은박 단열재를 반 장 잘라 줬다. 먼지가 풀풀 났지만 바닥 냉기가 확 줄었다. 체력 +8, 위생 -3" }
      ] },

    // ───────── 2막: 고시원 살림 ─────────
    { id: "ch1x_live_fridge", extra: true, act: 2, minDay: 33, place: "home", card: "housing",
      when: function (s) { return s.housingId === "goshiwon"; },
      titleKo: "공용 냉장고 반찬",
      descKo: "공용 냉장고에 넣어 둔 멸치볶음 통이 비었다. 뚜껑엔 내가 쓴 '304'. 사흘 전엔 계란 두 알이 없어졌다. 냉장고 문엔 박씨 글씨로 '남의 음식 손대지 마시오'.",
      choices: [
        { labelKo: "총무 박씨에게 말한다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.3, mgr(s) * 0.01)) { men(s, 6); tr(s, "npc_goshiwon_mgr", 2); return "박씨가 복도 카메라를 돌려 봤다. 다음 날 305호가 멸치볶음 한 통을 사 들고 왔다. 정신 +6, 총무 신뢰 +2"; } men(s, -3); return "\"증거 없으면 나도 어쩔 수가 없어.\" 쪽지가 한 장 더 붙고 끝났다. 정신 -3"; } },
        { labelKo: "통에 쪽지를 써 붙인다 (정신 -2)", men: -2,
          fx: function (s) { if (rand() < 0.45) { stam(s, 3); return "이틀 뒤 통 옆에 계란 두 알과 '미안해요' 쪽지가 있었다. 체력 +3"; } men(s, -3); return "쪽지 밑에 누가 볼펜으로 '치사하게'라고 적었다. 정신 -3"; } },
        { labelKo: "냉장고를 안 쓰기로 한다 (체력 -4)", stam: -4,
          fx: function (s) { if (rand() < 0.35) { hyg(s, -3); return "창틀에 둔 김치가 밤새 얼었다 녹았다. 시큼해졌다. 위생 -3"; } men(s, 2); return "라면과 김으로 버텼다. 적어도 화날 일은 없었다. 정신 +2"; } }
      ] },

    { id: "ch1x_live_scaling", extra: true, act: 2, minDay: 36, place: "hospital", card: "health",
      titleKo: "잇몸에서 피",
      descKo: "양치할 때마다 세면대가 분홍색이다. 동네 치과 스케일링은 건강보험으로 ₩16,000. 보건소 게시판엔 '치위생과 실습 환자 모집. 무료. 오전 9시~오후 1시. 학생들이 둘러서서 봅니다.'",
      choices: [
        { labelKo: "치과에서 받는다 (₩16,000, AP 2)", reqCash: 16000, cash: -16000, ap: 2, hyg: 8, men: 2,
          msgKo: "십오 분 만에 끝났다. 이가 시렸지만 거울 속 잇몸이 덜 붉었다. 위생 +8, 정신 +2" },
        { labelKo: "실습 환자로 앉는다 (AP 4, 정신 -3)", ap: 4, men: -3, hyg: 10,
          fx: function (s) { if (rand() < p(0.45, -((s.hygiene || 0) - 40) * 0.01)) { men(s, -4); return "교수가 내 어금니 사진을 화면에 띄웠다. \"관리 안 된 잇몸은 이렇습니다.\" 학생 열 명이 고개를 끄덕이며 받아 적었다. 입을 벌린 채라 웃을 수도 없었다. 위생 +10, 정신 -7"; } stam(s, 2); return "학생 둘이 네 시간 동안 조심조심 긁었다. 끝나고 칫솔 세트와 불소 도포까지 받았다. 위생 +10, 체력 +2, 정신 -3"; } }
      ] },

    { id: "ch1x_live_phone_bill", extra: true, act: 2, minDay: 40, place: "community", card: "money",
      when: function (s) { return s.housingId !== "street_box"; },
      titleKo: "발신 정지 예고",
      descKo: "통신사 문자. '2개월 미납 ₩76,400, 15일 발신 정지 예정.' 지난달 데이터 추가가 컸다. 주민센터 게시판엔 '저소득층 통신비 감면 신청 안내'가 붙어 있다.",
      choices: [
        { labelKo: "밀린 요금을 다 낸다 (₩76,400)", reqCash: 76400, cash: -76400, cred: 5, men: 4,
          msgKo: "편의점 단말기에 번호를 찍고 영수증을 받았다. 정지 문자가 멎으니 연락 걱정 하나가 줄었다. 신용 +5, 정신 +4" },
        { labelKo: "감면 신청 서류를 챙긴다 (AP 3)", ap: 3,
          fx: function (s) { var b = (has(s, "c1_id_done") ? 0.2 : 0) + (has(s, "c1_aid_info") ? 0.2 : 0); if (rand() < p(0.25, b)) { if (s.cash >= 38200) { cash(s, -38200); men(s, 5); return "담당자가 확인서를 떼 줬다. 다음 달부터 요금이 ₩11,000 깎인다. 밀린 건 반만 먼저 냈다. -₩38,200, 정신 +5"; } cred(s, -5); men(s, 2); return "감면 확인서는 받았다. 그런데 밀린 반을 먼저 낼 돈이 없었다. 확인서를 쥔 채 연체가 하루하루 굴렀다. 신용 -5, 정신 +2"; } men(s, -4); return "\"소득 확인이 아직 안 돼서요.\" 서류만 한 뭉치 받아 왔다. 정신 -4"; } },
        { labelKo: "일부만 내고 분할을 부탁한다 (₩30,000)", reqCash: 30000, cash: -30000,
          fx: function (s) { if (rand() < p(0.5, ((s.credit || 0) - 500) * 0.002)) { men(s, 3); return "상담원이 남은 돈을 석 달로 나눠 줬다. 숨통이 트였다. 정신 +3"; } cred(s, -8); men(s, -3); return "\"분할은 어렵습니다.\" 한 달 뒤 남은 요금에 연체 가산금이 붙었다. 신용 -8, 정신 -3"; } }
      ] },

    { id: "ch1x_live_padding", extra: true, act: 2, minDay: 44, place: "market", card: "market",
      when: function (s) { return !has(s, "c1x_ppl_padding_got"); },
      titleKo: "이월 패딩",
      descKo: "얇은 점퍼로 12월을 넘기긴 무리다. 시장 옷가게에 작년 이월 패딩 ₩39,000. 구제 가게 행거엔 ₩12,000짜리 롱패딩이 걸려 있다. 소매 끝이 반질반질하다.",
      choices: [
        { labelKo: "이월 패딩을 산다 (₩39,000)", reqCash: 39000, cash: -39000, stam: 6,
          fx: function (s) { if (rand() < 0.25) { men(s, -4); return "집에 와 보니 지퍼가 중간에서 걸린다. \"이월이라 교환은 안 돼요.\" 체력 +6, 정신 -4"; } men(s, 4); return "어깨가 따뜻하니 허리가 펴졌다. 체력 +6, 정신 +4"; } },
        { labelKo: "구제 롱패딩을 고른다 (₩12,000)", reqCash: 12000, cash: -12000,
          fx: function (s) { var r = rand(), j = (s.judgment || 0); if (r < p(0.12, j * 0.015)) { stam(s, 12); men(s, 4); return "행거 맨 끝에서 오리털 80% 라벨이 붙은 걸 찾았다. 주인이 \"그건 잘못 걸렸네\" 하면서도 값은 그대로 받았다. 이 겨울 제일 잘 쓴 만이천 원. 체력 +12, 정신 +4"; } if (r < p(0.45, j * 0.03)) { stam(s, 6); return "솜이 빵빵한 놈을 골랐다. 세탁소 꼬리표까지 붙어 있었다. 체력 +6"; } cash(s, -4000); hyg(s, -4); return "겨드랑이 솔기가 터졌고 퀴퀴했다. 빨래방에 더 들었다. -₩4,000, 위생 -4"; } },
        { labelKo: "있는 옷을 겹쳐 입는다 (체력 -5)", stam: -5,
          fx: function (s) { if (rand() < p(0.4, (40 - (s.hygiene || 0)) * 0.01)) { rep(-2); return "내복에 티 셋, 그 위에 점퍼. 상담 창구에서 \"좀 답답해 보이시네요\" 소리를 들었다. 평판 -2"; } return "몸이 둔했다. 계단 오를 때마다 겨드랑이가 끼었지만 아무도 눈치채지 않았다."; } }
      ] },

    { id: "ch1x_live_spring", extra: true, act: 2, minDay: 48, place: "park", card: "park",
      when: function (s) { return s.housingId === "goshiwon"; },
      titleKo: "약수터 계단",
      descKo: "고시원 정수기 물에서 쇠 맛이 난다. 필터를 반년째 안 갈았다는 말이 돈다. 공원 뒷산 약수터 줄에서 내 앞 어르신이 20리터 통 두 개를 놓고 허리를 짚는다. \"총각, 위까지 하나만 들어 줄래?\" 위는 계단 이백 개다.",
      choices: [
        { labelKo: "두 통 다 들어 드린다 (AP 2, 체력 -10)", ap: 2, stam: -10, men: 4, setFlags: ["c1x_live_spring_elder"],
          msgKo: "계단 중간에 두 번 쉬었다. 꼭대기에서 어르신이 이름을 묻고 수첩에 적었다. 내 통엔 어르신이 먼저 물을 받아 줬다. 정신 +4" },
        { labelKo: "내 통만 채우고 내려온다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < 0.3) { men(s, -4); return "내 차례에 보니 표지판에 '수질 검사 부적합'. 빈 통으로 내려오다 통 하나를 끌고 한 칸씩 오르는 어르신과 눈이 마주쳤다. 정신 -4"; } stam(s, 4); men(s, -2); return "물은 달았다. 계단 중간쯤 돌아보니 어르신이 통 하나를 끌고 한 칸씩 올라오고 있었다. 체력 +4, 정신 -2"; } },
        { labelKo: "박씨에게 필터 얘기를 한다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.3, mgr(s) * 0.01)) { tr(s, "npc_goshiwon_mgr", 2); men(s, 3); return "\"내가 갈려고 했어.\" 그날 저녁 필터가 바뀌었다. 정신 +3, 총무 신뢰 +2"; } tr(s, "npc_goshiwon_mgr", -3); return "\"물맛은 원래 그래.\" 박씨 얼굴이 굳었다. 총무 신뢰 -3"; } }
      ] },

    // ───────── 3막: 한겨울 ─────────
    { id: "ch1x_live_washer", extra: true, act: 3, minDay: 62, place: "home", card: "housing",
      when: function (s) { return s.housingId === "goshiwon"; },
      titleKo: "세탁기 속 남의 빨래",
      descKo: "공용 세탁기는 다 돌았는데 40분째 아무도 안 꺼내 간다. 내 빨랫감은 일주일 치. 오늘 안 빨면 내일 입을 셔츠가 없다. 세탁기는 층에 한 대뿐이다.",
      choices: [
        { labelKo: "꺼내 두고 내 걸 돌린다 (AP 1, 정신 -3)", ap: 1, men: -3, hyg: 10, setFlags: ["c1x_live_washer_pulled"],
          fx: function (s) { if (rand() < 0.5) { return "꺼내다 양말 한 짝이 바닥 물기에 젖었다. 303호 빨래였다. 위생 +10"; } return "바구니에 반듯하게 개어 뒀다. 남의 속옷을 만진 손이 저녁까지 어색했다. 위생 +10"; } },
        { labelKo: "주인이 올 때까지 기다린다 (AP 3)", ap: 3, hyg: 10,
          fx: function (s) { if (rand() < p(0.4, mgr(s) * 0.01)) { men(s, 4); return "한 시간 반 만에 주인이 왔다. 미안하다며 섬유유연제를 한 컵 부어 줬다. 위생 +10, 정신 +4"; } men(s, -4); return "결국 밤 11시에 돌렸다. 탈수 소리에 누가 벽을 쳤다. 위생 +10, 정신 -4"; } }
      ] },

    { id: "ch1x_live_wall", extra: true, act: 3, minDay: 66, card: "neighbor", reqFlags: ["c1x_live_washer_pulled"],
      titleKo: "303호의 벽",
      descKo: "세탁기 일 이후로 303호가 밤마다 벽을 친다. 내가 문을 여닫을 때마다 두 번씩. 어젯밤엔 휴대폰 진동에도 쳤다. 잠이 며칠째 네 시간이다. 복도에서 마주치면 둘 다 눈을 피한다.",
      choices: [
        { labelKo: "빨래 꺼낸 건 나라고 사과한다 (AP 1, 정신 -3)", ap: 1, men: -3,
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.02)) { men(s, 9); return "303호가 문을 반만 열었다. \"그 양말 새 거였어요.\" 그 뒤로 벽은 조용해졌다. 정신 +9"; } men(s, -4); return "\"무슨 소리예요?\" 문이 닫혔다. 그날 밤에도 벽이 울렸다. 정신 -4"; } },
        { labelKo: "왜 벽을 치는지 대놓고 묻는다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.4, ((s.mental || 0) - 40) * 0.01)) { men(s, 5); stam(s, 4); return "303호는 새벽 네 시에 나가는 사람이었다. 첫차 타고 시장 김밥집 재료 손질. 저녁 아홉 시면 자야 한단다. \"문만 살살 닫아 줘요.\" 내가 모르던 사정이었다. 그날부터 둘 다 조용히 지냈다. 정신 +5, 체력 +4"; } men(s, -6); rep(-1); return "\"내가 언제요?\" 목소리가 복도에 울렸다. 문 몇 개가 열렸다 닫혔다. 정신 -6, 평판 -1"; } },
        { labelKo: "박씨에게 중재 부탁 (AP 1, 총무 신뢰 20 이상)", ap: 1,
          req: function (s) { return mgr(s) >= 20; },
          fx: function (s) { if (rand() < 0.7) { men(s, 7); tr(s, "npc_goshiwon_mgr", -2); return "박씨가 귤 한 봉지를 놓고 303호랑 나를 사무실에 앉혔다. 십 분 만에 끝났다. 대신 \"이번 한 번이야\" 소리를 들었다. 정신 +7, 총무 신뢰 -2"; } men(s, -4); return "박씨가 303호 편을 들었다. \"세탁기는 기다리는 거야.\" 틀린 말은 아니었다. 정신 -4"; } }
      ] },

    { id: "ch1x_live_heatpad", extra: true, act: 3, minDay: 64, place: "market", card: "market",
      when: function (s) { return s.housingId === "goshiwon"; },
      titleKo: "전기장판 한 장",
      descKo: "1월 들어 고시원 난방이 밤 12시면 꺼진다. 시장 전기용품 가게에 1인용 전기장판 ₩29,000. 고시원 입구엔 '전열기구 사용 금지, 적발 시 퇴실'이 붙어 있다.",
      choices: [
        { labelKo: "사서 몰래 쓴다 (₩29,000)", reqCash: 29000, cash: -29000, stam: 10, setFlags: ["c1x_live_heatpad_hidden"],
          msgKo: "선은 침대 밑으로 돌려 콘센트에 꽂았다. 새벽 세 시에도 등이 따뜻했다. 체력 +10. 복도에서 박씨 슬리퍼 소리가 날 때마다 귀가 섰다." },
        { labelKo: "박씨에게 허락을 구해 본다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.25, mgr(s) * 0.012)) { if (s.cash >= 34000) { cash(s, -34000); stam(s, 10); return "\"타이머 달린 걸로. 전기세 ₩5,000 더 내.\" 장판을 사 왔다. -₩34,000, 체력 +10"; } men(s, -2); return "허락은 받았는데 살 돈이 모자랐다. 정신 -2"; } stam(s, 3); return "\"규정은 규정이야.\" 대신 박씨가 두꺼운 담요 한 장을 빌려줬다. 체력 +3"; } },
        { labelKo: "핫팩 한 상자를 산다 (₩9,000)", reqCash: 9000, cash: -9000,
          fx: function (s) { if (rand() < 0.3) { stam(s, -3); return "새벽에 핫팩이 식자 오히려 더 추웠다. 체력 -3"; } stam(s, 4); return "배에 하나, 발치에 하나. 하루 두 개면 열흘은 간다. 체력 +4"; } }
      ] },

    { id: "ch1x_live_flu", extra: true, act: 3, minDay: 70, place: "hospital", card: "health",
      when: function (s) { return s.housingId === "goshiwon"; },
      titleKo: "301호의 기침",
      descKo: "독감 주의보. 의원 대기실 구석에 고시원 301호 학생이 패딩을 뒤집어쓰고 앉아 있다. 접수대에서 \"진료비 만이천 원이요\" 소리를 듣고 지갑을 뒤적이더니 그냥 일어선다. 나는 예방접종 ₩35,000을 맞으러 온 참이다.",
      choices: [
        { labelKo: "내 접종만 맞고 나온다 (₩35,000, AP 1)", reqCash: 35000, cash: -35000, ap: 1, stam: -2, men: -2,
          msgKo: "주사 맞고 나오니 학생은 의원 앞 계단에 앉아 있었다. 못 본 척 지나쳤다. 팔은 이틀 욱신거렸고 기침 소리는 덜 무서웠는데, 계단 쪽은 자꾸 생각났다. 체력 -2, 정신 -2" },
        { labelKo: "학생 진료비를 대신 낸다 (₩12,000)", reqCash: 12000, cash: -12000, setFlags: ["c1x_live_flu_301"],
          fx: function (s) { if (rand() < p(0.3, (50 - (s.stamina || 0)) * 0.005)) { stam(s, -14); men(s, -2); return "학생이 영수증 뒤에 '갚을게요 301'이라고 적어 줬다. 그 옆에서 순서를 기다린 탓인지 사흘 뒤 나도 열이 났다. 체력 -14, 정신 -2"; } men(s, 4); return "학생이 영수증 뒤에 '갚을게요 301'이라고 적어 줬다. 그 종이를 지갑에 넣었다. 정신 +4"; } },
        { labelKo: "둘 다 낸다 (₩47,000, AP 1)", reqCash: 47000, cash: -47000, ap: 1, stam: -2, men: 5, setFlags: ["c1x_live_flu_301"],
          msgKo: "접수대에 둘 몫을 같이 냈다. 학생이 영수증 뒤에 '갚을게요 301'이라고 적어 줬다. 이번 주는 라면이지만 복도 기침 소리가 덜 무서웠다. 체력 -2, 정신 +5" },
        { labelKo: "둘 다 접고 마스크만 산다 (₩3,000)", reqCash: 3000, cash: -3000,
          fx: function (s) { if (rand() < p(0.4, (50 - (s.stamina || 0)) * 0.006)) { if (s.cash < 14000) { stam(s, -24); men(s, -7); return "열이 올랐다. 진료비 만사천 원이 없어 해열제 두 알로 사흘을 누워 버텼다. 체력 -24, 정신 -7"; } cash(s, -14000); stam(s, -18); men(s, -5); return "열이 올랐다. 결국 그 의원에 다시 갔다. -₩14,000, 체력 -18, 정신 -5"; } men(s, 2); return "마스크 안이 갑갑했지만 기침 소리 속에서 끝까지 멀쩡했다. 정신 +2"; } }
      ] },

    { id: "ch1x_live_blanket", extra: true, act: 3, minDay: 74, place: "park", card: "park",
      titleKo: "수거함 옆 이불",
      descKo: "공원 입구 헌옷 수거함 옆에 솜이불 한 채가 비닐에 싸여 있다. 꽤 두툼하다. 수거함엔 '옷만 넣어 주세요'. 지금 덮는 담요는 얇아서 밤마다 발이 시리다.",
      choices: [
        { labelKo: "들고 간다 (AP 1, 위생 -3)", ap: 1, hyg: -3,
          fx: function (s) { stam(s, 10); if (rand() < p(0.35, -(s.judgment || 0) * 0.02)) { setF(s, "c1x_live_blanket_bugs"); return "볕에 하루 털어 말렸다. 솜 사이에서 까만 부스러기가 좀 떨어졌다. 밤이 달라졌다. 체력 +10"; } return "볕에 하루 털어 말렸다. 밤이 달라졌다. 체력 +10"; } },
        { labelKo: "관리소에 주인부터 묻는다 (AP 2)", ap: 2, integ: 1,
          fx: function (s) { if (has(s, "c1x_live_spring_elder")) { stam(s, 8); men(s, 3); return "관리소 난로 옆에 약수터 어르신이 앉아 있었다. 공원 관리 반장이었다. \"물통 총각이네.\" 이불을 털어 끈으로 묶어 주고, 이사 간 집이 내놓은 거라 깨끗하다고 했다. 체력 +8, 정신 +3"; } if (rand() < 0.4) { stam(s, 8); return "관리 아저씨가 \"이사 간 집이 내놓은 거\"라며 끈으로 묶어 줬다. 체력 +8"; } men(s, -2); return "\"버린 거면 폐기물 스티커 붙여야 해요.\" 이불은 관리소 창고로 갔다. 정신 -2"; } },
        { labelKo: "시장에서 새 담요를 산다 (₩15,000)", reqCash: 15000, cash: -15000,
          fx: function (s) { if (rand() < 0.3) { stam(s, 2); hyg(s, -3); return "싼 극세사라 털이 날렸다. 아침마다 콧속이 간질거렸고, 따뜻함은 생각의 반이었다. 체력 +2, 위생 -3"; } stam(s, 6); return "극세사 담요. 이불만큼은 아니어도 발끝까지 덮였다. 체력 +6"; } }
      ] },

    { id: "ch1x_live_inspect", extra: true, act: 3, minDay: 72, card: "housing", reqFlags: ["c1x_live_heatpad_hidden"],
      when: function (s) { return s.housingId === "goshiwon"; },
      titleKo: "내일 소방 점검",
      descKo: "복도에 쪽지가 붙었다. '내일 오전 소방 점검, 방문 열어 둘 것.' 침대 밑엔 전기장판 선이 콘센트까지 이어져 있다. 박씨는 점검 날이면 방마다 고개를 들이민다.",
      choices: [
        { labelKo: "박씨에게 먼저 털어놓는다 (정신 -3)", men: -3,
          fx: function (s) { if (rand() < p(0.35, mgr(s) * 0.012)) { if (s.cash >= 5000) { cash(s, -5000); tr(s, "npc_goshiwon_mgr", 2); return "박씨가 장판을 이리저리 뒤집어 봤다. \"타이머는 달렸네. 전기세 오천 원 더 내.\" 장판은 남았다. -₩5,000, 총무 신뢰 +2"; } tr(s, "npc_goshiwon_mgr", -2); stam(s, -6); return "\"전기세 낼 돈은 있고?\" 대답을 못 했다. 장판은 사무실 캐비닛으로 들어갔다. 총무 신뢰 -2, 체력 -6"; } tr(s, "npc_goshiwon_mgr", 1); stam(s, -6); return "\"말한 건 고마운데 규정은 규정이야.\" 장판은 압수됐다. 경고장은 안 썼다. 총무 신뢰 +1, 체력 -6"; } },
        { labelKo: "점검 동안 가방에 숨겨 둔다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.4, -(s.judgment || 0) * 0.015)) { tr(s, "npc_goshiwon_mgr", -6); men(s, -6); stam(s, -6); return "박씨 눈이 가방보다 콘센트 옆 그을음에 먼저 갔다. 장판은 압수, 경고장 한 장. 총무 신뢰 -6, 정신 -6, 체력 -6"; } men(s, -2); return "점검은 오 분 만에 끝났다. 가방 속 장판이 아직 뜨끈했다. 그날 밤 다시 꽂으면서도 손이 떨렸다. 정신 -2"; } },
        { labelKo: "시장 가게에 되판다 (+₩12,000, 체력 -6)", cash: 12000, stam: -6,
          msgKo: "상자가 없다고 가게 주인이 반값도 안 불렀다. 만이천 원을 받고 나왔다. 그날 밤부터 다시 핫팩이다. 체력 -6" }
      ] },

    { id: "ch1x_live_red_spots", extra: true, act: 3, minDay: 78, card: "health", reqFlags: ["c1x_live_blanket_bugs"],
      titleKo: "팔에 붉은 점",
      descKo: "솜이불을 덮은 지 나흘째. 팔과 옆구리에 붉은 점이 줄지어 올라왔다. 밤마다 긁어서 피딱지가 앉았다. 빨래방 고온 건조 한 판 ₩6,000. 이불 없이 자기엔 아직 1월이다.",
      choices: [
        { labelKo: "이불 버리고 옷을 다 돌린다 (₩6,000, AP 2)", reqCash: 6000, cash: -6000, ap: 2, hyg: 8, stam: -5,
          msgKo: "고온 건조 40분, 옷까지 다 넣었다. 이불은 폐기물 스티커를 붙여 내놨다. 그날 밤은 안 긁고 잤지만 발이 시렸다. 위생 +8, 체력 -5" },
        { labelKo: "다시 볕에 털고 계속 덮는다 (위생 -5)", hyg: -5,
          fx: function (s) { if (rand() < p(0.35, (s.judgment || 0) * 0.02)) { stam(s, 4); return "이번엔 이불 솔기를 다 뜯어 솜까지 볕에 널었다. 사흘 뒤 점이 더는 안 올라왔다. 체력 +4"; } stam(s, -8); men(s, -6); if (s.housingId === "goshiwon") { tr(s, "npc_goshiwon_mgr", -3); return "옆방까지 가렵다는 말이 돌았다. 박씨가 내 방 앞에 약을 뿌리고 갔다. 체력 -8, 정신 -6, 총무 신뢰 -3"; } return "점이 목까지 올라왔다. 밤새 긁다 깼다. 체력 -8, 정신 -6"; } }
      ] },

    // ───────── 4막: 2월, 버티기 끝물 ─────────
    { id: "ch1x_live_mold", extra: true, act: 4, minDay: 92, place: "home", card: "housing",
      when: function (s) { return s.housingId === "goshiwon"; },
      titleKo: "벽 모서리 곰팡이",
      descKo: "벽 모서리가 거뭇하다. 손가락으로 문지르니 까만 가루가 묻어난다. 겨우내 찬 벽에 물기가 맺힌 탓이다. 겨울 코트 두 벌이 그 벽에 붙어 걸려 있다.",
      choices: [
        { labelKo: "지금 제거제로 닦는다 (₩5,000, 체력 -6)", reqCash: 5000, cash: -5000, stam: -6, hyg: 6,
          msgKo: "락스 냄새에 머리가 띵했다. 벽이 하얘졌고, 코트는 벽에서 한 뼘 떼어 다시 걸었다. 위생 +6" },
        { labelKo: "박씨에게 넘긴다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.35, mgr(s) * 0.01)) { hyg(s, 8); tr(s, "npc_goshiwon_mgr", 2); return "박씨가 단열 벽지를 들고 와 직접 붙였다. \"이 방이 원래 그래.\" 위생 +8, 총무 신뢰 +2"; } men(s, -4); return "\"환기를 자주 해.\" 창문 없는 방이다. 정신 -4"; } },
        { labelKo: "봄에 방 뺄 때로 미루고 가린다 (정신 -2)", men: -2, setFlags: ["c1x_live_mold_hidden"],
          fx: function (s) { if (rand() < 0.5) { return "어차피 봄이면 나갈 방이다. 옷장을 밀어 붙였다. 안 보이니 마음은 편했다."; } men(s, -2); return "옷장을 미니 뒤에서 더 큰 얼룩이 나왔다. 그냥 다시 밀었다. 정신 -2"; } },
        { labelKo: "301호 부르기 (AP 1, 체력 -3, 독감 도움)", ap: 1, stam: -3, hyg: 6, cash: 12000,
          req: function (s) { return has(s, "c1x_live_flu_301"); },
          msgKo: "301호 학생이 '갚을게요' 봉투에 만이천 원을 넣어 들고 왔다. 둘이 옷장을 밀고 벽을 닦았다. 학생 방에 굴러다니던 제습제 한 통도 얻었다. +₩12,000, 위생 +6, 체력 -3" }
      ] },

    { id: "ch1x_live_mold_after", extra: true, act: 4, minDay: 100, card: "neighbor", reqFlags: ["c1x_live_mold_hidden"],
      when: function (s) { return s.housingId === "goshiwon"; },
      titleKo: "303호 벽까지",
      descKo: "303호가 문을 두드렸다. \"우리 방 벽에 곰팡이가 번졌어요. 딱 그쪽 옷장 붙은 자리요.\" 옷장 뒤 벽이 숨을 못 쉰 탓이다. 꺼내 본 내 겨울 코트 등판에도 회색 점이 피어 있다.",
      choices: [
        { labelKo: "내 탓이라 하고 같이 닦는다 (AP 3, 체력 -8)", ap: 3, stam: -8, hyg: 10, men: 3,
          msgKo: "303호가 락스를, 내가 고무장갑을 댔다. 옷장을 빼니 벽이 거뭇하게 드러났다. 둘이 말없이 한 시간을 닦았다. 다 닦고 나서야 303호가 \"원래 이 층이 습해요\" 했다. 위생 +10, 정신 +3" },
        { labelKo: "박씨에게 건물 탓이라 넘긴다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.3, mgr(s) * 0.01)) { hyg(s, 6); tr(s, "npc_goshiwon_mgr", 1); return "박씨가 두 방 벽에 단열 벽지를 덧댔다. \"이 라인이 원래 그래.\" 303호도 더는 말이 없었다. 위생 +6, 총무 신뢰 +1"; } tr(s, "npc_goshiwon_mgr", -4); men(s, -4); rep(-1); return "박씨가 옷장부터 밀어 보더니 입맛을 다셨다. \"가려 놨구먼.\" 303호가 복도에서 그 말을 다 들었다. 총무 신뢰 -4, 정신 -4, 평판 -1"; } },
        { labelKo: "모르는 일이라고 문을 닫는다 (정신 -4)", men: -4, integ: -1,
          fx: function (s) { if (rand() < 0.5) { rep(-2); return "다음 날 복도 게시판에 '곰팡이 번지게 한 방은 책임지시오' 쪽지가 붙었다. 오가는 사람마다 내 방 문을 한 번씩 봤다. 평판 -2"; } hyg(s, -4); return "303호는 더 두드리지 않았다. 코트에선 계속 쿰쿰한 냄새가 났다. 위생 -4"; } }
      ] },

    { id: "ch1x_live_sole", extra: true, act: 4, minDay: 95, place: "market", card: "market",
      titleKo: "입 벌린 밑창",
      descKo: "운동화 앞 밑창이 떨어져 걸을 때마다 딱딱 소리가 난다. 시장 수선집 밑창 갈이는 ₩12,000. 신발가게 할인 매대엔 ₩25,000짜리 운동화. 순간접착제는 ₩1,500.",
      choices: [
        { labelKo: "수선집에서 밑창을 간다 (₩12,000, AP 2)", reqCash: 12000, cash: -12000, ap: 2, stam: 4,
          msgKo: "할아버지가 칼로 헌 밑창을 쓱 떼어 냈다. 새 밑창에서 고무 냄새가 났다. \"이번 겨울은 거뜬해.\" 걸음이 조용해졌다. 체력 +4" },
        { labelKo: "새 운동화를 산다 (₩25,000)", reqCash: 25000, cash: -25000, men: 4,
          fx: function (s) { if (rand() < 0.3) { stam(s, -6); return "새 신발에 뒤꿈치가 까졌다. 일주일을 절뚝였다. 정신 +4, 체력 -6"; } stam(s, 4); return "발이 가벼웠다. 헌 신발은 비 오는 날용으로 남겼다. 정신 +4, 체력 +4"; } },
        { labelKo: "접착제로 붙인다 (₩1,500)", reqCash: 1500, cash: -1500,
          fx: function (s) { var r = rand(); if (r < 0.15) { stam(s, 3); return "사포로 긁고 붙인 뒤 고무줄로 하룻밤 묶었다. 남은 접착제로 좌판 아주머니 장화 앞코까지 붙여 줬더니 시루떡 두 쪽이 왔다. 체력 +3"; } if (r < p(0.4, (s.judgment || 0) * 0.02)) { return "사포로 긁고 붙인 뒤 고무줄로 하룻밤 묶었다. 멀쩡하다."; } hyg(s, -5); stam(s, -4); return "이틀 만에 진눈깨비에 다시 떨어졌다. 양말까지 젖었다. 위생 -5, 체력 -4"; } },
        { labelKo: "김 사장 헌 신발 (AP 1, 신뢰 20 이상)", ap: 1,
          req: function (s) { return has(s, "c1_kim_met") && ((s.trust || {}).npc_scrap_boss || 0) >= 20; },
          fx: function (s) { if (rand() < 0.6) { stam(s, 3); men(s, 2); return "창고 자루에서 반 치수 큰 작업화가 나왔다. 깔창 두 장을 깔았다. 김 사장이 \"앞코에 쇠 들었어, 발 안 다쳐\" 했다. 체력 +3, 정신 +2"; } men(s, -3); return "자루를 다 뒤졌는데 맞는 치수가 없었다. 김 사장이 미안한 얼굴로 박스 접는 일만 하나 줬다. 정신 -3"; } }
      ] },

    { id: "ch1x_live_stye", extra: true, act: 4, minDay: 100, place: "hospital", card: "health",
      titleKo: "다래끼와 첫인사",
      descKo: "왼쪽 눈꺼풀이 부어 한쪽 눈이 작다. 오늘 오후 세 시, 인력사무소 실장이 소개한 창고 반장과 첫인사 자리가 잡혀 있다. 안과는 대기만 두 시간이고, 째면 ₩15,000쯤이다.",
      choices: [
        { labelKo: "약속 미루고 안과에서 짼다 (₩15,000, AP 2)", reqCash: 15000, cash: -15000, ap: 2, men: 4, rep: -1,
          msgKo: "따끔하고 끝. 반장은 전화로 \"그럼 내일 아침 일곱 시\" 했다. 목소리가 반 톤 식어 있었다. 정신 +4, 평판 -1" },
        { labelKo: "안대를 하고 그대로 나간다 (₩2,000)", reqCash: 2000, cash: -2000, hyg: -3,
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.02)) { rep(2); men(s, 3); return "반장이 \"나도 작년에 그거 했어\" 하며 웃었다. 다래끼 얘기로 십 분을 떠들었다. 위생 -3, 평판 +2, 정신 +3"; } rep(-2); men(s, -4); return "반장은 내 안대만 보며 말했다. \"우리 일은 눈 쓰는 일인데.\" 위생 -3, 평판 -2, 정신 -4"; } },
        { labelKo: "앞머리로 가리고 아무 말 않는다 (정신 -3)", men: -3, hyg: -3,
          fx: function (s) { if (rand() < p(0.35, ((s.hygiene || 0) - 40) * 0.01)) { return "반장은 서류만 봤다. 아무도 눈치 못 챘다. 집에 와서 거울 보고 혼자 웃었다. 위생 -3"; } rep(-3); return "반장이 고개를 갸웃했다. \"눈 다래끼 옮는다던데.\" 의자가 한 뼘 뒤로 갔다. 위생 -3, 평판 -3"; } }
      ] },

    { id: "ch1x_live_share_fridge", extra: true, act: 4, minDay: 104, place: "community", card: "community",
      titleKo: "나눔 냉장고",
      descKo: "주민센터 앞 나눔 냉장고. '필요한 만큼만, 여유 있으면 채워 주세요.' 안에 두부 두 모, 우유, 김밥 한 줄. 이번 주 식비는 ₩20,000 남았다. 뒤에 할머니 한 분이 서 계신다.",
      choices: [
        { labelKo: "김밥과 두부를 챙긴다",
          fx: function (s) { stam(s, 6); if (rand() < 0.35) { men(s, -6); s.integ = (s.integ || 0) - 1; return "할머니가 빈 칸을 보고 그냥 돌아섰다. 김밥이 목에 걸렸다. 체력 +6, 정신 -6"; } cash(s, 4000); return "저녁 두 끼가 해결됐다. 그만큼 식비가 굳었다 (+₩4,000). 체력 +6"; } },
        { labelKo: "할머니께 먼저 고르시라 한다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < 0.5) { stam(s, 5); men(s, 4); return "할머니가 두부 한 모를 내 손에 쥐여 주셨다. \"젊은 사람이 먹어야지.\" 체력 +5, 정신 +4"; } stam(s, 2); return "할머니가 다 가져가셨다. 남은 건 우유 하나. 체력 +2"; } },
        { labelKo: "라면 두 개를 채워 넣는다 (₩2,000)", reqCash: 2000, cash: -2000, integ: 1, men: 3,
          msgKo: "편의점에서 라면 두 개를 사 와 빈 칸에 넣었다. 할머니가 그걸 집어 가셨다. 내 저녁도 라면이었지만 덜 허기졌다(정신 +3)." },
        { labelKo: "정기 나눔을 묻는다 (AP 2, 판단 8 이상)", ap: 2,
          req: function (s) { return (s.judgment || 0) >= 8 || has(s, "c1_aid_info"); },
          fx: function (s) { if (rand() < p(0.55, (s.reputation || 0) * 0.01)) { stam(s, 8); men(s, 3); return "냉장고 말고 '목요일 반찬 나눔' 명단이 따로 있었다. 이름을 올리고 첫 꾸러미를 그 자리에서 받았다. 할머니 몫은 그대로 남겼다. 체력 +8, 정신 +3"; } men(s, -2); return "\"이번 달 명단은 찼어요. 다음 달 대기 1번.\" 그사이 냉장고 칸은 비어 있었다. 정신 -2"; } }
      ] }
  );
})();
