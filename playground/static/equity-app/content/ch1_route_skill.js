// 인생 모드 1장 · 인생 길 skill (도배·타일 기술 견습) 전용 사건
// D10 갈림길에서 c1r_skill 을 고른 사람만 본다. 가르쳐 주는 사람: 염 기공(도배, 50대 여성), 탁 반장(타일 팀).
// 이 길의 위험은 '돈이 늦게 온다'와 '손기술은 운이 아니라 연습량'이다. 연습 플래그(c1r_skill_p_*) 수가 결과 확률을 움직인다.
// 새 플래그: c1r_skill_yeom(염 기공이 마음을 엶) c1r_skill_p_paste/p_knife/p_seam/p_night/p_wall/p_ceiling/p_cell(연습)
//   c1r_skill_owe(가불) c1r_skill_roll_hid(망친 롤을 숨김) c1r_skill_a/_b/_left(둘째 갈림길) c1r_skill_a_apply/a_book/a_drill(필기)
//   c1r_skill_b_paper(일용 근로계약) c1r_skill_defect_mine(얼어붙은 날의 하자) c1r_skill_owned(하자를 떠안음) c1r_skill_blame(하자를 남 탓)
//   c1r_skill_takeover(선생 현장을 이어받음) c1r_skill_shopnum(단골 가게 번호) c1r_skill_knee_ok/knee_bad c1r_skill_prep c1r_skill_tools
//   c1r_skill_win/fall/steady(결말)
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
  void hyg; void tr; void kn; void addKn; void cred;

  // ── 이 길 전용 ──
  var unF = function (s, f) { s.storyFlags = (s.storyFlags || []).filter(function (x) { return x !== f; }); };
  var lv = function (k, s) { return typeof leanOf === "function" ? leanOf(k, s) : 0; };
  var SK = function (s) { return has(s, "c1r_skill"); };
  var A = function (s) { return has(s, "c1r_skill_a"); };
  var B = function (s) { return has(s, "c1r_skill_b"); };
  // 연습량: 손에 붙은 것만 센다
  var PR = ["c1r_skill_p_paste", "c1r_skill_p_knife", "c1r_skill_p_seam", "c1r_skill_p_night", "c1r_skill_p_wall", "c1r_skill_p_ceiling", "c1r_skill_p_cell", "c1r_skill_p_winter", "c1r_skill_card"];
  // 첫날 카드(ch1r_skill_first)를 본 뒤에만 1막 길 카드가 뜬다
  var go = function (s) { return SK(s) && (s.seenEvents || []).indexOf("ch1r_skill_first") >= 0; };
  var prac = function (s) { return PR.filter(function (f) { return has(s, f); }).length; };
  // 가불을 받았으면 이번 일당에서 뺀다
  var debtBack = function (s) { if (!has(s, "c1r_skill_owe")) return ""; unF(s, "c1r_skill_owe"); return " 가불 오만 원은 여기서 갚았다. " + debtOrPay(s, 50000); };
  // 결말 점수: 이 길에서 쌓은 것 - 미뤄 둔 값. 이름표는 결말 글에 '왜'를 보여 주는 데 쓴다.
  var GOOD = [["c1r_job", "정식 자리"], ["c1r_skill_takeover", "선생 현장 이어받기"], ["c1r_skill_owned", "떠안은 하자"], ["c1r_skill_log", "작업 기록"], ["c1r_skill_kit", "내 공구 가방"],
    ["c1r_skill_solo", "혼자 끝낸 반나절"], ["c1r_skill_credit", "지물포·도매상 외상"], ["c1r_skill_shopnum", "단골 가게 번호"], ["c1r_skill_prep", "연습판"], ["c1r_skill_tools", "중고 공구 시세"],
    ["c1r_skill_knee_ok", "제때 챙긴 무릎"], ["c1r_skill_card", "국비 실습"], ["c1r_skill_p_wall", "혼자 붙인 첫 벽"], ["c1r_skill_p_cell", "혼자 붙인 한 칸"], ["c1r_skill_p_ceiling", "천장 바르기"],
    ["c1r_skill_p_seam", "이음매 맞추기"], ["c1r_skill_p_night", "밤마다 딴 모서리"], ["c1r_skill_p_winter", "비수기 연습"], ["c1r_skill_p_knife", "칼질 연습"], ["c1r_skill_p_paste", "풀 손감각"]];
  var BAD = [["c1r_skill_blame", "남 탓으로 넘긴 하자"], ["c1r_skill_knee_bad", "망가진 무릎"], ["c1r_skill_roll_hid", "숨긴 벽지 한 롤"], ["c1r_skill_defect_mine", "언 채로 붙인 벽"]];
  var score = function (s) {
    var n = 0;
    GOOD.forEach(function (g) { if (has(s, g[0])) n += 1; });
    BAD.forEach(function (b) { if (has(s, b[0])) n -= (b[0] === "c1r_skill_blame" ? 2 : 1); });
    return n;
  };
  var why = function (s) {
    var g = GOOD.filter(function (x) { return has(s, x[0]); }).slice(0, 3).map(function (x) { return x[1]; });
    var b = BAD.filter(function (x) { return has(s, x[0]); }).slice(0, 3).map(function (x) { return x[1]; });
    return " " + (g.length ? "도운 것: " + g.join(", ") + "." : "쌓아 둔 것이 별로 없었다.") + (b.length ? " 발목 잡은 것: " + b.join(", ") + "." : "");
  };
  // 결말 확률: 쌓은 것이 0이면 15~20%, 7~8개면 70~80%
  var odds = function (s, adj) { return p(0.17 + adj, score(s) * 0.075 + (s.judgment || 0) * 0.004); };
  // 마지막 판 카드를 이미 봤는가
  var FIN = ["ch1r_skill_a_final_allin", "ch1r_skill_b_final_allin", "ch1r_skill_a_final_keep", "ch1r_skill_b_final_keep"];
  var finSeen = function (s) { return FIN.some(function (f) { return (s.seenEvents || []).indexOf(f) >= 0; }); };
  var who = function (s) { return A(s) ? "염 기공" : "탁 반장"; };

  CH1.events.push(
    // ───────── 1막: 견습 첫 3주 ─────────
    { id: "ch1r_skill_first", act: 1, minDay: 11, card: "work", must: true, reqFlags: ["c1r_skill"],
      when: function (s) { return SK(s); },
      titleKo: "풀 냄새",
      descKo: "아침 일곱 시, 빌라 302호. 비닐 깔린 바닥에서 풀 기계가 돈다. 쉰 넘은 여자 기공이 고무장갑도 안 벗고 말한다. \"염 기공이야. 풀은 손으로 저어 봐. 기계 믿지 말고.\" 견습 일당은 삼만오천 원이다.",
      choices: [
        { labelKo: "농도를 물어 가며 젓는다 (AP 6, 체력 -8)", ap: 6, stam: -8, cash: 35000, lean: { t: 1, h: 1 },
          fx: function (s) { if (rand() < p(0.35, (s.judgment || 0) * 0.02 + ((s.stamina || 0) > 50 ? 0.1 : 0))) { setF(s, "c1r_skill_p_paste"); setF(s, "c1r_skill_yeom"); return "세 번 물었다. 세 번째엔 대답 대신 내 풀을 손가락으로 찍어 보더니 \"이 정도. 손이 기억해\" 했다. 일당 +₩35,000"; } men(s, -4); return "\"물을 시간에 봐.\" 그 뒤로는 못 물었다. 풀이 묽어서 초배지 두 장이 흘러내렸다. 일당 +₩35,000, 정신 -4"; } },
        { labelKo: "눈치로 따라 젓는다 (AP 6, 체력 -8)", ap: 6, stam: -8, lean: { t: -1 },
          fx: function (s) { if (rand() < p(0.3, (s.judgment || 0) * 0.03)) { setF(s, "c1r_skill_p_paste"); judg(s, 1); cash(s, 35000); return "풀솔 각도, 붓질 횟수. 점심 전에 손이 맞춰졌다. 아무도 몰랐지만 나는 알았다. 일당 +₩35,000, 판단 +1"; } cash(s, 30000); men(s, -3); return "따라 한 게 하필 제일 못하는 사람이었다. 사장이 버린 초배지 값이라며 오천 원을 뺐다. +₩30,000, 정신 -3"; } },
        { labelKo: "짐 나르기 조로 빠진다 (AP 6, 체력 -16)", ap: 6, stam: -16, cash: 40000, lean: { s: 1, t: -1 },
          fx: function (s) { if (rand() < 0.4) { men(s, -3); return "벽지 롤 마흔 개를 4층까지 올렸다. 내려오는데 염 기공이 \"짐꾼 하러 왔으면 인력사무소 가\" 했다. 일당 +₩40,000, 정신 -3"; } return "벽지 롤 마흔 개를 4층까지 올렸다. 오천 원 더 받았다. 풀 냄새는 계단에서만 맡았다. 일당 +₩40,000"; } }
      ] },

    { id: "ch1r_skill_knife", act: 1, minDay: 12, place: "market", card: "market",
      when: function (s) { return go(s); },
      titleKo: "공구상 칼날 한 통",
      descKo: "시장 끝 공구상. 염 기공이 적어 준 쪽지엔 '30도 칼, 칼날 한 통, 헤라'. 주인이 진열장을 두드린다. \"좋은 칼날은 한 통 칠천 원. 싼 건 이천 원인데 세 번 그으면 무뎌져.\"",
      choices: [
        { labelKo: "쪽지대로 다 산다 (₩18,000, AP 2)", reqCash: 18000, cash: -18000, ap: 2, lean: { s: 1 },
          fx: function (s) { setF(s, "c1r_skill_p_knife"); if (rand() < ((s.stamina || 0) < 40 ? 0.45 : 0.15)) { stam(s, -5); return "주인이 덤으로 준 자투리 벽지에 밤새 선을 그었다. 졸다가 엄지를 베었다. 칼은 잘 들었다. 체력 -5"; } return "주인이 자투리 벽지를 한 뭉치 덤으로 줬다. 밤새 선을 그었다. 칼날이 반 통 남았다."; } },
        { labelKo: "싼 칼 하나에 칼날만 (₩5,000, AP 2)", reqCash: 5000, cash: -5000, ap: 2, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.3, (s.judgment || 0) * 0.03)) { setF(s, "c1r_skill_p_knife"); return "날을 자주 갈아 끼우면 된다는 걸 금방 알았다. 손이 빨라졌다."; } men(s, -3); return "벽지가 칼끝에서 자꾸 찢어졌다. 연습한 게 아니라 날 가는 법만 익혔다. 정신 -3"; } },
        { labelKo: "염 기공 칼을 빌려 쓴다 (AP 1, 정신 -2)", ap: 1, men: -2, lean: { t: 1 },
          fx: function (s) { if (has(s, "c1r_skill_yeom") && rand() < 0.75) { setF(s, "c1r_skill_p_knife"); return "자기 헌 칼을 줬다. 손잡이에 절연 테이프가 세 겹이다. \"잃어버리면 새 걸로 갚아.\""; } rep(-1); return "\"공구는 자기 거 쓰는 거야.\" 그날 팀 사람들한테 '빈손'이라고 불렸다. 평판 -1"; } }
      ] },

    { id: "ch1r_skill_payday", act: 1, minDay: 14, place: "jobcenter", card: "work",
      when: function (s) { return go(s); },
      titleKo: "금요일 주급",
      descKo: "인력사무소 앞 팀 모집 게시판. 도배 사장 전화가 왔다. \"집주인 잔금이 안 들어왔어. 주급은 다음 주.\" 게시판에는 '철거 보조, 당일 현금 6만'이 붙어 있다. 오늘 도배 현장은 이음매 많은 방이다.",
      choices: [
        { labelKo: "도배 현장에 그대로 나간다 (AP 6, 체력 -10)", ap: 6, stam: -10, lean: { t: 1, s: 1 },
          fx: function (s) { var t = ""; if (rand() < p(0.3, prac(s) * 0.12)) { setF(s, "c1r_skill_p_seam"); t = "염 기공이 이음매 맞추는 걸 처음으로 맡겼다. "; } if (rand() < p(0.45, (s.reputation || 0) * 0.01)) { cash(s, 35000); return t + "주급은 화요일에 들어왔다. 오늘 일당 +₩35,000"; } men(s, -4); return t + "주급은 또 밀렸다. 오늘 몫은 다음 주로 넘어갔다. 정신 -4"; } },
        { labelKo: "당일 현금 철거 보조로 간다 (AP 6, 체력 -22)", ap: 6, stam: -22, cash: 60000, lean: { s: -1, t: -1 },
          fx: function (s) { if (has(s, "c1r_skill_yeom") && rand() < 0.5) { unF(s, "c1r_skill_yeom"); men(s, -3); return "현금 육만 원(+₩60,000)은 바로 받았다. 다음 날 염 기공이 \"어제 바빴나 봐\" 하고 이음매 일을 다른 사람에게 줬다. 정신 -3"; } return "망치 소리에 귀가 멍했다. 현금 육만 원(+₩60,000)이 손에 바로 쥐어졌다. 도배 현장 일은 하루 늦게 배운다."; } },
        { labelKo: "현장 가서 가불부터 청한다 (AP 2, 정신 -3)", ap: 2, men: -3, lean: { t: 1, h: 1 },
          fx: function (s) { if (has(s, "c1r_skill_yeom")) { cash(s, 50000); setF(s, "c1r_skill_owe"); return "염 기공이 앞치마 주머니에서 오만 원을 꺼냈다. \"다음 일당에서 뺀다. 사장한텐 말 안 해.\" +₩50,000"; } men(s, -3); return "\"돈 얘기는 사장한테 해.\" 염 기공은 풀솔을 놓지 않았다. 정신 -6"; } }
      ] },

    { id: "ch1r_skill_roll", act: 1, minDay: 16, place: "market", card: "market",
      when: function (s) { return go(s); },
      titleKo: "같은 로트 번호",
      descKo: "어제 재단을 한 뼘 짧게 잘랐다. 실크벽지 한 롤이 통째로 버려졌다. 지물포 주인이 장부를 넘긴다. \"그 로트는 한 롤 남았어, 삼만팔천 원. 다른 로트는 이만오천인데 색이 미세하게 달라.\"",
      choices: [
        { labelKo: "같은 로트로 사고 털어놓는다 (₩38,000)", reqCash: 38000, cash: -38000, ap: 1, lean: { h: 2 },
          fx: function (s) { if (has(s, "c1r_skill_yeom") || rand() < p(0.2, (s.reputation || 0) * 0.01)) { cash(s, 19000); setF(s, "c1r_skill_yeom"); return "염 기공이 영수증을 보더니 만구천 원을 내 손에 쥐였다. \"반은 내 거. 나도 처음엔 세 롤 버렸어.\" +₩19,000"; } return "염 기공은 영수증을 받아 앞치마에 넣었다. 아무 말도 없었다. 그날은 재단을 두 번씩 쟀다."; } },
        { labelKo: "싼 로트로 장롱 뒤 벽에 쓴다 (₩25,000)", reqCash: 25000, cash: -25000, ap: 1, lean: { h: -2, s: -1 },
          fx: function (s) { setF(s, "c1r_skill_roll_hid"); if (rand() < p(0.3, -(s.judgment || 0) * 0.01 + 0.1)) { unF(s, "c1r_skill_yeom"); rep(-3); men(s, -6); return "해가 들자 장롱 뒤가 살짝 누랬다. 염 기공이 한참 보다가 \"다음엔 말해\" 했다. 그 말이 더 아팠다. 평판 -3, 정신 -6"; } return "장롱 뒤 벽. 해가 들어도 티가 안 났다. 아직은 아무도 모른다."; } },
        { labelKo: "털어놓고 일당에서 까 달란다 (정신 -3)", men: -3, lean: { h: 1, t: 1 },
          fx: function (s) { if (has(s, "c1r_skill_yeom") && rand() < 0.6) { setF(s, "c1r_skill_p_knife"); return "\"그 롤은 칼질 연습에나 써.\" 염 기공이 망친 롤을 내 쪽으로 밀었다. 돈 얘기는 다시 안 나왔다."; } return "사장이 사흘 일당에서 나눠 뺐다. " + debtOrPay(s, 38000); } }
      ] },

    { id: "ch1r_skill_hands", act: 1, minDay: 19, place: "home", card: "health",
      when: function (s) { return go(s); },
      titleKo: "갈라진 손끝",
      descKo: function (s) { var w = s.housingId === "goshiwon" ? "304호 책상에 자투리 벽지를 폈다." : s.housingId === "street_box" ? "박스집 안, 휴대폰 불빛에 자투리 벽지를 폈다." : "방바닥에 자투리 벽지를 폈다."; return w + " 풀독 오른 손끝이 갈라져 칼을 쥐면 따끔하다. 견습 일당으로는 면장갑 한 켤레도 아깝다. 내일 염 기공은 몰딩 모서리를 시킨다고 했다."; },
      choices: [
        { labelKo: "자투리로 모서리 칼질 연습 (AP 3, 체력 -6)", ap: 3, stam: -6, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.4, (s.housingId === "street_box" ? -0.15 : 0) + (s.judgment || 0) * 0.01 + (has(s, "c1r_skill_p_knife") ? 0.15 : 0))) { setF(s, "c1r_skill_p_night"); return "모서리 마흔 개를 땄다. 서른 개째부터 칼이 멈칫하지 않았다."; } stam(s, -4); return "손끝이 다시 터져 벽지에 빨간 점이 뱄다. 스무 개에서 접었다. 체력 -10"; } },
        { labelKo: "약국 연고와 면장갑을 산다 (₩9,000)", reqCash: 9000, cash: -9000, hyg: 4, lean: { s: 1 },
          fx: function (s) { if (rand() < 0.55) { men(s, 3); return "연고를 바르고 장갑을 끼고 잤다. 사흘 만에 갈라진 데가 붙었다. 위생 +4, 정신 +3"; } return "장갑을 끼니 칼끝 감각이 안 왔다. 결국 낮엔 벗고 밤에만 꼈다. 위생 +4"; } },
        { labelKo: "그냥 자고 내일 버틴다 (정신 -2)", men: -2, stam: 6, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.4, (s.hygiene || 0) < 40 ? 0.2 : 0)) { stam(s, -8); return "다음 날 풀이 상처에 스며들었다. 모서리를 딸 때마다 손을 털었다. 잔 덕분은 다 까먹었다. 체력 -2, 정신 -2"; } return "푹 잤다. 손은 그대로지만 몸은 조금 나았다. 체력 +6, 정신 -2"; } }
      ] },

    { id: "ch1r_skill_firstwall", act: 1, minDay: 24, card: "work", must: true, reqFlags: ["c1r_skill"],
      when: function (s) { return go(s); },
      titleKo: "벽 한 면 혼자",
      descKo: "작은 방 북쪽 벽 한 면. 염 기공이 풀솔을 건넨다. \"점심 전까지. 이음매 벌어지면 다 뜯는다.\" 창틀 틈으로 찬바람이 들고, 사장은 오늘 잘 붙이면 일당을 만 원 올려 준다고 했다.",
      choices: [
        { labelKo: "추를 내려 선부터 긋는다 (AP 8, 체력 -10)", ap: 8, stam: -10, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.25, prac(s) * 0.12 + (s.judgment || 0) * 0.01)) { setF(s, "c1r_skill_p_wall"); cash(s, 45000); men(s, 5); return "열두 시 오 분 전에 끝났다. 염 기공이 이음매를 손톱으로 훑고 지나갔다. 일당 +₩45,000, 정신 +5." + debtBack(s); } cash(s, 35000); men(s, -5); return "선은 곧았는데 손이 느렸다. 남은 반은 염 기공이 붙였다. 일당 +₩35,000, 정신 -5." + debtBack(s); } },
        { labelKo: "속도를 내서 일찍 끝낸다 (AP 6, 체력 -14)", ap: 6, stam: -14, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.15, prac(s) * 0.12 + (s.stamina || 0) * 0.002)) { setF(s, "c1r_skill_p_wall"); cash(s, 45000); rep(2); return "열한 시 반에 끝났다. 사장이 사진을 찍어 갔다. 일당 +₩45,000, 평판 +2." + debtBack(s); } cash(s, 35000); men(s, -8); return "모서리에서 이음매가 벌어졌다. 염 기공이 말없이 다 뜯었다. 다시 붙이는 걸 옆에서 봤다. 일당 +₩35,000, 정신 -8." + debtBack(s); } },
        { labelKo: "사양하고 보조로 남는다 (AP 8, 정신 -4)", ap: 8, men: -4, cash: 35000, lean: { s: 2, t: -1 },
          fx: function (s) { if (has(s, "c1r_skill_yeom") && rand() < 0.6) { return "\"언제까지 풀칠만 할래.\" 그 말이 사흘 갔다. 일당 +₩35,000." + debtBack(s); } judg(s, 1); return "옆에서 붙이는 순서를 수첩에 적었다. 다음엔 내 차례다. 일당 +₩35,000, 판단 +1." + debtBack(s); } }
      ] },

    // 1막 길의 하루 (2회차 보강)
    { id: "ch1r_skill_van", act: 1, minDay: 15, place: "jobcenter", card: "work",
      when: function (s) { return go(s); },
      titleKo: "여섯 시 승합차",
      descKo: "인력사무소 앞에 도배 팀 승합차가 선다. 앞자리는 기공들 자리, 막내 자리는 풀 기계와 벽지 롤 사이 짐칸이다. 염 기공이 창문을 내리고 \"풀 기계 묶은 끈 좀 봐\" 한다.",
      choices: [
        { labelKo: "짐칸에 타서 끈을 다시 묶는다 (체력 -6)", stam: -6, lean: { t: 1, s: 1 },
          fx: function (s) { if (rand() < p(0.45, (s.judgment || 0) * 0.02)) { setF(s, "c1r_skill_yeom"); return "끈을 두 번 감아 고리에 끼웠다. 내리면서 염 기공이 매듭을 보고 \"어디서 배웠어\" 했다. 체력 -6"; } stam(s, -4); return "급정거에 벽지 롤이 무릎을 찍었다. 끈은 내가 묶은 쪽이 풀려 있었다. 체력 -10"; } },
        { labelKo: "시내버스로 따로 간다 (₩2,800, AP 1)", reqCash: 2800, cash: -2800, ap: 1, lean: { t: -1 },
          fx: function (s) { if (rand() < p(0.5, (s.mental || 0) < 30 ? 0.2 : 0)) { men(s, 3); return "창가 자리에서 이십 분 졸았다. 풀 냄새 없는 아침이었다. 정신 +3"; } rep(-1); return "버스가 막혀 십 분 늦었다. 다들 벌써 비닐을 깔고 있었다. 평판 -1"; } }
      ] },

    { id: "ch1r_skill_lunch", act: 1, minDay: 20, place: "market", card: "food",
      when: function (s) { return go(s); },
      titleKo: "백반집 막내 자리",
      descKo: "시장 골목 백반집. 팀 점심은 각자 계산, 칠천 원이다. 막내는 수저 놓고 물 따르는 자리다. 맞은편에서 기공들이 어제 현장 하자 얘기를 한다. 오후엔 다시 풀칠이다.",
      choices: [
        { labelKo: "같이 먹으며 하자 얘기를 듣는다 (₩7,000)", reqCash: 7000, cash: -7000, stam: 8, lean: { t: 1 },
          fx: function (s) { if (rand() < p(0.35, prac(s) * 0.05 + (s.judgment || 0) * 0.01)) { setF(s, "c1r_skill_p_seam"); return "이음매는 3밀리 겹치고 칼은 한 번에 내린다는 말을 들었다. 오후에 바로 해 봤다. 맞았다. 체력 +8"; } return "얘기는 반이 사장 흉이었다. 그래도 국이 뜨거웠다. 체력 +8"; } },
        { labelKo: "김밥 들고 현장에서 칼질 (₩3,000, AP 1)", reqCash: 3000, cash: -3000, ap: 1, lean: { t: -1, s: 1 },
          fx: function (s) { if (rand() < p(0.35, (s.judgment || 0) * 0.02 + (has(s, "c1r_skill_p_knife") ? 0.1 : 0))) { setF(s, "c1r_skill_p_knife"); return "빈 방에서 자투리로 쉰 번 그었다. 점심이 끝날 무렵 칼끝이 안 흔들렸다."; } stam(s, -4); return "찬 김밥이 얹혔다. 오후 내내 속이 더부룩했다. 체력 -4"; } },
        { labelKo: "굶고 밥값을 아낀다 (체력 -8)", stam: -8, lean: { s: -1, t: -1 },
          fx: function (s) { if ((s.stamina || 0) < 30 && rand() < 0.6) { men(s, -4); return "오후 세 시에 손이 떨려 풀솔을 떨어뜨렸다. 염 기공이 말없이 사탕 하나를 줬다. 정신 -4"; } return "물 두 컵으로 버텼다. 칠천 원이 지갑에 남았다. 배 속에서 소리가 났다."; } }
      ] },

    { id: "ch1r_skill_card", act: 1, minDay: 22, place: "community", card: "community",
      when: function (s) { return go(s); },
      titleKo: "국비 마감 과정",
      descKo: "주민센터 게시판에 '국비 지원 건축 마감 과정, 도배·타일 실습 6주' 전단이 붙어 있다. 평일 저녁 세 시간, 자부담 오만 원. 염 기공은 \"학원 벽이랑 현장 벽은 달라\" 했다.",
      choices: [
        { labelKo: "저녁반을 신청한다 (₩50,000, AP 3)", reqCash: 50000, cash: -50000, ap: 3, lean: { s: 1 },
          fx: function (s) { setF(s, "c1r_skill_card"); if (rand() < p(0.45, (s.stamina || 0) * 0.003)) { return "첫 실습 날 강사가 내 칼질을 보고 \"현장 사람이네\" 했다. 학원 벽도 벽이었다."; } stam(s, -8); return "현장 끝나고 저녁 실습이면 집에 오면 밤 열한 시다. 둘째 주에 두 번 졸았다. 체력 -8"; } },
        { labelKo: "안내문만 찍어 둔다 (AP 1)", ap: 1, lean: { s: -1 },
          fx: function (s) { if (rand() < 0.5) { judg(s, 1); return "마감일을 휴대폰 메모에 적었다. 돈이 모이면 다음 기수에. 판단 +1"; } men(s, -2); return "찍어 놓고 잊었다. 다음 주에 보니 마감이었다. 정신 -2"; } },
        { labelKo: "현장이 학교라며 넘긴다 (정신 -2)", men: -2, lean: { t: 1 },
          fx: function (s) { if (has(s, "c1r_skill_yeom") && rand() < 0.5) { setF(s, "c1r_skill_p_night"); return "그 말을 들은 염 기공이 퇴근길에 자투리 벽지 한 뭉치를 안겨 줬다. \"학교면 숙제도 해.\" 정신 -2"; } return "그날 밤 전단 생각이 몇 번 났다. 오만 원이면 열흘 치 밥값이다. 정신 -2"; } }
      ] },

    // ───────── 2막: 둘째 갈림길 ─────────
    { id: "ch1r_skill_fork2", act: 2, minDay: 37, card: "work", must: true, reqFlags: ["c1r_skill"],
      when: function (s) { return SK(s) && !has(s, "c1_path_office") && !has(s, "c1_path_stall") && !has(s, "c1r_lane"); },
      titleKo: "풀솔이냐 타일이냐",
      descKo: function (s) { var o = has(s, "c1_oh_offer") ? " 오 팀장 문자도 아직 못 지웠다." : has(s, "c1_stall_offer") ? " 동수 리어카 얘기도 귀에 남아 있다." : ""; return "견습 넉 주째. 염 기공이 말한다. \"봄까지 붙어 있으면 준기공 올려 줄게. 다음 달부터 일당 육만.\" 같은 날 타일 팀 탁 반장이 명함을 줬다. \"타일은 막내도 팔만 원. 무릎은 각오하고.\"" + o; },
      choices: [
        { labelKo: "도배 팀에 남는다 (일당 6만, 정신 -3)", hintKo: "도배 한 우물. 자격증이 보인다", stampKo: "도배 한 우물을 판다", men: -3, setFlags: ["c1r_lane", "c1r_skill_a"], lean: { t: 1, s: 1 },
          fx: function (s) { if (has(s, "c1r_skill_yeom")) { return "\"그래.\" 염 기공이 내 칼을 가져가 날을 새로 끼워 돌려줬다. 그게 대답이었다."; } if (rand() < 0.5) { men(s, -3); return "남겠다고 하니 염 기공이 \"버티는 것도 기술이야\" 했다. 칭찬인지는 모르겠다. 정신 -6"; } return "남겠다고 했다. 염 기공은 고개만 한 번 까딱했다. 봄까지 육만 원짜리 날들이다. 정신 -3"; },
          chron: "염 기공 밑에서 도배를 계속 배우기로 했다" },
        { labelKo: "탁 반장 타일 팀으로 옮긴다 (체력 -8)", hintKo: "단가는 높다. 무릎을 쓴다", stampKo: "타일 팀으로 옮겼다", stam: -8, setFlags: ["c1r_lane", "c1r_skill_b"], lean: { t: -1, s: -1 },
          fx: function (s) { if (has(s, "c1r_skill_yeom")) { men(s, -5); return "\"돈 되는 데 가야지.\" 염 기공이 빌려준 칼을 돌려 달라고 손을 내밀었다. 새 팀에서 나는 다시 막내다. 정신 -5"; } return "아무도 붙잡지 않았다. 타일 팀 첫날, 압착 시멘트 포대를 혼자 날랐다. 다시 막내다."; },
          chron: "탁 반장 타일 팀으로 옮겼다" },
        { labelKo: "기술은 접고 다른 일을 찾는다 (정신 -6)", hintKo: "기술 이야기는 여기서 끝난다", stampKo: "기술을 접었다", men: -6, setFlags: ["c1r_skill_left"], lean: { s: 1, t: -1 },
          fx: function (s) { var t = has(s, "c1_oh_offer") ? "오 팀장에게 '면접 보겠습니다' 답장을 보냈다." : has(s, "c1_stall_offer") ? "동수에게 '리어카 얘기 다시 하자' 문자를 보냈다." : "고용센터 게시판을 처음부터 다시 훑었다."; if (has(s, "c1r_skill_p_knife") && (s.cash || 0) < 50000) { cash(s, 8000); return t + " 30도 칼은 중고로 팔았다. 손이 기억하는 것까지 팔리지는 않았다. +₩8,000"; } return t + " 넉 주 배운 게 아깝다는 생각은 밤에만 났다."; },
          chron: "도배 견습을 그만두었다" }
      ] },

    // a: 도배 팀에 남아 준기공까지
    { id: "ch1r_skill_a_apply", act: 2, minDay: 41, place: "library", card: "study", reqFlags: ["c1r_skill_a"],
      when: function (s) { return SK(s) && A(s); },
      titleKo: "필기 원서 14,500원",
      descKo: "도서관 1층 공용 PC. 도배기능사 필기 접수 화면이 떠 있다. 염 기공이 말했다. \"정식 명단엔 자격증 있는 사람부터 올린다.\" 시험은 2주 뒤, 60문제 중 36개를 맞혀야 한다. 다음 회차는 석 달 뒤다.",
      choices: [
        { labelKo: "접수하고 무료 기출 앱으로 판다 (₩14,500)", reqCash: 14500, cash: -14500, ap: 3, setFlags: ["c1r_skill_a_apply"], lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.35, (s.judgment || 0) * 0.02 + ((s.stamina || 0) > 40 ? 0.1 : 0))) { setF(s, "c1r_skill_a_drill"); return "현장 오가는 버스에서 하루 40문제씩 풀었다. 틀린 건 손바닥에 볼펜으로 적었다. 풀 배합비, 초배 순서. 손이 아는 게 답이었다."; } men(s, -3); return "현장 끝나고 앱을 켜면 세 문제째에 졸았다. 휴대폰이 얼굴에 떨어져서 깼다. 정신 -3"; } },
        { labelKo: "접수하고 수험서도 산다 (₩36,500)", reqCash: 36500, cash: -36500, ap: 3, setFlags: ["c1r_skill_a_apply", "c1r_skill_a_book"], lean: { s: 2 },
          fx: function (s) { if (rand() < 0.5) { return "부록에 벽지 규격표가 있었다. 염 기공이 그 쪽만 찢어 달라고 했다. 책은 반쯤 봤다."; } men(s, -2); return "책이 벽돌만 했다. 목차를 보다 그날 밤이 갔다. 그래도 펴 놓으면 뭔가 하는 기분은 났다. 정신 -2"; } },
        { labelKo: "이번 회차 넘기고 주말 현장 (AP 6, 정신 -3)", ap: 6, men: -3, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.5, (s.stamina || 0) * 0.003)) { cash(s, 60000); return "시험 대신 주말 현장을 하나 더 뛰었다. +₩60,000. 정식 명단은 석 달 뒤로 밀렸다."; } stam(s, -6); return "주말 현장이 비 때문에 취소됐다. 접수 마감은 그사이 지나갔다. 체력 -6"; } }
      ] },

    { id: "ch1r_skill_a_ceiling", act: 2, minDay: 44, card: "work", must: true, reqFlags: ["c1r_skill_a"],
      when: function (s) { return SK(s) && A(s); },
      titleKo: "천장 한 장",
      descKo: "천장 도배는 둘이 한다. 한 사람은 받치고 한 사람은 솔질한다. 오늘 받치는 쪽은 염 기공이다. 팔을 올릴 때마다 오른 손목부터 턴다. 사다리는 하나가 모자라고, 오늘 일당은 육만 원이다.",
      choices: [
        { labelKo: "사다리 올 때까지 풀칠한다 (AP 6, 체력 -8)", ap: 6, stam: -8, lean: { s: 2 },
          fx: function (s) { if (rand() < p(0.35, prac(s) * 0.08)) { setF(s, "c1r_skill_p_ceiling"); cash(s, 60000); return "기다리는 동안 염 기공이 바닥에서 천장지 접는 법을 보여 줬다. 병풍처럼 접어야 안 떨어진다. 일당 +₩60,000"; } cash(s, 40000); men(s, -3); return "사다리는 점심 지나 왔다. 사장이 빈 오전은 깎는다고 했다. +₩40,000, 정신 -3"; } },
        { labelKo: "의자 두 개를 겹쳐 올라선다 (AP 6, 체력 -8)", ap: 6, stam: -8, lean: { s: -2 },
          fx: function (s) { if (rand() < p(0.55, ((s.stamina || 0) - 50) * 0.004)) { cash(s, 60000); return "빨리 끝났다. 염 기공은 \"다음엔 내려와서 기다려\" 하고 웃지 않았다. 일당 +₩60,000"; } stam(s, -25); men(s, -6); cash(s, 60000); return "위 의자가 미끄러졌다. 허리로 떨어졌다. 의원 물리치료비가 나갔다. 일당 +₩60,000, " + debtOrPay(s, 40000) + ", 체력 -33, 정신 -6"; } },
        { labelKo: "팔 드는 쪽을 내가 맡겠다 (AP 6, 체력 -14)", ap: 6, stam: -14, cash: 60000, lean: { t: 2 },
          fx: function (s) { if (rand() < p(0.3, prac(s) * 0.1 + (s.judgment || 0) * 0.01)) { setF(s, "c1r_skill_p_ceiling"); setF(s, "c1r_skill_yeom"); rep(2); return "천장지가 한 번에 붙었다. 염 기공이 손목에 파스를 붙이며 \"다음 방도 네가 들어\" 했다. 사장이 그걸 봤다. 일당 +₩60,000, 평판 +2"; } men(s, -5); return "천장지가 두 번 떨어졌다. 결국 염 기공이 팔을 올렸다. 저녁에 파스 두 장을 붙이는 걸 봤다. 일당 +₩60,000, 정신 -5"; } }
      ] },

    { id: "ch1r_skill_a_exam", act: 2, minDay: 52, card: "exam", must: true, reqFlags: ["c1r_skill_a", "c1r_skill_a_apply"],
      when: function (s) { return SK(s) && A(s) && !has(s, "c1r_job"); },
      titleKo: "CBT 60문제",
      descKo: "평일 오후 두 시 필기. 같은 날 염 기공 현장은 천장 두 방이다. 반나절 빼면 일당도 반이다. 점수는 '제출' 버튼을 누르는 순간 화면에 뜬다고 했다. 붙으면 다음 주 팀 명단에 이름이 올라간다.",
      choices: [
        { labelKo: "하루 통째로 빼고 시험만 본다 (AP 6)", ap: 6, lean: { s: 1 },
          fx: function (s) { var q = p(0.3, prac(s) * 0.06 + (has(s, "c1r_skill_a_book") ? 0.12 : 0) + (has(s, "c1r_skill_a_drill") ? 0.15 : 0) + (s.judgment || 0) * 0.01 + ((s.stamina || 0) > 40 ? 0.05 : 0)); if (rand() < q) { setF(s, "c1r_job"); cred(s, 10); return "41개. 화면에 '합격 예정'이 떴다. 다음 주 월요일, 사장이 팀 명단 '보조' 칸에서 내 이름을 빼 '팀원' 칸으로 옮겼다. 일당 칠만 원 책정. 신용 +10"; } men(s, -8); return "33개. 세 개 모자랐다. 손으로 아는 걸 말로 고르는 게 이렇게 다를 줄 몰랐다. 정신 -8"; } },
        { labelKo: "오전 현장 뛰고 오후에 본다 (AP 8, 체력 -12)", ap: 8, stam: -12, cash: 30000, lean: { s: -1 },
          fx: function (s) { var q = p(0.2, prac(s) * 0.06 + (has(s, "c1r_skill_a_book") ? 0.12 : 0) + (has(s, "c1r_skill_a_drill") ? 0.15 : 0) + ((s.stamina || 0) - 50) * 0.004); if (rand() < q) { setF(s, "c1r_job"); cred(s, 10); return "풀 묻은 손으로 마우스를 잡았다. 37개. 아슬아슬하게 붙었다. 다음 주부터 팀원, 일당 칠만 원. 반일당 +₩30,000, 신용 +10"; } men(s, -8); return "시험 중에 눈이 감겼다. 32개. 반일당 +₩30,000, 정신 -8"; } },
        { labelKo: "전날 밤새 기출만 돌린다 (체력 -18)", stam: -18, lean: { s: -1, h: 1 },
          fx: function (s) { var q = p(0.25, prac(s) * 0.05 + (has(s, "c1r_skill_a_drill") ? 0.2 : 0.08) + ((s.stamina || 0) < 30 ? -0.2 : 0)); if (rand() < q) { setF(s, "c1r_job"); cred(s, 10); return "어젯밤 본 문제가 일곱 개 나왔다. 39개. 다음 주 명단에 팀원으로 올랐다. 일당 칠만 원. 신용 +10"; } men(s, -10); return "아는 문제에서 답을 두 번 고쳤다. 34개. 잠을 못 잔 값이었다. 체력 -18, 정신 -10"; } }
      ] },

    // b: 타일 팀으로 옮겨 다시 막내
    { id: "ch1r_skill_b_paper", act: 2, minDay: 40, place: "jobcenter", card: "work", reqFlags: ["c1r_skill_b"],
      when: function (s) { return SK(s) && B(s); },
      titleKo: "일용 근로계약서",
      descKo: "인력사무소 상담 창구 옆 탁자. 탁 반장이 종이를 민다. \"현장마다 쓰는 일용 계약서야. 일당 팔만, 산재 들어가.\" 다른 막내 둘은 현금이 편하다며 안 쓴다. 현금이면 하루 오천 원 더 준단다.",
      choices: [
        { labelKo: "끝까지 읽고 서명한다 (AP 2, 정신 -2)", ap: 2, men: -2, cash: 80000, setFlags: ["c1r_skill_b_paper"], lean: { h: 2, s: 2 },
          fx: function (s) { if (rand() < p(0.5, (s.judgment || 0) * 0.02)) { return "칸마다 손가락으로 짚어 가며 읽었다. 탁 반장이 기다려 줬다. 오늘 일당 +₩80,000"; } rep(-1); return "읽는 동안 탁 반장이 시계를 봤다. \"까다롭네, 막내가.\" 오늘 일당 +₩80,000, 평판 -1"; } },
        { labelKo: "현금으로 오천 원 더 받는다 (AP 2)", ap: 2, lean: { h: -1, s: -2 },
          fx: function (s) { if (rand() < p(0.6, (s.reputation || 0) * 0.005)) { cash(s, 85000); return "봉투에 현금 팔만오천 원(+₩85,000). 종이 한 장 없이도 받았다. 이번 주는."; } cash(s, 40000); men(s, -5); return "금요일, 팀 사장이 '정산은 다음 주'라며 반만 줬다. 종이가 없으니 따질 데도 없었다. +₩40,000, 정신 -5"; } },
        { labelKo: "사진만 찍고 내일 답한다 (AP 1, 판단 +1)", ap: 1, judg: 1, lean: { s: 1, t: -1 },
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.01)) { setF(s, "c1r_skill_b_paper"); cash(s, 80000); return "밤에 노동 상담 앱으로 조항을 확인했다. 다음 날 서명했다. 탁 반장은 \"하루 늦었네\" 했다. 일당 +₩80,000"; } men(s, -4); return "\"내일은 자리 없어.\" 하루를 통째로 날렸다. 정신 -4"; } }
      ] },

    { id: "ch1r_skill_b_cell", act: 2, minDay: 47, card: "work", must: true, reqFlags: ["c1r_skill_b"],
      when: function (s) { return SK(s) && B(s); },
      titleKo: "화장실 벽 한 칸",
      descKo: "구옥 화장실 벽, 300각 타일 한 칸. 탁 반장이 레벨기를 건넨다. \"점심까지 한 칸. 줄눈 2밀리. 틀어지면 네 일당으로 타일 다시 산다.\" 무릎 밑 바닥이 차다. 오늘 일당은 팔만 원.",
      choices: [
        { labelKo: "레벨기와 간격재로 한 장씩 (AP 8, 체력 -14)", ap: 8, stam: -14, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.25, prac(s) * 0.1 + (s.judgment || 0) * 0.01)) { setF(s, "c1r_skill_p_cell"); cash(s, 80000); if (has(s, "c1r_skill_b_paper")) { setF(s, "c1r_job"); return "열두 시 십 분. 탁 반장이 레벨기를 대 보고 \"됐네\" 했다. 다음 날 계약서 직종 칸에 '타일 보조'가 '타일공'으로 바뀌었다. 일당 +₩80,000"; } return "통과는 했다. 근데 계약서가 없으니 내일 안 불러도 할 말이 없다. 일당 +₩80,000"; } cash(s, 50000); men(s, -5); return "세 번째 줄에서 1밀리가 틀어졌다. 탁 반장이 떼어 냈다. 타일 값 삼만 원은 내 일당에서 빠졌다. +₩50,000, 정신 -5"; } },
        { labelKo: "탁 반장 속도에 맞춰 붙인다 (AP 6, 체력 -18)", ap: 6, stam: -18, lean: { s: -1, t: 1 },
          fx: function (s) { if (rand() < p(0.15, prac(s) * 0.1 + (s.stamina || 0) * 0.003)) { setF(s, "c1r_skill_p_cell"); cash(s, 80000); rep(2); if (has(s, "c1r_skill_b_paper")) { setF(s, "c1r_job"); return "열한 시 반에 끝냈다. 탁 반장이 다른 팀원들한테 사진을 돌렸다. 계약서 직종 칸이 '타일공'으로 바뀌었다. 일당 +₩80,000, 평판 +2"; } return "빨리 붙였다. 다들 봤다. 그래도 내 이름 적힌 종이는 없다. 일당 +₩80,000, 평판 +2"; } cash(s, 50000); men(s, -7); return "속도에 손이 따라가지 못했다. 모서리 네 장이 들떴다. 타일 값 삼만 원은 내 몫. +₩50,000, 정신 -7"; } },
        { labelKo: "한 주 더 보조로 남는다 (AP 8, 정신 -5)", ap: 8, men: -5, cash: 80000, lean: { s: 2 },
          fx: function (s) { if (rand() < p(0.3, prac(s) * 0.1)) { setF(s, "c1r_skill_p_cell"); if (has(s, "c1r_skill_b_paper")) { setF(s, "c1r_job"); return "한 주 동안 탁 반장 손만 봤다. 다음 월요일 한 칸을 붙였다. 한 번에 통과. 계약서 직종 칸이 '타일공'으로 바뀌었다. 일당 +₩80,000"; } return "한 주 뒤 한 칸을 붙였다. 통과. 근데 종이가 없다. 일당 +₩80,000"; } return "\"미루면 영영 막내야.\" 다음 주에도 탁 반장은 한 칸을 주지 않았다. 일당 +₩80,000"; } }
      ] },

    // 2~3막 길의 하루 (2회차 보강)
    { id: "ch1r_skill_latepay", act: 2, minDay: 48, place: "bank", card: "bank",
      when: function (s) { return SK(s) && has(s, "c1r_lane") && (A(s) || B(s)); },
      titleKo: "찍히지 않은 2주 치",
      descKo: function (s) { return "은행 ATM 앞. 2주 치 정산일인데 통장에 찍힌 게 없다. " + (A(s) ? "도배 사장은 \"인테리어 가게가 아직 안 줬어\" 한다." : "탁 반장은 \"원청 결제가 밀렸어\" 한다.") + " 방값 날짜는 사흘 남았다. 이 일은 일당이 늦게 온다."; },
      choices: [
        { labelKo: "사장에게 날짜를 못 박는다 (정신 -3)", men: -3, lean: { h: 1 },
          fx: function (s) { if (rand() < p(0.35, (s.reputation || 0) * 0.01 + (has(s, "c1r_skill_b_paper") ? 0.2 : 0) + (has(s, "c1r_job") ? 0.1 : 0))) { cash(s, 60000); return "\"금요일에 반이라도.\" 금요일 오후에 육만 원이 찍혔다. 나머지는 다음 정산 때. +₩60,000, 정신 -3"; } men(s, -3); return "\"다음 주 수요일.\" 약속만 받았다. 방값 날짜를 미뤄 달라고 사정해야 한다. 정신 -6"; } },
        { labelKo: "일한 날·주소를 표로 만든다 (AP 2, 판단 +1)", ap: 2, judg: 1, lean: { s: 1, h: 1 },
          fx: function (s) { setF(s, "c1r_skill_log"); if (rand() < p(0.4, (s.judgment || 0) * 0.02)) { cash(s, 60000); return "날짜, 주소, 붙인 평수를 표로 만들어 보냈다. 사장이 \"이걸 다 적었어?\" 하더니 그날 밤 반을 보냈다. +₩60,000, 판단 +1"; } return "표는 만들었다. 돈은 아직이다. 그래도 받을 날짜가 내 손에 적혀 있다. 판단 +1"; } },
        { labelKo: "기다리며 상하차 일당을 뛴다 (AP 8, 체력 -20)", ap: 8, stam: -20, cash: 90000, lean: { s: -1, t: -1 },
          fx: function (s) { if (rand() < 0.4) { rep(-1); return "그날 팀 현장에 빠졌다. " + who(s) + "이 \"돈 늦게 온다고 손 놓냐\" 했다. 상하차 일당 +₩90,000, 평판 -1"; } return "박스 칠백 개를 옮겼다. 손바닥이 풀칠할 때랑 다르게 아팠다. 일당 +₩90,000"; } }
      ] },

    { id: "ch1r_skill_kit", act: 2, minDay: 55, place: "market", card: "market",
      when: function (s) { return SK(s) && has(s, "c1r_lane") && (A(s) || B(s)); },
      titleKo: "내 공구 가방",
      descKo: function (s) { return A(s) ? "공구상 진열대. 도배 솔, 헤라, 줄자, 30도 칼, 재단자를 한 가방에 담으면 구만 원. 팀원이 되면 공구는 각자 챙긴다. 염 기공 헌 칼은 이제 돌려줄 때다." : "공구상 진열대. 고무망치, 줄눈 흙손, 레벨기, 간격재 한 통을 담으면 구만 원. 탁 반장은 \"공구 빌려 쓰는 사람은 일도 빌려서 한다\" 한다."; },
      choices: [
        { labelKo: "새것으로 한 가방 산다 (₩90,000)", reqCash: 90000, cash: -90000, ap: 1, lean: { s: 1 },
          fx: function (s) { setF(s, "c1r_skill_kit"); if (rand() < 0.5) { men(s, 3); return "가방 손잡이에 매직으로 이름을 썼다. 다음 날 현장에서 아무도 내 공구를 집어 가지 않았다. 정신 +3"; } return "새 헤라는 날이 너무 서서 벽지를 한 번 긁었다. 길드는 데 일주일 걸렸다."; } },
        { labelKo: "중고로 반값에 맞춘다 (₩45,000, AP 3)", reqCash: 45000, cash: -45000, ap: 3, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.45, (s.judgment || 0) * 0.02 + (has(s, "c1r_skill_tools") ? 0.1 : 0))) { setF(s, "c1r_skill_kit"); return "은퇴한 기공이 내놓은 공구였다. 손잡이가 손에 맞게 닳아 있었다."; } men(s, -3); return "레벨기 기포가 한쪽으로 쏠려 있었다. 집에 와서 알았다. 정신 -3"; } },
        { labelKo: "당분간 팀 공구를 빌려 쓴다 (정신 -3)", men: -3, lean: { t: 1, s: -1 },
          fx: function (s) { if (rand() < p(0.5, -(s.reputation || 0) * 0.005)) { rep(-2); return "빌린 흙손을 잃어버렸다. 새로 사 주느라 결국 돈이 나갔다. " + debtOrPay(s, 15000) + ", 평판 -2, 정신 -3"; } return "빌려 쓰는 동안 남의 손버릇이 공구에 남아 있는 걸 알았다. 정신 -3"; } }
      ] },

    { id: "ch1r_skill_offseason", act: 3, minDay: 79, place: "jobcenter", card: "work",
      when: function (s) { return SK(s) && has(s, "c1r_lane") && (A(s) || B(s)); },
      titleKo: "1월 비수기",
      descKo: function (s) { return "1월 중순. 이사가 끊기니 " + (A(s) ? "도배" : "타일") + " 일이 일주일에 이틀이다. 게시판엔 물류 상하차 하루 십일만 원. " + who(s) + "은 \"이럴 때 손 놓으면 봄에 굳는다\" 한다."; },
      choices: [
        { labelKo: "상하차로 일당을 메운다 (AP 8, 체력 -25)", ap: 8, stam: -25, cash: 110000, lean: { s: 1, t: -1 },
          fx: function (s) { if ((s.stamina || 0) < 30 && rand() < 0.5) { men(s, -4); return "밤 열두 시에 끝났다. 다음 날 칼을 쥐는데 손가락이 안 펴졌다. 일당 +₩110,000, 정신 -4"; } return "냉동 창고 박스를 밤새 옮겼다. 돈은 바로 들어왔다. 일당 +₩110,000"; } },
        { labelKo: "빈 날마다 연습판을 붙인다 (AP 4, 체력 -8)", ap: 4, stam: -8, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.4, prac(s) * 0.04 + (has(s, "c1r_skill_kit") ? 0.1 : 0))) { setF(s, "c1r_skill_p_winter"); return A(s) ? "합판 두 장에 천장지를 바르고 뜯기를 닷새. 손이 겨울잠을 안 잤다." : "베니어판에 자투리 타일을 붙이고 떼기를 닷새. 줄눈 간격이 손에 남았다."; } men(s, -3); return "방이 추워 풀이 안 말랐다. 판만 휘었다. 정신 -3"; } },
        { labelKo: "팀 사장 창고 정리를 돕는다 (AP 6, 체력 -10)", ap: 6, stam: -10, cash: 50000, lean: { t: 2 },
          fx: function (s) { if (rand() < p(0.4, (s.reputation || 0) * 0.01)) { rep(3); return "창고 구석에서 사장이 십 년 전 시공 사진첩을 꺼냈다. \"봄 첫 현장은 너부터 부를게.\" +₩50,000, 평판 +3"; } return "먼지 쌓인 롤을 날랐다. 사장은 오만 원을 주고 말이 없었다. +₩50,000"; } }
      ] },

    // ───────── 3막: 한겨울 ─────────
    { id: "ch1r_skill_coldhouse", act: 3, minDay: 62, card: "crisis_cold", must: true, reqFlags: ["c1r_lane"],
      when: function (s) { return SK(s) && (A(s) || B(s)); },
      titleKo: "보일러 없는 빈집",
      descKo: function (s) { return "이사 나간 빈집. 가스는 잠겼고 실내 온도계가 영하 3도다. " + (A(s) ? "양동이 풀에 살얼음이 낀다. 도배는 마르기 전에 얼면 들뜬다. 오늘 일당은 십삼만 원." : "압착 시멘트는 얼면 안 붙는다. 탁 반장은 \"그냥 해\" 한다. 오늘 일당은 십육만 원."); },
      choices: [
        { labelKo: "등유 난로를 빌려 온다 (₩25,000, AP 2)", reqCash: 25000, cash: -25000, ap: 2, lean: { s: 2 },
          fx: function (s) { var w = A(s) ? 130000 : 160000; cash(s, w); if (rand() < 0.3) { stam(s, -5); return "난로 냄새에 머리가 띵했다. 그래도 벽은 제대로 말랐다. 일당 +" + fmtKRW(w) + ", 체력 -5"; } return "창문을 한 뼘 열고 난로를 돌렸다. 손이 풀리니 일도 풀렸다. 일당 +" + fmtKRW(w); } },
        { labelKo: "패딩 입고 그냥 붙인다 (체력 -20)", stam: -20, lean: { s: -2 },
          fx: function (s) { var w = A(s) ? 130000 : 160000; cash(s, w); if (rand() < p(0.55, -prac(s) * 0.08)) { setF(s, "c1r_skill_defect_mine"); return "손이 곱아 몇 번 더 눌렀다. 붙긴 붙었다. 뭐가 달랐는지는 그땐 몰랐다. 일당 +" + fmtKRW(w); } return "손가락에 입김을 불어 가며 붙였다. 연습한 순서대로 하니 얼기 전에 끝났다. 일당 +" + fmtKRW(w); } },
        { labelKo: "집주인에게 가스를 부탁한다 (AP 3, 정신 -3)", ap: 3, men: -3, lean: { t: 1, h: 1 },
          fx: function (s) { var w = A(s) ? 130000 : 160000; if (rand() < p(0.35, (s.reputation || 0) * 0.01 + (s.judgment || 0) * 0.01)) { cash(s, w); return "집주인이 와서 밸브를 열어 줬다. \"하자 나면 나도 손해니까.\" 일당 +" + fmtKRW(w); } cash(s, Math.round(w / 2)); return "집주인은 오후에야 왔다. 오전을 날렸다. 일당 반 +" + fmtKRW(Math.round(w / 2)); } }
      ] },

    { id: "ch1r_skill_b_knee", act: 3, minDay: 66, card: "health", must: true, reqFlags: ["c1r_skill_b"],
      when: function (s) { return SK(s) && B(s); },
      titleKo: "무릎에 물이 찼다",
      descKo: "일어나니 오른 무릎이 주먹만큼 부었다. 타일 팀 한 달째, 하루 대부분을 무릎 꿇고 있다. 오늘은 반나절 현장, 칠만 원. 탁 반장 문자: '못 나오면 대타 구한다.'",
      choices: [
        { labelKo: "정형외과에서 물을 빼고 쉰다 (₩45,000)", reqCash: 45000, cash: -45000, ap: 4, stam: 10, lean: { s: 2 },
          fx: function (s) { setF(s, "c1r_skill_knee_ok"); if (rand() < 0.4) { men(s, -4); return "사흘 쉬니 가라앉았다. 그사이 대타로 온 막내가 내 현장을 이어 붙였다. 체력 +10, 정신 -4"; } return "주사기에 누런 물이 찼다. 의사가 \"보호대 없이 계속하면 연골\" 했다. 체력 +10"; } },
        { labelKo: "좋은 보호대 사서 나간다 (₩32,000)", reqCash: 32000, cash: -32000, stam: -10, lean: { s: 1 },
          fx: function (s) { cash(s, 70000); if (rand() < p(0.4, (s.stamina || 0) * 0.004)) { setF(s, "c1r_skill_knee_ok"); return "젤 패드 보호대. 무릎이 바닥에 닿아도 덜 울렸다. 반일당 +₩70,000, 체력 -10"; } setF(s, "c1r_skill_knee_bad"); stam(s, -10); return "보호대를 해도 저녁엔 더 부었다. 계단을 옆걸음으로 내려왔다. 반일당 +₩70,000, 체력 -20"; } },
        { labelKo: "파스 붙이고 그냥 나간다 (체력 -15)", stam: -15, lean: { s: -2 },
          fx: function (s) { cash(s, 70000); if (rand() < p(0.6, -(s.stamina || 0) * 0.004)) { setF(s, "c1r_skill_knee_bad"); return "점심때 일어나다 무릎이 꺾였다. 오후 내내 한쪽 다리로 버텼다. 반일당 +₩70,000"; } return "버텼다. 이번엔. 무릎이 날씨를 먼저 안다는 게 무슨 말인지 알게 됐다. 반일당 +₩70,000"; } }
      ] },

    { id: "ch1r_skill_defect", act: 3, minDay: 70, card: "work", must: true, reqFlags: ["c1r_lane"],
      when: function (s) { return SK(s) && (A(s) || B(s)); },
      titleKo: "하자 전화",
      descKo: function (s) { return "3주 전 현장 집주인 전화다. \"" + (A(s) ? "안방 벽지가 울었어요. 이음매가 떴고요." : "욕실 타일 두 장에 금이 갔어요.") + "\" 재료비와 하루 품이 십이만 원. 누구 돈으로 다시 하느냐가 남았다. " + who(s) + "은 \"막내가 붙인 자리잖아\" 한다."; },
      choices: [
        { labelKo: "가서 보고 내 탓이면 낸다 (AP 3)", ap: 3, lean: { h: 2 },
          fx: function (s) { var mine = (has(s, "c1r_skill_defect_mine") || has(s, "c1r_skill_roll_hid")) ? 0.85 : prac(s) < 2 ? 0.6 : 0.25; setF(s, "c1r_skill_owned"); if (rand() < mine) { rep(3); judg(s, 1); return "뜯어 보니 내 손자리였다. 어디서 손이 덜 갔는지 그제야 보였다. 다시 붙이고 재료비는 내가 냈다. " + debtOrPay(s, 120000) + ", 평판 +3, 판단 +1"; } rep(4); return "뜯어 보니 벽 속 배관에서 물이 샜다. 내 탓이 아니었다. 집주인이 재료비를 내고 미안하다며 귤 한 봉지를 줬다. 평판 +4"; } },
        { labelKo: "팀과 반씩 낸다 (₩60,000)", reqCash: 60000, cash: -60000, lean: { t: 1 },
          fx: function (s) { if (rand() < p(0.5, lv("t", s) * 0.05)) { return who(s) + "이 나머지 반을 냈다. \"팀 일은 팀이 진다.\" 그 말을 수첩에 적었다."; } men(s, -3); return "반씩 냈다. " + who(s) + "은 \"다음부턴 네 몫\" 했다. 정신 -3"; } },
        { labelKo: "집 결로 탓으로 넘긴다 (요령 있는 사람만)", men: -2, lean: { h: -2 }, req: function (s) { return lv("h", s) <= -2; },
          fx: function (s) { setF(s, "c1r_skill_blame"); if (rand() < p(0.4, (s.judgment || 0) * 0.01)) { return "\"이 집 원래 벽이 차요.\" 집주인이 수긍했다. 돈은 안 나갔다. 다음 날부터 집주인은 다른 팀을 불렀다. 정신 -2"; } rep(-6); return "집주인이 시공 당일 사진을 들고 왔다. 거기 내가 서 있었다. 동네 인테리어 가게까지 말이 돌았다. 평판 -6, 정신 -2"; } },
        { labelKo: "전화를 안 받고 버틴다 (정신 -6)", men: -6, lean: { t: -1, h: -1 },
          fx: function (s) { if (rand() < 0.55) { setF(s, "c1r_skill_blame"); rep(-4); return "팀 단톡방에 내 이름이 올라왔다. '하자 전화 안 받는 사람'. 평판 -4, 정신 -6"; } return "팀 사장이 대신 처리했다. 다음 주 일당에서 반이 빠졌다. " + debtOrPay(s, 60000); } }
      ] },

    { id: "ch1r_skill_wrist", act: 3, minDay: 74, place: "hospital", card: "health",
      when: function (s) { return SK(s); },
      titleKo: "염 기공의 손목",
      descKo: function (s) { return "정형외과 물리치료실. 옆 침대에 염 기공이 누워 있다. 오른 손목에 부목. \"한 달 쉬래. 잡아 둔 현장이 둘인데.\"" + (B(s) ? " 타일 팀으로 옮긴 뒤 처음 보는 얼굴이다." : has(s, "c1r_skill_left") ? " 견습을 그만둔 뒤 처음 보는 얼굴이다." : " 현장에서 늘 털던 그 손목이다."); },
      choices: [
        { labelKo: "남은 현장을 내가 붙인다 (AP 6, 체력 -22)", ap: 6, stam: -22, lean: { t: 2 },
          fx: function (s) { var w = A(s) ? 240000 : 150000; var q = p(0.3, prac(s) * 0.1 + (s.judgment || 0) * 0.01 + (lv("t", s) >= 3 ? 0.1 : 0)); if (rand() < q) { setF(s, "c1r_skill_takeover"); cash(s, w); return (A(s) ? "이틀 동안 현장 둘을 돌았다." : "주말 이틀, 도배 칼을 다시 잡았다.") + " 집주인 둘 다 하자 없이 잔금을 냈다. 염 기공이 문자로 '됐다' 한 줄. +" + fmtKRW(w); } cash(s, Math.round(w / 2)); men(s, -6); return "한 집 거실 이음매가 벌어졌다. 염 기공이 부목 찬 손으로 와서 다시 잡았다. 품값은 반만 받았다. +" + fmtKRW(Math.round(w / 2)) + ", 정신 -6"; } },
        { labelKo: "병원비 보태라고 봉투를 둔다 (₩50,000)", reqCash: 50000, cash: -50000, lean: { t: 1, h: 1 },
          fx: function (s) { if (rand() < p(0.4, has(s, "c1r_skill_yeom") ? 0.2 : 0)) { cash(s, 50000); setF(s, "c1r_skill_shopnum"); return "염 기공이 봉투를 도로 내 주머니에 꽂았다. 대신 볼펜으로 내 손등에 번호를 적었다. \"동네 인테리어 가게 사장. 내 이름 대.\""; } men(s, 3); return "염 기공은 봉투를 받고 창 쪽으로 고개를 돌렸다. 물리치료 기계 소리만 났다. 정신 +3"; } },
        { labelKo: "단골 가게 번호만 받아 둔다 (판단 +1, 정신 -4)", judg: 1, men: -4, setFlags: ["c1r_skill_shopnum"], lean: { t: -2 },
          fx: function (s) { if (lv("t", s) <= -2) { return "\"너는 꼭 그런 것부터 챙기더라.\" 염 기공이 번호를 불러 줬다. 틀린 말은 아니었다."; } if (rand() < 0.5) { return "염 기공이 번호를 불러 주며 \"사장 말 빠르니까 받아 적어\" 했다. 병문안 온 게 아니라 영업 온 사람 같았다."; } return "번호를 받았다. 일어서는데 염 기공이 \"밥은 먹고 다니냐\" 물었다. 대답을 못 했다."; } }
      ] },

    // ───────── 4막: 봄 물량 ─────────
    { id: "ch1r_skill_omen", act: 4, minDay: 93, card: "work", must: true, force: true, reqFlags: ["c1r_lane"],
      when: function (s) { return SK(s) && (A(s) || B(s)) && (has(s, "c1r_allin") || has(s, "c1r_keep")) && !finSeen(s); },
      titleKo: "봄 견적 문의",
      descKo: function (s) { return A(s) ? "동네 인테리어 가게 사장 전화. \"염 기공님이 자네 얘기 하더라. 봄 이사철 물량, 자네 이름으로 받을 수 있나? 차랑 공구는 있지?\" 결제는 일 끝나고 한 달 반 뒤라고 했다." : "반찬가게 사장님이 욕실 타일 견적을 물었다. 같은 주에 타일 실기 시험 접수가 열린다. 탁 반장은 \"혼자 하면 하자도 혼자다\" 한다. 공사비는 끝나고 받는다."; },
      choices: [
        { labelKo: "저녁마다 연습판을 붙인다 (AP 4, 체력 -10)", ap: 4, stam: -10, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.45, prac(s) * 0.05 + (s.stamina || 0) * 0.002)) { setF(s, "c1r_skill_prep"); return A(s) ? "합판에 벽지를 바르고 뜯고 또 발랐다. 열흘 만에 모서리 이음매가 손끝에 안 걸렸다." : "베니어판에 타일을 붙이고 떼기를 열흘. 줄눈이 자 없이도 2밀리로 맞았다."; } men(s, -3); return "연습판이 습기에 휘었다. 판 사는 데 돈만 썼다. 정신 -3"; } },
        { labelKo: "중고 공구 시세부터 돈다 (AP 3)", ap: 3, lean: { s: -1 },
          fx: function (s) { if (rand() < p(0.4, (s.judgment || 0) * 0.02)) { setF(s, "c1r_skill_tools"); judg(s, 1); return "공구상 세 곳을 돌아 중고 세트 시세를 받아 적었다. 은퇴하는 기공 공구가 다음 달에 나온다는 말도 들었다. 판단 +1"; } return "시세표만 세 장 받았다. 뭘 사야 할지는 더 헷갈렸다."; } },
        { labelKo: "반나절 현장을 하나 더 뛴다 (체력 -18)", stam: -18, lean: { s: 1, t: -1 },
          fx: function (s) { cash(s, 60000); if ((s.stamina || 0) < 25 && rand() < 0.5) { men(s, -4); return "끝나고 버스에서 졸다 두 정거장을 지나쳤다. 반일당 +₩60,000, 정신 -4"; } return "반나절 붙이고 육만 원(+₩60,000). 봄 걱정은 다음 주로 미뤘다."; } }
      ] },

    // 4막 결말 전 (2회차 보강): 작은 일당과 준비
    { id: "ch1r_skill_weekend", act: 4, minDay: 95, place: "jobcenter", card: "work",
      when: function (s) { return SK(s) && has(s, "c1r_lane") && (A(s) || B(s)) && !finSeen(s); },
      titleKo: "토요일 반나절",
      descKo: function (s) { return "토요일 아침 팀 모집 게시판. '원룸 " + (A(s) ? "벽지 한 방" : "욕실 줄눈 보수") + ", 반나절 8만'. 팀 없이 혼자 가는 일이다. 봄 일을 앞두고 손 풀기엔 좋다. 다음 주 몸이 버틸지는 모르겠다."; },
      choices: [
        { labelKo: "혼자 가서 끝낸다 (AP 6, 체력 -12)", ap: 6, stam: -12, lean: { s: -1, t: -1 },
          fx: function (s) { if (rand() < p(0.35, prac(s) * 0.07)) { setF(s, "c1r_skill_solo"); cash(s, 80000); return "집주인이 다 끝난 방을 한 바퀴 돌더니 현금 팔만 원을 줬다. 처음으로 아무도 안 봐 준 일이었다. +₩80,000"; } cash(s, 50000); men(s, -3); return "한 군데를 다시 하느라 해가 졌다. 집주인이 삼만 원을 깎았다. +₩50,000, 정신 -3"; } },
        { labelKo: "팀 막내를 데리고 같이 간다 (AP 6, 체력 -8)", ap: 6, stam: -8, cash: 50000, lean: { t: 2 },
          fx: function (s) { if (rand() < 0.5) { rep(2); return "막내한테 풀 농도를 맡겼다. 팔만 원을 오만, 삼만으로 나눴다. 막내가 다음 주에도 불러 달라고 했다. +₩50,000, 평판 +2"; } return "둘이 하니 빨랐다. 돈은 나눴다. 막내가 벽지를 한 장 찢어 내 몫에서 메웠다. +₩50,000"; } },
        { labelKo: "쉬고 몸을 아낀다 (정신 -2)", men: -2, stam: 10, lean: { s: 1 },
          fx: function (s) { if (rand() < p(0.5, (s.stamina || 0) < 40 ? 0.2 : 0)) { return "하루 종일 누워 있었다. 무릎이 조용했다. 체력 +10, 정신 -2"; } men(s, -2); return "누워 있는데 게시판 사진이 자꾸 떠올랐다. 팔만 원짜리 토요일이었다. 체력 +10, 정신 -4"; } }
      ] },

    { id: "ch1r_skill_ledger", act: 4, minDay: 97, place: "market", card: "market",
      when: function (s) { return SK(s) && has(s, "c1r_lane") && (A(s) || B(s)) && !finSeen(s); },
      titleKo: "외상 장부",
      descKo: function (s) { return A(s) ? "지물포 주인이 장부를 연다. \"봄엔 다들 외상 되냐고 물어. 자네는 염 기공 보증이면 한 달까지 돼.\" 대신 오늘 배달 일손이 모자라단다. 하루 육만." : "타일 도매상 사장이 장부를 연다. \"탁 반장 밑이면 외상 한 달.\" 대신 오늘 하차 일손이 모자라단다. 하루 육만."; },
      choices: [
        { labelKo: "배달을 돕고 외상을 튼다 (AP 6, 체력 -14)", ap: 6, stam: -14, cash: 60000, lean: { t: 1 },
          fx: function (s) { if (rand() < p(0.5, (s.reputation || 0) * 0.008)) { setF(s, "c1r_skill_credit"); return "배달 다섯 곳을 돌았다. 장부 맨 뒷장에 내 이름 칸이 생겼다. 일당 +₩60,000"; } return "배달은 했는데 주인이 \"외상은 봄에 일 받는 거 보고\" 했다. 일당 +₩60,000"; } },
        { labelKo: "외상 없이 현금만 쓴다 (정신 -2)", men: -2, lean: { s: 2, h: 1 },
          fx: function (s) { if ((s.cash || 0) < 300000 && rand() < 0.6) { men(s, -3); return "현금으로만 하면 봄에 받을 수 있는 일이 줄어든다. 계산기를 두드리다 껐다. 정신 -5"; } return "빚은 없다. 대신 일 크기는 지갑이 정한다. 정신 -2"; } },
        { labelKo: "외상 한도만 묻고 간다 (AP 1)", ap: 1, lean: { s: -1, t: -1 },
          fx: function (s) { if (rand() < p(0.25, (s.reputation || 0) * 0.01 + (has(s, "c1r_skill_log") ? 0.15 : 0))) { setF(s, "c1r_skill_credit"); return "작업 기록을 보여 주자 주인이 \"꼼꼼하네\" 하고 한도를 적어 줬다."; } return "\"보증 없으면 현금.\" 주인이 장부를 덮었다."; } }
      ] },

    // 마지막 판: a(도배)와 b(타일)를 사건 둘로 나눈다. 고른 방식은 c1r_skill_big / toolsonly / half 로 남겨 결말 글이 읽는다.
    { id: "ch1r_skill_a_final_allin", act: 4, minDay: 100, card: "work", must: true, reqFlags: ["c1r_lane", "c1r_skill_a"],
      when: function (s) { return SK(s) && A(s) && has(s, "c1r_allin") && !has(s, "c1r_skill_win") && !has(s, "c1r_skill_fall"); },
      titleKo: "봄 도배 열두 집",
      descKo: "인테리어 가게 사장이 봄 물량 장부를 펼친다. 아파트 열두 집. 염 기공은 이제 칼을 오래 못 잡는다. 결제는 다 끝나고 45일 뒤다. 차를 할부로 들이면 다 맡고, 공구만 장만하면 여덟 집, 염 기공 이름 밑이면 반이다.",
      choices: [
        { labelKo: "차 할부로 다 맡는다 (실패 시 -₩900,000)", lean: { s: -2 }, req: function (s) { return lv("s", s) <= -2; },
          fx: function (s) { setF(s, "c1r_skill_big"); if (rand() < odds(s, -0.03 + ((s.stamina || 0) > 50 ? 0.03 : 0))) { setF(s, "c1r_skill_win"); cash(s, 1800000); return "중고 화물 경차 문에 내 이름 스티커를 붙였다. 열두 집을 석 달에 끝냈다. 하자 전화는 한 통. 45일 뒤 통장에 입금이 한꺼번에 찍혔다. 가게 사장이 가을 장부를 미리 내밀었다. 할부 빼고 +₩1,800,000." + why(s); } setF(s, "c1r_skill_fall"); return "다섯째 집에서 벽 한 면이 통째로 들떴다. 재시공 두 번에 가게 결제는 또 45일 밀렸다. 할부는 날짜를 지켰다. 결국 차를 팔고 염 기공 팀 일당 자리로 돌아갔다. " + debtOrPay(s, 900000) + "." + why(s); },
          chron: "차를 할부로 들여 봄 도배 열두 집을 내 이름으로 맡았다" },
        { labelKo: "공구만 장만해 맡는다 (실패 시 -₩600,000)", stam: -10, lean: { s: 1 },
          fx: function (s) { setF(s, "c1r_skill_toolsonly"); var pay = debtOrPay(s, 300000); if (rand() < odds(s, (s.stamina || 0) > 50 ? 0.03 : 0)) { setF(s, "c1r_skill_win"); cash(s, 1800000); return "차는 가게 트럭을 빌려 썼다. 열두 집 중 여덟 집을 맡았다. 결제가 늦어 두 달은 라면으로 버텼다. 마지막 입금 날 공구 가방에 내 이름을 새겼다. 가게 사장이 \"가을에도\" 했다. 공구 " + pay + ", 공사비 +₩1,800,000, 체력 -10." + why(s); } setF(s, "c1r_skill_fall"); return "넷째 집 잔금이 안 들어왔다. 가게 사장도 집주인한테 못 받았단다. 공구는 남았는데 일은 끊겼다. 염 기공 팀으로 돌아가 일당을 받았다. 공구 " + pay + ", 잔금 손실 " + debtOrPay(s, 300000) + ", 체력 -10." + why(s); },
          chron: "공구를 장만해 봄 도배 일을 내 이름으로 맡았다" },
        { labelKo: "염 기공 밑에서 반만 (실패 시 -₩300,000)", lean: { t: 1, s: 1 },
          fx: function (s) { setF(s, "c1r_skill_half"); var pay = debtOrPay(s, 150000); if (rand() < odds(s, 0.03 + (lv("t", s) >= 2 ? 0.05 : 0) + ((s.stamina || 0) > 50 ? 0.03 : 0))) { setF(s, "c1r_skill_win"); cash(s, 950000); rep(4); return "계약서는 염 기공 이름, 칼은 내 손. 염 기공은 현장마다 의자에 앉아 이음매만 봤다. 여섯 집이 끝나고 계약서를 반으로 접어 줬다. \"다음엔 네 이름으로 써.\" 선금 " + pay + ", 정산 +₩950,000, 평판 +4." + why(s); } setF(s, "c1r_skill_fall"); return "염 기공 이름으로 맡은 집에서 하자가 났다. 염 기공이 자기 돈으로 막았다. 나는 내 몫을 내놓고 얼굴을 못 들었다. 봄 내내 일당 자리로 돌아갔다. 선금 " + pay + ", 추가 손실 " + debtOrPay(s, 150000) + "." + why(s); },
          chron: "염 기공 이름 밑에서 봄 도배 일을 반만 맡았다" }
      ] },

    { id: "ch1r_skill_b_final_allin", act: 4, minDay: 100, card: "work", must: true, reqFlags: ["c1r_lane", "c1r_skill_b"],
      when: function (s) { return SK(s) && B(s) && has(s, "c1r_allin") && !has(s, "c1r_skill_win") && !has(s, "c1r_skill_fall"); },
      titleKo: "내 이름의 욕실",
      descKo: "타일 실기 시험은 다음 주. 반찬가게 욕실 공사는 내 이름으로 낸 첫 견적이고, 옆 가게도 묻는다. 공사비는 끝나고 받는다. 차를 할부로 들이면 두 곳, 공구만 장만하면 한 곳, 탁 반장 이름 밑이면 시공만 한다.",
      choices: [
        { labelKo: "차 할부로 두 곳 맡는다 (실패 시 -₩900,000)", lean: { s: -2 }, req: function (s) { return lv("s", s) <= -2; },
          fx: function (s) { setF(s, "c1r_skill_big"); if (rand() < odds(s, -0.03 + ((s.stamina || 0) > 50 ? 0.03 : 0))) { setF(s, "c1r_skill_win"); cash(s, 1800000); return "실기는 한 번에 붙었다. 사장님이 욕실 사진을 가게 앞에 붙였다. 그 주에 견적 전화가 일곱 통 왔다. 차 할부 걱정이 처음으로 작아졌다. 이제 나를 막내라고 부르는 사람이 없다. 할부 빼고 +₩1,800,000." + why(s); } setF(s, "c1r_skill_fall"); return "실기 날 손이 떨려 줄눈이 틀어졌다. 옆 가게 욕실은 하자 보수로 두 번 갔다. 공사비는 반만 들어왔고 할부는 꼬박꼬박 나갔다. 차를 팔고 탁 반장 밑 일당으로 돌아갔다. " + debtOrPay(s, 900000) + "." + why(s); },
          chron: "차를 할부로 들여 욕실 공사 두 곳을 내 이름으로 맡았다" },
        { labelKo: "공구만 갖춰 한 곳 (실패 시 -₩600,000)", stam: -10, lean: { s: 1 },
          fx: function (s) { setF(s, "c1r_skill_toolsonly"); var pay = debtOrPay(s, 300000); if (rand() < odds(s, (s.stamina || 0) > 50 ? 0.03 : 0)) { setF(s, "c1r_skill_win"); cash(s, 1800000); return "실기에 붙었다. 커터와 레벨기를 버스에 싣고 다녔다. 반찬가게 욕실이 끝나자 사장님이 옆 가게 사장님을 데려왔다. 결제는 늦었지만 다 들어왔다. 첫 명함을 찍었다. 공구 " + pay + ", 공사비 +₩1,800,000, 체력 -10." + why(s); } setF(s, "c1r_skill_fall"); return "실기는 붙었는데 욕실 방수를 놓쳤다. 아랫집 천장에 물이 샜다. 공사비는 수리비로 다 나갔다. 공구 가방을 들고 탁 반장에게 다시 갔다. 공구 " + pay + ", 수리 손실 " + debtOrPay(s, 300000) + ", 체력 -10." + why(s); },
          chron: "공구를 장만해 첫 욕실 공사를 내 이름으로 맡았다" },
        { labelKo: "탁 반장 밑 시공만 (실패 시 -₩300,000)", lean: { t: 1, s: 1 },
          fx: function (s) { setF(s, "c1r_skill_half"); var pay = debtOrPay(s, 150000); if (rand() < odds(s, 0.03 + (lv("t", s) >= 2 ? 0.05 : 0) + ((s.stamina || 0) > 50 ? 0.03 : 0))) { setF(s, "c1r_skill_win"); cash(s, 950000); rep(4); return "계약은 탁 반장 이름, 시공은 내 손. 실기도 붙었다. 탁 반장이 \"다음 건은 네 견적으로 넣어\" 했다. 반찬가게 사장님은 내 번호를 따로 저장했다. 선금 " + pay + ", 정산 +₩950,000, 평판 +4." + why(s); } setF(s, "c1r_skill_fall"); return "탁 반장 이름으로 맡은 욕실에서 타일 넉 장이 떴다. 다시 붙이는 값은 내 몫에서 나갔다. 실기도 떨어졌다. 다시 막내 자리다. 선금 " + pay + ", 추가 손실 " + debtOrPay(s, 150000) + "." + why(s); },
          chron: "탁 반장 이름 밑에서 첫 욕실 시공을 맡았다" }
      ] },

    { id: "ch1r_skill_a_final_keep", act: 4, minDay: 100, card: "work", must: true, reqFlags: ["c1r_lane", "c1r_skill_a"],
      when: function (s) { return SK(s) && A(s) && has(s, "c1r_keep") && !has(s, "c1r_skill_steady"); },
      titleKo: "보조 줄을 긋다",
      descKo: "봄 시즌 팀 명단을 짠다. 염 기공이 내 이름 옆 '보조'를 볼펜으로 긋고 '기공'이라 적었다. \"일당은 사장이랑 네가 정해.\" 사장은 서류만 넘기고 있다. 다음 주엔 새 막내가 온다.",
      choices: [
        { labelKo: "일당을 숫자로 말한다 (정신 -3)", men: -3, lean: { h: 1, s: -1 },
          fx: function (s) { setF(s, "c1r_skill_steady"); if (rand() < p(0.3, prac(s) * 0.06 + (has(s, "c1r_job") ? 0.15 : 0) + (s.reputation || 0) * 0.004 - (has(s, "c1r_skill_blame") ? 0.2 : 0))) { cash(s, 300000); return "\"십육만.\" 사장이 한참 계산기를 두드리다 고개를 끄덕였다. 봄 한 달 차액만 삼십만 원. 처음으로 내 값을 내 입으로 말했다. +₩300,000, 정신 -3." + why(s); } cash(s, 100000); men(s, -3); return "\"십육만은 아직이고 십오만.\" 반만 올랐다. 그래도 명단에 '보조' 줄은 다시 안 생겼다. 한 달 차액 +₩100,000, 정신 -6." + why(s); } },
        { labelKo: "새 막내를 붙잡고 가르친다 (사람을 챙겨 왔다면)", ap: 6, stam: -10, lean: { t: 2 }, setFlags: ["c1r_skill_taught"], req: function (s) { return lv("t", s) >= 2; },
          fx: function (s) { setF(s, "c1r_skill_steady"); rep(5); cash(s, 200000); return (rand() < 0.5 ? "막내가 첫 벽 한 면을 붙인 날, 이음매를 손톱으로 훑어 줬다. 염 기공이 나한테 하던 그대로였다." : "막내는 사흘 만에 엄지를 베었다. 연고를 사다 줬다. 일주일 뒤 막내가 내 풀솔을 먼저 빨아 놓았다.") + " 사장이 교육비라며 한 달에 이십만 원을 얹었다. +₩200,000, 평판 +5." + why(s); } },
        { labelKo: "몸부터 챙기며 지금대로 간다 (AP 4)", ap: 4, stam: 12, lean: { s: 2 },
          fx: function (s) { setF(s, "c1r_skill_steady"); if (rand() < p(0.5, (s.stamina || 0) * 0.003)) { cash(s, 250000); men(s, 4); return "일당은 그대로. 대신 일요일은 쉰다고 못 박았다. 봄 한 달, 한 번도 안 아프고 풀통 앞에 섰다. +₩250,000, 체력 +12, 정신 +4." + why(s); } cash(s, 120000); return "지금대로 가기로 했다. 근데 봄비에 도배 현장이 자꾸 밀렸다. 쉬는 날이 늘어 번 돈도 줄었다. +₩120,000, 체력 +12." + why(s); } }
      ] },

    { id: "ch1r_skill_b_final_keep", act: 4, minDay: 100, card: "work", must: true, reqFlags: ["c1r_lane", "c1r_skill_b"],
      when: function (s) { return SK(s) && B(s) && has(s, "c1r_keep") && !has(s, "c1r_skill_steady"); },
      titleKo: "막내 딱지",
      descKo: "탁 반장이 새 막내를 데려왔다. 열아홉 살이다. \"네가 가르쳐. 이제 너 막내 아니야.\" 일당 얘기는 없었다. 새 막내는 내 무릎에 박인 굳은살을 신기한 듯 본다.",
      choices: [
        { labelKo: "일당을 숫자로 말한다 (정신 -3)", men: -3, lean: { h: 1, s: -1 },
          fx: function (s) { setF(s, "c1r_skill_steady"); if (rand() < p(0.3, prac(s) * 0.06 + (has(s, "c1r_job") ? 0.15 : 0) + (s.reputation || 0) * 0.004 - (has(s, "c1r_skill_blame") ? 0.2 : 0))) { cash(s, 300000); return "\"십육만.\" 탁 반장이 레벨기를 내려놓고 한참 보더니 고개를 끄덕였다. 봄 한 달 차액만 삼십만 원. 처음으로 내 값을 내 입으로 말했다. +₩300,000, 정신 -3." + why(s); } cash(s, 100000); men(s, -3); return "\"십육만은 아직이고 십오만.\" 반만 올랐다. 그래도 현장 명단에 '막내' 대신 내 이름이 적혔다. 한 달 차액 +₩100,000, 정신 -6." + why(s); } },
        { labelKo: "새 막내를 붙잡고 가르친다 (사람을 챙겨 왔다면)", ap: 6, stam: -10, lean: { t: 2 }, setFlags: ["c1r_skill_taught"], req: function (s) { return lv("t", s) >= 2; },
          fx: function (s) { setF(s, "c1r_skill_steady"); rep(5); cash(s, 200000); return (rand() < 0.5 ? "막내가 첫 한 칸을 붙인 날, 레벨기를 같이 대 봤다. 기포가 가운데 섰다. 탁 반장이 나한테 \"됐네\" 하던 목소리가 내 입에서 나왔다." : "막내는 첫날 커터에 손가락을 스쳤다. 보호 장갑부터 사 줬다. 일주일 뒤 막내가 내 무릎 보호대를 먼저 챙겨 왔다.") + " 탁 반장이 교육비라며 한 달에 이십만 원을 얹었다. +₩200,000, 평판 +5." + why(s); } },
        { labelKo: "무릎부터 챙기며 지금대로 간다 (AP 4)", ap: 4, stam: 12, lean: { s: 2 },
          fx: function (s) { setF(s, "c1r_skill_steady"); if (rand() < p(0.5, (s.stamina || 0) * 0.003 + (has(s, "c1r_skill_knee_bad") ? -0.2 : 0))) { cash(s, 250000); men(s, 4); return "일당은 그대로. 대신 하루 무릎 꿇는 시간을 반으로 줄이고 일요일은 쉬었다. 봄 한 달, 한 번도 안 붓고 다 나갔다. +₩250,000, 체력 +12, 정신 +4." + why(s); } cash(s, 120000); return "지금대로 가기로 했다. 근데 무릎이 비 오는 날마다 먼저 알았다. 쉬는 날이 늘어 번 돈도 줄었다. +₩120,000, 체력 +12." + why(s); } }
      ] },

    // 4막 결말 뒤의 하루 (2회차 보강): 큰 돈 없음
    { id: "ch1r_skill_sunday", act: 4, minDay: 106, place: "home", card: "family",
      when: function (s) { return SK(s) && (A(s) || B(s)) && (has(s, "c1r_skill_win") || has(s, "c1r_skill_fall") || has(s, "c1r_skill_steady")) && finSeen(s); },
      titleKo: "그 뒤 첫 일요일",
      descKo: function (s) { return (has(s, "c1r_skill_win") ? "공구 가방에 내 이름을 새긴 지 일주일. 휴대폰 달력에 다음 달 현장이 빼곡하다." : has(s, "c1r_skill_fall") ? "공구 가방을 침대 밑에 넣은 지 일주일. 아침마다 갚을 날짜 문자가 온다." : "막내 딱지를 뗀 지 일주일. 일당은 조금, 하루는 많이 달라졌다.") + " 손끝 굳은살을 문지르다 휴대폰을 켰다. 엄마 번호가 맨 위에 있다."; },
      choices: [
        { labelKo: "현장 사진을 엄마에게 보낸다 (AP 1)", ap: 1, lean: { t: 1, h: 1 },
          fx: function (s) { if (has(s, "c1r_skill_fall")) { if (rand() < 0.5) { men(s, 4); return "보내 놓고 지우려 했는데 벌써 읽음이었다. '벽 반듯하네. 밥은?' 정신 +4"; } men(s, -3); return "보낸 사진에 답이 없었다. 저녁에 '바빠서'라고 왔다. 정신 -3"; } men(s, 6); return (has(s, "c1r_skill_win") ? "'이걸 네가 다 했어?' 엄마가 사진을 이모들한테 돌렸단다." : "'우리 아들 벽이네.' 이모티콘이 세 개 붙어 왔다.") + " 정신 +6"; },
          chron: "현장 사진을 엄마에게 보냈다" },
        { labelKo: "공구를 하나씩 닦고 기름칠한다 (AP 2)", ap: 2, lean: { s: 1 },
          fx: function (s) { if (rand() < 0.5) { men(s, 3); return (A(s) ? "칼날 한 통을 새로 끼웠다. 염 기공이 처음 준 헌 칼은 가방 맨 안쪽에 넣었다." : "고무망치 손잡이에 테이프를 새로 감았다. 탁 반장이 처음 던져 준 레벨기는 기포가 아직 가운데다.") + " 정신 +3"; } stam(s, 4); return "닦다가 바닥에 앉은 채 졸았다. 깨니 해가 기울었다. 체력 +4"; },
          chron: "일요일에 공구를 닦았다" },
        { labelKo: "아무것도 안 하고 잔다 (정신 -2)", men: -2, stam: 12, lean: { s: -1 },
          fx: function (s) { if (has(s, "c1r_skill_fall") && rand() < p(0.4, (s.mental || 0) < 40 ? 0.2 : 0)) { men(s, -3); return "자고 일어나도 문자는 그대로였다. 체력 +12, 정신 -5"; } return "열네 시간을 잤다. 꿈에서도 이음매를 맞췄다. 체력 +12, 정신 -2"; } }
      ] },

    { id: "ch1r_skill_cast_off", act: 4, minDay: 110, place: "hospital", card: "health",
      when: function (s) { return SK(s) && (A(s) || B(s)) && (has(s, "c1r_skill_win") || has(s, "c1r_skill_fall") || has(s, "c1r_skill_steady")) && finSeen(s); },
      titleKo: "부목 푸는 날",
      descKo: function (s) { return "정형외과 복도. 오늘 염 기공이 부목을 푼다. " + (B(s) ? "타일 팀 얘기는 탁 반장한테 다 들었단다. " : "") + (has(s, "c1r_skill_win") ? "내 이름으로 받은 일 얘기도 벌써 안다." : has(s, "c1r_skill_fall") ? "봄 일이 엎어진 것도 벌써 안다." : "내가 막내 딱지를 뗀 것도 안다.") + " 진료실 문이 열린다."; },
      choices: [
        { labelKo: "옆에 앉아 손목 운동을 같이 센다 (AP 2)", ap: 2, lean: { t: 2 },
          fx: function (s) { men(s, 5); if (has(s, "c1r_skill_fall")) { return "주먹 쥐었다 펴기 스무 번. 염 기공이 \"나도 두 번 망했어. 세 번째에 됐다\" 했다. 그 말을 수첩 맨 앞장에 적었다. 정신 +5"; } return "주먹 쥐었다 펴기 스무 번. 열아홉에서 염 기공이 \"이제 네 손이 더 빠르겠다\" 했다. 정신 +5"; },
          chron: "염 기공이 부목을 푸는 날 곁에 있었다" },
        { labelKo: "롤케이크 하나 사 들고 간다 (₩8,000)", reqCash: 8000, cash: -8000, lean: { t: 1 },
          fx: function (s) { if (rand() < 0.5) { men(s, 4); return "염 기공이 포크 대신 손으로 잘라 반을 줬다. \"풀칼보다 무디네.\" 정신 +4"; } return "간호사실에 나눠 주라며 돌려보냈다. 그래도 받는 얼굴은 좋아 보였다."; },
          chron: "부목 푼 염 기공에게 롤케이크를 사 갔다" },
        { labelKo: "문자로만 인사한다 (정신 -3)", men: -3, lean: { t: -1 },
          fx: function (s) { if (rand() < p(0.5, (s.reputation || 0) * 0.005)) { return "'고맙다. 현장에서 보자.' 한 줄 답이 왔다. 정신 -3"; } men(s, -2); return "답은 이틀 뒤에 왔다. '손 아끼고 일해.' 정신 -5"; } }
      ] }
  );

  // 결말 화면 글: 갈래(a 도배 / b 타일)와 마지막 판에서 고른 방식(big / toolsonly / half)에 맞춘다
  var debtLine = function () { return ""; }; // 빚 한 줄은 core 결말 꼬리(DEBT_LINE)가 길마다 따로 붙인다
  CH1.routeEpi = CH1.routeEpi || {};
  CH1.routeEpi.skill = {
    win: function (s) {
      if (B(s)) {
        if (has(s, "c1r_skill_big")) return { titleKo: "욕실 두 칸의 봄", epiKo: "할부로 들인 경차 짐칸에 커터와 레벨기가 실려 있다. 반찬가게와 옆 가게 욕실이 내 이름으로 끝났다. 실기 합격 문자는 아직 지우지 않았다. 탁 반장이 이번엔 자기 일을 나한테 넘겼다." };
        if (has(s, "c1r_skill_half")) return { titleKo: "다음은 내 견적", epiKo: "계약서엔 탁 반장 이름이 있었지만 줄눈은 내가 다 맞췄다. 실기에 붙던 날 탁 반장이 레벨기 하나를 내 가방에 넣어 줬다. 반찬가게 사장님은 다음 견적을 나한테 직접 물었다." };
        return { titleKo: "첫 명함 백 장", epiKo: "공구 가방 하나와 버스로 첫 욕실을 끝냈다. 실기에 붙었고, 명함 백 장을 찍었다. 반찬가게 사장님이 옆 가게에 내 명함을 꽂아 두었다. 무릎 보호대는 두 번째 것으로 바꿨다." };
      }
      if (has(s, "c1r_skill_big")) return { titleKo: "내 이름 스티커", epiKo: "중고 화물 경차 문에 내 이름 스티커가 붙어 있다. 봄 아파트 열두 집을 하자 전화 한 통으로 끝냈다. 45일 뒤 입금이 찍힌 날, 염 기공에게 칼날 한 통을 사 갔다. 가게 사장은 가을 장부를 미리 펼쳐 놓았다." };
      if (has(s, "c1r_skill_half")) return { titleKo: "반으로 접은 계약서", epiKo: "계약서엔 염 기공 이름, 칼은 내 손이었다. 염 기공은 현장마다 의자에 앉아 이음매만 손톱으로 훑었다. 마지막 집이 끝나고 계약서를 반으로 접어 내 앞치마에 넣어 줬다. 다음엔 내 이름으로 쓴다." };
      return { titleKo: "공구 가방의 이름", epiKo: "가게 트럭을 빌려 여덟 집을 붙였다. 결제가 늦은 두 달은 라면으로 버텼다. 마지막 입금 날 공구 가방에 내 이름을 새겼다. 인테리어 가게 사장이 \"가을에도\" 했다." };
    },
    fall: function (s) {
      if (B(s)) return { titleKo: "다시 레벨기 앞", epiKo: (has(s, "c1r_skill_big") ? "할부로 들인 차는 석 달 만에 팔았다." : has(s, "c1r_skill_half") ? "탁 반장 이름으로 맡은 욕실에서 타일이 떴다." : "방수를 놓친 욕실 아래로 물이 샜다.") + " 다시 탁 반장 현장에서 무릎을 꿇는다. 그래도 줄눈 2밀리는 이제 자 없이도 맞는다." + debtLine(s) };
      return { titleKo: "다시 풀통 앞", epiKo: (has(s, "c1r_skill_big") ? "할부로 들인 차는 석 달 만에 팔았다." : has(s, "c1r_skill_half") ? "염 기공 이름으로 맡은 집에서 하자가 났다." : "잔금이 안 들어온 집이 두 곳이었다.") + " 다시 염 기공 팀에서 풀을 젓는다. 염 기공은 \"나도 두 번 망했어\" 하고 칼날 한 통을 내 쪽으로 밀었다." + debtLine(s) };
    },
    steady: function (s) {
      var room = has(s, "c1_lease_signed") ? " 내 이름으로 계약한 방 벽지는 내가 직접 새로 발랐다." : "";
      if (B(s) && !has(s, "c1r_skill_taught")) return { titleKo: "무릎 보호대 두 개", epiKo: "현장 명단에 '보조' 대신 내 이름이 적혔다. 욕실 한 칸을 혼자 맡아도 줄눈이 흔들리지 않는다. 무릎 보호대는 이제 둘 다 내 돈으로 산 것이다. 일을 늘리진 않았다. 대신 오래 할 무릎을 남겼다." + room + " 2장은 내 이름으로 받는 첫 욕실에서 시작한다." };
      if (B(s)) return { titleKo: "막내를 가르친다", epiKo: "현장 명단에 '막내' 대신 내 이름이 적혔다. 새 막내가 레벨기를 들고 내 옆에 붙어 다닌다. 무릎 보호대는 이제 둘 다 내 돈으로 산 것이다." + room + " 2장은 새 막내의 첫 한 칸에서 시작한다." };
      return { titleKo: "모서리가 맞는 벽", epiKo: "팀 명단의 '보조' 줄이 볼펜으로 그어졌다. 이음매를 손톱으로 훑어도 걸리는 데가 없다. 염 기공은 이제 의자에 앉아 내 벽을 본다." + room };
    }
  };
})();
