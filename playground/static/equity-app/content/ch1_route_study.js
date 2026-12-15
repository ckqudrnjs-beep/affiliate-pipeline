// 인생 모드 1장 · 인생 길 study (주민센터 자활근로로 버티며 저녁엔 도서관에서 자격증 공부)
// 10일째 갈림길에서 c1r_study 를 고른 사람만 본다. 이 길의 위험은 돈이 아니라 시간과 버티는 힘.
// 새 인물: 문 관리사(자활센터 사례관리사, 서류와 원칙), 봉 여사(무료 급식소 배식 조장), 한결(열람실 옆자리, 같이 공부하다 접는 사람)
// 둘째 갈림(D37): a = 요양보호사 교육·실습 → 요양병원 시간제 / b = 전산회계·컴퓨터 자격 → 주민센터 기간제 행정 보조 / left
// 새 플래그는 모두 c1r_study_ 로 시작하고 이 파일 안에서 읽는다.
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
  void hyg; void tr;

  // 이 길에서 '공부한 날'로 쌓이는 것들. 시험 결과는 운보다 이 개수와 몸·마음 상태로 움직인다.
  var STUDY = ["c1r_study_desk", "c1r_study_mock_ok", "c1r_study_notes", "c1r_study_pair", "c1r_study_book", "c1r_study_a_done", "c1r_study_b_cert", "c1r_study_kept", "c1r_study_ready"];
  var studyN = function (s) { return STUDY.filter(function (f) { return has(s, f); }).length; };
  // 버티는 힘: 체력·정신이 바닥이면 아는 것도 못 쓴다
  var body = function (s) {
    var b = 0, st = s.stamina || 0, mn = s.mental || 0;
    b += st >= 50 ? 0.05 : st < 30 ? -0.1 : 0;
    b += mn >= 50 ? 0.05 : mn < 30 ? -0.1 : 0;
    return b;
  };
  var isA = function (s) { return has(s, "c1r_study_a"); };
  var onLane = function (s) { return has(s, "c1r_study") && has(s, "c1r_lane") && (has(s, "c1r_study_a") || has(s, "c1r_study_b")); };
  // 결말 확률에 더해지는 몫. 쌓은 것이 없으면 0 근처(기본 15~18%), 잘 쌓았으면 0.55 안팎(70~80%).
  var finalOdds = function (s) {
    return studyN(s) * 0.055 + body(s) + (s.judgment || 0) * 0.006
      + (has(s, "c1r_study_rested") ? 0.05 : 0) + (has(s, "c1r_study_drill") ? 0.04 : 0)
      + (has(s, "c1r_study_duo") ? 0.03 : 0) + (has(s, "c1r_study_b_trust") || has(s, "c1r_study_moon") ? 0.03 : 0)
      + (has(s, "c1r_study_file") ? 0.03 : 0) + (has(s, "c1r_study_suit") ? 0.03 : 0)
      - (has(s, "c1r_study_a_mark") ? 0.15 : 0) - (has(s, "c1r_study_back") ? 0.08 : 0)
      - (has(s, "c1r_study_a_claim") ? 0.04 : 0) - (has(s, "c1r_study_b_banned") ? 0.25 : 0)
      - (has(s, "c1r_study_padded") ? 0.04 : 0);
  };
  // 결과 글 끝에 붙이는 '왜': 이 판에서 실제로 가진 것만 이름으로
  var HELP = [["c1r_study_desk", "폐관까지 앉은 날들"], ["c1r_study_notes", "오답 노트"], ["c1r_study_a_done", "실습 80시간"], ["c1r_study_b_cert", "실기 합격증"],
    ["c1r_study_kept", "지켜 낸 공부 시간"], ["c1r_study_ready", "몰아 푼 기출"], ["c1r_study_drill", "카페 구석 연습"], ["c1r_study_mock_ok", "첫 모의고사 60점"],
    ["c1r_study_duo", "토요일 스터디"], ["c1r_study_rested", "여섯 시간 잠"], ["c1r_study_pair", "한결과 나눈 진도표"], ["c1r_study_book", "줄 친 기본서"],
    ["c1r_study_b_trust", "창구 메모"], ["c1r_study_file", "문 관리사가 정리한 서류철"], ["c1r_study_suit", "빌려 입은 정장"]];
  var HURT = [["c1r_study_b_banned", "응시 제한 기록"], ["c1r_study_a_mark", "미리 한 출석 서명"], ["c1r_study_back", "다친 허리"],
    ["c1r_study_a_claim", "민원 기록"], ["c1r_study_padded", "부풀린 교통비"]];
  var why = function (s) {
    var h = HELP.filter(function (x) { return has(s, x[0]); }).slice(0, 3).map(function (x) { return x[1]; });
    var b = HURT.filter(function (x) { return has(s, x[0]); }).map(function (x) { return x[1]; });
    if ((s.stamina || 0) < 30) b.push("바닥난 체력");
    if ((s.mental || 0) < 30) b.push("바닥난 마음");
    return " 도운 것: " + (h.length ? h.join(", ") : "없음") + ". 발목 잡은 것: " + (b.length ? b.slice(0, 3).join(", ") : "없음") + ".";
  };
  var seenVest = function (s) { return (s.seenEvents || []).indexOf("ch1r_study_vest") >= 0; };
  var result = function (s) { return has(s, "c1r_study_win") ? "win" : has(s, "c1r_study_fall") ? "fall" : has(s, "c1r_study_steady") ? "steady" : ""; };
  var payKind = function (s) { return has(s, "c1r_job") ? (isA(s) ? "시간제 급여" : "기간제 급여") : "자활 급여"; };
  var momLine = function (s) {
    if (has(s, "c1_mom_bill_paid")) return "엄마 병원비는 정리됐다. 그래도 저녁마다 병실에 얼굴은 비춰야 한다.";
    if (has(s, "c1_bill_delay")) return "엄마 병원비 수납 약속일이 다가온다. 엄마는 아직 6인실에 있다.";
    if (has(s, "c1_mom_visited") || has(s, "c1_mom_cared") || has(s, "c1_mom_bro_first") || has(s, "c1_mom_skipped")) return "엄마가 입원해 있다. 형은 주말에만 온다.";
    return "집에서 오는 전화가 잦아졌다. 받으면 한 시간이다.";
  };

  // ───────── 마지막 판: a(요양보호사)·b(공공 계약직) 갈래별로 따로 ─────────
  var seenFinal = function (s) { return (s.seenEvents || []).some(function (id) { return /^ch1r_study_.*final_(allin|keep)$/.test(id); }); };
  var workKo = function (s, ln) { return has(s, "c1r_job") ? (ln === "a" ? "시간제 근무" : "기간제 근무") : "자활 근무"; };
  var mkAllin = function (ln) {
    var A = ln === "a";
    return { id: "ch1r_study_" + ln + "_final_allin", act: 4, minDay: 100, card: "exam", must: true, reqFlags: ["c1r_lane", "c1r_study_" + ln],
      when: function (s) { return onLane(s) && has(s, "c1r_study_" + ln) && has(s, "c1r_allin"); },
      titleKo: A ? "자격시험과 면접" : "공무직 필기",
      descKo: function (s) { return (A ? "요양보호사 자격시험장은 버스로 한 시간, 사흘 뒤엔 요양병원 정규직 면접이다." : "공무직 통합 채용 필기. 마흔 명 뽑는 데 육백 명이 왔다. 붙으면 면접이다.") + " 시험에만 매달리려면 " + workKo(s, ln) + "를 2주 쉬어야 하고, 그동안 생활비 ₩250,000은 가진 돈에서 나간다. 수험표 뒷면에 문 관리사 글씨: '아는 순서대로.'"; },
      choices: [
        { labelKo: "2주 쉬고 시험에만 매달린다 (최대 -₩720,000)", lean: { s: -1 }, chron: A ? "설 다음 주, 2주를 비우고 요양보호사 시험에 매달렸다" : "설 다음 주, 2주를 비우고 공무직 필기에 매달렸다",
          fx: function (s) { var short = (s.cash || 0) < 250000, live = debtOrPay(s, 250000); stam(s, -10); if (short) live += "(봉투가 모자라 빚으로 버텼다)";
            if (rand() < p(0.18, finalOdds(s))) { setF(s, "c1r_study_win"); cash(s, 1500000); men(s, 15);
              return (A ? "시험 다음 날부터 휴대폰을 엎어 놨다. 면접에서 \"새벽 호출벨 오면 뭐부터 해요?\"라는 질문에 순서대로 답했다. 금요일 오후 두 시, 문자 두 통이 연달아 왔다. 자격 합격, 요양병원 정규직 채용." : "필기 합격 문자가 오고 열흘 뒤 면접. " + (has(s, "c1r_study_b_trust") ? "창구에서 고함을 끝까지 들은 날 얘기를 했다." : "공원 조끼 17번 얘기를 했다.") + " 최종 합격 문자는 아침 여덟 시 반에 왔다. 조끼를 처음 입은 시각이었다.") + " 첫 급여와 입사 지원금이 같이 들어왔다. 2주 생활비 " + live + ", 합격 +₩1,500,000, 체력 -10, 정신 +15." + why(s); }
            setF(s, "c1r_study_fall"); men(s, -15); var sv = ""; if (has(s, "c1r_study_saving")) { cash(s, 70000); sv = " 적립 통장을 깨서 ₩70,000을 보탰다. 센터가 얹어 줄 돈은 사라졌다."; }
            return (A ? "자격시험 58점. 합격선 60. 면접은 볼 자격도 없었다." : "필기 커트라인에서 1.5점 모자랐다.") + " 쉬는 사이 내 근무 칸은 다른 사람으로 채워져 다음 배정까지 2주가 더 빈다." + sv + " 다음 접수까지 석 달. 2주 생활비 " + live + ", 빈 2주 " + debtOrPay(s, 350000) + ", 체력 -10, 정신 -15." + why(s); } },
        { labelKo: "반만 쉬고 본다 (최대 -₩300,000)", lean: { s: 1 }, chron: "근무와 시험을 같이 붙들고 설을 넘겼다",
          fx: function (s) { var live = debtOrPay(s, 120000); stam(s, -5);
            if (rand() < p(0.13, finalOdds(s))) { setF(s, "c1r_study_win"); cash(s, 900000); men(s, 10);
              return (A ? "자격 합격, 요양병원 정규직 전환은 3월부터. 이번 달은 " + workKo(s, ln) + " 급여에 자격 수당이 붙었다." : "필기와 면접을 다 넘었다. 3월부터 공무직. 이번 달은 " + workKo(s, ln) + " 급여에 첫 출근 준비금이 붙었다.") + " 버스 창에 이마를 대고 한 정거장을 지나쳤다. 그래도 내렸다. 1주 생활비 " + live + ", 합격 +₩900,000, 체력 -5, 정신 +10." + why(s); }
            setF(s, "c1r_study_fall"); men(s, -10);
            return (A ? "실기는 넘었는데 필기에서 3점이 모자랐다." : "필기 커트라인에서 4점이 모자랐다.") + " 불합격. 쉬는 걸 반으로 줄여서 근무 칸은 지켰다. 다음 접수까지 석 달. 1주 생활비 " + live + ", 줄인 근무 " + debtOrPay(s, 180000) + ", 체력 -5, 정신 -10." + why(s); } },
        { labelKo: "특강 등록 (₩300,000, 최대 -₩700,000)", reqCash: 300000, cash: -300000, lean: { s: -2 }, chron: A ? "요양보호사 실기 특강까지 끊어 시험을 준비했다" : "공무직 필기 특강까지 끊어 시험을 준비했다",
          fx: function (s) { var live = debtOrPay(s, 250000); stam(s, -15);
            if (rand() < p(0.18, finalOdds(s) + 0.08)) { setF(s, "c1r_study_win"); cash(s, 1800000); men(s, 15);
              return (A ? "실기 특강에서 반복한 이동 보조 순서가 시험에 그대로 나왔다. 자격 합격, 요양병원 정규직 채용." : "필기 특강에서 짚어 준 유형이 두 문제 나왔다. 필기와 면접 통과, 3월부터 공무직.") + " 나머지는 내가 앉아 있던 날들이 풀었다. 첫 급여와 지원금이 들어왔다. 특강 -₩300,000, 2주 생활비 " + live + ", 합격 +₩1,800,000, 체력 -15, 정신 +15." + why(s); }
            setF(s, "c1r_study_fall"); men(s, -15);
            return "특강 진도를 따라가느라 내 오답 노트는 못 봤다. 불합격. 특강비 ₩300,000, 2주 생활비 " + live + ", 특강용 모의고사·교재 " + debtOrPay(s, 150000) + ". 다음 접수까지 석 달. 체력 -15, 정신 -15." + why(s); } },
        { labelKo: "면접 '유출본'이라는 파일에 손댄다 (₩150,000)", reqCash: 150000, cash: -150000, lean: { h: -2 }, integ: -2, chron: "유출본이라는 파일에 손댔다가 시험을 잃었다",
          fx: function (s) { setF(s, "c1r_study_fall"); setF(s, "c1r_study_leak"); if (rand() < 0.5) { men(s, -12); return "작년 공개 질문을 짜깁기한 가짜였다. 외운 답을 말하자 면접관이 같은 문장을 또 듣는 얼굴을 했다. 불합격. ₩150,000은 그대로 날아갔다. 정신 -12. 도운 것: 없음. 발목 잡은 것: 유출본."; } men(s, -15); rep(-5); return "파일을 돌린 사람이 잡혔고 받은 사람 명단이 시험 기관에 넘어갔다. 응시 무효, 다음 회차 응시 자격 정지. 문 관리사가 전화를 받지 않았다. 정신 -15, 평판 -5. 도운 것: 없음. 발목 잡은 것: 유출본."; } }
      ] };
  };
  var mkKeep = function (ln) {
    var A = ln === "a";
    return { id: "ch1r_study_" + ln + "_final_keep", act: 4, minDay: 100, card: "work", must: true, reqFlags: ["c1r_lane", "c1r_study_" + ln],
      when: function (s) { return onLane(s) && has(s, "c1r_study_" + ln) && has(s, "c1r_keep"); },
      titleKo: A ? "요양병원 갱신 면담" : "기간제 갱신 면담",
      descKo: function (s) { return (has(s, "c1r_job") ? (A ? "요양병원 사무장과 갱신 면담. 시간제 그대로 6개월." : "주민센터 기간제 행정 보조 6개월 연장 제안.") : "자활센터 새 담당자와 다음 분기 면담. 자활 근무 그대로 석 달.") + (A ? " 요양보호사 시험은 다음 회차로 미뤘다." : " 공무직 필기는 다음 공고로 미뤘다.") + " 큰 건 없다. 대신 매달 같은 날 같은 돈이 들어온다."; },
      choices: [
        { labelKo: "그대로 갱신하고 다음 회차를 본다 (정신 -3)", men: -3, lean: { s: 2 }, chron: "자리를 지키고 다음 시험을 기다리기로 했다",
          fx: function (s) { setF(s, "c1r_study_steady"); judg(s, 1); var t = "서명하고 나오는 길에 다음 회차 접수일을 휴대폰 달력에 넣었다. 판단 +1."; var n = (has(s, "c1r_study_saving") ? 1 : 0) + (has(s, "c1r_study_saving2") ? 1 : 0); if (n > 0) { cash(s, 140000 * n); t += " 적립 통장 만기 안내도 왔다. 넣은 돈에 센터 몫이 같은 만큼 붙었다. +" + fmtKRW(140000 * n) + "."; } return t + why(s); } },
        { labelKo: "근무를 늘려 생활비부터 모은다 (체력 -15)", stam: -15, men: -5, cash: 180000, lean: { s: 1, t: -1 }, chron: "근무를 늘려 겨울 끝을 버텼다",
          fx: function (s) { setF(s, "c1r_study_steady"); if (has(s, "c1r_study_back") || has(s, "c1r_study_a_claim") || (s.stamina || 0) < 30) { stam(s, -5); return "추가 근무로 ₩180,000을 더 받았다. " + (A ? "허리가 먼저 알았다." : "창구 의자에 앉아 있는 시간이 길어지니 눈이 먼저 알았다.") + " 다음 시험 날짜는 달력에서 지웠다. 체력 -20(합계), 정신 -5." + why(s); } return "추가 근무로 ₩180,000을 더 받았다. 밤 공부는 일주일에 두 번으로 줄었다. 통장은 처음으로 석 달을 버틸 수 있다." + why(s); } },
        { labelKo: "주말 배식 조장을 맡는다 (AP 2, 봉 여사 신뢰)", ap: 2, req: function (s) { return has(s, "c1r_study_bong") && !has(s, "c1r_study_bong_cold"); }, lean: { t: 2 }, chron: "주말엔 급식소 국자를 잡았다",
          fx: function (s) { setF(s, "c1r_study_steady"); if (rand() < p(0.5, (has(s, "c1r_study_crew") ? 0.15 : 0) + leanOf("t", s) * 0.03)) { cash(s, 120000); rep(4); return "봉 여사가 앞치마를 넘겼다. \"한 그릇씩. 근데 그건 자기가 정해.\" 주말 수당 ₩120,000. 줄 선 사람 중에 변 반장 할아버지가 있었다. 평판 +4." + why(s); } stam(s, -8); return "주말이 없어졌다. 수당은 다음 분기부터란다. 그래도 국자 쥔 손은 안 떨렸다. 체력 -8." + why(s); } }
      ] };
  };

  CH1.events.push(
    // ───────── 1막: 조끼와 열람실 ─────────
    { id: "ch1r_study_vest", act: 1, minDay: 11, card: "work", must: true, reqFlags: ["c1r_study"],
      when: function (s) { return has(s, "c1r_study"); },
      titleKo: "등판 번호 17",
      descKo: "자활 근무 첫날, 아침 여덟 시 반. 형광 조끼 등판에 매직으로 17이 적혀 있다. 집게 하나, 마대 두 장. 공원 청소 조 다섯 명 중 내가 서른 살은 어리다. 변 반장 할아버지가 \"젊은 사람은 언덕 쪽\" 한다. 일당은 사만 얼마, 대신 다섯 시면 끝난다.",
      choices: [
        { labelKo: "언덕 쪽을 맡는다 (AP 3, 체력 -12)", ap: 3, stam: -12, lean: { t: 1, s: 1 },
          fx: function (s) { if ((s.stamina || 0) >= 35 && rand() < 0.7) { setF(s, "c1r_study_crew"); men(s, 4); return "낙엽 마대를 열한 개 날랐다. 반장 할아버지가 보온병 뚜껑에 보리차를 따라 줬다. \"내일도 언덕.\" 정신 +4"; } men(s, -3); return "언덕은 끝났다. 저녁 열람실에선 책을 펴자마자 고개가 떨어졌다. 정신 -3"; } },
        { labelKo: "평지만 돌고 일찍 도서관에 간다 (AP 2)", ap: 2, lean: { t: -1, h: -1 },
          fx: function (s) { if (rand() < p(0.45, (s.judgment || 0) * 0.02)) { addKn(s, "economy", 1); return "네 시에 집게를 반납했다. 열람실 자리를 한 시간 먼저 잡고 기본서 첫 단원을 끝냈다. 경제 지식 +1"; } setF(s, "c1r_study_early"); rep(-2); return "반장 할아버지가 출근부 내 칸에 연필로 '조퇴'라고 적었다. 그걸 고칠 수 있는 사람은 사례관리사뿐이란다. 평판 -2"; } },
        { labelKo: "조끼를 뒤집어 입고 모자를 눌러쓴다 (정신 -3)", men: -3, lean: { t: -1 },
          fx: function (s) { if ((s.hygiene || 0) < 40 || rand() < 0.4) { men(s, -3); return "편의점 앞을 지나는데 동네 사람이 조끼 안쪽 글씨를 읽었다. '자활'. 아무 말도 안 했다. 그게 더 컸다. 정신 -6(합계)"; } return "아무도 나를 보지 않았다. 다들 자기 마대만 봤다."; } }
      ] },

    { id: "ch1r_study_casework", act: 1, minDay: 12, place: "community", card: "community",
      when: function (s) { return has(s, "c1r_study") && seenVest(s); },
      titleKo: "사례관리사의 서류철",
      descKo: "자활센터 상담실. 문 관리사가 서류철을 펼친다. 참여 동의서, 통장 사본, 근로 능력 확인서, 맨 아래 '자립 계획' 칸. \"공부하신다고요? 그럼 그것도 적으세요. 적은 건 제가 매달 확인합니다.\" 볼펜 끝으로 빈칸을 두 번 두드린다.",
      choices: [
        { labelKo: "자립 계획을 날짜까지 적는다 (AP 3)", ap: 3, lean: { h: 1, s: 1 },
          fx: function (s) { if (rand() < p(0.4, (has(s, "c1_id_done") ? 0.2 : -0.1) + (s.judgment || 0) * 0.02 - (has(s, "c1r_study_early") ? 0.15 : 0))) { setF(s, "c1r_study_moon"); judg(s, 1); men(s, 3); return "문 관리사가 내 계획 옆에 연필로 '시험일?'이라고 적었다. 다음 주에 무료 모의고사 일정표를 뽑아 두겠단다. 판단 +1, 정신 +3"; } men(s, -4); return has(s, "c1r_study_early") ? "\"출근부에 조퇴가 있네요. 계획보다 출근이 먼저예요.\" 서류철이 덮였다. 정신 -4" : "신분증 사본이 없어서 서류가 반려됐다. 금요일까지 다시 오란다. 정신 -4"; } },
        { labelKo: "빈칸만 채우고 서명한다 (AP 1)", ap: 1, lean: { h: -1 },
          fx: function (s) { if (rand() < 0.5) return "서류는 통과됐다. 문 관리사가 내 얼굴을 한 번 더 보고 다음 사람을 불렀다."; men(s, -2); return "\"'열심히 하기'는 계획이 아니에요.\" 다시 썼다. 두 줄이 늘었다. 정신 -2"; } },
        { labelKo: "오전반으로 옮겨 달라고 한다 (AP 2, 정신 -3)", ap: 2, men: -3, lean: { t: 1 },
          fx: function (s) { if (rand() < p(0.3, (s.reputation || 0) * 0.01 + (has(s, "c1r_study_crew") ? 0.2 : 0))) { setF(s, "c1r_study_moon"); men(s, 4); return has(s, "c1r_study_crew") ? "반장 할아버지가 언덕 얘기를 했단다. 문 관리사가 화면을 한참 보더니 나를 오전반에 넣었다. \"지각 한 번이면 원래대로예요.\" 정신 +1(합계)" : "규정엔 없다며 화면을 몇 번 넘기더니 나를 오전반에 넣었다. \"지각 한 번이면 원래대로예요.\" 정신 +1(합계)"; } men(s, -2); return "\"다들 사정은 있어요. 저도 사정 듣고 바꿔 주기 시작하면 끝이 없어요.\" 정신 -5(합계)"; } }
      ] },

    { id: "ch1r_study_heater", act: 1, minDay: 13, place: "library", card: "library",
      when: function (s) { return has(s, "c1r_study") && seenVest(s); },
      titleKo: "히터 옆 네 자리",
      descKo: "저녁 일곱 시, 도서관 2층 일반 열람실. 히터 옆 네 자리는 늘 차 있고 창가 자리는 입김이 보인다. 마대를 들던 손가락이 펜을 잘 못 쥔다. 옆자리 남자가 \"여덟 시에 일어나요, 그 자리 쓰세요\" 한다. 한결이라고 했다.",
      choices: [
        { labelKo: "창가 자리에서 폐관까지 버틴다 (AP 4, 체력 -8)", ap: 4, stam: -8, lean: { s: 1, t: -1 },
          fx: function (s) { if ((s.stamina || 0) >= 30 && rand() < p(0.45, (s.mental || 0) * 0.004)) { setF(s, "c1r_study_desk"); addKn(s, "economy", 1); return "기본서 두 단원. 폐관 음악이 나올 때 펜을 놓았다. 내일도 이 자리에 앉을 수 있을 것 같았다. 경제 지식 +1"; } men(s, -3); return "세 번 졸다 깼다. 같은 쪽을 네 번 읽었다. 장갑 낀 손으로 넘긴 책장이 구겨졌다. 정신 -3"; } },
        { labelKo: "한결과 자리를 번갈아 쓰기로 한다 (AP 3)", ap: 3, lean: { t: 2 },
          fx: function (s) { if (rand() < p(0.5, (s.hygiene || 0) * 0.003)) { setF(s, "c1r_study_pair"); return "한결은 편의점 야간을 하며 같은 시험에 두 번 떨어졌다고 했다. 히터 옆 한 시간, 창가 한 시간. 둘의 진도표를 책상 칸막이에 나란히 붙였다."; } men(s, -2); return "한결 친구가 오는 바람에 자리가 하나 줄었다. 오늘은 반쯤만 앉아 있었다. 정신 -2"; } },
        { labelKo: "오늘은 쉬고 내일부터 한다 (체력 +8)", stam: 8, lean: { s: 1 },
          fx: function (s) { if ((s.mental || 0) < 50 || rand() < 0.4) { men(s, -4); return "누워서 계산해 봤다. 시험까지 남은 날에서 하루가 빠졌다. 잠이 안 왔다. 정신 -4"; } return "푹 잤다. 내일은 정말 할 것 같았다."; } }
      ] },

    { id: "ch1r_study_ladle", act: 1, minDay: 16, place: "community", card: "food",
      when: function (s) { return has(s, "c1r_study") && seenVest(s); },
      titleKo: "국자를 쥔 쪽",
      descKo: "자활 근무로 무료 급식소 배식 조에 섰다. 조장 봉 여사가 \"국은 한 그릇씩, 두 번은 안 돼\" 했다. 그런데 할아버지 한 분이 줄 끝으로 다시 와서 빈 그릇을 내민다. 손이 떨린다. 뒤로 스무 명이 남았고 국통은 삼분의 일쯤 남았다.",
      choices: [
        { labelKo: "규칙대로 한 그릇이라고 말한다 (정신 -4)", men: -4, lean: { h: 1, t: -1 },
          fx: function (s) { if (rand() < 0.5) { setF(s, "c1r_study_bong"); return "할아버지가 그릇을 내렸다. 마지막 사람까지 국이 돌고 세 그릇이 남았다. 봉 여사가 \"그거 아까 그분 드려\" 했다. 원칙과 사람이 같은 사람한테서 나왔다."; } rep(-1); return "할아버지가 내 조끼 번호를 소리 내 읽고 갔다. 다음 날 급식소 건의함에 '17번 불친절'이 들어왔다. 평판 -1"; } },
        { labelKo: "내 점심 국을 덜어 준다 (체력 -8)", stam: -8, lean: { t: 2, h: 1 },
          fx: function (s) { if (rand() < p(0.45, leanOf("t", s) * 0.05)) { setF(s, "c1r_study_bong"); men(s, 4); return "봉 여사가 봤다. 배식 끝나고 내 그릇에 누룽지를 한 국자 더 얹었다. 정신 +4"; } rep(-1); men(s, -2); return "그걸 본 두 분이 그릇을 들고 다시 섰다. 줄이 엉켰고 봉 여사 얼굴이 굳었다. 평판 -1, 정신 -2"; } },
        { labelKo: "봉 여사에게 판단을 넘긴다 (AP 1)", ap: 1, lean: { s: 1 },
          fx: function (s) { if ((s.reputation || 0) >= 10 && rand() < 0.6) { men(s, 2); return "봉 여사가 \"반 그릇\" 했다. 할아버지가 고개를 숙였다. 나는 국자만 들고 있었다. 정신 +2"; } men(s, -3); return "\"그걸 왜 나한테 물어. 국자 잡았으면 자기가 정하는 거야.\" 정신 -3"; } },
        { labelKo: "남은 반찬을 몰래 싸 둔다 (요령이 붙었을 때)", req: function (s) { return leanOf("h", s) <= -2; }, lean: { h: -1 },
          fx: function (s) { if (rand() < 0.45) { setF(s, "c1r_study_bong_cold"); rep(-3); men(s, -5); return "봉 여사가 반찬통을 열어 봤다. \"이건 내일 아침 거야.\" 그날부터 나는 설거지 조로 갔다. 평판 -3, 정신 -5"; } stam(s, 10); return "도서관 계단참에서 저녁으로 먹었다. 손에 김치 냄새가 오래 남았다. 체력 +10"; } }
      ] },

    { id: "ch1r_study_payday", act: 1, minDay: 20, place: "bank", card: "bank",
      when: function (s) { return has(s, "c1r_study") && seenVest(s); },
      titleKo: "열흘치 자활 급여",
      descKo: "자활 급여가 들어왔다. 열흘 나간 값 ₩360,000. 창구 직원이 자활 참여자 적립 통장을 권한다. 넣은 만큼 센터가 3월에 같은 돈을 얹어 주는데, 중간에 깨면 얹어 준 돈은 없다. 책값과 모의고사 접수비가 머릿속에서 줄을 선다.",
      choices: [
        { labelKo: "적립 통장에 ₩70,000을 넣는다 (AP 2)", ap: 2, cash: 290000, setFlags: ["c1r_study_saving"], lean: { s: 2 },
          fx: function (s) { if ((s.debt || 0) > 0 && rand() < 0.4) { men(s, -3); return "통장에 ₩70,000을 묶었다. 남은 돈으로 빚 이자를 내고 나니 이번 달 책값이 안 나왔다. +₩290,000, 정신 -3"; } return "통장에 ₩70,000을 묶었다. 3월까지는 없는 돈이다. +₩290,000"; } },
        { labelKo: "기본서와 모의고사부터 산다 (AP 2, ₩38,000)", ap: 2, cash: 322000, setFlags: ["c1r_study_book"], lean: { s: -1 },
          fx: function (s) { if (rand() < 0.3) { men(s, -3); return "급여 ₩360,000에서 책값 ₩38,000. 계산대에서 들으니 개정판이 다음 달에 나온단다. 산 책이 벌써 헌 책이다. 정신 -3"; } return "급여 ₩360,000에서 책값 ₩38,000. 새 책 냄새를 맡았다. 모의고사 접수증을 책 사이에 끼웠다."; } },
        { labelKo: "빚부터 갚는다 (AP 2)", ap: 2, lean: { h: 2 },
          fx: function (s) { cash(s, 360000); var d = Math.min(s.debt || 0, 200000); if (d > 0) { s.debt -= d; cash(s, -d); cred(s, 8); return "급여 +₩360,000. 그중 " + fmtKRW(d) + "을 바로 빚에 넣었다. 남은 돈은 얇다. 신용 +8"; } men(s, -2); return "급여 +₩360,000. 갚을 데가 없어서 봉투에 넣었다. 사흘 만에 반이 생활비로 빠졌다. 정신 -2"; } }
      ] },

    { id: "ch1r_study_mock", act: 1, minDay: 24, place: "library", card: "exam",
      when: function (s) { return has(s, "c1r_study") && seenVest(s); },
      titleKo: "첫 모의고사",
      descKo: function (s) { return "도서관 세미나실에서 무료 모의고사를 본다. 공공기관 공통 필기 유형, 마흔 문항에 두 시간. 앞줄 고등학생들이 답안 카드를 익숙하게 넘긴다. " + (has(s, "c1r_study_desk") ? "지난 열흘, 폐관까지 앉아 있던 날이 더 많았다." : "책을 편 날보다 안 편 날이 많았다."); },
      choices: [
        { labelKo: "시간 재고 끝까지 푼다 (AP 4, 체력 -6)", ap: 4, stam: -6, lean: { s: -1 },
          fx: function (s) { var sc = 36 + (has(s, "c1r_study_desk") ? 14 : 0) + (has(s, "c1r_study_pair") ? 8 : 0) + (has(s, "c1r_study_book") ? 5 : 0) + Math.min(10, kn(s, "economy") * 2) + ((s.stamina || 0) >= 40 ? 4 : -6) + Math.floor(rand() * 10); if (sc >= 60) { setF(s, "c1r_study_mock_ok"); men(s, 6); return sc + "점. 합격선 60. 채점표를 두 번 봤다. 맞힌 문제는 다 내가 줄 그은 데서 나왔다. 정신 +6"; } men(s, -6); return sc + "점. 틀린 문제 절반은 아는 문제였다. 마지막 장은 시간이 없어 찍었다. 정신 -6"; } },
        { labelKo: "아는 것만 풀고 오답 노트를 만든다 (AP 3)", ap: 3, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.5, has(s, "c1r_study_desk") ? 0.2 : 0)) { setF(s, "c1r_study_notes"); men(s, -2); return "점수는 52. 대신 틀린 스물한 문제를 노트에 옮겨 적었다. 손목이 아팠다. 정신 -2"; } men(s, -4); return "오답을 옮기다가 왜 틀렸는지를 모르는 문제가 너무 많았다. 노트는 세 쪽에서 멈췄다. 정신 -4"; } },
        { labelKo: "접수만 하고 시험장엔 안 간다 (정신 -4)", men: -4, lean: { s: 1, h: -1 },
          fx: function (s) { if (has(s, "c1r_study_desk") && rand() < 0.5) { judg(s, 1); return "그 시간에 열람실에서 기본서를 더 봤다. 점수는 모르지만 진도는 나갔다. 판단 +1"; } return "세미나실 문 앞까지 갔다가 돌아섰다. 점수를 모르니 무서울 것도 없었다. 그게 제일 무서웠다."; } }
      ] },

    // ───────── 2막: 둘째 갈림길 ─────────
    { id: "ch1r_study_fork2", act: 2, minDay: 37, card: "study", must: true, reqFlags: ["c1r_study"],
      when: function (s) { return has(s, "c1r_study") && !has(s, "c1_path_office") && !has(s, "c1_path_stall") && !has(s, "c1r_lane"); },
      titleKo: "안내문 두 장",
      descKo: function (s) { return "문 관리사가 안내문 두 장을 나란히 놓는다. 요양보호사 교육은 국비 지원에 실습이 고되지만 수료하면 일자리가 거의 확실하다. 전산회계·컴퓨터 자격 묶음은 1월 공공기관 계약직 공고를 노린다. 경쟁은 열 대 일이 넘는다. " + (has(s, "c1r_study_mock_ok") ? "내 모의고사 점수표가 서류철에 끼워져 있다." : "\"어느 쪽이든 3월까지는 자활 근무는 계속이에요.\""); },
      choices: [
        { labelKo: "요양보호사 과정에 원서를 낸다 (AP 2)", hintKo: "돈이 먼저 든다. 자리는 많다", stampKo: "요양보호사 과정을 골랐다", ap: 2, setFlags: ["c1r_lane", "c1r_study_a"], lean: { t: 1, s: 1 }, chron: "요양보호사 교육 과정에 들어갔다",
          fx: function (s) { if (has(s, "c1r_study_moon")) return "문 관리사가 교육 시간표에 맞춰 내 자활 근무를 오전으로 몰아 줬다. \"실습 가면 손이 먼저예요. 책은 그다음.\""; setF(s, "c1r_study_a_short"); men(s, -4); return "교육 시간과 근무가 겹쳐 자활을 주 3일로 줄였다. 급여도 그만큼 준다. 정신 -4"; } },
        { labelKo: "자격증 묶음으로 공공 계약직을 노린다 (정신 -3)", hintKo: "돈은 덜 든다. 자리가 적다", stampKo: "공공 계약직을 노린다", men: -3, setFlags: ["c1r_lane", "c1r_study_b"], lean: { t: -1, s: -1 }, chron: "공공기관 계약직을 노리고 자격증 공부를 시작했다",
          fx: function (s) { if (has(s, "c1r_study_notes") || has(s, "c1r_study_mock_ok") || (s.judgment || 0) >= 10) { judg(s, 1); return "열 대 일. 그래도 오답 노트 첫 장에 이미 전산회계 문제가 있었다. 처음부터는 아니다. 판단 +1"; } return "열 대 일. 숫자를 한참 보다가 안내문을 접어 기본서 사이에 끼웠다."; } },
        { labelKo: "공부는 접고 다른 일자리를 본다 (정신 -5)", hintKo: "공부 이야기는 여기서 끝난다", stampKo: "공부를 접었다", men: -5, setFlags: ["c1r_study_left"], lean: { s: -1 }, chron: "자격증 공부를 접었다",
          fx: function (s) { var t = has(s, "c1_oh_offer") ? "오 팀장 문자에 답장을 보냈다. " : has(s, "c1_stall_offer") ? "동수에게 리어카 얘기 좀 더 해 보자고 보냈다. " : "고용센터 게시판 사진을 다시 열었다. "; if (has(s, "c1r_study_book")) { cash(s, 9000); return t + "기본서는 중고로 넘겼다. 문 관리사는 서류철에 '중단 희망'이라고 적고 아무것도 묻지 않았다. +₩9,000"; } return t + "문 관리사는 서류철에 '중단 희망'이라고 적고 아무것도 묻지 않았다. 묻지 않아서 더 오래 생각났다."; } }
      ] },

    // a: 요양보호사
    { id: "ch1r_study_a_class", act: 2, minDay: 41, place: "community", card: "study",
      when: function (s) { return has(s, "c1r_study") && isA(s); },
      titleKo: "자부담 칸",
      descKo: function (s) { return "주민센터 복지 창구에서 국비 훈련 카드를 받았다. 요양보호사 교육 240시간, 수강료 대부분은 카드가 내고 자부담이 ₩96,000. 교육원 안내문 맨 아래 빨간 글씨: '결석 3회 시 수료 불가'. " + (has(s, "c1r_study_a_short") ? "자활을 주 3일로 줄여서 이번 달 급여가 얇다." : "오전 근무, 오후 수업, 밤 복습. 하루가 꽉 찼다."); },
      choices: [
        { labelKo: "자부담을 한 번에 낸다 (₩96,000)", reqCash: 96000, cash: -96000, setFlags: ["c1r_study_a_paid"], lean: { s: 1, h: 1 },
          fx: function (s) { if (has(s, "c1r_study_a_short") && rand() < 0.5) { men(s, -4); return "영수증을 받았다. 이번 달 남은 날을 세어 보니 밥값이 모자란다. 정신 -4"; } men(s, 3); return "영수증을 수강 카드 뒤에 붙였다. 이제 결석만 안 하면 된다. 정신 +3"; } },
        { labelKo: "문 관리사에게 감면을 묻는다 (AP 3)", ap: 3, setFlags: ["c1r_study_a_paid"], lean: { t: 1, h: 1 },
          fx: function (s) { if (rand() < p(0.25, (has(s, "c1r_study_moon") ? 0.35 : 0) + (has(s, "c1_id_done") ? 0.1 : 0))) { men(s, 4); return "자활 참여자는 자부담 면제 대상이란다. 서류 네 장, 도장 두 개. 문 관리사가 \"이건 원래 되는 거예요\" 했다. 정신 +4"; } men(s, -3); return "감면 신청 기준일이 지난주였다. 결국 카드 할부로 냈다. " + debtOrPay(s, 96000) + ", 정신 -3"; } },
        { labelKo: "근무를 안 줄이고 할부로 낸다 (빚 +₩96,000)", debt: 96000, setFlags: ["c1r_study_a_paid"], lean: { s: -1 },
          fx: function (s) { if ((s.debt || 0) > 300000) men(s, -3); if ((s.stamina || 0) < 50 || rand() < 0.4) { stam(s, -8); return "이론 수업 첫 주, 강사 목소리가 자장가 같았다. 필기는 반만 했다. 체력 -8"; } return "오전 근무를 그대로 지켰다. 급여도 그대로다. 수업 시간엔 허벅지를 꼬집었다."; } }
      ] },

    { id: "ch1r_study_a_practicum", act: 2, actTo: 3, minDay: 47, place: "hospital", card: "health",
      when: function (s) { return has(s, "c1r_study") && isA(s) && has(s, "c1r_study_a_paid"); },
      titleKo: "실습 80시간",
      descKo: "요양병원 4층, 실습 사흘째. 체위 변경은 두 시간마다, 기저귀는 두 사람이 한 조. 내 조는 일흔아홉 살 할머니가 \"집에 가야 돼\" 하며 계속 손을 뿌리친다. 간호사실 앞 실습 출석부엔 아직 빈 서명 칸이 반이다.",
      choices: [
        { labelKo: "할머니 손을 잡고 말을 건다 (AP 4, 체력 -14)", ap: 4, stam: -14, lean: { t: 2, s: 1 },
          fx: function (s) { setF(s, "c1r_study_a_done"); if (rand() < p(0.3, (s.mental || 0) * 0.003 + leanOf("t", s) * 0.04 + (has(s, "c1r_study_bong") ? 0.1 : 0) + ((s.stamina || 0) >= 40 ? 0.1 : -0.05))) { setF(s, "c1r_job"); men(s, 6); return "할머니가 내 이름표를 소리 내 읽었다. 실습 마지막 날 사무장이 시간제 근로계약서를 내밀었다. 주 4일, 하루 다섯 시간. 서명란에 이름을 또박또박 썼다. 정신 +6"; } men(s, -5); return "할머니가 내 손등을 긁었다. 실습 일지에 '정서 지지 미흡'이 적혔다. 수료는 되지만 채용 얘기는 없었다. 정신 -5"; } },
        { labelKo: "선배 방식대로 빨리빨리 돈다 (AP 3, 체력 -10)", ap: 3, stam: -10, lean: { t: -1, s: 1 },
          fx: function (s) { setF(s, "c1r_study_a_done"); if (rand() < p(0.25, (s.judgment || 0) * 0.015)) { setF(s, "c1r_job"); return "\"손이 빠르네.\" 선배가 사무장한테 말을 넣었다. 주 4일 시간제 근로계약서에 서명했다. 할머니 이름은 끝까지 못 외웠다."; } men(s, -3); return "실습 시간은 다 채웠다. 수료증은 나온다. 채용 공고엔 다른 사람 이름이 붙었다. 정신 -3"; } },
        { labelKo: "빈 출석 칸에 미리 서명해 둔다 (AP 1)", ap: 1, lean: { h: -2 },
          fx: function (s) { setF(s, "c1r_study_a_mark"); if (rand() < 0.65) { men(s, -8); rep(-4); return "간호사실이 출석부를 근무표와 대조했다. 그 주 실습은 전부 무효, 이틀을 처음부터 다시 했다. 정신 -8, 평판 -4"; } stam(s, 6); return "아무도 보지 않았다. 대신 그 두 시간에 배웠어야 할 이동 보조 순서를 나는 모른다. 체력 +6"; } }
      ] },

    // b: 전산회계·컴퓨터
    { id: "ch1r_study_b_pcroom", act: 2, minDay: 41, place: "community", card: "study",
      when: function (s) { return has(s, "c1r_study") && has(s, "c1r_study_b"); },
      titleKo: "정보화 교실 밤반",
      descKo: "주민센터 3층 정보화 교실, 저녁 일곱 시부터 아홉 시까지 무료. 컴퓨터 스무 대에 대기자가 서른. 전산회계 실기는 손이 외워야 한다는데 나는 단축키를 세 개밖에 모른다. 강사는 온 순서대로 자리를 준다고 했다.",
      choices: [
        { labelKo: "여섯 시 반부터 문 앞에 선다 (AP 3, 체력 -6)", ap: 3, stam: -6, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.4, (has(s, "c1r_study_moon") ? 0.25 : 0) + ((s.stamina || 0) < 30 ? -0.15 : 0))) { setF(s, "c1r_study_b_hands"); addKn(s, "it", 1); return "자리 12번. 분개 입력을 서른 번 반복했다. 손가락이 먼저 메뉴를 찾기 시작했다. 컴퓨터 지식 +1"; } men(s, -3); return "자활 근무가 늦게 끝났다. 줄 21번째. 남의 화면 뒤에 서서 봤다. 정신 -3"; } },
        { labelKo: "오래된 중고 노트북을 산다 (₩100,000)", reqCash: 100000, cash: -100000, lean: { t: -1, s: -1 },
          fx: function (s) { if (rand() < 0.3) { addKn(s, "it", 1); men(s, -4); return "배터리가 20분이면 꺼진다. 콘센트 있는 자리를 찾아다니는 데 저녁이 반은 갔다. 컴퓨터 지식 +1, 정신 -4"; } setF(s, "c1r_study_b_hands"); addKn(s, "it", 2); return "밤마다 콘센트 옆에서 분개를 쳤다. 줄 설 필요가 없어졌다. 대신 돈이 없어졌다. 컴퓨터 지식 +2"; } },
        { labelKo: "한결에게 실기를 배운다 (AP 2, 한결과 공부 중)", ap: 2, req: function (s) { return has(s, "c1r_study_pair"); }, lean: { t: 2 },
          fx: function (s) { if (rand() < p(0.5, kn(s, "it") * 0.05)) { setF(s, "c1r_study_b_hands"); addKn(s, "it", 1); return "한결이 편의점 포스기 다루듯 단축키를 쳤다. \"순서만 외우면 돼.\" 둘이 아홉 시까지 같은 문제를 돌렸다. 컴퓨터 지식 +1"; } men(s, -2); return "한결도 실기는 처음이었다. 둘이 같은 데서 막혀 같은 데서 웃었다. 정신 -2"; } }
      ] },

    { id: "ch1r_study_b_exam", act: 2, minDay: 46, card: "exam", must: true, reqFlags: ["c1r_study_b"],
      when: function (s) { return has(s, "c1r_study"); },
      titleKo: "실기 시험장",
      descKo: "토요일 아침, 상업고등학교 전산실. 감독관이 신분증 사진과 내 얼굴을 두 번 번갈아 본다. 화면 구석에 남은 시간이 뜬다. 쉬는 시간, 옆자리 사람이 \"답 맞춰 보는 방 있어요, 들어올래요?\" 하며 휴대폰을 흔든다.",
      choices: [
        { labelKo: "연습한 순서대로 푼다 (정신 -4)", men: -4, lean: { h: 1, s: 1 },
          fx: function (s) { if (rand() < p(0.25, (has(s, "c1r_study_b_hands") ? 0.2 : 0) + kn(s, "it") * 0.04 + (has(s, "c1r_study_desk") ? 0.1 : 0) + (has(s, "c1r_study_notes") ? 0.08 : 0) + body(s))) { setF(s, "c1r_study_b_cert"); men(s, 10); return "2주 뒤 합격 문자. 82점. 버스 안에서 소리 안 나게 주먹을 쥐었다. 정신 +6(합계)"; } setF(s, "c1r_study_b_retry"); men(s, -6); return "결산 문제에서 시간이 끝났다. 56점. 다음 회차는 6주 뒤다. 정신 -10(합계)"; } },
        { labelKo: "전날 밤새 마지막으로 훑었다 (체력 -15)", stam: -15, it: 1, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.2, (has(s, "c1r_study_b_hands") ? 0.25 : 0) + kn(s, "it") * 0.04 - ((s.stamina || 0) < 30 ? 0.15 : 0))) { setF(s, "c1r_study_b_cert"); men(s, 8); return "새벽에 본 유형이 그대로 나왔다. 2주 뒤 합격 문자, 71점. 대신 그 주 내내 눈이 따가웠다. 정신 +8, 컴퓨터 지식 +1"; } setF(s, "c1r_study_b_retry"); men(s, -8); return "두 번째 문제에서 같은 줄을 세 번 읽었다. 52점. 밤새 외운 단축키만 손에 남았다. 정신 -8, 컴퓨터 지식 +1"; } },
        { labelKo: "쉬는 시간에 그 '답 방'에 들어간다", lean: { h: -2 },
          fx: function (s) { if (rand() < 0.5) { setF(s, "c1r_study_b_banned"); men(s, -12); rep(-5); return "감독관이 복도에서 휴대폰 화면을 봤다. 부정행위 처리, 2년 응시 제한. 공공기관 서류엔 결격으로 남는다. 정신 -12, 평판 -5"; } setF(s, "c1r_study_b_retry"); men(s, -6); return "방에 올라온 답은 절반이 틀렸다. 그걸 보고 고친 세 문제가 다 틀렸다. 54점. 정신 -6"; } }
      ] },

    { id: "ch1r_study_b_hire", act: 2, actTo: 3, minDay: 52, place: "community", card: "interview",
      when: function (s) { return has(s, "c1r_study") && has(s, "c1r_study_b"); },
      titleKo: "행정 보조 1명",
      descKo: function (s) { return "주민센터 기간제 행정 보조 1명 공고. 지원자 열넷, 면접관 셋. 대기실에서 다들 같은 예상 질문 종이를 본다. " + (has(s, "c1r_study_b_cert") ? "내 서류 봉투엔 합격증 사본이 들어 있다." : has(s, "c1r_study_b_retry") ? "자격증 칸엔 '재응시 예정'이라고 적었다." : "자격증 칸이 비어 있다."); },
      choices: [
        { labelKo: "자활 경험을 그대로 말한다 (AP 3)", ap: 3, lean: { h: 2 },
          fx: function (s) { if (has(s, "c1r_study_b_banned")) { men(s, -8); return "서류 조회에서 응시 제한 기록이 떴다. 면접은 3분 만에 끝났다. 정신 -8"; } if (rand() < p(0.15, (has(s, "c1r_study_b_cert") ? 0.35 : 0) + (s.reputation || 0) * 0.005 + (s.judgment || 0) * 0.01)) { setF(s, "c1r_job"); men(s, 8); rep(3); return "\"공원 청소 몇 달 하셨어요?\" 그대로 말했다. 일주일 뒤 문자. 6개월 기간제, 근로계약서는 출근 첫날 쓴다. 정신 +8, 평판 +3"; } men(s, -6); return "\"다른 경력은요?\" 대답이 짧았다. 합격자 명단에 내 번호는 없었다. 정신 -6"; } },
        { labelKo: "추천서를 부탁한다 (AP 2, 관리사와 가까울 때)", ap: 2, req: function (s) { return has(s, "c1r_study_moon"); }, lean: { t: 1 },
          fx: function (s) { if (has(s, "c1r_study_b_banned")) { men(s, -8); return "문 관리사가 조회 결과를 보고 펜을 내려놨다. \"이건 제가 못 덮어요.\" 정신 -8"; } if (rand() < p(0.2, (has(s, "c1r_study_b_cert") ? 0.35 : 0) + 0.1)) { setF(s, "c1r_job"); return "추천서는 딱 한 문단. '출근부 결근 0.' 그 한 줄을 면접관이 소리 내 읽었다. 6개월 기간제 합격, 근로계약은 첫 출근 날."; } men(s, -5); return "\"추천서는 써 드려요. 면접관한테 따로 말은 안 해요.\" 정말 안 했다. 떨어졌다. 정신 -5"; } },
        { labelKo: "이번은 넘기고 다음 공고를 기다린다 (정신 -4)", men: -4, lean: { s: 1 },
          fx: function (s) { if (!has(s, "c1r_study_b_banned") && rand() < p(0.15, has(s, "c1r_study_b_cert") ? 0.3 : 0)) { setF(s, "c1r_job"); return "열흘 뒤 구청 통계 조사 보조 석 달짜리가 떴다. 지원자가 넷이었다. 근로계약서에 서명했다."; } if (rand() < 0.4) { addKn(s, "it", 1); return "그 시간에 실기를 한 회 더 돌렸다. 다음 공고는 아직이다. 컴퓨터 지식 +1"; } men(s, -3); return "공고 게시판을 매일 열었다. 2주 내내 새 글이 없었다. 정신 -7(합계)"; } }
      ] },

    // ───────── 3막: 한겨울, 버티는 힘 ─────────
    { id: "ch1r_study_a_night", act: 3, minDay: 66, place: "hospital", card: "health",
      when: function (s) { return has(s, "c1r_study") && isA(s) && has(s, "c1r_study_a_done"); },
      titleKo: "새벽 네 시 호출벨",
      descKo: function (s) { return (has(s, "c1r_job") ? "시간제 근무 넉 주째." : "실습 연장 사흘째.") + " 새벽 네 시, 412호 호출벨. 할아버지가 침대 난간을 넘으려다 반쯤 걸려 있다. 혼자 들면 안 된다고 배웠다. 선배는 복도 반대편 끝에 있다. 보호자는 어제 \"한 번만 더 다치면 민원\"이라고 했다."; },
      choices: [
        { labelKo: "선배를 부르고 붙잡고만 있는다 (AP 2, 정신 -5)", ap: 2, men: -5, lean: { s: 2, h: 1 },
          fx: function (s) { if (rand() < p(0.5, (s.judgment || 0) * 0.02)) { judg(s, 1); return "둘이 들어 눕혔다. 일지에 시간까지 적었다. 아침에 보호자가 일지를 읽고 볼펜을 내려놓고 갔다. 판단 +1"; } setF(s, "c1r_study_a_claim"); rep(-2); return "선배가 오기까지 4분. 할아버지 무릎에 멍이 들었다. 민원서에 내 이름이 들어갔다. 평판 -2"; } },
        { labelKo: "혼자 안아서 올린다 (체력 -12)", stam: -12, lean: { s: -2, t: -1 },
          fx: function (s) { if (rand() < p(0.45, (s.stamina || 0) < 40 ? 0.2 : 0)) { setF(s, "c1r_study_back"); stam(s, -15); return "할아버지는 무사했다. 내 허리에서 뚝 소리가 났다. 그 주 열람실 의자에 십 분을 못 앉았다. 체력 -27(합계)"; } return "할아버지는 무사했다. 허리가 사흘 묵직했다. 선배가 \"다음엔 부르라\"고 했다."; } },
        { labelKo: "보호자에게 먼저 전화한다 (AP 1)", ap: 1, lean: { h: 1, t: 1 },
          fx: function (s) { if (rand() < 0.5) { men(s, -5); return "\"그걸 왜 나한테 물어요.\" 전화가 끊겼다. 그사이 선배가 뛰어왔다. 정신 -5"; } men(s, 3); return "보호자가 잠긴 목소리로 \"아버지 바꿔 줘요\" 했다. 할아버지가 아들 목소리에 난간을 놨다. 정신 +3"; } }
      ] },

    { id: "ch1r_study_b_window", act: 3, minDay: 66, place: "community", card: "legal",
      when: function (s) { return has(s, "c1r_study") && has(s, "c1r_study_b"); },
      titleKo: "창구 너머 고함",
      descKo: function (s) { return (has(s, "c1r_job") ? "행정 보조 3주째." : "주민센터 하루짜리 서류 정리 보조.") + " 복지 창구 옆자리. 한 남자가 \"왜 내 급여가 깎였냐\"며 서류를 창구에 내리친다. 담당 주무관은 점심이다. 남자가 내 명찰을 읽는다. 석 달 전엔 내가 저 의자에 앉아 있었다."; },
      choices: [
        { labelKo: "끝까지 듣고 메모해서 넘긴다 (AP 3, 정신 -8)", ap: 3, men: -8, lean: { t: 2, h: 1 },
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.02 + leanOf("t", s) * 0.03)) { setF(s, "c1r_study_b_trust"); rep(3); return "날짜, 금액, 바뀐 서류 이름. 주무관이 메모를 보고 \"이 정도면 바로 본다\"고 했다. 다음 주부터 그 창구 보조가 나다. 평판 +3"; } men(s, -3); return "남자가 내 메모장을 바닥에 쳤다. 주워서 다시 적었다. 손이 떨려서 글씨가 비뚤었다. 정신 -11(합계)"; } },
        { labelKo: "규정 안내문만 읽어 준다 (정신 -3)", men: -3, lean: { h: 1, t: -1 },
          fx: function (s) { if (rand() < 0.5) { men(s, -4); return "남자 목소리가 더 커졌다. 청원경찰이 왔다. 나는 안내문을 끝까지 읽었다. 정신 -7(합계)"; } return "남자가 안내문을 받아 반으로 접어 주머니에 넣고 나갔다. 아무 말도 없었다."; } },
        { labelKo: "자활 하던 얘기를 꺼낸다 (사람 편일 때)", req: function (s) { return leanOf("t", s) >= 3; }, lean: { t: 1 },
          fx: function (s) { if (rand() < p(0.45, (s.reputation || 0) * 0.01)) { setF(s, "c1r_study_b_trust"); men(s, 5); return "\"조끼 17번이었어요.\" 남자가 의자에 앉았다. 주무관이 올 때까지 둘이 서류를 한 장씩 맞춰 봤다. 정신 +5"; } rep(-1); men(s, -6); return "\"그럼 너도 이쪽 사람이네.\" 남자가 그 말을 창구에 두고 갔다. 주무관은 개인 얘기는 하지 말라고 했다. 평판 -1, 정신 -6"; } }
      ] },

    { id: "ch1r_study_quit", act: 3, minDay: 70, place: "library", card: "library",
      when: function (s) { return has(s, "c1r_study"); },
      titleKo: "한결의 빈자리",
      descKo: function (s) { return "도서관 2층. 한결 자리에 쪽지가 붙어 있다. '편의점 점장 제안 받음. 주 6일. 시험은 내년에.' 기본서 세 권에 '가져가세요'. " + (has(s, "c1r_study_left") ? "나도 공부를 접은 지 한 달이 넘었다." : has(s, "c1r_study_pair") ? "나란히 붙인 진도표에서 한결 쪽 칸이 12월 초에 멈춰 있다." : "말 몇 번 섞은 사이인데 손이 안 떨어진다."); },
      choices: [
        { labelKo: "한결에게 전화해 붙잡는다 (AP 2, 정신 -4)", ap: 2, men: -4, lean: { t: 2 },
          fx: function (s) { if (has(s, "c1r_study_pair") && rand() < p(0.35, leanOf("t", s) * 0.05)) { setF(s, "c1r_study_duo"); men(s, 6); return "한결이 \"토요일 오후만\" 했다. 세 시간이라도 다시 나란히 앉기로 했다. 정신 +2(합계)"; } return "\"너는 할 수 있는 사람이잖아. 난 아냐.\" 통화가 짧게 끝났다. 붙잡는 말이 한결한텐 짐이었다."; } },
        { labelKo: "책만 받아 온다 (AP 1)", ap: 1, lean: { t: -1 },
          fx: function (s) { setF(s, "c1r_study_book"); if (rand() < 0.5) { men(s, -3); return "개정판이었다. 첫 장에 한결 글씨로 '여기까지 하면 반은 함'. 그 쪽에서 책장이 안 넘어갔다. 정신 -3"; } return "세 권을 가방에 넣으니 어깨끈이 늘어났다. 한결이 줄 친 데가 내가 모르는 데였다."; } },
        { labelKo: "나도 그만둘지 적어 본다 (정신 -6)", men: -6, lean: { s: 1 },
          fx: function (s) { if (has(s, "c1r_study_left")) { judg(s, 1); return "접은 게 맞았는지 다시 적어 봤다. 이유가 양쪽에 두 줄씩. 펜을 내려놓고 가방을 쌌다. 판단 +1"; } if ((s.mental || 0) < 35) { men(s, -4); return "그만둘 이유가 다섯 줄, 계속할 이유가 한 줄. 그 한 줄을 지우지 못하고 폐관까지 앉아만 있었다. 정신 -10(합계)"; } judg(s, 2); return "통장 잔고, 남은 날, 시험일. 그만둘 이유가 세 줄, 계속할 이유가 두 줄. 그래도 펜을 놓지는 않았다. 판단 +2"; } }
      ] },

    { id: "ch1r_study_split", act: 3, minDay: 76, card: "family", reqFlags: ["c1r_lane"],
      when: function (s) { return onLane(s); },
      titleKo: "하루를 쪼개는 법",
      descKo: function (s) { return "이번 달 급여 ₩720,000이 들어왔다. " + momLine(s) + " 근무 네 시간, 오가는 데 두 시간, 공부 네 시간. 잠은 남는 걸로 잔다. 오늘 아침 거울 속 눈 밑이 까맣다."; },
      choices: [
        { labelKo: "공부 시간은 안 건드린다 (정신 -6)", men: -6, lean: { t: -2, s: -1 },
          fx: function (s) { cash(s, 720000); setF(s, "c1r_study_kept"); if ((s.stamina || 0) < 30) { stam(s, -6); return "급여 +₩720,000. 공부 시간은 지켰다. 대신 열람실에서 두 번 쓰러지듯 잤고 사서가 깨웠다. 체력 -6"; } if (has(s, "c1_mom_visited") || has(s, "c1_mom_cared")) return "급여 +₩720,000. 엄마가 \"공부해, 오지 마\" 했다. 그 말이 더 무거웠다. 열람실에선 휴대폰을 엎어 놨다."; return "급여 +₩720,000. 형한테 '이번 주는 못 가'라고 보냈다. 답이 없었다. 열람실에선 휴대폰을 엎어 놨다."; } },
        { labelKo: "저녁 병원은 내가 맡는다 (AP 3, 체력 -8)", ap: 3, stam: -8, lean: { t: 2 },
          fx: function (s) { cash(s, 720000); men(s, 5); if (has(s, "c1_mom_bill_paid")) return "급여 +₩720,000. 보호자 의자에서 기본서를 펼쳤다. 엄마가 자는 척하며 내 책장 넘기는 소리를 들었다. 정신 +5"; return "급여 +₩720,000. 병원비 얘기는 둘 다 꺼내지 않았다. 기본서는 가방에서 한 번도 안 나왔다. 정신 +5"; } },
        { labelKo: "근무 하루를 빼고 몰아서 한다 (일당 -₩45,000)", cash: -45000, lean: { s: 1 },
          fx: function (s) { cash(s, 720000); if (rand() < p(0.35, has(s, "c1r_study_moon") ? 0.25 : 0)) { setF(s, "c1r_study_kept"); return "급여 +₩720,000. 하루를 통째로 비워 병원 오전, 열람실 오후로 썼다. 빈 하루가 일주일을 붙잡아 줬다."; } rep(-2); return "급여 +₩720,000. 이달 두 번째 결근이라 주의 기록이 남았다. 하루는 병원 대기실에서 다 갔다. 평판 -2"; } }
      ] },

    // ───────── 4막: 전조와 결말 ─────────
    { id: "ch1r_study_omen", act: 4, minDay: 93, place: "cafe", card: "cafe",
      when: function (s) { return !seenFinal(s) && onLane(s) && (has(s, "c1r_allin") || has(s, "c1r_keep")); },
      titleKo: "달력에 동그라미",
      descKo: function (s) { var a = isA(s); return "역 앞 스터디 카페 2인실, 시간당 ₩3,000. " + (has(s, "c1r_allin") ? (a ? "요양보호사 자격시험이 설 다음 주, 정규직 면접이 그 사흘 뒤다." : "공무직 통합 채용 필기가 설 다음 주, 붙으면 면접이다.") : "다음 회차 시험은 석 달 뒤. 지금 자리는 이달 말 갱신 면담이다.") + " 문 관리사가 '몸부터 챙겨요'라고 문자를 보냈다."; },
      choices: [
        { labelKo: "잠을 여섯 시간으로 묶는다 (AP 2)", ap: 2, lean: { s: 2 },
          fx: function (s) { setF(s, "c1r_study_rested"); stam(s, 8); if ((s.mental || 0) < 40 || rand() < 0.3) { men(s, -2); return "열한 시 반에 불을 껐다. 이틀은 누워서 머릿속으로 문제를 풀었다. 사흘째부터 잠이 왔다. 체력 +8, 정신 -2"; } men(s, 2); return "열한 시 반에 불을 껐다. 아침 머리가 처음으로 가벼웠다. 줄인 공부 시간은 그대로 줄었다. 체력 +8, 정신 +2"; } },
        { labelKo: "기출 다섯 회를 몰아 푼다 (AP 4, 체력 -8)", ap: 4, stam: -8, lean: { s: -1 },
          fx: function (s) { addKn(s, isA(s) ? "economy" : "it", 1); if (rand() < p(0.4, studyN(s) * 0.06)) { setF(s, "c1r_study_ready"); return "네 시간 동안 다섯 회. 틀리는 유형이 두 개로 좁혀졌다. 카페 사장이 문 닫을 때 깨웠다. 지식 +1"; } men(s, -5); return "세 회째부터 글자가 겹쳐 보였다. 점수가 회차마다 내려갔다. 지식 +1, 정신 -5"; } },
        { labelKo: "모의 면접을 청한다 (AP 2, 관리사와 가까울 때)", ap: 2, req: function (s) { return has(s, "c1r_study_moon"); }, lean: { t: 1, h: 1 },
          fx: function (s) { if (rand() < 0.55) { setF(s, "c1r_study_ready"); men(s, -3); return "\"그 대답은 불쌍해 보이려는 말이에요. 다시.\" 네 번 다시 했다. 다섯 번째에 문 관리사가 고개를 끄덕였다. 정신 -3"; } men(s, -7); return "\"자활 얘기만 세 번 했어요. 그다음 얘기가 없어요.\" 맞는 말이라 아팠다. 정신 -7"; } }
      ] },

    mkAllin("a"), mkAllin("b"), mkKeep("a"), mkKeep("b"),

    // ───────── 2회차 보강: 1막 하루 장면 ─────────
    { id: "ch1r_study_restroom", act: 1, minDay: 15, place: "park", card: "park",
      when: function (s) { return has(s, "c1r_study") && seenVest(s); },
      titleKo: "화장실 당번표",
      descKo: "공원 청소 조 당번표에 이번 주 화장실 칸이 내 이름이다. 변 반장 할아버지가 고무장갑을 내민다. \"젊은 사람이 한 번은 해 봐야 남 고생을 알지.\" 남자 화장실 세면대 밑엔 밤새 누가 깔고 잔 박스가 그대로 있다.",
      choices: [
        { labelKo: "솔을 잡고 박스까지 치운다 (AP 3, 위생 -6)", ap: 3, hyg: -6, lean: { t: 1, h: 1 },
          fx: function (s) { if (has(s, "c1r_study_crew") || rand() < 0.5) { men(s, 4); return "박스 밑에 장갑 한 짝이 있었다. 변 반장이 \"주인 오면 줘\" 하고 관리실 선반에 올렸다. 몇 주 전엔 나도 저 박스였다. 정신 +4"; } stam(s, -6); return "락스 냄새에 머리가 띵했다. 저녁 열람실에서 두 시간을 못 채우고 나왔다. 체력 -6"; } },
        { labelKo: "박스는 두고 바닥만 닦는다 (AP 2)", ap: 2, lean: { t: -1, s: 1 },
          fx: function (s) { if ((s.reputation || 0) < 10 && rand() < 0.6) { rep(-1); return "변 반장이 박스를 혼자 들고 나갔다. 나한텐 아무것도 묻지 않았다. 평판 -1"; } return "밤에 박스 주인이 와서 다시 깔았다. 아침 세면대엔 물기 하나 없었다. 남의 잠자리는 남의 것이었다."; } },
        { labelKo: "순서표를 새로 짜 온다 (AP 2, 혼자 하는 쪽)", ap: 2, req: function (s) { return leanOf("t", s) <= -2; }, lean: { t: -1, s: 1 },
          fx: function (s) { if ((s.judgment || 0) >= 5 && rand() < 0.6) { rep(2); judg(s, 1); return "화장실·벤치·언덕을 시간대별로 돌렸다. 어르신들 걷는 거리가 줄었다. 변 반장이 종이를 접어 조끼 주머니에 넣었다. 평판 +2, 판단 +1"; } men(s, -3); return "\"우린 하던 대로 해.\" 종이는 관리실 게시판에 붙었다가 다음 날 떨어져 있었다. 정신 -3"; } }
      ] },

    { id: "ch1r_study_allowance", act: 1, minDay: 19, place: "community", card: "money",
      when: function (s) { return has(s, "c1r_study") && seenVest(s); },
      titleKo: "참여 수당 봉투",
      descKo: "자활센터 게시판에 '참여 수당·교통비 실비 지급' 공지. 출근부에 결근이 없으면 수당 ₩50,000. 교통카드 사용 내역을 뽑아 내면 교통비 ₩18,000도 돌려준다. 무인 발급기는 주민센터 1층에 한 대, 앞에 줄이 다섯이다.",
      choices: [
        { labelKo: "교통카드 내역까지 뽑아 낸다 (AP 2)", ap: 2, lean: { h: 1, s: 1 },
          fx: function (s) { var a = has(s, "c1r_study_early") ? 25000 : 50000; cash(s, a + 18000); return (a < 50000 ? "조퇴 한 번에 수당이 반이 됐다. " : "봉투에 이름이 볼펜으로 적혀 있었다. ") + "수당 +" + fmtKRW(a) + ", 교통비 +₩18,000"; } },
        { labelKo: "수당만 받고 도서관으로 간다 (AP 1)", ap: 1, lean: { s: -1 },
          fx: function (s) { var a = has(s, "c1r_study_early") ? 25000 : 50000; cash(s, a); if ((s.judgment || 0) >= 6) { addKn(s, "economy", 1); return "줄 선 시간에 기본서 한 단원을 더 봤다. 교통비는 신청 기한을 넘겼다. 수당 +" + fmtKRW(a) + ", 경제 지식 +1"; } return "교통비 신청은 다음에 하려다 기한이 지났다. 수당 +" + fmtKRW(a); } },
        { labelKo: "교통비를 부풀려 적는다 (AP 1)", ap: 1, lean: { h: -2 },
          fx: function (s) { setF(s, "c1r_study_padded"); if (rand() < 0.6) { rep(-3); men(s, -4); return "문 관리사가 카드 내역과 신청서를 나란히 놓았다. 교통비는 없던 일, 수당은 다음 달로 보류. 서류철에 메모가 남았다. 평판 -3, 정신 -4"; } cash(s, 88000); return "안 걸렸다. 수당 ₩50,000, 교통비 ₩38,000. 신청서 사본은 문 관리사 서류철에 그대로 남았다. +₩88,000"; } }
      ] },

    { id: "ch1r_study_cafe_hour", act: 1, minDay: 23, place: "cafe", card: "cafe",
      when: function (s) { return has(s, "c1r_study") && seenVest(s); },
      titleKo: "한 시간에 이천 원",
      descKo: function (s) { return "도서관 정기 휴관일. 역 앞 스터디 카페는 한 시간 ₩2,000, 네 시간권은 ₩7,000. " + (s.housingId === "goshiwon" ? "고시원 책상은 형광등이 깜빡인다." : s.housingId === "oneroom" ? "방은 춥고 책상이 없다." : "잘 곳엔 책 펼 자리가 없다.") + " 자활 근무를 마친 손이 아직 차다."; },
      choices: [
        { labelKo: "네 시간권을 끊는다 (₩7,000)", reqCash: 7000, cash: -7000, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.5, (s.mental || 0) * 0.004)) { setF(s, "c1r_study_desk"); addKn(s, "economy", 1); return "네 시간 동안 휴대폰을 한 번도 안 봤다. 돈 낸 자리라 일어날 수가 없었다. 경제 지식 +1"; } men(s, -2); return "따뜻해서 졸았다. 칠천 원짜리 낮잠이었다. 정신 -2"; } },
        { labelKo: "한결과 체험권으로 간다 (AP 3, 한결과 공부 중)", ap: 3, req: function (s) { return has(s, "c1r_study_pair"); }, lean: { t: 2 },
          fx: function (s) { men(s, 3); if (rand() < 0.55) { addKn(s, "economy", 1); return "서로 문제를 열 개씩 냈다. 한결이 낸 문제를 세 개 틀렸다. 정신 +3, 경제 지식 +1"; } return "수다가 반이었다. 한결 편의점 손님 얘기가 웃겨서 옆자리가 쳐다봤다. 정신 +3"; } },
        { labelKo: "편의점 창가 테이블에서 한다 (AP 2)", ap: 2, lean: { s: 1, t: -1 },
          fx: function (s) { if ((s.hygiene || 0) < 40 && rand() < 0.6) { men(s, -4); return "점원이 \"오래 앉으시면 안 돼요\" 했다. 컵라면 하나 산 값이 삼십 분이었다. 정신 -4"; } addKn(s, "economy", 1); return "컵라면 냄새 사이에서 두 단원을 끝냈다. 점원은 계산대만 봤다. 경제 지식 +1"; } }
      ] },

    // ───────── 2회차 보강: 2·3막 ─────────
    { id: "ch1r_study_pay_dec", act: 2, minDay: 44, place: "bank", card: "bank",
      when: function (s) { return onLane(s); },
      titleKo: "12월 둘째 급여일",
      descKo: function (s) { return "2주치 " + payKind(s) + " " + fmtKRW(has(s, "c1r_study_a_short") ? 260000 : 400000) + "이 들어왔다. ATM 화면 아래 '적립 통장 2회차 납입 안내'가 깜빡인다. 엄마한테서는 '김장했다, 너 줄 건 없다'는 문자가 와 있다."; },
      choices: [
        { labelKo: "엄마에게 ₩100,000을 보낸다 (AP 1)", ap: 1, lean: { t: 2 },
          fx: function (s) { var a = has(s, "c1r_study_a_short") ? 260000 : 400000; cash(s, a - 100000); men(s, (s.mental || 0) < 40 ? 6 : 3); return "엄마가 '왜 보내' 하고 전화를 끊었다가 다시 걸었다. 김치 한 통을 택배로 보내겠단다. 급여 +" + fmtKRW(a) + ", 송금 -₩100,000, 정신 +" + ((s.mental || 0) < 46 ? 6 : 3); } },
        { labelKo: "적립 통장에 ₩70,000을 더 넣는다 (AP 1)", ap: 1, setFlags: ["c1r_study_saving2"], lean: { s: 2 },
          fx: function (s) { var a = has(s, "c1r_study_a_short") ? 260000 : 400000; cash(s, a - 70000); return (has(s, "c1r_study_saving") ? "적립 통장 2회차. 통장에 찍힌 줄이 두 줄이 됐다." : "적립 통장을 이제야 열었다. 첫 줄이 찍혔다.") + " 급여 +" + fmtKRW(a) + ", 적립 -₩70,000"; } },
        { labelKo: "다 찾아서 지갑에 둔다 (AP 1)", ap: 1, lean: { s: -1 },
          fx: function (s) { var a = has(s, "c1r_study_a_short") ? 260000 : 400000; cash(s, a); if (rand() < 0.5) { cash(s, -45000); return "택시 한 번, 문제집 하나, 편의점 몇 번. 열흘 만에 ₩45,000이 샜다. 급여 +" + fmtKRW(a) + ", -₩45,000"; } return "지갑이 두꺼우니 마음이 놓였다. 열흘 동안 하나도 안 샜다. 급여 +" + fmtKRW(a); } }
      ] },

    { id: "ch1r_study_drill", act: 2, actTo: 3, minDay: 54, place: "cafe", card: "cafe",
      when: function (s) { return onLane(s); },
      titleKo: "카페 구석 연습",
      descKo: function (s) { return (isA(s) ? "실습 동기 둘이 카페 구석에서 이동 보조 순서를 몸으로 맞춰 보자고 한다. 한 사람은 의자에 앉은 어르신 역, 한 사람은 보는 역." : "공공기관 면접 스터디. 넷이 카페 2층 구석에 모여 돌아가며 면접관이 된다. 질문지는 각자 다섯 개씩.") + " 음료는 한 잔씩 시켜야 한다. 제일 싼 건 ₩4,500."; },
      choices: [
        { labelKo: "상대 역부터 맡는다 (AP 3, ₩4,500)", ap: 3, reqCash: 4500, cash: -4500, lean: { t: 2 },
          fx: function (s) { if (rand() < p(0.45, leanOf("t", s) * 0.04 + (s.judgment || 0) * 0.01)) { setF(s, "c1r_study_drill"); men(s, 3); return "남이 틀리는 걸 몸으로 받아 보니 내 순서가 보였다. 마지막에 내 차례를 두 번 돌렸다. 정신 +3"; } men(s, -4); return "역할만 하다 카페 마감 방송이 나왔다. 내 차례는 다음 주로 밀렸다. 정신 -4"; } },
        { labelKo: "녹음만 해 가서 혼자 듣는다 (AP 2)", ap: 2, lean: { t: -2 },
          fx: function (s) { if (rand() < p(0.35, (s.mental || 0) * 0.003)) { setF(s, "c1r_study_drill"); return "고시원 복도 끝에서 녹음을 세 번 돌려 들었다. 남의 대답에서 내가 쓸 문장 둘을 건졌다."; } men(s, -2); return "녹음 속 내 목소리가 남 같았다. 두 번째에서 껐다. 정신 -2"; } },
        { labelKo: "모두의 음료값을 낸다 (₩18,000)", reqCash: 18000, cash: -18000, lean: { t: 1, h: -1 },
          fx: function (s) { if (rand() < 0.5) { setF(s, "c1r_study_drill"); rep(2); return "그날은 내 차례가 제일 먼저였고 제일 길었다. 다들 꼼꼼히 봐 줬다. 평판 +2"; } men(s, -3); return "다음 주부터 \"오늘도 사?\"라는 말이 인사처럼 붙었다. 연습은 남들 차례에서 끝났다. 정신 -3"; } }
      ] },

    { id: "ch1r_study_moon_move", act: 3, minDay: 82, place: "community", card: "community",
      when: function (s) { return onLane(s); },
      titleKo: "후임자 인수인계",
      descKo: "문 관리사가 2월부터 다른 동 자활센터로 옮긴다. 상담실 책상에 서류철이 두 줄로 쌓였다. 내 서류철 맨 앞에는 처음 쓴 자립 계획서가 그대로다. \"새 선생님한테 넘길 거 있으면 오늘 말해요. 내일부터는 제 서류가 아니에요.\"",
      choices: [
        { labelKo: "그동안 기록을 같이 정리해 달라고 한다 (AP 3)", ap: 3, lean: { s: 1, h: 1 },
          fx: function (s) { if (rand() < p(0.35, (has(s, "c1r_study_moon") ? 0.3 : 0) + (s.judgment || 0) * 0.01 - (has(s, "c1r_study_padded") ? 0.2 : 0))) { setF(s, "c1r_study_file"); return "출근부, 모의고사 점수, 시험 접수증을 한 장에 정리해 맨 앞에 끼워 줬다. \"이거 보면 새 선생님이 설명 안 들어도 돼요.\""; } men(s, -3); return has(s, "c1r_study_padded") ? "서류철을 넘기다 교통비 신청서 사본에서 손이 멈췄다. \"이건 제가 못 빼요.\" 정신 -3" : "내 차례에 서류철을 펴자마자 퇴근 시간이 됐다. 정신 -3"; } },
        { labelKo: "짧은 쪽지만 남긴다 (AP 1)", ap: 1, lean: { t: 1 },
          fx: function (s) { if (has(s, "c1r_study_moon")) { men(s, 5); return "쪽지를 읽은 문 관리사가 볼펜 뚜껑을 닫았다가 다시 열었다. \"시험 끝나면 결과 문자 줘요. 옮겨도 받아요.\" 정신 +5"; } if (rand() < 0.5) { men(s, 2); return "\"잘 받았어요.\" 쪽지는 서류철 맨 뒤에 들어갔다. 정신 +2"; } men(s, -2); return "쪽지는 책상 위 서류 더미 사이로 들어갔다. 읽었는지는 모른다. 정신 -2"; } },
        { labelKo: "새 담당자면 됐다고 한다 (정신 -2)", men: -2, lean: { t: -2 },
          fx: function (s) { if ((s.reputation || 0) >= 15) return "\"그래요, 이제 혼자 해도 되겠네.\" 문 관리사가 내 서류철을 '종결 예정' 칸으로 옮겼다. 칭찬 같았다."; rep(-1); return "\"그래요.\" 대답이 짧았다. 서류철은 그냥 다음 사람 더미로 갔다. 정신 -2, 평판 -1"; } }
      ] },

    // ───────── 2회차 보강: 4막 준비와 그 뒤 ─────────
    { id: "ch1r_study_pay_feb", act: 4, minDay: 92, place: "bank", card: "bank",
      when: function (s) { return !seenFinal(s) && onLane(s) && (has(s, "c1r_allin") || has(s, "c1r_keep")); },
      titleKo: "설 앞 급여일",
      descKo: function (s) { return "설 앞이라 급여가 사흘 당겨 들어왔다. " + payKind(s) + " ₩440,000. " + (has(s, "c1r_allin") ? "시험 준비로 2주를 쉬면 다음 급여는 반 토막이다." : "다음 달에도 같은 날 같은 돈이 들어온다.") + " 은행 창구 앞에 명절 선물 세트 광고가 붙어 있다."; },
      choices: [
        { labelKo: "2주 생활비를 봉투에 따로 묶는다 (AP 1)", ap: 1, lean: { s: 2 },
          fx: function (s) { cash(s, 440000); if ((s.debt || 0) > 500000) { men(s, -2); return "봉투 겉에 '2월 생활비'라고 적었다. 빚 고지서가 같은 서랍에 있다. 급여 +₩440,000, 정신 -2"; } return "봉투 겉에 '2월 생활비'라고 적었다. 서랍에 넣으니 시험 날짜가 조금 덜 무서웠다. 급여 +₩440,000"; } },
        { labelKo: "엄마에게 설 용돈 (AP 1, ₩100,000)", ap: 1, lean: { t: 2 },
          fx: function (s) { cash(s, 340000); men(s, 6); return (has(s, "c1_mom_bill_paid") ? "퇴원하고 첫 설이다. 엄마가 \"이 돈으로 너 고기 사 먹어\" 하고 돌려보내려 했다." : "엄마가 한참 말이 없다가 \"아들이 보낸 거라 못 쓰겠다\" 했다.") + " 급여 +₩440,000, 용돈 -₩100,000, 정신 +6"; } },
        { labelKo: "그대로 두고 쓴다 (AP 1)", ap: 1, lean: { s: -1 },
          fx: function (s) { cash(s, 440000); if (rand() < 0.45) { cash(s, -60000); return "설 앞이라 다 비쌌다. 문제집 개정판, 버스비, 형 조카 세뱃돈. 열흘 만에 ₩60,000이 나갔다. 급여 +₩440,000, -₩60,000"; } return "생각보다 안 샜다. 계산은 달력에 적어 뒀다. 급여 +₩440,000"; } }
      ] },

    { id: "ch1r_study_suit_rent", act: 4, minDay: 95, place: "community", card: "interview",
      when: function (s) { return !seenFinal(s) && onLane(s) && (has(s, "c1r_allin") || has(s, "c1r_keep")); },
      titleKo: "정장 무료 대여",
      descKo: function (s) { return "주민센터 게시판에 '청년 면접 정장 무료 대여' 안내. 3박 4일, 세탁은 대여소가 한다. " + (has(s, "c1r_allin") ? "면접은 설 다음 주다." : "갱신 면담엔 정장까지는 필요 없다. 다음 회차 면접은 그래도 온다.") + " 대여소는 버스로 사십 분, 신청은 선착순이다."; },
      choices: [
        { labelKo: "대여소에 신청하러 간다 (AP 3)", ap: 3, lean: { h: 1, s: 1 },
          fx: function (s) { if (rand() < p(0.45, (s.hygiene || 0) * 0.004)) { setF(s, "c1r_study_suit"); return "어깨가 맞는 재킷이 한 벌 남아 있었다. 담당자가 넥타이 매는 법을 거울 앞에서 두 번 보여 줬다."; } men(s, -3); return "내 치수는 아침에 다 나갔다. 바지만 빌렸다. 정신 -3"; } },
        { labelKo: "중고 매장에서 한 벌 산다 (₩45,000)", reqCash: 45000, cash: -45000, setFlags: ["c1r_study_suit"], lean: { s: -1 },
          fx: function (s) { if (rand() < 0.3) { men(s, -2); return "집에 와서 입어 보니 소매가 손목뼈 위로 올라간다. 팔을 덜 움직이기로 했다. 정신 -2"; } return "거울 앞에서 단추를 잠갔다. 조끼만 입던 몸이 낯설었다."; } },
        { labelKo: "세탁한 후드티로 간다 (₩4,000, 위생 +5)", reqCash: 4000, cash: -4000, hyg: 5, lean: { t: -1 },
          fx: function (s) { if ((s.judgment || 0) >= 8) { men(s, 2); return "옷보다 대답을 한 번 더 외웠다. 빨래방 건조기 앞에서 예상 질문 열 개를 소리 내 읽었다. 정신 +2"; } men(s, -2); return "건조기에서 꺼낸 후드티 소매에 보풀이 일어 있었다. 정신 -2"; } }
      ] },

    { id: "ch1r_study_after_vest", act: 4, minDay: 106, place: "community", card: "community",
      when: function (s) { return onLane(s) && seenFinal(s) && result(s) !== ""; },
      titleKo: "조끼를 개는 날",
      descKo: function (s) { var r = result(s); return (r === "win" ? "합격 문자가 온 다음 주. 자활센터에 형광 조끼를 반납하러 왔다. 등판 17은 매직이 바래 1만 남았다." : r === "fall" ? "불합격 문자가 온 다음 주. 자활센터에 다음 분기 참여 신청서를 내러 왔다. 조끼는 세탁해서 다시 받는다." : "갱신 서명을 마친 다음 주. 자활센터 앞을 지나는데 공원 청소 조가 막 출발한다. 조끼 등판에 새 번호들이 보인다.") + " 변 반장 할아버지가 마당에서 손을 든다."; },
      choices: [
        { labelKo: "어르신들 몫 붕어빵을 산다 (₩12,000)", reqCash: 12000, cash: -12000, lean: { t: 2 }, chron: "공원 청소 조 어르신들과 붕어빵을 나눴다",
          fx: function (s) { var r = result(s); men(s, 5); return (r === "win" ? "\"우리 17번 붙었대!\" 변 반장이 붕어빵 봉지를 들고 마당을 한 바퀴 돌았다." : r === "fall" ? "\"석 달이면 금방이야. 우린 삼 년째야.\" 변 반장이 반으로 갈라 꼬리 쪽을 내 손에 쥐여 줬다." : "\"자리 지키는 게 제일 어려운 거야.\" 변 반장이 팥 많은 걸 골라 줬다.") + " 정신 +5"; } },
        { labelKo: "문 관리사에게 결과를 문자로 보낸다 (AP 1)", ap: 1, lean: { h: 1 }, chron: "문 관리사에게 결과를 알렸다",
          fx: function (s) { var r = result(s); if (!has(s, "c1r_study_moon") && !has(s, "c1r_study_file") && rand() < 0.4) { men(s, -2); return "읽음 표시만 떴다. 옮긴 센터에서 바쁠 것이다. 정신 -2"; } men(s, 3); return (r === "win" ? "'축하해요. 조끼는 세탁해서 반납하세요.' 끝까지 원칙대로였다." : r === "fall" ? "'다음 접수일 알려 줄게요. 출근부 지각 없이.' 답이 오 분 만에 왔다." : "'좋아요. 다음 분기 계획서 칸 비워 두지 말고.'") + " 정신 +3"; } },
        { labelKo: "인사 없이 지나간다 (정신 -3)", men: -3, lean: { t: -2 }, chron: "결과를 아무에게도 말하지 않고 그 주를 넘겼다",
          fx: function (s) { if (result(s) === "fall" || (s.mental || 0) < 30) { men(s, -3); return "모르는 척 지나가는데 등 뒤에서 내 번호를 불렀다. 돌아보지 않았다. 정신 -6(합계)"; } return "마당을 지나 버스를 탔다. 창밖에서 형광색이 멀어졌다."; } }
      ] },

    { id: "ch1r_study_after_seat", act: 4, minDay: 110, place: "library", card: "library",
      when: function (s) { return onLane(s) && seenFinal(s) && result(s) !== ""; },
      titleKo: "창가 자리의 다음 사람",
      descKo: function (s) { var r = result(s); return "도서관 2층 창가 자리에 낯선 사람이 앉아 있다. 형광 조끼를 의자 등받이에 걸어 두었다. " + (r === "win" ? "나는 이제 저녁에 여기 올 일이 줄었다." : r === "fall" ? "나는 석 달 뒤 시험까지 이 층에 또 올 것이다." : "나는 일주일에 두 번, 이 자리 옆에 앉는다.") + " 가방에 줄 친 기본서가 있다."; },
      choices: [
        { labelKo: "기본서에 메모를 달아 건넨다 (AP 2)", ap: 2, lean: { t: 2 }, chron: "줄 친 기본서를 다음 사람에게 넘겼다",
          fx: function (s) { var r = result(s); men(s, 4); return (r === "fall" ? "다음 시험에 쓸 책이었다. 그래도 첫 장에 '여기까지 하면 반은 함'이라고 적어 건넸다. 한결이 내게 해 준 말이다. 나는 다시 빌리면 된다." : "첫 장에 '여기까지 하면 반은 함'이라고 적었다. 한결이 내게 해 준 말이다. 그 사람이 고개를 꾸벅했다.") + " 정신 +4"; } },
        { labelKo: "다음 목표를 달력에 적는다 (AP 1, 정신 -2)", ap: 1, men: -2, lean: { s: -1 }, chron: "다음 시험 날짜를 달력에 적었다",
          fx: function (s) { var r = result(s); judg(s, 1); return (r === "win" ? (isA(s) ? "요양 쪽 다음 자격 과정을 찾아 적었다. 일하면서 2년이다." : "전산회계 윗단계 시험일을 적었다. 출근하면서 볼 거다.") : r === "fall" ? "석 달 뒤 날짜에 동그라미. 그 옆에 '오답 노트 처음부터'." : "다음 회차 접수일과 갱신일을 같은 칸에 적었다.") + " 판단 +1"; } },
        { labelKo: "한 주는 도서관에 오지 않는다 (체력 +8)", stam: 8, lean: { s: 1 }, chron: "한 주를 공부 없이 쉬었다",
          fx: function (s) { if (result(s) === "fall" || (s.mental || 0) < 30) { men(s, -4); return "쉬는 게 쉬는 게 아니었다. 밤마다 틀린 문제가 떠올랐다. 정신 -4"; } men(s, 3); return "일주일 내리 저녁을 먹고 잤다. 거울 속 눈 밑이 조금 옅어졌다. 정신 +3"; } }
      ] }
  );

  // 결말 화면 글 (core 가 읽는다). a 요양보호사 / b 공공 계약직, 실제로 일어난 일에 맞춘다.
  var debtLine = function (s) { return (s.debt || 0) > 0 ? " 남은 빚 " + fmtKRW(s.debt) + "은 달력 맨 아래 칸에 적어 두었다." : ""; };
  CH1.routeEpi = CH1.routeEpi || {};
  CH1.routeEpi.study = {
    win: function (s) {
      if (isA(s)) return { titleKo: "요양병원 명찰", epiKo: "명찰에 내 이름과 '요양보호사' 네 글자가 박혀 나왔다. 형광 조끼는 세탁해서 자활센터에 반납했고, 변 반장 할아버지가 등판 17을 손가락으로 한 번 쓸었다. 새벽 호출벨이 울리면 이제 혼자 들지 않고 선배부터 부른다. 2장은 3월 첫 야간 근무 인수인계에서 시작한다." };
      return { titleKo: "합격 문자", epiKo: "문자는 아침 여덟 시 반에 왔다. '최종 합격을 축하드립니다.' 조끼를 반납하는 날, 공원 청소 조 어르신들이 마당에서 박수를 쳤다. 3월부터는 " + (has(s, "c1r_job") ? "창구 옆 보조 의자가 아니라 " : "") + "내 이름이 붙은 책상에 앉는다. 공무직 출입증 줄이 아직 목에 어색하다." };
    },
    fall: function (s) {
      if (has(s, "c1r_study_leak")) return { titleKo: "응시 자격 정지", epiKo: "통지서에는 '다음 회차 응시 제한'이라는 한 줄이 적혀 있었다. 산 파일은 증거물로 넘어갔고 돈도 돌아오지 않았다. 문 관리사 번호는 아직 휴대폰에 있지만 누르지 못한다. 그다음 회차까지는 자활 조끼를 입고 기본서를 처음부터 다시 편다." + debtLine(s) };
      if (isA(s)) return { titleKo: "다시 실기 순서", epiKo: "자격시험 점수는 합격선에서 두 문제가 모자랐다. 실습 수료증은 그대로 서랍에 있고, 다음 시험 접수는 석 달 뒤다. 낮에는 " + (has(s, "c1r_job") ? "요양병원 시간제 근무" : "자활 근무") + "를 나가고, 밤엔 방 의자를 휠체어 삼아 이동 보조 순서를 소리 내 외운다. 틀린 문제에는 이미 빨간 줄이 그어져 있다." + debtLine(s) };
      return { titleKo: "석 달 뒤 접수", epiKo: "명단에 내 수험번호는 없었다. " + (has(s, "c1r_job") ? "주민센터 창구 옆자리로 다시 출근하고" : "다시 자활 조끼를 입고") + ", 저녁엔 정보화 교실 밤반에 간다. 문제집 세 권을 처음부터 다시 편다. 틀린 문제에 표시가 이미 되어 있다는 게 지난번과 다르다." + debtLine(s) };
    },
    steady: function (s) {
      var room = has(s, "c1_lease_signed") ? " 계약서를 쓴 방 창틀에 기본서를 세워 두었다." : "";
      if (isA(s)) return { titleKo: "6개월 갱신", epiKo: (has(s, "c1r_job") ? "요양병원 사무장이 내민 갱신 계약서에 6개월이 적혀 있었다." : "자활센터 새 담당자가 다음 분기 참여 확인서에 도장을 찍었다.") + " 병동 어르신 몇은 이제 내 발소리를 안다. 자격시험은 다음 회차로 미뤘고, 달력에 동그라미를 다시 그렸다." + room + debtLine(s) };
      return { titleKo: "창가 자리", epiKo: (has(s, "c1r_job") ? "주민센터 기간제 계약이 6개월 늘었다." : "자활 근무가 석 달 늘었다.") + " 퇴근하면 도서관 2층 창가 자리로 간다. 공무직 필기는 다음 공고로 미뤘다. 오답 노트가 두 권째다." + room + debtLine(s) };
    }
  };
})();
