// 인생 모드 1장 「스물다섯, 바닥」 — 3막 '사람' (61~90일)
// 서윤과의 연애, 형의 부탁, 엄마 병원비(메인), 지훈과의 경쟁, 결혼식 축의금, 층간소음, 건강검진, 반려동물
var CH1 = (window.CH1 = window.CH1 || { events: [], quests: [] });

// 3막 전용 작은 도우미
var C1A3_has = (s, f) => (s.storyFlags || []).includes(f);
var C1A3_set = (s, f) => { s.storyFlags = s.storyFlags || []; if (!s.storyFlags.includes(f)) s.storyFlags.push(f); };
// 엄마 병원비 남은 금액: 300만 원에서 이미 낸 돈·받은 지원을 뺀다
var C1A3_bill = (s) => Math.max(0, 3000000
  - (C1A3_has(s, "c1_bill_deposit") ? 500000 : 0)
  - (C1A3_has(s, "c1_bro_half") ? 1000000 : 0)
  - (C1A3_has(s, "c1_aid_ok") ? 700000 : 0)
  - (C1A3_has(s, "c1_bro_put30") ? 300000 : 0));
var C1A3_nb = (s) => (s.housingId === "goshiwon" ? "옆방" : "윗집");

CH1.events.push(
  // ───────── 엄마 병원비 (메인 줄기) ─────────
  {
    id: "ch1a3_mom_call", act: 3, minDay: 61, card: "parents",
    titleKo: "새벽 전화",
    descKo: "새벽 여섯 시, 엄마 번호다. 받아 보니 엄마가 아니라 옆집 아주머니. \"어머니가 마당에서 넘어지셨어. 고관절이라 수술해야 한대.\"",
    choices: [
      { labelKo: "첫차 타고 내려간다 (AP 3, ₩45,000)", ap: 3, reqCash: 45000, cash: -45000, stam: -15, men: 5, setFlags: ["c1_mom_visited"], msgKo: "엄마는 \"뭐 하러 왔어\" 하면서도 손을 놓지 않았다.", chron: "엄마가 넘어져 병원에 갔다. 첫차를 탔다." },
      { labelKo: "형한테 먼저 가 달라고 한다", ap: 0, men: -8, setFlags: ["c1_mom_bro_first"], fx: (s) => rand() < 0.5 ? "형: \"알았어. 근데 다음엔 네가 가.\"" : (s.mental = Math.max(0, s.mental - 5), "형: \"또 나냐?\" 전화가 툭 끊겼다.") },
      { labelKo: "영상통화로 안부 묻고 출근한다 (+₩60,000)", ap: 0, cash: 60000, men: -12, setFlags: ["c1_mom_skipped"], msgKo: "화면 속 엄마는 괜찮다고 웃었다. 하루 내내 그 얼굴이 떠올랐다." }
    ]
  },
  {
    id: "ch1a3_hosp_estimate", act: 3, minDay: 62, place: "hospital", card: "health",
    titleKo: "원무과 견적서",
    descKo: "수술비, 입원비, 간병비까지 합쳐 예상 금액 ₩3,000,000. 원무과 직원이 \"보험 되는 건 빼고요\" 하고 덧붙인다.",
    choices: [
      { labelKo: "선수금 ₩500,000부터 낸다", ap: 1, reqCash: 500000, cash: -500000, men: 5, setFlags: ["c1_bill_deposit"], msgKo: "영수증 한 장. 지갑은 가벼워졌지만 숨은 조금 쉬어진다." },
      { labelKo: "의료사회복지팀 상담을 신청한다 (AP 2)", ap: 2, judg: 2, setFlags: ["c1_aid_apply"], msgKo: "\"동사무소에 서류 내시면 심사해 볼게요. 장담은 못 해요.\"" },
      { labelKo: "견적서만 받아 들고 나온다", ap: 0, men: -6, econ: 1, setFlags: ["c1_bill_shock"], msgKo: "숫자 0이 여섯 개. 엘리베이터에서 몇 번이고 다시 셌다." }
    ]
  },
  {
    id: "ch1a3_aid_result", act: 3, minDay: 67, place: "community", card: "community", reqFlags: ["c1_aid_apply"],
    titleKo: "의료비 지원 서류",
    descKo: "동사무소 창구. 소득 증빙, 가족관계증명서, 진단서… 담당자가 \"가구원 소득도 같이 봐야 해요\" 하며 형 이름을 가리킨다.",
    choices: [
      { labelKo: "내 서류만 다 떼서 낸다 (AP 3, ₩8,000)", ap: 3, reqCash: 8000, cash: -8000, judg: 1, fx: (s) => { if (rand() < 0.55) { C1A3_set(s, "c1_aid_ok"); return "지원 결정! 병원비에서 ₩700,000이 빠진다."; } return "기준을 아주 조금 넘었다. 탈락. 담당자도 아쉬운 얼굴이었다."; } },
      { labelKo: "형한테 소득 서류를 부탁한다", ap: 1, men: -4, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_aid_ok"); return "형이 군말 없이 보내 줬다. 지원 ₩700,000 결정."; } C1A3_set(s, "c1_bro_grumpy"); return "형: \"왜 내 통장까지 까야 되냐.\" 서류는 결국 안 왔다."; } }
    ]
  },
  {
    id: "ch1a3_mom_room", act: 3, minDay: 65, place: "hospital", card: "parents",
    titleKo: "6인실 창가 자리",
    descKo: "엄마는 옆 침대 할머니와 벌써 친해졌다. 나를 보자마자 \"돈 걱정은 하지 마라\"부터 꺼낸다.",
    choices: [
      { labelKo: "오늘 간병은 내가 한다 (AP 4)", ap: 4, stam: -20, men: 10, setFlags: ["c1_mom_cared"], msgKo: "보호자 침대는 좁았다. 엄마 숨소리를 들으며 겨우 잠들었다." },
      { labelKo: "하루 간병인을 부른다 (₩120,000)", ap: 1, reqCash: 120000, cash: -120000, men: 2, fx: (s) => { if (rand() < 0.5) { s.mental = Math.min(100, s.mental + 6); return "간병인 아주머니가 하루 만에 엄마를 복도 끝까지 걷게 했다. 엄마는 \"아까운 돈을\" 하면서도 웃었다."; } return "엄마는 \"아까운 돈을\" 하면서도 내 손에 귤을 쥐여 줬다. 그날 밤 잠은 푹 잤다."; } },
      { labelKo: "반찬값 봉투를 몰래 넣어 둔다 (₩100,000)", ap: 1, reqCash: 100000, cash: -100000, men: 5, fx: (s) => { if (rand() < 0.4) { s.cash += 100000; return "집에 와서 가방을 여니 그 봉투가 그대로 들어 있었다. 엄마 솜씨다."; } return "엄마는 끝내 모른 척했다. 그게 엄마 방식이다."; } }
    ]
  },
  {
    id: "ch1a3_hosp_pay", act: 3, minDay: 74, place: "hospital", card: "bank",
    when: (s) => !C1A3_has(s, "c1_mom_bill_paid") && !C1A3_has(s, "c1_bill_delay"),
    titleKo: "수납 창구 앞",
    descKo: (s) => "수술은 잘 끝났다. 이제 남은 건 돈. 창구 화면에 뜬 남은 금액은 " + fmtKRW(C1A3_bill(s)) + ".",
    choices: [
      { labelKo: "남은 금액을 한 번에 낸다", ap: 1, req: (s) => s.cash >= C1A3_bill(s), setFlags: ["c1_mom_bill_paid"], men: 15, fx: (s) => { const b = C1A3_bill(s); s.cash = Math.max(0, s.cash - b); return "완납. " + fmtKRW(b) + "이 빠져나갔다. 통장은 비었는데 어깨는 가볍다."; }, chron: "엄마 병원비를 다 냈다." },
      { labelKo: "카드 할부로 긁는다 (이자 붙음, 신용↓)", ap: 1, cred: -15, men: -5, setFlags: ["c1_mom_bill_paid", "c1_bill_card"], fx: (s) => { const b = Math.round(C1A3_bill(s) * 1.12); s.debt += b; return "12개월 할부. 빚 " + fmtKRW(b) + "이 생겼다. 다음 달부터 매달 이 숫자를 본다."; } },
      { labelKo: "열흘만 미뤄 달라고 부탁한다", ap: 0, men: -8, setFlags: ["c1_bill_delay"], msgKo: "\"그럼 다음 수납일까지는 꼭이요.\" 직원 말투가 조금 딱딱해졌다." }
    ]
  },
  {
    id: "ch1a3_hosp_pay_late", act: 3, minDay: 80, place: "hospital", card: "crisis_crash", reqFlags: ["c1_bill_delay"],
    when: (s) => !C1A3_has(s, "c1_mom_bill_paid"),
    titleKo: "약속한 수납일",
    descKo: (s) => "열흘이 지났다. 남은 금액 " + fmtKRW(C1A3_bill(s)) + ". 엄마가 병실에서 \"내 적금 깨자\"고 먼저 말한다.",
    choices: [
      { labelKo: "모은 돈으로 낸다", ap: 1, req: (s) => s.cash >= C1A3_bill(s), setFlags: ["c1_mom_bill_paid"], men: 10, fx: (s) => { const b = C1A3_bill(s); s.cash = Math.max(0, s.cash - b); return "늦었지만 다 냈다. " + fmtKRW(b) + "."; } },
      { labelKo: "엄마 적금을 깬다", ap: 1, men: -15, setFlags: ["c1_mom_bill_paid", "c1_mom_savings"], msgKo: "엄마가 10년 넣은 적금이었다. \"이럴 때 쓰려고 넣은 거야.\" 그 말이 더 아팠다.", chron: "엄마 적금으로 병원비를 막았다." },
      { labelKo: "형한테 나머지를 부탁한다", ap: 1, men: -5, fx: (s) => { if (rand() < 0.45) { C1A3_set(s, "c1_mom_bill_paid"); C1A3_set(s, "c1_bro_paid_rest"); return "형이 한참 말없다가 \"보내 줄게\" 했다. 형도 빠듯한 걸 안다."; } return "형: \"나도 지금 가게 월세가 밀렸어.\" 둘 다 할 말이 없었다."; } }
    ]
  },
  {
    id: "ch1a3_mom_discharge", act: 3, minDay: 82, card: "parents", reqFlags: ["c1_mom_bill_paid"],
    titleKo: "퇴원하는 날",
    descKo: "엄마가 보행기를 짚고 걷는다. \"이제 혼자 해도 된다\"는데 계단 앞에서 한참 멈춘다.",
    choices: [
      { labelKo: "모시러 내려간다 (AP 3, ₩50,000)", ap: 3, reqCash: 50000, cash: -50000, men: 15, setFlags: ["c1_mom_home_with_me"], msgKo: "택시 안에서 엄마가 내 어깨에 기대 잠들었다." },
      { labelKo: "형한테 맡기고 일한다 (+₩70,000)", ap: 0, cash: 70000, fx: (s) => { if (rand() < 0.5) { s.mental = Math.max(0, s.mental - 8); return "저녁에 형 문자. \"엄마가 너 찾더라.\""; } return "형이 엄마 사진을 보내 줬다. 웃고 계셨다."; } }
    ]
  },
  {
    id: "ch1a3_bill_unpaid", act: 3, minDay: 87, card: "crisis_cold", reqFlags: ["c1_bill_unpaid"],
    titleKo: "독촉 문자",
    descKo: "병원에서 미수금 안내 문자가 왔다. 엄마는 \"나라에서 나눠 내게 해 준대\"라며 웃지만, 목소리가 작다.",
    choices: [
      { labelKo: "분할 납부를 신청한다 (빚↑, 신용↓)", ap: 2, cred: -20, men: -5, setFlags: ["c1_bill_split_plan"], fx: (s) => { const b = C1A3_bill(s); s.debt += b; return "매달 갚기로 했다. 빚 " + fmtKRW(b) + "이 장부에 올라갔다."; } },
      { labelKo: "엄마 집 전세 보증금 얘기를 꺼낸다", ap: 1, men: -15, integ: -1, setFlags: ["c1_mom_deposit_used"], msgKo: "엄마가 조용히 고개를 끄덕였다. 오래 남을 장면이 될 것 같다." }
    ]
  },

  // ───────── 서윤 ─────────
  {
    id: "ch1a3_sy_confess", act: 3, minDay: 62, place: "cafe", card: "date",
    titleKo: "서윤의 질문",
    descKo: "몇 번째인지 모를 커피. 서윤이 컵을 내려놓고 말한다. \"우리… 그냥 커피 친구는 아닌 것 같은데요.\"",
    choices: [
      { labelKo: "나도 그렇다고 말한다 (₩9,000 커피값)", ap: 1, reqCash: 9000, cash: -9000, men: 15, setFlags: ["c1_sy_dating"], msgKo: "서윤이 웃었다. 오늘 커피는 유난히 달았다.", chron: "서윤과 사귀기 시작했다." },
      { labelKo: "지금 형편에 자신이 없다고 솔직히 말한다", ap: 0, men: -10, integ: 1, setFlags: ["c1_sy_slow"], msgKo: "서윤은 한참 생각하더니 \"그럼 천천히 해요\" 했다." },
      { labelKo: "웃으며 다음에 대답한다고 한다", ap: 0, men: -3, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_sy_slow"); return "\"기다릴게요. 너무 오래는 말고.\""; } return "서윤이 \"네\" 하고 웃었지만, 집에 가는 길이 조용했다."; } }
    ]
  },
  {
    id: "ch1a3_sy_slow", act: 3, minDay: 67, card: "date", reqFlags: ["c1_sy_slow"],
    when: (s) => !C1A3_has(s, "c1_sy_dating"),
    titleKo: "도시락 두 개",
    descKo: "점심시간, 서윤이 도시락 두 개를 들고 왔다. \"천천히 하자면서요. 밥은 빨리 먹어야죠.\"",
    choices: [
      { labelKo: "이번엔 마음을 말한다 (AP 1)", ap: 1, men: 12, setFlags: ["c1_sy_dating"], msgKo: "계란말이가 짰다. 서윤은 \"그건 일부러\"라고 했다." },
      { labelKo: "고맙다고만 하고 먹는다", ap: 0, men: 4, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_sy_drift"); return "서윤이 빈 도시락을 챙기며 \"다음엔 언제 볼까요\"라고 묻지 않았다."; } return "서윤은 \"다음 주엔 김밥\"이라며 손을 흔들었다."; } }
    ]
  },
  {
    id: "ch1a3_sy_first_date", act: 3, minDay: 64, card: "date", reqFlags: ["c1_sy_dating"],
    titleKo: "첫 데이트 장소",
    descKo: "토요일 첫 데이트. 서윤은 \"아무 데나 좋아요\"라고 했지만, 그 말이 제일 어렵다.",
    choices: [
      { labelKo: "분위기 좋은 파스타집 (₩70,000)", ap: 2, reqCash: 70000, cash: -70000, men: 8, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_sy_split"); return "계산대 앞에서 서윤이 \"다음엔 제가 살게요\" 했다. 약속이 하나 생겼다."; } return "맛있었다. 근데 잔고 알림이 디저트보다 먼저 왔다."; } },
      { labelKo: "한강 산책에 편의점 컵라면 (₩6,000)", ap: 2, cash: -6000, stam: -5, fx: (s) => { if (rand() < 0.6) { s.mental = Math.min(100, s.mental + 14); return "바람이 찼는데 서윤이 \"이런 거 좋아요\" 했다. 진심 같았다."; } s.mental = Math.max(0, s.mental - 4); return "서윤 구두가 산책엔 안 맞았다. 미리 물어볼걸."; } },
      { labelKo: "처음부터 반반 하자고 한다 (₩30,000)", ap: 2, cash: -30000, setFlags: ["c1_sy_split"], fx: (s) => rand() < 0.6 ? "서윤: \"오히려 편하네요.\" 둘 다 웃었다." : (s.mental = Math.max(0, s.mental - 5), "서윤이 \"아… 네\" 했다. 잠깐 어색했다.") }
    ]
  },
  {
    id: "ch1a3_sy_pride", act: 3, minDay: 70, card: "date", reqFlags: ["c1_sy_dating"],
    titleKo: "공연표 두 장",
    descKo: "서윤이 공연표 두 장을 내민다. 한 장에 ₩45,000. \"제가 보고 싶어서 산 거니까 신경 쓰지 마요.\"",
    choices: [
      { labelKo: "고맙게 받고 다음에 갚는다", ap: 2, men: 6, setFlags: ["c1_sy_owe"], fx: (s) => { if (rand() < 0.35) { s.cash = Math.max(0, s.cash - 30000); return "공연은 좋았다. 끝나고 저녁은 내가 샀다. 표값 생각에 메뉴판 오른쪽만 봤다. -₩30,000"; } return "공연은 좋았다. 마음 한쪽에 빚 하나를 적어 두었다."; } },
      { labelKo: "몰래 표값 반을 보낸다 (₩45,000)", ap: 2, reqCash: 45000, cash: -45000, integ: 1, fx: (s) => rand() < 0.5 ? "서윤이 \"이러면 서운한데요\" 하면서도 웃었다." : (s.mental = Math.max(0, s.mental - 6), "서윤: \"선물도 못 하게 해요?\" 공연 내내 조금 멀게 앉았다.") },
      { labelKo: "그날은 일이 있다고 다른 날로 미룬다", ap: 0, men: -8, cash: 40000, msgKo: "그 시간에 일당을 벌었다. 서윤은 친구랑 갔다고 했다." }
    ]
  },
  {
    id: "ch1a3_sy_time", act: 3, minDay: 75, card: "date", reqFlags: ["c1_sy_dating"],
    titleKo: "야근과 저녁 약속",
    descKo: "퇴근 30분 전, 오 팀장이 \"오늘 좀 남아 줄 수 있지?\" 한다. 저녁 7시엔 서윤과 약속이 있다.",
    choices: [
      { labelKo: "약속이 있다고 말하고 나간다", ap: 1, rep: -4, men: 10, setFlags: ["c1_sy_kept"], msgKo: "팀장 표정이 굳었다. 식당 앞에서 손 흔드는 서윤을 보니 잊혔다." },
      { labelKo: "남아서 야근한다 (+₩50,000)", ap: 3, cash: 50000, stam: -10, men: -8, setFlags: ["c1_sy_missed"], msgKo: "\"괜찮아요\"라는 답장. 마침표가 하나 붙어 있었다." },
      { labelKo: "한 시간만 하고 늦게라도 간다", ap: 2, stam: -10, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_sy_kept"); return "40분 늦었다. 서윤이 \"디저트는 그쪽이 사요\" 했다."; } addRep(-2); return "일도 덜 끝났고 서윤은 기다리다 지쳐 있었다. 둘 다 놓친 기분."; } }
    ]
  },
  {
    id: "ch1a3_sy_missed", act: 3, minDay: 79, card: "date", reqFlags: ["c1_sy_missed"],
    titleKo: "\"요즘 많이 바쁘죠\"",
    descKo: "밤 11시, 서윤에게 메시지. \"요즘 많이 바쁘죠. 무슨 일 있으면 말해 줘요.\"",
    choices: [
      { labelKo: "다음 주말을 통째로 비운다 (일당 -₩80,000)", ap: 0, cash: -80000, men: 8, setFlags: ["c1_sy_kept"], msgKo: "\"그럼 그날 김밥 싸 갈게요.\" 답장이 바로 왔다." },
      { labelKo: "엄마 병원비 사정을 털어놓는다", ap: 1, men: 3, fx: (s) => { if (rand() < 0.65) { C1A3_set(s, "c1_sy_knows"); return "\"왜 이제 말해요.\" 한참 통화했다. 마음이 좀 놓였다."; } s.mental = Math.max(0, s.mental - 6); return "말하고 나니 괜히 짐을 넘긴 것 같았다. 서윤도 말수가 줄었다."; } },
      { labelKo: "괜찮다고만 답한다", ap: 0, men: -6, setFlags: ["c1_sy_drift"], msgKo: "\"그래요. 쉬어요.\" 대화가 거기서 끝났다." }
    ]
  },
  {
    id: "ch1a3_sy_offer", act: 3, minDay: 82, card: "money", reqFlags: ["c1_sy_knows"],
    titleKo: "서윤의 적금 통장",
    descKo: "서윤이 통장을 내민다. \"₩500,000 있어요. 빌려주는 거예요. 갚아요, 꼭.\"",
    choices: [
      { labelKo: "받는다. 차용증을 쓴다", ap: 1, cash: 500000, debt: 500000, men: -5, setFlags: ["c1_sy_loan"], msgKo: "서윤이 차용증에 하트를 그리려다 참았다. 자존심이 쓰리다." },
      { labelKo: "마음만 받는다고 거절한다", ap: 0, men: 4, integ: 1, fx: (s) => rand() < 0.6 ? "\"고집은.\" 서윤이 대신 밥을 샀다." : (s.mental = Math.max(0, s.mental - 6), "서윤이 \"나는 남이에요?\" 하고 물었다. 대답을 못 했다.") },
      { labelKo: "돈 대신 지원 서류 정리를 도와 달라고 한다 (AP 2)", ap: 2, judg: 2, setFlags: ["c1_aid_apply"], msgKo: "서윤이 서류를 형광펜으로 줄 맞춰 정리했다. 동사무소에 다시 가 볼 만하다." }
    ]
  },
  {
    id: "ch1a3_sy_distant", act: 3, minDay: 88, card: "people", reqFlags: ["c1_sy_distant"],
    titleKo: "답장 간격",
    descKo: "서윤 답장이 한 시간, 반나절, 하루로 늘어났다. 오늘은 \"우리 얘기 좀 해요\"라는 문자.",
    choices: [
      { labelKo: "카페에서 솔직하게 얘기한다 (AP 2)", ap: 2, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_sy_kept"); s.mental = Math.min(100, s.mental + 10); return "\"바쁜 건 괜찮아요. 말 안 하는 게 싫었어요.\" 다시 시작해 보기로 했다."; } C1A3_set(s, "c1_sy_break"); s.mental = Math.max(0, s.mental - 15); return "서윤은 \"잠깐 시간을 갖자\"고 했다. 고개를 끄덕일 수밖에 없었다."; } },
      { labelKo: "지금은 내 일부터 정리하겠다고 한다", ap: 0, men: -10, setFlags: ["c1_sy_break"], msgKo: "서윤이 \"응원할게요\" 했다. 진심이라 더 쓸쓸했다." }
    ]
  },

  // ───────── 형 ─────────
  {
    id: "ch1a3_bro_ask", act: 3, minDay: 63, card: "legal",
    titleKo: "형의 부탁",
    descKo: "형이 분식집 장비를 바꾸려고 대출을 받는다며 보증을 서 달란다. \"이자 밀릴 일 없어. 딱 1년만.\"",
    choices: [
      { labelKo: "보증을 서 준다", ap: 1, cred: -10, men: 5, setFlags: ["c1_bro_guarantor"], msgKo: "형이 \"고맙다\"를 두 번 했다. 서류에 찍은 도장이 오래 남는다.", chron: "형 대출에 보증을 섰다." },
      { labelKo: "보증은 못 선다고 거절한다", ap: 0, men: -10, judg: 1, setFlags: ["c1_bro_refused"], msgKo: "\"그래, 알았다.\" 형 목소리가 평소보다 낮았다." },
      { labelKo: "보증 대신 ₩300,000을 빌려준다", ap: 0, reqCash: 300000, cash: -300000, setFlags: ["c1_bro_lent"], msgKo: "형: \"이걸로 뭘 하라고.\" 그래도 받아 갔다." }
    ]
  },
  {
    id: "ch1a3_bro_bank", act: 3, minDay: 71, place: "bank", card: "bank", reqFlags: ["c1_bro_guarantor"],
    titleKo: "보증인 안내",
    descKo: "은행 창구에서 직원이 조심스럽게 말한다. \"보증 서신 대출, 이자가 두 달 밀렸어요. 보증인께도 통지가 갑니다.\"",
    choices: [
      { labelKo: "밀린 이자를 대신 낸다 (₩300,000)", ap: 1, reqCash: 300000, cash: -300000, men: -5, setFlags: ["c1_bro_safe"], msgKo: "급한 불은 껐다. 형한테 말할지 말지는 아직 모르겠다." },
      { labelKo: "형한테 맡긴다", ap: 0, men: -5, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_bro_safe"); return "형이 사흘 만에 다 갚았다. \"미안하다, 신경 쓰이게 해서.\""; } s.credit = Math.max(0, s.credit - 15); return "일주일이 지나도 그대로였다. 내 신용점수가 먼저 떨어졌다."; } },
      { labelKo: "보증 해지·감액을 상담한다 (AP 2)", ap: 2, judg: 3, fx: (s) => { if (rand() < 0.4) { C1A3_set(s, "c1_bro_safe"); return "형이 담보를 하나 더 넣는 조건으로 보증이 풀렸다. 형은 서운해했다."; } return "\"주채무자 동의가 있어야 해요.\" 형은 전화를 안 받았다."; } }
    ]
  },
  {
    id: "ch1a3_bro_split", act: 3, minDay: 69, card: "people",
    when: (s) => !C1A3_has(s, "c1_mom_bill_paid"),
    titleKo: "형의 계산",
    descKo: (s) => C1A3_has(s, "c1_bro_refused") && !C1A3_has(s, "c1_bro_ok")
      ? "형이 짧게 문자했다. \"병원비, 나도 낼 건 낸다. 얼마 남았냐.\""
      : "형이 전화했다. \"병원비 반은 몰라도 ₩1,000,000은 내가 낼게. 가게가 요즘 좀 그래서.\"",
    choices: [
      { labelKo: "고맙게 받는다", ap: 0, fx: (s) => { if (C1A3_has(s, "c1_bro_refused") && !C1A3_has(s, "c1_bro_ok") && rand() < 0.5) { s.mental = Math.max(0, s.mental - 10); C1A3_set(s, "c1_bro_half"); return "돈은 왔다. \"너는 보증도 안 서 줬으면서\"라는 말도 같이 왔다."; } C1A3_set(s, "c1_bro_half"); if (rand() < 0.35) { C1A3_set(s, "c1_bro_struggling"); s.mental = Math.max(0, s.mental - 6); return "형이 ₩1,000,000을 병원에 넣었다. 사흘 뒤 엄마한테 들었다. 형 가게 월세가 두 달째 밀렸단다."; } s.mental = Math.min(100, s.mental + 5); return "형이 ₩1,000,000을 병원에 바로 넣었다."; } },
      { labelKo: "엄마 병원비는 내가 맡겠다고 한다", ap: 0, men: 4, integ: 1, setFlags: ["c1_bro_none"], msgKo: "형: \"고집은 아빠 닮아서.\" 대신 가게 반찬을 한 보따리 보내 왔다." },
      { labelKo: "형 가게 사정부터 묻는다 (AP 1)", ap: 1, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_bro_half"); C1A3_set(s, "c1_bro_ok"); return "한참 가게 얘기를 들었다. 형이 \"그래도 낼 건 낸다\"며 ₩1,000,000을 보냈다."; } C1A3_set(s, "c1_bro_struggling"); return "형 가게 사정이 생각보다 나빴다. 병원비 얘기는 꺼내지도 못했다."; } }
    ]
  },
  {
    id: "ch1a3_bro_lent_back", act: 3, minDay: 77, card: "money", reqFlags: ["c1_bro_lent"],
    titleKo: "귤 한 상자",
    descKo: "형이 귤 한 상자와 봉투를 들고 왔다. \"빌린 거. 이자는 귤로 쳐.\"",
    choices: [
      { labelKo: "봉투를 받는다", ap: 0, fx: (s) => { if (rand() < 0.6) { s.cash += 300000; return "₩300,000 그대로 들어 있었다. 귤도 달았다."; } s.cash += 150000; return "₩150,000. \"나머진 다음 달에.\" 형이 먼저 눈을 피했다."; } },
      { labelKo: "그 돈은 엄마 병원비로 넣으라고 돌려준다", ap: 1, men: 8, setFlags: ["c1_bro_put30", "c1_bro_ok"], msgKo: "형이 봉투를 다시 주머니에 넣으며 \"알았다\" 했다. 병원비가 ₩300,000 줄었다." }
    ]
  },
  {
    id: "ch1a3_bro_default", act: 3, minDay: 87, card: "crisis_lawsuit", reqFlags: ["c1_bro_default"],
    titleKo: "보증인에게 온 우편",
    descKo: "등기 우편. 형 대출이 연체돼 보증인에게 대신 갚으라는 안내다. 금액 ₩1,200,000.",
    choices: [
      { labelKo: "내가 갚고 형과 갚는 계획을 짠다", ap: 2, debt: 1200000, cred: -10, men: -8, setFlags: ["c1_bro_owes_me"], msgKo: "형이 처음으로 \"미안하다\"는 말을 길게 했다." },
      { labelKo: "형이 해결할 때까지 버틴다", ap: 0, cred: -30, men: -12, setFlags: ["c1_bro_cold"], msgKo: "신용점수가 크게 떨어졌다. 형과는 한동안 연락을 안 했다." }
    ]
  },

  // ───────── 지훈 ─────────
  {
    id: "ch1a3_jh_project", act: 3, minDay: 64, place: "office", card: "office",
    when: (s) => C1A3_has(s, "c1_job_office") || C1A3_has(s, "c1_path_office"), // 회사 길에 들어선 사람만(비평 갈림 1회 2번)
    titleKo: "두 사람 중 한 명",
    descKo: "오 팀장이 새 거래처 일을 꺼낸다. \"지훈 씨랑 둘 중 하나가 맡아 줬으면 하는데.\" 지훈이 먼저 나를 본다.",
    choices: [
      { labelKo: "내가 하겠다고 손을 든다 (AP 2)", ap: 2, stam: -10, rep: 3, setFlags: ["c1_jh_rival_on"], msgKo: "지훈이 \"그럼 저도 옆에서 보죠\" 했다. 웃는데 눈은 안 웃었다." },
      { labelKo: "지훈에게 양보하고 내 일에 집중한다", ap: 0, men: 5, setFlags: ["c1_jh_yielded"], fx: (s) => { if (rand() < 0.4) { addRep(-3); return "퇴근은 빨라졌다. 다음 달 업무 분장표에서 내 이름이 한 칸 아래로 내려갔다."; } return "퇴근이 조금 빨라졌다. 대신 회의에서 내 이름이 덜 나온다."; } },
      { labelKo: "둘이 같이 하자고 제안한다", ap: 1, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_jh_team"); return "지훈: \"…나쁘지 않네요.\" 팀장이 고개를 끄덕였다."; } C1A3_set(s, "c1_jh_rival_on"); return "지훈이 코웃음을 쳤다. \"혼자 하기 무서워요?\" 결국 경쟁이 됐다."; } }
    ]
  },
  {
    id: "ch1a3_jh_credit", act: 3, minDay: 70, place: "office", card: "work", reqFlags: ["c1_jh_rival_on"],
    titleKo: "내 자료, 지훈의 발표",
    descKo: "회의실 화면에 내가 밤새 만든 표가 떴다. 발표자는 지훈. 출처 표시는 없다.",
    choices: [
      { labelKo: "회의 끝나고 팀장에게 바로 말한다", ap: 1, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_jh_won"); addRep(6); return "팀장이 파일 기록을 확인했다. \"다음 발표는 당신이 해요.\""; } addRep(-4); s.mental = Math.max(0, s.mental - 6); return "\"팀 일인데 누가 했는지가 중요해요?\" 팀장 말에 할 말이 없었다."; } },
      { labelKo: "지훈을 따로 불러 얘기한다 (AP 1)", ap: 1, men: -4, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_jh_respect"); return "지훈: \"…미안해요. 급해서 그랬어요.\" 다음 메일에 내 이름이 먼저 들어갔다."; } return "지훈: \"증거 있어요?\" 대화가 거기서 막혔다."; } },
      { labelKo: "이번엔 넘어간다", ap: 0, men: -10, setFlags: ["c1_jh_owes"], msgKo: "삼켰다. 지훈은 다음 날 커피를 한 잔 놓고 갔다. 아무 말도 없이." }
    ]
  },
  {
    id: "ch1a3_jh_team_night", act: 3, minDay: 73, place: "office", card: "work", reqFlags: ["c1_jh_team"],
    titleKo: "둘이서 마감 전날",
    descKo: "밤 10시, 사무실에 둘만 남았다. 지훈이 \"이 부분은 내가 할게요. 그쪽이 그건 더 잘하니까\" 하고 나눈다.",
    choices: [
      { labelKo: "끝까지 같이 마무리한다 (AP 3)", ap: 3, stam: -18, rep: 5, setFlags: ["c1_jh_won", "c1_jh_respect"], msgKo: "새벽에 같이 김밥을 먹었다. 경쟁자가 동료로 보이기 시작했다." },
      { labelKo: "내 몫만 끝내고 먼저 간다", ap: 1, stam: -5, fx: (s) => { if (rand() < 0.5) { addRep(-3); return "다음 날 지훈 부분에 실수가 있었다. 팀장은 둘 다 불렀다."; } return "지훈이 혼자 잘 마무리했다. 발표 땐 지훈 이름만 남았다."; } }
    ]
  },
  {
    id: "ch1a3_jh_mom", act: 3, minDay: 78, card: "people",
    when: (s) => ["c1_jh_rival_on", "c1_jh_team", "c1_jh_yielded", "c1_jh_lost"].some((f) => C1A3_has(s, f)),
    titleKo: "지훈의 의외의 말",
    descKo: "엘리베이터에서 지훈이 불쑥 묻는다. \"어머님 수술하셨다면서요. 실손보험 청구는 했어요? 우리 엄마도 작년에…\"",
    choices: [
      { labelKo: "고맙다고 하고 방법을 묻는다 (AP 1)", ap: 1, judg: 2, fx: (s) => { if (rand() < 0.5) { s.cash += 300000; C1A3_set(s, "c1_jh_respect"); return "엄마 이름으로 든 보험이 있었다. ₩300,000 환급. 지훈한테 커피를 샀다."; } return "엄마 보험은 오래전에 해지돼 있었다. 그래도 지훈 말투가 처음으로 부드러웠다."; } },
      { labelKo: "\"알아서 할게요\" 하고 선을 긋는다", ap: 0, men: -3, rep: 1, msgKo: "지훈이 어깨를 으쓱했다. 엘리베이터 문이 길게 느껴졌다." }
    ]
  },

  // ───────── 결혼식 ─────────
  {
    id: "ch1a3_wed_invite", act: 3, minDay: 65, card: "wedding",
    titleKo: "모바일 청첩장",
    descKo: "고등학교 때 짝꿍 태호가 결혼한다. 3년 만의 연락이 청첩장 링크다. 단톡방엔 벌써 \"축의 얼마 해?\"가 오간다.",
    choices: [
      { labelKo: "₩100,000 내고 직접 간다 (AP 3)", ap: 3, reqCash: 100000, cash: -100000, rep: 4, setFlags: ["c1_wed_went"], msgKo: "정장을 꺼냈다. 바지가 좀 짧아졌다." },
      { labelKo: "₩50,000만 보내고 축하 문자", ap: 0, reqCash: 50000, cash: -50000, men: -3, setFlags: ["c1_wed_sent"], msgKo: "태호: \"와 줬으면 좋았을 텐데, 고맙다!\"" },
      { labelKo: "사정이 있어 못 간다고 한다", ap: 0, men: -8, setFlags: ["c1_wed_skip"], msgKo: "\"괜찮아 괜찮아\" 답장. 단톡방이 조금 조용해졌다." }
    ]
  },
  {
    id: "ch1a3_wed_day", act: 3, minDay: 71, card: "wedding", reqFlags: ["c1_wed_went"],
    titleKo: "식장 로비",
    descKo: "오랜만에 본 얼굴들. 누가 묻는다. \"너 요즘 뭐 해? 어디 다녀?\"",
    choices: [
      { labelKo: "있는 그대로 말한다", ap: 0, integ: 1, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_wed_lead"); return "한 친구가 명함을 줬다. \"우리 회사 사람 뽑아. 연락해.\""; } s.mental = Math.max(0, s.mental - 6); return "잠깐 정적. \"아… 힘내라.\" 뷔페 접시가 무거웠다."; } },
      { labelKo: "적당히 둘러댄다", ap: 0, integ: -1, men: 3, fx: (s) => { if (rand() < 0.3) { s.mental = Math.max(0, s.mental - 8); return "\"어? 거기 내 사촌 다니는데.\" 진땀이 났다. 뷔페는 거의 못 먹었다."; } return "다들 고개를 끄덕였다. 집에 오는 길에 그 거짓말이 자꾸 생각났다."; } },
      { labelKo: "축하만 하고 밥 먹고 일찍 나온다", ap: 0, stam: 5, men: -2, msgKo: "갈비탕이 맛있었다. 태호가 멀리서 엄지를 들어 줬다." }
    ]
  },

  // ───────── 층간소음·이웃 ─────────
  {
    id: "ch1a3_noise_night", act: 3, minDay: 63, place: "home", card: "housing",
    when: (s) => s.housingId !== "street_box",
    titleKo: "밤 11시의 쿵쿵",
    descKo: (s) => "또 시작이다. " + C1A3_nb(s) + "에서 쿵, 쿵. 일주일째 잠을 설쳤다.",
    choices: [
      { labelKo: "정중하게 쪽지를 붙인다 (AP 1)", ap: 1, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_noise_talked"); return "다음 날 답장 쪽지가 붙어 있었다. \"죄송해요. 아이들이…\""; } s.mental = Math.max(0, s.mental - 6); return "쪽지가 사라졌다. 소리는 그대로였다."; } },
      { labelKo: "직접 찾아가 문을 두드린다 (AP 1)", ap: 1, stam: -3, fx: (s) => { if (rand() < 0.6) { C1A3_set(s, "c1_noise_talked"); return "문을 연 건 지친 얼굴의 아빠였다. 뒤에서 꼬마 둘이 숨었다."; } s.mental = Math.max(0, s.mental - 10); C1A3_set(s, "c1_noise_feud"); return "\"우리 아니에요.\" 문이 닫혔다. 복도가 싸늘했다."; } },
      { labelKo: "귀마개 사고 참는다 (₩7,000)", ap: 0, reqCash: 7000, cash: -7000, stam: -5, men: -5, setFlags: ["c1_noise_endure"], msgKo: "소리는 줄었다. 대신 알람 소리도 못 들을 뻔했다." }
    ]
  },
  {
    id: "ch1a3_noise_talk", act: 3, minDay: 69, place: "home", card: "community", reqFlags: ["c1_noise_talked"],
    titleKo: "윗집 사정",
    descKo: (s) => C1A3_nb(s) + " 사람이 귤 한 봉지를 들고 왔다. \"맞벌이라 애들이 밤에만 놀아요. 매트를 깔고 싶은데 요즘 형편이…\"",
    choices: [
      { labelKo: "중고 매트를 같이 알아봐 준다 (AP 2)", ap: 2, rep: 4, men: 6, setFlags: ["c1_noise_friends"], msgKo: "주말에 둘이 매트를 날랐다. 그날 밤은 조용했다." },
      { labelKo: "관리 쪽에 정식으로 시간 규칙을 요청한다", ap: 1, judg: 2, fx: (s) => rand() < 0.5 ? "밤 10시 이후 조용히 하자는 안내문이 붙었다. 효과는 반쯤." : (s.mental = Math.max(0, s.mental - 5), "안내문이 붙은 뒤로 복도에서 인사를 안 받는다.") },
      { labelKo: "\"서로 조심하죠\" 하고 그냥 받는다", ap: 0, men: 2, stam: -4, msgKo: "귤은 맛있었다. 소리는 조금 줄었다가 다시 늘었다." }
    ]
  },

  // ───────── 건강검진 ─────────
  {
    id: "ch1a3_checkup_notice", act: 3, minDay: 64, place: "community", card: "health",
    titleKo: "건강검진 대상자 안내",
    descKo: "동사무소 게시판에 붙은 안내문. 올해 국가건강검진 대상이다. 엄마 일을 겪고 나니 글자가 달리 보인다.",
    choices: [
      { labelKo: "바로 예약한다 (AP 1)", ap: 1, setFlags: ["c1_checkup_booked"], msgKo: "전날 저녁 9시부터 금식. 그날 일당은 반만 받는다." },
      { labelKo: "올해 말로 미룬다", ap: 0, men: 2, setFlags: ["c1_checkup_skip"], msgKo: "아직 스물다섯이다. …아마 괜찮겠지." }
    ]
  },
  {
    id: "ch1a3_checkup_day", act: 3, minDay: 69, place: "hospital", card: "exam", reqFlags: ["c1_checkup_booked"],
    titleKo: "공복의 아침",
    descKo: "검진복으로 갈아입고 번호표를 뽑았다. 접수 직원이 묻는다. \"추가 검사도 하실래요? 위내시경은 수면이면 ₩150,000이에요.\"",
    choices: [
      { labelKo: "기본 검사만 받는다 (AP 3, 일당 -₩40,000)", ap: 3, cash: -40000, setFlags: ["c1_checkup_done"], fx: (s) => { if (rand() < 0.35) { C1A3_set(s, "c1_health_warn"); return "결과지에 '위염 의심, 재검 권고'. 커피를 너무 마셨나."; } s.mental = Math.min(100, s.mental + 5); return "결과 이상 없음. 괜히 뿌듯하다."; } },
      { labelKo: "수면 내시경까지 받는다 (₩150,000)", ap: 3, reqCash: 150000, cash: -150000, stam: -5, setFlags: ["c1_checkup_done"], fx: (s) => { if (rand() < 0.3) { s.stamina = Math.min(s.maxStamina || 100, s.stamina + 10); C1A3_set(s, "c1_health_early"); return "작은 용종을 그 자리에서 뗐다. \"일찍 와서 다행이에요.\""; } return "깨끗하단다. 돈이 아깝다가도 안심이 된다."; } }
    ]
  },
  {
    id: "ch1a3_health_warn", act: 3, minDay: 78, card: "health",
    when: (s) => C1A3_has(s, "c1_health_warn") || C1A3_has(s, "c1_checkup_missed") || C1A3_has(s, "c1_checkup_skip"),
    titleKo: "명치가 쓰리다",
    descKo: "점심 먹고 나면 명치가 쓰리다. 편의점 커피, 삼각김밥, 늦은 저녁. 몸이 영수증을 내밀고 있다.",
    choices: [
      { labelKo: "내과에 가서 약을 받는다 (AP 2, ₩25,000)", ap: 2, reqCash: 25000, cash: -25000, stam: 15, men: 3, msgKo: "\"스트레스성이에요. 끼니 거르지 마세요.\" 듣기 쉬운 말이다." },
      { labelKo: "한 달 도시락 싸기로 한다 (₩30,000 장보기)", ap: 1, reqCash: 30000, cash: -30000, fx: (s) => { if (rand() < 0.6) { s.stamina = Math.min(s.maxStamina || 100, s.stamina + 12); return "사흘째부터 속이 편해졌다. 반찬은 계속 같았지만."; } s.mental = Math.max(0, s.mental - 5); return "이틀 싸고 늦잠. 다시 편의점이다."; } },
      { labelKo: "참고 버틴다", ap: 0, stam: -12, men: -6, setFlags: ["c1_health_ignored"], msgKo: "약국 위장약으로 버텼다. 언젠가 다시 물어올 것 같다." }
    ]
  },

  // ───────── 반려동물 ─────────
  {
    id: "ch1a3_pet_park", act: 3, minDay: 66, place: "park", card: "pet",
    titleKo: "벤치 밑 고양이",
    descKo: "공원 벤치 밑에서 새끼 고양이가 운다. 귀 한쪽이 접힌 보리차 색. 사흘째 같은 자리다.",
    choices: [
      { labelKo: "데려가서 임시로 돌본다 (₩40,000 사료·모래)", ap: 1, reqCash: 40000, cash: -40000, men: 10, hyg: -5, setFlags: ["c1_pet_foster"], msgKo: "이름은 보리. 밤새 내 발치에서 잤다." },
      { labelKo: "동물보호센터에 연락한다 (AP 1)", ap: 1, judg: 1, fx: (s) => rand() < 0.5 ? (C1A3_set(s, "c1_pet_home"), "센터 봉사자가 데려갔다. 일주일 뒤 입양됐다는 사진이 왔다.") : (s.mental = Math.max(0, s.mental - 5), "\"자리가 꽉 찼어요. 며칠만 봐 주실 수 있나요?\"") },
      { labelKo: "매일 와서 밥만 챙긴다 (₩10,000)", ap: 0, reqCash: 10000, cash: -10000, men: 4, setFlags: ["c1_pet_feed"], msgKo: "보리는 내 발소리를 알아듣기 시작했다." }
    ]
  },
  {
    id: "ch1a3_pet_decide", act: 3, minDay: 72, place: "home", card: "pet", reqFlags: ["c1_pet_foster"],
    titleKo: "보리를 어쩌지",
    descKo: (s) => (s.housingId === "goshiwon" ? "총무 박씨가 복도에서 \"동물은 규정상 안 되는데…\" 하고 말끝을 흐린다. " : "") + "접종비만 ₩150,000. 보리는 내 신발 끈을 물고 논다.",
    choices: [
      { labelKo: "입양하기로 한다 (₩150,000)", ap: 1, reqCash: 150000, cash: -150000, men: 15, setFlags: ["c1_pet_adopted", "c1_pet_home"], fx: (s) => { if (s.housingId === "goshiwon") { s.trust = s.trust || {}; s.trust.npc_goshiwon_mgr = Math.max(0, (s.trust.npc_goshiwon_mgr || 0) - 10); return "보리는 이제 내 식구다. 박씨는 한숨을 쉬며 못 본 척해 줬다."; } return "보리는 이제 내 식구다. 지출 칸에 '사료'가 생겼다."; }, chron: "고양이 보리를 입양했다." },
      { labelKo: "입양처를 찾는 글을 올린다 (AP 2)", ap: 2, media: 2, fx: (s) => { if (rand() < 0.55) { C1A3_set(s, "c1_pet_home"); s.mental = Math.max(0, s.mental - 4); return "좋은 집이 나타났다. 보내는 날 괜히 눈이 따가웠다."; } return "연락은 몇 개 왔는데 다 미덥지 않았다. 보리는 아직 여기 있다."; } },
      { labelKo: "서윤에게 같이 키우자고 묻는다", ap: 1, req: (s) => C1A3_has(s, "c1_sy_dating"), fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_pet_home"); C1A3_set(s, "c1_sy_pet"); return "서윤: \"주말엔 내가 볼게요!\" 보리가 둘 사이를 오가며 산다."; } return "서윤 집도 반려동물 금지였다. \"미안해요, 대신 사료는 보낼게요.\""; } }
    ]
  },
  {
    id: "ch1a3_pet_gone", act: 3, minDay: 75, place: "park", card: "pet",
    when: (s) => (C1A3_has(s, "c1_pet_feed") || C1A3_has(s, "c1_pet_lost")) && !C1A3_has(s, "c1_pet_home"),
    titleKo: "보리가 안 보인다",
    descKo: (s) => C1A3_has(s, "c1_pet_foster") ? "보리가 열린 문틈으로 나가 사흘째 안 들어온다. 공원 청소하시는 분이 \"어제 어떤 학생이 고양이를 안고 가던데\" 한다." : "벤치 밑 밥그릇이 그대로다. 공원 청소하시는 분이 \"어제 어떤 학생이 안고 가던데\" 한다.",
    choices: [
      { labelKo: "공원 게시판에 쪽지를 남긴다 (AP 1)", ap: 1, fx: (s) => { if (rand() < 0.5) { C1A3_set(s, "c1_pet_home"); return "답장이 왔다. \"제가 데려왔어요. 잘 키울게요.\" 사진 속 보리는 통통했다."; } s.mental = Math.max(0, s.mental - 6); return "답은 없었다. 밥그릇만 한동안 그대로 뒀다."; } },
      { labelKo: "잘 갔을 거라 믿고 그릇을 치운다", ap: 0, men: -5, judg: 1, msgKo: "빈 그릇을 씻었다. 생각보다 마음이 오래 쓰였다." }
    ]
  },

  // ───────── 장소 사건 (돈·일) ─────────
  {
    id: "ch1a3_scrap_extra", act: 3, minDay: 68, place: "scrapyard", card: "work",
    titleKo: "김 사장의 주말 일",
    descKo: "김 사장이 장갑을 던져 준다. \"엄마 수술했다며. 주말 이틀, 철거 현장 정리 나갈래? 일당 세다.\"",
    choices: [
      { labelKo: "이틀 다 나간다 (AP 5, +₩260,000)", ap: 5, cash: 260000, stam: -25, hyg: -10, trust: { npc_scrap_boss: 5 }, fx: (s) => { if (rand() < 0.25) { s.stamina = Math.max(0, s.stamina - 10); return "₩260,000. 둘째 날 허리를 삐끗했다. 파스 냄새가 방에 뱄다."; } return "₩260,000. 김 사장이 \"엄마 드려라\"며 만 원을 더 얹었다."; } },
      { labelKo: "하루만 나간다 (AP 3, 최대 +₩130,000)", ap: 3, stam: -12, hyg: -5, fx: (s) => { if (rand() < 0.3) { s.cash += 90000; return "현장이 일찍 끝났다. 반장이 시간 계산해서 ₩90,000만 줬다. 남은 하루는 엄마 병원에 다녀왔다."; } s.cash += 130000; return "₩130,000. 남은 하루는 엄마 병원에 다녀왔다."; } },
      { labelKo: "몸이 버거워 사양한다", ap: 0, stam: 5, trust: { npc_scrap_boss: -3 }, msgKo: "김 사장: \"그래, 몸 아끼는 것도 일이다.\" 그래도 서운한 눈치." }
    ]
  },
  {
    id: "ch1a3_market_gift", act: 3, minDay: 72, place: "market", card: "date", reqFlags: ["c1_sy_dating"],
    titleKo: "서윤 생일 선물",
    descKo: "다음 주가 서윤 생일이다. 시장 액세서리 가게 은반지 ₩89,000, 옆 꽃집 작은 다발 ₩15,000. 손편지는 공짜다.",
    choices: [
      { labelKo: "은반지를 산다 (₩89,000)", ap: 1, reqCash: 89000, cash: -89000, fx: (s) => { if (rand() < 0.55) { s.mental = Math.min(100, s.mental + 12); return "서윤이 반지를 끼고 한참 손을 봤다. \"무리한 거 아니죠?\""; } s.mental = Math.max(0, s.mental - 3); return "서윤: \"예쁜데… 엄마 병원비는요?\" 고맙다는 말 뒤에 걱정이 따라왔다."; } },
      { labelKo: "꽃 한 다발과 손편지 (₩15,000, AP 2)", ap: 2, reqCash: 15000, cash: -15000, men: 8, setFlags: ["c1_sy_letter"], msgKo: "편지 세 장을 쓰고 두 장을 버렸다. 서윤은 남은 한 장을 지갑에 넣었다." },
      { labelKo: "생일엔 같이 엄마 병문안을 가자고 한다", ap: 2, fx: (s) => rand() < 0.5 ? (C1A3_set(s, "c1_sy_met_mom"), s.mental = Math.min(100, s.mental + 10), "엄마가 서윤 손을 잡고 안 놓았다. 서윤 생일인데 엄마가 더 신났다.") : (s.mental = Math.max(0, s.mental - 8), "서윤이 \"생일에 병원은 좀…\" 하고 웃었다. 맞는 말이다.") }
    ]
  },
  {
    id: "ch1a3_jobcenter_night", act: 3, minDay: 67, place: "jobcenter", card: "work",
    when: (s) => !C1A3_has(s, "c1_mom_bill_paid"),
    titleKo: "야간 물류 단기 알바",
    descKo: "고용센터 게시판. '물류센터 야간 분류, 2주, 일당 ₩110,000.' 낮일과 같이 하면 잠은 네 시간이다.",
    choices: [
      { labelKo: "2주 신청한다 (AP 6, +₩1,100,000)", ap: 6, cash: 1100000, stam: -35, men: -10, setFlags: ["c1_night_shift"], fx: (s) => { if (C1A3_has(s, "c1_sy_dating") && rand() < 0.5) { C1A3_set(s, "c1_sy_missed"); return "₩1,100,000. 2주 동안 서윤 얼굴을 두 번 봤다."; } return "₩1,100,000. 2주가 하루처럼 지나갔다. 어떻게 지나갔는지 기억이 없다."; } },
      { labelKo: "1주만 한다 (AP 3, +₩550,000)", ap: 3, cash: 550000, stam: -18, men: -4, fx: (s) => { if (rand() < 0.25) { s.stamina = Math.max(0, s.stamina - 10); return "₩550,000. 마지막 날 새벽 바람에 몸살이 왔다. 이틀을 앓았다."; } return "₩550,000. 마지막 날 반장님이 \"다음에 또 와\" 했다."; } },
      { labelKo: "몸이 먼저라며 내려놓는다", ap: 0, stam: 5, men: -3, msgKo: "게시판 앞에서 계산기만 두드리다 나왔다." }
    ]
  }
);

