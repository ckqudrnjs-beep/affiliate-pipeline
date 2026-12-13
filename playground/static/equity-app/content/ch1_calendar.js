// 인생 모드 1장 「스물다섯, 바닥」 — 달력 사건(계절·명절) + 숨 돌리기 사건
// 1일 = 11월 1일. N일 = 11월 1일 + (N-1)일. 61일 = 12월 31일, 62일 = 1월 1일.
// 이 파일에서 새로 거는 플래그는 모두 c1c_ 로 시작한다.
var CH1 = (window.CH1 = window.CH1 || { events: [], quests: [] });

// ───────── 달력 전용 도우미 ─────────
var C1C_has = (s, f) => (s.storyFlags || []).includes(f);
var C1C_set = (s, f) => { s.storyFlags = s.storyFlags || []; if (!s.storyFlags.includes(f)) s.storyFlags.push(f); };
var C1C_men = (s, n) => { s.mental = Math.max(0, Math.min(100, (s.mental || 0) + n)); };
var C1C_stam = (s, n) => { s.stamina = Math.max(0, Math.min(s.maxStamina || 100, (s.stamina || 0) + n)); };
var C1C_hyg = (s, n) => { s.hygiene = Math.max(0, Math.min(100, (s.hygiene || 0) + n)); };
var C1C_cash = (s, n) => { s.cash = Math.max(0, (s.cash || 0) + n); };
var C1C_office = (s) => C1C_has(s, "c1_job_office") || C1C_has(s, "c1_path_office");
var C1C_stall = (s) => C1C_has(s, "c1_stall_owner") || C1C_has(s, "c1_path_stall");
var C1C_street = (s) => !s.housingId || s.housingId === "street_box";
var C1C_gosi = (s) => s.housingId === "goshiwon";
var C1C_room = (s) => s.housingId === "oneroom" || s.housingId === "officetel" || s.housingId === "penthouse";
var C1C_sy = (s) => C1C_has(s, "c1_sy_dating");
var C1C_ds = (s) => C1C_has(s, "c1_met_dongsu");

