// 인생 모드 1장 · 인생 길 「장사」(c1r_trade). 새벽 도매시장에서 물건을 떼다 역 앞 좌판에서 판다
// 새 인물: 문 여사(도매 '문 상회' 아주머니, 외상을 줄지 말지 보는 사람), 석 씨(역 앞 장갑 좌판 터줏대감)
// 둘째 갈림길: c1r_trade_a(시장 안 한 평 좌판, 단골) / c1r_trade_b(보따리 + 중고 거래 앱) / c1r_trade_left(접음)
// 새 플래그(모두 이 파일 안에서 읽는다): c1r_trade_eye ledger stock moon bgrade seok_ok seok_feud outline regular cheated
//   sellout paid owe a_reg a_retry a_noguild a_cash a_book a_card b_honest b_puff b_deal b_unreg b_retry fake
//   war_held refund_ok moon_kept moon_lost winterstock plan preorder loan wrap tent / 결말: c1r_trade_win fall steady (went_loan went_credit 은 결말 글이 읽는다)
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
  void hyg; void tr; void addKn; void cred;
  var L = function (k, s) { return typeof leanOf === "function" ? leanOf(k, s) : 0; };
  var unF = function (s, f) { s.storyFlags = (s.storyFlags || []).filter(function (x) { return x !== f; }); };
  var chron = function (t) { if (typeof addChronicle === "function") addChronicle(t); };
  var T = function (s) { return has(s, "c1r_trade"); };
  var lane = function (s) { return T(s) && has(s, "c1r_lane") && (has(s, "c1r_trade_a") || has(s, "c1r_trade_b")); };
  var started = function (s) { return T(s) && (s.seenEvents || []).indexOf("ch1r_trade_first_dawn") >= 0; }; // 첫날 카드보다 먼저 뜨지 않게
  // 그날 날씨는 날짜로 정해진다(카드 글과 결과가 같은 날씨를 본다)
  var wx = function (s) { var k = ((s.day || 1) * 37 + 11) % 10; return k < 4 ? "cold" : k < 6 ? "rain" : "mild"; };
  var wxKo = function (s) { var w = wx(s); return w === "cold" ? "영하 9도, 바람" : w === "rain" ? "오후부터 비" : "영상 4도, 맑음"; };
  // 하루 장사 셈: n개를 개당 price 에 내놓고 rate 만큼 판다. 판 돈을 넣고 '판 돈·뗀 값·남긴 돈·재고'를 글로 돌려준다.
  var sell = function (s, what, cost, n, price, rate) { var r = Math.max(0, Math.min(1, rate)), k = Math.round(n * r), got = k * price, net = got - cost; cash(s, got); return what + " " + n + "개 중 " + k + "개 팔림. 판 돈 " + fmtKRW(got) + ", 뗀 값 " + fmtKRW(cost) + (net >= 0 ? ", 남긴 돈 +" : ", 밑진 돈 -") + fmtKRW(Math.abs(net)) + (k < n ? ", 재고 " + (n - k) + "개." : ", 완판."); };
  // 쌓은 것: 뭘 뗄지 보는 눈·장부·단골·약속을 지킨 기록. 지름길은 거꾸로 깎는다.
  var GOOD = ["c1r_trade_eye", "c1r_trade_ledger", "c1r_trade_regular", "c1r_trade_sellout", "c1r_trade_paid", "c1r_trade_a_book", "c1r_trade_a_card", "c1r_trade_b_honest", "c1r_trade_war_held", "c1r_trade_refund_ok", "c1r_trade_moon_kept", "c1r_trade_plan", "c1r_trade_preorder", "c1r_trade_winterstock", "c1r_trade_wrap", "c1r_trade_tent"];
  var BAD = ["c1r_trade_outline", "c1r_trade_cheated", "c1r_trade_fake", "c1r_trade_b_puff", "c1r_trade_b_unreg", "c1r_trade_a_cash", "c1r_trade_moon_lost", "c1r_trade_owe"];
  var NAME = { c1r_trade_eye: "날씨 보고 떼는 눈", c1r_trade_ledger: "재고 공책", c1r_trade_regular: "월요일 병동 주문", c1r_trade_sellout: "첫 완판", c1r_trade_paid: "외상 날짜 지킨 일", c1r_trade_a_book: "단골 공책", c1r_trade_a_card: "카드 단말기", c1r_trade_b_honest: "정직한 후기", c1r_trade_war_held: "트럭 앞에서 지킨 단골", c1r_trade_refund_ok: "확실한 환불", c1r_trade_moon_kept: "문 여사의 믿음", c1r_trade_plan: "설 물량 계산", c1r_trade_preorder: "미리 잡은 물량", c1r_trade_winterstock: "미리 떠안은 내복", c1r_trade_wrap: "보자기 포장", c1r_trade_tent: "비닐 천막",
    c1r_trade_outline: "선 밖 좌판", c1r_trade_cheated: "하자 섞은 핫팩", c1r_trade_fake: "가짜 로고 장갑", c1r_trade_b_puff: "'백화점 납품' 거짓 설명", c1r_trade_b_unreg: "미신고 계정", c1r_trade_a_cash: "현금만 받던 버릇", c1r_trade_moon_lost: "문 상회 장부의 빨간 줄", c1r_trade_owe: "못 갚은 외상" };
  var cnt = function (s, l) { return l.filter(function (f) { return has(s, f); }).length; };
  var edge = function (s) { return cnt(s, GOOD) * 0.07 - cnt(s, BAD) * 0.1; }; // 판단은 각 카드에서 따로 더한다
  // 결말 글 끝에 붙는 '왜': 가진 것만 최대 3개씩
  var why = function (s) { var nm = function (l) { return l.filter(function (f) { return has(s, f); }).slice(0, 3).map(function (f) { return NAME[f]; }); }; var g = nm(GOOD), b = nm(BAD);
    if (!g.length && !b.length) return " 쌓아 둔 것이 없었다. 뭐가 팔릴지 모르고 뗀 셈이었다.";
    return (g.length ? " 도운 것: " + g.join(", ") + "." : " 도운 것이 없었다.") + (b.length ? " 발목 잡은 것: " + b.join(", ") + "." : ""); };

  // 마지막 판 날짜 말: 설(D100)까지 남은 날을 글로. 하루 늦게 떠도 글이 날짜와 어긋나지 않게
  var seolKo = function (s) { var n = 100 - (s.day || 96); return n >= 1 ? "설 " + (["", "하루", "이틀", "사흘", "나흘", "닷새"][Math.min(5, n)]) + " 전" : "설 연휴 끝자락"; };
  var FINALS = ["ch1r_trade_a_final_allin", "ch1r_trade_b_final_allin", "ch1r_trade_a_final_keep", "ch1r_trade_b_final_keep"];
  var seenFinal = function (s) { var v = s.seenEvents || []; return FINALS.some(function (id) { return v.indexOf(id) >= 0; }); };
  var resolved = function (s) { return has(s, "c1r_trade_win") || has(s, "c1r_trade_fall") || has(s, "c1r_trade_steady"); };
  // keep 마지막 판 결과(a·b 공통 셈, 장면 글만 다르다)
  var keepSmall = function (s, scene) { setF(s, "c1r_trade_steady"); var n = cnt(s, ["c1r_trade_regular", "c1r_trade_a_book", "c1r_trade_b_honest", "c1r_trade_war_held", "c1r_trade_refund_ok", "c1r_trade_moon_kept"]); var pre = has(s, "c1r_trade_preorder") ? 100000 : 0, g = 120000 + n * 30000 + pre; cash(s, g); men(s, 4); return (pre ? "문 상회에 미리 낸 선금 십만 원어치 물건이 먼저 와 있었다. " : "") + "예약 쪽지 " + (6 + n * 3) + "장. " + scene + " 받은 돈 +" + fmtKRW(g) + ", 뗀 값 빼면 +" + fmtKRW(g - 100000) + ". 정신 +4." + why(s); };
  var keepDouble = function (s, ok, short) { setF(s, "c1r_trade_steady"); var pre = has(s, "c1r_trade_preorder") ? 100000 : 0; if (rand() < p(0.3, edge(s) + (s.judgment || 0) * 0.005)) { cash(s, 330000 + pre); return (pre ? "미리 낸 선금 십만 원어치까지 받아서 두 배가 딱 맞았다. " : "두 배가 딱 맞았다. ") + ok + " 받은 돈 +" + fmtKRW(330000 + pre) + ", 뗀 값 빼면 +" + fmtKRW(130000 + pre) + "." + why(s); } cash(s, 180000 + pre); men(s, -3); return "두 배는 조금 많았다. " + short + " 받은 돈 +" + fmtKRW(180000 + pre) + ", 뗀 값 빼면 " + (pre ? "+₩80,000" : "-₩20,000") + ". 정신 -3." + why(s); };
  // 키우기로 했는데 뗄 돈도 외상도 없을 때: 남은 재고만 들고 대목 장에 선다(그냥 넘기지 않고 조용한 끝으로 닫는다)
  var keepBroke = function (s, scene) { setF(s, "c1r_trade_steady"); cash(s, 50000); men(s, -6); chron("설 대목을 남은 재고로만 났다"); return "뗄 돈이 모자랐고, 문 여사 장부에 외상을 받아 줄 줄도 없었다. " + scene + " 남은 재고를 다 팔아 +₩50,000. 키우려던 일은 다음 대목으로 미뤘다. 정신 -6." + why(s); };
  var keepRest = function (s, scene) { setF(s, "c1r_trade_steady"); cash(s, 70000); stam(s, 8); return "설 전 이틀만 팔고 칠만 원을 벌었다. " + (has(s, "c1_mom_bill_paid") || has(s, "c1_told_mom") ? "설날 아침엔 엄마 목소리를 들었다. " : scene + " ") + "대목 하루 매출은 놓쳤다. 놓친 걸 셈하지 않기로 했다. +₩70,000, 체력 +8, 정신 +8"; };

  CH1.events.push(
    // ───────── 1막: 첫 주 ─────────
    { id: "ch1r_trade_first_dawn", act: 1, minDay: 11, card: "market", must: true, reqFlags: ["c1r_trade"],
      when: function (s) { return T(s); },
      titleKo: "새벽 네 시 도매시장",
      descKo: "새벽 네 시, 도매시장 통로에서 지게차가 삑삑거린다. 양말 열 켤레 묶음 ₩8,000, 핫팩 서른 개 한 상자 ₩12,000, 귤 5킬로 한 박스 ₩15,000. 소매는 도매의 두 배 반쯤이다. 밑천은 한 번 돌릴 만큼이다. 뭘 떼느냐가 오늘 하루다.",
      choices: [
        { labelKo: "핫팩 두 상자 (₩24,000, AP 3)", reqCash: 24000, cash: -24000, ap: 3, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.45, (s.judgment || 0) * 0.02 + ((s.hygiene || 0) >= 40 ? 0.1 : 0))) { cash(s, 56000); return "역 앞에서 출근하는 사람들이 두세 개씩 집어 갔다. 하나에 천 원, 쉰여섯 개가 나갔다. 오후 세 시에 상자가 거의 비었다. +₩56,000(뗀 값 빼면 +₩32,000)"; } cash(s, 26000); setF(s, "c1r_trade_stock"); return "점심때부터 날이 풀렸다. 서른 개가 그대로 남았다. 상하지 않는 물건이라 다행이다. +₩26,000"; } },
        { labelKo: "귤 두 박스 (₩30,000, AP 3)", reqCash: 30000, cash: -30000, ap: 3, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.02 + ((s.hygiene || 0) >= 50 ? 0.15 : 0))) { cash(s, 66000); return "한 박스에 봉지 열둘, 봉지에 삼천 원. 퇴근길 사람들이 봉지째 들고 갔다. 스물두 봉지가 나갔다. +₩66,000(뗀 값 빼면 +₩36,000)"; } cash(s, 24000); return "박스 밑의 귤이 눌려서 물렀다. 무른 귤이 하나 보이면 봉지 전체를 안 집는다. 여덟 봉지만 나갔다. +₩24,000(뗀 값 빼면 -₩6,000)"; } },
        { labelKo: "셋을 조금씩 (₩36,000, AP 4, 체력 -6)", reqCash: 36000, cash: -36000, ap: 4, stam: -6, lean: { s: 1 },
          fx: function (s) { cash(s, 72000); if (rand() < p(0.45, (s.judgment || 0) * 0.03)) { setF(s, "c1r_trade_eye"); return "뭐가 언제 나가는지 봤다. 아침엔 핫팩, 해 질 녘엔 귤. 양말은 오늘 하나도 안 나갔다. 날이 궂어야 팔리는 물건 같다. +₩72,000(뗀 값 빼면 +₩36,000)"; } return "조금씩 다 팔렸다. 뭐가 잘 팔린 건지는 모르겠다. 짐만 무거웠다. +₩72,000(뗀 값 빼면 +₩36,000)"; } },
        { labelKo: "오늘은 시세만 적는다 (AP 2, 체력 -4)", ap: 2, stam: -4, judg: 1, lean: { s: 2 },
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.03)) { setF(s, "c1r_trade_eye"); return "가게 열 곳 값을 적었다. 같은 양말이 가게마다 천오백 원씩 차이 난다. 장사는 떼는 데서 반이 끝난다. 판단 +1"; } return "적긴 적었다. 다 비슷해 보였다. 손이 시려 글씨가 삐뚤었다. 오늘 번 돈은 없다. 판단 +1"; } }
      ] },

    { id: "ch1r_trade_moon", act: 1, minDay: 12, place: "market", card: "market",
      when: function (s) { return started(s) && !has(s, "c1r_trade_moon"); },
      titleKo: "문 상회 아주머니",
      descKo: "양말·잡화 도매 '문 상회'. 털모자 쓴 아주머니가 계산기를 두드리며 나를 아래위로 본다. \"처음 보는 얼굴이네. 현금이지? 우린 석 달 본 사람한테만 외상 줘.\" 가게 구석에 '하자 섞임' 상자가 있다.",
      choices: [
        { labelKo: "하자 섞인 상자를 산다 (₩15,000)", reqCash: 15000, cash: -15000, lean: { s: -1 }, setFlags: ["c1r_trade_bgrade"],
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.02)) { cash(s, 45000); return "양말과 핫팩 쉰 개가 뒤섞인 상자. 열에 셋은 실밥이 풀렸다. 성한 건 제값, 'B급 천 원'이라고 써 붙인 건 그게 먼저 나갔다. 문 여사 말이 귀에 남았다. \"B급이라고 말하고 팔아.\" +₩45,000(뗀 값 빼면 +₩30,000)"; } cash(s, 12000); return "상자를 열어 보니 열에 넷이 하자다. 성한 것만 골라 팔았다. 나머지는 가방 밑에 깔렸다. +₩12,000(뗀 값 빼면 -₩3,000)"; } },
        { labelKo: "단가를 같이 맞춰 보며 묻는다 (AP 2)", ap: 2, lean: { h: 1, t: 1 },
          fx: function (s) { if (rand() < p(0.35, (s.judgment || 0) * 0.03 + kn(s, "economy") * 0.03)) { setF(s, "c1r_trade_moon"); judg(s, 1); return "문 여사가 계산기를 내 쪽으로 돌렸다. \"부가세 빼면 이 값이야. 숫자는 좀 보네.\" 장부 뒷장에 내 이름을 적었다. 판단 +1"; } men(s, -3); return "\"바빠, 살 거면 사.\" 뒤에 선 상인이 혀를 찼다. 묻는 것도 순서가 있는 곳이다. 정신 -3"; } },
        { labelKo: "하역을 거들고 얼굴을 익힌다 (AP 3, 체력 -10)", ap: 3, stam: -10, lean: { t: 2 },
          fx: function (s) { if (rand() < p(0.5, (s.stamina || 0) >= 50 ? 0.15 : -0.1)) { setF(s, "c1r_trade_moon"); return "상자 마흔 개를 날랐다. 문 여사가 보리차를 따라 주며 이름을 물었다. \"내일도 나와?\""; } stam(s, -6); return "세 번째 상자에서 허리가 찌릿했다. 문 여사는 \"됐어, 무리하지 마\" 하고 다른 청년을 불렀다. 체력 -6"; } }
      ] },

    { id: "ch1r_trade_spot", act: 1, minDay: 14, place: "park", card: "street",
      when: function (s) { return started(s) && !has(s, "c1r_trade_seok_ok") && !has(s, "c1r_trade_seok_feud") && !has(s, "c1r_trade_outline"); },
      titleKo: "노란 선 안쪽",
      descKo: "역 앞 공원 입구 바닥에 노란 선. 구청이 그어 둔 좌판 허용 구역이다. 선 안은 장갑 파는 석 씨 같은 터줏대감들이 다 잡았다. 석 씨가 말한다. \"같은 거 깔 거면 저 끝으로 가.\" 선 밖 출구 앞이 사람은 제일 많다.",
      choices: [
        { labelKo: "석 씨와 품목을 나눠 끝자리에 편다 (AP 3)", ap: 3, lean: { t: 2, h: 1 },
          fx: function (s) { setF(s, "c1r_trade_seok_ok"); if (rand() < p(0.4, (s.reputation || 0) * 0.01)) { cash(s, 44000); return "장갑·목도리는 석 씨, 나는 귤과 핫팩. 끝자리는 바람이 셌다. 저녁에 석 씨가 \"귤 찾는 사람 있더라\" 하며 손님 넷을 보내 줬다. +₩44,000"; } cash(s, 24000); return "장갑·목도리는 석 씨, 나는 귤과 핫팩. 끝자리라 사람들이 내 앞에 오기 전에 지갑을 닫았다. 그래도 석 씨가 보온병 뚜껑에 차를 따라 줬다. +₩24,000"; } },
        { labelKo: "선 밖 출구 앞에 편다 (AP 3)", ap: 3, lean: { h: -1, s: -2 }, setFlags: ["c1r_trade_outline"],
          fx: function (s) { if (rand() < 0.55) { cash(s, 80000); return "출구 앞은 달랐다. 한 시간에 열 명. 형광 조끼는 오늘 안 왔다. 석 씨가 멀리서 고개를 저었다. +₩80,000"; } cash(s, 8000); men(s, -5); return "한 시간 만에 형광 조끼가 왔다. 오늘은 계도장 한 장. 다음엔 물건을 수거한단다. +₩8,000, 정신 -5"; } },
        { labelKo: "석 씨 옆에 펴고 백 원씩 싸게 (AP 3)", ap: 3, lean: { t: -2 }, setFlags: ["c1r_trade_seok_feud"],
          fx: function (s) { cash(s, 52000); if (rand() < 0.6) { rep(-2); return "석 씨 손님 셋이 내 쪽으로 왔다. 석 씨는 종일 말이 없었다. 저녁에 내 박스 옆에 그의 물 양동이가 엎어져 있었다. +₩52,000, 평판 -2"; } men(s, -3); return "석 씨 손님 셋이 내 쪽으로 왔다. 석 씨는 웃으며 \"젊은 사람이 잘하네\" 했다. 그 웃음이 더 무서웠다. +₩52,000, 정신 -3"; } }
      ] },

    { id: "ch1r_trade_rain", act: 1, minDay: 17, place: "park", card: "rain",
      when: function (s) { return started(s); },
      titleKo: "비 오는 오후",
      descKo: function (s) { return "오후 두 시부터 비. 역 앞 사람들이 가방을 머리에 이고 뛴다. 비닐 밑에서 귤 반 박스와 양말 스무 켤레가 젖어 간다." + (has(s, "c1r_trade_stock") ? " 지난번에 남은 핫팩 상자도 눅눅하다." : "") + " 귤은 이틀이면 무른다."; },
      choices: [
        { labelKo: "비닐 덮고 판다 (AP 3, 체력 -8, 위생 -6)", ap: 3, stam: -8, hyg: -6, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.3, (has(s, "c1r_trade_eye") ? 0.35 : 0) + (s.judgment || 0) * 0.02)) { cash(s, 56000); setF(s, "c1r_trade_eye"); return "젖은 운동화로 계단을 내려온 사람들이 양말을 집었다. \"지금 갈아 신게요.\" 양말이 귤보다 먼저 떨어졌다. 스무 켤레에 묶음 양말까지 꺼냈다. 비 오는 날엔 양말이다. +₩56,000"; } cash(s, 6000); return "우산 든 사람은 멈추지 않는다. 귤 두 봉지 팔고 저녁이 됐다. 양말은 젖어서 다시 말려야 한다. +₩6,000"; } },
        { labelKo: "귤을 반찬가게에 넘긴다 (+₩7,000, 정신 -3)", cash: 7000, men: -3, lean: { s: 1 },
          msgKo: "반찬가게 사장이 귤 하나를 까 보고 칠천 원을 불렀다. 뗀 값의 반이다. 썩히는 것보단 낫다고 생각하기로 했다." },
        { labelKo: "남은 귤을 나누고 재고를 적는다 (AP 1)", ap: 1, lean: { t: 1, s: 1 },
          fx: function (s) { setF(s, "c1r_trade_ledger"); judg(s, 1); if (rand() < p(0.5, (s.reputation || 0) * 0.01)) { rep(2); return "급식소 줄 할머니들께 귤을 돌렸다. 공책 첫 장에 적었다. '비. 귤 반 박스 버림. 양말 젖음.' 다음 날 할머니 한 분이 핫팩을 사 갔다. 평판 +2, 판단 +1"; } men(s, -2); return "귤을 나눴다. 공책 첫 장에 적었다. '비. 귤 반 박스 버림.' 뗀 값 칠천 원이 그대로 날아갔다. 판단 +1, 정신 -2"; } },
        { labelKo: "우산 20개를 떼 온다 (₩40,000)", reqCash: 40000, cash: -40000, lean: { s: -1 }, req: function (s) { return L("s", s) <= -1; },
          fx: function (s) { if (rand() < p(0.45, (s.judgment || 0) * 0.02 + (has(s, "c1r_trade_eye") ? 0.15 : 0))) { cash(s, 90000); return "도매시장 왕복 사십 분. 돌아오니 비가 더 굵어졌다. 이천 원에 뗀 우산을 오천 원에, 열여덟 개가 한 시간 만에 나갔다. 귤은 덤으로 얹어 줬다. +₩90,000(뗀 값 빼면 +₩50,000)"; } cash(s, 30000); setF(s, "c1r_trade_stock"); return "돌아오니 비가 그쳐 있었다. 우산 여섯 개만 나가고 열네 개가 남았다. 다음 비까지 내 짐이다. +₩30,000(뗀 값 빼면 -₩10,000)"; } }
      ] },

    { id: "ch1r_trade_regular", act: 1, minDay: 20, place: "park", card: "street",
      when: function (s) { return started(s) && !has(s, "c1r_trade_regular"); },
      titleKo: "아침 일곱 시 손님",
      descKo: "일주일째 아침 일곱 시면 오는 손님이 있다. 병원 야간 근무를 마친 간호조무사다. 오늘은 말을 붙인다. \"우리 병동 사람들 것까지, 핫팩 예순 개씩 월요일마다 챙겨 줄 수 있어요? 좀 싸게.\"",
      choices: [
        { labelKo: "묶음 값을 깎아 매주 챙긴다 (AP 2)", ap: 2, lean: { t: 2, s: 1 },
          fx: function (s) { setF(s, "c1r_trade_regular"); if (rand() < p(0.5, (s.reputation || 0) * 0.01 + ((s.hygiene || 0) >= 40 ? 0.1 : 0))) { cash(s, 30000); return "예순 개에 사만 이천 원. 두 상자 떼는 값 이만 사천 원을 빼면 만 팔천 원이 남는다. 다음 주엔 옆 병동 사람이 따라와 열두 개를 더 샀다. 월요일 첫 손님이 정해졌다. +₩30,000(뗀 값 빼고)"; } cash(s, 18000); return "예순 개에 사만 이천 원. 떼는 값 빼면 만 팔천 원이 남는다. 월요일마다 여섯 시 반까지 역 앞에 있어야 한다. 그게 값이다. +₩18,000(뗀 값 빼고)"; } },
        { labelKo: "제값 받고 그때그때 판다 (AP 1)", ap: 1, lean: { t: -1 },
          fx: function (s) { cash(s, 32000); if (rand() < 0.5) { return "오늘은 스무 개를 제값에 사 갔다. 다음 주 월요일에도 왔다. 약속은 없지만 오긴 온다. +₩32,000"; } men(s, -3); return "오늘은 스무 개를 제값에 사 갔다. 다음 주엔 편의점 봉지를 들고 지나갔다. +₩32,000, 정신 -3"; } },
        { labelKo: "하자 핫팩을 끼워 예순 개를 맞춘다 (AP 1)", ap: 1, lean: { h: -2 }, req: function (s) { return has(s, "c1r_trade_bgrade"); },
          fx: function (s) { setF(s, "c1r_trade_regular"); setF(s, "c1r_trade_cheated"); cash(s, 36000); return "예순 개 중 열여섯 개는 하자 상자에서 나왔다. 그는 세어 보지도 않고 사만 이천 원을 냈다. 장갑 낀 손이 고맙다고 흔들렸다. 떼는 값이 덜 들어 +₩36,000"; } }
      ] },

    { id: "ch1r_trade_sellout", act: 1, minDay: 24, place: "market", card: "market",
      when: function (s) { return started(s) && !has(s, "c1r_trade_sellout"); },
      titleKo: "한파 예보",
      descKo: "내일부터 사흘 영하 12도 예보. 도매시장 핫팩 줄이 평소의 두 배다. 한파 땐 하나에 천오백 원을 받는다. 문 상회 앞에 상자가 쌓였다. 많이 떼면 다 팔 수 있을까. 예보가 빗나가면 상자가 내 잠자리를 차지한다.",
      choices: [
        { labelKo: "외상 세 상자 ₩36,000 (AP 2, 체력 -8)", ap: 2, stam: -8, lean: { s: -1, t: 1 }, req: function (s) { return has(s, "c1r_trade_moon"); },
          fx: function (s) { if (rand() < p(0.4, (has(s, "c1r_trade_eye") ? 0.2 : 0) + (has(s, "c1r_trade_ledger") ? 0.1 : 0) + (s.judgment || 0) * 0.01)) { cash(s, 99000); setF(s, "c1r_trade_sellout"); setF(s, "c1r_trade_paid"); return "사흘 만에 아흔 개가 천오백 원씩 다 나갔다. 빈 상자 세 개를 납작하게 접어 버렸다. 넷째 날 새벽, 문 여사 계산대에 삼만 육천 원부터 올려놨다. \"오, 날짜 지키네.\" 외상 빼고 +₩99,000"; } cash(s, 30000); s.debt = (s.debt || 0) + 36000; setF(s, "c1r_trade_owe"); setF(s, "c1r_trade_stock"); return "예보가 하루 만에 바뀌었다. 쉰 개가 남았다. 판 돈 삼만 원은 밥값과 차비로 먼저 나갔다. 외상 삼만 육천 원은 문 여사 장부에 그대로다. +₩30,000, 빚 +₩36,000"; } },
        { labelKo: "내 돈으로 한 상자만 (₩12,000, AP 2)", reqCash: 12000, cash: -12000, ap: 2, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.55, (has(s, "c1r_trade_eye") ? 0.15 : 0) + (has(s, "c1r_trade_stock") ? 0.1 : 0))) { cash(s, 45000); setF(s, "c1r_trade_sellout"); return "서른 개가 천오백 원씩 점심 전에 다 나갔다." + (has(s, "c1r_trade_stock") ? " 지난번 남은 상자까지 비웠다." : "") + " 오후엔 빈손으로 앉아 있었다. 완판이라는 말이 이렇게 짧다. +₩45,000(뗀 값 빼면 +₩33,000)"; } cash(s, 30000); return "스무 개가 나갔다. 열 개는 가방에 남았다. 옆 좌판은 세 상자를 다 팔았다. +₩30,000(뗀 값 빼면 +₩18,000)"; } },
        { labelKo: "두 상자 떼서 석 씨와 나눠 판다 (₩24,000)", reqCash: 24000, cash: -24000, lean: { t: 2 }, req: function (s) { return has(s, "c1r_trade_seok_ok") || L("t", s) >= 2; },
          fx: function (s) { if (rand() < p(0.6, (s.reputation || 0) * 0.005)) { cash(s, 64000); setF(s, "c1r_trade_sellout"); return "석 씨 장갑 옆에 핫팩을 놓으니 둘 다 나갔다. 해 지기 전에 예순 개가 천오백 원씩 비었다. 석 씨 자리값 이만 육천 원을 떼 줬다. +₩64,000(뗀 값 빼면 +₩40,000)"; } cash(s, 26000); return "석 씨 손님은 장갑만 샀다. 핫팩 스무 개가 남았다. 석 씨가 \"내일 또 춥다\" 했다. +₩26,000"; } }
      ] },

    { id: "ch1r_trade_forecast", act: 1, minDay: 13, place: "park", card: "street",
      when: function (s) { return started(s); },
      titleKo: "오늘의 예보",
      descKo: function (s) { return "새벽 휴대폰 예보: " + wxKo(s) + ". 오늘 밑천으론 한 가지만 크게 뗄 수 있다. 핫팩 120개 ₩48,000(하나 ₩1,000), 양말 60켤레 ₩48,000(하나 ₩1,700), 귤 30봉지 ₩44,000(봉지 ₩3,000)."; },
      choices: [
        { labelKo: "핫팩 120개 (₩48,000, AP 3, 체력 -4)", reqCash: 48000, cash: -48000, ap: 3, stam: -4, lean: { s: 1 },
          fx: function (s) { var w = wx(s), r = (w === "cold" ? 0.7 : w === "rain" ? 0.45 : 0.4) + (has(s, "c1r_trade_eye") ? 0.1 : 0) + rand() * 0.2; if (w === "cold" && r >= 0.8) setF(s, "c1r_trade_eye"); return (w === "cold" ? "예보대로 바람이 칼이었다. " : "핫팩 날씨가 아니었다. ") + sell(s, "핫팩", 48000, 120, 1000, r); } },
        { labelKo: "양말 60켤레 (₩48,000, AP 3)", reqCash: 48000, cash: -48000, ap: 3, lean: { s: -1 },
          fx: function (s) { var w = wx(s), r = (w === "rain" ? 0.75 : 0.4) + (has(s, "c1r_trade_eye") ? 0.1 : 0) + rand() * 0.2; if (w === "rain" && r >= 0.8) setF(s, "c1r_trade_eye"); return (w === "rain" ? "젖은 운동화들이 양말 앞에서 멈췄다. " : "맑은 날 양말은 눈길만 받는다. ") + sell(s, "양말", 48000, 60, 1700, r); } },
        { labelKo: "귤 30봉지 (₩44,000, AP 3)", reqCash: 44000, cash: -44000, ap: 3, lean: { s: -1, t: 1 },
          fx: function (s) { var w = wx(s), r = (w === "mild" ? 0.75 : w === "cold" ? 0.45 : 0.4) + ((s.hygiene || 0) >= 50 ? 0.1 : 0) + rand() * 0.2; return (w === "mild" ? "볕 좋은 날엔 귤 봉지가 잘 들린다. " : "추운 손으로 귤 봉지를 드는 사람은 적다. ") + sell(s, "귤 봉지", 44000, 30, 3000, r); } }
      ] },

    { id: "ch1r_trade_auction", act: 1, minDay: 18, place: "market", card: "market",
      when: function (s) { return started(s); },
      titleKo: "끝물 귤 세 박스",
      descKo: "청과 경매장 끝물. 중도매인이 귤 세 박스를 ₩36,000에 넘기겠단다. 두 박스면 ₩30,000. 한 박스는 봉지 열다섯 개, 봉지에 ₩3,000 받는다. 맨 위 귤은 반짝이는데 상자 옆구리가 젖어 있다.",
      choices: [
        { labelKo: "세 박스를 다 받는다 (₩36,000, AP 4)", reqCash: 36000, cash: -36000, ap: 4, lean: { s: -2 },
          fx: function (s) { var r = 0.35 + (has(s, "c1r_trade_eye") ? 0.15 : 0) + (s.judgment || 0) * 0.01 + (wx(s) === "mild" ? 0.1 : 0) + rand() * 0.2; return "상자 밑 귤 한 줄이 물러 있었다. 이틀 동안 팔았다. " + sell(s, "귤 봉지", 36000, 45, 3000, r); } },
        { labelKo: "두 박스만, 밑부터 본다 (₩30,000, AP 3)", reqCash: 30000, cash: -30000, ap: 3, lean: { s: 1 },
          fx: function (s) { var r = 0.65 + (has(s, "c1r_trade_eye") ? 0.05 : 0) + rand() * 0.25; return "상자를 뒤집어 무른 것 두 개를 골라냈다. " + sell(s, "귤 봉지", 30000, 30, 3000, r); } },
        { labelKo: "같이 상자를 뒤집어 보자 한다 (AP 2)", ap: 2, lean: { h: 1, t: 1 },
          fx: function (s) { if ((s.cash || 0) >= 20000 && rand() < p(0.35, (s.judgment || 0) * 0.03 + (has(s, "c1r_trade_eye") ? 0.2 : 0))) { cash(s, -20000); var r = 0.6 + rand() * 0.3; return "무른 줄이 나오자 중도매인이 머리를 긁었다. 성한 두 박스를 ₩20,000에 줬다. " + sell(s, "귤 봉지", 20000, 30, 3000, r); } men(s, -3); return "\"안 살 거면 가요.\" 중도매인이 상자를 다른 상인에게 넘겼다. 오늘은 뗀 게 없다. 정신 -3"; } }
      ] },

    { id: "ch1r_trade_till", act: 1, minDay: 26, place: "park", card: "money",
      when: function (s) { return started(s); },
      titleKo: "저녁 돈통 셈",
      descKo: "해 지고 돈통을 센다. 아침에 뗀 값 ₩27,000, 기억나는 판 돈 ₩61,000. 남아야 할 돈은 ₩34,000인데 ₩30,000뿐이다. 장갑 낀 손으로 거스름을 세다 틀린 모양이다. 석 씨가 말한다. \"처음엔 다 그래.\"",
      choices: [
        { labelKo: "오늘부터 한 건씩 적는다 (AP 1, 정신 -2)", ap: 1, men: -2, lean: { s: 1 }, setFlags: ["c1r_trade_ledger"],
          fx: function (s) { if (rand() < p(0.5, (s.judgment || 0) * 0.02)) { cash(s, 6000); judg(s, 1); return "공책 한 줄에 물건·값·거스름. 다음 날 판 돈 ₩58,000, 빈 돈 ₩0. 어제 덜 준 거스름 육천 원을 손님이 알려 줘서 공책으로 맞췄다. +₩6,000, 판단 +1"; } return "공책 한 줄에 물건·값·거스름. 손님 줄이 길 땐 적을 틈이 없었다. 그래도 빈 돈이 ₩4,000에서 ₩1,000으로 줄었다."; } },
        { labelKo: "은행에서 천 원짜리로 바꿔 둔다 (AP 2)", ap: 2, lean: { s: 1, t: -1 },
          fx: function (s) { if (rand() < p(0.5, (s.reputation || 0) * 0.01)) { cash(s, 9000); return "천 원짜리 서른 장을 돈통에 깔았다. 만 원짜리 손님을 안 놓쳤다. 다음 날 판 돈이 ₩9,000 늘었다. +₩9,000"; } cash(s, 3000); return "잔돈은 넉넉했는데 오늘따라 다들 카드를 찾았다. 판 돈은 그대로, 빈 돈만 없어졌다. +₩3,000"; } },
        { labelKo: "사천 원쯤이야, 넘긴다", lean: { s: -1 },
          fx: function (s) { if (rand() < 0.55) { var k = Math.min(s.cash || 0, 6000); cash(s, -k); men(s, -2); return "다음 날도 육천 원이 비었다. 이틀에 만 원이면 귤 한 박스 값이다. -" + fmtKRW(k) + ", 정신 -2"; } return "다음 날은 맞았다. 어제 빈 돈이 어디로 갔는지는 끝내 모른다."; } }
      ] },

    // ───────── 2막: 둘째 갈림길 ─────────
    { id: "ch1r_trade_fork2", act: 2, minDay: 36, card: "market", must: true, reqFlags: ["c1r_trade"],
      when: function (s) { return T(s) && !has(s, "c1_path_office") && !has(s, "c1_path_stall") && !has(s, "c1r_lane"); },
      titleKo: "좌판이냐 보따리냐",
      descKo: function (s) { return "도매시장을 다닌 지 한 달. " + (has(s, "c1r_trade_moon") ? "문 여사가 말했다. \"시장 안에 한 평짜리 빈 좌판 났어. 월세 십이만.\" " : "시장 안 게시판에 '한 평 좌판 월세 12만' 종이가 붙었다. ") + "다른 길도 있다. 날마다 물건을 바꿔 들고 여러 곳을 돌고, 중고 거래 앱에도 올리는 보따리. 마진은 크고, 재고는 다 내 등에 진다."; },
      choices: [
        { labelKo: "시장 안 좌판을 얻는다 (첫 달 ₩120,000)", hintKo: "자릿세를 낸다. 단골이 붙는다", stampKo: "시장 안에 자리를 잡았다", reqCash: 120000, cash: -120000, lean: { s: 2, t: 1 }, setFlags: ["c1r_lane", "c1r_trade_a"], chron: "시장 안 한 평 좌판을 얻었다",
          fx: function (s) { if (has(s, "c1r_trade_moon")) { cash(s, 20000); return "문 여사가 주인에게 한마디 해 줘서 첫 달 이만 원을 깎았다. 한 평. 셔터 없이 천막 하나다. 그래도 내일 아침 어디로 갈지 안다. +₩20,000"; } return "한 평. 셔터 없이 천막 하나다. 매달 십이만 원을 이 자리가 먼저 먹는다. 그래도 내일 아침 어디로 갈지 안다."; } },
        { labelKo: "보따리로 돈다 (카트·상자 ₩50,000)", hintKo: "자릿세가 없다. 날씨와 단속을 탄다", stampKo: "보따리 장수가 됐다", reqCash: 50000, cash: -50000, lean: { s: -2, t: -1 }, setFlags: ["c1r_lane", "c1r_trade_b"], chron: "보따리 장사로 나섰다",
          fx: function (s) { if ((s.stamina || 0) < 35) { stam(s, -5); men(s, -2); return "접이식 카트를 샀다. 짐을 실으니 이십 킬로다. 첫날 지하철 계단 셋에서 숨이 찼다. 이 몸으로 날마다 도는 길이다. 체력 -5, 정신 -2"; } if (has(s, "c1r_trade_eye")) { judg(s, 1); return "접이식 카트를 샀다. 월요일은 병원 앞, 수요일은 대학가, 주말은 공원 장터. 날씨 따라 물건을 바꾸는 눈은 이미 있다. 밤에는 앱에 사진을 올린다. 판단 +1"; } men(s, -3); return "접이식 카트를 샀다. 어디서 뭘 팔지는 돌면서 배워야 한다. 첫날 카트 바퀴가 지하철 계단에서 빠졌다. 정신 -3"; } },
        { labelKo: "장사를 접는다 (재고 반값 처분, 정신 -6)", hintKo: "장사 이야기는 여기서 끝난다", stampKo: "장사를 접었다", men: -6, lean: { s: 1 }, setFlags: ["c1r_trade_left"], chron: "물건 장사를 접었다",
          fx: function (s) { var g = has(s, "c1r_trade_stock") ? 15000 : 8000; cash(s, g); return "남은 양말과 핫팩을 반값에 넘겼다. 한 달 동안 새벽 네 시에 일어난 몸이 허전하다. " + (has(s, "c1_met_dongsu") ? "동수가 말하던 떡볶이 리어카 얘기가 다시 생각났다." : "고용센터 게시판의 공고들이 다시 눈에 들어왔다.") + " +" + fmtKRW(g); } }
      ] },

    // ───────── 2막 a: 시장 안 한 평 좌판 ─────────
    { id: "ch1r_trade_a_register", act: 2, minDay: 41, place: "community", card: "legal", reqFlags: ["c1r_trade_a"],
      when: function (s) { return T(s) && !has(s, "c1r_job"); },
      titleKo: "상인회와 사업자",
      descKo: "주민센터 2층 '찾아가는 세무 상담' 창구. 간이과세 사업자등록은 수수료가 없다. 대신 좌판 임대 계약서가 있어야 한다. 시장 상인회 가입은 월 ₩20,000. 공동 화재보험과 카드 단말기 공동 구매가 따라온다.",
      choices: [
        { labelKo: "상인회에 사업자등록까지 (₩20,000, AP 3)", reqCash: 20000, cash: -20000, ap: 3, lean: { h: 1, t: 1 },
          fx: function (s) { if (rand() < p(0.5, (has(s, "c1_id_done") ? 0.15 : 0) + (has(s, "c1r_trade_ledger") ? 0.15 : 0) + (s.judgment || 0) * 0.02)) { setF(s, "c1r_job"); setF(s, "c1r_trade_a_reg"); chron("간이과세 사업자등록을 하고 시장 상인회에 들었다"); return "사업자등록증 한 장, 상인회 명찰 하나. 좌판 기둥에 '카드 됩니다'를 붙일 수 있게 됐다. 직원이 매출 적는 칸을 짚었다. 장부를 써 왔으면 쉽다고."; } setF(s, "c1r_trade_a_retry"); men(s, -4); return "임대 계약서에 좌판 주인 도장이 빠져 있었다. 상인회비는 냈는데 등록은 반려됐다. 주인은 이번 주 내내 지방에 있단다. 정신 -4"; } },
        { labelKo: "사업자만 내고 상인회는 빠진다 (AP 2)", ap: 2, lean: { t: -1 },
          fx: function (s) { if (rand() < p(0.55, (s.judgment || 0) * 0.02 + (has(s, "c1_id_done") ? 0.1 : 0))) { setF(s, "c1r_job"); setF(s, "c1r_trade_a_reg"); setF(s, "c1r_trade_a_noguild"); chron("간이과세 사업자등록을 했다"); return "회비 이만 원을 아꼈다. 등록증은 나왔다. 대신 상인회 단톡방에 내 이름은 없다. 시장 일은 그 방에서 먼저 정해진다."; } setF(s, "c1r_trade_a_retry"); men(s, -3); return "임대 계약서에 좌판 주인 도장이 빠져 있었다. 창구 직원이 서류를 돌려줬다. 정신 -3"; } },
        { labelKo: "등록 없이 현금만 받는다 (정신 -2)", men: -2, lean: { h: -1, s: -1 }, setFlags: ["c1r_trade_a_cash"],
          fx: function (s) { if (rand() < 0.5) { rep(-2); return "서류도 세금도 없다. \"카드 돼요?\" 손님 넷 중 하나는 돌아섰다. 평판 -2"; } cash(s, 6000); return "서류도 세금도 없다. 오늘 손님은 다 현금이었다. 수수료 안 나간 육천 원이 손에 남았다. 아직은. +₩6,000"; } }
      ] },

    { id: "ch1r_trade_a_regulars", act: 2, minDay: 48, place: "market", card: "market", reqFlags: ["c1r_trade_a"],
      when: function (s) { return T(s) && !has(s, "c1r_trade_a_book"); },
      titleKo: "달아 놔",
      descKo: function (s) { return "한자리에 앉으니 얼굴이 쌓인다. 빨간 목도리 할머니는 사흘에 한 번 내복을 산다. 오늘은 지갑을 두고 왔다며 \"달아 놔\" 한다. 건너편 건어물 사장이 고개를 젓는다. \"한 번 달아 주면 다 달아 달래.\"" + (has(s, "c1r_trade_a_cash") ? " 카드 손님은 오늘도 둘이 돌아갔다." : ""); },
      choices: [
        { labelKo: "공책에 적고 달아 준다 (₩9,000어치)", reqCash: 9000, cash: -9000, lean: { t: 2 },
          fx: function (s) { setF(s, "c1r_trade_a_book"); if (rand() < p(0.55, (s.reputation || 0) * 0.01)) { cash(s, 42000); return "이틀 뒤 할머니가 경로당 친구 넷을 데려왔다. 외상 구천 원이 먼저 왔고 내복이 다섯 벌 더 나갔다. 공책에 단골 칸이 생겼다. +₩42,000"; } men(s, -4); return "할머니는 일주일째 안 보인다. 공책에 구천 원이 남았다. 건어물 사장 말이 맞을지도 모른다. 정신 -4"; } },
        { labelKo: "정중히 거절한다 (정신 -3)", men: -3, lean: { s: 1, t: -1 },
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.01)) { cash(s, 18000); return "할머니가 고개를 끄덕이고 갔다. 다음 날 현금을 들고 와서 두 벌을 샀다. \"젊은 사람이 야무지네.\" +₩18,000"; } rep(-1); return "할머니는 다시 오지 않았다. 사흘에 한 번이 끊겼다. 건어물 사장은 잘했다고 했다. 평판 -1"; } },
        { labelKo: "카드 단말기를 들인다 (₩30,000, AP 2)", reqCash: 30000, cash: -30000, ap: 2, lean: { s: 1 }, req: function (s) { return has(s, "c1r_trade_a_reg"); },
          fx: function (s) { setF(s, "c1r_trade_a_card"); if (rand() < 0.5) { cash(s, 80000); return "할머니는 손주가 준 카드를 꺼냈다. 그 주에 카드 손님이 스물 늘었다. 수수료를 떼도 남는다. +₩80,000"; } cash(s, 30000); return "단말기는 왔는데 할머니는 현금만 쓴다. 다음 주에 온단다. 카드 손님은 여섯 늘었다. +₩30,000"; } },
        { labelKo: "도장 받아 등록을 다시 한다 (AP 3)", ap: 3, lean: { h: 1 }, req: function (s) { return has(s, "c1r_trade_a_retry") && !has(s, "c1r_job"); },
          fx: function (s) { if (rand() < p(0.65, (s.judgment || 0) * 0.02)) { setF(s, "c1r_job"); setF(s, "c1r_trade_a_reg"); unF(s, "c1r_trade_a_retry"); chron("두 번 만에 사업자등록을 했다"); return "좌판 주인 도장을 받아 오후에 창구로 갔다. 이번엔 됐다. 할머니 외상은 정중히 미뤘다. 등록증을 비닐에 싸서 좌판 기둥에 붙였다."; } men(s, -5); return "도장은 받았는데 창구가 다섯 시에 닫혔다. 좌판은 반나절 비었다. 할머니도 그냥 갔다. 정신 -5"; } }
      ] },

    // ───────── 2막 b: 보따리 + 중고 거래 앱 ─────────
    { id: "ch1r_trade_b_app", act: 2, minDay: 40, place: "cafe", card: "cafe", reqFlags: ["c1r_trade_b"],
      when: function (s) { return T(s) && !has(s, "c1r_trade_b_honest") && !has(s, "c1r_trade_b_puff"); },
      titleKo: "설명 칸",
      descKo: "카페 구석 콘센트 옆. 중고 거래 앱에 장갑 묶음 사진을 올린다. 설명 칸이 비어 있다. 같은 장갑을 '백화점 납품 정품'이라고 쓴 글은 찜이 마흔 개다. 내 장갑엔 상표가 없다.",
      choices: [
        { labelKo: "하자 사진까지 그대로 올린다 (AP 2)", ap: 2, lean: { h: 2 }, setFlags: ["c1r_trade_b_honest"],
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.02 + kn(s, "it") * 0.05)) { cash(s, 48000); return "찜은 적었다. 산 사람이 후기에 '설명이랑 똑같아요'라고 남겼다. 다음 주문 일곱 건이 그 후기를 보고 왔다. +₩48,000"; } cash(s, 16000); return "하루 종일 찜 두 개. 두 묶음 팔았다. 정직한 설명은 검색에서 아래로 밀린다. +₩16,000"; } },
        { labelKo: "'백화점 납품'이라고 쓴다 (AP 1)", ap: 1, lean: { h: -2 }, setFlags: ["c1r_trade_b_puff"],
          fx: function (s) { if (rand() < 0.6) { cash(s, 80000); return "하루 만에 스무 묶음이 나갔다. 어느 백화점이냐고 묻는 사람은 없었다. 아직은. +₩80,000"; } cash(s, 20000); men(s, -5); return "세 묶음 팔고 쪽지가 왔다. '납품 증빙 보내 주세요.' 답을 못 했다. 글에 신고가 한 건 붙었다. +₩20,000, 정신 -5"; } },
        { labelKo: "앱은 미루고 발로 판다 (체력 -10)", stam: -10, lean: { t: 1, s: 1 },
          fx: function (s) { if (rand() < p(0.45, (s.reputation || 0) * 0.01 + (has(s, "c1r_trade_eye") ? 0.15 : 0))) { cash(s, 60000); return "대학가 정문 앞에서 장갑을 들고 섰다. 시험 기간이라 손 시린 학생이 많았다. 스무 묶음. +₩60,000"; } cash(s, 24000); return "카트를 끌고 세 군데를 돌았다. 가는 곳마다 이미 자리가 있었다. 여덟 묶음. +₩24,000"; } }
      ] },

    { id: "ch1r_trade_b_register", act: 2, minDay: 45, place: "community", card: "legal", reqFlags: ["c1r_trade_b"],
      when: function (s) { return T(s) && !has(s, "c1r_job") && !has(s, "c1r_trade_b_unreg"); },
      titleKo: "통신판매 신고",
      descKo: function (s) { return "앱에서 '판매가 잦아 사업자 확인이 필요합니다' 알림이 왔다. 창구 직원이 순서를 적어 준다. 사업자등록, 구매안전 확인증, 통신판매 신고. 면허세 ₩40,500. " + (has(s, "c1r_trade_moon") ? "문 여사 문자도 와 있다. '정식으로 할 거면 약정서 쓰자.'" : "문 상회에선 '정식으로 하면 생각해 보지'라고 했었다."); },
      choices: [
        { labelKo: "신고하고 약정서까지 쓴다 (₩40,500, AP 4)", reqCash: 40500, cash: -40500, ap: 4, lean: { h: 2, s: 1 },
          fx: function (s) { var r = rand(), ok = p(0.4, (has(s, "c1r_trade_moon") ? 0.2 : 0) + (has(s, "c1r_trade_b_honest") ? 0.1 : 0) + (has(s, "c1r_trade_paid") ? 0.1 : 0) + (s.judgment || 0) * 0.015);
            if (r < ok) { setF(s, "c1r_job"); setF(s, "c1r_trade_b_deal"); chron("통신판매 신고를 하고 도매상과 첫 거래 약정을 썼다"); return "신고증 한 장, 약정서 한 장. 문 여사가 '월 외상 한도 오십만'에 줄을 긋고 서명했다. 처음으로 내 장사가 종이 위에 있다."; }
            if (r < ok + 0.3) { setF(s, "c1r_job"); men(s, -3); chron("통신판매 신고를 했다"); return "신고는 됐다. 약정서 앞에서 문 여사가 펜을 내려놨다. \"석 달은 더 현금으로 보자.\" 정신 -3"; }
            cash(s, 40500); setF(s, "c1r_trade_b_retry"); men(s, -5); return "구매안전 확인증이 빠졌다. 은행에서 떼 와야 한단다. 신고는 반려, 면허세는 돌려받았다. +₩40,500, 정신 -5"; } },
        { labelKo: "계정을 하나 더 판다 (AP 1, 정직 -1)", ap: 1, integ: -1, lean: { h: -2, s: -1 }, setFlags: ["c1r_trade_b_unreg"],
          fx: function (s) { if (rand() < 0.65) { cash(s, 25000); return "새 번호로 계정을 하나 더 만들었다. 판매 내역이 두 계정에 나뉘어 쌓인다. 오늘도 팔았다. +₩25,000"; } cash(s, 5000); men(s, -6); return "새 계정이 사흘 만에 '같은 기기 중복 판매'로 묶였다. 찜해 둔 손님 연락처가 다 그 안에 있다. +₩5,000, 정신 -6"; } },
        { labelKo: "문 여사와 약정만 먼저 (AP 2)", ap: 2, lean: { t: 1 }, req: function (s) { return has(s, "c1r_trade_moon"); },
          fx: function (s) { if (rand() < p(0.5, (has(s, "c1r_trade_paid") ? 0.3 : 0) - (has(s, "c1r_trade_owe") ? 0.2 : 0))) { setF(s, "c1r_trade_b_deal"); return "약정서에 '월 외상 한도 삼십만'. 신고는 다음 달로 미뤘다. 문 여사가 말했다. \"신고 안 하면 앱에서 먼저 막혀.\""; } men(s, -4); return "문 여사가 장부를 넘겨 봤다. \"외상 날짜 한 번 넘겼잖아.\" 약정은 다음에. 정신 -4"; } }
      ] },

    { id: "ch1r_trade_b_scam", act: 2, minDay: 51, place: "bank", card: "bank", reqFlags: ["c1r_trade_b"],
      when: function (s) { return T(s) && !has(s, "c1r_trade_fake"); },
      titleKo: "반값 로고 장갑",
      descKo: "앱 쪽지. '유명 상표 로고 장갑 200켤레, 창고 정리라 반값. 선입금 ₩150,000.' 사진 속 로고가 반듯하다. 은행 ATM 앞에서 계좌번호를 다시 본다. 설 전에 풀면 세 배는 남는다고 한다.",
      choices: [
        { labelKo: "입금한다 (₩150,000)", reqCash: 150000, cash: -150000, lean: { s: -2, h: -1 },
          fx: function (s) { if (rand() < p(0.5, -(s.judgment || 0) * 0.01)) { men(s, -10); judg(s, 2); return "쪽지창이 '탈퇴한 사용자'로 바뀌었다. 지급 정지를 신청했지만 계좌는 이미 비었단다. 정신 -10, 판단 +2"; } cash(s, 220000); setF(s, "c1r_trade_fake"); return "상자가 왔다. 로고 실밥이 비뚤다. 가짜다. 일주일 동안 앱으로 다 팔았다. 돈은 들어왔다. 판매 기록도 다 남았다. +₩220,000"; } },
        { labelKo: "창구에서 계좌를 조회해 본다 (AP 2)", ap: 2, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.45, (s.judgment || 0) * 0.03)) { judg(s, 2); return "창구 직원이 화면을 돌렸다. 이 계좌로 신고가 세 건. 쪽지를 신고하고 차단했다. 판단 +2"; } judg(s, 1); men(s, -2); return "조회로는 아무것도 안 나왔다. 그래도 안 넣었다. 사흘 동안 반값 장갑이 눈에 밟혔다. 판단 +1, 정신 -2"; } },
        { labelKo: "문 여사에게 사진을 보여 준다 (AP 1)", ap: 1, lean: { t: 1 }, req: function (s) { return has(s, "c1r_trade_moon") || has(s, "c1r_trade_b_deal"); },
          fx: function (s) { if (rand() < p(0.6, has(s, "c1r_trade_b_deal") ? 0.2 : 0)) { cash(s, 60000); return "문 여사가 화면을 키웠다. \"로고값이야. 걸리면 물건 다 뺏기고 벌금 나와.\" 대신 무지 장갑 쉰 켤레를 외상으로 넣어 줬다. 일주일에 다 팔고 외상값을 갚았다. +₩60,000"; } men(s, -3); return "\"그런 거 나한테 묻지 마. 나는 몰라.\" 문 여사가 손을 저었다. 물어본 것만으로 날 다르게 보는 눈치다. 정신 -3"; } },
        { labelKo: "확인증 떼서 다시 신고한다 (₩40,500)", reqCash: 40500, cash: -40500, ap: 2, lean: { h: 1 }, req: function (s) { return has(s, "c1r_trade_b_retry") && !has(s, "c1r_job"); },
          fx: function (s) { if (rand() < p(0.7, (s.judgment || 0) * 0.01)) { setF(s, "c1r_job"); unF(s, "c1r_trade_b_retry"); chron("두 번 만에 통신판매 신고를 했다"); return "쪽지는 지우고 창구에서 구매안전 확인증을 뗐다. 오후에 주민센터로 가서 신고증을 받았다. 반값 장갑보다 이 종이가 오래 간다."; } cash(s, 40500); men(s, -4); return "확인증은 뗐는데 신고 창구가 문을 닫았다. 면허세는 내일 다시. +₩40,500, 정신 -4"; } }
      ] },

    // ───────── 3막: 한겨울, 사람과 부딪힌다 ─────────
    { id: "ch1r_trade_price_war", act: 3, minDay: 63, place: "market", card: "market", reqFlags: ["c1r_trade_a"],
      when: function (s) { return lane(s); },
      titleKo: "다섯 켤레 오천 원",
      descKo: function (s) { return "내 좌판 건너편 시장 입구에 트럭이 섰다. 확성기에서 '양말 다섯 켤레 오천 원!' 내 양말은 세 켤레 오천 원이다. " + (has(s, "c1r_trade_seok_feud") ? "석 씨가 트럭 옆에서 팔짱을 끼고 내 쪽을 본다." : has(s, "c1r_trade_seok_ok") ? "석 씨가 건너와 말한다. \"저거 한 철이야.\"" : "손님들이 트럭 쪽으로 고개를 돌린다.") + " 트럭 귤 상자엔 원산지 칸이 비어 있다."; },
      choices: [
        { labelKo: "나도 다섯 켤레 오천 원 (AP 3)", ap: 3, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.4, (has(s, "c1r_trade_eye") ? 0.15 : 0) + (has(s, "c1r_trade_a_card") ? 0.1 : 0))) { cash(s, 36000); return "백팔십 켤레를 팔았다. 한 켤레에 남는 건 이백 원. 다음 주에도 손님은 이 값을 기억한다. +₩36,000"; } var r = debtOrPay(s, 20000); men(s, -4); return "트럭은 여섯 켤레 오천 원으로 내렸다. 따라가다 뗀 값 밑으로 팔았다. 오늘은 밑졌다(" + r + "). 정신 -4"; } },
        { labelKo: "값은 지키고 단골에게 덤을 준다 (AP 2)", ap: 2, lean: { h: 1, t: 1 },
          fx: function (s) { var b = (has(s, "c1r_trade_regular") ? 0.2 : 0) + (has(s, "c1r_trade_a_book") ? 0.15 : 0) + (s.reputation || 0) * 0.005 - (has(s, "c1r_trade_a_noguild") ? 0.1 : 0);
            if (rand() < p(0.25, b)) { cash(s, 60000); setF(s, "c1r_trade_war_held"); return "단골들은 트럭 앞을 지나 내 쪽으로 왔다. 단골 하나가 \"저건 한 번 빨면 구멍 나\" 했다. 덤으로 준 핫팩이 한 상자 들었다. 트럭은 열흘 만에 떠났다. 열흘 동안 +₩60,000"; } cash(s, 12000); men(s, -6); return "단골 셋이 왔다. 나머지는 트럭으로 갔다. 열흘 내내 반나절씩 빈손이었다. +₩12,000, 정신 -6"; } },
        { labelKo: "원산지 빈칸을 구청에 신고한다 (AP 2, 정신 -3)", ap: 2, men: -3, lean: { h: 1, t: -1 },
          fx: function (s) { if (rand() < p(0.45, (s.judgment || 0) * 0.015)) { cash(s, 30000); return "이틀 뒤 단속반이 왔다. 트럭은 다른 동네로 갔다. 가기 전에 기사가 내 상자를 발로 한 번 찼다. 손님이 돌아왔다. 그 주에 +₩30,000"; } rep(-2); return "'확인하겠습니다.' 트럭은 주말 내내 있었다. 누가 신고했는지는 시장에 금방 돌았다. 평판 -2"; } },
        { labelKo: "석 씨와 묶음을 만든다 (AP 3, 체력 -6)", ap: 3, stam: -6, lean: { t: 2 }, req: function (s) { return has(s, "c1r_trade_seok_ok") || L("t", s) >= 3; },
          fx: function (s) { if (rand() < p(0.5, (s.reputation || 0) * 0.005)) { cash(s, 60000); setF(s, "c1r_trade_war_held"); return "장갑 한 켤레, 양말 두 켤레, 핫팩 다섯 개. 비닐로 묶어 만 원. 트럭엔 없는 물건이다. 스무 묶음 중 열여섯, 재료값 빼고 석 씨와 반씩 나눴다. +₩60,000"; } cash(s, 20000); return "묶음이 비싸 보였나 보다. 스무 묶음 중 여섯 팔았다. 석 씨가 \"다음엔 리본 빼자\" 했다. +₩20,000"; } }
      ] },

    { id: "ch1r_trade_refund", act: 3, minDay: 68, card: "money", reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s) && !has(s, "c1r_trade_refund_ok"); },
      titleKo: "환불해 주세요",
      descKo: function (s) { return "아침부터 문자. " + (has(s, "c1r_trade_cheated") ? "월요일 핫팩 손님이다. '서른 개 중 여덟 개가 안 데워져요. 병동에서 다 같이 봤어요.'" : has(s, "c1r_trade_b_puff") ? "'백화점 납품이라더니 상표도 없네요. 환불 안 해 주면 후기에 그대로 씁니다.'" : "'사흘 신은 양말 뒤꿈치가 났어요. 환불 돼요?' 사진이 석 장 붙어 있다.") + " 신고 버튼은 손님 쪽에도 있다."; },
      choices: [
        { labelKo: "다 환불하고 새 물건도 준다 (₩25,000)", reqCash: 25000, cash: -25000, lean: { h: 2, t: 1 },
          fx: function (s) { setF(s, "c1r_trade_refund_ok"); if (has(s, "c1r_trade_cheated")) { unF(s, "c1r_trade_cheated"); rep(1); return "새 핫팩 서른 개를 들고 병동 앞까지 갔다. 그가 말했다. \"다음부턴 세어 볼게요.\" 월요일 주문은 이어졌다. 평판 +1"; } if (has(s, "c1r_trade_b_puff")) { rep(1); return "환불하고 장갑 한 켤레를 얹었다. 후기는 '물건은 그냥, 환불은 빨라요'로 남았다. 글 설명은 그날 밤 고쳤다. 평판 +1"; } rep(4); return "돈을 돌려주고 새 양말 두 켤레를 얹었다. 손님이 그 사진을 올렸다. '여기 환불 확실함.' 평판 +4"; } },
        { labelKo: "반만 돌려준다 (₩10,000)", reqCash: 10000, cash: -10000, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.45, (s.reputation || 0) * 0.01 - (has(s, "c1r_trade_cheated") || has(s, "c1r_trade_b_puff") ? 0.2 : 0))) { return "\"신은 건 맞으니까요.\" 손님이 반을 받고 끝냈다. 장부에 '환불 반'이라고 적었다."; } rep(-3); return "후기에 별 두 개가 붙었다. '반만 돌려줌.' 그 주 문의가 눈에 띄게 줄었다. 평판 -3"; } },
        { labelKo: "쓴 물건은 안 된다고 한다 (정신 -2)", men: -2, lean: { h: -1, t: -1 },
          fx: function (s) { if (has(s, "c1r_trade_cheated")) { unF(s, "c1r_trade_regular"); rep(-6); return "월요일 주문이 끊겼다. 병동 단톡방에 내 좌판 사진이 돌았다는 얘기를 들었다. 평판 -6"; } if (has(s, "c1r_trade_b_puff")) { rep(-5); men(s, -4); return "후기가 올라왔다. '백화점 납품 아님. 환불 거부.' 찜이 반으로 줄었다. 평판 -5, 정신 -4"; } if (rand() < 0.5) { return "\"그럼 됐어요.\" 짧은 답이 왔다. 그걸로 끝인지, 아닌지는 모르겠다."; } rep(-3); return "그 손님이 동네 커뮤니티에 사진을 올렸다. 댓글이 열두 개. 평판 -3"; } }
      ] },

    { id: "ch1r_trade_moon_crisis", act: 3, actTo: 4, minDay: 74, place: "market", card: "market",
      when: function (s) { return lane(s) && !has(s, "c1r_trade_moon_kept") && !has(s, "c1r_trade_moon_lost"); },
      titleKo: "문 상회의 겨울",
      descKo: function (s) { return "문 상회 셔터가 반만 올라가 있다. 문 여사 눈이 부었다. 큰 거래처가 부도가 났단다. \"외상값 있는 사람들 이번 주에 좀 줘. 나도 물건값 막아야 돼.\"" + (has(s, "c1r_trade_owe") || has(s, "c1r_trade_b_deal") ? " 장부에 내 이름도 있다." : " 장부에 내 이름은 없다. 창고에 설 물량으로 받아 둔 내복이 쌓여 있다."); },
      choices: [
        { labelKo: "외상 갚고 설 선금 ₩150,000 (AP 1)", reqCash: 150000, cash: -150000, ap: 1, lean: { t: 2, s: -1 },
          fx: function (s) { setF(s, "c1r_trade_moon_kept"); var o = has(s, "c1r_trade_owe"), dep = o ? 114000 : 150000; if (o) { s.debt = Math.max(0, (s.debt || 0) - 36000); unF(s, "c1r_trade_owe"); }
            if (rand() < p(0.3, -(s.judgment || 0) * 0.01)) { var back = Math.round(dep / 2); cash(s, back); men(s, -6); return (o ? "외상 ₩36,000부터 갚았다(빚 -₩36,000). " : "") + "선금 " + fmtKRW(dep) + "을 낸 지 열흘 뒤, 문 상회 셔터에 '정리 중' 종이가 붙었다. 문 여사가 반을 돌려줬다. 나머지는 장사가 돌면 준단다. +" + fmtKRW(back) + ", 정신 -6"; }
            setF(s, "c1r_trade_preorder"); return (o ? "외상 ₩36,000부터 갚았다(빚 -₩36,000). " : "") + "선금 " + fmtKRW(dep) + "이 장부에 적혔다. 문 여사가 돈을 세다 말고 내 손등을 두 번 두드렸다. \"설엔 제일 좋은 물건부터 네 거야.\" 그 돈이 설까지 묶인다."; } },
        { labelKo: "갚을 것만 갚는다 (AP 1, 정신 -2)", ap: 1, men: -2, lean: { h: 1 },
          fx: function (s) { if (has(s, "c1r_trade_owe")) { if ((s.cash || 0) >= 36000) { cash(s, -36000); s.debt = Math.max(0, (s.debt || 0) - 36000); unF(s, "c1r_trade_owe"); return "외상 삼만 육천 원을 냈다. 문 여사가 장부의 내 줄을 지웠다. 그 이상은 없었다. 서로 그 정도 사이다. -₩36,000, 빚 -₩36,000"; } setF(s, "c1r_trade_moon_lost"); men(s, -5); return "외상 삼만 육천 원이 지금 없다. 문 여사가 내 줄에 빨간 동그라미를 쳤다. 정신 -5"; } if (rand() < 0.5) { return "갚을 게 없다. 문 여사가 고개만 끄덕였다. 다음 주 좋은 물건 소식은 다른 사람 좌판에서 먼저 들렸다."; } cash(s, 5000); return "갚을 게 없다. 문 여사가 남은 귤 한 봉지를 쥐여 줬다. 팔아서 오천 원. +₩5,000"; } },
        { labelKo: "창고 내복을 원가에 떠안는다 (₩80,000)", reqCash: 80000, cash: -80000, lean: { s: -2, t: 1 },
          fx: function (s) { setF(s, "c1r_trade_moon_kept"); setF(s, "c1r_trade_winterstock"); if (rand() < p(0.45, (has(s, "c1r_trade_eye") ? 0.15 : 0) + (has(s, "c1r_trade_a_book") ? 0.1 : 0))) { cash(s, 100000); return "내복 마흔 벌, 한 벌에 오천 원 받는다. 문 여사가 \"이 은혜 안 잊어\" 했다. 한파가 와서 열흘 만에 스무 벌이 나갔다. 남은 스무 벌은 설까지 들고 간다. +₩100,000"; } cash(s, 15000); return "내복 마흔 벌. 문 여사가 \"이 은혜 안 잊어\" 했다. 날이 풀려서 세 벌만 나갔다. 나머지가 잠자리 옆에 쌓였다. +₩15,000"; } },
        { labelKo: "지금은 못 준다고 한다 (정신 -4)", men: -4, lean: { t: -2, s: 1 }, setFlags: ["c1r_trade_moon_lost"],
          fx: function (s) { if (has(s, "c1r_trade_owe") || has(s, "c1r_trade_b_deal")) { return "문 여사가 장부에 빨간 줄을 그었다. \"다음부턴 현금.\" 목소리가 처음 만난 날보다 차가웠다."; } if (rand() < 0.5) { cash(s, 8000); return "\"그래, 너도 힘들지.\" 문 여사가 말했다. 그 주 핫팩은 다른 데서 팔백 원 싸게 뗐다. +₩8,000"; } return "\"그래, 너도 힘들지.\" 다음 주 좋은 물건은 다른 사람 좌판에 먼저 가 있었다."; } }
      ] },

    { id: "ch1r_trade_left_moon", act: 3, actTo: 4, minDay: 82, place: "market", card: "market", reqFlags: ["c1r_trade_left"],
      when: function (s) { return T(s); },
      titleKo: "설 앞 일손",
      descKo: "도매시장 앞을 지나다 문 상회 아주머니에게 붙잡혔다. \"좌판 접었다며. 설 앞 열흘만 새벽 포장 해. 하루 칠만.\" 지금 하는 일과 시간이 겹친다. 상자 쌓인 통로가 낯익다.",
      choices: [
        { labelKo: "이틀만 새벽 포장을 한다 (AP 5, 체력 -20)", ap: 5, stam: -20, lean: { t: 1 },
          fx: function (s) { cash(s, 140000); if ((s.stamina || 0) < 25) { men(s, -6); return "새벽 세 시부터 상자를 접었다. 이틀에 십사만 원. 셋째 날 아침엔 일어나지 못했다. 접었던 장사의 무게가 다시 왔다. +₩140,000, 정신 -6"; } return "새벽 세 시부터 상자를 접었다. 이틀에 십사만 원. 아주머니가 \"손이 아직 기억하네\" 했다. +₩140,000"; } },
        { labelKo: "물건만 조금 떼다 설에 판다 (₩30,000)", reqCash: 30000, cash: -30000, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.45, (has(s, "c1r_trade_eye") ? 0.2 : 0) + (s.judgment || 0) * 0.01)) { cash(s, 68000); return "내복 선물 세트 열 개. 주말 하루 역 앞에 섰다. 다 나갔다. 접길 잘한 건지 모르겠다. +₩68,000"; } cash(s, 22000); return "선물 세트 열 개 중 셋이 팔렸다. 나머지는 친척 줄 데도 없다. +₩22,000"; } },
        { labelKo: "지금 일이 먼저라고 한다 (정신 -3)", men: -3, lean: { s: 1 },
          fx: function (s) { if (has(s, "c1r_trade_moon")) { return "아주머니가 \"그래, 잘 살아\" 하고 상자를 들었다. 외상 장부에 내 이름이 있던 쪽은 이제 다른 사람 차지다."; } return "아주머니는 벌써 다른 청년을 부르고 있었다. 돌아서는데 핫팩 냄새가 났다."; } }
      ] },

    { id: "ch1r_trade_snow_stock", act: 2, minDay: 53, place: "market", card: "snow",
      when: function (s) { return lane(s); },
      titleKo: "폭설 예보 사흘",
      descKo: function (s) { return "목요일부터 사흘 폭설 예보. 문 상회 앞에 방수 덧신과 털장갑이 쌓였다. 덧신 30켤레 ₩60,000(하나 ₩5,000에 판다), 장갑 40켤레 ₩60,000(하나 ₩3,500). " + (has(s, "c1r_trade_a") ? "좌판 천막에 눈이 쌓이면 손님이 안 온다." : "카트는 눈길에서 바퀴가 안 돈다."); },
      choices: [
        { labelKo: "방수 덧신 30켤레 (₩60,000, AP 3)", reqCash: 60000, cash: -60000, ap: 3, lean: { s: -1 },
          fx: function (s) { var r = 0.4 + (s.judgment || 0) * 0.005 + (has(s, "c1r_trade_eye") ? 0.15 : 0) + (has(s, "c1r_trade_ledger") ? 0.1 : 0) - (has(s, "c1r_trade_b") ? 0.1 : 0) + rand() * 0.3; return "눈은 예보대로 왔다. " + sell(s, "덧신", 60000, 30, 5000, r); } },
        { labelKo: "털장갑 40켤레 (₩60,000, AP 3)", reqCash: 60000, cash: -60000, ap: 3, lean: { t: 1 },
          fx: function (s) { var r = 0.45 + (has(s, "c1r_trade_a_book") ? 0.1 : 0) + (has(s, "c1r_trade_b_honest") ? 0.1 : 0) - (has(s, "c1r_trade_seok_feud") ? 0.1 : 0) + rand() * 0.3; return (has(s, "c1r_trade_seok_feud") ? "석 씨가 장갑값을 오백 원 내렸다. " : "장갑은 눈 온 다음 날 더 나갔다. ") + sell(s, "털장갑", 60000, 40, 3500, r); } },
        { labelKo: "눈 오는 사흘은 쉰다 (정신 -2)", men: -2, lean: { s: 2 },
          fx: function (s) { if (rand() < 0.35) { men(s, -3); return "예보가 빗나갔다. 사흘 내내 진눈깨비만 왔다. 옆 좌판은 덧신을 다 팔았다. 정신 합계 -5"; } stam(s, 8); return "사흘 내내 눈이었다. 쉬는 동안 공책을 정리했다. 체력 +8"; } }
      ] },

    { id: "ch1r_trade_price_war_b", act: 3, minDay: 63, place: "park", card: "street", reqFlags: ["c1r_trade_b"],
      when: function (s) { return lane(s); },
      titleKo: "역 앞 확성기",
      descKo: "카트를 끌고 온 역 앞 장터에 양말 트럭이 섰다. '다섯 켤레 오천 원!' 내 카트엔 세 켤레 오천 원짜리 양말 여든 켤레. 앱에 올린 같은 양말 글에도 '트럭이 더 싸던데요' 댓글이 달렸다.",
      choices: [
        { labelKo: "대학가로 카트를 돌린다 (AP 3, 체력 -10)", ap: 3, stam: -10, lean: { s: 1, t: -1 },
          fx: function (s) { var r = 0.35 + (has(s, "c1r_trade_eye") ? 0.2 : 0) + (wx(s) === "rain" ? 0.15 : 0) + rand() * 0.25; return "지하철로 네 정거장. 대학가엔 트럭이 없다. " + sell(s, "양말", 0, 80, 1700, r).replace(", 뗀 값 ₩0, 남긴 돈", ", 이미 떼 둔 물건이라 남긴 돈"); } },
        { labelKo: "'세 켤레에 핫팩 하나' 글을 올린다 (AP 2)", ap: 2, lean: { h: 1, t: 1 },
          fx: function (s) { if (rand() < p(0.3, (has(s, "c1r_trade_b_honest") ? 0.25 : 0) + (s.reputation || 0) * 0.005)) { cash(s, 56000); setF(s, "c1r_trade_war_held"); return "후기 보고 온 단골들이 트럭 대신 쪽지를 보냈다. 양말 서른여섯 묶음, 핫팩 덤 서른여섯 개 값 빼고 +₩56,000. 트럭은 열흘 만에 떠났다."; } cash(s, 16000); men(s, -3); return "쪽지는 네 개. 핫팩 덤만 나갔다. +₩8,000, 정신 -3"; } },
        { labelKo: "석 씨와 묶음을 만든다 (AP 3, 체력 -6)", ap: 3, stam: -6, lean: { t: 2 }, req: function (s) { return has(s, "c1r_trade_seok_ok") || L("t", s) >= 3; },
          fx: function (s) { if (rand() < p(0.5, (s.reputation || 0) * 0.005)) { cash(s, 60000); setF(s, "c1r_trade_war_held"); return "장갑 한 켤레, 양말 두 켤레, 핫팩 다섯 개를 비닐로 묶어 만 원. 트럭엔 없는 물건이다. 스무 묶음 중 열여섯, 재료값 빼고 석 씨와 반씩. +₩60,000"; } cash(s, 20000); return "묶음이 비싸 보였나 보다. 스무 묶음 중 여섯. 석 씨가 \"다음엔 리본 빼자\" 했다. +₩20,000"; } }
      ] },

    { id: "ch1r_trade_neighbor_sick", act: 3, minDay: 77, card: "neighbor", reqFlags: ["c1r_lane"],
      when: function (s) { return lane(s); },
      titleKo: "옆자리가 비었다",
      descKo: function (s) { return has(s, "c1r_trade_a") ? "옆 좌판 나물 할머니가 빙판에 넘어져 입원했다. 아들 전화. \"엄마 나물, 오늘 못 팔면 버려요. 봉지에 ₩2,000. 판 돈 절반은 가져요.\" 나물 마흔 봉지가 할머니 자리에 있다." : "석 씨가 독감이다. 문자. '장갑 마흔 켤레 맡길 테니 같이 팔아 줄 수 있나. 하나 ₩3,000, 판 돈 절반은 네 거.'" + (has(s, "c1r_trade_seok_feud") ? " 나한테 왜, 싶다." : ""); },
      choices: [
        { labelKo: "옆자리까지 같이 판다 (AP 4, 체력 -10)", ap: 4, stam: -10, lean: { t: 2 },
          fx: function (s) { var a = has(s, "c1r_trade_a"), price = a ? 2000 : 3000, r = 0.5 + (s.reputation || 0) * 0.005 + rand() * 0.3, k = Math.round(40 * Math.min(1, r)), mine = Math.round(k * price * 0.5); cash(s, mine); rep(3); return (a ? "나물" : "장갑") + " 마흔 개 중 " + k + "개. 판 돈 " + fmtKRW(k * price) + "은 봉투에 넣어 두고 내 몫 절반만 뺐다. 내 물건은 평소 반밖에 못 봤다. +" + fmtKRW(mine) + ", 평판 +3"; } },
        { labelKo: "물건만 받아 내 자리에 놓는다 (AP 1)", ap: 1, lean: { t: 1, s: 1 },
          fx: function (s) { var price = has(s, "c1r_trade_a") ? 2000 : 3000, k = Math.round(40 * (0.25 + rand() * 0.2)), mine = Math.round(k * price * 0.5); cash(s, mine); rep(1); return "내 물건 옆에 놓았다. 마흔 개 중 " + k + "개. 나머진 돌려보냈다. 내 몫 +" + fmtKRW(mine) + ", 평판 +1"; } },
        { labelKo: "내 장사도 빠듯하다고 한다 (정신 -3)", men: -3, lean: { t: -2 },
          fx: function (s) { if (rand() < 0.5) { rep(-2); return "답장이 짧았다. '그래.' 그 주에 옆자리는 비어 있었고, 그 앞을 지나는 손님도 줄었다. 평판 -2"; } return "답장이 왔다. '그래, 고마워 말해 줘서.' 그날 내 매상은 그대로였다. 마음은 그대로가 아니었다."; } }
      ] },

    // ───────── 4막: 설 대목 ─────────
    { id: "ch1r_trade_seol_omen", act: 4, minDay: 91, place: "bank", card: "bank",
      when: function (s) { return lane(s) && !seenFinal(s); },
      titleKo: "설 물량 계산",
      descKo: function (s) { return "설까지 " + Math.max(2, 100 - (s.day || 91)) + "일. 은행 번호표를 뽑고 앉아 공책을 편다. 작년 설에 역 앞 양말이 얼마나 나갔는지 나는 모른다. 아는 건 내 석 달 치다. 창구 옆에 '소상공인 명절 운영자금 ₩1,000,000' 안내문." + (has(s, "c1r_trade_moon_lost") ? " 문 상회는 이제 현금만 받는다." : ""); },
      choices: [
        { labelKo: "석 달 장부로 물량을 잰다 (AP 3, 장부 필요)", ap: 3, lean: { s: 1 }, req: function (s) { return has(s, "c1r_trade_ledger") || has(s, "c1r_trade_a_book") || L("s", s) >= 3; },
          fx: function (s) { setF(s, "c1r_trade_plan"); judg(s, 2); return "비 온 날, 한파 온 날, 월요일. 내 공책이 말한다. 설 앞엔 핫팩보다 내복 세트, 귤은 사흘 전부터. 몇 상자까지가 내가 팔 수 있는 양인지 숫자가 나왔다. 판단 +2"; } },
        { labelKo: "문 상회에 계약금을 낸다 (₩100,000)", reqCash: 100000, cash: -100000, lean: { t: 1, s: -1 }, setFlags: ["c1r_trade_preorder"], req: function (s) { return !has(s, "c1r_trade_preorder"); },
          fx: function (s) { if (has(s, "c1r_trade_moon_kept")) { return "문 여사가 창고 안쪽 상자부터 빼 줬다. 단가도 지난달 값. \"약속했잖아.\" 계약금 십만 원은 물건값에서 뺀단다."; } if (rand() < 0.5) { return "계약금을 받고 물량을 잡아 줬다. 단가는 대목 값이다. 그래도 물건은 확보했다."; } men(s, -4); return "계약금을 받긴 했는데 남은 건 색이 칙칙한 내복뿐이다. 좋은 건 단골 거래처가 먼저 가져갔다. 정신 -4"; } },
        { labelKo: "운영자금 대출을 상담한다 (AP 2)", ap: 2, lean: { s: -2 },
          fx: function (s) { if (rand() < p(0.4, ((s.credit || 0) >= 550 ? 0.2 : -0.1) + (has(s, "c1r_job") ? 0.2 : 0))) { cash(s, 1000000); s.debt = (s.debt || 0) + 1000000; setF(s, "c1r_trade_loan"); return "백만 원이 통장에 찍혔다. 연 4.5%, 설 지나고 다음 달부터 갚는다. 통장 숫자가 일곱 자리다. 내 돈이 아니다. +₩1,000,000, 빚 +₩1,000,000"; } men(s, -5); return "\"사업자 이력이 짧으셔서요.\" 번호표 백십삼 번이 손에서 구겨졌다. 정신 -5"; } },
        { labelKo: "무리하지 말자고 그냥 나온다 (정신 -2)", men: -2, lean: { s: 2 },
          fx: function (s) { if (rand() < 0.5) { return "번호표를 접어 주머니에 넣었다. 나오는 길에 시장 트럭들이 짐을 싣는 걸 봤다. 다들 크게 떼는 눈치다."; } cash(s, 12000); return "은행을 나와 역 앞에 섰다. 그 시간에 핫팩 한 상자가 나갔다. 계산은 내일 해도 된다. +₩12,000"; } }
      ] },

    { id: "ch1r_trade_seol_wrap", act: 4, minDay: 92, place: "market", card: "holiday",
      when: function (s) { return lane(s) && !seenFinal(s); },
      titleKo: "보자기 포장",
      descKo: "설 선물로 내복 세트가 나가기 시작했다. 비닐 포장 그대로면 ₩12,000. 보자기로 싸면 ₩15,000을 받는다. 보자기 20장에 ₩30,000. 하나 싸는 데 5분. 그 5분 동안 손님 하나를 놓칠 수도 있다.",
      choices: [
        { labelKo: "보자기 20장을 사서 싼다 (₩30,000, AP 3)", reqCash: 30000, cash: -30000, ap: 3, lean: { s: -1 }, setFlags: ["c1r_trade_wrap"],
          fx: function (s) { var r = 0.4 + (s.reputation || 0) * 0.004 + (has(s, "c1r_trade_regular") ? 0.1 : 0) + (has(s, "c1r_trade_a_book") ? 0.1 : 0) + (has(s, "c1r_trade_eye") ? 0.1 : 0) + rand() * 0.25, k = Math.round(20 * Math.min(1, r)), got = k * 3000, net = got - 30000; cash(s, got); return "보자기 세트 20개 중 " + k + "개가 나갔다. 웃돈 ₩3,000씩 " + fmtKRW(got) + ", 보자기 값 ₩30,000 빼면 " + (net >= 0 ? "+" : "-") + fmtKRW(Math.abs(net)) + ". " + (k < 20 ? "남은 보자기는 설 당일에 쓴다." : "손님이 보자기째 사진을 찍어 갔다."); } },
        { labelKo: "그 시간에 하나라도 더 판다 (AP 2)", ap: 2, lean: { s: 1 },
          fx: function (s) { var k = Math.round(4 + rand() * 4 + (has(s, "c1r_trade_regular") || has(s, "c1r_trade_a_book") ? 2 : 0)); cash(s, k * 4000); return "비닐 세트 그대로 " + k + "개를 더 팔았다. 하나에 남는 돈 ₩4,000, +" + fmtKRW(k * 4000) + ". 보자기 세트를 찾던 손님 둘은 건너편으로 갔다."; } }
      ] },

    { id: "ch1r_trade_seol_tent", act: 4, minDay: 93, place: "park", card: "snow",
      when: function (s) { return lane(s) && !seenFinal(s); },
      titleKo: "설 전날 눈 예보",
      descKo: "설 전날 눈 예보. 대목 마지막 날이다. 역 앞에서 쓸 비닐 천막이 ₩35,000. 오늘 귤 열다섯 봉지를 들고 나왔다. 봉지에 ₩3,000. 눈이 오면 귤이 얼고, 손님은 처마 밑으로 숨는다.",
      choices: [
        { labelKo: "비닐 천막을 산다 (₩35,000)", reqCash: 35000, cash: -35000, lean: { s: 1 }, setFlags: ["c1r_trade_tent"],
          fx: function (s) { var k = Math.round(15 * Math.min(1, 0.6 + rand() * 0.4)), got = k * 3000; cash(s, got); return "천막 밑에 줄이 생겼다. 귤 " + k + "봉지 " + fmtKRW(got) + ", 천막값 빼면 " + (got >= 35000 ? "+" : "-") + fmtKRW(Math.abs(got - 35000)) + ". 설 전날도 이 천막을 친다."; } },
        { labelKo: "귤 대신 핫팩 60개를 더 뗀다 (₩24,000)", reqCash: 24000, cash: -24000, lean: { s: -1 },
          fx: function (s) { var r = 0.5 + (has(s, "c1r_trade_eye") ? 0.2 : 0) + rand() * 0.25; return "눈발이 날리기 시작했다. " + sell(s, "핫팩", 24000, 60, 1000, r) + " 귤은 가방 속에서 버텼다."; } },
        { labelKo: "예보를 믿지 않는다 (정신 -2)", men: -2, lean: { s: -2 },
          fx: function (s) { if (rand() < 0.6) { var k = Math.min(s.cash || 0, 15000); cash(s, -k); return "오후 세 시에 눈이 쏟아졌다. 귤 다섯 봉지가 얼어 반값에도 안 나갔다. 다시 떼느라 -" + fmtKRW(k) + ". 정신 -2"; } cash(s, 30000); return "눈은 밤에 왔다. 낮 동안 귤 열 봉지를 팔았다. +₩30,000. 설 전날은 어떨지 모른다. 정신 -2"; } }
      ] },

    // 마지막 판: a(시장 안 한 평 좌판)와 b(보따리·역 앞·앱)를 나눈다. 숫자 구조는 같고 장면과 물건이 다르다.
    { id: "ch1r_trade_a_final_allin", act: 4, minDay: 96, card: "holiday", must: true, reqFlags: ["c1r_lane", "c1r_trade_a"],
      when: function (s) { return lane(s) && has(s, "c1r_allin") && !resolved(s); },
      pass: { labelKo: "남은 재고만 들고 장에 선다", hintKo: "뗄 돈도 외상도 모자라다", lean: { s: 1 }, fx: function (s) { return keepBroke(s, "지난달 팔다 남은 내복 한 상자를 좌판에 깔았다. 옆 좌판들이 상자를 천막 높이까지 쌓을 때 내 자리는 반이 비어 있었다."); } },
      titleKo: "설 대목, 내복 물량",
      descKo: function (s) { return seolKo(s) + " 새벽, 문 상회 앞. 내 한 평 좌판에 얼마나 쌓을지 정해야 한다. 못 팔면 설 다음 날부터 반값이다. 잃을 수 있는 돈: 70벌 최대 ₩700,000, 35벌 ₩350,000, 외상 30벌 빚 ₩300,000" + (has(s, "c1r_trade_loan") ? ", 대출 트럭분 ₩800,000." : "."); },
      choices: [
        { labelKo: "내복 70벌 (내 돈 30만 원+외상 40만)", reqCash: 300000, cash: -300000, stam: -15, lean: { s: -2 }, chron: "설 대목에 내복 70벌을 모은 돈과 외상으로 뗐다",
          fx: function (s) { if (rand() < p(0.17, edge(s) + (s.judgment || 0) * 0.005)) { cash(s, 2400000); setF(s, "c1r_trade_win"); chron("설 대목에 내복을 다 팔고 점포 보증금을 모았다"); return "설 전날 밤 열한 시, 좌판의 마지막 내복 세트가 나갔다. 빈 상자를 접는 손이 떨렸다. 외상 사십만 원을 먼저 갚고 이백사십만 원이 남았다. 넣은 삼십만 원을 빼도 +₩2,100,000. 문 여사가 시장 안 두 평 반 점포 번호를 줬다." + why(s); }
            setF(s, "c1r_trade_fall"); men(s, -15); cash(s, 100000); var r = debtOrPay(s, 400000 + (has(s, "c1r_trade_fake") ? 100000 : 0)); chron("설 대목 내복이 좌판 뒤에 남았다");
            return "설 다음 날, 내복 상자 스물두 개가 좌판 뒤에 그대로였다. " + (has(s, "c1r_trade_fake") ? "대목 단속에 로고 장갑이 걸려 벌금 십만 원이 얹혔다. " : "대목 손님은 시장 입구 트럭으로 갔다. ") + "반값에 넘겨 +₩100,000을 건졌다. 넣은 삼십만 원은 상자로 남았고 외상이 남았다(" + r + "). 정신 -15." + why(s); } },
        { labelKo: "내복 35벌 (15만 원+외상 20만, AP 2)", reqCash: 150000, cash: -150000, ap: 2, stam: -10, lean: { s: -1 }, chron: "설 대목에 내복 35벌을 뗐다",
          fx: function (s) { if (rand() < p(0.17, edge(s) + (s.judgment || 0) * 0.005)) { cash(s, 1300000); setF(s, "c1r_trade_win"); chron("설 대목에 내복을 다 팔고 점포 보증금을 모았다"); return "설 전날 오후 네 시에 좌판이 비었다. 줄 선 손님에게 \"다 나갔어요\" 하는 게 처음이었다. 외상 이십만 원을 갚고 백삼십만 원이 남았다. 넣은 십오만 원을 빼도 +₩1,150,000. 문 여사가 점포 하나를 귀띔했다." + why(s); }
            setF(s, "c1r_trade_fall"); men(s, -10); var r = debtOrPay(s, 200000); chron("설 대목 내복이 좌판 뒤에 남았다");
            return "설 전날까지 반이 남았다. 대목 손님은 역 건너 대형 마트로 갔다. 넣은 십오만 원은 상자로 남았고 외상 이십만 원을 갚아야 한다(" + r + "). 설날 아침, 좌판 천막 밑 상자를 세다 말았다. 정신 -10." + why(s); } },
        { labelKo: "대출금으로 트럭 한 대분 (₩1,000,000)", reqCash: 1000000, cash: -1000000, stam: -15, lean: { s: -2 }, req: function (s) { return has(s, "c1r_trade_loan"); }, chron: "설 대목에 대출금으로 트럭 한 대분을 뗐다",
          fx: function (s) { setF(s, "c1r_trade_went_loan"); if (rand() < p(0.15, edge(s) + (s.judgment || 0) * 0.005)) { cash(s, 2800000); setF(s, "c1r_trade_win"); chron("설 대목에 트럭 한 대분을 다 팔았다"); return "트럭 한 대분이 사흘 만에 비었다. 건어물 사장까지 좌판 앞에 서서 거들었다. 넣은 백만 원을 빼도 +₩1,800,000. 대출은 남았지만 갚을 돈이 통장에 있다. 은행 직원이 나를 '사장님'이라고 불렀다." + why(s); }
            setF(s, "c1r_trade_fall"); men(s, -18); cash(s, 200000); chron("설 대목에 대출금으로 뗀 물건이 남았다");
            return "트럭 반이 남았다. 설 다음 날 반값, 그다음 날 삼분의 일 값. +₩200,000을 건졌다. 넣은 백만 원에서 팔십만 원이 사라졌고, 대출 백만 원은 빚으로 그대로다. 정신 -18." + why(s); } },
        { labelKo: "외상으로만 30벌 (외상 ₩300,000)", stam: -10, cred: -15, lean: { s: -1, t: 1 }, req: function (s) { return has(s, "c1r_trade_moon_kept") || has(s, "c1r_trade_b_deal"); }, chron: "설 대목에 문 여사 외상으로 내복을 받았다",
          fx: function (s) { setF(s, "c1r_trade_went_credit"); if (rand() < p(0.15, edge(s) + (s.judgment || 0) * 0.005)) { cash(s, 1100000); setF(s, "c1r_trade_win"); chron("설 대목에 외상 물건을 다 팔고 보증금 반을 모았다"); return "외상으로 받은 내복 서른 벌이 설 전날 저녁에 다 나갔다. 외상을 갚고 +₩1,100,000. 문 여사가 장부의 내 줄 옆에 '믿을 만함'이라고 적었다. 점포 보증금 이백의 반이 넘게 생겼다. 외상 한도를 다 써서 신용 -15." + why(s); }
            setF(s, "c1r_trade_fall"); men(s, -10); var r = debtOrPay(s, 300000); chron("설 대목 외상이 빚으로 남았다");
            return "외상으로 받은 상자 열다섯 개가 설 다음 날까지 남았다. 문 여사는 반품 대신 다음 달까지 기다려 준단다. 외상 삼십만 원(" + r + "). 신용 -15, 정신 -10." + why(s); } }
      ] },

    { id: "ch1r_trade_b_final_allin", act: 4, minDay: 96, card: "holiday", must: true, reqFlags: ["c1r_lane", "c1r_trade_b"],
      when: function (s) { return lane(s) && has(s, "c1r_allin") && !resolved(s); },
      pass: { labelKo: "남은 재고만 싣고 돈다", hintKo: "뗄 돈도 외상도 모자라다", lean: { s: 1 }, fx: function (s) { return keepBroke(s, "팔다 남은 양말 한 상자를 카트에 실었다. 장터마다 선물 세트가 쌓여 있었고 내 카트는 반이 비어 있었다."); } },
      titleKo: "설 대목, 카트 물량",
      descKo: function (s) { return seolKo(s) + " 새벽. 사흘 동안 역 앞 장터, 병원 앞, 앱 주문을 돌며 팔 양말 선물 세트를 뗀다. 카트 한 대로는 모자라다. 잃을 수 있는 돈: 100세트 최대 ₩700,000, 50세트 ₩350,000, 외상 40세트 빚 ₩300,000" + (has(s, "c1r_trade_loan") ? ", 대출 트럭분 ₩800,000." : "."); },
      choices: [
        { labelKo: "양말 세트 100개 (30만 원+외상 40만)", reqCash: 300000, cash: -300000, stam: -15, lean: { s: -2 }, chron: "설 대목에 양말 세트 100개를 모은 돈과 외상으로 뗐다",
          fx: function (s) { if (rand() < p(0.17, edge(s) + (s.judgment || 0) * 0.005)) { cash(s, 2400000); setF(s, "c1r_trade_win"); chron("설 대목에 양말 세트를 다 팔고 가게 보증금을 모았다"); return "사흘 동안 카트를 세 번 비웠다. 앱 주문은 석 씨 좌판 옆에서 직접 건넸다. 외상 사십만 원을 갚고 이백사십만 원이 남았다. 넣은 삼십만 원을 빼도 +₩2,100,000. 역 지하상가 빈 칸 전화번호를 받아 적었다." + why(s); }
            setF(s, "c1r_trade_fall"); men(s, -15); cash(s, 100000); var r = debtOrPay(s, 400000 + (has(s, "c1r_trade_fake") ? 100000 : 0)); chron("설 대목 양말 세트가 상자째 남았다");
            return "설 다음 날, 양말 세트 상자 스무 개가 잠자리 옆에 쌓였다. " + (has(s, "c1r_trade_fake") ? "앱에 신고가 들어와 로고 장갑 판매 기록으로 벌금 십만 원이 얹혔다. " : "장터마다 같은 세트가 깔려 있었다. ") + "앱에 반값으로 올려 +₩100,000을 건졌다. 넣은 삼십만 원은 상자로 남았고 외상이 남았다(" + r + "). 정신 -15." + why(s); } },
        { labelKo: "양말 세트 50개 (15만 원+외상 20만, AP 2)", reqCash: 150000, cash: -150000, ap: 2, stam: -10, lean: { s: -1 }, chron: "설 대목에 양말 세트 50개를 뗐다",
          fx: function (s) { if (rand() < p(0.17, edge(s) + (s.judgment || 0) * 0.005)) { cash(s, 1300000); setF(s, "c1r_trade_win"); chron("설 대목에 양말 세트를 다 팔고 가게 보증금을 모았다"); return "설 전날 오후, 카트가 가벼워졌다. 앱에 '품절'을 처음 눌렀다. 외상 이십만 원을 갚고 백삼십만 원이 남았다. 넣은 십오만 원을 빼도 +₩1,150,000. 석 씨가 지하상가 빈 칸 얘기를 해 줬다." + why(s); }
            setF(s, "c1r_trade_fall"); men(s, -10); var r = debtOrPay(s, 200000); chron("설 대목 양말 세트가 상자째 남았다");
            return "설 전날까지 반이 남았다. 카트 바퀴 하나가 눈길에서 나갔다. 넣은 십오만 원은 상자로 남았고 외상 이십만 원을 갚아야 한다(" + r + "). 앱 찜은 늘었는데 주문은 안 왔다. 정신 -10." + why(s); } },
        { labelKo: "대출금으로 트럭 한 대분 (₩1,000,000)", reqCash: 1000000, cash: -1000000, stam: -15, lean: { s: -2 }, req: function (s) { return has(s, "c1r_trade_loan"); }, chron: "설 대목에 대출금으로 트럭 한 대분을 뗐다",
          fx: function (s) { setF(s, "c1r_trade_went_loan"); if (rand() < p(0.15, edge(s) + (s.judgment || 0) * 0.005)) { cash(s, 2800000); setF(s, "c1r_trade_win"); chron("설 대목에 트럭 한 대분을 다 팔았다"); return "트럭 한 대분을 장터 세 곳과 앱으로 나눠 팔았다. 석 씨 좌판까지 빌렸다. 넣은 백만 원을 빼도 +₩1,800,000. 대출은 남았지만 갚을 돈이 통장에 있다. 은행 직원이 나를 '사장님'이라고 불렀다." + why(s); }
            setF(s, "c1r_trade_fall"); men(s, -18); cash(s, 200000); chron("설 대목에 대출금으로 뗀 물건이 남았다");
            return "트럭 반이 남았다. 빌린 창고 한 칸에 상자를 쌓고 앱에 반값, 다시 삼분의 일 값. +₩200,000을 건졌다. 넣은 백만 원에서 팔십만 원이 사라졌고, 대출 백만 원은 빚으로 그대로다. 정신 -18." + why(s); } },
        { labelKo: "외상으로만 40세트 (외상 ₩300,000)", stam: -10, cred: -15, lean: { s: -1, t: 1 }, req: function (s) { return has(s, "c1r_trade_moon_kept") || has(s, "c1r_trade_b_deal"); }, chron: "설 대목에 문 여사 외상으로 양말 세트를 받았다",
          fx: function (s) { setF(s, "c1r_trade_went_credit"); if (rand() < p(0.15, edge(s) + (s.judgment || 0) * 0.005)) { cash(s, 1100000); setF(s, "c1r_trade_win"); chron("설 대목에 외상 물건을 다 팔고 보증금 반을 모았다"); return "약정서 한도로 받은 세트 마흔 개가 앱 예약으로 먼저 나갔다. 외상을 갚고 +₩1,100,000. 문 여사가 약정서 한도 칸을 두 배로 고쳐 줬다. 가게 보증금의 반이 넘게 생겼다. 외상 한도를 다 써서 신용 -15." + why(s); }
            setF(s, "c1r_trade_fall"); men(s, -10); var r = debtOrPay(s, 300000); chron("설 대목 외상이 빚으로 남았다");
            return "외상으로 받은 세트 스무 개가 카트에 남았다. 문 여사는 반품 대신 다음 달까지 기다려 준단다. 외상 삼십만 원(" + r + "). 신용 -15, 정신 -10." + why(s); } }
      ] },

    { id: "ch1r_trade_a_final_keep", act: 4, minDay: 96, card: "holiday", must: true, reqFlags: ["c1r_lane", "c1r_trade_a"],
      when: function (s) { return lane(s) && has(s, "c1r_keep") && !resolved(s); },
      titleKo: "설 대목, 한 평만큼",
      descKo: function (s) { return seolKo(s) + ". 시장 입구엔 트럭이 줄지어 섰다. 나는 한 평 좌판에 들어갈 만큼만 뗀다. " + (has(s, "c1r_trade_regular") ? "월요일 병동 주문, " : "") + (has(s, "c1r_trade_a_book") ? "공책 속 경로당 할머니들 몫, " : "") + "예약 쪽지 몇 장. 저 트럭들이 다 팔면 나는 뭘 놓친 걸까." + ((s.debt || 0) > 0 ? " 갚을 돈도 아직 남았다." : ""); },
      choices: [
        { labelKo: "단골 예약분만 뗀다 (₩100,000)", reqCash: 100000, cash: -100000, lean: { s: 2, t: 1 },
          fx: function (s) { return keepSmall(s, "설 전날 저녁 여섯 시, 좌판 앞 마지막 봉지를 건넸다. 천막 밑에 남은 상자는 없다."); } },
        { labelKo: "평소의 두 배만 뗀다 (₩200,000)", reqCash: 200000, cash: -200000, lean: { s: 1 },
          fx: function (s) { return keepDouble(s, "설 전날 밤 아홉 시에 좌판을 비우고 문 여사한테 떡국 한 그릇 얻어먹었다.", "내복 세트 다섯 개가 좌판 뒤에 남았다. 정월에 조금씩 팔면 된다."); } },
        { labelKo: "설날 하루는 좌판을 닫는다 (AP 3, 정신 +8)", ap: 3, men: 8, lean: { t: 2, s: 1 },
          fx: function (s) { return keepRest(s, "설날엔 천막을 내리고 해 뜰 때까지 잤다."); } }
      ] },

    { id: "ch1r_trade_b_final_keep", act: 4, minDay: 96, card: "market", must: true, reqFlags: ["c1r_lane", "c1r_trade_b"],
      when: function (s) { return lane(s) && has(s, "c1r_keep") && !resolved(s); },
      titleKo: "설 대목, 카트 한 대",
      descKo: function (s) { return seolKo(s) + ". 장터마다 트럭이 섰다. 나는 카트 한 대에 실리는 만큼만 뗀다. " + (has(s, "c1r_trade_regular") ? "월요일 병동 주문, " : "") + (has(s, "c1r_trade_b_honest") ? "후기 보고 온 앱 예약, " : "") + "쪽지 몇 장. 저 트럭들이 다 팔면 나는 뭘 놓친 걸까." + ((s.debt || 0) > 0 ? " 갚을 돈도 아직 남았다." : ""); },
      choices: [
        { labelKo: "예약분만 뗀다 (₩100,000)", reqCash: 100000, cash: -100000, lean: { s: 2, t: 1 },
          fx: function (s) { return keepSmall(s, "설 전날 저녁 여섯 시, 역 앞에서 마지막 앱 예약 봉지를 건넸다. 카트가 비었다."); } },
        { labelKo: "평소의 두 배만 뗀다 (₩200,000)", reqCash: 200000, cash: -200000, lean: { s: 1 },
          fx: function (s) { return keepDouble(s, "설 전날 밤 아홉 시에 카트를 비우고 석 씨와 떡국을 사 먹었다.", "양말 세트 다섯 개가 카트에 남았다. 앱에 정월 묶음으로 올리면 된다."); } },
        { labelKo: "설날 하루는 카트를 세운다 (AP 3, 정신 +8)", ap: 3, men: 8, lean: { t: 2, s: 1 },
          fx: function (s) { return keepRest(s, "설날엔 카트를 접어 두고 해 뜰 때까지 잤다."); } }
      ] },

    // ───────── 4막: 설이 지난 뒤 ─────────
    { id: "ch1r_trade_after_shop", act: 4, minDay: 105, place: "market", card: "market",
      when: function (s) { return lane(s) && seenFinal(s) && resolved(s); },
      titleKo: "정월 문 상회",
      descKo: function (s) { return has(s, "c1r_trade_win") ? "가게 계약서를 들고 문 상회에 갔다. 문 여사가 계약서를 넘겨 보다 말한다. \"관리비 칸 봤어? 그 크기면 관리비만 한 달 칠만이야.\" 대목 빈 상자가 가게 앞에 아직 쌓여 있다." : has(s, "c1r_trade_fall") ? "문 상회 앞. 외상 장부에 내 줄이 빨갛다. 문 여사가 말한다. \"남은 상자, 3할 빼고 반품 받아 줄게. 대신 다음 달부턴 현금이야.\" 상자 스물두 개가 잠자리 옆에 있다." : "정월 둘째 주. 문 상회는 한산하다. 문 여사가 보리차를 따른다. \"설에 트럭으로 뗀 사람들 반은 아직 상자 끌어안고 있어. 넌 어때?\""; },
      choices: [
        { labelKo: "차 한 잔 하며 다음 달을 짠다 (AP 2)", ap: 2, lean: { t: 1, s: 1 }, chron: "정월에 문 상회에서 다음 달 장사를 짰다",
          fx: function (s) { judg(s, 1); men(s, 3); return (has(s, "c1r_trade_win") ? "관리비, 카드 수수료, 간판값을 공책에 적었다. 문 여사가 첫 달 물건은 외상 한도를 두 배로 열어 주겠단다." : has(s, "c1r_trade_fall") ? "반품할 상자와 내가 팔 상자를 나눴다. 문 여사가 \"이 정도면 석 달이면 메워\" 했다. 빨간 줄 옆에 갚을 날짜를 같이 적었다." : "다음 달엔 양말 대신 봄 장갑을 조금 떼자고 했다. 문 여사가 \"넌 안 망할 애야\" 했다. 칭찬인지 아닌지 모르겠다.") + " 판단 +1, 정신 +3"; } },
        { labelKo: "혼자 상자부터 정리한다 (체력 -8)", stam: -8, lean: { t: -1 }, chron: "정월에 혼자 설 상자를 정리했다",
          fx: function (s) { if (has(s, "c1r_trade_fall")) { cash(s, 40000); return "앱에 내복 세트를 묶음으로 올렸다. 열 개가 반값에 나갔다. +₩40,000. 남은 열두 개는 봄까지 간다."; } if (has(s, "c1r_trade_win")) { cash(s, 15000); return "빈 상자를 납작하게 접어 고물상에 넘겼다. 상자값 +₩15,000. 새 가게 바닥을 혼자 닦았다." + ((s.stamina || 0) < 25 ? " 다 닦고 바닥에 그대로 누웠다." : ""); } cash(s, 20000); return "남은 세트 다섯 개를 정리하고 공책을 새로 폈다. 정월 손님에게 다 팔았다. +₩20,000"; } }
      ] },

    { id: "ch1r_trade_after_station", act: 4, minDay: 110, place: "park", card: "street",
      when: function (s) { return lane(s) && seenFinal(s) && resolved(s); },
      titleKo: "노란 선 다시",
      descKo: function (s) { return "역 앞 노란 선. 석 씨가 장갑 더미 너머로 손을 든다. 새로 온 청년 하나가 선 밖 출구 앞에 보자기를 편다. 넉 달 전의 나다. " + (has(s, "c1r_trade_a") ? (has(s, "c1r_trade_win") ? "다음 주면 시장 안 가게 셔터를 올린다." : has(s, "c1r_trade_fall") ? "남은 내복을 들고 오랜만에 이 선 앞에 섰다." : "시장 안 한 평에서 여기까지 걸어서 오 분이다.") : (has(s, "c1r_trade_win") ? "다음 주면 카트를 접고 지하상가로 들어간다." : has(s, "c1r_trade_fall") ? "나도 상자를 들고 다시 이 선 안으로 왔다." : "토요일마다 카트를 이 선 끝에 세운다.")); },
      choices: [
        { labelKo: "청년에게 선과 단속 얘기를 해 준다 (AP 2)", ap: 2, lean: { t: 2, h: 1 }, chron: "역 앞에서 새로 온 청년에게 자리 얘기를 해 줬다",
          fx: function (s) { if (rand() < p(0.55, (s.reputation || 0) * 0.005)) { rep(3); return "청년이 보자기를 걷어 선 안 끝자리로 옮겼다. 석 씨가 나를 보고 웃었다. 그 끝자리가 내 첫 자리였다. 평판 +3"; } men(s, -2); return "\"알아서 할게요.\" 청년은 출구 앞에 그대로 앉았다. 나도 그랬다. 정신 -2"; } },
        { labelKo: "석 씨에게 국밥을 산다 (₩18,000)", reqCash: 18000, cash: -18000, lean: { t: 1 }, chron: "석 씨와 국밥을 먹었다",
          fx: function (s) { men(s, 5); return (has(s, "c1r_trade_seok_feud") ? "첫해에 백 원 싸게 붙었던 얘기를 석 씨가 먼저 꺼냈다. \"그때 양동이는 미안했다.\" 나도 미안하다고 했다." : "석 씨가 장갑 장사 십 년 얘기를 했다. 처음 3년은 매년 접을 생각을 했단다.") + " 정신 +5"; } },
        { labelKo: "보고만 지나간다 (정신 -2)", men: -2, lean: { t: -1 }, chron: "역 앞 노란 선을 지나쳤다",
          fx: function (s) { return has(s, "c1r_trade_fall") ? "내 자리 펴기도 바빴다. 청년 쪽으로 형광 조끼가 걸어가는 게 보였다." : "가던 길을 갔다. 저녁에 지나갈 때 출구 앞 보자기는 없었다. 단속인지 완판인지는 모른다."; } }
      ] }

  );

  // 결말 글: 결말 화면이 읽는다. a(시장 안 한 평 좌판)와 b(보따리·카트)를 나눈다.
  CH1.routeEpi = CH1.routeEpi || {};
  CH1.routeEpi.trade = {
    win: function (s) {
      var loan = has(s, "c1r_trade_went_loan") ? " 대출 상환일은 매달 25일이다." : has(s, "c1r_trade_went_credit") ? " 보증금의 나머지 반은 문 여사 외상 장부 옆에 적어 두었다." : "";
      if (has(s, "c1r_trade_b")) return { titleKo: "지하상가 한 칸", epiKo: "역 지하상가 셔터 한 칸을 계약했다. 보증금은 설 대목에 판 양말 세트에서 나왔다. 앱 판매자 이름 옆에 이제 주소 한 줄이 붙는다." + loan + " 2장은 카트 대신 셔터를 올리는 아침에서 시작한다." };
      return { titleKo: "가게 열쇠", epiKo: "셔터 열쇠가 주머니에서 짤랑거린다. 시장 안 두 평 반, 간판은 아직 없다. 천막 한 장짜리 한 평 좌판은 이제 옆 건어물 가게가 짐 자리로 쓴다. 문 여사 외상 장부 첫 장에 내 이름이 '사장'으로 적혔다." + loan };
    },
    fall: function (s) {
      var d = ""; // 전체 빚은 결말 끝 빚 한 줄(core debtLine)이 말한다. 여기서 말하면 카드론·병원비까지 문 여사 외상처럼 읽힌다
      if (has(s, "c1r_trade_b")) return { titleKo: "카트 옆 상자", epiKo: "잠자리 옆에 양말 세트 상자가 스무 개 있다. 앱에 반값으로 올려도 찜만 쌓인다" + d + ". 카트 바퀴 하나는 대목 사흘 만에 나갔다. 석 씨가 장갑 더미 옆을 한 뼘 비워 줬다. 아침마다 상자 하나를 들고 다시 역 앞으로 나간다." };
      return { titleKo: "창고의 상자들", epiKo: "설이 지나고도 내복 상자가 좌판 천막 뒤에 쌓여 있다. 대목 손님은 내 한 평 앞이 아니라 시장 입구 트럭으로 갔다. 문 여사 장부에 내 줄이 빨갛다" + d + ". 그래도 문 여사는 전화를 받는다. 정월 내내 한 상자씩 비운다." };
    },
    steady: function (s) {
      var room = has(s, "c1_lease_signed") ? " 서랍엔 내 이름으로 된 방 계약서도 한 장 있다." : "";
      if (has(s, "c1r_trade_b")) return { titleKo: "월요일의 카트", epiKo: "월요일은 병원 앞, 수요일은 대학가, 주말은 역 앞 장터. 설에도 그 순서를 지켰다. 앱 후기가 백 개를 넘었다. 카트 바퀴는 지난주에 새로 갈았다." + room };
      return { titleKo: "같은 자리, 같은 시간", epiKo: "설 다음 주에도 빨간 목도리 할머니가 왔다. 한 평 좌판, 천막 한 장, 공책 한 권. 통장 숫자는 천천히 오른다." + room + " 아침 여섯 시 반, 천막을 올리는 손이 이제 망설이지 않는다." };
    }
  };
})();
