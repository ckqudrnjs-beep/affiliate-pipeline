// 바닥부터 60일 인생 모드 2장 「서른둘, 이름값」 초안 — 결말 12개(CH2.endings 에 넣을 { id: 'c2end_…', priority, titleKo, card, when: function(s), epiKo }) = 묶음 5 × (잘됨·버팀) + 다시 바닥 + 합가.
// API 묶음 작업으로 만든 초안(BK 12/17). 게임에 연결하지 않음. 기획 docs/BOTTOM60_CH2_BRIEF.md, 검사 node tools/bottom60_lint.js --ch2 drafts/bottom60/ch2
var CH2 = (window.CH2 = window.CH2 || { events: [], endings: [] });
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
  var p = function (base, bonus) { return Math.max(0.1, Math.min(0.9, base + bonus)); };
  var kn = function (s, k) { return (s.knowledge && s.knowledge[k]) || 0; };
  var addKn = function (s, k, n) { s.knowledge = s.knowledge || {}; s.knowledge[k] = (s.knowledge[k] || 0) + n; };
  var debtOrPay = function (s, n) { var a = Math.min(s.cash || 0, n), d = n - a; cash(s, -a); if (d > 0) s.debt = (s.debt || 0) + d; return a > 0 ? ("-" + fmtKRW(a) + (d > 0 ? ", 빚 +" + fmtKRW(d) : "")) : ("빚 +" + fmtKRW(d)); };
  void has; void setF; void stam; void men; void hyg; void cash; void judg; void cred; void rep; void tr; void p; void kn; void addKn; void debtOrPay;

  CH2.endings.push(
    { id: 'c2end_floor_again', priority: 100, titleKo: '두 번째 바닥', card: 'street', when: function (s) { return s.housingId === 'street_box' || ((s.debt || 0) > (s.cash || 0) + 5000000 && (s.mental || 0) < 30); }, epiKo: function (s) { var a = s.housingId === 'street_box' ? '7년 전 그 지하도 계단이 낯설지 않아서 더 무서웠다.' : '방값 독촉 문자가 하루에 세 번 왔다.'; return '6월 말, 다시 짐이 가방 하나로 줄었다. ' + a + ' 숫자가 어디서 틀어졌는지는 안다. 이번엔 주민센터 번호표를 첫날 아침에 뽑을 줄도 안다. 바닥은 두 번째가 조금 덜 낯설다. 서른둘, 3장은 여기서 다시 센다.'; } },

    { id: 'c2end_together', priority: 90, titleKo: '상자 일곱 개', card: 'moving', when: function (s) { return (has(s, 'c2_a3_merge') && !has(s, 'c2_goal_name')) || (!has(s, 'c2_goal_keep') && !has(s, 'c2_f2_jump') && !has(s, 'c2_goal_name') && (s.housingId === 'goshiwon' || s.housingId === 'street_box') && (s.debt || 0) > (s.cash || 0)); }, epiKo: function (s) { if (has(s, 'c2_a3_merge')) return (has(s, 'c2_from_home') ? '엄마와 한 방에서 한 달 남짓 났다. ' : '형 집 작은방에서 한 달 남짓 났다. ') + '상자 일곱 개는 아직 다 풀지 않았다. 고정비 칸 하나가 통째로 지워지니 숨이 쉬어졌다. 대신 저녁마다 누가 몇 시에 들어오는지 서로 묻는다. 지는 게 아니라 고른 거라고, 형네 텔레비전 소리를 들으며 몇 번을 말했다. 3장은 가족 곁에서 시작한다.'.replace('형네 텔레비전 소리를 들으며', has(s, 'c2_from_home') ? '엄마 숨소리를 들으며' : '형네 텔레비전 소리를 들으며'); var who = has(s, 'c2_from_people') ? '형 집 작은방' : '엄마 집 내 옛 방'; return '6월 마지막 주말, 짐을 상자 일곱 개로 줄여 ' + who + '으로 옮겼다. 고정비 칸 하나가 통째로 지워지니 숨이 쉬어졌다. 대신 저녁마다 누가 몇 시에 들어오는지 서로 묻는다. 지는 게 아니라 고르는 거라고, 상자 테이프를 뜯으며 몇 번을 말했다. 3장은 가족 곁에서 시작한다.'; } },

    { id: 'c2end_floor_up', priority: 70, titleKo: '이자 날이 무섭지 않다', card: 'money', when: function (s) { return has(s, 'c2_from_floor') && has(s, 'c2_goal_name') && (s.debt || 0) <= (s.cash || 0) + 500000; }, epiKo: function (s) { var a = has(s, 'c1r_labor') ? '현장에서 굳은 손' : (has(s, 'c1r_skill') ? '스물다섯에 배운 기술' : '바닥에서 배운 버티는 법'); return '6월 마지막 날, 채무조정 안내문을 서랍에서 꺼내 처음으로 끝까지 읽었다. 남은 회차가 손가락으로 셀 만큼이다. ' + a + '이 결국 내 이름이 됐다. 서른둘, 아직 바닥이 보이는 자리지만 이번엔 내려다보는 쪽이다.'; } },

    { id: 'c2end_floor_hold', priority: 50, titleKo: '창문 앞의 빗소리', card: 'rain', when: function (s) { return has(s, 'c2_from_floor'); }, epiKo: function (s) { var d = (s.debt || 0) > 0 ? '빚은 아직 남았고 이자 날은 여전히 달력에 빨갛다.' : '빚은 겨우 끝났지만 통장은 여전히 얇다.'; var b = (s.stamina || 0) < 40 ? ' 허리는 아침마다 먼저 말을 건다.' : ' 몸은 그럭저럭 버텨 줬다.'; return '서른둘의 여름 앞. 고시원 창문으로 장맛비가 들이친다. ' + d + b + ' 내 이름 건 일은 아직 없다. 그래도 넉 달 동안 한 번도 바닥 밑으로는 안 내려갔다.'; } },

    { id: 'c2end_craft_up', priority: 70, titleKo: '내 상호가 찍힌 통장', card: 'work', when: function (s) { return has(s, 'c2_from_craft') && has(s, 'c2_goal_name') && ((has(s, 'c2_goal_keep') || has(s, 'c2_f2_jump')) || (s.credit || 0) >= 600); }, epiKo: function (s) { var a = has(s, 'c1r_labor') ? '반장 소리를 듣던 현장' : '처음 견적을 냈던 그 책상'; var b = (s.reputation || 0) >= 40 ? '소개로 오는 일이 광고보다 많아졌다.' : '아직은 소개보다 광고가 많다.'; return '첫 직원 월급을 내 손으로 넣은 날, 보내는 사람 칸에 처음으로 내 상호가 찍혔다. ' + a + '에서 7년. 못 받은 돈은 끝까지 받아 냈고, 끝내 못 받은 몇 건은 장부에 빨간 줄로 남겼다. ' + b + ' 서른둘, 이름값을 내가 정한다.'; } },

    { id: 'c2end_craft_hold', priority: 50, titleKo: '매달 다시 이기기', card: 'office', when: function (s) { return has(s, 'c2_from_craft'); }, epiKo: function (s) { var a = (s.debt || 0) > (s.cash || 0) ? '들어올 돈보다 나갈 돈이 늘 먼저 왔다.' : '통장은 겨우 숨을 쉰다.'; return '일은 있다. 내 일이다. 그런데 넉 달 내내 미수금 독촉 전화를 내가 걸었다. ' + a + ' 첫 직원 얘기는 3장으로 미뤘다. 작업장 불을 끄며 생각했다. 이긴 길이라도 매달 다시 이겨야 한다.'; } },

    { id: 'c2end_steady_up', priority: 70, titleKo: '결재란 맨 위', card: 'housing', when: function (s) { return has(s, 'c2_from_steady') && has(s, 'c2_goal_name') && ((has(s, 'c2_goal_keep') || has(s, 'c2_f2_jump')) || (s.credit || 0) >= 650); }, epiKo: function (s) { var a = (s.credit || 0) >= 600 ? '은행 창구 직원이 처음으로 먼저 상품을 권했다.' : '대출 상담 문턱은 아직 높다.'; return (has(s, 'c2_f2_jump') ? '6월 셋째 주, 넓어진 방 탁자에 새 명함 상자를 올렸다.' : has(s, 'c2_a3_merge') ? '6월 셋째 주, ' + (has(s, 'c2_from_home') ? '엄마와 같이 쓰는 방' : '형 집 작은방') + '에서 새 명함 상자를 열었다.' : (has(s, 'c2_steady_moved') || has(s, 'c2_a3_move')) ? '6월 셋째 주, 줄여 옮긴 방에서 새 명함 상자를 열었다.' : '6월 셋째 주, 부동산에서 전세 갱신 도장을 찍었다. 같은 날 새 명함이 나왔다.') + ' 7년 동안 남의 이름 아래 적히던 보고서 맨 위에 이제 내 이름이 있다. ' + a + ' 서른둘, 버티기만 한 게 아니었다.'; } },

    { id: 'c2end_steady_hold', priority: 50, titleKo: '비껴간 명단', card: 'bank', when: function (s) { return has(s, 'c2_from_steady') || !['floor', 'craft', 'people', 'home'].some(function (k) { return has(s, 'c2_from_' + k); }); }, epiKo: function (s) { var a = (s.mental || 0) < 40 ? '퇴근길 지하철에서 자주 눈을 감았다.' : '퇴근길에 공원 한 바퀴를 도는 버릇이 생겼다.'; return '구조조정 명단은 내 이름을 비껴갔다. 대신 옆자리 두 개가 비었다. ' + a + ' 월급은 지켰고 이름은 아직 남의 결재란 아래다. 서른둘, 버틴 것도 실력이라고 수첩에 적어 둔다.'; } },

    { id: 'c2end_people_up', priority: 70, titleKo: '간판 아래 작은 이름', card: 'people', when: function (s) { return has(s, 'c2_from_people') && has(s, 'c2_goal_keep') && (has(s, 'c2_goal_name') || (s.reputation || 0) >= 40); }, epiKo: function (s) { var a = (s.reputation || 0) >= 40 ? '부탁하던 사람이 이제 부탁받는 사람이 됐다.' : '갚을 사람 빚이 아직 남았지만 장부는 줄고 있다.'; return '동수 가게 두 번째 간판 아래 내 이름이 작게 들어갔다. 형은 어버이날 이후로 먼저 전화를 건다. ' + a + ' 서른둘, 사람이 내 집이었다.'; } },

    { id: 'c2end_people_hold', priority: 50, titleKo: '지운 번호는 없다', card: 'neighbor', when: function (s) { return has(s, 'c2_from_people'); }, epiKo: function (s) { var a = (s.debt || 0) > 0 ? '사람한테 빌린 돈은 아직 이름 옆에 적혀 있다.' : '빌린 돈은 다 갚았다. 빚진 마음은 아직이다.'; return '동수 가게 확장 얘기는 내년으로 미뤘다. 형 연락은 두 번 놓쳤고 한 번 받았다. ' + a + ' 내 이름 건 일은 못 했지만 전화번호부에서 지운 이름은 하나도 없다.'; } },

    { id: 'c2end_home_up', priority: 70, titleKo: '올라올 표를 먼저', card: 'parents', when: function (s) { return has(s, 'c2_from_home') && has(s, 'c2_goal_name') && ((has(s, 'c2_goal_keep') || has(s, 'c2_f2_jump')) || (s.cash || 0) > (s.debt || 0)); }, epiKo: function (s) { var a = (s.cash || 0) > (s.debt || 0) ? '약값은 이제 자동이체가 알아서 보낸다.' : '약값 이체 날은 아직 빠듯하다.'; return '어버이날에 엄마 약봉지를 직접 들고 내려갔다. 이번엔 다시 올라올 표를 미리 끊어 뒀다. ' + a + ' 서울에서 내 이름 건 일을 하나 얻었다. 엄마는 그걸 동네에 세 번 자랑했단다.'; } },

    { id: 'c2end_home_hold', priority: 50, titleKo: '약값은 한 번도 안 밀렸다', card: 'family', when: function (s) { return has(s, 'c2_from_home'); }, epiKo: function (s) { var a = (s.mental || 0) < 40 ? '전화 너머 엄마 목소리가 작아질 때마다 나도 작아졌다.' : '엄마는 통화 끝에 꼭 밥 먹었냐고 묻는다.'; return '엄마 약값은 한 달도 안 빼고 보냈다. 내 방은 여전히 고시원 한 칸이다. ' + a + ' 서울로 다시 올라온 게 맞았는지 아직 모른다. 다만 이번엔 도망쳐 온 게 아니다.'; } }
  );
})();
