// 인생 모드 1장 「스물다섯, 바닥」 — 2막 「일」 (31~60일)
// 이력서·면접 → 오 팀장 회사 vs 동수와 노점 갈림길, 수습·야근·체불, 계약서·4대보험, 피싱·대출 문자, 자격증, 지훈.
var CH1 = (window.CH1 = window.CH1 || { events: [], quests: [] });

CH1.events.push(
  // ───────── 구직 (31~38일) ─────────
  {
    id: "ch1a2_resume_photo", act: 2, minDay: 31, place: "jobcenter", card: "interview",
    titleKo: "이력서 사진",
    descKo: "고용센터 직원이 이력서를 훑더니 사진 칸을 손가락으로 톡톡 쳤다. \"요즘은 사진 없으면 그냥 넘겨요.\"",
    choices: [
      { labelKo: "사진관에서 찍는다 (₩25,000, AP 2)", reqCash: 25000, cash: -25000, ap: 2,
        fx: (s) => { if (rand() < 0.6) { s.storyFlags.push("c1_good_photo"); return "사장님이 앞머리를 만져 줬다. 처음 보는 사람이 사진 속에 있었다."; } return "찍고 보니 눈을 반쯤 감았다. 다시 찍을 돈은 없다."; } },
      { labelKo: "무인 사진기에서 찍는다 (₩8,000, AP 1)", reqCash: 8000, cash: -8000, ap: 1,
        fx: (s) => { if (s.hygiene >= 50 && rand() < 0.6) { s.storyFlags.push("c1_good_photo"); return "생각보다 멀쩡하게 나왔다. 8천 원짜리 얼굴치고는."; } return "형광등 아래 얼굴이 퀭했다. 며칠 못 씻은 티가 사진에도 났다."; } },
      { labelKo: "휴대폰으로 벽 앞에서 찍는다 (정신 -3)", men: -3,
        fx: () => { if (rand() < 0.3) return "흰 벽, 맞춘 옷깃. 그럭저럭 쓸 만했다."; addRep(-2); return "직원이 \"배경이 좀...\" 하고 말끝을 흐렸다."; } }
    ]
  },
  {
    id: "ch1a2_resume_gap", act: 2, minDay: 32, place: "jobcenter", card: "work",
    titleKo: "빈칸 여섯 달",
    descKo: "경력란 마지막 줄 뒤로 여섯 달이 비어 있다. 거기 뭐라고 쓸지 볼펜이 멈췄다.",
    choices: [
      { labelKo: "\"가정 사정\"이라고만 쓴다 (정신 -2)", men: -2, judg: 1, setFlags: ["c1_gap_vague"], msgKo: "틀린 말은 아니다. 면접에서 물으면 그때 생각하자." },
      { labelKo: "있는 그대로 쓴다 (정직 +2, 정신 -5)", integ: 2, men: -5, setFlags: ["c1_gap_honest"], msgKo: "'주거 문제로 구직 중단'. 쓰고 나니 손바닥에 땀이 찼다." },
      { labelKo: "아는 형 가게 이름으로 채운다 (정직 -3)", integ: -3, rep: 3, setFlags: ["c1_gap_fake"], msgKo: "칸이 채워지니 이력서가 그럴듯해졌다. 확인 전화가 오면 어쩌지." }
    ]
  },
  {
    id: "ch1a2_goshiwon_address", act: 2, minDay: 33, place: "home", card: "housing",
    titleKo: "주소란",
    descKo: "합격하면 등본을 내야 한다. 주소는 아직 옛 동네다. 박씨가 장부를 덮으며 말했다. \"여기로 전입해도 되긴 하는데... 건물주가 싫어해.\"",
    choices: [
      { labelKo: "그래도 부탁한다 (AP 2, 박씨 신뢰 -5)", ap: 2, cred: 10, trust: { npc_goshiwon_mgr: -5 }, setFlags: ["c1_address_ok"],
        fx: (s) => { if (rand() < 0.3) { s.trust.npc_goshiwon_mgr = Math.max(0, (s.trust.npc_goshiwon_mgr || 0) - 5); return "도장은 받았다. 일주일 뒤 건물주가 알고 박씨를 불렀다. 박씨는 그 뒤로 내 인사를 반만 받는다."; } return "박씨가 한숨을 쉬며 도장을 찾았다. \"나 곤란해지면, 너도 알지?\""; } },
      { labelKo: "복도 청소를 거들고 부탁한다 (AP 4, 체력 -10)", ap: 4, stam: -10, cred: 10, trust: { npc_goshiwon_mgr: 5 }, setFlags: ["c1_address_ok"], msgKo: "걸레를 빨고 나니 박씨가 먼저 서류를 내밀었다. 허리가 뻐근했다." },
      { labelKo: "옛 주소 그대로 둔다 (정신 -2)", men: -2, setFlags: ["c1_address_old"], msgKo: "우편물은 옛 집으로 간다. 지금 거기 누가 사는지도 모른다." }
    ]
  },
  {
    id: "ch1a2_daylabor_wage", act: 2, minDay: 31, card: "money", chance: 0.8,
    titleKo: "들어오지 않은 일당",
    descKo: "지난주 물류센터에서 사흘 상하차를 했다. 일당 합쳐 ₩360,000. 오늘이 지급일인데 통장이 조용하다. 반장 번호는 신호만 간다.",
    choices: [
      { labelKo: "직접 찾아간다 (AP 3, 체력 -8)", ap: 3, stam: -8, setFlags: ["c1_wage_unpaid"],
        fx: (s) => { if (rand() < 0.3) { s.cash += 120000; return "사무실 아저씨가 ₩120,000만 쥐여 줬다. \"나머지는 다음 주에.\" 다음 주가 언제인지는 안 말했다."; } return "사무실 문이 잠겨 있었다. 유리창에 '임대' 종이."; } },
      { labelKo: "같이 일한 사람들 단체방에 묻는다 (AP 1)", ap: 1, setFlags: ["c1_wage_unpaid", "c1_wage_group"], msgKo: "\"나도 못 받음\" \"나도\"... 열한 명이었다. 누가 노동 상담 얘기를 꺼냈다." },
      { labelKo: "그냥 잊는다 (정신 -6)", men: -6, setFlags: ["c1_wage_gaveup"], msgKo: "₩360,000. 사흘 치 허리를 그냥 버렸다.", chron: "물류센터 일당 ₩360,000을 못 받고 넘겼다" }
    ]
  },
  {
    id: "ch1a2_interview_oh", act: 2, minDay: 33, place: "office", card: "interview",
    when: (s) => !storyHas("c1_path_office") && !storyHas("c1_path_stall") && !storyHas("c1_oh_offer"),
    titleKo: "오 팀장의 면접",
    descKo: (s) => "작은 유통 회사 3층. 오 팀장이 이력서를 넘기다 멈췄다. " +
      (storyHas("c1_gap_fake") ? "\"여기 이 가게, 사장님 성함이 어떻게 되죠?\"" : storyHas("c1_gap_honest") ? "\"주거 문제... 지금은 괜찮아요?\"" : "\"이 여섯 달은 뭐 했어요?\""),
    choices: [
      { labelKo: "짧게, 있는 그대로 답한다 (AP 2)", ap: 2,
        fx: (s) => {
          const p = 0.4 + (s.reputation || 0) / 400 + (storyHas("c1_good_photo") ? 0.1 : 0) + (storyHas("c1_gap_honest") ? 0.1 : 0) - (storyHas("c1_gap_fake") ? 0.2 : 0);
          if (storyHas("c1_gap_fake")) s.integ = (s.integ || 0) + 1;
          if (rand() < p) { s.storyFlags.push("c1_oh_offer"); return "오 팀장이 펜을 내려놨다. \"다음 주 월요일부터, 수습 석 달. 괜찮죠?\""; }
          s.storyFlags.push("c1_interview_fail"); return "\"연락드릴게요.\" 연락이 안 올 것 같은 말투였다.";
        }, chron: "오 팀장 회사에서 첫 면접을 봤다" },
      { labelKo: "준비한 말을 길게 한다 (AP 2, 정신 -4)", ap: 2, men: -4,
        fx: (s) => {
          const p = 0.3 + (s.judgment || 0) / 200 + (storyHas("c1_good_photo") ? 0.1 : 0) + (storyHas("c1_gap_fake") ? 0.1 : 0);
          if (rand() < p) { s.storyFlags.push("c1_oh_offer"); return "\"말 잘하네.\" 오 팀장이 웃었다. 붙었다. 내가 한 말이 다 기억나진 않는다."; }
          s.storyFlags.push("c1_interview_fail"); return "중간에 오 팀장이 시계를 봤다. 나머지는 혼잣말이 됐다.";
        }, chron: "오 팀장 회사에서 첫 면접을 봤다" },
      { labelKo: "월급과 계약 조건부터 묻는다 (AP 2)", ap: 2, judg: 1,
        fx: (s) => {
          if (rand() < 0.35) { s.storyFlags.push("c1_oh_offer", "c1_oh_pay_clear"); return "\"그거 먼저 묻는 사람 오랜만이네.\" 오 팀장이 조건을 종이에 적어 줬다. 붙었다."; }
          s.storyFlags.push("c1_interview_fail"); return "오 팀장 눈썹이 올라갔다. \"일부터 해 보고 얘기하죠.\" 그게 끝이었다.";
        }, chron: "오 팀장 회사에서 첫 면접을 봤다" }
    ]
  },
  {
    id: "ch1a2_interview_retry", act: 2, minDay: 37, card: "interview", reqFlags: ["c1_interview_fail"],
    when: (s) => !storyHas("c1_oh_offer") && !storyHas("c1_path_office") && !storyHas("c1_path_stall"),
    titleKo: "다시 걸려 온 전화",
    descKo: "모르는 번호. \"오 팀장인데요. 뽑은 사람이 사흘 만에 나갔어요. 아직 구하는 중이면...\"",
    choices: [
      { labelKo: "바로 가겠다고 한다 (정신 -3)", men: -3, setFlags: ["c1_oh_offer", "c1_oh_second"], msgKo: "\"두 번째라 기대는 안 해요.\" 그래도 자리는 자리다." },
      { labelKo: "조건을 먼저 확인한다 (AP 1)", ap: 1,
        fx: (s) => { if (rand() < 0.6) { s.storyFlags.push("c1_oh_offer", "c1_oh_pay_clear"); return "\"...그래요, 문자로 보낼게요.\" 월급, 시간, 수습 기간이 적힌 문자가 왔다."; } return "\"그럼 됐어요.\" 전화가 끊겼다. 조건 하나 물었을 뿐인데."; } },
      { labelKo: "거절하고 동수 쪽을 본다", req: (s) => storyHas("c1_stall_offer"), men: 3, setFlags: ["c1_oh_declined"], msgKo: "끊고 나니 속이 시원했다. 통장은 시원하지 않았다." }
    ]
  },
  {
    id: "ch1a2_dongsu_back", act: 2, minDay: 34, card: "people",
    titleKo: "동수가 돌아왔다",
    descKo: "\"야! 살아 있었네.\" 시장 쪽에서 동수가 손을 흔들었다. 떡볶이 리어카를 하나 넘겨받게 됐단다. \"혼자는 못 해. 같이 하자, 반반.\"",
    choices: [
      { labelKo: "얘기를 더 들어 본다 (AP 1)", ap: 1, setFlags: ["c1_dongsu_back", "c1_stall_offer"], msgKo: "리어카 값 ₩400,000, 재료는 매일 새로. 동수 눈이 반짝였다. 숫자는 아직 흐릿하다." },
      { labelKo: "회사 쪽을 알아보는 중이라고 한다 (정신 -2)", men: -2, setFlags: ["c1_dongsu_back"], msgKo: "\"그래, 넌 넥타이가 어울려.\" 웃는데 조금 서운한 얼굴이었다." },
      { labelKo: "장사 얘기는 미루고 밥부터 먹는다 (₩9,000)", reqCash: 9000, cash: -9000, men: 6, setFlags: ["c1_dongsu_back"],
        fx: (s) => { if (rand() < 0.5) { s.storyFlags.push("c1_stall_offer"); return "국밥 두 그릇. 헤어질 때 동수가 \"생각해 봐\" 하고 어깨를 쳤다."; } return "국밥 두 그릇. 동수는 끝내 장사 얘기를 다시 꺼내지 않았다."; } }
    ]
  },
  {
    id: "ch1a2_crossroads", act: 2, minDay: 38, card: "work",
    when: (s) => (storyHas("c1_oh_offer") || storyHas("c1_stall_offer")) && !storyHas("c1_path_office") && !storyHas("c1_path_stall") && !storyHas("c1r_lane"),
    titleKo: "갈림길",
    descKo: (s) => [
      storyHas("c1_oh_offer") ? "오 팀장 문자: '월요일까지 답 주세요.'" : "",
      storyHas("c1_stall_offer") ? "동수 문자: '리어카 주인이 이번 주 안에 넘긴대.'" : ""
    ].join(" ") + " 휴대폰을 엎어 놓아도 둘 다 보인다.",
    choices: [
      { labelKo: "오 팀장 회사로 간다 (수습 월급, 정해진 시간)", req: (s) => storyHas("c1_oh_offer"), men: -2, setFlags: ["c1_path_office", "c1_job_office"],
        fx: (s) => { if (storyHas("c1_stall_offer")) { s.storyFlags.push("c1_dongsu_hurt_small"); return "\"갈게요.\" 보내고 나니 동수 문자에 답할 말이 없었다."; } return "\"갈게요.\" 보내고 한참 화면을 봤다."; },
        chron: "오 팀장 회사에 다니기로 했다" },
      { labelKo: "동수와 노점을 한다 (리어카 반값 ₩200,000)", req: (s) => storyHas("c1_stall_offer"), reqCash: 200000, cash: -200000, setFlags: ["c1_path_stall", "c1_stall_owner"], msgKo: "\"진짜지?\" 동수가 리어카 손잡이를 두드렸다. 이제 월급날은 없다.", chron: "동수와 떡볶이 노점을 시작했다" },
      { labelKo: "하루만 더 생각한다 (정신 -5)", men: -5,
        fx: (s) => { if (rand() < 0.5) { s.storyFlags = s.storyFlags.filter((f) => f !== "c1_oh_offer" && f !== "c1_stall_offer"); return "다음 날, 둘 다 '다른 사람으로 정했어'라고 했다. 고르지 않은 것도 고른 거였다."; } return "밤새 천장을 봤다. 답은 그대로였는데, 둘 다 아직 기다려 준단다."; } }
    ]
  },
  {
    id: "ch1a2_crossroads_late", act: 2, minDay: 45, card: "work",
    when: (s) => !storyHas("c1_path_office") && !storyHas("c1_path_stall") && !storyHas("c1_path_scrap") && !storyHas("c1r_lane"),
    titleKo: "남은 자리",
    descKo: "한 달의 절반이 갔다. 고용센터 게시판에 종이 두 장이 남았다. 고물상 경리 보조, 그리고 시장 노점 자리 임대.",
    choices: [
      { labelKo: "김 사장 고물상 경리 보조 (AP 2)", ap: 2, stam: -5, trust: { npc_scrap_boss: 5 }, setFlags: ["c1_path_scrap"],
        fx: (s) => { if (rand() < 0.5) { s.storyFlags.push("c1_contract_signed"); return "김 사장이 볼펜으로 쓴 근로계약서를 내밀었다. 맞춤법이 세 군데 틀렸다. 그래도 내 이름이 들어갔다."; } return "\"계약서? 그런 거 없어도 줄 건 줘.\" 김 사장은 손을 내저었다."; },
        chron: "김 사장 고물상에서 경리 보조를 시작했다" },
      { labelKo: "혼자 노점 자리를 얻는다 (₩300,000)", reqCash: 300000, cash: -300000, setFlags: ["c1_path_stall", "c1_stall_owner", "c1_stall_solo"], msgKo: "중고 리어카 하나. 혼자 하는 장사는 화장실 가는 것도 일이다.", chron: "혼자 노점을 열었다" },
      { labelKo: "공고를 더 기다린다 (정신 -8)", men: -8,
        fx: (s) => { if (rand() < 0.3) { s.storyFlags.push("c1_path_office", "c1_job_office", "c1_oh_second"); return "오 팀장 회사 공고가 다시 떴다. 전화하니 \"전에 그분 맞죠? 내일 나와요.\""; } return "게시판 종이가 바람에 한 장 떨어졌다. 다시 붙이는 사람은 없었다."; } }
    ]
  },

  // ───────── 회사 갈래: 오 팀장 ─────────
  {
    id: "ch1a2_office_first_day", act: 2, minDay: 39, place: "office", card: "office", reqFlags: ["c1_path_office"],
    titleKo: "첫 출근",
    descKo: "오 팀장이 사원증 대신 포스트잇을 붙여 줬다. '수습'. 옆자리 사람이 내 운동화를 한 번 내려다봤다.",
    choices: [
      { labelKo: "퇴근길에 정장을 산다 (₩180,000)", reqCash: 180000, cash: -180000, rep: 5,
        fx: () => rand() < 0.5 ? "거울 속 사람이 낯설다. 통장도 낯설게 가벼워졌다." : "다음 날 오 팀장이 말했다. \"우리 금요일엔 편하게 입어요.\" 하필 금요일이었다." },
      { labelKo: "있는 옷을 빨아 다려 입는다 (AP 1, 위생 +5)", ap: 1, hyg: 5,
        fx: () => { if (rand() < 0.5) { addRep(2); return "오 팀장: \"깔끔하네.\" 그 한마디에 하루가 버텨졌다."; } addRep(-2); return "\"내일은 구두 신고 와요.\" 구두는 없다."; } },
      { labelKo: "옷 말고 일로 보여 준다 (AP 3, 체력 -8)", ap: 3, stam: -8,
        fx: (s) => { if (rand() < 0.6) { s.storyFlags.push("c1_oh_noticed"); return "엑셀 표를 밤까지 붙잡았다. 오 팀장이 지나가다 모니터 앞에서 잠깐 멈췄다."; } return "아무도 보지 않았다. 막차가 끊겼다."; } }
    ]
  },
  {
    id: "ch1a2_contract_paper", act: 2, minDay: 41, place: "office", card: "legal", reqFlags: ["c1_path_office"],
    when: (s) => !storyHas("c1_contract_signed"),
    titleKo: "근로계약서는요?",
    descKo: "출근한 지 일주일. 계약서 얘기가 없다. 오 팀장: \"수습 끝나면 다 써 줘요. 우리 원래 그래.\"",
    choices: [
      { labelKo: "지금 써 달라고 한다 (AP 1)", ap: 1,
        fx: (s) => {
          const p = 0.45 + (storyHas("c1_oh_pay_clear") ? 0.2 : 0) + (storyHas("c1_oh_noticed") ? 0.1 : 0) - (storyHas("c1_oh_second") ? 0.1 : 0);
          if (rand() < p) { s.storyFlags.push("c1_contract_signed", "c1_insured"); addChronicle("수습 첫 주에 근로계약서를 받아 냈다"); return "오 팀장이 서랍에서 종이를 꺼냈다. 미리 써 둔 거였다. 4대보험 칸에도 체크가 돼 있었다."; }
          s.storyFlags.push("c1_oh_cold", "c1_oh_clash", "c1_contract_wait"); return "\"...알았어요. 다음 주에.\" 그날 이후 오 팀장 말수가 줄었다.";
        } },
      { labelKo: "노동 상담 전화부터 해 본다 (AP 2)", ap: 2, judg: 2, setFlags: ["c1_labor_tip", "c1_contract_wait"], msgKo: "상담원: \"서면으로 안 주면 사업주가 과태료예요. 수습도 똑같아요.\" 알고 나니 말 꺼내기가 더 어려워졌다." },
      { labelKo: "기다린다 (정신 -3)", men: -3, setFlags: ["c1_contract_wait"], msgKo: "\"네.\" 대답은 했는데 밤마다 생각났다." }
    ]
  },
  {
    id: "ch1a2_contract_later", act: 2, minDay: 47, place: "office", card: "legal", reqFlags: ["c1_contract_wait"],
    when: (s) => !storyHas("c1_contract_signed"),
    titleKo: "드디어 내민 종이",
    descKo: "오 팀장이 계약서를 내밀었다. 월급 칸은 맞다. 그런데 4대보험 칸에 줄이 그어져 있다. \"수습은 3.3% 떼고 프리랜서로 해요. 손에 쥐는 게 더 많아.\"",
    choices: [
      { labelKo: "그대로 서명한다 (손에 쥐는 돈 +₩30,000)", cash: 30000, setFlags: ["c1_contract_signed", "c1_no_insurance"],
        fx: (s) => { if (rand() < 0.3) { s.cash = Math.max(0, s.cash - 90000); s.stamina = Math.max(0, s.stamina - 10); return "이름을 썼다. 2주 뒤 창고에서 손목을 삐었다. \"프리랜서는 산재 처리가 좀...\" 병원비 ₩90,000은 내 몫이었다."; } return "이름을 썼다. 당장 손에 쥐는 돈은 조금 많다. 다치면 어떻게 되는지는 묻지 않았다."; }, chron: "4대보험 없는 계약서에 서명했다" },
      { labelKo: "4대보험을 넣어 달라고 한다 (AP 1, 정신 -4)", ap: 1, men: -4,
        fx: (s) => {
          const p = 0.4 + (storyHas("c1_labor_tip") ? 0.3 : 0) - (storyHas("c1_oh_cold") ? 0.15 : 0);
          if (rand() < p) { s.storyFlags.push("c1_contract_signed", "c1_insured"); addChronicle("4대보험 넣은 근로계약서에 서명했다"); return "\"...노무사가 그러래요?\" 오 팀장이 줄을 지우고 도장을 찍었다."; }
          s.storyFlags.push("c1_oh_cold", "c1_oh_clash"); return "\"그럼 수습 끝나고 다시 얘기해요.\" 종이가 서랍으로 들어갔다.";
        } },
      { labelKo: "하루 읽어 보겠다고 가져간다 (판단 +1)", judg: 1,
        fx: (s) => {
          if (rand() < 0.5) { s.storyFlags.push("c1_contract_signed", "c1_insured"); return "고시원에서 줄 그은 곳에 동그라미를 쳐 갔다. 오 팀장이 \"꼼꼼하네\" 하더니 고쳐 줬다."; }
          s.storyFlags.push("c1_oh_cold", "c1_oh_clash"); return "다음 날 오 팀장이 \"그 종이 다시 줘요\" 했다. 돌려줬고, 새 종이는 오지 않았다.";
        } }
    ]
  },
  {
    id: "ch1a2_insurance_slip", act: 2, minDay: 45, card: "money", reqFlags: ["c1_path_office"],
    titleKo: "첫 월급 명세서",
    descKo: (s) => storyHas("c1_insured")
      ? "보름 치 수습 월급 ₩980,000. 국민연금, 건강보험, 고용보험... 다 떼고 ₩890,000. 떼인 줄이 생각보다 길다."
      : "보름 치 수습 월급 ₩980,000. 3.3% 떼고 ₩947,660. 줄이 짧아서 좋은 건지 모르겠다.",
    choices: [
      { labelKo: "고시원비부터 미리 낸다 (-₩350,000)", trust: { npc_goshiwon_mgr: 5 }, setFlags: ["c1_rent_prepaid"],
        fx: (s) => { s.cash += (storyHas("c1_insured") ? 890000 : 947660) - 350000; if (rand() < 0.35) { s.cash += 10000; return "박씨: \"웬일이야. 선납이니 만 원 빼 줄게.\" 이번 주 지갑은 조금 무섭다. +₩10,000"; } return "박씨: \"웬일이야.\" 다음 달이 조금 덜 무섭다. 이번 주 지갑은 조금 더 무섭다."; } },
      { labelKo: "엄마에게 ₩200,000 보낸다", men: 8, setFlags: ["c1_mom_sent"],
        fx: (s) => { s.cash += (storyHas("c1_insured") ? 890000 : 947660) - 200000; return "'잘 받았다. 밥은 먹고 다니니.' 답장에 맞춤법이 두 개 틀렸다. 몇 번을 다시 읽었다."; } },
      { labelKo: "한 푼도 안 쓰고 모아 둔다 (정신 -3)", men: -3, setFlags: ["c1_saving_habit"],
        fx: (s) => { s.cash += storyHas("c1_insured") ? 890000 : 947660; if (rand() < 0.3) { s.mental = Math.max(0, s.mental - 4); return "숫자를 몇 번이나 다시 봤다. 엄마한테서 '월급 받았니' 문자가 왔다. 답을 못 했다."; } return "숫자를 몇 번이나 다시 봤다. 쓰는 게 무서웠다."; } }
    ]
  },
  {
    id: "ch1a2_overtime", act: 2, minDay: 42, place: "office", card: "office", reqFlags: ["c1_path_office"],
    titleKo: "6시 50분",
    descKo: "퇴근 10분 전, 오 팀장이 파일을 하나 더 얹었다. \"내일 아침 회의라서. 할 수 있죠?\" 수당 얘기는 없다.",
    choices: [
      { labelKo: "남아서 끝낸다 (AP 3, 체력 -12)", ap: 3, stam: -12, rep: 4, setFlags: ["c1_overtime_yes"],
        fx: (s) => { if (rand() < 0.4) { s.cash += 40000; return "다음 명세서에 야근 수당 ₩40,000이 찍혀 있었다. 받을 줄 몰랐다."; } return "수당은 없었다. 옆자리 선배가 \"다들 그래\" 했다."; } },
      { labelKo: "정시에 나간다 (정신 +5, 평판 -4)", men: 5, rep: -4, setFlags: ["c1_overtime_no"], msgKo: "\"...그래요.\" 등 뒤가 따가웠다. 지하철에 타자 숨이 쉬어졌다." },
      { labelKo: "싸 들고 가서 고시원에서 한다 (AP 2, 체력 -6, 위생 -5)", ap: 2, stam: -6, hyg: -5,
        fx: (s) => { if (rand() < 0.5) { addRep(3); return "새벽 두 시에 보냈다. 아침에 '고생했어요' 한 줄이 와 있었다."; } s.mental = Math.max(0, s.mental - 6); return "고시원 와이파이가 끊겼다. 파일 절반을 다시 만들었다."; } }
    ]
  },
  {
    id: "ch1a2_oh_coffee", act: 2, minDay: 46, place: "cafe", card: "people", reqFlags: ["c1_path_office"],
    titleKo: "오 팀장의 부탁",
    descKo: "점심 뒤 카페. 오 팀장이 커피를 사 주며 목소리를 낮췄다. \"지난주 발주, 내가 숫자 하나 잘못 넣었어. 위에서 물어보면 시스템 오류였다고 해 줄래요? 나 이번에 걸리면 진짜 곤란해.\"",
    choices: [
      { labelKo: "그렇게 말해 주겠다고 한다 (정직 -2)", integ: -2, setFlags: ["c1_oh_covered"], msgKo: "\"고마워요. 안 잊을게.\" 커피가 하나도 달지 않았다." },
      { labelKo: "거짓말은 못 하겠다고 한다 (정직 +2, 정신 -4)", integ: 2, men: -4, setFlags: ["c1_oh_refused", "c1_oh_cold", "c1_oh_clash"], msgKo: "오 팀장이 웃었다. \"그래요, 그럼.\" 컵을 쥔 손가락이 하얬다." },
      { labelKo: "\"저는 모른다고만 할게요\" (판단 +1)", judg: 1,
        fx: (s) => { s.storyFlags.push("c1_oh_neutral"); return rand() < 0.5 ? "오 팀장이 고개를 끄덕였다. 표정은 읽을 수 없었다." : "\"...그래, 그게 제일 편하겠네.\" 말끝이 조금 날카로웠다."; } }
    ]
  },
  {
    id: "ch1a2_oh_mistake_return", act: 2, minDay: 50, place: "office", card: "office", reqFlags: ["c1_oh_covered"],
    titleKo: "시스템 오류라더니",
    descKo: "본부에서 사람이 왔다. 시스템 기록엔 오류가 없었다. \"수습 사원이 오류라고 했다던데, 맞아요?\" 오 팀장은 저쪽 자리에서 서류만 넘기고 있다.",
    choices: [
      { labelKo: "\"들은 대로 말했을 뿐\"이라고 한다",
        fx: (s) => { if (rand() < 0.5) { s.storyFlags.push("c1_oh_owes", "c1_oh_mentor"); return "오 팀장이 일어섰다. \"제 실수예요. 얘는 제가 그렇게 말하라고 했어요.\" 그날 퇴근길, 오 팀장이 먼저 인사했다."; } addRep(-8); s.mental = Math.max(0, s.mental - 10); s.storyFlags.push("c1_oh_betrayed", "c1_oh_clash"); return "오 팀장은 창밖만 봤다. 경위서는 내가 썼다."; } },
      { labelKo: "오 팀장 이름을 댄다 (정직 +1, 평판 +2)", integ: 1, rep: 2, setFlags: ["c1_oh_cold", "c1_oh_clash"], msgKo: "사실은 사실이다. 그날부터 오 팀장은 업무 메일에 나를 참조로만 넣었다." },
      { labelKo: "끝까지 오류였다고 한다 (정직 -2)", integ: -2,
        fx: (s) => { if (rand() < 0.6) { s.storyFlags.push("c1_oh_owes", "c1_oh_mentor"); return "\"...다음부턴 조심해요.\" 넘어갔다. 밤에 오 팀장 문자: '고마워.'"; } addRep(-10); s.mental = Math.max(0, s.mental - 8); return "\"기록 다 남아요.\" 시말서를 썼다. 오 팀장은 끝까지 아무 말도 안 했다."; } }
    ]
  },
  {
    id: "ch1a2_probation_eval", act: 2, minDay: 54, place: "office", card: "office", reqFlags: ["c1_path_office"],
    titleKo: "수습 중간 평가",
    descKo: "오 팀장이 평가표를 엎어 둔 채 물었다. \"한 달 해 보니 어때요?\"",
    choices: [
      { labelKo: "\"계속 다니고 싶습니다\"만 말한다 (AP 1)", ap: 1,
        fx: (s) => {
          const p = 0.4 + (s.reputation || 0) / 300 + (storyHas("c1_oh_owes") ? 0.2 : 0) + (storyHas("c1_oh_noticed") ? 0.1 : 0) + (storyHas("c1_overtime_yes") ? 0.1 : 0) + (storyHas("c1_cert_pass") ? 0.1 : 0) - (storyHas("c1_oh_cold") ? 0.2 : 0) - (storyHas("c1_oh_betrayed") ? 0.2 : 0);
          if (rand() < p) { s.storyFlags.push("c1_oh_mentor", "c1_probation_pass"); if (!storyHas("c1_contract_signed")) s.storyFlags.push("c1_contract_signed"); addChronicle("수습 중간 평가를 통과했다"); return "오 팀장이 평가표를 뒤집었다. '적합'. \"계약서는 오늘 다시 써요.\""; }
          s.storyFlags.push("c1_probation_ext"); return "\"수습 석 달 연장할게요. 별일은 아니고.\" 별일이었다.";
        } },
      { labelKo: "힘든 점도 솔직히 말한다 (야근, 계약서) (판단 +2)", judg: 2,
        fx: (s) => {
          const p = 0.3 + (s.reputation || 0) / 300 + (storyHas("c1_oh_owes") ? 0.2 : 0) + (storyHas("c1_oh_refused") ? 0.1 : 0) - (storyHas("c1_oh_betrayed") ? 0.2 : 0);
          if (rand() < p) { s.storyFlags.push("c1_oh_mentor", "c1_probation_pass", "c1_insured"); if (!storyHas("c1_contract_signed")) s.storyFlags.push("c1_contract_signed"); addChronicle("수습 평가에서 계약서 문제를 말하고 통과했다"); return "오 팀장이 한참 말이 없다가 볼펜을 들었다. \"맞는 말이네. 보험까지 넣어서 다시 써요.\""; }
          s.storyFlags.push("c1_probation_ext"); return "\"불만이 많네요.\" 평가표에 뭔가 적혔다. 수습 연장.";
        } },
      { labelKo: "정규직 전환 조건을 글로 달라고 한다 (AP 1, 정신 -3)", ap: 1, men: -3,
        fx: (s) => {
          const p = 0.35 + (s.reputation || 0) / 300 + (storyHas("c1_oh_pay_clear") ? 0.15 : 0) + (storyHas("c1_oh_owes") ? 0.15 : 0) - (storyHas("c1_oh_cold") ? 0.15 : 0);
          if (rand() < p) { s.storyFlags.push("c1_oh_mentor", "c1_probation_pass", "c1_conversion_written"); if (!storyHas("c1_contract_signed")) s.storyFlags.push("c1_contract_signed"); return "오 팀장이 한 줄 적어 서명했다. '수습 종료 후 정규직 전환.' 종이를 지갑 안쪽에 넣었다."; }
          s.storyFlags.push("c1_probation_ext"); return "\"그런 걸 글로 주는 회사가 어딨어요.\" 수습은 연장됐다.";
        } }
    ]
  },

  // ───────── 노점 갈래: 동수 ─────────
  {
    id: "ch1a2_stall_spot", act: 2, minDay: 39, place: "market", card: "community", reqFlags: ["c1_path_stall"],
    titleKo: "자리 하나, 값은 셋",
    descKo: "시장 입구. 상인회 총무가 말했다. \"정식으로 하려면 상인회 자리 계약하고 한 달 ₩150,000. 저 끝 빈 골목은 아무나 펴는데, 구청이 가끔 와요.\" 옆에서 모르는 아저씨가 끼어든다. \"내 자리 줄게. 권리금 ₩300,000, 현금으로.\"",
    choices: [
      { labelKo: "상인회와 계약한다 (₩150,000)", reqCash: 150000, cash: -150000, setFlags: ["c1_contract_signed", "c1_stall_legal"],
        fx: (s) => { if (rand() < 0.5) { s.storyFlags.push("c1_stall_corner"); return "자리 사용 계약서에 내 이름 석 자. 그런데 남은 자리는 화장실 옆 구석이었다."; } return "자리 사용 계약서에 내 이름 석 자. 종이 한 장이 이렇게 무겁다."; },
        chron: "상인회와 노점 자리 계약서를 썼다" },
      { labelKo: "빈 골목에 편다 (무료, 정신 -3)", men: -3, setFlags: ["c1_stall_illegal"], msgKo: "돈은 안 든다. 대신 형광 조끼만 보면 심장이 뛴다." },
      { labelKo: "아저씨 자리를 산다 (₩300,000)", reqCash: 300000, cash: -300000, setFlags: ["c1_stall_illegal"],
        fx: (s) => { if (rand() < 0.4) { s.storyFlags.push("c1_stall_good"); return "목이 좋았다. 첫날부터 줄이 섰다. 아저씨 번호는 그 뒤로 안 받았다."; } s.storyFlags.push("c1_stall_scammed"); s.judgment += 2; return "다음 날 진짜 자리 주인이 나타났다. 아저씨 번호는 없는 번호였다."; } }
    ]
  },
  {
    id: "ch1a2_stall_first_week", act: 2, minDay: 41, place: "market", card: "work", reqFlags: ["c1_path_stall"],
    titleKo: "한 컵에 얼마",
    descKo: (s) => "떡볶이 한 컵 재료비 ₩1,200. 옆 분식집은 ₩3,500. " + (storyHas("c1_stall_solo") ? "정해 줄 사람은 없다." : "동수는 \"₩2,500에 팔아서 손님부터 모으자\"고 한다."),
    choices: [
      { labelKo: "₩2,500, 많이 판다 (AP 4, 체력 -12)", ap: 4, stam: -12, setFlags: ["c1_stall_cheap"],
        fx: (s) => { const g = 60000 + Math.floor(rand() * 6) * 10000; s.cash += g; return `줄은 길었는데 남은 건 ${fmtKRW(g)}. 분식집 사장이 한참 이쪽을 봤다.`; } },
      { labelKo: "₩3,500, 제값 받는다 (AP 3)", ap: 3,
        fx: (s) => { if (rand() < 0.5) { s.cash += 90000; return "\"여기 소스 다르네.\" 단골이 될 것 같은 얼굴 몇. +₩90,000"; } s.cash += 30000; return "손님들이 가격표를 보고 그냥 지나갔다. +₩30,000"; } },
      { labelKo: "₩3,000에 어묵 하나 얹어 준다 (AP 3, 재료 ₩20,000)", ap: 3, reqCash: 20000, cash: -20000,
        fx: (s) => { const g = 70000 + Math.floor(rand() * 4) * 10000; s.cash += g; if (rand() < 0.4) { s.storyFlags.push("c1_stall_regulars"); return `학원 끝난 애들이 친구를 데려왔다. +${fmtKRW(g)}`; } return `남긴 했는데 어묵 값이 생각보다 컸다. +${fmtKRW(g)}`; } }
    ]
  },
  {
    id: "ch1a2_stall_crackdown", act: 2, minDay: 44, card: "legal", reqFlags: ["c1_stall_illegal"],
    when: (s) => !storyHas("c1_stall_legal"),
    titleKo: "형광 조끼",
    descKo: "\"여기 노점 안 되는 거 아시죠?\" 구청 단속반이 수첩을 꺼냈다. 어묵 국물은 아직 끓고 있다.",
    choices: [
      { labelKo: "죄송하다고 하고 바로 접는다 (오늘 장사 끝, 정신 -5)", men: -5,
        fx: (s) => { if (rand() < 0.5) return "\"오늘은 안내만 할게요.\" 남은 재료를 들고 고시원으로 갔다."; s.cash = Math.max(0, s.cash - 100000); return "과태료 고지서 ₩100,000. 오늘 번 돈보다 많다."; } },
      { labelKo: "상인회 자리로 옮기겠다고 한다 (₩150,000)", reqCash: 150000, cash: -150000, setFlags: ["c1_contract_signed", "c1_stall_legal"],
        fx: (s) => { s.storyFlags = s.storyFlags.filter((f) => f !== "c1_stall_illegal"); if (rand() < 0.5) { s.storyFlags.push("c1_stall_corner"); return "다음 날 상인회에 갔다. 남은 자리는 구석뿐이었다. 그래도 계약서는 계약서다."; } return "결국 낼 돈이었다. 자리 사용 계약서에 이름을 썼다."; },
        chron: "단속을 겪고 상인회 자리 계약을 했다" },
      { labelKo: "옆 노점들과 같이 버틴다 (정신 -8)", men: -8,
        fx: (s) => { if (rand() < 0.4) { addRep(2); return "단속반이 다른 골목으로 갔다. 옆 할머니가 귤 하나를 건넸다."; } s.storyFlags.push("c1_stall_warned"); addRep(-3); return "리어카에 노란 스티커가 붙었다. 다음엔 수거한단다."; } }
    ]
  },
  {
    id: "ch1a2_stall_rain", act: 2, minDay: 47, place: "market", card: "luck", reqFlags: ["c1_path_stall"],
    titleKo: "오후 세 시, 비",
    descKo: "하늘이 갑자기 꺼멓게 내려앉았다. 장 보던 사람들이 처마 밑으로 뛰었다. 오늘 재료는 오늘 다 팔아야 한다.",
    choices: [
      { labelKo: "천막을 산다 (₩45,000)", reqCash: 45000, cash: -45000, setFlags: ["c1_stall_tent"],
        fx: (s) => { if (rand() < 0.5) { s.cash += 80000; return "천막 아래로 사람들이 몰렸다. 비 오는 날 떡볶이. +₩80,000"; } s.cash += 20000; return "비는 10분 만에 그쳤다. 천막만 남았다. +₩20,000"; } },
      { labelKo: "접고 남은 재료를 고시원에 나눈다 (정신 +6, 오늘 매출 없음)", men: 6, trust: { npc_goshiwon_mgr: 5 }, setFlags: ["c1_shared_food"],
        fx: (s) => { if (rand() < 0.3) { s.trust.npc_goshiwon_mgr = Math.min(100, (s.trust.npc_goshiwon_mgr || 0) + 3); return "박씨가 \"이게 뭐야\" 하면서 두 그릇을 비웠다. 옆방 학생들이 다음 날 리어카까지 찾아왔다."; } return "박씨가 \"이게 뭐야\" 하면서 두 그릇을 비웠다. 재료비는 그냥 날아갔다."; } },
      { labelKo: "비 맞으며 판다 (체력 -15, 위생 -10)", stam: -15, hyg: -10,
        fx: (s) => { const g = 30000 + Math.floor(rand() * 7) * 10000; s.cash += g; if (rand() < 0.25) { s.stamina = Math.max(0, s.stamina - 10); return `+${fmtKRW(g)}. 다음 날 아침, 몸살이 왔다.`; } return `젖은 지폐를 고시원 책상에 펴서 말렸다. +${fmtKRW(g)}`; } }
    ]
  },
  {
    id: "ch1a2_stall_money", act: 2, minDay: 50, card: "money", reqFlags: ["c1_path_stall", "c1_dongsu_back"],
    when: (s) => !storyHas("c1_stall_solo"),
    titleKo: "안 맞는 계산",
    descKo: "열흘 치 매출을 맞춰 보니 ₩60,000이 빈다. 동수가 먼저 말했다. \"아, 그거... 내가 재료 살 때 썼나?\"",
    choices: [
      { labelKo: "앞으로 장부를 같이 쓰자고 한다 (AP 2, 판단 +2)", ap: 2, judg: 2,
        fx: (s) => { if (rand() < 0.6) { s.storyFlags.push("c1_dongsu_stall_ok"); return "노트에 하루씩 같이 적었다. 동수 글씨가 의외로 반듯했다."; } s.mental = Math.max(0, s.mental - 5); return "\"나 못 믿어?\" 동수가 이틀 동안 말을 안 했다."; } },
      { labelKo: "그냥 넘어간다 (-₩60,000, 정신 -3)", cash: -60000, men: -3, setFlags: ["c1_dongsu_stall_ok", "c1_dongsu_loose"], msgKo: "그래, 친구니까. 그런데 다음 달에도 빌까." },
      { labelKo: "어디 썼는지 꼭 듣는다 (정신 -6)", men: -6,
        fx: (s) => { if (rand() < 0.5) { s.storyFlags.push("c1_dongsu_stall_ok", "c1_dongsu_mom_sick"); return "약국 영수증이 나왔다. 동수 어머니 약값이었다. 누가 먼저 미안하다고 해야 할지 몰랐다."; } s.storyFlags.push("c1_dongsu_hurt"); return "\"그만두자, 그럼.\" 동수가 리어카 손잡이에서 손을 뗐다. 다음 날 다시 나오긴 했다."; } }
    ]
  },
  {
    id: "ch1a2_stall_register", act: 2, minDay: 48, place: "community", card: "legal", reqFlags: ["c1_path_stall"],
    when: (s) => !storyHas("c1_contract_signed"),
    titleKo: "민원 창구",
    descKo: "동사무소 민원 창구. \"노점도 자리 계약하고 사업자 내면 카드 단말기 달 수 있어요. 대신 세금 신고는 하셔야 하고요.\"",
    choices: [
      { labelKo: "자리 계약에 사업자 등록까지 (₩150,000, AP 3)", reqCash: 150000, cash: -150000, ap: 3, setFlags: ["c1_contract_signed", "c1_stall_legal", "c1_biz_registered"], msgKo: "종이 두 장. 장사가 '사업'이 됐다. 내년 5월엔 세금이 날 찾아올 거다.", chron: "노점 사업자 등록을 했다" },
      { labelKo: "현금만 받고 지금처럼 한다 (정신 -2)", men: -2, setFlags: ["c1_cash_only"],
        fx: (s) => { if (rand() < 0.5) { addRep(-2); return "\"카드 안 돼요?\" 손님 셋 중 하나는 돌아섰다. 그래도 서류는 없다."; } return "현금 손님만으로 그럭저럭 돌았다. 서류 걱정도 없다. 아직은."; } },
      { labelKo: "서류만 받아 와 동수와 반씩 낸다 (AP 1)", ap: 1, req: (s) => storyHas("c1_dongsu_back") && !storyHas("c1_stall_solo"),
        fx: (s) => { if (s.cash >= 75000 && rand() < 0.6) { s.cash -= 75000; s.storyFlags.push("c1_contract_signed", "c1_stall_legal"); return "동수가 꼬깃한 만 원짜리를 세서 반을 냈다. 다음 날 둘이 나란히 서명했다."; } return "동수: \"이번 달은 안 돼. 다음 달에 하자.\" 다음 달이 언제 오는지 둘 다 몰랐다."; } }
    ]
  },

  // ───────── 임금 체불 ─────────
  {
    id: "ch1a2_labor_desk", act: 2, minDay: 36, place: "community", card: "legal", reqFlags: ["c1_wage_unpaid"],
    when: (s) => !storyHas("c1_wage_recovered"),
    titleKo: "노동 상담 창구",
    descKo: "동사무소 2층, 일주일에 두 번 여는 노동 상담 창구. 상담사가 물었다. \"일한 증거 있어요? 문자, 사진, 출입 기록, 뭐든요.\"",
    choices: [
      { labelKo: "단체방 사람들과 같이 진정을 넣는다 (AP 3)", ap: 3, req: (s) => storyHas("c1_wage_group"),
        fx: (s) => { if (rand() < 0.65) { s.cash += 360000; s.storyFlags.push("c1_wage_recovered"); addChronicle("체불 일당을 진정으로 받아 냈다"); return "3주 뒤, 근로감독관 전화 한 통에 사장이 돈을 보냈다. ₩360,000."; } s.storyFlags.push("c1_wage_slow"); return "사장이 '폐업'했단다. 다른 신청서를 새로 써야 한다."; } },
      { labelKo: "혼자 진정을 넣는다 (AP 3, 정신 -5)", ap: 3, men: -5,
        fx: (s) => { if (rand() < 0.45) { s.cash += 360000; s.storyFlags.push("c1_wage_recovered"); addChronicle("체불 일당을 혼자 진정해 받아 냈다"); return "출근 첫날 찍어 둔 셀카 한 장이 증거가 됐다. ₩360,000이 들어왔다."; } s.storyFlags.push("c1_wage_slow"); return "\"출근 기록이 없네요.\" 서류가 한 장 더 늘었다."; } },
      { labelKo: "증거가 없어 그냥 나온다 (정신 -4, 판단 +1)", men: -4, judg: 1, setFlags: ["c1_evidence_lesson"], msgKo: "출근 사진 한 장 안 찍어 둔 게 이렇게 아프다. 다음엔 꼭 찍는다." }
    ]
  },
  {
    id: "ch1a2_wage_half_offer", act: 2, minDay: 42, card: "money", reqFlags: ["c1_wage_unpaid"],
    when: (s) => !storyHas("c1_wage_recovered") && !storyHas("c1_wage_gaveup"),
    titleKo: "\"반만 받고 끝내자\"",
    descKo: "물류센터 사장이 먼저 전화했다. \"진정 넣었다며? 나도 죽겠어. ₩180,000 줄 테니 그걸로 끝내.\"",
    choices: [
      { labelKo: "받고 끝낸다 (+₩180,000, 정신 -3)", cash: 180000, men: -3, setFlags: ["c1_wage_recovered", "c1_wage_half"], msgKo: "반이라도 손에 쥐었다. 나머지 반은 사장의 '죽겠어' 속으로 들어갔다." },
      { labelKo: "전액 아니면 안 된다고 한다 (정신 -6, 판단 +2)", men: -6, judg: 2,
        fx: (s) => { if (rand() < 0.45) { s.cash += 360000; s.storyFlags.push("c1_wage_recovered"); return "\"...알았어, 보낼게.\" 사흘 뒤 전액이 들어왔다."; } return "\"그럼 법대로 해.\" 전화가 끊겼다. 기다림이 길어졌다."; } },
      { labelKo: "단체방에 먼저 물어본다 (AP 1)", ap: 1, req: (s) => storyHas("c1_wage_group"),
        fx: (s) => { if (rand() < 0.5) { s.cash += 360000; s.storyFlags.push("c1_wage_recovered"); return "다들 버티자고 했다. 일주일 뒤 사장이 열한 명 모두에게 전액을 보냈다."; } s.storyFlags.push("c1_wage_alone"); return "몇 명은 반만 받고 빠졌다. 남은 사람이 넷으로 줄었다."; } }
    ]
  },
  {
    id: "ch1a2_wage_lost_after", act: 2, minDay: 52, place: "jobcenter", card: "work", reqFlags: ["c1_wage_lost"],
    titleKo: "같은 공고",
    descKo: "고용센터 게시판에 그 물류센터 공고가 또 붙었다. '일당 당일 지급!' 글씨가 지난번보다 크다.",
    choices: [
      { labelKo: "공고 옆에 쪽지를 붙인다 (정직 +1)", integ: 1,
        fx: (s) => { if (rand() < 0.5) { addRep(3); return "다음 날 쪽지 옆에 누가 '나도'라고 써 놨다."; } s.mental = Math.max(0, s.mental - 3); return "직원이 쪽지를 뗐다. \"근거 없는 건 곤란해요.\""; } },
      { labelKo: "직원에게 정식으로 알린다 (AP 2, 판단 +2)", ap: 2, judg: 2,
        fx: () => rand() < 0.4 ? "공고가 내려갔다. 내 돈은 안 돌아왔지만, 누군가의 사흘은 지켰다." : "\"확인해 볼게요.\" 일주일 뒤에도 공고는 그대로였다." },
      { labelKo: "보고도 지나친다 (정신 -4)", men: -4, setFlags: ["c1_wage_silent"], msgKo: "누군가 또 사흘을 버릴 거다. 그 사람 얼굴을 모른다는 게 위로가 안 됐다." }
    ]
  },

  // ───────── 피싱·대출 ─────────
  {
    id: "ch1a2_phishing_sms", act: 2, minDay: 36, card: "phone_scam",
    titleKo: "[정부지원] 대환대출 승인",
    descKo: (s) => "'고객님은 서민 특례 대출 대상입니다. 최대 3천만 원, 연 2.9%. 오늘 마감. 상담 바로가기 ▶' 은행 이름과 한 글자 다른 발신자." + (s.debt > 0 ? ` 빚은 ${fmtKRW(s.debt)}.` : ` 통장엔 ${fmtKRW(s.cash)}.`),
    choices: [
      { labelKo: "상담 링크를 눌러 본다",
        fx: (s) => { const p = s.mental < 40 ? 0.7 : 0.4; if (rand() < p) { s.storyFlags.push("c1_phish_clicked"); return "'앱을 설치해야 상담이 됩니다.' 깔았다. 휴대폰이 잠깐 뜨거워졌다."; } return "링크가 열리지 않았다. 다행인지 아쉬운지 모르겠다."; } },
      { labelKo: "은행 대표번호로 직접 확인한다 (AP 1)", ap: 1, judg: 3,
        fx: (s) => { if (rand() < 0.3) { s.storyFlags.push("c1_real_loan_info"); return "\"그런 문자 안 보냅니다. 대신...\" 상담원이 진짜 서민금융 상품을 알려 줬다. 서류가 일곱 장이다."; } return "\"저희는 그런 문자 안 보냅니다.\" 20분을 기다려 들은 한마디. 대출은 없었다."; } },
      { labelKo: "지우고 잊는다",
        fx: (s) => { if (rand() < 0.5) { s.mental = Math.max(0, s.mental - 3); return "다음 날 비슷한 문자가 세 통 왔다. 내 번호가 어딘가 돌고 있다."; } return "지웠다. 하루가 조용했다."; } }
    ]
  },
  {
    id: "ch1a2_phishing_call", act: 2, minDay: 38, card: "phone_scam", reqFlags: ["c1_phish_clicked"],
    titleKo: "수사관이라는 전화",
    descKo: "\"검찰청 수사관입니다. 고객님 명의 통장이 범죄에 쓰였습니다. 안전 계좌로 옮기셔야 피해를 막습니다.\" 목소리가 차분하다. 휴대폰엔 어제 깐 앱이 있다.",
    choices: [
      { labelKo: "끊고 앱을 지운 뒤 은행에 간다 (AP 2)", ap: 2, judg: 3,
        fx: (s) => { if (rand() < 0.7) return "은행 직원이 계좌를 바로 묶었다. \"일찍 오셨네요.\""; const l = Math.min(s.cash, 100000); s.cash -= l; return `벌써 ${fmtKRW(l)}이 빠져나가 있었다. 나머지는 지켰다.`; },
        chron: "보이스피싱 전화를 끊고 은행으로 갔다" },
      { labelKo: "이름과 소속을 묻고 다시 걸겠다고 한다 (정신 -4)", men: -4,
        fx: (s) => { if (rand() < 0.5) { const l = Math.min(s.cash, 200000); s.cash -= l; s.storyFlags.push("c1_phished"); return `다시 건 번호도 그 사람이 받았다. 앱이 전화를 가로채고 있었다. -${fmtKRW(l)}`; } return "상대가 먼저 끊었다. 손바닥이 축축했다."; } },
      { labelKo: "\"정말요?\" 설명을 끝까지 들어 본다",
        fx: (s) => { if (rand() < Math.min(0.7, 0.2 + (s.judgment || 0) / 100)) { s.judgment += 2; return "\"안전 계좌\"라는 말이 세 번째 나왔을 때 이상했다. 끊었다."; } const l = Math.min(s.cash, 300000); s.cash -= l; s.storyFlags.push("c1_phished"); s.mental = Math.max(0, s.mental - 10); return `시키는 대로 이체했다. 전화를 끊고 나서야 손이 떨렸다. -${fmtKRW(l)}`; } }
    ]
  },
  {
    id: "ch1a2_phish_mom", act: 2, minDay: 46, card: "parents",
    titleKo: "엄마의 전화",
    descKo: "\"너 휴대폰 고장 났다며? 문자로 상품권 사 달라던데... 그거 너 맞니?\" 엄마 목소리가 떨린다.",
    choices: [
      { labelKo: "나 아니라고, 당장 끊으라고 한다 (AP 1)", ap: 1, setFlags: ["c1_mom_worry"],
        fx: (s) => { if (rand() < 0.7) return "엄마가 결제 직전이었다. \"네 목소리 들으니 됐다.\" 끊고 한참 앉아 있었다."; s.mental = Math.max(0, s.mental - 10); s.storyFlags.push("c1_mom_phished"); return "엄마가 벌써 ₩200,000어치를 보냈다. 엄마는 미안하다고만 했다."; } },
      { labelKo: "주말에 직접 찾아간다 (₩30,000, AP 4)", reqCash: 30000, cash: -30000, ap: 4, men: 8, setFlags: ["c1_mom_worry", "c1_mom_visit"],
        fx: (s) => { if (rand() < 0.3) { s.storyFlags.push("c1_mom_phished"); return "도착하기 전에 엄마는 이미 보낸 뒤였다. 밥상 앞에서 엄마가 자꾸 웃었다. 괜찮은 척."; } return "엄마가 밥을 두 그릇 펐다. \"얼굴 좋네.\" 거짓말이었다. 둘 다 알았다."; } },
      { labelKo: "엄마 휴대폰에 차단 설정을 해 준다 (AP 2)", ap: 2, it: 2, setFlags: ["c1_mom_worry"],
        fx: (s) => { if (rand() < 0.5) return "통화로 하나하나 눌러 줬다. 엄마가 '어렵다'는 말을 다섯 번 했다. 그래도 끝까지 했다."; s.mental = Math.max(0, s.mental - 4); return "중간에 엄마가 \"됐어, 안 해\" 했다. 설정은 절반에서 멈췄다."; } }
    ]
  },
  {
    id: "ch1a2_loan_bank", act: 2, minDay: 37, place: "bank", card: "bank",
    titleKo: "대출 창구 앞",
    descKo: (s) => (storyHas("c1_path_stall") ? "리어카값, 재료비가" : "교통비, 옷값, 다음 달 방값이") + " 한꺼번에 몰렸다. 창구 직원: \"소득 증빙 없으면 정책 대출은 어렵고요, 카드론은 바로 돼요.\"",
    choices: [
      { labelKo: "카드론 ₩500,000 (연 18%)", cash: 500000, debt: 550000, cred: -10, setFlags: ["c1_cardloan"], msgKo: "돈은 1분 만에 들어왔다. 상환표는 세 장이었다." },
      { labelKo: "서민금융 상담을 예약한다 (AP 2)", ap: 2, econ: 2,
        fx: (s) => { const p = 0.4 + (storyHas("c1_real_loan_info") ? 0.2 : 0) + (storyHas("c1_contract_signed") ? 0.2 : 0); if (rand() < p) { s.cash += 500000; s.debt += 520000; s.storyFlags.push("c1_policy_loan"); return "서류 일곱 장 끝에 ₩500,000. 이자는 낮다. 손목이 아팠다."; } s.mental = Math.max(0, s.mental - 4); return "\"재직 증명서나 계약서가 있어야 해요.\" 다음 달에 다시."; } },
      { labelKo: "빌리지 않고 버틴다 (정신 -5, 체력 -5)", men: -5, stam: -5, setFlags: ["c1_no_loan"],
        fx: (s) => { if (rand() < 0.35) { s.stamina = Math.max(0, s.stamina - 8); return "라면 개수를 셌다. 일주일째 라면만 먹었더니 오후마다 손이 떨렸다. 체력 -8"; } return "라면 개수를 셌다. 빚은 늘지 않았다. 배는 계속 고팠다."; } }
    ]
  },
  {
    id: "ch1a2_cardloan_bill", act: 2, minDay: 47, card: "money", reqFlags: ["c1_cardloan"],
    titleKo: "첫 상환일",
    descKo: "카드론 첫 상환일. 이번 달 낼 돈 ₩92,000. 문자가 하나 더 왔다. '리볼빙으로 바꾸시면 이번 달 ₩10,000만 결제!'",
    choices: [
      { labelKo: "제대로 낸다 (₩92,000)", reqCash: 92000, cash: -92000, debt: -80000, cred: 10, msgKo: "통장이 확 얇아졌다. 신용 점수가 조금 올랐다는 알림. 배는 안 부르다." },
      { labelKo: "리볼빙으로 돌린다 (₩10,000)", reqCash: 10000, cash: -10000, debt: 25000, cred: -15, men: 3, setFlags: ["c1_revolving"], msgKo: "이번 달은 숨이 쉬어졌다. 다음 달 이자는 일부러 안 봤다." },
      { labelKo: "김 사장에게 하루 일을 더 받는다 (AP 4, 체력 -12)", ap: 4, stam: -12,
        fx: (s) => { if (rand() < 0.7) { s.cash += 8000; s.debt = Math.max(0, s.debt - 80000); s.trust.npc_scrap_boss = Math.min(100, (s.trust.npc_scrap_boss || 0) + 3); return "김 사장이 일당 ₩100,000을 바로 줬다. 그대로 갚고 ₩8,000이 남았다."; } s.debt += 25000; s.storyFlags.push("c1_revolving"); return "그날은 고물이 없었다. 결국 리볼빙 버튼을 눌렀다."; } }
    ]
  },

  // ───────── 자격증·지훈 ─────────
  {
    id: "ch1a2_cert_library", act: 2, minDay: 35, place: "library", card: "study",
    titleKo: "도서관 3층 열람실",
    descKo: "회계 자격증 책을 빌리려는데 옆 책상에 같은 책이 펼쳐져 있다. 고개를 드니 지훈이다. \"어, 너도? 시험 3주 남았는데.\"",
    choices: [
      { labelKo: "책을 빌려 시작한다 (AP 2)", ap: 2, econ: 2, setFlags: ["c1_studying", "c1_jihoon_back"],
        fx: () => rand() < 0.5 ? "지훈이 형광펜 하나를 던져 줬다. 고맙다는 말이 늦게 나왔다." : "지훈은 벌써 책 절반에 줄을 그어 놨다. 나는 목차를 읽었다." },
      { labelKo: "인터넷 강의를 결제한다 (₩89,000)", reqCash: 89000, cash: -89000, econ: 3, it: 1, setFlags: ["c1_studying", "c1_jihoon_back", "c1_paid_course"], msgKo: "\"돈 아깝게.\" 지훈이 웃었다. 진도는 확실히 빨랐다. 통장은 확실히 얇아졌다." },
      { labelKo: "지금은 일이 먼저라고 한다 (정신 -3)", men: -3, setFlags: ["c1_jihoon_back"], msgKo: "지훈이 어깨를 으쓱했다. \"그래, 다들 사정이 있지.\" 그 말이 하루 종일 따라다녔다." }
    ]
  },
  {
    id: "ch1a2_jihoon_study", act: 2, minDay: 41, place: "library", card: "study", reqFlags: ["c1_jihoon_back"],
    titleKo: "지훈의 제안",
    descKo: "지훈이 기출 문제 파일을 흔들었다. \"스터디 하자. 대신 네가 매일 요약 정리해서 올려. 난 학원 끝나고 보기만 할게.\"",
    choices: [
      { labelKo: "한다, 매일 정리 담당 (AP 3, 체력 -8)", ap: 3, stam: -8, econ: 3, setFlags: ["c1_studying", "c1_jihoon_study"],
        fx: (s) => { if (rand() < 0.4) { s.knowledge.economy += 2; return "정리하다 보니 내가 제일 많이 알게 됐다. 지훈이 내 정리본에 질문을 달기 시작했다."; } s.mental = Math.max(0, s.mental - 4); return "지훈은 정리본만 받아 갔다. 질문은 한 번도 없었다."; } },
      { labelKo: "파일만 받고 커피를 산다 (₩20,000)", reqCash: 20000, cash: -20000, econ: 2, setFlags: ["c1_studying"],
        fx: () => rand() < 0.5 ? "\"계산 빠르네.\" 지훈이 처음으로 나를 똑바로 봤다." : "파일 절반이 작년 거였다. 지훈은 \"몰랐어\"라고 했다." },
      { labelKo: "거절하고 혼자 한다 (정신 +3)", men: 3, setFlags: ["c1_jihoon_cold"],
        fx: (s) => { if (rand() < 0.5) { s.knowledge.economy += 1; return "\"그래, 시험장에서 보자.\" 혼자 하니 오히려 집중이 잘 됐다. 경제 +1"; } s.mental = Math.max(0, s.mental - 4); return "\"그래, 시험장에서 보자.\" 모르는 문제를 물어볼 데가 없었다. 정신 -4"; } }
    ]
  },
  {
    id: "ch1a2_cert_exam", act: 2, minDay: 55, card: "exam", reqFlags: ["c1_studying"],
    titleKo: "시험장",
    descKo: "아침 아홉 시, 낯선 고등학교 교실. 대각선 앞자리에 지훈 뒤통수가 보인다.",
    choices: [
      { labelKo: "아는 문제부터 차례로 푼다",
        fx: (s) => {
          const p = 0.35 + (s.knowledge.economy || 0) / 100 + (s.judgment || 0) / 300 + (storyHas("c1_paid_course") ? 0.1 : 0) + (storyHas("c1_jihoon_study") ? 0.1 : 0) - (s.stamina < 30 ? 0.15 : 0);
          if (rand() < p) { s.storyFlags.push("c1_cert_pass"); addChronicle("회계 자격증에 합격했다"); if (rand() < 0.5) { s.storyFlags.push("c1_beat_jihoon"); return "2주 뒤 합격 문자. 지훈에게 '어땠어' 보냈는데 답이 없었다."; } return "2주 뒤 합격 문자. 지훈이 먼저 연락했다. '축하. 나도.'"; }
          s.storyFlags.push("c1_cert_retry"); return "58점. 2점 차. 지훈은 붙었다는 소문을 들었다.";
        } },
      { labelKo: "어려운 계산 문제부터 붙잡는다 (판단 +1)", judg: 1,
        fx: (s) => {
          const p = 0.3 + (s.knowledge.economy || 0) / 90 + (storyHas("c1_jihoon_study") ? 0.1 : 0) - (s.stamina < 30 ? 0.15 : 0);
          if (rand() < p) { s.storyFlags.push("c1_cert_pass", "c1_beat_jihoon"); addChronicle("회계 자격증에 높은 점수로 합격했다"); return "어려운 문제가 맞았다. 88점. 지훈보다 높았다는 걸 나중에 알았다."; }
          s.storyFlags.push("c1_cert_retry"); return "계산 문제에 40분을 썼다. 뒤쪽 열 문제는 찍었다.";
        } },
      { labelKo: "커피로 버티며 한 번 더 검토한다 (₩3,000, 체력 -10)", reqCash: 3000, cash: -3000, stam: -10,
        fx: (s) => {
          const p = 0.4 + (s.knowledge.economy || 0) / 100 + (storyHas("c1_paid_course") ? 0.1 : 0);
          if (rand() < p) { s.storyFlags.push("c1_cert_pass"); addChronicle("회계 자격증에 합격했다"); return "검토하다 두 개를 고쳤다. 그 두 개 덕에 붙었다."; }
          s.storyFlags.push("c1_cert_retry"); return "검토하다 맞은 걸 틀리게 고쳤다. 1점 차.";
        } }
    ]
  },

  // ───────── 동수(회사 갈래)·동네 ─────────
  {
    id: "ch1a2_dongsu_help_evening", act: 2, minDay: 45, place: "market", card: "people", reqFlags: ["c1_path_office", "c1_dongsu_back"],
    titleKo: "퇴근길 리어카",
    descKo: (s) => "퇴근길 시장. 동수가 혼자 떡볶이를 젓고 있다. 줄은 길고 동수 얼굴은 빨갛다." + (storyHas("c1_dongsu_hurt_small") ? " 그날 이후 처음 마주쳤다." : ""),
    choices: [
      { labelKo: "넥타이 풀고 거든다 (AP 3, 체력 -10)", ap: 3, stam: -10,
        fx: (s) => { if (rand() < 0.6) { s.storyFlags.push("c1_dongsu_stall_ok"); return "둘이 하니 줄이 금방 줄었다. 동수가 컵 하나를 내밀었다. \"월급쟁이 손맛이네.\""; } addRep(-4); return "도와주고 늦게 잤다. 다음 날 지각했고, 오 팀장이 시계를 봤다."; } },
      { labelKo: "줄 정리만 해 주고 간다 (AP 1)", ap: 1,
        fx: (s) => { if (rand() < 0.3) { s.storyFlags.push("c1_dongsu_stall_ok"); return "\"그거면 충분해.\" 동수가 손을 흔들었다. 진짜 충분했나 보다."; } return "\"고마워, 가 봐.\" 동수는 끝까지 혼자였다."; } },
      { labelKo: "못 본 척 지나간다 (정신 -5)", men: -5, setFlags: ["c1_dongsu_hurt"], msgKo: "동수가 나를 봤는지는 모르겠다. 지하철 계단을 내려가는 내내 떡볶이 냄새가 따라왔다." }
    ]
  },
  {
    id: "ch1a2_park_side_hustle", act: 2, minDay: 38, place: "park", card: "scam",
    titleKo: "벤치 옆 '부업' 이야기",
    descKo: "공원 벤치에서 김밥을 먹는데 말끔한 사람이 옆에 앉았다. \"요즘 다들 부업하죠. 제품 몇 개만 먼저 사 두면, 사람 소개할 때마다 수당이 나와요.\"",
    choices: [
      { labelKo: "설명회만 가 본다 (AP 2)", ap: 2,
        fx: (s) => { if (rand() < 0.5) { s.mental = Math.max(0, s.mental - 6); s.judgment += 2; return "설명회 끝에 ₩500,000짜리 '시작 세트'를 내밀었다. 빠져나오는 데 한 시간 걸렸다."; } s.storyFlags.push("c1_mlm_contact"); return "공짜 도시락을 받았다. 남은 건 단체방 초대 열두 개."; } },
      { labelKo: "\"생각해 볼게요\" 하고 번호만 준다", setFlags: ["c1_mlm_contact"],
        fx: () => rand() < 0.5 ? "번호를 주는 데 1초. 매일 아침 '성공 사례' 문자가 왔다." : "한 번 연락이 오고 끝이었다. 의외였다." },
      { labelKo: "김밥을 들고 다른 벤치로 간다 (정신 -2)", men: -2,
        fx: () => rand() < 0.3 ? "뒤에서 \"기회는 한 번이에요\" 소리가 들렸다. 그 말이 이상하게 오래 남았다." : "다른 벤치는 햇볕이 더 좋았다." }
    ]
  },
  {
    id: "ch1a2_scrap_fallback", act: 2, minDay: 50, place: "scrapyard", card: "work",
    when: (s) => ["c1_probation_ext", "c1_probation_fail", "c1_dongsu_stall_fail", "c1_wage_lost", "c1_cert_fail", "c1_stall_scammed", "c1_dongsu_hurt"].some((f) => storyHas(f)),
    titleKo: "김 사장의 장부",
    descKo: "\"일 꼬였다며? 얼굴 보면 알아.\" 김 사장이 기름 묻은 장부를 내밀었다. \"주말에 이거나 정리해. 현금으로 줄게. 계약서는... 원하면 써 주고.\"",
    choices: [
      { labelKo: "계약서 쓰고 주말에 일한다 (AP 3, 체력 -8, +₩120,000)", ap: 3, stam: -8, cash: 120000, trust: { npc_scrap_boss: 8 }, setFlags: ["c1_scrap_job", "c1_contract_signed"],
        fx: () => rand() < 0.5 ? "볼펜 글씨 근로계약서. 김 사장이 \"내 평생 두 번째\"라며 웃었다." : "계약서를 쓰는 데 한 시간. 김 사장이 칸마다 \"이건 뭐냐\"고 물었다.",
        chron: "김 사장과 주말 근로계약서를 썼다" },
      { labelKo: "계약서 없이 현금만 받는다 (AP 3, 체력 -8, +₩140,000)", ap: 3, stam: -8, cash: 140000, trust: { npc_scrap_boss: 5 }, setFlags: ["c1_scrap_cash"],
        fx: (s) => { if (rand() < 0.25) { s.cash = Math.max(0, s.cash - 40000); s.stamina = Math.max(0, s.stamina - 8); return "고철 더미에 손등이 찢어졌다. 병원비 ₩40,000. 누구 책임인지는 둘 다 말하지 않았다."; } return "계약서를 안 쓰니 ₩20,000을 더 줬다. 다치면 누구 책임인지는 둘 다 말하지 않았다."; } },
      { labelKo: "고맙지만 지금 일에 매달린다 (정신 +3)", men: 3, trust: { npc_scrap_boss: -3 }, msgKo: "\"그래, 젊을 땐 고집이지.\" 김 사장이 장부를 도로 서랍에 넣었다. 서랍은 잠그지 않았다." }
    ]
  },
  {
    id: "ch1a2_hospital_back", act: 2, minDay: 42, place: "hospital", card: "health",
    titleKo: "허리가 굳었다",
    descKo: (s) => (storyHas("c1_path_stall") ? "리어카 앞에 하루 열 시간 서 있었더니" : storyHas("c1_path_office") ? "의자에 하루 열 시간 앉아 있었더니" : "사흘 상하차 뒤로") + " 아침에 허리가 안 펴졌다. 접수대: \"진료비 ₩15,000, 물리치료 받으시면 ₩8,000 추가요.\"",
    choices: [
      { labelKo: "진료에 물리치료까지 (₩23,000, AP 2)", reqCash: 23000, cash: -23000, ap: 2, stam: 15,
        fx: (s) => { if (rand() < 0.5) return "의사 선생님: \"자세 안 고치면 또 와요.\" 오는 길에 허리를 곧게 폈다. 사흘 갔다."; s.storyFlags.push("c1_back_ok"); return "찜질팩이 이렇게 좋은 거였다니. 오랜만에 똑바로 누워 잤다."; } },
      { labelKo: "진료만 받고 파스를 산다 (₩18,000)", reqCash: 18000, cash: -18000, stam: 8,
        fx: (s) => { if (rand() < 0.4) { s.stamina = Math.max(0, s.stamina - 8); return "일주일 뒤 다시 굳었다. 파스 냄새가 고시원 복도까지 났다."; } return "파스 두 장으로 버텼다. 생각보다 버텨졌다."; } },
      { labelKo: "참고 일하러 간다 (체력 -6, 정신 -3)", stam: -6, men: -3, setFlags: ["c1_back_pain"],
        fx: (s) => { if (rand() < 0.4) { s.stamina = Math.max(0, s.stamina - 10); return "사흘째 아침, 아예 못 일어났다. 결국 하루를 통째로 누워 있었다. 체력 -10"; } return "걸을 때마다 허리가 신호를 보냈다. 못 들은 척했다."; } }
    ]
  }
);

