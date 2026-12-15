// 인생 모드 1장 · 인생 길 뼈대 — 갈림길 셋(10일·80일, 40일은 길 파일마다), 성향 사건, 길 밖 사람의 마무리, 새 결말
// 길: c1r_labor(몸일) c1r_skill(기술) c1r_trade(장사) c1r_study(자활+공부). 길 전용 사건은 ch1_route_<길>.js.
// 약속 플래그: c1r_lane(길에 뿌리내림) c1r_job(정식 자리) c1r_allin / c1r_keep(80일) c1r_home(귀향, 그날로 1장 끝)
//             c1r_<길>_win / _fall / _steady (결말이 읽는다)
// 성향(숨은 수치): leanOf("h") 정직+/요령-, leanOf("t") 같이+/혼자-, leanOf("s") 안전+/한 방-
var CH1 = (window.CH1 = window.CH1 || { events: [], quests: [] });
(function () {
  var has = function (s, f) { return (s.storyFlags || []).indexOf(f) >= 0; };
  var any = function (s, l) { return l.some(function (f) { return has(s, f); }); };
  var setF = function (s, f) { s.storyFlags = s.storyFlags || []; if (s.storyFlags.indexOf(f) < 0) s.storyFlags.push(f); };
  var stam = function (s, n) { s.stamina = Math.max(0, Math.min(s.maxStamina || 100, (s.stamina || 0) + n)); };
  var men = function (s, n) { s.mental = Math.max(0, Math.min(100, (s.mental || 0) + n)); };
  var cash = function (s, n) { s.cash = Math.max(0, (s.cash || 0) + n); };
  var judg = function (s, n) { s.judgment = Math.max(0, (s.judgment || 0) + n); };
  var cred = function (s, n) { s.credit = Math.max(0, Math.min(1000, (s.credit || 0) + n)); };
  var rep = function (n) { if (typeof addRep === "function") addRep(n); };
  var p = function (base, bonus) { return Math.max(0.1, Math.min(0.9, base + bonus)); };
  var debtOrPay = function (s, n) { var a = Math.min(s.cash || 0, n), d = n - a; cash(s, -a); if (d > 0) s.debt = (s.debt || 0) + d; return a > 0 ? ("-" + fmtKRW(a) + (d > 0 ? ", 빚 +" + fmtKRW(d) : "")) : ("빚 +" + fmtKRW(d)); };
  var L = function (k, s) { return typeof leanOf === "function" ? leanOf(k, s) : 0; };
  var ROUTES = ["labor", "skill", "trade", "study"];
  var routeOf = function (s) { for (var i = 0; i < ROUTES.length; i++) if (has(s, "c1r_" + ROUTES[i])) return ROUTES[i]; return ""; };
  var inLane = function (s) { return has(s, "c1r_lane"); };
  var pathKo = function (s) { return has(s, "c1_job_office") ? "office" : has(s, "c1_stall_owner") ? "stall" : has(s, "c1_path_scrap") ? "scrap" : "none"; };

  // 마지막 판 결과에 붙는 '왜 그렇게 됐나' 한 줄(무엇이 도왔고 무엇이 발목을 잡았는지)
  var coreWhy = function (s) {
    var up = [], dn = [];
    if ((s.judgment || 0) >= 8) up.push("판단력"); else if ((s.judgment || 0) < 4) dn.push("모자란 판단력");
    if ((s.reputation || 0) >= 15) up.push("평판"); else if ((s.reputation || 0) < 5) dn.push("얇은 평판");
    if ((s.mental || 0) >= 50) up.push("버틴 정신"); else dn.push("지친 정신");
    if (has(s, "c1_contract_signed")) up.push("계약서를 챙긴 것");
    if (has(s, "c1r_core_trusted")) up.push("시장에서 쌓은 믿음");
    if (L("t", s) >= 3) up.push("곁에 둔 사람들");
    return "\n\n도운 것: " + (up.length ? up.join(", ") : "없음") + "\n발목 잡은 것: " + (dn.length ? dn.join(", ") : "없음");
  };

  CH1.events.push(
    // ───────── 첫째 갈림길 (10일째) ─────────
    { id: "ch1r_core_fork1", must: true, act: 1, minDay: 10, card: "street",
      titleKo: "급식소 게시판 앞",
      descKo: function (s) { var home = (s.housingId || "street_box") !== "street_box"; return (s.day <= 10 ? "열흘을 버텼다. " : "열흘을 넘겼다. ") + (home ? "잘 곳은 구했는데 내일 낼 방값이 걱정이고, " : "박스 고르는 눈은 생겼는데, ") + "내일도 오늘과 같을 것이다. 급식소 게시판 앞에 섰다. 인력사무소 약도, 도배 팀 '뒷일 구함', 새벽 도매시장 전단, 자활근로 신청 안내. 넉 장 다 뜯어 갈 수는 없다. 여기서 고른 한 장이 이 겨울을 정한다."; },
      choices: [
        { labelKo: "새벽마다 인력사무소에 나간다 (체력 -8)", stam: -8, hintKo: "당장 돈이 된다. 몸이 밑천이다", stampKo: "몸일 길을 골랐다", setFlags: ["c1r_labor", "c1r_chosen"], chron: "몸으로 버는 길을 골랐다",
          fx: function (s) { if ((s.stamina || 0) < 35) { men(s, -3); return "약도를 접어 넣었다. 지금 몸으로 새벽 다섯 시를 버틸 수 있을지, 그것부터 걱정이다. 그래도 당장 돈이 되는 건 이쪽이다. 정신 -3"; } return "약도를 접어 넣었다. 새벽 다섯 시, 봉고차. 일당은 그날 받는다. 몸이 버텨 주는 동안은."; } },
        { labelKo: "도배 팀 뒷일을 배운다 (일당은 반값)", lean: { s: 1 }, hintKo: "지금은 덜 번다. 손에 기술이 남는다", stampKo: "도배 길을 골랐다", setFlags: ["c1r_skill", "c1r_chosen"], chron: "기술을 배우는 길을 골랐다",
          fx: function (s) { if ((s.hygiene || 0) < 30) { men(s, -3); return "전화를 받은 사람이 말했다. \"남의 집 들어가는 일이라, 씻고는 와요.\" 일당은 인력사무소의 반. 대신 손에 남는 게 있단다. 정신 -3"; } return "전화를 받은 사람이 말했다. \"풀칠부터 해요. 석 달은 돈 생각 말고.\" 일당은 인력사무소의 반. 대신 손에 남는 게 있단다."; } },
        { labelKo: "물건을 떼다 판다 (밑천 ₩30,000)", reqCash: 30000, cash: -30000, lean: { s: -1 }, hintKo: "남으면 내 돈, 안 팔리면 내 짐", stampKo: "장사 길을 골랐다", setFlags: ["c1r_trade", "c1r_chosen"], chron: "장사하는 길을 골랐다",
          fx: function (s) { return (s.judgment || 0) >= 4 ? "삼만 원을 전단과 같이 안주머니에 넣었다. 새벽 네 시 도매시장. 뭘 떼느냐가 전부라는 것쯤은 안다. 남으면 내 돈, 안 팔리면 내 짐이다." : "삼만 원을 전단과 같이 안주머니에 넣었다. 새벽 네 시 도매시장. 뭘 떼야 팔리는지는 아직 모른다. 남으면 내 돈, 안 팔리면 내 짐이다."; } },
        { labelKo: "자활근로를 신청한다 (AP 2)", ap: 2, lean: { s: 2 }, hintKo: "적게 번다. 저녁에 공부할 수 있다", stampKo: "자활과 공부 길을 골랐다", setFlags: ["c1r_study", "c1r_chosen"], chron: "적게 벌고 공부하는 길을 골랐다",
          fx: function (s) { if ((s.mental || 0) < 35) { return "신청서를 받아 왔다. 하루 네 시간, 일당은 적다. 저녁엔 도서관에 갈 수 있다. 지금 머리로 글자가 들어올지는 모르겠다."; } return "신청서를 받아 왔다. 하루 네 시간, 일당은 적다. 대신 저녁이 빈다. 도서관은 아홉 시까지 연다."; } }
      ] },

    // ───────── 셋째 갈림길 (80일째) ─────────
    { id: "ch1r_core_fork3", must: true, act: 3, actTo: 4, minDay: 80, card: "terminal",
      when: function (s) { return (s.day || 0) <= 95 && !any(s, ["c1r_allin", "c1r_keep", "c1r_home"]); },
      titleKo: "터미널 시간표",
      descKo: function (s) {
        var r = inLane(s) ? routeOf(s) : "";
        var mid = r === "labor" ? "현장에서는 이제 내 이름을 부른다." : r === "skill" ? "칼질한 벽지 모서리가 이제 맞는다." : r === "trade" ? "단골이 내 좌판 앞에서 걸음을 늦춘다." : r === "study" ? "문제집 세 권의 모서리가 까매졌다." : "11월의 나라면 못 알아볼 하루를 산다.";
        var left = Math.max(1, 100 - (s.day || 80));
        return "버스 터미널 앞을 지나다 고향 가는 시간표를 봤다. " + mid + " 설이 " + left + "일 남았다. " + (calcNetWorth() < 300000 ? "없는 살림에 무리해서라도 한 칸 올라갈지" : "모은 돈으로 일을 넓혀 한 칸 올라갈지") + ", 지금 자리를 다질지, 아니면 여기서 접고 내려갈지.";
      },
      choices: [
        { labelKo: "모은 돈으로 일을 키운다 (정신 -4)", men: -4, lean: { s: -2 }, hintKo: "설 무렵 벌이가 크게 늘 수도, 빚을 떠안을 수도 있다", stampKo: "일을 키우기로 했다", setFlags: ["c1r_allin"], chron: "여든 날째, 일을 키우기로 했다",
          fx: function (s) { return calcNetWorth() < 300000 ? "쓸 만큼 모은 것도 없다. 그래서 더 무리해야 한다고 생각했다. 시간표 사진은 지웠다. 정신 -4" : "통장 잔액을 한 번 더 봤다. 여든 날 치 겨울이 거기 있다. 시간표 사진은 지웠다. 정신 -4"; } },
        { labelKo: "지금 자리를 지킨다", lean: { s: 2 }, hintKo: "크게 잃지 않는다. 천천히 쌓인다", stampKo: "자리를 지키기로 했다", setFlags: ["c1r_keep"], chron: "여든 날째, 지금 자리를 지키기로 했다",
          fx: function (s) { if (L("s", s) <= -3) { men(s, -3); return "지키기로 했다. 그런데 밤에 자꾸 계산기를 두드렸다. 그때 일을 키웠으면 지금쯤 어땠을까. 정신 -3"; } men(s, 3); return "지키기로 했다. 올라가는 것만 사는 게 아니라고, 버스가 떠나는 걸 보면서 생각했다. 정신 +3"; } },
        { labelKo: "고향 가는 버스표를 끊는다 (1장이 끝남)", lean: { t: 1 }, hintKo: "오늘 하루를 마치면 바로 결말", stampKo: "고향 가는 표를 끊었다", setFlags: ["c1r_home"], chron: "여든 날째, 고향 가는 버스표를 끊었다",
          fx: function (s) { s.c1EndNow = true; var d = s.debt || 0; return "창구에 이름을 말했다. 표는 생각보다 얇았다." + (d > 0 ? " 빚 " + fmtKRW(d) + "은 주소를 옮겨도 따라온다." : "") + " 짐은 가방 하나다. 오늘 하루를 마치면 이 도시에서의 이야기는 끝난다."; } }
      ] },

    // ───────── 길 밖 사람(회사·노점·고물상·아무 데도)의 마무리 ─────────
    { id: "ch1r_core_final_allin", must: true, act: 4, minDay: 104, card: "money",
      when: function (s) { return has(s, "c1r_allin") && !inLane(s); },
      titleKo: "키우기로 한 일",
      descKo: function (s) {
        var k = pathKo(s);
        return (k === "office" ? "정규직 전환 심사 공고가 붙었다. 자리는 하나. 가산점이 붙는 야간 실무 자격 과정이 있는데 수강료와 응시료가 사십만 원이다. 인터넷 강의로만 들으면 십오만 원. 떨어지면 수습 계약은 그달로 끝이다."
          : k === "stall" ? "옆 골목 포장마차가 자리를 내놨다. 수레째 넘기는 값이 팔십만 원. 둘이 한 수레에 매달릴지, 수레를 둘로 늘릴지. 설 대목이 코앞이다."
          : k === "scrap" ? "김 사장이 말했다. \"옆 동네 철거 현장 고철을 통째로 받을 수 있는데, 선금이 팔십이야. 네가 반 대면 반은 네 몫.\" 고철값은 다음 주에 어떻게 될지 모른다."
          : "인력사무소 소장이 조용히 불렀다. \"지방 현장 한 달짜리가 있어. 일당 세게. 대신 가면 한 달은 못 올라와.\" 안전화와 작업복, 차비, 비워 둘 방값 선납까지 사십만 원은 들고 가야 한다. 보름만 다녀오는 자리는 십오만 원이면 된다.");
      },
      choices: [
        { labelKo: "크게 넓힌다 (₩400,000, 체력 -15)", hintKo: "잃으면 ₩300,000을 더 메워야 한다", reqCash: 400000, cash: -400000, stam: -15, lean: { s: -2 },
          fx: function (s) { var b = Math.min(0.24, (s.judgment || 0) * 0.012) + Math.min(0.12, (s.reputation || 0) * 0.004) + ((s.mental || 0) >= 50 ? 0.08 : -0.05) + (has(s, "c1_contract_signed") ? 0.08 : 0) + (has(s, "c1r_core_trusted") ? 0.08 : 0) + (L("t", s) >= 3 ? 0.06 : 0);
            var why = coreWhy(s);
            if (rand() < p(0.2, b)) { cash(s, 1900000); setF(s, "c1r_core_win"); rep(3); if (typeof addChronicle === "function") addChronicle("키운 일이 자리를 잡았다"); var k = pathKo(s); return (k === "office" ? "자격증이 전환 심사에서 통했다. 정규직 첫 월급과 자격 수당, 밀린 수습 차액이 한꺼번에 들어왔다." : k === "stall" ? "수레 두 대가 설 대목을 탔다. 넣은 사십만 원이 몇 배로 돌아왔다." : k === "scrap" ? "고철값이 올랐다. 김 사장은 약속대로 반을 갈랐다." : "지방 현장 한 달을 채웠다. 방값도 밥값도 안 드니 일당이 그대로 모였다.") + " 그보다 큰 건 사람들이 나를 부르는 말이 바뀐 것이다. 넉 달 전엔 '거기'였다. 손이 좀 떨렸다. +₩1,900,000, 평판 +3" + why; }
            setF(s, "c1r_core_fall"); men(s, -12); var r = debtOrPay(s, 300000); if (typeof addChronicle === "function") addChronicle("키운 일이 엎어졌다"); var k2 = pathKo(s); return (k2 === "office" ? "심사 명단에 내 이름은 없었다. 수습 계약은 그달로 끝났다." : k2 === "stall" ? "설 전날 눈이 쏟아졌다. 수레 둘 다 재료가 그대로 남았다." : k2 === "scrap" ? "고철값이 일주일 만에 꺾였다. 받아 둔 고철은 산 값도 안 나왔다." : "현장이 보름 만에 멈췄다. 밀린 일당은 받지 못했다.") + " 넣은 사십만 원은 사라졌고, 메워야 할 돈이 더 남았다(" + r + "). 밤에 천장을 보며 여든 날째의 버스 시간표를 생각했다. 정신 -12" + why; } },
        { labelKo: "작게 시작한다 (₩150,000, 체력 -8)", reqCash: 150000, cash: -150000, stam: -8, lean: { s: -1 },
          fx: function (s) { var b = (s.judgment || 0) * 0.012 + (s.reputation || 0) * 0.004;
            if (rand() < p(0.4, b)) { cash(s, 520000); setF(s, "c1r_core_win"); return "작게 시작한 만큼만 돌아왔다. 십오만 원이 오십이만 원. 크게 넓혔으면 하는 생각을 사흘쯤 했다. 그래도 올라선 건 올라선 거다. +₩520,000"; }
            setF(s, "c1r_core_fall"); men(s, -6); return "작게 시작해서 작게 잃었다. 십오만 원. 잃은 돈보다, 넣을 때 확신이 없었다는 게 더 쓰렸다. 정신 -6"; } },
        { labelKo: "마지막에 발을 뺀다 (정신 -6, 평판 -2)", men: -6, rep: -2, lean: { s: 1 }, setFlags: ["c1r_keep", "c1r_core_steady"],
          fx: function (s) { s.storyFlags = (s.storyFlags || []).filter(function (f) { return f !== "c1r_allin"; }); return "하겠다고 해 놓고 못 하겠다고 했다. 상대는 \"그럴 수 있지\" 했지만 다음부터 나를 먼저 부르지는 않을 것이다. 돈은 그대로 있다. 정신 -6, 평판 -2"; } }
      ] },
    { id: "ch1r_core_final_keep", must: true, act: 4, minDay: 106, card: "housing",
      when: function (s) { return has(s, "c1r_keep") && !inLane(s) && !has(s, "c1r_core_steady"); },
      titleKo: "설이 지나고",
      descKo: "설이 지났다. 일을 키운 사람들 소식이 들린다. 누구는 올라갔고 누구는 연락이 끊겼다. 나는 같은 시간에 일어나 같은 길로 나간다. 통장 숫자는 천천히 오른다. 이 속도로 괜찮은 걸까.",
      choices: [
        { labelKo: "매달 넣는 적금을 든다 (₩100,000)", reqCash: 100000, cash: -100000, lean: { s: 1 }, setFlags: ["c1r_core_steady"],
          fx: function (s) { cred(s, 15); if ((s.cash || 0) < 50000) { men(s, -4); return "십만 원을 넣고 나니 이번 주가 빠듯하다. 창구 직원이 만기일을 적어 줬다. 내년 이맘때다. 신용 +15, 정신 -4"; } men(s, 4); return "십만 원짜리 적금 통장이 생겼다. 만기는 내년 이맘때. 그때도 여기 있겠다는 뜻이다. 신용 +15, 정신 +4"; } },
        { labelKo: "쉬는 날을 하루 정한다 (AP 2, ₩60,000)", ap: 2, reqCash: 60000, cash: -60000, lean: { s: 1, t: 1 }, setFlags: ["c1r_core_steady"],
          fx: function (s) { stam(s, 12); men(s, 6); return "일요일은 안 나가기로 했다. 하루 치 벌이 육만 원이 빠진다. 대신 처음으로 낮에 이불을 털었다. 체력 +12, 정신 +6, -₩60,000"; } },
        { labelKo: "이대로 더 조인다 (체력 -10)", stam: -10, lean: { t: -1 }, setFlags: ["c1r_core_steady"],
          fx: function (s) { cash(s, 120000); if ((s.stamina || 0) < 30) { setF(s, "c1r_core_worn"); men(s, -8); return "쉬는 날 없이 2주를 더 돌았다. 십이만 원이 더 모였다. 계단에서 무릎이 한 번 꺾였다. +₩120,000, 정신 -8"; } return "쉬는 날 없이 2주를 더 돌았다. 십이만 원이 더 모였다. 지키는 것도 일이다. +₩120,000"; } }
      ] },

    // ───────── 성향이 기운 사람에게만 오는 일 ─────────
    { id: "ch1r_core_lean_slick", act: 2, actTo: 4, minDay: 40, place: "cafe", card: "work",
      when: function (s) { return L("h", s) <= -3; },
      titleKo: "말이 통하는 사람",
      descKo: "카페 옆자리 남자가 명함을 밀었다. \"자네 얘기 들었어. 융통성 있다고.\" 납품 영수증의 숫자를 조금 올려 적어 주면 건당 오만 원. 돈은 그 자리에서 준단다. 소문이 어디서 났는지는 짐작이 간다.",
      choices: [
        { labelKo: "한 건만 해 준다 (정직 -2)", integ: -2,
          fx: function (s) { cash(s, 50000); setF(s, "c1r_core_slick_job"); return "숫자 하나를 고쳐 적었다. 오만 원이 봉투째 왔다. 남자가 내 이름과 번호를 수첩에 적었다. 그게 마음에 걸렸다. +₩50,000"; } },
        { labelKo: "명함만 받고 일어난다 (정신 -2)", men: -2,
          fx: function (s) { if (rand() < p(0.5, (s.judgment || 0) * 0.02)) { judg(s, 1); return "명함의 상호를 검색해 봤다. 작년에 같은 이름으로 벌금 기사가 있었다. 명함은 쓰레기통에 넣었다. 판단 +1"; } return "명함을 지갑에 넣었다. 버리지는 않았다. 버리지 않았다는 걸 내가 안다."; } },
        { labelKo: "그런 소문이 왜 났는지 묻는다 (AP 1)", ap: 1, lean: { h: 1 },
          fx: function (s) { rep(-1); men(s, -4); return "남자가 웃었다. \"시장 바닥이 좁아. 자네가 저울 눈금 얘기할 때 다들 들었지.\" 내가 한 일들이 내 이름보다 먼저 돌아다니고 있었다. 평판 -1, 정신 -4"; } }
      ] },
    { id: "ch1r_core_lean_slick_bill", must: true, act: 3, actTo: 4, minDay: 66, card: "legal", reqFlags: ["c1r_core_slick_job"],
      titleKo: "세무서 우편",
      descKo: "내 이름으로 우편이 왔다. '거래 사실 확인 요청.' 숫자를 고쳐 적어 준 그 영수증 사본이 붙어 있다. 필체는 내 것이다. 남자의 번호는 없는 번호가 됐다.",
      choices: [
        { labelKo: "가서 사실대로 말한다 (AP 3)", ap: 3, lean: { h: 2 },
          fx: function (s) { var fine = (s.reputation || 0) >= 20 ? 120000 : 150000; var r = debtOrPay(s, fine); cred(s, -15); return "받은 오만 원에 과태료가 붙었다(" + r + "). 담당자가 말했다. \"먼저 와서 말한 건 적어 둘게요.\" 조사는 그걸로 끝났다. 신용 -15"; } },
        { labelKo: "모르는 일이라고 답한다 (정직 -2)", integ: -2,
          fx: function (s) { var r = debtOrPay(s, 320000); cred(s, -45); men(s, -8); return "필적 감정까지는 가지 않았다. 그럴 필요가 없었다. 남자가 먼저 내 이름을 댔다. 과태료가 두 배가 됐다(" + r + "). 신용 -45, 정신 -8"; } },
        { labelKo: "답을 미룬다 (정신 -5)", men: -5,
          fx: function (s) { var r = debtOrPay(s, 230000); cred(s, -30); return "기한이 지나자 두 번째 우편이 왔다. 가산금이 붙어 있었다(" + r + "). 미룬다고 없어지는 종이가 아니었다. 신용 -30"; } }
      ] },
    { id: "ch1r_core_lean_honest", act: 2, actTo: 4, minDay: 42, place: "market", card: "market",
      when: function (s) { return L("h", s) >= 3; },
      titleKo: "가게 좀 봐 줘",
      descKo: "시장 건어물 가게 주인이 앞치마를 벗어 내밀었다. \"병원 좀 다녀올게. 두 시간만 봐 줘. 돈통은 저기.\" 나를 안 지 한 달도 안 됐다. 돈통에는 잠금장치가 없다.",
      choices: [
        { labelKo: "두 시간 가게를 본다 (AP 3)", ap: 3, lean: { h: 1, t: 1 },
          fx: function (s) { if (rand() < p(0.6, (s.judgment || 0) * 0.015)) { cash(s, 20000); rep(3); setF(s, "c1r_core_trusted"); return "멸치 두 봉지와 김 한 톳을 팔았다. 장부에 시각까지 적어 뒀다. 주인이 돌아와 장부를 보더니 이만 원을 쥐여 줬다. \"다음에도 부탁해.\" +₩20,000, 평판 +3"; } men(s, -5); return "거스름돈을 한 번 잘못 줬다. 삼천 원이 빈다. 내 주머니에서 채워 넣을까 하다가 그대로 말했다. 주인은 \"그럴 수 있지\" 했지만 장부를 두 번 셌다. 정신 -5"; } },
        { labelKo: "돈통은 가져가시라고 한다 (AP 3)", ap: 3, lean: { s: 1 },
          fx: function (s) { rep(1); cash(s, 10000); return "주인이 잠깐 나를 봤다. \"그래, 그게 서로 편하지.\" 손님 둘을 돌려보냈다. 거스름돈이 없어서. 주인이 만 원을 줬다. +₩10,000, 평판 +1"; } },
        { labelKo: "오늘은 일이 있다고 한다", lean: { t: -1 },
          fx: function (s) { if ((s.stamina || 0) < 40) { stam(s, 6); return "사실 일은 없었다. 몸이 무거웠을 뿐이다. 방에 가서 누웠다. 체력 +6"; } men(s, -3); return "사실 일은 없었다. 남의 돈통 앞에 서는 게 겁났을 뿐이다. 셔터 내려간 가게 앞을 지나며 그걸 알았다. 정신 -3"; } }
      ] },
    { id: "ch1r_core_lean_together", act: 2, actTo: 4, minDay: 44, place: "community", card: "community",
      when: function (s) { return L("t", s) >= 3; },
      titleKo: "부탁이 줄을 선다",
      descKo: "주민센터 앞에서 세 사람이 차례로 나를 잡았다. 서류 좀 봐 달라, 이삿짐 한 번만 들어 달라, 병원에 같이 가 달라. 다들 \"자네가 잘 들어준다길래\" 한다. 오늘 내 일도 밀려 있다.",
      choices: [
        { labelKo: "셋 다 들어준다 (AP 5, 체력 -12)", ap: 5, stam: -12, lean: { t: 2 },
          fx: function (s) { rep(4); setF(s, "c1r_core_people"); if ((s.stamina || 0) < 25) { men(s, -6); return "해가 졌다. 내 일은 하나도 못 했다. 세 사람이 고맙다고 한 말이 방에 누운 뒤에야 들렸다. 평판 +4, 정신 -6"; } men(s, 5); return "해가 졌다. 내 일은 하나도 못 했다. 이삿짐 주인이 귤 한 봉지를 줬고, 병원 간 할아버지는 내 번호를 받아 적었다. 평판 +4, 정신 +5"; } },
        { labelKo: "하나만 고른다 (AP 2)", ap: 2, lean: { t: 1 },
          fx: function (s) { rep(1); setF(s, "c1r_core_people"); if (rand() < 0.4) { men(s, -4); return "서류를 봐 줬다. 나머지 두 사람은 \"바쁜가 보네\" 하고 갔다. 그 말투가 종일 남았다. 평판 +1, 정신 -4"; } return "병원에 같이 갔다. 대기실에서 할아버지가 젊을 때 얘기를 했다. 나머지 둘은 다른 사람을 찾았다. 평판 +1"; } },
        { labelKo: "오늘은 안 된다고 한다 (정신 -3)", men: -3, lean: { t: -1 },
          fx: function (s) { return "\"오늘은 제 일이 있어서요.\" 처음 해 본 말이다. 아무도 화내지 않았다. 그게 더 이상했다. 내 일은 다 했다."; } }
      ] },
    { id: "ch1r_core_lean_alone", act: 3, actTo: 4, minDay: 68, place: "home", card: "health",
      when: function (s) { return L("t", s) <= -2 && s.housingId !== "street_box"; },
      titleKo: "열이 나는 밤",
      descKo: "새벽 두 시, 이가 딱딱 부딪친다. 체온계는 없다. 이마가 뜨겁다. 휴대폰 연락처를 내렸다 올렸다. 이 시간에 전화해도 되는 이름이 없다. 그렇게 살기로 한 건 나다.",
      choices: [
        { labelKo: "혼자 응급실에 간다 (₩45,000)", reqCash: 45000, cash: -45000, lean: { s: 1 },
          fx: function (s) { stam(s, 10); men(s, -4); return "택시를 타고 갔다. 보호자 칸은 비워 뒀다. 수액을 맞고 새벽 다섯 시에 걸어 나왔다. 사만 오천 원. 체력 +10, 정신 -4"; } },
        { labelKo: "옆방 문을 두드린다 (정신 -5)", men: -5, lean: { t: 2 },
          fx: function (s) { if (rand() < p(0.55, (s.reputation || 0) * 0.008)) { stam(s, 8); men(s, 9); return "옆방 사람이 눈을 비비며 나왔다. 말없이 해열제 두 알과 물을 줬다. 이름도 모르는 사람이다. 아침에 문 앞에 죽이 있었다. 체력 +8, 정신 +9"; } stam(s, -6); return "한참 두드렸지만 안에서 기척만 났다. 문은 안 열렸다. 내가 그 사람 문 두드리는 소리에 나가 본 적이 있었던가. 체력 -6"; } },
        { labelKo: "이불을 뒤집어쓰고 버틴다 (체력 -14)", stam: -14, lean: { t: -1 },
          fx: function (s) { if ((s.stamina || 0) < 20) { setF(s, "c1r_core_worn"); men(s, -8); return "사흘을 누워 있었다. 일은 다 놓쳤다. 나흘째에 겨우 물을 끓였다. 아무도 몰랐다는 게, 편한 건지 무서운 건지. 정신 -8"; } return "아침에 열이 내렸다. 땀에 젖은 이불을 널었다. 혼자서도 됐다. 이번에는."; } }
      ] },
    { id: "ch1r_core_lean_risk", act: 2, actTo: 4, minDay: 48, place: "bank", card: "money",
      when: function (s) { return L("s", s) <= -3; },
      titleKo: "대리점 설명회",
      descKo: "은행 앞에서 전단을 받았다. '소자본 창업 설명회. 가맹비 삼십만 원에 물건은 본사가 대 줌, 석 달이면 본전.' 단상 위 사람은 내 또래다. 손목시계가 번쩍인다. 오늘 계약하면 가맹비 반값이란다.",
      choices: [
        { labelKo: "오늘 계약한다 (₩150,000)", reqCash: 150000, cash: -150000, lean: { s: -2 },
          fx: function (s) { var r = debtOrPay(s, 120000); men(s, -8); return "물건은 왔다. 상자 가득 이름 모를 건강 팔찌. 팔 곳은 내가 찾아야 했고, '추가 물량 의무 구매' 조항이 계약서 뒷장에 있었다(" + r + "). 본사 전화는 통화 중이다. 정신 -8"; } },
        { labelKo: "계약서를 집에 가져가 읽는다 (AP 2)", ap: 2, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.5, (s.judgment || 0) * 0.025 + ((s.knowledge && s.knowledge.economy) || 0) * 0.02)) { judg(s, 2); return "뒷장에 '추가 물량 의무 구매'가 작은 글씨로 있었다. 다음 날 설명회장은 비어 있었다. 판단 +2"; } men(s, -3); return "세 번 읽어도 뭐가 문제인지 모르겠다. 모르겠어서 안 했다. 석 달 뒤 누가 본전을 뽑았는지는 영영 모를 것이다. 정신 -3"; } },
        { labelKo: "단상 위 사람에게 장부를 보자고 한다", lean: { h: 1 },
          fx: function (s) { if ((s.reputation || 0) >= 20) { rep(1); return "\"실제 매출 장부 좀 볼 수 있어요?\" 뒤에 앉은 두 사람이 따라 일어났다. 단상 위 사람이 \"다음 순서가 있어서\" 하며 마이크를 껐다. 평판 +1"; } men(s, -4); return "\"실제 매출 장부 좀 볼 수 있어요?\" 진행 요원 둘이 양옆에 섰다. \"다른 분들께 방해됩니다.\" 밖으로 밀려 나왔다. 정신 -4"; } }
      ] },
    { id: "ch1r_core_lean_safe", act: 3, actTo: 4, minDay: 64, place: "bank", card: "bank",
      when: function (s) { return L("s", s) >= 4; },
      titleKo: "봉투 다섯 개",
      descKo: "돈이 생기면 봉투 다섯 개에 나눠 넣는다. 방값, 밥, 차비, 비상금, 엄마. 창구 직원이 비상금 봉투를 보더니 말했다. \"이거 석 달만 묶어 두시면 이자가 붙어요. 대신 중간에 못 빼요.\"",
      choices: [
        { labelKo: "비상금을 묶는다 (₩100,000)", reqCash: 100000, cash: -100000, setFlags: ["c1r_core_locked"], lean: { s: 1 },
          msgKo: "통장에 '만기 4월'이 찍혔다. 봉투 하나가 비었다. 그 봉투가 빈 채로 석 달을 가야 한다. 급한 일이 없기만 바란다." },
        { labelKo: "봉투 그대로 둔다", lean: { s: 1 },
          fx: function (s) { if (rand() < 0.35) { cash(s, -Math.min(s.cash || 0, 20000)); men(s, -3); return "봉투째 들고 다니다 차비 봉투와 헷갈렸다. 이만 원이 어디로 샜는지 모르겠다. -₩20,000, 정신 -3"; } men(s, 2); return "봉투는 봉투대로 둔다. 손으로 두께를 만져 볼 수 있는 돈이 나는 아직 좋다. 정신 +2"; } },
        { labelKo: "비상금으로 겨울 이불을 산다 (₩38,000)", reqCash: 38000, cash: -38000, lean: { s: -1 },
          fx: function (s) { stam(s, 8); men(s, 5); return "비상금은 급할 때 쓰는 돈이다. 밤마다 추워서 깨는 것도 급한 일이라고 정했다. 솜이불이 생각보다 무겁다. 체력 +8, 정신 +5"; } }
      ] },
    { id: "ch1r_core_locked_need", must: true, act: 4, minDay: 96, card: "money", reqFlags: ["c1r_core_locked"],
      titleKo: "묶인 십만 원",
      descKo: "급한 돈이 필요한 날이 왔다. 휴대폰 액정이 나갔다. 일 연락이 전부 이 전화로 온다. 수리비 구만 원. 비상금 십만 원은 4월까지 묶여 있다. 깨면 이자는 없고 수수료가 붙는다.",
      choices: [
        { labelKo: "적금을 깬다 (수수료 ₩5,000)",
          fx: function (s) { cash(s, 5000); cred(s, -5); if (L("s", s) >= 5) { men(s, -4); return "구만 오천 원을 돌려받아 구만 원을 냈다. 석 달 묶겠다던 돈이 한 달 만에 액정이 됐다. 끝까지 못 지킨 게 며칠 마음에 걸렸다. +₩5,000, 신용 -5, 정신 -4"; } return "구만 오천 원을 돌려받아 구만 원을 냈다. 석 달 묶겠다던 돈이 한 달 만에 액정이 됐다. 비상금은 원래 이러라고 있는 거라고 생각하기로 했다. +₩5,000, 신용 -5"; } },
        { labelKo: "가진 돈으로 고친다 (₩90,000)", reqCash: 90000, cash: -90000, lean: { s: 1 },
          fx: function (s) { cred(s, 10); men(s, -3); return "이번 주 밥 봉투와 차비 봉투를 털었다. 묶은 돈은 그대로다. 창구 직원이 \"만기 채우시면 다음 상품 금리가 달라져요\" 했다. 신용 +10, 정신 -3"; } },
        { labelKo: "금 간 채로 쓴다 (정신 -4)", men: -4,
          fx: function (s) { if (rand() < 0.5) { var k = Math.min(s.cash || 0, 70000); cash(s, -k); if (k < 70000) { rep(-3); return "터치가 안 먹어 일 연락을 한 번 놓쳤다. 하루 치 벌이가 날아갔고, 연락 안 되는 사람이라는 말이 돌았다." + (k ? " -" + fmtKRW(k) + "," : "") + " 평판 -3, 정신 -4"; } return "터치가 안 먹어 일 연락을 한 번 놓쳤다. 하루 치 벌이가 날아갔다. -₩70,000, 정신 -4"; } return "화면 왼쪽 반으로만 문자를 읽는다. 불편하지만 연락은 받았다. 정신 -4"; } }
      ] }
  );

  // ───────── 새 결말 21개 (기존 6개와 합쳐 27개). 숫자가 클수록 먼저 본다. 기존: 거리 100, 빚 90(길에서 넘어진 결말 91 이 먼저), 동수 75, 혼자 70, 내 방 60, 얹혀사는 봄 10 ─────────
  var nw = function () { return typeof calcNetWorth === "function" ? calcNetWorth() : 0; };
  var momOk = function (s) { return any(s, ["c1_told_mom", "c1_mom_visited", "c1_mom_cared", "c1_a4_mom_visit", "c1_mom_home_with_me"]); };
  // 길 결말의 제목·글은 길 파일이 갈래(a/b)에 맞춰 준다(CH1.routeEpi.<길>.<win|fall|steady>(s) → { titleKo, epiKo }). 없으면 아래 기본 글.
  var repi = function (r, k, s) { try { var x = (CH1.routeEpi || {})[r]; x = x && x[k] && x[k](s); return x || null; } catch (_) { return null; } };
  // 길 결말이 빚 결말보다 먼저 고르게 됐으니, 큰 빚은 결말 글 끝에 한 줄로 말한다(비평 4회 1·3번)
  // 길마다 다른 빚 한 줄. 순자산이 마이너스면 '2장' 없이, 이긴 결말이 빚을 아는 말로 끝나게(비평 5회 1·2번)
  var DEBT_LINE = {
    labor: ["남은 빚 {d}은 작업 수첩 맨 뒷장에 적어 두었다. 일당 받는 날마다 한 줄씩 지운다.", "그래도 남은 빚 {d}이 모은 것보다 크다. 다음 일당은 이자부터 나간다."],
    skill: ["남은 빚 {d}은 공구 가방 안주머니의 쪽지에 적혀 있다. 일감 하나 끝날 때마다 그 숫자를 고쳐 쓴다.", "그래도 남은 빚 {d}이 모은 것보다 크다. 일감을 받을 때마다 이자 날짜가 먼저 떠오른다."],
    trade: ["남은 빚 {d}은 장부 맨 뒷장에 따로 적었다. 장사 장부와 섞지 않는다.", "그래도 남은 빚 {d}이 모은 것보다 크다. 물건을 떼기 전에 이자 날짜부터 센다."],
    study: ["남은 빚 {d}은 문제집 표지 안쪽에 적어 두었다. 틀린 문제처럼 하나씩 지운다.", "그래도 남은 빚 {d}이 모은 것보다 크다. 급여가 들어오면 이자부터 빠져나간다."],
    core: ["남은 빚 {d}은 달력 맨 아래 칸에 적어 두었다. 갚을 날짜부터 다시 센다.", "그래도 남은 빚 {d}이 모은 것보다 크다. 다음 걸음은 그 숫자부터 줄이는 일이다."]
  };
  var debtLine = function (s, t, r) { var d = s.debt || 0; if (d < 300000 || (t && t.indexOf(fmtKRW(d)) >= 0)) return ""; var l = DEBT_LINE[r] || DEBT_LINE.core; return " " + l[nw() < 0 ? 1 : 0].replace("{d}", fmtKRW(d)); };
  // 결말 글에 빚 한 줄을 붙이되, 마지막 '2장은 …' 맺음말이 있으면 그 앞에 넣는다
  var withDebt = function (t, line) { if (!line) return t; var k = t.lastIndexOf(" 2장은 "); return k >= 0 ? t.slice(0, k) + line + t.slice(k) : t + line; };
  // 이겼는데 순자산이 크게 마이너스면 제목에 작은 꼬리를 단다
  var winTitle = function (t, kind) { return kind === "win" && nw() < -2000000 ? t + "\u00a0(빚을\u00a0안고)" : t; };
  var withEpi = function (e) {
    if (/^c1end_(core_win|core_fall|steady)$/.test(e.id)) { var b0 = e.epiKo, t0 = e.titleKo; if (e.id === "c1end_core_win") e.titleFn = function () { return winTitle(t0, "win"); }; e.epiKo = function (s) { var t = typeof b0 === "function" ? b0(s) : b0; return withDebt(t, debtLine(s, t, "core")); }; return e; }
    var m = /^c1end_(labor|skill|trade|study)_(win|fall|steady)$/.exec(e.id); if (!m) return e;
    var base = e.epiKo, title = e.titleKo;
    e.titleFn = function (s) { var x = repi(m[1], m[2], s); return winTitle((x && x.titleKo) || title, m[2]); };
    e.epiKo = function (s) { var x = repi(m[1], m[2], s); var t = (x && x.epiKo) || (typeof base === "function" ? base(s) : base); return withDebt(t, debtLine(s, t, m[1])); };
    return e;
  };

  // 결말 글 끝에 붙는 '내가 고른 길' 한 줄. 길 전용 결말이 아닌 결말(빚·내 방·동수·귀향 …)에서도 고른 길과 그 길의 끝이 보이게 한다.
  var ROUTE_KO = { labor: "몸일", skill: "도배", trade: "장사", study: "자활과 공부" };
  CH1.routeTailKo = function (s, end) {
    var r = routeOf(s);
    if (!r || !end || new RegExp("_" + r + "_").test(end.id)) return "";
    var name = r === "skill" && has(s, "c1r_skill_b") ? "타일" : ROUTE_KO[r];
    var st = has(s, "c1r_" + r + "_win") ? "win" : has(s, "c1r_" + r + "_fall") ? "fall" : has(s, "c1r_" + r + "_steady") ? "steady" : has(s, "c1r_" + r + "_left") ? "left" : inLane(s) ? "lane" : "early";
    // 마지막 판까지 간 사람: 그 길 결말의 제목과 첫 문장(갈래 a/b 에 맞는 글을 길 파일이 준다)
    if (st === "win" || st === "fall" || st === "steady") {
      var x = repi(r, st, s);
      if (x && x.titleKo && x.epiKo) { var m = /^[\s\S]*?[.?!]["”']?(?=\s|$)/.exec(x.epiKo); return "\n\n[" + name + " 길] " + x.titleKo + ": " + (m ? m[0] : x.epiKo); }
    }
    var T = {
      labor: { win: "새벽 현장에서 이제는 내가 사람을 챙긴다.", fall: "올라가려던 자리에서는 미끄러졌지만, 현장 읽는 눈은 남았다.", steady: "현장에서는 여전히 내 이름을 먼저 부른다.", left: "봉고차에서는 내렸다. 안전화는 아직 신발장에 있다.", lane: "손바닥에는 현장에서 얻은 굳은살이 남았다.", early: "열흘째에 고른 새벽 봉고차가 이 겨울의 시작이었다." },
      skill: { win: "이제는 내 이름으로 일을 받는다.", fall: "내 이름으로 받은 일은 물어 줬지만, 손에 익은 기술은 그대로다.", steady: "팀 명단에는 이제 '보조' 대신 내 이름이 적힌다.", left: "도배 팀은 그만뒀다. 집 벽지 들뜬 데는 지금도 내가 붙인다.", lane: has(s, "c1r_skill_b") ? "가방 맨 밑에는 타일 커터가 들어 있다." : "가방 맨 밑에는 도배 칼이 들어 있다.", early: "열흘째에 풀통을 들기로 한 게 이 겨울의 시작이었다." },
      trade: { win: "설 대목은 내 편이었다.", fall: "설 대목에 뗀 물건이 아직 남았다.", steady: has(s, "c1r_trade_b") ? "보따리 카트는 지금도 역 앞 골목을 돈다." : "시장 안 그 자리에는 지금도 내 좌판이 선다.", left: "좌판은 접었다. 값을 부르는 목소리는 남았다.", lane: "거스름돈을 세는 손은 11월보다 두 배 빠르다.", early: "열흘째에 삼만 원으로 물건을 뗀 게 이 겨울의 시작이었다." },
      study: { win: "휴대폰에는 합격 문자가 저장돼 있다.", fall: "문제집은 다시 첫 장으로 돌아갔다.", steady: "형광 조끼와 도서관 창가 자리는 그대로다.", left: "문제집은 덮었다. 조끼를 입던 아침은 몸이 기억한다.", lane: "가방에는 모서리가 까매진 문제집이 있다.", early: "열흘째에 낸 자활근로 신청서가 이 겨울의 시작이었다." }
    };
    return "\n\n[" + name + " 길] " + T[r][st];
  };

  CH1.endings = (CH1.endings || []).concat([
    { id: "c1end_home_proud", priority: 107, titleKo: "봉투를 들고 내려가는 길", card: "terminal",
      when: function (s) { return has(s, "c1r_home") && nw() >= 2000000; },
      epiKo: function (s) { return "버스 선반에 가방을 올리고, 안주머니의 봉투를 한 번 더 만졌다. 여든 날 동안 모은 " + fmtKRW(nw()) + ". 도망치듯 내려가는 게 아니라는 걸 그 두께가 말해 준다. 터미널에서 뭐라고 첫마디를 뗄지는 세 시간 동안 정하면 된다. 다시 올라올지 말지도."; } },
    { id: "c1end_home_mom", priority: 106, titleKo: "엄마 밥상", card: "parents",
      when: function (s) { return has(s, "c1r_home") && momOk(s); },
      epiKo: "터미널에 엄마가 나와 있었다. 아무것도 묻지 않고 가방부터 받아 들었다. 저녁상에 김치찌개와 계란말이가 올랐다. 여든 날의 겨울은 한 숟갈씩 말하면 된다. 2장은 고향 집 작은방에서, 다시 올라갈지 말지를 정하는 데서 시작한다." },
    { id: "c1end_home_quiet", priority: 105, titleKo: "말 없는 막차", card: "terminal",
      when: function (s) { return has(s, "c1r_home"); },
      epiKo: "간다는 말은 아무에게도 안 했다. 막차 창에 내 얼굴이 비쳤다. 고향 정류장은 불이 꺼져 있었고, 집 앞에서 한참 초인종을 못 눌렀다. 그동안 무슨 일이 있었는지부터 말해야 한다. 그 초인종을 누르는 데서 다음 이야기가 열린다." },
    { id: "c1end_body", priority: 95, titleKo: "병원 침대에서", card: "health",
      when: function (s) { return (any(s, ["c1r_core_worn", "c1r_labor_worn", "c1_health_ignored"]) && (s.stamina || 0) < 40) || (s.stamina || 0) < 15; },
      epiKo: "120일째는 병원 6인실에서 맞았다. 의사는 '과로'라고 적었다. 겨울 내내 몸을 통장처럼 꺼내 썼다. 잔고가 바닥난 줄은 몰랐다. 창밖에 목련 봉오리가 올라온다. 퇴원하는 날에는 천천히 걷는 법부터 다시 배워야 한다." },
    { id: "c1end_skill_fall", priority: 91, titleKo: "다시 풀통 앞", card: "work",
      when: function (s) { return has(s, "c1r_skill_fall"); },
      epiKo: "내 이름으로 받은 일은 내 이름으로 물어 줬다. 다시 팀 막내 자리로 돌아와 풀을 갠다. 손은 그대로 남았다. 벽지 모서리는 여전히 맞는다. 잃은 건 돈과 넉살이고, 기술은 누가 가져가지 못했다. 이번엔 서두르지 않기로 한다." },
    { id: "c1end_trade_fall", priority: 91, titleKo: "창고의 상자들", card: "market",
      when: function (s) { return has(s, "c1r_trade_fall"); },
      epiKo: function (s) { return "설이 지나고도 상자가 스물두 개 남았다. 대목은 왔는데 내 좌판 앞은 아니었다. 외상 장부에 내 이름이 빨간 줄로 적혔다." + ((s.debt || 0) > 0 ? " 갚을 돈은 " + fmtKRW(s.debt) + "." : "") + " 그래도 도매상 아주머니는 전화를 받는다. 2장은 남은 상자를 하나씩 비우는 일부터 시작한다."; } },
    { id: "c1end_study_fall", priority: 91, titleKo: "석 달 뒤 접수", card: "library",
      when: function (s) { return has(s, "c1r_study_fall"); },
      epiKo: "명단에 내 번호는 없었다. 다음 접수는 석 달 뒤다. 문제집 세 권을 다시 처음부터 편다. 틀린 문제에 표시가 이미 되어 있다는 게 지난번과 다른 점이다. 도서관 창가 자리는 내일도 아홉 시에 열린다." },
    { id: "c1end_labor_fall", priority: 91, titleKo: "할부 고지서", card: "money",
      when: function (s) { return has(s, "c1r_labor_fall"); },
      epiKo: "일을 키우려던 자리에 고지서가 남았다. 일감은 약속만큼 오지 않았고, 사람들은 일당 주는 데로 갔다. 다시 새벽 봉고차 맨 뒷자리다. 다른 점은 이제 현장이 어떻게 돌아가는지 안다는 것이다. 2장은 갚을 달력과 함께 시작한다." },
    { id: "c1end_core_fall", priority: 91, titleKo: "무리수", card: "crisis_cold",
      when: function (s) { return has(s, "c1r_core_fall"); },
      epiKo: "넣은 것은 돌아오지 않았다. 여든 날을 모은 것이 스무 날 만에 줄었다. 그래도 길바닥으로 돌아가지는 않았다. 처음 이 도시에 왔을 때는 넣을 것조차 없었다. 한 번 크게 틀려 본 사람이 됐다." },
    { id: "c1end_slick", priority: 88, titleKo: "요령의 값", card: "money",
      when: function (s) { return L("h", s) <= -5 && nw() >= 1500000; },
      epiKo: "통장은 11월과 비교도 안 된다. 눈금을 읽는 법, 말을 돌리는 법, 빈틈을 찾는 법을 배웠다. 그런데 시장을 지나면 사람들이 돈통을 한 번 더 본다. 번 돈은 내 것이고, 그 눈길도 내 것이다. 돈은 있고 믿어 주는 사람은 없다." },
    { id: "c1end_skill_win", priority: 86, titleKo: "내 이름의 견적서", card: "work",
      when: function (s) { return has(s, "c1r_skill_win"); },
      epiKo: "견적서 맨 아래 '시공자' 칸에 내 이름을 적었다. 석 달 전엔 풀통을 들고 따라다녔다. 손끝이 벽을 읽는다. 일이 들어오고, 일이 나를 찾는다. 2장은 연장 가방 하나와 내 이름으로 받은 첫 공사에서 시작한다." },
    { id: "c1end_trade_win", priority: 86, titleKo: "가게 열쇠", card: "market",
      when: function (s) { return has(s, "c1r_trade_win"); },
      epiKo: "셔터 열쇠가 주머니에서 짤랑거린다. 두 평 반. 간판은 아직 없다. 역 앞 바닥에 보자기를 펴던 게 지난 11월이다. 외상 장부 첫 장에 내 이름이 '사장'으로 적혔다. 내일 아침엔 내 손으로 셔터를 올린다." },
    { id: "c1end_study_win", priority: 86, titleKo: "합격 문자", card: "exam",
      when: function (s) { return has(s, "c1r_study_win"); },
      epiKo: "문자는 오전 열 시 정각에 왔다. '최종 합격을 축하드립니다.' 형광 조끼를 반납하는 날, 어르신들이 박수를 쳤다. 도서관 창가 자리에는 이제 다른 사람이 앉는다. 2장은 사원증 줄을 목에 거는 첫 출근에서 시작한다." },
    { id: "c1end_labor_win", priority: 86, titleKo: "내가 부르는 이름들", card: "work",
      when: function (s) { return has(s, "c1r_labor_win"); },
      epiKo: "새벽 다섯 시, 이제는 내가 이름을 부른다. 처음엔 봉고차 맨 뒷자리에서 불리기를 기다렸다. 무릎은 좀 시큰하지만 오늘 일할 사람 여섯의 일당이 내 수첩에 있다. 수첩이 생각보다 무겁다." },
    { id: "c1end_core_win", priority: 84, titleKo: "한 칸 위", card: "office",
      when: function (s) { return has(s, "c1r_core_win"); },
      epiKo: "여든 날째에 키운 일이 자리를 잡았다. 대단한 자리는 아니다. 딱 한 칸 위다. 그런데 한 칸 위에서 보니 11월에 박스를 펴던 자리가 보인다. 거기서 여기까지 걸어온 길도. 2장은 한 칸 위에서, 다음 칸을 올려다보며 시작한다." },
    { id: "c1end_people", priority: 65, titleKo: "사람 부자", card: "community",
      when: function (s) { return L("t", s) >= 6 && !has(s, "c1_lease_signed"); },
      epiKo: "내 이름의 방은 아직 없다. 대신 휴대폰에 이름이 서른 개 늘었다. 이삿짐 들어 준 집, 병원 같이 간 할아버지, 시장 건어물 가게. 밥 먹었냐고 묻는 사람이 하루에 셋은 된다. 가진 건 없고 아는 사람은 많다." },
    // 길을 지킨 사람의 결말 넷: '내 이름의 방'(60)·'혼자 우뚝'(70)·'동수'(75)보다 먼저 본다(고른 길이 결말에 보이게)
    { id: "c1end_labor_steady", priority: 76, titleKo: "먼저 불리는 이름", card: "work",
      when: function (s) { return has(s, "c1r_labor_steady"); },
      epiKo: function (s) { return "일을 키우지는 않았다. 대신 새벽마다 내 이름이 먼저 불린다. 일당은 그대로인데 쉬는 날이 줄었다." + (has(s, "c1_lease_signed") ? " 퇴근하면 내 이름으로 계약한 방의 불을 켠다." : " 방은 아직 고시원이다.") + " 몸으로 버는 돈은 몸이 버티는 만큼만 온다는 걸 안다. 2장은 그 몸을 얼마나 아껴 쓸지에서 시작한다."; } },
    { id: "c1end_skill_steady", priority: 76, titleKo: "모서리가 맞는 벽", card: "work",
      when: function (s) { return has(s, "c1r_skill_steady"); },
      epiKo: function (s) { return "내 이름으로 일을 받지는 않았다. 팀에 남아 하루에 벽 네 면을 바른다. 모서리가 맞고, 무늬가 이어진다. 누가 봐도 초보 손은 아니다." + (has(s, "c1_lease_signed") ? " 새로 계약한 내 방 벽지도 내가 발랐다." : "") + " 일당은 천천히 오른다. 서두르지 않은 손이 오래 간다고, 반장이 그랬다."; } },
    { id: "c1end_trade_steady", priority: 76, titleKo: "같은 자리, 같은 시간", card: "market",
      when: function (s) { return has(s, "c1r_trade_steady"); },
      epiKo: function (s) { return (has(s, "c1r_trade_b") ? "가게는 얻지 않았다. 같은 시간에 카트를 끌고 같은 골목을 돈다. 단골 일곱이 요일을 맞춰 기다린다." : "가게는 얻지 않았다. 같은 자리에 같은 시간에 좌판을 편다. 단골 일곱이 요일을 맞춰 온다.") + " 크게 남는 날은 없고, 못 파는 날도 없다." + (has(s, "c1_lease_signed") ? " 남은 물건은 이제 내 방에 쌓는다." : "") + " 2장은 이 장사를 언제까지 이 크기로 둘지에서 시작한다."; } },
    { id: "c1end_study_steady", priority: 76, titleKo: "창가 자리", card: "library",
      when: function (s) { return has(s, "c1r_study_steady"); },
      epiKo: function (s) { return "시험은 다음으로 미뤘다. 아침엔 형광 조끼를 입고, 저녁엔 도서관 창가에 앉는다. 통장은 얇지만 줄지는 않는다." + (has(s, "c1_lease_signed") ? " 책은 이제 내 방 책상에 편다." : "") + " 문제집 틀린 문제가 한 장에 둘로 줄었다. 느린 건 맞다. 멈춘 건 아니다."; } },
    { id: "c1end_steady", priority: 58, titleKo: "느린 통장", card: "housing",
      when: function (s) { return has(s, "c1r_core_steady") && !has(s, "c1_lease_signed") && nw() >= 500000; },
      epiKo: "크게 벌인 것도, 크게 잃은 것도 없다. 같은 시간에 일어나 같은 길로 나갔다. 그런 날이 백스무 번 쌓였다. 내 이름의 방은 아직이지만, 매달 같은 날 같은 돈이 들어온다. 느려도 뒤로 가지는 않는다." }
  ].map(withEpi));
})();
