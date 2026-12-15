// 인생 모드 1장 추가 사건 · 돈과 제도 (통장·카드·연체·통신비·중고 거래·수상한 제안·지원 서류·보험료·적금·강좌)
// 새 플래그: c1x_money_card, c1x_money_class, c1x_money_review, c1x_money_youth (모두 이 파일의 뒤따르는 사건이 읽는다)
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
  void hyg; void tr;

  CH1.events.push(
    // ───────── 1막 ─────────
    { id: "ch1x_money_readdress", extra: true, act: 1, minDay: 4, place: "community", card: "legal",
      titleKo: "주소가 지워졌다",
      descKo: "등본을 떼려는데 창구 직원이 모니터를 돌려 보인다. \"주소가 말소돼 있어요. 다시 올리려면 지금 지내는 곳 확인이 있어야 해요.\" 지금 지내는 곳은 지하도 박스 자리다.",
      choices: [
        { labelKo: "복지 상담 줄에 다시 선다 (AP 3)", ap: 3,
          fx: function (s) { if (rand() < p(0.35, (has(s, "c1_shelter") ? 0.25 : 0) + (has(s, "c1_aid_info") ? 0.15 : 0))) { men(s, 4); judg(s, 1); return "상담사가 임시로 올리는 방법이 있다며 서류 두 장을 내줬다. 다음 주에 다시 오란다. 정신 +4, 판단 +1"; } men(s, -4); return "내 앞에서 상담 순번이 끝났다. 내일 아침 아홉 시에 오란다. 정신 -4"; } },
        { labelKo: "쉼터에서 확인서를 받아 온다 (AP 4, 체력 -8)", ap: 4, stam: -8,
          fx: function (s) { if (rand() < (has(s, "c1_shelter") ? 0.75 : 0.25)) { cred(s, 10); return "쉼터 실장이 도장을 찍어 줬다. 창구는 이번엔 됐다. 주소 한 줄이 생겼다. 신용 +10"; } men(s, -3); return "확인서는 입소한 사람만 써 준단다. 왕복 두 시간을 걷기만 했다. 정신 -3"; } },
        { labelKo: "오늘은 등본 없이 버틴다 (정신 -3)", men: -3,
          fx: function (s) { if (rand() < (s.housingId === "street_box" ? 0.5 : 0.3)) { men(s, -4); return "인력사무소 반장이 등본을 물었다. 없다고 하니 내 이름을 건너뛰었다. 정신 -4"; } return "오늘은 아무도 등본을 묻지 않았다. 말소된 주소 한 줄이 주머니 속 영수증처럼 신경 쓰였다."; } }
      ] },

    { id: "ch1x_money_survey", extra: true, act: 1, minDay: 8, place: "cafe", card: "cafe",
      titleKo: "설문 한 건에 300원",
      descKo: "카페 구석 콘센트 옆. 설문 앱에 새 설문이 다섯 개 떴다. 한 건에 300원, 길면 800원. 배터리는 9%고 제일 싼 커피는 2,500원이다.",
      choices: [
        { labelKo: "커피 시키고 두 시간 앉는다 (₩2,500, AP 3)", reqCash: 2500, cash: -2500, ap: 3,
          fx: function (s) { var r = rand(), g = p(0.55, kn(s, "it") * 0.05); if (r < g * 0.25) { cash(s, 12000); return "설문 하나가 '심층 인터뷰 대상자'로 넘어갔다. 화상으로 이십 분 얘기하고 만 이천 원(+₩12,000)을 받았다. 커피가 처음으로 남는 장사였다."; } if (r < g) { cash(s, 5200); return "설문 아홉 개를 끝냈다. 배터리도 80%까지 찼다. +₩5,200"; } cash(s, 1800); return "'조사 대상이 아닙니다'가 세 번 떴다. 커피값도 못 건졌다. +₩1,800"; } },
        { labelKo: "음료 없이 콘센트만 빌린다 (AP 2)", ap: 2,
          fx: function (s) { if ((s.hygiene || 0) < 40 && rand() < 0.6) { rep(-2); men(s, -4); return "직원이 \"주문하셔야 앉으실 수 있어요\" 했다. 옆 테이블이 쳐다봤다. 평판 -2, 정신 -4"; } cash(s, 2400); return "직원이 못 본 척해 줬다. 설문 여섯 개. +₩2,400"; } },
        { labelKo: "충전만 조금 하고 나간다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < 0.5) { cash(s, 600); return "편의점 앞 의자에서 설문 두 개를 했다. +₩600"; } men(s, -2); return "충전하는 사이 설문이 마감됐다. 정신 -2"; } }
      ] },

    { id: "ch1x_money_checkcard", extra: true, act: 1, minDay: 11, place: "bank", card: "bank",
      titleKo: "체크카드 신청서",
      descKo: "은행 번호표 112번, 대기 23명. 체크카드가 있으면 일당 입금을 ATM 없이 바로 쓸 수 있다. 창구 직원은 신분증과 연락 되는 주소부터 묻는다.",
      choices: [
        { labelKo: "기다려서 창구에서 신청한다 (AP 3)", ap: 3,
          fx: function (s) { if (rand() < p(0.25, (has(s, "c1_id_done") ? 0.3 : 0) + (has(s, "c1_bankbook") ? 0.25 : 0))) { setF(s, "c1x_money_card"); cred(s, 5); return "카드는 열흘 뒤 지점에서 찾아가란다. 신청서 맨 아래 내 서명이 삐뚤었다. 신용 +5"; } men(s, -4); return has(s, "c1_bankbook") ? "\"연락 되는 주소가 있어야 발송이 돼요.\" 한 시간 기다린 끝이다. 정신 -4" : "\"통장부터 있어야 해요.\" 한 시간 기다린 끝이다. 정신 -4"; } },
        { labelKo: "앱으로 비대면 신청을 해 본다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.2, (s.judgment || 0) * 0.02 + kn(s, "it") * 0.05)) { setF(s, "c1x_money_card"); return "인증 문자를 세 번 받고 겨우 넘어갔다. 카드는 지점으로 온단다."; } men(s, -3); return "본인 확인 단계에서 계속 튕겼다. 데이터만 다 썼다. 정신 -3"; } },
        { labelKo: "현금 봉투로 버틴다 (판단 +1)", judg: 1,
          fx: function (s) { if (rand() < 0.35) { cash(s, -4000); return "잠깐 졸다 깼더니 봉투에서 천 원짜리 네 장이 비었다. -₩4,000"; } return "봉투를 속옷 주머니에 넣었다. 꺼낼 때마다 주위를 둘러봤다."; } }
      ] },

    { id: "ch1x_money_card_charge", extra: true, act: 1, minDay: 23, card: "money", reqFlags: ["c1x_money_card"],
      titleKo: "모르는 결제 문자",
      descKo: "체크카드를 찾은 날, 구직 사이트 '이력서 열람권 7일 무료'에 카드 번호를 넣었다. 오늘 새벽 문자. '정기 결제 9,900원 승인.' 잔액은 2만 원 남짓. 고객센터가 연결됐다. 뭐라고 말할지 정해야 한다.",
      choices: [
        { labelKo: "\"해지 안내를 못 봤어요\" 그대로 말한다",
          fx: function (s) { if (rand() < p(0.35, (s.judgment || 0) * 0.02 + kn(s, "it") * 0.04)) { cash(s, 9900); return "상담원이 열람 기록을 보더니 \"한 번도 안 쓰셨네요\" 하며 이번 달은 취소해 줬다. 사흘 뒤 9,900원이 돌아왔다. +₩9,900"; } men(s, -4); return "\"무료 기간 끝나기 하루 전에 문자 드렸어요.\" 스팸함에 그 문자가 있었다. 해지는 됐고 돈은 못 돌려받았다. 정신 -4"; } },
        { labelKo: "\"결제한 적 없어요\" 하고 잡아뗀다", integ: -1,
          fx: function (s) { if (rand() < 0.3) { cash(s, 9900); men(s, -2); return "\"확인 후 취소해 드릴게요.\" 정말 취소됐다(+₩9,900). 상담원 목소리가 귀에 오래 남았다. 정신 -2"; } men(s, -7); return "상담원이 또박또박 읽었다. 가입 시각, 내 이름, 내 번호, 무료 체험 동의. 전화를 끊고도 귀가 뜨거웠다. 정신 -7"; } },
        { labelKo: "\"해지 버튼이 어디 있어요?\" 묻는다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.5, kn(s, "it") * 0.05)) { judg(s, 1); return "상담원이 화면을 하나하나 불러 줬다. 해지 버튼은 네 번째 화면 맨 아래 회색 글씨였다. 다른 앱도 다 뒤져 봤다. 판단 +1"; } cash(s, -9900); men(s, -2); return "안내대로 눌렀는데 '해지 예약'만 됐다. 다음 달에 한 번 더 빠졌다(-₩9,900). 정신 -2"; } }
      ] },

    { id: "ch1x_money_excel", extra: true, act: 1, minDay: 14, place: "library", card: "library",
      titleKo: "엑셀 기초 4주",
      descKo: "도서관 게시판. '엑셀 기초 4주 과정, 무료, 출석 80% 이상 수료증.' 접수는 오늘 오후까지다. 화요일 오후 강의는 인력사무소 줄 서는 시간과 겹친다.",
      choices: [
        { labelKo: "접수한다 (AP 2)", ap: 2, setFlags: ["c1x_money_class"],
          fx: function (s) { if ((s.hygiene || 0) < 30 && rand() < 0.5) { men(s, -4); return "접수 직원이 서류를 받으며 잠깐 얼굴을 찡그렸다. 수강 번호 7번. 정신 -4"; } men(s, 3); return "이름 옆에 수강 번호 7번. 화요일 목요일 오후 두 시다. 정신 +3"; } },
        { labelKo: "강의실 뒤에서 첫날만 듣는다 (AP 3)", ap: 3,
          fx: function (s) { if (rand() < p(0.45, ((s.hygiene || 0) - 50) * 0.01)) { addKn(s, "it", 1); return "강사가 빈 자리에 앉으라고 손짓했다. 셀 합치기까지 배웠다. 컴퓨터 지식 +1"; } rep(-1); men(s, -3); return "\"접수 안 하신 분은 나가 주세요.\" 평판 -1, 정신 -3"; } },
        { labelKo: "그 시간에 빈 병을 줍는다 (체력 -10)", stam: -10,
          fx: function (s) { if (rand() < 0.5) { cash(s, 6000); return "아파트 분리수거장 두 곳을 돌았다. 빈 병 마흔 개. +₩6,000"; } cash(s, 2000); return "누가 먼저 쓸어 갔다. 열 개 남짓. +₩2,000"; } }
      ] },

    { id: "ch1x_money_wifi", extra: true, act: 1, minDay: 18, place: "cafe", card: "cafe",
      titleKo: "와이파이 인증 화면",
      descKo: "오늘 6시 마감 공고에 이력서를 올려야 하는데 데이터가 바닥났다. 카페 앞 벤치에서 카페 이름이 붙은 와이파이를 누르니 '휴대폰 본인 인증 후 2시간 무료' 화면이 뜬다. 이름, 생년월일, 번호를 넣는 칸이다.",
      choices: [
        { labelKo: "칸을 채우고 접속한다",
          fx: function (s) { if (rand() < p(0.1, (s.judgment || 0) * 0.04)) { judg(s, 1); men(s, -2); return "생년월일을 넣다 말고 손이 멈췄다. 이 카페는 영수증에 비밀번호를 찍어 주던 곳이다. 주소창 철자도 한 글자 달랐다. 껐다. 공고는 다른 데서 겨우 냈다. 판단 +1, 정신 -2"; } if (rand() < 0.5) { cred(s, -15); men(s, -6); return "접속은 됐고 지원도 했다. 사흘 뒤 가입한 적 없는 곳에서 인증 문자가 줄줄이 왔다. 그 화면이 카페 것이 아니었다. 신용 -15, 정신 -6"; } rep(1); return "접속됐고 지원서를 냈다. 5시 52분. 제출 완료 화면을 캡처해 뒀다. 평판 +1"; } },
        { labelKo: "제일 싼 걸 시키고 묻는다 (₩2,500)", reqCash: 2500, cash: -2500,
          fx: function (s) { if (rand() < p(0.75, ((s.hygiene || 0) - 40) * 0.005)) { rep(1); return "직원이 영수증 아래 비밀번호를 짚어 줬다. 인증 화면 같은 건 없단다. 지원서를 냈다. 평판 +1"; } men(s, -4); return "직원이 위아래로 훑어보더니 \"매장 이용 고객만요\" 하고 자리를 한 시간으로 못 박았다. 지원서는 급하게 냈다. 정신 -4"; } },
        { labelKo: "남은 데이터로 버텨서 낸다",
          fx: function (s) { if (rand() < 0.45) { men(s, -6); return "첨부 파일을 올리다 데이터가 끊겼다. '제출 실패'. 6시가 지났다. 정신 -6"; } rep(1); men(s, -2); return "아슬아슬하게 올라갔다. 이번 달 데이터는 이제 0이다. 평판 +1, 정신 -2"; } }
      ] },

    // ───────── 2막 ─────────
    { id: "ch1x_money_class_cert", extra: true, act: 2, minDay: 33, place: "library", card: "study", reqFlags: ["c1x_money_class"],
      titleKo: "출석 하루가 모자란다",
      descKo: "엑셀 과정 마지막 주. 출석표에 빈칸이 하나 더 생기면 수료증이 안 나온다. 그런데 오늘 오후에 하루짜리 일당 자리가 났다는 연락이 왔다.",
      choices: [
        { labelKo: "수업에 간다 (AP 3)", ap: 3,
          fx: function (s) { addKn(s, "it", 1); if (rand() < p(0.4, kn(s, "it") * 0.04)) { rep(2); return "실습 파일을 제일 먼저 냈다. 강사가 수료증에 이름을 또박또박 써 줬다. 컴퓨터 지식 +1, 평판 +2"; } return "수료증을 받았다. 종이 한 장인데 접힐까 봐 파일에 끼웠다. 컴퓨터 지식 +1"; } },
        { labelKo: "일당을 간다 (체력 -15)", stam: -15,
          fx: function (s) { if (rand() < 0.65) { cash(s, 70000); return "하루 꼬박 짐을 날랐다. 수료증은 없다. +₩70,000"; } cash(s, 35000); return "반나절 만에 일이 끝났다. 반일당이다. 수료증도 없다. +₩35,000"; } },
        { labelKo: "과제로 대신하고 일당 간다 (AP 1, 체력 -15)", ap: 1, stam: -15,
          fx: function (s) { if (rand() < p(0.3, (s.reputation || 0) * 0.01)) { addKn(s, "it", 1); cash(s, 70000); return "강사가 과제 파일을 보내 줬다. 다음 날 아침 도서관 컴퓨터로 냈다. 컴퓨터 지식 +1, +₩70,000"; } cash(s, 35000); men(s, -5); return "\"규정이라 안 돼요.\" 그 말 듣느라 집합에 늦어 반일당만 받았다. +₩35,000, 정신 -5"; } }
      ] },

    { id: "ch1x_money_safeacct", extra: true, act: 2, minDay: 33, place: "bank", card: "bank",
      titleKo: "압류 걱정 없는 통장",
      descKo: "예전 카드값 독촉장에 '법적 절차'라는 글자가 찍혀 있었다. 일당 통장이 묶일까 겁난다. 창구 직원이 \"압류가 제한되는 통장이 있긴 한데, 대상인지 서류로 먼저 확인해야 해요\" 한다.",
      choices: [
        { labelKo: "주민센터에서 서류를 떼 온다 (AP 4)", ap: 4,
          fx: function (s) { if (rand() < p(0.35, (has(s, "c1_id_done") ? 0.2 : 0) + kn(s, "economy") * 0.03)) { men(s, 6); judg(s, 1); return "서류를 들고 다시 갔다. 지원금 받는 통장은 따로 열었다. 일당 통장은 그대로지만 한쪽 마음이 놓였다. 정신 +6, 판단 +1"; } men(s, -5); return "\"이 서류로는 대상 확인이 안 돼요.\" 주민센터와 은행 사이를 두 번 오갔다. 정신 -5"; } },
        { labelKo: "일당을 현금으로 달라고 한다 (AP 1, 신용 -5)", ap: 1, cred: -5,
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.01)) { judg(s, 1); return "사장이 봉투에 넣어 줬다. \"대신 나중에 확인서 달라고 하지 마.\" 판단 +1"; } rep(-2); return "\"요즘 누가 현금으로 줘.\" 사장 얼굴이 굳었다. 평판 -2"; } },
        { labelKo: "쓰던 통장을 그냥 쓴다 (정신 -3)", men: -3,
          fx: function (s) { if ((s.debt || 0) > 0 && rand() < 0.4) { cash(s, -30000); return "사흘 뒤 통장에 '지급 정지'가 떴다. 그날 들어온 일당을 바로 못 찾았다. -₩30,000"; } return "아무 일도 없었다. 입금 문자가 올 때마다 가슴이 먼저 뛰었다."; } }
      ] },

    { id: "ch1x_money_nhis", extra: true, act: 2, minDay: 36, place: "community", card: "legal",
      titleKo: "건강보험료 고지서",
      descKo: "엄마가 옛집으로 온 우편을 사진 찍어 보냈다. 지역 건강보험료가 몇 달 치 쌓여 있다. 주민센터 직원은 \"공단에 분할 상담을 해 보세요\" 하며 전화번호를 적어 준다.",
      choices: [
        { labelKo: "공단에 가서 분할 상담을 받는다 (AP 4)", ap: 4,
          fx: function (s) { if (rand() < p(0.35, kn(s, "economy") * 0.04 + (s.judgment || 0) * 0.01)) { cash(s, -20000); cred(s, 10); return "첫 회차만 내면 나머지는 나눠 내기로 했다. 소득 서류를 더 가져오라는 숙제는 남았다. -₩20,000, 신용 +10"; } men(s, -6); return "\"소득 확인 서류가 있어야 조정이 돼요.\" 서류 목록만 받아 왔다. 정신 -6"; } },
        { labelKo: "이번 달 치만 먼저 낸다 (₩25,000)", reqCash: 25000, cash: -25000,
          fx: function (s) { if (rand() < 0.5) { men(s, 3); return "영수증을 벽에 붙였다. 밀린 건 그대로지만 더 늘지는 않는다. 정신 +3"; } men(s, -3); return "밀린 달 것부터 빠진다고 한다. 이번 달 치는 또 남았다. 정신 -3"; } },
        { labelKo: "아플 일 없게 버틴다 (정신 -2)", men: -2,
          fx: function (s) { if ((s.stamina || 0) < 50 && rand() < 0.6) { cash(s, -15000); stam(s, -6); return "주말에 열이 올랐다. 병원 접수가 겁나서 약국 약으로 버텼다. -₩15,000, 체력 -6"; } return "고지서를 서랍에 넣었다. 서랍이 잘 안 닫혔다."; } }
      ] },

    { id: "ch1x_money_workbook", extra: true, act: 2, minDay: 40, place: "library", card: "study",
      titleKo: "문제집 예약 3번",
      descKo: "사무 자격증 필기 문제집은 도서관에 두 권뿐이고 예약이 셋 밀려 있다. 서점 새 책은 2만 2천 원. 열람실 옆자리 아저씨는 작년 판을 5천 원에 넘기겠다고 한다.",
      choices: [
        { labelKo: "새 책을 산다 (₩22,000)", reqCash: 22000, cash: -22000,
          fx: function (s) { addKn(s, "it", 1); if (rand() < p(0.35, kn(s, "it") * 0.04)) { addKn(s, "it", 1); return "해설이 친절했다. 사흘 만에 반을 풀었다. 컴퓨터 지식 +2"; } return "책은 좋은데 펼 시간이 없었다. 컴퓨터 지식 +1"; } },
        { labelKo: "작년 판을 산다 (₩5,000)", reqCash: 5000, cash: -5000,
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.02)) { addKn(s, "it", 1); judg(s, 1); return "바뀐 범위는 두 장뿐이었다. 아저씨가 연필로 표시까지 해 놨다. 컴퓨터 지식 +1, 판단 +1"; } men(s, -4); return "개정된 부분이 꽤 됐다. 틀린 답을 외운 걸 모의고사에서 알았다. 정신 -4"; } },
        { labelKo: "예약을 걸고 기다린다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < 0.4) { addKn(s, "it", 1); return "앞사람이 시험을 포기했다며 일찍 반납했다. 컴퓨터 지식 +1"; } men(s, -3); return "2주를 기다렸다. 책이 왔을 땐 시험이 열흘 남았다. 정신 -3"; } }
      ] },

    { id: "ch1x_money_reviewjob", extra: true, act: 2, minDay: 44, place: "cafe", card: "work",
      titleKo: "리뷰 알바 단톡방",
      descKo: "카페에서 이력서를 고치는데 옆자리 사람이 말을 건다. \"쇼핑몰 리뷰 알바 해요? 물건을 먼저 사고 리뷰 쓰면 값에 수당 얹어 돌려줘요. 첫 건은 만오천 원.\" 단톡방 링크를 보여 준다.",
      choices: [
        { labelKo: "첫 건만 해 본다 (₩15,000)", reqCash: 15000, cash: -15000, setFlags: ["c1x_money_review"],
          fx: function (s) { if (rand() < 0.8) { cash(s, 18000); return "이틀 뒤 1만 8천 원이 들어왔다. 정말 됐다. 단톡방에 '다음 미션' 공지가 올라왔다. +₩18,000"; } men(s, -4); return "사흘째 환급이 없다. 단톡방은 '정산 중'이라는 말만 한다. 정신 -4"; } },
        { labelKo: "단톡방 이름을 검색해 본다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.03)) { judg(s, 2); return "같은 이름으로 '선입금 미션' 글이 여럿 나왔다. 옆자리 사람은 어느새 자리를 떴다. 판단 +2"; } men(s, -2); return "검색해도 아무것도 안 나왔다. 옆자리 사람은 그사이 링크를 두 번 더 보냈다. 정신 -2"; } },
        { labelKo: "됐다고 하고 설문 앱이나 한다 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < p(0.5, kn(s, "it") * 0.04)) { cash(s, 3000); return "옆자리 사람이 혀를 찼다. 설문 열 개. +₩3,000"; } cash(s, 900); men(s, -2); return "설문은 자꾸 탈락했다. 옆자리 사람 말이 귀에 남았다. +₩900, 정신 -2"; } }
      ] },

    { id: "ch1x_money_review_second", extra: true, act: 2, minDay: 47, card: "money", reqFlags: ["c1x_money_review"],
      titleKo: "두 번째 미션",
      descKo: "단톡방 공지. '연말 행사 물량이 몰려 이번엔 3건 묶음으로 진행합니다. 6만 원 결제, 리뷰 완료 시 7만 5천 원 환급. 지난번처럼 이틀 안에 넣어 드려요.' 방장이 첫 건 잘해 줬다며 내 이름을 따로 불렀다.",
      choices: [
        { labelKo: "한 번만 더 해 본다 (₩60,000)", reqCash: 60000, cash: -60000,
          fx: function (s) { if (rand() < p(0.1, (s.judgment || 0) * 0.025)) { cash(s, 60000); judg(s, 1); return "결제 버튼을 누르고 나서야 걸렸다. 결제처가 쇼핑몰이 아니라 처음 보는 개인 이름이었다. 십 분 안에 은행에 전화해 취소했다(+₩60,000). 판단 +1"; } if (rand() < 0.2) { cash(s, 75000); return "정말 들어왔다. 손이 떨려서 바로 단톡방을 나왔다. +₩75,000"; } men(s, -10); return "'출금 인증 수수료'를 먼저 내라는 공지가 떴다. 거기서 멈췄다. 6만 원은 돌아오지 않았다. 정신 -10"; } },
        { labelKo: "단톡방을 나가고 신고한다 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < 0.45) { judg(s, 2); return "민원실 직원이 비슷한 신고가 이번 주만 네 건이라고 했다. 판단 +2"; } men(s, -4); return "접수는 됐다. 첫 건에 받은 돈도 확인이 필요할 수 있다는 말을 들었다. 정신 -4"; } },
        { labelKo: "말없이 단톡방만 나온다 (정신 -2)", men: -2,
          fx: function (s) { if (rand() < 0.4) { men(s, -4); return "모르는 번호로 '미션 미완료 위약금' 문자가 왔다. 무시했지만 잠이 잘 안 왔다. 정신 -4"; } return "알림이 끊기니 조용했다. 남은 건 첫 건 3천 원이다."; } }
      ] },

    { id: "ch1x_money_secondhand", extra: true, act: 2, minDay: 50, place: "bank", card: "market",
      titleKo: "은행 앞 직거래",
      descKo: "중고 거래 앱에 올린 옛 태블릿을 4만 원에 사겠다는 사람이 은행 앞에서 보자고 했다. 그 사람이 휴대폰 화면을 내민다. \"방금 이체했어요.\" 내 앱에는 아직 입금 알림이 없다.",
      choices: [
        { labelKo: "알림 올 때까지 기다리자 한다 (AP 1, 정신 -2)", ap: 1, men: -2,
          fx: function (s) { if (rand() < 0.5) { cash(s, 40000); return "5분 뒤 알림이 떴다. 그 사람이 \"요즘 다 이렇게 확인하죠\" 하고 웃었다. +₩40,000"; } men(s, -3); return "\"바빠서요.\" 그 사람이 가 버렸다. 태블릿은 다시 가방에 넣었다. 정신 -3"; } },
        { labelKo: "ATM에서 통장을 찍어 확인한다 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.02 + (has(s, "c1_bankbook") ? 0.1 : 0))) { cash(s, 40000); judg(s, 1); return "통장엔 아직 없었다. 그 사람이 은행 창구에서 다시 보내는 걸 보고 넘겼다. +₩40,000, 판단 +1"; } men(s, -2); return "통장엔 아무것도 없었다. 나와 보니 그 사람도 없었다. 태블릿은 남았다. 정신 -2"; } },
        { labelKo: "화면을 믿고 넘긴다 (정신 +2)", men: 2,
          fx: function (s) { if (rand() < 0.5) { cash(s, 40000); return "저녁에 4만 원이 들어왔다. 은행 점검 시간이었단다. +₩40,000"; } men(s, -10); return "밤이 돼도 입금은 없었다. 화면 속 이체 완료는 캡처였다. 정신 -10"; } }
      ] },

    // ───────── 3막 ─────────
    { id: "ch1x_money_rentacct", extra: true, act: 3, minDay: 63, place: "bank", card: "money",
      titleKo: "통장 빌려주면 30만",
      descKo: "ATM 줄에서 뒷사람이 말을 건다. \"안 쓰는 통장 있으면 한 달만 빌려줘요. 사업 정산 때문에 그래요. 월 30만 원, 반은 오늘 먼저 줄게요.\" 내민 명함엔 회사 이름 없이 전화번호만 있다.",
      choices: [
        { labelKo: "한 달만이라니 빌려준다", integ: -1,
          fx: function (s) { cash(s, 150000); if (rand() < p(0.8, (s.debt || 0) > 0 ? 0.05 : 0)) { cash(s, -150000); cred(s, -60); men(s, -12); return "그날 15만 원이 들어왔다(+₩150,000). 열흘 뒤 은행 문자가 왔다. 내 이름으로 된 계좌가 전부 거래 정지. 경찰서에서도 전화가 왔다. 받은 돈은 그대로 묶였다(-₩150,000). 신용 -60, 정신 -12"; } return "그날 15만 원이 들어왔다. 당장은 아무 일도 없었다. 그 통장이 지금 어디서 뭘 하는지는 모른다. +₩150,000"; } },
        { labelKo: "창구 직원에게 말한다 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < p(0.45, (s.reputation || 0) * 0.01)) { judg(s, 2); rep(1); return "직원이 바로 청원경찰을 불렀다. 그 사람은 이미 나가고 없었다. \"잘하셨어요.\" 판단 +2, 평판 +1"; } men(s, -5); return "\"증거가 없어서요.\" 나오는데 그 사람이 은행 앞에 서 있었다. 눈이 마주쳤다. 정신 -5"; } },
        { labelKo: "\"무슨 회사예요?\" 되묻는다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.3, (s.judgment || 0) * 0.03)) { judg(s, 2); return "들을수록 이상했다. 카드와 비밀번호까지 달란다. 내 이름으로 남의 돈이 오가는 일이었다. 판단 +2"; } men(s, -6); return "말솜씨에 고개를 끄덕이다가 은행 직원이 다가오자 그 사람이 급히 나갔다. 그제야 등이 식었다. 정신 -6"; } }
      ] },

    { id: "ch1x_money_youthaid", extra: true, act: 3, minDay: 65, place: "community", card: "community",
      when: function (s) { return s.housingId !== "street_box"; },
      titleKo: "청년 지원 서류 줄",
      descKo: "주민센터 2층, 청년 주거 지원 상담 날. 번호표 줄이 계단까지 내려왔다. 내 손엔 신분증 사본뿐인데 앞사람 봉투는 두툼하다. 무슨 서류가 더 필요한지 아무도 모른다.",
      choices: [
        { labelKo: "줄 서서 상담을 받는다 (AP 4, 체력 -6)", ap: 4, stam: -6,
          fx: function (s) { if (rand() < p(0.4, (has(s, "c1_id_done") ? 0.15 : 0) + (s.housingId === "oneroom" ? 0.1 : 0) + kn(s, "economy") * 0.03)) { setF(s, "c1x_money_youth"); men(s, 5); return "상담사가 서류 목록에 동그라미 다섯 개를 쳐 줬다. 접수는 됐다. 나머지는 다음 주까지. 정신 +5"; } men(s, -5); return "내 두 명 앞에서 상담이 마감됐다. 다음 상담일이 적힌 쪽지만 받았다. 정신 -5"; } },
        { labelKo: "앞사람에게 목록을 묻고 서류부터 (AP 3)", ap: 3,
          fx: function (s) { cash(s, -2000); if (rand() < p(0.45, (s.judgment || 0) * 0.01)) { setF(s, "c1x_money_youth"); judg(s, 1); return "앞사람이 목록을 사진으로 보내 줬다. 1층 발급기에서 세 장을 떼 접수까지 했다. -₩2,000, 판단 +1"; } men(s, -3); return "뗀 서류 하나는 필요 없는 거였다. 돌아오니 번호가 지나 있었다. -₩2,000, 정신 -3"; } },
        { labelKo: "집에서 온라인으로 신청한다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < p(0.25, kn(s, "it") * 0.05)) { setF(s, "c1x_money_youth"); return "인증을 세 번 다시 했다. 밤 열한 시에 접수 완료 화면이 떴다."; } men(s, -4); return "첨부 파일 형식이 안 맞는다는 오류가 계속 났다. 정신 -4"; } }
      ] },

    { id: "ch1x_money_creditclass", extra: true, act: 3, minDay: 70, place: "library", card: "library",
      titleKo: "신용 점수 강좌",
      descKo: "도서관 시청각실 '사회 초년생 생활 경제' 무료 강좌. 오늘은 신용 점수와 연체 기록 이야기다. 강사가 \"휴대폰 요금 연체도 기록이 남을 수 있어요\" 하자 몇 사람이 고개를 숙인다.",
      choices: [
        { labelKo: "끝까지 듣고 질문도 한다 (AP 3)", ap: 3,
          fx: function (s) { addKn(s, "economy", 1); if ((s.credit || 0) < 550 && rand() < 0.55) { cred(s, 5); return "강사가 작은 금액부터 밀리지 않고 쌓는 게 먼저라고 했다. 그 자리에서 요금 자동이체를 걸었다. 경제 지식 +1, 신용 +5"; } return "손을 들었지만 질문 시간이 끝났다. 필기만 세 장. 경제 지식 +1"; } },
        { labelKo: "자료집만 받아 나온다 (AP 1)", ap: 1,
          fx: function (s) { if (rand() < 0.4) { addKn(s, "economy", 1); return "밤에 자료집을 다 읽었다. 모르는 단어에 동그라미를 쳤다. 경제 지식 +1"; } men(s, -2); return "자료집은 가방 밑에서 구겨졌다. 정신 -2"; } },
        { labelKo: "열람실에서 자격증 공부 (AP 3, 체력 -5)", ap: 3, stam: -5,
          fx: function (s) { if (rand() < p(0.45, kn(s, "it") * 0.03)) { addKn(s, "it", 1); return "기출 두 회를 풀었다. 틀린 문제만 따로 적었다. 컴퓨터 지식 +1"; } men(s, -3); return "강좌 마이크 소리가 벽을 넘어왔다. 한 장도 못 넘겼다. 정신 -3"; } }
      ] },

    { id: "ch1x_money_nameloan", extra: true, act: 3, minDay: 75, place: "cafe", card: "cafe",
      when: function (s) { return s.housingId === "goshiwon"; },
      titleKo: "내 이름으로 개통",
      descKo: "고시원 옆방 형이 커피를 샀다. \"내가 신용이 막혀서 그래. 네 이름으로 휴대폰 한 대만 개통해 줘. 요금은 내가 내고, 고맙다고 한 달에 5만 원 줄게.\" 형은 지난달 내 라면을 두 번 채워 줬다.",
      choices: [
        { labelKo: "\"그래요, 한 대만\" 해 준다", integ: -1,
          fx: function (s) { cash(s, 50000); if (rand() < 0.35) { return "석 달 동안 요금도 그 형이 냈고 5만 원도 왔다. 불안했던 게 이상할 만큼 조용했다. +₩50,000"; } cred(s, -40); men(s, -8); return "첫 달 5만 원은 왔다(+₩50,000). 둘째 달 고지서는 내 이름으로 16만 원. 그 형 방은 비어 있었다. 신용 -40, 정신 -8"; } },
        { labelKo: "\"저도 연체가 있어서요\" 둘러댄다",
          fx: function (s) { if (rand() < p(0.55, ((s.credit || 0) < 500 ? 0.2 : 0))) { men(s, -2); return "\"아, 너도?\" 형이 오히려 내 어깨를 두드렸다. 거짓말이 너무 쉽게 넘어가서 커피가 썼다. 정신 -2"; } rep(-1); men(s, -5); return "\"그래? 은행 앱 한번 보여 줘 봐. 내가 봐 줄게.\" 말이 막혔다. 형은 웃으면서 일어났다. 그 뒤로 복도에서 인사를 안 받았다. 평판 -1, 정신 -5"; } },
        { labelKo: "다른 방법을 같이 찾아 준다 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < p(0.35, kn(s, "economy") * 0.04)) { men(s, 5); rep(1); return "선불 요금제 파는 매장을 찾아 줬다. 형이 \"이런 게 있었네\" 했다. 평판 +1, 정신 +5"; } men(s, -3); return "형은 듣는 둥 마는 둥 했다. \"됐어, 딴 사람한테 부탁할게.\" 정신 -3"; } }
      ] },

    // ───────── 4막 ─────────
    { id: "ch1x_money_overdue", extra: true, act: 4, minDay: 92, place: "bank", card: "bank",
      titleKo: "결제일 사흘 지남",
      descKo: "아침 문자. '카드 대금 86,000원 연체 3일째. 연체가 길어지면 신용 정보에 반영될 수 있습니다.' 들어올 돈은 모레다. 은행 앱의 숫자는 그보다 작다.",
      choices: [
        { labelKo: "있는 만큼 지금 넣는다 (AP 1)", ap: 1, reqCash: 10000,
          fx: function (s) { var a = Math.min(s.cash || 0, 50000); cash(s, -a); if (rand() < 0.6) { cred(s, -5); return "가진 돈에서 " + fmtKRW(a) + "을 먼저 넣었다(-" + fmtKRW(a) + "). 나머지는 모레. 연체 문자는 하루 더 왔다. 신용 -5"; } cred(s, -10); return "가진 돈을 털어 넣었지만(-" + fmtKRW(a) + ") 남은 금액에 연체 이자가 붙었다. 신용 -10"; } },
        { labelKo: "모레 한 번에 낸다 (정신 -4)", men: -4,
          fx: function (s) { if (rand() < p(0.5, ((s.credit || 0) - 500) * 0.002)) { return "모레 다 냈다. 점수 앱을 세 번 새로 고쳤다. 숫자는 그대로였다."; } cred(s, -20); return "닷새째 되는 날 점수 앱 숫자가 툭 떨어졌다. 신용 -20"; } },
        { labelKo: "동수에게 5만 원 빌린다 (AP 1)", ap: 1, req: function (s) { return has(s, "c1_met_dongsu"); },
          fx: function (s) { if (rand() < p(0.45, has(s, "c1_dongsu_close") ? 0.2 : 0)) { s.debt = (s.debt || 0) + 50000; men(s, -2); return "동수가 바로 보냈다. \"형, 이자는 붕어빵.\" 그날 다 냈다. 빚 +₩50,000, 정신 -2"; } cred(s, -10); men(s, -6); return "동수도 이번 달이 빠듯했다. 말을 꺼낸 게 미안했다. 신용 -10, 정신 -6"; } }
      ] },

    { id: "ch1x_money_youth_more", extra: true, act: 4, minDay: 93, card: "community", reqFlags: ["c1x_money_youth"],
      titleKo: "서류 보완 요청",
      descKo: "청년 주거 지원 담당자 문자. '소득 확인 서류 보완 필요. 이번 주 금요일까지 내지 않으면 이번 차수 심사에서 빠집니다.' 금요일엔 하루 일당 자리가 잡혀 있다. 지금 갈지, 금요일에 쪼개서 갈지, 미뤄 달라 할지.",
      choices: [
        { labelKo: "오늘 서류 떼서 바로 낸다 (₩3,000, AP 3)", ap: 3, reqCash: 3000, cash: -3000,
          fx: function (s) { if (rand() < p(0.6, (s.judgment || 0) * 0.01)) { cash(s, 120000); men(s, 4); return "발급기에서 세 장을 떼 창구에 바로 냈다. 3주 뒤 첫 지원금이 들어왔다. +₩120,000, 정신 +4"; } men(s, -5); return "서류 이름이 한 글자 달랐다. 금요일까지 다시 떼 올 틈이 없었다. 심사는 다음 차수로 넘어갔다. 정신 -5"; } },
        { labelKo: "금요일 점심시간에 뛰어간다 (체력 -10)", stam: -10,
          fx: function (s) { if (rand() < p(0.35, (s.judgment || 0) * 0.015)) { cash(s, 120000); return "12시 50분에 접수 도장을 받고 현장으로 뛰어 돌아왔다. 3주 뒤 첫 지원금이 들어왔다. +₩120,000"; } men(s, -6); return "창구 점심 교대 시간에 걸렸다. 20분 기다리다 그냥 돌아왔다. 정신 -6"; } },
        { labelKo: "담당자에게 다음 주로 미뤄 달라 한다 (정신 -3)", men: -3,
          fx: function (s) { if (rand() < p(0.25, (s.reputation || 0) * 0.01 + (s.judgment || 0) * 0.01)) { cash(s, 120000); return "\"월요일 아침 9시, 첫 번째로 오세요.\" 정말 9시에 갔다. 3주 뒤 첫 지원금이 들어왔다. +₩120,000"; } judg(s, 1); return "\"규정상 어려워요.\" 다음 차수 공고일을 달력에 적었다. 그땐 서류부터 다 떼 두기로 했다. 판단 +1"; } }
      ] },

    { id: "ch1x_money_dongsuaid", extra: true, act: 4, minDay: 97, place: "community", card: "community", reqFlags: ["c1_met_dongsu"],
      titleKo: "동수의 지원 신청서",
      descKo: "동수가 주민센터 대기석에서 신청서를 붙들고 있다. \"형, 가족 칸은 어떻게 써요. 우리 친형이랑 연락 안 한 지 오 년인데.\" 담당자는 사정 설명서를 따로 쓰라고 했다. 빈 종이 한 장을 둘이 내려다본다.",
      choices: [
        { labelKo: "있는 그대로 같이 쓰자고 한다 (AP 3)", ap: 3,
          fx: function (s) { if (rand() < p(0.45, kn(s, "economy") * 0.03 + (s.judgment || 0) * 0.01)) { men(s, 8); return "마지막 통화 날짜, 형이 이사 간 동네, 문자 한 줄 없는 오 년. 담당자가 읽더니 \"이 정도면 올려 볼게요\" 했다. 동수가 볼펜을 꼭 쥐고 있었다. 정신 +8"; } men(s, -4); return "두 장을 썼는데 증빙이 더 있어야 한단다. 동수가 \"됐어요, 형\" 하며 웃었다. 정신 -4"; } },
        { labelKo: "\"좀 세게 써야 돼\" 하고 부풀린다 (AP 2)", ap: 2, integ: -1,
          fx: function (s) { if (rand() < 0.4) { men(s, 3); return "연락이 끊긴 이유를 몇 줄 더 무겁게 적었다. 담당자는 고개를 끄덕였다. 동수는 오는 길 내내 말이 없었다. 정신 +3"; } men(s, -7); return "담당자가 한 줄을 짚었다. \"여기 적힌 건 확인 전화가 갑니다.\" 동수 얼굴이 하얘졌다. 그 줄을 지우고 다시 썼다. 정신 -7"; } },
        { labelKo: "동수가 직접 말하게 옆에만 있는다 (AP 2)", ap: 2,
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.01)) { judg(s, 1); men(s, 4); return "동수가 더듬더듬 말했다. 담당자가 듣다가 비슷한 경우에 쓰는 양식을 꺼내 줬다. 빈칸 셋만 채우면 됐다. 판단 +1, 정신 +4"; } men(s, -3); return "동수는 세 마디 하고 막혔다. \"다음에 올게요.\" 신청서를 접어 주머니에 넣었다. 정신 -3"; } }
      ] },

    { id: "ch1x_money_certeve", extra: true, act: 4, minDay: 106, place: "library", card: "exam",
      titleKo: "실기 시험 전날",
      descKo: "설 연휴가 끝난 첫 주, 컴퓨터 자격증 실기가 내일이다. 도서관 PC실은 저녁 여섯 시에 닫고 나한테는 컴퓨터가 없다. PC실 앞 대기 명단에 내 이름은 네 번째다.",
      choices: [
        { labelKo: "자리 날 때까지 기다린다 (AP 3)", ap: 3,
          fx: function (s) { if (rand() < p(0.4, kn(s, "it") * 0.05)) { addKn(s, "it", 1); men(s, 4); return "40분 만에 기출 한 회를 다 풀었다. 시간 안에 끝낸 건 처음이다. 컴퓨터 지식 +1, 정신 +4"; } men(s, -5); return "자리가 났을 땐 25분 남았다. 함수 하나에 막힌 채 불이 꺼졌다. 정신 -5"; } },
        { labelKo: "엑셀 강사에게 연락한다 (AP 2, 수강생만)", ap: 2, req: function (s) { return has(s, "c1x_money_class"); },
          fx: function (s) { if (rand() < p(0.5, (s.reputation || 0) * 0.01)) { addKn(s, "it", 1); men(s, 5); return "강사가 \"학원 PC 하나 비어요, 두 시간만\" 했다. 옆에서 내 실수 세 개를 짚어 줬다. 컴퓨터 지식 +1, 정신 +5"; } men(s, -2); return "답장은 밤 열 시에 왔다. '내일 파이팅하세요.' PC실은 이미 닫혀 있었다. 정신 -2"; } },
        { labelKo: "일찍 자고 일찍 간다 (체력 +10)", stam: 10,
          fx: function (s) { if ((s.mental || 0) < 50 || rand() < 0.3) { men(s, -6); return "누워도 머릿속에서 셀 주소가 돌았다. 새벽 세 시에 눈을 떴다. 정신 -6"; } return "푹 잤다. 시험장 가는 버스에서 머리가 맑았다."; } }
      ] },

    { id: "ch1x_money_ledger", extra: true, act: 4, minDay: 105, place: "cafe", card: "cafe",
      titleKo: "가계부와 적금 첫 달",
      descKo: "카페에서 한 달 치 가계부를 앱에 옮겼다. 고정으로 나가는 돈을 빼면 한 달에 15만 원쯤 남는다. 은행 앱엔 청년 적금 배너, 발밑엔 밑창이 벌어진 운동화, 휴대폰엔 쓰지도 못하는 비싼 요금제. 이번 달 남는 돈은 한 군데만 막을 수 있다.",
      choices: [
        { labelKo: "적금 첫 달을 넣는다 (₩50,000)", reqCash: 50000, cash: -50000,
          fx: function (s) { if (rand() < p(0.5, kn(s, "economy") * 0.03)) { cred(s, 10); men(s, 4); return "자동이체를 걸었다. 통장이 둘로 나뉘니 쓰는 돈이 눈에 보였다. 신용 +10, 정신 +4"; } men(s, -5); stam(s, -4); return "열흘 뒤 눈 녹은 길에서 운동화 밑창이 마저 떨어졌다. 생활비 통장이 바닥이라 테이프로 감고 다녔다. 정신 -5, 체력 -4"; } },
        { labelKo: "운동화부터 새로 산다 (₩35,000)", reqCash: 35000, cash: -35000,
          fx: function (s) { if (rand() < p(0.5, (s.judgment || 0) * 0.02)) { stam(s, 8); men(s, 2); return "발이 안 젖으니 하루가 덜 길었다. 현장에서 미끄러질 일도 줄었다. 체력 +8, 정신 +2"; } men(s, -4); return "싼 걸 골랐더니 2주 만에 옆이 또 벌어졌다. 적금 배너는 그사이 사라졌다. 정신 -4"; } },
        { labelKo: "요금제를 낮춘다 (위약금 ₩20,000)", reqCash: 20000, cash: -20000,
          fx: function (s) { if (rand() < p(0.45, kn(s, "economy") * 0.03)) { cash(s, 12000); judg(s, 1); return "통신사 매장에서 요금제를 바꿨다. 다음 달 고지서가 만 이천 원 줄었다(+₩12,000). 판단 +1"; } men(s, -4); return "싼 요금제 데이터는 열흘 만에 바닥났다. 공고 하나 보려고 카페를 찾아다녔다. 정신 -4"; } }
      ] }
  );
})();