CH1.quests.push(
  {
    id: "ch1q_a2_contract", act: 2, type: "main", npc: "없음",
    titleKo: "정식 계약서에 이름 쓰기",
    descKo: "회사든 노점이든, 내 이름이 들어간 계약서 한 장. 60일까지.",
    goal: { kind: "flag", key: "c1_contract_signed", value: 1 },
    deadline: 60,
    rewardKo: "평판 +10, 신용 +30, 정신 +10. '첫 정식 일' 목표에 가까워진다.",
    reward: { rep: 10, cred: 30, men: 10, chron: "처음으로 내 이름이 들어간 계약서를 가졌다" },
    failKo: "계약서 없이 일하는 날이 이어진다. 다치거나 떼여도 기댈 종이가 없다.",
    fail: { men: -10, cred: -10, chron: "60일이 지나도록 계약서 한 장 못 썼다" },
    doneFlag: "c1_a2_main_done", failFlag: "c1_contract_fail"
  },
  {
    id: "ch1q_a2_probation", act: 2, type: "side", npc: "오 팀장",
    titleKo: "수습 첫 고비",
    descKo: "오 팀장 밑에서 수습 중간 평가를 통과하기. 야근, 계약서, 부탁... 하나하나가 평가표에 적힌다.",
    startFlag: "c1_path_office",
    goal: { kind: "flag", key: "c1_probation_pass", value: 1 },
    deadline: 58,
    rewardKo: "평판 +8, 정신 +5. 3막에서 오 팀장이 내 편이 될 수도 있다.",
    reward: { rep: 8, men: 5, setFlags: ["c1_oh_ally"] },
    failKo: "수습이 연장됐다. 월급은 그대로, 불안은 석 달 더.",
    fail: { men: -8, rep: -3 },
    doneFlag: "c1_probation_done", failFlag: "c1_probation_fail"
  },
  {
    id: "ch1q_a2_dongsu_stall", act: 2, type: "side", npc: "동수",
    titleKo: "동수 리어카 첫 달",
    descKo: "동수의 떡볶이 리어카가 첫 달을 넘기게 돕기. 같이 하든, 퇴근길에 거들든.",
    startFlag: "c1_dongsu_back",
    goal: { kind: "flag", key: "c1_dongsu_stall_ok", value: 1 },
    deadline: 55,
    rewardKo: "정신 +10, 평판 +5. 동수가 3막에서 진짜 도움을 준다.",
    reward: { men: 10, rep: 5, setFlags: ["c1_dongsu_ally"] },
    failKo: "동수 리어카가 한 달을 못 넘겼다. 동수는 괜찮다고 했다.",
    fail: { men: -8 },
    doneFlag: "c1_dongsu_stall_done", failFlag: "c1_dongsu_stall_fail"
  },
  {
    id: "ch1q_a2_wage", act: 2, type: "side", npc: "없음",
    titleKo: "사흘 치 일당 받아 내기",
    descKo: "물류센터에서 떼인 일당 ₩360,000. 반이라도, 전부라도.",
    startFlag: "c1_wage_unpaid",
    goal: { kind: "flag", key: "c1_wage_recovered", value: 1 },
    deadline: 52,
    rewardKo: "판단력 +3. 다음 일자리에선 첫날부터 기록을 남긴다.",
    reward: { judg: 3, setFlags: ["c1_keeps_records"] },
    failKo: "결국 못 받았다. 그 공고는 아직도 붙어 있다.",
    fail: { men: -6 },
    doneFlag: "c1_wage_done", failFlag: "c1_wage_lost"
  },
  {
    id: "ch1q_a2_cert", act: 2, type: "side", npc: "지훈",
    titleKo: "지훈보다 먼저, 자격증",
    descKo: "도서관에서 다시 만난 지훈. 같은 시험, 같은 날. 이번엔 내가 먼저 붙는다.",
    startFlag: "c1_jihoon_back",
    goal: { kind: "flag", key: "c1_cert_pass", value: 1 },
    deadline: 59,
    rewardKo: "경제 지식 +5, 평판 +5. 이력서에 한 줄이 생긴다.",
    reward: { econ: 5, rep: 5, chron: "자격증 한 줄이 이력서에 생겼다" },
    failKo: "이번엔 떨어졌다. 지훈은 단체방에 합격 인증을 올렸다.",
    fail: { men: -6, setFlags: ["c1_jihoon_ahead"] },
    doneFlag: "c1_cert_done", failFlag: "c1_cert_fail"
  },
  {
    id: "ch1q_a2_mom", act: 2, type: "side", npc: "엄마",
    titleKo: "엄마가 걱정 안 하게",
    descKo: "피싱 문자 뒤로 엄마가 자꾸 \"돈은 있니\" 묻는다. 통장에 ₩500,000을 모아 두고 \"있어\"라고 말하기.",
    startFlag: "c1_mom_worry",
    goal: { kind: "cash", key: "cash", value: 500000 },
    deadline: 57,
    rewardKo: "정신 +12. 엄마 목소리가 한결 편해진다.",
    reward: { men: 12, setFlags: ["c1_mom_relieved"] },
    failKo: "\"있어\"라고 했지만 엄마는 목소리로 알았다.",
    fail: { men: -8 },
    doneFlag: "c1_mom_done", failFlag: "c1_mom_sad"
  }
);