CH1.quests.push(
  {
    id: "ch1q_a3_mom_bill", act: 3, type: "main", npc: "엄마",
    titleKo: "엄마 병원비 300만 원",
    descKo: "엄마가 넘어져 수술을 받는다. 병원비 ₩3,000,000. 지원 제도, 형, 대출, 야간 알바… 어떻게든 86일까지 수납 창구에서 정리한다.",
    goal: { kind: "flag", key: "c1_mom_bill_paid", value: 1 },
    deadline: 86,
    rewardKo: "엄마가 무사히 퇴원한다. 정신 +15, 평판 +5",
    reward: { men: 15, rep: 5, setFlags: ["c1_mom_safe"] },
    failKo: "미수금이 남았다. 엄마는 괜찮다지만, 그 말이 더 무겁다. 정신 -15",
    fail: { men: -15 },
    doneFlag: "c1_q_mombill_done", failFlag: "c1_bill_unpaid"
  },
  {
    id: "ch1q_a3_seoyun", act: 3, type: "side", npc: "서윤",
    titleKo: "약속은 지킨다",
    descKo: "바쁘고 돈 없는 연애. 서윤과의 약속을 한 번이라도 제대로 지켜 본다.",
    startFlag: "c1_sy_dating",
    goal: { kind: "flag", key: "c1_sy_kept", value: 1 },
    deadline: 86,
    rewardKo: "서윤이 내 편이 된다. 정신 +10",
    reward: { men: 10, setFlags: ["c1_sy_steady"] },
    failKo: "서윤과의 거리가 조금씩 벌어진다. 정신 -8",
    fail: { men: -8 },
    doneFlag: "c1_q_sy_done", failFlag: "c1_sy_distant"
  },
  {
    id: "ch1q_a3_bro", act: 3, type: "side", npc: "형",
    titleKo: "형의 보증, 무사히",
    descKo: "형 대출에 보증을 섰다. 연체 없이 넘어가게 은행에서 상황을 정리한다.",
    startFlag: "c1_bro_guarantor",
    goal: { kind: "flag", key: "c1_bro_safe", value: 1 },
    deadline: 85,
    rewardKo: "형과의 신뢰가 단단해진다. 신용 +10, 정신 +5",
    reward: { cred: 10, men: 5, setFlags: ["c1_bro_ok"] },
    failKo: "형 대출이 연체됐다. 보증인 통지가 온다.",
    fail: { cred: -10 },
    doneFlag: "c1_q_bro_done", failFlag: "c1_bro_default"
  },
  {
    id: "ch1q_a3_jihoon", act: 3, type: "side", npc: "지훈",
    titleKo: "지훈보다 한 걸음 먼저",
    descKo: "오 팀장이 보는 앞에서 지훈과 같은 일을 두고 겨룬다. 내 몫을 인정받아라.",
    startFlag: "c1_jh_rival_on",
    goal: { kind: "flag", key: "c1_jh_won", value: 1 },
    deadline: 84,
    rewardKo: "팀장이 다음 일을 먼저 맡긴다. 평판 +8, 판단력 +2",
    reward: { rep: 8, judg: 2 },
    failKo: "이번엔 지훈 이름만 남았다. 평판 -3",
    fail: { rep: -3, men: -5 },
    doneFlag: "c1_q_jh_done", failFlag: "c1_jh_lost"
  },
  {
    id: "ch1q_a3_checkup", act: 3, type: "side", npc: "없음",
    titleKo: "스물다섯의 건강검진",
    descKo: "올해 국가건강검진 대상이다. 동사무소에서 안내를 보고 병원에서 검진을 받는다.",
    goal: { kind: "flag", key: "c1_checkup_done", value: 1 },
    deadline: 82,
    rewardKo: "몸 상태를 알았다. 체력 +10, 정신 +5",
    reward: { stam: 10, men: 5 },
    failKo: "검진을 놓쳤다. 몸이 먼저 신호를 보낼지도 모른다.",
    fail: { men: -3 },
    doneFlag: "c1_q_checkup_done", failFlag: "c1_checkup_missed"
  },
  {
    id: "ch1q_a3_bori", act: 3, type: "side", npc: "보리(고양이)",
    titleKo: "보리의 집",
    descKo: "공원에서 데려온 새끼 고양이 보리. 내가 키우든, 좋은 집을 찾든, 보리가 살 곳을 정한다.",
    startFlag: "c1_pet_foster",
    goal: { kind: "flag", key: "c1_pet_home", value: 1 },
    deadline: 88,
    rewardKo: "보리가 자리를 잡았다. 정신 +8, 평판 +3",
    reward: { men: 8, rep: 3 },
    failKo: "보리 문제를 미루다 결국 놓쳤다. 정신 -6",
    fail: { men: -6 },
    doneFlag: "c1_q_bori_done", failFlag: "c1_pet_lost"
  }
);
