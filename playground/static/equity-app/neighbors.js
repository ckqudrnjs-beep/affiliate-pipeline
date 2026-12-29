/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 엔진 2 · 이웃 시뮬레이션 — 동네 사람 스무 명이 각자 걱정을 안고 하루하루 산다.
// 사람(시드로 생성) × 성격 말투 × 걱정 × 걱정 단계 × 장소 = 같은 틀도 매번 다르게 읽힌다.
// game.js·life.js 뒤에 읽는다. 전역: state, rand(), mulberry(), addRep(), fmtKRW()
// 저장은 state.nb 에 바뀌는 값만: p[id] = [관계, 단계, 걱정, 표시, 도움, 떠남, 마지막 본 날, 빌려준 돈, 결판 난 날]
(function () {
  "use strict";

  // ───────── 기본 표 ─────────
  var PLACE_KO = { home: "집 근처", market: "시장", cafe: "카페", park: "공원", library: "도서관", community: "주민센터",
    hospital: "병원", jobcenter: "일자리센터", office: "사무실 건물", bank: "은행", scrapyard: "고물상" };
  var SCENE = {
    home: ["골목 어귀에서", "현관 앞 계단에서", "분리수거장 앞에서"],
    market: ["시장 골목에서", "떨이 채소 앞에서", "생선 가게 앞에서"],
    cafe: ["카페 구석 자리에서", "카페 계산대 앞에서", "창가 자리에서"],
    park: ["공원 벤치에서", "운동 기구 옆에서", "산책로에서"],
    library: ["도서관 열람실 앞에서", "정수기 앞에서", "휴게실 자판기 앞에서"],
    community: ["주민센터 대기 의자에서", "민원 창구 앞에서", "게시판 앞에서"],
    hospital: ["병원 대기실에서", "약국 앞에서", "수납 창구 앞에서"],
    jobcenter: ["일자리센터 게시판 앞에서", "상담 대기 줄에서", "출입문 옆에서"],
    office: ["사무실 건물 로비에서", "건물 뒤 쉼터에서", "엘리베이터 앞에서"],
    bank: ["번호표 기계 앞에서", "현금인출기 줄에서", "대기 의자에서"],
    scrapyard: ["고물상 저울 옆에서", "리어카 옆에서", "고물상 앞 골목에서"]
  };
  // 4R 비평 2: 첫 만남 첫 대사가 대답("네. 여기 살아요.")이었다 → 장소마다 먼저 거는 말·혼잣말
  var HI = {
    home: ["여기 새로 왔어요? 계단 셋째 칸 깨졌으니까 조심해요.", "아이고, 오늘 유난히 춥네.", "분리수거 날 바뀐 거 들었어요?"],
    market: ["이거 떨이래요. 같이 사면 더 깎아 준대요.", "시장도 요즘 사람이 없네.", "여기 처음 와요? 저 집 두부가 제일 싸요."],
    cafe: ["여기 콘센트 되는 자리예요? 아, 거기 쓰세요.", "커피값이 또 올랐네…", "여기 자주 와요? 처음 보는 것 같아서."],
    park: ["이 벤치 볕 잘 들죠? 앉아요.", "오늘 바람 차네.", "운동하러 나왔어요? 처음 보네요."],
    library: ["여기 정수기 뜨거운 물 안 나와요. 저쪽 거 쓰세요.", "자리 맡기 전쟁이네, 오늘도.", "처음 오셨어요? 열람실 카드는 저기서 만들어요."],
    community: ["번호표 뽑았어요? 저기 기계에서 뽑아야 해요.", "서류가 또 하나 모자라네…", "여기 처음이죠? 창구 3번이 제일 친절해요."],
    hospital: ["접수부터 해야 돼요. 저기 기계 보이죠?", "대기 사십 분이래. 휴…", "어디 아파서 왔어요? 얼굴이 하얗네."],
    jobcenter: ["오늘 일자리 새로 붙었어요. 저기 봐요.", "상담 줄이 왜 이렇게 길어…", "여기 처음이에요? 신청서는 저 책상에 있어요."],
    office: ["이 건물 엘리베이터 하나 고장이에요. 계단 쪽이 빨라요.", "점심 뭐 먹지…", "몇 층 가요? 처음 보는 얼굴이네."],
    bank: ["번호표 뽑으셨어요? 창구가 하나만 열렸대요.", "수수료가 또 붙었네…", "여기 처음 와요? 저 기계는 고장이에요."],
    scrapyard: ["오늘 구리값 좀 올랐대요.", "허리야… 오늘 많이도 실었네.", "리어카 처음 끌어요? 바퀴 바람부터 봐요."]
  };
  // 흔한 성은 자주, 드문 성은 가끔
  var SURN = ["김", "김", "김", "김", "이", "이", "이", "박", "박", "최", "최", "정", "정", "강", "조", "윤", "장", "임", "한", "오", "서", "신", "권", "황", "안", "송", "류", "홍", "전", "고", "문", "양", "손", "배", "백", "허"];
  var SURN2 = ["남", "심", "노", "하", "곽", "성", "차", "주", "우", "구", "민", "나", "진", "엄", "채", "원", "천", "방", "공", "현", "변", "염", "여", "추", "도", "석", "설", "마", "연", "표", "명", "반", "금", "옥", "육", "인", "맹", "탁", "국", "용"];
  var GIVEN = [
    { m: ["민준", "도윤", "지호", "현우", "준서", "승민", "태윤", "우진", "시우", "건우", "재원", "한결", "동하", "지훈", "성빈"],
      f: ["서연", "하은", "예린", "수빈", "유진", "채원", "다은", "소윤", "지아", "나연", "가람", "보미", "혜원", "아름", "슬기"] },
    { m: ["성훈", "동욱", "경수", "재호", "영태", "상철", "진우", "형준", "기철", "정호", "승철", "대현", "광수", "명진"],
      f: ["미경", "은정", "혜진", "지영", "선영", "현주", "수정", "미숙", "정아", "윤희", "경희", "은주", "미란", "선화"] },
    { m: ["영식", "덕수", "병철", "만석", "용철", "봉수", "춘식", "판석", "종구", "기남", "태식"],
      f: ["순자", "말순", "춘자", "옥순", "정자", "복희", "금순", "영자", "점례", "분이", "갑순"] }
  ];
  // [직업, 최소 나이, 최대 나이, 자주 있는 곳, 돌려줄 수 있는 것, 호칭]
  var JOBS = [
    ["편의점 점장", 35, 55, ["market", "home"], "lead", "점장"],
    ["택배 기사", 28, 52, ["park", "jobcenter"], "lead", ""],
    ["공시생", 22, 31, ["library", "cafe"], "tutor", ""],
    ["간호사", 24, 45, ["hospital", "cafe"], "check", ""],
    ["미용사", 25, 50, ["market", "home"], "cut", ""],
    ["경비원", 58, 72, ["community", "home"], "stuff", ""],
    ["대학생", 20, 24, ["library", "cafe"], "tutor", ""],
    ["식당 사장", 40, 62, ["market"], "food", "사장"],
    ["배달 라이더", 20, 38, ["cafe", "park"], "info", ""],
    ["은퇴한 선생님", 62, 76, ["park", "library"], "tutor", "선생님"],
    ["웹툰 지망생", 21, 30, ["cafe", "library"], "contact", ""],
    ["청소 노동자", 50, 68, ["office", "bank"], "stuff", ""],
    ["폐지 줍는 어르신", 68, 82, ["scrapyard", "park"], "stuff", ""],
    ["콜센터 상담원", 24, 40, ["office", "cafe"], "lead", ""],
    ["학원 강사", 27, 40, ["library", "cafe"], "tutor", ""],
    ["요양보호사", 45, 62, ["hospital", "community"], "check", ""],
    ["은행 창구 직원", 26, 40, ["bank"], "info", ""],
    ["일용직 목수", 35, 60, ["jobcenter", "scrapyard"], "lead", ""],
    ["취업 준비생", 24, 30, ["jobcenter", "library"], "contact", ""],
    ["꽃집 사장", 35, 55, ["market", "park"], "discount", "사장"],
    ["주민센터 주무관", 28, 45, ["community"], "info", ""],
    ["세탁소 사장", 45, 65, ["home", "market"], "discount", "사장"],
    ["물류센터 야간조", 25, 45, ["jobcenter", "home"], "lead", ""],
    ["반찬가게 사장", 45, 65, ["market"], "food", "사장"],
    ["피아노 학원 원장", 35, 55, ["community", "cafe"], "contact", "원장"],
    ["경리 사무원", 28, 45, ["office", "bank"], "info", ""]
  ];
  var TRAITS = ["다정함", "깐깐함", "수다쟁이", "무뚝뚝", "허세", "걱정많음", "근면", "느긋"];

  // ───────── 성격마다 말하는 법 ─────────
  var VOICE = {
    "다정함": { pre: ["밥은 먹고 다녀요? ", "얼굴이 좀 핼쑥하네. ", "추운데 고생 많죠. ", ""], post: [" 그쪽은 별일 없고요?", " 들어 줘서 고마워요.", " 우리 둘 다 힘내요.", ""],
      hi: ["어머, 새로 온 분이죠? 반가워요. 추운데 따뜻하게 입고 다녀요.", "이 동네 처음이에요? 모르는 거 있으면 아무 때나 물어봐요."] },
    "깐깐함": { pre: ["정확히 말할게요. ", "돌려 말 안 할게요. ", ""], post: [" 대충 넘어가는 건 싫어서요.", " 그게 순서죠.", " 계산은 확실히 해야죠."],
      hi: ["처음 보는 얼굴이네요. 몇 호 살아요? 쓰레기는 화요일, 금요일이에요.", "여기 줄 서는 순서 있어요. 알아 두세요."] },
    "수다쟁이": { pre: ["아 그거 알아요? 내가 말 안 하려고 했는데, ", "들어 봐요, 어제 시장에서 누굴 만났는데 그게 중요한 게 아니고, ", "아 맞다 맞다, 그 얘기 해야지. "],
      post: [" 아이고, 내가 또 말이 길었네.", " 근데 저기 반찬가게 또 값 올린 거 알아요? 아니 그건 그렇고.", " 아무튼 그래요, 하하. 어디까지 했더라?"],
      hi: ["어머 처음 보네! 몇 호 살아요? 이 동네 오래 살면 다 알게 돼요. 저기 세탁소 사장님은 말이죠…", "새로 왔구나! 이 동네 얘기는 나한테 물어봐요. 내가 모르는 집이 없어. 저 위 빌라 3층은…"] },
    "무뚝뚝": { pre: ["", "…"], post: ["", " 됐어요.", " 그뿐이에요."], short: true,
      hi: ["…새로 왔어요? 짐 많네.", "…문 앞에 짐 두면 안 돼요."] },
    "허세": { pre: ["뭐 별일 아닌데, ", "나니까 버티는 거지, ", "솔직히 나한텐 껌인데, "], post: [" 뭐, 금방 해결하지.", " 나 정도면 이 정도는 일도 아니야.", " 아는 사람이 많아서 괜찮아."],
      hi: ["이 동네는 내가 좀 알지. 궁금한 거 있으면 말해.", "나 여기 터줏대감이야. 얼굴 기억해 둬."] },
    "걱정많음": { pre: ["어떡하죠… ", "이거 괜찮은 걸까요? ", "말해도 되나 모르겠는데… "], post: [" 잘못되면 어쩌나 싶어서요.", " 밤에 자꾸 생각나요.", " 제가 너무 걱정이 많죠?"],
      hi: ["저… 여기 처음이시죠? 밤엔 이 골목 어두우니까 조심해요.", "안녕하세요… 혹시 제가 방해한 건 아니죠?"] },
    "근면": { pre: ["일 끝나고 잠깐 나왔어요. ", "손 놓고 있을 순 없어서 하는 말인데, ", ""], post: [" 그래도 해야죠.", " 내일도 일찍 나가요.", " 몸 움직이면 좀 낫더라고요."],
      hi: ["안녕하세요. 저 새벽에 나가서 얼굴 보기 힘들 거예요.", "처음 뵙네요. 일하다 잠깐 쉬는 중이에요."] },
    "느긋": { pre: ["뭐, ", "에이, ", "음, "], post: [" 어떻게든 되겠죠.", " 천천히 하죠 뭐.", " 너무 애쓰면 지쳐요."],
      hi: ["어, 안녕. 오늘 볕 좋네.", "새로 왔어요? 천천히 적응해요. 여기 나쁘지 않아요."] }
  };
  var SMALL = ["요즘 물가가 장난이 아니에요.", "오늘 바람이 세네요.", "저기 새로 생긴 가게 가 봤어요?", "주말에 눈 온대요.", "아침에 길이 꽁꽁 얼었더라고요.",
    "버스가 또 늦게 왔어요.", "난방비 고지서 보고 놀랐어요.", "골목 가로등이 또 나갔더라고요.", "요즘 해가 너무 빨리 져요."];

  // ───────── 걱정 21가지 · 단계별 한마디 ─────────
  // ok(나이, 직업) 맞는 사람만 그 걱정을 갖는다. ask = 그 걱정으로 하는 부탁 종류.
  var WORRIES = [
    { k: "exam", ko: "시험 준비", card: "exam", ask: ["study", "listen", "fix", "letter"], ok: function (a) { return a <= 35; },
      s0: ["시험이 석 달 남았어요.", "올해는 꼭 붙어야 하는데요."], s1: ["모의고사 점수가 또 떨어졌어요.", "책만 펴면 머리가 하얘져요."],
      s2: ["이번이 마지막이라고 집에 말해 버렸어요.", "시험이 코앞인데 한 과목이 통째로 비어요."],
      good: ["붙었어요. 진짜 붙었어요.", "합격자 명단에 제 이름이 있더라고요."], bad: ["떨어졌어요. 한 문제 차이래요.", "올해도 안 됐어요. 짐 싸서 내려갈까 봐요."] },
    { k: "shop", ko: "가게 매출", card: "money", ask: ["shift", "flyer", "fix", "queue"], ok: function (a, j) { return /사장|점장|원장/.test(j); },
      s0: ["요즘 손님이 반으로 줄었어요.", "건너편에 큰 가게가 생겼거든요."], s1: ["이번 달 월세를 겨우 맞췄어요.", "재료값이 또 올랐어요."],
      s2: ["다음 달까지 이러면 문 닫아야 해요.", "가게를 내놓을까 매일 고민해요."],
      good: ["단골이 다시 늘었어요. 숨 좀 쉬어요.", "입소문이 났는지 줄이 다 서요."], bad: ["가게 정리하기로 했어요.", "간판 내리는 날을 정했어요."] },
    { k: "parent", ko: "병든 부모", card: "health", ask: ["errand", "listen", "visit", "visit"], ok: function (a) { return a >= 24 && a <= 66; },
      s0: ["아버지가 요즘 기침을 오래 하세요.", "엄마가 자꾸 어지럽다고 하세요."], s1: ["검사 결과가 좀 안 좋대요.", "병원비가 생각보다 많이 나와요."],
      s2: ["입원하셨어요. 간병할 사람이 없어요.", "수술 날짜가 잡혔어요. 무섭네요."],
      good: ["퇴원하셨어요. 밥도 잘 드세요.", "수술이 잘 됐대요. 이제 좀 살 것 같아요."], bad: ["요양병원으로 모셨어요. 자주 못 가 봬요.", "상태가 더 나빠지셨어요. 제가 내려가야 할 것 같아요."] },
    { k: "move", ko: "이사", card: "moving", ask: ["carry", "search", "queue", "fix"], ok: function () { return true; },
      s0: ["집주인이 방을 빼 달래요.", "계약이 두 달 남았어요."], s1: ["보러 다닌 방이 다 비싸요.", "보증금이 모자라요."],
      s2: ["이사 날은 다가오는데 갈 데가 없어요.", "짐 쌀 상자부터 구해야 해요."],
      good: ["방 구했어요. 해가 잘 들어요.", "작아도 계약했어요. 내 이름으로요."], bad: ["일단 친척 집에 얹혀살기로 했어요.", "결국 더 먼 동네로 가요."] },
    { k: "debt", ko: "빚", card: "money", ask: ["lend", "paper", "queue", "letter"], ok: function (a) { return a >= 22; },
      s0: ["카드값을 돌려막고 있어요.", "빌린 돈 이자만 겨우 내요."], s1: ["독촉 전화가 하루에 몇 통씩 와요.", "이번 달 이자를 못 냈어요."],
      s2: ["채무 조정 서류를 알아보는데 너무 어려워요.", "통장이 막힐 수도 있대요."],
      good: ["채무 조정이 받아들여졌어요. 조금씩 갚으면 된대요.", "급한 불은 껐어요. 이제 갚기만 하면 돼요."], bad: ["결국 연체가 됐어요. 문자 오는 게 무서워요.", "더 빌려서 막았어요. 이게 맞나 싶어요."] },
    { k: "jobless", ko: "실직", card: "work", ask: ["search", "shift", "letter", "letter"], ok: function (a, j) { return a >= 24 && a <= 62 && !/사장|원장|생|지망/.test(j); },
      s0: ["회사가 어렵다는 말이 돌아요.", "계약이 연장될지 모르겠어요."], s1: ["다음 달부터 나오지 말래요.", "실업급여 신청하고 오는 길이에요."],
      s2: ["원서를 스무 군데 넣었는데 연락이 없어요.", "모아 둔 돈이 한 달 치밖에 안 남았어요."],
      good: ["다시 일 구했어요. 월요일부터 나가요.", "면접 붙었어요. 작은 데지만요."], bad: ["당분간 일용직 다니기로 했어요.", "고향 내려가서 일 알아보려고요."] },
    { k: "breakup", ko: "이별", card: "date", ask: ["listen", "carry", "visit", "cook"], ok: function (a) { return a <= 45; },
      s0: ["요즘 연락이 좀 뜸해요.", "만나면 자꾸 다퉈요."], s1: ["헤어지자는 말을 들었어요.", "짐을 정리해야 하는데 손이 안 가요."],
      s2: ["밥이 안 넘어가요.", "같이 다니던 길을 못 지나가겠어요."],
      good: ["이제 좀 괜찮아요. 혼자 밥도 잘 먹어요.", "다시 웃게 됐어요. 저도 신기해요."], bad: ["아직도 잠을 잘 못 자요.", "이 동네를 떠나야 잊힐 것 같아요."] },
    { k: "pet", ko: "반려동물", card: "pet", ask: ["pet", "errand", "visit", "pet"], ok: function () { return true; },
      s0: ["우리 강아지가 밥을 잘 안 먹어요.", "고양이가 요즘 자꾸 숨어요."], s1: ["병원에서 큰 병일 수도 있대요.", "약값이 한 달에 꽤 나가요."],
      s2: ["수술해야 한대요. 사흘 입원하고요.", "며칠 집을 비워야 하는데 맡길 데가 없어요."],
      good: ["다 나았어요. 다시 뛰어다녀요.", "수술 잘 끝났어요. 꼬리 흔드는 것 좀 보세요."], bad: ["강아지를 보냈어요. 집이 너무 조용해요.", "결국 시골 친척 집에 보냈어요."] },
    { k: "tuition", ko: "아이 학원비", card: "money", ask: ["study", "lend", "queue", "study"], ok: function (a) { return a >= 35 && a <= 55; },
      s0: ["애가 학원을 하나 더 다니고 싶대요.", "학원비 고지서가 또 왔어요."], s1: ["학원 하나는 끊어야 할 것 같아요.", "애가 친구들 다 다닌다고 울어요."],
      s2: ["애 수학을 봐줄 사람이 필요해요.", "이번 달 학원비를 못 냈어요."],
      good: ["애 성적이 올랐어요. 혼자서도 하네요.", "학원 대신 공부방을 찾았어요. 싸고 괜찮아요."], bad: ["학원 다 끊었어요. 애가 말을 안 해요.", "결국 카드로 냈어요. 다음 달이 걱정이에요."] },
    { k: "noise", ko: "층간소음", card: "housing", ask: ["paper", "listen", "fix", "letter"], ok: function () { return true; },
      s0: ["윗집이 밤마다 쿵쿵거려요.", "새벽에 뭘 끄는 소리가 나요."], s1: ["올라가서 말했는데 자기네 아니래요.", "잠을 못 자서 일하다 졸아요."],
      s2: ["관리실에 민원을 넣으려는데 확인서 써 줄 사람이 필요해요.", "이웃끼리 얼굴 붉히기 싫은데 한계예요."],
      good: ["윗집이랑 얘기가 잘 됐어요. 매트를 깔았대요.", "요즘은 조용해요. 미안하다고 떡도 받았어요."], bad: ["말다툼만 커졌어요. 엘리베이터 타기도 싫어요.", "제가 이사 가기로 했어요."] },
    { k: "switch", ko: "이직", card: "interview", ask: ["study", "shift", "letter", "letter"], ok: function (a, j) { return a >= 24 && a <= 50 && !/사장|생|지망|원장/.test(j); },
      s0: ["지금 일이 너무 안 맞아요.", "다른 데를 알아보고 있어요."], s1: ["면접 연락이 왔어요. 근데 회사 몰래 가야 해요.", "자기소개서가 안 써져요."],
      s2: ["최종 면접이에요. 그날 근무를 빼야 하는데요.", "붙으면 바로 다음 주부터래요."],
      good: ["옮겼어요. 월급도 조금 올랐어요.", "새 직장 괜찮아요. 사람들이 순해요."], bad: ["떨어졌어요. 그냥 다니기로 했어요.", "회사에 들켜서 분위기가 싸해요."] },
    { k: "scam", ko: "사기 피해", card: "phone_scam", ask: ["report", "paper", "phone", "report"], ok: function () { return true; },
      s0: ["중고 거래 돈을 보냈는데 물건이 안 와요.", "이상한 문자를 눌렀는데 괜찮겠죠?"], s1: ["판매자 연락이 끊겼어요.", "통장에서 모르는 돈이 빠져나갔어요."],
      s2: ["경찰서에 내려는데 서류를 뭘 써야 할지 모르겠어요.", "같은 사람한테 당한 사람이 열 명이 넘는대요."],
      good: ["돈 일부를 돌려받았어요.", "범인이 잡혔대요. 진짜 다행이에요."], bad: ["못 찾는대요. 그냥 잊으래요.", "돈은 못 받고 시간만 날렸어요."] },
    { k: "deposit", ko: "보증금", card: "legal", ask: ["paper", "report", "queue", "letter"], ok: function (a) { return a >= 22 && a <= 70; },
      s0: ["집주인이 보증금을 늦게 준대요.", "계약이 끝났는데 집주인이 연락을 안 받아요."], s1: ["다음 세입자를 구해야 준대요.", "보증금이 제 전 재산이에요."],
      s2: ["내용증명이라는 걸 보내야 한대요.", "법률 상담을 예약했는데 같이 가 줄 사람이 없어요."],
      good: ["보증금 다 받았어요. 손이 떨렸어요.", "집주인이 결국 돌려줬어요."], bad: ["반만 받았어요. 나머지는 기다리래요.", "소송까지 가야 한대요. 몇 달 걸린대요."] },
    { k: "back", ko: "허리 통증", card: "health", ask: ["shift", "errand", "visit", "fix"], ok: function (a) { return a >= 30; },
      s0: ["허리가 요즘 시큰해요.", "아침에 일어나면 몸이 안 펴져요."], s1: ["병원에서 디스크 초기래요.", "일하다 한 번 주저앉았어요."],
      s2: ["며칠은 누워 있으래요. 근데 일을 쉬면 안 돼요.", "주사 맞으러 다녀야 해요."],
      good: ["많이 나았어요. 운동도 다녀요.", "치료 받고 나니 살 것 같아요."], bad: ["결국 일을 줄였어요.", "좀 쉬어야 한대요. 수입이 반으로 줄어요."] },
    { k: "lonely", ko: "외로움", card: "people", ask: ["listen", "cook", "phone", "visit"], ok: function () { return true; },
      s0: ["주말엔 말 한마디 안 하고 지나가요.", "혼자 밥 먹는 게 익숙해졌어요."], s1: ["요즘 텔레비전하고만 얘기해요.", "전화 올 데가 없어요."],
      s2: ["명절에 갈 데가 없어요.", "아파도 부를 사람이 없더라고요."],
      good: ["복지관 모임에 나가기 시작했어요.", "요즘은 친구가 생겼어요. 같이 산책해요."], bad: ["요즘 밖에 잘 안 나가요.", "그냥 혼자가 편하다고 생각하기로 했어요."] },
    { k: "kidjob", ko: "자식 취업", card: "parents", ask: ["search", "study", "phone", "letter"], ok: function (a) { return a >= 48; },
      s0: ["아들이 졸업하고 집에만 있어요.", "딸이 취업 준비만 2년째예요."], s1: ["애가 방에서 안 나와요.", "애한테 한마디 했다가 크게 다퉜어요."],
      s2: ["젊은 사람이 애한테 얘기 좀 해 주면 좋겠어요.", "이력서라도 좀 봐줄 수 있어요?"],
      good: ["애가 취직했어요. 첫 월급으로 내복을 사 왔어요.", "애가 요즘 아침마다 나가요. 일 구했대요."], bad: ["애가 아예 말을 안 해요.", "애가 지방으로 내려갔어요. 연락이 뜸해요."] },
    { k: "wedding", ko: "결혼 준비", card: "wedding", ask: ["lend", "carry", "queue", "fix"], ok: function (a) { return a >= 26 && a <= 40; },
      s0: ["내년에 결혼하려고요. 근데 돈이 문제예요.", "양가 인사는 했어요."], s1: ["예식장 계약금이 생각보다 커요.", "신혼집을 못 구했어요."],
      s2: ["양가 의견이 달라서 매일 다퉈요.", "식을 미뤄야 할지도 몰라요."],
      good: ["날 잡았어요. 작게 하기로 했어요.", "식 잘 끝났어요. 다들 고마웠어요."], bad: ["식을 미뤘어요. 언제가 될지 몰라요.", "다시 생각해 보기로 했어요."] },
    { k: "grandkid", ko: "손주 돌봄", card: "parents", ask: ["babysit", "errand", "phone", "visit"], ok: function (a) { return a >= 58; },
      s0: ["딸네 손주를 제가 봐요.", "손주가 둘인데 허리가 남아나질 않아요."], s1: ["손주가 감기를 달고 살아요.", "딸이 야근이 늘어서 밤까지 봐요."],
      s2: ["제가 병원 가는 날 손주 봐줄 사람이 없어요.", "손주를 어린이집에 데려다줄 사람이 필요해요."],
      good: ["딸이 근무를 바꿨대요. 저도 좀 쉬어요.", "손주가 어린이집에 잘 적응했어요."], bad: ["제가 몸살이 났어요. 딸도 저도 지쳤어요.", "딸이 일을 그만뒀어요. 다들 기운이 없어요."] },
    { k: "redevelop", ko: "재개발 철거", card: "housing", ask: ["paper", "carry", "phone", "letter"], ok: function (a) { return a >= 40; },
      s0: ["이 골목이 재개발된대요.", "보상 얘기가 나오는데 다들 말이 달라요."], s1: ["이주하라는 공문이 왔어요.", "보상금으로는 어디도 못 가요."],
      s2: ["주민 서명을 받고 있어요. 같이 해 줄래요?", "설명회에 가야 하는데 말을 잘 못해서요."],
      good: ["보상 조건이 좋아졌어요. 다들 한숨 돌렸어요.", "근처 임대 주택에 들어가게 됐어요."], bad: ["결국 나가야 해요. 이 동네에서 30년 살았는데.", "보상금이 생각한 것의 반도 안 돼요."] },
    { k: "ged", ko: "늦깎이 공부", card: "study", ask: ["study", "listen", "phone", "study"], ok: function (a) { return a >= 40; },
      s0: ["검정고시 공부를 시작했어요. 이 나이에요.", "글씨가 눈에 잘 안 들어와요."], s1: ["수학을 하나도 모르겠어요.", "시험 접수를 해야 하는데 인터넷이 어려워요."],
      s2: ["시험이 다음 달이에요. 떨려서 잠이 안 와요.", "포기할까 봐요. 창피하기도 하고."],
      good: ["붙었어요. 졸업장 받으러 가요.", "합격 문자가 왔어요. 손주가 제일 좋아해요."], bad: ["떨어졌어요. 그래도 다시 해 보려고요.", "그만두기로 했어요. 눈이 너무 아파서요."] },
    { k: "bike", ko: "오토바이 할부", card: "money", ask: ["lend", "shift", "fix", "lend"], ok: function (a, j) { return /배달|택배/.test(j); },
      s0: ["오토바이 할부가 아직 1년 남았어요.", "배달 단가가 또 내렸어요."], s1: ["접촉 사고가 났어요. 다친 데는 없는데 수리비가요.", "오토바이가 자꾸 시동이 꺼져요."],
      s2: ["수리하는 동안 일을 못 해요.", "할부를 두 달 밀렸어요."],
      good: ["수리 끝났어요. 다시 달려요.", "할부 다 갚았어요. 이제 진짜 내 거예요."], bad: ["오토바이 팔았어요. 이제 걸어서 배달해요.", "빌린 오토바이로 일해요. 하루 대여료가 나가요."] }
  ];

  // ───────── 도우미 ─────────
  var B = 0, ST = 1, W = 2, F = 3, H = 4, G = 5, LS = 6, LO = 7, RD = 8;
  var MET = 1, KNOW = 2, HELPED = 4, PAY = 8, BADDONE = 16;
  function pick(R, a) { return a[Math.floor(R() * a.length)]; }
  function jong(w) { var c = (w || "").charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; }
  function jo(w, a, b) { return w + (jong(w) ? a : b); }
  function won(n) { return typeof fmtKRW === "function" ? fmtKRW(n) : "₩" + n; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function stam(s, n) { s.stamina = clamp((s.stamina || 0) + n, 0, s.maxStamina || 100); }
  function men(s, n) { s.mental = clamp((s.mental || 0) + n, 0, 100); }
  function hyg(s, n) { s.hygiene = clamp((s.hygiene || 0) + n, 0, 100); }
  function cash(s, n) { s.cash = Math.max(0, (s.cash || 0) + n); }
  function judg(s, n) { s.judgment = Math.max(0, (s.judgment || 0) + n); }
  function know(s, k, n) { s.knowledge = s.knowledge || {}; s.knowledge[k] = (s.knowledge[k] || 0) + n; }
  function cred(s, n) { s.credit = clamp((s.credit || 0) + n, 0, 1000); }
  function rep(n) { if (typeof addRep === "function") addRep(n); }
  function rr() { return typeof rand === "function" ? rand() : Math.random(); }
  function amt(a, b) { return Math.round((a + rr() * (b - a)) / 1000) * 1000; }
  function rng(s, a, b) { return mulberry((((s.seed || 1) * 7349) ^ (a * 104723) ^ (b * 2246822519)) >>> 0); }

  // ───────── 사람 만들기 (시드에서 매번 같은 사람이 나온다) ─────────
  var cache = { seed: null, list: [], names: {} };
  function genOne(seed, i) {
    var R = mulberry((((seed || 1) * 48271) ^ (i * 2654435761) ^ 0x5bd1e995) >>> 0);
    var nb = null;
    for (var t = 0; t < 40 && !nb; t++) {
      var job = pick(R, JOBS);
      var age = job[1] + Math.floor(R() * (job[2] - job[1] + 1));
      var g = R() < 0.5 ? "f" : "m";
      var gen = age >= 60 ? 2 : age >= 36 ? 1 : 0;
      var given = pick(R, GIVEN[gen][g]);
      var name = (R() < 0.85 ? pick(R, SURN) : pick(R, SURN2)) + given;
      if (cache.names[name] && t < 39) continue;
      var homes = job[3];
      var home = R() < 0.8 ? pick(R, homes) : pick(R, Object.keys(PLACE_KO));
      nb = { id: i, name: name, given: given, sur: name.slice(0, name.length - given.length), g: g, age: age, job: job[0], pay: job[4], title: job[5],
        trait: TRAITS[Math.floor(R() * TRAITS.length)], home: home, w0: pickWorry(R, age, job[0], -1) };
      // 부르는 이름(김 사장님, 지민 씨…)도 겹치지 않게
      if (cache.names["@" + call(nb)] && t < 39) { nb = null; continue; }
      cache.names[name] = 1; cache.names["@" + call(nb)] = 1;
    }
    return nb;
  }
  function pickWorry(R, age, job, not) {
    var ok = [];
    for (var i = 0; i < WORRIES.length; i++) if (i !== not && WORRIES[i].ok(age, job)) ok.push(i);
    return ok.length ? pick(R, ok) : 3;
  }
  function person(s, i) {
    if (cache.seed !== s.seed) { cache.seed = s.seed; cache.list = []; cache.names = {}; }
    while (cache.list.length <= i) cache.list.push(genOne(s.seed, cache.list.length));
    return cache.list[i];
  }
  // 부르는 말: 나이·직업에 따라
  function call(n) {
    // 사장·원장은 가게 이름을 붙인다(고물상 김 사장과 안 겹치게: '꽃집 김 사장님')
    if (n.title === "사장" || n.title === "원장") return n.job.slice(0, n.job.length - n.title.length) + n.sur + " " + n.title + "님";
    if (n.title) return n.sur + " " + n.title + (n.title === "선생님" ? "" : "님");
    if (n.age >= 60) return n.sur + (n.g === "f" ? " 할머니" : " 할아버지");
    if (n.age >= 40) return n.g === "f" ? n.sur + "씨 아주머니" : n.sur + "씨 아저씨";
    return n.given + " 씨";
  }
  function ageKo(a) { return a >= 70 ? "일흔 넘은" : a >= 60 ? "예순 넘은" : a >= 50 ? "쉰 줄의" : a >= 40 ? "마흔 줄의" : a >= 30 ? "서른 줄의" : a >= 25 ? "스물 후반의" : "스무 살 남짓한"; }
  function firstSentence(t) { var m = t.match(/^[^.?!]*[.?!]/); return m ? m[0] : t; }
  function say(R, n, core) {
    var v = VOICE[n.trait];
    var parts = [].concat(core);
    var c = parts.map(function (x) { return v.short ? firstSentence(x) : x; }).join(" ");
    return "\"" + pick(R, v.pre) + c + pick(R, v.post) + "\"";
  }
  function worryLine(R, n, rec, st) {
    var w = WORRIES[rec[W]];
    var s = st === undefined ? rec[ST] : st;
    return pick(R, s === 0 ? w.s0 : s === 1 ? w.s1 : s === 2 ? w.s2 : s === 3 ? w.good : w.bad);
  }

  // ───────── 저장 ─────────
  function rec(s, i) { return s.nb.p[i]; }
  function bump(s, i, d) {
    var r = rec(s, i);
    if (!r) return "";
    var b0 = r[B];
    r[B] = clamp(r[B] + d, 0, 5);
    if (d > 0) r[F] |= MET;
    var dd = r[B] - b0;
    return dd ? " (" + call(person(s, i)) + " 관계 " + (dd > 0 ? "+" : "") + dd + ")" : "";
  }
  function setF(s, i, bit) { var r = rec(s, i); if (r) r[F] |= bit; }
  function newRec(s, i, R) {
    var n = person(s, i);
    return [0, R() < 0.7 ? 0 : 1, n.w0, 0, 0, 0, -99, 0, 0];
  }
  function init(s) {
    if (s.nb && s.nb.p) return s.nb;
    var R = rng(s, 0, 11);
    s.nb = { v: 1, d: 0, k: 0, p: [] };
    for (var i = 0; i < 20; i++) s.nb.p.push(newRec(s, i, R));
    return s.nb;
  }
  function active(s) { var out = []; for (var i = 0; i < s.nb.p.length; i++) if (!s.nb.p[i][G]) out.push(i); return out; }
  function known(r) { return r[B] >= 1 || (r[F] & MET); }
  function C(label, eff, f) {
    var c = { labelKo: label };
    for (var k in eff) c[k] = eff[k];
    c.fx = function (s) { return f(s) || ""; };
    return c;
  }
  function evId(i, r, kind, s) { return "nb_" + i + "_" + r[ST] + "_" + kind + "_" + s.day; }
  function mkEv(s, i, kind, card, title, desc, choices, extra) {
    var e = { id: evId(i, rec(s, i), kind, s), minDay: 0, card: card, titleKo: title, descKo: desc, choices: choices, nb: i, nbKind: kind };
    if (extra) for (var k in extra) e[k] = extra[k];
    return e;
  }

  // ───────── 부탁 13가지 (걱정 단계에 묶인다) ─────────
  // 모든 선택에 값이 있다: 돕기는 AP·체력·돈, 거절은 관계·마음. 결과는 rand() 로 흔들린다.
  var ASK = {
    study: { t: ["같이 공부 좀 봐 줄래요", "한 시간만 같이 봐 줘요"], line: ["저녁에 한 시간만 같이 봐 줄 수 있어요?", "옆에서 좀 봐 줘요. 혼자 하니까 자꾸 막혀서요."],
      ch: function (s, i) { return [
        C("며칠 저녁을 내준다 (AP 3, 체력 -8)", { ap: 3, stam: -8 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++;
          if (rr() < 0.4) { judg(s, 1); return "가르치다 보니 나도 정리가 됐다. 판단 +1" + t; } men(s, -3); return "생각보다 진도가 안 나갔다. 둘 다 지쳤다. 정신 -3" + t; }),
        C("한 번만 봐 준다 (AP 1, 정신 -2)", { ap: 1, men: -2 }, function (s) { var t = bump(s, i, 1); if (rr() < 0.5) { setF(s, i, HELPED); rec(s, i)[H]++; return "막힌 데 하나는 풀렸다고 했다." + t; } return "\"그래도 고마워요.\" 표정은 그대로였다." + t; }),
        C("나도 자신 없다고 한다 (정신 -3)", { men: -3 }, function (s) { if (rr() < 0.5) return "\"그렇죠, 다들 바쁘죠.\" 웃으며 넘겼다."; return "괜히 물어봤다는 얼굴이었다." + bump(s, i, -1); })
      ]; } },
    shift: { t: ["하루만 대신 나가 줄 수 있어요?", "대타 좀 부탁해요"], line: ["그날 하루만 대신 일해 줄 수 있어요? 일당은 그대로 드릴게요.", "반나절만이라도 대신 서 줘요."],
      ch: function (s, i) { return [
        C("하루 대신 일한다 (AP 4, 체력 -15)", { ap: 4, stam: -15 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++; var c = amt(28000, 48000);
          if (rr() < 0.25) { c = Math.round(c / 2000) * 1000; cash(s, c); men(s, -5); return "처음 하는 일이라 실수했다. 일당 반만 " + won(c) + ". 정신 -5" + t; } cash(s, c); return "몸은 녹초. 그래도 일당 " + won(c) + "을 받았다." + t; }),
        C("반나절만 서 준다 (AP 2, 체력 -7)", { ap: 2, stam: -7 }, function (s) { var t = bump(s, i, 1); var c = amt(10000, 18000); cash(s, c); if (rr() < 0.5) { setF(s, i, HELPED); rec(s, i)[H]++; } return "반나절 일하고 " + won(c) + "." + t; }),
        C("그날은 안 된다고 한다 (정신 -2)", { men: -2 }, function (s) { if (rr() < 0.4) return "\"괜찮아요, 다른 사람 찾아볼게요.\""; return "전화를 끊는 목소리가 가라앉았다." + bump(s, i, -1); })
      ]; } },
    flyer: { t: ["가게 전단 좀 같이 돌려 줘요", "손님 좀 모아 줘요"], line: ["전단을 뽑았는데 돌릴 사람이 없어요.", "아는 사람들한테 우리 가게 얘기 좀 해 줘요."],
      ch: function (s, i) { return [
        C("전단을 돌린다 (AP 3, 체력 -12)", { ap: 3, stam: -12 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++;
          if (rr() < 0.5) { var c = amt(10000, 20000); cash(s, c); return "\"이거라도 받아요.\" 봉투에 " + won(c) + "." + t; } return "손이 꽁꽁 얼었다. 받는 사람은 열에 둘." + t; }),
        C("동네 게시판에 후기를 써 준다 (AP 1)", { ap: 1 }, function (s) { var t = bump(s, i, 1); if (rr() < 0.3) { rep(1); return "댓글이 몇 개 달렸다. 평판 +1" + t; } return "읽은 사람이 있긴 한지 모르겠다." + t; }),
        C("요즘 나도 바쁘다고 한다 (정신 -2)", { men: -2 }, function (s) { if (rr() < 0.5) return "\"그럼요, 그쪽도 살아야죠.\""; return "다음에 가게 앞을 지나기가 좀 머쓱해졌다." + bump(s, i, -1); })
      ]; } },
    errand: { t: ["병원에 같이 가 줄래요", "심부름 하나만 부탁해요"], line: ["혼자 가기가 좀 그래서요. 같이 가 줄 수 있어요?", "약만 대신 받아다 줄 수 있어요?"],
      ch: function (s, i) { return [
        C("같이 다녀온다 (AP 3, 체력 -6)", { ap: 3, stam: -6 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++;
          if (rr() < 0.35) { men(s, -4); return "대기만 네 시간이었다. 진이 빠졌다. 정신 -4" + t; } men(s, 3); return "돌아오는 길에 처음으로 웃는 걸 봤다. 정신 +3" + t; }),
        C("약만 대신 받아 온다 (AP 1, 체력 -2)", { ap: 1, stam: -2 }, function (s) { var t = bump(s, i, 1); if (rr() < 0.2) { cash(s, -3000); return "약값이 모자라 내 돈을 보탰다. -" + won(3000) + t; } return "봉투를 건네자 몇 번이나 고개를 숙였다." + t; }),
        C("요즘 시간이 없다고 한다 (정신 -2)", { men: -2 }, function (s) { if (rr() < 0.45) return "\"그래요, 혼자 가 볼게요.\""; return "혼자 버스 타는 뒷모습이 오래 남았다." + bump(s, i, -1); })
      ]; } },
    listen: { t: ["얘기 좀 들어 줄래요", "잠깐 앉았다 가요"], line: ["어디 말할 데가 없어서요. 잠깐만 들어 줘요.", "그냥 누구한테 털어놓고 싶었어요."],
      ch: function (s, i) { return [
        C("끝까지 들어 준다 (AP 2, 정신 -5)", { ap: 2, men: -5 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++;
          if (rr() < 0.4) { men(s, 6); return "듣다 보니 내 얘기도 조금 했다. 오히려 후련했다. 정신 +6" + t; } return "해가 질 때까지 들었다. 머리가 무거웠다." + t; }),
        C("따뜻한 차 한 잔 사며 잠깐 (₩2,500, AP 1)", { reqCash: 2500, cash: -2500, ap: 1 }, function (s) { var t = bump(s, i, 1); if (rr() < 0.5) { men(s, 2); return "차가 식기 전에 얘기가 끝났다. 정신 +2" + t; } return "말을 하다 말고 \"됐어요\" 하며 웃었다." + t; }),
        C("가 봐야 한다며 일어난다 (정신 -1)", { men: -1 }, function (s) { if (rr() < 0.5) return "\"아, 붙잡아서 미안해요.\""; return "뒤에서 한숨 소리가 들린 것 같았다." + bump(s, i, -1); })
      ]; } },
    carry: { t: ["짐 좀 같이 날라 줄래요", "손 좀 빌려줘요"], line: ["짐이 생각보다 많아요. 같이 좀 들어 줘요.", "상자 몇 개만 같이 옮겨 줘요."],
      ch: function (s, i) { return [
        C("하루 같이 나른다 (AP 4, 체력 -18)", { ap: 4, stam: -18 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++;
          if (rr() < 0.4) { var c = amt(15000, 25000); cash(s, c); return "\"밥값이라도.\" 손에 " + won(c) + "을 쥐여 줬다." + t; } if (rr() < 0.3) { stam(s, -6); return "허리를 삐끗했다. 체력 -6" + t; } return "다 옮기고 둘이 계단에 주저앉았다." + t; }),
        C("상자만 구해다 준다 (AP 1, 체력 -4)", { ap: 1, stam: -4 }, function (s) { return "시장을 돌아 상자 다섯 개를 구해 왔다." + bump(s, i, 1); }),
        C("허리가 안 좋다고 빠진다 (정신 -2)", { men: -2 }, function (s) { if (rr() < 0.5) return "\"아유, 몸 챙겨요.\""; return "핑계인 걸 아는 눈치였다." + bump(s, i, -1); })
      ]; } },
    search: { t: ["같이 좀 찾아봐 줄래요", "젊은 사람 눈으로 봐 줘요"], line: ["휴대폰으로 찾는 게 서툴러서요. 같이 좀 봐 줘요.", "이력서랑 공고 좀 같이 봐 줘요."],
      ch: function (s, i) { return [
        C("같이 앉아 하나씩 본다 (AP 2, 정신 -3)", { ap: 2, men: -3 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++;
          if (rr() < 0.45) { judg(s, 1); return "찾다 보니 내게 맞는 공고도 하나 보였다. 판단 +1" + t; } return "마땅한 게 없었다. 그래도 같이 찾았다는 게 남았다." + t; }),
        C("괜찮은 공고 몇 개만 보내 준다 (AP 1)", { ap: 1 }, function (s) { var t = bump(s, i, 1); if (rr() < 0.4) { setF(s, i, HELPED); rec(s, i)[H]++; return "그중 하나에 전화해 봤다고 했다." + t; } return "읽음 표시만 떴다." + t; }),
        C("나도 일 없다고 털어놓는다 (정신 -3)", { men: -3 }, function (s) { if (rr() < 0.35) { men(s, 5); return "둘이 같이 웃었다. 처지가 같으니 편했다. 정신 +5" + bump(s, i, 1); } return "어색한 침묵이 흘렀다."; })
      ]; } },
    lend: { t: ["돈 좀 빌려줄 수 있어요?", "급한데, 조금만요"], line: ["정말 미안한데, 조금만 빌려줄 수 있어요? 꼭 갚을게요.", "다음 달에 바로 갚을게요. 이번만요."],
      ch: function (s, i) { var r = rec(s, i); var a = (r[ST] >= 2 ? 50000 : 30000) * (/debt|wedding/.test(WORRIES[r[W]].k) ? 2 : 1); var h = a / 2; return [
        C("빌려준다 (" + won(a) + ")", { reqCash: a, cash: -a }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H] += 2; rec(s, i)[LO] += a;
          return "\"꼭 갚을게요.\" 몇 번을 말했다. 돌려받을지는 그 사람 사정에 달렸다." + t; }),
        C("반만 빌려준다 (" + won(h) + ")", { reqCash: h, cash: -h }, function (s) { var t = bump(s, i, 1); rec(s, i)[H]++; rec(s, i)[LO] += h; return "\"이것만 해도 어디예요.\"" + t; }),
        C("내 사정도 빠듯하다고 한다 (정신 -3)", { men: -3 }, function (s) { if (rr() < 0.4) return "\"아니에요, 제가 괜히 말했네요.\""; return "그 뒤로 눈을 잘 안 마주쳤다." + bump(s, i, -1); })
      ]; } },
    paper: { t: ["여기 이름 좀 써 줄래요", "확인서 한 장만요"], line: ["확인서에 증인으로 이름 하나만 써 주면 돼요.", "서명 받는 중이에요. 이웃 이름이 있어야 힘이 실린대요."],
      ch: function (s, i) { return [
        C("이름을 써 준다 (AP 1)", { ap: 1 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++;
          if (rr() < 0.2) { men(s, -5); return "며칠 뒤 확인 전화가 왔다. 한참 설명하느라 진땀을 뺐다. 정신 -5" + t; } return "\"덕분에 한 명 더 채웠어요.\"" + t; }),
        C("내용부터 같이 읽어 본다 (AP 2, 정신 -2)", { ap: 2, men: -2 }, function (s) { var t = bump(s, i, 1); if (rr() < 0.5) { judg(s, 1); setF(s, i, HELPED); rec(s, i)[H]++; return "고칠 문장을 하나 찾았다. 판단 +1" + t; } return "읽어 봐도 어려웠다. 결국 서명은 못 했다." + t; }),
        C("서류엔 이름 안 쓴다고 한다 (정신 -2)", { men: -2 }, function (s) { if (rr() < 0.5) { judg(s, 1); return "조심해서 나쁠 건 없다. 판단 +1"; } return "\"그렇게 안 봤는데.\" 서운한 기색이었다." + bump(s, i, -1); })
      ]; } },
    pet: { t: ["며칠만 맡아 줄 수 있어요?", "우리 애 좀 봐줘요"], line: ["사흘만 우리 애 좀 맡아 줘요. 사료는 챙겨 줄게요.", "산책만이라도 시켜 줄 수 있어요?"],
      ch: function (s, i) { return [
        C("며칠 맡는다 (AP 2, 체력 -5, 위생 -8)", { ap: 2, stam: -5, hyg: -8 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++;
          var x = rr(); if (x < 0.3) { cash(s, -8000); return "신발 한 짝을 물어뜯어 놨다. -" + won(8000) + t; } if (x < 0.7) { men(s, 6); return "밤마다 발치에서 잤다. 정이 들었다. 정신 +6" + t; } return "밤새 낑낑대서 잠을 설쳤다." + t; }),
        C("산책만 시켜 준다 (AP 1, 체력 -4)", { ap: 1, stam: -4 }, function (s) { var t = bump(s, i, 1); if (rr() < 0.5) { men(s, 3); return "찬 바람에 둘이 뛰었다. 기분이 좀 풀렸다. 정신 +3" + t; } return "목줄을 하도 당겨서 팔이 얼얼했다." + t; }),
        C("방이 좁아 못 맡는다 (정신 -2)", { men: -2 }, function (s) { if (rr() < 0.5) return "\"그렇죠, 다른 데 알아볼게요.\""; return "\"알겠어요.\" 대답이 짧았다." + bump(s, i, -1); })
      ]; } },
    report: { t: ["접수하는 것 좀 도와줘요", "어디다 말해야 할지 모르겠어요"], line: ["접수하러 같이 가 줄 수 있어요? 혼자 가면 말이 안 나올 것 같아요.", "접수 서류 쓰는 것 좀 봐 줘요."],
      ch: function (s, i) { return [
        C("같이 가서 접수를 돕는다 (AP 3, 체력 -5, 정신 -4)", { ap: 3, stam: -5, men: -4 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H] += 2;
          if (rr() < 0.5) { judg(s, 1); return "어떤 수법인지 듣고 나니 남 일 같지 않았다. 판단 +1" + t; } return "접수만 하는 데 반나절이 갔다." + t; }),
        C("신고 방법만 찾아 정리해 준다 (AP 1)", { ap: 1 }, function (s) { var t = bump(s, i, 1); if (rr() < 0.4) { setF(s, i, HELPED); rec(s, i)[H]++; return "정리해 준 대로 접수했다고 연락이 왔다." + t; } return "\"이걸 다 해야 해요?\" 한숨부터 쉬었다." + t; }),
        C("이런 건 잘 모른다고 한다 (정신 -2)", { men: -2 }, function (s) { if (rr() < 0.5) return "\"그렇죠, 저도 몰랐으니까 당했죠.\""; return "멋쩍게 돌아서는 어깨가 좁았다." + bump(s, i, -1); })
      ]; } },
    cook: { t: ["밥 같이 먹을래요?", "혼자 먹기 싫어서요"], line: ["찌개를 너무 많이 끓였어요. 같이 먹을래요? 반찬은 하나씩 가져오고요.", "혼자 먹으니 맛이 없어서요."],
      ch: function (s, i) { return [
        C("반찬 사 들고 간다 (₩6,000, AP 2)", { reqCash: 6000, cash: -6000, ap: 2 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++; stam(s, 10);
          if (rr() < 0.3) { men(s, -3); return "옛날 얘기가 길어져 밤이 늦었다. 체력 +10, 정신 -3" + t; } men(s, 4); return "오랜만에 사람이랑 밥을 먹었다. 체력 +10, 정신 +4" + t; }),
        C("잠깐 들러 국만 얻어먹는다 (AP 1)", { ap: 1 }, function (s) { var t = bump(s, i, 1); stam(s, 5); if (rr() < 0.4) return "\"다음엔 오래 있다 가요.\" 체력 +5" + t; return "숟가락 놓자마자 일어났다. 조금 미안했다. 체력 +5" + t; }),
        C("오늘은 약속이 있다고 한다 (정신 -1)", { men: -1 }, function (s) { if (rr() < 0.5) return "\"그럼 다음에.\""; return "다 식은 찌개 냄비가 생각났다." + bump(s, i, -1); })
      ]; } },
    phone: { t: ["휴대폰 좀 봐 줄래요", "이거 어떻게 해요?"], line: ["휴대폰으로 신청하라는데 어디를 눌러야 할지 모르겠어요.", "인증번호가 왔다는데 어디 있는지 모르겠어요."],
      ch: function (s, i) { return [
        C("처음부터 같이 해 준다 (AP 2, 정신 -3)", { ap: 2, men: -3 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++;
          if (rr() < 0.3) { men(s, -3); return "비밀번호를 세 번 틀려 잠겼다. 처음부터 다시. 정신 -3" + t; } return "\"이렇게 쉬운 거였어요?\" 메모지에 순서를 적어 줬다." + t; }),
        C("필요한 화면만 찾아 준다 (AP 1)", { ap: 1 }, function (s) { var t = bump(s, i, 1); if (rr() < 0.4) return "다음 날 또 물어보러 왔다. 그래도 표정은 밝았다." + t; return "\"아, 여기구나.\" 금방 끝났다." + t; }),
        C("주민센터에 물어보라고 한다 (정신 -1)", { men: -1 }, function (s) { if (rr() < 0.5) return "\"그래요, 거기 가 볼게요.\""; return "젊은 사람도 모르는구나, 하는 얼굴이었다." + bump(s, i, -1); })
      ]; } },
    letter: { t: ["글 좀 대신 써 줄래요", "이것 좀 읽어 봐 줘요"], line: ["제출할 글을 써야 하는데 한 줄도 못 썼어요. 좀 봐 줘요.", "제가 쓴 건데, 이상한 데 없나 봐 줘요."],
      ch: function (s, i) { return [
        C("밤새 같이 고쳐 쓴다 (AP 3, 체력 -8)", { ap: 3, stam: -8 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H] += 2;
          if (rr() < 0.45) { know(s, "media", 1); return "고치다 보니 글이 손에 붙었다. 미디어 +1" + t; } return "새벽에야 끝났다. 눈이 뻑뻑하다." + t; }),
        C("맞춤법만 봐 준다 (AP 1, 정신 -1)", { ap: 1, men: -1 }, function (s) { var t = bump(s, i, 1); if (rr() < 0.4) { setF(s, i, HELPED); rec(s, i)[H]++; return "고친 데가 많아 놀라는 눈치였다." + t; } return "\"내용은요?\" 그건 자신이 없었다." + t; }),
        C("글은 잘 못 쓴다고 한다 (정신 -2)", { men: -2 }, function (s) { if (rr() < 0.5) return "\"그렇죠, 쉽지 않죠.\""; return "꼬깃한 종이를 다시 접어 넣었다." + bump(s, i, -1); })
      ]; } },
    queue: { t: ["대신 좀 다녀와 줄래요", "서류 한 장만 떼 줘요"], line: ["창구가 낮에만 열어서요. 위임장 써 줄 테니 대신 다녀와 줄래요?", "번호표 뽑고 줄 좀 대신 서 줘요. 금방 올게요."],
      ch: function (s, i) { return [
        C("창구에 대신 다녀온다 (AP 2, 체력 -4)", { ap: 2, stam: -4 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++;
          if (rr() < 0.3) { men(s, -4); return "서류 하나가 빠졌다고 돌려보냈다. 헛걸음. 정신 -4" + t; } return "도장 찍힌 서류를 건넸다. 두 손으로 받았다." + t; }),
        C("줄만 잠깐 서 준다 (AP 1)", { ap: 1 }, function (s) { var t = bump(s, i, 1); if (rr() < 0.35) { men(s, -2); return "\"금방\"이 한 시간이었다. 정신 -2" + t; } return "번호가 불리기 직전에 돌아왔다." + t; }),
        C("남의 서류는 안 만진다고 한다 (정신 -1)", { men: -1 }, function (s) { if (rr() < 0.5) { judg(s, 1); return "맞는 말이긴 하다. 판단 +1"; } return "\"그냥 떼는 건데….\" 말끝이 흐려졌다." + bump(s, i, -1); })
      ]; } },
    fix: { t: ["이것 좀 고쳐 줄 수 있어요?", "손재주 있어요?"], line: ["이게 또 고장 났어요. 사람 부르면 돈이 나가서요.", "문이 안 닫혀요. 한번 봐 줄래요?"],
      ch: function (s, i) { return [
        C("공구 빌려 직접 고친다 (AP 2, 체력 -6)", { ap: 2, stam: -6 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++;
          var x = rr(); if (x < 0.3) { cash(s, -5000); return "부품 하나를 부러뜨렸다. 내 돈으로 샀다. -" + won(5000) + t; } if (x < 0.6) { judg(s, 1); return "영상 보며 따라 했더니 됐다. 판단 +1" + t; } return "그럭저럭 돌아간다. 언제 또 멈출지는 모른다." + t; }),
        C("고칠 데를 같이 알아봐 준다 (AP 1)", { ap: 1 }, function (s) { var t = bump(s, i, 1); if (rr() < 0.4) return "싼 수리점을 찾았다. 반값이라고 좋아했다." + t; return "다 비쌌다. 둘 다 한숨만 쉬었다." + t; }),
        C("괜히 손대면 더 망가진다고 한다 (정신 -1)", { men: -1 }, function (s) { if (rr() < 0.5) return "\"하긴, 그렇죠.\""; return "테이프로 칭칭 감아 둔 걸 다음에 봤다." + bump(s, i, -1); })
      ]; } },
    visit: { t: ["한번 들러 줄래요", "잠깐 얼굴 좀 보여 줘요"], line: ["요즘 집에 사람이 없어서요. 한번 들러 주면 좋겠어요.", "병원에 누워만 있으니 답답하대요. 같이 가 줄래요?"],
      ch: function (s, i) { return [
        C("귤 사 들고 찾아간다 (₩5,000, AP 2)", { reqCash: 5000, cash: -5000, ap: 2 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++;
          if (rr() < 0.5) { men(s, 4); return "귤 껍질 까며 한참 웃었다. 정신 +4" + t; } men(s, -3); return "생각보다 많이 야위어 있었다. 오는 길이 무거웠다. 정신 -3" + t; }),
        C("잠깐 들러 인사만 (AP 1)", { ap: 1 }, function (s) { return "문간에서 십 분. 그래도 반가워했다." + bump(s, i, 1); }),
        C("요즘 정신이 없다고 미룬다 (정신 -2)", { men: -2 }, function (s) { if (rr() < 0.45) return "\"그래요, 시간 날 때요.\""; return "그 '시간 날 때'는 오지 않았다." + bump(s, i, -1); })
      ]; } },
    babysit: { t: ["손주 좀 잠깐 봐줄래요", "두 시간만요"], line: ["병원 다녀오는 두 시간만 손주 좀 봐줘요.", "놀이터에서만 잠깐 같이 있어 줘요."],
      ch: function (s, i) { return [
        C("몇 시간 봐준다 (AP 3, 체력 -10)", { ap: 3, stam: -10 }, function (s) { var t = bump(s, i, 2); setF(s, i, HELPED); rec(s, i)[H]++;
          if (rr() < 0.5) { men(s, 5); return "종이접기로 학을 접어 줬다. 졸졸 따라다녔다. 정신 +5" + t; } men(s, -4); return "울음을 그치게 하느라 진땀을 뺐다. 정신 -4" + t; }),
        C("놀이터에서 잠깐만 (AP 1, 체력 -4)", { ap: 1, stam: -4 }, function (s) { return "그네를 백 번은 밀어 줬다." + bump(s, i, 1); }),
        C("아이 보는 건 자신 없다고 한다 (정신 -2)", { men: -2 }, function (s) { if (rr() < 0.5) return "\"그래요, 쉬운 일이 아니지.\""; return "손주 손을 잡고 천천히 돌아섰다." + bump(s, i, -1); })
      ]; } }
  };

  // ───────── 갚음: 걱정이 잘 풀린 이웃이 돌려주는 것 (직업마다 다르다) ─────────
  var PAY_T = {
    lead: { t: "일 하나 있는데", line: ["아는 데서 하루 일할 사람을 찾더라고요. 생각나서요.", "우리 쪽에 급하게 사람이 필요해요. 할래요?"] },
    food: { t: "밥 먹고 가요", line: ["그때 고마워서요. 오늘은 그냥 먹고 가요.", "반찬 좀 싸 놨어요. 가져가요."] },
    cut: { t: "머리 좀 다듬어 줄게요", line: ["그때 고마웠어요. 머리 좀 다듬어 줄게요, 공짜로.", "앉아 봐요. 십 분이면 돼요."] },
    check: { t: "몸은 괜찮아요?", line: ["얼굴색이 안 좋아요. 잠깐 혈압이라도 재 봐요.", "그때 고마웠어요. 어디 아픈 데 없어요?"] },
    tutor: { t: "이거 가져가요", line: ["제가 보던 책이에요. 필요할 것 같아서요.", "공부하는 요령 좀 알려 줄게요. 그때 신세 갚는 거예요."] },
    info: { t: "이런 거 알아요?", line: ["이런 지원 제도가 있는데, 그쪽 해당될 것 같아서요.", "창구에서 보니까 이런 게 새로 나왔더라고요."] },
    stuff: { t: "쓸 데 있으면 가져가요", line: ["안 쓰는 패딩이 있는데 가져갈래요?", "고물 좀 모아 놨어요. 팔면 몇 푼 될 거예요."] },
    discount: { t: "단골 해 줄게요", line: ["앞으로 우리 가게 오면 깎아 줄게요.", "그때 신세 진 거, 이걸로라도 갚을게요."] },
    contact: { t: "소개해 줄 사람이 있어요", line: ["아는 사람 하나 소개해 줄게요. 도움 될 거예요.", "제 친구가 사람을 찾더라고요. 연결해 줄까요?"] }
  };
  function payChoices(s, i, kind) {
    var later = C("다음에 받겠다고 한다 (정신 +1)", { men: 1 }, function (s) {
      // 두 번째 '다음에'는 약속을 흐지부지 끝낸다(매일 공짜 정신 +1 방지)
      s.nbLater = s.nbLater || {};
      if (s.nbLater[i] || rr() < 0.35) { delete s.nbLater[i]; rec(s, i)[F] &= ~PAY; return "그 뒤로 그 얘기는 다시 안 나왔다."; } s.nbLater[i] = 1; return "\"언제든 말해요.\" 약속은 남았다."; });
    // 반만 갚은 돈이 남아 있으면 PAY 를 남겨 다음 만남에 나머지를 갚게 한다
    var clearPay = function (s) { var rc = rec(s, i); if (!(rc[LO] > 0)) rc[F] &= ~PAY; };
    var no = C("마음만 받는다 (관계 +1, 정신 +2)", { men: 2 }, function (s) { clearPay(s); return "\"그래도 고마운 건 고마운 거예요.\"" + bump(s, i, 1); });
    var take = function (label, eff, f) { return C(label, eff, function (s) { clearPay(s); return f(s); }); };
    var m = {
      lead: take("내일 하루 나간다 (AP 3, 체력 -15)", { ap: 3, stam: -15 }, function (s) { var c = amt(45000, 75000); if (rr() < 0.25) { c = Math.round(c / 2000) * 1000; cash(s, c); return "일이 일찍 끝났다. 반나절 값 " + won(c) + "."; } cash(s, c); if (rr() < 0.3) { rep(1); return "일당 " + won(c) + ". \"다음에도 부를게요.\" 평판 +1"; } return "일당 " + won(c) + "."; }),
      food: take("밥 한 끼 얻어먹는다 (AP 1)", { ap: 1 }, function (s) { stam(s, 15); men(s, 4); if (rr() < 0.35) { stam(s, 5); return "남은 반찬까지 싸 줬다. 체력 +20, 정신 +4"; } return "뜨끈한 밥이었다. 체력 +15, 정신 +4"; }),
      cut: take("머리를 맡긴다 (AP 1)", { ap: 1 }, function (s) { hyg(s, 15); if (rr() < 0.25) { men(s, -3); return "생각보다 짧게 잘렸다. 위생 +15, 정신 -3"; } rep(1); return "사람이 달라 보인대요. 위생 +15, 평판 +1"; }),
      check: take("한번 봐 달라고 한다 (AP 1)", { ap: 1 }, function (s) { stam(s, 10); if (rr() < 0.3) { men(s, -3); return "혈압이 높대요. 병원 한번 가 보래요. 체력 +10, 정신 -3"; } men(s, 2); return "파스랑 비타민을 챙겨 줬다. 체력 +10, 정신 +2"; }),
      tutor: take("요령을 배운다 (AP 2, 체력 -4)", { ap: 2, stam: -4 }, function (s) { if (rr() < 0.5) { judg(s, 1); know(s, "economy", 1); return "가계부 쓰는 법부터 다시 배웠다. 판단 +1, 경제 +1"; } know(s, "it", 1); return "엑셀 단축키 몇 개를 배웠다. IT +1"; }),
      info: take("같이 서류를 넣는다 (AP 2, 정신 -3)", { ap: 2, men: -3 }, function (s) { if (rr() < 0.55) { var c = amt(50000, 100000); cash(s, c); return "생활 지원금 " + won(c) + "이 나왔다."; } judg(s, 1); return "아쉽게 대상이 아니었다. 그래도 제도는 알게 됐다. 판단 +1"; }),
      stuff: take("받아서 쓸 건 쓰고 팔 건 판다 (AP 2, 체력 -6)", { ap: 2, stam: -6 }, function (s) { if (rr() < 0.5) { var c = amt(8000, 25000); cash(s, c); return "고물상에서 " + won(c) + "을 받았다."; } stam(s, 8); hyg(s, 5); return "두툼한 패딩이 생겼다. 체력 +8, 위생 +5"; }),
      discount: take("오늘 장을 거기서 본다 (₩5,000, AP 1)", { reqCash: 5000, cash: -5000, ap: 1 }, function (s) { stam(s, 12); men(s, 3); if (rr() < 0.4) { cash(s, 3000); return "덤까지 얹어 줬다. 체력 +12, 정신 +3, 거스름 " + won(3000); } return "값을 반은 깎아 줬다. 체력 +12, 정신 +3"; }),
      contact: take("소개를 받는다 (AP 2, 정신 -2)", { ap: 2, men: -2 }, function (s) { if (rr() < 0.5) { rep(2); cred(s, 5); return "말이 잘 통했다. 연락처가 하나 늘었다. 평판 +2, 신용 +5"; } return "어색하게 인사만 하고 끝났다."; })
    };
    return [m[kind], later, no];
  }

  // ───────── 장면 만들기 ─────────
  function sceneOf(R, pid) { return pick(R, SCENE[pid] || SCENE.home); }

  function evMeet(s, i, pid, R) {
    var n = person(s, i), r = rec(s, i);
    var title = pick(R, ["처음 보는 얼굴", "낯선 이웃", jo(n.job, "이라고 했다", "라고 했다")]);
    // 감독관 1회 4번: 성격 대사·장소 대사 반반(무뚝뚝도). 집 밖에선 '몇 호'·'동네' 같은 집 근처 대사 빼기.
    // 장소 대사 둘째 줄은 혼잣말 → 앞말을 '중얼거린다'로
    var hiP = HI[pid] || HI.home;
    var hiT = VOICE[n.trait].hi.filter(function (l) { return pid === "home" || !/몇 호|동네|새로 왔|새로 온|문 앞|골목/.test(l); });
    var line = (hiT.length && R() < 0.5) ? pick(R, hiT) : pick(R, hiP);
    var solo = line === hiP[1];
    var desc = sceneOf(R, pid) + " " + jo(ageKo(n.age) + " " + n.job, "이", "가") + (solo ? " 혼자 중얼거린다." : " 말을 건다.") + "\n\"" + line + "\"";
    return mkEv(s, i, "meet", "people", title, desc, [
      C("먼저 이름을 말하고 인사한다 (AP 1)", { ap: 1 }, function (s) { setF(s, i, MET); var t = bump(s, i, 1);
        if (rr() < 0.35) { setF(s, i, KNOW); return n.name + ". " + n.job + ". 묻지도 않았는데 " + WORRIES[r[W]].ko + " 얘기까지 꺼냈다." + t; } return n.name + ". 이름을 기억해 두었다." + t; }),
      C("서서 한참 얘기한다 (AP 2, 정신 -2)", { ap: 2, men: -2 }, function (s) { setF(s, i, MET | KNOW); var t = bump(s, i, rr() < 0.3 ? 2 : 1);
        return n.name + ". 요즘 " + WORRIES[r[W]].ko + " 때문에 걱정이 많다고 했다." + t; }),
      C("가볍게 목례만 한다", {}, function (s) { setF(s, i, MET); if (rr() < 0.25) return "다음 날 먼저 인사를 받아 줬다. 이름이 " + n.name + "라고 했다." + bump(s, i, 1); return "\"네.\" 서로 고개만 까딱했다. 아직은 남이다."; })
    ]);
  }
  function evTalk(s, i, pid, R) {
    var n = person(s, i), r = rec(s, i), w = WORRIES[r[W]];
    var title = pick(R, [call(n) + "의 속사정", "요즘 어때요?", call(n) + ", 안색이 안 좋다"]);
    var desc = sceneOf(R, pid) + " " + jo(call(n), "을", "를") + " 만났다. " + pick(R, ["말끝이 자꾸 흐려진다.", "휴대폰만 들여다보고 있다.", "평소랑 표정이 다르다.", "한숨부터 쉰다."]) + "\n" + say(R, n, worryLine(R, n, r));
    return mkEv(s, i, "talk", w.card, title, desc, [
      C("끝까지 들어 준다 (AP 1, 정신 -3)", { ap: 1, men: -3 }, function (s) { setF(s, i, KNOW); var t = bump(s, i, 1); if (rr() < 0.3) { men(s, 4); return "얘기가 끝나자 둘 다 조금 가벼워졌다. 정신 +4" + t; } return w.ko + " 얘기. 쉽게 끝날 일은 아니었다." + t; }),
      C("가볍게 맞장구친다 (정신 -1)", { men: -1 }, function (s) { setF(s, i, KNOW); if (rr() < 0.5) return "\"맞아요, 그렇죠.\" 그 정도로도 고마워했다." + bump(s, i, 1); return "대충 듣는 걸 알아챈 눈치였다."; }),
      C("화제를 날씨로 돌린다", {}, function (s) { setF(s, i, KNOW); if (rr() < 0.35) return "\"아, 그렇죠. 춥죠.\" 말문을 닫았다." + bump(s, i, -1); return "날씨 얘기로 웃고 헤어졌다. 걱정은 그대로 남았을 것이다."; })
    ]);
  }
  function evChat(s, i, pid, R) {
    var n = person(s, i), r = rec(s, i);
    var core = R() < 0.5 && (r[F] & KNOW) ? worryLine(R, n, r) : pick(R, SMALL);
    var title = pick(R, ["또 만났네요", jo(call(n), "과", "와") + " 잠깐", "동네 사람"]);
    var desc = sceneOf(R, pid) + " " + jo(call(n), "이", "가") + " 손을 든다.\n" + say(R, n, core);
    var chatty = n.trait === "수다쟁이";
    return mkEv(s, i, "chat", "people", title, desc, [
      C("서서 수다를 떤다 (AP 1)", { ap: 1 }, function (s) { if (rr() < (chatty ? 0.4 : 0.6)) { men(s, 3); return "웃다 보니 시간이 갔다. 정신 +3" + bump(s, i, 1); } men(s, -3); return chatty ? "한 시간째 남의 집 얘기다. 진이 빠졌다. 정신 -3" : "말이 자꾸 끊겼다. 피곤했다. 정신 -3"; }),
      C("따뜻한 음료를 하나 건넨다 (₩2,000)", { reqCash: 2000, cash: -2000 }, function (s) { if (rr() < 0.5) return "\"어머, 뭘 이런 걸.\"" + bump(s, i, 1); return "\"전 이거 안 마시는데.\" 머쓱하게 웃었다."; }),
      C("인사만 하고 지나간다", {}, function (s) { if (r[B] >= 2 && rr() < 0.3) return "\"바쁜가 보네.\" 뒤에서 작게 들렸다." + bump(s, i, -1); return "손만 흔들고 지나갔다."; })
    ]);
  }
  function evAsk(s, i, pid, R) {
    var n = person(s, i), r = rec(s, i), w = WORRIES[r[W]];
    // 1단계는 ask[0]/ask[2], 2단계는 ask[1]/ask[3] 중 하나
    var kind = r[ST] >= 2 ? (R() < 0.55 ? w.ask[1] : w.ask[3]) : (R() < 0.55 ? w.ask[0] : w.ask[2]);
    var a = ASK[kind];
    var desc = sceneOf(R, pid) + " " + jo(call(n), "이", "가") + " 기다렸다는 듯 다가온다.\n" + say(R, n, [worryLine(R, n, r), pick(R, a.line)]);
    return mkEv(s, i, "ask" + kind, w.card, call(n) + ": " + pick(R, a.t), desc, a.ch(s, i));
  }
  function evPay(s, i, pid, R) {
    var n = person(s, i), r = rec(s, i), p = PAY_T[n.pay];
    var repay = 0, part = false;
    if (r[LO] > 0) { part = R() < 0.25; repay = part ? Math.round(r[LO] / 2000) * 1000 : r[LO]; }
    var desc = sceneOf(R, pid) + " " + jo(call(n), "이", "가") + " 먼저 알아보고 웃는다.\n" + say(R, n, [worryLine(R, n, r, 3), pick(R, p.line)]);
    if (repay) desc += "\n" + (part ? "빌려 간 돈 반을 먼저 내민다. \"나머진 다음 달에요.\" +" : "빌려 간 돈을 봉투째 내민다. +") + won(repay);
    return mkEv(s, i, "pay", "luck", call(n) + ": " + p.t, desc, payChoices(s, i, n.pay), {
      onFire: function (st) { var rc = rec(st, i); if (repay && rc[LO] > 0) { cash(st, repay); rc[LO] = Math.max(0, rc[LO] - repay); } }
    });
  }
  function evBad(s, i, pid, R) {
    var n = person(s, i), r = rec(s, i), w = WORRIES[r[W]];
    var desc = sceneOf(R, pid) + " " + jo(call(n), "이", "가") + " " + pick(R, ["멍하니 앉아 있다.", "눈이 부어 있다.", "어깨가 축 처져 있다."]) + "\n" + say(R, n, worryLine(R, n, r, 4));
    var lo = r[LO];
    var ch = [
      C("옆에 앉아 있어 준다 (AP 2, 정신 -5)", { ap: 2, men: -5 }, function (s) { setF(s, i, BADDONE); var t = bump(s, i, 1); if (rr() < 0.4) { men(s, 4); return "\"그래도 그쪽 있어서 다행이에요.\" 정신 +4" + t; } return "말없이 해 질 때까지 앉아 있었다." + t; }),
      C("작은 거라도 쥐여 준다 (₩10,000)", { reqCash: 10000, cash: -10000 }, function (s) { setF(s, i, BADDONE); if (rr() < 0.6) return "받을까 말까 하다가 받았다. 고개를 깊이 숙였다." + bump(s, i, 1); cash(s, 10000); return "\"이러지 마요.\" 끝내 돌려줬다. 돈은 다시 주머니에 들어왔다. 둘 다 머쓱했다."; })
    ];
    if (lo > 0) ch.push(C("빌려준 돈 얘기를 꺼낸다 (정신 -4)", { men: -4 }, function (s) { setF(s, i, BADDONE);
      if (rr() < 0.5) { var c = Math.round(lo / 2000) * 1000; cash(s, c); rec(s, i)[LO] = 0; return "지갑을 털어 " + won(c) + "을 줬다. 나머지는 없던 일이 됐다." + bump(s, i, -2); }
      rec(s, i)[LO] = 0; return "\"지금은 정말 없어요.\" 돈도 사람도 잃은 기분이다." + bump(s, i, -2); }));
    else ch.push(C("지금은 모른 척한다 (정신 -2)", { men: -2 }, function (s) { setF(s, i, BADDONE); if (rr() < 0.5) return "못 본 척 지나쳤다. 발걸음이 무거웠다."; return "눈이 마주쳤다. 먼저 고개를 돌린 건 나였다." + bump(s, i, -1); }));
    return mkEv(s, i, "bad", w.card, call(n) + "에게 안 좋은 일", desc, ch);
  }

  // ── 하루 흐름에서 나오는 소식 ──
  function evArrive(s, i, R) {
    var n = person(s, i);
    var desc = pick(R, [PLACE_KO[n.home] + " 쪽 골목에 작은 이삿짐 트럭이 섰다.", "옆 건물에 새로 누가 들어왔다. 상자가 계단에 쌓여 있다.", "분리수거장에 새 상자가 잔뜩 나왔다. 새 이웃이 왔나 보다."]) +
      "\n" + ageKo(n.age) + " " + n.job + ". \"" + pick(R, VOICE[n.trait].hi) + "\"";
    return mkEv(s, i, "arrive", "moving", pick(R, ["새 이웃", "이삿짐 트럭", "옆집에 누가 왔다"]), desc, [
      C("귤 한 봉지 들고 인사한다 (₩5,000, AP 1)", { reqCash: 5000, cash: -5000, ap: 1 }, function (s) { setF(s, i, MET); var t = bump(s, i, 1); if (rr() < 0.35) { setF(s, i, KNOW); return n.name + ". 금방 말이 통했다. 사정 얘기도 조금 들었다." + bump(s, i, 1) + t; } return n.name + ". \"자주 봐요.\"" + t; }),
      C("짐 나르는 걸 거든다 (AP 2, 체력 -8)", { ap: 2, stam: -8 }, function (s) { setF(s, i, MET); var t = bump(s, i, 1); if (rr() < 0.25) { stam(s, -5); return "상자 모서리에 손가락을 찧었다. 체력 -5. " + jo(n.name, "이", "가") + " 연신 미안해했다." + t; } return n.name + ". 물 한 병을 건네며 웃었다." + t; }),
      C("멀리서 눈인사만 한다", {}, function (s) { if (rr() < 0.5) { setF(s, i, MET); return "눈인사가 돌아왔다. 얼굴은 익혔다."; } return "못 본 것 같다. 아직은 모르는 사람이다."; })
    ]);
  }
  function evProgress(s, i, R) {
    var n = person(s, i), r = rec(s, i), w = WORRIES[r[W]];
    var desc = pick(R, ["길에서 " + jo(call(n), "을", "를") + " 마주쳤다. 눈 밑이 거뭇하다.", jo(call(n), "이", "가") + " 전화기를 붙들고 한숨을 쉬고 있었다.", "동네에 " + call(n) + " 얘기가 돈다. " + w.ko + " 일이 꼬였다고."]) + "\n" + say(R, n, worryLine(R, n, r));
    return mkEv(s, i, "prog", w.card, pick(R, [call(n) + "의 걱정", w.ko + ", 그 뒤", jo(call(n), "이", "가") + " 요즘 힘들다"]), desc, [
      C("안부를 묻는다 (AP 1, 정신 -2)", { ap: 1, men: -2 }, function (s) { setF(s, i, KNOW); if (rr() < 0.55) return "\"물어봐 줘서 고마워요.\"" + bump(s, i, 1); return "\"괜찮아요.\" 괜찮지 않은 얼굴이었다."; }),
      C("간식거리를 문에 걸어 둔다 (₩3,000)", { reqCash: 3000, cash: -3000 }, function (s) { var t = bump(s, i, 1); if (rr() < 0.3) { men(s, 3); return "고맙다는 쪽지가 문에 붙어 있었다. 정신 +3" + t; } return "누가 줬는지 모를 수도 있겠다." + t; }),
      C("남의 일이라 두고 본다", {}, function (s) { if (rr() < 0.35) return "며칠 뒤 마주쳤을 때 인사가 짧았다." + bump(s, i, -1); return "내 코가 석 자다. 그렇게 넘겼다."; })
    ]);
  }
  function evGood(s, i, R) {
    var n = person(s, i), r = rec(s, i), w = WORRIES[r[W]];
    var desc = pick(R, ["문자가 왔다. " + call(n) + "이다.", "골목에서 " + jo(call(n), "이", "가") + " 손을 크게 흔든다.", "동네에 좋은 소식이 돈다. " + call(n) + " 얘기다."]) + "\n" + say(R, n, worryLine(R, n, r, 3)) + "\n" + pick(R, ["\"다음에 " + PLACE_KO[n.home] + " 오면 꼭 들러요.\"", "\"신세 진 거 꼭 갚을게요.\""]);
    return mkEv(s, i, "good", "luck", pick(R, [call(n) + "의 좋은 소식", w.ko + ", 풀렸다"]), desc, [
      C("찾아가서 축하한다 (AP 1, ₩3,000)", { ap: 1, reqCash: 3000, cash: -3000 }, function (s) { men(s, 4); return "같이 웃었다. 남 일인데 내 일처럼 좋았다. 정신 +4" + bump(s, i, 1); }),
      C("축하 문자를 보낸다", {}, function (s) { if (rr() < 0.3) { men(s, -1); return "답이 늦게 왔다. 조금 서운했다. 정신 -1"; } men(s, 1); return "하트 이모티콘이 열 개쯤 왔다. 정신 +1"; }),
      C("부러운 마음에 답을 미룬다 (정신 -2)", { men: -2 }, function (s) { if (rr() < 0.4) return "끝내 답을 못 했다." + bump(s, i, -1); return "밤에야 짧게 답했다."; })
    ]);
  }
  function evBadNews(s, i, R) {
    var n = person(s, i), r = rec(s, i), w = WORRIES[r[W]];
    var desc = pick(R, ["소식을 들었다. " + call(n) + " 얘기다.", jo(call(n), "이", "가") + " 먼저 연락해 왔다. 목소리가 낮다."]) + "\n" + say(R, n, worryLine(R, n, r, 4));
    return mkEv(s, i, "badnews", w.card, pick(R, [call(n) + "에게 안 좋은 일", w.ko + ", 끝내"]), desc, [
      C("바로 찾아간다 (AP 2, 정신 -5)", { ap: 2, men: -5 }, function (s) { setF(s, i, BADDONE); var t = bump(s, i, 1); if (rr() < 0.4) { men(s, 3); return "\"와 줘서 고마워요.\" 그 말에 나도 조금 풀렸다. 정신 +3" + t; } return "해 줄 말이 없었다. 그냥 옆에 있었다." + t; }),
      C("긴 문자를 보낸다 (정신 -1)", { men: -1 }, function (s) { if (rr() < 0.5) return "\"고마워요.\" 한 줄이 왔다." + bump(s, i, 1); return "읽고 답이 없었다."; }),
      C("지금은 혼자 두는 게 낫겠다", {}, function (s) { if (rr() < 0.4) return "나중에 들으니 많이 서운했다고 한다." + bump(s, i, -1); return "며칠 뒤 먼저 연락이 왔다. 괜찮아졌다고."; })
    ]);
  }
  function evLeave(s, i, R) {
    var n = person(s, i), r = rec(s, i);
    var desc = pick(R, [jo(call(n), "이", "가") + " 이사 간다. 골목에 트럭이 서 있다.", call(n) + " 집 앞에 상자가 쌓였다. 이 동네를 떠난다고 한다."]) + "\n" + say(R, n, pick(R, ["그동안 고마웠어요.", "갑자기 그렇게 됐어요. 인사도 제대로 못 하고.", "자주 연락해요. 아니, 그래도 되죠?"]));
    return mkEv(s, i, "leave", "moving", pick(R, [call(n) + ", 떠나다", "빈자리"]), desc, [
      C("짐 싣는 걸 돕는다 (AP 3, 체력 -12)", { ap: 3, stam: -12 }, function (s) { if (rr() < 0.5) { var c = amt(5000, 15000); cash(s, c); return "\"이거 가져가요.\" 안 쓰는 냄비랑 " + won(c) + "을 남겼다."; } men(s, 3); return "트럭이 모퉁이를 돌 때까지 손을 흔들었다. 정신 +3"; }),
      C("작별 인사만 한다 (AP 1)", { ap: 1 }, function (s) { if (rr() < 0.4) { men(s, -3); return "생각보다 허전했다. 정신 -3"; } men(s, 2); return "\"잘 지내요.\" 서로 같은 말을 했다. 정신 +2"; }),
      C("바빠서 못 나간다", {}, function (s) { if (rr() < 0.5) { men(s, -2); return "저녁에 보니 집이 비어 있었다. 정신 -2"; } return "문자로만 인사했다."; })
    ]);
  }
  function evDrift(s, i, R) {
    var n = person(s, i);
    var desc = pick(R, [jo(call(n), "과", "와") + " 연락한 지 꽤 됐다. 마지막 문자가 위에 밀려 있다.", "길 건너에서 " + jo(call(n), "을", "를") + " 봤다. 서로 못 본 척 지나쳤다."]);
    return mkEv(s, i, "drift", "people", pick(R, ["뜸해진 사이", call(n) + ", 요즘 못 봤다"]), desc, [
      C("먼저 연락한다 (AP 1, 정신 -2)", { ap: 1, men: -2 }, function (s) { rec(s, i)[LS] = s.day; if (rr() < 0.6) return "반가운 목소리였다. 금방 예전처럼 떠들었다." + bump(s, i, 1); return "\"아, 네.\" 대화가 잘 안 이어졌다."; }),
      C("그러려니 한다", {}, function (s) { if (rr() < 0.4) return "그렇게 조금 더 멀어졌다." + bump(s, i, -1); return "사람 사이가 원래 그렇다."; })
    ]);
  }
  function evRumor(s, i, R) {
    var n = person(s, i), r = rec(s, i), w = WORRIES[r[W]];
    // 3R 비평 5: 소문은 그 사람이 자주 오는 곳에서 듣는다. 첫 문장은 장소 3곳 × 말투 4가지로 돌리고, 바로 전과 같으면 다시 고른다.
    var who = (r[F] & MET) ? call(n) : "여기 자주 오는 " + n.job + (n.age >= 60 && !/어르신/.test(n.job) ? " 어르신" : "");
    var spots = SCENE[n.home] || ["골목에서"];
    var tails = ["옆 사람이 말한다.", "두 사람이 소곤거린다.", "누가 통화하는 소리가 들린다.", "아는 얼굴이 귀띔해 준다."];
    var lead = pick(R, spots) + " " + pick(R, tails);
    for (var k = 0; k < 4 && lead === s.nbRumorLast; k++) lead = pick(R, spots) + " " + pick(R, tails);
    s.nbRumorLast = lead;
    var desc = lead + "\n\"" + who + " 있잖아, " + w.ko + " 때문에 요즘 " + (r[ST] >= 2 ? "많이 힘들대." : "신경이 쓰이나 봐.") + "\"";
    return mkEv(s, i, "rumor", "community", pick(R, ["동네 소문", "들은 얘기", PLACE_KO[n.home] + " 소문", "귀에 들어온 말"]), desc, [
      C("맞장구치며 더 듣는다 (AP 1)", { ap: 1 }, function (s) { setF(s, i, KNOW); if (rr() < 0.3) { rep(-1); return "남 얘기를 너무 했다. 누가 들었을까. 평판 -1"; } return "사정을 조금 더 알게 됐다. " + PLACE_KO[n.home] + "에 자주 있다고 한다."; }),
      C("직접 찾아가 본다 (AP 2, ₩3,000)", { ap: 2, reqCash: 3000, cash: -3000 }, function (s) { setF(s, i, MET | KNOW); var t = bump(s, i, 1); if (rr() < 0.3) return "\"소문 듣고 왔어요?\" 표정이 굳었다." + bump(s, i, -1) + t; return n.name + ". 음료수를 건네자 금방 마음을 열었다." + t; }),
      C("남 얘기는 흘려듣는다", {}, function (s) { if (rr() < 0.3) { judg(s, 1); return "소문은 반만 믿기로 했다. 판단 +1"; } return "들은 걸 잊으려 해도 자꾸 생각났다."; })
    ]);
  }

  // ───────── 하루 넘기기: 이웃의 삶이 움직인다 ─────────
  function newWorry(s, i, R) {
    var n = person(s, i), r = rec(s, i);
    r[W] = pickWorry(R, n.age, n.job, r[W]); r[ST] = 0; r[H] = 0; r[F] &= ~(KNOW | HELPED | PAY | BADDONE);
  }
  function tick(s) {
    var N = init(s);
    var day = s.day || 1;
    var R = rng(s, day, 3);
    var cands = [];
    var ids = active(s);
    for (var x = 0; x < ids.length; x++) {
      var i = ids[x], r = N.p[i], k = known(r);
      if (r[ST] < 3) {
        if (R() < 0.03 + (r[H] > 0 ? 0.01 : 0)) {
          if (r[ST] < 2) { r[ST]++; r[F] &= ~HELPED; if (k && r[B] >= 1) cands.push([2, i, "prog"]); }
          else {
            var pg = 0.35 + Math.min(0.45, r[H] * 0.15) + r[B] * 0.03;
            r[ST] = R() < pg ? 3 : 4; r[RD] = day; r[F] &= ~HELPED;
            if (r[ST] === 3 && r[B] >= 1) r[F] |= PAY;
            if (r[B] >= 1) cands.push([3, i, r[ST] === 3 ? "good" : "badnews"]);
          }
        }
      } else if (day - r[RD] > 12 && R() < 0.03) newWorry(s, i, R);
      if (r[ST] === 4 && R() < 0.012 || R() < 0.0015) {
        r[G] = 1;
        if (r[B] >= 1) cands.push([4, i, "leave"]);
        continue;
      }
      if (r[B] >= 2 && day - r[LS] > 18 && R() < 0.04) { r[B]--; r[LS] = day - 9; if (r[B] >= 1) cands.push([1, i, "drift"]); }
    }
    var na = active(s).length;
    if (na < 18 || (na < 23 && R() < 0.015)) {
      var ni = N.p.length;
      person(s, ni);
      var nr = newRec(s, ni, R); nr[ST] = R() < 0.5 ? 0 : 1;
      N.p.push(nr);
      cands.push([2, ni, "arrive"]);
    }
    // 하루 소식은 많아야 하나, 앞 소식과 사흘은 띄운다
    if (day - N.d < 3) return null;
    var c = null;
    for (var y = 0; y < cands.length; y++) if (!c || cands[y][0] > c[0]) c = cands[y];
    if (!c && day - N.d >= 4 && R() < 0.35) {
      var pool = active(s).filter(function (j) { var q = N.p[j]; return q[ST] < 3 && !(q[F] & KNOW); });
      if (pool.length) c = [0, pick(R, pool), "rumor"];
    }
    if (!c || (c[0] < 3 && R() < 0.35)) return null;
    N.d = day;
    var TR = rng(s, day, 5 + c[1]);
    N.p[c[1]][LS] = Math.max(N.p[c[1]][LS], day - 1);
    switch (c[2]) {
      case "prog": return evProgress(s, c[1], TR);
      case "good": return evGood(s, c[1], TR);
      case "badnews": return evBadNews(s, c[1], TR);
      case "leave": return evLeave(s, c[1], TR);
      case "drift": return evDrift(s, c[1], TR);
      case "arrive": return evArrive(s, c[1], TR);
      default: return evRumor(s, c[1], TR);
    }
  }

  // ───────── 장소에 들어갔을 때 ─────────
  var PH = {}; Object.keys(PLACE_KO).forEach(function (p, ix) { PH[p] = ix + 1; });
  function atPlace(s, pid) {
    var N = init(s);
    var day = s.day || 1;
    N.k = (N.k + 1) % 100000;
    var R = rng(s, day * 31 + (PH[pid] || 0), 17 + N.k);
    if (R() >= 0.4) return null;
    var here = active(s).filter(function (i) { return person(s, i).home === pid && N.p[i][LS] !== day; });
    if (!here.length) return null;
    var best = null, bs = -1;
    for (var x = 0; x < here.length; x++) {
      var i = here[x], r = N.p[i], sc;
      if (r[F] & PAY) sc = 6;
      else if (r[ST] === 4 && known(r) && !(r[F] & BADDONE) && r[B] >= 1) sc = 5;
      else if (!(r[F] & MET)) sc = 3;
      else if (r[ST] >= 1 && r[ST] <= 2 && (r[F] & KNOW) && !(r[F] & HELPED) && r[B] >= 1) sc = 4;
      else if (!(r[F] & KNOW)) sc = 2.5;
      else sc = 1;
      sc += R() * 2.2;
      if (sc > bs) { bs = sc; best = i; }
    }
    var r2 = N.p[best];
    r2[LS] = day;
    var TR = rng(s, day * 131 + best, 29 + N.k);
    if (r2[F] & PAY) return evPay(s, best, pid, TR);
    if (r2[ST] === 4 && !(r2[F] & BADDONE) && r2[B] >= 1) return evBad(s, best, pid, TR);
    if (!(r2[F] & MET)) return evMeet(s, best, pid, TR);
    if (!(r2[F] & KNOW)) return evTalk(s, best, pid, TR);
    if (r2[ST] >= 1 && r2[ST] <= 2 && !(r2[F] & HELPED) && r2[B] >= 1) return evAsk(s, best, pid, TR);
    return evChat(s, best, pid, TR);
  }

  function list(s) {
    var N = init(s), out = [];
    for (var i = 0; i < N.p.length; i++) {
      var r = N.p[i];
      if (!known(r)) continue;
      var n = person(s, i), w = WORRIES[r[W]];
      out.push({ id: i, name: n.name, call: call(n), age: n.age, job: n.job, trait: n.trait, bond: r[B],
        worryKo: (r[F] & KNOW) ? w.ko + (r[ST] === 3 ? " (풀림)" : r[ST] === 4 ? " (안 풀림)" : r[ST] === 2 ? " (급함)" : "") : "아직 모름",
        where: r[G] ? "이사 감" : PLACE_KO[n.home], gone: !!r[G], lent: r[LO] });
    }
    return out.sort(function (a, b) { return (a.gone - b.gone) || (b.bond - a.bond); });
  }
  // 디버그·도구용: 생성된 사람 전체 (저장 안 함)
  function people(s) { init(s); var o = []; for (var i = 0; i < s.nb.p.length; i++) { var n = person(s, i); o.push({ id: i, name: n.name, age: n.age, job: n.job, trait: n.trait, home: n.home, worryKo: WORRIES[s.nb.p[i][W]].ko, stage: s.nb.p[i][ST], bond: s.nb.p[i][B], gone: !!s.nb.p[i][G] }); } return o; }

  window.Nb = { init: init, tick: tick, atPlace: atPlace, list: list, people: people,
    counts: { jobs: JOBS.length, traits: TRAITS.length, worries: WORRIES.length, asks: Object.keys(ASK).length, paybacks: Object.keys(PAY_T).length } };
})();