CH1.calendar = [
  // ───────── 11월 ─────────
  { id: "ch1c_first_cold", day: 6, card: "crisis_cold", when: (s) => !s.seenEvents.includes("ch1a1_cold_wave"), // 3R 비평 5: 영하 14도 한파 다음 날 '첫 추위'는 빼기
    titleKo: "첫 추위",
    descKo: (s) => C1C_street(s)
      ? "아침 기온 영하 2도. 깔고 잔 박스 끝에 서리가 앉았다. 손가락이 말을 안 듣는다."
      : C1C_gosi(s)
        ? "복도 창문 틈으로 찬바람이 샌다. 총무실 앞에 '난방은 밤 10시부터' 종이가 붙었다."
        : "창문에 김이 서렸다. 보일러를 켜려다 지난달 가스비 고지서가 먼저 떠오른다.",
    choices: (s) => [
      { labelKo: "시장에서 중고 패딩을 산다 (₩25,000)", reqCash: 25000, cash: -25000, stam: 5,
        fx: (s) => { if (rand() < 0.3) { C1C_men(s, -3); return "사흘 만에 지퍼가 터졌다. 옷핀으로 여미고 다닌다. 정신 -3"; } return "어깨가 좀 컸지만 바람이 안 들어왔다."; } },
      C1C_street(s)
        ? { labelKo: "주민센터 헌옷 나눔에 간다 (AP 2, 정신 -4)", ap: 2, men: -4,
            fx: (s) => { if (rand() < 0.55) { C1C_stam(s, 8); return "두꺼운 점퍼가 하나 남아 있었다. 담당자가 이름을 적어 갔다. 체력 +8"; } return "남은 건 아이 옷뿐이었다. 목도리 하나만 받아 왔다."; } }
        : { labelKo: "보일러는 아끼고 전기장판만 켠다 (체력 -5)", stam: -5,
            fx: (s) => { if (rand() < 0.35) { C1C_set(s, "c1c_cough"); return "아침마다 코가 막혔다. 목이 칼칼하다."; } C1C_cash(s, 8000); return "이번 달 가스비가 조금 덜 나왔다. +₩8,000"; } },
      { labelKo: "옷을 겹겹이 껴입고 버틴다 (체력 -8)", stam: -8,
        fx: (s) => { if (rand() < 0.4) { C1C_set(s, "c1c_cough"); C1C_men(s, -3); return "저녁부터 기침이 났다. 정신 -3"; } return "티셔츠 세 겹. 둔해졌지만 버틸 만했다."; } }
    ] },

  { id: "ch1c_suneung", day: 19, card: "exam",
    titleKo: "수능 날",
    descKo: (s) => "아침부터 학교 앞에 경찰 오토바이가 서 있다. 후배들이 줄지어 핫팩을 나눠 주고, 교문 앞 엄마들이 손을 모은다. " +
      (C1C_office(s) ? "회사 공지가 떴다. '오늘 출근 한 시간 늦춰서.'"
        : C1C_stall(s) ? "학교 앞은 오늘 대목이다. 끝나는 시간에 맞춰 따뜻한 걸 팔면 된다."
        : C1C_street(s) ? "칠 년 전 나도 저 안에 있었다. 지금 가진 건 가방 하나다."
        : "칠 년 전 나는 저 안에서 뭘 바랐더라."),
    choices: (s) => {
      const c = [
        { labelKo: "교문 앞 응원 나눔을 돕는다 (AP 3, 체력 -6)", ap: 3, stam: -6,
          fx: (s) => { if (rand() < 0.5) { C1C_men(s, 6); return "한 학부모가 귤 두 개를 쥐여 줬다. \"우리 애도 잘 봤으면.\" 정신 +6"; } C1C_men(s, 1); return "경찰이 \"길 막지 마세요\" 해서 담벼락에 붙어 서 있었다."; } },
        { labelKo: "나도 시험 하나 다시 볼까 알아본다 (AP 2)", ap: 2, men: -2, setFlags: ["c1c_exam_itch"],
          fx: (s) => { if (rand() < 0.5) { s.knowledge = s.knowledge || {}; s.knowledge.economy = (s.knowledge.economy || 0) + 1; return "자격증 일정표를 캡처해 뒀다. 접수비가 생각보다 비쌌다."; } return "검색만 한 시간. 뭘 볼지 정하지도 못했다."; } },
        { labelKo: "고개 숙이고 지나간다", men: -3,
          fx: (s) => { if (rand() < 0.4) { C1C_men(s, 5); return "생각해 보니 그날도 별일 아니었다. 오늘도 별일 아닐 거다."; } return "교문 닫히는 소리가 이상하게 오래 남았다."; } }
      ];
      if (C1C_stall(s)) c[1] = { labelKo: "학교 앞에서 장사한다 (AP 4, 체력 -10)", ap: 4, stam: -10,
        fx: (s) => { if (rand() < 0.6) { C1C_cash(s, 60000); return "시험 끝나고 나온 애들이 다 털어 갔다. +₩60,000"; } C1C_cash(s, 15000); return "단속반이 와서 자리를 옮겼다. +₩15,000"; } };
      return c;
    } },

  { id: "ch1c_kimjang", day: 24, card: "community",
    titleKo: "김장철",
    descKo: (s) => C1C_street(s)
      ? "주민센터 마당에 절인 배추가 산처럼 쌓였다. '김장 나눔 봉사자 모집 — 점심 제공.'"
      : C1C_gosi(s)
        ? "박씨가 복도에 써 붙였다. '토요일 김장. 손 보태면 한 통씩.'"
        : "계단에서 집주인 할머니가 붙잡는다. \"김장 좀 거들면 한 통 줄게.\"",
    choices: (s) => [
      { labelKo: "가서 돕는다 (AP 5, 체력 -15)", ap: 5, stam: -15,
        trust: C1C_gosi(s) ? { npc_goshiwon_mgr: 4 } : undefined,
        fx: (s) => { if (rand() < 0.6) { C1C_set(s, "c1c_kimchi"); C1C_men(s, 5); return "고무장갑 속 손이 빨갛게 됐다. 김치 한 통을 안고 왔다. 한 달은 반찬 걱정 없다."; } C1C_stam(s, 6); return "허리가 끊어질 것 같았다. 김치는 모자라서 수육 한 접시만 얻어먹었다."; } },
      { labelKo: "시장 포장김치를 산다 (₩15,000)", reqCash: 15000, cash: -15000,
        fx: (s) => { if (rand() < 0.25) { return "너무 셨다. 라면에 넣으니 그나마 먹을 만했다."; } C1C_set(s, "c1c_kimchi"); return "작은 통 하나. 아껴 먹기로 했다."; } },
      { labelKo: "바쁘다고 빠진다", men: -3,
        fx: (s) => { if (rand() < 0.35) { C1C_set(s, "c1c_kimchi_skip"); return "다음 날 마주치자 한마디 들었다. \"어제 안 보이더라?\""; } return "아무도 신경 쓰지 않았다. 그게 좀 서운했다."; } }
    ] },

  { id: "ch1c_big_sale", day: 27, card: "money",
    titleKo: "연말 대할인",
    descKo: (s) => "휴대폰이 쉬지 않고 울린다. '오늘 자정까지 최대 70%'. " +
      (C1C_street(s) ? "광고는 노숙하는 사람 휴대폰에도 똑같이 온다. 겨울 침낭 60% 할인."
        : C1C_office(s) ? "점심시간, 옆자리 사람들이 장바구니 화면을 서로 보여 준다."
        : C1C_gosi(s) ? "고시원 현관에 택배 상자가 탑처럼 쌓였다."
        : "장바구니에 담아 둔 이불이 반값이 됐다."),
    choices: [
      { labelKo: "겨울용품 딱 하나만 산다 (₩35,000)", reqCash: 35000, cash: -35000,
        fx: (s) => { if (rand() < 0.3) { C1C_men(s, -4); return "사진이랑 달랐다. 얇다. 반품비가 더 들어서 그냥 쓴다. 정신 -4"; } C1C_set(s, "c1c_winter_gear"); C1C_stam(s, 5); return "도착한 날 바로 썼다. 밤이 덜 길다."; } },
      { labelKo: "장바구니에 담아 두고 하루 더 고민한다 (판단 +1)", judg: 1, men: -2,
        fx: (s) => { if (rand() < 0.5) { C1C_men(s, -3); return "다음 날 품절. 괜히 억울했다."; } return "하루 지나니 별로 필요 없었다. 그 돈 그대로 있다."; } },
      { labelKo: "물류창고 단기 알바를 뛴다 (AP 6, 체력 -18)", ap: 6, stam: -18,
        fx: (s) => { if (rand() < 0.6) { C1C_cash(s, 55000); return "남이 산 상자를 밤새 옮겼다. +₩55,000"; } C1C_set(s, "c1c_sale_wage_late"); return "일당은 다음 주 지급이란다. 오늘 손에 쥔 건 없다."; } }
    ] },

  // ───────── 12월 ─────────
  { id: "ch1c_first_snow", day: 33, card: "snow",
    titleKo: "첫눈",
    descKo: (s) => (C1C_street(s) ? "자다 깨니 박스 위가 하얗다. 예쁘다는 생각보다 젖겠다는 생각이 먼저 든다."
      : C1C_gosi(s) ? "창문 없는 방이라 몰랐다. 단톡방에 사진이 올라오고서야 첫눈인 걸 알았다."
      : "창밖이 하얗다. 첫눈이다.") + (C1C_sy(s) ? " 서윤한테 문자가 왔다. '눈 와!!'" : ""),
    choices: (s) => {
      const c = [];
      if (C1C_sy(s)) c.push({ labelKo: "서윤 만나러 나간다 (AP 3, ₩20,000)", ap: 3, reqCash: 20000, cash: -20000,
        fx: (s) => { if (rand() < 0.6) { C1C_men(s, 10); C1C_set(s, "c1c_snow_sy"); return "둘이서 눈사람 대신 눈오리를 만들었다. 손이 얼었는데 웃음이 안 멈췄다. 정신 +10"; } C1C_men(s, 2); return "만나자마자 진눈깨비로 바뀌었다. 카페에서 신발만 말리다 헤어졌다."; } });
      c.push({ labelKo: "사진 찍어 엄마한테 보낸다 (AP 1)", ap: 1,
        fx: (s) => { if (rand() < 0.5) { C1C_men(s, 6); return "엄마가 바로 전화했다. 김장 얘기만 삼십 분. 정신 +6"; } C1C_men(s, -2); return "읽음 표시만 떴다. 바쁘신가 보다."; } });
      c.push({ labelKo: "눈 치우는 일을 거든다 (AP 4, 체력 -12)", ap: 4, stam: -12,
        fx: (s) => { if (rand() < 0.5) { C1C_cash(s, 30000); return "상가 관리인이 삽을 건네더니 끝나고 봉투를 줬다. +₩30,000"; } return "한참 치웠더니 고맙다며 귤 한 봉지. 땀이 식으니 추웠다."; } });
      if (c.length < 3) c.push({ labelKo: "그냥 이불 속에 있는다", stam: 5,
        fx: (s) => { if (rand() < 0.5) { C1C_men(s, -4); return "하루 종일 누워 있었더니 더 처졌다."; } return "오래간만에 푹 잤다."; } });
      return c;
    } },

  { id: "ch1c_dongji", day: 52, card: "food",
    titleKo: "동지 팥죽",
    descKo: (s) => "일 년 중 밤이 제일 긴 날. " + (C1C_street(s)
      ? "급식소에서 오늘은 팥죽이 나온다는 소문이 돌았다. 줄이 평소의 두 배다."
      : C1C_gosi(s) ? "박씨가 공용 주방에 팥죽 한 솥을 끓여 놨다. \"새알 먹은 만큼 나이 먹는 거야.\""
      : "시장 죽집 앞에 '동지 팥죽 7,000원' 종이가 붙었다."),
    choices: (s) => [
      { labelKo: C1C_room(s) ? "죽집에서 한 그릇 사 먹는다 (₩7,000)" : "팥죽 먹으러 간다 (AP 2)",
        ap: C1C_room(s) ? 0 : 2, reqCash: C1C_room(s) ? 7000 : undefined, cash: C1C_room(s) ? -7000 : undefined,
        fx: (s) => { if (rand() < 0.6) { C1C_stam(s, 15); C1C_men(s, 4); return "뜨거워서 후후 불어 먹었다. 새알이 쫀득했다. 체력 +15"; } C1C_men(s, -3); return "내 앞에서 솥이 바닥났다. 누룽지만 긁어 먹었다."; } },
      { labelKo: (C1C_ds(s) ? "두 그릇 사서 동수한테 간다" : "떡을 사서 엄마한테 부친다") + " (₩14,000)", reqCash: 14000, cash: -14000, men: 4,
        fx: (s) => { if (rand() < 0.55) { C1C_set(s, "c1c_juk_shared"); C1C_men(s, 4); return C1C_ds(s) ? "동수가 \"형, 나 나이 한 살 더 먹었다\" 하며 웃었다." : "엄마가 \"쓸데없이\" 하면서도 목소리가 밝았다."; } return C1C_ds(s) ? "동수가 안 보였다. 두 그릇을 혼자 먹었다. 배는 불렀다." : "택배가 연휴에 걸려 늦게 갔다. 떡이 굳었단다."; } },
      { labelKo: "긴 밤, 야간 일을 잡는다 (AP 5, 체력 -20)", ap: 5, stam: -20,
        fx: (s) => { if (rand() < 0.65) { C1C_cash(s, 45000); return "창밖이 밝아질 때까지 상자를 접었다. +₩45,000"; } C1C_cash(s, 20000); C1C_men(s, -5); return "반쯤 하다 물량이 끊겼다. 반나절 치만 받았다. +₩20,000"; } }
    ] },

  { id: "ch1c_xmas_eve", day: 54, card: "people",
    titleKo: "크리스마스 이브",
    descKo: (s) => C1C_sy(s) ? "서윤이 \"이브에 뭐 해?\" 하고 물었다. 동네 식당 예약은 다 찼다. 통장 잔고는 " + fmtKRW(s.cash) + "."
      : C1C_office(s) ? "팀 단톡방: '오늘은 다들 일찍 들어가요!' 오 팀장이 그 밑에 '근데 이것만' 하고 파일을 하나 올렸다."
      : C1C_stall(s) ? "거리에 캐럴이 넘친다. 오늘은 밤늦게까지 사람이 다닐 거다."
      : C1C_street(s) ? "거리마다 캐럴이다. 교회 앞에서 저녁 나눔을 한다는 현수막이 걸렸다."
      : "거리마다 캐럴이다. 단톡방엔 다들 약속 사진이다.",
    choices: (s) => {
      const c = [];
      if (C1C_sy(s)) c.push({ labelKo: "동네 산책하고 포장 케이크 (₩28,000)", reqCash: 28000, cash: -28000,
        fx: (s) => { if (rand() < 0.6) { C1C_men(s, 12); C1C_set(s, "c1c_xmas_sy"); return "놀이터 벤치에서 포크 두 개로 케이크를 먹었다. 서윤이 \"이게 더 좋다\" 했다. 정신 +12"; } C1C_men(s, 5); return "케이크가 상자 안에서 한쪽으로 쏠렸다. 둘이 한참 웃었다."; } });
      if (C1C_office(s)) c.push({ labelKo: "남아서 그 파일을 끝낸다 (AP 4)", ap: 4, men: -4,
        fx: (s) => { if (rand() < 0.5) { s.reputation = (s.reputation || 0) + 3; C1C_set(s, "c1c_xmas_overtime"); return "오 팀장이 나가면서 커피 쿠폰을 보냈다. '고마워.' 평판 +3"; } C1C_men(s, -4); return "끝내고 나오니 아홉 시. 아무도 모른다."; } });
      if (C1C_stall(s)) c.push({ labelKo: "밤 열 시까지 연다 (AP 5, 체력 -15)", ap: 5, stam: -15,
        fx: (s) => { if (rand() < 0.6) { C1C_cash(s, 90000); return "커플들이 줄을 섰다. +₩90,000"; } C1C_cash(s, 25000); return "여덟 시부터 비가 왔다. +₩25,000"; } });
      if (c.length < 2) c.push({ labelKo: "교회 저녁 나눔 줄에 선다 (AP 2, 정신 -3)", ap: 2, men: -3,
        fx: (s) => { if (rand() < 0.6) { C1C_stam(s, 18); return "카레에 귤 하나. 봉사하는 고등학생이 \"메리 크리스마스\" 했다. 체력 +18"; } C1C_stam(s, 6); return "줄이 길어서 빵 하나만 받았다. 체력 +6"; } });
      c.push({ labelKo: "일찍 들어가 혼자 쉰다", stam: 10,
        fx: (s) => { if (rand() < 0.5) { C1C_men(s, -6); return "창밖 소리가 더 크게 들렸다. 정신 -6"; } C1C_men(s, 3); return "아무것도 안 하는 날도 필요하다."; } });
      return c;
    } },

  { id: "ch1c_xmas_day", day: 55, card: "street",
    titleKo: "크리스마스",
    descKo: (s) => "거리가 이상하게 조용하다. 문 연 가게가 몇 없다. " +
      (C1C_street(s) ? "급식소도 오늘은 쉰다." : C1C_gosi(s) ? "고시원 복도에 컵라면 냄새만 돈다." : "냉장고엔 김치하고 계란 두 알.") +
      (C1C_ds(s) ? " 동수한테 문자. '형 뭐 해요?'" : ""),
    choices: (s) => [
      C1C_ds(s)
        ? { labelKo: "동수랑 붕어빵 사 들고 걷는다 (₩6,000)", reqCash: 6000, cash: -6000, men: 5,
            fx: (s) => { if (rand() < 0.5) { C1C_set(s, "c1c_xmas_dongsu"); return "동수가 \"내년 이맘땐 우리 둘 다 방 있다\" 했다. 진짜일까."; } C1C_men(s, -3); return "동수가 요즘 일이 안 풀린다고 털어놨다. 해 줄 말이 없었다."; } }
        : { labelKo: "문 연 분식집에서 혼밥 (₩7,000)", reqCash: 7000, cash: -7000, stam: 10,
            fx: (s) => { if (rand() < 0.4) { C1C_men(s, 4); return "사장님이 \"오늘 같은 날 혼자 왔네\" 하며 어묵을 하나 더 줬다."; } return "티브이에서 캐럴 특집이 나왔다. 다 먹고 바로 나왔다."; } },
      { labelKo: "복지관 성탄 봉사에 간다 (AP 4, 체력 -8)", ap: 4, stam: -8,
        fx: (s) => { if (rand() < 0.5) { s.reputation = (s.reputation || 0) + 2; C1C_men(s, 6); return "어르신 한 분이 끝까지 손을 놓지 않았다. 평판 +2"; } C1C_men(s, 1); return "설거지만 세 시간 했다. 끝나고 떡 한 팩."; } },
      { labelKo: "문 연 택배 분류장에서 일한다 (AP 6, 체력 -18)", ap: 6, stam: -18,
        fx: (s) => { if (rand() < 0.6) { C1C_cash(s, 70000); return "휴일 수당이 붙었다. +₩70,000"; } C1C_cash(s, 35000); C1C_men(s, -4); return "반나절 만에 물량이 끝났다. +₩35,000"; } }
    ] },

  { id: "ch1c_year_dinner", day: 59, card: "food",
    titleKo: "송년 저녁",
    descKo: (s) => C1C_office(s) ? "팀 송년회. 올해는 한정식집 저녁이다. 회비 3만 원. 막내가 \"꼭 오세요\" 한다."
      : C1C_stall(s) ? "시장 상인회 송년 저녁. 한 집당 2만 원. 터줏대감 아저씨들 얼굴 익힐 자리다."
      : C1C_ds(s) ? "동수가 \"우리끼리 송년회 해요. 떡볶이에 김밥\" 한다. 각자 5천 원씩."
      : "주민센터에서 문자가 왔다. '송년 나눔 저녁, 참가비 5천 원.'",
    choices: (s) => {
      const fee = C1C_office(s) ? 30000 : C1C_stall(s) ? 20000 : 5000;
      return [
        { labelKo: "간다 (" + fmtKRW(fee) + ", AP 3)", reqCash: fee, cash: -fee, ap: 3,
          fx: (s) => { if (rand() < 0.55) { C1C_men(s, 8); s.reputation = (s.reputation || 0) + 2; C1C_set(s, "c1c_year_dinner"); return C1C_office(s) ? "오 팀장이 \"올해 고생했다\"고 했다. 처음 듣는 말이었다. 평판 +2" : C1C_stall(s) ? "옆 가게 아저씨가 \"내년엔 자리 좋은 데 알아봐 줄게\" 했다. 평판 +2" : "떡볶이가 식을 때까지 떠들었다. 정신 +8"; } C1C_men(s, -4); return "구석 자리에서 밥만 먹었다. 다들 아는 얘기만 했다."; } },
        { labelKo: "인사만 하고 일찍 나온다 (AP 1)", ap: 1, cash: -Math.min(fee, 10000), reqCash: Math.min(fee, 10000),
          fx: (s) => { if (rand() < 0.5) { return "회비 일부만 내고 나왔다. 아무도 뭐라 안 했다."; } s.reputation = Math.max(0, (s.reputation || 0) - 1); return "\"벌써 가?\" 소리를 세 번 들었다. 평판 -1"; } },
        { labelKo: "핑계 대고 빠진다", men: -4,
          fx: (s) => { if (rand() < 0.4) { C1C_set(s, "c1c_year_dinner_skip"); s.reputation = Math.max(0, (s.reputation || 0) - 2); return "다음 날 단톡방에 단체 사진이 올라왔다. 나만 없었다. 평판 -2"; } C1C_stam(s, 8); return "혼자 라면 끓여 먹고 일찍 잤다. 몸은 편했다."; } }
      ];
    } },

  { id: "ch1c_year_end", day: 61, card: "study",
    titleKo: "12월 31일",
    descKo: (s) => "휴대폰 메모장을 열었다. 11월 1일 칸엔 '오늘 잘 곳'만 적혀 있다. " +
      ((s.cash || 0) >= 500000 ? "지금 통장엔 " + fmtKRW(s.cash) + ". 두 달 전엔 상상도 못 한 숫자다."
        : (s.cash || 0) < 30000 ? "지금 잔고는 " + fmtKRW(s.cash || 0) + ". 그래도 두 달을 버텼다."
        : "지금 잔고는 " + fmtKRW(s.cash) + ". 많지도 적지도 않다.") +
      (C1C_street(s) ? " 아직 지붕은 없다." : C1C_gosi(s) ? " 좁아도 내 방 문이 있다." : " 내 방에서 한 해를 닫는다."),
    choices: [
      { labelKo: "두 달 쓴 돈을 하나하나 적어 본다 (AP 3)", ap: 3, econ: 1,
        fx: (s) => { if (rand() < 0.5) { C1C_set(s, "c1c_budget"); return "편의점에서만 한 달 8만 원. 줄일 데가 보였다."; } C1C_men(s, -5); return "적다 보니 다 버티느라 쓴 돈이었다. 줄일 게 없었다. 정신 -5"; } },
      { labelKo: "동네 언덕에 올라 해 넘어가는 걸 본다 (체력 -8)", stam: -8,
        fx: (s) => { if (rand() < 0.55) { C1C_men(s, 10); return "해가 넘어갈 때까지 아무 생각 안 했다. 정신 +10"; } C1C_men(s, 2); return "구름이 껴서 해는 못 봤다. 바람만 맞고 내려왔다."; } },
      { labelKo: "일찍 잔다. 내일도 내일이다", stam: 12,
        fx: (s) => { if (rand() < 0.4) { C1C_men(s, -3); return "자정에 사방에서 휴대폰이 울렸다. 결국 깼다."; } return "눈 떠 보니 해가 바뀌어 있었다."; } }
    ] },

  // ───────── 1월 ─────────
  { id: "ch1c_new_year", day: 62, card: "holiday",
    titleKo: "새해 첫날",
    descKo: (s) => (C1C_street(s) ? "해돋이 보러 온 사람들 사이로 박스를 접어 들었다."
      : C1C_gosi(s) ? "복도에서 옆방 사람이 처음으로 말을 걸었다. \"새해 복 많이 받으세요.\""
      : "내 방에서 맞는 첫 새해다.") + (C1C_sy(s) ? " 자정에 맞춰 서윤이 보냈다. '올해도 잘 부탁해.'" : ""),
    choices: [
      { labelKo: "올해 목표 세 줄을 적는다 (AP 1, 판단 +1)", ap: 1, judg: 1, setFlags: ["c1c_ny_goal"],
        fx: (s) => { if (rand() < 0.5) { C1C_men(s, 5); return "1. 방. 2. 저축. 3. 엄마한테 전화 자주. 적고 나니 할 만해 보였다."; } C1C_men(s, -2); return "세 줄 다 '돈'이었다. 좀 웃겼다."; } },
      { labelKo: "엄마한테 새해 전화를 건다", men: 2,
        fx: (s) => { if (rand() < 0.5) { C1C_men(s, 8); return "엄마가 떡국 먹었냐고 세 번 물었다. 정신 +8"; } C1C_men(s, -5); return "\"형이랑은 연락하니?\" 그 말에 대답을 못 했다. 정신 -5"; } },
      { labelKo: "새해 첫날부터 일 나간다 (AP 5, 체력 -15)", ap: 5, stam: -15,
        fx: (s) => { if (rand() < 0.6) { C1C_cash(s, 65000); return "휴일 일당이 셌다. +₩65,000"; } C1C_cash(s, 30000); C1C_men(s, -4); return "사람이 많이 와서 일이 일찍 끝났다. +₩30,000"; } }
    ] },

  { id: "ch1c_cold_alert", day: 70, card: "crisis_cold",
    titleKo: "한파 특보",
    descKo: (s) => "재난 문자: 내일 아침 영하 16도. " + (C1C_street(s)
      ? "지하도 셔터가 오늘은 일찍 내려간다는 말이 돌았다."
      : C1C_gosi(s) ? "공용 샤워실 수도관이 얼었다. 박씨가 드라이기를 들고 쩔쩔맨다."
      : "보일러가 에러 숫자를 띄우고 멈췄다. 집주인은 전화를 안 받는다."),
    choices: (s) => C1C_street(s) ? [
      { labelKo: "쉼터 응급 잠자리로 간다 (AP 2)", ap: 2, men: -3,
        fx: (s) => { if (rand() < 0.65) { C1C_stam(s, 15); return "자리가 남아 있었다. 담요 두 장. 체력 +15"; } C1C_stam(s, -10); return "만석이었다. 대기 의자에서 밤을 새웠다. 체력 -10"; } },
      { labelKo: "목욕탕 수면실 (₩13,000)", reqCash: 13000, cash: -13000, hyg: 15,
        fx: (s) => { if (rand() < 0.7) { C1C_stam(s, 12); return "뜨거운 바닥에 등을 붙였다. 체력 +12"; } return "사람이 꽉 차서 복도에서 잤다."; } },
      { labelKo: "지하철 막차까지 타고 다닌다 (체력 -20)", stam: -20,
        fx: (s) => { if (rand() < 0.4) { C1C_set(s, "c1c_cough"); return "종점에서 내리니 새벽바람. 기침이 시작됐다."; } return "졸다 깨다 순환선을 세 바퀴 돌았다."; } }
    ] : C1C_gosi(s) ? [
      { labelKo: "목욕탕에 가서 씻는다 (₩9,000)", reqCash: 9000, cash: -9000, hyg: 20,
        fx: (s) => { if (rand() < 0.3) { C1C_stam(s, -5); return "젖은 머리로 돌아오다 머리가 띵해졌다. 체력 -5"; } return "오랜만에 몸이 풀렸다."; } },
      { labelKo: "박씨를 도와 수도관을 녹인다 (AP 3, 체력 -8)", ap: 3, stam: -8, trust: { npc_goshiwon_mgr: 5 },
        fx: (s) => { if (rand() < 0.55) { C1C_set(s, "c1c_gosi_pipe"); return "한 시간 만에 물이 나왔다. 박씨가 \"이번 달은 내가 기억할게\" 했다."; } C1C_hyg(s, -8); return "결국 안 녹았다. 손만 얼었다. 위생 -8"; } },
      { labelKo: "물티슈로 버틴다", hyg: -15,
        fx: (s) => { if (rand() < 0.5) { s.reputation = Math.max(0, (s.reputation || 0) - 1); return "출근길 버스에서 옆 사람이 슬쩍 자리를 옮겼다. 평판 -1"; } return "사흘 뒤 물이 나왔다."; } }
    ] : [
      { labelKo: "수리 기사를 부른다 (₩60,000)", reqCash: 60000, cash: -60000,
        fx: (s) => { if (rand() < 0.3) { C1C_stam(s, -8); return "부품이 없어서 내일 다시 온단다. 하룻밤은 그냥 떨었다. 체력 -8"; } return "삼십 분 만에 고쳤다. 방이 다시 데워졌다."; } },
      { labelKo: "집주인한테 계속 연락한다 (AP 2, 정신 -5)", ap: 2, men: -5,
        fx: (s) => { if (rand() < 0.5) { C1C_set(s, "c1c_landlord_fixed"); return "밤 열 시에 답이 왔다. 수리비는 주인이 낸단다."; } C1C_stam(s, -10); C1C_set(s, "c1c_landlord_cold"); return "답이 없다. 패딩 입고 잤다. 체력 -10"; } },
      { labelKo: "전기장판 하나로 버틴다 (체력 -10)", stam: -10,
        fx: (s) => { if (rand() < 0.3) { C1C_set(s, "c1c_pipe_burst"); C1C_men(s, -6); return "새벽에 베란다에서 뚝 소리가 났다. 수도관이 터졌다. 정신 -6"; } return "코끝이 시렸지만 아침이 왔다."; } }
    ] },

  { id: "ch1c_tax_papers", day: 76, card: "legal",
    titleKo: "연말정산 서류",
    descKo: (s) => C1C_office(s) ? "인사팀 공지: '연말정산 서류 1월 말까지. 월세 공제는 계약서랑 이체 내역 필수.' 처음 해 보는 거다."
      : C1C_stall(s) ? "시장 선배가 말한다. \"장사하는 사람은 오월에 따로 신고야. 영수증 하나도 버리지 마.\" 신발 상자에 영수증이 뒤죽박죽이다."
      : "예전 알바하던 곳에서 문자가 왔다. '원천징수 영수증 필요하면 받아 가세요.' 그게 뭔지 잘 모르겠다.",
    choices: [
      { labelKo: "서류를 하나하나 챙긴다 (AP 4)", ap: 4, econ: 2,
        fx: (s) => { if (rand() < 0.55) { C1C_set(s, "c1c_tax_refund"); return "계산해 보니 조금 돌려받을 수도 있겠다. 확실하진 않다."; } C1C_men(s, -4); return "서류 하나가 빠졌다. 다시 떼러 가야 한다. 정신 -4"; } },
      { labelKo: "아는 사람한테 물어본다 (AP 1)", ap: 1,
        fx: (s) => { if (rand() < 0.5) { s.knowledge = s.knowledge || {}; s.knowledge.economy = (s.knowledge.economy || 0) + 1; return "한 시간 동안 친절하게 알려 줬다. 대신 나중에 밥 한 번 사기로."; } s.reputation = Math.max(0, (s.reputation || 0) - 1); return "\"그런 것도 몰라?\" 소리만 들었다. 평판 -1"; } },
      { labelKo: "올해는 그냥 넘긴다", men: 2,
        fx: (s) => { if (rand() < 0.4) { C1C_set(s, "c1c_tax_miss"); return "편했다. 나중에 '받을 수 있었던 돈'이라는 말을 듣기 전까지는."; } return "아무 일도 없었다. 아직은."; } }
    ] },

  // ───────── 2월: 설 ─────────
  { id: "ch1c_seol_ticket", day: 94, card: "parents",
    titleKo: "설 기차표",
    descKo: (s) => "설 연휴 기차표 예매가 열렸다. 엄마 문자: '내려오면 좋고, 바쁘면 말고.' " +
      (C1C_street(s) ? "왕복 차비가 지금 가진 돈보다 많을 수도 있다."
        : C1C_office(s) ? "연휴 앞뒤로 연차 하루씩 붙이면 닷새다. 눈치는 좀 보인다."
        : C1C_stall(s) ? "명절 앞은 대목이다. 가게를 닫으면 그만큼 빈다."
        : "형도 내려온단다."),
    choices: [
      { labelKo: "기차표를 산다 (₩56,000)", reqCash: 56000, cash: -56000, setFlags: ["c1c_going_home"],
        fx: (s) => { if (rand() < 0.4) { C1C_set(s, "c1c_standing"); return "좌석은 다 나가고 입석만 남았다. 세 시간 서서 가야 한다."; } return "창가 자리. 엄마한테 도착 시간을 보냈다."; } },
      { labelKo: "심야 버스로 간다 (₩32,000)", reqCash: 32000, cash: -32000, setFlags: ["c1c_going_home"],
        fx: (s) => { if (rand() < 0.5) { C1C_stam(s, -10); return "고속도로가 막혀 여섯 시간 걸릴 거라고 한다. 체력 -10"; } return "새벽에 도착하는 표. 엄마가 터미널에 나오겠단다."; } },
      { labelKo: "이번엔 못 간다고 한다", setFlags: ["c1c_not_home"], men: -6,
        fx: (s) => { if (rand() < 0.5) { return "엄마: \"그래, 몸 챙겨.\" 짧은 답이 더 마음에 걸렸다."; } C1C_men(s, -4); C1C_set(s, "c1c_bro_sour"); return "형한테서 문자. '너 또 빠지냐.' 정신 -4"; } }
    ] },

  { id: "ch1c_seol_money", day: 98, card: "holiday",
    titleKo: "명절 봉투",
    descKo: (s) => (C1C_has(s, "c1c_going_home") ? "내려가기 전 계산기를 두드린다. 엄마 용돈, 조카 세뱃돈, 장보기." : "못 내려가는 대신 돈이라도 보낼까. 계좌 이체 화면을 몇 번이고 열었다 닫았다.") +
      " 잔고 " + fmtKRW(s.cash || 0) + "." + ((s.cash || 0) < 60000 ? " 봉투 하나 채우기도 빠듯하다." : ""),
    choices: [
      { labelKo: "엄마 용돈을 넉넉히 (₩200,000)", reqCash: 200000, cash: -200000,
        fx: (s) => { if (rand() < 0.4) { C1C_cash(s, 100000); C1C_men(s, 4); return "엄마가 반을 돌려보냈다. \"너 쓸 데 써.\" +₩100,000"; } C1C_men(s, 8); C1C_set(s, "c1c_mom_allowance"); return "엄마 목소리가 한 톤 올라갔다. 정신 +8"; } },
      { labelKo: "조카 세뱃돈만 챙긴다 (₩50,000)", reqCash: 50000, cash: -50000,
        fx: (s) => { if (rand() < 0.5) { C1C_men(s, 4); return "조카가 영상통화에서 봉투 들고 춤을 췄다."; } C1C_men(s, -3); return "형이 \"됐다, 너나 챙겨\" 했다. 고마운 건지 서운한 건지."; } },
      { labelKo: "돈 대신 몸으로 때운다 (정신 -6)", men: -6, setFlags: ["c1c_holiday_labor"],
        fx: (s) => { if (rand() < 0.5) { return C1C_has(s, "c1c_going_home") ? "장보기, 전 부치기, 설거지 다 내가 하기로 했다." : "엄마 집 보일러 점검 예약을 대신 잡아 드렸다. 그게 다였다."; } C1C_set(s, "c1c_bro_sour"); return "형이 \"말로만\" 하고 웃었다. 농담인지 모르겠다."; } }
    ] },

  { id: "ch1c_seollal", day: 100, card: "holiday",
    titleKo: "설날",
    descKo: (s) => {
      if (C1C_has(s, "c1c_going_home")) {
        if (C1C_office(s)) return "엄마가 '우리 애 회사 다녀' 하고 동네에 벌써 다 말해 놨다. 형은 떡국 앞에서 \"월급 얼마 받냐\"부터 묻는다.";
        if (C1C_stall(s)) return "엄마가 \"장사는 잘 되니\" 하며 떡국에 고기를 더 얹는다. 형이 \"그거 언제까지 할 건데\" 한다.";
        return "형이 \"요즘 뭐 하고 사냐\" 묻는다. 엄마가 얼른 떡국 그릇을 내 앞으로 민다.";
      }
      if (C1C_street(s)) return "설날 아침. 급식소는 쉬고, 역 대합실엔 선물 꾸러미 든 사람들뿐이다. 엄마 전화가 울린다.";
      if (C1C_gosi(s)) return "고시원이 텅 비었다. 공용 주방에 박씨가 놓고 간 떡국 떡 한 봉지. 엄마 전화가 울린다.";
      return "혼자 맞는 설날 아침. 영상통화 너머로 조카가 세배를 한다. 형이 화면 밖에서 \"밥은 먹냐\" 한다.";
    },
    choices: (s) => C1C_has(s, "c1c_going_home") ? [
      { labelKo: "형 질문에 솔직하게 답한다 (정신 -5)", men: -5,
        fx: (s) => { if (rand() < 0.5) { C1C_set(s, "c1c_bro_soft"); C1C_men(s, 10); return "형이 한참 듣다가 말했다. \"나도 가게 처음 할 때 그랬다.\" 정신 +10"; } C1C_men(s, -5); C1C_set(s, "c1c_bro_sour"); return "형이 \"그러니까 내가 뭐랬냐\" 했다. 엄마가 상을 탁 쳤다. 정신 -5"; } },
      { labelKo: "웃으며 넘기고 설거지를 맡는다 (AP 3, 체력 -10)", ap: 3, stam: -10,
        fx: (s) => { if (rand() < 0.55) { C1C_men(s, 6); return "엄마가 옆에서 행주를 들고 조용히 말했다. \"잘 버티고 있네.\""; } return "설거지는 끝났다. 하고 싶은 말은 못 했다."; } },
      { labelKo: "엄마랑 둘이 동네를 걷는다 (AP 2)", ap: 2,
        fx: (s) => { if (rand() < 0.6) { C1C_men(s, 10); C1C_set(s, "c1c_mom_walk"); return "엄마가 시장 국밥집 아주머니한테 나를 자랑했다. 정신 +10"; } C1C_men(s, -3); return "엄마 걸음이 많이 느려졌다. 그게 마음에 걸렸다."; } }
    ] : [
      { labelKo: "영상통화로 세배한다 (AP 1)", ap: 1,
        fx: (s) => { if (rand() < 0.55) { C1C_men(s, 8); return "엄마가 화면에 대고 덕담을 길게 했다. 정신 +8"; } C1C_men(s, -6); return C1C_street(s) ? "엄마가 \"거기 어디니, 시끄럽네\" 했다. 대합실이라고는 못 했다. 정신 -6" : "엄마가 \"내년엔 꼭 와\" 했다. 정신 -6"; } },
      { labelKo: "떡국을 끓여 먹는다 (₩8,000)", reqCash: 8000, cash: -8000, stam: 12,
        fx: (s) => { if (rand() < 0.5) { C1C_men(s, 5); return "계란 지단까지 부쳤다. 나이 한 살 먹었다."; } C1C_men(s, -3); return "혼자 먹는 떡국은 금방 붇었다."; } },
      { labelKo: "명절 단기 일을 나간다 (AP 5, 체력 -15)", ap: 5, stam: -15,
        fx: (s) => { if (rand() < 0.6) { C1C_cash(s, 80000); C1C_men(s, -3); return "명절 일당이 두 배였다. 다들 집에 갔는데 나는 여기 있다. +₩80,000"; } C1C_cash(s, 40000); return "오전만 일이 있었다. +₩40,000"; } }
    ] },

  { id: "ch1c_graduation", day: 104, card: "people",
    titleKo: "졸업 시즌",
    descKo: (s) => "길에 꽃다발 파는 좌판이 늘었다. 근처 대학 졸업식이다. " +
      (C1C_office(s) ? "회사 막내가 졸업식이라 반차를 냈다. 다음 주엔 신입이 온다. 이제 나도 막내가 아니다."
        : C1C_sy(s) ? "서윤 동생도 오늘 졸업한단다. 같이 가자고 한다."
        : "학사모 쓴 또래들 사이를 지나간다."),
    choices: [
      { labelKo: "꽃다발 좌판 알바를 한다 (AP 5, 체력 -12)", ap: 5, stam: -12,
        fx: (s) => { if (rand() < 0.6) { C1C_cash(s, 50000); return "오전 장사로 다 팔았다. +₩50,000"; } C1C_cash(s, 20000); return "비가 와서 꽃이 다 젖었다. +₩20,000"; } },
      { labelKo: "야간 강좌나 학점 과정을 알아본다 (AP 2)", ap: 2, setFlags: ["c1c_school_look"],
        fx: (s) => { if (rand() < 0.5) { s.knowledge = s.knowledge || {}; s.knowledge.economy = (s.knowledge.economy || 0) + 1; return "주민센터 연계 무료 과정이 있었다. 3월에 신청해 보기로."; } C1C_men(s, -4); return "학기당 등록금을 보고 창을 닫았다. 정신 -4"; } },
      { labelKo: "사진 찍는 사람들 피해 돌아간다", men: -3,
        fx: (s) => { if (rand() < 0.4) { C1C_men(s, 6); return "어떤 졸업생이 길에서 엄마를 안고 울었다. 이상하게 힘이 났다."; } return "괜히 먼 길로 돌았다."; } }
    ] },

  { id: "ch1c_moving_season", day: 106, card: "moving",
    titleKo: "이사철",
    descKo: (s) => "부동산 유리문에 매물 종이가 새로 붙었다. 2월은 방이 제일 많이 나오는 달이다. " +
      (C1C_street(s) ? "보증금 없이 들어갈 방은 한 장도 없다."
        : C1C_gosi(s) ? "고시원 월세면 반지하 원룸 월세랑 얼마 차이 안 난다는 말을 들었다."
        : "지금 방 계약서를 꺼내 만기일을 다시 봤다."),
    choices: [
      { labelKo: "부동산 세 군데를 돈다 (AP 5, 체력 -10)", ap: 5, stam: -10, econ: 1,
        fx: (s) => { if (rand() < 0.4) { C1C_set(s, "c1c_room_lead"); return "골목 안쪽 원룸 하나. 중개인이 \"이건 금방 나가요\" 했다. 진짜인지는 모르겠다."; } C1C_men(s, -4); return "보여 준 방마다 곰팡이 냄새가 났다. 정신 -4"; } },
      { labelKo: "이삿짐 센터 하루 일을 한다 (AP 6, 체력 -20)", ap: 6, stam: -20,
        fx: (s) => { if (rand() < 0.6) { C1C_cash(s, 75000); return "5층 엘리베이터 없는 집. 다리가 후들거렸다. +₩75,000"; } C1C_cash(s, 75000); C1C_set(s, "c1c_back_strain"); return "일당은 받았는데 허리가 삐끗했다. +₩75,000"; } },
      { labelKo: "지금은 아니다. 돈부터 모은다", men: -2, judg: 1,
        fx: (s) => { if (rand() < 0.5) { return "통장 잔고를 보고 고개를 끄덕였다. 아직이다."; } C1C_men(s, -3); return "그날 본 매물이 다음 날 '계약 완료'로 바뀌었다."; } }
    ] },

  { id: "ch1c_daeboreum", day: 114, card: "holiday",
    titleKo: "정월대보름",
    descKo: (s) => "시장에 부럼과 오곡밥이 깔렸다. 떡집 할머니가 \"부럼 깨야 일 년 부스럼 안 난다\" 한다. " +
      (C1C_street(s) ? "공원에선 달집 태우기 대신 오곡밥 나눔을 한단다." : C1C_sy(s) ? "서윤이 '오늘 달 크대' 하고 사진을 보냈다." : "오늘 밤 달이 크다고 한다."),
    choices: (s) => [
      { labelKo: "부럼 한 봉지 산다 (₩5,000)", reqCash: 5000, cash: -5000,
        fx: (s) => { if (rand() < 0.5) { C1C_men(s, 5); return "호두를 깨다 어금니가 찌릿했다. 그래도 웃겼다. 정신 +5"; } C1C_set(s, "c1c_burum"); return C1C_ds(s) ? "반은 동수한테 줬다. \"형 올해 부스럼 안 나겠다.\"" : "옆방 사람한테 반 나눴다. 처음으로 이름을 알았다."; } },
      { labelKo: "오곡밥 나눔 행사를 돕는다 (AP 3, 체력 -8)", ap: 3, stam: -8,
        fx: (s) => { if (rand() < 0.55) { C1C_stam(s, 12); s.reputation = (s.reputation || 0) + 1; return "끝나고 남은 오곡밥을 한 봉지 싸 줬다. 평판 +1"; } return "줄이 길어 배식만 세 시간. 밥은 다 나갔다."; } },
      { labelKo: "밤에 달 보면서 소원을 빈다 (AP 1)", ap: 1,
        fx: (s) => { if (rand() < 0.5) { C1C_men(s, 6); return "소원은 하나만 빌었다. 방."; } C1C_men(s, -2); return "구름 때문에 달이 안 보였다. 그냥 빌었다."; } }
    ] },

  { id: "ch1c_lease_renew", day: 117, card: "housing",
    titleKo: "계약 갱신 철",
    descKo: (s) => C1C_room(s) ? "집주인 문자: '다음 계약부터 월세 5만 원 올릴게요. 요즘 다 올라서.' 답장 칸에 커서만 깜빡인다."
      : C1C_gosi(s) ? "박씨가 총무실 창문을 열고 말한다. \"3월부터 2만 원 올라요. 위에서 정한 거라 나도 어쩔 수 없어.\""
      : "주민센터 게시판에 '청년 임대주택 입주자 모집' 공고. 마감은 다음 주. 서류가 여섯 가지다.",
    choices: (s) => C1C_street(s) ? [
      { labelKo: "서류를 모아 신청한다 (AP 5, ₩10,000)", ap: 5, reqCash: 10000, cash: -10000, setFlags: ["c1c_rent_apply"],
        fx: (s) => { if (rand() < 0.3) { C1C_set(s, "c1c_rent_waitlist"); C1C_men(s, 8); return "접수 번호를 받았다. 예비 순번이라도 있다는 게 어디냐. 정신 +8"; } C1C_men(s, -4); return "주소지 증명이 안 돼서 서류가 반려될 수도 있단다. 정신 -4"; } },
      { labelKo: "상담 창구에 먼저 물어본다 (AP 2)", ap: 2,
        fx: (s) => { if (rand() < 0.5) { C1C_set(s, "c1c_rent_info"); return "쉼터 주소로도 된다는 답을 들었다. 다음 공고를 노리기로."; } return "담당자가 휴가였다. 쪽지만 남겼다."; } },
      { labelKo: "어차피 안 될 거다. 넘긴다", men: -5,
        fx: (s) => { if (rand() < 0.4) { C1C_men(s, -3); return "나중에 동수 아는 사람이 붙었다는 소식을 들었다."; } return "그 시간에 일을 했다. 그게 맞았는지는 모르겠다."; } }
    ] : [
      { labelKo: "올려 준다. 이사는 더 비싸다", men: -3, setFlags: ["c1c_rent_up"],
        fx: (s) => { if (rand() < 0.5) { return "계산해 보니 일 년에 " + (C1C_gosi(s) ? "24만" : "60만") + " 원. 한숨이 나왔다."; } C1C_men(s, 3); return C1C_gosi(s) ? "박씨가 \"대신 창문 있는 방 나면 먼저 말해 줄게\" 했다." : "집주인이 \"그럼 도배는 새로 해 줄게요\" 했다."; } },
      { labelKo: "깎아 달라고 부탁해 본다 (AP 2, 정신 -4)", ap: 2, men: -4,
        trust: C1C_gosi(s) ? { npc_goshiwon_mgr: -3 } : undefined,
        fx: (s) => { if (rand() < 0.45) { C1C_set(s, "c1c_rent_half"); return "반만 올리기로 했다. 대신 \"다음엔 없어요\"란다."; } C1C_set(s, "c1c_rent_up"); C1C_set(s, "c1c_rent_awkward"); return "\"싫으면 나가셔도 돼요.\" 그 뒤로 마주치면 어색하다."; } },
      { labelKo: "이번 기회에 옮길 방을 알아본다 (AP 4)", ap: 4, setFlags: ["c1c_rent_shop"],
        fx: (s) => { if (rand() < 0.4) { C1C_set(s, "c1c_room_lead"); return "비슷한 값에 볕 드는 방을 하나 봤다. 보증금이 문제다."; } C1C_men(s, -5); return "지금 값에 지금만 한 방이 없었다. 정신 -5"; } }
    ] }
];

