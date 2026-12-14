// 인생 모드 1장 「스물다섯, 바닥」 — 사건 문법 (끝없는 콘텐츠 엔진 1)
// 틀(frame) 하나 + 빈칸(누가·어디서·얼마·날씨·내 처지·기분) → 매번 다른 사건 카드.
// Grammar.make(state, placeId|null) → 사건 객체(SPEC 형식) 또는 null.
// 이 파일이 세우는 플래그는 모두 c1g_ 로 시작한다. 이야기 줄기 플래그(c1_)는 읽기만 한다.
// state 에 쓰는 칸: gramUsed{틀id:일}, gramMemo{후속 사건용 기록}, gramRel{이름:관계 점수}
(function () {
  "use strict";

  // ───────── 도우미 ─────────
  var pick = function (a) { return a[Math.floor(rand() * a.length)]; };
  var P = function (p) { return rand() < p; };
  var has = function (s, f) { return (s.storyFlags || []).indexOf(f) >= 0; };
  var setF = function (s, f) { s.storyFlags = s.storyFlags || []; if (s.storyFlags.indexOf(f) < 0) s.storyFlags.push(f); };
  var delF = function (s, f) { if (!s.storyFlags) return; var i = s.storyFlags.indexOf(f); if (i >= 0) s.storyFlags.splice(i, 1); };
  var won = function (n) { return typeof fmtKRW === "function" ? fmtKRW(n) : "₩" + n; };
  var cash = function (s, n) { s.cash = Math.max(0, (s.cash || 0) + n); };
  var stam = function (s, n) { s.stamina = Math.max(0, Math.min(s.maxStamina || 100, (s.stamina || 0) + n)); };
  var men = function (s, n) { s.mental = Math.max(0, Math.min(100, (s.mental || 0) + n)); };
  var hyg = function (s, n) { s.hygiene = Math.max(0, Math.min(100, (s.hygiene || 0) + n)); };
  var judg = function (s, n) { s.judgment = Math.max(0, (s.judgment || 0) + n); };
  var cred = function (s, n) { s.credit = Math.max(0, Math.min(1000, (s.credit || 0) + n)); };
  var know = function (s, k, n) { s.knowledge = s.knowledge || {}; s.knowledge[k] = (s.knowledge[k] || 0) + n; };
  var integ = function (s, n) { s.integ = (s.integ || 0) + n; };
  var rep = function (n) { if (typeof addRep === "function") addRep(n); };
  var debt = function (s, n) { s.debt = Math.max(0, (s.debt || 0) + n); };
  var memo = function (s) { return (s.gramMemo = s.gramMemo || {}); };
  // 관계: 이름별 점수를 기억해 두고, 다음 카드 문장에 반영한다. 박씨는 게임의 신뢰 수치도 움직인다.
  var rel = function (s, c, n) {
    s.gramRel = s.gramRel || {};
    s.gramRel[c.who] = (s.gramRel[c.who] || 0) + n;
    if (c.who === "박씨") { s.trust = s.trust || {}; s.trust.npc_goshiwon_mgr = Math.max(0, Math.min(100, (s.trust.npc_goshiwon_mgr || 0) + n * 2)); }
    return "";
  };
  // 받침에 맞는 조사
  var J = function (w, a, b) {
    var ch = w.charCodeAt(w.length - 1);
    if (ch < 0xac00 || ch > 0xd7a3) return w + b;
    return w + ((ch - 0xac00) % 28 ? a : b);
  };
  var rnd = function (n) {
    n = Math.max(500, n);
    if (n < 10000) return Math.round(n / 500) * 500;
    if (n < 100000) return Math.round(n / 1000) * 1000;
    return Math.round(n / 10000) * 10000;
  };
  var sg = function (n) { return (n > 0 ? "+" : "") + n; };
  // 선택지: 라벨 끝에 대가를 자동으로 붙이고, 돈이 드는 건 reqCash 를 건다.
  var NAMES = [["stam", "체력"], ["men", "정신"], ["hyg", "위생"], ["rep", "평판"], ["judg", "판단"], ["cred", "신용"], ["econ", "경제"], ["it", "IT"], ["media", "미디어"], ["integ", "정직"]];
  function o(label, eff, fx) {
    eff = eff || {};
    var t = [];
    if (eff.cash) t.push(eff.cash < 0 ? won(-eff.cash) : "+" + won(eff.cash));
    if (eff.ap) t.push("AP " + eff.ap);
    NAMES.forEach(function (k) { if (eff[k[0]]) t.push(k[1] + " " + sg(eff[k[0]])); });
    var ch = { labelKo: label + (t.length ? " (" + t.join(", ") + ")" : "") };
    for (var k in eff) ch[k] = eff[k];
    if (eff.cash < 0) ch.reqCash = Math.max(ch.reqCash || 0, -eff.cash);
    ch.fx = fx;
    return ch;
  }

  // ───────── 빈칸 재료 ─────────
  var monthOf = function (d) { return d <= 30 ? 11 : d <= 61 ? 12 : d <= 92 ? 1 : 2; };
  var SEASON = { 11: "늦가을", 12: "초겨울", 1: "한겨울", 2: "겨울 끝자락" };
  var WX_TABLE = {
    11: [["clear", 0.4], ["rain", 0.3], ["wind", 0.3]],
    12: [["clear", 0.3], ["snow", 0.3], ["cold", 0.3], ["rain", 0.1]],
    1: [["cold", 0.4], ["snow", 0.35], ["clear", 0.25]],
    2: [["clear", 0.35], ["snow", 0.2], ["rain", 0.3], ["cold", 0.15]]
  };
  var WX_KO = {
    clear: ["하늘은 맑은데 볕이 약하다.", "오랜만에 해가 났다.", "바람은 차도 하늘이 높다."],
    rain: ["찬비가 추적추적 온다.", "진눈깨비가 섞여 내린다.", "길바닥이 다 젖었다."],
    wind: ["바람이 옷 속으로 파고든다.", "낙엽이 바람에 쓸려 다닌다.", "골목에 바람이 세게 분다."],
    snow: ["눈이 발목까지 쌓였다.", "아침부터 눈발이 굵다.", "밤새 내린 눈이 얼어붙었다."],
    cold: ["영하 10도 아래로 떨어졌다.", "숨 쉴 때마다 코끝이 아리다.", "수도관 얼지 말라는 방송이 나온다."]
  };
  function weather(day) {
    var t = WX_TABLE[monthOf(day)], r = rand(), acc = 0;
    for (var i = 0; i < t.length; i++) { acc += t[i][1]; if (r < acc) return t[i][0]; }
    return t[0][0];
  }
  var ROOM = { street_box: "박스 자리", goshiwon: "고시원 방", oneroom: "원룸", officetel: "오피스텔", penthouse: "집" };
  var PLACE_AT = {
    home: function (c) { return c.street ? "잠자리 근처" : c.gosi ? "고시원 복도" : "집 현관 앞"; },
    bank: function () { return pick(["은행 앞", "은행 대기석", "ATM 앞"]); },
    office: function (c) { return c.office ? pick(["사무실", "탕비실", "회사 엘리베이터 앞"]) : pick(["사무실 건물 로비", "빌딩 앞"]); },
    market: function () { return pick(["시장 골목", "시장 입구", "떡집 앞"]); },
    scrapyard: function () { return pick(["고물상 마당", "고물상 앞", "저울 옆"]); },
    community: function () { return pick(["주민센터", "주민센터 민원 창구 앞", "주민센터 게시판 앞"]); },
    hospital: function () { return pick(["병원 대기실", "약국 앞", "병원 로비"]); },
    library: function () { return pick(["도서관", "도서관 열람실 앞", "도서관 휴게실"]); },
    cafe: function () { return pick(["카페", "카페 창가", "카페 구석 자리"]); },
    jobcenter: function () { return pick(["일자리센터", "일자리센터 게시판 앞", "상담 대기석"]); },
    park: function () { return pick(["공원", "공원 벤치", "산책로"]); }
  };
  var PLACE_NAME = { home: "잠자리", bank: "은행", office: "회사", market: "시장", scrapyard: "고물상", community: "주민센터", hospital: "병원", library: "도서관", cafe: "카페", jobcenter: "일자리센터", park: "공원" };
  var WAY_KO = {
    to: function (n) { return pick([n + " 가는 길이다.", n + "에 가려고 버스를 탔다.", n + " 쪽으로 가는 정류장."]); },
    back: function (n) { return pick([n + "에서 늦게 나왔다.", n + "에서 나오니 밤이 깊었다.", n + " 일을 마치고 나오는 길."]); }
  };
  var LOW = ["요즘은 이런 일 하나에도 기운이 빠진다.", "오늘따라 다 귀찮다.", "머릿속이 뿌옇다.", "한숨부터 나온다."];
  var HIGH = ["요즘은 이 정도는 웃어넘길 여유가 있다.", "기분이 나쁘지 않은 날이다.", "몸이 가볍다."];

  // 누가: 역할별 후보. 이름 있는 인물은 플래그가 있을 때만 나온다.
  function castOf(s, role, placeId, c) {
    var named = [], gen = [];
    var f = function (x) { return has(s, x); };
    switch (role) {
      case "friend":
        if (f("c1_met_dongsu")) named.push("동수");
        if (f("c1_jh_rival_on") || f("c1_jihoon_back")) named.push("지훈");
        gen = ["고등학교 동창", "알바하다 알게 된 친구", "군대 동기", "같은 반이던 친구", "예전 룸메이트"];
        break;
      case "neighbor":
        if (s.housingId === "goshiwon" || f("c1_park_met")) named.push("박씨");
        if (window.Nb && typeof window.Nb.pickName === "function") {
          try { var nb = window.Nb.pickName(s, placeId); if (nb && typeof nb === "string") named.push(nb); } catch (e) { /* 없으면 넘어간다 */ }
        }
        gen = c.street ? ["옆자리 아저씨", "지하도에서 자는 형님", "박스 줍는 할머니"]
          : c.gosi ? ["옆방 사람", "복도 끝 방 학생", "맞은편 방 아저씨"]
          : ["옆집 사람", "아래층 아저씨", "앞집 할머니", "위층 사는 부부"];
        break;
      case "elder":
        if (f("c1_kim_met")) named.push("김 사장");
        gen = ["시장 아주머니", "낯선 할아버지", "동네 할머니", "폐지 줍는 할아버지", "떡집 아주머니"];
        break;
      case "young":
        gen = ["편의점 알바생", "동네 고등학생", "배달하는 청년", "옆 테이블 대학생"];
        break;
      case "boss":
        if (f("c1_job_office")) named.push("오 팀장");
        if (f("c1_kim_met")) named.push("김 사장");
        gen = ["인력사무소 반장", "가게 사장님", "전에 일하던 가게 사장님"];
        break;
      case "gigboss":
        if (f("c1_kim_met")) named.push("김 사장");
        gen = ["인력사무소 반장", "가게 사장님", "전에 일하던 가게 사장님", "철물점 사장님", "용역 업체 실장"];
        break;
      case "counsel":
        gen = ["일자리센터 상담사", "주민센터 직원", "직업훈련 담당자"];
        break;
      case "family":
        named = ["엄마", "형"]; gen = ["사촌 동생", "이모", "작은아버지"];
        break;
      case "mom": named = ["엄마"]; break;
      case "bro": named = ["형"]; break;
      case "sy": named = ["서윤"]; break;
      case "stranger":
        gen = ["모르는 사람", "지나가던 아주머니", "정장 입은 남자", "조끼 입은 직원"];
        break;
    }
    return { named: named, gen: gen };
  }
  function pickWho(s, roles, placeId, c) {
    var named = [], gen = [];
    roles.forEach(function (r) { var x = castOf(s, r, placeId, c); named = named.concat(x.named); gen = gen.concat(x.gen); });
    if (named.length && (!gen.length || P(0.55))) return pick(named);
    return gen.length ? pick(gen) : "누군가";
  }

  function makeCtx(s, placeId, fr, wx) {
    var day = s.day || 1, m = monthOf(day), money = Math.max(0, s.cash || 0);
    var c = { s: s, day: day, month: m, season: SEASON[m], wx: wx, wxKo: pick(WX_KO[wx]) };
    c.housing = s.housingId || "street_box";
    c.street = c.housing === "street_box";
    c.gosi = c.housing === "goshiwon";
    c.roomy = !c.street && !c.gosi;
    c.room = ROOM[c.housing] || "방";
    c.office = has(s, "c1_job_office") || has(s, "c1_contract_signed") || has(s, "c1_path_office");
    c.stall = has(s, "c1_stall_owner") || has(s, "c1_path_stall");
    c.jobKo = c.office ? "회사" : c.stall ? "장사" : "일";
    c.dating = has(s, "c1_sy_dating") && !has(s, "c1_sy_break");
    c.low = (s.mental || 0) < 35; c.high = (s.mental || 0) > 70;
    c.broke = money < 20000; c.rich = money > 1000000;
    c.place = placeId || pick(fr.places);
    c.at = PLACE_AT[c.place] ? PLACE_AT[c.place](c) : "동네";
    c.atE = c.at + "에서";
    // 얼마: 지갑 사정에 따라 커진다. 빈털터리면 몇천 원, 넉넉하면 수십만 원.
    c.u = Math.max(2000, Math.min(150000, money * 0.03));
    c.amt = rnd(c.u * (fr.amt || 1) * (0.8 + rand() * 0.45));
    c.half = rnd(c.amt / 2);
    c.A = won(c.amt); c.H = won(c.half);
    c.pay = rnd((c.office ? 70000 : 55000) * (0.75 + rand() * 0.6));
    c.PAY = won(c.pay);
    c.who = pickWho(s, fr.roles || ["stranger"], placeId, c);
    if (fr.prep) fr.prep(c, s);
    c.half = rnd(c.amt / 2);
    c.ga = J(c.who, "이", "가"); c.eun = J(c.who, "은", "는"); c.eul = J(c.who, "을", "를"); c.wa = J(c.who, "과", "와");
    c.A = won(c.amt); c.H = won(c.half);
    return c;
  }

  // ───────── 틀 60개 ─────────
  var FR = [];
  var F = function (f) { FR.push(f); };
  var memoDay = function (s, k) { var x = memo(s)[k]; return x ? x.day : -999; };

  // 1 돈 부탁
  F({ id: "lend_cash", card: "money", roles: ["friend", "family"], places: ["home", "cafe", "park", "bank", "office", "library"], amt: 3,
    when: function (s, c) { return !has(s, "c1g_lent") && (s.cash || 0) >= 3000; },
    title: ["돈 좀 빌려줄래", "급한 부탁", "\"딱 일주일만\""],
    d: [
      function (c) { return c.who + "한테서 메시지가 왔다. \"미안한데 " + c.A + "만 빌려줄 수 있어? 다음 주에 바로 갚을게.\""; },
      function (c) { return c.atE + " " + c.ga + " 머뭇거리다 말을 꺼낸다. \"월세가 좀 모자라서… " + c.A + "만.\""; },
      function (c) { return "밤늦게 " + c.who + " 전화. 목소리가 낮다. \"" + c.A + " 있으면 좀 융통해 줄 수 있나.\" 내 통장 잔고가 먼저 떠오른다."; },
      function (c) { return c.ga + " 휴대폰 화면을 보여 준다. 연체 안내 문자다. \"" + c.A + "만 있으면 막는데.\""; }
    ],
    ch: function (c) { return [
      o("빌려준다", { cash: -c.amt }, function (s) { memo(s).lent = { who: c.who, amt: c.amt, day: s.day }; setF(s, "c1g_lent"); rel(s, c, 2);
        if (P(0.6)) { men(s, 3); return "\"진짜 고마워.\" 언제 받을 수 있을지는 모르겠다. 정신 +3"; } men(s, -2); return "보내고 나니 내 다음 주가 빠듯해졌다. 정신 -2"; }),
      o("반만 빌려준다", { cash: -c.half, men: -2 }, function (s) { memo(s).lent = { who: c.who, amt: c.half, day: s.day }; setF(s, "c1g_lent");
        if (P(0.5)) { rel(s, c, 1); return "\"이것도 고맙지.\" 서로 조금씩 민망했다."; } rel(s, c, -1); return "\"아, 응.\" 대답이 짧았다."; }),
      o("나도 어렵다고 한다", { men: -4 }, function (s) { if (P(0.5)) { rel(s, c, -2); return "\"알았어.\" 그 뒤로 연락이 뜸해졌다."; } judg(s, 1); return "\"그래, 너도 힘들지.\" 오히려 서로 사정 얘기를 했다. 판단 +1"; })
    ]; } });

  // 2 빌려준 돈 받기 (후속)
  F({ id: "lend_back", card: "money", roles: ["friend"], places: ["home", "cafe", "park", "bank"], w: 3, follow: true,
    when: function (s) { return has(s, "c1g_lent") && s.day - memoDay(s, "lent") >= 5; },
    prep: function (c, s) { var m = memo(s).lent || { who: c.who, amt: 5000 }; c.who = m.who; c.amt = m.amt; c.half = rnd(m.amt / 2); },
    title: ["빌려준 돈", "그 돈 얘기", "말 꺼내기 어려운 날"],
    d: [
      function (c) { return c.who + "한테 " + c.A + " 빌려준 지 " + (c.s.day - memoDay(c.s, "lent")) + "일째. 메신저 프로필 사진이 새로 바뀌었다. 놀러 간 사진이다."; },
      function (c) { return c.atE + " " + c.wa + " 마주쳤다. 둘 다 그 " + c.A + " 얘기는 안 꺼낸다."; },
      function (c) { return "통장에 찍힌 숫자를 보다가 " + c.who + " 생각이 났다. " + c.A + ". 지금 나한텐 작지 않다."; }
    ],
    ch: function (c) { return [
      o("문자로 슬쩍 묻는다", { men: -2 }, function (s) { var r = rand();
        if (r < 0.45) { cash(s, c.amt); delF(s, "c1g_lent"); return "\"아 맞다, 미안!\" 바로 " + c.A + " 들어왔다."; }
        if (r < 0.75) { cash(s, c.half); delF(s, "c1g_lent"); rel(s, c, -1); return "\"일단 이것만.\" " + c.H + "만 들어왔다. 나머지는 말이 없다."; }
        memo(s).lent.day = s.day; men(s, -3); return "\"다음 주엔 꼭.\" 지난번에도 들은 말이다. 정신 -3"; }),
      o("만나서 직접 말한다", { ap: 2, men: -4 }, function (s) { delF(s, "c1g_lent");
        if (P(0.6)) { cash(s, c.amt); rel(s, c, 1); return "밥값까지 계산하며 " + c.A + "을 돌려줬다. 말하길 잘했다."; }
        rel(s, c, -3); return "\"그거 갖고 사람을 이렇게…\" 돈도 사람도 잃은 기분이다."; }),
      o("그냥 잊기로 한다", { men: -3, judg: 1 }, function (s) { delF(s, "c1g_lent");
        if (P(0.25)) { cash(s, c.amt); rel(s, c, 2); return "며칠 뒤, 말도 안 했는데 " + c.A + "이 들어왔다. '늦어서 미안.'"; }
        return "돈은 수업료라 치기로 했다. 그래도 가끔 생각난다."; })
    ]; } });

  // 3 시간 부탁
  F({ id: "favor_time", card: "people", roles: ["friend", "neighbor", "family"], places: ["home", "cafe", "office", "park", "library", "hospital"],
    title: ["반나절만", "대신 좀 해 줘", "시간 있어?"],
    d: [
      function (c) { return c.ga + " 부탁한다. \"내일 오전에 택배 기사님 오는데 나 대신 좀 받아 줄래? 두 시간만.\""; },
      function (c) { return "\"주민센터 서류 떼는 줄 좀 대신 서 줘.\" " + c.who + " 부탁이다. 내 하루도 빠듯한데."; },
      function (c) { return c.who + " 메시지. \"이번 주말에 수리 기사 오는데 집에 사람이 있어야 한대. 너 시간 돼?\""; },
      function (c) { return c.atE + " " + c.ga + " 붙잡는다. \"한 시간만 자리 좀 봐 줄래? 금방 올게.\""; }
    ],
    ch: function (c) { return [
      o("해 준다", { ap: 2, stam: -4 }, function (s) { rel(s, c, 2);
        if (P(0.5)) { var n = rnd(Math.min(c.amt, 20000)); cash(s, n); return "고맙다며 " + won(n) + "을 쥐여 줬다. 안 받으려다 받았다."; }
        if (P(0.5)) { men(s, -3); return "한 시간이라더니 세 시간이 됐다. 정신 -3"; } return "\"너밖에 없다.\" 그 말이 싫지는 않았다."; }),
      o("시간을 줄여서 해 준다", { ap: 1, men: -2 }, function (s) {
        if (P(0.5)) { rel(s, c, 1); return "딱 정한 만큼만 했다. 서로 편했다."; } rel(s, c, -1); return "중간에 빠지자 " + c.ga + " 서운한 눈치였다."; }),
      o("안 된다고 한다", { men: -3 }, function (s) {
        if (P(0.4)) { rel(s, c, -2); rep(-1); return "\"알았어.\" 그 한마디가 오래 남았다. 평판 -1"; } return "\"그래, 다른 사람 찾아볼게.\" 의외로 담담했다."; })
    ]; } });

  // 4 보증
  F({ id: "guarantee", card: "legal", roles: ["bro", "friend", "family"], places: ["bank", "home", "cafe"], amt: 20,
    when: function (s) { return !has(s, "c1g_guarantor") && s.day >= 10; },
    prep: function (c) { c.amt = rnd(Math.max(c.amt, 1000000)); },
    title: ["도장 한 번만", "보증 서 줄래", "이름만 빌려 줘"],
    d: [
      function (c) { return c.ga + " 서류 한 장을 내민다. \"" + c.A + " 대출인데 보증인이 있어야 된대. 이름만 써 주면 돼.\""; },
      function (c) { return "\"너한테 피해 갈 일 절대 없어.\" " + c.ga + " " + c.A + "짜리 보증 이야기를 꺼낸다. 표정이 진지하다."; },
      function (c) { return c.at + ". " + c.ga + " 커피를 사 놓고 기다리고 있었다. 탁자 위에 '연대보증' 네 글자가 보인다. " + c.A + "."; }
    ],
    ch: function (c) { return [
      o("보증을 선다", { men: 3, cred: -15 }, function (s) { setF(s, "c1g_guarantor"); memo(s).guar = { who: c.who, amt: c.amt, day: s.day }; rel(s, c, 4);
        if (P(0.5)) return "\"평생 안 잊을게.\" 도장 찍는 손이 조금 떨렸다."; men(s, -6); return "도장을 찍고 나서야 무서워졌다. 정신 -6"; }),
      o("서류부터 꼼꼼히 본다", { ap: 2, judg: 1 }, function (s) {
        if (P(0.45)) { setF(s, "c1g_guarantor"); memo(s).guar = { who: c.who, amt: rnd(c.amt / 2), day: s.day }; return "한도를 반으로 줄이는 조건으로 서 줬다. " + c.ga + " 조금 서운한 얼굴이었다."; }
        rel(s, c, -2); return "이자율 칸에서 손이 멈췄다. \"미안, 이건 못 하겠다.\""; }),
      o("거절한다", { men: -6 }, function (s) {
        if (P(0.4)) { rel(s, c, -4); return "한동안 연락이 끊겼다. 지금은 이게 맞다고 믿기로 했다."; } rel(s, c, -1); return "\"그래, 내가 무리했다.\" 다른 방법을 찾아보겠단다."; })
    ]; } });

  // 5 보증 후속
  F({ id: "guarantee_call", card: "crisis_lawsuit", roles: ["bro"], places: ["bank", "home"], w: 3, follow: true,
    when: function (s) { return has(s, "c1g_guarantor") && s.day - memoDay(s, "guar") >= 8; },
    prep: function (c, s) { var m = memo(s).guar || { who: "형", amt: 1000000 }; c.who = m.who; c.amt = m.amt; c.good = P(0.45); c.part = rnd(Math.min(m.amt * 0.1, Math.max(5000, (s.cash || 0) * 0.3))); c.PART = won(c.part); },
    title: function (c) { return c.good ? "보증, 그 뒤" : "보증인 앞으로 온 우편"; },
    d: [
      function (c) { return c.good ? c.who + " 연락이 왔다. \"그 대출, 다 정리했다.\" 목소리가 가볍다." : "금융회사 이름이 찍힌 봉투. '주채무자 연체에 따른 보증인 안내'. " + c.who + " 이름이 적혀 있다."; },
      function (c) { return c.good ? "보증 선 지 한참. " + c.ga + " 갑자기 밥을 사겠단다. 뭔가 잘 풀린 모양이다." : "모르는 번호. \"" + c.who + "님 건으로 보증인 되시죠?\" 심장이 내려앉는다."; },
      function (c) { return c.good ? "\"너 덕분에 버텼다.\" " + c.who + " 메시지가 길다." : c.who + " 전화가 꺼져 있다. 그사이 연체 안내 문자가 두 통 왔다."; }
    ],
    ch: function (c) { return c.good ? [
      o("만나서 밥 먹는다", { ap: 2, stam: -2 }, function (s) { delF(s, "c1g_guarantor"); rel(s, c, 2);
        if (P(0.6)) { men(s, 8); return "오랜만에 웃으며 먹었다. 보증 서류도 같이 찢었다. 정신 +8"; } men(s, -2); return "\"근데 하나만 더…\" 말끝이 흐려졌다. 정신 -2"; }),
      o("해지 확인서부터 받는다", { ap: 1, men: -2 }, function (s) { delF(s, "c1g_guarantor"); judg(s, 1);
        if (P(0.5)) return "확인서를 받고서야 잠이 왔다. 판단 +1"; rel(s, c, -1); return "\"나를 못 믿냐?\" 그래도 받을 건 받았다. 판단 +1"; })
    ] : [
      o("일부를 대신 넣는다", { cash: -c.part }, function (s) {
        if (P(0.5)) { delF(s, "c1g_guarantor"); return c.ga + " 나머지를 막았다며 연락이 왔다. 끝났다."; } memo(s).guar.day = s.day; men(s, -5); return "급한 불만 껐다. 다음 달이 또 있다. 정신 -5"; }),
      o("" + J(c.who, "을", "를") + " 찾아가 따진다", { ap: 3, men: -6 }, function (s) {
        if (P(0.5)) { delF(s, "c1g_guarantor"); rel(s, c, -2); return "\"내가 해결할게.\" 일주일 뒤 정말 정리됐다. 사이는 좀 멀어졌다."; } rel(s, c, -4); memo(s).guar.day = s.day; return "말다툼만 했다. 해결된 건 없다."; }),
      o("법률 상담 창구에 간다", { ap: 3, judg: 2 }, function (s) {
        if (P(0.55)) { cred(s, 5); memo(s).guar.day = s.day + 10; return "분할 상환 조정 방법을 들었다. 숨 쉴 틈이 생겼다. 신용 +5"; } cred(s, -20); return "\"보증인은 책임을 피하기 어렵습니다.\" 신용 -20"; })
    ]; } });

  // 6 짐 옮기기
  F({ id: "carry_boxes", card: "people", roles: ["neighbor", "elder"], places: ["home", "market", "scrapyard", "community"], out: true,
    title: ["짐 좀 들어 줄래요", "무거운 부탁", "계단 앞"],
    d: [
      function (c) { return c.atE + " " + c.ga + " 쌀 포대 앞에서 허리를 짚고 서 있다. \"이거 좀 같이 들어 줄 수 있어요?\""; },
      function (c) { return c.ga + " 냉장고를 옮겨야 한다며 사람을 찾는다. \"계단이 좀 좁아.\""; },
      function (c) { return "\"총각, 이것 좀.\" " + c.ga + " 손수레에 상자가 산더미다. 오르막이 길다."; },
      function (c) { return c.at + " 앞에 책상이 하나 버려져 있다. " + c.ga + " \"이거 3층까지만\" 하고 웃는다."; }
    ],
    ch: function (c) { return [
      o("든다", { ap: 2, stam: -8 }, function (s) { rel(s, c, 2);
        if (P(0.3)) { stam(s, -6); return "계단 중간에 허리가 찌릿했다. 체력 -6"; }
        if (P(0.5)) { var n = rnd(Math.min(c.amt, 15000)); cash(s, n); return "한사코 " + won(n) + "을 쥐여 줬다."; } men(s, 4); return "\"고마워요.\" 땀이 식으니 기분이 좋았다. 정신 +4"; }),
      o("사람을 더 불러 같이 한다", { ap: 3, stam: -4 }, function (s) {
        if (P(0.55)) { rep(1); rel(s, c, 1); return "셋이 드니 금방이었다. 동네 사람 얼굴을 하나 더 익혔다. 평판 +1"; } men(s, -3); return "부르러 간 사이 혼자 끙끙대고 있었다. 미안했다. 정신 -3"; }),
      o("허리가 안 좋다고 한다", { men: -3 }, function (s) {
        if (P(0.4)) { rel(s, c, -1); rep(-1); return "\"젊은 사람이…\" 혼잣말이 들렸다. 평판 -1"; } return "\"그래, 무리하지 마.\" 오히려 걱정을 들었다."; })
    ]; } });

  // 7 지갑 주움
  F({ id: "found_wallet", card: "luck", roles: ["stranger"], places: ["park", "market", "hospital", "bank", "library"], out: true,
    prep: function (c) { c.inside = rnd(Math.min(c.u * 4 + 10000, 150000)); },
    title: ["떨어진 지갑", "주인 없는 지갑", "벤치 위 지갑"],
    d: [
      function (c) { return c.atE + " 갈색 지갑을 주웠다. 신분증, 카드, 현금 " + won(c.inside) + ". 주변엔 아무도 없다."; },
      function (c) { return "발에 뭔가 걸렸다. 지갑이다. 안에 아이 사진이 꽂혀 있다. " + c.at + " 쪽엔 사람이 드문드문하다."; },
      function (c) { return "의자 밑에 지갑이 떨어져 있다. 꽤 두툼하다. 지금 내 주머니 사정이 떠오른다."; }
    ],
    ch: function (c) { return [
      o("파출소에 갖다준다", { ap: 2 }, function (s) { integ(s, 1);
        if (P(0.4)) { var n = rnd(c.inside * 0.1 + 5000); cash(s, n); return "며칠 뒤 주인이 사례금 " + won(n) + "을 보내왔다. 정직 +1"; } return "서류에 이름을 적고 나왔다. 연락은 없었다. 정직 +1"; }),
      o("신분증 주소로 직접 찾아간다", { ap: 3, stam: -4 }, function (s) {
        if (P(0.5)) { men(s, 8); rep(1); return "주인 할머니가 울 듯이 고마워했다. 정신 +8, 평판 +1"; } men(s, -5); return "\"돈은 다 있는 거죠?\" 의심부터 받았다. 정신 -5"; }),
      o("못 본 척 그 자리에 둔다", { men: -3 }, function (s) {
        if (P(0.5)) return "돌아보니 누가 주워 갔다. 주인이었으면 좋겠다."; men(s, -2); return "밤에 그 사진이 자꾸 떠올랐다. 정신 -2"; })
    ]; } });

  // 8 내 물건 분실
  F({ id: "lost_item", card: "luck", roles: ["stranger"], places: ["library", "cafe", "office", "park", "jobcenter", "hospital", "scrapyard"],
    prep: function (c) { c.item = pick(["교통카드", "장갑 한 짝", "우산", "충전기", "목도리"]); c.amt = rnd(Math.max(3000, Math.min(c.amt, 30000))); },
    amt: 1,
    title: ["어디 뒀더라", "없어졌다", "주머니가 비었다"],
    d: [
      function (c) { return "주머니를 뒤져도 " + J(c.item, "이", "가") + " 없다. 아까 " + c.at + "까지는 있었는데."; },
      function (c) { return J(c.item, "을", "를") + " 잃어버렸다. 새로 사면 " + c.A + ". 별거 아닌데 오늘은 크다."; },
      function (c) { return "가방을 다 쏟았다. " + J(c.item, "이", "가") + " 안 보인다. 왔던 길이 머릿속에 그려진다."; }
    ],
    ch: function (c) { return [
      o("왔던 길을 되짚어 간다", { ap: 2, stam: -4 }, function (s) {
        if (P(0.45)) { men(s, 4); return "의자 밑에 그대로 있었다. 정신 +4"; } men(s, -3); return "한 바퀴 돌았는데 없었다. 다리만 아팠다. 정신 -3"; }),
      o("분실물 보관함에 물어본다", { ap: 1, men: -1 }, function (s) {
        if (P(0.35)) return "\"이거요?\" 직원이 꺼내 줬다. 세상이 아직 괜찮다."; return "연락처만 적어 두고 왔다. 소식은 없다."; }),
      o("새로 산다", { cash: -c.amt }, function (s) {
        if (P(0.3)) { men(s, -3); return "사고 나니 옛것이 가방 안주머니에서 나왔다. 정신 -3"; } return "새것이라 손에 붙는 맛은 있다."; })
    ]; } });

  // 9 휴대폰 액정
  F({ id: "phone_crack", card: "tech", roles: ["young"], places: ["home", "market", "cafe", "park"], amt: 4,
    when: function (s) { return !has(s, "c1g_cheap_fix"); },
    prep: function (c) { c.amt = rnd(Math.max(60000, Math.min(c.amt, 250000))); c.cheap = rnd(c.amt * 0.35); c.CHEAP = won(c.cheap); },
    title: ["액정에 금", "휴대폰을 떨어뜨렸다", "거미줄"],
    d: [
      function (c) { return c.atE + " 휴대폰을 떨어뜨렸다. 액정에 거미줄이 갔다. 정식 수리 " + c.A + "."; },
      function (c) { return "아침에 보니 화면 한쪽이 까맣다. 문자 확인도 겨우 한다. 수리 견적 " + c.A + ", 골목 수리점은 " + c.CHEAP + "."; },
      function (c) { return "휴대폰이 손에서 미끄러졌다. 일 연락이 다 여기로 오는데 터치가 반쯤 안 먹는다."; }
    ],
    ch: function (c) { return [
      o("정식 수리점에 맡긴다", { cash: -c.amt, ap: 1 }, function (s) {
        if (P(0.75)) { men(s, 3); return "새것처럼 돌아왔다. 돈은 아프지만 마음은 편하다. 정신 +3"; } men(s, -4); return "부품이 없다고 사흘을 기다리래. 정신 -4"; }),
      o("골목 수리점에 맡긴다", { cash: -c.cheap, ap: 1 }, function (s) { setF(s, "c1g_cheap_fix"); memo(s).fix = { day: s.day };
        if (P(0.5)) return "삼십 분 만에 고쳤다. 화면 색이 조금 누렇긴 하다."; men(s, -2); return "고치긴 했는데 화면 끝이 들떠 있다. 정신 -2"; }),
      o("테이프 붙이고 버틴다", { men: -3 }, function (s) {
        if (P(0.4)) { stam(s, -3); men(s, -3); return "일 연락 하나를 놓쳤다. 체력 -3, 정신 -3"; } judg(s, 1); return "불편해도 쓸 만하다. 돈 아낀 셈 치자. 판단 +1"; })
    ]; } });

  // 10 싸게 고친 게 또 (후속)
  F({ id: "phone_again", card: "tech", roles: ["young"], places: ["home", "market", "cafe"], w: 3, follow: true,
    when: function (s) { return has(s, "c1g_cheap_fix") && s.day - memoDay(s, "fix") >= 4; },
    prep: function (c) { c.amt = rnd(Math.max(15000, Math.min(c.u * 2, 60000))); },
    title: ["또 고장", "싼 게…", "다시 그 수리점"],
    d: [
      function (c) { return "골목 수리점에서 고친 휴대폰 화면이 또 깜빡인다. 아저씨는 \"그건 다른 부품\"이라며 " + c.A + "을 더 달란다."; },
      function (c) { return "배터리가 반나절도 못 간다. 그때 수리하면서 뭘 건드린 게 분명하다."; },
      function (c) { return "통화 중에 휴대폰이 꺼졌다. 싸게 고친 값이 이렇게 돌아온다."; }
    ],
    ch: function (c) { return [
      o("수리점에 따진다", { ap: 2, men: -4 }, function (s) { delF(s, "c1g_cheap_fix");
        if (P(0.5)) { judg(s, 1); return "보증 기간이라며 공짜로 다시 해 줬다. 영수증을 챙겨 둔 덕이다. 판단 +1"; } men(s, -3); return "\"그때 그 부품이 아니라니까.\" 말이 안 통했다. 정신 -3"; }),
      o("돈 더 내고 제대로 고친다", { cash: -c.amt }, function (s) { delF(s, "c1g_cheap_fix");
        if (P(0.7)) return "이번엔 멀쩡하다. 처음부터 이럴 걸."; men(s, -4); return "고쳤는데 데이터 일부가 날아갔다. 정신 -4"; }),
      o("꺼지면 켜면서 쓴다", { men: -3, stam: -2 }, function (s) {
        if (P(0.5)) { delF(s, "c1g_cheap_fix"); return "어쩐 일인지 며칠 뒤 멀쩡해졌다. 이유는 모른다."; } memo(s).fix.day = s.day; return "하루에 세 번씩 껐다 켠다. 익숙해지는 게 무섭다."; })
    ]; } });

  // 11 보일러
  F({ id: "boiler_dead", card: "crisis_cold", roles: ["neighbor"], places: ["home"], amt: 2,
    when: function (s, c) { return c.roomy && c.month !== 11 || c.roomy && c.wx === "cold"; },
    prep: function (c) { c.amt = rnd(Math.max(40000, Math.min(c.amt, 150000))); },
    title: ["보일러가 멈췄다", "찬물", "에러 코드"],
    d: [
      function (c) { return "아침에 씻으려는데 찬물만 나온다. 보일러 화면에 에러 숫자가 깜빡인다. " + c.wxKo; },
      function (c) { return c.room + " 바닥이 차갑다. 보일러가 '딸깍' 소리만 내고 안 돈다. 출장비만 " + c.A + "이라던데."; },
      function (c) { return "밤새 추워서 깼다. 보일러가 꺼져 있다. 집주인 번호를 눌렀다 지웠다."; }
    ],
    ch: function (c) { return [
      o("집주인에게 연락한다", { men: -3 }, function (s) {
        if (P(0.5)) { return "\"내일 사람 보낼게요.\" 하루만 버티면 된다."; } stam(s, -8); return "사흘째 '알아보는 중'이란다. 체력 -8"; }),
      o("기사님을 직접 부른다", { cash: -c.amt, ap: 1 }, function (s) {
        if (P(0.5)) { stam(s, 6); return "부품 하나 갈고 끝. 바닥이 다시 따뜻하다. 체력 +6"; } men(s, -3); return "고쳤는데 집주인이 그 돈은 못 돌려준단다. 정신 -3"; }),
      o("전기장판으로 버틴다", { stam: -6 }, function (s) {
        if (P(0.4)) { hyg(s, -6); return "씻는 걸 미뤘다. 위생 -6"; } if (P(0.5)) { cash(s, -3000); return "전기요금이 생각보다 나왔다. -₩3,000"; } return "이불 속은 그럭저럭 견딜 만했다."; })
    ]; } });

  // 12 자전거
  F({ id: "bike_chain", card: "tech", roles: ["friend", "elder"], places: ["park", "scrapyard", "market"], out: true, amt: 1,
    prep: function (c) { c.amt = rnd(Math.max(5000, Math.min(c.amt, 40000))); },
    title: ["체인이 빠졌다", "빌린 자전거", "삐걱"],
    d: [
      function (c) { return c.who + "한테 빌린 자전거 체인이 " + c.at + "에서 빠졌다. 손에 기름이 묻는다."; },
      function (c) { return "얻어 탄 중고 자전거 뒷바퀴가 주저앉았다. 수리점 가면 " + c.A + " 정도. " + c.wxKo; },
      function (c) { return "페달이 헛돈다. 일하러 가는 길인데 자전거가 멈췄다."; }
    ],
    ch: function (c) { return [
      o("직접 고쳐 본다", { ap: 1, hyg: -4 }, function (s) {
        if (P(0.5)) { know(s, "it", 1); return "영상 보고 따라 했더니 됐다. 손재주가 늘었다. IT +1"; } stam(s, -4); return "체인이 또 빠졌다. 결국 끌고 갔다. 체력 -4"; }),
      o("수리점에 맡긴다", { cash: -c.amt }, function (s) {
        if (P(0.65)) return "기름칠까지 해 줘서 소리가 조용해졌다."; men(s, -3); return "\"브레이크도 갈아야 해요.\" 견적이 늘었다. 정신 -3"; }),
      o("끌고 걸어간다", { stam: -6, ap: 1 }, function (s) {
        if (P(0.4)) { rep(-1); return "늦었다. \"또 늦네.\" 소리를 들었다. 평판 -1"; } return "걷다 보니 생각이 좀 정리됐다."; })
    ]; } });

  // 13 공짜 촬영
  F({ id: "free_photo", card: "scam", roles: ["stranger"], places: ["market", "park", "cafe", "hospital"], out: true, amt: 3,
    prep: function (c) { c.amt = rnd(Math.max(30000, c.amt)); c.what = pick(["프로필 사진 무료 촬영", "피부 측정 무료 체험", "무료 체형 분석", "무료 손금 이벤트"]); },
    title: ["\"무료예요\"", "공짜 이벤트", "잠깐만요"],
    d: [
      function (c) { return c.atE + " " + c.ga + " 전단을 내민다. '" + c.what + "'. \"오늘만 무료예요. 10분이면 돼요.\""; },
      function (c) { return "\"" + c.what + " 해 드려요!\" 웃는 얼굴이 너무 친절하다. 뒤쪽 탁자엔 계약서 같은 종이가 쌓여 있다."; },
      function (c) { return "'" + c.what + "' 현수막 아래 줄이 짧다. 공짜라는데 손해 볼 건 없지 않나."; }
    ],
    ch: function (c) { return [
      o("따라 들어간다", { ap: 1 }, function (s) {
        if (P(0.45)) { men(s, 3); return "진짜 무료였다. 결과지 한 장 받고 나왔다. 정신 +3"; }
        if ((s.cash || 0) >= c.amt && P(0.6)) { cash(s, -c.amt); return "끝나니 " + c.A + "짜리 패키지를 권했다. 거절을 못 했다. -" + c.A; }
        men(s, -5); return "한 시간 동안 붙잡혀 상품 설명을 들었다. 정신 -5"; }),
      o("전화번호만 남긴다", { men: -1 }, function (s) { setF(s, "c1g_spam"); memo(s).spam = { day: s.day };
        if (P(0.3)) { var n = rnd(5000); cash(s, n); return "추첨에 됐다며 상품권 " + won(n) + "을 줬다."; } return "\"연락드릴게요.\" 왠지 찜찜하다."; }),
      o("손사래 치고 지나간다", { men: -1 }, function (s) {
        if (P(0.3)) { men(s, -2); return "뒤에서 \"공짜인데!\" 소리가 따라왔다. 정신 -2"; } judg(s, 1); return "공짜에는 이유가 있다. 판단 +1"; })
    ]; } });

  // 14 길거리 설문
  F({ id: "street_survey", card: "scam", roles: ["stranger", "young"], places: ["market", "park", "jobcenter", "bank"], out: true,
    title: ["설문 하나만", "사은품 드려요", "1분이면 돼요"],
    d: [
      function (c) { return "\"설문 하나만 해 주시면 휴지 드려요.\" " + c.ga + " 태블릿을 내민다. 이름, 전화번호, 사는 곳 칸이 있다."; },
      function (c) { return c.atE + " 조끼 입은 사람이 붙잡는다. \"통신비 줄여 드리는 설문이에요. 생년월일만요.\""; },
      function (c) { return "'설문 참여 시 핫팩 증정'. " + c.wxKo + " 핫팩이 탐난다. 근데 주민번호 앞자리까지 묻는다."; }
    ],
    ch: function (c) { return [
      o("다 적고 사은품 받는다", { ap: 1 }, function (s) { setF(s, "c1g_spam"); memo(s).spam = { day: s.day }; stam(s, 2);
        if (P(0.5)) return "핫팩이 따뜻했다. 번호를 준 건 금방 잊었다."; men(s, -2); return "적고 나서야 약관 글씨가 눈에 들어왔다. 정신 -2"; }),
      o("이름만 적고 번호는 뺀다", { ap: 1, men: -1 }, function (s) {
        if (P(0.5)) { judg(s, 1); return "\"그럼 사은품은 못 드려요.\" 괜찮다. 판단 +1"; } return "작은 휴지 하나는 받았다. 생각보다 너그러웠다."; }),
      o("그냥 지나친다", { stam: -1 }, function (s) {
        if (P(0.35)) { stam(s, -3); return "손이 시려 결국 핫팩을 샀다. 체력 -3"; } return "내 정보는 내가 지킨다."; })
    ]; } });

  // 15 스팸 폭탄 (후속)
  F({ id: "spam_flood", card: "phone_scam", roles: ["stranger"], places: ["home", "cafe", "library"], w: 3, follow: true,
    when: function (s) { return has(s, "c1g_spam") && s.day - memoDay(s, "spam") >= 3; },
    title: ["모르는 번호들", "광고 문자 폭탄", "왜 내 번호를"],
    d: [
      function (c) { return "하루에 광고 전화가 여섯 통. '고객님 정보 확인차' 문자까지 온다. 그때 적은 번호다."; },
      function (c) { return "자꾸 '대출 가능 금액 안내' 문자가 온다. 설문에 번호 적은 다음부터다."; },
      function (c) { return "일자리 연락인 줄 알고 받았는데 또 광고다. 진짜 연락을 놓칠까 무섭다."; }
    ],
    ch: function (c) { return [
      o("하나하나 수신 거부한다", { ap: 2 }, function (s) {
        if (P(0.6)) { delF(s, "c1g_spam"); judg(s, 1); return "이틀 지나니 조용해졌다. 판단 +1"; } men(s, -3); return "막으면 다른 번호로 온다. 정신 -3"; }),
      o("개인정보 신고 사이트에 신고한다", { ap: 2, men: -2 }, function (s) { delF(s, "c1g_spam");
        if (P(0.5)) { judg(s, 2); return "처리 결과 문자가 왔다. 생각보다 빨랐다. 판단 +2"; } return "접수는 됐는데 전화는 계속 온다. 그래도 기록은 남겼다."; }),
      o("모르는 번호는 안 받는다", { men: -2 }, function (s) {
        if (P(0.4)) { rep(-1); delF(s, "c1g_spam"); return "알고 보니 면접 연락이었다. 다시 걸었을 땐 늦었다. 평판 -1"; } memo(s).spam.day = s.day; return "조용해졌지만 불안하다."; })
    ]; } });

  // 16 중고 사기 (사기)
  F({ id: "used_buy", card: "scam", roles: ["stranger"], places: ["home", "cafe", "bank", "library"], amt: 3,
    prep: function (c) { c.item = pick(["겨울 패딩", "중고 노트북", "전기히터", "작업화", "가습기"]); c.amt = rnd(Math.max(8000, Math.min(c.amt, 200000))); },
    title: ["너무 싼 매물", "선입금만 해 주세요", "중고거래"],
    d: [
      function (c) { return "중고거래 앱에 " + J(c.item, "이", "가") + " " + c.A + ". 시세의 반값이다. \"택배 거래만 돼요. 먼저 입금해 주세요.\""; },
      function (c) { return c.item + " 판매자가 답장을 빨리 준다. \"다른 분도 연락 와서요. 계좌로 먼저 주시면 찜해 드릴게요.\""; },
      function (c) { return "찾던 " + J(c.item, "을", "를") + " " + c.A + "에 판다는 글. 사진이 좀 흐릿하다. 판매자 거래 후기는 0개."; }
    ],
    ch: function (c) { return [
      o("입금한다", { cash: -c.amt }, function (s) {
        if (P(0.45)) { stam(s, 4); men(s, 4); return "진짜 왔다. 상태도 괜찮다. 정신 +4"; } judg(s, 2); men(s, -6); return "입금하자 판매자가 사라졌다. 판단 +2, 정신 -6"; }),
      o("직거래 아니면 안 한다고 한다", { ap: 2, stam: -3 }, function (s) {
        if (P(0.35)) { cash(s, -rnd(c.amt * 1.1)); men(s, 3); return "만나서 확인하고 샀다. 조금 깎아 주진 않았다."; } judg(s, 1); return "\"그럼 안 팔아요.\" 바로 차단당했다. 그걸로 답이 됐다. 판단 +1"; }),
      o("포기한다", { men: -2 }, function (s) {
        if (P(0.3)) { stam(s, -3); return "그 물건이 없어서 며칠 고생했다. 체력 -3"; } return "다음에 제대로 된 걸 찾기로 했다."; })
    ]; } });

  // 17 중고 판매
  F({ id: "used_sell", card: "money", roles: ["stranger", "young"], places: ["home", "market", "scrapyard", "cafe"], amt: 2,
    prep: function (c) { c.item = pick(["안 입는 코트", "옛날 게임기", "전공책 묶음", "선물 받은 시계", "쓰던 가방"]); c.amt = rnd(Math.max(6000, Math.min(c.amt, 250000))); },
    title: ["팔까 말까", "흥정", "네고 되나요"],
    d: [
      function (c) { return J(c.item, "을", "를") + " " + c.A + "에 올렸다. \"반값에 안 될까요?\" 첫 연락이다."; },
      function (c) { return c.atE + " " + c.item + " 구매자를 만났다. 물건을 한참 뒤집어 보더니 \"흠집이 있네요\" 한다."; },
      function (c) { return "방 구석 " + J(c.item, "이", "가") + " 눈에 밟힌다. 팔면 " + c.A + " 정도. 추억도 조금 묻어 있다."; }
    ],
    ch: function (c) { return [
      o("깎아 주고 판다", { men: -2, ap: 1 }, function (s) { var n = rnd(c.amt * 0.6); cash(s, n);
        if (P(0.5)) return "+" + won(n) + ". 빨리 팔아 속은 시원하다."; men(s, -2); return "+" + won(n) + ". 돌아서는데 아깝다. 정신 -2"; }),
      o("제값 받을 때까지 버틴다", { ap: 1 }, function (s) {
        if (P(0.4)) { cash(s, c.amt); return "다른 사람이 제값에 사 갔다. +" + c.A; } men(s, -3); return "연락이 끊겼다. 물건은 그대로다. 정신 -3"; }),
      o("그냥 갖고 있는다", { men: -1 }, function (s) {
        if (P(0.4)) { men(s, 4); return "다시 보니 버리기 아까운 물건이었다. 정신 +4"; } return "방이 좁다. 그래도 내 것이다."; })
    ]; } });

  // 18 이삿짐 일당
  F({ id: "gig_moving", card: "work", roles: ["gigboss"], places: ["jobcenter", "scrapyard", "market"],
    prep: function (c) { c.pay = rnd(c.pay * 1.4); c.PAY = won(c.pay); },
    title: ["하루 일당", "이삿짐 인부 구함", "내일 새벽 6시"],
    d: [
      function (c) { return c.ga + " 묻는다. \"내일 이삿짐 하루 할래? " + c.PAY + ". 5층 엘리베이터 없어.\""; },
      function (c) { return c.at + " 게시판에 쪽지. '이삿짐 보조 1명, 일당 " + c.PAY + ", 당일 지급'. 전화번호 끝자리가 지워져 있다."; },
      function (c) { return "\"한 명 펑크 났다.\" " + c.who + " 전화다. \"지금 올 수 있으면 " + c.PAY + ".\""; }
    ],
    ch: function (c) { return [
      o("한다", { ap: 4, stam: -18 }, function (s) {
        if (P(0.2)) { cash(s, rnd(c.pay * 0.5)); stam(s, -10); return "장롱 들다 손목을 삐었다. 반나절 몫만 받았다. 체력 -10"; }
        cash(s, c.pay); if (P(0.4)) { rel(s, c, 1); return "+" + c.PAY + ". \"다음에도 부를게.\" 번호가 저장됐다."; } return "+" + c.PAY + ". 온몸이 쑤신다."; }),
      o("반나절만 한다고 한다", { ap: 2, stam: -8 }, function (s) {
        if (P(0.55)) { var n = rnd(c.pay * 0.45); cash(s, n); return "+" + won(n) + ". 딱 할 만큼만 했다."; } rel(s, c, -1); return "\"그럼 됐어.\" 다른 사람을 불렀다."; }),
      o("이번엔 넘긴다", { men: -2 }, function (s) {
        if (P(0.35)) { men(s, -3); return "그날 저녁 지갑을 보니 후회가 됐다. 정신 -3"; } stam(s, 4); return "몸을 아꼈다. 체력 +4"; })
    ]; } });

  // 19 전단지
  F({ id: "gig_flyer", card: "work", roles: ["gigboss"], places: ["market", "jobcenter", "park"], out: true,
    prep: function (c) { c.pay = rnd(c.pay * 0.55); c.PAY = won(c.pay); },
    title: ["전단지 돌리기", "아파트 몇 동만", "손 시린 알바"],
    d: [
      function (c) { return "\"전단지 3천 장, " + c.PAY + ".\" " + c.ga + " 종이 뭉치를 툭 친다. " + c.wxKo; },
      function (c) { return c.atE + " 새로 연 가게 사장님이 전단 돌릴 사람을 찾는다. " + c.PAY + ", 오늘 안에."; },
      function (c) { return "'전단 배포 급구. " + c.PAY + "'. 아파트 단지는 경비실 눈치가 보인다."; }
    ],
    ch: function (c) { return [
      o("꼼꼼히 다 돌린다", { ap: 3, stam: -10 }, function (s) { cash(s, c.pay);
        if (P(0.3)) { rep(1); return "+" + c.PAY + ". \"성실하네.\" 사장님이 또 부르겠단다. 평판 +1"; } if (P(0.3)) { men(s, -4); return "+" + c.PAY + ". 경비원한테 한 소리 들었다. 정신 -4"; } return "+" + c.PAY + ". 손끝이 하얗게 텄다."; }),
      o("빨리 대충 돌린다", { ap: 2, stam: -5, integ: -1 }, function (s) { cash(s, c.pay);
        if (P(0.35)) { cash(s, -rnd(c.pay * 0.5)); rep(-2); return "뭉텅이로 버린 게 걸렸다. 절반을 깎였다. 평판 -2"; } return "+" + c.PAY + ". 마음 한구석이 찜찜하다."; }),
      o("안 한다", { men: -2 }, function (s) {
        if (P(0.3)) { men(s, -2); return "다른 사람이 받아 갔다. 정신 -2"; } stam(s, 3); return "손 시린 일은 피했다. 체력 +3"; })
    ]; } });

  // 20 행사 스태프
  F({ id: "gig_event", card: "work", roles: ["gigboss", "friend"], places: ["jobcenter", "cafe", "park"],
    prep: function (c) { c.pay = rnd(c.pay * 1.2); c.PAY = won(c.pay); c.ev = pick(["연말 공연장", "마라톤 대회", "박람회", "동네 축제", "크리스마스 마켓"]); },
    title: ["주말 스태프", "행사 알바", "하루 종일 서 있기"],
    d: [
      function (c) { return c.who + " 연락. \"이번 주말 " + c.ev + " 스태프 자리 하나 남았어. " + c.PAY + ", 정산은 한 달 뒤.\""; },
      function (c) { return c.at + " 공고. '" + c.ev + " 안내 요원. 일당 " + c.PAY + ". 복장 자율(검은 바지).' 검은 바지가 없다."; },
      function (c) { return c.ev + " 진행 요원을 구한다. 열두 시간 서 있기, " + c.PAY + ". " + c.wxKo; }
    ],
    ch: function (c) { return [
      o("간다", { ap: 4, stam: -12 }, function (s) {
        if (P(0.65)) { cash(s, c.pay); if (P(0.4)) { rep(1); return "+" + c.PAY + ". 팀장이 다음 행사도 연락하겠단다. 평판 +1"; } return "+" + c.PAY + ". 다리가 내 것이 아니다."; }
        setF(s, "c1g_pay_late"); men(s, -4); return "정산이 늦어진단다. 언제가 될지는 모른다. 정신 -4"; }),
      o("계약서부터 달라고 한다", { ap: 1, judg: 1 }, function (s) {
        if (P(0.5)) { cash(s, c.pay); stam(s, -12); return "서류 받고 일했다. 제때 +" + c.PAY + "."; } rel(s, c, -1); return "\"그런 거 없어요.\" 그 자리는 날아갔다."; }),
      o("주말엔 쉰다", { men: -1 }, function (s) {
        if (P(0.5)) { stam(s, 8); men(s, 3); return "오랜만에 늦잠. 체력 +8, 정신 +3"; } men(s, -3); return "쉬는데도 돈 생각뿐이었다. 정신 -3"; })
    ]; } });

  // 21 현금 일
  F({ id: "gig_cash", card: "work", roles: ["gigboss"], places: ["jobcenter", "scrapyard", "market", "office"],
    prep: function (c) { c.pay = rnd(c.pay * 1.6); c.PAY = won(c.pay); },
    title: ["현금으로 줄게", "서류 없는 일", "좋은 조건?"],
    d: [
      function (c) { return c.ga + " 말한다. \"사흘 일하고 " + c.PAY + ". 현금으로 줄게. 계약서는 뭐, 귀찮잖아.\""; },
      function (c) { return "\"보험 그런 거 없이 그냥 현금.\" " + c.who + " 제안이 솔깃하다. " + c.PAY + "."; },
      function (c) { return c.atE + " 들은 일. 창고 정리, " + c.PAY + ". 다들 \"그 사장 돈은 주더라\" 하는데 누구도 확실하진 않다."; }
    ],
    ch: function (c) { return [
      o("한다", { ap: 4, stam: -14 }, function (s) {
        if (P(0.6)) { cash(s, c.pay); return "+" + c.PAY + ". 봉투가 두툼했다."; } var n = rnd(c.pay * 0.4); cash(s, n); setF(s, "c1g_pay_late"); men(s, -6); return "\"나머진 다음 주에.\" " + won(n) + "만 받았다. 정신 -6"; }),
      o("근로계약서를 쓰자고 한다", { men: -3, judg: 1 }, function (s) {
        if (P(0.45)) { cash(s, c.pay); stam(s, -14); cred(s, 3); return "투덜대면서도 써 줬다. 제대로 받았다. 신용 +3"; } rel(s, c, -2); return "\"까다롭네.\" 다른 사람을 구했다."; }),
      o("거절한다", { men: -2 }, function (s) {
        if (P(0.4)) { men(s, -2); return "같이 들은 사람은 돈을 받았단다. 정신 -2"; } judg(s, 1); return "나중에 들으니 반은 못 받았단다. 판단 +1"; })
    ]; } });

  // 22 벽간 소음
  F({ id: "noise_wall", card: "housing", roles: ["neighbor"], places: ["home"],
    when: function (s, c) { return !c.street; },
    title: ["벽 너머", "잠 못 드는 밤", "새벽 두 시"],
    d: [
      function (c) { return "새벽 두 시, " + c.who + " 쪽에서 통화 소리가 벽을 넘어온다. 웃음소리가 크다."; },
      function (c) { return c.room + " 벽이 얇다. " + c.who + " 쪽에서 쿵쿵 뭘 옮기는 소리가 한 시간째."; },
      function (c) { return "알람 소리가 20분째 울린다. " + c.who + " 방이다. 주인은 없는 모양이다."; }
    ],
    ch: function (c) { return [
      o("쪽지를 붙인다", { ap: 1 }, function (s) {
        if (P(0.5)) { stam(s, 4); return "'죄송합니다' 답쪽지가 붙었다. 조용해졌다. 체력 +4"; } rel(s, c, -2); men(s, -3); return "다음 날 문 앞에 '서로 조심합시다' 쪽지. 기분이 묘하다. 정신 -3"; }),
      o("문을 두드린다", { men: -4 }, function (s) {
        if (P(0.55)) { rel(s, c, 1); return "\"아, 몰랐어요!\" 생각보다 착한 사람이었다."; } rel(s, c, -3); men(s, -3); return "\"당신은 조용한 줄 알아요?\" 말이 길어졌다. 정신 -3"; }),
      o("이어폰 끼고 참는다", { stam: -6 }, function (s) {
        if (P(0.5)) return "어느새 잠들었다. 귀가 조금 아프다."; men(s, -4); return "결국 날을 샜다. 정신 -4"; })
    ]; } });

  // 23 복도 냄새·쓰레기
  F({ id: "smell_hall", card: "housing", roles: ["neighbor"], places: ["home"],
    when: function (s, c) { return !c.street; },
    title: ["복도 냄새", "쓰레기 봉투", "누구 거야"],
    d: [
      function (c) { return "복도에 음식물 쓰레기 봉투가 사흘째다. " + c.who + " 방 앞이다. 냄새가 내 방까지 들어온다."; },
      function (c) { return "공용 냉장고에서 뭔가 상했다. 다들 " + c.who + " 거라고 수군댄다."; },
      function (c) { return "분리수거장에 누가 이불을 통째로 버렸다. 관리 쪽지가 붙었다. '보신 분 연락 바람'. 어제 " + c.who + " 들고 나가는 걸 봤다."; }
    ],
    ch: function (c) { return [
      o("내가 치운다", { ap: 1, hyg: -5 }, function (s) {
        if (P(0.5)) { rep(1); return "지나가던 사람이 \"고생하네요\" 했다. 평판 +1"; } men(s, -3); return "치우고 나니 내가 버린 줄 알더라. 정신 -3"; }),
      o("" + c.who + "에게 직접 말한다", { men: -4 }, function (s) {
        if (P(0.5)) { rel(s, c, 1); return "\"아이고, 깜빡했네.\" 바로 치웠다."; } rel(s, c, -2); return "\"내 거 아닌데?\" 눈빛이 싸늘했다."; }),
      o("관리하는 쪽에 알린다", { ap: 1, men: -1 }, function (s) {
        if (P(0.5)) return "다음 날 깨끗해졌다. 누가 말했는지는 모르는 걸로."; rel(s, c, -2); return "누가 일렀는지 다 아는 눈치다."; })
    ]; } });

  // 24 잘못 온 택배
  F({ id: "parcel_wrong", card: "people", roles: ["neighbor"], places: ["home"], amt: 2,
    when: function (s, c) { return !c.street; },
    title: ["내 택배 어디 갔지", "잘못 온 상자", "배송 완료?"],
    d: [
      function (c) { return "'배송 완료' 문자가 왔는데 문 앞에 아무것도 없다. " + c.who + " 문 앞에 비슷한 상자가 보인다."; },
      function (c) { return "내 이름이 아닌 택배가 문 앞에 놓였다. 받는 사람은 " + c.who + ". 뭔가 깨지는 소리가 난다."; },
      function (c) { return "주문한 " + c.A + "짜리 겨울 신발이 사라졌다. 송장엔 '문 앞'. 복도엔 " + c.who + " 신발만 줄줄이."; }
    ],
    ch: function (c) { return [
      o("" + c.who + "에게 물어본다", { men: -3 }, function (s) {
        if (P(0.55)) { rel(s, c, 1); return "\"아, 내 건 줄 알았어요.\" 웃으며 돌려줬다."; } rel(s, c, -2); return "\"난 몰라요.\" 문이 닫혔다. 찜찜하다."; }),
      o("택배사에 전화한다", { ap: 2 }, function (s) {
        if (P(0.45)) { judg(s, 1); return "기사님이 다른 층에 뒀단다. 찾았다. 판단 +1"; } if ((s.cash || 0) >= c.half) { cash(s, -c.half); return "보상은 절반만 된단다. -" + c.H; } men(s, -4); return "\"확인해 보겠습니다\"만 세 번. 정신 -4"; }),
      o("그냥 기다려 본다", { men: -2 }, function (s) {
        if (P(0.4)) return "다음 날 문 앞에 조용히 돌아와 있었다."; cash(s, -Math.min(s.cash || 0, c.half)); return "결국 다시 샀다."; })
    ]; } });

  // 25 내가 받은 항의
  F({ id: "noise_me", card: "housing", roles: ["neighbor"], places: ["home"],
    when: function (s, c) { return !c.street; },
    title: ["시끄럽다는 쪽지", "내가 뭘", "항의"],
    d: [
      function (c) { return "문에 쪽지가 붙었다. '밤에 문 좀 살살 닫아 주세요.' 글씨가 단정하다. " + c.who + " 같다."; },
      function (c) { return c.ga + " 문을 두드린다. \"새벽에 샤워하시죠? 물소리가 다 들려요.\" 일 끝나고 오면 그 시간이다."; },
      function (c) { return "\"휴대폰 진동이 벽에 울려요.\" " + c.who + " 말에 할 말이 없다. 일 연락은 밤에 온다."; }
    ],
    ch: function (c) { return [
      o("찾아가 사과한다", { ap: 1, men: -2 }, function (s) {
        if (P(0.6)) { rel(s, c, 2); return "\"사정 알면 됐죠.\" 귤 하나를 받았다."; } rel(s, c, -1); return "사과는 받았는데 표정은 그대로였다."; }),
      o("생활 습관을 바꾼다", { stam: -5 }, function (s) {
        if (P(0.5)) { rel(s, c, 1); return "조심하니 쪽지가 안 붙는다. 대신 피곤하다."; } men(s, -3); return "신경 쓰다 보니 집에서도 쉬는 것 같지 않다. 정신 -3"; }),
      o("나도 소음 얘기를 꺼낸다", { men: -4 }, function (s) {
        if (P(0.4)) { rel(s, c, 1); return "서로 털어놓으니 오히려 편해졌다."; } rel(s, c, -3); return "복도에서 마주치면 서로 고개를 돌린다."; })
    ]; } });

  // 26 서류 떼기
  F({ id: "doc_papers", card: "legal", roles: ["stranger"], places: ["community", "bank", "jobcenter"],
    prep: function (c) { c.doc = pick(["주민등록등본", "가족관계증명서", "소득금액증명", "건강보험 자격득실 확인서", "졸업증명서"]); },
    title: ["서류 한 장", "또 서류", "발급 창구"],
    d: [
      function (c) { return "제출하라는 서류가 " + J(c.doc, "이다", "다") + ". " + c.atE + " 번호표를 뽑으니 대기 31번."; },
      function (c) { return J(c.doc, "을", "를") + " 떼야 한다. 무인발급기는 지문이 안 읽힌다. 손이 너무 텄다."; },
      function (c) { return "\"" + J(c.doc, "은", "는") + " 여기서 안 되고요.\" 창구 직원 말에 다리가 풀린다. 마감까지 하루."; }
    ],
    ch: function (c) { return [
      o("기다려서 뗀다", { ap: 2, stam: -3 }, function (s) {
        if (P(0.6)) { judg(s, 1); return "서류 한 장 손에 쥐니 하루가 다 갔다. 판단 +1"; } men(s, -4); return "내 차례 바로 앞에서 점심시간. 정신 -4"; }),
      o("휴대폰으로 온라인 발급을 해 본다", { ap: 1, men: -2 }, function (s) {
        if (P(0.5)) { know(s, "it", 1); return "공인 인증에서 세 번 막혔지만 결국 됐다. IT +1"; } men(s, -3); return "프린터가 없다. 결국 창구로 간다. 정신 -3"; }),
      o("내일로 미룬다", { men: -2 }, function (s) {
        if (P(0.4)) { rep(-1); return "마감을 놓칠 뻔했다. 담당자가 한숨을 쉬었다. 평판 -1"; } return "내일은 덜 붐볐다. 운이 좋았다."; })
    ]; } });

  // 27 과태료
  F({ id: "fine_notice", card: "legal", roles: ["stranger"], places: ["community", "bank", "home"], amt: 2,
    prep: function (c) { c.amt = rnd(Math.max(10000, Math.min(c.amt, 80000))); c.why = pick(["전입신고 지연", "예전 주소 주차 위반", "쓰레기 무단투기", "주민세 미납"]); },
    title: ["과태료 고지서", "예전 주소로 온 우편", "납부 기한"],
    d: [
      function (c) { return "엄마가 사진을 보내왔다. 옛집으로 온 고지서. '" + c.why + " 과태료 " + c.A + "'."; },
      function (c) { return c.atE + " 조회해 보니 '" + c.why + "' 건이 있다. " + c.A + ". 기억이 없다."; },
      function (c) { return "'" + c.why + "' 과태료 " + c.A + ". 기한 지나면 가산금. 억울한 데가 있다."; }
    ],
    ch: function (c) { return [
      o("바로 낸다", { cash: -c.amt }, function (s) {
        if (P(0.3)) { cred(s, 3); return "깨끗이 정리했다. 기한 안에 내서 감경도 받았다. 신용 +3"; } return "돈은 아프지만 머리는 개운하다."; }),
      o("이의 신청한다", { ap: 3, men: -3 }, function (s) {
        if (P(0.45)) { judg(s, 2); return "사정이 받아들여졌다. 안 내도 된단다. 판단 +2"; } cash(s, -Math.min(s.cash || 0, c.amt)); return "기각. 결국 냈다. 시간만 썼다."; }),
      o("일단 미룬다", { men: -3 }, function (s) {
        if (P(0.5)) { debt(s, rnd(c.amt * 1.1)); return "가산금이 붙어 빚으로 넘어갔다."; } return "잊고 있다가 겨우 기한 안에 냈다. 심장이 쫄깃했다."; })
    ]; } });

  // 28 지원금 신청
  F({ id: "support_apply", card: "community", roles: ["stranger"], places: ["community", "jobcenter"],
    when: function (s) { return !has(s, "c1g_support"); },
    prep: function (c) { c.prog = pick(["청년 월세 지원", "긴급 생계 지원", "청년 구직 활동 지원금", "겨울 난방비 지원"]); },
    title: ["지원금 공고", "서류 열두 장", "받을 수 있을까"],
    d: [
      function (c) { return c.at + " 게시판에 '" + c.prog + "' 공고. 제출 서류 목록이 A4 한 장을 꽉 채운다."; },
      function (c) { return "\"" + c.prog + " 신청해 보셨어요?\" 창구 직원이 묻는다. 처음 듣는다."; },
      function (c) { return c.prog + ". 조건을 세 번 읽었다. 될 것 같기도, 안 될 것 같기도 하다."; }
    ],
    ch: function (c) { return [
      o("서류를 다 모아 신청한다", { ap: 3, stam: -4, men: -2 }, function (s) { setF(s, "c1g_support"); memo(s).sup = { day: s.day, prog: c.prog };
        if (P(0.5)) return "접수증을 받았다. 결과는 2주 뒤."; men(s, -2); return "서류 하나가 빠져 두 번 걸음 했다. 그래도 접수는 했다. 정신 -2"; }),
      o("상담부터 받는다", { ap: 2 }, function (s) {
        if (P(0.5)) { know(s, "economy", 1); setF(s, "c1g_support"); memo(s).sup = { day: s.day, prog: c.prog }; return "상담사가 서류를 같이 챙겨 줬다. 바로 접수했다. 경제 +1"; } men(s, -2); return "\"이건 대상이 아니시네요.\" 다른 걸 알아보래. 정신 -2"; }),
      o("어차피 안 될 거다", { men: -3 }, function (s) {
        if (P(0.4)) { men(s, -3); return "나중에 들으니 나 같은 사람도 받았단다. 정신 -3"; } return "그 시간에 일을 했다. 그것도 맞는 선택이다."; })
    ]; } });

  // 29 지원금 결과 (후속)
  F({ id: "support_result", card: "community", roles: ["stranger"], places: ["community", "home", "bank"], w: 3, follow: true,
    when: function (s) { return has(s, "c1g_support") && s.day - memoDay(s, "sup") >= 7; },
    prep: function (c, s) { c.prog = (memo(s).sup || {}).prog || "지원금"; c.ok = P(0.55); c.grant = rnd(Math.max(100000, Math.min(500000, c.u * 6))); c.G = won(c.grant); },
    title: function (c) { return c.ok ? "선정 문자" : "보완 요청"; },
    d: [
      function (c) { return c.ok ? "'" + c.prog + " 선정 안내'. 문자를 세 번 읽었다. " + c.G + "." : "'" + c.prog + " 서류 보완 요청'. 사흘 안에 다시 내야 한다."; },
      function (c) { return c.ok ? "주민센터 전화. \"" + c.prog + " 되셨어요. 계좌 확인만 할게요.\"" : "\"" + c.prog + ", 소득 확인이 안 돼서요.\" 다시 처음부터다."; },
      function (c) { return c.ok ? c.prog + " 결과가 나왔다. 된 모양이다. 조건이 하나 붙었다. 매달 활동 보고." : c.prog + " 결과 조회. '심사 보류'. 이유는 안 적혀 있다."; }
    ],
    ch: function (c) { return c.ok ? [
      o("받고 활동 보고도 한다", { ap: 2 }, function (s) { delF(s, "c1g_support"); cash(s, c.grant);
        if (P(0.5)) { cred(s, 4); return "+" + c.G + ". 숨통이 트였다. 신용 +4"; } men(s, -3); return "+" + c.G + ". 보고서 양식이 생각보다 복잡하다. 정신 -3"; }),
      o("보고가 부담돼 일부만 받는다", { men: -2 }, function (s) { delF(s, "c1g_support"); var n = rnd(c.grant * 0.4); cash(s, n);
        if (P(0.5)) return "+" + won(n) + ". 가볍게 끝냈다."; men(s, -2); return "+" + won(n) + ". 다 받을걸 그랬나. 정신 -2"; })
    ] : [
      o("다시 낸다", { ap: 3, stam: -4 }, function (s) {
        if (P(0.5)) { delF(s, "c1g_support"); cash(s, rnd(c.grant * 0.7)); return "이번엔 됐다. 금액은 조금 줄었다. +" + won(rnd(c.grant * 0.7)); } memo(s).sup.day = s.day; men(s, -3); return "또 보완 요청. 정신 -3"; }),
      o("포기한다", { men: -5 }, function (s) { delF(s, "c1g_support");
        if (P(0.3)) { judg(s, 1); return "서류 만드는 법은 배웠다. 판단 +1"; } return "괜히 기대했다."; })
    ]; } });

  // 30 감기
  F({ id: "cold_clinic", card: "health", roles: ["stranger"], places: ["hospital", "home", "office"], amt: 1,
    prep: function (c) { c.amt = rnd(Math.max(5000, Math.min(c.amt * 2, 30000))); c.pill = rnd(Math.max(3000, c.amt * 0.4)); c.PILL = won(c.pill); },
    title: ["목이 칼칼하다", "열이 오른다", "기침"],
    d: [
      function (c) { return "아침부터 목이 따갑다. 이마가 뜨끈하다. 진료비랑 약값 합치면 " + c.A + " 남짓. " + c.wxKo; },
      function (c) { return "기침이 멈추질 않는다. 옆 사람이 자리를 옮긴다. " + c.atE + " 마스크를 고쳐 쓴다."; },
      function (c) { return "몸살 기운. " + (c.office ? "회사에 말할까 말까." : "오늘 일을 쉬면 하루 공친다.") + " 약국 약은 " + c.PILL + "."; }
    ],
    ch: function (c) { return [
      o("병원에 간다", { cash: -c.amt, ap: 2 }, function (s) {
        if (P(0.7)) { stam(s, 10); return "주사 한 대, 약 사흘 치. 다음 날 한결 가벼웠다. 체력 +10"; } stam(s, 3); return "대기만 두 시간. 약은 받았다. 체력 +3"; }),
      o("약국 약만 산다", { cash: -c.pill }, function (s) {
        if (P(0.5)) { stam(s, 5); return "약 먹고 푹 잤다. 체력 +5"; } stam(s, -6); setF(s, "c1g_cough"); return "오히려 심해졌다. 체력 -6"; }),
      o("물 많이 마시고 버틴다", { stam: -8 }, function (s) {
        if (P(0.4)) return "사흘 만에 나았다. 몸이 버텨 줬다."; men(s, -4); setF(s, "c1g_cough"); return "일주일째 기침이다. 정신 -4"; })
    ]; } });

  // 31 이 시림
  F({ id: "tooth_ache", card: "health", roles: ["stranger"], places: ["hospital", "home", "market", "office"], amt: 4,
    prep: function (c) { c.amt = rnd(Math.max(30000, Math.min(c.amt, 300000))); c.check = rnd(Math.max(8000, c.amt * 0.15)); c.CHK = won(c.check); },
    title: ["어금니가 시리다", "찬물이 무섭다", "치과"],
    d: [
      function (c) { return "찬물 마실 때마다 어금니가 찌릿하다. 치료하면 " + c.A + "은 나올 거라는 말을 들었다."; },
      function (c) { return "밥을 한쪽으로만 씹은 지 일주일. 치과 간판을 보며 " + c.at + " 앞을 지나친다."; },
      function (c) { return "자다가 이가 욱신거려 깼다. 검진만 " + c.CHK + ", 치료는 그다음 문제다."; }
    ],
    ch: function (c) { return [
      o("치료까지 받는다", { cash: -c.amt, ap: 2 }, function (s) {
        if (P(0.7)) { men(s, 5); stam(s, 4); return "씹는 게 이렇게 행복한 일이었다. 정신 +5"; } men(s, -3); return "\"다음 주에 한 번 더 오세요.\" 끝이 아니었다. 정신 -3"; }),
      o("검진만 받는다", { cash: -c.check, ap: 1 }, function (s) {
        if (P(0.5)) { men(s, 4); return "\"아직 괜찮아요. 이 닦는 법만 바꾸세요.\" 정신 +4"; } setF(s, "c1g_tooth"); men(s, -3); return "치료가 필요하단다. 견적서를 접어 넣었다. 정신 -3"; }),
      o("미지근한 물만 마신다", { men: -3 }, function (s) {
        if (P(0.45)) return "이상하게 덜 시리다. 괜찮아진 걸까."; stam(s, -5); setF(s, "c1g_tooth"); return "밤에 더 아파졌다. 체력 -5"; })
    ]; } });

  // 32 약값 비교
  F({ id: "pharmacy_price", card: "health", roles: ["elder", "stranger"], places: ["hospital", "market"],
    prep: function (c) { c.p1 = rnd(Math.max(3000, Math.min(c.u, 20000))); c.p2 = rnd(c.p1 * 0.6); c.P1 = won(c.p1); c.P2 = won(c.p2); },
    title: ["같은 약 다른 값", "약국 두 곳", "복제약"],
    d: [
      function (c) { return "병원 앞 약국은 " + c.P1 + ". 두 블록 건너 약국은 같은 성분이 " + c.P2 + "이란다. " + c.ga + " 귀띔해 줬다."; },
      function (c) { return "\"이름만 다르지 성분은 같아요.\" 약사가 싼 약을 권한다. " + c.P1 + " 대신 " + c.P2 + "."; },
      function (c) { return c.ga + " 말한다. \"그거 저쪽 가면 더 싸.\" 걸어서 15분. " + c.wxKo; }
    ],
    ch: function (c) { return [
      o("가까운 데서 산다", { cash: -c.p1 }, function (s) { stam(s, 4);
        if (P(0.5)) return "빨리 먹고 쉬는 게 남는 거다. 체력 +4"; men(s, -2); return "돌아와서 계산해 보니 아깝다. 정신 -2"; }),
      o("걸어가서 싼 데서 산다", { cash: -c.p2, ap: 1, stam: -3 }, function (s) {
        if (P(0.6)) { know(s, "economy", 1); return "차액으로 귤 한 봉지 샀다. 경제 +1"; } stam(s, -4); return "그 약국은 문을 닫았다. 결국 되돌아갔다. 체력 -4"; }),
      o("약 없이 버틴다", { stam: -5 }, function (s) {
        if (P(0.5)) return "자고 나니 괜찮아졌다."; men(s, -3); return "괜히 아낀 것 같다. 정신 -3"; })
    ]; } });

  // 33 폭설
  F({ id: "snow_heavy", card: "crisis_cold", roles: ["elder", "gigboss"], places: ["park", "market", "home", "community", "scrapyard"], out: true,
    when: function (s, c) { return c.wx === "snow"; },
    title: ["폭설", "눈이 그치지 않는다", "하얀 아침"],
    d: [
      function (c) { return "밤새 눈이 왔다. 골목이 다 막혔다. " + c.ga + " 넉가래를 들고 서 있다. \"좀 거들어 줄래?\""; },
      function (c) { return "버스가 끊겼다는 문자. " + c.jobKo + " 가는 길이 사라졌다. " + c.at + " 앞엔 눈사람만 서 있다."; },
      function (c) { return "\"눈 치우는 일당 있어.\" " + c.who + " 말이다. 손이 벌써 얼얼하다."; }
    ],
    ch: function (c) { return [
      o("눈을 치운다", { ap: 2, stam: -10 }, function (s) {
        if (P(0.5)) { var n = rnd(Math.max(10000, c.pay * 0.4)); cash(s, n); return "+" + won(n) + ". 허리는 굳었다."; } rep(1); rel(s, c, 1); return "돈은 없었다. 대신 동네 사람들이 날 알아본다. 평판 +1"; }),
      o("걸어서라도 " + c.jobKo + "하러 간다", { ap: 2, stam: -8 }, function (s) {
        if (P(0.3)) { stam(s, -8); return "빙판에 미끄러졌다. 엉덩이가 퍼렇다. 체력 -8"; } rep(1); return "다들 못 왔는데 나는 왔다. 평판 +1"; }),
      o("오늘은 안 나간다", { men: -3 }, function (s) {
        if (P(0.5)) { stam(s, 6); return "창밖 눈 구경도 나쁘지 않았다. 체력 +6"; } rep(-1); return "\"다들 나왔는데.\" 문자를 받았다. 평판 -1"; })
    ]; } });

  // 34 한파
  F({ id: "cold_snap", card: "crisis_cold", roles: ["neighbor", "elder"], places: ["home", "park", "scrapyard", "market"], out: true, amt: 1,
    when: function (s, c) { return c.wx === "cold"; },
    prep: function (c) { c.amt = rnd(Math.max(6000, Math.min(c.amt * 2, 60000))); },
    title: ["한파 경보", "영하 12도", "얼어붙은 날"],
    d: [
      function (c) { return c.street ? "체감 영하 15도. 박스 사이로 바람이 칼처럼 들어온다. " + c.ga + " 핫팩 하나를 내민다." : "수도꼭지에서 물이 안 나온다. 얼었다. " + c.who + " 쪽도 마찬가지란다."; },
      function (c) { return c.wxKo + " " + c.atE + " 발가락 감각이 없어진다. 내복 한 벌이 " + c.A + "."; },
      function (c) { return "한파 경보 문자가 세 통. " + (c.gosi ? "고시원 난방은 밤 10시부터다." : c.street ? "오늘 밤이 걱정이다." : "보일러를 돌리면 가스비가 무섭다.") ; }
    ],
    ch: function (c) { return [
      o("방한용품을 산다", { cash: -c.amt }, function (s) {
        if (P(0.7)) { stam(s, 8); return "내복 한 벌로 세상이 달라졌다. 체력 +8"; } men(s, -2); return "싼 걸 샀더니 하루 만에 보풀이 일었다. 정신 -2"; }),
      o("주민센터 쉼터에서 버틴다", { ap: 3 }, function (s) {
        if (P(0.6)) { stam(s, 6); men(s, 2); return "따뜻한 보리차를 얻어 마셨다. 체력 +6"; } men(s, -4); return "자리가 다 찼다. 문 앞에서 돌아섰다. 정신 -4"; }),
      o("몸으로 버틴다", { stam: -10 }, function (s) {
        if (P(0.4)) { setF(s, "c1g_cough"); men(s, -3); return "밤새 덜덜 떨었다. 목이 잠겼다. 정신 -3"; } return "이빨이 딱딱 부딪혔지만 넘겼다."; })
    ]; } });

  // 35 겨울비
  F({ id: "winter_rain", card: "luck", roles: ["young", "stranger"], places: ["market", "park", "library", "cafe", "jobcenter"], out: true,
    when: function (s, c) { return c.wx === "rain"; },
    prep: function (c) { c.amt = rnd(Math.max(4000, Math.min(c.u, 12000))); },
    title: ["갑자기 비", "우산이 없다", "젖은 신발"],
    d: [
      function (c) { return c.atE + " 나오니 찬비가 쏟아진다. 우산이 없다. 편의점 우산이 " + c.A + "."; },
      function (c) { return "운동화 밑창으로 물이 스민다. " + c.ga + " 처마 밑에서 같이 비를 긋는다."; },
      function (c) { return c.wxKo + " 우산 없이 30분은 걸어야 한다. " + c.ga + " \"같이 쓰실래요?\" 한다."; }
    ],
    ch: function (c) { return [
      o("우산을 산다", { cash: -c.amt }, function (s) {
        if (P(0.3)) { men(s, -3); return "사자마자 비가 그쳤다. 정신 -3"; } return "우산 하나에 이렇게 안심이 될 줄이야."; }),
      o("비 그칠 때까지 기다린다", { ap: 2 }, function (s) {
        if (P(0.5)) { men(s, 3); return "처마 밑에서 " + c.wa + " 날씨 얘기를 했다. 정신 +3"; } stam(s, -4); return "안 그쳤다. 결국 젖었다. 체력 -4"; }),
      o("그냥 뛴다", { hyg: -6, stam: -4 }, function (s) {
        if (P(0.35)) { setF(s, "c1g_cough"); return "밤에 으슬으슬 추웠다."; } return "다 젖었는데 이상하게 웃음이 났다."; })
    ]; } });

  // 36 막차
  F({ id: "last_bus", card: "luck", roles: ["friend", "stranger"], places: ["office", "cafe", "library", "park"], amt: 2,
    prep: function (c) { c.amt = rnd(Math.max(9000, Math.min(c.amt, 40000))); },
    title: ["막차가 떠났다", "자정의 정류장", "택시비"],
    d: [
      function (c) { return "정류장에 도착하니 막차 뒷불이 멀어진다. 택시 앱 예상 요금 " + c.A + ". " + c.wxKo; },
      function (c) { return c.atE + " 너무 오래 있었다. 지하철 끊겼다. 걸으면 한 시간 반."; },
      function (c) { return "\"같은 방향이면 택시 나눠 탈래요?\" " + c.ga + " 묻는다. 막차는 이미 갔다."; }
    ],
    ch: function (c) { return [
      o("택시 탄다", { cash: -c.amt }, function (s) {
        if (P(0.3)) { cash(s, -Math.min(s.cash || 0, rnd(c.amt * 0.3))); return "길이 막혀 미터기가 계속 올랐다."; } stam(s, 3); return "뒷좌석에서 잠깐 졸았다. 체력 +3"; }),
      o("나눠 타자고 한다", { cash: -c.half, men: -1 }, function (s) {
        if (P(0.6)) { men(s, 3); return "가는 길 내내 수다를 떨었다. 정신 +3"; } cash(s, -Math.min(s.cash || 0, c.half)); return "중간에 내린 사람이 돈을 안 냈다. 결국 다 냈다."; }),
      o("걸어간다", { stam: -12 }, function (s) {
        if (P(0.3)) { men(s, -4); return "발에 물집이 잡혔다. 새벽 두 시 도착. 정신 -4"; } men(s, 2); return "밤길이 의외로 조용하고 좋았다. 정신 +2"; })
    ]; } });

  // 37 교통카드 잔액
  F({ id: "card_short", card: "money", way: "to", roles: ["stranger", "young"], places: ["jobcenter", "market", "bank", "office", "hospital", "scrapyard", "library"],
    prep: function (c) { c.amt = rnd(Math.max(1500, Math.min(c.u, 10000))); c.who = "기사님"; },
    title: ["잔액이 부족합니다", "삑—", "버스 앞에서"],
    d: [
      function (c) { return "버스 단말기가 '잔액이 부족합니다'. 뒤에 줄이 길다. 기사님이 쳐다본다."; },
      function (c) { return "갈아타려다 30초 차이로 환승이 끊겼다. 다시 찍으니 잔액 부족. 기사님이 돌아본다."; },
      function (c) { return "버스에 올랐는데 카드가 '삑—' 하고 거절한다. 충전하려면 " + c.A + ". 이번 주 내내 써야 할 돈이다."; }
    ],
    ch: function (c) { return [
      o("넉넉히 충전한다", { cash: -c.amt }, function (s) {
        if (P(0.5)) { men(s, 2); return "한동안 걱정 없다. 정신 +2"; } return "충전하고 나니 점심값이 빠듯하다."; }),
      o("한 정거장 걷는다", { stam: -5, ap: 1 }, function (s) {
        if (P(0.5)) { know(s, "economy", 1); return "걷는 길에 싼 반찬가게를 발견했다. 경제 +1"; } rep(-1); return "늦었다. 평판 -1"; }),
      o("" + c.who + "에게 사정을 말한다", { men: -4 }, function (s) {
        if (P(0.45)) { men(s, 4); return "\"다음에 내요.\" 웃으며 보내 줬다. 정신 +4"; } men(s, -3); return "그냥 내려야 했다. 얼굴이 화끈거렸다. 정신 -3"; })
    ]; } });

  // 38 엄마 전화
  F({ id: "mom_call", card: "parents", roles: ["mom"], places: ["home", "park", "cafe", "hospital", "office", "library"], amt: 2,
    title: ["엄마 전화", "\"별일 없지?\"", "부재중 3통"],
    d: [
      function (c) { return "엄마 전화. \"요즘 어디서 지내니?\" " + c.room + " 얘기를 해야 하나 망설인다."; },
      function (c) { return "부재중 세 통이 엄마다. 다시 걸자 \"아니, 그냥\" 하신다. 목소리가 쉬었다."; },
      function (c) { return "\"반찬 보낼게. 주소 불러.\" 엄마 말에 " + (c.street ? "보낼 주소가 없다." : c.room + " 주소를 처음으로 불러 준다.") ; }
    ],
    ch: function (c) { return [
      o("솔직하게 말한다", { men: -4, ap: 1 }, function (s) { rel(s, c, 2);
        if (P(0.55)) { men(s, 10); return "한참 듣던 엄마가 \"그래도 잘 버텼다\" 했다. 정신 +10"; } setF(s, "c1g_mom_worry"); return "엄마가 말이 없어졌다. 걱정을 얹어 드렸다."; }),
      o("잘 지낸다고 한다", { men: -2, integ: -1 }, function (s) {
        if (P(0.5)) { men(s, 2); return "\"그래, 다행이다.\" 엄마 목소리가 밝아졌다. 정신 +2"; } men(s, -4); return "끊고 나서 한참 휴대폰을 봤다. 정신 -4"; }),
      o("용돈을 조금 부친다", { cash: -c.amt }, function (s) { rel(s, c, 1);
        if (P(0.5)) { men(s, 6); return "\"너나 써라.\" 그래도 목소리가 좋았다. 정신 +6"; } men(s, -2); return "\"이 돈 어디서 났니?\" 더 걱정하셨다. 정신 -2"; })
    ]; } });

  // 39 형 연락
  F({ id: "bro_call", card: "family", roles: ["bro"], places: ["home", "cafe", "bank", "hospital", "scrapyard"], amt: 2,
    title: ["형한테서", "오랜만의 메시지", "\"잘 지내냐\""],
    d: [
      function (c) { return "형한테 메시지. \"잘 지내냐.\" 몇 달 만이다. 뭔가 부탁할 게 있는 말투다."; },
      function (c) { return "형 전화. \"엄마 생신 선물 같이 하자. " + c.A + "씩.\" 지금 " + c.A + "이 어떤 돈인지 형은 모른다."; },
      function (c) { return "형이 " + c.at + "에 와 있다며 잠깐 보자고 한다. 얼굴이 많이 상했다고 엄마가 그랬다."; }
    ],
    ch: function (c) { return [
      o("만나러 간다", { ap: 2, stam: -2 }, function (s) {
        if (P(0.5)) { men(s, 8); rel(s, c, 2); return "형이 밥을 샀다. 말없이 국물만 떠먹었는데 좋았다. 정신 +8"; } men(s, -4); rel(s, c, -1); return "형도 사정이 안 좋다. 둘 다 말이 없었다. 정신 -4"; }),
      o("돈을 보탠다", { cash: -c.amt }, function (s) { rel(s, c, 2);
        if (P(0.6)) { men(s, 4); return "\"역시 내 동생.\" 형 목소리가 밝다. 정신 +4"; } men(s, -3); return "형은 그 돈을 다른 데 쓴 것 같다. 정신 -3"; }),
      o("바쁘다고 미룬다", { men: -3 }, function (s) {
        if (P(0.4)) { rel(s, c, -2); return "\"그래, 바쁘면 됐다.\" 형 답장이 짧다."; } return "형도 그러려니 했다. 그게 더 쓸쓸하다."; })
    ]; } });

  // 40 친척 경조사
  F({ id: "relative_event", card: "wedding", roles: ["family"], places: ["home", "bank"], amt: 3,
    prep: function (c) { c.amt = rnd(Math.max(30000, Math.min(c.amt, 200000))); c.ev = pick(["사촌 결혼식", "할머니 팔순 잔치", "사촌 동생 돌잔치", "큰집 집들이"]); },
    title: ["경조사 연락", "봉투 고민", "얼굴 비추기"],
    d: [
      function (c) { return c.who + " 연락. \"" + c.ev + " 오지? 다들 너 보고 싶어 해.\" 봉투엔 최소 " + c.A + "."; },
      function (c) { return c.ev + " 날짜가 다가온다. \"요즘 뭐 하니\" 소리를 스무 번은 듣겠지."; },
      function (c) { return c.ev + " 초대장이 메신저로 왔다. 정장은 없고, 봉투값 " + c.A + "은 크다."; }
    ],
    ch: function (c) { return [
      o("봉투 들고 간다", { cash: -c.amt, ap: 3 }, function (s) { rel(s, c, 2);
        if (P(0.5)) { men(s, 8); return "큰아버지가 등을 두드렸다. \"고생한다.\" 정신 +8"; } men(s, -5); return "\"그래서 취직은?\" 질문이 끝없었다. 정신 -5"; }),
      o("봉투만 보낸다", { cash: -c.half }, function (s) {
        if (P(0.5)) return "\"마음 고맙다\" 문자가 왔다."; rel(s, c, -1); men(s, -2); return "\"얼굴 좀 보지.\" 서운한 답장. 정신 -2"; }),
      o("일이 있다고 빠진다", { men: -4 }, function (s) {
        if (P(0.4)) { rel(s, c, -2); return "엄마가 대신 둘러댔다고 했다. 미안했다."; } return "단체 사진에서 내 자리만 비었다. 다들 그러려니 했다."; })
    ]; } });

  // 41 소개팅 권유
  F({ id: "blind_date", card: "date", roles: ["friend", "family"], places: ["cafe", "home", "park", "office", "library"], amt: 2,
    when: function (s, c) { return !c.dating && !has(s, "c1g_blind_ok"); },
    prep: function (c) { c.amt = rnd(Math.max(10000, Math.min(c.amt, 60000))); },
    title: ["소개팅 할래?", "\"좋은 사람 있는데\"", "사진 한 장"],
    d: [
      function (c) { return c.ga + " 말한다. \"내 동기 중에 착한 사람 있는데, 한번 만나 볼래? 밥이나 한 끼.\""; },
      function (c) { return "\"너 요즘 너무 일만 해.\" " + c.who + " 소개팅 얘기를 꺼낸다. 밥값 " + c.A + "이 먼저 계산된다."; },
      function (c) { return c.who + " 메시지. 사진 한 장과 함께 '도서관 다니는 사람이래. 커피 한 잔?' " + (c.low ? "지금 내 꼴로?" : "") ; }
    ],
    ch: function (c) { return [
      o("만나 본다", { cash: -c.amt, ap: 2 }, function (s) { rel(s, c, 1);
        if (P(0.45)) { setF(s, "c1g_blind_ok"); memo(s).blind = { day: s.day }; men(s, 8); return "말이 잘 통했다. 다음 주에 또 보자고 했다. 정신 +8"; } men(s, -3); return "예의 바르게 헤어졌다. 연락은 없을 것 같다. 정신 -3"; }),
      o("커피만 마시자고 한다", { cash: -c.half, ap: 1 }, function (s) {
        if (P(0.35)) { setF(s, "c1g_blind_ok"); memo(s).blind = { day: s.day }; men(s, 5); return "짧았는데 웃음이 많았다. 정신 +5"; } return "30분 만에 각자 갈 길을 갔다. 나쁘진 않았다."; }),
      o("지금은 여유가 없다고 한다", { men: -2 }, function (s) {
        if (P(0.4)) { rel(s, c, -1); return "\"너 그러다 평생 혼자야.\" 웃으며 한 말인데 박혔다."; } judg(s, 1); return "지금은 나부터 챙기기로 했다. 판단 +1"; })
    ]; } });

  // 42 다시 만남 (후속)
  F({ id: "date_again", card: "date", roles: ["stranger"], places: ["cafe", "park", "library"], w: 3, follow: true, amt: 2,
    when: function (s) { return has(s, "c1g_blind_ok") && s.day - memoDay(s, "blind") >= 4; },
    prep: function (c) { c.who = "그 사람"; c.amt = rnd(Math.max(10000, Math.min(c.amt, 60000))); },
    title: ["두 번째 만남", "\"이번 주말에 시간 돼요?\"", "다시 연락"],
    d: [
      function (c) { return "소개팅에서 만난 그 사람이 연락했다. \"" + c.at + "에서 잠깐 걸을래요?\""; },
      function (c) { return "\"지난번에 얘기한 전시, 같이 갈래요?\" 입장료가 " + c.A + "."; },
      function (c) { return "그 사람이 내 얘기를 기억하고 있었다. \"요즘 일은 좀 괜찮아요?\" 답장을 고민한다."; }
    ],
    ch: function (c) { return [
      o("만난다", { cash: -c.amt, ap: 2 }, function (s) { delF(s, "c1g_blind_ok");
        if (P(0.5)) { men(s, 10); setF(s, "c1g_someone"); return "헤어질 때 손을 흔들었다. 한참 그 자리에 서 있었다. 정신 +10"; } men(s, -3); return "좋은 사람인데, 둘 다 너무 바빴다. 자연스럽게 멀어졌다. 정신 -3"; }),
      o("돈 안 드는 산책을 제안한다", { ap: 2, stam: -3 }, function (s) { delF(s, "c1g_blind_ok");
        if (P(0.5)) { men(s, 8); setF(s, "c1g_someone"); return "공원을 세 바퀴 돌았다. 추운 줄도 몰랐다. 정신 +8"; } men(s, -2); return "\"추운데…\" 금방 헤어졌다. 정신 -2"; }),
      o("솔직히 지금은 힘들다고 한다", { men: -4 }, function (s) { delF(s, "c1g_blind_ok");
        if (P(0.4)) { men(s, 6); return "\"기다릴게요. 천천히요.\" 뜻밖의 답이었다. 정신 +6"; } return "\"응원할게요.\" 그걸로 끝이었다."; })
    ]; } });

  // 43 모임 권유
  F({ id: "club_invite", card: "community", roles: ["friend", "young", "neighbor"], places: ["community", "library", "park", "office", "cafe"], amt: 1,
    prep: function (c) { c.club = pick(["독서 모임", "아침 달리기 모임", "동네 배드민턴 모임", "보드게임 모임", "그림 그리는 모임"]); c.amt = rnd(Math.max(3000, Math.min(c.amt * 2, 30000))); },
    title: ["모임 하나 할래?", "회원 모집", "같이 해요"],
    d: [
      function (c) { return c.ga + " 묻는다. \"" + c.club + " 하는데 한번 와 볼래? 회비는 한 달 " + c.A + ".\""; },
      function (c) { return c.at + " 게시판에 '" + c.club + " 새 회원 환영'. 손글씨 포스터가 정겹다."; },
      function (c) { return "\"사람 좀 만나야 돼.\" " + c.who + " 성화에 " + c.club + " 단체방 초대장이 떴다."; }
    ],
    ch: function (c) { return [
      o("나가 본다", { cash: -c.amt, ap: 2 }, function (s) {
        if (P(0.55)) { men(s, 8); rep(1); return "다들 나처럼 어딘가 지쳐 있었다. 이상하게 편했다. 정신 +8, 평판 +1"; } men(s, -3); return "다들 이미 친했다. 구석에 있다 왔다. 정신 -3"; }),
      o("단체방에서 구경만 한다", { men: -1 }, function (s) {
        if (P(0.4)) { men(s, 3); return "사람들 사진 보는 것만으로도 조금 웃었다. 정신 +3"; } return "알림만 쌓였다. 결국 나갔다."; }),
      o("지금은 됐다고 한다", { men: -2 }, function (s) {
        if (P(0.3)) { rel(s, c, -1); return "\"또 다음에?\" 몇 번째인지 모르겠다."; } stam(s, 3); return "그 시간에 쉬었다. 체력 +3"; })
    ]; } });

  // 44 자격증
  F({ id: "cert_exam", card: "exam", roles: ["friend", "boss", "counsel"], places: ["library", "jobcenter", "office", "community"], amt: 1,
    prep: function (c) { c.cert = pick(["지게차 운전기능사", "컴퓨터활용능력", "전산회계", "한식조리기능사", "물류관리"]); c.amt = rnd(Math.max(19000, Math.min(c.amt * 2, 60000))); },
    title: ["자격증 접수", "시험 한 번 볼까", "마감 D-3"],
    d: [
      function (c) { return c.cert + " 접수 마감이 사흘 남았다. 응시료 " + c.A + ". " + c.ga + " \"그거 있으면 일당이 달라\" 했다."; },
      function (c) { return c.at + " 벽에 " + c.cert + " 시험 안내. 합격률 40%. 책값까지 하면 " + c.A + " 넘게 든다."; },
      function (c) { return "\"" + c.cert + " 따 두면 써먹을 데 많아.\" " + c.who + " 말이 귀에 남는다."; }
    ],
    ch: function (c) { return [
      o("접수하고 공부한다", { cash: -c.amt, ap: 3, stam: -4 }, function (s) { setF(s, "c1g_cert_try");
        if (P(0.45)) { setF(s, "c1g_cert_ok"); know(s, "economy", 1); judg(s, 1); return "합격 문자. 처음으로 '자격' 하나가 생겼다. 판단 +1"; } men(s, -5); return "두 문제 차이로 떨어졌다. 정신 -5"; }),
      o("독학으로 기출만 풀어 본다", { ap: 2, men: -1 }, function (s) {
        if (P(0.5)) { know(s, "it", 1); return "생각보다 할 만하다. 다음 회차를 노린다. IT +1"; } men(s, -2); return "모르는 단어만 쌓였다. 정신 -2"; }),
      o("지금은 일이 먼저다", { men: -2 }, function (s) {
        if (P(0.35)) { men(s, -3); return "같이 준비하던 사람이 붙었단다. 정신 -3"; } stam(s, 3); return "당장의 하루에 집중했다. 체력 +3"; })
    ]; } });

  // 45 스터디
  F({ id: "study_group", card: "study", roles: ["young", "friend"], places: ["library", "cafe"],
    title: ["스터디 하실래요?", "빈자리 하나", "같이 공부"],
    d: [
      function (c) { return c.ga + " 쪽지를 건넨다. '취업 스터디 한 자리 비었어요. 주 2회, 지각 벌금 있음.'"; },
      function (c) { return c.atE + " 늘 마주치던 사람이 말을 건다. \"면접 스터디 같이 할래요?\""; },
      function (c) { return "\"혼자 하면 안 돼.\" " + c.who + " 말에 스터디 모집 글을 다시 본다. 매주 과제가 있다."; }
    ],
    ch: function (c) { return [
      o("들어간다", { ap: 3, stam: -4 }, function (s) {
        if (P(0.55)) { judg(s, 1); know(s, "economy", 1); return "남의 이력서를 보니 내 것이 보였다. 판단 +1, 경제 +1"; } men(s, -4); cash(s, -Math.min(s.cash || 0, 3000)); return "첫날부터 지각 벌금. 정신 -4"; }),
      o("한 번만 체험해 본다", { ap: 2 }, function (s) {
        if (P(0.45)) { men(s, 4); return "모의 면접에서 칭찬을 들었다. 정신 +4"; } men(s, -3); return "다들 너무 잘했다. 정신 -3"; }),
      o("혼자가 편하다고 한다", { men: -1 }, function (s) {
        if (P(0.5)) { judg(s, 1); return "내 속도로 하는 게 맞다. 판단 +1"; } men(s, -2); return "혼자 하니 금방 늘어졌다. 정신 -2"; })
    ]; } });

  // 46 무료 강의 vs 유료 강의
  F({ id: "free_lecture", card: "study", roles: ["counsel"], places: ["jobcenter", "library", "community"], amt: 5,
    prep: function (c) { c.topic = pick(["엑셀 실무", "영상 편집", "엑셀·코딩 기초", "컴퓨터 활용", "웹 코딩 기초"]); /* 감독관 1회 5번: 보상이 IT 라 강의도 컴퓨터 쪽만 */ c.amt = rnd(Math.max(50000, Math.min(c.amt, 400000))); },
    title: ["배우면 달라질까", "강의 안내", "공부할 시간"],
    d: [
      function (c) { return c.topic + " 무료 강의, 8주 과정. 평일 낮 매일. " + c.ga + " \"수료하면 연계 취업\"이라는데 일을 쉬어야 한다."; },
      function (c) { return "학원 상담실. \"" + c.topic + " 속성반 " + c.A + ", 취업 보장.\" 보장이라는 말이 걸린다."; },
      function (c) { return c.at + " 안내문. '" + c.topic + " 무료 특강, 선착순 20명.' 오늘 오후다."; }
    ],
    ch: function (c) { return [
      o("무료 과정에 등록한다", { ap: 3, stam: -3 }, function (s) { setF(s, "c1g_course");
        if (P(0.5)) { know(s, "it", 2); return "첫 주부터 손에 익는다. IT +2"; } cash(s, -Math.min(s.cash || 0, rnd(c.u * 2))); men(s, -3); return "수업 때문에 일당 하나를 놓쳤다. 정신 -3"; }),
      o("유료 속성반을 끊는다", { cash: -c.amt }, function (s) {
        if (P(0.45)) { know(s, "it", 3); rep(1); return "빡빡했지만 확실히 배웠다. IT +3, 평판 +1"; } men(s, -6); judg(s, 1); return "'취업 보장'은 이력서 첨삭 한 번이었다. 정신 -6, 판단 +1"; }),
      o("특강만 듣고 온다", { ap: 2 }, function (s) {
        if (P(0.5)) { know(s, "it", 1); return "두 시간이었지만 감은 잡았다. IT +1"; } men(s, -2); return "광고 반, 수업 반. 정신 -2"; })
    ]; } });

  // 47 택배 문자 링크
  F({ id: "sms_parcel", card: "phone_scam", roles: ["stranger"], places: ["home", "cafe", "library", "office", "hospital", "scrapyard"],
    title: ["택배 주소 확인", "[배송 불가] 안내", "링크 하나"],
    d: [
      function (c) { return "'[배송 불가] 주소지 불명. 아래 링크에서 주소를 수정해 주세요.' 마침 시킨 게 있다."; },
      function (c) { return "택배를 기다리는 중에 문자가 왔다. '관세 미납으로 보류. 링크에서 결제.' 해외에서 산 건 없다."; },
      function (c) { return "'고객님 택배가 반송 예정입니다.' 링크 주소가 이상하게 길다. " + (c.low ? "생각할 힘이 없다." : "") ; }
    ],
    ch: function (c) { return [
      o("링크를 눌러 본다", { men: -2 }, function (s) {
        if (P(0.4)) { judg(s, 1); return "로그인 화면이 이상해서 바로 껐다. 판단 +1"; } setF(s, "c1g_phished"); cash(s, -Math.min(s.cash || 0, rnd(Math.max(3000, (s.cash || 0) * 0.08)))); men(s, -6); return "소액 결제 문자가 연달아 왔다. 정신 -6"; }),
      o("택배사 번호로 직접 확인한다", { ap: 1 }, function (s) {
        if (P(0.7)) { judg(s, 2); return "\"그런 문자 안 보내요.\" 사기였다. 판단 +2"; } men(s, -2); return "통화 대기만 20분. 진짜 택배도 늦어졌다. 정신 -2"; }),
      o("지우고 신고한다", { ap: 1, men: -1 }, function (s) {
        if (P(0.5)) { judg(s, 1); return "신고 접수 문자가 왔다. 판단 +1"; } return "그 뒤로도 비슷한 문자가 계속 온다."; })
    ]; } });

  // 48 가족 사칭
  F({ id: "sms_family", card: "phone_scam", roles: ["mom", "bro"], places: ["home", "cafe", "bank", "park", "hospital", "office", "scrapyard", "library"], amt: 6,
    prep: function (c) { c.amt = rnd(Math.max(50000, c.amt)); },
    title: ["\"폰 액정 깨졌어\"", "모르는 번호의 가족", "급해, 빨리"],
    d: [
      function (c) { return "모르는 번호. '" + (c.who === "엄마" ? "아들 엄마야" : "나 형이다") + ". 폰 액정 깨져서 이 번호로 연락해. 급하게 " + c.A + "만 보내 줘.'"; },
      function (c) { return "'" + (c.who === "엄마" ? "엄마" : "형") + "인데 인증 좀 해 줘. 문화상품권 " + c.A + "어치.' 맞춤법이 너무 완벽하다."; },
      function (c) { return "'" + c.who + "' 이름으로 문자가 왔다. 번호가 다르다. '지금 통화 안 돼. 이 계좌로 " + c.A + ".'"; }
    ],
    ch: function (c) { return [
      o("원래 번호로 전화해 본다", { ap: 1 }, function (s) {
        if (P(0.75)) { judg(s, 2); men(s, 3); return c.who + " 목소리. \"무슨 소리야?\" 사기였다. 판단 +2"; } men(s, -4); return "전화를 안 받는다. 더 불안해졌다. 결국 아무것도 안 했다. 정신 -4"; }),
      o("일단 보낸다", { cash: -c.amt }, function (s) {
        if (P(0.15)) return "정말 " + c.who + "였다. 진짜 급했단다. 그래도 식은땀이 났다."; judg(s, 3); men(s, -10); setF(s, "c1g_phished"); return "사기였다. 신고는 했지만 돈은 안 돌아왔다. 판단 +3, 정신 -10"; }),
      o("가족만 아는 걸 물어본다", { men: -2 }, function (s) {
        if (P(0.65)) { judg(s, 2); return "답이 없다. 번호를 차단했다. 판단 +2"; } men(s, -3); return "얼버무리는 답장. 찜찜해서 신고만 했다. 정신 -3"; })
    ]; } });

  // 49 저금리 대출 문자
  F({ id: "sms_loan", card: "phone_scam", roles: ["stranger"], places: ["bank", "home", "jobcenter", "office", "library", "hospital"], amt: 10,
    prep: function (c) { c.amt = rnd(Math.max(1000000, c.amt * 3)); c.fee = rnd(Math.max(30000, Math.min(c.amt * 0.05, 300000))); c.FEE = won(c.fee); },
    title: ["정부 지원 저금리", "대출 승인 안내", "\"오늘까지만\""],
    d: [
      function (c) { return "'청년 특별 저금리 " + c.A + " 승인 대상. 금일 마감.' 지금 나한테 딱 필요한 말이다."; },
      function (c) { return "전화가 왔다. \"고객님 신용 올리시려면 먼저 " + c.FEE + "을 입금하시면 " + c.A + "까지 나와요.\""; },
      function (c) { return "'정부 지원 대환 대출. 기존 대출 상환 시 금리 2%.' 발신 번호는 휴대폰 번호다."; }
    ],
    ch: function (c) { return [
      o("상담만 받아 본다", { men: -3 }, function (s) {
        if (P(0.5)) { judg(s, 2); return "\"앱 하나 깔아 주세요.\" 거기서 끊었다. 판단 +2"; } setF(s, "c1g_spam"); memo(s).spam = { day: s.day }; return "이름이랑 생년월일까지 말해 버렸다. 그 뒤로 전화가 늘었다."; }),
      o("수수료를 보낸다", { cash: -c.fee }, function (s) {
        if (P(0.05)) return "정말로 상담 서류가 왔다. 그래도 이상해서 그만뒀다. 돈은 안 돌아왔다."; judg(s, 3); men(s, -10); setF(s, "c1g_phished"); return "입금하자 번호가 꺼졌다. 판단 +3, 정신 -10"; }),
      o("은행 창구에 진짜인지 묻는다", { ap: 2 }, function (s) {
        if (P(0.7)) { judg(s, 2); know(s, "economy", 1); return "\"정부 지원은 문자로 안 와요.\" 진짜 상품 안내까지 받았다. 판단 +2"; } men(s, -2); return "대기만 한 시간. 결국 확인은 못 했다. 정신 -2"; })
    ]; } });

  // 50 가격 비교
  F({ id: "price_compare", card: "money", roles: ["elder", "young"], places: ["market", "scrapyard"],
    prep: function (c) { c.item = pick(["쌀 10kg", "계란 한 판", "두꺼운 양말 묶음", "라면 한 박스", "귤 한 상자"]); c.p1 = rnd(Math.max(4000, Math.min(c.u * 3, 40000))); c.p2 = rnd(c.p1 * 0.78); c.P1 = won(c.p1); c.P2 = won(c.p2); },
    title: ["어디가 쌀까", "가격표", "발품"],
    d: [
      function (c) { return c.item + ". 시장 입구는 " + c.P1 + ", " + c.ga + " 저 안쪽은 " + c.P2 + "이라고 한다. 대신 상태는 직접 봐야 안다."; },
      function (c) { return c.item + " 가격이 가게마다 다르다. " + c.P1 + "부터 " + c.P2 + "까지. 다리가 아프다."; },
      function (c) { return "인터넷 최저가는 " + c.P2 + ", 지금 눈앞엔 " + c.P1 + ". " + c.ga + " \"직접 보고 사는 게 남는 거야\" 한다."; }
    ],
    ch: function (c) { return [
      o("바로 산다", { cash: -c.p1 }, function (s) { stam(s, 4);
        if (P(0.5)) return "상태가 좋았다. 비싼 값을 했다. 체력 +4"; men(s, -2); return "골목 끝 가게가 훨씬 쌌다. 정신 -2"; }),
      o("발품 팔아 싼 데서 산다", { cash: -c.p2, ap: 2 }, function (s) {
        if (P(0.55)) { know(s, "economy", 1); stam(s, 3); return "같은 물건을 싸게 샀다. 경제 +1"; } stam(s, -3); hyg(s, -2); return "싼 건 싼 이유가 있었다. 반은 못 먹는다. 체력 -3"; }),
      o("이번엔 안 산다", { stam: -3 }, function (s) {
        if (P(0.4)) { men(s, -2); return "다음 날 값이 올랐다. 정신 -2"; } return "없어도 며칠은 된다."; })
    ]; } });

  // 51 묶음 할인
  F({ id: "bulk_deal", card: "money", roles: ["elder", "young"], places: ["market"], amt: 2,
    prep: function (c) { c.one = rnd(Math.max(1500, Math.min(c.u * 0.6, 8000))); c.amt = rnd(c.one * 4); c.ONE = won(c.one); },
    title: ["1+1", "다섯 개에 얼마", "떨이"],
    d: [
      function (c) { return c.ga + " 외친다. \"하나에 " + c.ONE + ", 다섯 개 " + c.A + "!\" 다섯 개는 다 못 먹는다."; },
      function (c) { return "떨이 채소 한 바구니 " + c.A + ". 낱개 " + c.ONE + "짜리를 사려던 참이다. 냉장고는 없다."; },
      function (c) { return "'묶음 할인' 스티커. 계산해 보면 싸긴 싸다. 문제는 지금 내 지갑이다."; }
    ],
    ch: function (c) { return [
      o("묶음으로 산다", { cash: -c.amt }, function (s) {
        if (P(0.5)) { stam(s, 8); know(s, "economy", 1); return "일주일 든든했다. 체력 +8, 경제 +1"; } hyg(s, -3); stam(s, 2); return "반은 상해서 버렸다. 위생 -3"; }),
      o("하나만 산다", { cash: -c.one }, function (s) { stam(s, 2);
        if (P(0.5)) return "딱 먹을 만큼. 그게 맞다. 체력 +2"; men(s, -1); return "다음 날 또 사러 왔다. 정신 -1"; }),
      o("" + c.who + "에게 반 덜어 달라고 한다", { men: -2, ap: 1 }, function (s) {
        if (P(0.5)) { cash(s, -Math.min(s.cash || 0, c.half)); stam(s, 5); return "\"총각이니까.\" 반값에 반을 줬다. 체력 +5"; } return "\"그렇게는 안 팔아.\" 빈손으로 돌아섰다."; })
    ]; } });

  // 52 짐 맡아 줘
  F({ id: "keep_luggage", card: "moving", roles: ["friend", "family", "neighbor"], places: ["home", "cafe"],
    when: function (s, c) { return !c.street; },
    title: ["짐 좀 맡아 줘", "상자 세 개", "잠깐만 둘게"],
    d: [
      function (c) { return c.ga + " 이사 사이에 짐 둘 데가 없단다. \"상자 세 개만 한 달.\" " + c.room + "은 이미 좁다."; },
      function (c) { return "\"이것 좀 보관해 줄래? 금방 찾으러 올게.\" " + c.who + " 상자가 꽤 무겁다."; },
      function (c) { return c.who + "의 겨울 이불이랑 책 상자. \"너 방에 자리 좀 있지?\" 없다."; }
    ],
    ch: function (c) { return [
      o("맡아 준다", { hyg: -3, men: -2 }, function (s) { rel(s, c, 2);
        if (P(0.5)) { var n = rnd(Math.min(c.u * 3, 50000)); cash(s, n); return "찾으러 오면서 " + won(n) + "을 놓고 갔다."; } stam(s, -4); return "한 달이 두 달이 됐다. 발 뻗을 데가 없다. 체력 -4"; }),
      o("기한을 딱 정하고 맡는다", { men: -3 }, function (s) {
        if (P(0.6)) { rel(s, c, 1); return "약속한 날 정확히 가져갔다. 고맙다며 귤 한 봉지."; } rel(s, c, -1); return "기한을 넘기길래 재촉했다. 서로 민망했다."; }),
      o("공간이 없다고 한다", { men: -2 }, function (s) {
        if (P(0.4)) { rel(s, c, -2); return "\"알았어. 다른 데 알아볼게.\" 서운한 기색이었다."; } return "이해한다며 보관 창고를 찾았단다."; })
    ]; } });

  // 53 싼 방 정보
  F({ id: "room_tip", card: "housing", roles: ["neighbor", "elder", "friend"], places: ["home", "market", "community", "cafe"], amt: 15,
    prep: function (c) { c.dep = rnd(Math.max(300000, Math.min(c.amt * 2, 5000000))); c.DEP = won(c.dep); c.fee = rnd(Math.max(20000, c.dep * 0.05)); c.FEE = won(c.fee); },
    title: ["싼 방 있대", "급매 방", "좋은 자리"],
    d: [
      function (c) { return c.ga + " 귀띔한다. \"저 위에 방 하나 났는데 보증금 " + c.DEP + "에 월세가 엄청 싸. 근데 오늘 계약금 걸어야 돼.\""; },
      function (c) { return "\"아는 사람 방인데 중개비 없이 해 줄게. 가계약금 " + c.FEE + "만.\" " + c.who + " 말이 빠르다."; },
      function (c) { return "전봇대 전단. '보증금 " + c.DEP + ", 즉시 입주, 집주인 직거래'. 사진은 없다."; }
    ],
    ch: function (c) { return [
      o("가계약금부터 건다", { cash: -c.fee }, function (s) {
        if (P(0.35)) { setF(s, "c1g_room_lead"); men(s, 6); return "가 보니 진짜 괜찮은 방이었다. 계약을 서둘러야 한다. 정신 +6"; } judg(s, 2); men(s, -6); return "등기부를 보니 집주인이 다른 사람이었다. 계약금은 못 받았다. 판단 +2"; }),
      o("등기부등본부터 떼 본다", { ap: 2, cash: -1000 }, function (s) {
        if (P(0.5)) { setF(s, "c1g_room_lead"); judg(s, 1); return "깨끗했다. 다음 주에 집 보러 가기로 했다. 판단 +1"; } judg(s, 2); return "근저당이 잔뜩이다. 피했다. 판단 +2"; }),
      o("지금은 이사할 때가 아니다", { men: -2 }, function (s) {
        if (P(0.4)) { men(s, -3); return "그 방에 다른 사람이 들어갔단다. 진짜였나. 정신 -3"; } return "흘려들었다. 내 계획대로 간다."; })
    ]; } });

  // 54 길고양이·유기견
  F({ id: "stray_pet", card: "pet", roles: ["neighbor", "elder", "young"], places: ["park", "home", "market", "scrapyard"], out: true, amt: 1,
    when: function (s) { return !has(s, "c1_pet_home"); },
    prep: function (c) { c.ani = pick(["새끼 고양이", "목줄 끊어진 강아지", "다리를 저는 고양이", "떨고 있는 작은 개"]); c.amt = rnd(Math.max(5000, Math.min(c.amt * 2, 40000))); },
    title: ["작은 손님", "떨고 있는 것", "눈이 마주쳤다"],
    d: [
      function (c) { return c.atE + " " + J(c.ani, "이", "가") + " 나를 따라온다. " + c.wxKo; },
      function (c) { return c.ga + " 말한다. \"저 " + c.ani + ", 며칠째 여기 있어. 밥 주는 사람도 없고.\""; },
      function (c) { return "박스 틈에 " + J(c.ani, "이", "가") + " 웅크리고 있다. 눈곱이 껴 있다. 동물병원은 " + c.A + "부터라던데."; }
    ],
    ch: function (c) { return [
      o("동물병원에 데려간다", { cash: -c.amt, ap: 2 }, function (s) { setF(s, "c1g_pet_saved");
        if (P(0.5)) { men(s, 10); rep(1); return "병원에서 임시 보호처를 찾아 줬다. 정신 +10, 평판 +1"; } men(s, -3); return "치료는 했는데 맡을 데가 없다. 며칠은 내가 봐야 한다. 정신 -3"; }),
      o("구조 단체에 연락한다", { ap: 1, men: -1 }, function (s) {
        if (P(0.5)) { men(s, 5); return "봉사자가 데려갔다. 사진을 보내 준단다. 정신 +5"; } men(s, -3); return "\"지금은 자리가 없어요.\" 정신 -3"; }),
      o("먹을 것만 놓고 간다", { cash: -Math.min(2000, c.amt), men: -2 }, function (s) {
        if (P(0.4)) return "다음 날도 그 자리에 있었다. 조금 통통해진 것 같다."; men(s, -3); return "다음 날엔 안 보였다. 어디 갔을까. 정신 -3"; })
    ]; } });

  // 55 강아지 맡기
  F({ id: "dog_sit", card: "pet", roles: ["neighbor", "friend"], places: ["park", "home"],
    when: function (s, c) { return !c.street; },
    prep: function (c) { c.pay = rnd(Math.max(10000, c.pay * 0.5)); c.PAY = won(c.pay); },
    title: ["주말만 봐 줄래", "강아지 돌보기", "산책 알바"],
    d: [
      function (c) { return c.ga + " 부탁한다. \"주말에 본가 가는데 우리 강아지 좀 봐 줄 수 있어? " + c.PAY + " 줄게.\""; },
      function (c) { return "\"하루 두 번 산책만.\" " + c.who + " 강아지가 내 발을 핥는다. " + c.PAY + "."; },
      function (c) { return c.who + " 강아지가 분리불안이 있단다. 이틀에 " + c.PAY + ". 밤에 울면 어떡하지."; }
    ],
    ch: function (c) { return [
      o("맡는다", { ap: 3, stam: -5 }, function (s) {
        if (P(0.6)) { cash(s, c.pay); men(s, 6); rel(s, c, 2); return "+" + c.PAY + ". 강아지가 갈 때 낑낑댔다. 정신 +6"; } cash(s, c.pay); men(s, -5); hyg(s, -4); return "+" + c.PAY + ". 밤새 울어서 이웃 눈치를 봤다. 정신 -5"; }),
      o("산책만 해 준다", { ap: 1, stam: -3 }, function (s) {
        if (P(0.5)) { cash(s, rnd(c.pay * 0.3)); men(s, 3); return "공원 한 바퀴. 강아지가 나보다 신났다. 정신 +3"; } stam(s, -3); return "줄을 너무 당겨서 어깨가 뻐근하다. 체력 -3"; }),
      o("자신 없다고 한다", { men: -2 }, function (s) {
        if (P(0.4)) { rel(s, c, -1); return "\"그래, 다른 데 알아볼게.\" 조금 서운한 눈치."; } return "괜히 맡았다가 사고 나는 것보단 낫다."; })
    ]; } });

  // 56 우리 집 동물
  F({ id: "my_pet", card: "pet", roles: ["stranger"], places: ["home", "hospital", "park"], amt: 3, w: 1.5,
    when: function (s) { return has(s, "c1_pet_home"); },
    prep: function (c) { c.amt = rnd(Math.max(15000, Math.min(c.amt, 200000))); },
    title: ["밥을 안 먹는다", "녀석이 이상하다", "동물병원"],
    d: [
      function (c) { return "녀석이 이틀째 밥그릇을 그대로 둔다. 동물병원 검사비만 " + c.A + "."; },
      function (c) { return "아침에 녀석이 토했다. " + c.room + " 구석에 웅크려 있다."; },
      function (c) { return "녀석 사료가 다 떨어졌다. 좋은 사료는 " + c.A + ", 싼 건 반값이다."; }
    ],
    ch: function (c) { return [
      o("병원에 데려간다", { cash: -c.amt, ap: 2 }, function (s) {
        if (P(0.7)) { men(s, 8); return "별거 아니었다. 녀석이 꼬리를 흔든다. 정신 +8"; } men(s, -4); return "약을 매일 먹여야 한단다. 정신 -4"; }),
      o("싼 걸로 버틴다", { cash: -c.half }, function (s) {
        if (P(0.5)) return "녀석은 상관없다는 듯 잘 먹었다."; men(s, -4); return "털이 푸석해졌다. 미안하다. 정신 -4"; }),
      o("하루 더 지켜본다", { men: -4, stam: -3 }, function (s) {
        if (P(0.5)) { men(s, 6); return "다음 날 아무렇지 않게 뛰어다녔다. 정신 +6"; } men(s, -4); return "밤새 녀석 숨소리만 들었다. 정신 -4"; })
    ]; } });

  // 57 무료급식 봉사
  F({ id: "volunteer_meal", card: "community", roles: ["elder", "stranger"], places: ["community", "park"],
    title: ["일손이 모자라요", "무료 급식소", "배식 봉사"],
    d: [
      function (c) { return c.atE + " 무료 급식 배식 봉사자를 찾는다. 네 시간. " + (c.street ? "나도 몇 번 줄을 섰던 곳이다." : ""); },
      function (c) { return c.ga + " 부른다. \"총각, 오늘 사람이 둘이나 빠졌어. 국 좀 퍼 줄래?\""; },
      function (c) { return "'자원봉사자 모집 — 배식, 설거지, 정리'. 봉사 시간 확인서를 준단다. " + c.season + "이라 줄이 길다."; }
    ],
    ch: function (c) { return [
      o("돕는다", { ap: 3, stam: -6 }, function (s) {
        if (P(0.55)) { men(s, 8); rep(2); stam(s, 5); return "끝나고 남은 밥을 같이 먹었다. 정신 +8, 평판 +2"; } men(s, -2); hyg(s, -4); return "설거지만 네 시간. 손이 퉁퉁 불었다. 위생 -4"; }),
      o("한 시간만 돕는다", { ap: 1, stam: -2 }, function (s) {
        if (P(0.5)) { rep(1); return "\"한 시간도 큰 도움이야.\" 평판 +1"; } men(s, -2); return "바쁜 시간에 빠져서 미안했다. 정신 -2"; }),
      o("오늘은 못 한다", { men: -2 }, function (s) {
        if (P(0.3)) { men(s, -2); return "돌아가는 길에 긴 줄이 보였다. 정신 -2"; } return "다음에 시간이 나면 꼭 오기로 했다."; })
    ]; } });

  // 58 연탄 나르기
  F({ id: "volunteer_coal", card: "community", roles: ["elder", "neighbor"], places: ["community", "park", "scrapyard"], out: true,
    when: function (s, c) { return c.month !== 11 || c.day > 20; },
    title: ["연탄 나르기", "산동네 계단", "검은 손"],
    d: [
      function (c) { return "동네 어르신 댁 연탄 나르기 봉사. 오르막 계단만 백 개. " + c.wxKo; },
      function (c) { return c.ga + " 장갑을 내민다. \"연탄 3백 장이야. 손 많을수록 빨리 끝나.\""; },
      function (c) { return "\"한 장에 3.6킬로그램이야.\" 연탄을 처음 들어 본다. 오늘 줄은 길다."; }
    ],
    ch: function (c) { return [
      o("끝까지 나른다", { ap: 3, stam: -12, hyg: -8 }, function (s) {
        if (P(0.6)) { men(s, 10); rep(2); return "할머니가 손을 잡고 놓질 않았다. 정신 +10, 평판 +2"; } stam(s, -5); return "어깨가 내려앉는 줄 알았다. 체력 -5"; }),
      o("기록이랑 사진만 맡는다", { ap: 2 }, function (s) {
        if (P(0.5)) { know(s, "media", 1); rep(1); return "내 사진이 동네 소식지에 실렸다. 미디어 +1"; } men(s, -2); return "다들 땀 흘리는데 서 있기만 했다. 정신 -2"; }),
      o("발을 뺀다", { men: -3 }, function (s) {
        if (P(0.4)) { rep(-1); rel(s, c, -1); return "\"젊은 사람이.\" 소리를 들었다. 평판 -1"; } return "멀리서 줄지어 오르는 사람들을 봤다."; })
    ]; } });

  // 59 선물 고민
  F({ id: "gift_pick", card: "date", roles: ["sy", "mom", "friend"], places: ["market", "cafe", "home", "office"], amt: 2,
    when: function (s, c) { return true; },
    prep: function (c, s) { if (c.who === "서윤" && !c.dating) c.who = has(s, "c1_met_dongsu") ? "동수" : "엄마"; c.occ = c.who === "엄마" ? "생신" : pick(c.day >= 45 && c.day <= 56 ? ["크리스마스", "생일"] : ["생일", "합격 소식", "이사", "새 일 시작"]); c.amt = rnd(Math.max(8000, Math.min(c.amt, 150000))); },
    title: ["선물 뭐 하지", "고르다 하루", "마음과 지갑 사이"],
    d: [
      function (c) { return c.who + " " + c.occ + ". 선물 하나 하고 싶은데 괜찮은 건 다 " + c.A + " 넘는다."; },
      function (c) { return c.atE + " 진열대만 30분째. " + c.who + "한테 뭘 줘야 할지 모르겠다. " + c.occ + "인데."; },
      function (c) { return c.who + " " + c.occ + "이라는 걸 오늘 알았다. 빈손으로 가긴 그렇다. 지갑엔 " + won(c.s.cash || 0) + "."; }
    ],
    ch: function (c) { return [
      o("좋은 걸 산다", { cash: -c.amt }, function (s) {
        if (P(0.55)) { men(s, 8); rel(s, c, 3); return "포장을 뜯는 얼굴을 오래 기억할 것 같다. 정신 +8"; } rel(s, c, 1); men(s, -3); return "\"이렇게 비싼 걸 왜.\" 기뻐하면서도 걱정했다. 정신 -3"; }),
      o("직접 만든 걸 준다", { ap: 2, stam: -3 }, function (s) {
        if (P(0.5)) { men(s, 8); rel(s, c, 2); return "삐뚤빼뚤한 카드에 한참 웃었다. 정신 +8"; } men(s, -3); return "준비하다 시간이 모자랐다. 어설펐다. 정신 -3"; }),
      o("말로 축하만 한다", { men: -2 }, function (s) {
        if (P(0.45)) { rel(s, c, 1); return "\"네가 기억해 준 게 선물이지.\""; } rel(s, c, -1); return "괜히 작아지는 기분이다."; })
    ]; } });

  // 60 오 팀장의 주말 부탁
  F({ id: "office_weekend", card: "office", roles: ["boss"], places: ["office"], w: 1.5,
    when: function (s, c) { return c.office; },
    prep: function (c, s) { if (has(s, "c1_job_office")) c.who = "오 팀장"; c.pay = rnd(c.pay * 0.8); c.PAY = won(c.pay); },
    title: ["토요일에 잠깐", "주말 출근", "\"한 시간이면 돼\""],
    d: [
      function (c) { return c.ga + " 금요일 퇴근 직전에 다가온다. \"토요일 오전에 잠깐만 나와 줄 수 있어? 재고 맞추는 거.\""; },
      function (c) { return "\"주말 특근 수당 " + c.PAY + " 나와.\" " + c.who + " 말에 주말 계획이 흔들린다."; },
      function (c) { return c.who + " 메시지. '내일 거래처 자료 좀 같이 보자. 한 시간이면 돼.' 지난번에도 한 시간이 다섯 시간이었다."; }
    ],
    ch: function (c) { return [
      o("나간다", { ap: 3, stam: -8 }, function (s) {
        if (P(0.55)) { cash(s, c.pay); rep(2); rel(s, c, 2); return "+" + c.PAY + ". \"역시 믿을 만해.\" 평판 +2"; } rep(1); men(s, -5); return "수당 얘기는 쏙 들어갔다. 평판 +1, 정신 -5"; }),
      o("오전만 하겠다고 한다", { ap: 2, stam: -4 }, function (s) {
        if (P(0.5)) { cash(s, rnd(c.pay * 0.5)); return "딱 점심 전에 끝냈다. 선을 그어도 괜찮았다."; } rel(s, c, -1); return "\"다들 끝까지 있는데.\" 눈치가 보였다."; }),
      o("선약이 있다고 한다", { men: -3 }, function (s) {
        if (P(0.4)) { rep(-1); rel(s, c, -1); return "월요일 공기가 조금 차가웠다. 평판 -1"; } stam(s, 6); return "주말을 지켰다. 체력 +6"; })
    ]; } });

  // ───────── 고르기 ─────────
  var DAYS_GAP = 10;
  function eligible(fr, s, c, placeId) {
    if (placeId && fr.places.indexOf(placeId) < 0) return false;
    // 4R 비평 5: 문자·전화로 오는 일(가족 사칭·대출 문자·택배 문자·엄마·형 연락)은 장소와 상관없다 → 아침 카드로만
    if (placeId && placeId !== "home" && /^(sms_|spam_flood$|mom_call$|bro_call$|guarantee_call$)/.test(fr.id)) return false;
    var used = (s.gramUsed || {})[fr.id];
    if (used != null && s.day - used < DAYS_GAP && s.day >= used) return false;
    try { if (fr.when && !fr.when(s, c)) return false; } catch (e) { return false; }
    return true;
  }
  function make(s, placeId) {
    s = s || (typeof state !== "undefined" ? state : null);
    if (!s) return null;
    placeId = placeId || null;
    var day = s.day || 1;
    var wx = weather(day);
    // 조건 검사용 얕은 맥락 (돈·이름 없이)
    var pre = {
      day: day, month: monthOf(day), wx: wx,
      street: !s.housingId || s.housingId === "street_box", gosi: s.housingId === "goshiwon",
      office: has(s, "c1_job_office") || has(s, "c1_contract_signed") || has(s, "c1_path_office"),
      dating: has(s, "c1_sy_dating") && !has(s, "c1_sy_break")
    };
    pre.roomy = !pre.street && !pre.gosi;
    var pool = FR.filter(function (fr) { return eligible(fr, s, pre, placeId); });
    if (!pool.length) return null;
    var total = 0;
    pool.forEach(function (fr) { total += fr.w || 1; });
    var r = rand() * total, fr = pool[pool.length - 1];
    for (var i = 0; i < pool.length; i++) { r -= pool[i].w || 1; if (r <= 0) { fr = pool[i]; break; } }

    var c = makeCtx(s, placeId, fr, wx);
    var title = typeof fr.title === "function" ? fr.title(c) : pick(fr.title);
    var desc = pick(fr.d)(c);
    // 3R 비평 5: 길 위에서 생기는 일(버스·막차)은 그 장소에 오가는 길이라고 먼저 밝힌다(고물상에 왔는데 '버스 앞에서'가 뜬금없었다)
    if (fr.way && placeId) desc = WAY_KO[fr.way](PLACE_NAME[placeId] || "동네") + " " + desc;
    if (fr.out && desc.indexOf(c.wxKo) < 0 && P(0.4)) desc = c.wxKo + " " + desc;
    var rv = (s.gramRel || {})[c.who];
    if (rv != null && rv <= -3 && P(0.6)) desc += " 지난번 일이 아직 좀 걸린다.";
    else if (rv != null && rv >= 4 && P(0.6)) desc += " 요즘 부쩍 가까워진 사이다.";
    if (c.low && P(0.35)) desc += " " + pick(LOW);
    else if (c.high && P(0.25)) desc += " " + pick(HIGH);
    var choices = fr.ch(c);
    // 돈이 없어 고를 게 하나뿐이면, 돈 대신 사정을 말하는 길을 하나 더 준다(첫 며칠 빈손 대비)
    var freeN = choices.filter(function (ch) { return !(ch.reqCash && (s.cash || 0) < ch.reqCash) && !(ch.req && !ch.req(s)); }).length;
    if (freeN < 2) {
      choices = choices.concat([{ labelKo: "지금은 빈손이라고 솔직히 말한다",
        fx: function (st) {
          if (rand() < 0.5) { st.mental = Math.min(100, (st.mental || 0) + 2); return "\"그럴 때도 있지.\" 생각보다 아무렇지 않게 넘어갔다."; }
          st.mental = Math.max(0, (st.mental || 0) - 3); return "말하고 나니 얼굴이 화끈거렸다. 정신 -3";
        } }]);
    }

    s.gramUsed = s.gramUsed || {};
    s.gramUsed[fr.id] = day;
    for (var k in s.gramUsed) if (day - s.gramUsed[k] > 30) delete s.gramUsed[k];

    var ev = {
      id: "ch1g_" + fr.id + "_" + day,
      frame: fr.id,
      card: fr.card,
      titleKo: title,
      descKo: desc,
      choices: choices
    };
    if (placeId) ev.place = placeId;
    return ev;
  }

  window.Grammar = { make: make, frames: FR };
})();
