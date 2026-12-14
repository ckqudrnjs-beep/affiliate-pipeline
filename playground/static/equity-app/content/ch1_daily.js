// 인생 모드 1장 「스물다섯, 바닥」 — 동네 장소 일상 (되풀이 사건·대기 문구·장소 행동)
// 장소마다 idle(빈 방문 문구), action(늘 할 수 있는 일), events(쿨다운 뒤 다시 나오는 사건).
// 이야기 줄기 플래그(c1_)는 읽기만 한다. 여기서 세우는 플래그는 c1d_ 로 시작한다.
var CH1 = (window.CH1 = window.CH1 || { events: [], quests: [] });

(function () {
  // ───────── 도우미 ─────────
  var act = function (s) { var d = s.day || 1; return d >= 91 ? 4 : d >= 61 ? 3 : d >= 31 ? 2 : 1; };
  var by = function (s, a) { return a[act(s) - 1]; };
  var any = function (a) { return a[Math.floor(rand() * a.length)]; };
  var has = function (s, f) { return (s.storyFlags || []).indexOf(f) >= 0; };
  var setF = function (s, f) { s.storyFlags = s.storyFlags || []; if (s.storyFlags.indexOf(f) < 0) s.storyFlags.push(f); };
  var won = function (n) { return typeof fmtKRW === "function" ? fmtKRW(n) : "₩" + n; };
  var stam = function (s, n) { s.stamina = Math.max(0, Math.min(s.maxStamina || 100, (s.stamina || 0) + n)); };
  var men = function (s, n) { s.mental = Math.max(0, Math.min(100, (s.mental || 0) + n)); };
  var hyg = function (s, n) { s.hygiene = Math.max(0, Math.min(100, (s.hygiene || 0) + n)); };
  var cash = function (s, n) { s.cash = Math.max(0, (s.cash || 0) + n); };
  var know = function (s, k, n) { s.knowledge = s.knowledge || {}; s.knowledge[k] = (s.knowledge[k] || 0) + n; };
  var judg = function (s, n) { s.judgment = Math.max(0, (s.judgment || 0) + n); };
  var cred = function (s, n) { s.credit = Math.max(0, Math.min(1000, (s.credit || 0) + n)); };
  var rep = function (n) { if (typeof addRep === "function") addRep(n); };
  var integ = function (s, n) { s.integ = (s.integ || 0) + n; };
  var season = function (s) { return by(s, ["늦가을", "초겨울", "한겨울", "겨울 끝자락"]); };
  var sky = function () { return any(["하늘이 맑다.", "구름이 낮게 깔렸다.", "바람이 세다.", "진눈깨비가 날린다.", "볕이 잠깐 든다.", "공기가 쨍하게 차다."]); };
  var poor = function (s) { return (s.cash || 0) < 30000; };
  var low = function (s) { return (s.mental || 0) < 35; };
  var dating = function (s) { return has(s, "c1_sy_dating") && !has(s, "c1_sy_break"); };
  var room = function (s) { var h = s.housingId; return h === "street_box" || !h ? "박스 자리" : h === "goshiwon" ? "고시원 방" : "내 방"; };
  var rnd = function (a, b) { return Math.round((a + rand() * (b - a)) / 500) * 500; };

  CH1.daily = {
    // ═══════════ 집 ═══════════
    home: {
      idle: ["잠깐 누워 숨을 고른다.", "천장 얼룩을 세다 말았다.", "충전 표시만 멍하니 봤다.", "양말을 빨아 널었다.", "벽 너머로 누가 뒤척이는 소리가 난다.", "가방을 다 꺼냈다가 다시 쌌다.", "물 한 컵 마시고 다시 나왔다."],
      action: { labelKo: "한숨 잔다 (AP 2, 체력 +12, 정신 +3)", ap: 2, stam: 12, men: 3,
        fx: function (s) { if (rand() < 0.25) { men(s, -2); return "깨 보니 해가 기울었다. 하루가 반쯤 사라진 기분. 정신 -2"; } return "눈을 뜨니 머리가 조금 맑았다."; } },
      events: [
        { id: "ch1d_home_1", card: "housing", cooldown: 8, titleKo: "밀린 빨래",
          descKo: function (s) { return by(s, [
            "입은 옷이 전부다. 수돗가에서 빨까, 하루 더 버틸까.",
            "공용 세탁기 앞에 바구니가 세 개 줄 서 있다. 내 건 봉지째다.",
            "셔츠 목이 누렇다. 내일 입을 게 이것뿐이다.",
            "셔츠 두 벌로 일주일을 돌린다. 오늘이 고비다."]) + " " + sky(); },
          choices: [
            { labelKo: "손빨래한다 (AP 2, 체력 -4, 위생 +15)", ap: 2, stam: -4, hyg: 15,
              fx: function (s) { if (rand() < 0.35) { hyg(s, -5); return "밤새 안 말랐다. 눅눅한 채로 입고 나갔다. 위생 -5"; } return "물이 찼지만 냄새는 빠졌다."; } },
            { labelKo: "빨래방에 간다 (₩4,000, AP 1, 위생 +18)", reqCash: 4000, cash: -4000, ap: 1, hyg: 18,
              fx: function (s) { if (rand() < 0.2) { cash(s, -2000); return "건조기가 중간에 멈췄다. 동전을 한 번 더 넣었다. -₩2,000"; } return "보송한 옷 냄새에 괜히 기분이 좋았다."; } },
            { labelKo: "하루 더 버틴다 (위생 -6)", hyg: -6,
              fx: function (s) { if (rand() < 0.4) { men(s, -4); return "옆 사람이 슬쩍 고개를 돌렸다. 정신 -4"; } return "아무도 모르는 것 같았다. 아마도."; } }
          ] },
        { id: "ch1d_home_2", card: "street", cooldown: 7, titleKo: "잠 안 오는 밤",
          descKo: function (s) { return room(s) + "에 누웠는데 눈이 말똥하다. " + (low(s) ? "생각이 꼬리를 문다. 다 내 탓 같다." : poor(s) ? "지갑 속 " + won(s.cash || 0) + "이 자꾸 떠오른다." : by(s, ["내일 끼니 생각뿐이다.", "내일 할 일이 머릿속을 돈다.", "누구 얼굴이 자꾸 떠오른다.", "한 달 뒤의 내가 궁금하다."])); },
          choices: [
            { labelKo: "휴대폰으로 공고를 뒤진다 (체력 -5)", stam: -5,
              fx: function (s) { if (rand() < 0.45) { judg(s, 1); return "괜찮아 보이는 공고 하나를 저장했다. 판단 +1"; } men(s, -3); return "볼수록 나랑 상관없는 일만 보였다. 정신 -3"; } },
            { labelKo: "그냥 눈을 감는다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.5) { stam(s, 8); return "어느새 잠들었다. 체력 +8"; } men(s, -2); return "새벽 네 시까지 천장만 봤다. 정신 -2"; } },
            { labelKo: "일어나 가계부를 쓴다 (AP 1, 체력 -3)", ap: 1, stam: -3,
              fx: function (s) { if (rand() < 0.5) { know(s, "economy", 1); return "숫자를 적고 나니 막연함이 줄었다. 경제 +1"; } men(s, -3); return "모자란 돈만 또렷해졌다. 정신 -3"; } }
          ] },
        { id: "ch1d_home_3", card: "neighbor", cooldown: 10, titleKo: "이웃의 부탁",
          descKo: function (s) { var h = s.housingId;
            if (h === "street_box" || !h) return "옆자리 아저씨가 박스를 같이 옮기자고 한다. \"오늘 밤 비 온대.\"";
            if (h === "goshiwon") return "총무 박씨가 복도에서 부른다. \"" + by(s, ["전구 좀 갈아 줄 수 있어? 내가 키가 안 닿아서.", "택배 좀 같이 들자. 3층 거야.", "보일러실 문이 안 닫혀. 좀 봐 줘.", "새로 온 학생 방 안내 좀 해 줄래?"]) + "\"";
            return "옆집 할머니가 현관 앞에서 생수 묶음을 보고 서 있다."; },
          choices: [
            { labelKo: "돕는다 (AP 2, 체력 -6)", ap: 2, stam: -6,
              fx: function (s) { if (s.housingId === "goshiwon") { s.trust = s.trust || {}; s.trust.npc_goshiwon_mgr = Math.min(100, (s.trust.npc_goshiwon_mgr || 0) + 2); }
                if (rand() < 0.5) { stam(s, 8); men(s, 4); return "고맙다며 먹을 걸 쥐여 줬다. 체력 +8, 정신 +4"; } return "\"고마워.\" 그 한마디로 끝났다. 허리가 조금 뻐근했다."; } },
            { labelKo: "지금은 바쁘다고 한다 (정신 -3)", men: -3,
              fx: function (s) { if (rand() < 0.3) { rep(-1); return "다음 날 인사가 조금 짧아졌다. 평판 -1"; } return "\"그래, 다음에.\" 별일 없이 넘어갔다."; } }
          ] },
        { id: "ch1d_home_4", card: "parents", cooldown: 12, titleKo: "엄마 문자",
          descKo: function (s) { return by(s, [
            "'밥은 먹고 다니니.' 답장을 몇 번 썼다 지웠다.",
            "'일은 할 만하니.' 엄마 문자가 짧다.",
            "'반찬 좀 보낼까. 주소 불러.' 엄마 문자에 맞춤법이 하나 틀려 있다.",
            "'설에는 오지.' 엄마 문자 끝에 물음표가 없다."]); },
          choices: [
            { labelKo: "전화를 건다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.5) { men(s, 8); return "엄마 목소리를 듣고 나니 어깨가 내려갔다. 정신 +8"; } men(s, -4); return "괜찮다는 말만 하다 끊었다. 엄마도 알았을 거다. 정신 -4"; } },
            { labelKo: "짧게 답장한다 (정신 -2)", men: -2,
              fx: function (s) { if (rand() < 0.35) { men(s, 4); return "'그래, 됐다.' 바로 답이 왔다. 정신 +4"; } return "'응' 한 글자 보내고 휴대폰을 엎었다."; } },
            { labelKo: "조금이라도 부친다 (₩20,000)", reqCash: 20000, cash: -20000,
              fx: function (s) { if (rand() < 0.4) { men(s, 2); return "'너나 써라.' 엄마 답장에 더 미안해졌다. 정신 +2"; } men(s, 8); return "'고맙다 아들.' 이 한 줄을 오래 봤다. 정신 +8"; } }
          ] },
        { id: "ch1d_home_5", card: "moving", cooldown: 14, titleKo: "짐 정리",
          descKo: function (s) { return room(s) + " 구석에 쌓인 걸 정리할 때가 됐다. " + (act(s) >= 3 ? "그새 짐이 늘었다." : "가진 게 별로 없어서 금방이다."); },
          choices: [
            { labelKo: "싹 정리한다 (AP 2, 체력 -5)", ap: 2, stam: -5,
              fx: function (s) { var r = rand(); if (r < 0.3) { var n = rnd(2000, 8000); cash(s, n); return "외투 주머니에서 접힌 지폐가 나왔다. +" + won(n); } if (r < 0.7) { hyg(s, 6); men(s, 3); return "바닥이 보이니 숨이 좀 트였다. 위생 +6, 정신 +3"; } return "정리하다 옛날 사진을 봤다. 한참 앉아 있었다."; } },
            { labelKo: "쓸 만한 걸 골라 판다 (AP 3)", ap: 3,
              fx: function (s) { if (rand() < 0.5) { var n = rnd(5000, 15000); cash(s, n); return "중고로 내놓은 게 바로 팔렸다. +" + won(n); } men(s, -3); return "사진 찍고 글 올리고, 연락은 없었다. 정신 -3"; } }
          ] }
      ]
    },

    // ═══════════ 은행 ═══════════
    bank: {
      idle: ["번호표만 뽑고 돌아섰다.", "대기 인원 23명. 그냥 나왔다.", "ATM 앞 줄이 길다.", "벽에 붙은 금리표를 읽어 봤다.", "상담 창구 직원이 하품을 참는다.", "보이스피싱 주의 포스터가 또 바뀌었다.", "히터 바람이 머리 위로만 분다."],
      action: { labelKo: "창구에서 신용 상태를 물어본다 (AP 2, 경제 +1)", ap: 2, econ: 1,
        fx: function (s) { if (rand() < 0.45) { cred(s, 5); return "연체 하나 없는 게 점수가 된다고 했다. 신용 +5"; } return "\"거래 실적이 거의 없으시네요.\" 들은 건 그게 다였다."; } },
      events: [
        { id: "ch1d_bank_1", card: "bank", cooldown: 12, titleKo: "적금 권유",
          descKo: function (s) { return by(s, [
            "통장 하나 만들러 왔는데 직원이 적금 안내지를 내민다. 잔고 " + won(s.cash || 0) + ". 웃음만 난다.",
            "월급 들어온 걸 봤는지 직원이 적금 이야기를 꺼낸다.",
            "\"자동이체 걸어 두시면 우대금리 있어요.\" 직원 말이 빠르다.",
            "\"만기 짧은 것도 있어요.\" 이번엔 귀가 솔깃하다."]); },
          choices: [
            { labelKo: "작은 적금을 든다 (₩30,000 묶임)", reqCash: 30000, cash: -30000,
              fx: function (s) { s.deposit = (s.deposit || 0) + 30000; if (rand() < 0.6) { cred(s, 6); return "통장에 '적금' 한 줄이 생겼다. 신용 +6"; } cred(s, 2); men(s, -3); return "다음 달 넣을 돈이 벌써 걱정된다. 신용 +2, 정신 -3"; } },
            { labelKo: "안내지만 받아 온다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.5) { know(s, "economy", 1); return "밤에 읽어 보니 단리, 복리가 조금 이해됐다. 경제 +1"; } return "가방 속에서 구겨졌다."; } },
            { labelKo: "됐다고 한다 (정신 -1)", men: -1,
              fx: function (s) { if (rand() < 0.35) { judg(s, 1); return "필요 없는 걸 거절하는 것도 연습이다. 판단 +1"; } men(s, -2); return "직원 표정이 자꾸 떠올랐다. 정신 -2"; } }
          ] },
        { id: "ch1d_bank_2", card: "bank", cooldown: 10, titleKo: "모르는 수수료",
          descKo: function (s) { return "통장 내역에 " + won(by(s, [500, 1000, 1500, 2000])) + " 출금. '수수료'라고만 찍혀 있다. " + (poor(s) ? "지금은 이것도 크다." : "작은 돈인데 거슬린다."); },
          choices: [
            { labelKo: "창구에서 물어본다 (AP 3, 정신 -3)", ap: 3, men: -3,
              fx: function (s) { if (rand() < 0.45) { cash(s, 1000); know(s, "economy", 1); return "다른 계좌 이체 수수료였다. 면제 조건을 알려 주며 이번 건은 돌려줬다. 경제 +1"; } return "약관대로라고. 설명을 듣고 나니 맞는 말이라 더 억울했다."; } },
            { labelKo: "앱에서 약관을 찾아 읽는다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.5) { know(s, "economy", 1); return "깨알 같은 글씨 속에 답이 있었다. 경제 +1"; } men(s, -2); return "읽다가 눈이 감겼다. 정신 -2"; } },
            { labelKo: "그냥 넘긴다 (₩1,000)", cash: -1000,
              fx: function (s) { if (rand() < 0.3) { cash(s, -1000); return "다음 주에 또 빠졌다. -₩1,000"; } return "잊어버리기로 했다."; } }
          ] },
        { id: "ch1d_bank_3", card: "phone_scam", cooldown: 9, titleKo: "'대출 승인' 문자",
          descKo: function (s) { return "대기석에서 문자가 온다. '" + by(s, ["신용 무관 즉시 대출", "고객님 한도 상향 승인", "정부 지원 저금리 전환 대상자", "전세자금 특별 승인"]) + ". 아래 번호로 연락 주세요.' 하필 은행에서."; },
          choices: [
            { labelKo: "창구 직원에게 보여 준다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.7) { judg(s, 2); return "\"사기예요. 은행은 이렇게 안 보내요.\" 직원이 신고 방법까지 알려 줬다. 판단 +2"; } men(s, -3); return "직원도 확실히는 모르겠단다. 찜찜함만 남았다. 정신 -3"; } },
            { labelKo: "바로 지운다 (판단 +1)", judg: 1,
              fx: function (s) { if (rand() < 0.3) { men(s, -3); return "혹시 진짜였으면. 괜히 마음이 흔들렸다. 정신 -3"; } return "지우고 나니 개운했다."; } },
            { labelKo: "어떤 데인지 전화만 해 본다 (정신 -5)", men: -5,
              fx: function (s) { if (rand() < 0.5) { judg(s, 2); return "\"신분증 사진부터요.\" 그 말에 끊었다. 손에 땀이 났다. 판단 +2"; } setF(s, "c1d_scam_call"); return "말을 너무 잘했다. 끊고 나서도 번호가 머리에 남았다."; } }
          ] },
        { id: "ch1d_bank_4", card: "bank", cooldown: 11, titleKo: "ATM 앞 할머니",
          descKo: function (s) { return "할머니가 화면을 보며 \"이거 어떻게 하는 거유\" 한다. 뒤에 줄이 " + (rand() < 0.5 ? "길다." : "서너 명이다."); },
          choices: [
            { labelKo: "도와드린다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.6) { rep(1); men(s, 5); return "\"손주 같네.\" 사탕 두 개를 받았다. 평판 +1, 정신 +5"; } men(s, -3); return "뒤에서 \"빨리 좀요\" 했다. 둘 다 진땀을 뺐다. 정신 -3"; } },
            { labelKo: "직원을 불러 온다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.5) { rep(1); return "직원이 금방 와서 해결했다. 평판 +1"; } men(s, -2); return "직원이 오기 전에 할머니가 그냥 가 버렸다. 정신 -2"; } },
            { labelKo: "못 본 척한다 (정신 -3)", men: -3,
              fx: function (s) { if (rand() < 0.4) { return "누군가 대신 도와드렸다. 다행이면서 조금 부끄러웠다."; } men(s, -2); return "할머니 뒷모습이 오래 남았다. 정신 -2"; } }
          ] }
      ]
    },

    // ═══════════ 사무실 ═══════════
    office: {
      idle: ["불 꺼진 사무실 앞을 지나간다.", "엘리베이터 거울 속 내가 피곤해 보인다.", "로비 경비 아저씨가 고개만 까딱한다.", "회의실에서 누가 크게 웃었다.", "복사기 소리가 끝이 없다.", "자판기 앞에서 동전을 세다 말았다.", "퇴근하는 사람들이 한꺼번에 쏟아져 나온다."],
      action: { labelKo: "남아서 일을 더 한다 (AP 3, 체력 -10)", ap: 3, stam: -10,
        fx: function (s) { if (act(s) === 1 && !has(s, "c1_job_office")) { var n = rnd(15000, 25000); cash(s, n); return "건물 청소 보조로 일당을 받았다. +" + won(n); }
          if (rand() < 0.65) { var m = rnd(25000, 40000); cash(s, m); return "잔업 수당이 붙었다. +" + won(m); } rep(1); men(s, -3); return "수당은 다음 달 정산이라고 했다. 남은 건 눈도장뿐. 평판 +1, 정신 -3"; } },
      events: [
        { id: "ch1d_office_1", card: "office", cooldown: 8, titleKo: "부탁 하나",
          descKo: function (s) { if (!has(s, "c1_job_office") && act(s) <= 2) return "로비 청소를 마쳤는데 관리 아저씨가 3층 짐도 날라 줄 수 있냐고 묻는다.";
            return by(s, ["", "오 팀장이 \"이거 오늘 안에 되지?\" 하고 서류 뭉치를 놓고 간다.", "옆자리 후배가 엑셀 수식을 물어 온다. 내 일도 밀려 있다.", "오 팀장이 다음 주 발표를 맡아 줄 수 있냐고 슬쩍 묻는다."]) || "누가 부탁을 하나 들고 온다."; },
          choices: [
            { labelKo: "받아 준다 (AP 3, 체력 -8)", ap: 3, stam: -8,
              fx: function (s) { if (rand() < 0.55) { rep(2); return "\"덕분에 살았다.\" 그 말은 오래 기억될 거다. 평판 +2"; } men(s, -4); return "고맙단 말도 없이 하루가 갔다. 정신 -4"; } },
            { labelKo: "오늘은 어렵다고 한다 (정신 -3)", men: -3,
              fx: function (s) { if (rand() < 0.4) { rep(-1); return "표정이 굳는 게 보였다. 평판 -1"; } return "생각보다 아무렇지 않았다. 다음엔 덜 망설일 것 같다."; } },
            { labelKo: "반만 해 주겠다고 한다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.5) { judg(s, 1); return "선을 긋는 법을 조금 배웠다. 판단 +1"; } rep(-1); return "\"할 거면 다 하지.\" 어정쩡한 사람이 됐다. 평판 -1"; } }
          ] },
        { id: "ch1d_office_2", card: "food", cooldown: 6, titleKo: "점심값",
          descKo: function (s) { return "다들 국밥집 간다고 일어선다. 지갑엔 " + won(s.cash || 0) + ". " + (poor(s) ? "한 그릇이 크다." : season(s) + "이라 뜨끈한 게 당긴다."); },
          choices: [
            { labelKo: "같이 간다 (₩9,000, 체력 +10)", reqCash: 9000, cash: -9000, stam: 10,
              fx: function (s) { if (rand() < 0.5) { rep(1); men(s, 3); return "회사 돌아가는 얘기를 주워들었다. 평판 +1, 정신 +3"; } men(s, -2); return "이야기에 끼지 못하고 국만 먹었다. 정신 -2"; } },
            { labelKo: "삼각김밥으로 때운다 (₩2,000, 체력 +5)", reqCash: 2000, cash: -2000, stam: 5,
              fx: function (s) { if (rand() < 0.35) { men(s, -3); return "혼자 비상계단에서 먹었다. 정신 -3"; } return "남은 점심시간에 눈을 붙였다."; } },
            { labelKo: "굶고 일한다 (체력 -8)", stam: -8,
              fx: function (s) { if (rand() < 0.4) { men(s, -3); return "오후 내내 손이 떨렸다. 정신 -3"; } return "배는 고팠지만 돈은 남았다."; } }
          ] },
        { id: "ch1d_office_3", card: "office", cooldown: 10, titleKo: "내 실수",
          descKo: function (s) { return by(s, [
            "짐을 나르다 상자 모서리를 찍었다. 안에 뭐가 들었는지 모른다.",
            "보낸 자료에 숫자 하나가 틀렸다. 아직 아무도 모른다.",
            "회의 자료 날짜가 지난달로 나갔다. 방금 알았다.",
            "거래처 메일에 담당자 이름을 잘못 썼다."]); },
          choices: [
            { labelKo: "먼저 말한다 (정신 -4, 정직 +1)", men: -4, integ: 1,
              fx: function (s) { if (rand() < 0.6) { rep(1); return "\"말해 줘서 다행이야.\" 생각보다 쉽게 넘어갔다. 평판 +1"; } rep(-1); return "한숨 소리가 길었다. 그래도 숨기진 않았다. 평판 -1"; } },
            { labelKo: "조용히 고쳐 둔다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.6) { return "아무도 몰랐다. 등에 식은땀이 났다."; } integ(s, -1); rep(-2); return "나중에 들켰다. 처음부터 말할 걸. 평판 -2"; } },
            { labelKo: "그냥 둔다 (정직 -1)", integ: -1,
              fx: function (s) { if (rand() < 0.5) { return "넘어갔다. 그런데 계속 신경이 쓰인다."; } rep(-3); men(s, -4); return "일이 커져서 돌아왔다. 평판 -3, 정신 -4"; } }
          ] },
        { id: "ch1d_office_4", card: "study", cooldown: 13, titleKo: "퇴근 후 스터디",
          descKo: function (s) { return (has(s, "c1_job_office") ? "동료 몇이 " : "건물에서 일하는 사람들이 ") + "퇴근 후 회의실에서 " + by(s, ["엑셀 기초", "문서 정리법", "보고서 쓰기", "실무 회계"]) + " 스터디를 한다고 한다. 회비는 커피값 정도."; },
          choices: [
            { labelKo: "끼워 달라고 한다 (₩5,000, AP 3)", reqCash: 5000, cash: -5000, ap: 3,
              fx: function (s) { know(s, "it", 1); if (rand() < 0.5) { rep(1); return "모르는 걸 물어도 괜찮은 자리였다. IT +1, 평판 +1"; } men(s, -3); return "다들 나보다 빨랐다. 그래도 하나는 배웠다. IT +1, 정신 -3"; } },
            { labelKo: "오늘은 빠진다 (정신 -1)", men: -1,
              fx: function (s) { if (rand() < 0.3) { rep(-1); return "\"또 빠져?\" 소리를 들었다. 평판 -1"; } return "일찍 들어가 쉬었다."; } }
          ] }
      ]
    },

    // ═══════════ 시장 ═══════════
    market: {
      idle: ["떨이 채소 냄새가 난다.", "생선 가게 아저씨가 얼음을 깬다.", "\"세 개 오천 원!\" 소리가 골목을 채운다.", "붕어빵 냄새에 걸음이 느려졌다.", "할머니들이 콩나물 값을 두고 흥정 중이다.", "비닐봉지가 바람에 굴러간다.", "가게마다 라디오 채널이 다르다."],
      action: { labelKo: "떨이로 장을 본다 (₩5,000, AP 1, 체력 +12)", reqCash: 5000, cash: -5000, ap: 1, stam: 12,
        fx: function (s) { if (rand() < 0.25) { stam(s, -4); return "와서 보니 반은 물러 있었다. 체력 -4"; } return "며칠은 버틸 만큼 샀다."; } },
      events: [
        { id: "ch1d_market_1", card: "market", cooldown: 7, titleKo: "마감 떨이",
          descKo: function (s) { var a = act(s);
            if (a === 1) return "문 닫기 직전. 상자에 남은 시든 배춧잎을 주워 갈지 망설여진다.";
            if (a === 2) return "마감 떨이 시간. 퇴근길 지갑이 아주 조금은 두툼하다.";
            if (a === 3) return dating(s) ? "떨이 귤 한 봉지. 서윤이 귤 좋아한다고 했었다." : "떨이 사과 한 봉지. 엄마한테 보내면 좋겠다는 생각이 든다.";
            return "떨이 사과 한 봉지. 엄마 집 냉장고가 떠오른다."; },
          choices: [
            { labelKo: "떨이를 산다 (₩3,000)", reqCash: 3000, cash: -3000,
              fx: function (s) { if (act(s) >= 3) { if (rand() < 0.55) { men(s, 6); return "들고 가는 길이 가벼웠다. 줄 사람이 있다는 게. 정신 +6"; } return "반은 물러 있었다. 그래도 반은 멀쩡했다."; }
                if (rand() < 0.6) { stam(s, 10); return "며칠 반찬이 생겼다. 체력 +10"; } stam(s, 3); return "봉지 아래쪽은 다 물렀다. 체력 +3"; } },
            { labelKo: "버릴 거면 달라고 해 본다 (정신 -4)", men: -4,
              fx: function (s) { if (rand() < 0.55) { stam(s, 12); return "사장님이 한 봉지 가득 채워 줬다. \"내일도 와.\" 체력 +12"; } rep(-1); return "\"이건 내일 팔 거야.\" 얼굴이 화끈했다. 평판 -1"; } },
            { labelKo: "그냥 지나간다 (체력 -3)", stam: -3,
              fx: function (s) { if (rand() < 0.3) { men(s, -2); return "돌아오는 길에 계속 생각났다. 정신 -2"; } return "오늘은 참았다."; } }
          ] },
        { id: "ch1d_market_2", card: "market", cooldown: 8, titleKo: "짐 좀 들어 줘",
          descKo: function (s) { return "야채 가게 사장이 손짓한다. \"" + (act(s) === 1 ? "총각" : "젊은이") + ", 이거 트럭에서 좀 내려 줄래?\" 상자가 " + (rand() < 0.5 ? "열 개쯤." : "스무 개는 넘는다."); },
          choices: [
            { labelKo: "내려 준다 (AP 2, 체력 -10)", ap: 2, stam: -10,
              fx: function (s) { var r = rand(); if (r < 0.5) { var n = rnd(6000, 10000); cash(s, n); return "\"수고했어.\" 꼬깃한 지폐를 받았다. +" + won(n); } if (r < 0.8) { stam(s, 5); return "어묵 한 꼬치 얻어먹었다. 체력 +5"; } return "\"고마워!\" 그게 다였다."; } },
            { labelKo: "손사래 치고 간다 (정신 -2)", men: -2,
              fx: function (s) { if (rand() < 0.25) { rep(-1); return "\"요즘 젊은 사람들은.\" 등 뒤로 소리가 들렸다. 평판 -1"; } return "사장님은 금방 다른 사람을 불렀다."; } }
          ] },
        { id: "ch1d_market_3", card: "market", cooldown: 10, titleKo: "흥정",
          descKo: function (s) { return by(s, ["겨울 양말 묶음", "털장갑", dating(s) ? "목도리 (서윤 거)" : "목도리", "엄마 드릴 내복"]) + "이 ₩8,000. " + season(s) + "이라 손이 간다."; },
          choices: [
            { labelKo: "제값 주고 산다 (₩8,000)", reqCash: 8000, cash: -8000,
              fx: function (s) { if (rand() < 0.7) { men(s, 4); stam(s, 3); return "따뜻한 걸 손에 쥐니 마음도 풀렸다. 정신 +4"; } return "다음 골목에서 같은 걸 ₩6,000에 팔고 있었다."; } },
            { labelKo: "깎아 달라고 한다 (₩6,000, 정신 -3)", reqCash: 8000, cash: -6000, men: -3,
              fx: function (s) { if (rand() < 0.5) { men(s, 6); return "\"야무지네.\" 하나를 덤으로 얹어 줬다. 정신 +6"; } cash(s, -2000); return "\"안 팔아.\" 결국 제값에 샀다. -₩2,000 더"; } },
            { labelKo: "가게 상자 나르는 걸 거들고 하나 얻는다 (AP 2, 체력 -6)", ap: 2, stam: -6,
              fx: function (s) { if (rand() < 0.5) { men(s, 4); stam(s, 3); return "\"하나 가져가.\" 손이 금방 따뜻해졌다. 정신 +4"; } men(s, -2); return "상자만 날랐다. \"다음에 와.\" 사장님은 바빴다."; } },
            { labelKo: "안 산다 (체력 -4)", stam: -4,
              fx: function (s) { if (rand() < 0.4) { stam(s, -4); return "그날 밤 유독 추웠다. 체력 -4 더"; } return "있는 걸로 버티기로 했다."; } }
          ] },
        { id: "ch1d_market_4", card: "money", cooldown: 14, titleKo: "떨어진 지갑",
          descKo: function (s) { return "생선 가게 앞 바닥에 작은 동전 지갑이 떨어져 있다. 지폐가 몇 장 보인다. 사람들이 " + (rand() < 0.5 ? "바쁘게 지나간다." : "아무도 못 본 것 같다."); },
          choices: [
            { labelKo: "상인회 사무실에 맡긴다 (AP 2, 정직 +1)", ap: 2, integ: 1,
              fx: function (s) { if (rand() < 0.35) { cash(s, 10000); men(s, 3); return "주인 할머니가 찾아와 사례를 했다. 한사코 거절해도 쥐여 줬다. +₩10,000"; } men(s, 2); return "\"좋은 일 했네.\" 그걸로 끝. 정신 +2"; } },
            { labelKo: "주인을 쫓아가 본다 (AP 3, 체력 -5)", ap: 3, stam: -5,
              fx: function (s) { if (rand() < 0.5) { rep(2); men(s, 5); return "장바구니 든 아주머니가 맞았다. 시장에 소문이 났다. 평판 +2"; } return "못 찾았다. 결국 상인회에 맡겼다."; } },
            { labelKo: "주머니에 넣는다 (정직 -2)", integ: -2,
              fx: function (s) { if (rand() < 0.4) { rep(-4); men(s, -5); return "가게 사장이 봤다. \"그거 주웠지?\" 돌려주고 고개를 못 들었다. 평판 -4"; } cash(s, 12000); men(s, -4); return "+₩12,000. 그날 밤 잠이 잘 안 왔다. 정신 -4"; } }
          ] },
        { id: "ch1d_market_5", card: "market", cooldown: 9, titleKo: "노점 할머니",
          descKo: function (s) { return "나물 파는 할머니가 " + by(s, ["\"처음 보는 얼굴이네\" 한다.", "\"또 왔네\" 한다.", "\"요샌 얼굴이 좋아\" 한다.", "\"이사 가?\" 하고 묻는다."]) + " " + sky(); },
          choices: [
            { labelKo: "앉아서 말동무를 한다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.6) { men(s, 7); stam(s, 4); return "옛날 시장 얘기를 들었다. 나물 한 줌을 싸 줬다. 정신 +7"; } men(s, 2); return "같은 얘기를 세 번 들었다. 그래도 싫지 않았다."; } },
            { labelKo: "나물을 조금 산다 (₩2,000)", reqCash: 2000, cash: -2000,
              fx: function (s) { if (rand() < 0.5) { stam(s, 8); return "덤이 산만큼이었다. 체력 +8"; } stam(s, 4); return "무쳐 먹을 곳이 마땅찮았다. 체력 +4"; } },
            { labelKo: "고개만 꾸벅하고 지나간다", men: -1,
              fx: function (s) { return rand() < 0.5 ? "할머니가 \"밥은 먹고 다녀\" 하고 등 뒤에 말했다." : "할머니는 벌써 다른 손님과 얘기 중이었다."; } }
          ] }
      ]
    },

    // ═══════════ 고물상 ═══════════
    scrapyard: {
      idle: ["김 사장은 저울만 보고 있다.", "고철 더미 위에 까치가 앉았다.", "리어카 바퀴에 바람이 빠져 있다.", "라디오에서 고철 시세가 나온다.", "트럭이 압축한 캔 더미를 싣고 간다.", "철망에 장갑 한 짝이 걸려 있다."],
      action: { labelKo: "고물 분류를 거든다 (AP 3, 체력 -12, 위생 -6)", ap: 3, stam: -12, hyg: -6,
        fx: function (s) { var n = rnd(14000, 22000); cash(s, n); if (rand() < 0.2) { stam(s, -5); return "손바닥을 긁혔다. 일당 +" + won(n) + ", 체력 -5"; } return "김 사장이 말없이 일당을 셌다. +" + won(n); } },
      events: [
        { id: "ch1d_scrapyard_1", card: "invest", cooldown: 8, titleKo: "오늘 시세",
          descKo: function (s) { var up = rand() < 0.5; return "칠판에 적힌 오늘 시세. 구리 값이 어제보다 " + (up ? "조금 올랐다." : "조금 내렸다.") + " 김 사장은 \"내일은 몰라\" 한다."; },
          choices: [
            { labelKo: "모아 둔 걸 지금 판다 (AP 1)", ap: 1,
              fx: function (s) { var n = rnd(4000, 14000); cash(s, n); return rand() < 0.5 ? "저울 눈금이 생각보다 후했다. +" + won(n) : "다음 날 값이 올랐다는 소식을 들었다. 그래도 +" + won(n); } },
            { labelKo: "며칠 더 모아 본다 (정신 -2)", men: -2,
              fx: function (s) { if (rand() < 0.5) { setF(s, "c1d_scrap_held"); judg(s, 1); return "기다리는 것도 장사라고 했다. 판단 +1"; } return "쌓아 둔 고철이 비에 젖었다. 값이 떨어질 것 같다."; } },
            { labelKo: "시세 보는 법을 묻는다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.55) { know(s, "economy", 1); return "\"환율이랑 같이 봐.\" 처음 듣는 얘기였다. 경제 +1"; } men(s, -1); return "\"그걸 알면 내가 여기 있겠냐.\" 김 사장이 웃었다."; } }
          ] },
        { id: "ch1d_scrapyard_2", card: "work", cooldown: 7, titleKo: "골목 수거",
          descKo: function (s) { return "김 사장이 리어카를 턱으로 가리킨다. \"" + by(s, ["오늘 재활용 날이다.", "아파트 이사 나간 집 있대.", "연말이라 상자가 많을 거야.", "마지막으로 한 바퀴 돌래?"]) + "\" " + sky(); },
          choices: [
            { labelKo: "리어카 끌고 크게 돈다 (AP 4, 체력 -15)", ap: 4, stam: -15,
              fx: function (s) { var r = rand(); if (r < 0.45) { cash(s, 20000); return "이사 짐에서 구리선이 나왔다. +₩20,000"; } if (r < 0.8) { cash(s, 11000); return "평범한 하루. +₩11,000"; } cash(s, 3000); men(s, -3); return "다른 수거꾼이 먼저 쓸어 갔다. +₩3,000, 정신 -3"; } },
            { labelKo: "가까운 데만 돈다 (AP 2, 체력 -6)", ap: 2, stam: -6,
              fx: function (s) { var n = rnd(4000, 9000); cash(s, n); return "상자 몇 묶음. +" + won(n); } }
          ] },
        { id: "ch1d_scrapyard_3", card: "luck", cooldown: 12, titleKo: "쓸 만한 물건",
          descKo: function (s) { return "더미 속에 " + by(s, ["전기장판", "바퀴 달린 의자", "작은 책꽂이", "전기포트"]) + "이 멀쩡해 보인다. 김 사장이 \"오천 원\" 한다."; },
          choices: [
            { labelKo: "사서 쓴다 (₩5,000)", reqCash: 5000, cash: -5000,
              fx: function (s) { if (rand() < 0.6) { men(s, 6); stam(s, 4); return "제대로 작동했다. 살림이 하나 늘었다. 정신 +6"; } men(s, -3); return "써 보니 고장이었다. 김 사장은 \"고물상이잖아\" 했다. 정신 -3"; } },
            { labelKo: "고쳐서 팔아 본다 (AP 3, ₩5,000)", reqCash: 5000, cash: -5000, ap: 3,
              fx: function (s) { if (rand() < 0.45) { cash(s, 16000); know(s, "it", 1); return "영상 보고 선 하나 갈았더니 됐다. 중고로 팔았다. +₩16,000, IT +1"; } cash(s, -3000); return "부품값만 날렸다. -₩3,000"; } },
            // 돈이 없을 때도 고를 수 있는 길: 물건값만큼 몸으로 갚는다
            { labelKo: "물건값만큼 일해 주겠다고 한다 (AP 2, 체력 -8)", ap: 2, stam: -8, hyg: -4,
              fx: function (s) { if (rand() < 0.55) { men(s, 5); s.trust = s.trust || {}; s.trust.npc_scrap_boss = Math.min(100, (s.trust.npc_scrap_boss || 0) + 2); return "캔 더미를 한 시간 눌러 담았다. 김 사장이 턱짓으로 가져가라 했다. 정신 +5"; } men(s, -2); return "\"그건 벌써 누가 찜했어.\" 일만 하고 빈손. 김 사장이 보리차는 줬다."; } },
            { labelKo: "그냥 둔다 (정신 -1)", men: -1,
              fx: function (s) { if (rand() < 0.4) return "다음 날 보니 누가 가져갔다. 조금 아까웠다."; return "없어도 산다."; } }
          ] },
        { id: "ch1d_scrapyard_4", card: "people", cooldown: 9, titleKo: "김 사장의 보리차",
          descKo: function (s) { return by(s, [
            "김 사장이 말없이 보리차를 따라 준다. \"밥은?\"",
            "\"요새 일한다며. 여긴 왜 왔어.\" 김 사장이 보리차를 내민다.",
            "\"얼굴 폈네.\" 김 사장이 저울을 닦으며 말한다.",
            "\"떠날 사람 얼굴이다.\" 김 사장이 웃지도 않고 말한다."]); },
          choices: [
            { labelKo: "앉아서 이야기를 듣는다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.5) { judg(s, 1); men(s, 5); return "옛날 장사 얘기. 반은 자랑, 반은 교훈이었다. 판단 +1, 정신 +5"; } men(s, 2); return "같은 얘기를 또 들었다. 보리차는 따뜻했다."; } },
            { labelKo: "일손을 거든다 (AP 2, 체력 -8)", ap: 2, stam: -8,
              fx: function (s) { if (rand() < 0.55) { cash(s, 7000); return "\"받아 둬.\" 굳이 거절하지 않았다. +₩7,000"; } men(s, 3); return "\"됐어, 가.\" 돈 대신 잔소리를 들었다. 이상하게 괜찮았다."; } },
            { labelKo: "바쁘다고 일어선다 (정신 -2)", men: -2,
              fx: function (s) { if (rand() < 0.3) return "김 사장이 손만 들었다. 서운한 건지 아닌지 모르겠다."; return "\"그래, 가.\""; } }
          ] }
      ]
    },

    // ═══════════ 주민센터 ═══════════
    community: {
      idle: ["안내문을 몇 장 챙겼다.", "대기 번호 화면이 한참 안 바뀐다.", "게시판에 무료 강좌 포스터가 붙었다.", "정수기 물을 한 컵 마셨다.", "창구 직원이 전화 받느라 바쁘다.", "어르신 둘이 경로당 일정을 두고 티격태격한다."],
      action: { labelKo: "지원 제도를 상담받는다 (AP 3)", ap: 3,
        fx: function (s) { var r = rand(); if (r < 0.35) { stam(s, 15); return "식품 꾸러미를 받았다. 라면, 쌀, 통조림. 체력 +15"; } if (r < 0.7) { judg(s, 1); return "다음 달부터 신청할 수 있는 제도를 알았다. 판단 +1"; } men(s, -4); return "서류가 하나 모자랐다. 다시 와야 한다. 정신 -4"; } },
      events: [
        { id: "ch1d_community_1", card: "study", cooldown: 9, titleKo: "무료 강좌",
          descKo: function (s) { return "2층 강의실에서 '" + ["컴퓨터 기초", "생활 경제", "이력서 쓰기"][(s.day || 1) % 3] + "' 무료 강좌가 열린다. 자리는 " + (rand() < 0.5 ? "반쯤 비었다." : "거의 찼다."); },
          choices: [
            { labelKo: "듣는다 (AP 3)", ap: 3,
              fx: function (s) { var k = (s.day || 1) % 3; if (rand() < 0.3) { men(s, -2); return "히터가 너무 따뜻해서 반은 졸았다. 정신 -2"; }
                if (k === 0) { know(s, "it", 1); return "단축키 몇 개를 외웠다. IT +1"; } if (k === 1) { know(s, "economy", 1); return "고정비부터 줄이라는 말이 귀에 남았다. 경제 +1"; } judg(s, 1); return "강사가 내 이력서에 빨간 줄을 그어 줬다. 판단 +1"; } },
            { labelKo: "자료만 받아 간다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.4) { judg(s, 1); return "자기 전에 훑어봤다. 생각보다 쓸 만했다. 판단 +1"; } return "가방 속에 넣고 잊었다."; } }
          ] },
        { id: "ch1d_community_2", card: "community", cooldown: 12, titleKo: "봉사 일손",
          descKo: function (s) { return "직원이 묻는다. \"" + by(s, ["김장 나눔 일손이 모자라서요.", "연탄 나르기 하실 분 찾는데요.", "어르신 도시락 배달 한 바퀴만요.", "골목 눈 치우는 거 좀 도와주실 분?"]) + "\""; },
          choices: [
            { labelKo: "하루 거든다 (AP 4, 체력 -12, 평판 +2)", ap: 4, stam: -12, rep: 2,
              fx: function (s) { if (rand() < 0.5) { stam(s, 10); return "끝나고 다 같이 밥을 먹었다. 체력 +10"; } men(s, 4); return "허리가 뻐근했다. 그래도 뿌듯했다. 정신 +4"; } },
            { labelKo: "반나절만 돕는다 (AP 2, 체력 -5)", ap: 2, stam: -5,
              fx: function (s) { if (rand() < 0.5) { rep(1); return "\"그래도 와 줬네.\" 평판 +1"; } return "일이 한창일 때 빠져서 눈치가 보였다."; } },
            { labelKo: "사정이 있다고 한다 (정신 -2)", men: -2,
              fx: function (s) { if (rand() < 0.3) { men(s, -2); return "창밖으로 사람들이 오가는 게 보였다. 정신 -2"; } return "\"괜찮아요, 다음에요.\""; } }
          ] },
        { id: "ch1d_community_3", card: "people", cooldown: 10, titleKo: "서류 앞의 동수",
          when: function (s) { return has(s, "c1_met_dongsu"); },
          descKo: function (s) { return "동수가 대기석에서 서류를 노려보고 있다. " + by(s, ["\"형, 이거 뭐라고 쓰는 거야?\"", "\"사업자 등록이 이렇게 복잡해?\"", "\"전입 신고 하러 왔어. 나도 방 생겼다.\"", "\"형은 이사 언제 해?\""]); },
          choices: [
            { labelKo: "같이 봐 준다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.6) { judg(s, 1); men(s, 5); return "\"형 아니었으면 또 헛걸음했다.\" 판단 +1, 정신 +5"; } men(s, -2); return "둘 다 모르긴 마찬가지였다. 창구에 같이 물어봤다. 정신 -2"; } },
            { labelKo: "가는 길에 붕어빵을 산다 (₩2,000)", reqCash: 2000, cash: -2000,
              fx: function (s) { if (rand() < 0.4) { men(s, 8); return "\"다음엔 내가 산다.\" 동수가 우겼다. 정신 +8"; } men(s, 5); return "봉지째 나눠 먹으며 걸었다. 정신 +5"; } },
            { labelKo: "손만 흔들고 간다 (정신 -1)", men: -1,
              fx: function (s) { if (rand() < 0.3) return "동수 문자: '바빴구나 ㅋ' 조금 찔렸다."; return "동수도 손을 흔들었다."; } }
          ] },
        { id: "ch1d_community_4", card: "work", cooldown: 8, titleKo: "게시판 쪽지",
          descKo: function (s) { return "게시판에 손글씨 쪽지. '" + by(s, ["이삿짐 도와주실 분", "가게 정리 도와주실 분", "어르신 병원 동행", "창고 정리 하루"]) + ", 일당 ₩40,000.' 번호가 적혀 있다."; },
          choices: [
            { labelKo: "바로 전화한다 (AP 4, 체력 -15)", ap: 4, stam: -15,
              fx: function (s) { var r = rand(); if (r < 0.55) { cash(s, 40000); return "약속대로 받았다. 점심까지 얻어먹었다. +₩40,000"; } if (r < 0.8) { cash(s, 30000); men(s, -3); return "\"생각보다 일이 적었네.\" 만 원을 깎았다. +₩30,000"; } men(s, -4); return "가 보니 벌써 사람을 구했단다. 정신 -4"; } },
            { labelKo: "직원에게 먼저 물어본다 (AP 1, 판단 +1)", ap: 1, judg: 1,
              fx: function (s) { if (rand() < 0.5) { return "동네 사람이 붙인 거란다. 전화해 보니 이미 구했다."; } return "직원도 모르는 쪽지란다. 왠지 내키지 않아 그만뒀다."; } }
          ] }
      ]
    },

    // ═══════════ 병원 ═══════════
    hospital: {
      idle: ["대기실 의자에 잠깐 앉았다 나왔다.", "번호 부르는 소리가 멀게 들린다.", "소독약 냄새가 코를 찌른다.", "아기 우는 소리가 복도를 울린다.", "약국 앞에 처방전 든 사람들이 서 있다.", "엘리베이터에 휠체어가 먼저 탔다."],
      action: { labelKo: "간단한 진료를 받는다 (₩8,000, AP 2)", reqCash: 8000, cash: -8000, ap: 2, stam: 8, men: 2,
        fx: function (s) { var r = rand(); if (r < 0.3) return "\"영양이 부족해요.\" 처방은 잘 먹으라는 말뿐이었다."; if (r < 0.5) { men(s, -3); return "혈압이 좀 높게 나왔다. 괜히 신경 쓰인다. 정신 -3"; } men(s, 3); return "별일 없단다. 그 말에 어깨가 풀렸다. 정신 +3"; } },
      events: [
        { id: "ch1d_hospital_1", card: "health", cooldown: 10, titleKo: "감기 기운",
          descKo: function (s) { return season(s) + " 바람에 목이 칼칼하다. " + ((s.stamina || 0) < 40 ? "몸이 무겁다." : "아직은 버틸 만하다."); },
          choices: [
            { labelKo: "진료를 받는다 (₩6,000, AP 2, 체력 +10)", reqCash: 6000, cash: -6000, ap: 2, stam: 10,
              fx: function (s) { if (rand() < 0.7) return "주사 한 대에 약 사흘치. 금방 나을 거란다."; men(s, -3); return "약 먹고 하루 종일 몽롱했다. 정신 -3"; } },
            { labelKo: "약국 약만 산다 (₩3,000, 체력 +5)", reqCash: 3000, cash: -3000, stam: 5,
              fx: function (s) { if (rand() < 0.4) { stam(s, -8); return "안 들었다. 이틀을 앓았다. 체력 -8"; } return "자고 나니 좀 나았다."; } },
            { labelKo: "보건소 무료 진료 줄을 선다 (AP 4)", ap: 4,
              fx: function (s) { if (rand() < 0.6) { stam(s, 6); return "두 시간 기다려 약 이틀치를 받았다. 체력 +6"; } men(s, -3); return "내 앞에서 오전 접수가 끝났다. 정신 -3"; } },
            { labelKo: "물 많이 마시고 버틴다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.5) { stam(s, -12); return "밤새 열이 올랐다. 체력 -12"; } return "하룻밤 자고 나니 괜찮아졌다. 운이 좋았다."; } }
          ] },
        { id: "ch1d_hospital_2", card: "health", cooldown: 15, titleKo: "이가 시리다",
          descKo: function (s) { return "찬물 마실 때마다 어금니가 찌릿하다. 치과 간판이 " + (rand() < 0.5 ? "눈에 밟힌다." : "오늘따라 크게 보인다."); },
          choices: [
            { labelKo: "지금 치과에 간다 (₩25,000)", reqCash: 25000, cash: -25000,
              fx: function (s) { if (rand() < 0.6) { men(s, 4); setF(s, "c1d_tooth_ok"); return "작은 충치 하나. 금방 끝났다. 정신 +4"; } cash(s, -15000); return "\"다음 주에 한 번 더 오세요.\" 추가 -₩15,000"; } },
            { labelKo: "진통제로 버틴다 (₩3,000, 정신 -3)", reqCash: 3000, cash: -3000, men: -3,
              fx: function (s) { if (rand() < 0.4) { stam(s, -6); setF(s, "c1d_tooth_bad"); return "약 기운이 떨어지자 더 아팠다. 체력 -6"; } return "일단은 가라앉았다."; } },
            { labelKo: "보건소 구강 검진을 받는다 (AP 3)", ap: 3,
              fx: function (s) { if (rand() < 0.5) { men(s, 3); return "\"아직 초기예요. 단 거 줄이세요.\" 칫솔 하나를 받았다. 정신 +3"; } men(s, -3); setF(s, "c1d_tooth_bad"); return "\"치과 가셔야 해요.\" 종이 한 장만 받아 왔다. 정신 -3"; } },
            { labelKo: "소금물로 헹구고 참는다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.5) { men(s, -4); return "밤에 욱신거려서 잠을 설쳤다. 정신 -4"; } return "신기하게 좀 덜했다. 오래가진 않을 것 같다."; } }
          ] },
        { id: "ch1d_hospital_3", card: "people", cooldown: 9, titleKo: "대기실 옆자리",
          descKo: function (s) { return "옆자리 할아버지가 " + by(s, ["\"자네도 혼자 왔나\" 하고 묻는다.", "접수증을 보여 주며 \"이거 몇 번이야\" 한다.", "아내 수술이 길어진다며 시계만 본다.", "\"우리 아들도 자네만 해\" 하고 웃는다."]); },
          choices: [
            { labelKo: "말벗이 되어 드린다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.6) { men(s, 6); return "젊을 때 얘기를 들었다. 묘하게 힘이 났다. 정신 +6"; } men(s, -3); return "할아버지 걱정이 나한테 옮아왔다. 정신 -3"; } },
            { labelKo: "자판기 차를 뽑아 드린다 (₩1,000)", reqCash: 1000, cash: -1000,
              fx: function (s) { if (rand() < 0.5) { rep(1); men(s, 4); return "\"고맙네.\" 두 손으로 받으셨다. 평판 +1"; } men(s, 2); return "말없이 같이 마셨다."; } },
            { labelKo: "이어폰을 꽂고 순서를 기다린다",
              fx: function (s) { if (rand() < 0.5) { men(s, 2); return "노래 두 곡 만에 이름이 불렸다."; } men(s, -2); return "할아버지가 몇 번 더 말을 걸다 말았다. 괜히 마음에 걸렸다. 정신 -2"; } }
          ] },
        { id: "ch1d_hospital_4", card: "health", cooldown: 14, titleKo: "헌혈 버스",
          descKo: function (s) { return "병원 앞에 헌혈 버스가 섰다. '" + by(s, ["혈액이 부족합니다", "겨울철 혈액 수급 비상", "연말 나눔 헌혈", "새해 첫 헌혈"]) + "' 현수막이 펄럭인다."; },
          choices: [
            { labelKo: "헌혈한다 (AP 2, 체력 -10)", ap: 2, stam: -10,
              fx: function (s) { if (rand() < 0.3) { stam(s, 13); return "철분이 모자라 못 한다고 했다. 과자만 받아 나왔다. 기운은 남았다."; } rep(1); men(s, 6); hyg(s, 3); return "기념품으로 세면도구 세트를 받았다. 평판 +1, 정신 +6"; } },
            { labelKo: "다음에 한다 (정신 -1)", men: -1,
              fx: function (s) { if (rand() < 0.3) return "버스 창문에 앉은 사람들 얼굴이 편안해 보였다."; return "다음엔 하자고 생각했다."; } }
          ] }
      ]
    },

    // ═══════════ 도서관 ═══════════
    library: {
      idle: ["창가 자리는 벌써 찼다.", "책장 넘기는 소리만 들린다.", "콘센트 자리를 두고 눈치 싸움이 한창이다.", "신간 코너에 경제 책이 잔뜩 꽂혀 있다.", "열람실 히터가 웅웅거린다.", "사서가 반납 책을 수레에 싣는다.", "누가 엎드려 자고 있다."],
      action: { labelKo: "자리 잡고 공부한다 (AP 2, 체력 -4)", ap: 2, stam: -4,
        fx: function (s) { var r = rand(); if (r < 0.45) { know(s, "economy", 1); return "경제 책 한 장을 끝까지 읽었다. 경제 +1"; } if (r < 0.9) { know(s, "it", 1); return "공용 PC로 강의를 하나 들었다. IT +1"; } men(s, -2); return "같은 줄을 다섯 번 읽었다. 남은 게 없다. 정신 -2"; } },
      events: [
        { id: "ch1d_library_1", card: "library", cooldown: 9, titleKo: "책 한 권",
          descKo: function (s) { return "서가에서 " + by(s, ["'지금 당장 돈 버는 법' 같은 제목들이 눈에 걸린다.", "'신입의 업무 노트'라는 얇은 책을 집었다.", "'관계의 기술'을 집었다가 슬쩍 내려놨다.", "'처음 하는 방 계약'이라는 책이 눈에 띈다."]); },
          choices: [
            { labelKo: "앉아서 끝까지 읽는다 (AP 3)", ap: 3,
              fx: function (s) { if (rand() < 0.65) { if (act(s) === 4) { know(s, "economy", 1); judg(s, 1); return "등기부 보는 법을 처음 알았다. 경제 +1, 판단 +1"; } judg(s, 1); know(s, "economy", 1); return "한 줄은 건졌다. 판단 +1, 경제 +1"; } men(s, -2); return "다 읽고 나니 뻔한 얘기였다. 정신 -2"; } },
            { labelKo: "훑어만 본다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.4) { judg(s, 1); return "목차만 봐도 감이 왔다. 판단 +1"; } return "기억에 남는 게 없다."; } },
            { labelKo: "빌려 간다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.3) { men(s, -2); return "바빠서 못 읽고 연체됐다. 일주일 대출 정지. 정신 -2"; } know(s, "economy", 1); return "자기 전에 조금씩 읽었다. 경제 +1"; } }
          ] },
        { id: "ch1d_library_2", card: "tech", cooldown: 7, titleKo: "공용 PC 30분",
          descKo: function (s) { return "공용 PC 자리가 났다. 30분. " + (poor(s) ? "이력서를 고쳐야 하는데." : "할 일이 몇 개 떠오른다."); },
          choices: [
            { labelKo: "이력서를 고친다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.6) { judg(s, 1); return "경력 한 줄을 더 또렷하게 바꿨다. 판단 +1"; } men(s, -4); return "저장 안 하고 시간이 끝났다. 정신 -4"; } },
            { labelKo: "경제 뉴스를 읽는다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.65) { know(s, "economy", 1); return "금리 기사 하나를 끝까지 읽었다. 경제 +1"; } return "광고 기사만 이어서 눌렀다. 시간만 갔다."; } },
            { labelKo: "뒷사람에게 양보한다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.5) { men(s, 3); rep(1); return "\"감사합니다!\" 학생이 꾸벅했다. 정신 +3"; } men(s, -2); return "고맙단 말도 없었다. 정신 -2"; } }
          ] },
        { id: "ch1d_library_3", card: "library", cooldown: 12, titleKo: "사서의 부탁",
          descKo: function (s) { return "사서가 반납 수레를 밀다 멈춘다. \"" + by(s, ["혹시 시간 되면 이것 좀 꽂아 줄래요?", "어린이실 책 정리 좀 도와줄 수 있어요?", "행사 의자 좀 같이 옮겨 줄래요?", "자원봉사 확인서도 떼 드릴 수 있어요."]) + "\""; },
          choices: [
            { labelKo: "돕는다 (AP 3, 체력 -5)", ap: 3, stam: -5,
              fx: function (s) { if (rand() < 0.55) { rep(1); judg(s, 1); return "책 분류 번호 읽는 법을 배웠다. 평판 +1, 판단 +1"; } men(s, 2); return "끝나니 문 닫을 시간이었다. 공부는 못 했다."; } },
            { labelKo: "공부해야 한다고 한다 (정신 -1)", men: -1,
              fx: function (s) { if (rand() < 0.5) { know(s, "economy", 1); return "그 시간에 한 장 더 읽었다. 경제 +1"; } return "괜히 집중이 안 됐다."; } }
          ] },
        { id: "ch1d_library_4", card: "library", cooldown: 11, titleKo: "열람실 졸음",
          descKo: function (s) { return "히터 바람이 따뜻하다. 눈꺼풀이 내려온다. " + ((s.stamina || 0) < 40 ? "몸이 쉬자고 한다." : "아직 할 게 남았다."); },
          choices: [
            { labelKo: "엎드려 20분 잔다 (AP 1, 체력 +6)", ap: 1, stam: 6,
              fx: function (s) { if (rand() < 0.35) { men(s, -2); return "깨 보니 한 시간이 지나 있었다. 정신 -2"; } return "개운해졌다."; } },
            { labelKo: "찬물 세수하고 버틴다 (AP 2, 체력 -4)", ap: 2, stam: -4,
              fx: function (s) { if (rand() < 0.55) { know(s, rand() < 0.5 ? "economy" : "it", 1); return "졸음을 넘기니 한 챕터가 끝났다. 지식 +1"; } return "앉아는 있었는데 기억은 없다."; } }
          ] }
      ]
    },

    // ═══════════ 카페 ═══════════
    cafe: {
      idle: ["커피값이 아까워 창밖만 봤다.", "원두 가는 소리가 난다.", "노트북 불빛이 줄지어 있다.", "알바생이 \"주문하시겠어요?\" 하고 나를 본다.", "창문에 김이 서렸다.", "옆 테이블에서 면접 연습을 한다.", "케이크 진열장 앞에서 아이가 조른다."],
      action: { labelKo: "제일 싼 음료 시키고 오래 작업한다 (₩3,500, AP 3)", reqCash: 3500, cash: -3500, ap: 3,
        fx: function (s) { if (rand() < 0.25) { men(s, -3); return "와이파이가 자꾸 끊겼다. 반도 못 했다. 정신 -3"; } if (rand() < 0.5) { know(s, "it", 1); return "밀린 걸 꽤 쳐냈다. IT +1"; } know(s, "media", 1); return "글 하나를 다듬어 올렸다. 미디어 +1"; } },
      events: [
        { id: "ch1d_cafe_1", card: "cafe", cooldown: 7, titleKo: "세 시간째",
          descKo: function (s) { return "음료 한 잔으로 세 시간째. 알바생이 테이블을 " + (rand() < 0.5 ? "두 번째 닦고 간다." : "힐끗 본다."); },
          choices: [
            { labelKo: "하나 더 시킨다 (₩3,000)", reqCash: 3000, cash: -3000,
              fx: function (s) { if (rand() < 0.6) { men(s, 3); return "마음 편히 한 시간 더 앉았다. 정신 +3"; } return "두 잔째는 맛이 없었다."; } },
            { labelKo: "모른 척 버틴다 (정신 -4)", men: -4,
              fx: function (s) { if (rand() < 0.4) { rep(-1); return "\"자리 정리 좀 할게요.\" 결국 일어났다. 평판 -1"; } know(s, "it", 1); return "눈치는 보였지만 끝냈다. IT +1"; } },
            { labelKo: "짐 싸서 나간다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.3) { stam(s, -4); return "밖이 생각보다 추웠다. 체력 -4"; } return "도서관으로 옮겼다."; } }
          ] },
        { id: "ch1d_cafe_2", card: "cafe", cooldown: 10, titleKo: "'주말 알바 구함'",
          descKo: function (s) { return "계산대 옆에 손글씨 공고. '" + by(s, ["주말 마감 알바", "평일 오전 두 시간", "연말 시즌 단기", "새 학기 전 단기"]) + " 구함.' 사장님이 바빠 보인다."; },
          choices: [
            { labelKo: "물어본다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.4) { cash(s, 20000); stam(s, -8); return "\"지금 바로 반나절 가능?\" 대타로 뛰었다. +₩20,000, 체력 -8"; } men(s, -3); return "\"경력 있는 분만요.\" 정신 -3"; } },
            { labelKo: "번호만 적어 둔다 (정신 -1)", men: -1,
              fx: function (s) { if (rand() < 0.3) { setF(s, "c1d_cafe_number"); return "나중에 필요할지도 모른다."; } return "다음 날 공고가 사라졌다."; } }
          ] },
        { id: "ch1d_cafe_3", card: "cafe", cooldown: 13, titleKo: "두고 간 휴대폰",
          descKo: function (s) { return "옆자리에 충전기에 꽂힌 휴대폰이 남아 있다. 주인은 " + (rand() < 0.5 ? "보이지 않는다." : "아까 급하게 나갔다."); },
          choices: [
            { labelKo: "카운터에 맡긴다 (AP 1, 정직 +1)", ap: 1, integ: 1,
              fx: function (s) { if (rand() < 0.4) { men(s, 4); return "주인이 돌아와 음료 쿠폰을 놓고 갔다. 정신 +4"; } return "알바생이 고개만 끄덕였다."; } },
            { labelKo: "주인이 올 때까지 지킨다 (AP 3)", ap: 3,
              fx: function (s) { if (rand() < 0.6) { rep(2); men(s, 5); return "숨이 찬 대학생이 뛰어왔다. 몇 번이고 고개를 숙였다. 평판 +2"; } men(s, -2); return "끝내 안 왔다. 결국 맡기고 나왔다. 정신 -2"; } },
            { labelKo: "모른 척한다 (정신 -2)", men: -2,
              fx: function (s) { if (rand() < 0.4) return "누군가 카운터에 갖다 줬다. 조금 부끄러웠다."; return "나올 때까지 그 자리에 있었다."; } }
          ] },
        { id: "ch1d_cafe_4", card: "media", cooldown: 11, titleKo: "후기 이벤트",
          descKo: function (s) { return "'후기 남기면 음료 한 잔 무료.' 사장님이 직접 쓴 안내문이 붙어 있다. " + (act(s) >= 3 ? "글 쓰는 데는 좀 익숙해졌다." : "글 같은 건 써 본 적이 없다."); },
          choices: [
            { labelKo: "정성껏 쓴다 (AP 2)", ap: 2,
              fx: function (s) { know(s, "media", 1); if (rand() < 0.5) { stam(s, 4); men(s, 3); return "사장님이 좋아했다. 음료도 받았다. 미디어 +1"; } men(s, -3); return "'광고 같다'는 댓글이 달렸다. 미디어 +1, 정신 -3"; } },
            { labelKo: "한 줄만 쓴다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.5) { stam(s, 3); return "음료는 받았다."; } return "\"사진도 있어야 해요.\" 받지 못했다."; } }
          ] },
        { id: "ch1d_cafe_5", card: "cafe", cooldown: 9, titleKo: "창가 자리",
          when: function (s) { return dating(s); },
          descKo: function (s) { return "서윤에게서 문자. '" + (act(s) >= 4 ? "오늘도 그 카페? 나 이따 들를게." : "거기 그 창가 자리야? 사진 보내 줘.") + "' " + sky(); },
          choices: [
            { labelKo: "기다렸다 같이 마신다 (₩8,000, AP 2)", reqCash: 8000, cash: -8000, ap: 2,
              fx: function (s) { if (rand() < 0.65) { men(s, 9); return "별 얘기 안 했는데 시간이 금방 갔다. 정신 +9"; } men(s, 2); return "서윤이 피곤해 보였다. 일찍 헤어졌다. 정신 +2"; } },
            { labelKo: "사진만 보내고 일한다 (정신 -2)", men: -2,
              fx: function (s) { if (rand() < 0.5) { know(s, "it", 1); return "'열심히 해.' 답장을 보고 다시 화면을 봤다. IT +1"; } men(s, -2); return "'응.' 답장이 짧았다. 정신 -2"; } }
          ] }
      ]
    },

    // ═══════════ 일자리센터 ═══════════
    jobcenter: {
      idle: ["게시판엔 오늘도 비슷한 공고뿐이다.", "상담 대기 번호가 40번대다.", "구직 등록 안내 방송이 되풀이된다.", "'경력 무관' 글자에 눈이 먼저 간다.", "옆 사람이 이력서를 몇 번이고 고쳐 쓴다.", "새벽 인력 차 시간표가 붙어 있다."],
      action: { labelKo: "그날 일 하나를 받는다 (AP 4, 체력 -18)", ap: 4, stam: -18,
        fx: function (s) { var r = rand(); if (r < 0.6) { var n = rnd(35000, 45000); cash(s, n); return "하루를 꼬박 채웠다. +" + won(n); } if (r < 0.85) { cash(s, 20000); return "현장이 일찍 끝났다. 반나절치만. +₩20,000"; } cash(s, -2000); men(s, -4); return "자리가 없었다. 차비만 날렸다. -₩2,000, 정신 -4"; } },
      events: [
        { id: "ch1d_jobcenter_1", card: "interview", cooldown: 10, titleKo: "취업 상담",
          descKo: function (s) { return "상담사가 이름을 부른다. " + by(s, ["\"처음 오셨죠? 하고 싶은 일부터 볼까요.\"", "\"요즘 일은 어때요?\"", "\"이직 생각도 있으세요?\"", "\"앞으로 일 년 계획 세워 봐요.\""]); },
          choices: [
            { labelKo: "제대로 상담받는다 (AP 3)", ap: 3,
              fx: function (s) { var r = rand(); if (r < 0.45) { judg(s, 1); return "내가 잘하는 걸 처음 적어 봤다. 판단 +1"; } if (r < 0.75) { setF(s, "c1d_training_info"); know(s, "it", 1); return "직업훈련 과정 안내를 받았다. IT +1"; } men(s, -3); return "형식적인 질문만 오갔다. 정신 -3"; } },
            { labelKo: "자료만 받아 온다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.35) { judg(s, 1); return "자료 마지막 장에 쓸 만한 게 있었다. 판단 +1"; } return "공고 목록이 대부분 지난 거였다."; } }
          ] },
        { id: "ch1d_jobcenter_2", card: "scam", cooldown: 9, titleKo: "'하루 두 시간, 월 300'",
          descKo: function (s) { return "게시판 구석에 누가 붙인 전단. '" + by(s, ["초보 가능, 휴대폰만 있으면 됨", "재택, 서류 전달만", "통장 있으면 바로 시작", "투자 공부하며 부업"]) + ". 하루 두 시간, 월 300.' " + (poor(s) ? "자꾸 눈이 간다." : "눈살이 찌푸려진다."); },
          choices: [
            { labelKo: "번호로 연락해 본다 (정신 -3)", men: -3,
              fx: function (s) { if (rand() < 0.6) { judg(s, 2); return "\"통장 하나만 빌려주시면.\" 그 말에 끊었다. 판단 +2"; } men(s, -4); setF(s, "c1d_scam_call"); return "\"교육비 먼저요.\" 끊었지만 번호가 남았다. 정신 -4"; } },
            { labelKo: "직원에게 물어본다 (AP 2, 판단 +1)", ap: 2, judg: 1,
              fx: function (s) { if (rand() < 0.6) { rep(1); return "직원이 전단을 떼어 냈다. \"이런 거 보이면 알려 주세요.\" 평판 +1"; } return "\"아마 사기일 거예요.\" 아마라는 말이 걸렸다."; } },
            { labelKo: "못 본 척 지나간다 (정신 -1)", men: -1,
              fx: function (s) { if (rand() < 0.3) { men(s, -3); return "'저게 진짜면?' 밤에 한 번 더 생각났다. 정신 -3"; } return "잊어버렸다."; } }
          ] },
        { id: "ch1d_jobcenter_3", card: "interview", cooldown: 12, titleKo: "모의 면접",
          descKo: function (s) { return "소회의실에서 모의 면접을 한다. 지원자 몇이 정장 차림이다. 나는 " + (act(s) >= 3 ? "그나마 깔끔하다." : "후드티다."); },
          choices: [
            { labelKo: "앞에 나가 본다 (AP 3, 정신 -4)", ap: 3, men: -4,
              fx: function (s) { if (rand() < 0.55) { judg(s, 1); rep(1); men(s, 6); return "\"목소리가 좋네요.\" 처음 들어 본 칭찬이었다. 판단 +1"; } men(s, -3); return "자기소개에서 말이 꼬였다. 얼굴이 뜨거웠다. 정신 -3"; } },
            { labelKo: "뒤에서 듣기만 한다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.45) { judg(s, 1); return "남이 틀리는 걸 보니 내 답이 보였다. 판단 +1"; } return "다들 잘해서 기가 죽었다."; } }
          ] },
        { id: "ch1d_jobcenter_4", card: "work", cooldown: 11, titleKo: "동수의 제안",
          when: function (s) { return has(s, "c1_met_dongsu"); },
          descKo: function (s) { return "동수가 게시판 앞에서 손을 흔든다. \"형, " + by(s, ["내일 새벽 물류 일 같이 갈래?", "주말에 행사장 설치 있대.", "연말 택배 분류 하루만 같이 하자.", "마지막으로 한 탕 같이 뛰자. 일 말이야."]) + "\""; },
          choices: [
            { labelKo: "같이 간다 (AP 4, 체력 -15)", ap: 4, stam: -15,
              fx: function (s) { var r = rand(); if (r < 0.6) { cash(s, 40000); men(s, 4); return "둘이 하니 덜 힘들었다. 돌아오는 길에 컵라면. +₩40,000, 정신 +4"; } if (r < 0.85) { cash(s, 20000); return "동수가 발목을 삐끗해서 반나절만 했다. +₩20,000"; } men(s, -3); return "현장이 취소됐다. 새벽 공기만 마셨다. 정신 -3"; } },
            { labelKo: "이번엔 빠진다 (정신 -2)", men: -2,
              fx: function (s) { if (rand() < 0.35) return "\"그래, 다음에.\" 동수 목소리가 조금 처졌다."; return "\"알았어 형, 쉬어.\""; } }
          ] }
      ]
    },

    // ═══════════ 공원 ═══════════
    park: {
      idle: ["벤치에 앉아 사람들 걷는 걸 봤다.", "비둘기가 발치까지 왔다 갔다.", "운동기구에서 할아버지가 허리를 돌린다.", "빗자루로 낙엽 쓰는 소리가 난다.", "아이들이 미끄럼틀에서 소리를 지른다.", "산책로 가로등이 하나씩 켜진다.", "강아지가 냄새를 맡더니 그냥 지나갔다."],
      action: { labelKo: "한 바퀴 걷는다 (AP 2, 정신 +6, 체력 -3)", ap: 2, men: 6, stam: -3,
        fx: function (s) { if (rand() < 0.2) { stam(s, -4); return "바람이 너무 찼다. 손끝이 얼었다. 체력 -4"; } return "걷다 보니 머릿속이 정리됐다."; } },
      events: [
        { id: "ch1d_park_1", card: "park", cooldown: 8, titleKo: "벤치의 동수",
          when: function (s) { return has(s, "c1_met_dongsu"); },
          descKo: function (s) { return "동수가 늘 앉던 벤치에 있다. " + by(s, ["\"형, 오늘 밥 먹었어?\"", "\"형 요즘 바쁘더라.\"", "\"나 요즘 좀 괜찮아. 형은?\"", "\"우리 처음 여기서 만났잖아.\""]); },
          choices: [
            { labelKo: "옆에 앉아 수다를 떤다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.65) { men(s, 8); return "실없는 얘기에 한참 웃었다. 정신 +8"; } men(s, -4); return "동수 고민을 들었다. 해 줄 수 있는 게 없었다. 정신 -4"; } },
            { labelKo: "같이 운동기구를 탄다 (AP 2, 체력 -6)", ap: 2, stam: -6,
              fx: function (s) { if (rand() < 0.5) { men(s, 6); s.maxStamina = Math.min(130, (s.maxStamina || 100) + 1); return "누가 더 오래 매달리나 내기. 졌다. 최대 체력 +1, 정신 +6"; } stam(s, -4); return "다음 날 팔이 안 올라갔다. 체력 -4"; } },
            { labelKo: "바쁘다고 일어선다 (정신 -2)", men: -2,
              fx: function (s) { if (rand() < 0.3) return "\"형, 다음에 꼭.\" 뒤에서 소리쳤다."; return "동수가 손을 흔들었다."; } }
          ] },
        { id: "ch1d_park_2", card: "park", cooldown: 9, titleKo: "철봉 할아버지",
          descKo: function (s) { return "운동기구 앞 할아버지가 부른다. \"젊은이, 턱걸이 몇 개 해?\" " + sky(); },
          choices: [
            { labelKo: "해 본다 (AP 1, 체력 -8)", ap: 1, stam: -8,
              fx: function (s) { if (rand() < 0.5) { men(s, 6); rep(1); return "다섯 개. 할아버지가 박수를 쳤다. 정신 +6"; } men(s, -2); return "두 개에서 떨어졌다. \"매일 와.\" 정신 -2"; } },
            { labelKo: "웃으며 사양한다 (정신 -1)", men: -1,
              fx: function (s) { if (rand() < 0.4) return "할아버지가 열 개를 해 보였다. 할 말이 없었다."; return "\"다음엔 해 봐.\""; } }
          ] },
        { id: "ch1d_park_3", card: "market", cooldown: 12, titleKo: "주말 벼룩시장",
          descKo: function (s) { return "공원 입구에 돗자리 벼룩시장이 섰다. " + by(s, ["팔 게 있을까 가방을 뒤져 본다.", "작은 물건들이 싸게 나와 있다.", dating(s) ? "서윤이 좋아할 만한 머리핀이 보인다." : "엄마가 좋아할 만한 손거울이 보인다.", "이사 가면 쓸 물건들이 눈에 들어온다."]); },
          choices: [
            { labelKo: "내 물건을 내놓는다 (AP 3)", ap: 3,
              fx: function (s) { if (rand() < 0.6) { var n = rnd(3000, 15000); cash(s, n); return "생각보다 팔렸다. +" + won(n); } men(s, -3); return "하나도 못 팔았다. 손만 시렸다. 정신 -3"; } },
            { labelKo: "구경하다 하나 산다 (₩5,000)", reqCash: 5000, cash: -5000,
              fx: function (s) { if (rand() < 0.6) { men(s, 6); return "작은 물건 하나에 기분이 났다. 정신 +6"; } men(s, -2); return "집에 와서 보니 금이 가 있었다. 정신 -2"; } },
            { labelKo: "그냥 지나간다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.3) return "아까 그 물건이 자꾸 생각났다."; return "구경만으로 충분했다."; } }
          ] },
        { id: "ch1d_park_4", card: "pet", cooldown: 14, titleKo: "길 잃은 강아지",
          descKo: function (s) { return "목줄 끊긴 강아지가 벤치 밑에 웅크려 있다. 목걸이에 번호가 " + (rand() < 0.5 ? "반쯤 지워져 있다." : "적혀 있다."); },
          choices: [
            { labelKo: "주인을 찾아 준다 (AP 3)", ap: 3,
              fx: function (s) { if (rand() < 0.55) { rep(2); men(s, 7); return "울먹이는 아이와 엄마가 뛰어왔다. 평판 +2, 정신 +7"; } men(s, -2); return "끝내 못 찾았다. 구청에 연락하고 한참 서 있었다. 정신 -2"; } },
            { labelKo: "관리실에 알린다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.5) { men(s, 3); return "관리 아저씨가 방송을 했다. 금방 찾았다고 했다."; } return "\"알아서 할게요.\" 그 뒤는 모른다."; } },
            { labelKo: "지나친다 (정신 -3)", men: -3,
              fx: function (s) { if (rand() < 0.4) return "다른 사람이 안아 드는 게 보였다. 다행이었다."; return "눈빛이 오래 남았다."; } }
          ] },
        { id: "ch1d_park_5", card: "park", cooldown: 10, titleKo: "오래 앉아 있기",
          descKo: function (s) { return season(s) + " 공원 벤치. " + (low(s) ? "아무것도 하기 싫다. 일어날 힘도 없다." : by(s, ["오늘을 버틴 게 신기하다.", "일 생각이 떠나질 않는다.", "누군가와 같이 오고 싶어진다.", "여기도 곧 못 오겠구나 싶다."])); },
          choices: [
            { labelKo: "가만히 하늘만 본다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.55) { men(s, 8); return "구름이 지나가는 걸 끝까지 봤다. 정신 +8"; } men(s, 2); stam(s, -3); return "생각이 자꾸 돈 쪽으로 갔다. 몸만 식었다."; } },
            { labelKo: "휴대폰 메모에 계획을 쓴다 (AP 2)", ap: 2,
              fx: function (s) { if (rand() < 0.55) { judg(s, 1); return "할 일 세 줄. 그거면 됐다. 판단 +1"; } men(s, -3); return "계획이 너무 거창해서 오히려 숨이 막혔다. 정신 -3"; } },
            { labelKo: "엄마에게 사진을 보낸다 (AP 1)", ap: 1,
              fx: function (s) { if (rand() < 0.5) { men(s, 5); return "'예쁘네. 춥다 옷 따뜻하게.' 정신 +5"; } men(s, -2); return "읽음 표시만 떴다. 정신 -2"; } }
          ] }
      ]
    }
  };
})();