// ───────── 숨 돌리기 사건 (불운이 이어질 때 이야기 감독이 꺼낸다) ─────────
CH1.relief = [
  { id: "ch1r_dongsu_food", card: "food", reqFlags: ["c1_met_dongsu"],
    titleKo: "동수의 비닐봉지",
    descKo: (s) => "동수가 비닐봉지를 내민다. 도시락 두 개, 아직 따뜻하다. \"일하는 데서 남은 거예요. 형 요즘 얼굴이 말이 아니던데.\"" + (C1C_street(s) ? "" : " 문 앞까지 찾아왔다."),
    choices: [
      { labelKo: "고맙게 받아 먹는다 (체력 +20, 정신 -3)", stam: 20, men: -3,
        fx: (s) => { if (rand() < 0.4) { C1C_set(s, "c1c_owe_dongsu"); return "다 먹고 나서 동수가 \"다음엔 형이 사요\" 했다. 웃었지만 마음에 남았다."; } return "둘이 말없이 먹었다. 국물까지 다 마셨다."; } },
      { labelKo: "같이 먹고 음료는 내가 산다 (₩4,000)", reqCash: 4000, cash: -4000, stam: 12, men: 4,
        fx: (s) => { if (rand() < 0.5) { C1C_set(s, "c1c_dongsu_even"); return "\"이러면 우리 쌤쌤이다.\" 동수가 캔을 부딪쳤다."; } return "동수가 자꾸 반을 내 쪽으로 밀었다."; } },
      { labelKo: "괜찮다고 돌려보낸다 (정신 -5)", men: -5,
        fx: (s) => { if (rand() < 0.5) { C1C_set(s, "c1c_dongsu_hurt"); return "동수가 봉지를 들고 한참 서 있다 갔다. 괜한 고집이었나."; } return "\"그럼 내가 두 개 먹는다?\" 동수는 웃으며 갔다."; } }
    ] },

  { id: "ch1r_aid_notice", card: "community",
    titleKo: "긴급 지원 안내",
    descKo: (s) => "주민센터 복지 담당이 먼저 불렀다. \"요즘 많이 힘드시죠. 긴급 생계 지원 신청 한번 해 보실래요? 대신 소득이랑 가족 확인을 해야 해요.\"" + (C1C_office(s) ? " 회사 다닌다고 하면 안 될 수도 있다." : ""),
    choices: [
      { labelKo: "신청서를 쓴다 (AP 4, 정신 -6)", ap: 4, men: -6, setFlags: ["c1c_aid_record"],
        fx: (s) => { if (rand() < (C1C_office(s) ? 0.3 : 0.6)) { C1C_cash(s, 200000); return "열흘 뒤 지원금이 들어왔다. +₩200,000. 엄마한테도 확인 전화가 갔다고 한다."; } return "심사 대기. 결과는 언제 나올지 모른단다."; } },
      { labelKo: "상담만 받고 정보를 챙긴다 (AP 1)", ap: 1, judg: 1,
        fx: (s) => { if (rand() < 0.5) { C1C_set(s, "c1c_aid_info"); return "무료 건강검진, 쌀 지원, 일자리 연계 목록을 받았다."; } return "번호표가 밀려 한 시간 기다렸다. 종이 한 장 받았다."; } },
      { labelKo: "아직은 괜찮다고 한다", men: 3,
        fx: (s) => { if (rand() < 0.4) { C1C_men(s, -6); return "돌아오는 길에 후회가 밀려왔다. 정신 -6"; } return "괜찮다고 말하니 정말 조금 괜찮아졌다."; } }
    ] },

  { id: "ch1r_kim_extra", card: "work", reqFlags: ["c1_kim_met"],
    titleKo: "김 사장의 주말 일",
    descKo: "고물상 김 사장이 전화했다. \"주말에 창고 정리할 사람이 필요한데. 일당 6만. 대신 다음 달 첫 주는 비워 놔.\"",
    choices: [
      { labelKo: "한다 (AP 6, 체력 -18)", ap: 6, stam: -18, trust: { npc_scrap_boss: 4 }, setFlags: ["c1c_kim_owed"],
        fx: (s) => { if (rand() < 0.7) { C1C_cash(s, 60000); return "녹슨 철판을 하루 종일 옮겼다. +₩60,000. 다음 달 첫 주는 약속이다."; } C1C_cash(s, 60000); C1C_stam(s, -10); return "철판에 손등을 긁혔다. 김 사장이 밴드를 던져 줬다. +₩60,000, 체력 -10"; } },
      { labelKo: "반나절만 하겠다고 한다 (AP 3, 체력 -8)", ap: 3, stam: -8,
        fx: (s) => { if (rand() < 0.5) { C1C_cash(s, 30000); return "\"반나절이면 반이지.\" +₩30,000"; } C1C_cash(s, 25000); if (s.trust) s.trust.npc_scrap_boss = (s.trust.npc_scrap_boss || 0) - 2; return "김 사장이 \"요즘 애들은\" 하며 2만 5천 원을 줬다."; } },
      { labelKo: "이번엔 못 한다고 한다", men: -2,
        fx: (s) => { if (rand() < 0.4) { if (s.trust) s.trust.npc_scrap_boss = (s.trust.npc_scrap_boss || 0) - 3; return "\"알았다.\" 전화가 툭 끊겼다."; } return "\"그래, 쉬어라.\" 생각보다 담담했다."; } }
    ] },

  { id: "ch1r_park_grace", card: "neighbor", when: (s) => s.housingId === "goshiwon",
    titleKo: "일주일만",
    descKo: "월세 날. 박씨가 장부를 덮으며 말한다. \"일주일 더 줄게. 그 대신 그동안 복도 청소랑 분리수거 좀 해.\"",
    choices: [
      { labelKo: "고맙다고 하고 청소를 맡는다 (AP 2 × 일주일, 체력 -10)", ap: 2, stam: -10, trust: { npc_goshiwon_mgr: 6 }, setFlags: ["c1c_park_grace"],
        fx: (s) => { if (rand() < 0.3) { C1C_men(s, -5); return "새벽에 분리수거하다 옆방 사람이 \"총무 새로 왔어요?\" 했다. 정신 -5"; } return "박씨가 지나가며 \"깨끗하네\" 했다. 한 주 숨통이 트였다."; } },
      { labelKo: "있는 돈 털어 반이라도 낸다", men: -3,
        fx: (s) => { const half = Math.min(s.cash || 0, 120000); C1C_cash(s, -half); if (rand() < 0.5) { return fmtKRW(half) + "을 냈다. 박씨가 \"나머지는 다음 주\" 하고 장부에 적었다."; } C1C_set(s, "c1c_park_grace"); return fmtKRW(half) + "을 냈다. 박씨가 \"청소는 안 해도 돼\" 했다. 그게 더 미안했다."; } },
      { labelKo: "괜찮다고, 오늘 어떻게든 구해 오겠다고 한다 (AP 4)", ap: 4, men: -6,
        fx: (s) => { if (rand() < 0.45) { C1C_cash(s, 50000); return "급하게 하루 일을 구했다. +₩50,000. 박씨는 아무 말 안 했다."; } C1C_set(s, "c1c_park_grace"); return "못 구했다. 박씨가 \"그러니까 일주일 준다잖아\" 하고 웃었다."; } }
    ] },

  { id: "ch1r_wallet_back", card: "money",
    titleKo: "돌아온 지갑",
    descKo: "모르는 번호. \"혹시 지갑 잃어버리셨어요? 버스 정류장 의자에 있었어요.\" 흘린 줄도 몰랐다. 현금 3만 원 그대로란다.",
    choices: [
      { labelKo: "찾으러 가서 사례로 음료를 산다 (AP 2, ₩5,000)", ap: 2, cash: 25000,
        fx: (s) => { if (rand() < 0.5) { C1C_men(s, 8); return "대학생이었다. \"저도 잃어버려 봐서요.\" 정신 +8"; } return "사례는 한사코 거절했다. 음료는 결국 내가 마셨다."; } },
      { labelKo: "택배로 보내 달라고 부탁한다 (₩4,000 착불)", cash: 26000, men: -2,
        fx: (s) => { if (rand() < 0.3) { C1C_set(s, "c1c_wallet_lost_again"); C1C_cash(s, -26000); return "택배가 사흘째 안 온다. 송장 번호도 없다."; } return "이틀 뒤 도착. 쪽지가 들어 있었다. '힘내세요.'"; } },
      { labelKo: "연락처를 받아 두고 나중에 꼭 갚겠다고 한다 (AP 2)", ap: 2, cash: 30000, setFlags: ["c1c_stranger_owed"],
        fx: (s) => { if (rand() < 0.5) { return "\"그럼 나중에 밥 한 번요.\" 번호를 저장했다. 지킬 수 있을까."; } C1C_men(s, -2); return "\"괜찮은데요…\" 어색하게 번호를 주고받았다."; } }
    ] },

  { id: "ch1r_mom_parcel", card: "parents",
    titleKo: "엄마 택배",
    descKo: (s) => (C1C_street(s) ? "주민센터로 택배가 왔다. 엄마가 주소를 물어 물어 보냈다." : "문 앞에 택배 상자.") + " 반찬통 네 개, 내복 두 벌, 그리고 하얀 봉투. 봉투엔 5만 원과 '밥 잘 챙겨 먹어'.",
    choices: [
      { labelKo: "다 받고 바로 전화한다", cash: 50000, stam: 10,
        fx: (s) => { if (rand() < 0.5) { C1C_men(s, 6); return "엄마가 \"반찬 남기지 마\"만 다섯 번 했다. 정신 +6"; } C1C_men(s, -6); C1C_set(s, "c1c_mom_worried"); return "통화 끝에 엄마가 말했다. \"형도 요즘 어렵대. 너는 괜찮지?\" 괜찮다고 했다. 정신 -6"; } },
      { labelKo: "봉투는 다시 부친다 (₩4,000)", reqCash: 4000, cash: -4000, stam: 10, men: 3,
        fx: (s) => { if (rand() < 0.5) { return "엄마가 전화로 화를 냈다. \"어미 마음을 몰라.\" 그래도 목소리는 웃고 있었다."; } C1C_cash(s, 50000); return "다음 주에 봉투가 또 왔다. 이번엔 만 원 더 들어 있었다. 졌다. +₩50,000"; } },
      { labelKo: "반찬을 주변이랑 나눈다 (AP 2)", ap: 2, cash: 50000,
        fx: (s) => { if (rand() < 0.55) { C1C_set(s, "c1c_shared_banchan"); s.reputation = (s.reputation || 0) + 2; return (C1C_ds(s) ? "동수가" : "옆방 사람이") + " 반찬통을 씻어서 돌려줬다. 평판 +2"; } C1C_stam(s, -5); return "나눠 주고 나니 정작 내 몫이 별로 없었다. 체력 -5"; } }
    ] },

  { id: "ch1r_library_warm", card: "library",
    titleKo: "열람실 사서",
    descKo: (s) => "도서관 사서가 조용히 말을 건다. \"요즘 매일 오시죠. 4층 정기간행물실이 제일 따뜻해요. 다음 주부터 무료 취업 강좌도 있고요.\"" + (C1C_street(s) ? " 내가 여기서 몇 시간씩 있는 걸 알고 있었다." : ""),
    choices: [
      { labelKo: "강좌를 신청한다 (AP 3 × 3회)", ap: 3, setFlags: ["c1c_library_course"],
        fx: (s) => { s.knowledge = s.knowledge || {}; if (rand() < 0.6) { s.knowledge.economy = (s.knowledge.economy || 0) + 2; return "이력서 쓰는 법을 처음 제대로 배웠다. 경제 지식 +2"; } C1C_men(s, -3); return "첫 시간 자기소개에서 말이 막혔다. 정신 -3"; } },
      { labelKo: "4층에서 몸만 녹인다 (AP 2)", ap: 2, stam: 10,
        fx: (s) => { if (rand() < 0.35) { C1C_men(s, -4); return "졸다가 다른 이용자 민원이 들어왔다고 한다. 정신 -4"; } C1C_men(s, 4); return "창가 자리에서 신문 세 개를 다 읽었다."; } },
      { labelKo: "고맙다고만 하고 다른 데로 간다", men: -3,
        fx: (s) => { if (rand() < 0.5) { return "누가 날 지켜보고 있었다는 게 좀 창피했다."; } C1C_men(s, 5); return "그래도 누가 알아봐 준다는 게 이상하게 힘이 됐다."; } }
    ] },

  { id: "ch1r_market_banchan", card: "market",
    titleKo: "반찬가게 떨이",
    descKo: "시장 반찬가게 할머니가 문 닫기 전 부른다. \"이거 오늘 못 팔면 버려. 가져가. 대신 내일 아침 가게 앞 눈 좀 쓸어 줘.\"",
    choices: [
      { labelKo: "받고 내일 새벽에 눈을 쓴다 (AP 3, 체력 -8)", ap: 3, stam: 12, setFlags: ["c1c_halmae_known"],
        fx: (s) => { if (rand() < 0.5) { C1C_stam(s, -8); return "새벽 여섯 시. 눈이 생각보다 많았다. 할머니가 쌍화차 대신 보리차를 타 줬다. 체력 -8"; } C1C_men(s, 5); return "눈 쓸고 나니 할머니가 \"내일도 들러\" 했다."; } },
      { labelKo: "반만 받고 값은 조금 치른다 (₩3,000)", reqCash: 3000, cash: -3000, stam: 6,
        fx: (s) => { if (rand() < 0.5) { return "할머니가 \"고집은\" 하더니 계란말이를 슬쩍 더 넣었다."; } C1C_men(s, -2); return "할머니가 서운한 눈치였다."; } },
      { labelKo: "괜찮다고 지나간다", men: -2,
        fx: (s) => { if (rand() < 0.5) { C1C_stam(s, -5); return "그날 저녁은 컵라면 하나. 체력 -5"; } return "다음 날 지나가니 할머니가 손을 흔들었다. 다음엔 받아야겠다."; } }
    ] }
];
