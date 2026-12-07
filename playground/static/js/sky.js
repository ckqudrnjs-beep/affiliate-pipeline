/* 끊어진 하늘 — 5락실 오리지널 쿼터뷰 파밍 RPG 맛보기판 (2026-11-14, 테스터 전용)
   1장 민들레 섬 앞부분 · 방패지기/바람술사 · 장비(부위 14칸·방어력·+강화·축복/저주·감정·길들이기·대장간).
   세계관·이름·시스템은 5락실 기획(plan/SKY_RPG.md) 오리지널. 캐릭터·소품 그림은 KayKit(CC0) 3D 모델을 다시 렌더링.
   이 파일은 src3d/sky/game/*.js 를 build.mjs 로 이어 붙인 결과물이다. 직접 고치지 말고 원본을 고친다. */
(function () {
'use strict';
const DEBUG = /skydebug/.test(location.hash);
const TAU = Math.PI * 2, STEP = 1 / 60;
// 바람개비 표지 저장 열쇠: 영어판에서도 한글 이름으로 저장(언어를 바꿔도 열린 표지가 그대로). I18N_KO 는 영어판 빌드가 앞에 붙인다.
const lvT = n => LANG === 'en' ? 'Lv ' + n : n + '레벨';
const LANG = typeof I18N_KO !== 'undefined' ? 'en' : 'ko', wpk = n => 'wp_' + (LANG === 'en' && I18N_KO[n] || n), tr = s => LANG === 'en' && typeof I18N_EN !== 'undefined' && I18N_EN[s] || s; // tr: 저장된 한글 이름(이름난 장비·오늘의 섬·심부름)을 영어판에서 보여 줄 때
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
const hyp = Math.hypot;
function srand(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const IMG = '/img/sky/';

/* ---------- 직업 ---------- */
const CLASSES = {
  warden: { name: '방패지기', desc: '창과 방패로 막고 되받아치는 앞줄 싸움꾼. 적을 섬 끝으로 밀어 떨어뜨리는 데 능해요.', stat: { str: 13, agi: 8, vit: 12, spi: 6 }, melee: 1, range: 1.35, aspd: 1.45, col: '#4fb3d9' },
  drifter: { name: '떠돌이 검객', desc: '두 자루 칼로 빠르게 베고, 몸을 흘려 피한 뒤 되받아쳐요.', stat: { str: 12, agi: 14, vit: 9, spi: 5 }, melee: 1, range: 1.25, aspd: 1.85, col: '#ff9a7a' },
  windcaller: { name: '바람술사', desc: '바람과 번개를 다루는 술사. 멀리서 몰아치고, 구름으로 몸을 지켜요.', stat: { str: 6, agi: 9, vit: 9, spi: 15 }, melee: 0, range: 6, aspd: 1.25, col: '#9fe4ff' },
  trapper: { name: '덫사냥꾼', desc: '석궁과 덫으로 거리를 두고 싸워요. 덫에 걸린 적은 꼼짝 못 해요.', stat: { str: 8, agi: 14, vit: 9, spi: 9 }, melee: 0, range: 7, aspd: 1.15, main: 'agi', col: '#c6e07a' },
  ringer: { name: '종지기', desc: '망치로 종을 울려 파동을 퍼뜨려요. 메아리 분신을 불러 함께 싸워요.', stat: { str: 12, agi: 7, vit: 13, spi: 8 }, melee: 1, range: 1.45, aspd: 1.2, col: '#c9a8ff' },
};
// 시작 장비·첫 스킬·유니크(직업별)
const CLS_START = { warden: ['spear0', 'shield0', 'pierce', 'armor1', 'u_late'], windcaller: ['staff0', 'bell0', 'gust', 'cloak1', 'u_cloudfan'], drifter: ['sword0', 'dagger0', 'slash3', 'cloak1', 'u_twin'], trapper: ['xbow0', 'trapbox0', 'pshot', 'cloak1', 'u_hawkeye'], ringer: ['hammer0', 'gong0', 'toll', 'armor1', 'u_dawnbell'] };
const STATS = [['str', '힘', '근접 피해 +1%, 무거운 장비 조건'], ['agi', '민첩', '공격 속도·치명타·회피(덫사냥꾼은 피해 +1%)'], ['vit', '인내', '생명력 +4, 상태이상 저항'], ['spi', '숨', '바람 +2·회복, 마법 피해 +1%']];

/* ---------- 스킬: 직업당 3갈래 × 3 (셋째 스킬은 18레벨부터). 스킬 레벨 5에서 갈래 고르기 ---------- */
// t: 종류(엔진 구현), br: 갈래, req: 필요 레벨, cost: 바람, cd: 재사용(초), m: 피해 배율(레벨당 +ml)
const SKILLS = {
  warden: [
    { id: 'pierce', name: '꿰뚫기', br: 0, req: 1, cost: 4, cd: .7, m: 1.5, ml: .1, t: 'line', len: 2.6, desc: '앞으로 길게 찔러 줄 선 적을 모두 꿰뚫어요.',
      fork: [['연속 찌르기', '세 번 빠르게 찔러요(한 번에 70%).'], ['멀리 찌르기', '사거리 +50%, 맞은 적을 크게 밀어내요.']] },
    { id: 'sweep', name: '휘둘러 쓸기', br: 0, req: 4, cost: 8, cd: 3, m: 1.1, ml: .1, t: 'nova', r: 1.7, desc: '창을 크게 돌려 둘레의 적을 모두 쳐요.',
      fork: [['회오리 창', '1.5초 동안 계속 돌며 여러 번 쳐요.'], ['쓸어 밀기', '맞은 적을 멀리 밀어내요. 섬 끝 근처라면…']] },
    { id: 'bash', name: '방패 밀치기', br: 1, req: 2, cost: 6, cd: 4, m: 1.0, ml: .08, t: 'cone', r: 1.9, arc: 1.4, stun: 1, kb: 5, desc: '방패로 앞쪽 적을 밀치고 잠깐 기절시켜요.',
      fork: [['방패 돌진', '세 칸을 돌진하며 부딪친 적을 밀어요.'], ['울리는 방패', '기절 2초, 범위가 넓어져요.']] },
    { id: 'hold', name: '굳건히', br: 1, req: 6, cost: 10, cd: 14, m: 0, ml: 0, t: 'buff', dur: 6, desc: '6초 동안 받는 피해 30%↓(레벨당 2%↑).',
      fork: [['되받아치기', '버티는 동안 받은 피해의 40%를 돌려줘요.'], ['든든한 땅', '밀려나지 않고 생명력이 차올라요.']] },
    { id: 'shout', name: '부르짖음', br: 2, req: 3, cost: 6, cd: 9, m: 0, ml: 0, t: 'shout', r: 4.5, dur: 6, desc: '주변 적의 눈길을 끌고 방어력이 올라요.',
      fork: [['겁주기', '적이 2초 동안 달아나요.'], ['용기', '8초 동안 공격력 +25%.']] },
    { id: 'flag', name: '바람 깃발', br: 2, req: 8, cost: 14, cd: 18, m: .4, ml: .05, t: 'flag', r: 3, dur: 8, desc: '깃발을 꽂아 8초 동안 그 자리에서 바람·생명이 차올라요.',
      fork: [['돌풍 깃발', '2초마다 둘레 적을 밀어내요.'], ['쉼터 깃발', '회복량 두 배.']] },
    /* 셋째 스킬(12/7 '갈래마다 스킬 2개뿐'): 모두 18레벨부터. 새 모양 + 날리기·바람 엮기와 이어짐 */
    { id: 'thspear', name: '벼락 창', br: 0, req: 18, cost: 12, cd: 7, m: 1.4, ml: .1, t: 'thspear', len: 6, aim: 7, desc: '창을 멀리 던져 줄 선 적을 꿰뚫고 땅에 꽂아요. 1초 뒤 꽂힌 창에 벼락이 떨어져 둘레 적을 바깥으로 튕겨 내요.',
      fork: [['창 되부르기', '벼락 뒤 창이 내게 날아 돌아오며 길목의 적을 내 앞으로 끌고 와요.'], ['피뢰침', '창이 5초 동안 꽂혀 1초마다 가까운 적에게 벼락을 떨어뜨려요.']] },
    { id: 'shsurf', name: '방패 미끄럼', br: 1, req: 18, cost: 10, cd: 8, m: 1.1, ml: .08, t: 'shsurf', len: 4.5, desc: '방패를 타고 앞으로 미끄러지며 부딪친 적을 앞에 싣고 가다가, 끝에서 한꺼번에 내던져요. 섬 끝 쪽으로 타면 우수수 떨어져요.',
      fork: [['굴러가는 방패', '나는 제자리에 있고 방패만 일곱 칸을 굴러가며 적을 싣고 가요.'], ['내리찍기', '끝에서 뛰어올라 내리찍어 실린 적을 하늘로 띄우고 둘레를 기절시켜요.']] },
    { id: 'rampart', name: '바람 장벽', br: 2, req: 18, cost: 12, cd: 12, m: .5, ml: .05, t: 'rampart', dur: 5, desc: '앞에 바람 벽을 5초 세워요. 벽에 닿은 적은 세게 밀려나요. 섬 끝을 등진 적 앞에 세우면 줄줄이 떨어져요.',
      fork: [['밀고 가는 벽', '벽이 천천히 앞으로 나아가며 적을 밀고 가요.'], ['둘러친 벽', '벽이 나를 둥글게 둘러싸고 따라다니며 닿는 적을 바깥으로 밀어내요.']] },
  ],
  windcaller: [
    { id: 'gust', name: '돌풍', br: 0, req: 1, cost: 5, cd: .9, m: 1.3, ml: .1, t: 'cone', r: 3.2, arc: 1.1, kb: 4, desc: '앞으로 돌풍을 일으켜 적을 밀어내요.',
      fork: [['칼바람', '피해 +40%, 맞은 적이 3초 동안 베여요.'], ['큰 돌풍', '범위·밀어내기가 크게 늘어요.']] },
    { id: 'twister', name: '회오리', br: 0, req: 4, cost: 9, cd: 3.5, m: .45, ml: .05, t: 'twister', dur: 2.2, desc: '천천히 나아가며 적을 끌어당겨 계속 때리는 회오리.',
      fork: [['쌍회오리', '두 개가 갈라져 나가요.'], ['머무는 회오리', '3초 동안 그 자리에 머물러요.']] },
    { id: 'bolt', name: '번개 화살', br: 1, req: 2, cost: 5, cd: .6, m: 1.4, ml: .12, t: 'bolt', desc: '빠르게 날아가는 번개 한 줄기.',
      fork: [['갈래 번개', '세 갈래로 퍼져요(한 줄기 70%).'], ['꿰뚫는 번개', '적을 뚫고 지나가요.']] },
    { id: 'chain', name: '이어 번개', br: 1, req: 6, cost: 12, cd: 2.5, m: 1.2, ml: .1, t: 'chain', jumps: 4, desc: '가까운 적에게 차례로 옮겨 붙는 번개(4번).',
      fork: [['긴 사슬', '7번까지 옮겨 붙어요.'], ['저린 번개', '맞은 적이 30% 확률로 기절해요.']] },
    { id: 'cloud', name: '구름 방패', br: 2, req: 3, cost: 10, cd: 12, m: 0, ml: 0, t: 'shield', dur: 10, desc: '구름으로 몸을 감싸 피해를 흡수해요(숨에 비례).',
      fork: [['얼음 구름', '때린 적이 느려져요.'], ['비구름', '유지되는 동안 생명력이 차올라요.']] },
    { id: 'mist', name: '안개 장막', br: 2, req: 8, cost: 14, cd: 15, m: .3, ml: .04, t: 'mist', r: 3.2, dur: 6, desc: '안개를 깔아 안의 적이 느려지고 자주 헛손질해요.',
      fork: [['짙은 안개', '10초 동안 유지돼요.'], ['번개 구름', '1초마다 안의 적을 번개로 때려요.']] },
    { id: 'updraft', name: '솟구침', br: 0, req: 18, cost: 11, cd: 6, m: 1.0, ml: .09, t: 'updraft', r: 2, aim: 7, desc: '적이 모인 곳에 바람 기둥을 세워 적을 하늘로 띄워요(1.2초). 뜬 적은 밀면 훨씬 쉽게, 멀리 날아가요.',
      fork: [['하늘 기둥', '기둥이 3초 동안 남아 들어오는 적을 계속 띄워요.'], ['내리꽂기', '띄운 적을 1초 뒤 땅에 내리꽂아 다시 때리고 둘레 적을 밀어내요.']] },
    { id: 'orbs', name: '번개 구슬', br: 1, req: 18, cost: 12, cd: 9, m: .6, ml: .06, t: 'orbs', dur: 6, desc: '6초 동안 번개 구슬 셋이 내 둘레를 돌며 닿는 적을 지지고 바깥으로 튕겨요.',
      fork: [['쏘아 보내기', '구슬이 돌지 않고 하나씩 가까운 적에게 날아가 꿰뚫어요(다섯 개).'], ['큰 구슬', '큰 구슬 하나가 천천히 굴러가며 둘레 적을 끌어당겨 지져요.']] },
    { id: 'cloudstep', name: '구름 타기', br: 2, req: 18, cost: 9, cd: 7, m: .8, ml: .07, t: 'cloudstep', len: 5, desc: '구름을 타고 앞으로 다섯 칸 날아가요(그동안 맞지 않아요). 내려앉은 자리로 둘레 적을 빨아들여요.',
      fork: [['비구름 자국', '지나간 길에 비구름이 4초 남아 적을 느리게 하고 적셔요.'], ['내려앉는 돌풍', '빨아들이는 대신 내려앉으며 둘레 적을 세게 밀어내요.']] },
  ],
  drifter: [
    { id: 'slash3', name: '연속 베기', br: 0, req: 1, cost: 5, cd: .55, m: .7, ml: .08, t: 'combo', r: 1.7, arc: 1.9, desc: '앞쪽을 세 번 빠르게 베어요(한 번에 70%).',
      fork: [['네 번째 베기', '마지막에 한 번 더, 크게 베어요(200%).'], ['베어 가르기', '범위가 넓어지고 맞은 적이 3초 동안 피를 흘려요.']] },
    { id: 'whirl', name: '칼바람 돌기', br: 0, req: 4, cost: 9, cd: 4, m: .5, ml: .05, t: 'whirl', r: 1.7, dur: 1.2, desc: '1.2초 동안 돌며 둘레를 계속 베어요. 도는 동안 움직일 수 있어요.',
      fork: [['긴 돌기', '2초 동안 돌아요.'], ['끌어당기는 칼바람', '둘레 적을 안쪽으로 끌어당겨요.']] },
    { id: 'dashcut', name: '바람 가르기', br: 1, req: 2, cost: 6, cd: 3.5, m: 1.3, ml: .1, t: 'dashcut', len: 3.5, desc: '앞으로 빠르게 내달리며 길목의 적을 모두 베어요. 달리는 동안 맞지 않아요.',
      fork: [['되돌아 가르기', '잠시 뒤 제자리로 되돌아오며 한 번 더 베어요.'], ['잔상', '지나간 길에 칼바람이 2초 동안 남아요.']] },
    { id: 'parry', name: '흘려 받기', br: 1, req: 6, cost: 8, cd: 9, m: 2.5, ml: .15, t: 'parry', dur: 1.2, desc: '1.2초 동안 자세를 잡아요. 그 사이 맞으면 피해를 흘려 내고 둘레를 크게 되받아쳐요(250%).',
      fork: [['세 번 되받기', '되받아치기가 세 번 베어요.'], ['바람 몸놀림', '받아넘긴 뒤 5초 동안 공격 속도 +40%.']] },
    { id: 'mark', name: '약점 찌르기', br: 2, req: 3, cost: 6, cd: 6, m: 1.6, ml: .1, t: 'mark', dur: 6, desc: '한 적을 깊게 찔러 6초 동안 받는 피해가 30% 늘어요.',
      fork: [['깊은 상처', '표식 동안 피를 흘려요.'], ['표식 옮기기', '표식이 붙은 적이 쓰러지면 가까운 적에게 옮겨 가요.']] },
    { id: 'shadow', name: '그림자 베기', br: 2, req: 8, cost: 14, cd: 14, m: 1.0, ml: .08, t: 'shadow', jumps: 5, desc: '그림자처럼 사라졌다 나타나며 둘레 적 다섯을 차례로 베어요. 그동안 맞지 않아요.',
      fork: [['일곱 번 베기', '일곱까지 베어요.'], ['마무리 일격', '끝에 둘레를 크게 베어요(250%).']] },
    { id: 'upcut', name: '올려 베기', br: 0, req: 18, cost: 8, cd: 5, m: 1.3, ml: .1, t: 'upcut', r: 1.9, arc: 1.6, desc: '앞쪽 적을 하늘로 올려 베어 1초 동안 띄워요. 뜬 적은 밀면 훨씬 쉽게, 멀리 날아가요.',
      fork: [['따라 오르기', '함께 뛰어올라 공중에서 세 번 베고, 마지막에 앞으로 세게 내려쳐요.'], ['하늘 가르기', '초승달 바람이 여섯 칸 날아가며 지나는 적을 모두 띄워요.']] },
    { id: 'kick', name: '벼랑 차기', br: 1, req: 18, cost: 7, cd: 4.5, m: 1.5, ml: .1, t: 'kick', aim: 5, desc: '가까운 적 뒤로 순간이동해 가장 가까운 섬 끝 쪽으로 걷어차요. 끝이 가까우면 그대로 날아가요.',
      fork: [['이어 차기', '다른 적에게 옮겨 가며 세 번까지 걷어차요.'], ['굴러가는 적', '걷어찬 적이 굴러가며 부딪친 적도 같은 쪽으로 밀어내요.']] },
    { id: 'tether', name: '그림자 사슬', br: 2, req: 18, cost: 11, cd: 10, m: .9, ml: .08, t: 'tether', dur: 4, aim: 5, desc: '둘레 적 넷을 그림자 사슬로 묶어요. 4초 뒤 사슬이 당겨져 모두 한 곳으로 끌려와 부딪혀요.',
      fork: [['함께 떨어지기', '묶인 적 하나가 섬 밖으로 떨어지면 나머지도 그쪽으로 끌려가요.'], ['고통 나누기', '묶인 동안 한 적이 받은 피해의 40%를 나머지도 받아요.']] },
  ],
  trapper: [
    { id: 'pshot', name: '꿰뚫는 화살', br: 0, req: 1, cost: 4, cd: .7, m: 1.4, ml: .1, t: 'pshot', desc: '적을 꿰뚫고 날아가는 화살.',
      fork: [['세 발 쏘기', '세 갈래로 쏴요(한 발에 70%).'], ['무거운 화살', '피해 +30%, 맞은 적을 크게 밀어내요.']] },
    { id: 'rain', name: '화살비', br: 0, req: 4, cost: 10, cd: 4, m: .32, ml: .04, t: 'rain', r: 2.2, dur: 1.6, desc: '적이 모인 곳에 1.6초 동안 화살비를 퍼부어요.',
      fork: [['넓은 화살비', '범위가 40% 넓어져요.'], ['긴 화살비', '3초 동안 내려요.']] },
    { id: 'trap', name: '덫 놓기', br: 1, req: 2, cost: 6, cd: 1.5, m: 1.8, ml: .12, t: 'trap', dur: 20, desc: '발밑에 덫을 놓아요(최대 3개). 밟은 적은 크게 다치고 2초 동안 묶여요.',
      fork: [['터지는 덫', '터지며 둘레 적도 함께 때려요.'], ['얽는 덫', '3.5초 동안 묶고, 풀린 뒤에도 느려요.']] },
    { id: 'net', name: '그물 던지기', br: 1, req: 6, cost: 10, cd: 8, m: .5, ml: .05, t: 'net', r: 2, desc: '그물을 던져 그 자리 적을 1초 묶고 4초 동안 느리게 해요.',
      fork: [['끈끈이 그물', '2.5초 동안 묶어요.'], ['가시 그물', '4초 동안 안에서 계속 다쳐요.']] },
    { id: 'roll', name: '물러나 쏘기', br: 2, req: 3, cost: 5, cd: 5, m: 1.1, ml: .08, t: 'roll', desc: '뒤로 굴러 물러나며 가장 가까운 적에게 화살을 쏴요.',
      fork: [['덫 남기기', '떠난 자리에 덫을 놓아요.'], ['연속 사격', '물러나며 세 발을 쏴요.']] },
    { id: 'hawk', name: '매 부르기', br: 2, req: 8, cost: 12, cd: 18, m: .7, ml: .06, t: 'hawk', dur: 12, desc: '12초 동안 매가 함께 날며 1초마다 적을 덮쳐요.',
      fork: [['매 두 마리', '두 마리가 와요.'], ['사냥매', '매가 덮친 적은 받는 피해가 20% 늘어요.']] },
    { id: 'hook', name: '갈고리 화살', br: 0, req: 18, cost: 7, cd: 5, m: 1.2, ml: .1, t: 'hook', len: 7, aim: 7, desc: '갈고리 화살로 첫 적을 꿰어 내 앞으로 끌어와요. 큰 적이면 내가 그쪽으로 끌려가요.',
      fork: [['휘둘러 던지기', '끌어온 적을 머리 위로 돌려 내 뒤쪽으로 멀리 내던져요.'], ['꿰어 끌기', '줄 선 적을 모두 꿰어 한꺼번에 끌어와요.']] },
    { id: 'spring', name: '튕김 덫', br: 1, req: 18, cost: 8, cd: 6, m: 1.0, ml: .08, t: 'spring', desc: '앞에 튕김판을 놓아요. 밟은 적과 둘레 적이 하늘로 튀어 올라 1.2초 동안 떠 있어요.',
      fork: [['내던지는 판', '튀어 오른 적을 놓을 때 바라본 쪽으로 멀리 내던져요. 섬 끝을 겨누세요.'], ['되감기 판', '한 번 쓰고 사라지지 않고 다시 감겨 네 번까지 튕겨요.']] },
    { id: 'lure', name: '미끼', br: 2, req: 18, cost: 10, cd: 12, m: .8, ml: .07, t: 'lure', dur: 4, aim: 6, desc: '고기 미끼를 던져요. 4초 동안 둘레 적이 미끼로 몰려들고, 끝나면 미끼가 터져요.',
      fork: [['터지는 미끼', '미끼가 크게 터져 모인 적을 사방으로 날려 보내요.'], ['덫 미끼', '미끼 둘레에 덫 세 개를 함께 놓아요.']] },
  ],
  ringer: [
    { id: 'toll', name: '큰 종 내리치기', br: 0, req: 1, cost: 5, cd: .9, m: 1.3, ml: .1, t: 'toll', r: 1.5, desc: '앞쪽 땅을 망치로 내리쳐 종소리로 둘레를 때려요.',
      fork: [['여운', '맞은 자리에 3초 동안 떨림이 남아 계속 때려요.'], ['겹울림', '한 번 더 내리쳐요(두 번째는 범위가 좁아요).']] },
    { id: 'wave', name: '울림 파동', br: 0, req: 4, cost: 9, cd: 3, m: 1.0, ml: .08, t: 'wave', r: 3.6, desc: '종을 울려 둥글게 퍼지는 파동으로 둘레 적을 밀어내요.',
      fork: [['세 겹 파동', '파동이 세 번 퍼져요(한 번에 60%).'], ['멀리 울림', '반경이 50% 넓어져요.']] },
    { id: 'echo', name: '메아리 분신', br: 1, req: 2, cost: 10, cd: 10, m: .6, ml: .06, t: 'echo', dur: 8, desc: '8초 동안 메아리 분신이 나와 1초마다 둘레를 울려요.',
      fork: [['두 메아리', '분신이 둘 나와요.'], ['터지는 메아리', '사라질 때 큰 파동을 내요(200%).']] },
    { id: 'resound', name: '되울림', br: 1, req: 6, cost: 8, cd: 6, m: .9, ml: .08, t: 'resound', r: 2.4, desc: '나와 모든 메아리 분신이 한꺼번에 울려 둘레를 때려요.',
      fork: [['깊은 되울림', '맞은 적이 1초 기절해요.'], ['메아리 부르기', '분신이 3초 더 머물러요.']] },
    { id: 'clang', name: '쇳소리', br: 2, req: 3, cost: 6, cd: 8, m: .6, ml: .05, t: 'clang', r: 2.6, desc: '날카로운 쇳소리로 둘레 적을 1.5초 기절시켜요.',
      fork: [['긴 기절', '2.5초 동안 기절해요.'], ['깨지는 소리', '맞은 적이 6초 동안 받는 피해가 20% 늘어요.']] },
    { id: 'dome', name: '종 덮개', br: 2, req: 8, cost: 12, cd: 16, m: 0, ml: 0, t: 'dome', dur: 5, desc: '5초 동안 커다란 종 그림자가 감싸 받는 피해가 50% 줄어요.',
      fork: [['울리는 덮개', '맞을 때마다 둘레에 작은 파동이 퍼져요.'], ['굳은 덮개', '피해가 70% 줄어요.']] },
    { id: 'pullbell', name: '당김 종', br: 0, req: 18, cost: 10, cd: 7, m: 1.1, ml: .09, t: 'pullbell', r: 3.5, aim: 6, desc: '거꾸로 우는 종을 쳐서 둘레 적을 한가운데로 빨아들인 뒤 한 번 크게 울려요.',
      fork: [['종 가두기', '한가운데에 종을 덮어 모인 적을 2초 동안 가둬요.'], ['되밀기', '빨아들인 뒤 한가운데가 터져 적을 사방으로 세게 밀어내요.']] },
    { id: 'eleap', name: '메아리 건너기', br: 1, req: 18, cost: 9, cd: 6, m: 1.0, ml: .08, t: 'eleap', len: 5, aim: 6, desc: '내 자리에 메아리 분신을 남기고 앞쪽 적 무리 한가운데로 건너가 울려 둘레 적을 밀어내요.',
      fork: [['울림 줄', '4초 동안 분신과 나 사이에 울림 줄이 이어져 지나는 적을 때려요.'], ['되건너기', '2.5초 뒤 분신 자리로 되돌아가며 그곳에서도 울려요.']] },
    { id: 'stake', name: '울림 말뚝', br: 2, req: 18, cost: 10, cd: 12, m: .7, ml: .06, t: 'stake', dur: 8, desc: '쇠말뚝을 박아요. 8초 동안 내가 기술을 쓸 때마다 말뚝도 울려 둘레 적을 잠깐 기절시켜요.',
      fork: [['세 말뚝', '작은 말뚝 셋을 세모꼴로 박아요.'], ['끌어오는 말뚝', '말뚝이 둘레 적을 천천히 끌어당겨요.']] },
  ],
};
/* 10레벨 두 번째 갈래의 넷째 칸(12/7 r16 '10레벨 갈래가 모든 기술에 같은 바람 셋'): 기술마다 하나뿐인, 모양을 바꾸는 갈래. 동작은 4zm-fork2.js F2U */
const FORK2U = {
  pierce: ['창끝 꿰기', '찌른 첫 적을 창끝에 꿰어 띄운 뒤 앞으로 내던져요. 섬 끝 쪽이면 그대로 날아가요.'],
  sweep: ['벼랑 쓸기', '맞은 적을 나에게서 먼 쪽이 아니라 저마다 가장 가까운 섬 끝 쪽으로 쓸어 보내요.'],
  bash: ['튕기는 방패', '방패를 던져요. 적에게 맞고 튕겨 세 적까지 차례로 기절시키고 밀어내요.'],
  hold: ['발 구르기', '버티기를 시작할 때와 끝날 때 땅을 굴러 둘레 적을 1초 기절시키고 밀어내요.'],
  shout: ['끌어오는 외침', '외침이 둘레 적을 내 앞으로 끌어 모아요. 모인 적을 한 번에 치세요.'],
  flag: ['들고 가는 깃발', '깃발이 땅에 꽂히지 않고 나를 따라다녀요. 움직이면서 회복하고 밀어내요.'],
  thspear: ['벼락 길', '벼락이 창끝만이 아니라 창이 날아간 길 위 두 곳에도 떨어져 줄 선 적을 튕겨 내요.'],
  shsurf: ['벼랑 쏟기', '끝에서 실린 적을 앞이 아니라 저마다 가장 가까운 섬 끝 쪽으로 쏟아 버려요.'],
  rampart: ['빨아들이는 벽', '벽이 2초 동안 둘레 적을 끌어당긴 뒤 한꺼번에 세게 밀어내요.'],
  gust: ['되돌이 바람', '돌풍이 나갔다가 0.4초 뒤 되돌아오며 멀리 있던 적을 내 앞으로 끌어와 한 번 더 때려요.'],
  twister: ['올리는 회오리', '회오리에 휘말린 적이 하늘로 떠올라요. 뜬 적은 살짝만 밀어도 멀리 날아가요.'],
  bolt: ['튀는 번개', '맞은 적에게서 번개가 두 번 더 튀어 다른 적을 때려요(한 번에 70%).'],
  chain: ['번개 그물', '번개가 지나간 적들을 마지막에 한가운데로 끌어 모아요.'],
  cloud: ['번개 구름 옷', '구름이 있는 동안 1초마다 가까운 적에게 번개를 떨어뜨려요.'],
  mist: ['흘러가는 안개', '안개가 앞으로 천천히 흘러가며 안의 적을 함께 밀고 가요. 섬 끝 쪽으로 깔면 떨어져요.'],
  updraft: ['옆바람 기둥', '띄운 적을 0.7초 뒤 저마다 가장 가까운 섬 끝 쪽으로 불어 날려요.'],
  orbs: ['흩어지는 구슬', '1.5초 돈 뒤 구슬이 여섯 갈래 번개로 터져 사방으로 꿰뚫고 밀어내요.'],
  cloudstep: ['올려 타기', '구름이 지나간 길 위의 적이 모두 하늘로 떠올라요.'],
  slash3: ['밀고 가는 베기', '벨 때마다 한 걸음씩 앞으로 나아가며 앞의 적을 밀고 가요.'],
  whirl: ['털어 내는 돌기', '돌기가 끝날 때 둘레 적을 모두 크게 베어 바깥으로 털어 내요.'],
  dashcut: ['끌고 가르기', '가른 적을 끝까지 끌고 가 내 앞에 모은 뒤 앞으로 내던져요.'],
  parry: ['흘려 넘기기', '받아넘긴 적을 띄워 가장 가까운 섬 끝 쪽으로 내던져요.'],
  mark: ['터지는 약점', '표식이 붙은 적이 쓰러지거나 표식이 끝나면 그 자리가 터져 둘레 적을 밀어내요.'],
  shadow: ['그림자 띄우기', '벤 적이 모두 하늘로 떠올라요. 뜬 적은 살짝 밀어도 멀리 날아가요.'],
  upcut: ['넘겨 베기', '올려 벤 적을 머리 너머 내 뒤쪽으로 넘겨 던져요.'],
  kick: ['세 갈래 차기', '걷어찬 적 둘레의 두 적도 저마다 가장 가까운 섬 끝 쪽으로 차 보내요.'],
  tether: ['사슬 채찍', '1.2초 뒤 사슬을 끌어당기는 대신 휘둘러 묶인 적을 저마다 섬 끝 쪽으로 내던져요.'],
  pshot: ['밀고 가는 화살', '화살이 꿰뚫은 적을 날아가는 쪽으로 함께 밀고 가요.'],
  rain: ['걸어가는 화살비', '화살비가 앞으로 천천히 옮겨 가며 내려요.'],
  trap: ['튕겨 올리는 덫', '덫을 밟은 적과 둘레 적이 하늘로 튀어 올라 가장 가까운 섬 끝 쪽으로 날아가요.'],
  net: ['끌어오는 그물', '그물이 1초 뒤 내 쪽으로 당겨져 걸린 적을 모두 발밑으로 끌고 와요.'],
  roll: ['앞구르기', '뒤가 아니라 앞으로 적 사이를 굴러 지나가며 넘어뜨리고, 돌아서 쏴요.'],
  hawk: ['낚아채는 매', '매가 덮친 적을 낚아채 하늘로 띄우고 섬 끝 쪽으로 끌고 가요.'],
  hook: ['줄 타고 건너기', '적을 끌어오는 대신 내가 줄을 타고 날아가 도착하며 적을 앞으로 걷어차요.'],
  spring: ['겹 튕김', '튀어 오른 적이 내려앉을 때 한 번 더 튕기며 둘레 적을 밀어내요.'],
  lure: ['끌고 다니는 미끼', '미끼가 줄에 묶여 내 뒤를 따라다녀요. 적이 미끼를 쫓아 내 뒤로 몰려요.'],
  toll: ['땅 울림 줄', '내리친 자리에서 울림이 앞으로 세 번 뻗어 나가며 줄 선 적을 밀어내요.'],
  wave: ['모으는 파동', '파동이 바깥에서 안으로 좁혀 들어오며 둘레 적을 내 앞으로 끌어 모아요.'],
  echo: ['걸어가는 메아리', '분신이 앞으로 천천히 걸어가며 울려요.'],
  resound: ['자리 바꾸기', '가장 먼 메아리 분신과 자리를 바꾸고 두 곳에서 함께 울려요.'],
  clang: ['금 가는 소리', '맞은 적에게 3초 동안 금이 가요. 금 간 적을 다음에 때리면 크게 튕겨 날아가요.'],
  dome: ['가두는 종', '나를 감싸는 것과 함께 가까운 적 무리에도 종을 씌워 안의 적을 2.5초 가둬요.'],
  pullbell: ['벼랑 종', '한가운데가 아니라 가장 가까운 섬 끝으로 적을 끌어당긴 뒤 울려 떨어뜨려요.'],
  eleap: ['세 번 건너기', '0.5초마다 다음 적 무리로 두 번 더 건너가며 울려요.'],
  stake: ['던져 박는 말뚝', '말뚝을 가까운 적 무리 한가운데에 던져 박고, 박히는 순간 둘레를 기절시켜요.'],
};
// 궁극 기술: 6레벨에 저절로 익히고 4번 칸에 놓인다(점수 안 씀)
const ULT = {
  warden: { id: 'ult', name: '땅울림 말뚝', br: 3, req: 6, cost: 0, cd: 40, t: 'ult', desc: '높이 뛰어올라 창을 땅에 내리꽂아요. 둘레 적을 크게 튕겨 내고 기절시켜요. 섬 끝이라면 우수수 떨어져요.' },
  drifter: { id: 'ult', name: '천 갈래 바람베기', br: 3, req: 6, cost: 0, cd: 40, t: 'ult', desc: '바람이 되어 둘레 적 사이를 휘저으며 열두 번 베어요. 그동안 맞지 않아요.' },
  trapper: { id: 'ult', name: '사냥터 열기', br: 3, req: 6, cost: 0, cd: 40, t: 'ult', desc: '둘레에 덫 여섯 개를 둥글게 깔고, 3초 동안 넓게 화살비를 퍼부어요.' },
  ringer: { id: 'ult', name: '하늘 종', br: 3, req: 6, cost: 0, cd: 40, t: 'ult', desc: '하늘에서 커다란 종을 떨어뜨려 둘레 적을 크게 때리고 2초 기절시켜요. 이어서 종소리가 세 번 더 울려요.' },
  windcaller: { id: 'ult', name: '큰바람 한 숨', br: 3, req: 6, cost: 0, cd: 40, t: 'ult', desc: '커다란 소용돌이로 둘레 적을 빨아들여 계속 때린 뒤, 한꺼번에 멀리 날려 버려요.' },
};
const skillOf = (cls, id) => id === 'ult' ? ULT[cls] : SKILLS[cls].find(q => q.id === id);
const BRANCH = { warden: ['창', '방패', '함성'], drifter: ['칼날', '바람걸음', '그림자'], windcaller: ['바람', '번개', '구름'], trapper: ['사격', '덫', '사냥'], ringer: ['울림', '메아리', '쇳소리'] };

/* ---------- 장비 ---------- */
const SLOTS = [['weapon', '무기'], ['off', '보조'], ['helm', '투구'], ['armor', '상의'], ['legs', '하의'], ['inner', '안감'], ['cloak', '망토'], ['gloves', '장갑'], ['belt', '허리띠'], ['boots', '장화'], ['amulet', '목걸이'], ['ear', '귀걸이'], ['ring1', '반지'], ['ring2', '반지'], ['sail', '돛']];
const SLOTN = Object.fromEntries(SLOTS);
// 기본 장비. ic: 그림 칸, dmg: [작은 적 최소,최대, 큰 적 최소,최대], ac: 방어력, req: {lv,str…}, cls
const BASES = [
  { id: 'spear0', n: '나무 창', s: 'weapon', ic: 'spear', cls: 'warden', dmg: [3, 7, 4, 8], spd: 1, lv: 1 },
  { id: 'spear1', n: '목동의 창', s: 'weapon', ic: 'spear', cls: 'warden', dmg: [3, 8, 4, 10], spd: 1, lv: 4 },
  { id: 'spear2', n: '쇠끝 창', s: 'weapon', ic: 'spear2', cls: 'warden', dmg: [5, 11, 6, 13], spd: .95, lv: 8, req: { str: 20 } },
  { id: 'staff0', n: '버드나무 지팡이', s: 'weapon', ic: 'staff', cls: 'windcaller', dmg: [3, 6, 3, 7], spd: 1, lv: 1 },
  { id: 'staff1', n: '바람개비 지팡이', s: 'weapon', ic: 'staff2', cls: 'windcaller', dmg: [3, 7, 3, 8], spd: 1, lv: 4, fix: { spi: 1 } },
  { id: 'staff2', n: '종이연 지팡이', s: 'weapon', ic: 'staff2', cls: 'windcaller', dmg: [4, 10, 5, 11], spd: 1.05, lv: 8, req: { spi: 22 } },
  { id: 'sword0', n: '나그네 쌍칼', s: 'weapon', ic: 'sword', cls: 'drifter', dmg: [2, 6, 3, 7], spd: 1, lv: 1 },
  { id: 'sword1', n: '갈대 쌍칼', s: 'weapon', ic: 'sword', cls: 'drifter', dmg: [3, 7, 3, 8], spd: 1.05, lv: 4 },
  { id: 'sword2', n: '서릿날 쌍칼', s: 'weapon', ic: 'sword2', cls: 'drifter', dmg: [4, 9, 5, 10], spd: 1.05, lv: 8, req: { agi: 22 } },
  { id: 'xbow0', n: '나무 석궁', s: 'weapon', ic: 'xbow', cls: 'trapper', dmg: [3, 7, 3, 7], spd: 1, lv: 1 },
  { id: 'xbow1', n: '사냥꾼 석궁', s: 'weapon', ic: 'xbow', cls: 'trapper', dmg: [3, 8, 4, 9], spd: 1, lv: 4 },
  { id: 'xbow2', n: '하늘매 석궁', s: 'weapon', ic: 'xbow2', cls: 'trapper', dmg: [5, 11, 5, 12], spd: 1, lv: 8, req: { agi: 22 } },
  { id: 'hammer0', n: '종 치는 망치', s: 'weapon', ic: 'hammer', cls: 'ringer', dmg: [4, 8, 5, 9], spd: 1, lv: 1 },
  { id: 'hammer1', n: '쇠테 망치', s: 'weapon', ic: 'hammer', cls: 'ringer', dmg: [4, 9, 5, 11], spd: .95, lv: 4 },
  { id: 'hammer2', n: '새벽 망치', s: 'weapon', ic: 'hammer2', cls: 'ringer', dmg: [6, 12, 7, 14], spd: .95, lv: 8, req: { str: 20 } },
  { id: 'dagger0', n: '짧은 칼', s: 'off', ic: 'dagger', cls: 'drifter', ac: 1, fix: { crit: 2 }, lv: 1 },
  { id: 'dagger1', n: '바람칼', s: 'off', ic: 'dagger', cls: 'drifter', ac: 1, fix: { aspd: 6 }, lv: 6 },
  { id: 'trapbox0', n: '덫 상자', s: 'off', ic: 'trapbox', cls: 'trapper', ac: 1, fix: { wreg: 8 }, lv: 1 },
  { id: 'trapbox1', n: '쇠이빨 덫 상자', s: 'off', ic: 'trapbox', cls: 'trapper', ac: 2, fix: { agi: 2 }, lv: 6 },
  { id: 'gong0', n: '손종', s: 'off', ic: 'gong', cls: 'ringer', ac: 2, fix: { hp: 8 }, lv: 1 },
  { id: 'gong1', n: '청동 손종', s: 'off', ic: 'gong', cls: 'ringer', ac: 3, fix: { vit: 2 }, lv: 6 },
  { id: 'shield0', n: '둥근 나무 방패', s: 'off', ic: 'shield', cls: 'warden', ac: 2, blk: 8, lv: 1 },
  { id: 'shield1', n: '쇠테 방패', s: 'off', ic: 'shield2', cls: 'warden', ac: 4, blk: 12, lv: 6, req: { str: 18 } },
  { id: 'bell0', n: '바람 방울', s: 'off', ic: 'bell', cls: 'windcaller', ac: 1, fix: { wreg: 10 }, lv: 1 },
  { id: 'bell1', n: '깃털 묶음', s: 'off', ic: 'feather', cls: 'windcaller', ac: 1, fix: { spi: 2 }, lv: 6 },
  { id: 'helm0', n: '가죽 두건', s: 'helm', ic: 'hood', ac: 1, lv: 1 },
  { id: 'helm1', n: '쇠 투구', s: 'helm', ic: 'helm', ac: 3, lv: 5, req: { str: 16 } },
  { id: 'helm2', n: '깃털 모자', s: 'helm', ic: 'hat', ac: 1, fix: { spi: 1 }, lv: 3 },
  { id: 'armor0', n: '누빈 옷', s: 'armor', ic: 'armor0', ac: 3, lv: 1 },
  { id: 'armor1', n: '가죽 갑옷', s: 'armor', ic: 'armor1', ac: 5, lv: 4 },
  { id: 'armor2', n: '비늘 조끼', s: 'armor', ic: 'armor2', ac: 8, lv: 8, req: { str: 20 } },
  { id: 'legs0', n: '무명 바지', s: 'legs', ic: 'legs0', ac: 1, lv: 1 },
  { id: 'legs1', n: '가죽 바지', s: 'legs', ic: 'legs1', ac: 3, lv: 4 },
  { id: 'legs2', n: '쇠미늘 다리싸개', s: 'legs', ic: 'legs2', ac: 5, lv: 8, req: { str: 18 } },
  { id: 'inner0', n: '무명 안감', s: 'inner', ic: 'inner', ac: 1, lv: 1 },
  { id: 'inner1', n: '털 안감', s: 'inner', ic: 'inner', ac: 2, fix: { res: 5 }, lv: 5 },
  { id: 'cloak0', n: '낡은 망토', s: 'cloak', ic: 'cloak', ac: 1, lv: 1 },
  { id: 'cloak1', n: '들꽃 망토', s: 'cloak', ic: 'cloak2', ac: 2, fix: { agi: 1 }, lv: 5 },
  { id: 'glove0', n: '천 장갑', s: 'gloves', ic: 'gloves', ac: 1, lv: 1 },
  { id: 'glove1', n: '가죽 장갑', s: 'gloves', ic: 'gloves', ac: 2, lv: 5 },
  { id: 'belt0', n: '새끼줄 허리띠', s: 'belt', ic: 'belt', ac: 1, lv: 1 },
  { id: 'belt1', n: '가죽 허리띠', s: 'belt', ic: 'belt', ac: 2, fix: { hp: 10 }, lv: 5 },
  { id: 'boots0', n: '짚신', s: 'boots', ic: 'boots0', ac: 0, fix: { move: 3 }, lv: 1 },
  { id: 'boots1', n: '가죽 장화', s: 'boots', ic: 'boots', ac: 2, lv: 4 },
  { id: 'amu0', n: '민들레 목걸이', s: 'amulet', ic: 'amulet', fix: { hp: 12 }, lv: 2, noench: 1 },
  { id: 'amu1', n: '조약돌 목걸이', s: 'amulet', ic: 'amulet2', fix: { ac: 2 }, lv: 5, noench: 1 },
  { id: 'ear0', n: '깃털 귀걸이', s: 'ear', ic: 'ear', fix: { agi: 1 }, lv: 2, noench: 1 },
  { id: 'ear1', n: '구리 귀걸이', s: 'ear', ic: 'ear', fix: { spi: 1 }, lv: 3, noench: 1 },
  { id: 'ring0', n: '풀잎 반지', s: 'ring', ic: 'ring', fix: { str: 1 }, lv: 2, noench: 1 },
  { id: 'ring1', n: '구리 반지', s: 'ring', ic: 'ring2', fix: { hp: 8 }, lv: 3, noench: 1 },
  { id: 'sail0', n: '헝겊 돛', s: 'sail', ic: 'sail', sail: [3, 1.3], lv: 1 },
  { id: 'sail1', n: '연잎 돛', s: 'sail', ic: 'sail2', sail: [3.5, 1.05], lv: 4 },
  { id: 'sail2', n: '갈매기 돛', s: 'sail', ic: 'sail3', sail: [4, 1], fix: { move: 5 }, lv: 8 },
];
const BASE = Object.fromEntries(BASES.map(b => [b.id, b]));
// 쓰는 물건(장비 아님)
const GOODS = {
  pot: { n: '민들레 차', ic: 'pot', d: '생명력 40% 회복', price: 25 },
  wpot: { n: '바람 사탕', ic: 'wpot', d: '바람 50% 회복', price: 20 },
  hone: { n: '바람 숫돌', ic: 'hone', d: '무기 강화 재료' },
  glue: { n: '바람 아교', ic: 'glue', d: '방어구 강화 재료' },
  bhone: { n: '축복 받은 숫돌', ic: 'bhone', d: '무기를 1~2단계 강화, 실패해도 그대로' },
  bglue: { n: '축복 받은 아교', ic: 'bglue', d: '방어구를 1~2단계 강화, 실패해도 그대로' },
  pure: { n: '맑은 샘물', ic: 'pure', d: '저주받은 장비를 정화', price: 60 },
  look: { n: '살펴보기 쪽지', ic: 'look', d: '감정 안 된 장비 하나를 감정', price: 30 },
  plank: { n: '다리 널빤지', ic: 'plank', d: '끊어진 다리를 고치는 재료', quest: 1 },
  shell: { n: '둥지 껍질', ic: 'glue', d: '둥지지기의 단단한 껍질. 다리 받침으로 써요', quest: 1 },
};
const RAR = [ // 등급: 이름, 색, 무작위 옵션 수
  { n: '보통', c: '#ece6d6', k: [0, 0], d: '#5a4a36' }, { n: '손본', c: '#6ab4ff', k: [1, 2], d: '#2a6ac8' }, { n: '이름난', c: '#ffd23a', k: [3, 4], d: '#a87a00' }, { n: '전해진', c: '#ff8a3a', k: [0, 0], d: '#c8501a' }, { n: '한 벌', c: '#5ee07a', k: [0, 0], d: '#1a9a3a' },
];
// 무작위 옵션. w: 붙는 부위(a=모두, W=무기, A=방어구, J=장신구), v: [최소, 최대](아이템 레벨 비례 보정)
const AFX = [
  { k: 'dmgp', d: '피해 +{}%', w: 'WJ', v: [6, 18] }, { k: 'ac', d: '방어력 +{}', w: 'A', v: [1, 4] }, { k: 'aspd', d: '공격 속도 +{}%', w: 'WJ', v: [4, 10] },
  { k: 'hp', d: '생명력 +{}', w: 'a', v: [6, 24] }, { k: 'wind', d: '바람 +{}', w: 'a', v: [4, 14] }, { k: 'wreg', d: '바람 회복 +{}%', w: 'AJ', v: [8, 25] },
  { k: 'crit', d: '치명타 +{}%', w: 'WJ', v: [2, 6] }, { k: 'move', d: '이동 속도 +{}%', w: 'A', v: [3, 8] }, { k: 'thorn', d: '맞으면 {} 되돌려줌', w: 'A', v: [2, 8] },
  { k: 'kb', d: '밀어내기 +{}%', w: 'W', v: [15, 40] }, { k: 'str', d: '힘 +{}', w: 'a', v: [1, 4] }, { k: 'agi', d: '민첩 +{}', w: 'a', v: [1, 4] },
  { k: 'vit', d: '인내 +{}', w: 'a', v: [1, 4] }, { k: 'spi', d: '숨 +{}', w: 'a', v: [1, 4] }, { k: 'res', d: '모든 저항 +{}%', w: 'AJ', v: [4, 12] },
  { k: 'lifek', d: '처치 시 생명력 +{}', w: 'WJ', v: [1, 4] }, { k: 'windk', d: '처치 시 바람 +{}', w: 'WJ', v: [1, 3] }, { k: 'blk', d: '막기 확률 +{}%', w: 'A', v: [3, 8] },
  { k: 'xp', d: '경험치 +{}%', w: 'J', v: [3, 8] }, { k: 'find', d: '좋은 물건 찾기 +{}%', w: 'AJ', v: [6, 18] }, { k: 'sk0', d: '{br0} 갈래 스킬 +1', w: 'WJ', v: [1, 1], rare: 1 },
  { k: 'sk1', d: '{br1} 갈래 스킬 +1', w: 'WJ', v: [1, 1], rare: 1 }, { k: 'sk2', d: '{br2} 갈래 스킬 +1', w: 'WJ', v: [1, 1], rare: 1 }, { k: 'mind', d: '최소 피해 +{}', w: 'W', v: [1, 3] },
];
const AFXK = Object.fromEntries(AFX.map(a => [a.k, a]));
// 이름난 장비 이름 = 앞말 + 부위 말
const NM1 = ['바람결', '늦가을', '들꽃', '소금빛', '새벽', '해질녘', '솜털', '풍차지기', '잿빛', '구름결', '빗방울', '서리', '종다리', '보릿고개', '물안개', '첫눈', '달무리', '갈대'];
const NM2 = { weapon: ['찌르개', '바늘', '가시', '꼬챙이'], weaponS: ['가지', '회초리', '부지깽이', '지휘봉'], weaponD: ['쌍날', '칼바람', '두 갈래'], weaponT: ['석궁', '활시위', '매부리'], weaponR: ['망치', '종채', '쇠메'], off: ['울', '덮개', '방울', '등딱지'], helm: ['머리쓰개', '갓', '고깔'], armor: ['겉옷', '두루마기', '가죽옷'], legs: ['바지', '다리싸개', '잠방이'], inner: ['속옷', '내의'], cloak: ['날개', '두름', '자락'], gloves: ['손싸개', '토시'], belt: ['띠', '고리'], boots: ['발싸개', '걸음', '신'], amulet: ['매듭', '부적'], ear: ['방울', '고리'], ring: ['가락지', '고리'], sail: ['돛폭', '날개천'] };
// 전해진 장비(맛보기판 2종) · 한 벌(민들레 나그네 3종)
const UNIQ = [
  { id: 'u_late', n: '늦바람', base: 'spear1', story: '다리가 끊기던 날 섬 끝에 꽂혀 있던 창. 아직도 그날 바람이 남아 있다.', fx: [['dmgp', 30], ['kb', 100], ['windk', 3], ['agi', 3]], lv: 6 },
  { id: 'u_twin', n: '쌍둥이 바람', base: 'sword1', story: '갈라진 섬 양쪽에서 하나씩 찾았다는 칼 두 자루. 맞대면 휘파람 소리가 난다.', fx: [['dmgp', 25], ['aspd', 15], ['crit', 6], ['agi', 3]], lv: 6 },
  { id: 'u_hawkeye', n: '매눈', base: 'xbow1', story: '늙은 매사냥꾼이 남긴 석궁. 시위를 당기면 멀리 있는 것이 가까이 보인다.', fx: [['dmgp', 25], ['crit', 8], ['windk', 2], ['sk1', 1]], lv: 6 },
  { id: 'u_dawnbell', n: '새벽 종치기', base: 'hammer1', story: '다리가 끊기던 날 아침, 이 망치로 친 종소리를 듣고 사람들이 섬 안쪽으로 달아났다.', fx: [['dmgp', 25], ['hp', 30], ['vit', 4], ['sk0', 1]], lv: 6 },
  { id: 'u_cloudfan', n: '작은 구름 부채', base: 'staff1', story: '솔바람이 어릴 적 쓰던 지팡이 끝에 구름 한 조각이 엉겨 붙었다.', fx: [['dmgp', 25], ['spi', 5], ['wreg', 40], ['sk1', 1]], lv: 6 },
  { id: 'u_millcap', n: '풍차지기 고깔', base: 'helm2', story: '바람이 멎은 뒤에도 하루도 빠짐없이 풍차를 닦던 사람의 모자.', fx: [['ac', 4], ['hp', 30], ['xp', 8], ['res', 10]], lv: 4 },
];
const SETS = { dandelion: { n: '민들레 나그네', parts: [['helm0', '나그네 두건'], ['cloak1', '나그네 망토'], ['boots0', '나그네 짚신']], bonus: [[2, [['move', 8], ['hp', 20]]], [3, [['xp', 10], ['windk', 2], ['find', 20]]]] } };

/* ---------- 강화 ---------- */
const SAFE = { weapon: 6, armor: 4 };
const ENCH_RATE = { weapon: { 7: .5, 8: .35, 9: .2, 10: .1 }, armor: { 5: .6, 6: .45, 7: .3, 8: .2, 9: .12, 10: .08 } };
const MAXENCH = 10;

/* ---------- 밑것들(몹) ---------- */
// sz: 작은/큰 (무기 피해 열 선택), spr: 아틀라스, ai: 행동
const MOBDEF = {
  shellsnail: { n: '돌껍질 달팽이', hp: [30, 10], dmg: [4, 7, 1.1], spd: .75, r: .42, sz: 1, xp: [14, 5], atk: 2.2, ai: 'melee', spr: 'shellsnail', desc: '이끼 낀 바위를 등에 지고 다니는 달팽이. 무거워서 잘 밀리지 않고, 땅이 꺼져도 가장자리에 매달려 버텨요.' },
  fluff: { n: '보풀이', hp: [8, 4], dmg: [2, 4, .9], spd: 1.6, r: .3, sz: 0, xp: [6, 3], atk: 1, ai: 'melee', spr: 'fluff', desc: '구름 밑 먼지가 엉겨 붙은 털 뭉치. 떼로 몰려와 물어뜯어요.' },
  seed: { n: '가시씨앗', hp: [14, 6], dmg: [3, 6, 1.3], spd: 1.15, r: .32, sz: 1, xp: [10, 4], atk: 1.2, ai: 'charge', spr: 'seed', desc: '시든 껍질에 붉은 가시가 돋은 꼬투리. 쩍 벌린 입으로 들이받아요.' },
  bird: { n: '바람도둑', hp: [7, 3], dmg: [2, 4, .8], spd: 2.5, r: .28, sz: 0, xp: [7, 3], atk: .9, ai: 'dive', fly: 1, spr: 'bird', desc: '너덜너덜한 검은 깃의 새. 남의 바람을 훔쳐 날아요. 맞으면 바람이 줄어요.' },
  /* 12/7 BK '가시씨앗 2레벨이 보스보다 강하다': 장 보스 기본 한 방이 같은 레벨 보통 적의 0.3~0.5배였음 → 보스 = 그 장 보풀 계열의 약 1.3~1.5배(4h-chx 4~7장도, 서서 맞는 봇 시험 skyshot/bossfight.js), 들이받기 ×1.3→×1.1 */
  fluffking: { n: '우두머리 보풀', hp: [520, 0], dmg: [15, 23, 0], spd: 1.1, r: .9, sz: 1, xp: [400, 0], atk: 2.2, ai: 'boss', boss: 1, big: 1, spr: 'fluffking', desc: '들판의 바람을 혼자 다 먹어 치운 커다란 보풀이. 뿔 왕관을 쓰고 보풀이를 부려요.' },
  mudfluff: { n: '진흙 보풀이', hp: [16, 6], dmg: [4, 7, 1.1], spd: 1.35, r: .34, sz: 0, xp: [9, 4], atk: 1.1, ai: 'melee', spr: 'mudfluff', desc: '늪 진흙을 뒤집어쓴 보풀이. 둔하지만 질기고 세게 물어요.' },
  bogpod: { n: '늪 꼬투리', hp: [14, 5], dmg: [4, 7, 1.1], spd: .9, r: .32, sz: 1, xp: [11, 4], atk: 2.2, ai: 'spit', spr: 'bogpod', desc: '갈대 사이에 숨은 꼬투리. 거리를 두고 진흙 덩이를 뱉어요.' },
  heronling: { n: '왜가리 새끼', hp: [10, 4], dmg: [3, 6, 1], spd: 2.6, r: .28, sz: 0, xp: [9, 4], atk: .9, ai: 'dive', fly: 1, spr: 'heronling', desc: '큰 왜가리가 거느린 잿빛 새끼들. 떼로 내리꽂아요.' },
  heron: { n: '큰 왜가리', hp: [1500, 0], dmg: [32, 42, 0], spd: 1.25, r: 1, sz: 1, xp: [1200, 0], atk: 2.2, ai: 'boss', boss: 1, big: 1, heron: 1, spr: 'heron', desc: '큰바람이 멎던 날 둥지섬에 내려앉은 거대한 잿빛 새. 섬의 남은 바람을 날개 밑에 모아 두고 있어요.' },
  keeper: { n: '둥지지기', hp: [70, 20], dmg: [5, 9, 1.4], spd: 1.05, r: .55, sz: 1, xp: [60, 22], atk: 1.8, ai: 'boss', mini: 1, big: 1, spr: 'keeper', desc: '밑것 둥지를 지키는 껍질 짐승. 둥지 둘레의 땅을 시들게 해요. 쓰러뜨리면 둥지가 걷혀요.' },
};
const ELITE = [['빠른', '#9fe4ff', { spd: 1.4 }], ['단단한', '#ffd27a', { hp: 2.2 }], ['바람 두른', '#c9a8ff', { kbimm: 1, hp: 1.5 }], ['성난', '#ff8f7a', { dmg: 1.5 }], ['쪼개지는', '#b6f0a0', { hp: 1.3 }], ['불씨 두른', '#ff9a4a', { dmg: 1.2, hp: 1.2 }]]; // 12/6: 쪼개지는(쓰러지면 둘로), 불씨 두른(쓰러진 자리에 불)

/* ---------- 나침반판(모든 직업 공통 육각 판 19칸) ---------- */
// 바람 조각: 색(하늘·들불·새싹) × 품질 1~3. 둘레의 같은 색 조각 1개마다 +25%, 가운데 '바람눈' 칸은 1.5배.
// 같은 색이 3개 이상 이어지면 그 색 보너스, 세 색 보너스가 다 켜지면 '세 바람' 보너스.
const SHARD = {
  sky: { n: '하늘', c: '#5fb4f0', fx: [['wreg', 4], ['wind', 2]], set: [['wind', 8], ['wreg', 8]], d: '바람 회복·최대 바람' },
  fire: { n: '들불', c: '#f0784a', fx: [['dmgp', 2]], set: [['crit', 3], ['dmgp', 4]], d: '피해' },
  leaf: { n: '새싹', c: '#74c45a', fx: [['hp', 5]], set: [['ac', 4], ['hp', 12]], d: '생명력 (잇기: 방어력)' },
};
const SHQ = ['', '조각', '맑은 조각', '빛나는 조각'], TRIO = [['xp', 8], ['find', 10]], BOARD_LV = 3, SHD_MAX = 30;
const HEX = []; for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (Math.abs(q + r) <= 2) HEX.push([q, r]);
const HEXN = HEX.map(([q, r]) => HEX.map(([a, b], j) => Math.abs(a - q) + Math.abs(b - r) + Math.abs(a + b - q - r) === 2 ? j : -1).filter(j => j >= 0));
const HEXC = HEX.findIndex(([q, r]) => !q && !r);

/* ---------- 이야기·퀘스트 ---------- */
const NPCDEF = {
  chief: { n: '촌장 들메', row: 0 }, smith: { n: '대장장이 무쇠', row: 1 }, merchant: { n: '떠돌이 상인 얼레', row: 2 }, sage: { n: '이야기꾼 솔바람', row: 3 },
};
const QUESTS = {
  q1: { n: '끊어진 첫 다리', from: 'chief', goal: '다리 널빤지 6개를 모아 동쪽 끊어진 다리를 고치기', need: 6,
    talk: ['큰바람이 멎은 지 석 달째일세. 섬이 하루에 손톱만큼씩 가라앉고 있어.', '동쪽 다리가 끊어지면서 널빤지가 들판에 흩어졌는데, 밑것들이 그걸 물어다 둥지로 쓰고 있지 뭔가.', '널빤지 여섯 장만 찾아 주게. 이음꾼이라면 다리를 다시 놓을 수 있겠지.'],
    done: ['허허, 다리가 다시 이어졌구먼! 저 너머 바람개비 언덕까지 길이 열렸네.'] },
  q2: { n: '보풀이 소동', from: 'sage', goal: '들판의 보풀이 15마리 쓰러뜨리기', need: 15,
    talk: ['보풀이 본 적 있니? 바람이 없으니까 남은 바람을 먹으려고 구름 밑에서 올라온 녀석들이야.', '저 녀석들이 많아질수록 섬이 더 빨리 가라앉아. 열다섯 마리만 혼내 줄래?'],
    done: ['고마워. 바람이 조금 돌아온 게 느껴져. 이건 내가 끼던 반지야, 가져가.'] },
  q3: { n: '바람개비 언덕', from: 'chief', goal: '바람개비 언덕의 우두머리 보풀 쓰러뜨리기', need: 1,
    talk: ['언덕 꼭대기 바람개비가 멈춘 뒤로, 거기서 커다란 보풀이 바람을 다 빨아들이고 있다네.', '녀석을 쓰러뜨리고 바람개비 표지에 손을 얹어 주게. 섬에 숨이 조금은 돌아올 걸세.'],
    done: ['들리나? 바람개비가 돌아가는 소리… 석 달 만이야.', '허나 저 멀리 둥지섬 쪽 하늘이 심상치 않네. 큰 날개 그림자를 봤다는 사람이 있어.'] },
  q4: { n: '무쇠의 심부름', from: 'smith', goal: '바람 숫돌 3개 가져오기', need: 3,
    talk: ['강화하는 법 알려 줄까? 들판 밑것들이 가끔 바람 숫돌을 떨궈. 세 개만 갖다 줘.', '무기는 +6, 방어구는 +4까지는 절대 안 깨져. 그 위로는 운이지. 실패하면 한 단계 내려가고.'],
    done: ['좋아, 이건 수고비. 축복 받은 숫돌이야. 실패해도 그대로고 한 번에 두 단계 오를 때도 있지.'] },
  q5: { n: '갈대 늪 가는 다리', from: 'chief', goal: '둥지지기를 쓰러뜨려 둥지 껍질 3개를 모아 언덕 동쪽 다리를 고치기', need: 3,
    talk: ['바람개비 언덕 동쪽으로 갈대 늪 가는 다리가 있었지. 그것마저 끊겼다네.', '둥지지기 껍질은 돌처럼 단단해서 다리 받침으로 그만이야. 세 개만 모아 다리를 다시 놓아 주게.', '늪을 지나면 둥지섬일세. 큰 날개 그림자가 내려앉은 곳이지.'],
    done: ['갈대 늪까지 길이 열렸구먼! 저 늪 끝 둥지섬… 조심하게, 이음꾼.'] },
  q6: { n: '갈대 늪 정리', from: 'sage', goal: '갈대 늪의 밑것 20마리 쓰러뜨리기', need: 20,
    talk: ['갈대 늪엔 진흙 보풀이랑 꼬투리가 들끓는대. 꼬투리는 멀리서 진흙을 뱉으니까 가까이 붙어서 혼내 줘.', '스무 마리쯤 줄이면 늪 바람이 맑아질 거야.'],
    done: ['늪에서 바람 냄새가 나기 시작했어. 고마워, 이건 내가 아끼던 귀걸이야.'] },
  q7: { n: '둥지섬의 큰 왜가리', from: 'chief', goal: '둥지섬의 큰 왜가리를 쓰러뜨리고 둥지섬 바람개비 표지에 손 얹기', need: 1,
    talk: ['둥지섬의 큰 왜가리가 날개 밑에 섬의 바람을 모조리 감춰 두었다네. 그래서 민들레 섬이 가라앉는 게야.', '녀석은 부리로 찌르고, 날개로 밀쳐 내고, 새끼들을 불러. 성이 나면 하늘에서 깃털을 퍼붓는다지.', '섬 끝으로 밀려나지 않게 조심하게. 녀석을 쓰러뜨리면 민들레 섬에 다시 숨이 돌 걸세.'],
    done: ['…들리나? 섬 밑에서 바람이 올라오는 소리. 민들레 섬이 가라앉기를 멈췄어!', '자네 덕일세, 이음꾼. 허나 큰바람이 멎은 까닭은 아직 저 너머, 녹슨 풍차 군도에 있다는 소문이야.', '바람개비 표지에 바람길이 열렸네. 준비되면 건너가 보게.'] },
};
const STORY_INTRO = ['큰바람이 멎었다.', '섬을 잇던 다리가 끊어지고, 섬들은 아주 조금씩 구름바다로 가라앉고 있다.', '헝겊 돛 하나에 몸을 맡기고 민들레 섬에 내려앉은 당신은 — 끊어진 길을 다시 잇는 이음꾼.'];


/* =================== 세계: 섬·다리·소품 =================== */
// 바닥 칸: 0 하늘(빈칸) 1 풀 2 흙길 3 다리 4 끊어진 다리 5 돌바닥
const TW = 64, TH = 32; // 1배 화면에서 칸 마름모 크기
const iso = (x, y) => [(x - y) * TW / 2, (x + y) * TH / 2];
const unIso = (sx, sy) => [(sx / (TW / 2) + sy / (TH / 2)) / 2, (sy / (TH / 2) - sx / (TW / 2)) / 2];
function noise2(seed) { // 값 잡음(부드러운 0~1)
  const R = srand(seed), N = 64, g = new Float32Array(N * N); for (let i = 0; i < g.length; i++) g[i] = R();
  const at = (x, y) => g[((y % N + N) % N) * N + ((x % N + N) % N)], sm = t => t * t * (3 - 2 * t);
  return (x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0); return lerp(lerp(at(x0, y0), at(x0 + 1, y0), fx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), fx), fy); };
}
function makeWorld(seed, ch) {
  ch = ch || 1;
  const W = 152, H = 84, R = srand(seed), nz = noise2(seed + 7), nz2 = noise2(seed + 13);
  const g = new Uint8Array(W * H), isl = new Int16Array(W * H).fill(-1), depth = new Float32Array(W * H);
  const id = (x, y) => y * W + x, inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const islands = [];
  // 섬 모양 = 각도마다 반지름이 다른 둥근 땅(잡음). 칸은 가운데 점이 땅 안이면 땅.
  const shape = (s, x, y) => { const dx = x - s.cx, dy = y - s.cy, a = Math.atan2(dy, dx); if (s.capes) for (const [px, py, cr, cj] of s.capes) if (Math.hypot(x - px, y - py) < cr * (1 + .15 * nz(x * .3 + cj, y * .3))) return Math.hypot(dx, dy) + .01; return s.r * (1 + .18 * Math.sin(a * 3 + s.ph) + .12 * Math.sin(a * 5 + s.ph * 2) + .07 * Math.sin(a * 11 + s.ph * 3) + .22 * (nz(x * .15, y * .15) - .5)); };
  function blob(cx, cy, r, kind) {
    const k = islands.length, s = { cx, cy, r, kind, k, ph: R() * 10 }; islands.push(s);
    for (let y = Math.floor(cy - r * 1.6); y <= cy + r * 1.6; y++) for (let x = Math.floor(cx - r * 1.6); x <= cx + r * 1.6; x++) {
      if (!inb(x, y)) continue; const d = Math.hypot(x + .5 - cx, y + .5 - cy), rr = shape(s, x + .5, y + .5);
      if (d < rr) { g[id(x, y)] = 1; isl[id(x, y)] = k; depth[id(x, y)] = 1 - d / rr; }
    }
    return k;
  }
  // 섬 배치(맛보기판): 마을 섬 → 들판 섬 4~5개 → (끊어진 다리) → 바람개비 언덕
  const town = blob(16, 42, 10.5, 'town'); let fi, hill, mi = [], nestI = -1, ci = [];
  const nm = (k, n, lv) => { islands[k].name = n; islands[k].lv = lv; return k; };
  if (ch === 2) { // 2장 녹슨 풍차 군도: 풍차 섬 4 → (끊어진 쇠사슬 다리) → 사슬 섬 2 → 큰 풍차섬(삐걱 파수꾼)
    nm(town, '쇠바퀴 마을');
    const F = [[36, 26, 8], [37, 58, 8.5], [56, 42, 9], [74, 24, 8]].map(([x, y, r]) => [x + R() * 2 - 1, y + R() * 2 - 1, r + R()]);
    fi = F.map(([x, y, r], i) => nm(blob(x, y, r, 'mill'), ['방앗간 들', '아랫 풍차밭', '가운데 풍차섬', '삐걱 언덕'][i], C2_LV[i]));
    ci = [[92, 50, 8.5], [110, 28, 8]].map(([x, y, r], i) => nm(blob(x, y, r, 'mill'), ['사슬 나루', '톱니 벌판'][i], C2_LV[4 + i]));
    hill = nm(blob(130, 52, 9.5, 'gear'), '큰 풍차섬', [24, 25]);
  } else if (ch === 3) { // 3장 닻 내린 항구: 선창 섬 4 → (끊어진 줄다리) → 나루 섬 2 → 녹슨 정박장(녹슨 비행선)
    nm(town, '닻돌 항구');
    const F = [[36, 26, 8], [38, 58, 8.5], [57, 42, 9], [76, 62, 8]].map(([x, y, r]) => [x + R() * 2 - 1, y + R() * 2 - 1, r + R()]);
    fi = F.map(([x, y, r], i) => nm(blob(x, y, r, 'dock'), ['소금 부두', '그물 말리는 터', '가운데 선창', '갈매기 바위'][i], C3_LV[i]));
    ci = [[93, 28, 8.5], [112, 50, 8]].map(([x, y, r], i) => nm(blob(x, y, r, 'dock'), ['밧줄 나루', '따개비 여울'][i], C3_LV[4 + i]));
    hill = nm(blob(132, 30, 9.5, 'wreck'), '녹슨 정박장', [32, 34]);
  } else if (ch >= 4) { // 4~7장: 같은 틀(들판 4 → 끊어진 다리 → 나루 2 → 보스 섬)
    const C = CHX[ch]; nm(town, C.town);
    fi = C.F.map(([x, y, r]) => [x + R() * 2 - 1, y + R() * 2 - 1, r + R()]).map(([x, y, r], i) => nm(blob(x, y, r, C.kind), C.isl[i], C.lv[i]));
    ci = C.C.map(([x, y, r], i) => nm(blob(x, y, r, C.kind), C.ci[i], C.lv[4 + i]));
    hill = nm(blob(C.H[0], C.H[1], C.H[2], C.hkind), C.hill, C.hlv);
  } else {
    nm(town, '민들레 마을');
    const F = [[34, 30, 8], [37, 54, 8.5], [53, 40, 9], [62, 22, 7.5], [66, 60, 7.5]].map(([x, y, r]) => [x + R() * 3 - 1.5, y + R() * 3 - 1.5, r + R() * 1.2]);
    fi = F.map(([x, y, r], i) => nm(blob(x, y, r, 'field'), ['동쪽 들판', '남쪽 들판', '가운데 들판', '윗 들판', '아랫 들판'][i], ISL_LV[i]));
    hill = nm(blob(86, 30, 8.5, 'hill'), '바람개비 언덕', [7, 9]);
    // 1장 뒷부분: 언덕 너머 갈대 늪 섬 3개 → 둥지섬(큰 왜가리)
    mi = [[105, 20, 7.5], [109, 47, 8.2], [126, 31, 8]].map(([x, y, r], i) => nm(blob(x, y, r, 'marsh'), ['갈대 늪 어귀', '갈대 나루', '안쪽 갈대 늪'][i], MARSH_LV[i]));
    nestI = nm(blob(143, 54, 9, 'heron'), '둥지섬', [13, 15]);
  }
  // 작은 떠돌이 바위섬(장식)
  for (let i = 0; i < 11; i++) { const x = 10 + R() * 135, y = 6 + R() * 74; let ok = true; for (const s of islands) if (Math.hypot(s.cx - x, s.cy - y) < s.r + 5) ok = false; if (ok) blob(x, y, 1.6 + R() * 1.4, 'rock'); }
  // 곶(12/6 BK '맵 모양이 단순하지 않게'): 큰 섬마다 바깥 바다 쪽으로 1~3개 튀어나온 땅. 이웃 섬 쪽은 피하고, 다른 땅과 3칸 안에 닿으면 그 곶은 버린다.
  for (const s of islands.slice()) { if (s.kind === 'rock' || s.r < 6) continue; const nb = islands.filter(o => o !== s && o.kind !== 'rock' && Math.hypot(o.cx - s.cx, o.cy - s.cy) < s.r + o.r + 16).map(o => Math.atan2(o.cy - s.cy, o.cx - s.cx));
    const n = 1 + Math.floor(R() * 3); for (let j = 0, t = 0; j < n && t < 16; t++) { const a = R() * TAU; if (nb.some(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 1.0)) continue;
      const cr = s.r * (.38 + R() * .2), d0 = s.r * (.68 + R() * .15), px = s.cx + Math.cos(a) * d0, py = s.cy + Math.sin(a) * d0, cp = [px, py, cr, s.capes ? s.capes.length + 1 : 1], cells = [];
      const inCape = (x, y) => Math.hypot(x - px, y - py) < cr * (1 + .15 * nz(x * .3 + cp[3], y * .3)); let bad = false;
      for (let y = Math.floor(py - cr - 4); y <= py + cr + 4 && !bad; y++) for (let x = Math.floor(px - cr - 4); x <= px + cr + 4; x++) { if (!inb(x, y)) { if (Math.hypot(x + .5 - px, y + .5 - py) < cr + 1) { bad = true; break; } continue; } const k2 = isl[id(x, y)];
        if (k2 >= 0 && k2 !== s.k && Math.hypot(x + .5 - px, y + .5 - py) < cr * 1.15 + 3) { bad = true; break; } if (!g[id(x, y)] && inCape(x + .5, y + .5)) cells.push([x, y]); }
      if (bad || px - cr < 3 || py - cr < 3 || px + cr > W - 3 || py + cr > H - 3) continue; j++; (s.capes = s.capes || []).push(cp);
      for (const [x, y] of cells) { const i2 = id(x, y); g[i2] = 1; isl[i2] = s.k; depth[i2] = Math.max(.05, (1 - Math.hypot(x + .5 - px, y + .5 - py) / cr) * .6); } } }
  // 다리: 두 섬 사이를 x축 → y축 순서로 잇는 2칸 너비 길. 빈칸만 다리로 바꾼다.
  const bridges = [];
  function bridge(a, b, broken) {
    const A = islands[a], B = islands[b], cells = [];
    let x = Math.round(A.cx), y = Math.round(A.cy); const tx = Math.round(B.cx), ty = Math.round(B.cy);
    const put = (x, y) => { for (const [ox, oy] of [[0, 0], [0, 1], [1, 0]]) { const X = x + ox, Y = y + oy; if (!inb(X, Y)) continue; const i = id(X, Y); if (g[i] === 0) { g[i] = broken ? 4 : 3; cells.push(i); } else if (g[i] !== 3 && g[i] !== 4) land.push(i); } }, land = [];
    const vert = Math.abs(ty - y) > Math.abs(tx - x);
    if (!vert) { while (x !== tx) { put(x, y); x += Math.sign(tx - x); } while (y !== ty) { put(x, y); y += Math.sign(ty - y); } }
    else { while (y !== ty) { put(x, y); y += Math.sign(ty - y); } while (x !== tx) { put(x, y); x += Math.sign(tx - x); } }
    // 다리 끝은 땅 쪽으로 1~2칸 더 깐다(둥근 섬 가장자리와 이어지게)
    const ends = land.filter(i => { const X = i % W, Y = (i / W) | 0; for (let yy = Y - 2; yy <= Y + 2; yy++) for (let xx = X - 2; xx <= X + 2; xx++) if (inb(xx, yy) && (g[id(xx, yy)] === 3 || g[id(xx, yy)] === 4) && Math.hypot(xx - X, yy - Y) < 2.2) return true; return false; });
    bridges.push({ a, b, cells, ends, broken: !!broken }); return bridges.length - 1;
  }
  let bq, bq2 = -1;
  if (ch >= 2) { bridge(town, fi[0]); bridge(town, fi[1]); bridge(fi[0], fi[2]); bridge(fi[1], fi[2]); bridge(fi[2], fi[3]);
    bq = bridge(fi[2], ci[0], true); bridge(ci[0], ci[1]); bridge(ci[1], hill); }
  else { bridge(town, fi[0]); bridge(town, fi[1]); bridge(fi[0], fi[2]); bridge(fi[1], fi[2]); bridge(fi[2], fi[3]); bridge(fi[2], fi[4]);
    bq = bridge(fi[3], hill, true);
    bq2 = bridge(hill, mi[0], true); bridge(mi[0], mi[1]); bridge(mi[1], mi[2]); bridge(mi[2], nestI); }
  // 길(흙): 마을 광장, 다리 입구 쪽 흙길
  const tI = islands[town];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = id(x, y); if (g[i] !== 1) continue;
    const dT = Math.hypot(x - tI.cx, y - tI.cy); if (isl[i] === town && dT < 3.2) g[i] = 5;
    else if (nz2(x * .22, y * .22) > (islands[isl[i]] && islands[isl[i]].kind === 'marsh' ? .58 : .7) && isl[i] !== town) { let ok = 1; for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) if (!inb(xx, yy) || !g[id(xx, yy)]) ok = 0; if (ok) g[i] = 2; } }
  const bm = new Uint8Array(W * H); for (const b of bridges) { for (const i of b.cells) bm[i] = 1; for (const i of b.ends) bm[i] = 2; }
  const Wd = { ch, W, H, g, isl, depth, islands, bridges, bq, bq2, mi, nestI, ci, town, fi, hill, id, inb, nz, seed, bm, shape };
  for (const s2 of islands) s2.poly = contour(Wd, s2);
  return Wd;
}
// 섬 둘레 점(월드 좌표): 각도마다 바깥으로 걸어가며 땅이 끝나는 곳
function contour(Wd, s) {
  const N = Math.round(clamp(s.r * 16, 36, 180)), out = [];
  for (let i = 0; i < N; i++) { const a = i / N * TAU, c = Math.cos(a), sn = Math.sin(a); let t = 0; while (t < s.r * 2 && Math.hypot(c * t, sn * t) < Wd.shape(s, s.cx + c * t, s.cy + sn * t)) t += .03; out.push([s.cx + c * t, s.cy + sn * t]); }
  return out;
}
function onLand(Wd, x, y) { // 정확한(둥근) 땅 판정
  const X = Math.floor(x), Y = Math.floor(y); let k = Wd.isl[Wd.id(X, Y)];
  if (k < 0) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!Wd.inb(X + ox, Y + oy)) continue; const k2 = Wd.isl[Wd.id(X + ox, Y + oy)]; if (k2 >= 0) { k = k2; break; } }
  if (k < 0) return false; const s = Wd.islands[k]; return Math.hypot(x - s.cx, y - s.cy) < Wd.shape(s, x, y);
}
const ground = (Wd, x, y) => { const X = Math.floor(x), Y = Math.floor(y); if (!Wd.inb(X, Y)) return 0; const i = Wd.id(X, Y), t = Wd.g[i]; if (Wd.bm[i]) return t === 4 ? 0 : 3; if (Wd.holes && Wd.holes.length && holeAt(Wd, x, y)) return 0; return onLand(Wd, x, y) ? (t || 1) : 0; };
const walk = (Wd, x, y) => { const X = Math.floor(x), Y = Math.floor(y); if (!Wd.inb(X, Y) || Wd.block && Wd.block[Wd.id(X, Y)]) return false; return ground(Wd, x, y) > 0; };

// 소품 배치. 소품 = {k: 아틀라스 키, x, y, foot}
function placeProps(Wd, PM) {
  const R = srand(Wd.seed + 99), props = [], block = Wd.block = new Uint8Array(Wd.W * Wd.H);
  const free = (x, y, r) => { for (let yy = Math.floor(y - r); yy <= y + r; yy++) for (let xx = Math.floor(x - r); xx <= x + r; xx++) { if (!Wd.inb(xx, yy)) return false; const t = Wd.g[Wd.id(xx, yy)]; if (t !== 1 && t !== 2 || block[Wd.id(xx, yy)] === 2) return false; } return true; };
  const add = (k, x, y, solid) => { const m = PM[k] || CPM[k]; if (!m) return; const foot = m[6] * (/^(home|tavern|market|smithy|windmill|ruin|grain|watermill|tower|church|lumbermill|tent|scaff|stage)/.test(k) ? .62 : 1);
    // 섬 가장자리에 걸치지 않게 안쪽으로 당김
    { const X0 = Math.floor(x), Y0 = Math.floor(y), kk = Wd.isl[Wd.id(X0, Y0)], S = Wd.islands[kk >= 0 ? kk : 0], rr = foot + .9; for (let n = 0; n < 16; n++) { let ok = true; for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; if (!onLand(Wd, x + Math.cos(a) * rr, y + Math.sin(a) * rr)) { ok = false; break; } } if (ok) break; const dx = S.cx - x, dy = S.cy - y, d = Math.hypot(dx, dy) || 1; x += dx / d * .3; y += dy / d * .3; } }
    props.push({ k, x, y, foot });
    if (solid !== false) for (let yy = Math.floor(y - foot); yy <= y + foot; yy++) for (let xx = Math.floor(x - foot); xx <= x + foot; xx++) if (Wd.inb(xx, yy) && Math.hypot(xx + .5 - x, yy + .5 - y) < foot + .35) block[Wd.id(xx, yy)] = 1;
    // 길 막지 않게 주변 1칸 예약
    for (let yy = Math.floor(y - foot - 1); yy <= y + foot + 1; yy++) for (let xx = Math.floor(x - foot - 1); xx <= x + foot + 1; xx++) if (Wd.inb(xx, yy) && !block[Wd.id(xx, yy)]) block[Wd.id(xx, yy)] = 2; };
  // 다리 입구 3칸은 비워 둔다
  for (const b of Wd.bridges) for (const c of b.cells) { const x = c % Wd.W, y = (c / Wd.W) | 0; for (let yy = y - 3; yy <= y + 3; yy++) for (let xx = x - 3; xx <= x + 3; xx++) if (Wd.inb(xx, yy) && Wd.g[Wd.id(xx, yy)] && !block[Wd.id(xx, yy)]) block[Wd.id(xx, yy)] = 2; }
  const T = Wd.islands[Wd.town];
  // 마을: 집·풍차·대장간·시장·우물 (광장 둘레)
  // 장마다 마을 건물이 다르게 (대장간·시장은 NPC 자리라 그대로)
  const TC = Wd.ch >= 4 ? (CHX[Wd.ch] && CHX[Wd.ch].src || Wd.ch) : Wd.ch;
  const RB = { 1: ['windmill', 'home1', 'home2', 'tavern'], 2: ['windmill', 'lumbermill', 'scaff', 'home2'], 3: ['watermill', 'tent', 'home1', 'tower'], 4: ['lumbermill', 'tent', 'home2', 'grain'],
    5: ['tower', 'home2', 'scaff', 'church'], 6: ['church', 'ruin', 'tower', 'home1'], 7: ['windmill', 'stage', 'home1', 'church'] }[TC] || ['windmill', 'home1', 'home2', 'tavern'];
  // 장마다 마을 배치가 달라 보이게(12/6 스팀 기준 평가 '마을이 장마다 같은 배치'): 광장 둘레를 장마다 돌리거나 뒤집는다. NPC·우물·창고도 같이 옮겨요.
  const TF = [(x, y) => [x, y], (x, y) => [x, y], (x, y) => [-y, x], (x, y) => [-x, y], (x, y) => [y, -x], (x, y) => [x, -y], (x, y) => [-x, -y], (x, y) => [y, x]][Wd.ch === 8 ? 0 : Wd.ch] || ((x, y) => [x, y]);
  const at = (dx, dy) => { const [a, b] = TF(dx, dy); return [T.cx + a, T.cy + b]; };
  const ring = [[RB[0], -6, -5], [RB[1], -6.5, 2.5], [RB[2], -2.5, 6.5], ['smithy', 5.5, -5.5], ['market', 6.2, 3], [RB[3], -1, -7.5]];
  for (const [k, dx, dy] of ring) add(k, ...at(dx, dy));
  add('well', ...at(0.2, -0.2)); Wd.wellAt = at(1.5, -1.5); Wd.stashAt = at(-4.6, 3.6);
  // 광장 잔짐: 그 장 소품(작은 것) 가운데서 골라 놓고, 없으면 예전 통·상자
  { const CC = Wd.ch === 8 ? 0 : (Wd.ch >= 4 ? TC : Wd.ch), SM = Object.keys(CPM).filter(k => k.startsWith('c' + CC + '_') && CPM[k][6] <= .5), D0 = ['barrel', 'crateB', 'sack', 'barrow', 'lumber', 'flag', 'crateS', 'bucket'];
    [[4, -3], [4.6, -2.2], [3.6, 4.6], [-4, 4.4], [-4.4, -2.6], [2.6, 2.4], [5.4, 1.3], [1.6, -1.6]].forEach(([dx, dy], i) => { const k = SM.length && i % 2 === 0 && i !== 6 ? SM[(i / 2 + Wd.ch) % SM.length] : D0[i]; add(k, ...at(dx, dy), k === D0[i] ? undefined : false); }); }
  Wd.npcAt = { chief: at(-1.6, 1.8), smith: at(3.6, -3.6), merchant: at(3.8, 2.2), sage: at(-3.4, -1.2) };
  Wd.wps = [{ n: '민들레 마을', x: T.cx + 1.6, y: T.cy + .2, on: 1 }];
  const Hh = Wd.islands[Wd.hill];
  if (Wd.ch === 3) { Wd.wps[0].n = '닻돌 항구'; const C0 = Wd.islands[Wd.ci[0]]; Wd.wps.push({ n: '밧줄 나루', x: C0.cx - 1.5, y: C0.cy + 2, on: 0 }, { n: '녹슨 정박장', x: Hh.cx - 3, y: Hh.cy + 3.5, on: 0 });
    add('ruin', Hh.cx + 4.5, Hh.cy - 3.5); add('lumber', Hh.cx - 5, Hh.cy - 2.5); add('crateB', Hh.cx + 4.5, Hh.cy + 2.5); add('barrel', Hh.cx - 4.5, Hh.cy + 3);
    for (const k of [Wd.town, ...Wd.fi, ...Wd.ci]) { const s = Wd.islands[k], n = k === Wd.town ? 3 : 4; for (let i = 0; i < n; i++) { const a = R() * TAU, d = s.r * (k === Wd.town ? .78 : .45 + R() * .3); add(['crateB', 'barrel', 'crateS', 'sack', 'lumber'][Math.floor(R() * 5)], s.cx + Math.cos(a) * d, s.cy + Math.sin(a) * d); } } }
  else if (Wd.ch >= 4) { const C = CHX[Wd.ch], C0 = Wd.islands[Wd.ci[0]]; Wd.wps[0].n = C.town; Wd.wps.push({ n: C.ci[0], x: C0.cx - 1.5, y: C0.cy + 2, on: 0 }, { n: C.hill, x: Hh.cx - 3, y: Hh.cy + 3.5, on: 0 });
    const PC = C.src || Wd.ch, HP = { 4: ['treesBL', 'treesL', 'stump', 'log'], 5: ['rock4', 'rock3', 'windmill', 'rock5'], 6: ['ruin', 'ruin', 'stone', 'rock4'], 7: ['rock2', 'flag', 'ruin', 'rock3'] }[PC];
    [[4.5, -3.5], [-5, -2.5], [4.5, 2.5], [-4.5, 3]].forEach(([ox, oy], i) => add(HP[i], Hh.cx + ox, Hh.cy + oy));
    const XP = { 4: ['treesBM', 'treesBS', 'stump', 'log'], 5: ['rock1', 'rock3', 'rock5', 'windmill'], 6: ['ruin', 'stone', 'rock4', 'crateO'], 7: ['rock2', 'flag', 'stone', 'rock1'] }[PC];
    for (const k of [...Wd.fi, ...Wd.ci]) { const s = Wd.islands[k]; for (let i = 0; i < 2; i++) { const a = R() * TAU, d = s.r * (.45 + R() * .25); add(XP[Math.floor(R() * XP.length)], s.cx + Math.cos(a) * d, s.cy + Math.sin(a) * d); } } }
  else if (Wd.ch === 2) { Wd.wps[0].n = '쇠바퀴 마을'; const C0 = Wd.islands[Wd.ci[0]]; Wd.wps.push({ n: '사슬 나루', x: C0.cx - 1.5, y: C0.cy + 2, on: 0 }, { n: '큰 풍차섬', x: Hh.cx - 3, y: Hh.cy + 3.5, on: 0 });
    add('windmill', Hh.cx + 4, Hh.cy - 4); add('windmill', Hh.cx - 5, Hh.cy - 2.5); add('ruin', Hh.cx + 4.5, Hh.cy + 2.5); add('crateB', Hh.cx - 4.5, Hh.cy + 3);
    for (const k of [...Wd.fi, ...Wd.ci]) { const s = Wd.islands[k]; for (let i = 0; i < 2; i++) { const a = R() * TAU, d = s.r * (.45 + R() * .25); add(i && R() < .5 ? 'ruin' : 'windmill', s.cx + Math.cos(a) * d, s.cy + Math.sin(a) * d); } } }
  else { Wd.wps.push({ n: '바람개비 언덕', x: Hh.cx - 1, y: Hh.cy + 1.5, on: 0 });
    const M1 = Wd.islands[Wd.mi[1]], NI = Wd.islands[Wd.nestI]; Wd.wps.push({ n: '갈대 나루', x: M1.cx - 1.5, y: M1.cy + 2, on: 0 }, { n: '둥지섬', x: NI.cx - 3, y: NI.cy + 3.5, on: 0 });
    add('ruin', NI.cx + 3.5, NI.cy - 4); add('rock4', NI.cx - 4.5, NI.cy - 3); add('lumber', NI.cx + 4.5, NI.cy + 2.5);
    add('windmill', Hh.cx + 1.5, Hh.cy - 2.5); add('ruin', Hh.cx - 4, Hh.cy - 2.5); add('rock3', Hh.cx + 4, Hh.cy + 2); }
  // 들판·언덕: 나무 무리·바위·통나무 더미
  const TREES = ['treesL', 'treesM', 'treesBL', 'treesBM', 'treesS', 'treesBS', 'tree1', 'tree2'], ROCK = ['rock1', 'rock2', 'rock3', 'rock4', 'rock5'];
  for (const s of Wd.islands) {
    if (s.kind === 'rock') { if (s.r > 2.2) add(ROCK[Math.floor(R() * 5)], s.cx, s.cy, true); continue; }
    if (s.kind === 'town') { for (let i = 0; i < 6; i++) { const a = R() * TAU, d = s.r * (.72 + R() * .2), x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d, k = TREES[4 + Math.floor(R() * 4)], f = PM[k] ? PM[k][6] : .4; if (free(x, y, f)) add(k, x, y); } continue; }
    const n = s.kind === 'hill' ? 5 : s.kind === 'marsh' ? 5 : s.kind === 'heron' ? 3 : s.kind === 'gear' || s.kind === 'wreck' ? 2 : s.kind === 'mill' ? 6 : s.kind === 'dock' ? 4 : s.kind === 'grove' ? 12 : s.kind === 'grove2' ? 6 : s.kind === 'storm' || s.kind === 'gale' ? 5 : s.kind === 'ruin' ? 6 : s.kind === 'storm2' || s.kind === 'ruin2' || s.kind === 'gale2' ? 2 : 9;
    for (let i = 0; i < n * 3 && n > 0; i++) { const a = R() * TAU, d = s.r * (.35 + R() * .6), x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d;
      const r = R(), k = r < (s.kind === 'dock' || s.kind === 'wreck' || s.kind === 'storm' || s.kind === 'ruin' ? .2 : s.kind === 'gale' ? .1 : s.kind === 'grove' ? .8 : .55) ? TREES[Math.floor(R() * TREES.length)] : r < .85 ? ROCK[Math.floor(R() * ROCK.length)] : ['lumber', 'stone', 'crateO', 'barrel'][Math.floor(R() * 4)]; const f = PM[k] ? PM[k][6] : .4;
      if (free(x, y, f)) add(k, x, y); }
  }
  // 작은 장식(덤불·버섯·그루터기·민들레 솜털): 길을 막지 않는 것은 통과 가능
  const DECO = [['bush1', 1], ['bush2', 1], ['bush1', 1], ['mush', 0], ['stump', 1], ['log', 1], ['reeds', 0], ['puffs', 0], ['puffs', 0], ['reeds', 0]];
  for (const s of Wd.islands) { if (s.kind === 'rock') continue; const n = s.kind === 'town' ? 6 : s.kind === 'hill' ? 8 : s.kind === 'marsh' ? 18 : 12;
    for (let i = 0; i < n * 3 && n; i++) { const a = R() * TAU, d = s.r * (.25 + R() * .68), x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d, [k, sol] = s.kind === 'marsh' || s.kind === 'heron' ? (R() < .6 ? ['reeds', 0] : DECO[Math.floor(R() * DECO.length)]) : DECO[Math.floor(R() * DECO.length)];
      if (s.kind === 'town' && k === 'log') continue; const f = PM[k] ? PM[k][6] : .3; if (free(x, y, f + .2) && onLand(Wd, x, y)) add(k, x, y, !!sol); } }
  // 장마다 고유 소품(12/6 힉스필드 chprops.webp): 섬마다 1~3개, 큰 것은 막힘
  { const cc = Wd.ch === 8 ? (G && G.P && G.P.roam && G.P.roam.src) || 7 : Wd.ch, CK = Object.keys(CPM).filter(k => k.startsWith('c' + cc + '_'));
    if (CK.length) for (const s of Wd.islands) { if (s.kind === 'rock') continue; const n = s.kind === 'town' ? 5 : s.r > 6 ? 5 : s.r > 3.5 ? 3 : 2; let left = n; const o0 = Math.floor(R() * CK.length);
      for (let i = 0; i < n * 8 && n; i++) { const a = R() * TAU, d = s.r * (.25 + R() * .62), x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d, k = CK[(o0 + i) % CK.length], f = CPM[k][6];
        if (free(x, y, f) && onLand(Wd, x, y)) { add(k, x, y, f > .35); if (--left <= 0) break; } } } }
  { const T2 = Wd.islands[Wd.town]; Wd.signAt = [T2.cx + 5.5, T2.cy + 5.2]; if (PM.sign) add('sign', T2.cx + 5.5, T2.cy + 5.2); }
  for (let i = 0; i < block.length; i++) if (block[i] === 2) block[i] = 0;
  return props;
}
// 다리 고치기: 끊어진 칸을 다리로
function repairBridge(Wd, bi) { const b = Wd.bridges[bi]; if (!b || !b.broken) return; b.broken = false; for (const c of b.cells) Wd.g[c] = 3; }

/* ---------- 바닥 그림(칸 단위로 미리 굽기) ---------- */
let TILES = null;
function bakeTiles(S) { // S = 화면 배율(1배 px → 캔버스 px)
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S); const g = c.getContext('2d'); g.scale(S, S); f(g); return c; };
  const dia = g => { g.beginPath(); g.moveTo(TW / 2, -.6); g.lineTo(TW + .8, TH / 2); g.lineTo(TW / 2, TH + .6); g.lineTo(-.8, TH / 2); g.closePath(); };
  const R = srand(5), out = { grass: [], dirt: [], path: [], plaza: [], bridge: [], broken: [], tuft: [], flower: [] };
  const GR = ['#80b95b', '#83bc5d', '#86bf5f', '#89c261', '#8cc563', '#8fc865'];
  for (const base of GR) for (let v = 0; v < 2; v++) out.grass.push(mk(TW, TH, g => { dia(g); g.fillStyle = base; g.fill(); g.save(); dia(g); g.clip();
    for (let i = 0; i < 26; i++) { g.fillStyle = R() < .5 ? 'rgba(255,255,220,.07)' : 'rgba(30,70,20,.07)'; g.beginPath(); g.ellipse(R() * TW, R() * TH, 2 + R() * 5, 1 + R() * 2.5, 0, 0, TAU); g.fill(); } g.restore(); }));
  // 흙길: 가장자리가 부드러운 얼룩(이웃 칸으로 번짐) → 네모난 칸 느낌 없앰
  for (let v = 0; v < 3; v++) out.dirt.push(mk(TW * 1.6, TH * 1.6, g => { const cx = TW * .8, cy = TH * .8; g.save(); g.translate(cx, cy); g.scale(1, .5); const gr = g.createRadialGradient(0, 0, 4, 0, 0, TW * .78); const c = ['201,168,115', '194,160,107', '207,174,121'][v]; gr.addColorStop(0, `rgba(${c},1)`); gr.addColorStop(.62, `rgba(${c},.95)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, TW * .78, 0, TAU); g.fill(); g.restore();
    for (let i = 0; i < 10; i++) { g.fillStyle = R() < .5 ? 'rgba(255,240,200,.3)' : 'rgba(90,60,30,.2)'; g.beginPath(); g.ellipse(cx + (R() - .5) * TW * .9, cy + (R() - .5) * TH * .9, 1 + R() * 2.5, .8 + R() * 1.2, 0, 0, TAU); g.fill(); } }));
  for (let v = 0; v < 3; v++) out.path.push(mk(TW, TH, g => { dia(g); g.fillStyle = ['#c9a873', '#c2a06b', '#cfae79'][v]; g.fill(); g.save(); dia(g); g.clip();
    for (let i = 0; i < 18; i++) { g.fillStyle = R() < .5 ? 'rgba(255,240,200,.25)' : 'rgba(90,60,30,.18)'; g.beginPath(); g.ellipse(R() * TW, R() * TH, 1 + R() * 3, .8 + R() * 1.4, 0, 0, TAU); g.fill(); } g.restore(); }));
  for (let v = 0; v < 3; v++) out.plaza.push(mk(TW, TH, g => { dia(g); g.fillStyle = '#b9b4a8'; g.fill(); g.save(); dia(g); g.clip(); g.strokeStyle = 'rgba(80,70,60,.35)'; g.lineWidth = 1;
    for (let i = -2; i < 4; i++) { const [ax, ay] = iso(i / 2, 0), [bx, by] = iso(i / 2, 1); g.beginPath(); g.moveTo(ax + TW / 2, ay); g.lineTo(bx + TW / 2, by); g.stroke(); const [cx, cy] = iso(0, i / 2), [dx, dy] = iso(1, i / 2); g.beginPath(); g.moveTo(cx + TW / 2, cy); g.lineTo(dx + TW / 2, dy); g.stroke(); }
    for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,255,240,.18' : '60,50,40,.12'})`; g.fillRect(R() * TW, R() * TH, 4, 2); } g.restore(); }));
  // 다리: 널빤지(두 방향)
  for (const dir of [0, 1]) for (const br of [0, 1]) (br ? out.broken : out.bridge).push(mk(TW, TH + 12, g => {
    const P = (u, v) => { const [x, y] = iso(dir ? v : u, dir ? u : v); return [x + TW / 2, y]; };
    for (let i = 0; i < 4; i++) { if (br && (i === 1 || i === 2)) continue; const u0 = i / 4 + .02, u1 = (i + 1) / 4 - .02;
      const q = [P(u0, 0), P(u1, 0), P(u1, 1), P(u0, 1)]; g.beginPath(); g.moveTo(...q[0]); for (const p of q.slice(1)) g.lineTo(...p); g.closePath(); g.fillStyle = ['#a87b4f', '#9c7046', '#b08455', '#a0744a'][i]; g.fill(); g.strokeStyle = '#5a3a20'; g.lineWidth = .8; g.stroke();
      g.beginPath(); g.moveTo(q[2][0], q[2][1]); g.lineTo(q[2][0], q[2][1] + 4); g.lineTo(q[3][0], q[3][1] + 4); g.lineTo(q[3][0], q[3][1]); g.fillStyle = '#6a4628'; g.fill(); }
    g.strokeStyle = '#7a5532'; g.lineWidth = 1.6; for (const v of [.06, .94]) { const a = P(0, v), b = P(1, v); g.beginPath(); g.moveTo(a[0], a[1] + 2); g.lineTo(b[0], b[1] + 2); g.stroke(); }
  }));
  // 풀 포기·민들레
  for (let v = 0; v < 4; v++) out.tuft.push(mk(16, 12, g => { g.strokeStyle = ['#5a9a3a', '#6aaa44', '#4f8a34', '#76b84c'][v]; g.lineWidth = 1.3; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const x = 3 + R() * 10; g.beginPath(); g.moveTo(x, 12); g.quadraticCurveTo(x + R() * 4 - 2, 6, x + R() * 6 - 3, 1 + R() * 4); g.stroke(); } }));
  for (let v = 0; v < 3; v++) out.flower.push(mk(14, 14, g => { g.strokeStyle = '#5a9a3a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(7, 14); g.lineTo(7, 6); g.stroke();
    if (v === 2) { g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.beginPath(); g.arc(7 + Math.cos(a) * 3.2, 5 + Math.sin(a) * 3.2, .9, 0, TAU); g.fill(); } }
    else { g.fillStyle = v ? '#ffd23a' : '#f6c02a'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.ellipse(7 + Math.cos(a) * 2.4, 5 + Math.sin(a) * 2.4, 1.6, 1, a, 0, TAU); g.fill(); } g.fillStyle = '#e09a1a'; g.beginPath(); g.arc(7, 5, 1.4, 0, TAU); g.fill(); } }));
  out.S = S; return out;
}


/* =================== 장비·물건 =================== */
let UID = 1;
const TAME_N = 150; // 길들이기: 끼고 쓰러뜨린 수
const ADJ = { dmgp: '날 선', ac: '단단한', aspd: '가벼운', hp: '질긴', wind: '바람 먹은', wreg: '맑은', crit: '날카로운', move: '날랜', thorn: '따끔한', kb: '묵직한', str: '굳센', agi: '재빠른', vit: '끈질긴', spi: '숨 깊은', res: '든든한', lifek: '기운 나는', windk: '바람 머금은', blk: '야무진', xp: '배우는', find: '눈 밝은', sk0: '갈래 품은', sk1: '갈래 품은', sk2: '갈래 품은', mind: '고른' };
const encKind = b => b.s === 'weapon' ? 'weapon' : (b.noench ? null : 'armor');
const afxSlot = b => b.s === 'weapon' ? 'W' : ['amulet', 'ear', 'ring'].includes(b.s) ? 'J' : 'A';
function goods(g, n) { return { uid: UID++, g, n: n || 1 }; }
function rollAfx(b, ilv, n, have) {
  const out = [], ws = afxSlot(b), used = new Set((have || []).map(a => a[0]));
  const pool = AFX.filter(a => (a.w === 'a' || a.w.includes(ws)) && !used.has(a.k));
  for (let i = 0; i < n && pool.length; i++) {
    let a; do { a = pool[Math.floor(Math.random() * pool.length)]; } while (a.rare && Math.random() < .7 && pool.length > 3);
    pool.splice(pool.indexOf(a), 1);
    const f = clamp(.35 + ilv / 14, .35, 1.2), v = Math.max(1, Math.round(rnd(a.v[0], a.v[1]) * (a.v[0] === a.v[1] ? 1 : f)));
    out.push([a.k, v]);
  }
  return out;
}
function makeItem(bid, rar, ilv, o) {
  o = o || {}; const b = BASE[bid], it = { uid: UID++, b: bid, r: rar, ilv, en: 0, st: 0, id: rar < 2, af: [], tame: 0 };
  if (rar === 1 || rar === 2) { const [a, c] = RAR[rar].k; it.af = rollAfx(b, ilv, ri(a, c)); it.hid = rollAfx(b, ilv, 1, it.af)[0] || null; }
  if (rar === 2 && Math.random() < .05) it.af.push(pwRoll());
  if (rar === 2) it.nm = pick(NM1) + ' ' + pick(b.s === 'weapon' && ({ windcaller: NM2.weaponS, drifter: NM2.weaponD, trapper: NM2.weaponT, ringer: NM2.weaponR })[b.cls] || NM2[b.s] || ['물건']);
  if (o.u) { const U = UNIQ.find(u => u.id === o.u); it.u = o.u; it.af = U.fx.map(x => x.slice()); it.id = false; }
  if (o.set) { it.set = o.set; it.af = []; it.id = false; }
  if (b.s !== 'ring' && b.s !== 'amulet' && b.s !== 'ear' && !o.u && !o.set) { const r = Math.random(); it.st = r < .06 ? 1 : r < .1 ? -1 : 0; }
  if (o.st != null) it.st = o.st;
  if (b.s === 'weapon' && !o.u && !o.set && Math.random() < .75) it.tp = pick(['h', 'q', 's']); /* 12/7 바이블 #6 무기 성격: 서로 맞바꾸는 성질 */
  if (o.id) it.id = true;
  return it;
}
// 드롭 확률표(BK 12/6 '아이템 등급 별 드랍 확률을 명확하게 구분하고 종류 별 드랍 확률도 체크'):
// 등급은 한 번 굴려서 정해요. 좋은 물건 찾기(find)는 보통 아닌 등급을 (1 + find/100)배로 올리되 등급마다 상한이 있어요.
const DROP_RAR = [['u', '전해진', .005, .025], ['set', '한 벌', .015, .06], [2, '이름난', .06, .2], [1, '손본', .27, .45]];
// 종류는 레벨과 상관없이 늘 같은 비율(%). 무기·보조손은 내 직업 것이 75%
const DROP_SLOT = { weapon: 20, off: 10, helm: 8, armor: 8, legs: 7, inner: 5, cloak: 5, gloves: 6, belt: 5, boots: 6, ring: 6, amulet: 4, ear: 4, sail: 6 };
function dropOdds(find) { const f = 1 + Math.max(0, find) / 100, o = {}; let left = 1;
  for (const [k, , b, cap] of DROP_RAR) { const v = k === 1 ? Math.min(cap, b + .06 * (f - 1)) : Math.min(cap, b * f); o[k] = Math.min(left, v); left -= o[k]; } o[0] = left; return o; }
function rollSlot() { let r = Math.random() * 100; for (const k in DROP_SLOT) { r -= DROP_SLOT[k]; if (r < 0) return k; } return 'weapon'; }
function rollDrop(ilv, find, cls) { const it = rollDrop0(ilv, find, cls); luckRoll(ilv, it); return it; }
function rollDrop0(ilv, find, cls) {
  const O = luckOdds(dropOdds(find), ilv); let r = Math.random(), rar = 0;
  for (const k of ['u', 'set', 2, 1]) { if (r < O[k]) { rar = k; break; } r -= O[k]; }
  if (rar === 'u') { const u = ilv >= 8 && rollUniq(ilv, cls); if (u) return u; rar = 2; }
  if (rar === 'set') { if (ilv >= 3) { const sk = SET_TIERS.filter(t => ilv >= t[0]).map(t => t[1]).pop() || (ilv >= 26 && SETS.harbor ? 'harbor' : ilv >= 14 && SETS.mill ? 'mill' : 'dandelion'), sp = pick(SETS[sk].parts); return makeItem(sp[0], 4, Math.max(3, ilv), { set: sk }); } rar = 2; }
  const sl = rollSlot(), mine = Math.random() < .75;
  const fit = b => b.lv <= ilv + 1 && (!b.cls || (mine ? b.cls === cls : b.cls !== cls));
  let ok = BASES.filter(b => b.s === sl && fit(b)); const hi = ok.filter(b => b.lv >= ilv - 9); if (hi.length) ok = hi;
  if (!ok.length) { ok = BASES.filter(b => b.lv <= ilv + 1 && (!b.cls || b.cls === cls)); const h2 = ok.filter(b => b.lv >= ilv - 9); if (h2.length >= 8) ok = h2; }
  return runeHoles(makeItem(pick(ok).id, rar, ilv));
}
function itemName(it) {
  if (it.g) return GOODS[it.g].n + (it.n > 1 ? ' ×' + it.n : '');
  const b = BASE[it.b]; let n;
  if (!it.id) return '감정 안 된 ' + b.n;
  if (it.u) n = UNIQ.find(u => u.id === it.u).n;
  else if (it.set) n = SETS[it.set].parts.find(p => p[0] === it.b)[1];
  else if (it.r === 2) n = LANG === 'en' ? it.nm.replace(/^(\S+) (.+)$/, (_, a, b2) => tr(a) + ' ' + tr(b2)) : it.nm;
  else if (it.r === 1 && it.af.length) n = ADJ[it.af[0][0]] + ' ' + b.n;
  else n = b.n;
  if (it.so) n = runeName(it, n);
  return (it.st === 1 ? '축복 받은 ' : it.st === -1 ? '저주받은 ' : '') + (it.en ? '+' + it.en + ' ' : '') + n;
}
const itemColor = it => it.g ? (GOODS[it.g].quest ? '#ffe08a' : '#e7e2d4') : RAR[it.r].c;
function afxText(k, v, cls) { const a = AFXK[k]; let t = a.d.replace('{}', v); const br = BRANCH[cls] || BRANCH.warden; return t.replace('{br0}', br[0]).replace('{br1}', br[1]).replace('{br2}', br[2]); }
// 장비 하나가 주는 수치 합
/* 무기 성격: [이름, 피해 배수, 공격 속도 배수, 치명 +%, 설명] */
const WTP = { h: ['묵직한', 1.18, .88, 0, '피해 +18% · 공격 속도 -12%'], q: ['날랜', .9, 1.15, 0, '공격 속도 +15% · 피해 -10%'], s: ['날카로운', .95, 1, 6, '치명타 확률 +6% · 피해 -5%'] };
function itemMods(it, out) {
  const b = BASE[it.b], add = (k, v) => { out[k] = (out[k] || 0) + v; };
  const bl = it.st || 0;
  if (b.dmg) { const e = it.en + bl; out.dmg = b.dmg.map(v => Math.max(1, v + e)); out.wspd = b.spd || 1; const T = WTP[it.tp]; if (T) { out.dmg = out.dmg.map(v => Math.max(1, Math.round(v * T[1]))); out.wspd *= T[2]; if (T[3]) add('crit', T[3]); } }
  if (b.ac != null) add('ac', b.ac + (b.s !== 'weapon' && !b.noench ? it.en + bl : 0));
  if (b.blk) add('blk', b.blk);
  if (b.sail) out.sail = b.sail.slice();
  for (const k in b.fix || {}) add(k, b.fix[k]);
  if (it.id) { for (const [k, v] of it.af) add(k, v); if (it.hid && it.tame >= TAME_N) add(it.hid[0], it.hid[1]); if (it.u && UPW[it.u]) add(UPW[it.u][0], UPW[it.u][1]); }
  runeMods(it, add);
  return out;
}
function priceOf(it) { if (it.g) return Math.round((GOODS[it.g].price || 8) * .4) * it.n; const b = BASE[it.b]; return Math.round((6 + b.lv * 4 + it.en * 10) * [1, 2, 4, 8, 6][it.r] * (it.id ? 1 : .6)); }
function canWear(P, it) { const b = BASE[it.b]; if (it.g) return '장비가 아니에요'; if (b.cls && b.cls !== P.cls) return CLASSES[b.cls].name + ' 전용'; if (P.lv < b.lv) return lvT(b.lv) + '부터';
  for (const k in b.req || {}) if (P.st[k] < b.req[k]) return STATS.find(s => s[0] === k)[1] + ' ' + b.req[k] + ' 필요'; return ''; }
// 강화: mat = 'hone'|'glue'|'bhone'|'bglue' → {ok, msg}
function enchant(it, mat) {
  const b = BASE[it.b], kind = encKind(b), blessedMat = mat[0] === 'b';
  if (!kind) return { ok: 0, msg: '장신구는 강화할 수 없어요' };
  if ((kind === 'weapon') !== (mat === 'hone' || mat === 'bhone')) return { ok: 0, msg: kind === 'weapon' ? '무기는 숫돌로 강화해요' : '방어구는 아교로 강화해요' };
  if (it.en >= MAXENCH) return { ok: 0, msg: '+10이 끝이에요' };
  if (!it.id) return { ok: 0, msg: '먼저 감정해야 해요' };
  const next = it.en + 1, safe = next <= SAFE[kind], rate = safe ? 1 : ENCH_RATE[kind][next] || .05;
  if (blessedMat) { if (safe || Math.random() < Math.max(rate, .5)) { const up = (Math.random() < .35 && next < MAXENCH) ? 2 : 1; it.en += up; return { ok: 1, up, msg: '+' + it.en + ' 성공!' + (up > 1 ? ' 두 단계!' : '') }; } return { ok: 2, msg: '실패했지만 축복 덕분에 그대로예요' }; }
  if (Math.random() < rate) { it.en = next; return { ok: 1, up: 1, msg: '+' + it.en + ' 성공!' }; }
  if (it.st === 1) { it.st = 0; return { ok: 2, bl: 1, msg: '실패! 축복이 대신 사라졌어요(단계 유지)' }; }
  it.en = Math.max(0, it.en - 1); return { ok: 3, msg: '실패… +' + it.en + '(으)로 내려갔어요' };
}
function reroll(it) { const b = BASE[it.b]; if (!(it.r === 1 || it.r === 2) || !it.af.length) return false; const pool = it.af.map((_, j) => j).filter(j => j !== it.afk); if (!pool.length) return false; const i = pool[Math.floor(Math.random() * pool.length)]; const rest = it.af.filter((_, j) => j !== i); const n = rollAfx(b, it.ilv, 1, rest.concat([it.af[i]]))[0]; if (!n) return false; it.af[i] = n; return i; }

/* ---------- 캐릭터 수치 ---------- */
function setCount(P) { const c = {}; for (const s in P.eq) { const it = P.eq[s]; if (it && it.set && it.id) c[it.set] = (c[it.set] || 0) + 1; } return c; }
function calc(P) {
  const C = CLASSES[P.cls], m = { ac: 0 };
  for (const s in P.eq) if (P.eq[s]) itemMods(P.eq[s], m);
  const sc = setCount(P); for (const k in sc) for (const [n, fx] of SETS[k].bonus) if (sc[k] >= n) for (const [a, v] of fx) m[a] = (m[a] || 0) + v;
  boardMods(P, m); treeMods(P, m); treeIntro(P); codexMods(P, m); funMods(P, m);
  const st = {}; for (const [k] of STATS) st[k] = C.stat[k] + (P.sp[k] || 0) + (m[k] || 0);
  const S = P.st = st;
  P.mhp = Math.round(30 + S.vit * 4 + P.lv * 6 + (m.hp || 0));
  P.mwind = Math.round(18 + S.spi * 2 + P.lv * 2 + (m.wind || 0));
  P.ac = (m.ac || 0) + Math.floor(S.agi / 5) + (P.buf.shout ? 6 : 0);
  P.dmg = m.dmg || [1, 2, 1, 3]; if (m.mind) { P.dmg = P.dmg.slice(); P.dmg[0] += m.mind; P.dmg[2] += m.mind; }
  P.dmgp = (m.dmgp || 0) + (C.main ? S[C.main] : C.melee ? S.str : S.spi) + (P.buf.brave ? 25 : 0);
  P.aspd = C.aspd * (m.wspd || 1) * (1 + ((m.aspd || 0) + S.agi * .6) / 100) * (P.buf && P.buf.haste ? 1.4 : 1);
  P.crit = 3 + S.agi * .25 + (m.crit || 0);
  P.move = 3.6 * (1 + ((m.move || 0) + Math.min(10, S.agi * .2)) / 100);
  P.wreg = (.9 + S.spi * .06) * (1 + (m.wreg || 0) / 100);
  P.blk = P.cls === 'warden' ? (m.blk || 0) + S.agi * .1 : (m.blk || 0);
  P.res = m.res || 0; P.thorn = m.thorn || 0; P.kbm = 1 + (m.kb || 0) / 100; P.lifek = m.lifek || 0; P.windk = m.windk || 0; P.xpm = 1 + (m.xp || 0) / 100; P.find = m.find || 0;
  ufocCalc(P); elCalc(P, m); tbCalc(P, m); P.skb = [m.sk0 || 0, m.sk1 || 0, m.sk2 || 0]; P.pw = { zap: m.pzap || 0, echo: m.pecho || 0, nova: m.pnova || 0, cdk: m.pcdk || 0, twin: m.ptwin || 0, vamp: m.pvamp || 0, chill: m.pchill || 0, blade: m.pblade || 0, burn: m.pburn || 0, shock: m.pshock || 0 };
  P.brd = [m.brd0 || 0, m.brd1 || 0, m.brd2 || 0]; P.bcd = [m.bcd0 || 0, m.bcd1 || 0, m.bcd2 || 0]; // 스킬트리(4q-tree.js)
  grailCalc(P); P.sail = m.sail || [2.4, 1.6];
  P.hp = Math.min(P.hp == null ? P.mhp : P.hp, P.mhp); P.wind = Math.min(P.wind == null ? P.mwind : P.wind, P.mwind);
}
const xpNeed = L => Math.round(40 * Math.pow(L, 1.45));
// 12/6 BK 카드: 스킬 최고 20레벨. 점수당 힘은 0.6배라 20레벨 ≈ 예전 12레벨. 점수가 모자라 6개 중 3개쯤만 끝까지 키울 수 있어요.
const SK_MAX = 20;
function skLv(P, s) { const base = P.sk[s.id] || 0, raw = base ? base + (P.skb[s.br] || 0) + ((P.skf && P.skf[s.id]) || 0) : 0; return raw ? 1 + (raw - 1) * .6 : 0; }
function synergy(P, s) { let n = 0; for (const o of skList(P)) if (o.br === s.br && o.id !== s.id) n += P.sk[o.id] || 0; return (1 + n * .035) * dualSyn(P, s); }

/* ---------- 나침반판 계산 ---------- */
function boardGroups(B) { // 같은 색으로 이어진 묶음들 [{c, cells}]
  const seen = new Set(), out = [];
  B.forEach((sh, i) => { if (!sh || seen.has(i)) return; const st = [i], cells = []; seen.add(i);
    while (st.length) { const j = st.pop(); cells.push(j); for (const n of HEXN[j]) if (!seen.has(n) && B[n] && B[n].c === sh.c) { seen.add(n); st.push(n); } }
    out.push({ c: sh.c, cells }); });
  return out;
}
function boardInfo(P) { // 칸마다 실제 효과 배율 + 켜진 묶음 보너스
  const B = P.board || [], mul = B.map((sh, i) => sh ? sh.q * (1 + .25 * HEXN[i].filter(n => B[n] && B[n].c === sh.c).length) * (i === HEXC ? 1.5 : 1) : 0);
  const sets = {}; for (const g of boardGroups(B)) if (g.cells.length >= 3) sets[g.c] = 1;
  return { mul, sets, trio: Object.keys(SHARD).every(c => sets[c]) };
}
function boardMods(P, m) {
  if (!P.board) return; const I = boardInfo(P), add = (k, v) => { m[k] = (m[k] || 0) + v; };
  P.board.forEach((sh, i) => { if (sh) for (const [k, v] of SHARD[sh.c].fx) add(k, Math.round(v * I.mul[i])); });
  for (const c in I.sets) for (const [k, v] of SHARD[c].set) add(k, v);
  if (I.trio) for (const [k, v] of TRIO) add(k, v);
}
function boardSum(P) { const m = {}; boardMods(P, m); return m; }
const shardName = sh => SHARD[sh.c].n + ' ' + SHQ[sh.q];


/* =================== 게임 진행 =================== */
let G = null, opts = {}, PM = {}, CPM = {}; // PM: 소품 아틀라스 자리
const DIRV = [...Array(8)].map((_, d) => { const a = d * Math.PI / 4; return [Math.cos(a), Math.sin(a)]; }); // 화면 방향
// 화면 방향 벡터 ↔ 월드 방향 벡터 (쿼터뷰)
const scr2w = (sx, sy) => { const wx = sx / TW * 2 / 2 + sy / TH * 2 / 2, wy = sy / TH - sx / TW; const l = hyp(wx, wy) || 1; return [wx / l, wy / l]; };
const w2dir = (wx, wy) => { const sx = (wx - wy) * TW / 2, sy = (wx + wy) * TH / 2; return ((Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) % 8) + 8) % 8; };
const dirW = d => scr2w(DIRV[d][0] * TW, DIRV[d][1] * TH * 2); // 방향 d 의 월드 단위벡터(화면에서 d로 보이는)

function newSave(cls) {
  const seed = (Math.random() * 1e9) | 0, it = id => makeItem(id, 0, 1, { id: 1, st: 0 });
  const CS = CLS_START[cls], eq = { weapon: it(CS[0]), off: it(CS[1]), armor: it('armor0'), legs: it('legs0'), sail: it('sail0') };
  return { v: 1, ch: 1, cls, seed, lv: 1, xp: 0, sp: {}, pts: 0, skp: 1, sk: { [CS[2]]: 1 }, fork: {}, fork2: {}, slots: [null, null, null, null], eq, inv: [goods('pot', 3), goods('wpot', 2)], gold: 30, q: {}, flags: {}, board: Array(19).fill(null), shd: [], kills: 0, t: Date.now(), rested: 0, play: 0, codex: {} };
}
function startGame(S) {
  if (S.ch === 8) { if (S.roam) roamSetup(S.roam); else S.ch = 7; }
  const Wd = makeWorld(S.ch === 8 ? S.roam.seed : S.seed, S.ch || 1); Wd.props = placeProps(Wd, PM); setNpcNames(Wd.ch);
  if (Wd.ch === 8) repairBridge(Wd, Wd.bq);
  else if (Wd.ch >= 3) { if (S.flags['c' + Wd.ch + 'bridge']) repairBridge(Wd, Wd.bq); }
  else if (Wd.ch === 2) { if (S.flags.c2bridge) repairBridge(Wd, Wd.bq); }
  else { if (S.flags.bridge) repairBridge(Wd, Wd.bq); if (S.flags.bridge2) repairBridge(Wd, Wd.bq2); }
  for (const w of Wd.wps) if (S.flags[wpk(w.n)]) w.on = 1;
  if (!S.board) S.board = Array(19).fill(null); if (!S.shd) S.shd = []; if (!S.fork2) S.fork2 = {};
  const T = Wd.islands[Wd.town];
  const P = { ...S, x: T.cx + 1.5, y: T.cy + 2.5, r: .28, dir: 2, an: 'idle', at: 0, atkT: 0, cds: {}, buf: {}, hp: null, wind: null, dodge: 0, dcd: 0, inv0: 0, tgt: null, path: null, dead: 0, combo: 0 };
  // 순풍: 쉬는 동안 쌓이는 경험치 2배 몫(최대 다음 레벨 필요량의 절반)
  const away = Math.max(0, Date.now() - (S.t || Date.now())) / 36e5; P.rested = Math.min(xpNeed(P.lv) * .5, (S.rested || 0) + away * xpNeed(P.lv) * .06);
  G = { Wd, P, mobs: [], proj: [], fx: [], txt: [], drops: [], areas: [], parts: [], t: 0, cam: [P.x, P.y], shake: 0, packs: [], msg: [], hitstop: 0, flash: 0, cut: null };
  calc(P); P.hp = P.mhp; P.wind = P.mwind; autoSlots(P);
  dailyStart(); spawnAll(); restNote(S); if (Wd.ch === 1 && !S.q.q1 || Wd.ch === 2 && !S.q.q8 || Wd.ch === 3 && !S.q.q13 || CHX[Wd.ch] && Wd.ch < 8 && !S.q[CHX[Wd.ch].qid[0]]) setTimeout(() => talk('chief', true), 2100); boardCheck();
  return G;
}
function snap() { const P = G.P, S = {}; for (const k of ['v', 'ch', 'cls', 'seed', 'lv', 'xp', 'sp', 'pts', 'skp', 'sk', 'tree', 'dual', 'fork', 'fork2', 'slots', 'eq', 'inv', 'gold', 'q', 'flags', 'board', 'shd', 'kills', 'rested', 'play', 'codex', 'daily', 'errand', 'shopD', 'stash', 'diff', 'roam', 'lost', 'lostX']) S[k] = P[k]; S.t = Date.now(); S.uid = UID; S.lang = LANG; return S; }
function save() { if (!G) return; const P = G.P, S = snap();
  try { const js = JSON.stringify(S); localStorage.setItem('sky_' + P.cls, js); G.saveBad = 0; bkTick(P.cls, js); } catch (e) { if (!G.saveBad) { G.saveBad = 1; say('⚠ 기록이 저장되지 않았어요. 브라우저 저장 공간을 확인해 주세요'); } } cloudQueue(S); }
/* ---------- 서버에도 저장(5락실 프로필 복구 코드가 있을 때만) ---------- */
const pcode = () => { try { return localStorage.getItem('nr_pcode') || ''; } catch (e) { return ''; } };
let CLOUD = { last: 0, pend: null, busy: 0, ok: null };
function cloudPut(S, keep) { const code = pcode(); if (!code) return; CLOUD.busy = 1; CLOUD.last = Date.now();
  return fetch('/api/skysave', { method: 'POST', keepalive: !!keep, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a: 'put', code, cls: S.cls, data: S }) })
    .then(r => r.json().then(j => { CLOUD.ok = r.ok || r.status === 409; if (r.status === 409 && j.data) { try { localStorage.setItem('sky_' + S.cls, JSON.stringify(j.data)); } catch (e) {} } })).catch(() => { CLOUD.ok = false; }).finally(() => { CLOUD.busy = 0; }); }
function cloudQueue(S, now) { if (!pcode()) return; CLOUD.pend = S; if (now || Date.now() - CLOUD.last > 60000) { CLOUD.pend = null; cloudPut(S, now); } }
setInterval(() => { if (CLOUD.pend && !CLOUD.busy && Date.now() - CLOUD.last > 60000) { const S = CLOUD.pend; CLOUD.pend = null; cloudPut(S); } }, 15000);
function cloudFlush() { if (CLOUD.pend) { const S = CLOUD.pend; CLOUD.pend = null; cloudPut(S, 1); } }
// 처음 화면: 서버 기록이 이 기기 것보다 나중이면 가져온다
function cloudPull() { const code = pcode(); if (!code) return Promise.resolve(null);
  return fetch('/api/skysave', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a: 'get', code }) }).then(r => r.ok ? r.json() : null).then(j => { if (!j || !j.saves) return null; let n = 0;
    for (const cls in j.saves) { const loc = loadSave(cls), sv = j.saves[cls].data; if (sv && sv.v === 1 && (!loc || (sv.t || 0) > (loc.t || 0) + 1000)) { try { localStorage.setItem('sky_' + cls, JSON.stringify(sv)); n++; } catch (e) {} } }
    CLOUD.ok = true; return n; }).catch(() => null); }
function loadSave(cls) { try { const s = JSON.parse(localStorage.getItem('sky_' + cls) || 'null'); if (s && s.v === 1) { UID = Math.max(UID, s.uid || 1); return s; } } catch (e) {} return bkLoad(cls); }

/* ---------- 몹 ---------- */
const ISL_LV = { 0: [1, 2], 1: [2, 3], 2: [4, 5], 3: [6, 7], 4: [5, 6] };
function mkMob(t, x, y, lv, elite) {
  const D = MOBDEF[t], E = elite ? ELITE[elite - 1] : null, m0 = E ? E[2] : {}, T = dT(), K = chD(), kh = D.boss ? 1 + (K.hp - 1) * .7 : K.hp; lv += T.lv; const m = { hp: (m0.hp || 1) * T.hp * kh, dmg: (m0.dmg || 1) * T.dmg * K.dmg, spd: m0.spd || 1 };
  const hp = Math.round((D.hp[0] + D.hp[1] * lv) * (m.hp || 1) * (elite ? 1.3 : 1) * DIFF.hp);
  return { t, D, x, y, hx: x, hy: y, lv, hp, mhp: hp, dmg: [(D.dmg[0] + D.dmg[2] * lv) * (m.dmg || 1) * DIFF.dmg, (D.dmg[1] + D.dmg[2] * lv * 1.3) * (m.dmg || 1) * DIFF.dmg], spd: D.spd * (m.spd || 1) * DIFF.spd, r: D.r, dir: ri(0, 7), an: 'idle', at: Math.random(), cd: 1, st: 'idle', kx: 0, ky: 0, stun: 0, slow: 0, elite, E, kbimm: m.kbimm, wan: rnd(1, 4), fl: 0, fear: 0, taunt: 0, miss: 0, bleed: 0, id: Math.random(), cdm: K.cd, xpm: 1 + (kh - 1) * .5 };
}
function spawnPack(pk) {
  const s = G.Wd.islands[pk.isl], R = Math.random; pk.mobs = []; if (G.today === pk.isl && !pk.boss && !pk.elite) pk.elite = ri(1, ELITE.length);
  if (!pk.boss && pk.chd == null) { const K = chD(); pk.chd = 1; pk.n += K.add; if (!pk.elite && R() < K.elite) pk.elite = ri(1, ELITE.length); }
  for (let tries = 0; tries < 30 && pk.mobs.length < pk.n; tries++) {
    const a = R() * TAU, d = R() * 1.8, x = pk.x + Math.cos(a) * d, y = pk.y + Math.sin(a) * d;
    if (!walk(G.Wd, x, y)) continue; const elite = pk.elite && pk.mobs.length === 0 ? pk.elite : 0;
    const i = pk.mobs.length, lead = pk.lead && i === 0, m = lead ? mkMob(pk.lead, pk.x, pk.y, pk.lv[1] + 1, 0) : mkMob(pk.boss ? pk.kinds[(i - (pk.lead ? 1 : 0)) % pk.kinds.length] : foeSwap(pk.kinds[(i - (pk.lead ? 1 : 0)) % pk.kinds.length]), x, y, ri(pk.lv[0], pk.lv[1]), elite && !pk.lead ? elite : (pk.lead && i === 1 ? pk.elite : 0)); m.pk = pk; pk.mobs.push(m); G.mobs.push(m);
  }
  pk.dead = 0; pk.clear = 0; pk.bl = pk.bl || 0; pk.k0 = 0; pk.swept = 0; funPack(pk); auraPack(pk); rolePack(pk); elPack(pk);
}
function spawnAll() {
  const Wd = G.Wd; G.mobs = []; G.packs = [];
  if (Wd.ch === 2) return spawnCh2();
  if (Wd.ch === 3) return spawnCh3();
  if (Wd.ch >= 4) return spawnChX();
  Wd.fi.forEach((k, i) => { const s = Wd.islands[k], n = 3 + (i >= 2 ? 1 : 0);
    for (let j = 0; j < n; j++) { const a = j / n * TAU + i, d = s.r * .5; let x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d; if (!walk(Wd, x, y)) { x = s.cx; y = s.cy; }
      const kind = pick(i >= 1 ? [['fluff'], ['fluff'], ['seed', 'fluff'], ['bird'], ['seed'], ['shellsnail', 'fluff'], ['shellsnail']] : [['fluff'], ['fluff'], ['seed', 'fluff'], ['bird'], ['seed']]);
      // 섬마다 한 무리는 둥지: 둥지지기 + 무리, 땅이 시들고 어두워짐(마을 옆 첫 섬은 빼고)
      const nest = j === 0 && i >= 1;
      const pk = nest ? { isl: k, x, y, lv: ISL_LV[i], kinds: ['fluff', 'seed', 'fluff'], n: 6, lead: 'keeper', nest: 1, elite: ri(1, ELITE.length) }
        : { isl: k, x, y, lv: ISL_LV[i], kinds: kind, n: kind[0] === 'fluff' ? ri(4, 6) : kind[0] === 'bird' ? 3 : kind[0] === 'shellsnail' ? ri(2, 3) : ri(2, 4), elite: Math.random() < .22 ? ri(1, ELITE.length) : 0 };
      G.packs.push(pk); spawnPack(pk); } });
  spawnCh1b();
  const H = Wd.islands[Wd.hill];
  if (!G.P.flags.boss) { const pk = { isl: Wd.hill, x: H.cx + .5, y: H.cy - .5, lv: [9, 9], kinds: ['fluffking'], n: 1, boss: 1, nest: 1 }; G.packs.push(pk); spawnPack(pk); }
  const pk2 = { isl: Wd.hill, x: H.cx - 3, y: H.cy + 3, lv: [7, 8], kinds: ['fluff', 'seed'], n: 4 }; G.packs.push(pk2); spawnPack(pk2);
}

/* ---------- 움직임·충돌 ---------- */
function canAt(e, x, y) { if (e.D && e.D.fly) { const X = Math.floor(x), Y = Math.floor(y); return G.Wd.inb(X, Y) && G.Wd.g[G.Wd.id(X, Y)] !== 0 && !G.Wd.block[G.Wd.id(X, Y)] || false; } const r = e.r * .8; return walk(G.Wd, x, y) && walk(G.Wd, x + r, y) && walk(G.Wd, x - r, y) && walk(G.Wd, x, y + r) && walk(G.Wd, x, y - r); }
function move(e, dx, dy) { let moved = 0; if (dx && canAt(e, e.x + dx, e.y)) { e.x += dx; moved = 1; } if (dy && canAt(e, e.x, e.y + dy)) { e.y += dy; moved = 1; } return moved; }
// 밀려남: 빈 하늘로 밀리면 떨어진다
function knock(m, dx, dy, f) {
  if (!m.fl) isleCrack(m, dx, dy, f); if (m.D.big || m.kbimm || m.fl) return; f = wlKnock(m, dx, dy, f * heavyKb(m)); [dx, dy, f] = tossKb(m, dx, dy, f); const l = hyp(dx, dy) || 1; m.kx += dx / l * f; m.ky += dy / l * f;
}
function physKnock(m, dt) {
  if (!m.kx && !m.ky) return; if (tossFall(m, dt)) return; const nx = m.x + m.kx * dt, ny = m.y + m.ky * dt;
  if (!m.D.fly && ground(G.Wd, nx, ny) === 0 && G.Wd.inb(Math.floor(nx), Math.floor(ny))) { const X = Math.floor(nx), Y = Math.floor(ny); if (!G.Wd.block[G.Wd.id(X, Y)]) { m.x = nx; m.y = ny; m.fl = 1; m.an = 'hurt'; m.hp = 0; killMob(m, true); return; } }
  move(m, m.kx * dt, m.ky * dt); const k = Math.exp(-dt * 7); m.kx *= k; m.ky *= k; if (hyp(m.kx, m.ky) < .2) { m.kx = 0; m.ky = 0; }
}

/* ---------- 피해 ---------- */
function rollDmg(P, m, mult) {
  const c = m.D.sz ? [P.dmg[2], P.dmg[3]] : [P.dmg[0], P.dmg[1]];
  let d = rnd(c[0], c[1] + .99) * (mult || 1) * (1 + P.dmgp / 100);
  const crit = Math.random() * 100 < P.crit; if (crit) d *= 1.8; const r = [Math.max(1, Math.round(d)), crit]; return SKNOW ? capHit(P, SKNOW, m, r) : r; // 스킬 피해면 끝판 칸 효과
}
function hitMob(m, dmg, crit, o) { G.fightT = G.t; G.tgtM = m; G.tgtT = G.t; if (m.hang && !m.dead && isleDrop(m)) return;
  if (m.hp <= 0 || m.fl) return; o = o || {}; weave(m, dmg, o);
  if (m.mark > 0) dmg = Math.round(dmg * (1 + (m.markP || .3)));
  // 연계(12/6 빌드 깊이): 기절·느려짐·겁먹은 적을 스킬로 치면 +30%. 묶는 스킬 → 때리는 스킬 순서가 이득
  dmg = roleBlock(m, auraResist(m, o.sk || SKNOW, elDmg(m, o.sk || SKNOW, dmg, o))); if (gfx(G.P, 'vamp') && !G.P.dead) G.P.hp = Math.min(G.P.mhp, G.P.hp + dmg * .04); pwZap(m, dmg, crit, o); pwHit(m, dmg, crit, o); f2Hit(m, dmg, o); sk3Hit(m, dmg, o);
  if ((o.sk || SKNOW) && !o.tick && (m.stun > 0 || m.slow > 0 || m.fear > 0)) { dmg = Math.round(dmg * 1.3); if (!m.cmbT || G.t - m.cmbT > 1.2) { m.cmbT = G.t; G.txt.push({ x: m.x, y: m.y, z: 2.2, t: 0, s: '연계!', c: '#7fd1ff', pop: 1 }); } }
  m.hp -= dmg; m.flash = .16; m.sq = .2; m.hitAt = G.t; /* r9: 크기는 내 평소 한 방(G.dAvg) 대비, 겹치면 위로 쌓는다 */ if (!o.tick) G.dAvg = (G.dAvg || dmg) * .93 + dmg * .07; dmgNum(m, dmg, crit, o);
  if (o.kb) knock(m, m.x - (o.fx ?? G.P.x), m.y - (o.fy ?? G.P.y), o.kb * G.P.kbm);
  if (o.stun) m.stun = Math.max(m.stun, o.stun); if (o.slow) m.slow = Math.max(m.slow, o.slow); if (o.bleed) m.bleed = { t: 3, d: o.bleed };
  if (m.st === 'idle') { m.st = 'chase'; noticeMob(m); }
  funHowl(m);
  if (!m.D.big && m.stun <= 0 && Math.random() < .5) { m.an = 'hurt'; m.at = 0; }
  // 맞는 느낌: 불꽃 튐 + 고리 + 아주 짧은 멈춤
  const col = o.col || (CLASSES[G.P.cls].melee ? '#fff1c8' : '#dff4ff'), hx = m.x - .15, hy = m.y - .15, hz = (m.D.boss ? 60 : m.D.mini ? 44 : 22);
  if (!o.tick) { const n = crit ? 18 : 10, dx = m.x - (o.fx ?? G.P.x), dy = m.y - (o.fy ?? G.P.y), dl = hyp(dx, dy) || 1;
    for (let i = 0; i < n; i++) { const a = Math.atan2(dy, dx) + rnd(-1.2, 1.2), sp = rnd(2.5, crit ? 8 : 5.5); G.parts.push({ k: 'spark', x: hx, y: hy, z: hz + rnd(-6, 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(40, 220), t: 0, life: rnd(.18, .38), c: i % 3 ? col : '#ffffff', s: crit ? 3.2 : 2.4 }); }
    G.fx.push({ k: 'hit', x: hx, y: hy, z: hz, t: 0, life: crit ? .32 : .2, c: crit ? '#ffd166' : col, big: crit });
    G.hitstop = Math.max(G.hitstop, crit ? .085 : o.bas ? .065 : .045); G.shake = Math.max(G.shake, crit ? 5.5 : o.bas ? 3.4 : 2.4); }
  hitSfx(crit, m);
  if (m.hp <= 0) { if (m.tossT > G.t && !m.D.fly) { m.fl = 1; m.an = 'hurt'; killMob(m, true); } else killMob(m); } // 날려 보내는 중 쓰러지면 그대로 섬 밖으로
}
function killMob(m, fell) {
  if (m.dead) return; m.dead = 1; m.an = 'die'; m.at = 0; const P = G.P, D = m.D;
  if (m.mark > 0 && m.markT) markMove(m);
  let xp = (D.xp[0] + D.xp[1] * m.lv) * (m.elite ? 3 : 1) * (m.xpm || 1) * P.xpm * dT().xp; if (m.lv < P.lv - 5) xp *= .3;
  const bonus = Math.min(P.rested, xp); P.rested -= bonus; gainXp(Math.round(xp + bonus));
  if (P.lifek) P.hp = Math.min(P.mhp, P.hp + P.lifek); if (P.windk) P.wind = Math.min(P.mwind, P.wind + P.windk);
  for (const s in P.eq) if (P.eq[s] && P.eq[s].hid) { const it = P.eq[s]; it.tame = (it.tame || 0) + 1; if (it.tame === TAME_N) { say('길들이기 완료! ' + itemName(it) + ' 숨은 옵션: ' + afxText(it.hid[0], it.hid[1], P.cls), '#c9a8ff'); calc(P); } }
  P.kills++; P.codex[m.t] = (P.codex[m.t] || 0) + 1; cxKill(P, m.t);
  if (m.t === 'fluff') qAdd('q2', 1);
  if (D.chboss) {}
  else if (D.rustship) { P.flags.rustship = 1; if (P.q.q17 && P.q.q17.s === 1) qSet('q17', 2); G.shake = 14; G.flash = .4; say('녹슨 비행선이 내려앉았어요! 녹슨 정박장 바람개비 표지에 손을 얹어 보세요.', '#ffd166'); }
  else if (D.creaker) { P.flags.creaker = 1; if (P.q.q12 && P.q.q12.s === 1) qSet('q12', 2); G.shake = 14; G.flash = .4; say('삐걱 파수꾼이 멈췄어요! 큰 풍차섬 바람개비 표지에 손을 얹어 보세요.', '#ffd166'); }
  else if (D.heron) { P.flags.heron = 1; if (P.q.q7 && P.q.q7.s === 1) qSet('q7', 2); G.shake = 14; G.flash = .4; say('큰 왜가리가 쓰러졌어요! 둥지섬 바람개비 표지에 손을 얹어 보세요.', '#ffd166'); }
  else if (D.boss) { P.flags.boss = 1; qSet('q3', 2); G.shake = 10; say('우두머리 보풀이 흩어졌어요! 언덕의 바람개비 표지에 손을 얹어 보세요.', '#ffd166'); }
  ch1Kill(m); ch2Kill(m); ch3Kill(m); chXKill(m); dailyKill(m, fell);
  if (fell) { tossKill(m); sfx('fall'); }
  else { burst(m.x, m.y, m.t, D.boss ? 3 : D.mini ? 2.2 : m.elite ? 1.6 : 1); killFx(m); }
  if (D.mini && m.pk) cleanse(m.pk);
  if (D.boss && !twOn()) wingBoss(P, m);
  if (D.boss && !fell) setTimeout(() => fbNudge('boss', m.t + (P.diff || 0)), 2500); if (D.boss && !D.chboss) setTimeout(rkNudge, 4000);
  drops(m, fell);
  if (m.pk) { m.pk.dead++; if (m.pk.dead >= m.pk.mobs.length) { m.pk.clear = G.t; } }
  funKill(m, fell); pwKill(m); dgStain(m); spKill(m, fell); wkKill(); feelKill(m, fell);
}
function drops(m, fell) { if (m.sum) return;
  const P = G.P, D = m.D, put = it => { const a = Math.random() * TAU, d = .3 + Math.random() * .6; let x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d; if (!walk(G.Wd, x, y)) { x = P.x + rnd(-.3, .3); y = P.y + rnd(-.3, .3); if (!walk(G.Wd, x, y)) { x = P.x; y = P.y; } } if (it.gold) G.drops.push({ x, y, gold: it.gold, t: 0 }); else G.drops.push({ x, y, it, t: 0 }); };
  if (fell) G.drops.push({ x: P.x + rnd(-.4, .4), y: P.y + rnd(-.4, .4), gold: Math.round(m.lv * (1 + (m.tossD || 40) / 40) * dT().gold), t: 0 }); // 섬 밖으로: 보통 전리품(아래 put이 발밑으로) + 거리만큼 금화
  const T = dT(), ilv = Math.min(m.lv, 99) + (m.elite ? 1 : 0) + (D.boss ? 2 : D.mini ? 1 : 0);
  if (Math.random() < .55 || m.elite || D.mini) put({ gold: Math.round(ri(m.lv * 2, m.lv * 5) * (D.mini ? 6 : m.elite ? 3 : 1) * (m.pk && m.pk.isl === G.today ? 1.5 : 1) * T.gold) });
  const nItem = D.boss ? 3 : D.mini ? 2 : m.elite ? (Math.random() < .7 ? 2 : 1) : (Math.random() < .14 * (1 + P.find / 100) ? 1 : 0);
  for (let i = 0; i < nItem; i++) put(rollDrop(ilv, P.find + T.find + (m.elite ? 60 : 0) + (D.boss ? 150 : D.mini ? 90 : 0), P.cls));
  roamDrops(m, put);
  if (D.chboss) { if (G.Wd.ch !== 8) chXDrops(m, put); }
  else if (D.rustship) { put(chUniq(3, 34)); const sp = pick(SETS.harbor.parts); put(makeItem(sp[0], 4, 34, { set: 'harbor' })); put(goods('bhone')); put(goods('bglue')); }
  else if (D.creaker) { put(chUniq(2, 25)); const sp = pick(SETS.mill.parts); put(makeItem(sp[0], 4, 25, { set: 'mill' })); put(goods('bhone')); put(goods('bglue')); }
  else if (D.boss) { const u = CLS_START[P.cls][4]; put(makeItem(UNIQ.find(x => x.id === u).base, 3, 9, { u })); if (Math.random() < .5) put(makeItem('helm2', 3, 8, { u: 'u_millcap' })); put(goods('bhone')); }
  // 바람 조각: 둥지지기 1개, 우두머리 2개, 정예는 가끔
  const col = () => pick(Object.keys(SHARD));
  if (P.lv >= BOARD_LV || D.big) { if (D.mini) giveShard({ c: col(), q: Math.random() < .3 ? 2 : 1 }); else if (D.boss) { giveShard({ c: col(), q: 3 }); giveShard({ c: col(), q: 2 }); } else if (m.elite && Math.random() < .1) giveShard({ c: col(), q: 1 }); }
  const R = Math.random();
  if (R < .08) put(goods('pot')); else if (R < .14) put(goods('wpot')); else if (R < .2) put(goods('hone')); else if (R < .26) put(goods('glue')); else if (R < .265) put(goods('bhone')); else if (R < .27) put(goods('bglue'));
  if (P.q.q1 && P.q.q1.s === 1 && count('plank') + G.drops.filter(d => d.it && d.it.g === 'plank').length < 6 && Math.random() < .35) put(goods('plank'));
}
// 쓰러질 때 흩어지는 조각(솜털·씨앗 껍질·깃털)
function blightR(pk) { return pk.boss ? 5 : pk.nest ? 4.4 : 2.6; }
function cleanse(pk) { // 둥지지기 쓰러짐: 둥지 걷힘
  G.fx.push({ k: 'ring', x: pk.x, y: pk.y, r: blightR(pk), t: 0, life: .7, c: '#fff1b0' }); G.flash = Math.max(G.flash, .18);
  for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, r = Math.random() * blightR(pk); G.parts.push({ k: 'puff', x: pk.x + Math.cos(a) * r, y: pk.y + Math.sin(a) * r, z: 2, vx: 0, vy: 0, vz: rnd(80, 200), t: 0, life: rnd(.6, 1.2), c: pick(['#fff1b0', '#bff0a0', '#ffffff']), s: rnd(1.6, 2.6) }); }
  say('둥지지기를 쓰러뜨렸어요! 둥지가 걷혀요.', '#fff1b0', 1);
}
function burst(x2, y2, t, k) {
  const C = { rustfluff: ['#8a4e2a', '#5a2e18', '#c8783a'], boltpod: ['#4a4a52', '#8a6a5a', '#c8b090'], rustcrow: ['#5a3a2a', '#3a2418', '#ff8a2a'], scarecrow: ['#c8a050', '#6a3a2a', '#9a8058'], cogkeeper: ['#5a4e48', '#9a5a2a', '#cfc0a0'], creaker: ['#6a4a30', '#5a4e48', '#9a5a2a', '#e8d8b0'], saltfluff: ['#a8b8c8', '#e8eef4', '#7a8a9a'], barnpod: ['#4a5a5a', '#c8c0b0', '#8a9a9a'], gull: ['#d8dce4', '#8a929e', '#e8a83a'], crab: ['#b04a2a', '#e8c8a0', '#6a5a50'], barnkeeper: ['#3a4a4e', '#c8c0b0', '#8a9a9a', '#b04a2a'], rustship: ['#4a3424', '#8a3a2a', '#c8b090', '#5a4e48'], fluff: ['#6e6578', '#4a4252', '#8a8098', '#ff6a3a'], fluffking: ['#4e4460', '#2e2638', '#b04aff', '#ff4a2a'], seed: ['#4a3e2a', '#9a3a2a', '#d8c8a0'], bird: ['#2c2834', '#1e1a24', '#ffc23a'], keeper: ['#2e261c', '#cfc0a0', '#b04aff', '#9a3a2a'], mudfluff: ['#6a5034', '#3e2c1c', '#8a7050'], bogpod: ['#3a5a2a', '#9a3a2a', '#c8d0a0'], heronling: ['#5a6a7a', '#3a4250', '#d8dce4'], heron: ['#56606e', '#d8dce4', '#2e3440', '#e0a83a'] }[t] || MOBCOL[t] || ['#fff'];
  const n = Math.round(14 * k); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = rnd(1, 4.5) * Math.sqrt(k);
    G.parts.push({ k: t === 'seed' || t === 'keeper' || t === 'bogpod' || t === 'barnpod' || t === 'barnkeeper' || t === 'rustship' || t === 'crab' ? 'chip' : t === 'bird' || t === 'heronling' || t === 'heron' || t === 'gull' ? 'leaf' : 'puff', x: x2, y: y2, z: rnd(10, 30), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(60, 260), t: 0, life: rnd(.5, 1.1), c: pick(C), s: rnd(2.5, 5.5) * Math.sqrt(k), rot: Math.random() * TAU }); }
  G.fx.push({ k: 'ring', x: x2, y: y2, r: .9 * k, t: 0, life: .3, c: '#ffffff' }); G.hitstop = Math.max(G.hitstop, .04);
}
// 5레벨이 되면 순위 참가·기록 지키기를 한 번 권한다 (2026-12-06, 1장 보스 뒤는 너무 늦어서)
function gainXp(n) { const l0 = G.P.lv; gainXp0(n); if (G.P.lv !== l0) wingCheck(G.P); if (l0 < 5 && G.P.lv >= 5) setTimeout(() => { if (G && !G.ci) rkNudge(); }, 2500); if (Math.floor(G.P.lv / 10) > Math.floor(l0 / 10)) fbNudge('lv', 'lv' + Math.floor(G.P.lv / 10) * 10); boardCheck(); if (!G.P.daily && G.P.lv >= DAILY_LV) dailyCheck(); }
// 3레벨: 나침반판이 열리고 처음 조각 2개
// 몹이 알아챔 「!」: 무리가 한꺼번에 덤비면 하나만 띄움 (2026-12-06)
function noticeMob(m) { const L = G._nt; if (L && G.t - L[0] < .8 && hyp(L[1] - m.x, L[2] - m.y) < 5) return; G._nt = [G.t, m.x, m.y]; m.noticeT = G.t; }
function boardCheck() { const P = G.P; if (P.lv < BOARD_LV || P.flags.board0) return; P.flags.board0 = 1; giveShard({ c: 'sky', q: 1 }, 1); giveShard({ c: 'fire', q: 1 }, 1); G.cut = { s: '나침반판이 열렸어요 (B)', c: '#9fe4ff', t: 0 }; say('나침반판이 열렸어요! 기술 창(S)이나 B 키로 바람 조각을 끼워 보세요.', '#9fe4ff'); }
function giveShard(sh, quiet) { const P = G.P; if (P.shd.length >= SHD_MAX) { P.gold += 30 * sh.q; if (!quiet) say('조각 주머니가 가득 차서 ' + 30 * sh.q + 'G로 바꿨어요', '#ffd166'); return; } P.shd.push(sh); if (!quiet) { say('바람 조각 「' + shardName(sh) + '」을 얻었어요!', SHARD[sh.c].c); G.txt.push({ x: P.x, y: P.y, z: 2.6, t: 0, s: '◆ ' + shardName(sh), c: SHARD[sh.c].c, pop: 1 }); sfx('ench'); } }
function gainXp0(n) {
  const P = G.P; P.xp += n; { const o = G.txt.find(q => q.xpn && q.t < .45); if (o) { o.xpn += n; o.s = '+' + o.xpn + ' 경험'; } else G.txt.push({ x: P.x, y: P.y, z: 2.2, t: 0, s: '+' + n + ' 경험', c: '#b6f0a0', small: 1, xpn: n }); } // 경험치 글자는 한데 모아 쌓이지 않게(12/6 평가)
  while (P.xp >= xpNeed(P.lv)) { P.xp -= xpNeed(P.lv); P.lv++; P.flags.lvAt = Date.now(); P.pts += 5; P.skp++; calc(P); P.hp = P.mhp; P.wind = P.mwind; G.fx.push({ k: 'lvl', x: P.x, y: P.y, t: 0, life: 1.4 }); sfx('lvl'); say(lvT(P.lv) + '! 스탯 5점, 스킬 1점이 생겼어요.', '#ffd166'); if (P.lv === ULT[P.cls].req) { autoSlots(P); say('궁극 기술 「' + ULT[P.cls].name + '」을 익혔어요! 4번으로 써 보세요.', '#ffcf7a'); } }
}
function hurtPlayer(d, src) { G.fightT = G.t;
  const P = G.P; if (P.dead || P.dodge > 0 || P.inv0 > 0 || DEBUG && G.god) return; if (P.buf.ease > 0 && !(G.Wd.ch === 8 && P.roam && P.roam.wk)) d *= .7; /* 주간 굴에서는 막힘 도움 끔(순위 공정) */
  if (src && src.miss && Math.random() < .4) { G.txt.push({ x: P.x, y: P.y, z: 1.4, t: 0, s: '헛손질', c: '#ccc', small: 1 }); return; }
  const hitCh = clamp(.92 - P.ac * .008, .55, .95); if (Math.random() > hitCh) { G.txt.push({ x: P.x, y: P.y, z: 1.4, t: 0, s: '피함', c: '#9fe4ff', small: 1 }); return; }
  if (Math.random() * 100 < P.blk) { G.txt.push({ x: P.x, y: P.y, z: 1.4, t: 0, s: '막음', c: '#ffd27a', small: 1 }); sfx('block'); return; }
  d = d * 100 / (100 + P.ac * 3);
  if (P.buf.parry) { parryHit(P, src); return; }
  if (P.buf.dome) { d *= P.fork.dome === 1 ? .3 : .5; if (P.fork.dome === 0) ringWave(P.x, P.y, 1.8, .4, { kb: 3 }); }
  if (P.buf.hold) { d *= 1 - (.3 + .02 * skLvId('hold')); if (P.fork.hold === 0 && src && src.hp > 0) hitMob(src, Math.round(d * .4), false); }
  if (P.buf.cloud && P.cloudHP > 0) { const a = Math.min(P.cloudHP, d); P.cloudHP -= a; d -= a; if (P.fork.cloud === 0 && src) src.slow = 2; if (P.cloudHP <= 0) P.buf.cloud = 0; }
  if (P.thorn && src && src.hp > 0) hitMob(src, P.thorn, false);
  d = Math.max(0, Math.round(d)); if (!d) return;
  P.hp -= d; P.hurt = .25; hurtFx(src, d); pwHurt(P); G.txt.push({ x: P.x, y: P.y, z: 1.2, t: 0, s: String(d), c: '#ff7a6a' }); G.shake = Math.max(G.shake, 2.5); sfx('hurt');
  if (src && src.t === 'bird') P.wind = Math.max(0, P.wind - 3);
  if (P.hp <= 0) { fbNudge('die'); P.hp = 0; P.dead = 2.6; P.an = 'die'; P.at = 0; sfx('die'); say('쓰러졌어요… 마을에서 다시 일어나요(골드 10% 잃음).', '#ff9a8a'); jrDie(); }
}
const skLvId = id => { const s = skFind(G.P, id); return s ? skLv(G.P, s) : 0; };

/* ---------- 스킬 ---------- */
function weapAvg(P, big) { return big ? (P.dmg[2] + P.dmg[3]) / 2 : (P.dmg[0] + P.dmg[1]) / 2; }
function facingW(P) { if (P.aim) return P.aim; return dirW(P.dir); }
function mobsIn(fn) { return G.mobs.filter(m => !m.dead && fn(m)); }
function nearestMob(x, y, r, not) { let b = null, bd = r; for (const m of G.mobs) { if (m.dead || not && not.has(m)) continue; const d = hyp(m.x - x, m.y - y); if (d < bd) { bd = d; b = m; } } return b; }
function aimAt(P, m) { if (!m) return; const dx = m.x - P.x, dy = m.y - P.y, l = hyp(dx, dy) || 1; P.aim = [dx / l, dy / l]; P.dir = w2dir(dx, dy); }
// 스킬로 생긴 화살·장판에 스킬을 적어 둠 → 끝판 칸(터짐·되감기)이 화살·장판 피해에도 걸리게
function castSkill(i, echo) { const P = G.P, id = P.slots[i], s = id && id !== 'ult' && skFind(P, id), a0 = G.areas.length, p0 = G.proj.length; const o = SKNOW, cd0 = s ? P.cds[id] || 0 : 0; SKNOW = s || null; let r; try { r = castSkill0(i, echo); } finally { SKNOW = o; } if (s && !echo && (P.cds[id] || 0) > cd0) sk3OnCast(s); /* 울림 말뚝 */
  if (s) { for (let k = a0; k < G.areas.length; k++) G.areas[k].sk = G.areas[k].sk || s; for (let k = p0; k < G.proj.length; k++) G.proj[k].sk = G.proj[k].sk || s; } return r; }
let SKNOW = null; // 지금 피해를 내는 스킬(끝판 칸용)
const pHit = (o, m, r) => o && o.sk && o.k !== 'delay' ? capHit(G.P, o.sk, m, r) : r;
function castSkill0(i, echo) { // echo: 끝판 칸 「메아리」로 한 번 더(바람·다시 쓰기 없이)
  const P = G.P, id = P.slots[i]; if (!id || P.dead) return; if (id === 'ult') return castUlt();
  const s0 = skFind(P, id); if (!s0) return; const s = synS(P, s0), lv = skLv(P, s); if (!lv) return;
  const f2 = f2Of(P, id), cost = skMod(P, id, 'free') || wkRule('free') ? 0 : s.cost * (f2 === 1 ? .75 : 1) * (gfx(P, 'tide') ? 2.5 : 1);
  if (!echo) { if ((P.cds[id] || 0) > 0) return; if (P.wind < cost) { say('바람이 모자라요', '#9fe4ff', 1); sfx('no'); return; } }
  if (!echo) { P.wind -= cost; P.cds[id] = s.cd * (f2 === 0 ? 1.15 : f2 === 1 ? .65 : 1) * (1 - ((P.bcd && P.bcd[s.br]) || 0) / 100) * (skMod(P, id, 'cd') ? .6 : 1) * (gfx(P, 'tide') ? .08 : gfx(P, 'echo') ? 1.3 : 1) * (wkRule('free') ? 1.5 : 1); (P.cdx || (P.cdx = {}))[id] = P.cds[id]; } const fk = (P.sk[id] || 0) >= 5 ? P.fork[id] : null;
  if (!echo && f2 === 2 && !s.m) ringWave(P.x, P.y, 2.4, 0, { kb: 5 }); /* r15 날리는 바람(피해 없는 스킬) */
  if (!echo && f2 === 0 && !s.m) { P.hp = Math.min(P.mhp, P.hp + P.mhp * .15); P.wind = Math.min(P.mwind, P.wind + 10); G.fx.push({ k: 'aura', x: P.x, y: P.y, t: 0, life: .5, c: '#b6f0a0' }); }
  const t = nearestMob(P.x, P.y, s.aim || (s.t === 'bolt' || s.t === 'twister' || s.t === 'chain' || s.t === 'mist' ? 8 : 3)); if (t && !P.aimLock) aimAt(P, t);
  const [fx, fy] = facingW(P), mult = s.m * (1 + s.ml * (lv - 1)) * synergy(P, s) * (f2 === 0 ? 1.25 : 1) * (1 + ((P.brd && P.brd[s.br]) || 0) / 100) * (echo ? .45 : 1) * (skMod(P, id, 'big') ? 1.4 : 1), D = (m, k) => rollDmg(P, m, mult * (k || 1));
  P.an = ['buff', 'shout', 'flag', 'shield', 'mist', 'chain', 'twister'].includes(s.t) ? 'cast' : 'atk'; P.at = 0; P.atkDur = .38;
  if (!echo && (capOf(P, s.br) === 'echo' || skMod(P, id, 'echo') || gfx(P, 'echo') || P.pw && P.pw.echo && Math.random() * 100 < P.pw.echo)) G.areas.push({ k: 'delay', t: -.35, fn: () => { if (!P.dead && P.slots[i] === id) castSkill(i, 1); } });
  { const sh = !echo && P.sks && P.sks[id]; // 12/7 r6 고유 장비가 바꾼 기술 모양
    if (sh === 'fan') for (const r of [-.5, .5]) G.areas.push({ k: 'delay', t: -.1, fn: () => { if (P.dead || P.slots[i] !== id) return; const c = Math.cos(r), sn = Math.sin(r), A = P.aim, L0 = P.aimLock; P.aim = [fx * c - fy * sn, fx * sn + fy * c]; P.aimLock = 1; try { castSkill(i, 2); } finally { P.aim = A; P.aimLock = L0; } } });
    if (sh === 'ring') G.areas.push({ k: 'delay', t: -.15, fn: () => { if (P.dead) return; ringWave(P.x, P.y, 2.4, mult * .5, { kb: 2, col: '#ffd9a0' }); } });
    if (sh === 'chain') G.areas.push({ k: 'delay', t: -.15, fn: () => { if (!P.dead) pwChain(P, mult * .4); } }); if (sh === 'orbit') pwOrbit(P, mult * .3, 3); if (sh === 'trail') { P.trailT = G.t + 2.5; P.trailM = mult * .25; }
    if (!echo) pwCast(P, mult); }
  if (!skSfx(s.id)) sfx(CSK[s.t] ? CSKS[s.t] || 'nova' : s.t); castGlyph(P, s); // 기술마다 따로 만든 소리(6b-sfx.js)
  if (f2 === 3 && f2Cast({ P, s, id, lv, fk, t, fx, fy, mult, D, echo })) return; /* 10레벨 넷째 갈래: 기술마다 하나뿐인 모양(4zm-fork2.js) */
  if (CSK[s.t]) return CSK[s.t]({ P, s, id, lv, fk, t, fx, fy, mult, D });
  if (s.t === 'line') {
    const len = s.len * (fk === 1 ? 1.5 : 1), hits = fk === 0 ? 3 : 1;
    for (let h = 0; h < hits; h++) G.areas.push({ k: 'delay', t: -h * .13, fn: () => { G.fx.push({ k: 'thrust', x: P.x, y: P.y, dx: fx, dy: fy, len, t: 0, life: .22 });
      for (const m of mobsIn(m => { const rx = m.x - P.x, ry = m.y - P.y, a = rx * fx + ry * fy, b = Math.abs(rx * fy - ry * fx); return a > -.2 && a < len + m.r && b < .55 + m.r; })) { const [d, c] = D(m, fk === 0 ? .7 : 1); hitMob(m, d, c, { kb: fk === 1 ? 6 : 1.5 }); } } });
  } else if (s.t === 'nova') {
    const spin = fk === 0 ? 5 : 1;
    for (let h = 0; h < spin; h++) G.areas.push({ k: 'delay', t: -h * .3, fn: () => { G.fx.push({ k: 'ring', x: P.x, y: P.y, r: s.r, t: 0, life: .3, c: '#e8f4ff' }); for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < s.r + m.r)) { const [d, c] = D(m, spin > 1 ? .55 : 1); hitMob(m, d, c, { kb: fk === 1 ? 8 : 2.5 }); } } });
  } else if (s.t === 'cone') {
    let r = s.r, arc = s.arc, kb = s.kb, stun = s.stun || 0, mm = 1;
    if (id === 'bash') { if (fk === 0) { P.dash = { vx: fx * 12, vy: fy * 12, t: .25, hit: new Set(), mult }; } if (fk === 1) { stun = 2; r *= 1.3; arc *= 1.3; } }
    if (id === 'gust') { if (fk === 0) mm = 1.4; if (fk === 1) { r *= 1.4; arc *= 1.3; kb *= 1.8; } }
    G.fx.push({ k: id === 'gust' ? 'gust' : 'bash', x: P.x, y: P.y, dx: fx, dy: fy, r, arc, t: 0, life: .35 });
    for (const m of mobsIn(m => { const rx = m.x - P.x, ry = m.y - P.y, d = hyp(rx, ry); if (d > r + m.r) return false; const a = Math.acos(clamp((rx * fx + ry * fy) / (d || 1), -1, 1)); return a < arc / 2 || d < .6; })) { const [d, c] = D(m, mm); hitMob(m, d, c, { kb, stun, bleed: id === 'gust' && fk === 0 ? d * .1 : 0 }); }
  } else if (s.t === 'buff') { P.buf.hold = s.dur; G.fx.push({ k: 'aura', x: P.x, y: P.y, t: 0, life: .6, c: '#ffd27a' }); }
  else if (s.t === 'shout') { P.buf.shout = s.dur; calc(P); G.fx.push({ k: 'ring', x: P.x, y: P.y, r: s.r, t: 0, life: .5, c: '#ffcf7a' });
    for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < s.r)) { m.st = 'chase'; m.taunt = 4; if (fk === 0) m.fear = 2; } if (fk === 1) { P.buf.brave = 8; calc(P); } }
  else if (s.t === 'flag') G.areas.push({ k: 'flag', x: P.x + fx * .6, y: P.y + fy * .6, r: s.r, t: 0, life: s.dur, fk, tick: 0, mult });
  else if (s.t === 'twister') { const n = fk === 0 ? 2 : 1; for (let j = 0; j < n; j++) { const a = n > 1 ? (j ? .45 : -.45) : 0, c = Math.cos(a), sn = Math.sin(a), vx = fx * c - fy * sn, vy = fx * sn + fy * c;
    G.proj.push({ k: 'twister', x: P.x + vx * .6, y: P.y + vy * .6, vx: fk === 1 ? 0 : vx * 3, vy: fk === 1 ? 0 : vy * 3, life: fk === 1 ? 3 : s.dur, tick: 0, mult, r: 1.3 }); if (fk === 1) { const p = G.proj[G.proj.length - 1]; p.x = P.x + fx * 2.6; p.y = P.y + fy * 2.6; } } }
  else if (s.t === 'bolt') { const n = fk === 0 ? 3 : 1; for (let j = 0; j < n; j++) { const a = (j - (n - 1) / 2) * .26, c = Math.cos(a), sn = Math.sin(a), vx = fx * c - fy * sn, vy = fx * sn + fy * c; G.proj.push({ k: 'bolt', x: P.x + vx * .4, y: P.y + vy * .4, vx: vx * 13, vy: vy * 13, life: .65, mult: mult * (n > 1 ? .7 : 1), pierce: fk === 1, hit: new Set() }); } }
  else if (s.t === 'chain') { let cur = nearestMob(P.x, P.y, 7); const hit = new Set(); let px = P.x, py = P.y; const jumps = fk === 0 ? 7 : s.jumps;
    for (let j = 0; j < jumps && cur; j++) { hit.add(cur); G.fx.push({ k: 'zap', x: px, y: py, x2: cur.x, y2: cur.y, t: 0, life: .25 }); const [d, c] = D(cur, j ? .85 : 1); hitMob(cur, d, c, { stun: fk === 1 && Math.random() < .3 ? 1 : 0 }); px = cur.x; py = cur.y; cur = nearestMob(px, py, 3.5, hit); } }
  else if (s.t === 'shield') { P.buf.cloud = s.dur; P.cloudHP = 20 + P.st.spi * 3 + lv * 8; G.fx.push({ k: 'aura', x: P.x, y: P.y, t: 0, life: .6, c: '#e8f4ff' }); }
  else if (s.t === 'mist') { const tx = t ? t.x : P.x + fx * 2.5, ty = t ? t.y : P.y + fy * 2.5; G.areas.push({ k: 'mist', x: tx, y: ty, r: s.r, t: 0, life: fk === 0 ? 10 : s.dur, fk, tick: 0, mult }); }
}
// 궁극 기술
function castUlt() {
  const P = G.P, U = ULT[P.cls]; if (P.lv < U.req || (P.cds.ult || 0) > 0 || P.dead) return; P.cds.ult = U.cd;
  const t = nearestMob(P.x, P.y, 8); if (t && !P.aimLock) aimAt(P, t); const [fx, fy] = facingW(P), mult = 3.2 * (1 + P.lv * .04);
  cutIn({ who: 'hero', title: U.name, sub: CLASSES[P.cls].name + ' 궁극기', c0: 1, col: P.cls === 'warden' ? '#ffcf7a' : CLASSES[P.cls].col, dur: 1.05, freeze: .4 }); G.flash = .18; ultSfx(P.cls); ultScreen(P.cls); castGlyph(P, { cd: 99 }); castGlyph(P, { cd: 99 });
  if (ULTF[P.cls]) return ULTF[P.cls](P, t, fx, fy, mult);
  if (P.cls === 'warden') { P.an = 'cast'; P.at = 0; P.atkDur = .5; P.jump = .48; P.inv0 = .7;
    G.areas.push({ k: 'delay', t: -.46, fn: () => { G.shake = 14; G.hitstop = .12; G.flash = .3; sfx('slam');
      G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 4, t: 0, life: .55, c: '#fff1c8' }, { k: 'ring', x: P.x, y: P.y, r: 2.4, t: 0, life: .4, c: '#ffcf7a' }, { k: 'crack', x: P.x, y: P.y, t: 0, life: 2.4 });
      for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, sp = rnd(2, 7); G.parts.push({ k: i % 2 ? 'chip' : 'dust', x: P.x, y: P.y, z: 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(80, 320), t: 0, life: rnd(.5, 1), c: i % 2 ? '#8a6a44' : '#e8dcc0', s: rnd(3, 7), rot: Math.random() * TAU }); }
      for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < 4 + m.r)) { const [d, c] = rollDmg(P, m, mult); hitMob(m, d, c, { kb: 11, stun: 1.6, col: '#ffcf7a' }); } } });
  } else { P.an = 'cast'; P.at = 0; P.atkDur = .5; const tx = t ? t.x : P.x + fx * 3.5, ty = t ? t.y : P.y + fy * 3.5;
    G.areas.push({ k: 'vortex', x: tx, y: ty, r: 3.8, t: 0, life: 2.6, tick: 0, mult }); }
}
// 기본 공격: 대상이 없으면 바라보는 쪽으로 휘두름(빈손질도 가능)
function basicAttack(free) {
  const P = G.P, C = CLASSES[P.cls]; if (P.atkT > 0 || P.dead) return false;
  let t = P.tgt && !P.tgt.dead ? P.tgt : free ? null : nearestMob(P.x, P.y, C.melee ? 1.9 : 7.5);
  if (t) { const d = hyp(t.x - P.x, t.y - P.y); if (C.melee && d > C.range + t.r + .1) { if (!free) return false; t = null; } }
  if (!t && !free) return false;
  if (t) aimAt(P, t); else if (P.aim) P.dir = w2dir(P.aim[0], P.aim[1]);
  P.atkT = 1 / P.aspd; P.an = 'atk'; P.at = 0; P.atkDur = Math.min(.42, 1 / P.aspd); P.pend = { t: P.atkDur * .45, m: t };
  return true;
}
function resolveBasic(m) {
  const P = G.P, C = CLASSES[P.cls], [ax, ay] = P.aim || dirW(P.dir), F = funBasic(P); // 몇 번째 타인지 · 반격(12/6 재미 요소)
  if (F.fin) { basicFx(P, ax, ay, m); TOSS_FIN = 1; funFinish(P, ax, ay, m, F.mult); TOSS_FIN = 0; if (P.pw && P.pw.twin) G.areas.push({ k: 'delay', t: -.2, fn: () => { if (!P.dead) { TOSS_FIN = 1; funFinish(P, ax, ay, m, F.mult); TOSS_FIN = 0; } } }); return; }
  if (C.melee) {
    if (!m || m.dead || hyp(m.x - P.x, m.y - P.y) > C.range + m.r + .3) m = mobsIn(o => { const rx = o.x - P.x, ry = o.y - P.y, d = hyp(rx, ry); return d < C.range + o.r + .2 && (rx * ax + ry * ay) / (d || 1) > .45; }).sort((p, q) => hyp(p.x - P.x, p.y - P.y) - hyp(q.x - P.x, q.y - P.y))[0];
    basicFx(P, ax, ay, m); funObjHit(P.x + ax * C.range * .6, P.y + ay * C.range * .6, C.range * .55);
    if (m) { const [d, c] = rollDmg(P, m, F.mult); move(P, ax * .14, ay * .14); /* 12/7 일반 공격 타격감: 한 발 내딛기 + 조금 더 긴 멈춤 */ hitMob(m, d, c, { kb: 1.4, bas: 1 }); funExec(m); if (P.cls === 'ringer') G.fx.push({ k: 'bellw', x: m.x, y: m.y, r: .9, t: 0, life: .3, c: '#e8d0ff' }); } else sfx('dodge');
  } else if (P.cls === 'trapper') { muzzleFx(P, ax, ay); G.proj.push({ k: 'arrow', x: P.x + ax * .4, y: P.y + ay * .4, vx: ax * 15, vy: ay * 15, life: .55, mult: F.mult, hit: new Set(), basic: 1 }); sfx('shoot'); }
  else { muzzleFx(P, ax, ay); G.proj.push({ k: 'wind', x: P.x + ax * .4, y: P.y + ay * .4, vx: ax * 10, vy: ay * 10, life: .8, mult: .95 * F.mult, hit: new Set(), basic: 1 }); sfx('shoot'); }
}

/* ---------- 매 프레임 ---------- */
function update(dt) {
  if (G.slowT > 0) { G.slowT -= dt; dt *= G.slowK || .35; if (G.slowT <= 0) G.slowK = 0; } // 섬 밖으로 큰 장면: 잠깐 느리게
  const P = G.P; G.t += dt; P.play += dt; tutTick(); fnTick();
  if ((G.dck = (G.dck || 0) - dt) <= 0) { G.dck = 5; dailyCheck(); }
  G.flash = Math.max(0, G.flash - dt); if (G.trans && (G.trans.t += dt) > 1.2) G.trans = null; cutInTick(dt); upChipTick(); codexTick(); twTick(dt); funTick(dt); if (G.cut) { const fight = G.t - (G.fightT || -9) < 1.2; if (fight && G.cut.t < .05 && !G.cut.boss) { G.cut.wait = (G.cut.wait || 0) + dt; if (G.cut.wait > (G.cut.q ? .8 : 6)) G.cut.t += dt; } else G.cut.t += dt; if (G.cut.t > 1.3) G.cut = null; } // 싸우는 중엔 큰 알림 띠를 싸움이 끝날 때까지 미룬다(최대 6초, 2026-12-06)
  for (const p of G.parts) { p.t += dt * (G.hitstop > 0 ? .25 : 1); }
  if (G.hitstop > 0) { G.hitstop -= dt; return; }
  for (const p of G.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= (p.k === 'puff' || p.k === 'leaf' ? 260 : 700) * dt; if (p.z < 0) { p.z = 0; p.vz *= -.3; p.vx *= .6; p.vy *= .6; } const f = p.k === 'puff' || p.k === 'leaf' ? Math.exp(-dt * 3) : Math.exp(-dt * 1.5); p.vx *= f; p.vy *= f; }
  G.parts = G.parts.filter(p => p.t < p.life); if (G.parts.length > 400) G.parts.splice(0, G.parts.length - 400);
  if (P.jump > 0) P.jump -= dt;
  for (const m of G.mobs) if (m.sq > 0) m.sq -= dt;
  // 버프·쿨다운
  for (const k in P.cds) if (P.cds[k] > 0) P.cds[k] -= dt;
  if (P.buf.well > 0 && !P.dead) P.hp = Math.min(P.mhp, P.hp + P.mhp * .012 * dt);
  let rc = 0; for (const k in P.buf) if (P.buf[k] > 0) { P.buf[k] -= dt; if (P.buf[k] <= 0) { P.buf[k] = 0; rc = 1; } } if (rc) calc(P);
  if (P.buf.hold && P.fork.hold === 1) P.hp = Math.min(P.mhp, P.hp + P.mhp * .02 * dt);
  clsUpdate(P, dt);
  if (P.buf.cloud && P.fork.cloud === 1) P.hp = Math.min(P.mhp, P.hp + P.mhp * .015 * dt);
  P.atkT -= dt; P.dcd -= dt; P.inv0 -= dt; if (P.hurt) P.hurt = Math.max(0, P.hurt - dt);
  if (!P.dead) { P.wind = Math.min(P.mwind, P.wind + P.wreg * dt); P.hp = Math.min(P.mhp, P.hp + (.15 + P.st.vit * .01) * dt * (inTown() ? 8 : 1)); if (inTown()) P.wind = Math.min(P.mwind, P.wind + 4 * dt); }
  // 죽음
  if (P.dead) { P.dead -= dt; P.at += dt; if (P.dead <= 0 && twDead()) return; if (P.dead <= 0) { const T = G.Wd.islands[G.Wd.town]; P.x = T.cx + 1.5; P.y = T.cy + 2.5; P.hp = P.mhp; P.wind = P.mwind; P.gold = Math.floor(P.gold * .9); P.dead = 0; P.an = 'idle'; P.inv0 = 2; G.cam = [P.x, P.y]; save(); } }
  else playerMove(dt);
  if (P.pend) { P.pend.t -= dt; if (P.pend.t <= 0) { resolveBasic(P.pend.m); P.pend = null; } }
  P.at += dt;
  // 몹
  for (const m of G.mobs) mobUpdate(m, dt);
  G.mobs = G.mobs.filter(m => !(m.dead && m.at > (m.toss ? 2.2 : 1.2)));
  // 다시 생기기: 정리된 무리는 2분 뒤, 플레이어가 멀리 있을 때
  for (const pk of G.packs) if (pk.clear && !pk.boss && G.t - pk.clear > (pk.nest ? 300 : 120) && hyp(P.x - pk.x, P.y - pk.y) > 14) spawnPack(pk);
  // 밑것이 모인 곳: 땅이 시들고 어두워짐. 무리가 다 쓰러지면 천천히 걷힘. 플레이어가 들어서면 화면도 어두워짐.
  let gl = 0; for (const pk of G.packs) { const alive = pk.mobs.some(m => !m.dead) ? 1 : 0; pk.bl = (pk.bl || 0) + (alive - (pk.bl || 0)) * Math.min(1, dt * (alive ? .5 : .7));
    const R = blightR(pk), d = hyp(P.x - pk.x, P.y - pk.y); if (d < R + 1.5) gl = Math.max(gl, pk.bl * (pk.nest ? 1 : .4) * clamp((R + 1.5 - d) / 2.5, 0, 1)); }
  if (TOSS.cam) gl *= .25; /* r13: 날리기 순간엔 화면을 어둡게 덮지 않음 */ G.gloom = (G.gloom || 0) + (gl - (G.gloom || 0)) * Math.min(1, dt * 2);
  // 투사체
  for (const p of G.proj) projUpdate(p, dt); G.proj = G.proj.filter(p => p.life > 0);
  // 지역 효과
  for (const a of G.areas) areaUpdate(a, dt); G.areas = G.areas.filter(a => a.k === 'delay' ? !a.done : a.t < a.life);
  for (const f of G.fx) f.t += dt; G.fx = G.fx.filter(f => f.t < f.life);
  for (const t of G.txt) t.t += dt; G.txt = G.txt.filter(t => t.t < 1); if (G.txt.length > TXT_MAX) G.txt.splice(0, G.txt.length - TXT_MAX);
  if (G.fx.length > FX_MAX) G.fx.splice(0, G.fx.length - FX_MAX);
  // 줍기
  for (const d of G.drops) { d.t += dt; if (P.dead || d.t < .35) continue; const dd = hyp(d.x - P.x, d.y - P.y); if (dd < .8) pickUp(d); else { d.warn = 0; if (dd < 2.6 && d.t > .7 && !d.nomag) { const sp = Math.min(dd, dt * (3 + (2.6 - dd) * 4)); d.x += (P.x - d.x) / dd * sp; d.y += (P.y - d.y) / dd * sp; } } } // 가까운 떨어진 물건은 끌려온다 (2026-12-05)
  for (const d of G.drops) if (!d.got && d.t >= dropLife(d)) toLost(d); G.drops = G.drops.filter(d => !d.got); if (G.drops.length > DROP_MAX) trimDrops();
  // 카메라
  camZoomTick(dt); jrTick(dt); spTick(dt); demoTick(); txtBudget(); const k = 1 - Math.exp(-dt * 8), [cx0, cy0] = bossCam(P, ...tossCamT(P)); G.cam[0] += (cx0 - G.cam[0]) * k; G.cam[1] += (cy0 - G.cam[1]) * k; G.shake = Math.max(0, G.shake - dt * 20);
  G.msg.forEach((s, i) => { s.t += dt; if (i < G.msg.length - 1 && s.t > .8 && s.t < 3.9) s.t = 3.9; }); G.msg = G.msg.filter(s => s.t < 4.5); // 새 알림이 오면 앞의 것은 금방 사라져서 보통 한 줄만 보여요
  near();
  if ((G.saveT = (G.saveT || 0) + dt) > 10) { G.saveT = 0; save(); }
}
function inTown() { const T = G.Wd.islands[G.Wd.town]; return hyp(G.P.x - T.cx, G.P.y - T.cy) < T.r * .9; }
function playerMove(dt) {
  const P = G.P;
  if (P.dash) { const D = P.dash; D.t -= dt; move(P, D.vx * dt, D.vy * dt); for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < m.r + .6 && !D.hit.has(m))) { D.hit.add(m); const [d, c] = rollDmg(P, m, D.mult); hitMob(m, d, c, { kb: 5 }); } if (D.t <= 0) P.dash = null; return; }
  if (P.dodge > 0) { P.dodge -= dt; move(P, P.dvx * dt, P.dvy * dt); return; }
  let [ix, iy] = inputVec(); const busy = P.an === 'atk' || P.an === 'cast' ? P.at < (P.atkDur || .35) : false;
  if (ix || iy) { P.path = null; P.tgt = null; P.goal = null; }
  // 클릭 이동/공격
  if (!ix && !iy && P.tgt) { if (P.tgt.dead) P.tgt = null; else { const d = hyp(P.tgt.x - P.x, P.tgt.y - P.y), C = CLASSES[P.cls]; if (d > (C.melee ? C.range + P.tgt.r : 6.5)) { ix = (P.tgt.x - P.x) / d; iy = (P.tgt.y - P.y) / d; } else if (!busy) basicAttack(); } }
  else if (!ix && !iy && P.path) { const d = hyp(P.path[0] - P.x, P.path[1] - P.y); if (d < .15) P.path = null; else { ix = (P.path[0] - P.x) / d; iy = (P.path[1] - P.y) / d; } }
  if (inputHeld('atk') && !busy) { if (MOUSE.atk && !TOUCH.on) { const [wx, wy] = mouseWorld(), m = mobAt(wx, wy); if (m) { const C = CLASSES[P.cls], d = hyp(m.x - P.x, m.y - P.y); if (C.melee && d > C.range + m.r) { P.tgt = m; } else { P.tgt = null; aimAt(P, m); basicAttack(true); } } else { const dx = wx - P.x, dy = wy - P.y, d = hyp(dx, dy) || 1; P.aim = [dx / d, dy / d]; P.tgt = null; P.path = null; ix = iy = 0; basicAttack(true); } }
    else basicAttack(); }
  // 누른 곳에 사람·표지·다리가 있으면 가까이 가서 말 걸기/쓰기
  if (P.goal) { const g = P.goal, d = hyp(g.x - P.x, g.y - P.y); if (d < (g.r || 1.4)) { P.goal = null; P.path = null; if (g.k === 'npc') talk(g.id); else if (g.k === 'wp') openPanel('travel'); else if (g.k === 'bridge') interact(); } else if (!P.path) P.goal = null; }
  /* 12/7 BK '일반공격 타격감이 없다': 위에서 방금 휘두른 동작이 같은 프레임에 '서 있기'로 덮여 휘두르는 모습이 안 보였다 → 바쁨을 다시 잰다 */
  const busy2 = P.an === 'atk' || P.an === 'cast' ? P.at < (P.atkDur || .35) : false;
  if ((ix || iy) && !busy2) {
    const sp = P.move * (P.hurt ? .7 : 1) * heavyMul(P) * dt; const ok = move(P, ix * sp, iy * sp); if (!ok && P.path) P.path = null;
    P.dir = w2dir(ix, iy); P.aim = null; if (P.an !== 'run') { P.an = 'run'; } P.runT = (P.runT || 0) + dt * P.move * heavyMul(P) / 3.6;
  } else if (!busy2 && P.an !== 'idle') { P.an = 'idle'; P.at = 0; }
}
function doDodge() {
  const P = G.P; if (P.dcd > 0 || P.dead || P.dodge > 0) return; let [ix, iy] = inputVec(); if (!ix && !iy) [ix, iy] = dirW(P.dir);
  const [dist, cd] = P.sail; P.dodge = .22; P.dvx = ix * dist / .22; P.dvy = iy * dist / .22; P.dcd = cd; P.an = 'dodge'; P.at = 0; P.dir = w2dir(ix, iy); sfx('dodge'); funDodge(P);
  G.fx.push({ k: 'sail', x: P.x, y: P.y, t: 0, life: .35 });
}
function mobUpdate(m, dt) {
  m.at += dt; if (m.flash) m.flash = Math.max(0, m.flash - dt);
  if (m.dead) { if (m.toss) tossMove(m, dt); else if (m.fl) m.fy = (m.fy || 0) + dt * 6; return; }
  physKnock(m, dt); if (m.dead) return; isleMob(m, dt); edgeMark(m, dt);
  if (m.bleed) { m.bleed.t -= dt; m.btick = (m.btick || 0) + dt; if (m.btick > .5) { m.btick = 0; hitMob(m, Math.max(1, Math.round(m.bleed.d)), false); } if (m.bleed && m.bleed.t <= 0) m.bleed = 0; if (m.dead) return; }
  if (m.mark > 0) m.mark -= dt;
  if (m.stun > 0) { m.stun -= dt; m.an = 'hurt'; return; }
  if (m.slow > 0) m.slow -= dt; if (m.taunt > 0) m.taunt -= dt; if (m.fear > 0) m.fear -= dt; m.cd -= dt;
  const P = G.P, dx = P.x - m.x, dy = P.y - m.y, d = hyp(dx, dy), sp = m.spd * (m.slow > 0 ? .55 : 1) * (G.areas.some(a => a.k === 'mist' && hyp(a.x - m.x, a.y - m.y) < a.r) ? .6 : 1);
  m.miss = G.areas.some(a => a.k === 'mist' && hyp(a.x - m.x, a.y - m.y) < a.r);
  if (m.an === 'atk') { // 공격 동작 중
    const wind = m.D.big ? .8 : .35;
    if (!m.hitDone && m.at > wind) { m.hitDone = 1; if (m.D.big) bossHit(m); else { const h = hyp(P.x - m.x, P.y - m.y) < m.r + P.r + .55; mobAtkHit(m, h); if (h) hurtPlayer(rnd(m.dmg[0], m.dmg[1]), m); } }
    if (m.at > wind + .3) { m.an = 'idle'; m.at = 0; } return;
  }
  if (m.an === 'hurt' && m.at < .2) return;
  if (P.dead) { m.st = 'idle'; }
  const aggro = (m.D.boss ? 9 : m.D.mini ? 7.5 : m.D.fly ? 8 : 6.5) + DIFF.aggro;
  if (m.st === 'idle') { if (d < aggro && !P.dead) { m.st = 'chase'; noticeMob(m); } else { m.wan -= dt; if (m.wan < 0) { m.wan = rnd(2, 5); m.wx = m.hx + rnd(-1.5, 1.5); m.wy = m.hy + rnd(-1.5, 1.5); }
      if (m.wx != null) { const ex = m.wx - m.x, ey = m.wy - m.y, el = hyp(ex, ey); if (el > .2) { move(m, ex / el * sp * .4 * dt, ey / el * sp * .4 * dt); m.dir = w2dir(ex, ey); m.an = 'move'; } else m.an = 'idle'; } } return; }
  // 집에서 너무 멀면 돌아감
  if (hyp(m.x - m.hx, m.y - m.hy) > 16 && m.taunt <= 0 || P.dead) { m.st = 'idle'; m.wx = m.hx; m.wy = m.hy; return; }
  if (m.fear > 0) { move(m, -dx / d * sp * dt, -dy / d * sp * dt); m.dir = w2dir(-dx, -dy); m.an = 'move'; return; }
  m.dir = w2dir(dx, dy);
  if (m.D.ai === 'charge' && m.cd <= 0 && d > 2.2 && d < 5) { m.charge = .55; m.cvx = dx / d * 6.5; m.cvy = dy / d * 6.5; m.cd = 3.5; m.hitC = 0; mobAtkStart(m); }
  if (m.charge > 0) { m.charge -= dt; chargeTrail(m); move(m, m.cvx * dt, m.cvy * dt); m.an = 'atk'; m.at = .1; m.hitDone = 1; if (!m.hitC && hyp(P.x - m.x, P.y - m.y) < m.r + P.r + .2) { m.hitC = 1; hurtPlayer(rnd(m.dmg[0], m.dmg[1]) * 1.1, m); } if (m.charge <= 0) { m.an = 'idle'; m.at = 0; } return; }
  if (m.D.ai === 'dive' && m.back > 0) { m.back -= dt; move(m, -dx / d * sp * dt, -dy / d * sp * dt); m.an = 'move'; return; }
  if (m.D.big) return bossAI(m, dt, d, dx, dy);
  if (m.D.fk) return foeAI(m, dt, d, dx, dy, sp);
  if (m.D.ai === 'spit') return spitAI(m, dt, d, dx, dy, sp);
  if (m.D.ai === 'spin') return spinAI(m, dt, d, dx, dy, sp);
  if (funMobAI(m, dt, d, dx, dy)) return; // 적마다 특수 동작(도약·휘두르기·부르짖음, 12/6)
  const reach = m.r + P.r + .35;
  if (d > reach) { move(m, dx / d * sp * dt, dy / d * sp * dt); m.an = 'move'; separate(m); }
  else if (m.cd <= 0) { m.an = 'atk'; m.at = 0; m.hitDone = 0; m.cd = m.D.atk * rnd(.9, 1.3) * DIFF.cd * (m.cdm || 1); mobAtkStart(m); if (m.D.ai === 'dive') m.back = .8; }
  else m.an = 'idle';
}
function separate(m) { for (const o of G.mobs) { if (o === m || o.dead) continue; const dx = m.x - o.x, dy = m.y - o.y, d = hyp(dx, dy), rr = m.r + o.r; if (d < rr && d > 0) { move(m, dx / d * (rr - d) * .3, dy / d * (rr - d) * .3); } } }
function bossAI(m, dt, d, dx, dy) {
  if (m.D.heron) return heronAI(m, dt, d, dx, dy);
  if (m.D.creaker) return creakerAI(m, dt, d, dx, dy);
  if (m.D.chboss) return chXBossAI(m, dt, d, dx, dy);
  if (m.D.rustship) return rustshipAI(m, dt, d, dx, dy);
  if (m.D.mini) { // 둥지지기: 가시 돌진 + 내려찍기, 피가 반 아래면 더 자주
    const rage = m.hp < m.mhp * .5 ? .65 : 1; m.gust = (m.gust ?? 3) - dt;
    if (m.gust <= 0 && d > 2 && d < 6.5) { m.gust = 6 * rage; m.warnC = .55; m.cvx = dx / d * 7.5; m.cvy = dy / d * 7.5; m.an = 'idle'; G.areas.push({ k: 'warn', x: m.x + dx / d * 2, y: m.y + dy / d * 2, r: 1.4, t: 0, life: .55 }); return; }
    if (m.warnC > 0) { m.warnC -= dt; m.an = 'hurt'; if (m.warnC <= 0) { m.charge = .55; m.hitC = 0; } return; }
    if (d > m.r + .8) { move(m, dx / d * m.spd * dt, dy / d * m.spd * dt); m.an = 'move'; separate(m); }
    else if (m.cd <= 0) { m.an = 'atk'; m.at = 0; m.hitDone = 0; m.cd = 2.4 * rage; m.kind = 'slam'; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 1.9, t: 0, life: .8 }); }
    else m.an = 'idle'; return;
  }
  m.sum = (m.sum || 8) - dt; m.gust = (m.gust || 5) - dt;
  if (m.sum <= 0) { m.sum = 13; for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, x = m.x + Math.cos(a) * 1.6, y = m.y + Math.sin(a) * 1.6; if (walk(G.Wd, x, y)) { const n = mkMob('fluff', x, y, 7); n.st = 'chase'; G.mobs.push(n); } } G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 2, t: 0, life: .5, c: '#e8e0f4' }); say('우두머리 보풀이 보풀이를 불러냈어요!', '#e8e0f4', 1); }
  if (m.gust <= 0 && d < 6) { m.gust = 7; m.an = 'atk'; m.at = 0; m.hitDone = 0; m.kind = 'gust'; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 3.4, t: 0, life: .8, cone: [dx / d, dy / d] }); return; }
  if (d > m.r + .9) { move(m, dx / d * m.spd * dt, dy / d * m.spd * dt); m.an = 'move'; }
  else if (m.cd <= 0) { m.an = 'atk'; m.at = 0; m.hitDone = 0; m.cd = 2.6; m.kind = 'slam'; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 2.4, t: 0, life: .8 }); }
  else m.an = 'idle';
}
function bossHit(m) {
  const P = G.P, d = hyp(P.x - m.x, P.y - m.y);
  if (m.kind === 'stab') return heronStab(m);
  if (m.kind === 'sweep') return creakerSweep(m);
  if (m.kind === 'slam') { const R = m.D.mini ? 1.9 : 2.4; G.fx.push({ k: 'ring', x: m.x, y: m.y, r: R, t: 0, life: .4, c: m.D.mini ? '#d9a8ff' : '#fff' }); G.fx.push({ k: 'crack', x: m.x, y: m.y, t: 0, life: 1.2 }); G.shake = m.D.mini ? 6 : 8; sfx('slam'); if (d < R + P.r) hurtPlayer(rnd(m.dmg[0], m.dmg[1]), m); }
  else { G.fx.push({ k: 'gust', x: m.x, y: m.y, dx: (P.x - m.x) / d, dy: (P.y - m.y) / d, r: 3.4, arc: 1.2, t: 0, life: .4 }); sfx('gust'); if (d < 3.4) { hurtPlayer(rnd(m.dmg[0], m.dmg[1]) * .7, m); const kx = (P.x - m.x) / d * 3.2; const ky = (P.y - m.y) / d * 3.2; for (let i = 0; i < 10; i++) move(P, kx / 10, ky / 10); } }
}
function projUpdate(p, dt) {
  p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
  if (p.k !== 'twister' && !ground(G.Wd, p.x, p.y) && !G.Wd.inb(Math.floor(p.x), Math.floor(p.y))) p.life = 0;
  const P = G.P;
  if (p.k !== 'twister' && funObjHit(p.x, p.y, .3) && p.basic && !p.pierce) { p.life = 0; return; }
  if (p.k === 'twister') { p.tick -= dt; for (const m of mobsIn(m => hyp(m.x - p.x, m.y - p.y) < p.r + m.r)) { if (!m.D.big) move(m, (p.x - m.x) * dt * 2.5, (p.y - m.y) * dt * 2.5); } if (p.tick <= 0) { p.tick = .3; for (const m of mobsIn(m => hyp(m.x - p.x, m.y - p.y) < p.r * .8 + m.r)) { const [d, c] = pHit(p, m, rollDmg(P, m, p.mult)); hitMob(m, d, c); } } return; }
  for (const m of G.mobs) { if (m.dead || p.hit.has(m)) continue; if (hyp(m.x - p.x, m.y - p.y) < m.r + .25) { p.hit.add(m); const [d, c] = pHit(p, m, rollDmg(P, m, p.mult)); TOSS_FIN = p.fin ? 1 : 0; hitMob(m, d, c, { kb: p.kb || (p.k === 'wind' ? 1.5 : 0), fx: p.x - p.vx, fy: p.y - p.vy, col: p.k === 'arrow' ? '#f0e0b0' : undefined, bas: p.basic }); TOSS_FIN = 0; if (p.basic) funExec(m); G.fx.push({ k: 'pop', x: p.x, y: p.y, t: 0, life: .25, c: p.k === 'bolt' ? '#fff3a0' : p.k === 'arrow' ? '#f0e0b0' : '#dff4ff' }); if (!p.pierce) { p.life = 0; break; } } }
}
function areaUpdate(a, dt) {
  if (a.k === 'delay') { a.t += dt; if (a.t >= 0 && !a.done) { a.done = 1; const o = SKNOW; SKNOW = a.sk || null; try { a.fn(); } finally { SKNOW = o; } } return; }
  a.t += dt; const P = G.P;
  if (clsArea(a, dt)) return;
  if (a.k === 'flag') { a.tick -= dt; if (hyp(P.x - a.x, P.y - a.y) < a.r) { const k = a.fk === 1 ? 2 : 1; P.hp = Math.min(P.mhp, P.hp + P.mhp * .025 * k * dt); P.wind = Math.min(P.mwind, P.wind + 3 * k * dt); }
    if (a.fk === 0 && a.tick <= 0) { a.tick = 2; G.fx.push({ k: 'ring', x: a.x, y: a.y, r: a.r, t: 0, life: .4, c: '#bfe8ff' }); for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < a.r)) { const [d, c] = pHit(a, m, rollDmg(P, m, a.mult)); hitMob(m, d, c, { kb: 5, fx: a.x, fy: a.y }); } } }
  if (a.k === 'vortex') { a.tick -= dt; for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < a.r + 1)) { if (m.D.big) continue; const dx = a.x - m.x, dy = a.y - m.y, d = hyp(dx, dy) || 1; move(m, dx / d * Math.min(d, 3.2 * dt), dy / d * Math.min(d, 3.2 * dt)); }
    if (Math.random() < .7) { const an = Math.random() * TAU, rr2 = a.r * rnd(.4, 1); G.parts.push({ k: 'leaf', x: a.x + Math.cos(an) * rr2, y: a.y + Math.sin(an) * rr2, z: rnd(5, 50), vx: -Math.sin(an) * 5, vy: Math.cos(an) * 5, vz: 80, t: 0, life: .6, c: pick(['#9ad86a', '#dff4ff', '#ffffff']), s: 3, rot: an }); }
    if (a.tick <= 0) { a.tick = .3; for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < a.r)) { const [d, c] = pHit(a, m, rollDmg(P, m, a.mult * .14)); hitMob(m, d, c, { tick: 1 }); } }
    if (a.t + dt >= a.life && !a.boom) { a.boom = 1; G.shake = 12; G.hitstop = .1; G.flash = .25; sfx('twister'); G.fx.push({ k: 'ring', x: a.x, y: a.y, r: a.r + 1, t: 0, life: .5, c: '#e8f6ff' }, { k: 'ring', x: a.x, y: a.y, r: a.r * .6, t: 0, life: .35, c: '#9fe4ff' });
      for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < a.r + .6)) { const [d, c] = pHit(a, m, rollDmg(P, m, a.mult)); hitMob(m, d, c, { kb: 10, fx: a.x, fy: a.y, col: '#9fe4ff' }); } } }
  if (a.k === 'mist' && a.fk === 1) { a.tick -= dt; if (a.tick <= 0) { a.tick = 1; for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < a.r)) { const [d, c] = rollDmg(P, m, a.mult); hitMob(m, d, c); G.fx.push({ k: 'zap', x: a.x, y: a.y, x2: m.x, y2: m.y, t: 0, life: .2 }); } } }
}
// 땅에 떨어진 물건: 오래 두면 마을 창고의 「분실물」 칸으로 옮겨짐(가방이 차서 못 주운 게 땅에 쌓이면 화면이 느려짐 — 30레벨 이후 렉 원인, 11/16).
// 보통·손본·재료·금화 2분, 이름난 이상·직접 내려놓은 것 10분. 그래도 40개가 넘으면 등급 낮고 오래된 것부터 옮김. 금화는 바로 지갑으로.
// 분실물은 LOST_N 칸까지, 넘치면 가장 오래된 낮은 등급 장비를 재료로 바꿔 둔다(잃는 것 없음, BK 11/16).
const DROP_MAX = 40, TXT_MAX = 32, FX_MAX = 160, LOST_N = 40, LOST_STEP = 10, LOST_XMAX = 6; // 분실물 칸: 금화로 10칸씩 6번까지(최대 100칸, BK 11/16)
const lostCap = P => LOST_N + LOST_STEP * Math.min(LOST_XMAX, P.lostX || 0), lostXCost = P => 400 * ((P.lostX || 0) + 1);
function dropLife(d) { return d.gold ? 120 : d.mine || d.it && !d.it.g && d.it.r >= 2 ? 600 : 120; }
function dropRank(d) { return d.mine ? 9 : d.gold ? 1 : d.it.g ? 2 : 3 + (d.it.r || 0); }
function trimDrops() { const P = G.P, L = G.drops.slice().sort((a, b) => dropRank(a) - dropRank(b) || b.t - a.t);
  for (const d of L) { if (G.drops.length - L.filter(q => q.got).length <= DROP_MAX) break; if (hyp(d.x - P.x, d.y - P.y) >= 1.2) toLost(d); } G.drops = G.drops.filter(d => !d.got); }
function lostAdd(it) { const P = G.P, L = P.lost || (P.lost = []);
  if (it.g) { const h = L.find(q => q.g === it.g); if (h) { h.n = (h.n || 1) + (it.n || 1); return; } }
  L.push(it);
  while (L.length > lostCap(P)) { let k = -1; for (let i = 0; i < L.length; i++) if (!L[i].g && !L[i].lk && (k < 0 || L[i].r < L[k].r)) k = i; if (k < 0) { L.shift(); continue; }
    const s = salvageOf(L[k]); L.splice(k, 1); if (s) { const h = L.find(q => q.g === s[0]); if (h) h.n = (h.n || 1) + s[1]; else L.push(goods(s[0], s[1])); } } }
function toLost(d) { const P = G.P; d.got = 1; if (d.gold) { P.gold += d.gold; return; } lostAdd(d.it);
  if (!G.lostTold) { G.lostTold = 1; say('못 주운 물건은 마을 「내 집 창고」의 분실물 칸에 모아 둘게요', '#9fe4ff'); } }
function pickUp(d) {
  const P = G.P;
  if (d.gold) { P.gold += d.gold; d.got = 1; { const o = G.txt.find(q => q.gn && q.t < .45); if (o) { o.gn += d.gold; o.s = '+' + o.gn + 'G'; } else G.txt.push({ x: d.x, y: d.y, z: 1, t: 0, s: '+' + d.gold + 'G', c: '#ffd166', small: 1, gn: d.gold }); } sfx('coin'); return; }
  if (asellOk(P, d.it)) { const g = priceOf(d.it); P.gold += g; d.got = 1; sfx('coin'); G.txt.push({ x: d.x, y: d.y, z: 1, t: 0, s: '+' + g + 'G', c: '#ffd166', small: 1 }); return; }
  if (!addInv(d.it)) { d.nomag = 1; if (!d.warn) { d.warn = 1; say(P.inv.length >= INV_MAX ? '가방 칸이 다 찼어요(60칸). 팔거나 분해하거나 창고에 넣어 주세요' : '너무 무거워서 더 못 들어요. 팔거나 분해하거나 창고에 넣어 주세요', '#ff9a8a', 1); } return; }
  d.got = 1; sfx('pick'); ribbonAdd(d.it); if (!d.it.g) { d.it.nw = 1; upNote(d.it); if (cxSeeUniq(P, d.it)) { G.txt.push({ x: P.x, y: P.y, z: 2.2, t: 0, s: '📖 이름난 장비 +1', c: '#ffe08a', small: 1 }); calc(P); } } if (d.it.g === 'plank') say('다리 널빤지 ' + count('plank') + '/6', '#ffe08a', 1);
  else if (!d.it.g && d.it.r >= 2) lootAnn(d.it); /* r17: 큰 띠 줄에 세워 하나씩(4zq-loot2.js) */
}
// 가방: 같은 물건은 한 칸에 묶고(개수 표시), 무게는 개수만큼 더해짐. 무게가 들 수 있는 양을 넘으면 걸음이 느려지고, 1.5배를 넘으면 더 못 주움.
const INV_N = 40, INV_MAX = 60;
const WT_SLOT = { weapon: 4, off: 3, armor: 6, helm: 2, legs: 3, inner: 1, cloak: 1.5, gloves: 1, belt: 1, boots: 2, amulet: .3, ear: .2, ring: .2, sail: 2 };
function weightOf(it) { if (it.g) return (it.g === 'pot' || it.g === 'wpot' ? .2 : GOODS[it.g].quest ? .3 : .1) * it.n; const b = BASE[it.b]; return (b && WT_SLOT[b.s] || 1) * (it.n || 1); }
function bagWeight(P) { let w = 0; for (const it of P.inv) w += weightOf(it); return Math.round(w * 10) / 10; }
function bagCap(P) { return 60 + Math.floor(P.st && P.st.str || 10); }
const heavyMul = P => bagWeight(P) > bagCap(P) ? .55 : 1;
// 묶을 수 있는 장비: 보통 등급, 강화·옵션·이름 없는 같은 물건
function stackKey(it) { if (it.g || it.r !== 0 || it.en || it.u || it.set || it.hid || it.af && it.af.length) return null; return it.b + '|' + (it.id ? 1 : 0) + '|' + (it.st || 0); }
function addInv(it) { const P = G.P;
  if (it.g) { const h = P.inv.find(x => x.g === it.g); if (h) { h.n += it.n; return true; } }
  const k = stackKey(it), w0 = bagWeight(P), cap = bagCap(P);
  if (w0 + weightOf(it) > cap * 1.5) return false;
  const h = k && P.inv.find(x => !x.g && !x.lk && stackKey(x) === k);
  if (h) h.n = (h.n || 1) + (it.n || 1); else { if (P.inv.length >= INV_MAX) return false; P.inv.push(it); }
  if (w0 <= cap && bagWeight(P) > cap) say('가방이 무거워졌어요! 걸음이 느려져요 (무게 ' + bagWeight(P) + '/' + cap + ')', '#ff9a8a');
  return true; }
// 묶음에서 하나 떼어 내기: 떼어 낸 물건의 칸 번호를 돌려줌
function single(i) { const P = G.P, it = P.inv[i]; if (!it || it.g || !(it.n > 1)) return i; it.n--; const c = { ...it, uid: UID++ }; delete c.n; P.inv.splice(i + 1, 0, c); return i + 1; }
function count(g) { const h = G.P.inv.find(x => x.g === g); return h ? h.n : 0; }
function useGood(g, n) { const P = G.P, h = P.inv.find(x => x.g === g); if (!h || h.n < (n || 1)) return false; h.n -= n || 1; if (h.n <= 0) P.inv.splice(P.inv.indexOf(h), 1); return true; }
function drink(g) { const P = G.P; if (P.dead) return; if (wkNoPot(g)) { say('이번 주 굴 규칙 「마른 굴」: 민들레 차를 마실 수 없어요', '#e0a860', 1); sfx('no'); return; } if (!useGood(g)) { say(g === 'pot' ? '민들레 차가 없어요' : '바람 사탕이 없어요', '#ccc', 1); return; } if (g === 'pot') P.hp = Math.min(P.mhp, P.hp + P.mhp * .4); else P.wind = Math.min(P.mwind, P.wind + P.mwind * .5); G.fx.push({ k: 'aura', x: P.x, y: P.y, t: 0, life: .5, c: g === 'pot' ? '#b6f0a0' : '#9fe4ff' }); sfx('drink'); }
function say(s, c, quick) { if (G.msg.length && G.msg[G.msg.length - 1].s === s) { G.msg[G.msg.length - 1].t = 0; return; } G.msg = [{ s, c: c || '#fff', t: quick ? 2 : 0 }]; } // 알림은 한 번에 한 줄(12/7 평가 '알림 글 겹침')
function autoSlots(P) { if (P.lv >= ULT[P.cls].req && !P.slots.includes('ult')) { const old = P.slots[3]; P.slots[3] = 'ult'; if (old) { const i = P.slots.indexOf(null); if (i >= 0) P.slots[i] = old; } } for (const s of skList(P)) if (P.sk[s.id] && !P.slots.includes(s.id) && s.t !== 'passive') { const i = P.slots.indexOf(null); if (i >= 0) P.slots[i] = s.id; } }

/* ---------- 퀘스트 ---------- */
function qSet(id, s) { const q = G.P.q[id] || (G.P.q[id] = { s: 0, n: 0 }); if (q.s < s) q.s = s; }
function qAdd(id, n) { const q = G.P.q[id]; if (!q || q.s !== 1) return; q.n += n; const Q = QUESTS[id]; if (q.n >= Q.need) { q.n = Q.need; q.s = 2; say('「' + Q.n + '」 완료! ' + NPCDEF[Q.from].n + '에게 돌아가요.', '#ffd166'); } }
// 근처에 무엇이 있는지 (상호작용 버튼)
function near() {
  const P = G.P, Wd = G.Wd; G.near = null; if (P.dead) return;
  for (const k in Wd.npcAt) { const [x, y] = Wd.npcAt[k]; if (hyp(P.x - x, P.y - y) < 1.5) { G.near = { k: 'npc', id: k, label: NPCDEF[k].n + ' 말 걸기' }; return; } }
  for (const w of Wd.wps) if (hyp(P.x - w.x, P.y - w.y) < 1.4) { if (!w.on && (w.n !== '바람개비 언덕' || P.flags.boss) && (w.n !== '둥지섬' || P.flags.heron) && (w.n !== '큰 풍차섬' || P.flags.creaker) && (w.n !== '녹슨 정박장' || P.flags.rustship) && !(CHX[Wd.ch] && w.n === CHX[Wd.ch].hill && !(Wd.ch === 8 ? P.roam.boss : P.flags[CHX[Wd.ch].m.boss]))) { w.on = 1; P.flags[wpk(w.n)] = 1; say('바람개비 표지 「' + w.n + '」에 바람이 깃들었어요', '#9fe4ff'); sfx('lvl'); if (w.n === '바람개비 언덕' && P.q.q3 && P.q.q3.s === 2 || w.n === '둥지섬' && P.q.q7 && P.q.q7.s === 2 || w.n === '큰 풍차섬' && P.q.q12 && P.q.q12.s === 2 || w.n === '녹슨 정박장' && P.q.q17 && P.q.q17.s === 2 || CHX[Wd.ch] && w.n === CHX[Wd.ch].hill) say(NPCDEF.chief.n + '에게 돌아가 소식을 전해요.', '#ffd166'); save(); }
    G.near = w.on ? { k: 'wp', label: '바람개비 표지(이동)' } : { k: 'wpx', label: CHX[Wd.ch] && w.n === CHX[Wd.ch].hill ? '아직 바람이 없어요(' + CHX[Wd.ch].mn.boss + '을(를) 먼저)' : w.n === '녹슨 정박장' ? '아직 바람이 없어요(녹슨 비행선을 먼저)' : w.n === '큰 풍차섬' ? '아직 바람이 없어요(삐걱 파수꾼을 먼저)' : w.n === '둥지섬' ? '아직 바람이 없어요(큰 왜가리를 먼저)' : '아직 바람이 없어요(우두머리를 먼저)' }; return; }
  if (G.chest && hyp(P.x - G.chest.x, P.y - G.chest.y) < 1.5) { G.near = { k: 'chest', label: '오늘의 섬 상자 열기' }; return; }
  { const tn = townNear(P, Wd); if (tn) { G.near = tn; return; } }
  if (Wd.signAt && hyp(P.x - Wd.signAt[0], P.y - Wd.signAt[1]) < 1.6) { G.near = { k: 'notice', label: '마을 게시판 보기' }; return; }
  if (Wd.ch >= 4) { const C = CHX[Wd.ch], b = Wd.bridges[Wd.bq], n = count(C.bg[0]); if (b.broken) for (const c of b.cells) { const x = c % Wd.W + .5, y = ((c / Wd.W) | 0) + .5; if (hyp(P.x - x, P.y - y) < 2.2) { G.near = { k: 'xb', label: n >= 4 ? C.bg[2] + ' 잇기 (' + C.bg[1] + ' 4)' : '끊어진 ' + C.bg[2] + ' (' + C.bg[1] + ' ' + n + '/4)' }; return; } } return; }
  if (Wd.ch === 3) { const b = Wd.bridges[Wd.bq]; if (b.broken) for (const c of b.cells) { const x = c % Wd.W + .5, y = ((c / Wd.W) | 0) + .5; if (hyp(P.x - x, P.y - y) < 2.2) { G.near = { k: 'ropeb', label: count('rope') >= 4 ? '줄다리 다시 매기 (밧줄 타래 4)' : '끊어진 줄다리 (밧줄 타래 ' + count('rope') + '/4)' }; return; } } return; }
  if (Wd.ch === 2) { const b = Wd.bridges[Wd.bq]; if (b.broken) for (const c of b.cells) { const x = c % Wd.W + .5, y = ((c / Wd.W) | 0) + .5; if (hyp(P.x - x, P.y - y) < 2.2) { G.near = { k: 'chainb', label: count('chain') >= 4 ? '쇠사슬 다리 잇기 (사슬 고리 4)' : '끊어진 쇠사슬 다리 (사슬 고리 ' + count('chain') + '/4)' }; return; } } return; }
  const b = Wd.bridges[Wd.bq]; if (b.broken) for (const c of b.cells) { const x = c % Wd.W + .5, y = ((c / Wd.W) | 0) + .5; if (hyp(P.x - x, P.y - y) < 2.2) { G.near = { k: 'bridge', label: count('plank') >= 6 ? '다리 고치기 (널빤지 6)' : '끊어진 다리 (널빤지 ' + count('plank') + '/6)' }; return; } }
  const b2 = Wd.bridges[Wd.bq2]; if (b2.broken) for (const c of b2.cells) { const x = c % Wd.W + .5, y = ((c / Wd.W) | 0) + .5; if (hyp(P.x - x, P.y - y) < 2.2) { G.near = { k: 'bridge2', label: count('shell') >= 3 ? '다리 고치기 (둥지 껍질 3)' : '끊어진 다리 (둥지 껍질 ' + count('shell') + '/3)' }; return; } }
}
function interact() {
  const n = G.near; if (!n) return; const P = G.P;
  if (n.k === 'npc') talk(n.id);
  else if (n.k === 'chest') openChest();
  else if (n.k === 'chainb') { if (count('chain') >= 4) { useGood('chain', 4); repairBridge(G.Wd, G.Wd.bq); P.flags.c2bridge = 1; MINI = null; if (P.q.q9) qSet('q9', 2); G.shake = 5; sfx('lvl'); say('쇠사슬 다리를 다시 이었어요! 사슬 나루로 건너갈 수 있어요.', '#ffd166'); for (const c of G.Wd.bridges[G.Wd.bq].cells) G.fx.push({ k: 'pop', x: c % G.Wd.W + .5, y: ((c / G.Wd.W) | 0) + .5, t: -Math.random() * .6, life: .5, c: '#ffe08a' }); save(); } else say('사슬 고리가 ' + (4 - count('chain')) + '개 더 필요해요(톱니 둥지지기가 떨궈요)', '#ffe08a', 1); }
  else if (n.k === 'ropeb') { if (count('rope') >= 4) { useGood('rope', 4); repairBridge(G.Wd, G.Wd.bq); P.flags.c3bridge = 1; MINI = null; if (P.q.q14) qSet('q14', 2); G.shake = 5; sfx('lvl'); say('줄다리를 다시 맸어요! 밧줄 나루로 건너갈 수 있어요.', '#ffd166'); for (const c of G.Wd.bridges[G.Wd.bq].cells) G.fx.push({ k: 'pop', x: c % G.Wd.W + .5, y: ((c / G.Wd.W) | 0) + .5, t: -Math.random() * .6, life: .5, c: '#ffe08a' }); save(); } else say('밧줄 타래가 ' + (4 - count('rope')) + '개 더 필요해요(따개비 둥지지기가 떨궈요)', '#ffe08a', 1); }
  else if (n.k === 'xb') { const ch = G.Wd.ch, C = CHX[ch]; if (count(C.bg[0]) >= 4) { useGood(C.bg[0], 4); repairBridge(G.Wd, G.Wd.bq); P.flags['c' + ch + 'bridge'] = 1; MINI = null; if (P.q[C.qid[1]]) qSet(C.qid[1], 2); G.shake = 5; sfx('lvl'); say(C.bg[2] + '를 다시 이었어요! ' + C.ci[0] + '(으)로 건너갈 수 있어요.', '#ffd166'); for (const c of G.Wd.bridges[G.Wd.bq].cells) G.fx.push({ k: 'pop', x: c % G.Wd.W + .5, y: ((c / G.Wd.W) | 0) + .5, t: -Math.random() * .6, life: .5, c: '#ffe08a' }); save(); } else say(C.bg[1] + '이(가) ' + (4 - count(C.bg[0])) + '개 더 필요해요(' + C.mn.k + '가 떨궈요)', '#ffe08a', 1); }
  else if (n.k === 'notice') openPanel('daily');
  else if (n.k === 'stash') openPanel('stash');
  else if (n.k === 'well') drinkWell();
  else if (n.k === 'wp') openPanel('travel');
  else if (n.k === 'bridge2') { if (count('shell') >= 3) { useGood('shell', 3); repairBridge(G.Wd, G.Wd.bq2); P.flags.bridge2 = 1; MINI = null; if (P.q.q5) qSet('q5', 2); G.shake = 5; sfx('lvl'); say('다리를 다시 놓았어요! 갈대 늪으로 건너갈 수 있어요.', '#ffd166'); for (const c of G.Wd.bridges[G.Wd.bq2].cells) G.fx.push({ k: 'pop', x: c % G.Wd.W + .5, y: ((c / G.Wd.W) | 0) + .5, t: -Math.random() * .6, life: .5, c: '#ffe08a' }); save(); } else say('둥지 껍질이 ' + (3 - count('shell')) + '개 더 필요해요(둥지지기가 떨궈요)', '#ffe08a', 1); }
  else if (n.k === 'bridge') { if (count('plank') >= 6) { useGood('plank', 6); repairBridge(G.Wd, G.Wd.bq); P.flags.bridge = 1; qSet('q1', 2); G.shake = 5; sfx('lvl'); say('다리를 다시 놓았어요! 바람개비 언덕으로 건너갈 수 있어요.', '#ffd166'); for (const c of G.Wd.bridges[G.Wd.bq].cells) G.fx.push({ k: 'pop', x: c % G.Wd.W + .5, y: ((c / G.Wd.W) | 0) + .5, t: -Math.random() * .6, life: .5, c: '#ffe08a' }); save(); } else say('다리 널빤지가 ' + (6 - count('plank')) + '개 더 필요해요', '#ffe08a', 1); }
}

/* ---------- 3단계 직업: 떠돌이 검객 · 덫사냥꾼 · 종지기 (스킬·궁극기·지속 효과) ---------- */
// 공통 도움
function coneMobs(P, fx, fy, r, arc) { return mobsIn(m => { const rx = m.x - P.x, ry = m.y - P.y, d = hyp(rx, ry); if (d > r + m.r) return false; const a = Math.acos(clamp((rx * fx + ry * fy) / (d || 1), -1, 1)); return a < arc / 2 || d < .6; }); }
function later(t, fn) { G.areas.push({ k: 'delay', t: -t, fn }); }
function ghost(P) { G.fx.push({ k: 'ghost', x: P.x, y: P.y, dir: P.dir, fr: heroFrame(P), t: 0, life: .35 }); }
// 종소리 파동: 둘레를 한 번 때림
function ringWave(x2, y2, r, mult, o) {
  o = o || {}; const P = G.P; G.fx.push({ k: 'bellw', x: x2, y: y2, r, t: 0, life: .45, c: o.col || '#e8d0ff' });
  for (const m of mobsIn(m => hyp(m.x - x2, m.y - y2) < r + m.r)) { const [d, c] = rollDmg(P, m, mult); hitMob(m, d, c, { kb: o.kb || 0, stun: o.stun ? (m.D.big ? o.stun * .4 : o.stun) : 0, fx: x2, fy: y2, col: '#e8d0ff', tick: o.tick }); if (o.mark && !m.dead) { m.mark = Math.max(m.mark || 0, o.mark); m.markP = Math.max(m.markP || 0, o.markP || .2); } }
}
function slashAround(P, r, mult, o) { o = o || {}; G.fx.push({ k: 'ring', x: P.x, y: P.y, r, t: 0, life: .3, c: '#ffd8c8' }, { k: 'slash', x: P.x, y: P.y, dx: 1, dy: 0, len: r, t: 0, life: .22, s: 0 }, { k: 'slash', x: P.x, y: P.y, dx: -1, dy: 0, len: r, t: 0, life: .22, s: 1 });
  for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < r + m.r)) { const [d, c] = rollDmg(P, m, mult); hitMob(m, d, c, { kb: o.kb || 1.5, col: '#ffb8a0' }); } }
function markMob(m, t, p) { m.mark = Math.max(m.mark || 0, t); m.markP = Math.max(m.markP || 0, p); }
// 표식 옮기기(검객 약점 찌르기 갈래 B)
function markMove(m) { const n = nearestMob(m.x, m.y, 5); if (!n) return; markMob(n, 6, .3); n.markT = 1; G.fx.push({ k: 'zap', x: m.x, y: m.y, x2: n.x, y2: n.y, t: 0, life: .3, c: '#ff8a7a' }); }
function placeTrap(x2, y2, mult, fk, arm) {
  const tr = G.areas.filter(a => a.k === 'trap'); if (tr.length >= 3 + (arm === 0 ? 6 : 0)) tr[0].t = tr[0].life;
  G.areas.push({ k: 'trap', x: x2, y: y2, t: 0, life: 20, mult, fk, arm: arm ?? .4 }); G.fx.push({ k: 'ring', x: x2, y: y2, r: .7, t: 0, life: .3, c: '#e8d8a0' });
}
function shootArrow(P, m, mult, o) { o = o || {}; let ax, ay; if (m) { const dx = m.x - P.x, dy = m.y - P.y, l = hyp(dx, dy) || 1; ax = dx / l; ay = dy / l; } else [ax, ay] = facingW(P);
  if (o.rot) { const c = Math.cos(o.rot), s = Math.sin(o.rot); [ax, ay] = [ax * c - ay * s, ax * s + ay * c]; }
  G.proj.push({ k: 'arrow', x: P.x + ax * .4, y: P.y + ay * .4, vx: ax * 16, vy: ay * 16, life: .6, mult, pierce: o.pierce, kb: o.kb || 0, hit: new Set() }); sfx('shoot'); }

// 스킬 종류별 동작 (castSkill 이 부름)
const CSKS = { combo: 'line', whirl: 'nova', dashcut: 'dodge', parry: 'buff', mark: 'line', shadow: 'dodge', pshot: 'shoot', rain: 'shoot', trap: 'block', net: 'cone', roll: 'dodge', hawk: 'flag', toll: 'slam', wave: 'bell', echo: 'bell', resound: 'bell', clang: 'block', dome: 'buff' };
const CSK = {
  combo({ P, s, fk, D }) { const n = fk === 0 ? 4 : 3, r = s.r * (fk === 1 ? 1.3 : 1), arc = s.arc * (fk === 1 ? 1.25 : 1); P.atkDur = .12 * n + .1;
    for (let h = 0; h < n; h++) later(h * .12, () => { const [ax, ay] = facingW(P), big = fk === 0 && h === 3; P.an = 'atk'; P.at = 0;
      G.fx.push({ k: 'slash', x: P.x, y: P.y, dx: ax, dy: ay, len: r * (big ? 1.25 : 1), t: 0, life: .2, s: h % 2 }); if (big) G.shake = Math.max(G.shake, 5);
      for (const m of coneMobs(P, ax, ay, r, arc)) { const [d, c] = D(m, big ? 2.5 : 1); hitMob(m, d, c, { kb: big ? 4 : .8, bleed: fk === 1 ? d * .12 : 0, col: '#ffb8a0' }); } sfx('line'); }); },
  whirl({ P, s, fk, mult }) { P.buf.whirl = fk === 0 ? 2 : s.dur; P.whirl = { t: 0, mult, r: s.r, pull: fk === 1 }; },
  dashcut({ P, s, fk, fx, fy, mult }) { const sp = 15, T = s.len / sp, x0 = P.x, y0 = P.y; ghost(P); P.dash = { vx: fx * sp, vy: fy * sp, t: T, hit: new Set(), mult }; P.inv0 = Math.max(P.inv0, T + .1); P.an = 'atk'; P.at = 0;
    G.fx.push({ k: 'thrust', x: x0, y: y0, dx: fx, dy: fy, len: s.len, t: 0, life: .3 });
    if (fk === 1) later(T, () => G.areas.push({ k: 'trail', x: x0, y: y0, x1: P.x, y1: P.y, t: 0, life: 2, tick: 0, mult: mult * .3 }));
    if (fk === 0) later(T + .35, () => { ghost(P); P.dash = { vx: -fx * sp, vy: -fy * sp, t: T, hit: new Set(), mult: mult * .8 }; P.inv0 = Math.max(P.inv0, T + .1); P.an = 'atk'; P.at = 0; G.fx.push({ k: 'thrust', x: P.x, y: P.y, dx: -fx, dy: -fy, len: s.len, t: 0, life: .3 }); }); },
  parry({ P, s, fk, mult }) { P.buf.parry = s.dur; P.parry = { mult, fk }; P.an = 'cast'; P.atkDur = .5; G.fx.push({ k: 'aura', x: P.x, y: P.y, t: 0, life: .5, c: '#ffd8c8' }); },
  mark({ P, s, fk, t, fx, fy, D }) { const m = t && hyp(t.x - P.x, t.y - P.y) < 3 ? t : nearestMob(P.x, P.y, 3);
    G.fx.push({ k: 'thrust', x: P.x, y: P.y, dx: fx, dy: fy, len: 2, t: 0, life: .22 }); if (!m) return;
    const [d, c] = D(m); hitMob(m, d, c, { kb: 1, bleed: fk === 0 ? d * .2 : 0, col: '#ff8a7a' }); if (!m.dead) { markMob(m, s.dur, .3); m.markT = fk === 1 ? 1 : 0; if (fk === 0) m.bleed = { t: s.dur, d: d * .2 }; } },
  shadow({ P, s, fk, mult }) { const n = fk === 0 ? 7 : s.jumps, hit = new Set(); P.inv0 = Math.max(P.inv0, n * .14 + .4);
    for (let j = 0; j < n; j++) later(j * .14, () => { const m = nearestMob(P.x, P.y, 6, hit); if (!m) return; hit.add(m); ghost(P);
      const dx = m.x - P.x, dy = m.y - P.y, l = hyp(dx, dy) || 1, nx = m.x + dx / l * .5, ny = m.y + dy / l * .5; if (canAt(P, nx, ny)) { P.x = nx; P.y = ny; } aimAt(P, m); P.an = 'atk'; P.at = 0;
      G.fx.push({ k: 'slash', x: P.x, y: P.y, dx: -dx / l, dy: -dy / l, len: 1.4, t: 0, life: .2, s: j % 2 }); const [d, c] = rollDmg(P, m, mult); hitMob(m, d, c, { kb: 1, col: '#c8a0ff' }); sfx('line'); });
    if (fk === 1) later(n * .14 + .1, () => { G.shake = 8; slashAround(P, 2.4, mult * 2.5, { kb: 4 }); }); },
  pshot({ P, fk, t, mult }) { const n = fk === 0 ? 3 : 1; for (let j = 0; j < n; j++) shootArrow(P, t, mult * (n > 1 ? .7 : fk === 1 ? 1.3 : 1), { pierce: 1, kb: fk === 1 ? 5 : 0, rot: (j - (n - 1) / 2) * .22 }); },
  rain({ P, s, fk, t, fx, fy, mult }) { const tx = t ? t.x : P.x + fx * 4, ty = t ? t.y : P.y + fy * 4; P.an = 'cast'; G.areas.push({ k: 'rain', x: tx, y: ty, r: s.r * (fk === 0 ? 1.4 : 1), t: 0, life: fk === 1 ? 3 : s.dur, tick: .15, mult }); },
  trap({ P, fk, mult }) { P.an = 'cast'; placeTrap(P.x, P.y, mult, fk); },
  net({ P, s, fk, t, fx, fy, mult }) { const tx = t ? t.x : P.x + fx * 3.5, ty = t ? t.y : P.y + fy * 3.5; P.an = 'cast'; G.fx.push({ k: 'zap', x: P.x, y: P.y, x2: tx, y2: ty, t: 0, life: .2, c: '#e8dcb0' });
    later(.15, () => { G.areas.push({ k: 'net', x: tx, y: ty, r: s.r, t: 0, life: 4, tick: .5, fk, mult }); for (const m of mobsIn(m => hyp(m.x - tx, m.y - ty) < s.r + m.r)) { const st = fk === 0 ? 2.5 : 1; hitMob(m, Math.max(1, Math.round(rollDmg(P, m, mult)[0])), false, { stun: m.D.big ? st * .4 : st, slow: 4, tick: 1 }); } }); },
  roll({ P, fk, t, fx, fy, mult }) { const x0 = P.x, y0 = P.y; ghost(P); P.dodge = .28; P.dvx = -fx * 11; P.dvy = -fy * 11; P.an = 'dodge'; P.at = 0;
    if (fk === 0) placeTrap(x0, y0, mult * 1.3, null);
    const n = fk === 1 ? 3 : 1; for (let j = 0; j < n; j++) later(.12 + j * .1, () => { const m = t && !t.dead ? t : nearestMob(P.x, P.y, 8); shootArrow(P, m, mult * (n > 1 ? .8 : 1)); }); },
  hawk({ P, s, fk, mult }) { const n = fk === 0 ? 2 : 1; P.an = 'cast'; for (let j = 0; j < n; j++) G.areas.push({ k: 'hawk', x: P.x, y: P.y, z: 60, ang: j * Math.PI, t: 0, life: s.dur, tick: .6 + j * .5, mult, fk }); },
  toll({ P, s, fk, fx, fy, mult }) { const cx = P.x + fx * 1.1, cy = P.y + fy * 1.1; P.atkDur = .4;
    later(.14, () => { G.shake = Math.max(G.shake, 4); ringWave(cx, cy, s.r, mult, { kb: 1.5 }); G.fx.push({ k: 'crack', x: cx, y: cy, t: 0, life: .9 }); if (fk === 0) G.areas.push({ k: 'tremor', x: cx, y: cy, r: s.r, t: 0, life: 3, tick: .5, mult: mult * .25 }); });
    if (fk === 1) later(.45, () => { P.an = 'atk'; P.at = 0; G.shake = Math.max(G.shake, 4); ringWave(cx, cy, s.r * .7, mult * .8, { kb: 2 }); sfx('slam'); }); },
  wave({ P, s, fk, mult }) { const n = fk === 0 ? 3 : 1, r = s.r * (fk === 1 ? 1.5 : 1); for (let h = 0; h < n; h++) later(h * .28, () => { ringWave(P.x, P.y, r, mult * (n > 1 ? .6 : 1), { kb: 3 }); G.fx.push({ k: 'wave', x: P.x, y: P.y, r, t: 0, life: .5 }); if (h) sfx('bell'); }); },
  echo({ P, s, fk, fx, fy, mult }) { const n = fk === 0 ? 2 : 1; for (let j = 0; j < n; j++) { const side = n > 1 ? (j ? 1 : -1) : 0, ex = P.x - fy * side * 1.2 + fx * (n > 1 ? .3 : 1), ey = P.y + fx * side * 1.2 + fy * (n > 1 ? .3 : 1), ok = canAt(P, ex, ey);
    G.areas.push({ k: 'echo', x: ok ? ex : P.x, y: ok ? ey : P.y, dir: P.dir, t: 0, life: s.dur, tick: .5, mult, fk }); G.fx.push({ k: 'bellw', x: ok ? ex : P.x, y: ok ? ey : P.y, r: 1.2, t: 0, life: .5, c: '#c9a8ff' }); } },
  resound({ P, s, fk, mult }) { const o = { stun: fk === 0 ? 1 : 0, kb: 2 }; ringWave(P.x, P.y, s.r, mult, o); for (const a of G.areas) if (a.k === 'echo' && a.t < a.life) { ringWave(a.x, a.y, s.r, mult, o); if (fk === 1) a.life += 3; a.flash = .3; } },
  clang({ P, s, fk, mult }) { G.fx.push({ k: 'clang', x: P.x, y: P.y, r: s.r, t: 0, life: .4 }); ringWave(P.x, P.y, s.r, mult, { stun: fk === 0 ? 2.5 : 1.5, mark: fk === 1 ? 6 : 0, markP: .2, col: '#ffffff' }); },
  dome({ P, s }) { P.buf.dome = s.dur; G.fx.push({ k: 'aura', x: P.x, y: P.y, t: 0, life: .6, c: '#ffd27a' }); },
};

// 궁극 기술
const ULTF = {
  drifter(P, t, fx, fy, mult) { const x0 = P.x, y0 = P.y; P.inv0 = 2.8; G.flash = .25;
    for (let j = 0; j < 12; j++) later(j * .2, () => { const cands = mobsIn(m => hyp(m.x - x0, m.y - y0) < 5); const m = cands.length ? pick(cands) : null; ghost(P);
      if (m) { const a = Math.random() * TAU, nx = m.x + Math.cos(a) * .7, ny = m.y + Math.sin(a) * .7; if (canAt(P, nx, ny)) { P.x = nx; P.y = ny; } aimAt(P, m); }
      P.an = 'atk'; P.at = 0; const [ax, ay] = facingW(P); G.fx.push({ k: 'slash', x: P.x, y: P.y, dx: ax, dy: ay, len: 1.6, t: 0, life: .22, s: j % 2 }); sfx('line');
      for (const o of mobsIn(o => hyp(o.x - P.x, o.y - P.y) < 1.6 + o.r)) { const [d, c] = rollDmg(P, o, mult * .35); hitMob(o, d, c, { kb: 1.2, col: '#ffb8a0' }); } });
    later(2.5, () => { G.shake = 10; G.flash = .2; slashAround(P, 2.6, mult * .8, { kb: 6 }); }); },
  trapper(P, t, fx, fy, mult) { P.an = 'cast'; P.at = 0; P.atkDur = .5; for (let j = 0; j < 6; j++) { const a = j / 6 * TAU, tx = P.x + Math.cos(a) * 2.6, ty = P.y + Math.sin(a) * 2.6; if (canAt(P, tx, ty)) placeTrap(tx, ty, mult * .5, 0, 0); }
    G.areas.push({ k: 'rain', x: P.x, y: P.y, r: 4.2, t: 0, life: 3, tick: .2, mult: mult * .12, big: 1 }); },
  ringer(P, t, fx, fy, mult) { const tx = t ? t.x : P.x + fx * 3, ty = t ? t.y : P.y + fy * 3; P.an = 'cast'; P.at = 0; P.atkDur = .6;
    G.areas.push({ k: 'bigbell', x: tx, y: ty, t: 0, life: 2.4 });
    later(.5, () => { G.shake = 16; G.hitstop = .12; G.flash = .3; sfx('slam'); sfx('bell'); G.fx.push({ k: 'crack', x: tx, y: ty, t: 0, life: 2.4 }, { k: 'wave', x: tx, y: ty, r: 4.2, t: 0, life: .6 }); ringWave(tx, ty, 4.2, mult, { kb: 6, stun: 2 }); });
    for (let h = 1; h <= 3; h++) later(.5 + h * .5, () => { sfx('bell'); G.fx.push({ k: 'wave', x: tx, y: ty, r: 3.5, t: 0, life: .5 }); ringWave(tx, ty, 3.5, mult * .35, { kb: 2 }); }); },
};

// 맞을 때: 흘려 받기
function parryHit(P, src) { const o = P.parry || { mult: 2.5 }; P.buf.parry = 0; P.inv0 = Math.max(P.inv0, .5); G.hitstop = .09; G.flash = .12; sfx('block');
  G.txt.push({ x: P.x, y: P.y, z: 1.6, t: 0, s: '흘림!', c: '#ffd8c8', pop: 1 }); P.an = 'atk'; P.at = 0;
  const n = o.fk === 0 ? 3 : 1; for (let h = 0; h < n; h++) later(h * .13, () => slashAround(P, 2.2, o.mult, { kb: 3 }));
  if (o.fk === 1) { P.buf.haste = 5; calc(P); } }

// 매 프레임: 지속 스킬
function clsUpdate(P, dt) {
  if (P.buf.whirl > 0 && P.whirl) { const W = P.whirl; W.t -= dt; if (W.t <= 0) { W.t = .2; G.fx.push({ k: 'slash', x: P.x, y: P.y, dx: Math.cos(G.t * 9), dy: Math.sin(G.t * 9), len: W.r, t: 0, life: .2, s: 0 });
    for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < W.r + m.r)) { const [d, c] = rollDmg(P, m, W.mult); hitMob(m, d, c, { kb: W.pull ? 0 : .6, tick: 1 }); } sfx('line'); }
    if (W.pull) for (const m of mobsIn(m => !m.D.big && hyp(m.x - P.x, m.y - P.y) < W.r + 1.5)) move(m, (P.x - m.x) * dt * 2.2, (P.y - m.y) * dt * 2.2); }
}
// 지역 효과(areaUpdate 가 부름). true 면 처리 끝
function clsArea(a, dt) {
  const P = G.P; if (sk3Area(a, dt)) return 1;
  if (a.k === 'trail') { a.tick -= dt; if (a.tick <= 0) { a.tick = .3; for (const m of mobsIn(m => segD(m.x, m.y, a.x, a.y, a.x1, a.y1) < .7 + m.r)) { const [d, c] = rollDmg(P, m, a.mult); hitMob(m, d, c, { tick: 1 }); } } return 1; }
  if (a.k === 'rain') { a.tick -= dt; if (a.tick <= 0) { a.tick = .2; for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < a.r + m.r)) { const [d, c] = rollDmg(P, m, a.mult); hitMob(m, d, c, { tick: 1 }); } } return 1; }
  if (a.k === 'trap') { a.arm -= dt; if (a.arm > 0) return 1; const m = G.mobs.find(m => !m.dead && !m.fl && hyp(m.x - a.x, m.y - a.y) < .7 + m.r); if (!m) return 1;
    a.t = a.life; const st = a.fk === 1 ? 3.5 : 2; const [d, c] = rollDmg(P, m, a.mult); hitMob(m, d, c, { stun: m.D.big ? .8 : st, col: '#e8d8a0' }); if (a.fk === 1) m.slow = Math.max(m.slow, st + 3);
    G.fx.push({ k: 'snap', x: a.x, y: a.y, t: 0, life: .4 }); sfx('block'); if (a.fk === 0) ringWave(a.x, a.y, 1.8, a.mult * .6, { kb: 2, col: '#ffd27a' }); return 1; }
  if (a.k === 'net') { if (a.fk === 1) { a.tick -= dt; if (a.tick <= 0) { a.tick = .5; for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < a.r + m.r)) { const [d, c] = rollDmg(P, m, a.mult); hitMob(m, d, c, { tick: 1 }); } } } return 1; }
  if (a.k === 'hawk') { if (a.dv) { const D = a.dv; D.t += dt; const k = Math.min(1, D.t / .3); if (!D.m.dead) { D.x1 = D.m.x; D.y1 = D.m.y; } a.x = lerp(D.x0, D.x1, k); a.y = lerp(D.y0, D.y1, k); a.z = lerp(60, 14, k);
      if (k >= 1 && !D.done) { D.done = 1; if (!D.m.dead) { const [d, c] = rollDmg(P, D.m, a.mult); hitMob(D.m, d, c, { kb: 1, col: '#ffe0a0', fx: a.x - .3, fy: a.y - .3 }); if (a.fk === 1 && !D.m.dead) markMob(D.m, 4, .2); } }
      if (D.t > .55) a.dv = null; return 1; }
    a.ang += dt * 2.4; const tx = P.x + Math.cos(a.ang) * 1.4, ty = P.y + Math.sin(a.ang) * 1.4; a.x += (tx - a.x) * Math.min(1, dt * 5); a.y += (ty - a.y) * Math.min(1, dt * 5); a.z += (60 - a.z) * Math.min(1, dt * 4);
    a.tick -= dt; if (a.tick <= 0) { a.tick = 1; const m = nearestMob(P.x, P.y, 7); if (m) a.dv = { m, t: 0, x0: a.x, y0: a.y, x1: m.x, y1: m.y }; } return 1; }
  if (a.k === 'tremor') { a.tick -= dt; if (a.tick <= 0) { a.tick = .5; G.fx.push({ k: 'bellw', x: a.x, y: a.y, r: a.r, t: 0, life: .35, c: '#d8c0ff' }); for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < a.r + m.r)) { const [d, c] = rollDmg(P, m, a.mult); hitMob(m, d, c, { tick: 1 }); } } return 1; }
  if (a.k === 'echo') { if (a.flash > 0) a.flash -= dt; a.tick -= dt; if (a.tick <= 0) { a.tick = 1; ringWave(a.x, a.y, 1.8, a.mult, { kb: 1, tick: 1 }); }
    if (a.t + dt >= a.life && a.fk === 1 && !a.boom) { a.boom = 1; G.shake = Math.max(G.shake, 6); G.fx.push({ k: 'wave', x: a.x, y: a.y, r: 3, t: 0, life: .5 }); ringWave(a.x, a.y, 3, a.mult * 3.3, { kb: 4 }); sfx('bell'); } return 1; }
  if (a.k === 'bigbell') return 1;
  return ch1Area(a, dt);
}
function segD(px, py, x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, k = clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1); return hyp(px - x1 - dx * k, py - y1 - dy * k); }

/* ---------- 1장 뒷부분: 갈대 늪 · 둥지섬 · 큰 왜가리 ---------- */
const MARSH_LV = [[10, 11], [11, 12], [12, 13]];
function spawnCh1b() {
  const Wd = G.Wd;
  Wd.mi.forEach((k, i) => { const s = Wd.islands[k], n = 4;
    for (let j = 0; j < n; j++) { const a = j / n * TAU + i * 1.3, d = s.r * .5; let x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d; if (!walk(Wd, x, y)) { x = s.cx; y = s.cy; }
      const kind = pick([['mudfluff'], ['bogpod', 'mudfluff'], ['heronling'], ['mudfluff', 'bogpod']]);
      const pk = j === 0 ? { isl: k, x, y, lv: MARSH_LV[i], kinds: ['mudfluff', 'bogpod', 'mudfluff'], n: 6, lead: 'keeper', nest: 1, elite: ri(1, ELITE.length) }
        : { isl: k, x, y, lv: MARSH_LV[i], kinds: kind, n: kind[0] === 'heronling' ? 3 : ri(3, 5), elite: Math.random() < .25 ? ri(1, ELITE.length) : 0 };
      G.packs.push(pk); spawnPack(pk); } });
  const N = Wd.islands[Wd.nestI];
  if (!G.P.flags.heron) { const pk = { isl: Wd.nestI, x: N.cx + 1, y: N.cy - 1, lv: [15, 15], kinds: ['heron'], n: 1, boss: 1, nest: 1 }; G.packs.push(pk); spawnPack(pk); }
  for (const [ox, oy, kinds] of [[-4, 3, ['heronling']], [3.5, 3.5, ['mudfluff', 'bogpod']]]) { const pk = { isl: Wd.nestI, x: N.cx + ox, y: N.cy + oy, lv: [13, 14], kinds, n: 3 }; G.packs.push(pk); spawnPack(pk); }
}
const MARSH_MOB = { mudfluff: 1, bogpod: 1, heronling: 1 };
function ch1Kill(m) {
  const P = G.P;
  if (MARSH_MOB[m.t] || m.t === 'keeper' && m.pk && G.Wd.mi.includes(m.pk.isl)) qAdd('q6', 1);
  if (m.D.mini && P.q.q5 && P.q.q5.s === 1 && count('shell') + G.drops.filter(d => d.it && d.it.g === 'shell').length < 3) { G.drops.push({ x: m.x + rnd(-.4, .4), y: m.y + rnd(-.4, .4), it: goods('shell'), t: 0 }); say('둥지 껍질을 떨궜어요!', '#ffe08a', 1); }
}
// 늪 꼬투리: 거리를 두고 진흙 덩이를 뱉음
function spitAI(m, dt, d, dx, dy, sp) {
  if (d < 2.6) { move(m, -dx / d * sp * dt, -dy / d * sp * dt); m.an = 'move'; separate(m); return; }
  if (d > 5.6) { move(m, dx / d * sp * dt, dy / d * sp * dt); m.an = 'move'; separate(m); return; }
  if (m.cd <= 0) { m.cd = m.D.atk * rnd(.9, 1.2); m.an = 'atk'; m.at = 0; m.hitDone = 1;
    later(.3, () => { if (m.dead) return; const P = G.P, ex = P.x - m.x, ey = P.y - m.y, l = hyp(ex, ey) || 1; G.areas.push({ k: 'mud', x: m.x + ex / l * .4, y: m.y + ey / l * .4, vx: ex / l * 5.5, vy: ey / l * 5.5, t: 0, life: 1.3, dmg: rnd(m.dmg[0], m.dmg[1]), src: m }); }); }
  else m.an = 'idle';
}
// 큰 왜가리: 부리 찌르기 · 날개 밀치기 · 새끼 부르기 · (성나면) 깃털 비 · 뛰어 내리찍기
function heronAI(m, dt, d, dx, dy) {
  const P = G.P, rage = m.hp < m.mhp * .5; if (rage && !m.raged) { m.raged = 1; G.cut = { s: '큰 왜가리가 성났어요!', boss: 1, t: 0, c: '#ff8a6a' }; sfx('slam'); G.shake = 8; }
  m.sum = (m.sum ?? 10) - dt; m.gust = (m.gust ?? 6) - dt; m.rain = (m.rain ?? 4) - dt; m.leap = (m.leap ?? 9) - dt;
  if (m.sum <= 0) { m.sum = rage ? 12 : 16; for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, x2 = m.x + Math.cos(a) * 1.8, y2 = m.y + Math.sin(a) * 1.8; if (canAt({ D: { fly: 1 }, r: .3 }, x2, y2)) { const n = mkMob('heronling', x2, y2, 13); n.st = 'chase'; G.mobs.push(n); } }
    G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 2.2, t: 0, life: .5, c: '#c8d0dc' }); say('큰 왜가리가 새끼들을 불렀어요!', '#c8d0dc', 1); }
  if (rage && m.rain <= 0) { m.rain = 6; for (let i = 0; i < 6; i++) { const a = Math.random() * TAU, r = i ? rnd(.8, 3.2) : 0, fx = P.x + Math.cos(a) * r, fy = P.y + Math.sin(a) * r; G.areas.push({ k: 'warn', x: fx, y: fy, r: 1, t: 0, life: .9 });
      later(.9, () => { G.fx.push({ k: 'feather', x: fx, y: fy, t: 0, life: .5 }); if (hyp(G.P.x - fx, G.P.y - fy) < 1 + G.P.r) hurtPlayer(rnd(m.dmg[0], m.dmg[1]) * .55, m); }); } }
  if (rage && m.leap <= 0 && d > 2.5 && d < 8) { m.leap = 11; const tx = P.x, ty = P.y; G.areas.push({ k: 'warn', x: tx, y: ty, r: 2.4, t: 0, life: 1.1 }); m.an = 'hurt'; m.at = 0; m.stunned = 0; m.hop = 1.1;
    later(1.1, () => { if (m.dead) return; if (canAt(m, tx, ty)) { m.x = tx; m.y = ty; } m.hop = 0; m.kind = 'slam'; bossHit(m); }); return; }
  if (m.hop > 0) { m.hop -= dt; m.an = 'hurt'; return; }
  if (m.gust <= 0 && d < 5) { m.gust = rage ? 6 : 8; m.an = 'atk'; m.at = 0; m.hitDone = 0; m.kind = 'gust'; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 3.4, t: 0, life: .8, cone: [dx / d, dy / d] }); return; }
  if (d > m.r + 1.6) { move(m, dx / d * m.spd * (rage ? 1.2 : 1) * dt, dy / d * m.spd * (rage ? 1.2 : 1) * dt); m.an = 'move'; }
  else if (m.cd <= 0) { m.an = 'atk'; m.at = 0; m.hitDone = 0; m.cd = rage ? 1.7 : 2.3; m.kind = 'stab'; m.sx = m.x + dx / d * 2; m.sy = m.y + dy / d * 2; G.areas.push({ k: 'warn', x: m.sx, y: m.sy, r: 1.2, t: 0, life: .8 }); }
  else m.an = 'idle';
}
function heronStab(m) { const P = G.P; G.fx.push({ k: 'thrust', x: m.x, y: m.y, dx: (m.sx - m.x) / 2, dy: (m.sy - m.y) / 2, len: 2.6, t: 0, life: .25 }, { k: 'ring', x: m.sx, y: m.sy, r: 1.2, t: 0, life: .3, c: '#ffd0a0' }); G.shake = 6; sfx('slam');
  if (hyp(P.x - m.sx, P.y - m.sy) < 1.2 + P.r) hurtPlayer(rnd(m.dmg[0], m.dmg[1]) * 1.25, m); }
// 늪 지역 효과(진흙 덩이)
function ch1Area(a, dt) {
  if (a.k !== 'mud') return ch2Area(a, dt); const P = G.P;
  a.x += a.vx * dt; a.y += a.vy * dt; if (!G.Wd.inb(Math.floor(a.x), Math.floor(a.y))) { a.t = a.life; return 1; }
  if (!P.dead && hyp(P.x - a.x, P.y - a.y) < .45 + P.r) { a.t = a.life; G.fx.push({ k: 'pop', x: a.x, y: a.y, t: 0, life: .3, c: '#6a5034' }); hurtPlayer(a.dmg, a.src); }
  return 1;
}

/* ---------- 10레벨 두 번째 갈래 + 매일 장치(순풍 알림 · 오늘의 섬 · 하루 의뢰) ---------- */
// 스킬 점수 10이 되면 고르는 두 번째 갈래(모든 스킬 공통 두 방향)
/* r15 '갈래가 숫자만 바꿈': 세찬 바람은 번개가 튀고, 셋째 갈래 '날리는 바람'은 섬 밖 날리기 쪽으로 바뀌어요 */
const FORK2 = [['세찬 바람', '피해 +25%, 맞은 적에게서 번개가 튀어 가까운 적 하나를 더 때려요(50%). 다시 쓰기 시간 +15%.'], ['가벼운 바람', '다시 쓰기 시간 -35%, 바람 소모 -25%.'], ['날리는 바람', '맞은 적을 크게 밀어내고, 1.5초 안에 섬 밖으로 떨어지면 날아간 거리 +40%.']];
/* 기술 창에서 한 줄로 보이는 짧은 설명(긴 설명은 단추 title) */
const FORK2S = ['피해 +25% · 번개 튐', '다시 쓰기 -35% · 바람 -25%', '크게 밀기 · 날리기 +40%'], FORK2BS = ['생명 15% · 바람 10 채움', FORK2S[1], '쓸 때 둘레 크게 밀기'];
const FORK2B = [['북돋는 바람', '쓸 때마다 생명력 15%와 바람 10을 채워요.'], FORK2[1], ['날리는 바람', '쓸 때마다 둘레 적을 크게 밀어내요.']]; // 피해가 없는 스킬
/* 12/7 r16: 넷째 칸은 기술마다 하나뿐인 갈래(1-data.js FORK2U · 4zm-fork2.js F2U) */
const fork2Of = s => FORK2U[s.id] ? [...(s.m ? FORK2 : FORK2B), FORK2U[s.id]] : s.m ? FORK2 : FORK2B;
const f2Of = (P, id) => (P.sk[id] || 0) >= 10 && P.fork2 ? P.fork2[id] : null;

// 하루 기준: 한국 시간 자정
const dayKey = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const dayNum = k => Math.floor(Date.parse(k + 'T00:00:00Z') / 864e5);
const DAILY_LV = 3, ISLE_N = 15;
function isleName(k) { const D = G.P.daily; if (D && k === D.isle && D.ich && D.ich !== G.Wd.ch) return tr(D.iname) + '(' + D.ich + '장)'; const s = G.Wd.islands[k]; return s && s.name || '섬'; }
// 갈 수 있는 사냥 섬 중 내 레벨에 맞는 곳 몇 개에서 날마다 하나
function isleCands(P) { const Wd = G.Wd, L = (Wd.ch >= 3 ? [...Wd.fi, ...(P.flags['c' + Wd.ch + 'bridge'] ? Wd.ci : [])] : Wd.ch === 3 ? [...Wd.fi, ...(P.flags.c3bridge ? Wd.ci : [])] : Wd.ch === 2 ? [...Wd.fi, ...(P.flags.c2bridge ? Wd.ci : [])] : [...Wd.fi, ...(P.flags.bridge ? [Wd.hill] : []), ...(P.flags.bridge2 ? Wd.mi : [])]).map(k => [k, Wd.islands[k].lv[1]]);
  const fit = L.filter(([, lv]) => lv >= P.lv - 4 && lv <= P.lv + 3); return (fit.length ? fit : L.sort((a, b) => b[1] - a[1]).slice(0, 2)).map(a => a[0]); }
const DTASK = {
  kill: (t, n) => ['밑것 ' + n + '마리 쓰러뜨리기', n],
  elite: (t, n) => ['정예 ' + n + '마리 쓰러뜨리기', n],
  fell: (t, n) => ['섬 밖으로 ' + n + '마리 떨어뜨리기', n],
  nest: (t, n) => ['둥지지기 ' + n + '마리 쓰러뜨리기', n],
  isle: (t, n) => ['오늘의 섬 상자 열기', 1],
  mob: (t, n) => [MOBDEF[t].n + ' ' + n + '마리', n],
};
function newDaily(P, d) {
  const R = srand(dayNum(d) * 7919 + P.seed % 997), pk = a => a[Math.floor(R() * a.length)], C = isleCands(P);
  const mobs = CXM(G.Wd.ch) ? [CXM(G.Wd.ch).a, CXM(G.Wd.ch).b, CXM(G.Wd.ch).d] : G.Wd.ch === 3 ? ['saltfluff', 'barnpod', 'crab'] : G.Wd.ch === 2 ? ['rustfluff', 'boltpod', 'scarecrow'] : P.flags.bridge2 ? ['mudfluff', 'bogpod', 'heronling'] : ['fluff', 'seed', 'bird'];
  const pool = [['mob', pk(mobs), 15], ['kill', '', 40], ['elite', '', 3], ['fell', '', 6], ['nest', '', 2]];
  const tasks = [['isle', '', 1]]; while (tasks.length < 3) { const t = pool.splice(Math.floor(R() * pool.length), 1)[0]; tasks.push(t); }
  const isle = C[Math.floor(R() * C.length)]; P.daily = { d, isle, ich: G.Wd.ch, iname: G.Wd.islands[isle].name, isleN: 0, chest: 0, all: 0, tasks: tasks.map(([k, t, n]) => ({ k, t, n, c: 0, got: 0 })) };
}
function dailyCheck(quiet) { const P = G.P; if (P.lv < DAILY_LV) return; const d = dayKey(); if (P.daily && P.daily.d === d) return;
  const first = !P.daily; newDaily(P, d); G.today = P.daily.isle; G.chest = null; for (const pk of G.packs) if (pk.isl === G.today && !pk.boss && !pk.elite) pk.elite = ri(1, ELITE.length);
  if (!quiet && !dgOn()) { G.cut = { s: first ? '마을 게시판에 하루 의뢰가 붙었어요' : '새 하루가 밝았어요', c: '#ffd166', t: 0 }; say('오늘의 섬은 「' + isleName(P.daily.isle) + '」이에요. 마을 게시판에서 하루 의뢰 3개를 확인해요.', '#ffd166'); } }
function dTask(k, t, n) { const D = G.P.daily; if (!D) return; for (const q of D.tasks) if (q.k === k && (!t || q.t === t) && q.c < q.n) { q.c = Math.min(q.n, q.c + (n || 1)); if (q.c >= q.n) { say('하루 의뢰 「' + DTASK[q.k](q.t, q.n)[0] + '」 끝! 마을 게시판에서 보상을 받아요.', '#ffd166'); sfx('lvl'); } } }
function dailyKill(m, fell) { const P = G.P, D = P.daily; if (!D || P.lv < DAILY_LV) return;
  dTask('kill'); dTask('mob', m.t); if (m.elite) dTask('elite'); if (fell) dTask('fell'); if (m.D.mini) dTask('nest');
  if (m.pk && G.today != null && m.pk.isl === G.today && !D.chest && !G.chest) { D.isleN = Math.min(ISLE_N, D.isleN + 1); if (D.isleN >= ISLE_N) { spawnChest(); G.cut = { s: '오늘의 섬 상자가 나타났어요!', c: '#ffd166', t: 0 }; sfx('lvl'); } } }
function spawnChest() { const s = G.Wd.islands[G.P.daily.isle]; let x = s.cx + .5, y = s.cy + .5; for (let i = 0; i < 30 && !walk(G.Wd, x, y); i++) { x = s.cx + rnd(-2.5, 2.5); y = s.cy + rnd(-2.5, 2.5); }
  G.chest = { x, y, t: 0 }; G.fx.push({ k: 'ring', x, y, r: 2, t: 0, life: .6, c: '#ffd166' }); }
function dailyStart() { const P = G.P, D = P.daily;
  if (D && D.d === dayKey() && (D.ich || 1) !== G.Wd.ch && !D.isleN && !D.chest && P.lv >= DAILY_LV) { const C = isleCands(P); D.isle = C[Math.floor(Math.random() * C.length)]; D.ich = G.Wd.ch; D.iname = G.Wd.islands[D.isle].name; }
  G.today = D && D.d === dayKey() && (D.ich || 1) === G.Wd.ch ? D.isle : null; dailyCheck(); if (P.daily && G.today != null && P.daily.isleN >= ISLE_N && !P.daily.chest) spawnChest(); if (P.daily && P.daily.isleN >= ISLE_N && !P.daily.chest) spawnChest(); }
function openChest() { const P = G.P, D = P.daily, C = G.chest; if (!C || !D) return; G.chest = null; D.chest = 1; dTask('isle');
  const lv = Math.max(P.lv, (G.Wd.islands[D.isle].lv || [8, 8])[1]), put = it => G.drops.push({ x: C.x + rnd(-.8, .8), y: C.y + rnd(-.8, .8), it, t: 0 });
  G.drops.push({ x: C.x, y: C.y + .5, gold: lv * 40, t: 0 }); put(rollDrop(lv + 2, P.find + 220, P.cls)); put(rollDrop(lv + 1, P.find + 150, P.cls)); put(goods(Math.random() < .5 ? 'bhone' : 'bglue')); put(goods('pot', 2));
  if (P.lv >= BOARD_LV) giveShard({ c: pick(Object.keys(SHARD)), q: Math.random() < .35 ? 2 : 1 });
  for (let i = 0; i < 14; i++) G.fx.push({ k: 'pop', x: C.x + rnd(-1, 1), y: C.y + rnd(-1, 1), t: -Math.random() * .4, life: .5, c: '#ffd166' }); G.shake = 4; sfx('ench'); say('오늘의 섬 상자를 열었어요!', '#ffd166'); save(); }
function dReward(P) { return { gold: 20 + P.lv * 25, xp: Math.round(xpNeed(P.lv) * .12) }; }
function claimTask(i) { const P = G.P, D = P.daily, q = D && D.tasks[i]; if (!q || q.c < q.n || q.got) return; q.got = 1; const r = dReward(P); P.gold += r.gold; gainXp(r.xp); addInv(goods(i === 0 ? 'pot' : 'wpot', 2));
  if (!D.all && D.tasks.every(t => t.got)) { D.all = 1; P.gold += 50 + P.lv * 30; addInv(goods('bhone')); if (P.lv >= BOARD_LV) giveShard({ c: pick(Object.keys(SHARD)), q: 2 }); toast('하루 의뢰 셋을 다 했어요! 덤으로 축복 숫돌을 받았어요'); } else toast(r.gold + 'G · 경험치 ' + r.xp + ' 받았어요'); sfx('coin'); save(); }
function dailyHtml(X) { const P = G.P, D = P.daily;
  if (!D) return `<div class="sk-bx" style="max-width:440px">${X}<h3>마을 게시판</h3><p class="m">${DAILY_LV}레벨이 되면 날마다 하루 의뢰 3개와 오늘의 섬이 붙어요.</p></div>`;
  const r = dReward(P); let h = `<div class="sk-bx" style="max-width:460px">${X}<h3>마을 게시판 <small style="font-size:12px;color:#8a7458">${D.d.slice(5).replace('-', '월 ')}일 · 자정에 바뀌어요</small></h3>`;
  h += `<div class="sk-card" style="border-color:#e8b05a;background:#fff6e4"><b style="color:#b0702a">오늘의 섬 · ${isleName(D.isle)}</b><br><small>정예가 더 나오고 금화를 1.5배 떨궈요. 밑것 ${ISLE_N}마리를 쓰러뜨리면 상자가 나타나요.</small><br><small>${D.chest ? '상자를 열었어요 ✓' : G.chest ? '상자가 나와 있어요!' : '진행 ' + D.isleN + '/' + ISLE_N}</small></div>`;
  h += '<h4 style="margin:8px 0 4px">하루 의뢰</h4>' + D.tasks.map((q, i) => { const [n, need] = DTASK[q.k](q.t, q.n); return `<div class="sk-row"><div class="f"><b>${n}</b><br><small>${Math.min(q.c, need)}/${need} · 보상 ${r.gold}G, 경험치 ${r.xp}, ${i === 0 ? '민들레 차' : '바람 사탕'} 2</small></div><button class="sk-b ${q.got ? '' : 'g'}" data-a="dclaim" data-i="${i}" ${q.c >= q.n && !q.got ? '' : 'disabled'}>${q.got ? '받음' : q.c >= q.n ? '받기' : '진행 중'}</button></div>`; }).join('');
  h += `${errandHtml()}<p class="m" style="font-size:11.5px">셋을 다 하면 덤으로 축복 숫돌을 줘요. 못 한 날도 손해는 없어요.${P.rested > 1 ? ' · 지금 순풍: 경험치 2배 ' + Math.round(P.rested) + ' 남음' : ''}</p>` + TOAST + '</div>'; return h; }
function dailyTrack() { const P = G.P, D = P.daily; if (!D) return null; const left = D.tasks.filter(q => !q.got).length; if (!left) return null; const ready = D.tasks.filter(q => q.c >= q.n && !q.got).length;
  const q = D.tasks.find(q => q.c < q.n);
  return ['하루 의뢰 ' + (3 - left) + '/3', ready ? '마을 게시판에서 보상 받기' : G.chest ? '오늘의 섬 상자 열기' : !D.chest ? '오늘의 섬 ' + isleName(D.isle) + ' ' + D.isleN + '/' + ISLE_N : q ? DTASK[q.k](q.t, q.n)[0] + ' ' + q.c + '/' + q.n : '마을 게시판']; }
// 순풍 알림: 오래 쉬다 오면 한 번 알려 줌
function restNote(S) { const away = Math.max(0, Date.now() - (S.t || Date.now())) / 36e5; if (away >= 1 && G.P.rested > 1) setTimeout(() => { if (G) say('쉬는 동안 순풍이 불었어요. 다음 경험치 ' + Math.round(G.P.rested) + '만큼은 2배로 받아요.', '#9fe4ff'); }, 1200); }
// 상자 그림(나무 상자 + 빛)
function drawChest(c, sx, sy) { const t = G.t; x.save(); x.globalAlpha = .35 + .2 * Math.sin(t * 3); x.fillStyle = '#ffe08a'; x.beginPath(); x.ellipse(sx, sy, 26, 12, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
  x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(sx, sy + 2, 18, 7, 0, 0, TAU); x.fill(); const b = Math.sin(t * 2.4) * 1.5;
  x.fillStyle = '#8a5a2a'; x.fillRect(sx - 15, sy - 20 + b, 30, 18); x.fillStyle = '#a8703a'; x.beginPath(); x.moveTo(sx - 16, sy - 20 + b); x.quadraticCurveTo(sx, sy - 34 + b, sx + 16, sy - 20 + b); x.closePath(); x.fill();
  x.strokeStyle = '#5a3a1a'; x.lineWidth = 2; x.strokeRect(sx - 15, sy - 20 + b, 30, 18); x.fillStyle = '#ffd166'; x.fillRect(sx - 16, sy - 15 + b, 32, 3); x.fillRect(sx - 3, sy - 18 + b, 6, 8); x.restore(); }

/* ---------- 2장 녹슨 풍차 군도 (15~25레벨) · 장 보스 삐걱 파수꾼 ---------- */
const C2_LV = [[15, 16], [16, 17], [17, 18], [18, 19], [20, 21], [21, 22]];
Object.assign(MOBDEF, {
  rustfluff: { n: '녹 보풀', hp: [12, 6], dmg: [3, 5, 1], spd: 1.75, r: .3, sz: 0, xp: [8, 4], atk: 1, ai: 'melee', spr: 'rustfluff', desc: '멈춘 풍차에서 떨어진 녹가루가 엉겨 붙은 보풀이. 떼로 몰려와요.' },
  boltpod: { n: '쇠못 꼬투리', hp: [20, 8], dmg: [4, 7, 1.4], spd: 1.2, r: .32, sz: 1, xp: [12, 5], atk: 1.2, ai: 'charge', spr: 'boltpod', desc: '껍질에 녹슨 쇠못이 박힌 꼬투리. 멀리서 냅다 들이받아요.' },
  rustcrow: { n: '녹슨 까마귀', hp: [10, 4], dmg: [3, 5, .9], spd: 2.6, r: .28, sz: 0, xp: [9, 4], atk: .9, ai: 'dive', fly: 1, spr: 'rustcrow', desc: '멈춘 풍차 날개에 둥지를 튼 까마귀. 떼로 내리꽂아요.' },
  scarecrow: { n: '낫 허수아비', hp: [34, 11], dmg: [5, 9, 1.5], spd: 1.3, r: .36, sz: 1, xp: [16, 6], atk: 2.6, ai: 'spin', spr: 'scarecrow', desc: '주인 잃은 밭을 지키던 허수아비. 가까이 오면 낫 손을 휘휘 돌려요(바닥 표시를 보고 피해요).' },
  cogkeeper: { n: '톱니 둥지지기', hp: [110, 26], dmg: [7, 12, 1.6], spd: 1.05, r: .55, sz: 1, xp: [80, 26], atk: 1.8, ai: 'boss', mini: 1, big: 1, spr: 'cogkeeper', desc: '쇠 껍질을 두른 둥지지기. 풍차 섬마다 둥지를 틀고 사슬 고리를 품고 있어요.' },
  creaker: { n: '삐걱 파수꾼', hp: [3600, 0], dmg: [42, 57, 0], spd: 1.05, r: 1.05, sz: 1, xp: [2600, 0], atk: 2.2, ai: 'boss', boss: 1, big: 1, creaker: 1, spr: 'creaker', desc: '큰 풍차를 지키던 나무·쇠 파수꾼. 바람이 멎자 등의 풍차 날개를 거꾸로 돌려 섬의 바람을 빨아들이고 있어요.' },
});
const C2MOB = { rustfluff: 1, boltpod: 1, rustcrow: 1, scarecrow: 1, cogkeeper: 1 };
Object.assign(GOODS, {
  chain: { n: '사슬 고리', ic: 'plank', d: '톱니 둥지지기가 품은 쇠사슬 고리. 다리를 잇는 데 써요', quest: 1 },
  cog: { n: '녹슨 톱니', ic: 'hone', d: '멈춘 풍차에서 빠진 톱니. 대장장이 풀무가 찾아요', quest: 1 },
});
// 2장 장비(12·18레벨 단계) · 한 벌 「풍차지기」 · 전해진 「멈춘 풍차의 심장」
const C2BASES = [
  { id: 'spear3', n: '풍차살 창', s: 'weapon', ic: 'spear2', cls: 'warden', dmg: [7, 14, 8, 16], spd: 1, lv: 12, req: { str: 26 } },
  { id: 'spear4', n: '톱니 창', s: 'weapon', ic: 'spear2', cls: 'warden', dmg: [9, 18, 11, 21], spd: .95, lv: 18, req: { str: 34 } },
  { id: 'staff3', n: '방앗간 지팡이', s: 'weapon', ic: 'staff2', cls: 'windcaller', dmg: [6, 13, 7, 14], spd: 1.05, lv: 12, req: { spi: 28 } },
  { id: 'staff4', n: '녹슨 바람틀 지팡이', s: 'weapon', ic: 'staff2', cls: 'windcaller', dmg: [8, 17, 9, 19], spd: 1.05, lv: 18, req: { spi: 36 } },
  { id: 'sword3', n: '쇠사슬 쌍칼', s: 'weapon', ic: 'sword2', cls: 'drifter', dmg: [5, 12, 6, 13], spd: 1.05, lv: 12, req: { agi: 28 } },
  { id: 'sword4', n: '톱날 쌍칼', s: 'weapon', ic: 'sword2', cls: 'drifter', dmg: [7, 15, 8, 17], spd: 1.08, lv: 18, req: { agi: 36 } },
  { id: 'xbow3', n: '방앗간 석궁', s: 'weapon', ic: 'xbow2', cls: 'trapper', dmg: [6, 14, 7, 15], spd: 1, lv: 12, req: { agi: 28 } },
  { id: 'xbow4', n: '쇠바퀴 석궁', s: 'weapon', ic: 'xbow2', cls: 'trapper', dmg: [8, 18, 9, 20], spd: 1, lv: 18, req: { agi: 36 } },
  { id: 'hammer3', n: '풍차 망치', s: 'weapon', ic: 'hammer2', cls: 'ringer', dmg: [8, 16, 9, 18], spd: .95, lv: 12, req: { str: 26 } },
  { id: 'hammer4', n: '큰 톱니 망치', s: 'weapon', ic: 'hammer2', cls: 'ringer', dmg: [10, 20, 12, 24], spd: .95, lv: 18, req: { str: 34 } },
  { id: 'dagger2', n: '녹슨 바람칼', s: 'off', ic: 'dagger', cls: 'drifter', ac: 2, fix: { crit: 4, aspd: 4 }, lv: 14 },
  { id: 'trapbox2', n: '톱니 덫 상자', s: 'off', ic: 'trapbox', cls: 'trapper', ac: 3, fix: { agi: 3 }, lv: 14 },
  { id: 'gong2', n: '쇠바퀴 종', s: 'off', ic: 'gong', cls: 'ringer', ac: 4, fix: { vit: 3 }, lv: 14 },
  { id: 'shield3', n: '풍차날 방패', s: 'off', ic: 'shield2', cls: 'warden', ac: 6, blk: 15, lv: 14, req: { str: 26 } },
  { id: 'bell2', n: '방앗간 풍경', s: 'off', ic: 'bell', cls: 'windcaller', ac: 2, fix: { spi: 3, wreg: 10 }, lv: 14 },
  { id: 'helm3', n: '풍차지기 고깔모', s: 'helm', ic: 'hat', ac: 4, lv: 12 },
  { id: 'helm4', n: '톱니 투구', s: 'helm', ic: 'helm', ac: 6, lv: 18, req: { str: 28 } },
  { id: 'armor3', n: '풍차지기 앞치마', s: 'armor', ic: 'armor1', ac: 11, lv: 12 },
  { id: 'armor4', n: '쇠사슬 조끼', s: 'armor', ic: 'armor2', ac: 14, lv: 18, req: { str: 28 } },
  { id: 'legs3', n: '방앗간 바지', s: 'legs', ic: 'legs1', ac: 7, lv: 12 },
  { id: 'legs4', n: '사슬 다리싸개', s: 'legs', ic: 'legs2', ac: 9, lv: 18, req: { str: 26 } },
  { id: 'inner2', n: '기름 먹인 안감', s: 'inner', ic: 'inner', ac: 3, fix: { res: 8 }, lv: 14 },
  { id: 'cloak3', n: '돛천 망토', s: 'cloak', ic: 'cloak2', ac: 3, fix: { agi: 2 }, lv: 12 },
  { id: 'glove2', n: '풍차지기 장갑', s: 'gloves', ic: 'gloves', ac: 3, lv: 12 },
  { id: 'belt2', n: '풍차지기 허리띠', s: 'belt', ic: 'belt', ac: 3, fix: { hp: 20 }, lv: 12 },
  { id: 'boots2', n: '쇠징 장화', s: 'boots', ic: 'boots', ac: 4, fix: { move: 3 }, lv: 14 },
  { id: 'amu2', n: '톱니 목걸이', s: 'amulet', ic: 'amulet2', fix: { hp: 30 }, lv: 12, noench: 1 },
  { id: 'ear2', n: '쇠 귀걸이', s: 'ear', ic: 'ear', fix: { crit: 3 }, lv: 14, noench: 1 },
  { id: 'ring3', n: '녹 반지', s: 'ring', ic: 'ring', fix: { vit: 3 }, lv: 12, noench: 1 },
  { id: 'ring4', n: '쇠바퀴 반지', s: 'ring', ic: 'ring2', fix: { str: 2, agi: 2 }, lv: 16, noench: 1 },
  { id: 'sail4', n: '풍차 날개 돛', s: 'sail', ic: 'sail3', sail: [4.5, .95], fix: { move: 6 }, lv: 16 },
];
BASES.push(...C2BASES); for (const b of C2BASES) BASE[b.id] = b;
SETS.mill = { n: '풍차지기', parts: [['helm3', '풍차지기 고깔모'], ['armor3', '풍차지기 앞치마'], ['glove2', '풍차지기 장갑'], ['belt2', '풍차지기 허리띠']], bonus: [[2, [['ac', 6], ['hp', 40]]], [3, [['dmgp', 10], ['res', 10]]], [4, [['aspd', 8], ['windk', 3], ['find', 25]]]] };
UNIQ.push({ id: 'u_millheart', n: '멈춘 풍차의 심장', base: 'amu2', story: '삐걱 파수꾼의 가슴 속에서 아직도 아주 천천히 돌고 있던 작은 톱니. 쥐면 손바닥에 바람이 인다.', fx: [['dmgp', 20], ['hp', 40], ['windk', 3], ['res', 12]], lv: 16 });

Object.assign(QUESTS, {
  q8: { ch: 2, n: '쇠바퀴 마을의 부탁', from: 'chief', goal: '풍차 섬의 녹슨 밑것 20마리 쓰러뜨리기', need: 20,
    talk: ['자네가 민들레 섬의 바람을 되찾았다는 이음꾼인가! 바람길을 타고 여기까지 오다니.', '여긴 쇠바퀴 마을, 녹슨 풍차 군도일세. 풍차가 멈춘 뒤로 녹 보풀이며 낫 허수아비가 들끓어.', '우선 스무 마리만 혼내 주게. 그래야 마을 사람들이 밭에 나갈 수 있어.'],
    done: ['허허, 밭에 사람들이 다시 나가는구먼. 자네 솜씨가 소문대로야.'] },
  q9: { ch: 2, n: '쇠사슬 다리', from: 'chief', goal: '톱니 둥지지기의 사슬 고리 4개를 모아 가운데 풍차섬 동쪽 쇠사슬 다리 잇기', need: 4,
    talk: ['가운데 풍차섬 동쪽으로 쇠사슬 다리가 있었는데, 큰 풍차가 거꾸로 돌던 날 사슬이 끊어졌다네.', '풍차 섬마다 톱니 둥지지기가 둥지를 틀고 끊어진 사슬 고리를 품고 있어. 네 개면 다리를 이을 수 있지.'],
    done: ['사슬 다리가 다시 이어졌구먼! 저 너머 사슬 나루, 그리고 큰 풍차섬…', '삐걱 파수꾼이 있는 곳일세. 마음 단단히 먹게.'] },
  q10: { ch: 2, n: '허수아비 밭', from: 'sage', goal: '낫 허수아비 12마리 쓰러뜨리기', need: 12,
    talk: ['솔바람이야, 나도 바람길 따라 왔어! 여기 허수아비들 봤어? 원래는 새만 쫓던 착한 애들이었대.', '바람이 멎으니까 낫 손을 돌리며 사람한테 덤벼. 바닥에 둥근 표시가 뜨면 얼른 물러나. 열두 마리만 쉬게 해 줘.'],
    done: ['고마워. 밭에서 바람 냄새가 다시 나. 이건 내가 주운 반지야.'] },
  q11: { ch: 2, n: '녹 벗기기', from: 'smith', goal: '녹슨 톱니 5개 가져오기', need: 5,
    talk: ['난 풀무, 여기 대장장이야. 무쇠 녀석 이야기는 들었지.', '녹 보풀이랑 쇠못 꼬투리가 풍차에서 빠진 톱니를 물고 다녀. 다섯 개만 갖다 주면 녹 벗기는 법을 알려 주지.'],
    done: ['좋아, 잘 닦으면 새것처럼 돌아가. 수고비로 축복 받은 숫돌이랑 아교를 줄게.'] },
  q12: { ch: 2, n: '큰 풍차섬의 삐걱 파수꾼', from: 'chief', goal: '큰 풍차섬의 삐걱 파수꾼을 쓰러뜨리고 큰 풍차섬 바람개비 표지에 손 얹기', need: 1,
    talk: ['큰 풍차를 지키던 파수꾼이 미쳐 버렸네. 등의 날개를 거꾸로 돌려 군도의 바람을 다 빨아들이고 있어.', '녀석은 날개를 휘둘러 둘레를 쓸고, 쇠사슬 주먹으로 바닥을 줄줄이 내리친다네. 쇠못 꼬투리도 불러내지.', '성이 나면 날개에서 바람 칼날이 사방으로 날아온다는군. 칼날 사이 틈으로 피하게.'],
    done: ['…풍차가 돈다! 군도의 풍차가 하나둘 다시 돌기 시작했어!', '고맙네, 이음꾼. 그런데 바람이 흘러가는 쪽을 보니… 닻 내린 항구 쪽 하늘이 이상하게 잠잠하구먼.'] },
});
const C2NPC = { chief: '풍차지기 대들보', smith: '대장장이 풀무', merchant: '떠돌이 상인 얼레', sage: '이야기꾼 솔바람' }, C1NPC = { chief: '촌장 들메', smith: '대장장이 무쇠', merchant: '떠돌이 상인 얼레', sage: '이야기꾼 솔바람' };
function setNpcNames(ch) { const N = typeof CHX !== 'undefined' && CHX[ch] ? CHX[ch].npc : ch === 3 ? C3NPC : ch === 2 ? C2NPC : C1NPC; for (const k in N) NPCDEF[k].n = N[k]; }
const qCh = id => QUESTS[id].ch || 1;
function qAvail2(id) { const q = G.P.q; if (G.Wd.ch !== 2) return false; if (id === 'q8' || id === 'q10' || id === 'q11') return true; if (id === 'q9') return q.q8 && q.q8.s === 3; if (id === 'q12') return q.q9 && q.q9.s === 3; return false; }
function talk2(id, offer, finish) {
  const P = G.P, q = qid => P.q[qid], btns = []; let lines = null;
  if (id === 'chief') {
    if (!q('q8')) offer('q8'); else if (q('q8').s === 2) finish('q8'); else if (q('q8').s === 1) lines = ['녹 보풀이며 허수아비며 풍차 섬마다 들끓네. 스무 마리만 부탁하네.'];
    else if (!q('q9')) offer('q9'); else if (q('q9').s === 2) finish('q9'); else if (q('q9').s === 1) lines = ['사슬 고리는 풍차 섬 둥지의 톱니 둥지지기가 품고 있다네. 네 개 모아 가운데 풍차섬 동쪽 끊긴 사슬 다리로 가게.'];
    else if (!q('q12')) offer('q12'); else if (q('q12').s === 2 && P.flags[wpk('큰 풍차섬')]) finish('q12'); else if (q('q12').s === 2) lines = ['파수꾼을 쓰러뜨렸다고?! 큰 풍차섬 바람개비 표지에 손을 얹어 주게. 바람이 돌아오게.'];
    else if (q('q12').s === 1) lines = ['큰 풍차섬은 사슬 나루 너머 톱니 벌판 끝일세. 녀석이 성나면 바람 칼날이 사방으로 날아와. 칼날 사이 틈을 보게.'];
    else lines = ['군도의 풍차가 다시 돈다네. 자네 덕일세, 이음꾼.', '닻 내린 항구로 가는 바람길이 열렸네. 바람개비 표지에서 건너가 보게.']; }
  if (id === 'sage') { if (!q('q10')) offer('q10'); else if (q('q10').s === 2) finish('q10'); else lines = ['풍차가 멈추면 바람도 고여서 썩어. 그래서 녹이 이렇게 빨리 스는 거래.', '감정 안 된 물건이 있으면 보여 줘. 하나에 15G면 봐 줄게.'];
    const n = P.inv.filter(it => !it.g && !it.id).length; btns.push(`<button class="sk-b" data-a="ident" ${n && P.gold >= 15 ? '' : 'disabled'}>감정하기 (${n}개 · 개당 15G)</button>`); }
  if (id === 'smith') { if (!q('q11')) offer('q11'); else if (q('q11').s === 1 && count('cog') >= 5) { lines = ['오, 톱니 다섯 개 다 모았구나!']; btns.push(`<button class="sk-b g" data-a="finish" data-q="q11">톱니 건네기</button>`); } else if (q('q11').s === 1) lines = ['녹슨 톱니는 녹 보풀이랑 쇠못 꼬투리가 물고 다녀. 다섯 개야.']; else lines = ['강화든 옵션 다시 굴리기든 맡겨. 여기 쇠는 단단해서 무쇠네보다 잘 붙지.']; btns.push(`<button class="sk-b p" data-a="smith">대장간 열기</button>`); }
  if (id === 'merchant') { lines = ['또 만났네! 바람길이 열리니까 나도 따라왔지. 여긴 쇠붙이가 좋아.']; btns.push(`<button class="sk-b p" data-a="shop">사고팔기</button>`); }
  return { lines, btns };
}
function finish2(id) { const P = G.P; if (id === 'q11' && !useGood('cog', 5)) return false;
  const R = { q8: [1800, 500], q9: [2500, 700], q10: [2200, 600], q11: [1200, 400], q12: [6000, 2000] }[id]; if (!R) return false;
  P.q[id].s = 3; gainXp(R[0]); P.gold += R[1];
  if (id === 'q8') addInv(makeItem('ear2', 2, 17, { id: 1, st: 0 }));
  if (id === 'q9') addInv(makeItem('boots2', 2, 19, { id: 1, st: 1 }));
  if (id === 'q10') addInv(makeItem('ring4', 2, 19, { id: 1, st: 0 }));
  if (id === 'q11') { addInv(goods('bhone')); addInv(goods('bglue')); }
  if (id === 'q12') { addInv(makeItem('sail4', 2, 25, { id: 1, st: 1 })); addInv(goods('bhone', 2)); addInv(goods('bglue', 2)); }
  return R; }
function track2(id, q) { if (id === 'q8') return '녹슨 밑것 ' + q.n + '/20'; if (id === 'q9') return '사슬 고리 ' + Math.min(4, count('chain')) + '/4 → 가운데 풍차섬 동쪽 끊긴 다리'; if (id === 'q10') return '낫 허수아비 ' + q.n + '/12'; if (id === 'q11') return '녹슨 톱니 ' + Math.min(5, count('cog')) + '/5'; if (id === 'q12') return '큰 풍차섬의 삐걱 파수꾼'; return null; }
function spawnCh2() {
  const Wd = G.Wd, L = [...Wd.fi, ...Wd.ci];
  L.forEach((k, i) => { const s = Wd.islands[k], n = i >= 4 ? 5 : 4;
    for (let j = 0; j < n; j++) { const a = j / n * TAU + i * 1.1, d = s.r * .5; let x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d; if (!walk(Wd, x, y)) { x = s.cx; y = s.cy; }
      const kind = pick([['rustfluff'], ['rustfluff', 'boltpod'], ['rustcrow'], ['scarecrow'], ['scarecrow', 'rustfluff'], ['boltpod']]);
      const pk = j === 0 ? { isl: k, x, y, lv: s.lv, kinds: ['rustfluff', 'boltpod', 'rustfluff'], n: 6, lead: 'cogkeeper', nest: 1, elite: ri(1, ELITE.length) }
        : { isl: k, x, y, lv: s.lv, kinds: kind, n: kind[0] === 'rustcrow' ? 3 : kind[0] === 'scarecrow' ? ri(2, 3) : ri(3, 5), elite: Math.random() < .25 ? ri(1, ELITE.length) : 0 };
      G.packs.push(pk); spawnPack(pk); } });
  const H = Wd.islands[Wd.hill];
  if (!G.P.flags.creaker) { const pk = { isl: Wd.hill, x: H.cx + 1, y: H.cy - 1, lv: [25, 25], kinds: ['creaker'], n: 1, boss: 1, nest: 1 }; G.packs.push(pk); spawnPack(pk); }
  for (const [ox, oy, kinds] of [[-4, 3, ['scarecrow', 'rustfluff']], [3.5, 3.5, ['boltpod', 'rustcrow']]]) { const pk = { isl: Wd.hill, x: H.cx + ox, y: H.cy + oy, lv: [22, 23], kinds, n: 3 }; G.packs.push(pk); spawnPack(pk); }
}
function ch2Kill(m) { const P = G.P; if (G.Wd.ch !== 2) return;
  if (C2MOB[m.t]) qAdd('q8', 1); if (m.t === 'scarecrow') qAdd('q10', 1);
  if (m.t === 'cogkeeper' && P.q.q9 && P.q.q9.s === 1 && count('chain') + G.drops.filter(d => d.it && d.it.g === 'chain').length < 4) { G.drops.push({ x: m.x + rnd(-.4, .4), y: m.y + rnd(-.4, .4), it: goods('chain'), t: 0 }); say('사슬 고리를 떨궜어요!', '#ffe08a', 1); }
  if ((m.t === 'rustfluff' || m.t === 'boltpod') && P.q.q11 && P.q.q11.s === 1 && count('cog') + G.drops.filter(d => d.it && d.it.g === 'cog').length < 5 && Math.random() < .2) G.drops.push({ x: m.x + rnd(-.4, .4), y: m.y + rnd(-.4, .4), it: goods('cog'), t: 0 });
}
// 낫 허수아비: 다가와서 낫 손 돌리기(바닥 표시 뒤 원형 공격)
function spinAI(m, dt, d, dx, dy, sp) {
  if (m.spinW > 0) { m.spinW -= dt; m.an = 'hurt'; m.at = .1; if (m.spinW <= 0) { m.an = 'atk'; m.at = 0; m.hitDone = 1; G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1.6, t: 0, life: .35, c: '#e8c88a' }); sfx('cone'); if (hyp(G.P.x - m.x, G.P.y - m.y) < 1.6 + G.P.r) hurtPlayer(rnd(m.dmg[0], m.dmg[1]), m); } return; }
  if (d < 1.7 && m.cd <= 0) { m.cd = m.D.atk * rnd(.9, 1.2); m.spinW = .65; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 1.6, t: 0, life: .65 }); return; }
  if (d > 1.1) { move(m, dx / d * sp * dt, dy / d * sp * dt); m.an = 'move'; separate(m); } else m.an = 'idle';
}
// 삐걱 파수꾼: 날개 휘둘러 쓸기 · 쇠사슬 주먹 줄 내리치기 · 쇠못 꼬투리 부르기 · (성나면) 바람 칼날
function creakerAI(m, dt, d, dx, dy) {
  const P = G.P, rage = m.hp < m.mhp * .5; if (rage && !m.raged) { m.raged = 1; G.cut = { s: '삐걱 파수꾼의 날개가 거꾸로 돌아요!', boss: 1, t: 0, c: '#ffb070' }; sfx('slam'); G.shake = 8; }
  m.sum = (m.sum ?? 12) - dt; m.sw = (m.sw ?? 4) - dt; m.chn = (m.chn ?? 7) - dt; m.bl = (m.bl ?? 2) - dt;
  if (m.sum <= 0) { m.sum = rage ? 14 : 18; for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, x2 = m.x + Math.cos(a) * 2, y2 = m.y + Math.sin(a) * 2; if (walk(G.Wd, x2, y2)) { const n = mkMob('boltpod', x2, y2, 22); n.st = 'chase'; G.mobs.push(n); } }
    G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 2.4, t: 0, life: .5, c: '#c8a070' }); say('삐걱 파수꾼이 쇠못 꼬투리를 불러냈어요!', '#e8c88a', 1); }
  if (rage && m.bl <= 0) { m.bl = 6.5; m.ang = (m.ang || 0) + .4; for (let i = 0; i < 8; i++) { const a = m.ang + i / 8 * TAU; G.areas.push({ k: 'blade', x: m.x, y: m.y, vx: Math.cos(a) * 4.2, vy: Math.sin(a) * 4.2, t: 0, life: 2.3, dmg: rnd(m.dmg[0], m.dmg[1]) * .55, src: m }); } sfx('gust'); }
  if (m.chn <= 0 && d > 2.4 && d < 8.5) { m.chn = rage ? 6.5 : 8.5; const ux = dx / d, uy = dy / d; m.an = 'atk'; m.at = 0; m.hitDone = 1;
    for (let i = 1; i <= 4; i++) { const cx = m.x + ux * i * 1.7, cy = m.y + uy * i * 1.7, w = .8 + i * .16; G.areas.push({ k: 'warn', x: cx, y: cy, r: 1.15, t: 0, life: w });
      later(w, () => { if (m.dead) return; G.fx.push({ k: 'ring', x: cx, y: cy, r: 1.15, t: 0, life: .3, c: '#ffd0a0' }, { k: 'crack', x: cx, y: cy, t: 0, life: .9 }); G.shake = Math.max(G.shake, 4); sfx('slam'); if (hyp(G.P.x - cx, G.P.y - cy) < 1.15 + G.P.r) hurtPlayer(rnd(m.dmg[0], m.dmg[1]) * .8, m); }); }
    return; }
  if (m.sw <= 0 && d < 3.4) { m.sw = rage ? 5 : 7; m.an = 'atk'; m.at = 0; m.hitDone = 0; m.kind = 'sweep'; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 3.1, t: 0, life: .8 }); return; }
  if (d > m.r + 1) { move(m, dx / d * m.spd * (rage ? 1.15 : 1) * dt, dy / d * m.spd * (rage ? 1.15 : 1) * dt); m.an = 'move'; }
  else if (m.cd <= 0) { m.an = 'atk'; m.at = 0; m.hitDone = 0; m.cd = rage ? 1.9 : 2.6; m.kind = 'slam'; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 2.4, t: 0, life: .8 }); }
  else m.an = 'idle';
}
function creakerSweep(m) { const P = G.P, d = hyp(P.x - m.x, P.y - m.y) || 1; G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 3.1, t: 0, life: .4, c: '#f0d8a8' }, { k: 'ring', x: m.x, y: m.y, r: 2.2, t: 0, life: .3, c: '#ffffff' }); G.shake = 7; sfx('gust');
  if (d < 3.1 + P.r) { hurtPlayer(rnd(m.dmg[0], m.dmg[1]) * .9, m); const kx = (P.x - m.x) / d * 2.6, ky = (P.y - m.y) / d * 2.6; for (let i = 0; i < 10; i++) move(P, kx / 10, ky / 10); } }
function ch2Area(a, dt) {
  if (a.k !== 'blade') return ch3Area(a, dt); const P = G.P; a.x += a.vx * dt; a.y += a.vy * dt; a.rot = (a.rot || 0) + dt * 14;
  if (!G.Wd.inb(Math.floor(a.x), Math.floor(a.y))) { a.t = a.life; return 1; }
  if (!P.dead && hyp(P.x - a.x, P.y - a.y) < .5 + P.r && !a.hit) { a.hit = 1; a.t = a.life; G.fx.push({ k: 'pop', x: a.x, y: a.y, t: 0, life: .3, c: '#f0d8a8' }); hurtPlayer(a.dmg, a.src); }
  return 1;
}
function drawBlade(a) { const [ax, ay] = iso(a.x, a.y), Y = ay - 22; x.save(); x.translate(ax, Y); x.rotate(a.rot || 0); x.fillStyle = 'rgba(30,24,18,.25)'; x.restore();
  x.fillStyle = 'rgba(30,30,20,.22)'; x.beginPath(); x.ellipse(ax, ay, 9, 4, 0, 0, TAU); x.fill();
  x.save(); x.translate(ax, Y); x.rotate(a.rot || 0); for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.fillStyle = i % 2 ? '#e8d8b0' : '#c8a878'; x.beginPath(); x.moveTo(0, 0); x.lineTo(14, -3); x.lineTo(15, 3); x.closePath(); x.fill(); x.strokeStyle = '#5a3e24'; x.lineWidth = 1.2; x.stroke(); } x.fillStyle = '#5a4e48'; x.beginPath(); x.arc(0, 0, 3, 0, TAU); x.fill(); x.restore(); }
// 장 넘나들기(바람개비 표지)
const CHAPS = { 1: ['1장 · 민들레 섬', '민들레 마을로 돌아가요', () => 1], 2: ['2장 · 녹슨 풍차 군도', '바람길을 타고 건너가요 (15~25레벨)', P => P.q.q7 && P.q.q7.s === 3], 3: ['3장 · 닻 내린 항구', '바람길을 타고 건너가요 (25~34레벨)', P => P.q.q12 && P.q.q12.s === 3] };
function goChapter(n) { if (demoLock(n)) { openPanel('demo'); return; } const P = G.P; P.ch = n; const S = snap(); PANEL = null; panel.hidden = true; panel.innerHTML = ''; MINI = null; startGame(S); G.trans = { t: 0 }; G.cut = { s: CHAPS[n][0], c: '#ffd166', t: -.5 }; save(); last = performance.now(); }
function chapHtml() { const P = G.P, ch = G.Wd.ch; let h = '';
  for (const n in CHAPS) { const [t, d, ok] = CHAPS[n]; if (+n === ch || !ok(P)) continue; if (demoLock(+n)) { h += `<div class="sk-row"><div class="f"><b>${t}</b><br><small>🔒 스팀 정식판에서 이어져요</small></div></div>`; continue; } h += `<div class="sk-row"><div class="f"><b>${t}</b><br><small>${+n < ch ? '다시 건너가요' : d}</small></div><button class="sk-b${+n > ch ? ' g' : ''}" data-a="chap" data-i="${n}">건너가기</button></div>`; }
  return h ? '<h4 style="margin:10px 0 4px">바람길</h4>' + h : ''; }
function endHtml2() { const P = G.P; return `<div class="sk-bx sk-talk" style="text-align:center"><h3>2장 「녹슨 풍차 군도」 끝</h3><p>삐걱 파수꾼이 쓰러지자 거꾸로 돌던 큰 풍차가 멈칫하더니, 천천히 제 방향으로 돌기 시작했다.</p><p>군도의 풍차들이 하나둘 따라 돈다. 바람은 이제 닻 내린 항구 쪽으로 흘러간다 — 거기엔 묶인 비행선들이 있다.</p><p style="font-size:13px;color:#8a7458">${CLASSES[P.cls].name} ${P.lv}레벨 · 쓰러뜨린 밑것들 ${P.kills}마리 · 플레이 ${Math.round(P.play / 60)}분<br>${demoLock(3) ? '체험판은 여기까지예요. 3장부터는 스팀 정식판에서 이어져요.' : '바람개비 표지(이동)의 「바람길」에서 3장 닻 내린 항구로 건너갈 수 있어요.'}</p><button class="sk-b p" data-a="x">계속 둘러보기</button></div>`; }

/* ---------- 3장 닻 내린 항구 (25~34레벨) · 장 보스 녹슨 비행선 ---------- */
const C3_LV = [[25, 26], [26, 27], [27, 28], [28, 29], [30, 31], [31, 32]];
Object.assign(MOBDEF, {
  saltfluff: { n: '소금 보풀', hp: [14, 7], dmg: [4, 6, 1.1], spd: 1.8, r: .3, sz: 0, xp: [9, 4.5], atk: 1, ai: 'melee', spr: 'saltfluff', desc: '바닷바람에 말라붙은 소금이 엉겨 붙은 보풀이. 따끔따끔 떼로 몰려와요.' },
  barnpod: { n: '따개비 꼬투리', hp: [24, 9], dmg: [5, 8, 1.5], spd: 1.25, r: .32, sz: 1, xp: [13, 5.5], atk: 1.2, ai: 'charge', spr: 'barnpod', desc: '껍질에 따개비가 다닥다닥 붙은 꼬투리. 멀리서 냅다 들이받아요.' },
  gull: { n: '심술 갈매기', hp: [12, 5], dmg: [4, 6, 1], spd: 2.8, r: .28, sz: 0, xp: [10, 4.5], atk: .9, ai: 'dive', fly: 1, spr: 'gull', desc: '묶인 비행선 돛대에 앉아 있다가 떼로 내리꽂는 갈매기.' },
  sailray: { n: '돛가오리', hp: [22, 8], dmg: [5, 9, 1.4], spd: 2.1, r: .36, sz: 1, xp: [12, 5], atk: 1.2, ai: 'dive', fly: 1, spr: 'sailray', desc: '등에 찢어진 돛을 단 하늘 가오리. 바람을 타고 내리꽂아요. 날개가 있어 섬 밖으로 떨어지지 않아요.' },
  crab: { n: '닻집게', hp: [40, 13], dmg: [6, 10, 1.6], spd: 1.25, r: .4, sz: 1, xp: [18, 7], atk: 2.6, ai: 'spin', spr: 'crab', desc: '닻처럼 생긴 큰 집게를 단 게. 가까이 오면 집게를 휘휘 휘둘러요(바닥 표시를 보고 피해요).' },
  barnkeeper: { n: '따개비 둥지지기', hp: [130, 30], dmg: [8, 13, 1.7], spd: 1.05, r: .55, sz: 1, xp: [90, 30], atk: 1.8, ai: 'boss', mini: 1, big: 1, spr: 'barnkeeper', desc: '따개비 껍질을 두른 둥지지기. 선창마다 둥지를 틀고 밧줄 타래를 품고 있어요.' },
  rustship: { n: '녹슨 비행선', hp: [6200, 0], dmg: [52, 72, 0], spd: .85, r: 1.15, sz: 1, xp: [5200, 0], atk: 2.2, ai: 'boss', boss: 1, big: 1, rustship: 1, fly: 1, spr: 'rustship', desc: '항구에 묶여 있던 낡은 비행선. 바람이 멎자 닻줄을 끊고 스스로 떠올라 항구를 내려다보며 포를 쏘아 대요.' },
});
const C3MOB = { sailray: 1, saltfluff: 1, barnpod: 1, gull: 1, crab: 1, barnkeeper: 1 };
Object.assign(GOODS, {
  rope: { n: '밧줄 타래', ic: 'plank', d: '따개비 둥지지기가 품은 굵은 밧줄 타래. 줄다리를 잇는 데 써요', quest: 1 },
  salt: { n: '소금 결정', ic: 'hone', d: '바닷바람이 굳힌 소금 덩어리. 대장장이가 담금질에 써요', quest: 1 },
});
// 3장 장비(24·30레벨 단계): 2장 장비 틀을 한 단계 올린다 · 한 벌 「항구지기」 · 전해진 「닻의 마지막 무게」
const C3NAME = { spear3: ['spear5', '닻줄 창'], spear4: ['spear6', '작살 창'], staff3: ['staff5', '등대지기 지팡이'], staff4: ['staff6', '돛대 지팡이'], sword3: ['sword5', '갈고리 쌍칼'], sword4: ['sword6', '물보라 쌍칼'], xbow3: ['xbow5', '선창 석궁'], xbow4: ['xbow6', '작살 석궁'], hammer3: ['hammer5', '닻 망치'], hammer4: ['hammer6', '큰 닻 망치'], dagger2: ['dagger3', '소금 바람칼'], trapbox2: ['trapbox3', '그물 덫 상자'], gong2: ['gong3', '뱃종'], shield3: ['shield4', '방현재 방패'], bell2: ['bell3', '항구 풍경'], helm3: ['helm5', '항구지기 두건'], helm4: ['helm6', '잠수 투구'], armor3: ['armor5', '항구지기 비옷'], armor4: ['armor6', '따개비 갑옷'], legs3: ['legs5', '선원 바지'], legs4: ['legs6', '닻사슬 다리싸개'], inner2: ['inner3', '소금 먹인 안감'], cloak3: ['cloak4', '돛폭 망토'], glove2: ['glove3', '항구지기 장갑'], belt2: ['belt3', '항구지기 허리띠'], boots2: ['boots3', '갑판 장화'], amu2: ['amu3', '닻 목걸이'], ear2: ['ear3', '진주 귀걸이'], ring3: ['ring5', '따개비 반지'], ring4: ['ring6', '나침 반지'], sail4: ['sail5', '비행선 돛'] };
const C3BASES = C2BASES.map(b => { const [id, n] = C3NAME[b.id], o = { ...b, id, n, lv: b.lv + 12 };
  if (b.dmg) o.dmg = b.dmg.map(v => Math.round(v * 1.45));
  if (b.ac) o.ac = Math.round(b.ac * 1.4); if (b.blk) o.blk = b.blk + 3;
  if (b.fix) { o.fix = {}; for (const k in b.fix) o.fix[k] = Math.round(b.fix[k] * 1.6); }
  if (b.req) { o.req = {}; for (const k in b.req) o.req[k] = b.req[k] + 12; }
  if (b.sail) o.sail = [5.2, b.sail[1]];
  return o; });
BASES.push(...C3BASES); for (const b of C3BASES) BASE[b.id] = b;
SETS.harbor = { n: '항구지기', parts: [['helm5', '항구지기 두건'], ['armor5', '항구지기 비옷'], ['glove3', '항구지기 장갑'], ['belt3', '항구지기 허리띠']], bonus: [[2, [['ac', 10], ['hp', 70]]], [3, [['dmgp', 14], ['res', 14]]], [4, [['aspd', 10], ['lifek', 6], ['find', 30]]]] };
UNIQ.push({ id: 'u_anchor', n: '닻의 마지막 무게', base: 'amu3', story: '녹슨 비행선이 끊고 날아오른 닻줄 끝에 매달려 있던 작은 쇠닻. 걸고 있으면 어떤 바람에도 발이 땅에 붙는다.', fx: [['dmgp', 26], ['hp', 80], ['ac', 14], ['res', 16]], lv: 28 });

Object.assign(QUESTS, {
  q13: { ch: 3, n: '닻돌 항구의 부탁', from: 'chief', goal: '선창의 밑것 20마리 쓰러뜨리기', need: 20,
    talk: ['바람길을 타고 온 이음꾼이로군. 풍차 군도 소식은 갈매기보다 빨리 왔다네.', '여긴 닻돌 항구야. 바람이 멎은 뒤로 비행선이 한 척도 못 떴어. 선창엔 소금 보풀이며 닻집게가 들끓고.', '우선 스무 마리만 치워 주게. 짐꾼들이 선창에 나갈 수 있게.'],
    done: ['선창에 짐수레 소리가 다시 나는구먼. 고맙네.'] },
  q14: { ch: 3, n: '밧줄 다리', from: 'chief', goal: '따개비 둥지지기의 밧줄 타래 4개를 모아 가운데 선창 동쪽 줄다리 잇기', need: 4,
    talk: ['가운데 선창에서 밧줄 나루로 건너가는 줄다리가 있었는데, 녹슨 비행선이 닻줄을 끊고 떠오르던 날 같이 끊어졌어.', '선창마다 따개비 둥지지기가 둥지를 틀고 밧줄 타래를 품고 있다네. 네 타래면 다리를 다시 맬 수 있지.'],
    done: ['줄다리가 다시 걸렸어! 저 너머 밧줄 나루, 따개비 여울… 그리고 녹슨 정박장.', '비행선이 떠 있는 곳일세. 하늘을 잘 보게.'] },
  q15: { ch: 3, n: '집게 쫓기', from: 'sage', goal: '닻집게 12마리 쓰러뜨리기', need: 12,
    talk: ['솔바람이야. 여기까지 따라왔지! 닻집게들 봤어? 원래 끊어진 닻을 주워다 모으던 얌전한 게들이래.', '바람이 멎으니까 집게를 휘두르며 덤벼. 바닥에 둥근 표시가 뜨면 물러나. 열두 마리만 쉬게 해 줘.'],
    done: ['고마워. 바닷바람에서 다시 짠 냄새가 나. 이건 내가 주운 반지야.'] },
  q16: { ch: 3, n: '소금 담금질', from: 'smith', goal: '소금 결정 5개 가져오기', need: 5,
    talk: ['난 소금쇠, 항구 대장장이야. 무쇠랑 풀무 이야기는 들었어.', '바닷소금으로 담금질하면 쇠가 녹슬지 않지. 소금 보풀이랑 따개비 꼬투리가 소금 결정을 달고 다녀. 다섯 개만 부탁해.'],
    done: ['좋아, 이 정도면 한 해 내내 담금질하겠다. 수고비로 축복 받은 숫돌이랑 아교를 줄게.'] },
  q17: { ch: 3, n: '녹슨 정박장의 비행선', from: 'chief', goal: '녹슨 정박장의 녹슨 비행선을 떨어뜨리고 정박장 바람개비 표지에 손 얹기', need: 1,
    talk: ['녹슨 비행선이 정박장 위에 떠서 항구로 오는 바람을 다 막고 있네.', '녀석은 뱃전의 포를 한꺼번에 쏘아 바닥에 둥근 표시를 여러 개 띄우고, 닻을 내리꽂는다네. 갈매기 떼도 불러내지.', '성이 나면 머리 위를 지나가며 줄줄이 폭탄을 떨군다는군. 표시가 줄로 뜨면 옆으로 비켜서게.'],
    done: ['…바람이다! 묶여 있던 비행선들 돛이 부풀고 있어!', '고맙네, 이음꾼. 바람이 항구를 지나 더 높은 쪽으로 흘러가는구먼. 저 위 구름 너머에서 무언가가 바람을 기다리고 있는 것 같아.', '바람개비 표지의 바람길로 4장 거꾸로 숲에 갈 수 있다네.'] },
});
const C3NPC = { chief: '항구지기 닻줄', smith: '대장장이 소금쇠', merchant: '떠돌이 상인 얼레', sage: '이야기꾼 솔바람' };
function qAvail3(id) { const q = G.P.q; if (G.Wd.ch !== 3) return false; if (id === 'q13' || id === 'q15' || id === 'q16') return true; if (id === 'q14') return q.q13 && q.q13.s === 3; if (id === 'q17') return q.q14 && q.q14.s === 3; return false; }
function talk3(id, offer, finish) {
  const P = G.P, q = qid => P.q[qid], btns = []; let lines = null;
  if (id === 'chief') {
    if (!q('q13')) offer('q13'); else if (q('q13').s === 2) finish('q13'); else if (q('q13').s === 1) lines = ['소금 보풀이며 닻집게며 선창마다 들끓네. 스무 마리만 부탁하네.'];
    else if (!q('q14')) offer('q14'); else if (q('q14').s === 2) finish('q14'); else if (q('q14').s === 1) lines = ['밧줄 타래는 선창 둥지의 따개비 둥지지기가 품고 있다네. 네 타래 모아 가운데 선창 동쪽 끊긴 줄다리로 가게.'];
    else if (!q('q17')) offer('q17'); else if (q('q17').s === 2 && P.flags[wpk('녹슨 정박장')]) finish('q17'); else if (q('q17').s === 2) lines = ['비행선을 떨어뜨렸다고?! 정박장 바람개비 표지에 손을 얹어 주게. 바람이 항구로 돌아오게.'];
    else if (q('q17').s === 1) lines = ['녹슨 정박장은 밧줄 나루 너머 따개비 여울 끝일세. 표시가 줄로 뜨면 옆으로, 여러 개 뜨면 틈으로 비켜서게.'];
    else lines = ['비행선들이 다시 뜨기 시작했네. 자네 덕일세, 이음꾼.', '구름 너머로 가는 바람길은… 머지않아 열릴 걸세.']; }
  if (id === 'sage') { if (!q('q15')) offer('q15'); else if (q('q15').s === 2) finish('q15'); else lines = ['비행선은 원래 큰바람을 타고 섬과 섬 사이를 오갔대. 바람이 멎으니 다 묶여 버린 거지.', '감정 안 된 물건이 있으면 보여 줘. 하나에 15G면 봐 줄게.'];
    const n = P.inv.filter(it => !it.g && !it.id).length; btns.push(`<button class="sk-b" data-a="ident" ${n && P.gold >= 15 ? '' : 'disabled'}>감정하기 (${n}개 · 개당 15G)</button>`); }
  if (id === 'smith') { if (!q('q16')) offer('q16'); else if (q('q16').s === 1 && count('salt') >= 5) { lines = ['오, 소금 결정 다섯 개 다 모았구나!']; btns.push(`<button class="sk-b g" data-a="finish" data-q="q16">소금 건네기</button>`); } else if (q('q16').s === 1) lines = ['소금 결정은 소금 보풀이랑 따개비 꼬투리가 달고 다녀. 다섯 개야.']; else lines = ['강화든 옵션 다시 굴리기든 맡겨. 소금물에 담금질한 쇠는 잘 안 깨져.']; btns.push(`<button class="sk-b p" data-a="smith">대장간 열기</button>`); }
  if (id === 'merchant') { lines = ['또 만났네! 항구엔 먼 섬 물건이 많아서 좋아.']; btns.push(`<button class="sk-b p" data-a="shop">사고팔기</button>`); }
  return { lines, btns };
}
function finish3(id) { const P = G.P; if (id === 'q16' && !useGood('salt', 5)) return false;
  const R = { q13: [4200, 900], q14: [5600, 1200], q15: [5000, 1100], q16: [2800, 800], q17: [12000, 3500] }[id]; if (!R) return false;
  P.q[id].s = 3; gainXp(R[0]); P.gold += R[1];
  if (id === 'q13') addInv(makeItem('ear3', 2, 27, { id: 1, st: 0 }));
  if (id === 'q14') addInv(makeItem('boots3', 2, 29, { id: 1, st: 1 }));
  if (id === 'q15') addInv(makeItem('ring6', 2, 29, { id: 1, st: 0 }));
  if (id === 'q16') { addInv(goods('bhone')); addInv(goods('bglue')); }
  if (id === 'q17') { addInv(makeItem('sail5', 2, 34, { id: 1, st: 1 })); addInv(goods('bhone', 2)); addInv(goods('bglue', 2)); }
  return R; }
function track3(id, q) { if (id === 'q13') return '선창 밑것 ' + q.n + '/20'; if (id === 'q14') return '밧줄 타래 ' + Math.min(4, count('rope')) + '/4 → 가운데 선창 동쪽 끊긴 줄다리'; if (id === 'q15') return '닻집게 ' + q.n + '/12'; if (id === 'q16') return '소금 결정 ' + Math.min(5, count('salt')) + '/5'; if (id === 'q17') return '녹슨 정박장의 녹슨 비행선'; return null; }
function spawnCh3() {
  const Wd = G.Wd, L = [...Wd.fi, ...Wd.ci];
  L.forEach((k, i) => { const s = Wd.islands[k], n = i >= 4 ? 5 : 4;
    for (let j = 0; j < n; j++) { const a = j / n * TAU + i * 1.1, d = s.r * .5; let x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d; if (!walk(Wd, x, y)) { x = s.cx; y = s.cy; }
      const kind = pick([['saltfluff'], ['saltfluff', 'barnpod'], ['gull'], ['crab'], ['crab', 'saltfluff'], ['barnpod'], ['sailray'], ['sailray', 'saltfluff']]);
      const pk = j === 0 ? { isl: k, x, y, lv: s.lv, kinds: ['saltfluff', 'barnpod', 'saltfluff'], n: 6, lead: 'barnkeeper', nest: 1, elite: ri(1, ELITE.length) }
        : { isl: k, x, y, lv: s.lv, kinds: kind, n: kind[0] === 'gull' || kind[0] === 'sailray' ? 3 : kind[0] === 'crab' ? ri(2, 3) : ri(3, 5), elite: Math.random() < .25 ? ri(1, ELITE.length) : 0 };
      G.packs.push(pk); spawnPack(pk); } });
  const H = Wd.islands[Wd.hill];
  if (!G.P.flags.rustship) { const pk = { isl: Wd.hill, x: H.cx + 1, y: H.cy - 1, lv: [34, 34], kinds: ['rustship'], n: 1, boss: 1, nest: 1 }; G.packs.push(pk); spawnPack(pk); }
  for (const [ox, oy, kinds] of [[-4, 3, ['crab', 'saltfluff']], [3.5, 3.5, ['barnpod', 'gull']]]) { const pk = { isl: Wd.hill, x: H.cx + ox, y: H.cy + oy, lv: [32, 33], kinds, n: 3 }; G.packs.push(pk); spawnPack(pk); }
}
function ch3Kill(m) { const P = G.P; if (G.Wd.ch !== 3) return;
  if (C3MOB[m.t]) qAdd('q13', 1); if (m.t === 'crab') qAdd('q15', 1);
  if (m.t === 'barnkeeper' && P.q.q14 && P.q.q14.s === 1 && count('rope') + G.drops.filter(d => d.it && d.it.g === 'rope').length < 4) { G.drops.push({ x: m.x + rnd(-.4, .4), y: m.y + rnd(-.4, .4), it: goods('rope'), t: 0 }); say('밧줄 타래를 떨궜어요!', '#ffe08a', 1); }
  if ((m.t === 'saltfluff' || m.t === 'barnpod') && P.q.q16 && P.q.q16.s === 1 && count('salt') + G.drops.filter(d => d.it && d.it.g === 'salt').length < 5 && Math.random() < .2) G.drops.push({ x: m.x + rnd(-.4, .4), y: m.y + rnd(-.4, .4), it: goods('salt'), t: 0 });
}
// 포탄·닻·폭탄이 떨어지는 자리: 바닥 표시 뒤 터짐
function shipBlast(m, cx, cy, r, w, mul, c) { G.areas.push({ k: 'warn', x: cx, y: cy, r, t: 0, life: w });
  later(w, () => { if (m.dead) return; G.fx.push({ k: 'ring', x: cx, y: cy, r, t: 0, life: .35, c: c || '#ffc890' }, { k: 'crack', x: cx, y: cy, t: 0, life: .9 }); for (let i = 0; i < 8; i++) { const a = Math.random() * TAU; G.parts.push({ k: 'puff', x: cx, y: cy, z: 6, vx: Math.cos(a) * rnd(1, 3), vy: Math.sin(a) * rnd(1, 3), vz: rnd(60, 160), t: 0, life: rnd(.4, .8), c: pick(['#5a4e48', '#8a8078', '#ffb070']), s: rnd(2.5, 4.5) }); }
    G.shake = Math.max(G.shake, 4); sfx('slam'); if (!G.P.dead && hyp(G.P.x - cx, G.P.y - cy) < r + G.P.r) hurtPlayer(rnd(m.dmg[0], m.dmg[1]) * mul, m); }); }
// 녹슨 비행선: 포 한꺼번에 쏘기 · 닻 내리꽂기 · 갈매기 부르기 · (성나면) 줄폭탄
function rustshipAI(m, dt, d, dx, dy) {
  const P = G.P, rage = m.hp < m.mhp * .5; if (rage && !m.raged) { m.raged = 1; G.cut = { s: '녹슨 비행선의 풍선이 찢어지며 기울어요!', boss: 1, t: 0, c: '#ffb070' }; sfx('slam'); G.shake = 8; }
  m.sum = (m.sum ?? 10) - dt; m.vol = (m.vol ?? 3) - dt; m.anc = (m.anc ?? 6) - dt; m.bomb = (m.bomb ?? 2) - dt;
  if (m.sum <= 0) { m.sum = rage ? 13 : 17; const ng = G.mobs.filter(o => o.t === 'gull' && !o.dead && hyp(o.x - m.x, o.y - m.y) < 9).length; if (ng < 6) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, x2 = m.x + Math.cos(a) * 2.2, y2 = m.y + Math.sin(a) * 2.2; if (walk(G.Wd, x2, y2)) { const n = mkMob('gull', x2, y2, 32); n.st = 'chase'; G.mobs.push(n); } }
    G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 2.4, t: 0, life: .5, c: '#d8dce4' }); say('녹슨 비행선이 갈매기 떼를 불러냈어요!', '#d8dce4', 1); }
  if (rage && m.bomb <= 0 && d < 9) { m.bomb = 7; const ux = dx / d, uy = dy / d; m.an = 'atk'; m.at = 0; m.hitDone = 1; sfx('gust');
    for (let i = 0; i < 7; i++) shipBlast(m, m.x + ux * (i * 1.5 + 1), m.y + uy * (i * 1.5 + 1), 1.1, .85 + i * .14, .75, '#ff9a60'); return; }
  if (m.vol <= 0 && d < 9) { m.vol = rage ? 4.2 : 5.5; m.an = 'atk'; m.at = 0; m.hitDone = 1; sfx('cone');
    const n = rage ? 6 : 5; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = i === 0 ? 0 : rnd(1.2, 2.8); shipBlast(m, P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, .95, 1 + i * .08, .6); } return; }
  if (m.anc <= 0 && d < 4.2) { m.anc = rage ? 5 : 7; m.an = 'atk'; m.at = 0; m.hitDone = 1; shipBlast(m, P.x, P.y, 2, .95, 1.05, '#e8d8b0'); return; }
  // 떠서 거리를 두고 맴돈다(너무 멀면 다가오고, 너무 가까우면 살짝 물러남)
  const sp = m.spd * (rage ? 1.2 : 1);
  if (d > 4.5) { move(m, dx / d * sp * dt, dy / d * sp * dt); m.an = 'move'; }
  else if (d < 2.2 && m.cd <= 0) { m.an = 'atk'; m.at = 0; m.hitDone = 0; m.cd = rage ? 2 : 2.8; m.kind = 'slam'; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 2.4, t: 0, life: .8 }); }
  else { const s = (m.orb = (m.orb || 1)); move(m, -dy / d * sp * .6 * s * dt, dx / d * sp * .6 * s * dt); if (Math.random() < dt * .25) m.orb = -s; m.an = 'move'; }
}
function ch3Area(a, dt) { return foeArea(a, dt); }
function ch3Goals(Wd, P, goals) { const q = P.q, bq = Wd.bridges[Wd.bq];
  if (q.q14 && q.q14.s === 1) { const i = bq.cells[bq.cells.length >> 1]; goals.push([i % Wd.W + .5, ((i / Wd.W) | 0) + .5]); }
  if (q.q17 && q.q17.s === 1) { const H2 = Wd.islands[Wd.hill]; goals.push([H2.cx, H2.cy]); }
  if (q.q17 && q.q17.s === 2 && !P.flags[wpk('녹슨 정박장')]) goals.push([Wd.wps[2].x, Wd.wps[2].y]); }
function endHtml3() { const P = G.P; return `<div class="sk-bx sk-talk" style="text-align:center"><h3>3장 「닻 내린 항구」 끝</h3><p>녹슨 비행선이 정박장 위로 천천히 내려앉자, 막혀 있던 바람이 한꺼번에 항구로 쏟아져 들어왔다.</p><p>묶여 있던 비행선들의 돛이 부푼다. 바람은 이제 구름 너머 더 높은 곳으로 흘러간다.</p><p style="font-size:13px;color:#8a7458">${CLASSES[P.cls].name} ${P.lv}레벨 · 쓰러뜨린 밑것들 ${P.kills}마리 · 플레이 ${Math.round(P.play / 60)}분<br>바람개비 표지(이동)의 「바람길」에서 4장 거꾸로 숲으로 건너갈 수 있어요.</p><button class="sk-b p" data-a="x">계속 둘러보기</button></div>`; }

/* ---------- 4-3 매일 오는 재미: 날마다 바뀌는 떠돌이 상인 · 비행선 심부름 · 대장간 분해 ---------- */
const hashS = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
// 떠돌이 상인: 같은 날(KST)에는 같은 물건, 자정에 바뀜. 산 물건은 그날 다시 안 나옴. 골드로만 사요.
function makeShop() {
  const P = G.P, d = dayKey(); if (!P.shopD || P.shopD.d !== d) P.shopD = { d, got: [] };
  const R = srand(hashS(d) ^ P.seed ^ (G.Wd.ch * 7919)), keep = Math.random; Math.random = R; LUCK.off = 1;
  const L = [goods('pot'), goods('wpot'), goods('pure'), goods('look')], lv = Math.max(2, P.lv);
  try {
    const roll = (l, f) => { let it; for (let k = 0; k < 6; k++) { it = rollDrop(l, f, P.cls); if (!it.u && !it.set) break; } delete it.u; delete it.set; return it; };
    for (let i = 0; i < 8; i++) { const it = roll(lv, 30); it.id = true; if (it.r > 1) it.r = 1; if (it.st === -1) it.st = 0; it.sk = 'n' + i; L.push(it); }
    // 오늘의 귀한 물건 1개(파란 테 이상, 감정된 채로) · 오늘의 재료 1개
    let sp = roll(lv + 2, 260); for (let k = 0; k < 30 && sp.r !== 2; k++) sp = roll(lv + 2, 260); sp.id = true; if (sp.st === -1) sp.st = 0; sp.sk = 'sp'; sp.today = 1; L.push(sp);
    const m = goods(R() < .5 ? 'bhone' : 'bglue'); m.pr = 300 + lv * 25; m.sk = 'mat'; m.today = 1; L.push(m);
  } finally { Math.random = keep; LUCK.off = 0; }
  return L.filter(it => !it.sk || !P.shopD.got.includes(it.sk)); }
function shopBought(it) { const P = G.P; if (it.sk && P.shopD) P.shopD.got.push(it.sk); }
function shopFresh() { return G.shop && G.shopDay === dayKey() ? G.shop : (G.shopDay = dayKey(), G.shop = makeShop()); }
// 비행선 심부름: 보내 두면 접속을 안 해도 시간이 흘러 재료를 가져와요. 하루 횟수 제한 없음.
const ERRAND_LV = 5;
const ERRANDS = [
  { k: 'near', n: '가까운 섬 장보기', m: 30, d: '차·사탕과 숫돌·아교 조금' },
  { k: 'mid', n: '이웃 군도 짐 나르기', m: 120, d: '골드, 숫돌·아교, 가끔 장비 하나' },
  { k: 'far', n: '먼 하늘 건너 물건 찾기', m: 480, d: '골드 듬뿍, 장비 하나, 축복 숫돌·아교 반반' },
];
const errandLeft = E => Math.max(0, E.t0 + E.m * 6e4 - Date.now());
function errandSend(i) { const P = G.P, E = ERRANDS[i]; if (!E || P.errand || P.lv < ERRAND_LV) return; P.errand = { k: E.k, n: E.n, m: E.m, t0: Date.now(), lv: P.lv }; sfx('gust'); say('비행선이 「' + E.n + '」 심부름을 떠났어요', '#9fe4ff'); save(); }
function errandClaim() { const P = G.P, E = P.errand; if (!E || errandLeft(E) > 0) return; const lv = E.lv, got = [];
  const add = it => { if (!addInv(it)) G.drops.push({ x: P.x + rnd(-.6, .6), y: P.y + rnd(-.6, .6), it, t: 0 }); got.push(it.g ? GOODS[it.g].n + (it.n > 1 ? ' ' + it.n : '') : itemName(it)); };
  const gold = Math.round(lv * (E.k === 'far' ? 160 : E.k === 'mid' ? 55 : 18)); P.gold += gold;
  if (E.k === 'near') { add(goods('pot', 2)); add(goods('wpot', 2)); add(goods(Math.random() < .5 ? 'hone' : 'glue')); }
  if (E.k === 'mid') { add(goods('hone', 2)); add(goods('glue', 2)); if (Math.random() < .5) add(rollDrop(lv, P.find + 80, P.cls)); }
  if (E.k === 'far') { add(goods('hone', 3)); add(goods('glue', 3)); add(goods(Math.random() < .5 ? 'bhone' : 'bglue')); add(rollDrop(lv + 1, P.find + 180, P.cls)); if (endDone(P) && Math.random() < .3) add(goods('chart')); if (P.lv >= BOARD_LV) giveShard({ c: pick(Object.keys(SHARD)), q: Math.random() < .3 ? 2 : 1 }); }
  P.errand = null; sfx('coin'); toast('비행선이 돌아왔어요! ' + gold + 'G · ' + got.join(', ')); save(); }
const fmtLeft = ms => { const m = Math.ceil(ms / 6e4); return m >= 60 ? Math.floor(m / 60) + '시간 ' + (m % 60 ? m % 60 + '분' : '') : m + '분'; };
function errandHtml() { const P = G.P, E = P.errand; let h = '<h4 style="margin:10px 0 4px">비행선 심부름</h4>';
  if (P.lv < ERRAND_LV) return h + `<p class="m" style="font-size:12px">${ERRAND_LV}레벨이 되면 마을 비행선을 심부름 보낼 수 있어요.</p>`;
  if (E) { const left = errandLeft(E); return h + `<div class="sk-row"><div class="f"><b>${tr(E.n)}</b><br><small>${left > 0 ? fmtLeft(left) + ' 뒤에 돌아와요 · 게임을 꺼 둬도 시간은 흘러요' : '돌아왔어요!'}</small></div><button class="sk-b ${left > 0 ? '' : 'g'}" data-a="errc" ${left > 0 ? 'disabled' : ''}>${left > 0 ? '다녀오는 중' : '짐 받기'}</button></div>`; }
  return h + ERRANDS.map((e, i) => `<div class="sk-row"><div class="f"><b>${e.n}</b> <small>${e.m >= 60 ? e.m / 60 + '시간' : e.m + '분'}</small><br><small>${e.d}</small></div><button class="sk-b p" data-a="errs" data-i="${i}">보내기</button></div>`).join('') + '<p class="m" style="font-size:11.5px">한 번에 하나씩 보낼 수 있어요. 횟수 제한은 없어요.</p>'; }
function errandTrack() { const E = G.P.errand; if (!E) return null; const left = errandLeft(E); return ['비행선 심부름', left > 0 ? tr(E.n) + ' · ' + fmtLeft(left) + ' 남음' : '돌아왔어요! 마을 게시판에서 짐 받기']; }
// 대장간 분해: 안 쓰는 장비를 숫돌·아교로 바꿔요(무기 → 숫돌, 나머지 → 아교)
function salvageOf(it) { const b = BASE[it.b]; if (!b || it.g) return null; const n = [1, 1, 2, 3, 3][it.r] + (b.lv >= 18 ? 1 : 0) + (it.en >= 4 ? 1 : 0); return [b.s === 'weapon' ? 'hone' : 'glue', n]; }
function salvage(i) { const P = G.P, it = P.inv[i], s = salvageOf(it); if (!s) return; P.inv.splice(i, 1); addInv(goods(s[0], s[1])); sfx('ench'); toast(itemName(it) + ' → ' + GOODS[s[0]].n + ' ' + s[1] + '개'); save(); }
// 마을 건물 쓰임: 내 집 = 창고(60칸) · 우물 = 마시면 생명·바람 가득 + 2분 동안 맑은 물(생명 천천히 회복)
const STASH_N = 60;
function stashMove(c) { const P = G.P; P.stash = P.stash || [];
  if (c[0] === 'i') { const it = P.inv[+c.slice(1)]; if (!it) return; { const k = stackKey(it), h = it.g ? P.stash.find(x2 => x2.g === it.g) : k && P.stash.find(x2 => !x2.g && stackKey(x2) === k); if (h) { h.n = (h.n || 1) + (it.n || 1); P.inv.splice(P.inv.indexOf(it), 1); sfx('pick'); return; } } if (P.stash.length >= STASH_N) { toast('창고가 가득 찼어요'); return; } P.inv.splice(P.inv.indexOf(it), 1); P.stash.push(it); sfx('pick'); }
  else if (c[0] === 's') { const it = P.stash[+c.slice(1)]; if (!it) return; if (!addInv(it)) { toast('가방이 꽉 차거나 너무 무거워요'); return; } P.stash.splice(P.stash.indexOf(it), 1); sfx('pick'); }
  else if (c === 'lostx') { const n = P.lostX || 0, g = lostXCost(P); if (n >= LOST_XMAX) return; if (P.gold < g) return '금화가 모자라요 (' + g + 'G 필요)'; P.gold -= g; P.lostX = n + 1; sfx('coin'); save(); return '분실물 칸이 ' + lostCap(P) + '칸으로 늘었어요'; }
  else if (c[0] === 'l') { const L = P.lost || [], it = L[+c.slice(1)]; if (!it) return; if (!addInv(it)) { toast('가방이 꽉 차거나 너무 무거워요'); return; } L.splice(L.indexOf(it), 1); sfx('pick'); } }
let STV = 's'; // 창고 오른쪽 칸: s=창고, l=분실물
function stashHtml(X) { const P = G.P, S = P.stash || [];
  return `<div class="sk-bx">${X}<h3>내 집 창고 <small style="font-size:12px;color:#8a7458">누르면 옮겨요 · 장마다 같은 창고</small></h3><div class="sk-two"><div><h4>가방 ${P.inv.length}칸 · 무게 ${bagWeight(P)}/${bagCap(P)}</h4><div class="sk-grid">${[...Array(Math.max(INV_N, P.inv.length))].map((_, i) => cell(P.inv[i], 'i' + i)).join('')}</div></div><div><h4><button class="sk-b${STV === 's' ? ' p' : ''}" data-a="stv" data-v="s" style="margin:0;padding:4px 10px;font-size:12px">창고 ${S.length}/${STASH_N}</button> <button class="sk-b${STV === 'l' ? ' p' : ''}" data-a="stv" data-v="l" style="margin:0;padding:4px 10px;font-size:12px">분실물 ${(P.lost || []).length}/${lostCap(P)}</button></h4>${STV === 'l' ? `<p style="font-size:11px;color:#8a7458;margin:0 0 4px">땅에 오래 남은 물건이 여기로 와요. 누르면 가방으로 · 넘치면 낮은 등급부터 재료로 바뀌어요</p>${(P.lostX || 0) < LOST_XMAX ? `<button class="sk-b g" data-a="lostx" style="margin:0 0 6px;padding:4px 10px;font-size:12px">칸 +${LOST_STEP} 늘리기 · ${lostXCost(P)}G (지금 ${P.gold}G)</button>` : ''}<div class="sk-grid">${[...Array(lostCap(P))].map((_, i) => cell((P.lost || [])[i], 'l' + i)).join('')}</div>` : `<div class="sk-grid">${[...Array(STASH_N)].map((_, i) => cell(S[i], 's' + i)).join('')}</div>`}</div></div>${TOAST}</div>`; }
function drinkWell() { const P = G.P; P.hp = P.mhp; P.wind = P.mwind; P.buf.well = 120; G.fx.push({ k: 'aura', x: P.x, y: P.y, t: 0, life: .6, c: '#9fe4ff' }, { k: 'ring', x: P.x, y: P.y, r: 1.4, t: 0, life: .4, c: '#bfe8ff' }); sfx('lvl'); say('시원한 우물물! 생명·바람이 가득 차고, 2분 동안 생명이 천천히 차올라요', '#9fe4ff', 1); }
function townNear(P, Wd) { if (Wd.stashAt && hyp(P.x - Wd.stashAt[0], P.y - Wd.stashAt[1]) < 1.6) return { k: 'stash', label: '내 집 창고 열기' }; if (Wd.wellAt && hyp(P.x - Wd.wellAt[0], P.y - Wd.wellAt[1]) < 1.5) return { k: 'well', label: '우물물 마시기' }; return null; }

/* ---------- 4~7장: 같은 틀로 만드는 장들 (거꾸로 숲 · 번개 둥지 · 가라앉는 옛 도읍 · 첫바람 언덕) ---------- */
const CHX = {
  4: { n: '거꾸로 숲', town: '뿌리내림 마을', kind: 'grove', hkind: 'grove2', q0: 18,
    npc: { chief: '숲지기 겨우살이', smith: '대장장이 옹이', merchant: '떠돌이 상인 얼레', sage: '이야기꾼 솔바람' },
    isl: ['이끼 비탈', '거꾸로 덤불', '매달린 숲', '반딧불 골'], ci: ['넝쿨 나루', '뿌리 벼랑'], hill: '고목 밑동',
    F: [[34, 24, 8], [36, 60, 8.5], [56, 42, 9], [76, 22, 8]], C: [[94, 50, 8.5], [112, 28, 8]], H: [132, 50, 9.8],
    lv: [[34, 35], [35, 36], [36, 37], [37, 38], [39, 40], [40, 41]], hlv: [42, 43], blv: 44,
    m: { a: 'mossfluff', b: 'thornpod', c: 'mothbird', d: 'rootling', k: 'rootkeeper', boss: 'oldtree' },
    mn: { a: '이끼 보풀', b: '가시 꼬투리', c: '나방새', d: '뿌리 덩이', k: '뿌리 둥지지기', boss: '뒤집힌 고목' },
    md: { a: '거꾸로 자란 숲 밑에서 이끼가 뭉쳐 생긴 보풀이.', b: '가시 덩굴이 감긴 꼬투리. 냅다 들이받아요.', c: '빛나는 가루를 흘리며 날아드는 나방 닮은 새.', d: '뿌리째 뽑혀 걸어 다니는 흙덩이. 가까이 오면 팔을 휘둘러요(바닥 표시를 보고 피해요).', k: '뿌리로 둥지를 엮은 둥지지기. 질긴 덩굴을 품고 있어요.', boss: '섬 밑면에 거꾸로 매달려 자라던 고목. 바람이 멎자 뿌리를 하늘로 뻗고 땅으로 걸어 나왔어요.' },
    bg: ['vine', '질긴 덩굴', '덩굴 다리'], sg: ['sap', '굳은 수액'], gm: 2.0, tier: ['뿌리', '고목'], set: ['grove', '숲지기'], uq: ['u_oldheart', '고목의 나이테', '뒤집힌 고목의 가장 안쪽 나이테. 귀에 대면 천 년 동안 거꾸로 분 바람 소리가 난다.'],
    tint: ['rgba(30,70,40,.5)', 'rgba(170,255,140,.55)'], boss: { hp: 9000, dmg: [93, 123], spd: .9, pat: { line: 7, volley: 6, sweep: 6, summon: 18, blades: 0 }, rage: { blades: 6 }, col: '#9aff6a', sum: 'rootling' },
    q: ['숲 밑 밑것 20마리 쓰러뜨리기', '뿌리 둥지지기의 질긴 덩굴 4개로 반딧불 골 동쪽 덩굴 다리 잇기', '뿌리 덩이 12마리 쓰러뜨리기', '굳은 수액 5개 가져오기', '고목 밑동의 뒤집힌 고목을 쓰러뜨리고 바람개비 표지에 손 얹기'],
    qn: ['뿌리내림 마을의 부탁', '덩굴 다리', '걷는 뿌리', '수액 담금질', '고목 밑동의 뒤집힌 고목'],
    talk: [['항구에서 바람을 타고 왔다고? 여긴 섬 밑면에 매달려 자란 거꾸로 숲일세.', '바람이 멎자 숲이 제멋대로 자라서 밑것이 들끓어. 스무 마리만 치워 주게.'],
      ['반딧불 골 동쪽 덩굴 다리가 끊어졌네. 뿌리 둥지지기들이 질긴 덩굴을 품고 있어. 네 타래면 다시 엮을 수 있지.'],
      ['솔바람이야. 뿌리 덩이들 봤어? 원래 고목을 받치던 흙인데 바람이 멎자 걸어 다녀. 열두 마리만 쉬게 해 줘.'],
      ['난 옹이, 여기 대장장이야. 이 숲 수액은 굳으면 쇠보다 질기지. 다섯 덩이만 구해 줘. 소금 보풀 대신 이끼 보풀이랑 가시 꼬투리가 달고 다녀.'],
      ['고목 밑동에 뒤집힌 고목이 서 있네. 뿌리를 줄줄이 땅에서 솟구치게 하고, 씨앗을 우박처럼 떨군다더군.', '성이 나면 가시를 사방으로 쏜다니, 가시 사이 틈을 보게.']],
    done: [['숲길에 다시 사람이 다니네. 고맙네.'], ['덩굴 다리가 다시 엮였어! 저 너머 넝쿨 나루, 뿌리 벼랑, 그리고 고목 밑동이야.'], ['고마워. 흙이 다시 제자리를 찾아가.'], ['좋아, 이 정도면 한 해는 담금질하겠어. 수고비야.'], ['…숲이 숨을 쉰다! 거꾸로 매달린 나무들이 바람에 흔들려.', '그런데 바람 끝에서 우르릉 소리가 나네. 번개 둥지 쪽이야.']],
    end: ['4장 「거꾸로 숲」 끝', '뒤집힌 고목이 쓰러지자 하늘로 뻗었던 뿌리가 천천히 땅속으로 돌아갔다.', '숲 사이로 바람이 다시 분다. 바람은 먹구름이 낀 번개 둥지로 흘러간다.'] },
  5: { n: '번개 둥지', town: '피뢰침 마을', kind: 'storm', hkind: 'storm2', q0: 23,
    npc: { chief: '등대지기 우레', smith: '대장장이 벼락쇠', merchant: '떠돌이 상인 얼레', sage: '이야기꾼 솔바람' },
    isl: ['먹구름 턱', '천둥 바위', '번쩍 들', '비구름 골'], ci: ['피뢰침 나루', '벼락 맞은 등성이'], hill: '고래 둥지',
    F: [[36, 28, 8], [34, 58, 8.5], [58, 44, 9], [74, 64, 8]], C: [[92, 28, 8.5], [112, 52, 8]], H: [132, 30, 10],
    lv: [[43, 44], [44, 45], [45, 46], [46, 47], [48, 49], [49, 50]], hlv: [50, 51], blv: 52,
    m: { a: 'stormfluff', b: 'sparkpod', c: 'stormbird', d: 'stormling', k: 'stormkeeper', boss: 'whale' },
    mn: { a: '먹구름 보풀', b: '불꽃 꼬투리', c: '번개새', d: '번개 덩이', k: '번개 둥지지기', boss: '구름 고래' },
    md: { a: '먹구름이 뭉쳐 생긴 보풀이. 찌릿찌릿해요.', b: '번개를 머금은 꼬투리. 멀리서 냅다 들이받아요.', c: '먹구름 사이를 가르며 내리꽂는 새.', d: '번개 맞은 바위가 걸어 다니는 덩이. 가까이 오면 팔을 휘둘러요.', k: '번개 바위로 둥지를 튼 둥지지기. 번개 돌을 품고 있어요.', boss: '섬과 섬 사이를 헤엄치던 구름 고래. 바람이 멎자 번개를 삼키며 둥지를 지키고 있어요.' },
    bg: ['boltstone', '번개 돌', '번개 바위 다리'], sg: ['ozone', '번개 가루'], gm: 2.6, tier: ['먹구름', '번개'], set: ['storm', '등대지기'], uq: ['u_whalebell', '고래의 울림', '구름 고래가 마지막으로 낸 울음을 담은 작은 종. 흔들면 멀리서 천둥이 대답한다.'],
    tint: ['rgba(120,130,200,.3)', 'rgba(255,240,120,.6)'], boss: { hp: 13000, dmg: [126, 165], spd: .85, fly: 1, pat: { volley: 4.5, line: 7, summon: 15 }, rage: { cage: 8 }, col: '#fff27a', sum: 'stormbird' },
    q: ['번개 둥지 밑것 20마리 쓰러뜨리기', '번개 둥지지기의 번개 돌 4개로 번쩍 들 동쪽 바위 다리 잇기', '번개 덩이 12마리 쓰러뜨리기', '번개 가루 5개 가져오기', '고래 둥지의 구름 고래를 쓰러뜨리고 바람개비 표지에 손 얹기'],
    qn: ['피뢰침 마을의 부탁', '번개 바위 다리', '찌릿한 덩이', '번개 담금질', '고래 둥지의 구름 고래'],
    talk: [['숲을 지나왔다고? 여긴 번개 둥지, 먹구름이 걷히질 않는 곳이야.', '번개 맞은 밑것들이 들끓어. 스무 마리만 부탁해.'],
      ['번쩍 들 동쪽 바위 다리가 번개에 끊겼어. 번개 둥지지기들이 번개 돌을 품고 있지. 네 개면 다시 이을 수 있어.'],
      ['솔바람이야. 번개 덩이들은 원래 등대 돌이었대. 열두 마리만 쉬게 해 줘.'],
      ['난 벼락쇠. 번개 가루로 담금질하면 칼날이 빛을 머금지. 다섯 줌만 부탁해. 먹구름 보풀이랑 불꽃 꼬투리가 달고 다녀.'],
      ['고래 둥지 위에 구름 고래가 떠 있어. 번개를 여기저기 내리꽂고, 입으로 번개 줄기를 뿜지.', '성이 나면 네 둘레를 번개로 둘러싸. 그땐 한가운데에 서 있어야 해.']],
    done: [['등대 불빛이 다시 보이네. 고마워.'], ['바위 다리가 이어졌어! 저 너머 피뢰침 나루, 벼락 맞은 등성이, 그리고 고래 둥지야.'], ['고마워. 등대 돌들이 다시 잠들었어.'], ['좋아, 칼날이 빛을 머금겠는걸. 수고비야.'], ['…먹구름이 걷힌다! 고래가 다시 바람을 타고 헤엄쳐 가.', '바람이 흘러가는 쪽은… 구름에 잠긴 옛 도읍이야.']],
    end: ['5장 「번개 둥지」 끝', '구름 고래가 번개를 다 뱉어 내자 먹구름이 걷히고, 고래는 바람을 타고 멀리 헤엄쳐 갔다.', '바람은 이제 구름에 반쯤 잠긴 옛 도읍으로 흘러간다.'] },
  6: { n: '가라앉는 옛 도읍', town: '종탑 마을', kind: 'ruin', hkind: 'ruin2', q0: 28,
    npc: { chief: '종지기 늙은 돌쇠', smith: '대장장이 주춧돌', merchant: '떠돌이 상인 얼레', sage: '이야기꾼 솔바람' },
    isl: ['무너진 장터', '잠긴 골목', '옛 궁 뜰', '부서진 성벽'], ci: ['돌다리 나루', '빈 성문 앞'], hill: '빈 성',
    F: [[34, 30, 8], [38, 56, 8.5], [56, 40, 9], [74, 22, 8]], C: [[94, 48, 8.5], [112, 26, 8]], H: [132, 48, 10],
    lv: [[51, 52], [52, 53], [53, 54], [54, 55], [55, 56], [56, 57]], hlv: [57, 58], blv: 59,
    m: { a: 'dustfluff', b: 'stonepod', c: 'ashbird', d: 'stoneguard', k: 'stonekeeper', boss: 'gatekeeper' },
    mn: { a: '먼지 보풀', b: '돌 꼬투리', c: '잿빛새', d: '돌 병정', k: '돌 둥지지기', boss: '돌 문지기' },
    md: { a: '옛 도읍의 먼지가 뭉친 보풀이.', b: '돌처럼 단단한 꼬투리. 냅다 들이받아요.', c: '무너진 지붕에 사는 잿빛 새.', d: '빈 성을 지키던 돌 병정. 가까이 오면 주먹을 휘둘러요.', k: '무너진 돌로 둥지를 튼 둥지지기. 다듬은 돌을 품고 있어요.', boss: '빈 성의 문을 지키는 거대한 돌 문지기. 아무도 들어오지 못하게 하라는 마지막 명령을 아직 지키고 있어요.' },
    bg: ['cutstone', '다듬은 돌', '무너진 돌다리'], sg: ['oldiron', '옛 쇳조각'], gm: 3.2, tier: ['옛 도읍', '돌성'], set: ['ruin', '성지기'], uq: ['u_gatekey', '빈 성의 열쇠', '돌 문지기의 가슴에 박혀 있던 열쇠. 어느 문에 꽂아도 맞지 않지만, 쥐면 등이 곧게 펴진다.'],
    tint: ['rgba(150,140,120,.55)', 'rgba(110,100,90,.55)'], boss: { hp: 18000, dmg: [160, 210], spd: .95, pat: { sweep: 5, line: 6, summon: 20, volley: 0 }, rage: { volley: 4, blades: 7 }, col: '#ffb03a', sum: 'stoneguard' },
    q: ['옛 도읍 밑것 20마리 쓰러뜨리기', '돌 둥지지기의 다듬은 돌 4개로 옛 궁 뜰 동쪽 돌다리 잇기', '돌 병정 12마리 쓰러뜨리기', '옛 쇳조각 5개 가져오기', '빈 성의 돌 문지기를 쓰러뜨리고 바람개비 표지에 손 얹기'],
    qn: ['종탑 마을의 부탁', '무너진 돌다리', '잠들지 못한 병정', '옛 쇠 녹이기', '빈 성의 돌 문지기'],
    talk: [['번개 둥지를 지나왔다고? 여긴 구름에 반쯤 잠긴 옛 도읍일세. 날마다 조금씩 가라앉고 있어.', '빈 골목마다 밑것이 들끓네. 스무 마리만 부탁하네.'],
      ['옛 궁 뜰 동쪽 돌다리가 무너졌네. 돌 둥지지기들이 다듬은 돌을 품고 있어. 네 개면 다시 놓을 수 있지.'],
      ['솔바람이야. 돌 병정들은 아직도 옛 임금의 명령을 지키고 있대. 열두 마리만 쉬게 해 줘.'],
      ['난 주춧돌. 옛 도읍의 쇠는 지금 쇠보다 좋아. 다섯 조각만 모아 줘. 먼지 보풀이랑 돌 꼬투리가 물고 다녀.'],
      ['빈 성 앞에 돌 문지기가 서 있네. 팔을 휘둘러 둘레를 쓸고, 땅을 줄줄이 갈라 놓지.', '성이 나면 돌덩이가 하늘에서 쏟아지고 돌 조각이 사방으로 튄다네.']],
    done: [['골목에 다시 등불이 켜지네. 고맙네.'], ['돌다리가 다시 놓였어! 저 너머 돌다리 나루, 빈 성문 앞, 그리고 빈 성이야.'], ['고마워. 병정들이 드디어 쉬어.'], ['좋은 쇠야. 수고비로 받아.'], ['…도읍이 멈췄어! 더는 가라앉지 않아.', '그런데 성 안 벽에 그림이 있었네. 첫바람 언덕 꼭대기에 선 사람… 첫 이음꾼이야.']],
    end: ['6장 「가라앉는 옛 도읍」 끝', '돌 문지기가 무너지자 빈 성이 가라앉기를 멈추었다.', '성 안 벽화에는 첫바람 언덕 꼭대기에 홀로 선 사람이 그려져 있었다. 옛날, 처음으로 섬과 섬을 이었다는 첫 이음꾼.'] },
  7: { n: '첫바람 언덕', town: '마지막 쉼터', kind: 'gale', hkind: 'gale2', q0: 33,
    npc: { chief: '쉼터지기 하늘', smith: '대장장이 바람쇠', merchant: '떠돌이 상인 얼레', sage: '이야기꾼 솔바람' },
    isl: ['바람 멎은 비탈', '하얀 풀밭', '고요한 등성이', '구름 바다 끝'], ci: ['하늘 나루', '마지막 오르막'], hill: '첫바람 언덕 꼭대기',
    F: [[36, 26, 8], [36, 58, 8.5], [56, 42, 9], [74, 62, 8]], C: [[94, 30, 8.5], [114, 50, 8]], H: [134, 32, 10.5],
    lv: [[58, 59], [59, 60], [60, 61], [61, 62], [62, 63], [63, 64]], hlv: [64, 65], blv: 66,
    m: { a: 'galefluff', b: 'galepod', c: 'galebird', d: 'galeling', k: 'galekeeper', boss: 'windlord' },
    mn: { a: '고요 보풀', b: '바람 꼬투리', c: '하늘새', d: '바람 덩이', k: '바람 둥지지기', boss: '첫 이음꾼 하늬' },
    md: { a: '바람이 멎은 언덕에 쌓인 흰 보풀이.', b: '갇힌 바람을 머금은 꼬투리. 냅다 들이받아요.', c: '마지막 바람을 쫓는 하늘새.', d: '굳어 버린 바람 덩이. 가까이 오면 팔을 휘둘러요.', k: '갇힌 바람으로 둥지를 튼 둥지지기. 바람 매듭을 품고 있어요.', boss: '옛날 처음으로 섬과 섬을 이었던 첫 이음꾼. 섬들이 서로 멀어질까 두려워 큰바람을 언덕 꼭대기에 가두었어요.' },
    bg: ['windknot', '바람 매듭', '바람 다리'], sg: ['skysilk', '하늘 실'], gm: 3.8, tier: ['첫바람', '하늘끝'], set: ['gale', '이음꾼'], uq: ['u_firstwind', '첫바람', '첫 이음꾼이 가두었던 바람 한 줌. 손을 펴면 처음 섬과 섬이 이어지던 날의 소리가 들린다.'],
    tint: ['rgba(225,235,250,.6)', 'rgba(255,255,255,.6)'], boss: { hp: 26000, dmg: [198, 261], spd: 1, fly: 1, pat: { line: 5, volley: 4, blades: 5, summon: 14 }, rage: { cage: 7 }, col: '#9fe4ff', sum: 'galebird', final: 1 },
    q: ['첫바람 언덕 밑것 20마리 쓰러뜨리기', '바람 둥지지기의 바람 매듭 4개로 고요한 등성이 동쪽 바람 다리 잇기', '바람 덩이 12마리 쓰러뜨리기', '하늘 실 5개 가져오기', '언덕 꼭대기의 첫 이음꾼을 막고 바람개비 표지에 손 얹기'],
    qn: ['마지막 쉼터의 부탁', '바람 다리', '굳은 바람', '하늘 실 꼬기', '첫바람 언덕 꼭대기'],
    talk: [['여기까지 왔구나, 이음꾼. 여긴 첫바람 언덕, 큰바람이 처음 불던 곳이야. 지금은 바람 한 점 없지.', '굳은 바람 밑것들이 길을 막고 있어. 스무 마리만 치워 줘.'],
      ['고요한 등성이 동쪽 바람 다리가 끊어졌어. 바람 둥지지기들이 바람 매듭을 품고 있지. 네 개면 다시 묶을 수 있어.'],
      ['솔바람이야. 여기까지 같이 왔네. 바람 덩이들은… 꼭대기에서 흘러내린 바람이 굳은 거래. 열두 마리만 풀어 줘.'],
      ['난 바람쇠. 하늘 실로 꼰 끈은 끊어지지 않아. 다섯 가닥만 모아 줘. 고요 보풀이랑 바람 꼬투리가 감고 다녀.'],
      ['꼭대기에 누군가 있어. 벽화 속 그 사람, 첫 이음꾼이야. 큰바람을 가둔 게… 그 사람이었어.', '섬들이 멀어질까 봐 바람을 가뒀대. 그런데 바람이 멎으니 섬들이 가라앉고 있어. 막아야 해.']],
    done: [['길이 열렸어. 고마워.'], ['바람 다리가 묶였어! 하늘 나루, 마지막 오르막… 그리고 꼭대기야.'], ['고마워. 굳은 바람이 다시 흘러가.'], ['좋아, 이걸로 끊어지지 않는 끈을 꼬아 둘게. 수고비야.'], ['…바람이다. 큰바람이 다시 분다!', '첫 이음꾼은 웃으며 바람 속으로 흩어졌어. "이제 네가 이어 줘."']],
    end: ['「끊어진 하늘」 끝', '첫 이음꾼이 가두었던 큰바람이 언덕 꼭대기에서 터져 나와 세상을 한 바퀴 돌았다. 가라앉던 섬들이 하나둘 떠오른다.', '끊어졌던 다리 끝마다 바람이 분다. 이제 섬과 섬을 잇는 건 당신이다.'] },
};
const MOBCOL = {}, SET_TIERS = [];
// 밑것 정의(3장 값을 장마다 키움)
for (const ch of [4, 5, 6, 7]) { const C = CHX[ch], f = 1 + .22 * (ch - 3), g = 1 + .18 * (ch - 3), M = C.m, N = C.mn, D = C.md;
  Object.assign(MOBDEF, {
    [M.a]: { n: N.a, hp: [14 * f, 7 * g], dmg: [4 * f, 6 * f, 1.1 * g], spd: 1.8, r: .3, sz: 0, xp: [9 * f, 4.5 * g], atk: 1, ai: 'melee', spr: M.a, desc: D.a },
    [M.b]: { n: N.b, hp: [24 * f, 9 * g], dmg: [5 * f, 8 * f, 1.5 * g], spd: 1.25, r: .32, sz: 1, xp: [13 * f, 5.5 * g], atk: 1.2, ai: 'charge', spr: M.b, desc: D.b },
    [M.c]: { n: N.c, hp: [12 * f, 5 * g], dmg: [4 * f, 6 * f, 1 * g], spd: 2.8, r: .28, sz: 0, xp: [10 * f, 4.5 * g], atk: .9, ai: 'dive', fly: 1, spr: M.c, desc: D.c },
    [M.d]: { n: N.d, hp: [42 * f, 14 * g], dmg: [6 * f, 10 * f, 1.6 * g], spd: 1.2, r: .42, sz: 1, xp: [19 * f, 7 * g], atk: 2.6, ai: 'spin', spr: M.d, desc: D.d },
    [M.k]: { n: N.k, hp: [140 * f, 32 * g], dmg: [8 * f, 13 * f, 1.7 * g], spd: 1.05, r: .55, sz: 1, xp: [95 * f, 32 * g], atk: 1.8, ai: 'boss', mini: 1, big: 1, spr: M.k, desc: D.k },
    [M.boss]: { n: N.boss, hp: [C.boss.hp, 0], dmg: [C.boss.dmg[0], C.boss.dmg[1], 0], spd: C.boss.spd, r: 1.15, sz: 1, xp: [C.boss.hp * .9, 0], atk: 2.2, ai: 'boss', boss: 1, big: 1, chboss: ch, fly: C.boss.fly, spr: M.boss, desc: D.boss } });
  GOODS[C.bg[0]] = { n: C.bg[1], ic: 'plank', d: N.k + '가 품은 ' + C.bg[1] + '. ' + C.bg[2] + '를 잇는 데 써요', quest: 1 };
  GOODS[C.sg[0]] = { n: C.sg[1], ic: 'hone', d: '대장장이가 담금질에 쓰는 ' + C.sg[1], quest: 1 };
  // 장비: 2장 장비 틀을 장마다 한 단계씩 올림
  const off = { 4: 24, 5: 34, 6: 42, 7: 48 }[ch], acm = { 4: 1.8, 5: 2.2, 6: 2.6, 7: 3 }[ch], fxm = { 4: 2.1, 5: 2.6, 6: 3.1, 7: 3.6 }[ch], last = s => s.split(' ').pop();
  const L = C2BASES.map(b => { const o = { ...b, id: 'c' + ch + b.id, n: (b.lv <= 14 ? C.tier[0] : C.tier[1]) + ' ' + last(b.n), lv: b.lv + off };
    if (b.dmg) o.dmg = b.dmg.map(v => Math.round(v * C.gm)); if (b.ac) o.ac = Math.round(b.ac * acm); if (b.blk) o.blk = b.blk + ch;
    if (b.fix) { o.fix = {}; for (const k in b.fix) o.fix[k] = Math.round(b.fix[k] * fxm); } if (b.req) { o.req = {}; for (const k in b.req) o.req[k] = b.req[k] + off; }
    if (b.sail) o.sail = [5.2 + (ch - 3) * .4, b.sail[1]]; return o; });
  BASES.push(...L); for (const b of L) BASE[b.id] = b;
  const sp = ['helm3', 'armor3', 'glove2', 'belt2'].map(id => ['c' + ch + id, C.set[1] + ' ' + last(BASE['c' + ch + id].n)]); for (const [id, n] of sp) BASE[id].n = n;
  const k2 = ch - 3; SETS[C.set[0]] = { n: C.set[1], parts: sp, bonus: [[2, [['ac', 10 + 4 * k2], ['hp', 70 + 30 * k2]]], [3, [['dmgp', 14 + 4 * k2], ['res', 14 + 3 * k2]]], [4, [['aspd', 10 + 2 * k2], ['lifek', 6 + 2 * k2], ['find', 30 + 5 * k2]]]] };
  SET_TIERS.push([BASE['c' + ch + 'helm3'].lv + 2, C.set[0]]);
  UNIQ.push({ id: C.uq[0], n: C.uq[1], base: 'c' + ch + 'amu2', story: C.uq[2], fx: [['dmgp', 26 + 6 * k2], ['hp', 80 + 40 * k2], ['ac', 14 + 6 * k2], ['res', 16 + 4 * k2]], lv: BASE['c' + ch + 'amu2'].lv + 2 });
  // 의뢰
  const ids = [0, 1, 2, 3, 4].map(i => 'q' + (C.q0 + i)); C.qid = ids; const from = ['chief', 'chief', 'sage', 'smith', 'chief'], need = [20, 4, 12, 5, 1];
  ids.forEach((id, i) => QUESTS[id] = { ch, n: C.qn[i], from: from[i], goal: C.q[i], need: need[i], talk: C.talk[i], done: C.done[i] });
  for (const k of ['a', 'b', 'c', 'd', 'k', 'boss']) MOBCOL[M[k]] = { 4: ['#5a8a3a', '#a8e070', '#4a3420'], 5: ['#4a4a7a', '#fff27a', '#c8d0ff'], 6: ['#a09a8a', '#6a6258', '#d8cfb8'], 7: ['#e8f0ff', '#9fe4ff', '#ffffff'] }[ch]; }
const CXM = ch => CHX[ch] && CHX[ch].m;
function qAvailX(id) { const q = G.P.q, ch = G.Wd.ch, C = CHX[ch]; if (!C || qCh(id) !== ch) return false; const I = C.qid, i = I.indexOf(id); if (i === 0 || i === 2 || i === 3) return true; if (i === 1) return q[I[0]] && q[I[0]].s === 3; if (i === 4) return q[I[1]] && q[I[1]].s === 3; return false; }
function talkX(id, offer, finish) {
  const P = G.P, ch = G.Wd.ch, C = CHX[ch], I = C.qid, q = qid => P.q[qid], btns = []; let lines = null; const wp = wpk(C.hill);
  if (ch === 8) { lines = { chief: ['떠도는 섬엔 의뢰가 없어. 저 끝 ' + C.hill + '의 우두머리만 쓰러뜨리면 보물이 쏟아지지.'], sage: ['섬들이 다시 떠오르면서 길 잃은 섬도 생겼대. 이런 섬엔 오래 머물지 마.'], smith: ['떠도는 섬에서도 망치는 들고 다니지.'], merchant: ['어디든 따라가는 게 내 장사야!'] }[id];
    if (id === 'smith') btns.push(`<button class="sk-b p" data-a="smith">대장간 열기</button>`); if (id === 'merchant') btns.push(`<button class="sk-b p" data-a="shop">사고팔기</button>`); return { lines, btns }; }
  if (id === 'chief') {
    if (!q(I[0])) offer(I[0]); else if (q(I[0]).s === 2) finish(I[0]); else if (q(I[0]).s === 1) lines = ['밑것들이 아직 들끓네. 스무 마리만 부탁하네.'];
    else if (!q(I[1])) offer(I[1]); else if (q(I[1]).s === 2) finish(I[1]); else if (q(I[1]).s === 1) lines = [C.bg[1] + '는 ' + C.mn.k + '가 품고 있어. 네 개 모아 ' + C.isl[2] + ' 동쪽 끊긴 ' + C.bg[2] + '로 가게.'];
    else if (!q(I[4])) offer(I[4]); else if (q(I[4]).s === 2 && P.flags[wp]) finish(I[4]); else if (q(I[4]).s === 2) lines = [C.hill + ' 바람개비 표지에 손을 얹어 주게. 바람이 돌아오게.'];
    else if (q(I[4]).s === 1) lines = [C.hill + '은(는) ' + C.ci[0] + ' 너머 ' + C.ci[1] + ' 끝에 있어. 바닥 표시를 잘 보게.'];
    else lines = ch === 7 ? ['큰바람이 다시 분다. 이제 섬과 섬을 잇는 건 자네야, 이음꾼.'] : ['바람이 돌아왔네. 자네 덕일세.', '다음 장으로 가는 바람길이 열렸어. 바람개비 표지에서 건너가 보게.']; }
  if (id === 'sage') { if (!q(I[2])) offer(I[2]); else if (q(I[2]).s === 2) finish(I[2]); else lines = ch === 7 && P.flags[C.m.boss] ? ['첫 이음꾼도 처음엔 너처럼 다리를 고치며 다녔대. 이 이야기는 내가 오래오래 전할게.'] : ['바람은 원래 세상을 한 바퀴 돌며 섬마다 숨을 불어넣었대.', '감정 안 된 물건이 있으면 보여 줘. 하나에 15G야.'];
    const n = P.inv.filter(it => !it.g && !it.id).length; btns.push(`<button class="sk-b" data-a="ident" ${n && P.gold >= 15 ? '' : 'disabled'}>감정하기 (${n}개 · 개당 15G)</button>`); }
  if (id === 'smith') { if (!q(I[3])) offer(I[3]); else if (q(I[3]).s === 1 && count(C.sg[0]) >= 5) { lines = [C.sg[1] + ' 다섯 개 다 모았구나!']; btns.push(`<button class="sk-b g" data-a="finish" data-q="${I[3]}">건네기</button>`); } else if (q(I[3]).s === 1) lines = [C.sg[1] + '는 ' + C.mn.a + '랑 ' + C.mn.b + '가 달고 다녀. 다섯 개야.']; else lines = ['강화든 옵션 다시 굴리기든 분해든 맡겨.']; btns.push(`<button class="sk-b p" data-a="smith">대장간 열기</button>`); }
  if (id === 'merchant') { lines = ['또 만났네! 바람길 따라 여기까지 왔지.']; btns.push(`<button class="sk-b p" data-a="shop">사고팔기</button>`); }
  return { lines, btns };
}
function finishX(id) { const P = G.P, ch = qCh(id), C = CHX[ch], i = C.qid.indexOf(id); if (i === 3 && !useGood(C.sg[0], 5)) return false;
  const m = Math.pow(1.3, ch - 4), R = [[5000, 1500], [6500, 2000], [6000, 1800], [3500, 1200], [11000, 5000]][i].map(v => Math.round(v * m)); P.q[id].s = 3; gainXp(R[0]); P.gold += R[1]; if (id === 'q37') skyRankEnd(P.diff || 0);
  const L = C.lv[3][1] + 2, c = 'c' + ch;
  if (i === 0) addInv(makeItem(c + ({ 4: 'ear2', 5: 'inner2', 6: 'legs3', 7: 'cloak3' }[ch] || 'ear2'), 2, L, { id: 1, st: 0 })); if (i === 1) addInv(makeItem(c + 'boots2', 2, L + 1, { id: 1, st: 1 })); if (i === 2) addInv(makeItem(c + 'ring4', 2, L + 1, { id: 1, st: 0 }));
  if (i === 3) { addInv(goods('bhone')); addInv(goods('bglue')); } if (i === 4) { if (ch === 7) addInv(goods('chart', 2)); addInv(makeItem(c + 'sail4', 2, C.blv, { id: 1, st: 1 })); addInv(goods('bhone', 2)); addInv(goods('bglue', 2)); }
  return R; }
function trackX(id, q) { const ch = qCh(id), C = CHX[ch]; if (!C) return null; const i = C.qid.indexOf(id);
  return [C.n + ' 밑것 ' + q.n + '/20', C.bg[1] + ' ' + Math.min(4, count(C.bg[0])) + '/4 → ' + C.isl[2] + ' 동쪽 끊긴 다리', C.mn.d + ' ' + q.n + '/12', C.sg[1] + ' ' + Math.min(5, count(C.sg[0])) + '/5', C.hill + '의 ' + C.mn.boss][i]; }
function spawnChX() { if (G.Wd.ch === 8 && G.P.roam && G.P.roam.tw) return twSpawn(); const Wd = G.Wd, C = CHX[Wd.ch], M = C.m, L = [...Wd.fi, ...Wd.ci]; for (const k in M) lazyImg(M[k]);
  L.forEach((k, i) => { const s = Wd.islands[k], n = i >= 4 ? 5 : 4;
    for (let j = 0; j < n; j++) { const a = j / n * TAU + i * 1.1, d = s.r * .5; let x = s.cx + Math.cos(a) * d, y = s.cy + Math.sin(a) * d; if (!walk(Wd, x, y)) { x = s.cx; y = s.cy; }
      const kind = pick([[M.a], [M.a, M.b], [M.c], [M.d], [M.d, M.a], [M.b]]);
      const pk = j === 0 ? { isl: k, x, y, lv: s.lv, kinds: [M.a, M.b, M.a], n: 6, lead: M.k, nest: 1, elite: ri(1, ELITE.length) }
        : { isl: k, x, y, lv: s.lv, kinds: kind, n: kind[0] === M.c ? 3 : kind[0] === M.d ? ri(2, 3) : ri(3, 5), elite: Math.random() < .28 ? ri(1, ELITE.length) : 0 };
      G.packs.push(pk); spawnPack(pk); } });
  const H = Wd.islands[Wd.hill];
  if (Wd.ch === 8 ? !G.P.roam.boss : !G.P.flags[M.boss]) { const pk = { isl: Wd.hill, x: H.cx + 1, y: H.cy - 1, lv: [C.blv, C.blv], kinds: [M.boss], n: 1, boss: 1, nest: 1 }; G.packs.push(pk); spawnPack(pk); if (Wd.ch === 8) for (const m of pk.mobs) roamBossScale(m); }
  for (const [ox, oy, kinds] of [[-4, 3, [M.d, M.a]], [3.5, 3.5, [M.b, M.c]]]) { const pk = { isl: Wd.hill, x: H.cx + ox, y: H.cy + oy, lv: C.hlv, kinds, n: 3 }; G.packs.push(pk); spawnPack(pk); } }
function chXKill(m) { const P = G.P, ch = G.Wd.ch, C = CHX[ch]; if (!C) return; if (ch === 8) return G.P.roam.tw ? twKill(m) : roamKill(m); const M = C.m, I = C.qid;
  if ([M.a, M.b, M.c, M.d, M.k].includes(m.t)) qAdd(I[0], 1); if (m.t === M.d) qAdd(I[2], 1);
  if (m.t === M.k && P.q[I[1]] && P.q[I[1]].s === 1 && count(C.bg[0]) + G.drops.filter(d => d.it && d.it.g === C.bg[0]).length < 4) { G.drops.push({ x: m.x + rnd(-.4, .4), y: m.y + rnd(-.4, .4), it: goods(C.bg[0]), t: 0 }); say(C.bg[1] + '을(를) 떨궜어요!', '#ffe08a', 1); }
  if ((m.t === M.a || m.t === M.b) && P.q[I[3]] && P.q[I[3]].s === 1 && count(C.sg[0]) + G.drops.filter(d => d.it && d.it.g === C.sg[0]).length < 5 && Math.random() < .2) G.drops.push({ x: m.x + rnd(-.4, .4), y: m.y + rnd(-.4, .4), it: goods(C.sg[0]), t: 0 });
  if (m.D.chboss) { P.flags[M.boss] = 1; if (P.q[I[4]] && P.q[I[4]].s === 1) qSet(I[4], 2); G.shake = 14; G.flash = .4; say(C.mn.boss + '을(를) 쓰러뜨렸어요! ' + C.hill + ' 바람개비 표지에 손을 얹어 보세요.', '#ffd166'); } }
function chXDrops(m, put) { const ch = m.D.chboss, C = CHX[ch]; put(chUniq(ch, C.blv)); const sp = pick(SETS[C.set[0]].parts); put(makeItem(sp[0], 4, C.blv, { set: C.set[0] })); put(goods('bhone')); put(goods('bglue')); }
// 장 보스: 장마다 고른 공격 묶음(줄 솟구치기·여기저기 떨구기·둘레 쓸기·부르기·사방 칼날·둘러싸기)
function chXBossAI(m, dt, d, dx, dy) { const ch = m.D.chboss, C = CHX[ch], B = C.boss, P = G.P, rage = m.hp < m.mhp * .5, sp2 = rage ? 1.35 : 1;
  if (rage && !m.raged) { m.raged = 1; G.cut = { s: C.mn.boss + '이(가) 성이 났어요!', boss: 1, t: 0, c: B.col }; sfx('slam'); G.shake = 8; }
  const pat = Object.assign({}, B.pat, rage ? B.rage : {}), T = m.T || (m.T = {}); for (const k in pat) if (pat[k]) T[k] = (T[k] ?? pat[k] * .5) - dt * sp2;
  const go = k => pat[k] && T[k] <= 0 && (T[k] = pat[k] * rnd(.85, 1.15), 1);
  if (go('summon')) { const ng = G.mobs.filter(o => o.t === B.sum && !o.dead && hyp(o.x - m.x, o.y - m.y) < 9).length; if (ng < 5) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, x2 = m.x + Math.cos(a) * 2.2, y2 = m.y + Math.sin(a) * 2.2; if (walk(G.Wd, x2, y2)) { const n = mkMob(B.sum, x2, y2, C.hlv[1]); n.st = 'chase'; G.mobs.push(n); } }
    G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 2.4, t: 0, life: .5, c: B.col }); say(`${C.mn.boss}이(가) ${MOBDEF[B.sum].n}을(를) 불러냈어요!`, B.col, 1); }
  if (d < 10 && go('cage')) { m.an = 'atk'; m.at = 0; m.hitDone = 1; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; shipBlast(m, P.x + Math.cos(a) * 2.3, P.y + Math.sin(a) * 2.3, 1.05, 1.1, .8, B.col); } say('둘레가 막혀요! 한가운데에 서 있어요', B.col, 1); return; }
  if (go('blades')) { m.ang = (m.ang || 0) + .4; for (let i = 0; i < 8; i++) { const a = m.ang + i / 8 * TAU; G.areas.push({ k: 'blade', x: m.x, y: m.y, vx: Math.cos(a) * 4.4, vy: Math.sin(a) * 4.4, t: 0, life: 2.3, dmg: rnd(m.dmg[0], m.dmg[1]) * .5, src: m }); } sfx('gust'); }
  if (d < 9 && go('volley')) { m.an = 'atk'; m.at = 0; m.hitDone = 1; sfx('cone'); const n = rage ? 7 : 5; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = i === 0 ? 0 : rnd(1.2, 3); shipBlast(m, P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, .95, 1 + i * .08, .6, B.col); } return; }
  if (d > 1.5 && d < 9 && go('line')) { const ux = dx / d, uy = dy / d; m.an = 'atk'; m.at = 0; m.hitDone = 1; sfx('slam'); for (let i = 0; i < 7; i++) shipBlast(m, m.x + ux * (i * 1.4 + 1.2), m.y + uy * (i * 1.4 + 1.2), 1.05, .8 + i * .12, .75, B.col); return; }
  if (d < 3.4 && go('sweep')) { m.an = 'atk'; m.at = 0; m.hitDone = 0; m.kind = 'sweep'; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 3.1, t: 0, life: .8 }); return; }
  const sp = m.spd * (rage ? 1.15 : 1);
  if (B.fly) { if (d > 4.5) { move(m, dx / d * sp * dt, dy / d * sp * dt); m.an = 'move'; } else if (d < 2.2 && m.cd <= 0) { m.an = 'atk'; m.at = 0; m.hitDone = 0; m.cd = rage ? 2 : 2.8; m.kind = 'slam'; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 2.4, t: 0, life: .8 }); } else { const s = (m.orb = (m.orb || 1)); move(m, -dy / d * sp * .6 * s * dt, dx / d * sp * .6 * s * dt); if (Math.random() < dt * .25) m.orb = -s; m.an = 'move'; } return; }
  if (d > m.r + 1) { move(m, dx / d * sp * dt, dy / d * sp * dt); m.an = 'move'; }
  else if (m.cd <= 0) { m.an = 'atk'; m.at = 0; m.hitDone = 0; m.cd = rage ? 1.9 : 2.6; m.kind = 'slam'; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 2.4, t: 0, life: .8 }); }
  else m.an = 'idle'; }
function chXGoals(Wd, P, goals) { if (Wd.ch === 8 && P.roam.tw) return twGoals(goals); if (Wd.ch === 8) { if (!P.roam.boss) { const H2 = Wd.islands[Wd.hill]; goals.push([H2.cx, H2.cy]); } return; } const C = CHX[Wd.ch], I = C.qid, q = P.q, bq = Wd.bridges[Wd.bq];
  if (q[I[1]] && q[I[1]].s === 1) { const i = bq.cells[bq.cells.length >> 1]; goals.push([i % Wd.W + .5, ((i / Wd.W) | 0) + .5]); }
  if (q[I[4]] && q[I[4]].s === 1) { const H2 = Wd.islands[Wd.hill]; goals.push([H2.cx, H2.cy]); }
  if (q[I[4]] && q[I[4]].s === 2 && !P.flags[wpk(C.hill)]) goals.push([Wd.wps[2].x, Wd.wps[2].y]); }
function endHtmlX() { const P = G.P, C = CHX[G.Wd.ch], last = G.Wd.ch === 7;
  return `<div class="sk-bx sk-talk" style="text-align:center"><h3>${C.end[0]}</h3><p>${C.end[1]}</p><p>${C.end[2]}</p><p style="font-size:13px;color:#8a7458">${CLASSES[P.cls].name} ${P.lv}레벨 · 쓰러뜨린 밑것들 ${P.kills}마리 · 플레이 ${Math.round(P.play / 60)}분<br>${last ? '끝까지 함께해 줘서 고마워요! 이제 바람개비 표지에서 난이도 「먹구름」과 떠도는 섬(항로 지도 2장을 드렸어요)을 열 수 있어요.' : '바람개비 표지(이동)의 「바람길」에서 ' + (G.Wd.ch + 1) + '장 ' + CHX[G.Wd.ch + 1].n + '(으)로 건너갈 수 있어요.'}</p><button class="sk-b p" data-a="x">계속 둘러보기</button></div>`; }
// 바람길 줄: 앞 장 보스 의뢰를 끝내면 다음 장이 열림
CHAPS[4] = ['4장 · 거꾸로 숲', '바람길을 타고 건너가요 (34~44레벨)', P => P.q.q17 && P.q.q17.s === 3];
CHAPS[5] = ['5장 · 번개 둥지', '바람길을 타고 건너가요 (43~52레벨)', P => P.q.q22 && P.q.q22.s === 3];
CHAPS[6] = ['6장 · 가라앉는 옛 도읍', '바람길을 타고 건너가요 (51~59레벨)', P => P.q.q27 && P.q.q27.s === 3];
CHAPS[7] = ['7장 · 첫바람 언덕', '바람길을 타고 건너가요 (58~66레벨)', P => P.q.q32 && P.q.q32.s === 3];

/* ---------- 엔딩 뒤: 난이도 먹구름·폭풍 + 떠도는 섬(항로 지도로 여는 반복 사냥터) ---------- */
// 난이도: 7장 엔딩 뒤 먹구름, 먹구름에서 첫 이음꾼을 쓰러뜨리면 폭풍. 적이 세지는 만큼 경험치·골드·장비 레벨·좋은 물건 확률이 오른다.
const DIFFT = [
  { n: '보통', hp: 1, dmg: 1, lv: 0, xp: 1, gold: 1, ilv: 0, find: 0, c: '#ece6d6' },
  { n: '먹구름', hp: 2.4, dmg: 1.7, lv: 8, xp: 2, gold: 1.8, ilv: 8, find: 70, c: '#9fb4d8' },
  { n: '폭풍', hp: 5, dmg: 2.6, lv: 16, xp: 3.5, gold: 2.8, ilv: 16, find: 150, c: '#c9a8ff' },
  // 2026-11-15 BK: 6단계로 늘림. 각 난이도에서 엔딩(7장 보스)을 깨면 다음 단계가 열린다.
  { n: '천둥', hp: 9, dmg: 3.6, lv: 24, xp: 5, gold: 3.8, ilv: 24, find: 230, c: '#ffe27a' },
  { n: '회오리', hp: 15, dmg: 4.8, lv: 32, xp: 7, gold: 5, ilv: 32, find: 320, c: '#7ae0c8' },
  { n: '큰바람', hp: 24, dmg: 6.2, lv: 40, xp: 9.5, gold: 6.5, ilv: 40, find: 420, c: '#ff8a6a' } ];
const dT = () => DIFFT[(G && G.P && !(G.P.roam && G.P.roam.wk && G.Wd && G.Wd.ch === 8) && G.P.diff) || 0]; /* 이번 주 굴은 난이도와 상관없이 모두 같은 세기 */
const endDone = P => P.q.q37 && P.q.q37.s === 3;
// 엔딩을 깬 가장 높은 난이도(-1 = 아직). 예전 저장(엔딩·stormok)도 그대로 인정
const dClr = P => Math.max(P.flags.dclr != null ? P.flags.dclr : -1, endDone(P) ? 0 : -1, P.flags.stormok ? 1 : -1);
const diffOk = (P, i) => i <= dClr(P) + 1 && i < DIFFT.length;
function setDiff(i) { const P = G.P; if (!diffOk(P, i) || (P.diff || 0) === i) return; P.diff = i; const ch = G.Wd.ch; goChapter(ch); G.cut = { s: '난이도 ' + DIFFT[i].n, c: DIFFT[i].c, t: 0 }; say('난이도가 「' + DIFFT[i].n + '」(으)로 바뀌었어요. 밑것들이 새로 깨어났어요.', DIFFT[i].c); }
GOODS.chart = { n: '항로 지도', ic: 'plank', d: '바람개비 표지에서 펼치면 떠도는 섬 하나로 가는 바람길이 열려요. 섬은 갈 때마다 달라요' };
// 떠도는 섬: 4~7장 중 한 곳의 땅·밑것을 빌려 오고, 내 레벨에 맞춰 세지는 섬. 의뢰는 없고 우두머리를 쓰러뜨리면 보물 상자.
function roamSetup(R) { const S = CHX[R.src], L = R.lv;
  CHX[8] = Object.assign({}, S, { src: R.src, n: '떠도는 섬', town: '떠도는 섬 나루터', roam: 1, qid: [], q0: 0,
    isl: S.isl.map(n => '떠도는 ' + n), ci: S.ci.map(n => '떠도는 ' + n), hill: '떠도는 ' + S.hill,
    lv: S.lv.map((_, i) => [L + (i >> 1), L + 1 + (i >> 1)]), hlv: [L + 3, L + 4], blv: L + 5 });
  CHAPS[8] = ['떠도는 섬 · ' + S.n, '', () => false];
  if (R.dg) { CHX[8].n = '어둠 굴'; CHX[8].town = `어둠 굴 ${R.tw}층 입구`; CHAPS[8] = [R.wk ? `이번 주 굴 깊이 ${R.dd || 1} · ${R.tw}층` : `어둠 굴 깊이 ${R.dd || 1} · ${R.tw}층`, '', () => false]; }
  else if (R.tw) { CHX[8].n = '끝없는 바람탑'; CHX[8].town = `바람탑 ${R.tw}층 나루터`; CHAPS[8] = [`끝없는 바람탑 · ${R.tw}층`, '', () => false]; } }
function roamOpen() { const P = G.P; if (!endDone(P) || !useGood('chart', 1)) return; const src = 4 + Math.floor(Math.random() * 4);
  P.roam = { src, seed: (Math.random() * 1e9) | 0, lv: Math.max(P.lv, CHX[src].lv[0][0]), boss: 0, from: G.Wd.ch === 8 ? (P.roam && P.roam.from) || 7 : G.Wd.ch };
  roamSetup(P.roam); goChapter(8); say('항로 지도를 펼쳤어요. 「' + CHX[src].n + '」을(를) 닮은 떠도는 섬이에요.', '#9fe4ff'); }
function roamBossScale(m) { const R = G.P.roam, C = CHX[R.src]; if (!R || !m.D.chboss) return; const k = 1 + Math.max(0, CHX[8].blv - C.blv) * .06; m.hp = m.mhp = Math.round(m.mhp * k); m.dmg = m.dmg.map(v => v * (1 + Math.max(0, CHX[8].blv - C.blv) * .04)); m.lv = CHX[8].blv; }
function roamKill(m) { const P = G.P, R = P.roam; if (!R || !m.D.chboss || R.boss) return; R.boss = 1; const rb = P.flags.rb = (P.flags.rb || []).concat(); rb[P.diff || 0] = (rb[P.diff || 0] || 0) + 1; P.flags.rb = rb; G.shake = 14; G.flash = .4;
  const put = it => G.drops.push({ x: m.x + rnd(-1, 1), y: m.y + rnd(-1, 1), it, t: 0 }), T = dT(), lv = CHX[8].blv + T.ilv;
  for (let i = 0; i < 3 + (P.diff || 0); i++) put(rollDrop(lv, P.find + 200 + T.find, P.cls)); put(goods('bhone')); put(goods('bglue')); if (Math.random() < .6) put(goods('chart'));
  giveShard({ c: pick(Object.keys(SHARD)), q: 3 }); say('떠도는 섬의 ' + m.D.n + '을(를) 쓰러뜨렸어요! 보물이 쏟아졌어요. 바람개비 표지에서 돌아갈 수 있어요.', '#ffd166'); save(); }
function roamHtml() { const P = G.P; if (!endDone(P)) return ''; const n = count('chart'), cur = P.diff || 0;
  let h = '<h4 style="margin:10px 0 4px">난이도</h4><div class="sk-row" style="gap:4px;flex-wrap:wrap">' + DIFFT.map((d, i) => `<button class="sk-b${i === cur ? ' g' : ''}" data-a="diff" data-i="${i}" ${diffOk(P, i) ? '' : 'disabled'} style="width:calc(33% - 8px);margin:2px">${d.n}${diffOk(P, i) ? '' : ' 🔒'}</button>`).join('') + '</div>';
  h += `<p class="m" style="font-size:11.5px">${cur ? DIFFT[cur].n + ': 적 체력 ×' + DIFFT[cur].hp + ', 피해 ×' + DIFFT[cur].dmg + ' · 경험치 ×' + DIFFT[cur].xp + ', 장비 레벨 +' + DIFFT[cur].ilv : '먹구름·폭풍은 적이 세지는 대신 경험치와 장비가 좋아져요.'}${dClr(P) + 1 < DIFFT.length - 1 ? ' 다음 난이도는 지금 열린 가장 높은 난이도에서 엔딩(7장 보스)을 깨면 열려요.' : ''}</p>`;
  h += `<h4 style="margin:10px 0 4px">떠도는 섬</h4><div class="sk-row"><div class="f"><b>항로 지도 펼치기</b><br><small>가진 지도 ${n}장 · 둥지지기·장 보스·먼 심부름이 가끔 줘요</small></div><button class="sk-b g" data-a="roam" ${n ? '' : 'disabled'}>펼치기</button></div>`;
  h += twHtml();
  if (G.Wd.ch === 8) { const f = (P.roam && P.roam.from) || 7; h += `<div class="sk-row"><div class="f"><b>${CHAPS[f][0]}(으)로 돌아가기</b></div><button class="sk-b p" data-a="chap" data-i="${f}">돌아가기</button></div>`; }
  return h; }
// 엔딩 뒤 항로 지도 얻는 곳: 둥지지기 8%, 장 보스 1장, 먼 심부름 30%
function roamDrops(m, put) { const P = G.P; if (!endDone(P) || G.Wd.ch === 8) return; if (m.D.chboss || m.D.mini && Math.random() < .08) put(goods('chart')); if (m.D.chboss === 7) { const d = P.diff || 0; if (d > dClr(P)) { P.flags.dclr = d; if (d === 1) P.flags.stormok = 1; if (DIFFT[d + 1]) { say(`난이도 「${DIFFT[d + 1].n}」이(가) 열렸어요!`, DIFFT[d + 1].c); } } skyRankEnd(d); } }
// 랭킹용 기록(2026-11-15 BK): 엔딩 난이도·시각, 보통 엔딩까지 걸린 플레이 시간. 순위는 서버가 저장 기록에서 뽑는다(skysave → sky_rank)
function skyRankEnd(d) { const P = G.P; if (d === 0 && P.flags.endT == null) P.flags.endT = Math.round(P.play || 0);
  if (P.flags.dmax == null || d > P.flags.dmax) { P.flags.dmax = d; P.flags.dmaxAt = Date.now(); } }

// 일괄 분해(BK 11/16): 가방에서 장비를 여러 개 골라 한 번에 분해한다.
// SALV: null(꺼짐) 또는 고른 물건 uid 의 Set. SALVC: 확인창을 띄운 상태.
// 잠근 장비(it.lk)·재료·물약은 고를 수 없고, 입은 장비는 가방에 없으니 자연히 빠진다.
let SALV = null, SALVC = 0;
function salvOk(it) { return !!(it && !it.g && !it.lk && salvageOf(it)); }
// 빠른 선택에서 빼는 것: 감정 안 된 것(좋은 것일 수 있음)·강화한 것. 직접 누르면 고를 수 있다.
function salvQuick(it) { return salvOk(it) && it.id && !it.en; }
function salvPicked() { return G.P.inv.filter(it => SALV && SALV.has(it.uid) && salvOk(it)); }
function salvGain(list) { const g = {}; for (const it of list) { const s = salvageOf(it); g[s[0]] = (g[s[0]] || 0) + s[1] * (it.n || 1); } return g; }
function salvGainTxt(g) { const t = Object.keys(g).map(k => GOODS[k].n + ' ' + g[k] + '개'); return t.length ? t.join(' · ') : '-'; }
function salvToggle(i) { const it = G.P.inv[i]; if (!it) return;
  if (it.g) { toast('재료·물약은 분해할 수 없어요'); return; }
  if (it.lk) { toast('잠근 장비예요 · 잠금을 풀면 고를 수 있어요'); return; }
  if (!salvOk(it)) return;
  SALVC = 0; if (SALV.has(it.uid)) SALV.delete(it.uid); else SALV.add(it.uid); }
// 빠른 선택 묶음: [이름, 거르는 함수]
function salvGroups(P) { const G2 = RAR.map((r, i) => [r.n + ' 전부', it => it.r === i]);
  G2.push(['못 끼는 장비', it => !!canWear(P, it)]);
  return G2.map(([n, f], i) => { const L = P.inv.filter(it => salvQuick(it) && f(it)); return { n, i, L, all: L.length && L.every(it => SALV.has(it.uid)) }; }).filter(x => x.L.length); }
function salvPick(gi) { const g = salvGroups(G.P).find(x => x.i === gi); if (!g) return; SALVC = 0; for (const it of g.L) g.all ? SALV.delete(it.uid) : SALV.add(it.uid); }
function salvHtml() { const P = G.P, L = salvPicked(), gain = salvGain(L);
  if (SALVC && L.length) { const warn = L.filter(it => it.r >= 2 || it.en || !it.id), show = L.slice(0, 10);
    return `<h4>정말 분해할까요?</h4><p style="font-size:12.5px;margin:2px 0 6px">${L.length}개를 부숴서 <b>${salvGainTxt(gain)}</b>로 바꿔요. <b style="color:#c84a3a">되돌릴 수 없어요.</b></p>`
      + `<div style="font-size:12px;line-height:1.55;background:#fffaf0;border:1px solid #e0cfae;border-radius:8px;padding:4px 8px;max-height:132px;overflow:auto">${show.map(it => `<div style="color:${shade(itemColor(it))}">${esc(itemName(it))}${it.n > 1 ? ' ×' + it.n : ''}</div>`).join('')}${L.length > show.length ? `<div class="m">외 ${L.length - show.length}개</div>` : ''}</div>`
      + (warn.length ? `<p style="color:#c84a3a;font-size:12px;font-weight:700;margin:4px 0">이름난 등급 이상·강화한 것·감정 안 된 것이 ${warn.length}개 들어 있어요</p>` : '')
      + `<div class="sk-acts"><button class="sk-b p" data-a="svgo">${L.length}개 분해하기</button><button class="sk-b" data-a="svback">다시 고르기</button></div>`; }
  const gs = salvGroups(P);
  return `<h4>여러 개 분해 <small style="color:#8a7458">${L.length}개 고름</small></h4><p class="m" style="font-size:11.5px;margin:0 0 4px">가방에서 분해할 장비를 눌러 고르세요. 다시 누르면 빠져요. 입은 장비·잠근 장비는 빠져요.</p>`
    + (gs.length ? `<div class="sk-acts">${gs.map(g => `<button class="sk-b${g.all ? ' g' : ''}" data-a="svq" data-i="${g.i}">${g.all ? '✓ ' : ''}${esc(g.n)} ${g.L.length}</button>`).join('')}</div><p class="m" style="font-size:11px;margin:2px 0 4px">빠른 선택은 감정 안 된 것·강화한 것을 빼요. 그런 건 직접 눌러 고르세요.</p>` : '')
    + `<p style="font-size:12.5px;margin:4px 0">받을 재료: <b>${salvGainTxt(gain)}</b></p>`
    + `<div class="sk-acts"><button class="sk-b p" data-a="svok" ${L.length ? '' : 'disabled'}>분해하기</button>${L.length ? '<button class="sk-b" data-a="svnone">모두 빼기</button>' : ''}<button class="sk-b" data-a="svoff">그만하기</button></div>`; }
function salvDo() { const P = G.P, L = salvPicked(); if (!L.length) return; const gain = salvGain(L);
  P.inv = P.inv.filter(it => !L.includes(it)); for (const k in gain) addInv(goods(k, gain[k]));
  SALV = null; SALVC = 0; SEL = null; sfx('ench'); save(); return L.length + '개 분해 → ' + salvGainTxt(gain); }
// 패널 클릭 처리: 처리했으면 true
function salvAct(a, t) { if (!SALV) return false;
  if (a === 'svq') salvPick(+t.dataset.i); else if (a === 'svnone') { SALV.clear(); SALVC = 0; } else if (a === 'svok') SALVC = 1; else if (a === 'svback') SALVC = 0;
  else if (a === 'svoff') { SALV = null; SALVC = 0; } else if (a === 'svgo') { const m = salvDo(); render(); if (m) toast(m); return true; } else return false;
  render(); return true; }

/* ---------- 2026-11-20 테스터 의견 반영: 장마다 더 어렵게 · 새 밑것(쏘개·터지개·던지개) · 장 보스 전해진 장비 고르게 ---------- */
// 장 난이도: 체력·피해 배율, 공격 간격 배율, 무리당 더 붙는 수, 정예 확률 더하기, 새 밑것으로 바뀔 확률
const CHD = {
  1: { hp: 1, dmg: 1, cd: 1, add: 0, elite: 0, swap: .12 },
  2: { hp: 1.15, dmg: 1.12, cd: .95, add: 0, elite: .04, swap: .2 },
  3: { hp: 1.3, dmg: 1.22, cd: .9, add: 1, elite: .07, swap: .25 },
  4: { hp: 1.45, dmg: 1.32, cd: .86, add: 1, elite: .1, swap: .3 },
  5: { hp: 1.6, dmg: 1.42, cd: .83, add: 1, elite: .12, swap: .32 },
  6: { hp: 1.75, dmg: 1.52, cd: .8, add: 2, elite: .15, swap: .35 },
  7: { hp: 1.9, dmg: 1.62, cd: .78, add: 2, elite: .18, swap: .38 } };
// 지금 장(떠도는 섬은 바탕이 된 장, 엔딩 뒤 높은 난이도에서는 장 난이도를 절반만 얹음)
const curCh = () => { const W = G && G.Wd; if (!W) return 1; return W.ch === 8 ? Math.min(7, (CHX[8] && CHX[8].src) || 7) : Math.min(7, W.ch || 1); };
function chD() { const c = CHD[curCh()], h = G && G.P && dT() !== DIFFT[0] ? .5 : 1; return { hp: 1 + (c.hp - 1) * h, dmg: 1 + (c.dmg - 1) * h, cd: 1 - (1 - c.cd) * h, add: c.add, elite: c.elite, swap: c.swap }; }

// 새 밑것: 장마다 그 장 밑것 그림을 물들여 씀. [바탕 밑것, 이름]
const FOE_SRC = {
  1: { shot: ['seed', '씨앗 쏘개'], bomb: ['fluff', '부푼 보풀이'] },
  2: { shot: ['boltpod', '쇠못 쏘개'], bomb: ['rustfluff', '부푼 녹 보풀'], lob: ['scarecrow', '돌 던지는 허수아비'] },
  3: { shot: ['barnpod', '따개비 쏘개'], bomb: ['saltfluff', '부푼 소금 보풀'], lob: ['crab', '돌 던지는 닻집게'] },
  4: { shot: ['thornpod', '가시 쏘개'], bomb: ['mossfluff', '부푼 이끼 보풀'], lob: ['rootling', '흙 던지는 뿌리 덩이'] },
  5: { shot: ['sparkpod', '불꽃 쏘개'], bomb: ['stormfluff', '부푼 먹구름 보풀'], lob: ['stormling', '번개 던지는 덩이'] },
  6: { shot: ['stonepod', '돌 쏘개'], bomb: ['dustfluff', '부푼 먼지 보풀'], lob: ['stoneguard', '돌 던지는 병정'] },
  7: { shot: ['galepod', '바람 쏘개'], bomb: ['galefluff', '부푼 고요 보풀'], lob: ['galeling', '회오리 던지는 덩이'] } };
const FOE_KIND = {
  shot: { tint: '#ff9a3a', hp: .75, dmg: .9, spd: .95, atk: 2.1, xp: 1.25, desc: '거리를 두고 탄을 쏘아요. 탄이 날아오면 옆으로 비켜요.', hint: '쏘개는 멀리서 탄을 쏴요. 옆으로 비키거나 구르기로 피해요!' },
  bomb: { tint: '#ff4a4a', hp: .6, dmg: 2.2, spd: 1.35, atk: 1, xp: 1.15, desc: '부풀어 오른 채 달려들어 터져요. 빨갛게 깜빡이면 얼른 물러나요.', hint: '부푼 밑것이 빨갛게 깜빡이면 곧 터져요. 먼저 쓰러뜨리거나 물러나요!' },
  lob: { tint: '#7ab0ff', hp: 1, dmg: 1.2, spd: .8, atk: 2.8, xp: 1.3, desc: '멀리서 돌을 던져요. 바닥에 표시가 뜨면 비켜요.', hint: '던지개는 멀리서 돌을 던져요. 바닥 표시를 보고 비켜요!' } };
const FOE_OF = {}; // 장 → [새 밑것 키]
for (const ch in FOE_SRC) { FOE_OF[ch] = [];
  for (const k in FOE_SRC[ch]) { const [src, n] = FOE_SRC[ch][k], B = MOBDEF[src], K = FOE_KIND[k]; if (!B) continue; const id = 'f' + ch + k;
    MOBDEF[id] = { n, hp: [B.hp[0] * K.hp, B.hp[1] * K.hp], dmg: [B.dmg[0] * K.dmg, B.dmg[1] * K.dmg, B.dmg[2] * K.dmg], spd: B.spd * K.spd, r: B.r, sz: B.sz, xp: [B.xp[0] * K.xp, B.xp[1] * K.xp], atk: K.atk, ai: 'f' + k, spr: B.spr, desc: K.desc, tint: K.tint, base: src, fk: k, fch: +ch };
    if (MOBCOL[src]) MOBCOL[id] = MOBCOL[src]; FOE_OF[ch].push(id); } }
// 무리 하나 안에서 바뀔 밑것 고르기(둥지지기·보스·나는 새는 그대로)
function foeSwap(t) { const D = MOBDEF[t]; if (!D || D.big || D.fly || D.fk) return t; const L = FOE_OF[curCh()]; if (!L || !L.length || Math.random() >= chD().swap) return t; return pick(L); }
function foeHint(m) { const P = G.P, k = 'foe_' + m.D.fk; if (!m.D.fk || P.flags[k]) return; P.flags[k] = 1; say(FOE_KIND[m.D.fk].hint, m.D.tint); }
// 장이 올라갈수록 공격이 갈래를 늘림
const foeLv = m => m.D.fch || 1;
function foeShot(m, ang, sp, mul) { G.areas.push({ k: 'bolt', x: m.x + Math.cos(ang) * .4, y: m.y + Math.sin(ang) * .4, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, t: 0, life: 2, dmg: rnd(m.dmg[0], m.dmg[1]) * (mul || 1), src: m, c: m.D.tint }); }
// 쏘개: 4~6칸 거리 유지 · 장 1~2 한 발, 3~4 세 갈래, 5장부터 세 갈래와 세 번 연사를 번갈아
function shotAI(m, dt, d, dx, dy, sp) {
  if (m.aim > 0) { m.aim -= dt; m.an = 'hurt'; if (m.aim <= 0) fireShot(m); return; }
  if (d < 3.2) { move(m, -dx / d * sp * dt, -dy / d * sp * dt); m.an = 'move'; separate(m); return; }
  if (d > 6.2) { move(m, dx / d * sp * dt, dy / d * sp * dt); m.an = 'move'; separate(m); return; }
  if (m.cd <= 0) { m.cd = m.D.atk * rnd(.9, 1.2) * (m.cdm || 1); m.aim = .45; G.fx.push({ k: 'mtele', x: m.x, y: m.y, t: 0, life: .45, c: m.D.tint }); return; }
  m.an = 'idle';
}
function fireShot(m) { const P = G.P, L = foeLv(m), a = Math.atan2(P.y - m.y, P.x - m.x); m.an = 'atk'; m.at = 0; m.hitDone = 1; sfx('cone'); m.n = (m.n || 0) + 1;
  if (L >= 5 && m.n % 2 === 0) { for (let i = 0; i < 3; i++) later(i * .16, () => { if (!m.dead) foeShot(m, Math.atan2(G.P.y - m.y, G.P.x - m.x), 6.4, .8); }); return; }
  if (L >= 3) { for (const o of [-.28, 0, .28]) foeShot(m, a + o, 5.6, .85); return; }
  foeShot(m, a, 5.4, 1); }
// 터지개: 붙으면 0.75초 깜빡이다 터짐(먼저 쓰러뜨리면 안 터짐). 5장부터 터질 때 파편을 흩뿌림
function bombAI(m, dt, d, dx, dy, sp) {
  if (m.fuse > 0) { m.fuse -= dt; m.an = 'hurt'; m.flash = (Math.sin(G.t * 30) > 0) ? .12 : 0; if (m.fuse <= 0) bombBoom(m); return; }
  if (d < 1.25) { m.fuse = .75; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 1.7, t: 0, life: .75 }); sfx('dodge'); return; }
  move(m, dx / d * sp * dt, dy / d * sp * dt); m.an = 'move'; separate(m);
}
function bombBoom(m) { const P = G.P; G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1.7, t: 0, life: .4, c: m.D.tint }, { k: 'crack', x: m.x, y: m.y, t: 0, life: .9 }); G.shake = Math.max(G.shake, 6); sfx('slam');
  for (let i = 0; i < 10; i++) { const a = Math.random() * TAU; G.parts.push({ k: 'puff', x: m.x, y: m.y, z: 6, vx: Math.cos(a) * rnd(1, 3), vy: Math.sin(a) * rnd(1, 3), vz: rnd(60, 160), t: 0, life: rnd(.4, .8), c: pick(['#ff6a4a', '#ffb070', '#5a4e48']), s: rnd(2.5, 4.5) }); }
  if (!P.dead && hyp(P.x - m.x, P.y - m.y) < 1.7 + P.r) hurtPlayer(rnd(m.dmg[0], m.dmg[1]), m);
  if (foeLv(m) >= 5) for (let i = 0; i < 6; i++) foeShot(m, i / 6 * TAU + Math.random() * .5, 3.6, .45);
  m.dead = 1; m.an = 'die'; m.at = 0; m.boom = 1; if (m.pk) { m.pk.dead++; if (m.pk.dead >= m.pk.mobs.length) m.pk.clear = G.t; } }
// 던지개: 4~7칸 거리 유지 · 장 2~3 한 곳, 4~5 두 곳(한 곳은 가는 쪽 앞), 6장부터 세 곳
function lobAI(m, dt, d, dx, dy, sp) {
  if (d < 3.6) { move(m, -dx / d * sp * dt, -dy / d * sp * dt); m.an = 'move'; separate(m); return; }
  if (d > 7.5) { move(m, dx / d * sp * dt, dy / d * sp * dt); m.an = 'move'; separate(m); return; }
  if (m.cd > 0) { m.an = 'idle'; return; }
  const P = G.P, L = foeLv(m), n = L >= 6 ? 3 : L >= 4 ? 2 : 1, [ix, iy] = P.an === 'run' ? dirW(P.dir) : [0, 0];
  m.cd = m.D.atk * rnd(.9, 1.2) * (m.cdm || 1); m.an = 'atk'; m.at = 0; m.hitDone = 1; sfx('gust');
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = i === 0 ? 0 : rnd(1, 2.2), tx = i === 1 ? P.x + ix * 2.2 : P.x + Math.cos(a) * r, ty = i === 1 ? P.y + iy * 2.2 : P.y + Math.sin(a) * r;
    G.areas.push({ k: 'rock', x0: m.x, y0: m.y, x: tx, y: ty, t: 0, life: 1, c: m.D.tint }); shipBlast(m, tx, ty, 1.05, 1, 1, m.D.tint); }
}
function foeAI(m, dt, d, dx, dy, sp) { foeHint(m); const k = m.D.fk; if (k === 'shot') return shotAI(m, dt, d, dx, dy, sp); if (k === 'bomb') return bombAI(m, dt, d, dx, dy, sp); return lobAI(m, dt, d, dx, dy, sp); }
// 새 지역 효과: 탄(bolt)·날아가는 돌(rock, 그림만)
function foeArea(a, dt) {
  if (a.k === 'rock') return 1;
  if (a.k !== 'bolt') return 0; const P = G.P; a.x += a.vx * dt; a.y += a.vy * dt;
  if (!G.Wd.inb(Math.floor(a.x), Math.floor(a.y))) { a.t = a.life; return 1; }
  if (!P.dead && !a.hit && hyp(P.x - a.x, P.y - a.y) < .38 + P.r) { a.hit = 1; a.t = a.life; G.fx.push({ k: 'pop', x: a.x, y: a.y, t: 0, life: .3, c: a.c }); hurtPlayer(a.dmg, a.src); }
  return 1;
}
function drawFoeArea(a) {
  if (a.k === 'bolt') { const [ax, ay] = iso(a.x, a.y), Y = ay - 20, tx = iso(a.x - a.vx * .06, a.y - a.vy * .06);
    x.fillStyle = 'rgba(30,30,20,.22)'; x.beginPath(); x.ellipse(ax, ay, 5, 2.5, 0, 0, TAU); x.fill();
    x.strokeStyle = a.c; x.globalAlpha = .5; x.lineWidth = 4; x.beginPath(); x.moveTo(tx[0], tx[1] - 20); x.lineTo(ax, Y); x.stroke(); x.globalAlpha = 1;
    const g = x.createRadialGradient(ax, Y, 1, ax, Y, 9); g.addColorStop(0, '#fff'); g.addColorStop(.4, a.c); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(ax, Y, 9, 0, TAU); x.fill(); return 1; }
  if (a.k === 'rock') { const k = Math.min(1, a.t / a.life), px = lerp(a.x0, a.x, k), py = lerp(a.y0, a.y, k), [ax, ay] = iso(px, py), Y = ay - 24 - Math.sin(k * Math.PI) * 70;
    if (k >= 1) return 1; x.fillStyle = 'rgba(30,30,20,.2)'; x.beginPath(); x.ellipse(ax, ay, 5, 2.5, 0, 0, TAU); x.fill();
    x.fillStyle = '#6a6258'; x.strokeStyle = a.c; x.lineWidth = 2; x.beginPath(); x.arc(ax, Y, 6, 0, TAU); x.fill(); x.stroke(); return 1; }
  return 0;
}
// 물들인 밑것 그림(한 번 만들어 둠)
const TINTS = {};
function tintedIm(spr, c) { const k = spr + c; if (TINTS[k]) return TINTS[k]; const im = IM[spr]; if (!im || !im.width) return im;
  const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .38; g.fillStyle = c; g.fillRect(0, 0, cv.width, cv.height); return TINTS[k] = cv; }

/* ---------- 전해진 장비: 장마다 목걸이 + 직업 무기 + 방어구 하나 ---------- */
const UQ_MAIN = { warden: 'str', drifter: 'agi', windcaller: 'spi', trapper: 'agi', ringer: 'str' };
const UQ_WCLS = { warden: 'spear', windcaller: 'staff', drifter: 'sword', trapper: 'xbow', ringer: 'hammer' };
// [장, 무기 바탕 끝(장 2: spear4, 장 3: spear6, 4~7: c<장>spear4), 직업별 이름, 무기 이야기, 방어구 바탕, 방어구 이름, 방어구 이야기, 목걸이 전해진 id]
const UQ_CH = [
  [2, w => w + '4', { warden: '방앗간 주인의 창', windcaller: '방앗간 주인의 지팡이', drifter: '방앗간 주인의 쌍칼', trapper: '방앗간 주인의 석궁', ringer: '방앗간 주인의 망치' }, '풍차가 멈추던 날까지 방앗간을 지킨 주인이 벽에 걸어 둔 무기. 손잡이에 밀가루가 아직 배어 있다.', 'legs4', '맷돌 다리싸개', '맷돌을 깎아 무릎에 댄 다리싸개. 무겁지만 한 번 디디면 밀리지 않는다.', 'u_millheart'],
  [3, w => w + '6', { warden: '바다를 건넌 창', windcaller: '바다를 건넌 지팡이', drifter: '바다를 건넌 쌍칼', trapper: '바다를 건넌 석궁', ringer: '바다를 건넌 망치' }, '구름바다를 건너온 뱃사람이 항구에 두고 간 무기. 쥐면 짠 바람 냄새가 난다.', 'cloak4', '물보라 망토', '파도 끝 물보라를 엮어 만든 망토. 젖은 듯 차갑지만 바람을 잘 가른다.', 'u_anchor'],
  [4, w => 'c4' + w + '4', { warden: '천 년 나이테 창', windcaller: '천 년 나이테 지팡이', drifter: '천 년 나이테 쌍칼', trapper: '천 년 나이테 석궁', ringer: '천 년 나이테 망치' }, '뒤집힌 고목의 가장 단단한 가지를 깎은 무기. 휘두를 때마다 나뭇잎 소리가 난다.', 'c4boots2', '뿌리 걸음', '뿌리처럼 땅을 움켜쥐는 장화. 신으면 발밑에서 작은 새싹이 돋는다.', 'u_oldheart'],
  [5, w => 'c5' + w + '4', { warden: '번개 맞은 창', windcaller: '번개 맞은 지팡이', drifter: '번개 맞은 쌍칼', trapper: '번개 맞은 석궁', ringer: '번개 맞은 망치' }, '번개 둥지 꼭대기에서 벼락을 백 번 맞았다는 무기. 끝에서 늘 작은 불꽃이 튄다.', 'c5cloak3', '먹구름 날개', '구름 고래의 지느러미 자락으로 만든 망토. 펄럭일 때마다 먼 천둥소리가 난다.', 'u_whalebell'],
  [6, w => 'c6' + w + '4', { warden: '옛 왕의 창', windcaller: '옛 왕의 지팡이', drifter: '옛 왕의 쌍칼', trapper: '옛 왕의 석궁', ringer: '옛 왕의 망치' }, '가라앉는 옛 도읍의 보물 창고 맨 안쪽에 있던 무기. 이름 새긴 자리는 닳아 읽을 수 없다.', 'c6helm4', '무너진 왕관', '돌 문지기가 지키던 금이 간 왕관. 쓰면 머리가 무겁고 마음은 가벼워진다.', 'u_gatekey'],
  [7, w => 'c7' + w + '4', { warden: '첫바람 창', windcaller: '첫바람 지팡이', drifter: '첫바람 쌍칼', trapper: '첫바람 석궁', ringer: '첫바람 망치' }, '첫 이음꾼이 섬과 섬을 처음 이을 때 들고 있던 무기라고 전해진다. 바람이 먼저 길을 알려 준다.', 'c7armor4', '하늘 실 옷', '하늘 실로 한 올 한 올 짠 옷. 입으면 몸이 바람만큼 가볍다.', 'u_firstwind'] ];
const UQ_POOL = {}; // 장 → { cls → [전해진 id …] }
for (const [ch, wb, wn, ws, ab, an, as, amu] of UQ_CH) { const k = ch - 1, P0 = { amu, w: {}, a: 'u_c' + ch + 'a' };
  for (const cls in UQ_WCLS) { const base = wb(UQ_WCLS[cls]); if (!BASE[base]) continue; const id = 'u_c' + ch + 'w_' + cls;
    UNIQ.push({ id, n: wn[cls], base, story: ws, fx: [['dmgp', 24 + 8 * k], [UQ_MAIN[cls], 3 + 2 * k], ['aspd', 6 + 2 * k], ['crit', 4 + k]], lv: BASE[base].lv + 2 }); P0.w[cls] = id; }
  if (BASE[ab]) UNIQ.push({ id: P0.a, n: an, base: ab, story: as, fx: [['ac', 8 + 6 * k], ['hp', 50 + 35 * k], ['res', 10 + 4 * k], ['bootscloak'.includes(BASE[ab].s) ? 'move' : 'thorn', 'bootscloak'.includes(BASE[ab].s) ? 6 + k : 4 + 2 * k]], lv: BASE[ab].lv + 2 });
  UQ_POOL[ch] = P0; }
function hasUniq(P, id) { const L = [...P.inv, ...Object.values(P.eq), ...(P.stash || []), ...(P.lost || [])]; return L.some(it => it && it.u === id); }
function mkUniq(id, ilv) { const U = UNIQ.find(u => u.id === id); return U ? makeItem(U.base, 3, Math.max(ilv, U.lv), { u: id }) : null; }
// 장 보스 전해진 장비: 목걸이·내 직업 무기·방어구 중 아직 없는 것부터 하나
function chUniq(ch, ilv) { const P = G.P, Q = UQ_POOL[ch]; if (!Q) return null; const L = [Q.amu, Q.w[P.cls], Q.a].filter(id => id && UNIQ.some(u => u.id === id));
  const fresh = L.filter(id => !hasUniq(P, id)); return mkUniq(pick(fresh.length ? fresh : L), ilv); }
// 일반 드롭에서 아주 드물게 전해진 장비(레벨 맞는 것 · 다른 직업 무기는 덜 나옴)
function rollUniq(ilv, cls) { const L = UNIQ.filter(u => !u.gr && u.lv <= ilv + 2 && u.lv >= ilv - 16 && (!BASE[u.base].cls || BASE[u.base].cls === cls || Math.random() < .25) && (BASE[u.base].s !== 'amulet' || Math.random() < .4)); if (!L.length) return null; const U = pick(L); return makeItem(U.base, 3, Math.max(ilv, U.lv), { u: U.id }); }

/* ---------- 처음 60초 안내 (2026-12-05): 새 캐릭터 첫 판에만. 이동 → 공격 → 기술 → 촌장 ---------- */
const TUT = [ // 순서 (2026-12-06): 이동 → 촌장 의뢰 → 싸움 → 기술. 마을에는 적이 없어서 의뢰를 먼저 받고 화살표를 따라가요
  { s: '왼쪽 원을 끌어서 움직여 보세요', pc: '방향키나 땅을 눌러 움직여 보세요', b: null },
  { s: '머리 위에 ! 가 뜬 촌장에게 가 보세요', pc: '머리 위에 ! 가 뜬 촌장에게 가 보세요', b: null },
  { s: '화살표를 따라가서 공격 버튼으로 밑것을 잡아 보세요', pc: '화살표를 따라가서 밑것을 눌러 공격해 보세요', b: 'atk' },
  { s: '기술 버튼도 한 번 눌러 보세요', pc: '숫자 1을 눌러 기술을 써 보세요', b: 's0' },
];
function tutTick() {
  const P = G.P; if (P.flags.tut >= 9 || G.Wd.ch !== 1) return;
  if (P.flags.tut == null) { if (P.lv > 1 || P.kills > 0) { P.flags.tut = 9; return; } P.flags.tut = 0; G.tut0 = [P.x, P.y]; }
  if (!G.tut0) G.tut0 = [P.x, P.y];
  const st = P.flags.tut;
  const done = st === 0 ? hyp(P.x - G.tut0[0], P.y - G.tut0[1]) > 2.5
    : st === 1 ? Object.values(P.q || {}).some(q => q && q.s >= 1)
    : st === 2 ? P.kills > 0
    : Object.values(P.cds || {}).some(v => v > 0) || !P.slots.some(Boolean);
  if (done) { P.flags.tut = st + 1; G.tutT = 0; sfx('lvl');
    if (P.flags.tut >= TUT.length) { P.flags.tut = 9; say('준비 끝! 이제 끊어진 섬을 이어 볼까요', '#ffd166'); } }
}
function tutDraw(cw, ch) {
  const P = G.P; if (!P || P.flags.tut == null || P.flags.tut >= 9 || PANEL || G.Wd.ch !== 1) return;
  if (G.t - (G.fightT || -9) < 1.5 && P.flags.tut !== 2) return; // 싸우는 동안은 싸움터를 가리지 않게
  const T = TUT[P.flags.tut]; if (!T) return; G.tutT = (G.tutT || 0) + 1 / 60;
  const s = TOUCH.on ? T.s : T.pc, k = Math.min(1, G.tutT * 4), bob = Math.sin(G.t * 4) * 3;
  x.save(); x.globalAlpha = k; x.font = '800 15px system-ui'; x.textAlign = 'center';
  const w = x.measureText(s).width + 64, X = cw / 2, Y = ch * .8 + (1 - k) * 20; // 화면 가운데가 아니라 아래쪽(조이스틱과 버튼 사이)
  x.fillStyle = 'rgba(30,24,18,.66)'; rr(X - w / 2, Y - 18, w, 34, 17); x.fill(); x.strokeStyle = '#ffd166'; x.lineWidth = 2; x.stroke();
  x.fillStyle = '#ffd166'; x.fillText((P.flags.tut + 1) + '/' + TUT.length, X - w / 2 + 18, Y + 5); x.fillStyle = '#fff8e8'; x.fillText(s, X + 14, Y + 5);
  // 눌러야 할 버튼 둘레를 반짝
  const b = T.b && TOUCH.on && BTN.find(q => q.k === T.b);
  if (b) { const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = Math.max(b.w, b.h) / 2 + 6 + Math.abs(bob); x.strokeStyle = '#ffd166'; x.lineWidth = 3; x.shadowColor = '#ffd166'; x.shadowBlur = 12; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); }
  x.restore();
}

/* ---------- 첫 길 지표 (2026-12-05 정식 오픈 준비): 새로 시작한 사람이 어디까지 가는지 단계 숫자만 보낸다 ---------- */
// 이 브라우저에서 1레벨 새 캐릭터로 시작한 적이 있을 때만 다음 단계를 센다. 단계마다 한 번만. 이름·기록은 보내지 않는다(functions/api/skyfunnel.js).
let FN_T = 0;
const fnGet = k => { try { return localStorage.getItem('sky_fn_' + k); } catch (e) { return '1'; } };
function fnSend(k) { if (fnGet(k)) return; try { localStorage.setItem('sky_fn_' + k, '1'); } catch (e) { return; }
  if (DEBUG) return; const d = fnGet('day') || '', r = fnGet('src') || 'direct'; // 시작한 날·처음 들어온 경로(사이트 nr_src1)를 같이 보냄 (2026-12-06)
  try { fetch('/api/skyfunnel?k=' + k + '&d=' + encodeURIComponent(d) + '&r=' + encodeURIComponent(r), { method: 'POST', keepalive: true }).catch(() => {}); } catch (e) {} }
const fnDay = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
function fnTick() { if (G.t - FN_T < 1) return; FN_T = G.t; const P = G.P;
  if (!fnGet('start')) { if (G.Wd.ch === 1 && P.lv === 1 && !P.kills) { try { localStorage.setItem('sky_fn_day', fnDay()); localStorage.setItem('sky_fn_src', localStorage.getItem('nr_src1') || 'direct'); } catch (e) {} fnSend('start'); } return; }
  if (P.kills > 0) fnSend('kill');
  if (P.q && Object.values(P.q).some(q => q && q.s >= 1)) fnSend('quest');
  if (P.q && Object.values(P.q).some(q => q && q.s >= 3)) fnSend('qdone');
  if (P.flags.tut === 9) fnSend('tut');
  if (P.lv >= 5) fnSend('lv5');
  if (P.flags.boss) fnSend('boss');
  /* 2026-12-07 BK '중간 이탈 막기': 여정 어디까지 가는지(장·레벨·다 깸), 3일·7일 뒤 복귀 */
  for (let c = 2; c <= 7; c++) if ((P.ch || 1) >= c || G.Wd.ch === c) fnSend('c' + c);
  if (P.lv >= 10) fnSend('lv10'); if (P.lv >= 20) fnSend('lv20'); if (P.flags.windlord) fnSend('clear');
  const d0 = fnGet('day'); if (d0 && d0 < fnDay()) fnSend('ret');
  if (d0) { const gap = (Date.parse(fnDay()) - Date.parse(d0)) / 864e5; if (gap >= 3) fnSend('ret3'); if (gap >= 7) fnSend('ret7'); } }

// 컷인 창: 보스급이 처음 싸움에 들어올 때·화날 때, 내 궁극기 (2026-12-06)
// G.ci = { who: 'boss'|'hero', m, title, sub, col, t, dur } — 보여 주는 동안 hitstop 으로 싸움을 잠깐 멈춘다
function cutIn(o) { G.ci = Object.assign({ t: 0, dur: 1.2 }, o); if (o.freeze) G.hitstop = Math.max(G.hitstop, o.freeze); }
function cutInTick(dt) {
  if (G.ci && G.ci.who === 'bi') biTick(dt); /* 장 보스 등장 장면: 멈춤 중에도 포효·카메라(4zo-look.js) */
  if (G.ci && (G.ci.t += dt) > G.ci.dur) { if (G.ci.who === 'bi') biEnd(G.ci); G.ci = null; }
  if (G.ci) return;
  if (G.t - TOSS.t < .9) return; // 섬 밖으로 날려 보내는 장면을 등장 띠가 덮지 않게 잠깐 미룸
  for (const m of G.mobs) if ((m.D.boss || m.D.mini) && !m.dead && m.st !== 'idle' && !m.introd) { m.introd = 1;
    if (biTry(m)) { G.shake = Math.max(G.shake, 10); G.flash = Math.max(G.flash, .12); sfx('slam'); return; } /* 장 보스 첫 등장: 얼굴·대사 카드(4zo-look.js) */
    cutIn({ who: 'boss', m, title: m.D.n, sub: m.D.boss ? '큰 적이 나타났어요!' : '강한 적이 나타났어요', col: m.D.boss ? '#ff6a4a' : '#c06aff', dur: m.D.boss ? 1.7 : 1.15, freeze: m.D.boss ? 1.3 : .7 });
    G.shake = Math.max(G.shake, m.D.boss ? 12 : 6); G.flash = Math.max(G.flash, .15); sfx('slam'); return; }
  if (G.cut && G.cut.boss && !G.cut.ult) { const m = G.mobs.find(m => (m.D.boss || m.D.mini) && !m.dead && m.st !== 'idle');
    if (m) { cutIn({ who: 'boss', m, title: m.D.n, sub: G.cut.s, col: /^#[0-9a-f]{6}$/i.test(G.cut.c) ? G.cut.c : '#ff6a4a', dur: 1.25, freeze: .55 }); G.cut = null; } }
}

// 가방 편의(BK 12/6): 눌러 보기 전에 좋은지·못 끼는지 보이게, 주우면 바로 끼기, 정리, 한 개 분해.
// 좋고 나쁨은 그 장비로 바꿔 꼈다고 치고 능력을 다시 계산해서(calc) 공격·버티기 점수로 비교한다.
function gearRate(Q) { const d = Q.dmg, avg = (d[0] + d[1] + d[2] + d[3]) / 4;
  const off = avg * (1 + Q.dmgp / 100) * Q.aspd * (1 + Math.min(60, Q.crit) / 100), def = Q.mhp * (1 + Q.ac / 60) * (1 + (Q.res || 0) / 200);
  return off * Math.sqrt(def); }
/* r17: 바람 폭주·사당 힘(funMods)은 G.P에만 붙어서, 비교할 땐 양쪽 다 버프 없는 복사본으로 잰다(폭주 중 ▲가 틀리던 것) */
function gearBase(P) { const Q = { ...P, hp: null, wind: null }; calc(Q); return Q; }
function gearTry(P, it) { const s = slotFor(P, it), Q = { ...P, eq: { ...P.eq, [s]: it }, hp: null, wind: null }; calc(Q); return Q; }
let UPC = new Map(), UPS = ''; // 계산 기억(입은 장비·레벨·직업이 바뀌면 비움)
// 1 = 지금 낀 것보다 좋음 · -1 = 못 낌 · 0 = 그 밖
function gearUp(P, it) { if (!it || it.g || !BASE[it.b]) return 0; if (canWear(P, it)) return -1;
  const sig = P.cls + P.lv + Object.keys(P.eq).map(q => q + (P.eq[q] ? P.eq[q].uid + '.' + P.eq[q].en : '')).join() + JSON.stringify(P.sp) + (P.board ? P.board.length : 0); if (sig !== UPS) { UPS = sig; UPC.clear(); }
  const k = it.uid + '.' + (it.en || 0) + (it.id ? 'i' : ''); if (UPC.has(k)) return UPC.get(k);
  const s = slotFor(P, it), cur = P.eq[s]; let v = 0;
  if (BASE[it.b].s === 'sail') v = 0; else if (!cur) v = 1; else { const a = gearRate(gearTry(P, it)), b = gearRate(gearBase(P)); v = a > b * 1.01 ? 1 : 0; }
  UPC.set(k, v); return v; }
// 바꿔 끼면 무엇이 달라지는지 한 줄
function gearDiff(P, it) { if (!it || it.g || canWear(P, it)) return ''; const Q = gearTry(P, it), L = []; P = gearBase(P);
  const pct = (a, b) => b ? Math.round((a / b - 1) * 100) : 0, dA = gearRate({ ...Q, mhp: 1, ac: 0, res: 0 }), dB = gearRate({ ...P, mhp: 1, ac: 0, res: 0 });
  const add = (n, v, u) => { if (v) L.push(`<b style="color:${v > 0 ? '#2e8a3e' : '#c84a3a'}">${n} ${v > 0 ? '+' : ''}${v}${u || ''}</b>`); };
  add('공격', pct(dA, dB), '%'); add('체력', Q.mhp - P.mhp); add('방어', Q.ac - P.ac); add('바람', Q.mwind - P.mwind);
  return L.length ? '<p style="font-size:12.5px;margin:2px 4px 4px">바꿔 끼면: ' + L.join(' · ') + '</p>' : '<p class="m" style="font-size:12px;margin:2px 4px 4px">바꿔 껴도 능력은 거의 같아요</p>'; }
// 12/7 r6 '바닥에서 바로 비교': 바닥 이름표 ▲ 뒤에 가장 크게 오르는 것 하나(공격 %·체력·방어)
function gearGain(P, it) { const Q = gearTry(P, it); P = gearBase(P); const z = { mhp: 1, ac: 0, res: 0 }, dA = gearRate({ ...Q, ...z }), dB = gearRate({ ...P, ...z }), a = dB ? Math.round((dA / dB - 1) * 100) : 0;
  if (a > 0) return `공격 +${a}%`; if (Q.mhp > P.mhp) return `체력 +${Q.mhp - P.mhp}`; if (Q.ac > P.ac) return `방어 +${Q.ac - P.ac}`; return ''; }
// 가방 정리: 장비는 부위 순서 → 등급 높은 것 → 레벨 높은 것, 재료·물약은 뒤로
const SLOT_ORD = Object.fromEntries(SLOTS.map(([s], i) => [s === 'ring1' ? 'ring' : s, i]));
function bagSort(P) { const key = it => it.g ? [1, 0, 0, it.g] : [0, SLOT_ORD[BASE[it.b].s] || 0, -(it.r || 0), -(BASE[it.b].lv || 0)];
  P.inv.sort((a, b) => { const A = key(a), B = key(b); for (let i = 0; i < 4; i++) if (A[i] !== B[i]) return A[i] < B[i] ? -1 : 1; return 0; }); }
// 주운 장비가 더 좋으면 「바로 끼기」 단추(싸우는 동안은 기다렸다가 띄움)
function upNote(it) { const P = G.P; if (!it || it.g || gearUp(P, it) !== 1) return; G.upIt = it; G.upT = G.t; }
// 창이 열려 있거나 컷인 중이면 떠 있는 단추(바로 끼기·순위 안내 등)를 숨긴다(평가 12/6: 창을 가림)
function chipHide() { const h = !!(PANEL || (G && G.ci)); for (const b of ov.querySelectorAll('.sk-upchip,.sk-fbchip')) b.style.visibility = h ? 'hidden' : ''; }
function upChipTick() { chipHide(); if (!G || !G.upIt || PANEL || G.ci) return; const P = G.P, it = G.upIt;
  if (G.t - G.upT > 40 || !P.inv.includes(it) || gearUp(P, it) !== 1) { G.upIt = null; return; }
  if (G.t - (G.fightT || -9) < 2) return; G.upIt = null;
  const old = document.querySelector('.sk-upchip'); if (old) old.remove();
  const b = document.createElement('button'); b.className = 'sk-upchip'; b.textContent = '▲ 더 좋은 ' + itemName(it) + ' · 바로 끼기';
  b.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);bottom:150px;z-index:5;max-width:80%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:0;border-radius:999px;padding:9px 16px;background:#8fe39a;color:#123a1a;font:800 13px system-ui;box-shadow:0 3px 0 #3f9a4c;cursor:pointer;animation:skPop .35s ease-out';
  b.onclick = e => { e.stopPropagation(); b.remove(); const i = P.inv.indexOf(it); if (i < 0) return; const why = wearWhy(P, it); if (why) { say(why, '#ff9a8a', 1); return; }
    const s = slotFor(P, it), was = P.eq[s]; equip(single(i)); if (P.eq[s] === it) { delete it.nw; sfx('pick'); say(itemName(it) + ' 꼈어요' + (was ? ' · 쓰던 것은 가방에' : ''), '#8fe39a', 1); save(); } };
  ov.appendChild(b); setTimeout(() => b.remove(), 9000); }

// 날개·레벨 겉모습(BK 12/6 '레벨별로 캐릭터 외관 효과나 날개 아이템'): 겉모습만, 능력 영향 없음.
// 날개 그림 static/img/sky/wings.webp (힉스필드 1장, 3크레딧): 320x200 칸 6개(3x2). 반쪽씩 나눠 그려서 퍼덕임은 코드로.
const WINGS = [
  { n: '구름깃 날개', how: '40레벨', ok: P => P.lv >= 40 },
  { n: '새벽 날개', how: '50레벨', ok: P => P.lv >= 50 },
  { n: '바람결 날개', how: '7장 끝판 보스', ok: P => !!(P.flags.wk && P.flags.wk.windlord) },
  { n: '숲덩굴 날개', how: '4장 보스', ok: P => !!(P.flags.wk && P.flags.wk.oldtree) },
  { n: '별빛 날개', how: '60레벨', ok: P => P.lv >= 60 },
  { n: '무지개 수정 날개', how: '어려움 이상에서 7장 끝판 보스', ok: P => !!(P.flags.wk && P.flags.wk.windlord2) },
  // 바람탑 보상(12/6): 그림은 위 칸을 물들여 쓴다(크레딧 0)
  { n: '탑지기 금빛 날개', how: '바람탑 10층', ok: P => (P.flags.twMax || 0) >= 10, base: 2, tint: '#ffc23a' },
  { n: '폭풍탑 보랏빛 날개', how: '바람탑 25층', ok: P => (P.flags.twMax || 0) >= 25, base: 4, tint: '#a85aff' }];
// 물들인 날개 칸 하나(320x200)를 캔버스로 만들어 기억
function wingTint(i) { const w = WINGS[i], k = 'wingT' + i; if (IM[k]) return IM[k]; const c = document.createElement('canvas'); c.width = 320; c.height = 200; const g = c.getContext('2d'), b = w.base;
  g.drawImage(IM.wings, (b % 3) * 320, (b / 3 | 0) * 200, 320, 200, 0, 0, 320, 200); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .55; g.fillStyle = w.tint; g.fillRect(0, 0, 320, 200);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = .12; g.fillRect(0, 0, 320, 200); return IM[k] = c; }
// 레벨 단계 겉모습: 20 오르는 빛가루 · 30 몸 둘레 빛 · 40부터 날개
const LOOK_LV = [20, 30, 40];
function wingsOwned(P) { return WINGS.map((w, i) => w.ok(P) ? i : -1).filter(i => i >= 0); }
// 새로 얻은 날개는 알림(처음 얻으면 저절로 달아 줌)
function wingCheck(P) { const seen = P.flags.wseen || (P.flags.wseen = []); for (const i of wingsOwned(P)) if (!seen.includes(i)) { seen.push(i);
  if (P.flags.wing == null || P.flags.wing < 0) P.flags.wing = i; say('새 날개! ' + WINGS[i].n + ' · 캐릭터 창에서 바꿀 수 있어요', '#ffe08a'); sfx('lvl'); } }
function wingBoss(P, m) { const w = P.flags.wk || (P.flags.wk = {}); if (m.t === 'oldtree') w.oldtree = 1; if (m.t === 'windlord') { w.windlord = 1; if ((P.diff || 0) >= 1) w.windlord2 = 1; } wingCheck(P); }
function wingNow(P) { const i = P.flags.wing; return i != null && i >= 0 && WINGS[i] && WINGS[i].ok(P) ? i : -1; }
// 날개 그리기: 몸 뒤(앞·옆을 볼 때) 또는 몸 앞(등을 보일 때). front=1이면 앞쪽 차례
function drawWings(P, sx, sy, front) { const i = wingNow(P); if (i < 0) return; const back = P.dir >= 5 && P.dir <= 7; if (!!front !== back) return;
  if (!IM.wings) { if (!LAZY.wings) { LAZY.wings = 1; const im = new Image(); im.onload = () => { IM.wings = im; }; im.src = IMG + 'wings.webp?v=44c0d2b5'; } return; }
  const W = WINGS[i], src = W.tint ? wingTint(i) : IM.wings, cx = W.tint ? 0 : (i % 3) * 320, cy = W.tint ? 0 : (i / 3 | 0) * 200, run = P.an === 'run', t = G.t, side = P.dir === 0 || P.dir === 4,
    fl = run ? Math.sin(t * 11) * .22 : Math.sin(t * 2.6) * .09 + .02, bob = run ? Math.sin(t * 11) * 1.5 : Math.sin(t * 2.6) * 1.2,
    H = 70, ax = sx + (side ? (P.dir === 0 ? -6 : 6) : 0), ay = sy - 40 + bob;
  x.save(); x.globalAlpha = (x.globalAlpha || 1) * (back ? .95 : 1);
  for (const s of [-1, 1]) { x.save(); x.translate(ax, ay); x.rotate(s * fl); x.scale(side ? .55 : 1, 1);
    // 왼쪽 반은 칸의 왼쪽 절반, 오른쪽 반은 오른쪽 절반. 날개 뿌리(가운데 아래쪽)를 돌림 중심으로
    if (s < 0) x.drawImage(src, cx, cy, 160, 200, -56, -H * .62, 56, H); else x.drawImage(src, cx + 160, cy, 160, 200, 0, -H * .62, 56, H);
    x.restore(); }
  x.restore(); }
// 레벨 단계 빛: 발밑·몸 둘레
function drawLvLook(P, sx, sy) { const c = CLSC[P.cls] || '#fff', t = G.t;
  if (P.lv >= LOOK_LV[0]) { x.save(); x.fillStyle = c; for (let i = 0; i < 4; i++) { const k = (t * .5 + i / 4) % 1, a = i * 1.7 + t * .4; x.globalAlpha = (1 - k) * .8; x.beginPath(); x.arc(sx + Math.cos(a) * 16, sy - 4 - k * 46, 1.8 * (1 - k * .5), 0, TAU); x.fill(); } x.restore(); }
  if (P.lv >= LOOK_LV[1]) { const g = x.createRadialGradient(sx, sy - 34, 6, sx, sy - 34, 40), pu = .18 + Math.sin(t * 2) * .06; g.addColorStop(0, c + '00'); g.addColorStop(.6, c + Math.round(pu * 255).toString(16).padStart(2, '0')); g.addColorStop(1, c + '00'); x.save(); x.fillStyle = g; x.beginPath(); x.ellipse(sx, sy - 34, 40, 46, 0, 0, TAU); x.fill(); x.restore(); } }
// 캐릭터 창: 날개 고르기
function wingHtml(P) { const own = wingsOwned(P), cur = wingNow(P);
  return `<h4>날개 <small style="color:#8a7458">겉모습만 바뀌어요</small></h4><div class="sk-acts" style="flex-wrap:wrap">` + WINGS.map((w, i) => own.includes(i) ? `<button class="sk-b${cur === i ? ' p' : ''}" data-a="wing" data-i="${i}">${w.n}</button>` : `<button class="sk-b" disabled title="${w.how}">🔒 ${w.how}</button>`).join('')
    + (cur >= 0 ? '<button class="sk-b" data-a="wing" data-i="-1">날개 접기</button>' : '') + '</div>'; }

// 스킬트리(BK 12/6 '스킬트리 포함 영구적으로 반영되는 것들로 다양한 조합으로 게임 시간을 늘려줘').
// 갈래마다: 스킬A → 칸 2개(갈래 단련·손놀림) → 스킬B → 칸 2개(직업 맛 능력) → 끝판 칸 1개.
// 스킬 점수(P.skp) 하나를 같이 써서, 65레벨이 돼도 다 못 찍는다(스킬 60 + 칸 36 + 끝판 1). 끝판 칸은 세 갈래 중 하나만.
const TFL = { warden: [['crit', 'aspd'], ['ac', 'blk'], ['hp', 'lifek']], drifter: [['crit', 'aspd'], ['move', 'wreg'], ['lifek', 'find']], windcaller: [['wreg', 'windk'], ['crit', 'aspd'], ['res', 'hp']],
  trapper: [['aspd', 'crit'], ['windk', 'res'], ['find', 'move']], ringer: [['hp', 'ac'], ['wreg', 'windk'], ['crit', 'lifek']] };
const TV = { crit: 2, aspd: 4, ac: 4, blk: 3, hp: 12, lifek: 1, move: 3, wreg: 8, windk: 1, res: 4, find: 10 };
const TFN = { crit: '급소', aspd: '속공', ac: '단단함', blk: '막기', hp: '튼튼함', lifek: '흡수', move: '가벼움', wreg: '바람 숨', windk: '바람걷이', res: '버팀', find: '보물눈' };
const TRANK = 3, TCAP_PTS = 24, TCAP_LV = 30, TBRD = 5, TBCD = 5;
const CAPS = { warden: [['burst', '창끝 폭발'], ['surge', '되받아치는 방패'], ['echo', '메아리 함성']], drifter: [['echo', '잔상 베기'], ['surge', '바람걸음 되감기'], ['burst', '그림자 터짐']],
  windcaller: [['echo', '겹바람'], ['burst', '번개 터짐'], ['surge', '구름 숨결']], trapper: [['burst', '폭발 화살'], ['echo', '겹덫'], ['surge', '사냥꾼의 박자']], ringer: [['echo', '두 번 울림'], ['surge', '메아리 되감기'], ['burst', '쇳소리 터짐']] };
const CAPD = { echo: '이 갈래 스킬이 0.35초 뒤 한 번 더 나가요(45% 힘, 바람·다시 쓰기 없음).', burst: '이 갈래 스킬이 치명타를 내면 맞은 적 둘레가 터져요(50% 피해).', surge: '이 갈래 스킬이 적을 맞힐 때마다 바람 +1, 같은 갈래 다른 스킬 다시 쓰기 0.12초 줄어요.' };
function tree(P) { return P.tree || (P.tree = {}); }
function brSkills(P, b) { return SKILLS[P.cls].filter(q => q.br === b); }
// 칸 정보: id 'b1n2' → {b, n, name, desc, max}
function tNode(P, id) { const b = +id[1], n = +id[3], bn = BRANCH[P.cls][b];
  if (n === 0) return { b, n, name: '단련', desc: bn + ' 갈래 스킬 피해 +' + TBRD + '%', max: TRANK };
  if (n === 1) return { b, n, name: '손놀림', desc: bn + ' 갈래 스킬 다시 쓰기 -' + TBCD + '%', max: TRANK };
  const k = TFL[P.cls][b][n - 2]; return { b, n, k, name: TFN[k], desc: afxText(k, TV[k], P.cls), max: TRANK }; }
function capOf(P, b) { const T = P.tree; return T && T.cap === b ? CAPS[P.cls][b][0] : null; }
function brPts(P, b) { let n = 0; for (const s of brSkills(P, b)) n += P.sk[s.id] || 0; const T = tree(P); for (let i = 0; i < 4; i++) n += T['b' + b + 'n' + i] || 0; return n; }
function treeSpent(P) { const T = tree(P); let n = 0; for (const k in T) if (k !== 'cap') n += T[k]; return n + (T.cap != null ? 1 : 0); }
// 찍을 수 있는지: '' 이면 됨, 아니면 까닭
function tWhy(P, id) { const T = tree(P); if (id === 'cap') return '';
  const nd = tNode(P, id), sk = brSkills(P, nd.b)[nd.n < 2 ? 0 : 1], r = T[id] || 0;
  if (r >= nd.max) return '다 찍었어요'; if (!(P.sk[sk.id] > 0)) return '먼저 「' + sk.name + '」을 1점 배우세요'; if (!P.skp) return '스킬 점수가 없어요'; return ''; }
function capWhy(P, b) { const T = tree(P); if (T.cap === b) return '골랐어요'; if (T.cap != null) return '끝판 칸은 한 갈래만 고를 수 있어요 (다시 나누기로 바꿔요)';
  if (P.lv < TCAP_LV) return lvT(TCAP_LV) + '부터'; if (brPts(P, b) < TCAP_PTS) return '이 갈래에 ' + TCAP_PTS + '점 이상 (지금 ' + brPts(P, b) + '점)'; if (!P.skp) return '스킬 점수가 없어요'; return ''; }
function tLearn(P, id) { const T = tree(P);
  if (id.startsWith('cap')) { const b = +id[3]; if (capWhy(P, b)) return; T.cap = b; P.skp--; }
  else { if (tWhy(P, id)) return; T[id] = (T[id] || 0) + 1; P.skp--; }
  calc(P); sfx('lvl'); save(); }
// calc 안에서: 칸이 주는 수치
function treeMods(P, m) { const T = P.tree; if (!T) return; const add = (k, v) => { m[k] = (m[k] || 0) + v; };
  for (let b = 0; b < 3; b++) { add('brd' + b, (T['b' + b + 'n0'] || 0) * TBRD); add('bcd' + b, (T['b' + b + 'n1'] || 0) * TBCD); for (let n = 2; n < 4; n++) { const r = T['b' + b + 'n' + n]; if (r) { const k = TFL[P.cls][b][n - 2]; add(k, TV[k] * r); } } }
  if (T.cap != null) add('brd' + T.cap, 15); }
// 기존 기록: 스킬트리가 생겼으니 「다시 나누기」를 한 번 더 무료로
function treeIntro(P) { if (P.flags.tree1) return; P.flags.tree1 = 1; if (P.lv > 1) { delete P.flags.rk; setTimeout(() => { if (G) say('스킬트리가 생겼어요! 스킬 창(S)에서 갈래마다 칸을 찍어 보세요 · 다시 나누기 1번 무료', '#ffe08a'); }, 4000); } }
// 끝판 칸 효과: 스킬 피해 굴림 바로 뒤에 끼어든다(castSkill의 D)
function capHit(P, s, m, r) { const cap = capOf(P, s.br); if (!cap) return r;
  if (cap === 'burst' && r[1] && G.t - (m._bt || -9) > .25) { m._bt = G.t; const d = Math.max(1, Math.round(r[0] * .5));
    G.areas.push({ k: 'delay', t: -.05, fn: () => { G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1.3, t: 0, life: .3, c: '#ffc04a' }); G.shake = Math.max(G.shake || 0, 3); for (const o of mobsIn(o => o !== m && hyp(o.x - m.x, o.y - m.y) < 1.3 + o.r)) hitMob(o, d, false, { kb: 2 }); } }); }
  if (cap === 'surge') { P.wind = Math.min(P.mwind, P.wind + 1); for (const o of brSkills(P, s.br)) if (o.id !== s.id && P.cds[o.id] > 0) P.cds[o.id] = Math.max(0, P.cds[o.id] - .12); }
  return r; }
// 스킬 창: 갈래 기둥에 끼울 칸
function tChip(P, id, sel) { const nd = tNode(P, id), r = tree(P)[id] || 0, why = tWhy(P, id), lk = why && !r && why !== '스킬 점수가 없어요';
  return `<div class="sk-tn${sel === 'T' + id ? ' on' : ''}${lk ? ' lk' : ''}${r >= nd.max ? ' mx' : ''}" data-tn="${id}"><b>${nd.name}</b><i>${r}/${nd.max}</i></div>`; }
function tCapChip(P, b, sel) { const c = CAPS[P.cls][b], T = tree(P), on = T.cap === b, why = capWhy(P, b);
  return `<div class="sk-tn cap${sel === 'Tcap' + b ? ' on' : ''}${on ? ' mx' : why && why !== '스킬 점수가 없어요' ? ' lk' : ''}" data-tn="cap${b}"><b>★ ${c[1]}</b><i>${on ? '골랐음' : '끝판'}</i></div>`; }
function tCard(P, id) { if (id.startsWith('cap')) { const b = +id[3], c = CAPS[P.cls][b], why = capWhy(P, b);
    return `<div class="sk-card"><b style="font-size:14px">★ ${c[1]}</b> <small style="color:#8a7458">${BRANCH[P.cls][b]} 갈래 끝판 칸</small><br>${CAPD[c[0]]}<br>${BRANCH[P.cls][b]} 갈래 스킬 피해 +15%<br><small style="color:#8a7458">세 갈래 중 하나만 고를 수 있어요 · ${lvT(TCAP_LV)}, 이 갈래 ${TCAP_PTS}점 이상</small></div><div style="margin:4px -3px 0"><button class="sk-b g" data-a="tlearn" ${why ? 'disabled' : ''}>고르기</button></div>${why && why !== '골랐어요' ? '<p class="m" style="font-size:12px;color:#c84a3a">' + esc(why) + '</p>' : ''}`; }
  const nd = tNode(P, id), r = tree(P)[id] || 0, why = tWhy(P, id);
  return `<div class="sk-card"><b style="font-size:14px">${nd.name}</b> ${r}/${nd.max}<br>한 점마다: ${esc(nd.desc)}<br><small style="color:#8a7458">지금: ${r ? esc(nd.k ? afxText(nd.k, TV[nd.k] * r, P.cls) : nd.n === 0 ? '피해 +' + TBRD * r + '%' : '다시 쓰기 -' + TBCD * r + '%') : '안 찍음'}</small></div><div style="margin:4px -3px 0"><button class="sk-b g" data-a="tlearn" ${why ? 'disabled' : ''}>찍기 +1</button></div>${why && why !== '다 찍었어요' ? '<p class="m" style="font-size:12px;color:#c84a3a">' + esc(why) + '</p>' : ''}`; }

// 하늘 도감 + 계정 공통 성장(BK 12/6 '영구적으로 반영되는 것들로 … 유저 총 게임시간을 늘려줘').
// 이 기기에 있는 모든 직업 기록(sky_<직업>)을 합쳐서 본다: 잡은 적 종류(P.codex), 찾은 이름난 장비(P.flags.uq), 직업별 최고 레벨.
// 모은 만큼 모든 캐릭터에 작은 힘이 붙는다 → 한 직업을 끝내면 다른 직업을 키울 이유가 생김.
const CX_CLS = ['warden', 'windcaller', 'drifter', 'trapper', 'ringer'];
let CXC = null, CXT = -99;
function cxKinds() { return Object.keys(MOBDEF).filter(k => !MOBDEF[k].summon && !MOBDEF[k].hide); }
function cxUniqs() { return UNIQ.filter(u => !u.gr).map(u => u.id); }
function cxSeeUniq(P, it) { if (it && it.u) { const f = P.flags.uq || (P.flags.uq = {}); if (!f[it.u]) { f[it.u] = 1; CXT = -99; return 1; } } return 0; }
function cxScan(P) { for (const it of [...P.inv, ...Object.values(P.eq), ...(P.stash || [])]) cxSeeUniq(P, it); }
// 모든 직업 기록 합치기(5초마다 한 번만)
function cxSum(force) { if (!force && CXC && G && G.t - CXT < 5) return CXC; const cur = G && G.P, kills = {}, uq = {}, lv = {};
  for (const c of CX_CLS) { let S = null; if (cur && cur.cls === c) S = cur; else try { S = JSON.parse(localStorage.getItem('sky_' + c) || 'null'); } catch (e) {}
    if (!S || S.v !== 1 && S !== cur) continue; lv[c] = S.lv || 0; for (const k in S.codex || {}) kills[k] = (kills[k] || 0) + S.codex[k]; for (const k in (S.flags && S.flags.uq) || {}) uq[k] = 1; }
  const kinds = cxKinds(), seen = kinds.filter(k => kills[k] > 0).length, mast = kinds.filter(k => kills[k] >= 100).length, nu = cxUniqs().filter(k => uq[k]).length;
  CXC = { kills, uq, lv, seen, mast, nu, kinds: kinds.length, uqn: cxUniqs().length }; CXT = G ? G.t : 0; return CXC; }
// 모든 캐릭터에 붙는 힘
function cxBonus(C) { const b = { dmgp: Math.floor(C.seen / 8), hp: Math.floor(C.mast / 5) * 10, find: C.nu * 2, xp: 0 };
  for (const c of CX_CLS) { const L = C.lv[c] || 0; if (L >= 20) b.xp += 3; if (L >= 40) b.dmgp += 2; if (L >= 60) b.hp += 20; } return b; }
function codexMods(P, m) { if (!G || !G.P || P.cls !== G.P.cls) return; const b = cxBonus(cxSum()); for (const k in b) if (b[k]) m[k] = (m[k] || 0) + b[k]; }
// 새 적 종류를 처음 잡으면 알림(도감 칸이 열림)
function cxKill(P, t) { if (P.codex[t] === 1 && MOBDEF[t] && !MOBDEF[t].summon) { const C = cxSum(true); if (!C.kills[t] || C.kills[t] === 1) { G.txt.push({ x: P.x, y: P.y, z: 2.2, t: 0, s: '📖 도감 +1', c: '#bfe8ff', small: 1 }); if (C.seen % 8 === 0) { say('도감 ' + C.seen + '종! 모든 캐릭터 피해 +1%', '#ffe08a'); calc(P); } } }
  if (P.codex[t] === 100) { const C = cxSum(true); if (C.kills[t] === 100) say('📖 ' + MOBDEF[t].n + ' 100마리 · 숙련 ★', '#ffe08a'); if (C.mast % 5 === 0) calc(P); } }
// 시작할 때 한 번: 가진 장비 훑고 힘 다시 계산
function codexTick() { if (G && !G._cxc && G.P) { G._cxc = 1; cxScan(G.P); CXT = -99; calc(G.P); } }
function codexHtml(X) { const C = cxSum(true), b = cxBonus(C), P = G.P, ks = cxKinds();
  const bt = [b.dmgp && '피해 +' + b.dmgp + '%', b.hp && '생명력 +' + b.hp, b.find && '좋은 물건 찾기 +' + b.find + '%', b.xp && '경험치 +' + b.xp + '%'].filter(Boolean).join(' · ') || '아직 없어요';
  let h = `<div class="sk-bx sk-fit" style="max-width:860px">${X}<h3>📖 하늘 도감 <small style="font-size:12px;color:#8a7458">이 기기의 모든 직업 기록을 합쳐요</small></h3>`
    + `<div class="sk-card"><b>모든 캐릭터에 붙는 힘</b><br>${bt}<br><small style="color:#8a7458">적 8종마다 피해 +1% · 100마리 숙련 5종마다 생명력 +10 · 이름난 장비 하나마다 좋은 물건 찾기 +2% · 직업마다 20레벨 경험치 +3%, 40레벨 피해 +2%, 60레벨 생명력 +20</small></div>`;
  h += `<h4>직업 <small style="color:#8a7458">다른 직업을 키우면 지금 캐릭터도 세져요</small></h4><div class="sk-cxg">` + CX_CLS.map(c => { const L = C.lv[c] || 0; return `<div class="sk-cx${L ? '' : ' no'}${c === P.cls ? ' me' : ''}"><b>${CLASSES[c].name}</b><i>${L ? L + '레벨' : '아직 안 키움'}</i><s>${L >= 60 ? '★★★' : L >= 40 ? '★★' : L >= 20 ? '★' : ''}</s></div>`; }).join('') + '</div>';
  h += `<h4>적 <small style="color:#8a7458">${C.seen}/${C.kinds}종 · 숙련 ★ ${C.mast}종</small></h4><div class="sk-cxg">` + ks.map(k => { const n = C.kills[k] || 0; return `<div class="sk-cx${n ? '' : ' no'}"><b>${n ? esc(MOBDEF[k].n) : '???'}</b><i>${n ? n + '마리' : ''}</i><s>${n >= 100 ? '★' : ''}</s></div>`; }).join('') + '</div>';
  h += `<h4>이름난 장비 <small style="color:#8a7458">${C.nu}/${C.uqn}</small></h4><div class="sk-cxg">` + UNIQ.filter(u => !u.gr).map(u => `<div class="sk-cx${C.uq[u.id] ? '' : ' no'}"><b>${C.uq[u.id] ? esc(u.n) : '???'}</b></div>`).join('') + '</div>';
  h += `<h4 style="color:#d0502a">꿈의 장비 <small style="color:#8a7458">${GRAIL.filter(R => C.uq[R.id]).length}/${GRAIL.length} · 어둠 굴 깊이 8 이상 마지막 층에서만</small></h4><div class="sk-cxg">` + GRAIL.map(R => `<div class="sk-cx${C.uq[R.id] ? '' : ' no'}"><b>${C.uq[R.id] ? esc(R.n) : '???'}</b><i>${esc(R.d)}</i></div>`).join('') + '</div>';
  h += dropHtml(P);
  return h + TOAST + '</div>'; }
// 드롭 확률표: 지금 내 좋은 물건 찾기로 계산(12/6)
function dropHtml(P) { const fd = Math.round(P.find + dT().find), O = dropOdds(fd), O0 = dropOdds(0), pc = v => (v * 100).toFixed(v < .01 ? 2 : 1) + '%';
  const rows = [[3, '전해진', O.u, O0.u], [4, '한 벌', O.set, O0.set], [2, '이름난', O[2], O0[2]], [1, '손본', O[1], O0[1]], [0, '보통', O[0], O0[0]]];
  return `<h4>드롭 확률 <small style="color:#8a7458">장비가 떨어졌을 때 · 지금 좋은 물건 찾기 +${fd}%</small></h4><div class="sk-card" style="font-size:12px">`
    + rows.map(([r, n, v, v0]) => `<b style="color:${RAR[r].c}">${n}</b> ${pc(v)} <small style="color:#8a7458">(기본 ${pc(v0)})</small>`).join(' · ')
    + `<br><small style="color:#8a7458">종류: ${Object.keys(DROP_SLOT).map(k => (SLOTN[k] || SLOTN[k + '1']) + ' ' + DROP_SLOT[k] + '%').join(' · ')} · 무기·보조는 내 직업 것이 75%</small>`
    + `<br><small style="color:#8a7458">장비가 떨어질 확률: 보통 적 14%(좋은 물건 찾기만큼 늘어요) · 정예 1~2개 · 둥지지기 2개 · 보스 3개</small></div>`; }

// 끝없는 바람탑(BK 12/6 '영구적으로 반영되는 것들로 … 유저 총 게임시간을 늘려줘'): 엔딩 뒤, 층마다 세지는 싸움터 + 이번 주 순위.
// 한 층 = 떠도는 섬(4~7장 땅) 한 곳의 싸움터 섬에서 물결 3번. 5층마다 둥지지기가 이끌고, 10층마다 장 보스. 다 쓰러뜨리면 빛 기둥 → 다음 층.
// 쓰러지면 그 판은 끝(골드는 안 잃음). 기록: P.flags.tw = { wk: 이번 주(KST 월요일), best, at }, P.flags.twMax(모든 주 최고). 서버 순위는 skysave → sky_rank.tw
const TW_WAVES = 3, TW_LV0 = 30;
function twWk(t) { const d = new Date((t || Date.now()) + 9 * 36e5), k = (d.getUTCDay() + 6) % 7; return new Date(d.getTime() - k * 864e5).toISOString().slice(0, 10); }
const twOn = () => !!(G && G.Wd.ch === 8 && G.P.roam && G.P.roam.tw);
function twWeek(P) { const T = P.flags.tw; return T && T.wk === twWk() ? T : { wk: twWk(), best: 0, at: 0 }; }
// 시작할 수 있는 층: 1층, 또는 지금까지 최고 층의 절반(5의 배수 다음 층)
function twStarts(P) { const m = P.flags.twMax || 0, c = Math.floor(m / 2 / 5) * 5; return c >= 5 ? [1, c + 1] : [1]; }
function twStart(f) { const P = G.P; if (!endDone(P) || !twStarts(P).includes(f)) return; twGo(f, G.Wd.ch === 8 ? (P.roam && P.roam.from) || 7 : G.Wd.ch); }
function twGo(f, from) { const P = G.P, src = 4 + Math.floor(Math.random() * 4);
  P.roam = { src, seed: (Math.random() * 1e9) | 0, lv: TW_LV0 + f, boss: 1, from, tw: f }; roamSetup(P.roam); goChapter(8); }
// 싸움터: 마을에서 가장 가까운 싸움 섬 가운데
function twArena() { const Wd = G.Wd, T = Wd.islands[Wd.town]; let bk = Wd.fi[0], bd = 1e9;
  for (const k of Wd.fi) { const s = Wd.islands[k], d = hyp(s.cx - T.cx, s.cy - T.cy); if (d < bd) { bd = d; bk = k; } }
  const s = Wd.islands[bk]; let x = s.cx, y = s.cy; for (let i = 0; i < 40 && !walk(Wd, x, y); i++) { x = s.cx + rnd(-2, 2); y = s.cy + rnd(-2, 2); } return { x, y, k: bk }; }
function twSpawn() { const P = G.P, R = P.roam, A = twArena(); G.tw = { w: 0, pk: null, wait: 2.5, gate: null, A, fx: 0 };
  P.x = A.x; P.y = A.y + 2; for (let i = 0; i < 30 && !walk(G.Wd, P.x, P.y); i++) { P.x = A.x + rnd(-1.5, 1.5); P.y = A.y + rnd(-1.5, 1.5); } G.cam = [P.x, P.y];
  setTimeout(() => { if (dgOn()) say(`어둠 굴 ${R.tw}층 · 적을 모두 쓰러뜨리면 다음 층으로 가는 보랏빛 기둥이 생겨요`, '#c9a8ff'); else if (twOn()) say(`바람탑 ${R.tw}층 · 물결 ${TW_WAVES}번을 버티면 위로 가는 빛 기둥이 생겨요`, '#9fe4ff'); }, 900); }
function twWave() { const P = G.P, R = P.roam, f = R.tw, M = CHX[R.src].m, A = G.tw.A, w = ++G.tw.w, last = w === TW_WAVES, L = TW_LV0 + f;
  let pk; const a = Math.random() * TAU, x = A.x + Math.cos(a) * 2.5, y = A.y + Math.sin(a) * 2.5, px = walk(G.Wd, x, y) ? x : A.x, py = walk(G.Wd, x, y) ? y : A.y;
  if (R.dg) pk = Object.assign(dgWave(f, w, last, M), { isl: A.k, x: px, y: py });
  else if (last && f % 10 === 0) pk = { isl: A.k, x: px, y: py, lv: [L + 2, L + 2], kinds: [M.boss], n: 1, boss: 1, nest: 1 };
  else { const n = Math.min(9, 4 + Math.floor(f / 4) + (w - 1)), kinds = pick([[M.a, M.b], [M.c, M.a], [M.d, M.b], [M.a, M.d]]);
    pk = { isl: A.k, x: px, y: py, lv: [L, L + 1], kinds, n, elite: last || Math.random() < .2 + f * .02 ? ri(1, ELITE.length) : 0 }; if (last && f % 5 === 0) pk.lead = M.k; }
  if (!R.dg) twModPack(pk, last); pk.tw = 1; pk.chd = 1; G.packs.push(pk); spawnPack(pk); G.tw.pk = pk;
  const k = 1 + f * .045, kd = 1 + f * .028; for (const m of pk.mobs) { if (R.dg) dgScale(m, f); else { m.hp = m.mhp = Math.round(m.mhp * k * (m.D.chboss ? 1.4 : 1)); m.dmg = m.dmg.map(v => v * kd); twModMob(m); } m.st = 'chase'; m.tw = 1; m.hx = A.x; m.hy = A.y; }
  if (R.dg) { const L2 = last && f === DG_FL && pk.mobs.find(m => m.t === M.k); if (L2) { L2.hp = L2.mhp = Math.round(L2.mhp * 2.5); L2.gk = 1.35; L2.dgBoss = 1; } G.cut = L2 ? { s: `굴지기 ${L2.D.n}`, c: '#c9a8ff', t: 0, boss: 1 } : { s: `어둠 굴 ${f}층 · 물결 ${w}/${TW_WAVES}`, c: '#c9a8ff', t: 0, boss: 0 }; return; }
  G.cut = { s: last && f % 10 === 0 ? `${f}층 · 탑지기 ${M.boss && MOBDEF[M.boss] ? MOBDEF[M.boss].n : ''}` : `${f}층 · 물결 ${w}/${TW_WAVES}`, c: '#9fe4ff', t: 0, boss: last && f % 10 === 0 ? 1 : 0 }; }
function twTick(dt) { if (!twOn() || !G.tw) { if (twOn() && !G.tw) twSpawn(); return; } const T = G.tw, P = G.P;
  if (T.gate) { if ((T.fx -= dt) <= 0) { T.fx = .45; G.fx.push({ k: 'ring', x: T.gate.x, y: T.gate.y, r: 1.1, t: 0, life: .9, c: P.roam.dg ? '#c9a8ff' : '#9fe4ff' }); }
    if (!P.dead && hyp(P.x - T.gate.x, P.y - T.gate.y) < .9) { T.gate = null; sfx('lvl'); if (P.roam.dg) { dgGrab(); if (P.roam.tw >= DG_FL) dgOut(); else dgGo(P.roam.tw + 1, P.roam.dg, P.roam.from, P.roam.cu, P.roam.dd, P.roam.wk); } else twGo(P.roam.tw + 1, P.roam.from); } return; }
  if (T.pk && T.pk.mobs.some(m => !m.dead)) return;
  if (T.pk) { const i = G.packs.indexOf(T.pk); if (i >= 0) G.packs.splice(i, 1); T.pk = null; if (T.w >= TW_WAVES) return twClear(); T.wait = 1.6; }
  if ((T.wait -= dt) <= 0) twWave(); }
function twClear() { const P = G.P, R = P.roam, f = R.tw, Tm = dT(), A = G.tw.A, lv = TW_LV0 + f + Tm.ilv;
  const put = it => { const q = { x: A.x + rnd(-1, 1), y: A.y + rnd(-1, 1), t: 0 }; if (it.gold) q.gold = it.gold; else q.it = it; G.drops.push(q); };
  if (R.dg) { dgClear(f, put); G.tw.gate = { x: A.x, y: A.y }; G.shake = Math.max(G.shake || 0, 6); G.flash = .2; sfx('lvl'); save(); return; }
  put({ gold: Math.round((60 + f * 25) * Tm.gold) }); const n = 1 + (f % 5 === 0 ? 2 : 0) + (f % 10 === 0 ? 1 : 0); for (let i = 0; i < n; i++) put(rollDrop(Math.min(99, lv), P.find + 100 + f * 4 + Tm.find, P.cls));
  if (f % 5 === 0) { put(goods('bhone')); put(goods('bglue')); for (let i = 0; i < (twHas('shard') ? 2 : 1); i++) giveShard({ c: pick(Object.keys(SHARD)), q: Math.min(5, 2 + Math.floor(f / 10)) }); } twPrize(f, Math.min(99, lv), put);
  const W = twWeek(P); if (f > W.best) { W.best = f; W.at = Date.now(); } P.flags.tw = W; const was = P.flags.twMax || 0; P.flags.twMax = Math.max(was, f); wingCheck(P);
  G.tw.gate = { x: A.x, y: A.y }; G.shake = Math.max(G.shake || 0, 6); G.flash = .25; sfx('lvl');
  say(`${f}층을 깼어요!${f > was ? ' 새 최고 기록' : ''} 빛 기둥에 들어가면 ${f + 1}층 · 그만두려면 바람개비 표지에서 돌아가요`, '#ffd166'); save(); }
// 쓰러지면 그 판은 끝: 왔던 장으로 돌아간다(골드는 안 잃음)
function twDead() { if (!twOn()) return false; const P = G.P, f = P.roam.tw, from = P.roam.from || 7; P.dead = 0; P.hp = P.mhp; P.roam.tw = 0;
  if (P.roam.dg) { P.roam.dg = 0; goChapter(from); say(`어둠 굴 ${f}층에서 쓰러졌어요. 장비를 손보고 다시 들어가 보세요`, '#ff9a8a'); return true; }
  goChapter(from); say(`바람탑 ${f}층에서 쓰러졌어요. 이번 주 최고 ${twWeek(G.P).best}층 · 다시 오르려면 바람개비 표지에서`, '#ff9a8a'); return true; }
function twGoals(goals) { if (!G.tw) return; if (G.tw.gate) goals.push([G.tw.gate.x, G.tw.gate.y]); else if (!G.tw.pk) goals.push([G.tw.A.x, G.tw.A.y]);
  else { const L = G.tw.pk.mobs.filter(m => !m.dead); if (L.length && L.length <= 2) for (const m of L) goals.push([m.x, m.y]); } } // 남은 적이 1~2마리면 화살표로 가리킨다(평가 12/6)
function twTrack() { if (!twOn() || !G.tw) return null; const T = G.tw, n = T.pk ? T.pk.mobs.filter(m => !m.dead).length : 0;
  if (G.P.roam.dg) return [G.P.roam.wk ? `이번 주 굴 깊이 ${G.P.roam.dd || 1} · ${G.P.roam.tw}/${DG_FL}층 · Lv ${G.P.roam.dg}` : `어둠 굴 깊이 ${G.P.roam.dd || 1} · ${G.P.roam.tw}/${DG_FL}층 · Lv ${G.P.roam.dg}`, (G.P.roam.wk ? wkTag() : '') + (T.gate ? (G.P.roam.tw >= DG_FL ? '보랏빛 기둥에 들어가면 밖으로' : '보랏빛 기둥에 들어가면 다음 층') : T.pk ? `물결 ${T.w}/${TW_WAVES} · 남은 적 ${n}` : '다음 물결이 와요')]; /* r16 이번 주 규칙을 늘 보이게 */
  return [`끝없는 바람탑 ${G.P.roam.tw}층`, T.gate ? '빛 기둥에 들어가면 다음 층' : T.pk ? `물결 ${T.w}/${TW_WAVES} · 남은 적 ${n}` : '다음 물결이 와요']; }
function twKill(m) { if (m.D.chboss) { G.shake = 12; G.flash = .3; } }
// 바람개비 표지 창: 탑 들어가기
function twHtml() { const P = G.P; if (!endDone(P)) return ''; const W = twWeek(P), st = twStarts(P);
  let h = `<h4 style="margin:10px 0 4px">끝없는 바람탑</h4><p class="m" style="font-size:11.5px;margin:0 0 4px">층마다 적이 세져요. 물결 3번을 버티면 다음 층, 5층마다 둥지지기, 10층마다 탑지기 보스. 쓰러지면 그 판은 끝(골드는 안 잃어요).<br>이번 주 최고 <b style="color:#ffd166">${W.best}층</b> · 지금까지 최고 ${P.flags.twMax || 0}층 · 순위는 매주 월요일에 새로 시작해요</p>` + twModHtml();
  h += st.map(f => `<div class="sk-row"><div class="f"><b>${f}층부터 오르기</b>${f > 1 ? '<br><small>최고 기록의 절반에서 시작</small>' : ''}</div><button class="sk-b g" data-a="twgo" data-i="${f}">오르기</button></div>`).join('');
  return h; }

// 창·메뉴 RPG풍 겉모습(BK 12/6 '보드판이 아닌 RPG에 적합한 디자인'): 어두운 가죽·나무 판 + 금테 + 모서리 징, 보석 단추.
// 예전 밝은 양피지 CSS 뒤에 덧붙여 덮어쓴다(6-ui.js css()). 글 안에 박힌 밝은 배경용 글자색도 여기서 밝게 바꾼다.
const RPG = { ink: '#efe2c4', dim: '#b8a382', gold: '#e8c374', gold2: '#8a6a3a', blue: '#8fd0ff', red: '#ff8f7f', green: '#9fe8a0' };
// 캔버스(화면 위 단추·상태창)에서 쓰는 판 그리기: 어두운 판 + 금테
function rpgPlate(X, Y, w, h, r, hot) { const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, 'rgba(58,44,30,.9)'); g.addColorStop(1, 'rgba(24,18,13,.9)');
  x.fillStyle = g; rr(X, Y, w, h, r); x.fill(); x.strokeStyle = hot ? '#ffd27a' : 'rgba(214,170,96,.85)'; x.lineWidth = hot ? 2 : 1.4; x.stroke();
  x.strokeStyle = 'rgba(255,230,180,.12)'; x.lineWidth = 1; rr(X + 2.5, Y + 2.5, w - 5, h - 5, Math.max(2, r - 2)); x.stroke(); }
function rpgRing(cx, cy, r) { const g = x.createRadialGradient(cx, cy - r * .3, r * .1, cx, cy, r); g.addColorStop(0, 'rgba(70,54,36,.85)'); g.addColorStop(1, 'rgba(22,17,12,.88)');
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.strokeStyle = 'rgba(214,170,96,.9)'; x.lineWidth = 1.8; x.stroke(); x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, r - 2.5, 0, TAU); x.stroke(); }
const STUD = c => `radial-gradient(circle at 9px 9px,${c} 0 2.6px,#3a2a14 3.4px,transparent 4.2px),radial-gradient(circle at calc(100% - 9px) 9px,${c} 0 2.6px,#3a2a14 3.4px,transparent 4.2px),radial-gradient(circle at 9px calc(100% - 9px),${c} 0 2.6px,#3a2a14 3.4px,transparent 4.2px),radial-gradient(circle at calc(100% - 9px) calc(100% - 9px),${c} 0 2.6px,#3a2a14 3.4px,transparent 4.2px)`;
const RPGCSS = ''
  + '.sk-pn input,.sk-pn textarea,.sk-pn select{background:#15110c!important;color:#efe2c4!important;border:1px solid #8a6a3a!important;border-radius:6px}.sk-pn input::placeholder,.sk-pn textarea::placeholder{color:#8a7a60}'
  + '.sk-pn{background:radial-gradient(ellipse at center,rgba(10,8,6,.35),rgba(10,8,6,.7))}'
  + `.sk-bx{color:${RPG.ink};background:${STUD('#f2cf86')},radial-gradient(ellipse at 50% 0%,rgba(255,200,120,.10),transparent 60%),repeating-linear-gradient(90deg,rgba(255,255,255,.012) 0 2px,rgba(0,0,0,.025) 2px 5px),linear-gradient(#2e2419,#1b1510);border:2px solid #9a7440;border-radius:10px;box-shadow:0 0 0 1px #000,inset 0 0 0 1px rgba(255,215,140,.28),inset 0 0 0 5px #17120d,inset 0 0 0 6px rgba(160,120,64,.55),0 14px 44px rgba(0,0,0,.65);padding:14px 16px}`
  + `.sk-bx h3{color:${RPG.gold};text-align:center;letter-spacing:.05em;text-shadow:0 1px 0 #000,0 0 10px rgba(240,190,90,.25);padding:0 34px 6px;margin:0 0 8px;border-bottom:1px solid;border-image:linear-gradient(90deg,transparent,#c9a25a 20%,#f2d38a 50%,#c9a25a 80%,transparent) 1}`
  + `.sk-bx h3 small{margin-left:6px;letter-spacing:0;font-weight:600;text-shadow:none}.sk-fit>.sk-toast{position:absolute!important;left:16px;right:16px;bottom:12px;margin:0!important;z-index:4;pointer-events:none}.sk-bx h4{color:#e0bb72;letter-spacing:.03em}.sk-bx h4::before{content:"◆ ";color:#a07a3a;font-size:.8em}`
  + `.sk-x{border-radius:50%;background:radial-gradient(circle at 40% 35%,#c4584a,#6a2018);border:1.5px solid #e0b46a;box-shadow:0 2px 0 #000a;color:#ffe8d0;text-shadow:0 1px 0 #000}`
  + `.sk-b{border:1px solid #8a6a3a;background:linear-gradient(#4c3b29,#2c2219);color:${RPG.ink};border-radius:6px;box-shadow:inset 0 1px 0 rgba(255,230,180,.2),inset 0 -2px 0 rgba(0,0,0,.35),0 2px 0 rgba(0,0,0,.55);text-shadow:0 1px 0 #000}`
  + '.sk-b:not(:disabled):hover{border-color:#e0b46a;filter:brightness(1.12)}.sk-b:not(:disabled):active{transform:translateY(1px);box-shadow:inset 0 1px 0 rgba(255,230,180,.15),0 1px 0 rgba(0,0,0,.55)}'
  + '.sk-b.p{background:linear-gradient(#4a8cc4,#22476e);border-color:#a8d4f4;color:#fff}.sk-b.g{background:linear-gradient(#6aa84a,#34601f);border-color:#c4ec94;color:#fff}.sk-b:disabled{opacity:.4;filter:grayscale(.4)}'
  + `.sk-card{background:linear-gradient(rgba(0,0,0,.30),rgba(0,0,0,.22));border:1px solid #5e4a30;border-radius:6px;box-shadow:inset 0 0 0 1px rgba(255,220,160,.05)}.sk-card .m{color:${RPG.dim}}.sk-card .a{color:${RPG.blue}}.sk-card .h{color:#c8b0ff}.sk-card .bad{color:${RPG.red}}.sk-card .st{color:#d0b080}`
  + `.sk-row{border-bottom:1px solid rgba(200,160,100,.16)}.sk-row small{color:${RPG.dim}}`
  // 가방 칸: 어두운 홈 + 등급 빛
  + '.sk-c{background:radial-gradient(circle at 50% 40%,#3a2f24,#16110c);border:1px solid #5e4a30;border-radius:6px;box-shadow:inset 0 2px 6px rgba(0,0,0,.6)}.sk-c.on{outline:2px solid #ffd27a}.sk-c i{color:#fff;text-shadow:0 1px 2px #000}.sk-c b{color:#b89a6a}'
  + '.sk-c.r1{border-color:#4a8ae8;background:radial-gradient(circle at 50% 40%,#22406a,#0e1828);box-shadow:inset 0 0 0 1px #6ab4ff55}.sk-c.r2{border-color:#e0b000;background:radial-gradient(circle at 50% 40%,#5a4410,#1e160a);box-shadow:inset 0 0 0 1px #ffd23a66,0 0 7px #ffd23a66}'
  + '.sk-c.r3{border-color:#f07a2a;background:radial-gradient(circle at 50% 40%,#5a2a10,#1e0e06);box-shadow:inset 0 0 0 1px #ff8a3a66,0 0 8px #ff8a3a88}.sk-c.r4{border-color:#38c05a;background:radial-gradient(circle at 50% 40%,#16502a,#08180e);box-shadow:inset 0 0 0 1px #5ee07a66,0 0 8px #5ee07a88}.sk-c.cu{box-shadow:inset 0 0 0 2px #d0504a}'
  + '.sk-doll{background:radial-gradient(circle at 50% 42%,#3c3024,#15110c);border:1px solid #5e4a30;border-radius:8px}.sk-doll .bd b{color:#f2cf86}.sk-doll .bd canvas{filter:drop-shadow(0 6px 6px rgba(0,0,0,.6))}'
  + '.sk-br,.sk-tn,.sk-cx,.sk-cl,.sk-cdesc{background:rgba(0,0,0,.26);border-color:#5e4a30;color:inherit}.sk-tray{background:rgba(0,0,0,.25);border-color:#6a5434}.sk-tr.on{background:rgba(80,150,210,.25)}'
  + '.sk-s.on{background:rgba(90,160,220,.22);box-shadow:inset 0 0 0 1px #6ab4ff88}.sk-ult{background:rgba(232,176,90,.12);border-color:#c8963a}'
  + '.sk-tn.mx{background:rgba(232,176,90,.22);border-color:#d8a83a}.sk-tn.cap{background:rgba(232,176,90,.12);border-color:#c8963a}.sk-tn.cap.mx{background:linear-gradient(#8a6420,#5a3e10);border-color:#ffd27a}.sk-tn.on{border-color:#6ab4ff}.sk-cx s{color:#ffd23a}.sk-cx.me{border-color:#6ab4ff}'
  + '.sk-hx{background:#6a5434}.sk-hx::before{background:#2a2119}.sk-hx.ctr::before{background:radial-gradient(#5a4428,#2a2119)}.sk-hx.lk{background:#8a7040}.sk-hx.on{background:#4a8cc4}'
  + `.sk-cl.on{border-color:#6ab4ff;box-shadow:0 0 0 3px #6ab4ff44,inset 0 0 18px rgba(106,180,255,.18)}.sk-cl small,.sk-lg{color:${RPG.dim}}`
  + `.sk-title .t{color:${RPG.gold};text-shadow:0 2px 0 #000,0 0 18px rgba(240,190,90,.35)}.sk-title .s{color:#c9b48a}.sk-talk .who{color:${RPG.gold}}.sk-talk .sk-npcf{background:radial-gradient(circle at 50% 40%,#5a4834,#221a12);box-shadow:0 0 0 1.5px #9a7440,0 2px 6px rgba(0,0,0,.5)}`
  + '.sk-pn:has(.sk-talk){background:linear-gradient(transparent 40%,rgba(10,8,6,.45))}.sk-bx.sk-more::after{background:linear-gradient(rgba(27,21,16,0),#1b1510 70%);color:#f2cf86}.sk-toast{border:1px solid #9a7440}'
  // 글 속에 박힌 밝은 바탕용 색 → 어두운 판에서 읽히게
  + '.sk-pn [style*="color:#8a7458"],.sk-pn [style*="color:#a88a5a"],.sk-pn [style*="color:#7a6a58"],.sk-pn [style*="color:#5a4a36"],.sk-pn [style*="color:#7a8aa0"]{color:#b8a382!important}'
  + '.sk-pn [style*="color:#5a3e22"],.sk-pn [style*="color:#3a2e22"]{color:#efe2c4!important}.sk-pn [style*="color:#7a5a32"]{color:#e0bb72!important}.sk-pn [style*="color:#3a7fa8"],.sk-pn [style*="color:#3a5a7a"]{color:#8fd0ff!important}'
  + '.sk-pn [style*="color:#c84a3a"],.sk-pn [style*="color:#d0402a"]{color:#ff8f7f!important}.sk-pn [style*="color:#2e8a3e"],.sk-pn [style*="color:#1f9a36"]{color:#9fe8a0!important}.sk-pn [style*="color:#b0702a"],.sk-pn [style*="color:#b0802a"],.sk-pn [style*="color:#a8803a"]{color:#f0b85a!important}'
  + '.sk-pn [style*="background:#fff6e4"],.sk-pn [style*="background:#fff6dc"],.sk-pn [style*="background:#fff3da"],.sk-pn [style*="background:#fffaf0"],.sk-pn [style*="background:#efe4cc"],.sk-pn [style*="background:#f6eedc"]{background:rgba(232,176,90,.13)!important}';

// 힉스필드 UI 그림 1장(12/6 BK '크레딧 사용해요', 3크레딧): 창 테두리·나무 단추·가방 칸·붉은 보석. 테두리는 border-image(9칸 늘이기), 바깥으로 살짝 내밀어 안쪽 자리를 덜 먹게.
const UIU = n => `url(${IMG}ui_${n}.webp?v=44c0d2b5)`;
const RPGART = ''
  + `.sk-pn{padding:max(14px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) 14px max(14px,env(safe-area-inset-left))}`
  + `.sk-bx{border:36px solid transparent;border-image:${UIU('panel')} 200 / 36px / 12px stretch;background:${UIU('leather')} center/150px repeat,#2a1a14;background-clip:border-box;box-shadow:none;padding:2px 6px;border-radius:0;filter:drop-shadow(0 10px 24px rgba(0,0,0,.55))}`
  + '@media (max-height:560px){.sk-bx{border-width:26px;border-image-width:26px;border-image-outset:12px;padding:0 4px}}'
  + `.sk-x{background:${UIU('gem')} center/contain no-repeat;border:0;box-shadow:none;width:34px;height:34px;color:#fff;font-weight:900;text-shadow:0 1px 2px #000}`
  + `.sk-b:not(.p):not(.g){border:7px solid transparent;border-image:${UIU('btn')} 40 fill / 7px stretch;background:none;box-shadow:none;border-radius:0;padding:2px 8px}`
  + '@media (max-height:560px){.sk-b:not(.p):not(.g){padding:0 6px}}'
  + `.sk-c:not(.r1):not(.r2):not(.r3):not(.r4){background:${UIU('slot')} center/100% 100%;border-color:transparent;box-shadow:none}`
  + '.sk-bx.sk-more::after{background:linear-gradient(rgba(42,26,20,0),#2a1a14 70%);margin:0 -6px -2px}.sk-fit>.sk-toast{left:6px;right:6px;bottom:4px}';

// 재미 요소 10가지 (BK 12/6 '일반 공격이 너무 밋밋해 … 맵 특정 포인트에 이벤트 게임 … 재미요소 10가지').
// 싸움: ① 3연타 마무리(직업마다 다름) ② 마무리 일격(피 적은 적 한 번에) ③ 구르고 반격 ④ 연속 처치 ⑤ 싹쓸이 ⑥ 바람 폭주
// 들판: ⑦ 바람 사당(40초 힘) ⑧ 바람통(치면 터짐) ⑨ 놀이판(과녁 깨기·바람 구슬 모으기·원 버티기) ⑩ 금빛 주머니(도망가는 적)
const FUN_SHR = { haste: ['질풍 사당', '공격 속도 +40%', '#9fe4ff', '질풍'], might: ['맹공 사당', '피해 +30%', '#ff9a6a', '맹공'], swift: ['바람길 사당', '이동 속도 +30%', '#b6f0a0', '바람길'], life: ['생명샘 사당', '생명력 다 차고 처치마다 회복', '#ff8ab0', '생명샘'] };
const FUN_EV = { tgt: ['과녁 깨기', '14초 안에 과녁 7개를 다 깨요'], orb: ['바람 구슬 모으기', '15초 안에 구슬 10개를 주워요'], hold: ['원 버티기', '원 안에서 20초 버텨요'] };
const FUN_STK = [5, 10, 20, 30, 50, 100];
// ⑪ 무리 성격(BK 12/6 '3개 정도의 무리를 없애는데 흥미가 떨어져'): 무리가 다시 생길 때마다 새로 뽑아요
const FUN_PK = { boom: ['터지는 무리', '#ff9a4a'], gold: ['보물 나르는 무리', '#ffd166'], giant: ['큰 우두머리 무리', '#ff6a8a'], swift: ['날쌘 무리', '#9fe4ff'] };
function funPack(pk) { pk.tr = null; pk.told = 0; if (pk.boss || pk.tw || pk.ev || pk.nest || !pk.mobs || pk.mobs.length < 2 || Math.random() > .6) return;
  const k = pick(Object.keys(FUN_PK)); pk.tr = k; const M = pk.mobs, m0 = M.find(m => !m.D.big && !m.D.mini) || M[0];
  if (k === 'giant') { m0.gk = 1.45; m0.hp = m0.mhp = Math.round(m0.mhp * 3); m0.dmg = m0.dmg.map(v => v * 1.4); m0.xpm = (m0.xpm || 1) * 3; m0.r *= 1.25; m0.carry = 1; }
  else if (k === 'gold') m0.carry = 1;
  else if (k === 'swift') for (const m of M) { m.spd *= 1.35; m.hp = m.mhp = Math.round(m.mhp * .85); }
  for (const m of M) m.tr = k; }
function funTrKill(m) { const P = G.P;
  if (m.carry) { for (let i = 0; i < 3; i++) G.drops.push({ x: m.x + rnd(-.8, .8), y: m.y + rnd(-.8, .8), gold: Math.round(m.lv * rnd(3, 5) * dT().gold), t: 0 }); G.drops.push({ x: m.x, y: m.y, it: rollDrop(Math.min(99, m.lv + 1), P.find + 80 + dT().find, P.cls), t: 0 }); sfx('coin'); }
  if (m.tr === 'swift' && Math.random() < .5) G.drops.push({ x: m.x, y: m.y, gold: Math.round(m.lv * 2 * dT().gold), t: 0 });
  if (m.tr === 'boom') { const bx = m.x, by = m.y, dm = (m.dmg[0] + m.dmg[1]) / 2 * 1.2; G.areas.push({ k: 'warn', x: bx, y: by, r: 1.6, t: 0, life: .7 });
    G.areas.push({ k: 'delay', t: -.7, fn: () => { G.fx.push({ k: 'ring', x: bx, y: by, r: 1.6, t: 0, life: .35, c: '#ff9a4a' }, { k: 'hit', x: bx, y: by, z: 16, t: 0, life: .3, c: '#ff9a4a', big: 1 }); G.shake = Math.max(G.shake, 5); sfx('slam');
      if (hyp(P.x - bx, P.y - by) < 1.6 + (P.r || .3) && !P.buf.parry) hurtPlayer(dm, null);
      const d2 = Math.max(2, Math.round(weapAvg(P, false) * 1.5 * (1 + P.dmgp / 100))); for (const o of mobsIn(o => hyp(o.x - bx, o.y - by) < 1.6 + o.r)) hitMob(o, d2, false, { kb: 4, fx: bx, fy: by, col: '#ff9a4a' }); } }); } }
let FUN = null, FUNB = 0; // FUNB: 지금 기본 공격을 처리하는 중
function funOn() { return !!(G && G.Wd && !twOn()); }
function funLv() { const P = G.P, s = G.Wd.islands[funIsl(P.x, P.y)]; return Math.max(1, Math.min(99, s && s.lv ? (Array.isArray(s.lv) ? s.lv[0] : s.lv) : P.lv)); }
function funIsl(x, y) { const Wd = G.Wd; let bk = Wd.fi[0], bd = 1e9; for (const k of Wd.fi) { const s = Wd.islands[k], d = hyp(s.cx - x, s.cy - y); if (d < bd) { bd = d; bk = k; } } return bk; }
function funSpot(cx, cy, r0, r1, far) { const Wd = G.Wd; for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, d = rnd(r0, r1), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    if (walk(Wd, x, y) && walk(Wd, x + .5, y) && walk(Wd, x - .5, y) && walk(Wd, x, y + .5) && walk(Wd, x, y - .5) && !(far || []).some(o => hyp(o.x - x, o.y - y) < 2.2)) return { x, y }; } return null; }
// 섬마다 사당·바람통·놀이판을 놓는다(장이 바뀌면 새로)
function funSetup() { const Wd = G.Wd, O = []; FUN = { wd: Wd, o: O, st: { n: 0, t: -9 }, rn: G.t + rnd(60, 100), ev: null, fire: [] };
  if (!funOn() || !Wd.fi || !Wd.fi.length) return; const fi = Wd.fi.slice(), sk = Object.keys(FUN_SHR), ek = Object.keys(FUN_EV);
  fi.forEach((k, i) => { const s = Wd.islands[k];
    for (let j = 0; j < 2 && O.filter(o => o.k === 'barrel').length < 10; j++) { const p = funSpot(s.cx, s.cy, s.r * .25, s.r * .7, O); if (p) O.push({ k: 'barrel', ...p, cd: 0 }); }
    if (i % 2 === 1 || fi.length === 1) { const p = funSpot(s.cx, s.cy, s.r * .2, s.r * .55, O); if (p) O.push({ k: 'shrine', ...p, b: sk[(i + Wd.ch) % sk.length], cd: 0 }); }
    if (i % 2 === 0 && O.filter(o => o.k === 'ev').length < 3) { const p = funSpot(s.cx, s.cy, 0, s.r * .35, O); if (p) O.push({ k: 'ev', ...p, ty: ek[(O.filter(o => o.k === 'ev').length + Wd.ch) % ek.length], cd: 0 }); } });
  { const T = Wd.islands[Wd.town]; let bk = fi[0], bd = -1; for (const k of fi) { const s = Wd.islands[k], d = hyp(s.cx - T.cx, s.cy - T.cy); if (d > bd) { bd = d; bk = k; } } const s = Wd.islands[bk]; let p = null; for (let i = 0; i < 12; i++) { p = funSpot(s.cx, s.cy, s.r * .3, s.r * .7, O); if (p && !(G.packs || []).some(pk => hyp(pk.x - p.x, pk.y - p.y) < 3.2)) break; } if (p) O.push({ k: 'dg', ...p, isl: bk, lv: 0, cd: 0 }); }
  if (Wd.ch >= 1 && Wd.ch <= 7) { const p = lmSpot(Wd, O); if (p) O.push({ k: 'lm', ...p, cd: 0 }); } }
// 칼질·화살이 바람통·과녁에 닿았는지
function funObjHit(x2, y2, r) { if (!FUN || FUN.wd !== G.Wd) return false; let hit = false;
  for (const o of FUN.o) { if (o.cd > 0 || o.k !== 'barrel' && o.k !== 'tgt' || o.gone) continue; if (hyp(o.x - x2, o.y - y2) > r + .45) continue; hit = true; if (o.k === 'barrel') funBoom(o); else funTgt(o); } return hit; }
function funBoom(o) { const P = G.P, d = Math.max(4, Math.round(weapAvg(P, false) * 3.2 * (1 + P.dmgp / 100))); o.cd = 90; G.shake = Math.max(G.shake, 9); G.hitstop = Math.max(G.hitstop, .08); sfx('slam');
  G.fx.push({ k: 'ring', x: o.x, y: o.y, r: 2.3, t: 0, life: .45, c: '#ffb04a' }, { k: 'ring', x: o.x, y: o.y, r: 1.2, t: 0, life: .3, c: '#fff1c8' }, { k: 'hit', x: o.x, y: o.y, z: 20, t: 0, life: .35, c: '#ffb04a', big: 1 });
  for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, sp = rnd(2, 7); G.parts.push({ k: i % 2 ? 'chip' : 'spark', x: o.x, y: o.y, z: 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(80, 300), t: 0, life: rnd(.4, .8), c: i % 2 ? '#8a5a30' : '#ffc04a', s: rnd(2.5, 5), rot: Math.random() * TAU }); }
  G.txt.push({ x: o.x, y: o.y, z: 1.6, t: 0, s: '쾅!', c: '#ffb04a', big: 1, pop: 1 });
  for (const m of mobsIn(m => hyp(m.x - o.x, m.y - o.y) < 2.3 + m.r)) hitMob(m, m.D.big ? Math.round(d * .5) : d, false, { kb: 6, fx: o.x, fy: o.y, col: '#ffb04a' }); }
function funTgt(o) { o.gone = 1; sfx('block'); G.fx.push({ k: 'ring', x: o.x, y: o.y, r: .8, t: 0, life: .3, c: '#ffd166' }); G.txt.push({ x: o.x, y: o.y, z: 1.2, t: 0, s: '딱!', c: '#ffd166', pop: 1 });
  for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, sp = rnd(2, 5); G.parts.push({ k: 'chip', x: o.x, y: o.y, z: 18, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(80, 220), t: 0, life: rnd(.4, .7), c: i % 2 ? '#e84a3a' : '#fff1c8', s: rnd(2.5, 4), rot: Math.random() * TAU }); }
  const R = FUN.ev; if (R && R.ty === 'tgt') R.n++; }
// ① 3연타 마무리: 직업마다 다른 큰 한 방
function funFinish(P, ax, ay, m, mult) { const C = CLASSES[P.cls], c = CLSC[P.cls] || '#fff'; G.txt.push({ x: P.x, y: P.y, z: 2.4, t: 0, s: '3연타!', c, small: 1 });
  G.shake = Math.max(G.shake, 4.5); G.hitstop = Math.max(G.hitstop, .06);
  if (P.cls === 'warden') { // 창: 길게 꿰뚫는 찌르기
    G.fx.push({ k: 'thrust2', x: P.x, y: P.y, dx: ax, dy: ay, len: 3, t: 0, life: .24, c: '#fff1c8' }, { k: 'ring', x: P.x + ax * 2.8, y: P.y + ay * 2.8, r: .8, t: 0, life: .3, c }); sfx('slam');
    for (const o of mobsIn(o => { const rx = o.x - P.x, ry = o.y - P.y, f = rx * ax + ry * ay, s2 = Math.abs(rx * ay - ry * ax); return f > -.2 && f < 3 + o.r && s2 < .6 + o.r; })) { const [d, cr] = rollDmg(P, o, 1.5 * mult); hitMob(o, d, cr, { kb: 4, stun: .3 }); funExec(o); }
    funObjHit(P.x + ax * 1.5, P.y + ay * 1.5, 1.4); }
  else if (P.cls === 'drifter') { // 쌍칼: 둘레 회오리 베기
    G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 1.9, t: 0, life: .3, c: '#ffe6e6' }, { k: 'slash', x: P.x, y: P.y, dx: ax, dy: ay, len: 1.9, t: 0, life: .22, s: 0, c }, { k: 'slash', x: P.x, y: P.y, dx: -ax, dy: -ay, len: 1.9, t: -.05, life: .22, s: 1, c }); sfx('dodge');
    for (const o of mobsIn(o => hyp(o.x - P.x, o.y - P.y) < 1.9 + o.r)) { const [d, cr] = rollDmg(P, o, 1.05 * mult); hitMob(o, d, cr, { kb: 2.5 }); funExec(o); } funObjHit(P.x, P.y, 1.9); }
  else if (P.cls === 'ringer') { // 망치: 땅울림, 둘레 적 잠깐 멈춤
    const cx = m && !m.dead ? m.x : P.x + ax * 1.2, cy = m && !m.dead ? m.y : P.y + ay * 1.2; G.fx.push({ k: 'bellw', x: cx, y: cy, r: 2.1, t: 0, life: .4, c: '#e8d0ff' }, { k: 'dustring', x: cx, y: cy, r: 2, t: 0, life: .45 }); G.shake = Math.max(G.shake, 6.5); sfx('slam');
    for (const o of mobsIn(o => hyp(o.x - cx, o.y - cy) < 2.1 + o.r)) { const [d, cr] = rollDmg(P, o, (o === m ? 1.5 : .85) * mult); hitMob(o, d, cr, { kb: 3, stun: .55, fx: cx, fy: cy }); funExec(o); } funObjHit(cx, cy, 2); }
  else if (P.cls === 'trapper') { // 활: 세 갈래 화살
    muzzleFx(P, ax, ay); sfx('shoot'); for (const a of [-.24, 0, .24]) { const ca = Math.cos(a), sa = Math.sin(a), vx = ax * ca - ay * sa, vy = ax * sa + ay * ca; G.proj.push({ k: 'arrow', x: P.x + vx * .4, y: P.y + vy * .4, vx: vx * 16, vy: vy * 16, life: .6, mult: .9 * mult, hit: new Set(), basic: 1, kb: 1.5, fin: 1 }); } }
  else { // 바람술사: 꿰뚫는 큰 돌풍
    muzzleFx(P, ax, ay); sfx('shoot'); G.proj.push({ k: 'wind', x: P.x + ax * .4, y: P.y + ay * .4, vx: ax * 11, vy: ay * 11, life: 1, mult: 1.45 * mult, hit: new Set(), basic: 1, pierce: 1, kb: 4, big: 1, fin: 1 }); }
  return !!C; }
// ② 마무리 일격: 기본 공격에 맞은 적의 생명력이 12% 아래면 바로 쓰러뜨림(보스·둥지지기 빼고)
function funExec(m) { if (!m || m.dead || m.hp <= 0 || m.D.big || m.D.mini || m.runner || m.hp > m.mhp * .12) return; const P = G.P;
  G.txt.push({ x: m.x, y: m.y, z: 1.8, t: 0, s: '마무리!', c: '#ff6a5a', big: 1, pop: 1 }); G.hitstop = Math.max(G.hitstop, .1); G.flash = Math.max(G.flash, .08);
  G.fx.push({ k: 'slash', x: m.x - .6, y: m.y - .6, dx: .7, dy: .7, len: 1.4, t: 0, life: .25, s: 0, c: '#ff6a5a' }); hitMob(m, m.hp, true, { kb: 3 }); if (P.fb && P.fb.k === 'life') P.hp = Math.min(P.mhp, P.hp + P.mhp * .02); }
// 기본 공격 한 번(4-play resolveBasic에서 부름): 몇 번째 타인지 세고, 셋째는 마무리
function funBasic(P) { const now = G.t; if (now - (P.lastAtk || -9) > 1.2) P.combo = 0; P.lastAtk = now; P.combo = (P.combo || 0) + 1;
  let mult = 1; if (P.ctrT > now) { P.ctrT = 0; mult = 1.8; G.txt.push({ x: P.x, y: P.y, z: 2.6, t: 0, s: '반격!', c: '#9fe4ff', big: 1, pop: 1 }); G.flash = Math.max(G.flash, .06); }
  return { fin: P.combo % 3 === 0, mult }; }
// ③ 구르고 반격: 구른 뒤 0.8초 안 첫 공격은 1.8배
function funDodge(P) { P.ctrT = G.t + .8; }
// ④ 연속 처치 ⑤ 싹쓸이 ⑩ 금빛 주머니 보상
function funKill(m, fell) { if (!FUN || FUN.wd !== G.Wd) return; const P = G.P, S = FUN.st;
  if (G.t - S.t < 2.5) S.n++; else S.n = 1; S.t = G.t; if (S.n > (P.flags.stkBest || 0)) P.flags.stkBest = S.n;
  if (FUN_STK.includes(S.n)) { const g = Math.round(m.lv * S.n * .6 * dT().gold); G.drops.push({ x: m.x, y: m.y, gold: g, t: 0 }); annPush(`${S.n}연속 처치!`, '#ffd166', 'stk', 9); /* r17: 띠 줄(4zq-loot2.js) */ sfx('coin');
    if (S.n >= 10 && !(P.fever > G.t)) { P.fever = G.t + 8; calc(P); say('바람 폭주! 8초 동안 공격이 빨라지고 세져요', '#ffd166', 1); } }
  if (P.fb && P.fb.k === 'life') P.hp = Math.min(P.mhp, P.hp + P.mhp * .03);
  if (m.tr || m.carry) funTrKill(m);
  if (!fell) { funEliteKill(m); runeDrop(m); }
  const pk = m.pk; if (pk && !pk.tw && !pk.ev && pk.mobs.length >= 3) { if (!pk.k0) pk.k0 = G.t;
    if (pk.mobs.every(o => o.dead) && G.t - pk.k0 < 10 && !pk.swept) { pk.swept = 1; G.drops.push({ x: m.x, y: m.y, gold: Math.round(m.lv * 6 * dT().gold), t: 0 }); G.txt.push({ x: m.x, y: m.y, z: 2.2, t: 0, s: '싹쓸이!', c: '#b6f0a0', big: 1, pop: 1 }); sfx('lvl'); } }
  if (m.runner && !fell) { const lv = m.lv; sfx('coin'); G.flash = Math.max(G.flash, .15); G.cut = { s: '금빛 주머니를 잡았어요!', c: '#ffd166', t: 0 };
    for (let i = 0; i < 7; i++) G.drops.push({ x: m.x + rnd(-1, 1), y: m.y + rnd(-1, 1), gold: Math.round(lv * rnd(3, 6) * dT().gold), t: 0 });
    G.drops.push({ x: m.x, y: m.y, it: rollDrop(Math.min(99, lv + 2), P.find + 150 + dT().find, P.cls), t: 0 }); } }
// ⑥ 바람 폭주 · ⑦ 사당 힘 → calc
function funMods(P, m) { if (!G || !G.P || P !== G.P) return; const add = (k, v) => { m[k] = (m[k] || 0) + v; };
  if (P.fever > G.t) { add('aspd', 30); add('dmgp', 15); }
  const B = P.fb; if (B && B.t > G.t) { if (B.k === 'haste') add('aspd', 40); else if (B.k === 'might') add('dmgp', 30); else if (B.k === 'swift') add('move', 30); } }
function funShrine(o) { const P = G.P, S = FUN_SHR[o.b]; o.cd = 180; P.fb = { k: o.b, t: G.t + 40 }; if (o.b === 'life') P.hp = P.mhp; calc(P); sfx('ench');
  G.fx.push({ k: 'ring', x: o.x, y: o.y, r: 1.6, t: 0, life: .6, c: S[2] }, { k: 'lvl', x: P.x, y: P.y, t: 0, life: 1 }); say(`${S[0]} · 40초 · ${S[1]}`, S[2]); }
// ⑨ 놀이판
function funEvStart(o) { const P = G.P, lv = funLv(), R = FUN.ev = { o, ty: o.ty, t: 0, n: 0, lv, out: 0, w: 0 }, nm = FUN_EV[o.ty];
  if (o.ty === 'tgt') { R.need = 7; R.dur = 14; for (let i = 0; i < 7; i++) { const p = funSpot(o.x, o.y, 1.6, 3.6, FUN.o.filter(q => q.k === 'tgt')); if (p) FUN.o.push({ k: 'tgt', ...p, cd: 0, ev: 1 }); else R.need--; } }
  else if (o.ty === 'orb') { R.need = 10; R.dur = 15; for (let i = 0; i < 10; i++) { const p = funSpot(o.x, o.y, 1.2, 5, FUN.o.filter(q => q.k === 'orb')); if (p) FUN.o.push({ k: 'orb', ...p, cd: 0, ev: 1 }); else R.need--; } }
  else { R.need = 20; R.dur = 40; R.wt = 1; }
  G.cut = { s: `놀이판 · ${nm[0]}`, c: '#ffd166', t: 0 }; say(nm[1], '#ffd166'); sfx('lvl'); }
function funEvEnd(ok) { const R = FUN.ev, o = R.o, P = G.P; FUN.ev = null; FUN.o = FUN.o.filter(q => !q.ev); o.cd = ok ? 120 : 45;
  if (ok) { const lv = R.lv; G.cut = { s: '놀이판 성공!', c: '#b6f0a0', t: 0 }; sfx('lvl'); G.flash = Math.max(G.flash, .12); P.flags.evWin = (P.flags.evWin || 0) + 1;
    for (let i = 0; i < 4; i++) G.drops.push({ x: o.x + rnd(-1, 1), y: o.y + rnd(-1, 1), gold: Math.round(lv * rnd(3, 5) * dT().gold), t: 0 });
    G.drops.push({ x: o.x, y: o.y, it: rollDrop(Math.min(99, lv + 1), P.find + 100 + dT().find, P.cls), t: 0 }); if (Math.random() < .5) G.drops.push({ x: o.x + .5, y: o.y, it: goods(pick(['pot', 'wpot', 'hone', 'glue'])), t: 0 });
    gainXp(Math.round(xpNeed(P.lv) * .04)); }
  else { G.cut = { s: '아깝다! 놀이판은 조금 뒤 다시', c: '#ff9a8a', t: 0 }; } }
function funEvTick(dt) { const R = FUN.ev, P = G.P, o = R.o; if (P.dead) return funEvEnd(false);
  if (R.ty === 'hold') { const inR = hyp(P.x - o.x, P.y - o.y) < 3.2; if (inR) R.n += dt; R.t += dt; R.out = inR ? 0 : R.out + dt;
    if ((R.wt -= dt) <= 0 && R.n < R.need) { R.wt = 5; R.w++; const kinds = funKinds(); const a = Math.random() * TAU, px = o.x + Math.cos(a) * 3, py = o.y + Math.sin(a) * 3, sx = walk(G.Wd, px, py) ? px : o.x, sy = walk(G.Wd, px, py) ? py : o.y;
      const pk = { isl: funIsl(o.x, o.y), x: sx, y: sy, lv: [R.lv, R.lv + 1], kinds, n: 2 + R.w, ev: 1, chd: 1 }; G.packs.push(pk); spawnPack(pk); for (const m of pk.mobs) { m.st = 'chase'; m.hx = o.x; m.hy = o.y; } }
    if (R.n >= R.need) { for (const pk of G.packs) if (pk.ev) for (const m of pk.mobs) if (!m.dead) { m.st = 'idle'; m.fear = 2; } G.packs = G.packs.filter(pk => !pk.ev || pk.mobs.some(m => !m.dead)); return funEvEnd(true); }
    if (R.out > 6 || R.t > R.dur) return funEvEnd(false); return; }
  R.t += dt;
  if (R.ty === 'orb') for (const q of FUN.o) if (q.k === 'orb' && !q.gone && hyp(q.x - P.x, q.y - P.y) < .8) { q.gone = 1; R.n++; sfx('pick'); G.fx.push({ k: 'ring', x: q.x, y: q.y, r: .7, t: 0, life: .3, c: '#9fe4ff' }); }
  if (R.n >= R.need) return funEvEnd(true); if (R.t > R.dur) return funEvEnd(false); }
function funKinds() { const ks = [...new Set(G.mobs.filter(m => !m.dead && !m.D.big && !m.D.mini && !m.runner && !m.D.summon).map(m => m.t))]; return ks.length ? ks.slice(0, 2) : ['fluff']; }
// ⑩ 금빛 주머니: 가끔 들판에 나타나 도망가요(12초 안에 잡으면 금화 비)
function funRunner() { const P = G.P, Wd = G.Wd, T = Wd.islands[Wd.town]; if (T && hyp(P.x - T.cx, P.y - T.cy) < T.r + 1) return false; const ks = funKinds(); if (!ks.length) return false;
  const p = funSpot(P.x, P.y, 2.5, 4, []); if (!p) return false; const lv = funLv(), m = mkMob(ks[0], p.x, p.y, lv, 0);
  m.hp = m.mhp = Math.round(m.mhp * 2.2); m.runner = 1; m.fear = 99; m.st = 'chase'; m.spd *= 1.2; m.dmg = [0, 0]; m.xpm = 2; m.rt = G.t + 12; G.mobs.push(m);
  G.cut = { s: '금빛 주머니가 나타났어요!', c: '#ffd166', t: 0 }; say('금빛 주머니가 도망가요! 12초 안에 잡으면 금화가 쏟아져요', '#ffd166'); sfx('coin'); return true; }
// 매 프레임
function funTick(dt) { if (!G || !G.Wd) return; if (!G.P.flags.sk20) skMigrate(G.P); auraTick(dt); tbTick(dt); dgAudio(dt); ambTick(); elTell(); if (!FUN || FUN.wd !== G.Wd) funSetup(); funFireTick(dt); for (const m of G.mobs) if (m.D.big) { funBoss(m, dt); bossSig(m, dt); } hzTick(dt); for (const o of G.mobs) if (o.rod && !o.dead && o.rodOf && o.rodOf.dead) killMob(o); if (!funOn()) return; const P = G.P;
  if (P.fever && P.fever <= G.t) { P.fever = 0; calc(P); } if (P.fb && P.fb.t <= G.t) { P.fb = null; calc(P); }
  if (P.fever > G.t && Math.random() < .5) { const a = Math.random() * TAU; G.parts.push({ k: 'spark', x: P.x + Math.cos(a) * .4, y: P.y + Math.sin(a) * .4, z: rnd(5, 40), vx: 0, vy: 0, vz: rnd(60, 140), t: 0, life: .5, c: pick(['#ffd166', '#fff1c8']), s: 2.4 }); }
  for (const o of FUN.o) { if (o.cd > 0) { o.cd -= dt; continue; } if (P.dead) continue; const d = hyp(o.x - P.x, o.y - P.y);
    if (o.k === 'dg') { if (!o.lv) o.lv = dgLv(o); dgTick(o, d, dt); continue; } if (o.k === 'lm') continue;
    if (o.k === 'shrine' && d < .9) funShrine(o); else if (o.k === 'ev' && !FUN.ev && d < .9) funEvStart(o); else if (o.k === 'ev' && !FUN.ev && d < 6 && !o.told) { o.told = 1; say(`근처에 놀이판(★)이 있어요. 올라서면 「${FUN_EV[o.ty][0]}」 시작`, '#ffd166', 1); } }
  if (FUN.ev) funEvTick(dt);
  for (const pk of G.packs) if (pk.tr && !pk.told && pk.mobs && pk.mobs.some(m => !m.dead && m.st !== 'idle')) { pk.told = 1; const m = pk.mobs.find(o => !o.dead) || pk.mobs[0], T = FUN_PK[pk.tr]; G.txt.push({ x: m.x, y: m.y, z: 2.8, t: 0, s: T[0] + '!', c: T[1], pop: 1 }); }
  for (const m of G.mobs) if (m.runner && !m.dead) { m.hx = m.x; m.hy = m.y; m.fear = 99; if (m.st === 'idle') m.st = 'chase'; if (Math.random() < .35) G.parts.push({ k: 'spark', x: m.x, y: m.y, z: rnd(5, 25), vx: 0, vy: 0, vz: 90, t: 0, life: .45, c: '#ffd166', s: 2.4 });
    if (G.t > m.rt) { m.dead = 1; m.an = 'die'; m.at = 0; G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1, t: 0, life: .35, c: '#ffd166' }); say('금빛 주머니가 구름 속으로 숨었어요', '#ffcf9a', 1); } }
  if (G.t > FUN.rn) { const busy = G.mobs.some(m => !m.dead && m.D.big && m.st !== 'idle') || FUN.ev || G.mobs.some(m => m.runner && !m.dead); FUN.rn = G.t + (busy ? 20 : rnd(110, 170)); if (!busy && !funRunner()) FUN.rn = G.t + 15; } }
// 그리기: 땅 위 무늬(사당·놀이판 자리·원 버티기 원)
function funGround() { if (!FUN || FUN.wd !== G.Wd) return; for (const f of FUN.fire) { const [sx, sy] = iso(f.x, f.y), a = Math.min(1, (f.life - f.t) * 2); x.save(); x.globalAlpha = .45 * a; x.fillStyle = '#ff7a3a'; x.beginPath(); x.ellipse(sx, sy, 1.1 * TW / 2 * 1.41, 1.1 * TH / 2 * 1.41, 0, 0, TAU); x.fill(); x.restore(); } if (!funOn()) return;
  for (const o of FUN.o) { const [sx, sy] = iso(o.x, o.y);
    if (o.k === 'ev') { const on = o.cd <= 0, R = FUN.ev && FUN.ev.o === o; x.save(); x.globalAlpha = on || R ? .9 : .35; x.strokeStyle = '#ffd166'; x.lineWidth = 2.5; x.setLineDash([7, 5]); x.lineDashOffset = -G.t * 20; x.beginPath(); x.ellipse(sx, sy, 30, 15, 0, 0, TAU); x.stroke(); x.setLineDash([]);
      if (R && FUN.ev.ty === 'hold') { x.strokeStyle = 'rgba(255,209,102,.8)'; x.lineWidth = 3; x.beginPath(); x.ellipse(sx, sy, 3.2 * TW / 2 * 1.41, 3.2 * TH / 2 * 1.41, 0, 0, TAU); x.stroke(); x.fillStyle = 'rgba(255,209,102,.08)'; x.fill(); } x.restore(); }
    else if (o.k === 'shrine' && o.cd <= 0) { const c = FUN_SHR[o.b][2]; x.save(); x.globalAlpha = .5 + Math.sin(G.t * 3) * .15; x.fillStyle = c; x.beginPath(); x.ellipse(sx, sy, 22, 11, 0, 0, TAU); x.fill(); x.restore(); } }
  for (const m of G.mobs) if (m.tr && !m.dead && !m.runner) { const [sx, sy] = iso(m.x, m.y), c = FUN_PK[m.tr][1], r = m.carry ? 26 : 16; x.save(); x.globalAlpha = m.carry ? .6 : .35; x.strokeStyle = c; x.lineWidth = m.carry ? 3 : 2; x.beginPath(); x.ellipse(sx, sy, r * (m.gk || 1), r * .5 * (m.gk || 1), 0, 0, TAU); x.stroke(); x.restore(); }
  for (const m of G.mobs) if (m.runner && !m.dead) { const [sx, sy] = iso(m.x, m.y); x.save(); x.globalAlpha = .55; x.fillStyle = '#ffd166'; x.beginPath(); x.ellipse(sx, sy, 22, 11, 0, 0, TAU); x.fill(); x.restore(); } }
function funSort(L, vis) { if (!FUN || FUN.wd !== G.Wd || !funOn()) return; for (const o of FUN.o) if (vis(o.x, o.y) && !o.gone && (o.cd <= 0 || o.k === 'ev' || o.k === 'shrine' || o.k === 'dg' || o.k === 'lm')) L.push([o.x + o.y, 8, o]); }
function funDraw(o) { const [sx, sy] = iso(o.x, o.y), t = G.t; if (o.k === 'dg') return dgDraw(o, sx, sy, t); if (o.k === 'lm') return lmDraw(o, sx, sy, t);
  if (o.k === 'barrel') { shadow(sx, sy, 12); x.fillStyle = '#8a5a30'; x.strokeStyle = '#3a2410'; x.lineWidth = 2; x.beginPath(); x.ellipse(sx, sy - 4, 11, 5, 0, 0, Math.PI); x.lineTo(sx - 11, sy - 24); x.ellipse(sx, sy - 24, 11, 5, 0, Math.PI, 0, true); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#a8743c'; x.beginPath(); x.ellipse(sx, sy - 24, 11, 5, 0, 0, TAU); x.fill(); x.stroke(); x.strokeStyle = '#ffc04a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(sx - 11, sy - 14); x.quadraticCurveTo(sx, sy - 9, sx + 11, sy - 14); x.stroke();
    x.fillStyle = '#ffc04a'; x.font = '900 12px system-ui'; x.textAlign = 'center'; x.fillText('✦', sx, sy - 13 + Math.sin(t * 4) * 1); }
  else if (o.k === 'tgt') { shadow(sx, sy, 10); x.strokeStyle = '#5a3a20'; x.lineWidth = 3; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx, sy - 16); x.stroke(); for (const [r, c] of [[12, '#fff1c8'], [8, '#e84a3a'], [4, '#fff1c8']]) { x.fillStyle = c; x.beginPath(); x.ellipse(sx, sy - 26, r, r, 0, 0, TAU); x.fill(); } x.strokeStyle = '#5a3a20'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(sx, sy - 26, 12, 12, 0, 0, TAU); x.stroke(); }
  else if (o.k === 'orb') { const z = 14 + Math.sin(t * 4 + o.x) * 4; shadow(sx, sy, 8); x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(sx, sy - z, 0, sx, sy - z, 14); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, '#9fe4ff'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(sx - 16, sy - z - 16, 32, 32); x.restore(); }
  else if (o.k === 'shrine') { const S = FUN_SHR[o.b], on = o.cd <= 0; shadow(sx, sy, 14); x.globalAlpha = on ? 1 : .45; x.fillStyle = '#d8d2c4'; x.strokeStyle = '#5a5248'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx - 8, sy - 2); x.lineTo(sx - 6, sy - 34); x.lineTo(sx + 6, sy - 34); x.lineTo(sx + 8, sy - 2); x.closePath(); x.fill(); x.stroke();
    if (on) { const z = sy - 46 + Math.sin(t * 3) * 3; x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(sx, z, 0, sx, z, 16); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, S[2]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(sx - 18, z - 18, 36, 36); x.restore(); } x.globalAlpha = 1; }
  else if (o.k === 'ev') { const on = o.cd <= 0 && !FUN.ev; x.globalAlpha = on ? 1 : .5; x.font = '900 22px system-ui'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = 'rgba(60,40,0,.8)'; const z = sy - 26 + Math.sin(t * 3) * 3; x.strokeText('★', sx, z); x.fillStyle = '#ffd166'; x.fillText('★', sx, z);
    if (on) { x.font = '800 11px system-ui'; x.strokeText(FUN_EV[o.ty][0], sx, z - 18); x.fillStyle = '#fff'; x.fillText(FUN_EV[o.ty][0], sx, z - 18); } x.globalAlpha = 1; } }
// 화면 위 글: 연속 처치 · 놀이판 남은 시간 · 사당 힘
function funHud(cw, ch) { if (!FUN || !funOn() || G.ci || G.cut && G.cut.t > .02) return; /* r17: 큰 띠가 떠 있는 동안은 쉼(한 번에 하나) */ const P = G.P, S = FUN.st, lines = [];
  if (S.n >= 3 && G.t - S.t < 2.5 && !annBusy()) lines.push([`${S.n}연속`, '#ffd166', 1 - (G.t - S.t) / 2.5]);
  const R = FUN.ev; if (R) lines.push([R.ty === 'hold' ? (hyp(P.x - R.o.x, P.y - R.o.y) >= 3.2 ? `${FUN_EV.hold[0]} ${Math.floor(R.n)}/${R.need}초 · 원 안으로!` : `${FUN_EV.hold[0]} ${Math.floor(R.n)}/${R.need}초`) : `${FUN_EV[R.ty][0]} ${R.n}/${R.need} · ${Math.max(0, Math.ceil(R.dur - R.t))}초`, '#ffd166', R.ty === 'hold' ? R.n / R.need : 1 - R.t / R.dur]);
  if (P.fever > G.t) lines.push(['바람 폭주', '#ffb04a', (P.fever - G.t) / 8]);
  if (P.fb && P.fb.t > G.t) lines.push([FUN_SHR[P.fb.k][3], FUN_SHR[P.fb.k][2], (P.fb.t - G.t) / 40]);
  if (!lines.length) return; x.save(); x.setTransform(lay.dpr, 0, 0, lay.dpr, 0, 0); let y = Math.round(Math.max(86, ch * .2, (G.hudBandY || 0) + 14)); /* 위 가운데 띠(보스·적 깃발·알림) 아래로 */ x.textAlign = 'center';
  for (const [s, c, k] of lines) { x.font = '900 15px system-ui'; const w = x.measureText(s).width + 26; rpgPlate(cw / 2 - w / 2, y - 15, w, 24, 8, 0); x.fillStyle = c; x.fillText(s, cw / 2, y + 2); x.fillStyle = c; x.globalAlpha = .8; x.fillRect(cw / 2 - w / 2 + 8, y + 5, (w - 16) * Math.max(0, Math.min(1, k)), 2.5); x.globalAlpha = 1; y += 28; }
  x.restore(); }

/* ---------- 2단계(12/6 '8점까지'): 적마다 특수 동작 · 정예 2종 · 보스 단계 ---------- */
const FUN_SP = ['lunge', 'spin', 'howl', null];
function funSpOf(m) { const h = [...m.t].reduce((a, c) => a + c.charCodeAt(0), 0) % FUN_SP.length; return FUN_SP[h] || (m.elite ? 'lunge' : null); }
const funAvg = m => (m.dmg[0] + m.dmg[1]) / 2;
function funMobAI(m, dt, d, dx, dy) { if (m.runner || m.D.big || m.D.summon) return false; const P = G.P;
  if (m.hw && G.t > m.hw) { m.spd = m.spd0; m.hw = 0; }
  const sp = m.sp !== undefined ? m.sp : (m.sp = funSpOf(m)); if (!sp || sp === 'howl') return false;
  if (m.jmp) { const J = m.jmp; J.t += dt; if (J.t < 0) { m.an = 'idle'; m.dir = w2dir(J.x1 - m.x, J.y1 - m.y); return true; }
    const k = Math.min(1, J.t / .3); m.x = J.x0 + (J.x1 - J.x0) * k; m.y = J.y0 + (J.y1 - J.y0) * k; m.an = 'atk'; m.at = .1; m.hitDone = 1;
    if (k >= 1) { m.jmp = null; m.an = 'idle'; m.at = 0; m.spcd = rnd(5, 8); G.fx.push({ k: 'dustring', x: m.x, y: m.y, r: 1, t: 0, life: .4 }); G.shake = Math.max(G.shake, 3); if (hyp(P.x - m.x, P.y - m.y) < .9 + (P.r || .3)) hurtPlayer(funAvg(m) * 1.3, m); } return true; }
  if (m.spin > 0) { m.spin -= dt; m.an = 'idle'; if (m.spin <= 0) { m.spcd = rnd(6, 9); m.an = 'atk'; m.at = 0; m.hitDone = 1; G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1.7, t: 0, life: .35, c: '#ff6a4a' }, { k: 'dustring', x: m.x, y: m.y, r: 1.6, t: 0, life: .4 }); if (hyp(P.x - m.x, P.y - m.y) < 1.7 + (P.r || .3)) hurtPlayer(funAvg(m) * 1.2, m); } return true; }
  m.spcd = (m.spcd === undefined ? rnd(2, 5) : m.spcd) - dt; if (m.spcd > 0 || m.st !== 'chase' || P.dead || m.stun > 0 || m.lv < 4) return false;
  if (sp === 'lunge' && d > 2 && d < 4.2) { const x1 = P.x, y1 = P.y; if (!walk(G.Wd, x1, y1)) return false; G.areas.push({ k: 'warn', x: x1, y: y1, r: .9, t: 0, life: .55 }); m.jmp = { t: -.55, x0: m.x, y0: m.y, x1, y1 }; return true; }
  if (sp === 'spin' && d < 1.6) { m.spin = .6; G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 1.7, t: 0, life: .6 }); return true; }
  return false; }
// 부르짖음: 처음 맞으면 둘레 친구들이 4초 동안 빨라짐
function funHowl(m) { if (m.howled || m.D.big || m.runner) return; const sp = m.sp !== undefined ? m.sp : (m.sp = funSpOf(m)); if (sp !== 'howl') return; m.howled = 1;
  G.txt.push({ x: m.x, y: m.y, z: 2.4, t: 0, s: '부르짖음!', c: '#ff8f7a', small: 1 }); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 4, t: 0, life: .5, c: '#ff8f7a' });
  for (const o of mobsIn(o => o !== m && !o.D.big && hyp(o.x - m.x, o.y - m.y) < 5)) { if (!o.hw) o.spd0 = o.spd; o.spd = o.spd0 * 1.35; o.hw = G.t + 4; if (o.st === 'idle') { o.st = 'chase'; } } }
// 정예 2종: 쪼개지는(둘로), 불씨 두른(불 자리)
function funEliteKill(m) { if (!m.elite || !m.E) return; const n = m.E[0];
  if (n === '쪼개지는' && !m.small) for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, x2 = m.x + Math.cos(a) * .6, y2 = m.y + Math.sin(a) * .6; if (!walk(G.Wd, x2, y2)) continue; const o = mkMob(m.t, x2, y2, m.lv, 0); o.small = 1; o.gk = .72; o.hp = o.mhp = Math.max(1, Math.round(o.mhp * .45)); o.r *= .8; o.st = 'chase'; o.xpm = .5; G.mobs.push(o); }
  if (n === '불씨 두른') { FUN.fire.push({ x: m.x, y: m.y, t: 0, life: 3.5, tk: 0, d: funAvg(m) * .35 }); } }
// 보스 단계: 50% 부하 부르기 + 빨라짐, 25% 둘레 터짐(5초마다)
function funBoss(m, dt) { const P = G.P; if (m.dead || m.st === 'idle') return; const k = m.hp / m.mhp;
  if (!m.ph2 && k < .5) { m.ph2 = 1; m.spd *= 1.15; G.shake = Math.max(G.shake, 8); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 3, t: 0, life: .6, c: '#ff6a4a' }); const ks = funKinds();
    for (let i = 0; i < 3 + (m.D.chboss ? 1 : 0); i++) { const p = funSpot(m.x, m.y, 1.2, 2.6, []) || { x: m.x, y: m.y }, x2 = p.x, y2 = p.y; const o = mkMob(ks[i % ks.length], x2, y2, Math.max(1, m.lv - 2), 0); o.st = 'chase'; o.hx = m.x; o.hy = m.y; o.xpm = .5; G.mobs.push(o); }
    say('우두머리가 부하를 불렀어요!', '#ff8f7a', 1); }
  if (k < .25) { m.ph3 = (m.ph3 || 1.5) - dt; if (m.ph3 <= 0) { m.ph3 = 5; const R = 2.6, n = 7, a0 = Math.random() * TAU, pts = [];
      for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, x2 = m.x + Math.cos(a) * R, y2 = m.y + Math.sin(a) * R; pts.push([x2, y2]); G.areas.push({ k: 'warn', x: x2, y: y2, r: 1, t: 0, life: .9 }); }
      pts.push([m.x, m.y]); G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 1.2, t: 0, life: .9 });
      G.areas.push({ k: 'delay', t: -.9, fn: () => { G.shake = Math.max(G.shake, 7); sfx('slam'); let hit = false; for (const [x2, y2] of pts) { G.fx.push({ k: 'ring', x: x2, y: y2, r: 1, t: 0, life: .35, c: '#ff6a4a' }); if (!hit && hyp(P.x - x2, P.y - y2) < 1 + (P.r || .3)) { hit = true; hurtPlayer(funAvg(m) * .9, m); } } } }); } } }
function funFireTick(dt) { const P = G.P; for (const f of FUN.fire) { f.t += dt; f.tk -= dt; if (Math.random() < .4) G.parts.push({ k: 'spark', x: f.x + rnd(-.8, .8), y: f.y + rnd(-.8, .8), z: 2, vx: 0, vy: 0, vz: rnd(40, 110), t: 0, life: .5, c: pick(['#ff9a4a', '#ffd166', '#ff6a3a']), s: 2.4 });
    if (f.tk <= 0 && hyp(P.x - f.x, P.y - f.y) < 1.1 + (P.r || .3)) { f.tk = .5; hurtPlayer(f.d, null); } } FUN.fire = FUN.fire.filter(f => f.t < f.life); }

// 3단계(12/6 '8점까지'): 새김돌과 새김 말씀 + 자동 팔기.
// 보통·손본 장비에 가끔 홈(1~3개)이 나 있어요. 새김돌을 차례로 넣으면 돌마다 작은 힘이 붙고,
// 정해진 순서로 홈을 다 채우면 「새김 말씀」이 되어 큰 힘이 붙어요. 넣은 돌은 뺄 수 없어요(장비를 분해하면 사라져요).
const RUNE = { sky: ['하늘', '#7fd1ff', '~', { wreg: 10, wind: 4 }], fire: ['불', '#ff8a4a', '▲', { dmgp: 6 }], leaf: ['잎', '#8ad86a', '♣', { hp: 15 }], iron: ['쇠', '#c8c0b0', '■', { ac: 5 }], star: ['별', '#ffe27a', '★', { crit: 3 }], storm: ['폭풍', '#c9a8ff', '✦', { dmgp: 8, aspd: 6, crit: 2 }], deep: ['깊은 굴', '#a05ad8', '◆', { dmgp: 4, res: 4, lifek: 2 }], spire: ['탑', '#7fd1ff', '▲', { aspd: 5, move: 4, windk: 2 }] }; // 탑: 바람탑 5층마다만 // 깊은 굴: 어둠 굴 깊이 3부터만(RUNE_W에 없어요)
const RUNE_W = { fire: 25, sky: 25, leaf: 25, iron: 18, star: 6.6, storm: .4 }; // 폭풍은 아주 드물어요(새김돌 250개에 1개꼴)
for (const k in RUNE) GOODS['rn_' + k] = { n: `${RUNE[k][0]} 새김돌`, ic: 'look', d: `홈이 있는 장비에 넣어요 · ${Object.entries(RUNE[k][3]).map(([a, v]) => afxText(a, v, 'warden')).join(', ')}`, price: 40, rune: k };
// 새김 말씀: 순서대로 홈을 다 채우면(홈 수 = 돌 수). w: 붙는 부위(W 무기·보조, A 방어구, J 장신구)
const RWORD = [
  { id: 'tempest', n: '폭풍 말씀', seq: ['storm', 'fire', 'star'], w: 'W', lv: 30, fx: { dmgp: 45, aspd: 25, crit: 10, wind: 20 } },
  { id: 'blaze', n: '불꽃 말씀', seq: ['fire', 'fire', 'star'], w: 'W', lv: 15, fx: { dmgp: 28, crit: 6, aspd: 10 } },
  { id: 'gale', n: '별바람 말씀', seq: ['star', 'sky', 'fire'], w: 'W', lv: 25, fx: { aspd: 20, crit: 8, wind: 15 } },
  { id: 'forge', n: '쇠불 말씀', seq: ['fire', 'iron'], w: 'W', lv: 6, fx: { dmgp: 15, thorn: 10, kb: 30 } },
  { id: 'rock', n: '바위 말씀', seq: ['iron', 'leaf', 'iron'], w: 'A', lv: 15, fx: { ac: 20, hp: 60, blk: 6 } },
  { id: 'cloud', n: '구름 말씀', seq: ['sky', 'star'], w: 'A', lv: 6, fx: { move: 15, wreg: 30 } },
  { id: 'sprout', n: '새싹 말씀', seq: ['leaf', 'sky'], w: 'J', lv: 6, fx: { hp: 40, lifek: 3 } },
  { id: 'luck', n: '행운 말씀', seq: ['star', 'leaf', 'star'], w: 'J', lv: 15, fx: { find: 40, crit: 4 } },
  { id: 'abyss', n: '굴 말씀', seq: ['deep', 'fire', 'deep'], w: 'W', lv: 20, fx: { dmgp: 35, lifek: 4, crit: 6, res: 10 } },
  { id: 'shade', n: '그림자 말씀', seq: ['deep', 'iron'], w: 'A', lv: 10, fx: { ac: 25, res: 20, thorn: 15 } },
  { id: 'whisper', n: '속삭임 말씀', seq: ['deep', 'star'], w: 'J', lv: 10, fx: { find: 30, crit: 5, lifek: 2 } },
  { id: 'zenith', n: '꼭대기 말씀', seq: ['spire', 'sky', 'spire'], w: 'W', lv: 25, fx: { aspd: 20, dmgp: 25, windk: 4 } },
  { id: 'updraft', n: '오름바람 말씀', seq: ['spire', 'leaf'], w: 'A', lv: 12, fx: { move: 15, hp: 50, res: 10 } }];
const RW_SLOT = s => s === 'weapon' || s === 'off' ? 'W' : s === 'ring' || s === 'amulet' || s === 'ear' ? 'J' : 'A';
// 드롭 때 홈 내기(보통·손본, 18%)
function runeHoles(it) { if (!it || it.g || it.u || it.set || it.r > 1 || Math.random() > .18) return it; const s = BASE[it.b].s, mx = s === 'weapon' || s === 'armor' || s === 'off' ? 3 : s === 'sail' ? 1 : 2; it.so = Array(ri(1, mx)).fill(null); return it; }
function runeWord(it) { if (!it.so || it.so.some(r => !r)) return null; const w = RW_SLOT(BASE[it.b].s); const R = RWORD.find(R => R.w === w && R.seq.length === it.so.length && R.seq.every((r, i) => r === it.so[i])); return R && (it.ilv || 1) >= R.lv ? R : null; }
// 순서는 맞는데 장비 레벨이 모자란 말씀(깨어나지 않음)
function runeSleep(it) { if (!it.so || it.so.some(r => !r)) return null; const w = RW_SLOT(BASE[it.b].s); return RWORD.find(R => R.w === w && R.seq.length === it.so.length && R.seq.every((r, i) => r === it.so[i]) && (it.ilv || 1) < R.lv) || null; }
function runeMods(it, add) { if (!it.so) return; for (const r of it.so) if (r) for (const [k, v] of Object.entries(RUNE[r][3])) add(k, v); const R = runeWord(it); if (R) for (const k in R.fx) add(k, R.fx[k]); }
function runeName(it, n) { const R = runeWord(it); return R ? '「' + R.n + '」 ' + n : n; }
function runeCard(it, P) { if (!it.so) return ''; const R = runeWord(it), L = [];
  L.push(`<div class="h">새김 홈 ${it.so.filter(Boolean).length}/${it.so.length}: ${it.so.map(r => r ? `<b style="color:${RUNE[r][1]}">${RUNE[r][0]}</b>` : '○').join(' ')}</div>`);
  const Z = !R && runeSleep(it); if (Z) L.push(`<div class="m" style="color:#c84a3a">「${Z.n}」은 아이템 레벨 ${Z.lv}부터 깨어나요 (지금 ${it.ilv || 1})</div>`);
  if (R) L.push(`<div class="a">「${R.n}」 ${Object.entries(R.fx).map(([k, v]) => afxText(k, v, P.cls)).join(', ')}</div>`);
  else { const w = RW_SLOT(BASE[it.b].s), can = RWORD.filter(R2 => R2.w === w && R2.seq.length === it.so.length && it.so.every((r, i) => !r || r === R2.seq[i]));
    if (can.length) L.push(`<div class="m">될 수 있는 말씀: ${can.map(R2 => `${R2.n}(${R2.seq.map(r => RUNE[r][0]).join('·')} · Lv ${R2.lv})`).join(' / ')}</div>`); }
  return L.join(''); }
// 가방: 고른 장비에 넣을 수 있는 돌 단추
function runeActs(P, it) { if (!it || it.g || !it.so || !it.so.includes(null)) return ''; let h = ''; for (const k in RUNE) { const n = count('rn_' + k); if (n) h += `<button class="sk-b" data-a="rune" data-r="${k}" style="border-color:${RUNE[k][1]}">${RUNE[k][0]} 새김돌 넣기 (${n})</button>`; } return h || '<p class="m" style="font-size:11.5px;width:100%;margin:2px 4px">새김돌이 생기면 빈 홈에 넣을 수 있어요</p>'; }
function runeInsert(P, it, k) { if (!it || !it.so) return; const i = it.so.indexOf(null); if (i < 0 || !count('rn_' + k)) return; const g = P.inv.find(x => x.g === 'rn_' + k); g.n--; if (g.n <= 0) P.inv.splice(P.inv.indexOf(g), 1);
  it.so[i] = k; sfx('ench'); const R = runeWord(it); if (R) { say(`새김 말씀 「${R.n}」 깨어남!`, '#ffd166'); G.flash = Math.max(G.flash, .15); } else { const Z = runeSleep(it); if (Z) say(`「${Z.n}」 순서는 맞아요 · 아이템 레벨 ${Z.lv}부터 깨어나요`, '#ff9a8a'); } calc(P); save(); }
// 새김돌 떨어뜨리기: 보통 1.2%, 정예 8%, 둥지지기 30%, 보스 1~2개(12/6 평가: 너무 흔함)
function runeDrop(m) { const D = m.D, ch = D.boss ? 1 : D.mini ? .3 : m.elite ? .08 : .012, n = D.boss ? (Math.random() < .35 ? 2 : 1) : Math.random() < ch ? 1 : 0;
  for (let i = 0; i < n; i++) { let r = Math.random() * 100, k = 'fire'; for (const q in RUNE_W) { r -= RUNE_W[q]; if (r < 0) { k = q; break; } } G.drops.push({ x: m.x + rnd(-.6, .6), y: m.y + rnd(-.6, .6), it: goods('rn_' + k), t: 0 }); } }
// 새김돌 그림: 둥근 돌 + 글자
function drawRune(it, X, Y, s, g) { const R = RUNE[GOODS[it.g].rune], cx = X + s / 2, cy = Y + s / 2, r = s * .34; g.save(); g.fillStyle = '#3a3440'; g.strokeStyle = R[1]; g.lineWidth = Math.max(1.5, s * .06);
  g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
  g.fillStyle = R[1]; g.font = `900 ${Math.round(s * .34)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(R[2], cx, cy + s * .02); g.restore(); }
// 자동 팔기: 0 끔, 1 보통, 2 보통·손본 (홈 있는 장비·전해진·한 벌은 빼요)
const ASELL_N = ['끔', '보통', '보통·손본'];
function asellOk(P, it) { const L = P.flags.asell || 0; return L && !it.g && !it.u && !it.set && !it.so && it.r < L && !it.lk; }
function asellBtn(P) { const L = P.flags.asell || 0; return `<div class="sk-row" style="margin:4px 0"><div class="f"><b>자동 팔기</b> ${ASELL_N[L]}<br><small style="color:#8a7458">주울 때 바로 금화로 바꿔요 (홈 있는 장비는 빼요)</small></div><button class="sk-b" data-a="asell">바꾸기</button></div>`; }

// 어둠 굴(12/6 BK '던전 포인트를 중간중간… 적정 레벨… 무섭고 어둡게'): 장마다 입구 하나, 3층.
// 바람탑 틀(떠도는 섬 8장 + 물결)을 빌려 쓰고, 안은 어둡게 그린다. 바깥 하늘은 그대로 낮.
const DG_FL = 3, DG_CD = 480;
const dgOn = () => !!(G && G.Wd && G.Wd.ch === 8 && G.P.roam && G.P.roam.dg);
// 권장 레벨: 이 장 들판 무리 가운데 가장 센 레벨 + 1
function dgLv(o) { let mx = 0; for (const pk of G.packs || []) if (!pk.boss && !pk.tw && pk.lv && pk.isl === o.isl) mx = Math.max(mx, pk.lv[1]); if (!mx) for (const pk of G.packs || []) if (!pk.boss && !pk.tw && pk.lv) mx = Math.max(mx, pk.lv[0]); return Math.max(2, mx + 1); }
function dgLeft(P, ch) { const t = ((P.flags.dg || {})[ch] || 0) + DG_CD * 1000 - Date.now(); return t > 0 ? Math.ceil(t / 60000) : 0; }
function dgGo(f, lv, from, cu, dd, wk) { const P = G.P, S = wk ? wkSpec(wk) : null, src = S ? S.src : from >= 4 && from <= 7 ? from : 4 + (from + 1) % 4; /* wk: 이번 주 굴(4zo-wkdg.js) = 모두 같은 땅·저주·지형 */
  P.roam = { src, seed: S ? (S.seed + f * 7919) % 1e9 : (Math.random() * 1e9) | 0, lv, boss: 1, from, tw: f, dg: lv, cu: cu || [], dd: dd || 1 }; if (S) P.roam.wk = S.wk; roamSetup(P.roam); goChapter(8); }
// 굴 저주(12/6 2차 평가 '반복할 이유'): 들어가기 전에 0~5개. 저주 하나마다 좋은 물건 찾기 +40%, 아이템 레벨 +1. 셋 이상 고르면 전해진 장비 하나 더.
const DG_CU = { boom: ['터지는 적', '쓰러진 적이 0.7초 뒤 터져요'], elite: ['정예 떼', '무리마다 정예가 거의 꼭 나와요'], fury: ['성난 굴', '적 피해 +25%, 빠르기 +20%'], swift: ['날랜 적', '적이 35% 더 빨리 움직여요'], many: ['떼거리', '물결마다 적이 3마리 더 나와요'] };
// 굴 깊이(12/6 3차 평가 '반복'): 3층을 다 깨면 한 단계 더 깊이 들어갈 수 있어요(최대 10). 한 단계마다 적 레벨 +2, 생명력 +15%, 좋은 물건 찾기 +30%.
// 깊이 3부터 「깊은 굴 새김돌」(굴에서만 나와요), 깊이 5부터 전해진 장비 30%, 깊이 10은 꼭 하나.
const DG_DMAX = 10; let DGDEP = 0;
const dgDeep = P => Math.min(DG_DMAX, ((P.flags && P.flags.dgD) || 0) + 1);
let DGO = null, DGSEL = {};
function dgHtml() { const o = DGO; if (!o) return ''; const n = Object.keys(DGSEL).filter(k => DGSEL[k]).length;
  const P = G.P, mx = dgDeep(P); DGDEP = Math.max(1, Math.min(mx, DGDEP || mx)); const dd = DGDEP;
  let h = `<div class="sk-bx" style="max-width:520px"><button class="sk-x" data-a="x">✕</button><h3>어둠 굴 <small style="font-size:12px;color:#8a7458">권장 Lv ${o.lv + (dd - 1) * 2} · 3층</small></h3>`
    + `<div class="sk-row"><div class="f"><b>깊이 ${dd}</b> / 열린 깊이 ${mx}<br><small>${dd >= 3 ? '깊은 굴 새김돌이 나와요' : '깊이 3부터 깊은 굴 새김돌이 나와요'}${dd >= 5 ? ' · 전해진 장비 ' + (dd >= DG_DMAX ? '꼭 하나' : '30%') : ''}</small></div><button class="sk-b" data-a="dgd" data-k="-1">얕게</button><button class="sk-b" data-a="dgd" data-k="1">깊게</button></div>`
    + `<p class="m" style="font-size:12px;margin:2px 0">저주 하나마다 좋은 물건 찾기 +40%, 아이템 레벨 +1. 셋 이상이면 전해진 장비 하나 더.</p>`;
  h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:4px 0">'; for (const k in DG_CU) h += `<button class="sk-b${DGSEL[k] ? ' p' : ''}" data-a="dgc" data-k="${k}" style="text-align:left;line-height:1.25;padding:5px 8px">${DGSEL[k] ? '☑' : '☐'} ${DG_CU[k][0]}<br><small style="font-weight:500;opacity:.8">${DG_CU[k][1]}</small></button>`; h += '</div>';
  return h + `<div class="sk-acts"><button class="sk-b g" data-a="dgin">들어가기 (저주 ${n}개)</button></div>${wkRow()}</div>`; }
function dgEnter(o) { const P = G.P, ch = G.Wd.ch; if (dgLeft(P, ch)) return; o.h = 0; sfx('lvl'); const cu = Object.keys(DGSEL).filter(k => DGSEL[k]), dd = Math.max(1, Math.min(dgDeep(P), DGDEP || 1)); DGO = null; dgGo(1, o.lv + (dd - 1) * 2, ch, cu, dd); }
// 입구 위에 서 있으면 1.2초 뒤 들어간다(지나가다 잘못 들어가지 않게)
function dgTick(o, d, dt) { const P = G.P; if (o.off) { if (d > 1.3) o.off = 0; return; } if (d > .9) { o.h = 0; if (d < 6 && !o.told) { o.told = 1; say(`근처에 어둠 굴이 있어요 · 권장 Lv ${o.lv} · 입구에 잠깐 서 있으면 들어가요`, '#c9a8ff', 1); } return; }
  const left = dgLeft(P, G.Wd.ch); if (left) { if (!o.cdTold || G.t - o.cdTold > 6) { o.cdTold = G.t; say(`어둠 굴이 아직 닫혀 있어요 · ${left}분 뒤`, '#c9a8ff', 1); } return; }
  o.h = (o.h || 0) + dt; if (o.h >= 1.2 && !PANEL) { o.h = 0; DGO = o; o.off = 1; openPanel('dg'); } }
function dgDraw(o, sx, sy, t) { const left = dgLeft(G.P, G.Wd.ch);
  if (!left && Math.random() < .25) G.parts.push({ k: 'spark', x: o.x + rnd(-.5, .5), y: o.y + rnd(-.3, .3), z: rnd(2, 20), vx: 0, vy: 0, vz: rnd(20, 60), t: 0, life: rnd(.8, 1.4), c: pick(['#8a4ac8', '#c9a8ff', '#3a1a5a']), s: rnd(2, 4) });
  x.save(); x.translate(sx, sy); x.scale(1.5, 1.5); x.translate(-sx, -sy); x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(sx, sy + 2, 30, 13, 0, 0, TAU); x.fill();
  x.fillStyle = '#5a5060'; x.strokeStyle = '#2a2230'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx - 28, sy); x.quadraticCurveTo(sx - 30, sy - 44, sx, sy - 50); x.quadraticCurveTo(sx + 30, sy - 44, sx + 28, sy); x.closePath(); x.fill(); x.stroke();
  const g = x.createRadialGradient(sx, sy - 14, 2, sx, sy - 14, 22); g.addColorStop(0, '#000'); g.addColorStop(.7, '#120a1c'); g.addColorStop(1, left ? '#2a2230' : '#3a1a5a'); x.fillStyle = g;
  x.beginPath(); x.moveTo(sx - 18, sy - 1); x.quadraticCurveTo(sx - 19, sy - 34, sx, sy - 38); x.quadraticCurveTo(sx + 19, sy - 34, sx + 18, sy - 1); x.closePath(); x.fill();
  if (!left) { const p = .5 + Math.sin(t * 2.4) * .5; x.fillStyle = `rgba(255,60,60,${.55 + p * .4})`; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(sx + s * 5, sy - 20, 2.2, 1.3, 0, 0, TAU); x.fill(); }
    if (o.h) { x.strokeStyle = '#c9a8ff'; x.lineWidth = 3; x.beginPath(); x.arc(sx, sy - 22, 26, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, o.h / 1.2)); x.stroke(); } }
  x.font = '800 11px system-ui'; x.textAlign = 'center'; const s = left ? `어둠 굴 · ${left}분 뒤` : `어둠 굴 · 권장 Lv ${o.lv}`, w = x.measureText(s).width + 12;
  x.fillStyle = 'rgba(20,10,30,.82)'; x.fillRect(sx - w / 2, sy - 70, w, 17); x.fillStyle = left ? '#a89cb0' : G.P.lv + 2 < o.lv ? '#ff8a8a' : '#e0c8ff'; x.fillText(s, sx, sy - 58); x.restore(); }
// 굴 안 물결: 층마다 세지고, 3층 마지막엔 둥지지기 + 정예
function dgWave(f, w, last, M) { const R = G.P.roam, L = R.dg + f - 1, n = Math.min(12, 3 + f + (w - 1) + ((G.P.roam.cu || []).includes('many') ? 3 : 0)), kinds = pick([[M.a, M.b], [M.c, M.a], [M.d, M.b], [M.a, M.d]]);
  const cu = R.cu || [], pk = { lv: [L, L + 1], kinds, n, elite: last || Math.random() < (cu.includes('elite') ? .9 : .35) ? ri(1, ELITE.length) : 0 }; if (last && f === DG_FL) pk.lead = M.k; return pk; }
function dgScale(m, f) { const R = G.P.roam, dd = R.dd || 1, k = (1.15 + (f - 1) * .15) * (R.wk ? wkHp(dd) : 1 + (dd - 1) * .15), kd = R.wk ? wkDm(dd) : 1, cu = R.cu || []; m.hp = m.mhp = Math.round(m.mhp * k); m.dmg = m.dmg.map(v => v * (1.05 + (f - 1) * .08) * kd * (cu.includes('fury') ? 1.25 : 1)); if (cu.includes('fury')) m.spd *= 1.2; if (cu.includes('swift')) m.spd *= 1.35; if (cu.includes('boom')) m.tr = 'boom'; if (R.wk) wkMob(m); /* 이번 주 규칙 */ }
function dgPrize(lv, P, fb) { for (let i = 0; i < 30; i++) { const it = rollDrop(lv, P.find + 300 + (fb || 0), P.cls); if (it && (it.u || it.set || it.r >= 2)) return it; } return rollDrop(lv, P.find + 300, P.cls); }
function dgClear(f, put) { const P = G.P, R = P.roam, nc = (R.cu || []).length, dd = R.dd || 1, lv = Math.min(99, R.dg + f + dT().ilv + nc), fb = nc * 40 + (dd - 1) * 30;
  put({ gold: Math.round((30 + R.dg * 8) * f * dT().gold) }); put(rollDrop(lv, P.find + 100 + fb, P.cls));
  if (f < DG_FL) { say(`어둠 굴 ${f}층을 지났어요. 보랏빛 기둥에 들어가면 ${f + 1}층`, '#c9a8ff'); return; }
  if (R.wk) { wkClear(R, dd, lv, fb, nc, put); return; }
  dgLoot(dd, nc, lv, fb, put); if (dd >= ((P.flags.dgD || 0) + 1)) { P.flags.dgD = Math.min(DG_DMAX, dd); if (dd < DG_DMAX) say(`어둠 굴 깊이 ${dd + 1}이 열렸어요`, '#c9a8ff'); } DGDEP = 0; const D = P.flags.dg = Object.assign({}, P.flags.dg); D[R.from] = Date.now(); P.flags.dgN = (P.flags.dgN || 0) + 1;
  say('어둠 굴을 다 깼어요! 이름난 장비 이상 2개와 새김돌이 떨어졌어요. 보랏빛 기둥으로 나가요', '#ffd166'); }
/* 굴지기 보상(보통 굴·이번 주 굴 첫 클리어가 같이 씀) */
function dgLoot(dd, nc, lv, fb, put) { const P = G.P;
  { const a = dgPrize(lv + 1, P, fb), b = dgPrize(lv + 1, P, fb); if (dd >= 4) { pwAddDeep(a); say('깊은 굴의 선물: 끝 콘텐츠에서만 나오는 힘 옵션!', '#c9a8ff'); } if (dd >= 7) pwAddDeep(b); put(a); put(b); } /* 12/7 r9 끝 콘텐츠 사다리 */ if (nc >= 3 || dd >= DG_DMAX || dd >= 5 && Math.random() < .3) { let u = null; for (let i = 0; i < 400 && !u; i++) { const d = rollDrop(lv + 1, P.find + 2000, P.cls); if (d && d.u) u = d; } if (u) put(u); } for (let i = 0; i < 2; i++) { let r = Math.random() * 100, k = 'fire'; for (const q in RUNE_W) { r -= RUNE_W[q]; if (r < 0) { k = q; break; } } put(goods('rn_' + k)); }
  if (Math.random() < .15) put(goods('rn_storm')); // 굴지기만 주는 기회: 폭풍 새김돌 15%
  grailDrop(dd, lv + 1, put); if (dd >= 3) for (let i = 0; i < (dd >= 6 ? 2 : 1); i++) put(goods('rn_deep'));
  if (Math.random() < .5) put(goods('bhone')); }
// 기둥에 들어갈 때 바닥에 남은 보상을 챙겨 준다(놓치고 나가지 않게)
function dgGrab() { for (const d of G.drops.slice()) if (!d.got) pickUp(d); G.drops = G.drops.filter(d => !d.got); }
function dgOut() { const P = G.P, from = P.roam.from || 1; P.roam.tw = 0; P.roam.dg = 0; goChapter(from); }
// 어둠: 화면 전체를 어둡게, 주인공 둘레만 등불처럼 밝게(살짝 깜박임)
function dgDark(cw, ch, V) { if (!dgOn()) return; const P = G.P, [hx, hy] = iso(P.x, P.y), sx = V.ox + hx * V.Z, sy = V.oy + (hy - 20) * V.Z, fl = 1 + Math.sin(G.t * 9) * .015, r = Math.hypot(cw, ch) * .62 * fl;
  // 12/6 BK '너무 어두워, 분위기만 어둡게': 화면은 잘 보이게, 색은 차갑고 바랜 돌빛 + 가장자리만 어둡게
  // 12/7 r17 '보랏빛 칠한 섬': 굴마다 제 빛깔 — 보통 굴은 화롯불 같은 따뜻한 빛, 이번 주 굴은 수정 같은 차가운 청록 빛(4zq-place.js 바닥·화로·수정과 짝)
  const wk = !!G.P.roam.wk, VG = wk ? ['6,16,24', '4,10,18'] : ['26,14,6', '14,7,3'];
  x.save(); x.globalCompositeOperation = 'saturation'; x.globalAlpha = .25; x.fillStyle = '#808080'; x.fillRect(0, 0, cw, ch); x.globalCompositeOperation = 'multiply'; x.globalAlpha = 1; x.fillStyle = wk ? '#b2c6cc' : '#d4c0a8'; x.fillRect(0, 0, cw, ch); x.restore();
  x.save(); for (let i = 0; i < 26; i++) { const s = (i * 97.3) % 1, ux = ((s * cw + G.t * (8 + i % 5 * 3)) % (cw + 40)) - 20, uy = ((((i * 53.7 % 1) * ch + Math.sin(G.t * .7 + i) * 14 - G.t * (wk ? 4 : 10) * (1 + i % 3)) % ch) + ch) % ch; x.globalAlpha = .18 + .14 * Math.sin(G.t * 2 + i); x.fillStyle = wk ? (i % 4 ? '#bff4ee' : '#7fe8ff') : (i % 4 ? '#ffc890' : '#ff8a4a'); x.beginPath(); x.arc(ux, uy, i % 4 ? 1.4 : 1.1, 0, TAU); x.fill(); } x.restore(); /* 떠오르는 불티 / 수정 가루 */
  const g = x.createRadialGradient(sx, sy, r * .38, sx, sy, r); g.addColorStop(0, `rgba(${VG[0]},0)`); g.addColorStop(.6, `rgba(${VG[0]},.24)`); g.addColorStop(1, `rgba(${VG[1]},.58)`); x.fillStyle = g; x.fillRect(0, 0, cw, ch); }
// 굴 소리(12/6 2차 평가 '분위기'): 낮게 웅웅거리는 소리 + 가끔 멀리서 울리는 소리. 굴을 나가면 꺼져요.
let DGA = null;
function dgAudio(dt) { const on = dgOn() && A.ctx && !A.muted;
  if (on && !DGA) { const c = A.ctx, g = c.createGain(), lp = c.createBiquadFilter(), lfo = c.createOscillator(), lg = c.createGain(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 320;
    const os = [55, 82.4, 110.6].map((f, i) => { const o = c.createOscillator(); o.type = i === 1 ? 'triangle' : 'sawtooth'; o.frequency.value = f; o.detune.value = i * 7 - 7; const og = c.createGain(); og.gain.value = i === 2 ? .12 : .3; o.connect(og); og.connect(lp); o.start(); return o; });
    lfo.frequency.value = .13; lg.gain.value = 120; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(); lp.connect(g); g.connect(A.mus || A.master); g.gain.setTargetAtTime(.05, c.currentTime, 1.2); DGA = { g, os, lfo, t: 4 }; }
  else if (!on && DGA) { const c = A.ctx, D = DGA; DGA = null; if (c) { D.g.gain.setTargetAtTime(0, c.currentTime, .4); setTimeout(() => { for (const o of D.os) o.stop(); D.lfo.stop(); D.g.disconnect(); }, 2000); } }
  if (DGA && (DGA.t -= dt) <= 0) { DGA.t = rnd(6, 13); const f = pick([92, 110, 123, 146]); t2(f, 2.2, 'sine', .05, f * .94, 0, .7); if (Math.random() < .5) n2(.9, .03, 200, 80, 1, .3, .6); } }
// 굴 바닥: 쓰러진 적 자리에 검붉은 자국이 20초 남아요
function dgStain(m) { if (!dgOn()) return; (G.dgSt || (G.dgSt = [])).push({ x: m.x, y: m.y, t: G.t, r: rnd(.5, .8), a: Math.random() * TAU }); if (G.dgSt.length > 40) G.dgSt.shift(); }
function dgGround() { if (!dgOn() || !G.dgSt) return; x.save(); for (const s of G.dgSt) { const age = G.t - s.t; if (age > 20) continue; const [sx, sy] = iso(s.x, s.y); x.globalAlpha = .4 * Math.min(1, (20 - age) / 4); x.fillStyle = '#3a1020';
  x.beginPath(); x.ellipse(sx, sy, s.r * 40, s.r * 18, 0, 0, TAU); x.fill(); x.fillStyle = '#5a1a2a'; x.beginPath(); x.ellipse(sx + Math.cos(s.a) * 10, sy + Math.sin(s.a) * 4, s.r * 14, s.r * 6, 0, 0, TAU); x.fill(); } x.restore(); }

// 정예 기운과 갈래 버팀(12/6 2차 평가 '전투에서 전술을 바꿀 이유가 없다').
// 기운: 무리 우두머리가 두르면 무리 전체가 세져요(우두머리를 먼저 잡으면 풀려요). 버팀: 정예 일부는 한 갈래 스킬 피해를 60% 덜 받아요.
const AURA = { haste: ['질풍 기운', '#7fd1ff'], fury: ['성난 기운', '#ff6a4a'], mend: ['되살림 기운', '#8ad86a'] };
function auraPack(pk) { if (!pk.mobs || !pk.mobs.length || pk.boss || pk.ev) return; const L = pk.mobs.find(m => m.elite) || null;
  for (const m of pk.mobs) if (m.elite && Math.random() < .45) m.rb = ri(0, 2);
  const lv = pk.lv ? pk.lv[0] : 1; if (pk.mobs.length < 2 || !(L ? Math.random() < .5 : lv >= 8 && Math.random() < .07)) return;
  const k = pick(Object.keys(AURA)), A = L || pk.mobs[0]; pk.au = k; pk.auL = A; A.auL = 1;
  for (const m of pk.mobs) { if (k === 'haste') { m.spd *= 1.22; m.cdm = (m.cdm || 1) * .85; } if (k === 'fury') m.dmg = m.dmg.map(v => v * 1.25); } }
function auraOff(pk) { const k = pk.au; pk.au = null; for (const m of pk.mobs) { if (m.dead) continue; if (k === 'haste') { m.spd /= 1.22; m.cdm = (m.cdm || 1) / .85; } if (k === 'fury') m.dmg = m.dmg.map(v => v / 1.25); }
  const m = pk.auL; G.txt.push({ x: m.x, y: m.y, z: 2.4, t: 0, s: `${AURA[k][0]} 풀림`, c: AURA[k][1], pop: 1 }); sfx('dodge'); }
function auraTick(dt) { if (!G || !G.packs) return; roleTick(dt); for (const pk of G.packs) { if (!pk.au || !pk.mobs) continue; const L = pk.auL;
  if (!L || L.dead) { auraOff(pk); continue; }
  if (!pk.auTold && pk.mobs.some(m => !m.dead && m.st !== 'idle')) { pk.auTold = 1; G.txt.push({ x: L.x, y: L.y, z: 3.1, t: 0, s: `${AURA[pk.au][0]} · 우두머리를 먼저!`, c: AURA[pk.au][1], pop: 1 }); }
  if (pk.au === 'mend') for (const m of pk.mobs) if (!m.dead && m.hp < m.mhp) m.hp = Math.min(m.mhp, m.hp + m.mhp * .025 * dt); }
  for (const m of G.mobs) if (m.rb != null && !m.rbTold && !m.dead && m.st !== 'idle') { m.rbTold = 1; const B = BRANCH[G.P.cls]; if (B) G.txt.push({ x: m.x, y: m.y, z: 2.8, t: 0, s: `${B[m.rb]} 스킬에 강해요`, c: '#c8c0b0', pop: 1 }); } }
// 버팀: hitMob에서 부른다
function auraResist(m, sk, dmg) { if (m.rb == null || !sk || sk.br !== m.rb) return dmg; if (!m.rbT || G.t - m.rbT > 1.5) { m.rbT = G.t; G.txt.push({ x: m.x, y: m.y, z: 2.2, t: 0, s: '버팀!', c: '#a8a8b8', pop: 1 }); } return Math.max(1, Math.round(dmg * .4)); }
// 바닥: 기운 두른 무리는 발밑에 색 고리, 버티는 적은 회색 방패 테
function auraGround() { if (!G || !G.packs) return; x.save();
  for (const pk of G.packs) { if (!pk.au || !pk.mobs) continue; const c = AURA[pk.au][1], pu = .5 + .5 * Math.sin(G.t * 4);
    for (const m of pk.mobs) { if (m.dead) continue; const [sx, sy] = iso(m.x, m.y), L = m === pk.auL; x.globalAlpha = (L ? .75 : .45) + pu * .2; x.strokeStyle = c; x.lineWidth = L ? 3 : 2; x.beginPath(); x.ellipse(sx, sy, L ? 30 : 20, L ? 15 : 10, 0, 0, TAU); x.stroke(); } }
  for (const m of G.mobs) { if (m.dead || m.rb == null) continue; const [sx, sy] = iso(m.x, m.y); x.globalAlpha = .7; x.strokeStyle = '#d8d8e8'; x.lineWidth = 2.5; x.setLineDash([4, 4]); x.beginPath(); x.ellipse(sx, sy, 24, 12, 0, 0, TAU); x.stroke(); x.setLineDash([]); }
  x.restore(); }
// 스킬 20레벨로 바뀐 날(12/6) 예전 저장은 스킬 점수를 한 번 무료로 돌려준다(다시 나누기 무료 1번은 그대로 남겨 둠)
function skMigrate(P) { P.flags.sk20 = 1; let n = treeSpent(P); for (const k in P.sk) n += P.sk[k]; n -= 1; if (n <= 0) return; const st = CLS_START[P.cls][2];
  P.tree = {}; P.sk = { [st]: 1 }; P.fork = {}; P.fork2 = {}; P.cdx = {}; P.skp += n; P.slots = P.slots.map(x2 => x2 === 'ult' ? 'ult' : null); autoSlots(P); calc(P); save();
  setTimeout(() => say(`스킬이 20레벨까지 오르도록 바뀌어서 스킬 점수 ${n}점을 돌려 드렸어요. 기술(S)에서 다시 찍어 주세요`, '#ffd166'), 1500); }
// 적 역할(12/6 3차 평가 '누구부터 잡을지 고민할 거리'): 같은 그림의 적에게 역할을 붙여요.
// 무당: 6초마다 쓰러진 동료 하나를 일으켜요. 부름꾼: 7초마다 작은 졸개 둘을 불러요(최대 6). 방패병: 공격하지 않을 때 받는 피해 -70%(기절·공격 중엔 그대로).
const ROLE = { shaman: ['무당', '#c08aff'], summ: ['부름꾼', '#ffb04a'], shield: ['방패병', '#c8c0b0'] };
function rolePack(pk) { if (!pk.mobs || pk.mobs.length < 3 || pk.boss || pk.ev) return; const lv = pk.lv ? pk.lv[0] : 1; if (lv < 5 || Math.random() > .25) return;
  const c = pk.mobs.filter(m => !m.elite && !m.D.big && !m.D.mini && !m.carry); if (!c.length) return; const m = pick(c), k = pick(Object.keys(ROLE)); m.role = k; m.rt = k === 'shaman' ? 6 : 7;
  if (k === 'shield') { m.hp = m.mhp = Math.round(m.mhp * 1.3); } if (k === 'summ' || k === 'shaman') { m.hp = m.mhp = Math.round(m.mhp * .85); m.xpm = (m.xpm || 1) * 2; } }
function roleSpawn(src, t, x2, y2, lv, k) { const pk = src.pk; const m = mkMob(t, x2, y2, Math.max(1, lv), 0); m.hp = m.mhp = Math.max(1, Math.round(m.mhp * k)); m.sum = 1; m.xpm = .25; m.st = 'chase'; m.pk = pk; if (src.tw) { m.tw = 1; m.hx = src.hx; m.hy = src.hy; } if (pk) { pk.mobs.push(m); } G.mobs.push(m); G.fx.push({ k: 'ring', x: x2, y: y2, r: .9, t: 0, life: .4, c: ROLE[src.role][1] }); return m; }
function roleTick(dt) { for (const m of G.mobs) { if (!m.role || m.dead || m.st === 'idle' || m.stun > 0) continue; if ((m.rt -= dt) > 0) continue;
  if (m.role === 'shaman') { m.rt = 6; const pk = m.pk, d = pk && pk.mobs.find(q => q.dead && !q.rev && !q.sum && q !== m && hyp(q.x - m.x, q.y - m.y) < 5); if (d) { d.rev = 1; roleSpawn(m, d.t, d.x, d.y, d.lv, .5); G.txt.push({ x: m.x, y: m.y, z: 2.6, t: 0, s: '일어나라!', c: ROLE.shaman[1], pop: 1 }); sfx('ench'); } }
  else if (m.role === 'summ') { m.rt = 7; const n = G.mobs.filter(q => q.sum && !q.dead && q.pk === m.pk).length; if (n < 6) { for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, x2 = m.x + Math.cos(a) * 1.2, y2 = m.y + Math.sin(a) * 1.2; if (walk(G.Wd, x2, y2)) roleSpawn(m, m.t, x2, y2, m.lv - 1, .4); } G.txt.push({ x: m.x, y: m.y, z: 2.6, t: 0, s: '불러라!', c: ROLE.summ[1], pop: 1 }); } } } }
function roleBlock(m, dmg) { if (m.role !== 'shield' || m.stun > 0 || m.an === 'atk') return dmg; if (!m.blT || G.t - m.blT > 1.2) { m.blT = G.t; G.txt.push({ x: m.x, y: m.y, z: 2.2, t: 0, s: '방패!', c: '#c8c0b0', pop: 1 }); } return Math.max(1, Math.round(dmg * .3)); }
function roleGround() { x.save(); x.font = '800 10px system-ui'; x.textAlign = 'center'; for (const m of G.mobs) { if (!m.role || m.dead) continue; const [sx, sy] = iso(m.x, m.y), R = ROLE[m.role], w = x.measureText(R[0]).width + 8;
  x.globalAlpha = .9; x.fillStyle = 'rgba(20,16,24,.75)'; x.fillRect(sx - w / 2, sy + 8, w, 13); x.fillStyle = R[1]; x.fillText(R[0], sx, sy + 18); } x.restore(); }

// 힘 옵션(12/6 2차 평가 '전설이 숫자만 다르다'): 스킬 동작을 바꾸는 옵션. 전해진 장비마다 하나씩, 이름난 장비에 5%로 하나.
// 예전에 주운 전해진 장비도 이름표(UPW)로 바로 붙어요(저장에 따로 넣지 않음).
const PW_KEYS = ['pzap', 'pecho', 'pnova', 'pcdk', 'ptwin'];
AFX.push({ k: 'pzap', d: '스킬 치명타 때 {}% 확률로 번개가 둘레 적 2마리에게 튀어요', w: '', v: [20, 30], pw: 1 },
  { k: 'pecho', d: '스킬을 쓰면 {}% 확률로 한 번 더 나가요(45% 힘)', w: '', v: [10, 18], pw: 1 },
  { k: 'pnova', d: '적을 쓰러뜨리면 {}% 확률로 바람이 터져 둘레를 쳐요', w: '', v: [20, 35], pw: 1 },
  { k: 'pcdk', d: '적을 쓰러뜨릴 때마다 스킬 다시 쓰기 -{}초', w: '', v: [.3, .5], pw: 1 },
  { k: 'ptwin', d: '3연타 마무리가 한 번 더 나가요', w: '', v: [1, 1], pw: 1 });
for (const a of AFX.slice(-5)) AFXK[a.k] = a;
const UPW = {}; UNIQ.forEach((U, i) => { const k = PW_KEYS[i % PW_KEYS.length], a = AFXK[k]; UPW[U.id] = [k, a.v[1]]; });
// 12/7 r9 '전리품 폭'(스팀 r7: 힘 옵션 5종뿐): 힘 옵션 5종 더. 예전 전해진 장비의 힘 옵션(UPW)은 그대로 두고, 이름난 장비가 굴리는 힘 옵션(pwRoll)과 끝 콘텐츠 장비에서 나옴
const PW_NEW = ['pvamp', 'pchill', 'pblade', 'pburn', 'pshock'];
AFX.push({ k: 'pvamp', d: '치명타로 준 피해의 {}%만큼 생명력을 되찾아요', w: '', v: [3, 6], pw: 1 },
  { k: 'pchill', d: '스킬에 맞은 적이 {}% 확률로 1초 얼어붙어요', w: '', v: [8, 15], pw: 1 },
  { k: 'pblade', d: '스킬을 쓰면 {}% 확률로 바람 칼날 둘이 3초 동안 둘레를 돌아요', w: '', v: [20, 35], pw: 1 },
  { k: 'pburn', d: '적을 쓰러뜨리면 {}% 확률로 그 자리에 3초 동안 불길이 남아요', w: '', v: [25, 40], pw: 1 },
  { k: 'pshock', d: '맞으면 {}% 확률로 둘레에 충격파가 퍼져 적을 밀어내요', w: '', v: [15, 25], pw: 1 });
for (const a of AFX.slice(-5)) AFXK[a.k] = a;
const PW_ALL = PW_KEYS.concat(PW_NEW);
// 새 힘 옵션 5종은 끝 콘텐츠 전용: 어둠 굴 깊이 4 이상 마지막 상자, 바람탑 20층부터의 선물에서만(pwRollDeep)
function pwRollDeep() { const k = pick(PW_NEW), a = AFXK[k]; return [k, ri(a.v[0], a.v[1])]; }
function pwAddDeep(it) { if (it && !it.u && !it.set && it.af && !it.af.some(a => AFXK[a[0]] && AFXK[a[0]].pw)) { it.af.push(pwRollDeep()); it.deep = 1; } return it; }
function pwRoll() { const k = pick(PW_KEYS), a = AFXK[k]; return [k, k === 'pcdk' ? a.v[0] + Math.round(Math.random() * 2) / 10 : ri(a.v[0], a.v[1])]; }
// 번개 튀기기: hitMob에서 부른다
function pwZap(m, dmg, crit, o) { const P = G.P; const sk = o.sk || SKNOW; if (!crit || o.zap || !sk || !(skMod(P, sk.id, 'zap') || gfx(P, 'storm') || P.pw && P.pw.zap && Math.random() * 100 < P.pw.zap)) return;
  const L = G.mobs.filter(q => q !== m && !q.dead && !q.fl && hyp(q.x - m.x, q.y - m.y) < 3.2).sort((a, b) => hyp(a.x - m.x, a.y - m.y) - hyp(b.x - m.x, b.y - m.y)).slice(0, 2);
  for (const q of L) { const dx = q.x - m.x, dy = q.y - m.y, d = hyp(dx, dy) || 1; G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: dx / d, dy: dy / d, len: d, t: 0, life: .2, s: 0, c: '#9fe4ff' }); hitMob(q, Math.max(1, Math.round(dmg * .5)), false, { zap: 1 }); }
  if (L.length) sfx('bolt'); }
function pwKill(m) { const P = G.P; if (!P.pw) return; if (P.pw.burn && Math.random() * 100 < P.pw.burn) pwSpot(m.x, m.y, .35, 3, 1.1); if (P.pw.cdk) for (const k in P.cds) P.cds[k] = Math.max(0, P.cds[k] - P.pw.cdk);
  if (gfx(P, 'gale') || P.pw.nova && Math.random() * 100 < P.pw.nova) { const d = Math.max(3, Math.round(weapAvg(P, false) * 1.6 * (1 + P.dmgp / 100))); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1.8, t: 0, life: .35, c: '#bfefff' });
    for (const q of G.mobs) if (!q.dead && q !== m && hyp(q.x - m.x, q.y - m.y) < 1.8) hitMob(q, d, false, { nova: 1 }); } }
// 전해진 장비의 집중(12/6 3차 평가 '전설이 스킬을 바꾸지 않는다'): 전해진 장비마다 내 직업 스킬 하나를 골라 +2~3과 동작 하나를 바꿔요.
// 같은 장비라도 직업마다 고르는 스킬이 달라요(이름표로 정해져서 늘 같아요).
const UF_M = { cd: '다시 쓰기 -40%', echo: '쓰면 늘 한 번 더 나가요(45% 힘)', free: '바람을 쓰지 않아요', zap: '치명타면 늘 번개가 튀어요', big: '피해 +40%' };
const UF_K = Object.keys(UF_M);
function ufHash(s) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
function ufocOf(uid, cls) { const U = UNIQ.find(u => u.id === uid), L = SKILLS[cls]; if (!U || !L) return null; const h = ufHash(uid + cls); const k = L[h % 6]; /* 셋째 스킬이 생겨도 옛 고유 장비가 고른 스킬은 그대로(앞 6개) */ return { id: k.id, n: U.lv >= 20 ? 3 : 2, m: UF_K[(h >>> 5) % UF_K.length], sh: (h >>> 11) % 2 ? null : UF_FAN.has(k.t) ? ((h >>> 13) % 2 ? 'chain' : 'fan') : ['ring', 'orbit', 'trail'][(h >>> 13) % 3] }; }
// 12/7 r6 '기술 모양을 바꾸는 고유 장비': 고유 장비 절반은 수치에 더해 기술 모양도 바꿈(겨누는 기술은 양옆 두 갈래, 나머지는 바람 고리). 기존 수치 바꿈(m)은 그대로 두고 더하기만 함
const UF_FAN = new Set(['line', 'cone', 'bolt', 'pshot', 'shoot', 'twister', 'net']), UF_S = { fan: '양옆으로 두 갈래 더 나가요(45% 힘)', ring: '쓸 때 둘레로 바람 고리가 퍼져요(50% 힘)', chain: '번개가 가까운 적 넷에게 이어 튀어요(40% 힘)', orbit: '바람 칼날 둘이 3초 동안 둘레를 돌아요(30% 힘)', trail: '2.5초 동안 지나간 자리에 불길이 남아요(25% 힘)' };
function ufocCalc(P) { P.skf = {}; P.skm = {}; P.sks = {}; for (const s in P.eq) { const it = P.eq[s]; if (!it || !it.u || !it.id) continue; const f = ufocOf(it.u, P.cls); if (!f) continue; P.skf[f.id] = (P.skf[f.id] || 0) + f.n; P.skm[f.id] = f.m; if (f.sh) P.sks[f.id] = f.sh; } }
const skMod = (P, id, k) => !!(P.skm && P.skm[id] === k);
function ufocText(it, cls) { const f = ufocOf(it.u, cls); if (!f) return ''; const s = skillOf(cls, f.id); return `<div class="a" style="color:#e0a020">✦ 「${s.name}」 +${f.n} · ${UF_M[f.m]}</div>` + (f.sh ? `<div class="a" style="color:#ffb347">✦ 「${s.name}」 모양 바뀜: ${UF_S[f.sh]}</div>` : ''); }

// ---- 12/7 r9 새 힘 옵션·기술 모양 처리 ----
// 불길 자리(PWT): 불 웅덩이·지나간 자리. tbTick(4za)에서 pwTick을 부름
const PWT = [];
function pwSpot(x0, y0, mult, life, r) { if (PWT.length > 40) PWT.shift(); PWT.push({ x: x0, y: y0, m: mult, t: 0, life, r: r || .9, tk: 0 }); }
function pwTick(dt) { const P = G.P; if (!P) return;
  if (P.trailT > G.t && !P.dead) { P.trailK = (P.trailK || 0) - dt; if (P.trailK <= 0) { P.trailK = .14; pwSpot(P.x, P.y, P.trailM, 1.6, .7); } }
  for (let i = PWT.length - 1; i >= 0; i--) { const e = PWT[i]; e.t += dt; e.tk -= dt; if (e.t > e.life) { PWT.splice(i, 1); continue; }
    if (Math.random() < .45) G.parts.push({ k: 'spark', x: e.x + rnd(-e.r, e.r) * .7, y: e.y + rnd(-e.r, e.r) * .7, z: 2, vx: 0, vy: 0, vz: rnd(40, 110), t: 0, life: .45, c: pick(['#ff9a4a', '#ffd166', '#ff6a3a']), s: 2.2 });
    if (e.tk <= 0) { e.tk = .5; for (const m of mobsIn(m => hyp(m.x - e.x, m.y - e.y) < e.r + m.r)) { const [d, c] = rollDmg(P, m, e.m); hitMob(m, d, c, { tick: 1, pwt: 1 }); } } } }
// 둘레를 도는 바람 칼날 둘
function pwOrbit(P, mult, dur) { const n = Math.round(dur / .15), a0 = Math.random() * TAU; for (let i = 0; i < n; i++) G.areas.push({ k: 'delay', t: -i * .15, fn: () => { if (P.dead) return;
  for (let j = 0; j < 2; j++) { const a = a0 + i * .55 + j * Math.PI, ox = P.x + Math.cos(a) * 1.4, oy = P.y + Math.sin(a) * 1.4; G.fx.push({ k: 'slash', x: ox, y: oy, dx: -Math.sin(a), dy: Math.cos(a), len: .7, t: 0, life: .16, s: j, c: '#e8fbff' });
    if (i % 2 === 0) for (const m of mobsIn(m => hyp(m.x - ox, m.y - oy) < .6 + m.r)) { const [d, c] = rollDmg(P, m, mult); hitMob(m, d, c, { kb: .6, orb: 1 }); } } } }); }
// 번개가 가까운 적 셋에게 이어 튐
function pwChain(P, mult) { let src = null, bd = 6; for (const m of G.mobs) { if (m.dead || m.fl) continue; const d = hyp(m.x - P.x, m.y - P.y); if (d < bd) { bd = d; src = m; } } if (!src) return;
  const hit = [src]; let cur = src; for (let k = 0; k < 3; k++) { let nx = null, nd = 3.6; for (const m of G.mobs) { if (m.dead || m.fl || hit.includes(m)) continue; const d = hyp(m.x - cur.x, m.y - cur.y); if (d < nd) { nd = d; nx = m; } } if (!nx) break; hit.push(nx); cur = nx; }
  let px = P.x, py = P.y; for (const m of hit) { const dx = m.x - px, dy = m.y - py, d = hyp(dx, dy) || 1; G.fx.push({ k: 'slash', x: px, y: py, dx: dx / d, dy: dy / d, len: d, t: 0, life: .22, s: 0, c: '#9fe4ff' }); const [dm, c] = rollDmg(P, m, mult); hitMob(m, dm, c, { zap: 1 }); px = m.x; py = m.y; } sfx('bolt'); }
// hitMob에서: 얼리기·치명타 흡혈
function pwHit(m, dmg, crit, o) { const P = G.P; if (!P.pw || P.dead) return;
  if (crit && P.pw.vamp) P.hp = Math.min(P.mhp, P.hp + Math.min(P.mhp * .05, dmg * P.pw.vamp / 100));
  if (P.pw.chill && (o.sk || SKNOW) && !o.tick && !m.dead && Math.random() * 100 < P.pw.chill) { m.stun = Math.max(m.stun || 0, m.D.boss ? .3 : m.D.big ? .5 : 1); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: .7, t: 0, life: .3, c: '#bfe8ff' }); } }
// 스킬을 쓸 때: 칼날
function pwCast(P, mult) { if (P.pw && P.pw.blade && Math.random() * 100 < P.pw.blade) pwOrbit(P, mult * .3, 3); }
// 맞을 때: 충격파
function pwHurt(P) { if (P.pw && P.pw.shock && Math.random() * 100 < P.pw.shock) { ringWave(P.x, P.y, 2.2, 1.1, { kb: 4, col: '#ffe0a0' }); G.shake = Math.max(G.shake, 3); } }
/* 불길 자리 바닥 빛(12/7 r9): 불티만으로는 범위가 안 보여서 주황 원을 깐다 */
function pwGround() { for (const e of PWT) { const [ax, ay] = iso(e.x, e.y), al = Math.min(1, e.t * 4, (e.life - e.t) * 2), fl = .85 + Math.sin(G.t * 14 + e.x * 3) * .15;
  const g = x.createRadialGradient(ax, ay, 2, ax, ay, e.r * TW / 2 * 1.41); g.addColorStop(0, `rgba(255,210,110,${.55 * al * fl})`); g.addColorStop(.6, `rgba(255,120,50,${.35 * al})`); g.addColorStop(1, 'rgba(255,90,40,0)');
  x.fillStyle = g; x.beginPath(); x.ellipse(ax, ay, e.r * TW / 2 * 1.41, e.r * TH / 2 * 1.41, 0, 0, TAU); x.fill(); } }

// 장마다 배경 음악·색감(12/6 3차 평가 '분위기 5점'): 소리로 만든 잔잔한 화음 + 그 장 음계의 느린 가락. 하늘은 늘 낮(색감은 은은하게만).
// 어둠 굴 안에서는 굴 소리(4w-dungeon.js)만 나요. 떠도는 섬·바람탑은 원래 장의 음악을 빌려 써요.
const MIDI = n => 440 * Math.pow(2, (n - 69) / 12);
// r: 으뜸음(MIDI), sc: 음계(반음), pr: 화음 진행(음계 안 몇 번째 음에서 쌓을지), bpm, pad: 화음 소리, lead: 가락 소리, tint: 색감, ta: 색감 세기
const AMB = {
  1: { r: 62, sc: [0, 2, 4, 7, 9], pr: [0, 3, 1, 4], bpm: 72, pad: 'triangle', lead: 'sine', tint: '#ffe2a8', ta: .10 },       // 들꽃 섬: 따뜻한 오음계
  2: { r: 60, sc: [0, 2, 4, 5, 7, 9, 11], pr: [0, 5, 3, 4], bpm: 80, pad: 'triangle', lead: 'triangle', tint: '#ffd08a', ta: .10 }, // 풍차: 밝은 장조, 조금 빠르게
  3: { r: 57, sc: [0, 2, 3, 5, 7, 8, 10], pr: [0, 5, 6, 4], bpm: 66, pad: 'sawtooth', lead: 'sine', tint: '#9fd6d0', ta: .10 },    // 녹슨 하늘항: 단조, 물빛
  4: { r: 55, sc: [0, 2, 3, 5, 7, 9, 10], pr: [0, 3, 6, 4], bpm: 64, pad: 'triangle', lead: 'sine', tint: '#b8e6a0', ta: .11 },   // 거꾸로 숲: 도리아, 숲빛
  5: { r: 58, sc: [0, 1, 4, 5, 7, 8, 10], pr: [0, 1, 5, 0], bpm: 84, pad: 'sawtooth', lead: 'triangle', tint: '#a8c4ff', ta: .12 }, // 번개 둥지: 긴장, 푸른빛
  6: { r: 53, sc: [0, 2, 3, 5, 7, 8, 11], pr: [0, 5, 3, 4], bpm: 60, pad: 'triangle', lead: 'sine', tint: '#e8cfa0', ta: .07 },    // 옛 도읍: 화성단조, 모랫빛
  7: { r: 64, sc: [0, 2, 4, 6, 7, 9, 11], pr: [0, 1, 4, 3], bpm: 76, pad: 'triangle', lead: 'sine', tint: '#bff0ff', ta: .05 }     // 첫바람 언덕: 리디아, 맑은 하늘빛
};
const ambCh = () => { if (!G || !G.Wd) return 0; const ch = G.Wd.ch; if (ch === 8) { if (dgOn()) return 0; const R = G.P.roam; return R && R.from >= 1 && R.from <= 7 ? R.from : R && R.src || 7; } return AMB[ch] ? ch : 0; };
let AMBS = null; // { ch, g, lp, pads, beat, step, bar }
const ambOn = () => !!AMBS;
function ambNote(f, d, type, v, t, rv) { const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.08, d * .2)); g.gain.exponentialRampToValueAtTime(.0005, t + d);
  o.connect(g); g.connect(AMBS.g); if (rv) { const s = c.createGain(); s.gain.value = rv; g.connect(s); const b = abus(); if (b) s.connect(b); } o.start(t); o.stop(t + d + .05); }
function ambKick(t, v) { const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + .16); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + .28); o.connect(g); g.connect(AMBS.g); o.start(t); o.stop(t + .3); }
let AMBN = null;
function ambHat(t, v) { const c = A.ctx; if (!AMBN) { AMBN = c.createBuffer(1, c.sampleRate * .08, c.sampleRate); const d = AMBN.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = AMBN; f.type = 'highpass'; f.frequency.value = 6000; g.gain.value = v; s.connect(f); f.connect(g); g.connect(AMBS.g); s.start(t); }
function ambStart(ch) { const c = A.ctx, M = AMB[ch], g = c.createGain(), lp = c.createBiquadFilter(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 1400; g.connect(lp); lp.connect(A.mus || A.master);
  g.gain.setTargetAtTime(.55, c.currentTime, 2); AMBS = { ch, g, lp, M, beat: 60 / M.bpm, nx: c.currentTime + .3, step: 0, bar: 0 }; }
function ambStop() { const c = A.ctx, S = AMBS; AMBS = null; if (!S || !c) return; S.g.gain.setTargetAtTime(0, c.currentTime, .6); setTimeout(() => { try { S.lp.disconnect(); } catch (e) {} }, 3000); }
// 음계 안 i번째 음(넘치면 한 옥타브 위)
const ambDeg = (M, i) => M.r + M.sc[((i % M.sc.length) + M.sc.length) % M.sc.length] + 12 * Math.floor(i / M.sc.length);
// 녹음한 곡(12/6 스팀 기준 '음악이 모두 코드 합성'): 장마다 CC0 곡(static/img/skymus/ch<n>.mp3, CREDITS.txt). 설정에서 '만든 곡'으로 바꿀 수 있어요.
// 곡이 흐르는 동안 코드 가락·화음은 쉬고, 싸울 때 북·방울 층만 위에 얹어요.
let TRK = null; // { ch, el, g, ok }
function trkStop() { const c = A.ctx, T = TRK; TRK = null; if (!T) return; try { T.g.gain.setTargetAtTime(0, c.currentTime, .8); } catch (e) {} setTimeout(() => { try { T.el.pause(); T.g.disconnect(); } catch (e) {} }, 3500); }
function trkTick(want) { const c = A.ctx; if (!want || OPT.mt === 'syn') { if (TRK) trkStop(); return false; } if (TRK && TRK.ch !== want) trkStop();
  if (!TRK) { const el = new Audio('/img/skymus/' + want + '.mp3?v=2'); /* want = 곡 이름(trkWant) */ el.loop = true; el.crossOrigin = 'anonymous'; el.preload = 'auto'; const T = TRK = { ch: want, el, g: c.createGain(), ok: 0 };
    T.g.gain.value = 0; try { c.createMediaElementSource(el).connect(T.g); T.g.connect(A.mus || A.master); } catch (e) { T.bad = 1; }
    el.addEventListener('playing', () => { T.ok = 1; T.g.gain.setTargetAtTime(.8, c.currentTime, 1.5); }); el.addEventListener('error', () => { T.bad = 1; });
    const pl = el.play(); if (pl && pl.catch) pl.catch(() => { T.retry = 1; }); }
  if (TRK.retry && c.state === 'running') { TRK.retry = 0; const pl = TRK.el.play(); if (pl && pl.catch) pl.catch(() => { TRK.retry = 1; }); }
  return TRK.ok && !TRK.bad; }
/* 12/7 BK 'BGM이 너무 크고 어울리지 않아, 장마다·장소마다 바뀌어야': 곡을 장소로 고른다.
   보스와 싸우는 중 boss · 어둠 굴 hollow · 바람탑 tower · 마을 town1~3(장마다 돌려 씀) · 들판 ch1~7. 마을 경계에서 왔다 갔다 하지 않게 2초 버틴 뒤 바꾼다. */
const TOWN_OF = [0, 1, 2, 3, 1, 2, 3, 1];
function trkWant() { if (!G || !G.Wd || !G.P) return 0; const P = G.P, ch = G.Wd.ch, R = P.roam; let k;
  if (G.t - (G.bossNear == null ? -99 : G.bossNear) < 4) k = 'boss';
  else if (ch === 8 && dgOn()) k = 'hollow'; else if (ch === 8 && R && R.tw) k = 'tower';
  else { const c = ch === 8 ? (R && R.from >= 1 && R.from <= 7 ? R.from : R && R.src || 7) : ch; if (!(c >= 1 && c <= 7)) return 0; k = inTown() ? 'town' + TOWN_OF[c] : 'ch' + c; }
  if (k === 'boss' || !G.trkK) { G.trkK = k; G.trkN = null; return k; }
  if (k !== G.trkK) { if (G.trkN !== k) { G.trkN = k; G.trkNT = G.t; } else if (G.t - G.trkNT > 2) { G.trkK = k; G.trkN = null; } } else G.trkN = null;
  return G.trkK; }
/* 12/7 r10 '음악을 빼면 세계가 조용하다': 장소마다 녹음 환경음(CC0)을 음악 밑에 깐다. 새·바람·파도·폭풍·굴 */
const BED_OF = { 1: 'birds', 2: 'wind', 3: 'sea', 4: 'birds', 5: 'storm', 6: 'sea', 7: 'wind' };
let BED = null;
function bedWant() { if (!G || !G.Wd || !G.P || A.muted) return 0; const ch = G.Wd.ch, R = G.P.roam; if (ch === 8 && dgOn()) return 'cave'; if (ch === 8 && R && R.tw) return 'wind';
  const c = ch === 8 ? (R && R.from >= 1 && R.from <= 7 ? R.from : R && R.src || 7) : ch; if (!(c >= 1 && c <= 7)) return 0; return inTown() ? 'birds' : BED_OF[c]; }
function bedTick(want) { const c = A.ctx; if (BED && BED.k !== want) { const B = BED; BED = null; try { B.g.gain.setTargetAtTime(0, c.currentTime, .8); } catch (e) {} setTimeout(() => { try { B.el.pause(); B.g.disconnect(); } catch (e) {} }, 3500); }
  if (BED && BED.retry && c.state === 'running') { BED.retry = 0; const B = BED, pl = B.el.play(); if (pl && pl.catch) pl.catch(() => { B.retry = 1; }); }
  if (!want || BED) return; const el = new Audio('/img/skymus/a_' + want + '.mp3?v=1'); el.loop = true; el.crossOrigin = 'anonymous'; const B = BED = { k: want, el, g: c.createGain() };
  B.g.gain.value = 0; try { c.createMediaElementSource(el).connect(B.g); B.g.connect(A.mus || A.master); } catch (e) { return; }
  el.addEventListener('playing', () => B.g.gain.setTargetAtTime(.55, c.currentTime, 2)); const pl = el.play(); if (pl && pl.catch) pl.catch(() => { B.retry = 1; }); }
function ambTick() { const c = A.ctx; if (!c) return; bedTick(OPT.mt !== 'syn' ? bedWant() : 0); const want = A.muted ? 0 : ambCh(); const rec = trkTick(!A.muted && OPT.mt !== 'syn' ? trkWant() : 0);
  if (AMBS && AMBS.ch !== want) ambStop(); if (!AMBS && want) ambStart(want); if (!AMBS) return;
  const S = AMBS, M = S.M, P = G.P; // 싸움 층(12/6 4차 평가 '싸워도 음악이 그대로'): 쫓기면 북·빠르기, 보스면 더 빠르고 낮은 울림
  if (!S.ck || G.t - S.ck > .5) { S.ck = G.t; S.boss = G.mobs.some(m => m.D.boss && !m.dead && m.st !== 'idle' && hyp(m.x - P.x, m.y - P.y) < 14); S.fight = S.boss || G.t - (G.fightT || -99) < 5 || G.mobs.some(m => !m.dead && m.st === 'chase' && hyp(m.x - P.x, m.y - P.y) < 8);
    S.beat = 60 / (M.bpm * (S.boss ? 1.3 : S.fight ? 1.18 : 1)); S.lp.frequency.setTargetAtTime(S.boss ? 2600 : S.fight ? 2000 : 1400, c.currentTime, .8); }
  while (S.nx < c.currentTime + .25) { const t = S.nx, b = S.step % 8, root = M.pr[S.bar % M.pr.length];
    if (S.fight && !rec) { if (b % 2 === 0) ambKick(t, S.boss ? .16 : .11); else ambHat(t, S.boss ? .05 : .035); if (S.boss) ambNote(MIDI(ambDeg(M, root) - 24), S.beat * .9, 'sawtooth', .025, t, 0); }
    if (rec) { S.step++; if (S.step % 8 === 0) S.bar++; S.nx += S.beat; continue; }
    if (b === 0) { for (const k of [0, 2, 4]) ambNote(MIDI(ambDeg(M, root + k) - 12), S.beat * 8.4, M.pad, k ? .022 : .03, t, .25); ambNote(MIDI(ambDeg(M, root) - 24), S.beat * 8, 'sine', .05, t, 0); }
    // 가락: 박자마다 40% 확률, 화음 음 둘레를 걷듯이
    if (b % 2 === 0 && Math.random() < .42) { S.mel = (S.mel == null ? root + 4 : S.mel) + pick([-2, -1, 1, 1, 2, 0]); S.mel = Math.max(root, Math.min(root + 9, S.mel)); ambNote(MIDI(ambDeg(M, S.mel)), S.beat * rnd(1.4, 2.6), M.lead, .03, t + rnd(0, .04), .5); }
    if (b === 4 && Math.random() < .3) ambNote(MIDI(ambDeg(M, root + 7)), S.beat * 3, 'sine', .016, t, .6);
    S.nx += S.beat; S.step++; if (S.step % 8 === 0) S.bar++; } }
// 색감(12/6): 화면을 덮어 바래게 하지 않고, 낮 햇살 줄기 + 장마다 떠다니는 것(꽃가루·풍차 잎·물안개·거꾸로 잎·불티·모래먼지·바람 줄)만 더해요.
const AMB_P = { 1: ['#fff3b0', 'dot', 1], 2: ['#e8b060', 'leaf', 1], 3: ['#e6fbff', 'mist', 0], 4: ['#a8e070', 'leaf', -1], 5: ['#cfe0ff', 'spark', 1], 6: ['#f0dcb0', 'dot', .5], 7: ['#ffffff', 'streak', 1] };
function ambGrade(cw, ch) { const k = ambCh(); if (!k || G.ambOff || OPT.q === 'lo') return; const M = AMB[k], t = G.t, P = AMB_P[k];
  x.save(); x.globalCompositeOperation = 'lighter'; // 햇살 줄기: 왼쪽 위에서 비스듬히, 천천히 숨 쉬듯
  const fk = G.sunK = (G.sunK == null ? 1 : G.sunK) + ((G.t - (G.fightT || -99) < 3 ? .4 : 1) - (G.sunK == null ? 1 : G.sunK)) * .04; /* r16: 싸우는 동안 햇살 줄기는 40%(효과 빛과 겹쳐 하얗게 날지 않게) */
  for (let i = 0; i < 3; i++) { const a = M.ta * fk * (.9 + .35 * Math.sin(t * .23 + i * 2.1)), x0 = cw * (.12 + i * .22) + Math.sin(t * .05 + i) * 30, w = cw * (.07 + i * .025);
    const g = x.createLinearGradient(x0, 0, x0 + ch * .5, ch); g.addColorStop(0, M.tint); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = g;
    x.beginPath(); x.moveTo(x0, 0); x.lineTo(x0 + w, 0); x.lineTo(x0 + w + ch * .5, ch); x.lineTo(x0 + ch * .5, ch); x.closePath(); x.fill(); }
  x.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 28; i++) { const s1 = (i * 0.6180339) % 1, s2 = (i * 0.4142135) % 1, sp = 10 + s2 * 22, dir = P[2];
    let px = (s1 * (cw + 80) + t * sp * (P[1] === 'streak' ? 9 : 1.6)) % (cw + 80) - 40, py = (s2 * ch + t * sp * dir * .7 + Math.sin(t * .8 + i) * 12) % ch; if (py < 0) py += ch;
    x.globalAlpha = (P[1] === 'mist' ? .1 : .35) * (.6 + .4 * Math.sin(t * 1.3 + i)); x.fillStyle = P[0]; x.strokeStyle = P[0];
    if (P[1] === 'dot') { x.beginPath(); x.arc(px, py, 1.8 + (i % 3) * .7, 0, TAU); x.fill(); }
    else if (P[1] === 'leaf') { x.save(); x.translate(px, py); x.rotate(t * (1 + i % 3) + i); x.beginPath(); x.ellipse(0, 0, 4.2, 2, 0, 0, TAU); x.fill(); x.restore(); }
    else if (P[1] === 'mist') { if (i % 3) continue; x.beginPath(); x.ellipse(px, py, 70 + s1 * 60, 14 + s2 * 10, 0, 0, TAU); x.fill(); }
    else if (P[1] === 'spark') { if (Math.sin(t * 6 + i * 3) < .6) continue; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 3, py + 5); x.lineTo(px - 1, py + 8); x.stroke(); }
    else if (P[1] === 'streak') { if (i % 2) continue; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 26 + s1 * 20, py - 3); x.stroke(); } }
  x.restore(); }
// 마을 랜드마크(12/6 4차 평가 '마을이 장마다 같은 배치'): 배치는 그대로 두고(길 익힌 것 유지) 장마다 마을 가장자리에 그 장만의 큰 표지 하나.
function lmSpot(Wd, O) { const T = Wd.islands[Wd.town]; if (!T) return null; for (let i = 0; i < 30; i++) { const p = funSpot(T.cx, T.cy, T.r * .5, T.r * .85, O); if (p && Object.values(Wd.npcAt || {}).every(([nx, ny]) => hyp(nx - p.x, ny - p.y) > 2.4)) return p; } return null; }
function lmDraw(o, sx, sy, t) { const ch = G.Wd.ch, ol = '#3a2a1c'; x.save(); x.lineJoin = 'round'; x.lineWidth = 2.5; x.strokeStyle = ol;
  const sh = (w) => { x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(sx, sy + 2, w, w * .42, 0, 0, TAU); x.fill(); };
  const poly = (pts, c) => { x.fillStyle = c; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(sx + a, sy + b) : x.moveTo(sx + a, sy + b)); x.closePath(); x.fill(); x.stroke(); };
  if (ch === 1) { sh(26); x.strokeStyle = '#5a8a3a'; x.lineWidth = 6; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + 8, sy - 60, sx + 2, sy - 118); x.stroke(); x.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + Math.sin(t * .6) * .05, r = 34 + (i % 3) * 3; x.strokeStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.moveTo(sx + 2, sy - 118); x.lineTo(sx + 2 + Math.cos(a) * r, sy - 118 + Math.sin(a) * r * .9); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(sx + 2 + Math.cos(a) * r, sy - 118 + Math.sin(a) * r * .9, 3, 0, TAU); x.fill(); }
    x.fillStyle = '#c8a860'; x.beginPath(); x.arc(sx + 2, sy - 118, 8, 0, TAU); x.fill(); }
  else if (ch === 2) { sh(30); poly([[-18, 0], [18, 0], [11, -110], [-11, -110]], '#d8c0a0'); poly([[-15, -110], [15, -110], [0, -132]], '#a84a3a'); x.save(); x.translate(sx, sy - 100); x.rotate(t * .8);
    for (let i = 0; i < 4; i++) { x.rotate(TAU / 4); x.fillStyle = '#f0e6d0'; x.beginPath(); x.rect(-5, 6, 10, 56); x.fill(); x.stroke(); } x.restore(); x.fillStyle = ol; x.beginPath(); x.arc(sx, sy - 100, 4, 0, TAU); x.fill(); }
  else if (ch === 3) { sh(24); poly([[-16, 0], [16, 0], [9, -120], [-9, -120]], '#f0ece0'); for (let i = 0; i < 3; i++) poly([[-15 + i * 2.2, -20 - i * 38], [15 - i * 2.2, -20 - i * 38], [14 - i * 2.2, -34 - i * 38], [-14 + i * 2.2, -34 - i * 38]], '#c84a3a');
    poly([[-12, -120], [12, -120], [12, -138], [-12, -138]], '#ffe69a'); poly([[-14, -138], [14, -138], [0, -152]], '#3a4a5a'); const a = t * 1.2; x.globalAlpha = .25; x.fillStyle = '#fff6c0'; x.beginPath(); x.moveTo(sx, sy - 129); x.lineTo(sx + Math.cos(a) * 160, sy - 129 + Math.sin(a) * 30 - 14); x.lineTo(sx + Math.cos(a) * 160, sy - 129 + Math.sin(a) * 30 + 14); x.closePath(); x.fill(); }
  else if (ch === 4) { sh(34); x.fillStyle = '#6a4a30'; x.beginPath(); x.moveTo(sx - 10, sy); x.lineTo(sx + 10, sy); x.lineTo(sx + 7, sy - 70); x.lineTo(sx - 7, sy - 70); x.closePath(); x.fill(); x.stroke();
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .42; x.strokeStyle = '#6a4a30'; x.lineWidth = 4; x.beginPath(); x.moveTo(sx, sy - 70); x.quadraticCurveTo(sx + Math.cos(a) * 30, sy - 90, sx + Math.cos(a) * 46, sy - 120 + Math.abs(i - 3) * 8); x.stroke(); }
    x.fillStyle = '#7ac85a'; x.strokeStyle = ol; x.lineWidth = 2; x.beginPath(); x.ellipse(sx, sy - 30, 44, 22, 0, Math.PI, TAU); x.fill(); x.stroke(); }
  else if (ch === 5) { sh(22); poly([[-12, 0], [12, 0], [4, -140], [-4, -140]], '#8a8a98'); for (let i = 0; i < 4; i++) poly([[-12 + i * 2, -20 - i * 32], [12 - i * 2, -20 - i * 32], [0, -34 - i * 32]], '#6a6a78');
    const on = Math.sin(t * 3.7) > .85; x.strokeStyle = on ? '#e8f8ff' : '#9fe4ff'; x.lineWidth = on ? 3 : 1.5; x.globalAlpha = on ? 1 : .5; x.beginPath(); x.moveTo(sx, sy - 140); x.lineTo(sx + 6, sy - 156); x.lineTo(sx - 4, sy - 166); x.lineTo(sx + 3, sy - 184); x.stroke(); }
  else if (ch === 6) { sh(30); poly([[-20, 0], [20, 0], [16, -96], [-16, -96]], '#b8a888'); poly([[-16, -96], [16, -96], [18, -104], [-18, -104]], '#9a8a6a'); x.fillStyle = '#2a2220'; x.beginPath(); x.arc(sx, sy - 70, 9, Math.PI, TAU); x.rect(sx - 9, sy - 70, 18, 14); x.fill();
    x.save(); x.translate(sx, sy - 82); x.rotate(Math.sin(t * 1.4) * .18); x.fillStyle = '#c89a3a'; x.beginPath(); x.moveTo(-7, 0); x.quadraticCurveTo(-8, -14, 0, -14); x.quadraticCurveTo(8, -14, 7, 0); x.closePath(); x.fill(); x.stroke(); x.restore();
    poly([[16, -104], [20, -104], [26, -118], [18, -112]], '#9a8a6a'); }
  else if (ch === 7) { sh(26); poly([[-14, 0], [14, 0], [8, -128], [0, -138], [-8, -128]], '#e8e4dc'); x.strokeStyle = '#8ad0f0'; x.lineWidth = 2; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(sx, sy - 40 - i * 30, 6, 0, TAU); x.stroke(); }
    for (let i = 0; i < 3; i++) { const yy = sy - 60 - i * 26, wv = Math.sin(t * 4 + i) * 6; x.strokeStyle = ['#ff8a8a', '#8ad0f0', '#ffd166'][i]; x.lineWidth = 3; x.beginPath(); x.moveTo(sx + 8, yy); x.quadraticCurveTo(sx + 30, yy - 6 + wv, sx + 52, yy + wv); x.stroke(); } }
  x.restore(); }

// 피해 속성과 저항(12/6 3차 평가 '빌드 6점: 속성이 없다'): 물리·불·번개·바람 넷.
// 스킬은 직업 갈래마다 속성이 정해져 있고(평타는 물리), 장마다 적이 강한 속성·약한 속성이 달라요. 장비의 「○ 피해 +%」로 내 속성을 키워요.
const ELEM = { phys: ['물리', '#e8e0d0'], fire: ['불', '#ff8a4a'], bolt: ['번개', '#9fe4ff'], wind: ['바람', '#b6f0a0'] };
const EL_BR = { warden: ['phys', 'phys', 'wind'], drifter: ['phys', 'wind', 'phys'], windcaller: ['wind', 'bolt', 'wind'], trapper: ['phys', 'fire', 'phys'], ringer: ['wind', 'bolt', 'fire'] };
// 장마다 적 저항(%): +는 강함, -는 약점
const EL_RES = { 1: {}, 2: { wind: 25, fire: -20 }, 3: { fire: 25, bolt: -25 }, 4: { phys: 20, fire: -30 }, 5: { bolt: 45, wind: 15, phys: -15 }, 6: { phys: 25, wind: -20 }, 7: { wind: 40, bolt: -25 } };
AFX.push({ k: 'ephys', d: '물리 피해 +{}%', w: 'WJ', v: [8, 20] }, { k: 'efire', d: '불 피해 +{}%', w: 'WJ', v: [8, 20] }, { k: 'ebolt', d: '번개 피해 +{}%', w: 'WJ', v: [8, 20] }, { k: 'ewind', d: '바람 피해 +{}%', w: 'WJ', v: [8, 20] });
for (const a of AFX.slice(-4)) AFXK[a.k] = a;
Object.assign(ADJ, { ephys: '묵직한', efire: '불붙은', ebolt: '번쩍이는', ewind: '바람결' });
const elOf = (P, sk, o) => grailEl(P) || (o && o.zap ? 'bolt' : o && o.nova ? 'wind' : sk && sk.dual && EL_BR[sk.dual] ? EL_BR[sk.dual][sk.obr] : sk && EL_BR[P.cls] ? EL_BR[P.cls][sk.br] : 'phys');
const elCh = () => { const ch = G.Wd ? G.Wd.ch : 1; return ch === 8 ? (G.P.roam && G.P.roam.src) || 7 : ch; };
function elRes(m, e) { let r = (EL_RES[elCh()] || {})[e] || 0; if (m.er === e) r += 40; return Math.max(-50, Math.min(75, r)); }
function elDmg(m, sk, dmg, o) { const P = G.P, e = elOf(P, sk, o), r = elRes(m, e), k = (1 + ((P.ed && P.ed[e]) || 0) / 100) * (1 - r / 100);
  if ((r <= -15 || r >= 30) && (!m.elT || G.t - m.elT > 1.6)) { m.elT = G.t; G.txt.push({ x: m.x, y: m.y, z: 2.5, t: 0, s: r < 0 ? (helpLeft('elW', 4) ? (helpSeen('elW'), `${ELEM[e][0]} 약점!`) : '약점!') : (helpLeft('elR', 4) ? (helpSeen('elR'), `${ELEM[e][0]}에 강해요`) : '🛡'), c: r < 0 ? '#ffb347' : '#a8a8b8', pop: 1 }); }
  if ((!m.ehT || G.t - m.ehT > .22) && G.fx.filter(f => f.k === 'ehit').length < 12) { m.ehT = G.t; G.fx.push({ k: 'ehit', e, x: m.x, y: m.y, z: (m.D && m.D.big) ? 20 : 4, big: !!(m.D && (m.D.big || m.D.boss)), t: 0, life: .5 }); }
  return Math.max(1, Math.round(dmg * k * bossShield(m))); }
// 정예 가운데 30%는 한 속성에 더 강해요(+40%). 발밑에 그 속성 빛 점.
function elPack(pk) { for (const m of pk.mobs) if (m.elite && Math.random() < .3) m.er = pick(Object.keys(ELEM)); }
// 장에 들어서면 한 번 알려 줘요
let EL_TOLD = 0;
function elTell() { const ch = elCh(); if (EL_TOLD === ch || !G.P.flags.tut) return; EL_TOLD = ch; const R = EL_RES[ch] || {}, S = Object.keys(R).filter(e => R[e] > 0), W = Object.keys(R).filter(e => R[e] < 0); if (!S.length && !W.length) return;
  say(`이 장 적은 ${S.map(e => ELEM[e][0]).join('·') || '없음'}에 강하고 ${W.map(e => ELEM[e][0]).join('·') || '없음'}에 약해요`, '#ffd9a0', 1); }
function elCalc(P, m) { P.ed = { phys: m.ephys || 0, fire: m.efire || 0, bolt: m.ebolt || 0, wind: m.ewind || 0 }; }
function elTag(P, s) { const e = s.dual && EL_BR[s.dual] ? EL_BR[s.dual][s.obr] : EL_BR[P.cls] ? EL_BR[P.cls][s.br] : 'phys'; return `<b style="color:${ELEM[e][1]};text-shadow:0 0 2px #000">${ELEM[e][0]}</b>`; }

// 꿈의 장비(12/6 4차 평가 '쫓을 장비가 없다'): 손으로 만든 전해진 장비 8개. 수치보다 '노는 방식'을 바꿔요.
// 어둠 굴 깊이 8 이상 마지막 층에서만 나와요(깊이 8 10%, 9 15%, 10 25%). 하늘 도감에 찾은 것/못 찾은 것이 따로 보여요.
const GRAIL = [
  { id: 'g_ember', n: '꺼지지 않는 잿불', base: 'ring1', g: 'ember', fx: [['efire', 30], ['dmgp', 20], ['hp', 60]], story: '첫 이음꾼의 화덕에서 나온 마지막 불씨. 끼고 있으면 손끝에서 늘 불이 인다.', d: '모든 피해가 불이 돼요' },
  { id: 'g_storm', n: '우레 품은 목걸이', base: 'amu1', g: 'storm', fx: [['ebolt', 30], ['crit', 8], ['wind', 30]], story: '번개 둥지 가장 높은 곳에서 벼락을 백 번 맞은 조약돌.', d: '모든 피해가 번개가 되고, 치명타면 늘 번개가 튀어요' },
  { id: 'g_gale', n: '회오리 장화', base: 'boots1', g: 'gale', fx: [['move', 15], ['ewind', 25], ['agi', 10]], story: '발을 디딜 때마다 작은 회오리가 남는 장화. 첫바람 언덕의 목동이 잃어버렸다.', d: '적을 쓰러뜨리면 늘 바람이 터져요' },
  { id: 'g_echo', n: '두 번 우는 귀걸이', base: 'ear1', g: 'echo', fx: [['spi', 12], ['wreg', 40], ['dmgp', 10]], story: '종탑 마을의 마지막 종지기가 남긴 귀걸이. 한 번 울리면 꼭 한 번 더 운다.', d: '모든 스킬이 늘 한 번 더 나가요(45% 힘) · 다시 쓰기 +30%' },
  { id: 'g_glass', n: '유리 하늘 투구', base: 'helm2', g: 'glass', fx: [['dmgp', 80], ['crit', 6]], story: '하늘을 얇게 떠서 만든 투구. 세상이 아주 맑게 보이지만, 아주 잘 깨진다.', d: '최대 생명력이 절반이 돼요' },
  { id: 'g_tide', n: '썰물 허리띠', base: 'belt1', g: 'tide', fx: [['wind', 60], ['wreg', 60], ['hp', 40]], story: '가라앉는 옛 도읍의 물시계 줄로 꼰 허리띠. 시간이 빠져나가는 소리가 난다.', d: '스킬 다시 쓰기가 거의 없어요 · 바람이 2.5배 들어요' },
  { id: 'g_vamp', n: '붉은 달 장갑', base: 'glove1', g: 'vamp', fx: [['str', 10], ['aspd', 12], ['dmgp', 15]], story: '어둠 굴 가장 깊은 곳 굴지기의 손에 끼워져 있던 장갑.', d: '준 피해의 4%만큼 생명력이 차요' },
  { id: 'g_twin', n: '두 하늘 반지', base: 'ring0', g: 'twin', fx: [['vit', 10], ['res', 15], ['hp', 80]], story: '갈라진 하늘 양쪽을 한 번에 본 사람이 만들었다는 반지.', d: '모든 스킬 +2 · 치명타가 사라져요' }];
for (const R of GRAIL) UNIQ.push({ id: R.id, n: R.n, base: R.base, story: R.story, fx: R.fx, lv: 40, gr: R.g });
const GRK = Object.fromEntries(GRAIL.map(R => [R.id, R]));
const gfx = (P, k) => !!(P.gfx && P.gfx[k]);
// calc 끝에서 부른다
function grailCalc(P) { P.gfx = {}; for (const s in P.eq) { const it = P.eq[s]; if (it && it.u && it.id && GRK[it.u]) P.gfx[GRK[it.u].g] = 1; }
  if (P.gfx.glass) P.mhp = Math.max(1, Math.round(P.mhp * .5)); if (P.gfx.twin) { P.skb = P.skb.map(v => v + 2); P.crit = 0; } }
function grailEl(P) { return P.gfx ? P.gfx.ember ? 'fire' : P.gfx.storm ? 'bolt' : null : null; }
function grailText(it) { const R = GRK[it.u]; return R ? `<div class="a" style="color:#ff6a3a">✸ ${R.d}</div>` : ''; }
// 어둠 굴 깊이 8+ 마지막 층
function grailDrop(dd, lv, put) { const ch = dd >= 10 ? .25 : dd >= 9 ? .15 : dd >= 8 ? .1 : 0; if (!ch || Math.random() >= ch) return;
  const R = pick(GRAIL); put(makeItem(R.base, 3, Math.max(lv, 40), { u: R.id })); say(`꿈의 장비 「${R.n}」이(가) 떨어졌어요!`, '#ff6a3a'); G.flash = Math.max(G.flash, .3); sfx('lvl'); }

// 이어지는 시너지(12/6 4차 평가 '시너지가 같은 갈래 +3.5% 하나뿐'): 직업마다 3쌍. 앞 스킬에 찍은 점수가 뒤 스킬의 한 가지 성질을 키워요.
// 갈래를 넘나들어서 '어느 스킬을 얼마나 찍을까'가 달라져요. 장비로 오른 레벨은 세지 않고 찍은 점수만 세요.
// [주는 스킬, 받는 스킬, 성질, 1점마다]: m 피해%, r 범위%, len 길이%, dur 지속%, jumps 4점마다 +1
const SYN = {
  warden: [['shout', 'bash', 'm', 5], ['hold', 'sweep', 'r', 3], ['pierce', 'flag', 'm', 6]],
  windcaller: [['gust', 'twister', 'dur', 4], ['bolt', 'chain', 'jumps', 1], ['mist', 'gust', 'r', 3]],
  drifter: [['dashcut', 'whirl', 'r', 3], ['mark', 'shadow', 'jumps', 1], ['parry', 'dashcut', 'len', 4]],
  trapper: [['net', 'trap', 'm', 6], ['pshot', 'rain', 'r', 3], ['roll', 'hawk', 'dur', 5]],
  ringer: [['clang', 'wave', 'r', 3], ['toll', 'resound', 'm', 5], ['echo', 'dome', 'dur', 4]] };
const SYN_N = { m: '피해', r: '범위', len: '길이', dur: '지속', jumps: '튀는 수' };
const synAmt = (P, L) => { const n = P.sk[L[0]] || 0; return L[2] === 'jumps' ? Math.floor(n / 4) : n * L[3]; };
// 시전 때 받은 성질을 키운 사본을 돌려준다(원본 SKILLS는 그대로)
function synS(P, s) { const L = (SYN[P.cls] || []).filter(q => q[1] === s.id && P.sk[q[0]]); if (!L.length) return s; const c = Object.assign({}, s);
  for (const q of L) { const v = synAmt(P, q), k = q[2]; if (!v || c[k] == null) continue; c[k] = k === 'jumps' ? c[k] + v : c[k] * (1 + v / 100); } return c; }
function synText(P, s) { const nm = id => (SKILLS[P.cls].find(x => x.id === id) || {}).name || id, L = SYN[P.cls] || [], o = [];
  for (const q of L) if (q[1] === s.id) o.push(`⇠ ${nm(q[0])} ${q[2] === 'jumps' ? '4점마다 튀는 수 +1' : `1점마다 ${SYN_N[q[2]]} +${q[3]}%`} <b>(지금 +${synAmt(P, q)}${q[2] === 'jumps' ? '' : '%'})</b>`);
  for (const q of L) if (q[0] === s.id) o.push(`⇢ ${nm(q[1])}의 ${SYN_N[q[2]]}을(를) 키워요`);
  return o.length ? `<div style="font-size:11.5px;color:#3a7fa8;margin-top:2px">${o.join('<br>')}</div>` : ''; }

// 보스 고유 기술(12/6 4차 평가 '장 보스가 같은 기술 묶음을 나눠 쓴다'): 장마다 그 보스만 쓰는 기술 하나 + 25% 아래 3단계에서 싸움터가 바뀌어요.
// 바닥 위험(HZ): 색 있는 웅덩이가 남아 그 위에 서 있으면 아파요. 경고(warn)가 먼저 보여서 피할 수 있어요.
let HZ = [];
const BSIG = {
  1: { n: '씨앗 폭풍', cd: 8, c: '#fff3b0', p3: '민들레 씨앗이 하늘을 덮어요!' },
  2: { n: '도는 날개', cd: 9, c: '#ffb070', p3: '날개가 둘로 늘었어요!' },
  3: { n: '닻 내려찍기', cd: 8, c: '#7fb8d8', p3: '갑판에 물이 차올라요!' },
  4: { n: '뿌리 줄', cd: 7, c: '#7ac85a', p3: '거꾸로 뿌리가 둘레를 감싸요!' },
  5: { n: '피뢰 기둥', cd: 16, c: '#9fe4ff', p3: '피뢰 기둥이 다시 솟아요! 부수기 전엔 거의 안 맞아요' },
  6: { n: '물기둥', cd: 8, c: '#6ab0c8', p3: '싸움터 가장자리가 무너져요! 가운데로!' },
  7: { n: '첫바람 밀기', cd: 7, c: '#dff6ff', p3: '바람이 더 자주 밀어요!' } };
function hzAdd(x2, y2, r, life, c, d, delay) { G.areas.push({ k: 'warn', x: x2, y: y2, r, t: 0, life: delay || .9 }); G.areas.push({ k: 'delay', t: -(delay || .9), fn: () => { HZ.push({ x: x2, y: y2, r, t: 0, life, c, d, tk: 0 }); const P = G.P; if (hyp(P.x - x2, P.y - y2) < r + (P.r || .3)) hurtPlayer(d * 2, null); G.fx.push({ k: 'ring', x: x2, y: y2, r, t: 0, life: .35, c }); } }); }
function hzTick(dt) { if (!HZ.length) return; if (HZ.wd !== G.Wd) { HZ = []; HZ.wd = G.Wd; return; } const P = G.P;
  for (const h of HZ) { h.t += dt; h.tk -= dt; if (h.tk <= 0 && !P.dead && hyp(P.x - h.x, P.y - h.y) < h.r + (P.r || .3)) { h.tk = .5; hurtPlayer(h.d, null); } } HZ = HZ.filter(h => h.t < h.life); HZ.wd = G.Wd; }
function hzGround() { for (const h of HZ) { const [sx, sy] = iso(h.x, h.y), a = Math.min(1, (h.life - h.t) * 1.5, h.t * 4); x.save(); x.globalAlpha = .1 * a; x.fillStyle = h.c; x.beginPath(); x.ellipse(sx, sy, h.r * 32, h.r * 16, 0, 0, TAU); x.fill();
  x.globalAlpha = .7 * a; x.strokeStyle = h.c; x.lineWidth = 2; x.stroke(); x.restore(); } }
function bossSig(m, dt) { if (!m.D.boss || m.dead || m.st === 'idle' || m.rod) return; const ch = elCh(), S = BSIG[ch]; if (!S) return; const P = G.P, d = hyp(P.x - m.x, P.y - m.y), k = m.hp / m.mhp, p3 = k < .25, dm = funAvg(m) * .45;
  if (p3 && !m.sig3) { m.sig3 = 1; G.cut = { s: S.p3, boss: 1, t: 0, c: S.c }; G.shake = Math.max(G.shake, 10); sfx('slam'); m.sigT = .5; if (ch === 5) bossRods(m, S); if (ch === 6) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; hzAdd(m.hx + Math.cos(a) * 6.2, m.hy + Math.sin(a) * 6.2, 2, 999, S.c, dm * .8, 1.6); } }
  if (m.hx == null) { m.hx = m.x; m.hy = m.y; }
  m.sigT = (m.sigT ?? S.cd * .6) - dt * (p3 ? 1.8 : 1); if (m.sigT > 0 || d > 12) return; m.sigT = S.cd * rnd(.85, 1.15); say(`${MOBDEF[m.t].n}: ${S.n}!`, S.c, 1);
  if (ch === 1) { for (let i = 0; i < 5; i++) { const a = Math.random() * TAU, r = i < 1 ? 0 : rnd(1, 3.4); G.areas.push({ k: 'delay', t: -i * .18, fn: () => hzAdd(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, .9, 2.5, S.c, dm * .6, .8) }); } }
  else if (ch === 2) { const n = p3 ? 2 : 1, a0 = Math.atan2(P.y - m.y, P.x - m.x); for (let j = 0; j < n; j++) for (let i = 1; i <= 6; i++) { const a = a0 + j * Math.PI + .5; G.areas.push({ k: 'delay', t: -i * .08, fn: () => hzAdd(m.x + Math.cos(a) * i * 1.1, m.y + Math.sin(a) * i * 1.1, .8, 1.5, S.c, dm, .9) }); } }
  else if (ch === 3) { hzAdd(P.x, P.y, 2.2, p3 ? 6 : 3.5, S.c, dm * 1.2, 1.3); }
  else if (ch === 4) { const ux = (P.x - m.x) / (d || 1), uy = (P.y - m.y) / (d || 1); for (let i = 1; i <= 6; i++) G.areas.push({ k: 'delay', t: -i * .06, fn: () => hzAdd(m.x + ux * i * 1.5, m.y + uy * i * 1.5, .8, 4, S.c, dm * .7, .9) }); }
  else if (ch === 5) bossRods(m, S);
  else if (ch === 6) { for (let j = 0; j < 3; j++) { const a = Math.random() * TAU, r = j ? rnd(1.5, 3) : 0; hzAdd(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, 1.3, 2.5, S.c, dm, 1 + j * .2); } }
  else if (ch === 7) { G.areas.push({ k: 'warn', x: m.x, y: m.y, r: 5, t: 0, life: 1 }); G.areas.push({ k: 'delay', t: -1, fn: () => { const dx = P.x - m.x, dy = P.y - m.y, dd = hyp(dx, dy) || 1; if (dd > 5.2 || P.dead) return; for (let i = 0; i < 12; i++) { const nx = P.x + dx / dd * .35, ny = P.y + dy / dd * .35; if (!canAt(P, nx, ny)) break; P.x = nx; P.y = ny; } hurtPlayer(dm * .8, m); G.shake = Math.max(G.shake, 6); sfx('cone'); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 5, t: 0, life: .4, c: S.c }); } }); } }
// 5장: 피뢰 기둥 셋. 기둥이 서 있는 동안 보스는 피해를 75% 덜 받아요.
function bossRods(m, S) { if (G.mobs.some(o => o.rod && !o.dead && o.rodOf === m)) return; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.random(), x2 = m.x + Math.cos(a) * 3.2, y2 = m.y + Math.sin(a) * 3.2; if (!walk(G.Wd, x2, y2)) continue;
  const o = mkMob(m.D.sum || G.mobs.find(q => !q.D.boss && !q.dead)?.t || m.t, x2, y2, Math.max(1, m.lv - 3), 0); o.rod = 1; o.rodOf = m; o.spd = 0; o.hp = o.mhp = Math.round(m.mhp * .04); o.xpm = .2; o.st = 'chase'; o.gk = .8; G.mobs.push(o); G.fx.push({ k: 'ring', x: x2, y: y2, r: 1, t: 0, life: .5, c: S.c }); }
  say('피뢰 기둥을 부숴야 보스가 맞아요!', S.c, 1); }
const bossShield = m => m.D.boss && G.mobs.some(o => o.rod && !o.dead && o.rodOf === m) ? .25 : 1;
function rodGround() { for (const o of G.mobs) { if (!o.rod || o.dead) continue; const [sx, sy] = iso(o.x, o.y), B = o.rodOf; x.save(); x.strokeStyle = '#9fe4ff'; x.lineWidth = 3; x.globalAlpha = .6 + .3 * Math.sin(G.t * 12); x.beginPath(); x.moveTo(sx, sy - 40); x.lineTo(sx, sy - 90);
  if (B && !B.dead) { const [bx, by] = iso(B.x, B.y); x.lineTo(bx, by - 60); } x.stroke(); x.restore(); } }

// 바람탑 이번 주 바람(12/6 4차 평가 '탑이 매주 같고 탑 보상이 없다'): 주마다(KST 월요일) 바람 두 가지가 정해져서 모두 같은 탑을 올라요.
// 탑 전용 보상: 5층마다 「탑 새김돌」(탑에서만), 10층마다 힘 옵션(✦)이 꼭 붙은 이름난 장비.
const TW_MOD = { boom: ['터지는 적', '쓰러진 적이 0.7초 뒤 터져요'], elite: ['정예 바람', '무리마다 정예가 거의 꼭 나와요'], fury: ['성난 바람', '적 피해 +25%, 빠르기 +20%'], swift: ['날랜 적', '적이 35% 더 빨리 움직여요'], many: ['떼거리', '물결마다 적이 3마리 더 나와요'], thick: ['두꺼운 껍질', '적 생명력 +40%'], weak: ['바람 빠진 적', '적 생명력 -20%, 대신 물결마다 적 +2'], shard: ['조각 바람', '5층마다 주는 조각이 두 배'] };
function twMods(wk) { const s = wk || twWk(); let h = 0; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; const K = Object.keys(TW_MOD), a = h % K.length, b = (a + 1 + (h >>> 7) % (K.length - 1)) % K.length; return [K[a], K[b]]; }
const twHas = k => twMods().includes(k);
function twModPack(pk, last) { if (twHas('elite') && !pk.boss && Math.random() < .9) pk.elite = ri(1, ELITE.length); if (!pk.boss) pk.n = Math.min(14, (pk.n || 1) + (twHas('many') ? 3 : 0) + (twHas('weak') ? 2 : 0)); }
function twModMob(m) { if (twHas('thick')) m.hp = m.mhp = Math.round(m.mhp * 1.4); if (twHas('weak')) m.hp = m.mhp = Math.max(1, Math.round(m.mhp * .8)); if (twHas('fury')) { m.dmg = m.dmg.map(v => v * 1.25); m.spd *= 1.2; } if (twHas('swift')) m.spd *= 1.35; if (twHas('boom')) m.tr = 'boom'; }
function twModHtml() { return `<div class="sk-card" style="font-size:12px;margin:2px 0 6px"><b style="color:#7fd1ff">이번 주 바람</b> ${twMods().map(k => `<b>${TW_MOD[k][0]}</b> <small style="color:#8a7458">${TW_MOD[k][1]}</small>`).join(' · ')}<br><small style="color:#8a7458">탑에서만: 5층마다 탑 새김돌, 10층마다 힘 옵션(✦)이 꼭 붙은 이름난 장비</small></div>`; }
function twPrize(f, lv, put) { const P = G.P; if (f % 5 === 0) put(goods('rn_spire')); if (f % 10 === 0) { let it = null; for (let i = 0; i < 20; i++) { it = dgPrize(lv, P, 0); if (it && !it.u && !it.set && it.af) break; } if (!it || it.u || it.set || !it.af) return; if (f >= 20) pwAddDeep(it); else if (!it.af.some(a => AFXK[a[0]] && AFXK[a[0]].pw)) it.af.push(pwRoll()); put(it); say(f >= 20 ? '높은 탑의 선물: 끝 콘텐츠에서만 나오는 힘 옵션!' : '탑의 선물: 힘 옵션이 붙은 장비!', '#7fd1ff'); } }

// 설정 창(12/6 스팀 기준 평가 '설정 메뉴·조작·화면 미통과'): 음량 셋(전체·음악·효과음), 화면 크기(UI), 그래픽 품질, 전체 화면, WASD 이동, 키 바꾸기.
// 설정은 이 기기에만 저장(localStorage 'sky_opt'). 휴대폰·PC 같은 창, 한국어·영어 같은 내용.
const OPT_DEF = { vol: 80, mus: 55, sfx: 85, ui: 100, q: 'hi', wasd: 0, keys: {}, mt: 'rec', fps: 0, cam: 'near' };
const OPT = Object.assign({}, OPT_DEF);
try { Object.assign(OPT, JSON.parse(localStorage.getItem('sky_opt') || '{}')); } catch (e) {}
// 바꿀 수 있는 창 열기 키(기본값). WASD 이동을 켜면 기술 창 기본 키는 S 대신 T.
const OPT_ACT = [['inv', '가방', 'KeyI'], ['char', '캐릭터', 'KeyC'], ['skill', '기술', 'KeyS'], ['map', '지도', 'KeyM'], ['quest', '할 일', 'KeyJ'], ['board', '게시판', 'KeyB'], ['codex', '도감', 'KeyK']];
let OPT_WAIT = null; // 키 바꾸기: 누를 키를 기다리는 동작
function optSave() { try { localStorage.setItem('sky_opt', JSON.stringify(OPT)); } catch (e) {} }
function optKeyOf(act) { const d = OPT_ACT.find(q => q[0] === act); return OPT.keys[act] || (act === 'skill' && OPT.wasd ? 'KeyT' : d[2]); }
const keyName = c => !c ? '-' : c.replace(/^Key/, '').replace(/^Digit/, '').replace('Arrow', '↑').replace('Tab', 'Tab');
// PKEY·KM(6-ui)을 설정대로 다시 채운다. 지도는 Tab 도 그대로.
function optKeys() { if (typeof PKEY === 'undefined') return; for (const k of Object.keys(PKEY)) delete PKEY[k]; for (const [a] of OPT_ACT) PKEY[optKeyOf(a)] = a; PKEY.Tab = 'map';
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) delete KM[k]; if (OPT.wasd) Object.assign(KM, { KeyW: 'u', KeyA: 'l', KeyS: 'd', KeyD: 'r' }); }
// 소리: A.root(전체) ← A.mus(음악·바람 소리) + A.master(효과음)
function optAudio() { if (!A.ctx || !A.root) return; A.root.gain.value = A.muted ? 0 : .56 * OPT.vol / 100; A.mus.gain.value = OPT.mus / 100; A.master.gain.value = OPT.sfx / 100; }
const optUi = () => clamp(OPT.ui / 100, .7, 1.4);
function optApply() { optKeys(); optAudio(); if (typeof panel !== 'undefined' && panel) panel.style.zoom = optUi() === 1 ? '' : String(optUi()); if (typeof layout === 'function' && typeof ov !== 'undefined' && ov && !ov.hidden) layout(); }
function optRow(lab, inner) { return `<div style="display:flex;align-items:center;gap:6px;padding:2px 0;min-width:0"><div style="flex:0 0 74px;font-size:12px;line-height:1.15">${lab}</div><div style="flex:1;display:flex;align-items:center;gap:4px;min-width:0;flex-wrap:wrap">${inner}</div></div>`; }
function optSlider(k, lo, hi) { return `<input type="range" min="${lo}" max="${hi}" step="5" value="${OPT[k]}" data-o="${k}" style="flex:1;min-width:50px;accent-color:#d9a441"><b style="width:34px;text-align:right;font-size:12px">${OPT[k]}%</b>`; }
function optHtml(X) {
  const fs = !!document.fullscreenElement, B = (a, t, on) => `<button class="sk-b${on ? ' p' : ''}" data-a="o:${a}" style="padding:3px 8px;font-size:12px">${t}</button>`;
  return `<div class="sk-bx" style="max-width:560px">${X}<h3>⚙️ 설정</h3><div class="sk-fit" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px 10px"><div class="sk-card"><b>소리</b>${optRow('전체 음량', optSlider('vol', 0, 100))}${optRow('음악·바람', optSlider('mus', 0, 100))}${optRow('효과음', optSlider('sfx', 0, 100))}${optRow('음악', B('mt:rec', '녹음 곡', OPT.mt !== 'syn') + B('mt:syn', '만든 곡', OPT.mt === 'syn'))}${optRow('소리', B('mute', A.muted ? '꺼짐 → 켜기' : '켜짐 → 끄기', !A.muted))}</div><div class="sk-card"><b>화면</b>${optRow('글자·버튼 크기', optSlider('ui', 70, 140))}${optRow('그래픽', B('q:hi', '높음', OPT.q === 'hi') + B('q:lo', '낮음(빠름)', OPT.q === 'lo'))}${optRow('전체 화면', B('fs', fs ? '창으로' : '전체 화면', fs))}${optRow('언어', B('lang:ko', '한국어', LANG === 'ko') + B('lang:en', 'English', LANG === 'en'))}${optRow('카메라', B('cam:near', '가까이', OPT.cam !== 'far') + B('cam:far', '멀리', OPT.cam === 'far'))}${optRow('프레임 보기', B('fps', OPT.fps ? '켜짐' : '꺼짐', OPT.fps))}</div><div class="sk-card" style="grid-column:1/-1;display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b>기록</b>${B('exp', '파일로 내보내기', 0)}${B('imp', '파일에서 가져오기', 0)}<span style="font-size:11.5px;color:#8a7458">${OPT_MSG || '5분마다 뒤 칸 둘에 자동으로 담아 둬요'}</span></div>${TOUCH.on ? '' : `<div class="sk-card" style="grid-column:1/-1"><b>조작</b>${optRow('키보드 이동', B('wasd', OPT.wasd ? 'WASD 켜짐' : 'WASD 꺼짐(화살표만)', OPT.wasd))}<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:4px">${OPT_ACT.map(([a, n]) => `<button class="sk-b${OPT_WAIT === a ? ' p' : ''}" data-a="o:key:${a}" style="padding:4px 6px;font-size:12px">${n} <b>${OPT_WAIT === a ? '…' : keyName(optKeyOf(a))}</b></button>`).join('')}${B('keyreset', '키 처음대로', 0)}</div><p class="m" style="font-size:11.5px;color:#8a7458;margin:4px 0 0">${OPT_WAIT ? '바꿀 키를 누르세요 (Esc 취소)' : '버튼을 누르고 원하는 키를 누르면 바뀌어요. 1~4 기술, Q·R 물약, Space 구르기, F 말 걸기는 그대로예요.'}</p></div>`}</div></div>`; }
function optAct(a) {
  if (a === 'mute') { A.muted = !A.muted; try { localStorage.setItem('sky_mute', A.muted ? '1' : '0'); } catch (er) {} }
  else if (a.startsWith('q:')) OPT.q = a.slice(2);
  else if (a.startsWith('mt:')) OPT.mt = a.slice(3);
  else if (a.startsWith('cam:')) OPT.cam = a.slice(4);
  else if (a === 'fs') { try { if (document.fullscreenElement) document.exitFullscreen(); else (ov.requestFullscreen || ov.webkitRequestFullscreen).call(ov); } catch (e) {} setTimeout(() => render(), 300); }
  else if (a === 'wasd') { OPT.wasd = OPT.wasd ? 0 : 1; }
  else if (a === 'fps') { OPT.fps = OPT.fps ? 0 : 1; }
  else if (a.startsWith('key:')) OPT_WAIT = OPT_WAIT === a.slice(4) ? null : a.slice(4);
  else if (a === 'keyreset') { OPT.keys = {}; OPT_WAIT = null; }
  else if (a.startsWith('lang:')) { const to = a.slice(5); if (to === LANG) return; /* 12/7 r14 스팀 체크 '설정 안에서 언어 바꾸기': 저장하고 다른 언어 쪽 페이지로(기록은 같은 곳에 있어 그대로 이어짐) */ try { save(); } catch (e) {} const L = location, path = to === 'en' ? L.pathname.replace(/\/games\/sky/, '/en/sky') : L.pathname.replace(/\/en\/sky/, '/games/sky'); if (path !== L.pathname) L.href = path + L.search + L.hash; return; }
  else if (a === 'exp') saveExport();
  else if (a === 'imp') { saveImport(); return; }
  optSave(); optApply(); render(); }
// 키 바꾸기: 다른 키보다 먼저 받는다(capture). 이미 쓰는 키는 서로 바꿔요.
const OPT_NO = /^(Escape|Space|Digit[1-4]|KeyQ|KeyR|KeyF|KeyE|KeyZ|Tab|Arrow)/;
function optInit() {
  addEventListener('keydown', e => { if (!OPT_WAIT || PANEL !== 'opt') return; e.preventDefault(); e.stopImmediatePropagation(); const c = e.code;
    if (c !== 'Escape' && !OPT_NO.test(c) && !(OPT.wasd && /^Key[WASD]$/.test(c))) { const old = optKeyOf(OPT_WAIT), other = OPT_ACT.find(q => q[0] !== OPT_WAIT && optKeyOf(q[0]) === c); if (other) OPT.keys[other[0]] = old; OPT.keys[OPT_WAIT] = c; }
    OPT_WAIT = null; optSave(); optApply(); render(); }, true);
  document.addEventListener('input', e => { const t = e.target; if (!t || !t.dataset || !t.dataset.o) return; OPT[t.dataset.o] = +t.value; const b = t.nextElementSibling; if (b) b.textContent = t.value + '%'; optSave(); optAudio(); if (t.dataset.o === 'ui') optApply(); });
  document.addEventListener('fullscreenchange', () => { if (PANEL === 'opt') render(); });
  optApply(); }
// 기록 지키기(12/6 스팀 체크 '저장'): 5분마다 직전 기록을 뒤 칸 둘에 돌려 담아 두고(sky_<직업>_bk1·bk2), 본 기록이 깨지면 뒤 칸에서 되살려요.
// 내보내기는 모든 직업 기록을 파일 하나로, 가져오기는 그 파일을 이 기기에 넣어요.
const BK_T = {};
function bkTick(cls, js) { const now = Date.now(); if (BK_T[cls] && now - BK_T[cls] < 300000) return; BK_T[cls] = now;
  try { const b1 = localStorage.getItem('sky_' + cls + '_bk1'); if (b1) localStorage.setItem('sky_' + cls + '_bk2', b1); localStorage.setItem('sky_' + cls + '_bk1', js); } catch (e) {} }
function bkLoad(cls) { for (const k of ['_bk1', '_bk2']) { try { const s = JSON.parse(localStorage.getItem('sky_' + cls + k) || 'null'); if (s && s.v === 1 && s.cls === cls) { UID = Math.max(UID, s.uid || 1); try { localStorage.setItem('sky_' + cls, JSON.stringify(s)); } catch (e) {} setTimeout(() => { try { say('⚠ 기록이 깨져서 뒤 칸에 담아 둔 기록으로 되살렸어요', '#ffd166', 1); } catch (e) {} }, 1500); return s; } } catch (e) {} } return null; }
const SAVE_CLS = ['warden', 'windcaller', 'drifter', 'trapper', 'ringer'];
function saveExport() { if (G) save(); const o = { game: 'broken-sky', v: 1, t: Date.now(), saves: {} };
  for (const c of SAVE_CLS) { try { const s = JSON.parse(localStorage.getItem('sky_' + c) || 'null'); if (s && s.v === 1) o.saves[c] = s; } catch (e) {} }
  const n = Object.keys(o.saves).length; if (!n) { say('내보낼 기록이 없어요', '#ffd166', 1); return; }
  const a = document.createElement('a'), d = new Date(); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' })); a.download = `broken-sky-save-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); OPT_MSG = `기록 ${n}개를 파일로 내보냈어요`; }
let OPT_MSG = '';
function saveImport() { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
  f.onchange = () => { const file = f.files && f.files[0]; if (!file || file.size > 5e6) return; file.text().then(t => { let o; try { o = JSON.parse(t); } catch (e) { o = null; }
    if (!o || o.game !== 'broken-sky' || !o.saves) { OPT_MSG = '끊어진 하늘 기록 파일이 아니에요'; render(); return; } let n = 0;
    for (const c of SAVE_CLS) { const s = o.saves[c]; if (s && s.v === 1 && s.cls === c) { try { const cur = localStorage.getItem('sky_' + c); if (cur) localStorage.setItem('sky_' + c + '_bk2', cur); localStorage.setItem('sky_' + c, JSON.stringify(s)); n++; } catch (e) {} } }
    OPT_MSG = n ? `기록 ${n}개를 가져왔어요. 처음 화면에서 직업을 고르면 이어져요` : '가져올 기록이 없어요'; if (n && G && o.saves[G.P.cls]) { G = null; title(); return; } render(); }); };
  f.click(); }

/* ---------- 섬 밖으로 날려 보내기 (12/6 BK 고름: 친구에게 보여 줄 5초 장면) ----------
   섬 끝 가까이 있는 적을 3연타 마무리(모든 직업)나 센 밀치기로 치면, 끝까지 쭉 밀려 나가
   하늘로 솟았다가 구름 아래로 빙글빙글 사라진다. 날아간 거리(m)·연속 기록·최고 기록이 뜨고,
   떨어진 적도 보통 전리품을 발밑에 남긴다(거리만큼 금화 덤). */
let TOSS_FIN = 0; // 3연타 마무리가 때리는 동안 1
const TOSS = { n: 0, t: -9 }, TOSS_STK_MIN = 20; /* r19: 연속 날리기로 세는 최소 거리(m) */
// 밀리는 쪽으로 섬 끝까지 몇 칸인지(막힌 칸이나 3칸 안에 끝이 없으면 0)
function tossEdge(m, ux, uy) { const W = G.Wd;
  for (let s = .3; s <= 7.5; s += .25) { const x = m.x + ux * s, y = m.y + uy * s, X = Math.floor(x), Y = Math.floor(y); if (!W.inb(X, Y)) return s; if (W.block[W.id(X, Y)]) return 0; if (ground(W, x, y) === 0) return s; }
  return 0; }
// knock()에서 부름: 끝이 가까우면 끝을 넘을 만큼 세게 민다
function tossKb(m, dx, dy, f) { if (m.D.fly) return [dx, dy, f]; const up = m.liftT > G.t, fin = TOSS_FIN || up, strong = f >= (up ? 1.5 : 3.5); if (!fin && !strong) return [dx, dy, f]; /* 띄운 적(셋째 스킬 띄우기)은 약하게 밀어도, 더 먼 끝에서도 날아감 */
  if (hyp(dx, dy) < .1) { dx = m.x - G.P.x; dy = m.y - G.P.y; } // 망치 땅울림처럼 적 자리에서 터지면 플레이어 반대쪽으로
  const l = hyp(dx, dy) || 1, ux = dx / l, uy = dy / l, s = tossEdge(m, ux, uy); if (!s || s > (fin ? 3.4 : 2.2) * tbRange(m) * (up ? 1.5 : 1)) return [dx, dy, f]; // 12/7: 섬 끝에서 조금 더 멀어도 날아가게(더 자주)
  m.tossT = G.t + 1.5; m.tossS = s; m.tossSk = SKNOW && SKNOW.name || (TOSS_FIN ? '3연타 마무리' : ''); /* r16 엽서: 어떤 기술로 날렸나 */ m.tossU = [ux, uy]; m.kx = 0; m.ky = 0; if (up) { m.liftT = 0; m.stun = 0; } return [ux, uy, Math.max(f, (s + 1) * 8)]; } // 여러 발(세 갈래 화살)이 겹쳐도 한 번만큼
// physKnock()에서 부름: 날려 보내는 중이면 몸 반쪽 앞이 허공일 때 바로 떨어짐(가장자리에 걸려 멈추지 않게)
function tossVoid(x, y) { const W = G.Wd, X = Math.floor(x), Y = Math.floor(y); if (!W.inb(X, Y)) return 1; return !W.block[W.id(X, Y)] && ground(W, x, y) === 0; }
function tossFall(m, dt) { if (!(m.tossT > G.t) || m.D.fly) return 0; const [ux, uy] = m.tossU, r = m.r, st = Math.max(.15, hyp(m.kx, m.ky) * (dt || .016));
  tossChain(m, ux, uy);
  // 이번 걸음이 지나갈 길(+몸 반쪽) 위에 허공이 있거나, 걸음 끝 몸 둘레(canAt가 보는 네 점) 앞쪽이 허공이면 떨어짐
  let hit = 0; for (let s2 = .1; s2 <= st + r + .2 && !hit; s2 += .15) if (tossVoid(m.x + ux * s2, m.y + uy * s2)) hit = s2;
  if (!hit) { const nx = m.x + ux * st, ny = m.y + uy * st; if ([[r * .8, 0], [-r * .8, 0], [0, r * .8], [0, -r * .8]].some(([a, b]) => (a * ux + b * uy) > 0 && tossVoid(nx + a, ny + b))) hit = st; }
  if (!hit) return 0; m.x += ux * Math.min(hit, st); m.y += uy * Math.min(hit, st);
  m.fl = 1; m.an = 'hurt'; m.hp = 0; killMob(m, true); return 1; }
// 떨어진 순간(killMob fell): 날아가는 길·거리·연속·기록
function tossKill(m) { const P = G.P, v = hyp(m.kx || 0, m.ky || 0), l = v || 1;
  const ux = v ? m.kx / l : (m.x - P.x) / (hyp(m.x - P.x, m.y - P.y) || 1), uy = v ? m.ky / l : (m.y - P.y) / (hyp(m.x - P.x, m.y - P.y) || 1);
  const sp = clamp(v, 3, 40), big = m.tossT > G.t;
  m.an = 'hurt'; // 쓰러지는 그림 대신 맞은 그림으로 빙글빙글
  m.toss = { vx: ux * (1.5 + sp * .12), vy: uy * (1.5 + sp * .12), spin: (Math.random() < .5 ? -1 : 1) * (6 + sp * .35), puff: 0 };
  const n1 = G.t - TOSS.t < 4 ? TOSS.n + 1 : 1;
  const d = Math.round((18 + sp * 6.2 + (m.tossS || 0) * 16) * (m.elite ? 1.3 : 1) * tbDist(m) * (1 + Math.min(n1 - 1, 5) * .08));
  const cnt = d >= TOSS_STK_MIN; if (cnt) { TOSS.n = n1; TOSS.t = G.t; } else if (G.t - TOSS.t >= 4) TOSS.n = 0; /* r19: 연속 날리기는 20m 넘게 날린 것만 셈(짧게 떨어진 것은 이어 주지도 끊지도 않음) */ m.tossD = d; spFeed(m, d); /* 바람 정령이 바람 조각을 먹음 */
  const c = d >= 200 ? '#ff8ad8' : d >= 140 ? '#ffd166' : d >= 80 ? '#7fd1ff' : '#e8f4ff';
  TOSS.hud = { s: `☁ ${d}m`, d, c, t: 0, m, sub: d >= 200 ? '하늘 끝까지!' : '' }; /* r16: 거리는 날아가는 적 옆에서만 세어 올라가고, 왼쪽 위 도장은 다 센 뒤 작은 요약으로 */ TOSS.cam = m; TOSS.big = d >= 80; /* r14 C팀 '날아가는 적이 안 보이고 글씨만': 80m 넘으면 화면을 조금 멀리·적을 더 따라가고, 큰 글씨는 0.55초 늦게(먼저 적 머리 위 거리표가 따라감) */ // 거리 글씨는 화면 가운데 큰 글씨(피해 숫자와 안 겹치게), 카메라는 잠깐 날아가는 적 쪽으로
  P.flags.tossN = (P.flags.tossN || 0) + 1; if (cnt && TOSS.n > (P.flags.tossStk || 0)) P.flags.tossStk = TOSS.n;
  const best = P.flags.tossBest || 0; TOSS.hud.pb = best;
  if (d > best) { P.flags.tossBest = d; if (best) { TOSS.hud.sub = '새 기록!'; /* r15: 세어 올라가는 숫자와 다른 숫자가 같이 보여 헷갈림 → 숫자 빼기 */ TOSS.hud.rec = 1; tone(660, .18, 'triangle', .14); tone(990, .3, 'triangle', .12, 0, .12); } }
  if (cnt && TOSS.n >= 2) TOSS.ch = { n: TOSS.n, t0: performance.now(), chain: !!m.chainT }; /* r19: '줄줄이'는 이번 날리기가 다른 적에 밀려 떨어졌을 때만 작은 꼬리표(연속 수 이름은 늘 '연속 날리기') */ /* r18: 연속 수는 도장 줄이 아니라 주인공 옆 '×N' 쌓기(4zp tchDraw) */
  if (m.elite) { TOSS.hud.sub = TOSS.hud.sub || '정예를 날려 보냈어요!'; G.drops.push({ x: P.x + rnd(-.4, .4), y: P.y + rnd(-.4, .4), gold: Math.round(m.lv * 4 * dT().gold), t: 0 }); }
  if (cnt && TOSS.n === 5) { const it = rollDrop(Math.min(m.lv, 99) + 1, P.find + dT().find + 120, P.cls); G.drops.push({ x: P.x + rnd(-.4, .4), y: P.y + rnd(-.4, .4), it, t: 0 }); TOSS.hud.sub = '5연속! 선물 상자'; sfx('lvl'); } // 연속 5번: 좋은 물건 하나
  // 슝: 바람 가르는 소리 + 멀어지는 휘파람
  noise(.45, .22, 900, .8); tone(900, .55, 'sine', .07, 260, .05); rsx('whoosh', .55, .85);
  const mo = tmoStart(m, d, best); /* r16: 새 기록·100m·×3 연속이면 큰 장면(4zp-tossmo.js) */
  if (!mo && big && (TOSS.n >= 2 || m.elite || m.chainT || d >= 140)) G.slowT = .55; // 연속·새 기록·정예·줄줄이: 잠깐 느리게
  tbOnToss(m, d);
  if (!mo) G.hitstop = Math.max(G.hitstop, big ? .1 + Math.min(TOSS.n, 4) * .02 : .05); G.shake = Math.max(G.shake, big ? 6 : 3); if (TOSS.n >= 3) G.flash = Math.max(G.flash, .1);
  // 날아가는 순간: 바람 터짐 그림(vfxa 바람 줄) + 큰 흰 고리
  G.fx.push({ k: 'ehit', e: 'wind', x: m.x, y: m.y, z: 10, big: true, t: 0, life: .5 }, { k: 'ring', x: m.x, y: m.y, r: 1.6, t: 0, life: .35, c: '#ffffff' });
  for (let i = 0; i < 8; i++) { const a = Math.atan2(uy, ux) + rnd(-.9, .9), s = rnd(2, 5); G.parts.push({ k: 'spark', x: m.x, y: m.y, z: 16, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rnd(60, 180), t: 0, life: rnd(.3, .5), c: i % 2 ? '#ffffff' : '#bfe8ff', s: 2.6 }); }
}
// 죽은 뒤 움직임: 바깥으로 날아가고, 1.05초쯤 구름에 퐁 사라짐
function tossMove(m, dt) { const T = m.toss; m.x += T.vx * dt; m.y += T.vy * dt; T.vx *= Math.exp(-dt * .6); T.vy *= Math.exp(-dt * .6);
  const z = -tossY(m) + 18; T.tr = (T.tr || 0) + dt; // 바람 꼬리: 지나간 자리에 흰 점이 남음
  if (m.at < TOSS_LIFE - .2 && T.tr > .03) { T.tr = 0; G.parts.push({ k: 'spark', x: m.x + rnd(-.1, .1), y: m.y + rnd(-.1, .1), z, vx: -T.vx * .15, vy: -T.vy * .15, vz: rnd(-20, 20), t: 0, life: rnd(.3, .45), c: Math.random() < .5 ? '#ffffff' : '#bfe8ff', s: 3 }); }
  if (!T.puff && m.at > TOSS_LIFE - .25) { T.puff = 1; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, s = rnd(1.2, 2.4); G.parts.push({ k: 'spark', x: m.x, y: m.y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rnd(-40, 80), t: 0, life: rnd(.4, .7), c: i % 2 ? '#ffffff' : '#ffe9a8', s: 4 }); } } }
// 그리기: 위로 솟았다가 아래로(픽셀), 점점 작아짐
const TOSS_LIFE = 1.9; // 12/7 r4 '금방 사라져 거리감이 없다': 1.4→1.9초, 더 높이 솟음
function tossY(m) { const p = Math.min(1, m.at / TOSS_LIFE); return -560 * p + 700 * p * p; /* 솟았다가(약 110px) 구름 아래로 떨어짐: 휴대폰 가로 화면에서도 위로 벗어나지 않게 */ }
function tossSc(m) { const p = Math.min(1, m.at / TOSS_LIFE); return m.mo ? 1.2 - p * .6 : 1.2 - p * .45; /* r19 '날아가는 적이 번진 덩어리'(r18 큰 장면 약 4.8배 → 그림 원본 화소보다 2~4배 늘어나 흐림): 보통 크기의 1.2배까지만, 멀어지며 작아짐. 큰 장면 맛은 카메라(섬 끝+구름 바다+주인공)와 긴 꼬리로 */ }
function tossA(m) { return Math.max(0, 1 - Math.max(0, m.at - (TOSS_LIFE - .25)) * 4); }
// 그리기 덧붙임(drawMob에서, 몸 그림보다 먼저): 바람 꼬리 + 적 옆에서 세어 올라가는 거리 + 구름 바다에 풍덩
const tossCE = m => m.mo ? 1.15 : .8; /* r16: 거리 숫자가 다 세어지는 때(적의 날아간 시간) */
function tossFx(m, sx, sy) { const T = m.toss, h = T.h || (T.h = []), mo = m.mo, sc = tossSc(m), Z = (x.getTransform().a / lay.dpr) || 1, col = m.tcol || '#dcefff';
  { const M0 = x.getTransform(); m._scr = [(M0.a * sx + M0.e) / lay.dpr, (M0.d * (sy - 18 * sc) + M0.f) / lay.dpr]; } /* r19: 기록 띠가 날아가는 적을 피하게 화면 위치를 적어 둠(4zp tmoBanner) */
  if (mo) tmoGrabMark(m, sx, sy); /* 엽서: 꼭대기 한 장면을 찍을 프레임이면 이번엔 숫자를 안 그림 */
  if (m.at < TOSS_LIFE && (!mo || m.at - (T.lt == null ? -1 : T.lt) >= .016)) { T.lt = m.at; h.push([sx, sy - 18 * sc]); if (h.length > (mo ? 64 : 14)) h.shift(); /* r19: 작은 적 + 긴 꼬리 */ } /* 큰 장면: 느린 시간에도 꼬리 길이가 같게 게임 시간으로 */
  if (h.length > 1 && m.at < TOSS_LIFE + .1) { const fade = Math.max(0, 1 - Math.max(0, m.at - (TOSS_LIFE - .3)) * 3); x.save(); x.lineCap = 'round';
    if (mo) { /* r16 큰 장면: 엮기 성질·직업 색의 굵은 꼬리 + 흰 심 */
      for (let i = 1; i < h.length; i++) { const k = i / h.length; x.globalAlpha = k * .8 * fade; x.strokeStyle = col; x.lineWidth = 3 + k * 15; x.beginPath(); x.moveTo(h[i - 1][0], h[i - 1][1]); x.lineTo(h[i][0], h[i][1]); x.stroke(); }
      x.globalCompositeOperation = 'lighter'; for (let i = 1; i < h.length; i++) { const k = i / h.length; x.globalAlpha = k * .7 * fade; x.strokeStyle = '#ffffff'; x.lineWidth = 1.5 + k * 5; x.beginPath(); x.moveTo(h[i - 1][0], h[i - 1][1]); x.lineTo(h[i][0], h[i][1]); x.stroke(); } }
    else { x.globalCompositeOperation = 'lighter'; for (let i = 1; i < h.length; i++) { const k = i / h.length; x.strokeStyle = `rgba(220,240,255,${(k * .38 * fade).toFixed(3)})`; x.lineWidth = 2 + k * 10; /* 12/7 r5 '흰 덩어리가 적을 가림' → 가늘고 옅게 */ x.beginPath(); x.moveTo(h[i - 1][0], h[i - 1][1]); x.lineTo(h[i][0], h[i][1]); x.stroke(); } }
    x.restore(); }
  /* r16 '같은 숫자가 두 군데': 거리는 여기(적 옆) 한 곳에서만 세어 올라감. 다 세면 왼쪽 위 도장이 이어받고 이건 사라짐 */
  if (m === TOSS.cam && !PCARD.now && m.at < TOSS_LIFE - .1 && !(TOSS.hud && TOSS.hud.m === m && TOSS.hud.t > 0) && !(TMO.bn && TMO.bn.m === m && m.at >= tossCE(m))) { /* 기록이면 다 센 순간 띠가 숫자를 이어받음 */ const CE = tossCE(m), q = Math.min(1, m.at / CE), n = Math.round(m.tossD * (1 - (1 - q) ** 3)), land = m.at - CE,
      pop = land > 0 ? 1 + Math.max(0, .18 - land) * 2.2 : 1, fs = (mo ? 34 : 22) * pop / Z, s = `${n}m`, M = x.getTransform(), dp = lay.dpr;
    x.save(); x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `900 ${fs}px system-ui`; const tw = x.measureText(s).width;
    let side = (T.vx - T.vy) >= 0 ? 1 : -1, tx = sx + side * (24 * sc + 10 / Z), ty = sy - 24 * sc; /* 화면 밖(위 메뉴·오른쪽 지도)으로 나가면 반대쪽·아래로 */
    const scrX = v => (M.a * v + M.e) / dp, scrY = v => (M.d * v + M.f) / dp;
    if (side > 0 && scrX(tx + tw) > lay.cw - 140) side = -1; else if (side < 0 && scrX(tx - tw) < 12) side = 1; tx = sx + side * (24 * sc + 10 / Z);
    if (scrY(ty - fs * .6) < Math.max(lay.ch * .075 + 50, G.bossBandR ? G.bossBandR[1] + 6 : 0)) ty = sy + fs * .7; /* r17: 보스 체력 띠도 피함 */ x.textAlign = side > 0 ? 'left' : 'right';
    if (mo) { x.restore(); tossNumBig(m, sx, sy, sc, n, pop); } else {
    x.lineWidth = 6 / Z; x.strokeStyle = 'rgba(25,18,40,.9)'; x.strokeText(s, tx, ty); x.fillStyle = m.tossD >= 200 ? '#ff8ad8' : m.tossD >= 140 ? '#ffd166' : m.tossD >= 80 ? '#bfe8ff' : '#ffffff'; x.fillText(s, tx, ty); x.restore(); } }
  if (m.at >= TOSS_LIFE - .2 && !T.spl && h.length) { T.spl = 1; rsx('splash', mo ? .6 : .4, .9 + Math.random() * .2); const [px, py] = h[h.length - 1]; // 12/7 r5: 구름 바다에 풍덩(흰 구름 물보라)
    const NS = mo ? 36 : 24; T.sp = Array.from({ length: NS }, (_, i) => { const a = Math.PI + (i / (NS - 1)) * Math.PI; return { x: px, y: py, vx: Math.cos(a) * rnd(60, mo ? 260 : 190), vy: Math.sin(a) * rnd(90, mo ? 300 : 230), r: rnd(11, mo ? 30 : 24) }; }); T.st = 0; T.px = px; T.py = py; if (mo) { G.shake = Math.max(G.shake, 5); tone(180, .4, 'sine', .12, 90); } }
  if (T.sp && T.st < (mo ? 1.1 : .5)) { const now = performance.now(); T.st += T.sl ? Math.min(.05, (now - T.sl) / 1000) : 1 / 60; T.sl = now; /* r18: 실제 시간(느린 프레임에서도 같은 길이) */ const L2 = mo ? 1.1 : .5, a = Math.max(0, 1 - T.st / L2); x.save(); x.fillStyle = `rgba(246,250,255,${(a * .85).toFixed(3)})`;
    for (const q of T.sp) { const t = T.st; x.beginPath(); x.arc(q.x + q.vx * t, q.y + q.vy * t + 420 * t * t, q.r * (1 + t * 2.2), 0, TAU); x.fill(); }
    { const t = T.st, h2 = (mo ? 170 : 120) * Math.sin(Math.min(1, t / .35) * Math.PI / 2), w2 = 26 * (1 - t / L2) + 6; x.fillStyle = `rgba(255,226,140,${(a * .55).toFixed(3)})`; x.fillRect(T.px - w2 / 2, T.py - h2, w2, h2); } /* 12/7 r7: 풍덩 노란 기둥 */
    if (mo) tossCloudRing(T, L2, col);
    if (mo) { /* r16: 구름 바다를 뚫는 고리 둘(성질 색 + 흰색) */ for (let j = 0; j < 2; j++) { const t = Math.max(0, T.st - j * .12), r = 24 + Math.sqrt(t / L2) * (j ? 150 : 230), al = Math.max(0, 1 - t / (L2 - j * .12)); if (!t) continue; x.globalAlpha = al; x.strokeStyle = j ? '#ffffff' : col; x.lineWidth = (j ? 4 : 9) * al + 1; x.beginPath(); x.ellipse(T.px, T.py, r, r * .32, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1; }
    x.restore(); }
  const k = (m.at - (TOSS_LIFE - .2)) / .45; if (k > 0 && k < 1 && h.length) { const [px, py] = h[h.length - 1], r = Math.sin(k * Math.PI) * 22, a = Math.sin(k * Math.PI);
    x.save(); x.translate(px, py); x.rotate(k * 1.2); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.fillStyle = '#fff6c8';
    x.beginPath(); for (let i = 0; i < 8; i++) { const rr2 = i % 2 ? r * .22 : r; x.lineTo(Math.cos(i / 8 * TAU) * rr2, Math.sin(i / 8 * TAU) * rr2); } x.closePath(); x.fill();
    const g = x.createRadialGradient(0, 0, 0, 0, 0, r * .9); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,240,180,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * .9, 0, TAU); x.fill(); x.restore(); }
}
// 카메라: 날려 보낸 뒤 1.6초(큰 장면은 2.1초) 동안 플레이어와 날아가는 적 사이쯤을 비춤(4-play 카메라에서 부름)
function tossCamT(P) { const m = TOSS.cam, k = m && !m.toss ? 0 : m ? Math.max(0, 1 - m.at / (m.mo ? 2.1 : 1.6)) : 0; if (!k) { TOSS.cam = null; return [P.x, P.y]; }
  const w = (m.mo ? .52 : TOSS.big ? .6 : .42) * Math.min(1, k * (m.mo ? 5 : 2.5)), /* r19 큰 장면: 적만 따라가지 않고 주인공(섬 끝)과 날아가는 적 가운데쯤을 비춤 — 섬 끝·주인공·작은 적·긴 꼬리·구름 바다가 한 화면에 */ dn = m.mo ? tossY(m) / TH * w : 0; /* 12/7 r7: 주인공이 화면 밖으로 안 나가게 · r16 큰 장면: 솟고 떨어지는 높이까지 따라감 */ return [P.x + (m.x - P.x) * w + dn, P.y + (m.y - P.y) * w + dn]; }
// 왼쪽 위 작은 도장: 적 옆 숫자가 다 세어진 뒤 요약(거리 + 막대 + 연속/기록 한 줄). 메뉴 창이 열리면 숨김
function tossHud(cw, ch) { if (PANEL) return; const S = clamp(Math.min(cw, ch * 1.8) / 900, .72, 1.2) * .85, touch = TOUCH.on, X0 = SAFE_L() + 14, y0 = (touch ? 92 : 22) + 34 * S;
  tmoBanner(cw, ch); tchDraw(cw, ch); const H = TOSS.hud; if (!H) { pcBtn(X0, y0 - 30 * S, S); return; } const m = H.m;
  if (H.t <= 0 && (m && m.toss && m.at < tossCE(m) + .25 && G.mobs.includes(m) || TMO.bn)) { pcBtn(X0, y0 - 30 * S, S); return; } /* 아직 적 옆에서 세는 중이거나 기록 띠가 떠 있음(한 번에 하나만) */
  { const now = performance.now(); H.t += H.lt ? Math.min(.05, (now - H.lt) / 1000) : 1 / 60; H.lt = now; } const k = H.t; if (k > 2.6) { TOSS.hud = null; return; } /* r18: 실제 시간(느린 프레임에서 도장이 오래 남던 것) */
  const pop = k < .1 ? .85 + k / .1 * .2 : 1.05 - Math.min(.05, (k - .1)), a = Math.min(1, (2.6 - k) * 4, k * 8), slide = (1 - Math.min(1, k / .15)) * 18; /* r16: 왼쪽 끝에서 잘리지 않게 안쪽에서 들어옴 */
  x.save(); x.globalAlpha = a; x.textAlign = 'left'; x.lineJoin = 'round'; x.translate(X0 + slide, y0); x.scale(pop, pop);
  const big = (s, y, sz, c) => { x.font = `900 ${Math.round(sz * S)}px system-ui`; x.lineWidth = 6 * S; x.strokeStyle = 'rgba(25,18,40,.88)'; x.strokeText(s, 0, y); x.fillStyle = c; x.fillText(s, 0, y); };
  const W = 250 * S, lines = [H.stk && [H.stk, '#bfe8ff'], H.sub && [H.sub, H.rec ? '#ffd166' : '#fff1c8']].filter(Boolean).slice(0, touch ? 1 : 2), top = tdrTop(), bh = 34 * S + (H.d ? 44 * S : 0) + lines.length * 24 * S + (top ? 10 * S : 0);
  x.fillStyle = 'rgba(20,14,34,.55)'; rr(-10 * S, -34 * S, W + 20 * S, bh + 10 * S, 12 * S); x.fill(); x.fillStyle = H.c; x.fillRect(-10 * S, -34 * S, 5 * S, bh + 10 * S); /* 받침(도장) */
  big(H.s, 0, 32, H.c);
  if (H.d) { const gy = 14 * S + (top ? 10 * S : 0), pb = H.pb || 0, mx = Math.max(250, pb * 1.12, H.d * 1.08, top ? top.v * 1.06 : 0), Xv = v => Math.min(1, v / mx) * W, n = H.d * Math.min(1, k / .25);
    x.fillStyle = 'rgba(20,14,34,.8)'; rr(-3, gy - 3, W + 6, 13, 6); x.fill(); x.fillStyle = H.c; rr(0, gy, Math.max(6, Xv(n)), 7, 3.5); x.fill();
    x.font = `800 ${Math.round(10 * S)}px system-ui`; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = 'rgba(20,14,34,.9)';
    for (const v of [50, 100, 200, 300, 500]) { if (v > mx) break; const tx = Xv(v); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(tx - 1, gy - 2, 2, 11); x.strokeText(`${v}m`, tx, gy + 22 * S); x.fillStyle = '#e8f4ff'; x.fillText(`${v}m`, tx, gy + 22 * S); }
    if (pb) { const tx = Xv(pb); x.fillStyle = '#ffd166'; x.fillRect(tx - 1.5, gy - 12 * S, 3, 20 * S); x.beginPath(); x.moveTo(tx + 1.5, gy - 12 * S); x.lineTo(tx + 12 * S, gy - 8 * S); x.lineTo(tx + 1.5, gy - 4 * S); x.fill(); }
    if (top) { /* r16: 오늘 1위 깃발 + 이름 */ const tx = Xv(top.v); x.fillStyle = '#ff8ad8'; x.fillRect(tx - 1.5, gy - 20 * S, 3, 28 * S); x.beginPath(); x.moveTo(tx + 1.5, gy - 20 * S); x.lineTo(tx + 13 * S, gy - 15 * S); x.lineTo(tx + 1.5, gy - 10 * S); x.fill();
      x.font = `800 ${Math.round(10 * S)}px system-ui`; x.textAlign = 'right'; const nm = `1위 ${top.nick}`; x.strokeText(nm, tx - 4, gy - 11 * S); x.fillStyle = '#ffc8ec'; x.fillText(nm, tx - 4, gy - 11 * S); x.textAlign = 'center'; }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(Xv(n), gy + 3.5, 6 * S, 0, TAU); x.fill(); x.strokeStyle = H.c; x.lineWidth = 2.5; x.stroke(); x.textAlign = 'left'; }
  lines.forEach(([t, c], i) => big(t, (H.d ? 44 : 0) * S + (top ? 10 * S : 0) + (i + 1) * 24 * S - 4 * S, 17, c));
  x.restore(); pcBtn(X0, y0 - 34 * S + bh + 18 * S, S); }
// 줄줄이 날리기(12/7 평가 '우리만의 장치로'): 날아가는 적이 길에 있는 다른 적을 부딪쳐 함께 섬 밖으로 민다(보스·큰 적 제외)
function tossChain(m, ux, uy) { for (const o of G.mobs) { if (o === m || o.dead || o.fl || o.chainT || o.D.big || o.D.boss || o.D.fly || o.tossT > G.t) continue; if (hyp(o.x - m.x, o.y - m.y) > .95) continue;
  o.chainT = G.t; knock(o, ux, uy, 6); if (o.tossT > G.t) { o.chainT = G.t; G.fx.push({ k: 'ring', x: o.x, y: o.y, r: .9, t: 0, life: .25, c: '#bfe8ff' }); noise(.12, .25, 1400, 1.2); } } }

/* ---------- 게임패드 (12/6 스팀 기준 '조작' 항목) ----------
   표준 배치(엑스박스·플레이스테이션 공통 순서):
   왼쪽 스틱 = 이동, 오른쪽 스틱 = 겨누기(스킬 방향)
   A(×) = 공격(누르고 있으면 계속), B(○) = 구르기 / 창 닫기, X(□) = 스킬 1, Y(△) = 스킬 2, RB(R1) = 스킬 3, LB(L1) = 스킬 4
   LT(L2) = 생명 물약, RT(R2) = 바람 물약, 십자 위 = 말 걸기·쓰기, 십자 아래 = 가방, 십자 왼쪽 = 캐릭터, 십자 오른쪽 = 기술
   보기(Back) = 지도, 메뉴(Start) = 메뉴 열기·닫기 */
const PAD = { on: 0, dx: 0, dy: 0, ax: 0, ay: 0, prev: [], raf: 0 };
const PAD_DZ = .25;
const PAD_MAP = { 0: 'atk', 1: 'dodge', 2: 's0', 3: 's1', 5: 's2', 4: 's3', 6: 'pot', 7: 'wpot', 12: 'use', 13: 'inv', 14: 'char', 15: 'skill', 8: 'map' };
function padGet() { const L = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of L) if (g && g.connected) return g; return null; }
function padBtn(g, i) { const b = g.buttons[i]; return !!b && (b.pressed || b.value > .5); }
function padTick() { PAD.raf = requestAnimationFrame(padTick); const g = padGet(); if (!g) { if (PAD.on) { PAD.on = 0; PAD.dx = PAD.dy = 0; if (TOUCH.held.atk === 'pad') TOUCH.held.atk = false; } return; }
  if (!PAD.on) { PAD.on = 1; if (G) say('게임패드가 연결됐어요', '#9fe4ff', 1); }
  const st = (a, b) => { const v = hyp(a, b); return v < PAD_DZ ? [0, 0] : [a / v * Math.min(1, (v - PAD_DZ) / (1 - PAD_DZ)), b / v * Math.min(1, (v - PAD_DZ) / (1 - PAD_DZ))]; };
  [PAD.dx, PAD.dy] = st(g.axes[0] || 0, g.axes[1] || 0); [PAD.ax, PAD.ay] = st(g.axes[2] || 0, g.axes[3] || 0);
  const now = g.buttons.map((b, i) => padBtn(g, i)), was = PAD.prev; PAD.prev = now;
  const down = i => now[i] && !was[i];
  if (ov.hidden) return;
  // 창이 열려 있으면: B·메뉴로 닫기(첫 화면은 그대로)
  if (PANEL) { if ((down(1) || down(9)) && PANEL !== 'title') closePanel(); return; }
  if (!G) return; const P = G.P;
  if (down(9)) { openPanel('menu'); return; }
  // 오른쪽 스틱을 기울이고 있으면 그쪽으로 겨눔
  const aim = PAD.ax || PAD.ay ? scr2w(PAD.ax, PAD.ay) : null; if (aim) { P.aim = aim; P.dir = w2dir(aim[0], aim[1]); PAD.aimed = 1; } else if (PAD.aimed) { PAD.aimed = 0; P.aim = null; P.aimLock = false; }
  // 공격: 누르고 있는 동안
  if (now[0] !== !!was[0]) { if (now[0]) { TOUCH.held.atk = 'pad'; P.tgt = null; if (!aim) P.aim = null; basicAttack(); } else if (TOUCH.held.atk === 'pad') TOUCH.held.atk = false; }
  for (const i in PAD_MAP) { const k = PAD_MAP[i]; if (k === 'atk' || !down(+i)) continue;
    if (k[0] === 's' && k.length === 2) { if (aim) { P.aimLock = true; castSkill(+k[1]); } else press(k, 1); }
    else if (k === 'map') openPanel('map'); else press(k, 1); } }
function padInit() { addEventListener('gamepadconnected', () => { if (!PAD.raf) padTick(); }); if (padGet() && !PAD.raf) padTick(); }

/* ---------- 보스전 화면 구성 (2026-12-07 평가 '보스 몸통이 체력 막대에 가림') ----------
   싸우는 보스가 가까이 있으면 카메라를 주인공과 보스 사이로 조금 옮기고, 화면을 아래로 내려서
   위쪽 보스 체력 막대 밑에 보스가 깔리지 않게 한다. */
function bossCam(P, cx, cy) { if (!G || P.dead) return [cx, cy]; let b = null, bd = 11;
  /* r17 '굴 보스가 위 HUD에 잘림': 굴·탑·떠도는 섬(8장)에서는 거인 정예·큰 정예도 같이 본다 */
  const big = m => m.D.boss || m.D.mini || G.Wd.ch === 8 && (m.gk > 1.1 || m.elite && m.D.big);
  let bp = 0; for (const m of G.mobs) { if (m.dead || !big(m) || m.st === 'idle') continue; const d = hyp(m.x - P.x, m.y - P.y), pr = m.D.boss ? 3 : m.D.mini ? 2 : 1; /* 보스 > 둥지지기·굴지기 > 큰 정예 */ if (d < 11 && (pr > bp || pr === bp && d < bd)) { bd = d; b = m; bp = pr; } }
  if (b && b.D.boss) G.bossNear = G.t; const k = b ? Math.min(.38, .1 + bd * .035) : 0; G.bossCamK = (G.bossCamK || 0) + (k - (G.bossCamK || 0)) * .08;
  if (!b) G.bossFit = 1; if (!b && G.bossCamK < .01) return [cx, cy]; const t = b || G.bossCamLast || P; if (b) G.bossCamLast = { x: b.x, y: b.y };
  const K = G.bossCamK; let ox = cx + (t.x - P.x) * K - 1.1 * K, oy = cy + (t.y - P.y) * K - 1.1 * K;
  // 12/7 r5 '보스 몸통이 화면 위로 잘림': 보스 머리가 체력 막대(위 약 100px) 아래에 오도록 카메라를 더 올림(주인공 발은 아래 기술 칸 위에 남김)
  if (b && typeof lay !== 'undefined' && lay.Z) { const Z = lay.Z * camZ(), c = MC[b.D.spr], /* r17: 그림 크기는 drawMob과 같게(정예 1.22·굴지기·거인 gk 배) — 예전엔 gk를 빼서 굴지기 머리가 잘림 */ bh = c ? c[3] * .5 * (b.D.boss ? BSC[b.D.spr] || 1.3 : b.elite ? 1.22 : 1.07) * (b.gk || 1) * Z : 160 * Z, /* r16: 둥지지기(작은 보스)도 띠 밑으로 */ isoY = (a, q) => (a + q) * TH / 2;
    const top = Math.max(105, (G.bossBandR ? G.bossBandR[1] : 0) + 8), feet = lay.ch / 2 + (isoY(b.x, b.y) - isoY(ox, oy)) * Z - 30 * Z, need = top + bh - feet, pf = lay.ch / 2 + (isoY(P.x, P.y) - isoY(ox, oy)) * Z - 30 * Z;
    if (need > 0) { const room = lay.ch - 110 - pf, d = Math.min(need, Math.max(0, room)) / Z / TH; ox -= d; oy -= d; }
    /* 휴대폰처럼 낮은 화면: 보스 머리~주인공 발이 위 띠와 아래 단추 사이에 다 안 들어가면 조금 멀리 찍는다(4zf camZoomTick이 G.bossFit을 곱함, 0.72까지) */
    const span = bh + Math.max(0, pf - feet), avail = lay.ch - top - 110, f0 = G.bossFit || 1, want = clamp(f0 * avail / Math.max(1, span), .72, 1); G.bossFit = f0 + (want - f0) * .06; }
  else G.bossFit = 1;
  return [ox, oy]; }
/* ---------- 장 보스 등장 장면 카메라 (12/7 r16 '등장 카드가 보스를 가림') ----------
   2.1초 동안(멈춤 중) 카메라가 보스 쪽으로 다가가며 살짝 당겨 찍는다. 보스 머리는 위쪽 이름 글씨(biBox) 아래, 발은 화면 아래 단추 위에 오게.
   끝나면 평소 카메라(bossCam·camZoomTick)가 부드럽게 되돌린다. */
function biCam(C, dt) { const m = C.m; if (!m || typeof lay === 'undefined' || !lay.Z) return; const P = G.P, { cw, ch } = lay, B = biBox(cw, ch), c = MC[m.D.spr];
  /* 발 아래 여백: 휴대폰은 아래 단추 줄, PC는 아래 기술 띠 위. 머리가 글씨 밑에 들어갈 만큼만 당겨 찍되 적어도 1.1배 */
  const fm = TOUCH.on ? 56 : 112, bh0 = (c ? c[3] * .5 * (BSC[m.D.spr] || 1.3) : 160) * lay.Z * C.z0, room = ch - fm - B.bot - 8, zk = clamp(room / bh0, 1.1, 1.3);
  const Z = lay.Z * C.z0 * zk, bh = bh0 * zk, feet = Math.min(ch - fm, B.bot + 8 + bh), dd = (feet - ch / 2 + 30 * Z) / Z / TH, k = 1 - Math.exp(-dt * 7);
  /* 주인공과 보스 사이 쪽으로 살짝(보스가 한가운데, 주인공이 화면 안에 남게) */
  const tx = m.x - dd + (P.x - m.x) * .12, ty = m.y - dd + (P.y - m.y) * .12;
  G.cam[0] += (tx - G.cam[0]) * k; G.cam[1] += (ty - G.cam[1]) * k; G.camZ = (G.camZ || C.z0) + (C.z0 * zk - (G.camZ || C.z0)) * k; }

// 프레임 측정(12/7 r4 스팀 체크 '성능 측정 안 됨'): 설정 '프레임 보기'를 켜면 왼쪽 아래에 지금 FPS·평균·1% 최저를 보여 준다.
// 보스전 프레임은 따로 모아 둔다(__sky.perf()로도 읽음). 휴대폰·PC 같음.
const PERF = { all: [], boss: [], el: null, t: 0 };
function perfPush(a, ms) { a.push(ms); if (a.length > 1800) a.shift(); }
function perfStat(a) { if (a.length < 30) return null; const s = a.slice().sort((p, q) => q - p), avg = a.reduce((p, q) => p + q, 0) / a.length, n1 = Math.max(1, Math.floor(a.length / 100)), low = s.slice(0, n1).reduce((p, q) => p + q, 0) / n1;
  return { fps: Math.round(1000 / avg), low1: Math.round(1000 / low), n: a.length }; }
function perfTick(ms) { if (!G || PANEL || ms > 250) return; perfPush(PERF.all, ms); if (G.mobs && G.mobs.some(m => m.D.boss && !m.dead && m.st !== 'idle')) perfPush(PERF.boss, ms);
  PERF.p = (PERF.p || 0) + ms; if (!PERF.sent && PERF.p > 180000) perfSend();
  PERF.t += ms; if (!OPT.fps) { if (PERF.el) PERF.el.hidden = true; return; } if (PERF.t < 500) return; PERF.t = 0;
  if (!PERF.el) { PERF.el = document.createElement('div'); PERF.el.style.cssText = 'position:absolute;left:8px;bottom:6px;z-index:5;font:700 11px system-ui;color:#fff;background:rgba(20,16,10,.6);padding:2px 6px;border-radius:6px;pointer-events:none'; ov.appendChild(PERF.el); }
  const A = perfStat(PERF.all.slice(-120)), L = perfStat(PERF.all), B = perfStat(PERF.boss); PERF.el.hidden = false;
  PERF.el.textContent = A ? `FPS ${A.fps} · 평균 ${L.fps} · 1% ${L.low1}${B ? ` · 보스 ${B.fps}/${B.low1}` : ''}` : 'FPS …'; }
/* 12/7 r9 스팀 체크 '성능 측정값': 3분 넘게 한 판에서 한 번, 기기 종류와 프레임 구간 숫자만 보낸다(사람을 알아볼 값 없음). 관리자 화면에 날짜별로 쌓인다. */
function perfBk(f) { return f == null ? '' : f < 30 ? 'lt30' : f < 45 ? '30' : f < 55 ? '45' : '55'; }
function perfSend() { PERF.sent = 1; const L = perfStat(PERF.all), B = perfStat(PERF.boss); if (!L) return;
  const dv = (window.matchMedia && matchMedia('(pointer:coarse)').matches) ? 'm' : 'd';
  try { fetch('/api/skyfunnel?k=perf&dv=' + dv + '&fa=' + perfBk(L.fps) + '&fl=' + perfBk(L.low1) + '&fb=' + (B ? perfBk(B.fps) : ''), { method: 'POST', keepalive: true }).catch(() => {}); } catch (e) {} }

// 날리기 빌드 축(12/7 BK 고름 '날리기를 빌드 축으로', r4 C팀 '날리기가 다른 장치와 이어지지 않아 곁가지'):
// ① 장비 옵션 셋: 날리기 범위(섬 끝에서 더 멀리 있어도 날아감)·날린 적 터짐(둘레 피해)·날리기 거리(기록)
// ② 새김 말씀 셋: 돌풍(무기)·회오리(장신구)·불씨(무기: 날린 자리에 불씨가 남아 적을 태움)
// ③ 바람길: 마을 아닌 섬마다 끝자락 한 곳. 그 둘레에서 날리면 더 잘 날아가고 거리 ×1.6
// ④ 스트라이크: 한 무리를 남김없이 모두 섬 밖으로 날리면 큰 글씨 + 금화·좋은 물건
// ⑤ 오늘의 날리기 순위: P.flags.td {best, day, at} → 서버 순위(skyrank td)
AFX.push({ k: 'trng', d: '날리기 범위 +{}%', w: 'WJ', v: [15, 40] }, { k: 'tboom', d: '날린 적이 터져 둘레에 피해 {}%', w: 'W', v: [30, 80] }, { k: 'tdist', d: '날리기 거리 +{}%', w: 'AJ', v: [10, 25] });
for (const a of AFX.slice(-3)) AFXK[a.k] = a;
Object.assign(ADJ, { trng: '멀리 미는', tboom: '터뜨리는', tdist: '높이 띄우는' });
RWORD.push({ id: 'squall', n: '돌풍 말씀', seq: ['sky', 'iron', 'sky'], w: 'W', lv: 12, fx: { kb: 40, trng: 40, tboom: 60 } },
  { id: 'whirl', n: '회오리 말씀', seq: ['sky', 'fire'], w: 'J', lv: 8, fx: { tdist: 25, trng: 20 } },
  { id: 'ember', n: '불씨 말씀', seq: ['fire', 'sky', 'fire'], w: 'W', lv: 18, fx: { tember: 1, tboom: 40, dmgp: 15 } });
function tbCalc(P, m) { P.trng = m.trng || 0; P.tboom = m.tboom || 0; P.tdist = m.tdist || 0; P.tember = m.tember || 0; }
const TB = { wd: null, gust: [], emb: [] };
// 바람길 자리: 섬 둘레에서 바깥 2칸이 허공인 걷는 칸
function tbSetup() { const W = G.Wd; TB.wd = W; TB.gust = []; TB.emb = []; tdrLoad(); /* r19: 첫 날리기 전에 오늘 순위를 받아 둠(첫 도장에도 'N위까지 m') */ if (!W || !W.fi || twOn()) return;
  for (const k of W.fi) { if (k === W.town) continue; const s = W.islands[k];
    for (let i = 0; i < 24; i++) { const a = Math.random() * TAU, r = s.r * rnd(.7, 1.05), x2 = s.cx + Math.cos(a) * r, y2 = s.cy + Math.sin(a) * r, ux = Math.cos(a), uy = Math.sin(a);
      if (!walk(W, x2, y2) || !walk(W, x2 - ux * .8, y2 - uy * .8)) continue; let e = 0; for (let d = .5; d <= 2.2; d += .3) { const X = Math.floor(x2 + ux * d), Y = Math.floor(y2 + uy * d); if (!W.inb(X, Y) || (!W.block[W.id(X, Y)] && ground(W, x2 + ux * d, y2 + uy * d) === 0)) { e = d; break; } }
      if (!e) continue; TB.gust.push({ x: x2, y: y2, ux, uy }); break; } } }
function tbGust(m) { for (const g of TB.gust) if (hyp(g.x - m.x, g.y - m.y) < 2.6) return g; return null; }
// tossKb에서: 섬 끝을 얼마나 멀리까지 보고 날릴지 배수
function tbRange(m) { return (1 + (G.P.trng || 0) / 100) * (tbGust(m) ? 1.5 : 1) * (isHeavy(m) ? .55 : 1) * (m.wlT > G.t ? 1.3 : 1); }
// tossKill에서: 거리 배수 + 터짐·불씨·스트라이크·오늘 기록
function tbDist(m) { const g = tbGust(m); m.tbG = !!g; return (1 + (G.P.tdist || 0) / 100) * (g ? 1.6 : 1) * (m.wlT > G.t ? 1.4 : 1) * (m.f2kT > G.t ? 1.4 : 1); }
function tbOnToss(m, d) { const P = G.P;
  if (m.tbG) { TOSS.hud.stk = TOSS.hud.stk ? TOSS.hud.stk + ' · 바람길!' : '바람길!'; G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 2.2, t: 0, life: .45, c: '#b6f0a0' }); }
  if (P.tboom) { const dm = Math.max(2, Math.round(weapAvg(P, false) * P.tboom / 100 * (1 + P.dmgp / 100))); G.fx.push({ k: 'ehit', e: 'fire', x: m.x, y: m.y, z: 6, big: true, t: 0, life: .5 }, { k: 'ring', x: m.x, y: m.y, r: 1.8, t: 0, life: .35, c: '#ffb070' }); noise(.25, .3, 300, .6);
    for (const o of mobsIn(o => o !== m && !o.dead && hyp(o.x - m.x, o.y - m.y) < 1.8 + o.r)) hitMob(o, dm, false, { kb: 3, fx: m.x, fy: m.y, col: '#ff9a4a' }); }
  if (P.tember) TB.emb.push({ x: m.x, y: m.y, t: 0, life: 4, tk: 0, d: Math.max(1, Math.round(weapAvg(P, false) * .3 * (1 + P.dmgp / 100))) });
  // 스트라이크: 이 적의 무리가 모두 쓰러졌고 그 가운데 날려 보낸 게 3마리 이상, 살아남은 게 없음
  const pk = m.pk; if (pk && !pk.tbS && pk.mobs.length >= 3 && pk.mobs.every(o => o.dead) && pk.mobs.every(o => o.fl)) { pk.tbS = 1;
    TOSS.hud.sub = '스트라이크! 무리를 모두 날렸어요'; TOSS.hud.rec = 1; G.slowT = Math.max(G.slowT || 0, .7); G.flash = Math.max(G.flash, .16); sfx('lvl');
    G.drops.push({ x: P.x + rnd(-.4, .4), y: P.y + rnd(-.4, .4), gold: Math.round(pk.mobs.length * m.lv * 3 * dT().gold), t: 0 });
    G.drops.push({ x: P.x + rnd(-.4, .4), y: P.y + rnd(-.4, .4), it: rollDrop(Math.min(m.lv, 99) + 1, P.find + dT().find + 80, P.cls), t: 0 }); P.flags.tbStrike = (P.flags.tbStrike || 0) + 1; }
  // 오늘(KST)의 최고 거리: 순위에 올라감
  const day = kstDay(), T = P.flags.td && P.flags.td.day === day ? P.flags.td : (P.flags.td = { best: 0, day, at: 0 }); tdrLoad(); if (d > T.best) { T.best = d; T.at = Date.now(); if (!TOSS.hud.sub) TOSS.hud.sub = tdrHint(d); } }
// 12/7 r7 C팀 '다음 목표가 늘 보이게': 오늘 날린 기록이 있으면 오른쪽 위 할 일 줄에 오늘 최고·순위·다음까지
function tdTrack() { const P = G.P, T = P.flags.td; if (!T || T.day !== kstDay() || !T.best) return null; tdrLoad(); return [`날리기 오늘 ${T.best}m`, tdrHint(T.best) || '섬 끝에서 마무리하면 더 멀리 날아가요']; }
// 12/7 r5 '날린 뒤 오늘 몇 위인지': 오늘 순위(상위 30)를 3분에 한 번만 받아 두고, 오늘 최고가 오르면 '오늘 N위 · 다음까지 +m'
const TDR = { at: 0, day: '', v: null };
function tdrLoad() { if (Date.now() - TDR.at < 180e3 || location.protocol === 'file:') return; TDR.at = Date.now();
  fetch('/api/skyrank?k=td&d=0&lang=all').then(r => r.json()).then(j => { const L = (j.list || []).filter(r => +r.v > 0); TDR.v = L.map(r => +r.v || 0).sort((a, b) => b - a); TDR.top = L.reduce((t, r) => !t || +r.v > t.v ? { v: +r.v, nick: String(r.nick || '').slice(0, 10) } : t, null); TDR.day = kstDay(); }).catch(() => {}); }
/* r16: 거리 막대에 오늘 1위 깃발(이름) · 큰 장면 '오늘 N위' */
const tdrTop = () => TDR.top && TDR.top.nick && TDR.day === kstDay() ? TDR.top : null;
function tdrRank(d) { const L = TDR.v; if (!L || TDR.day !== kstDay()) return 0; const n = L.filter(v => v > d).length + 1; return L.length >= 30 && n > L.length ? 0 : n; }
function tdrHint(b) { const L = TDR.v; if (!L || TDR.day !== kstDay()) return ''; const up = L.filter(v => v > b);
  if (!up.length) return `오늘 1위 · ${b}m`; if (L.length >= 30 && up.length >= L.length) return `오늘 순위까지 +${L[L.length - 1] - b + 1}m`;
  return `오늘 ${up.length + 1}위 · ${up.length}위까지 ${up[up.length - 1] - b + 1}m`; /* r19 '다음 목표가 숫자로': 몇 위까지 몇 m */ }
const kstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
function tbTick(dt) { if (!G || !G.Wd) return; if (TB.wd !== G.Wd) tbSetup(); pwTick(dt); isleTick(dt);
  for (const e of TB.emb) { e.t += dt; e.tk -= dt; if (Math.random() < .5) G.parts.push({ k: 'spark', x: e.x + rnd(-.7, .7), y: e.y + rnd(-.7, .7), z: 2, vx: 0, vy: 0, vz: rnd(40, 110), t: 0, life: .5, c: pick(['#ff9a4a', '#ffd166', '#ff6a3a']), s: 2.4 });
    if (e.tk <= 0) { e.tk = .5; for (const o of mobsIn(o => !o.dead && hyp(o.x - e.x, o.y - e.y) < 1.4 + o.r)) hitMob(o, e.d, false, { col: '#ff9a4a' }); } }
  TB.emb = TB.emb.filter(e => e.t < e.life); }
// 바닥 그림: 바람길(바깥을 가리키는 초록 바람 고리와 화살) + 불씨 자리
function tbGround() { if (TB.wd !== G.Wd) return; const t = G.t;
  for (const g of TB.gust) { const [sx, sy] = iso(g.x, g.y); if (Math.abs(g.x - G.P.x) + Math.abs(g.y - G.P.y) > 30) continue; x.save(); x.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const k = ((t * .8 + i / 3) % 1); x.globalAlpha = .85 * (1 - k); x.strokeStyle = i % 2 ? '#eaffd8' : '#8fe070'; x.lineWidth = 4; x.beginPath(); x.ellipse(sx, sy, 20 + k * 40, (20 + k * 40) * .5, 0, 0, TAU); x.stroke(); }
    const [ex, ey] = iso(g.x + g.ux * 1.6, g.y + g.uy * 1.6), dx = ex - sx, dy = ey - sy, l = hyp(dx, dy) || 1; x.globalAlpha = .95; x.strokeStyle = '#ffffff'; x.lineWidth = 5; x.shadowColor = '#5ac84a'; x.shadowBlur = 8;
    for (let j = 0; j < 2; j++) { const o = ((t * 1.2 + j * .5) % 1) * .6, px = sx + dx * o, py = sy + dy * o, ax = px + dx / l * 16, ay = py + dy / l * 16; x.beginPath(); x.moveTo(px, py); x.lineTo(ax, ay); x.moveTo(ax, ay); x.lineTo(ax - dx / l * 8 - dy / l * 6, ay - dy / l * 8 + dx / l * 6); x.moveTo(ax, ay); x.lineTo(ax - dx / l * 8 + dy / l * 6, ay - dy / l * 8 - dx / l * 6); x.stroke(); }
    x.restore(); }
  for (const e of TB.emb) { const [sx, sy] = iso(e.x, e.y), a = Math.min(1, (e.life - e.t) * 2); x.save(); x.globalAlpha = .35 * a; x.fillStyle = '#ff7a3a'; x.beginPath(); x.ellipse(sx, sy, 1.4 * 32, 1.4 * 16, 0, 0, TAU); x.fill(); x.restore(); } }

// 두 번째 직업 갈래(12/7 r4 A·B '빌드 조합 수가 적다' → 비교작의 두 직업 섞기에 해당):
// 20레벨부터 다른 직업의 갈래 하나(스킬 3개)를 빌려 와 같은 스킬 점수로 배운다. 빌린 스킬은 br 3(넷째 갈래), 속성·아이콘은 원래 직업 것.
// 섞기 시너지: 직업 쌍마다 내 스킬 하나가 정해져 있고, 그 스킬 점수 1점마다 빌린 스킬 피해 +3%, 빌린 스킬 점수 1점마다 그 스킬 피해 +3%.
// 스킬 다시 나누기를 하면 두 번째 갈래도 다시 고를 수 있다.
const DUAL_LV = 20, DUAL_K = 3, CLS_K = ['warden', 'drifter', 'windcaller', 'trapper', 'ringer'];
let DUALC = { key: '', L: [] };
function dualSk(P) { const D = P.dual; if (!D || !SKILLS[D.c]) return []; const key = D.c + D.b; if (DUALC.key !== key) DUALC = { key, L: SKILLS[D.c].filter(s => s.br === D.b).map(s => Object.assign({}, s, { br: 3, obr: D.b, dual: D.c })) }; return DUALC.L; }
function skList(P) { return P.dual ? SKILLS[P.cls].concat(dualSk(P)) : SKILLS[P.cls]; }
const skFind = (P, id) => skList(P).find(x => x.id === id);
// 이 직업 쌍의 짝 스킬(내 스킬 가운데 하나, 쌍마다 다름)
function dualMate(P) { const D = P.dual; if (!D) return null; const L = SKILLS[P.cls]; return L[(CLS_K.indexOf(D.c) * 2 + D.b * 3 + CLS_K.indexOf(P.cls)) % 6]; } /* 셋째 스킬이 생겨도 옛 짝은 그대로(앞 6개) */
function dualSyn(P, s) { const D = P.dual, mt = dualMate(P); if (!D || !mt) return 1;
  if (s.dual) return 1 + (P.sk[mt.id] || 0) * DUAL_K / 100;
  if (s.id === mt.id) { let n = 0; for (const o of dualSk(P)) n += P.sk[o.id] || 0; return 1 + n * DUAL_K / 100; } return 1; }
function dualPick(P, c, b) { if (P.lv < DUAL_LV || P.dual || c === P.cls || !SKILLS[c] || !(b >= 0 && b < 3)) return; P.dual = { c, b }; sfx('lvl'); calc(P); save(); }
// 스킬 창: 궁극 줄 아래 한 줄(고르기 전엔 고르기 단추, 고른 뒤엔 빌린 스킬 둘)
function dualRow(P, sel) { const lk = P.lv < DUAL_LV;
  if (!P.dual) return `<div class="sk-ult${sel === 'DUAL' ? ' on' : ''}" data-sk="DUAL" style="cursor:pointer"><b style="color:#6a4ab0">★ 두 번째 갈래</b> <small style="color:${lk ? '#a88a5a' : '#3a7fa8'}">${lk ? lvT(DUAL_LV) + '부터' : '골라 보세요 · 다른 직업 갈래 하나'}</small></div>`;
  const D = P.dual, mt = dualMate(P); let h = `<div class="sk-ult"><b style="color:#6a4ab0">★ ${CLASSES[D.c].name} · ${BRANCH[D.c][D.b]}</b> <small style="color:#8a7458">섞기: ${mt ? mt.name : ''}</small><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-top:3px">`;
  for (const s of dualSk(P)) { const lv = P.sk[s.id] || 0, lk2 = P.lv < s.req; h += `<div class="sk-s${sel === s.id ? ' on' : ''}" data-sk="${s.id}"><span data-si="${s.id}"></span><div class="f ${lk2 ? 'lk' : ''}"><b>${s.name}</b><br>${lv}/${SK_MAX}${lk2 ? ' · ' + lvT(s.req) : ''}${P.slots.includes(s.id) ? ' · <b style="color:#3a7fa8">' + (P.slots.indexOf(s.id) + 1) + '번</b>' : ''}</div></div>`; }
  return h + '</div></div>'; }
// 스킬 창 오른쪽: 고르기 판(직업 4 × 갈래 3)
function dualCard(P) { if (P.lv < DUAL_LV) return `<div class="sk-card"><b style="font-size:14px">★ 두 번째 갈래</b><br>${lvT(DUAL_LV)}이 되면 다른 직업의 갈래 하나(스킬 3개)를 빌려 와 같은 스킬 점수로 배울 수 있어요. 직업 쌍마다 섞기 시너지가 하나씩 있어요.</div>`;
  if (P.dual) { const D = P.dual, mt = dualMate(P); return `<div class="sk-card"><b style="font-size:14px">★ ${CLASSES[D.c].name} · ${BRANCH[D.c][D.b]}</b><br>빌린 스킬: ${dualSk(P).map(s => s.name).join(', ')} (왼쪽 아래 궁극 줄 밑에 있어요)<br>섞기 시너지: ${mt ? mt.name : ''} ⇄ 빌린 스킬, 서로 1점마다 피해 +${DUAL_K}%<br><small style="color:#8a7458">바꾸려면 스킬 다시 나누기를 하세요</small></div>`; }
  let h = `<div class="sk-card"><b style="font-size:14px">★ 두 번째 갈래 고르기</b><br><small style="color:#8a7458">빌린 스킬도 같은 스킬 점수로 배워요 · 스킬 다시 나누기로만 바꿀 수 있어요</small></div><div style="display:grid;grid-template-columns:auto 1fr 1fr 1fr;gap:2px 3px;align-items:center;font-size:12px;margin-top:3px">`;
  for (const c of CLS_K) { if (c === P.cls) continue; h += `<b style="font-size:11.5px">${CLASSES[c].name}</b>`; for (let b = 0; b < 3; b++) { const L = SKILLS[c].filter(s => s.br === b).map(s => s.name).join('·'); h += `<button class="sk-b" data-a="dual" data-c2="${c}" data-b="${b}" style="padding:2px 4px;font-size:11.5px;line-height:1.25" title="${esc(L)}"><b>${BRANCH[c][b]}</b> <small style="color:#8a7458;font-size:10px">${esc(L)}</small></button>`; } }
  return h + '</div>'; }
function dualSynText(P, s) { const mt = dualMate(P); if (!P.dual || !mt) return '';
  if (s.dual) return `<div style="font-size:11.5px;color:#6a4ab0;margin-top:2px">⇠ 섞기: ${mt.name} 1점마다 피해 +${DUAL_K}% <b>(지금 +${(P.sk[mt.id] || 0) * DUAL_K}%)</b> · ${CLASSES[s.dual].name}의 스킬</div>`;
  if (s.id === mt.id) { let n = 0; for (const o of dualSk(P)) n += P.sk[o.id] || 0; return `<div style="font-size:11.5px;color:#6a4ab0;margin-top:2px">⇠ 섞기: 빌린 ${BRANCH[P.dual.c][P.dual.b]} 스킬 1점마다 피해 +${DUAL_K}% <b>(지금 +${n * DUAL_K}%)</b></div>`; } return ''; }

/* ---------- 녹음 효과음 겹치기 (2026-12-07 스팀 r7 채점 '효과음이 모두 코드 합성') ----------
   CC0 녹음 소리 몇 개를 한 파일(static/img/skymus/sfx.mp3)에 이어 붙이고 자리표(RSX.L: [시작초, 길이])로 꺼내 쓴다.
   만든 소리(5z-sfx.js)는 그대로 두고 위에 얹는다. 출처는 static/img/skymus/CREDITS.txt. */
const RSX = { buf: null, at: 0, L: {"flesh": [[0.0, 0.4099], [0.4899, 0.3843], [0.9542, 0.3803]], "metal": [[1.4144, 0.4054], [1.8999, 0.3713], [2.3512, 0.4246]], "wood": [[2.8558, 0.3405], [3.2764, 0.3381], [3.6945, 0.4722]], "crit": [[4.2467, 0.5], [4.8267, 0.5]], "kill": [[5.4067, 0.2795], [5.7662, 0.4641]], "boss": [[6.3103, 0.4362]], "splash": [[6.8265, 0.7307], [7.6372, 0.6391]], "whoosh": [[8.3562, 0.45], [8.8862, 0.45], [9.4162, 0.45]]} };
const RSX_MAT = { soft: 'flesh', plant: 'flesh', bird: 'flesh', metal: 'metal', wood: 'wood' };
function rsxLoad() { const c = A.ctx; if (!c || RSX.buf || RSX.at) return; RSX.at = 1;
  fetch('/img/skymus/sfx.mp3?v=1').then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then(b => { RSX.buf = b; }).catch(() => { RSX.at = 0; }); }
function rsx(k, v, rate, delay) { const c = A.ctx; if (!c || A.muted) return false; if (!RSX.buf) { rsxLoad(); return false; } const L = RSX.L[k]; if (!L) return false;
  const [o, d] = L[Math.random() * L.length | 0], s = c.createBufferSource(), g = c.createGain(); s.buffer = RSX.buf; s.playbackRate.value = rate || 1; g.gain.value = v == null ? .5 : v;
  s.connect(g); g.connect(A.master); s.start(c.currentTime + (delay || 0), o, d); return true; }

/* ---------- 섬·바람이 전투 규칙 (12/7 BK 고름: 뻔한 틀에서 벗어나기) ----------
   1) 무너지는 가장자리: 섬 끝 가까이에서 센 한 방(밀치기·3연타 마무리)이 나면 그 자리 땅에 금이 가고(0.9초),
      곧 몇 초 동안 뚫린다. 그 위의 적은 구름 아래로 떨어지고, 나는 가까운 땅으로 밀려난다. 시간이 지나면 다시 메워진다.
   2) 떠도는 바람: 싸움 섬마다 바람 띠가 섬 위를 천천히 옮겨 다닌다(불다가 쉬다가). 띠 안에서는 나·적·화살이 바람 쪽으로 밀리고,
      바람을 등지고 쏜 탄은 세지고, 바람 쪽으로 친 적은 더 멀리 밀리고 날아간다.
   3) 떨어짐에 반응하는 적: 보통 적은 섬 끝을 꺼리고 금 간 땅 위에서는 겁에 질려 굳는다. 무거운 적(도는 적·바위 병정·방패병·단단한 정예)은
      잘 안 밀리고, 땅이 꺼지면 가장자리에 매달렸다가 기어오른다(매달린 동안 치면 떨어짐). 날개 적은 떨어지지 않고 휘청거리며 큰 피해만 입는다. */
const ISL = { wd: null, cr: [], ch: [], wl: [], cd: 0 };
const isHeavy = m => !m.D.fly && !m.D.big && (m.D.ai === 'spin' || /(ling|guard|snail)$/.test(m.t) || m.role === 'shield' || m.elite === 2);
const isleOff = () => !G || !G.Wd || twOn() || dgOn();
// 2-world ground()에서 부름: 뚫린 땅이면 1
function holeAt(W, x, y) { for (const h of W.holes) if (h.st >= 1 && (x - h.x) * (x - h.x) + (y - h.y) * (y - h.y) < h.r * h.r) return 1; return 0; }
function isleSetup() { const W = G.Wd; ISL.wd = W; ISL.cr = W.holes = []; ISL.ch = []; ISL.wl = []; if (isleOff() || !W.fi) return;
  for (const k of W.fi) { if (k === W.town) continue; const s = W.islands[k]; if (s.r < 3.5) continue; const a = Math.random() * TAU;
    ISL.wl.push({ k, cx: s.cx, cy: s.cy, R: s.r, ux: Math.cos(a), uy: Math.sin(a), ph: Math.random() * 14, w: 1.6, x: s.cx, y: s.cy, on: 0 }); } }
/* ---- 1) 무너지는 가장자리 ---- */
// knock()에서 부름(밀기 전): 센 한 방이 섬 끝 가까이에서 나면 금이 간다
function isleCrack(m, dx, dy, f) { if (isleOff() || !(TOSS_FIN || f >= 3) || m.D.fly) return; const W = G.Wd; if (ISL.wd !== W) isleSetup();
  if (G.t < ISL.cd || ISL.cr.length >= 3) return; if (hyp(dx, dy) < .1) { dx = m.x - G.P.x; dy = m.y - G.P.y; } const l = hyp(dx, dy) || 1, ux = dx / l, uy = dy / l;
  const s = tossEdge(m, ux, uy); if (!s || s > 2.2) return; const X = Math.floor(m.x), Y = Math.floor(m.y); if (!W.inb(X, Y) || W.isl[W.id(X, Y)] === W.town) return;
  const r = clamp(s * .5 + .8, 1.05, 1.6), cx = m.x + ux * (s * .5 - .1), cy = m.y + uy * (s * .5 - .1), near = (o, d) => hyp(o.x - cx, o.y - cy) < r + d;
  if (ISL.cr.some(h => hyp(h.x - cx, h.y - cy) < h.r + r + .3) || (W.props || []).some(p => near(p, .2)) || W.wps.some(w => near(w, 1)) || (FUN && FUN.o || []).some(o => near(o, .8))) return;
  ISL.cd = G.t + 1.6; ISL.cr.push({ x: cx, y: cy, r, st: 0, t: 0, id: Math.random() * 999 | 0, lone: 1 });
  noise(.5, .22, 140, .5); G.shake = Math.max(G.shake, 3); }
function isleSafe(x, y, h) { // 뚫린 자리 밖 가장 가까운 걷는 자리
  const W = G.Wd, a0 = Math.atan2(y - h.y, x - h.x); for (let d = h.r + .45; d < h.r + 3; d += .35) for (let j = 0; j < 12; j++) { const a = a0 + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * .45, px = h.x + Math.cos(a) * d, py = h.y + Math.sin(a) * d; if (walk(W, px, py) && walk(W, px + .3, py) && walk(W, px - .3, py) && walk(W, px, py + .3) && walk(W, px, py - .3)) return [px, py]; }
  return null; }
function isleFall(m, txt) { m.kx = m.ky = 0; m.fl = 1; m.an = 'hurt'; m.hp = 0; killMob(m, true); G.txt.push({ x: m.x, y: m.y, z: 2.4, t: 0, s: txt, c: '#ffd27a', pop: 1, big: 1 }); G.P.flags.isleN = (G.P.flags.isleN || 0) + 1; }
function isleOpen(h) { const P = G.P; h.st = 1; h.t = 0; noise(.7, .35, 70, .4); G.shake = Math.max(G.shake, 6); G.flash = Math.max(G.flash, .06);
  for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, d = Math.random() * h.r * .9; ISL.ch.push({ x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d, t: 0, s: rnd(5, 11), r0: Math.random() * TAU, d: rnd(0, .25) }); }
  for (const m of G.mobs) { if (m.dead || hyp(m.x - h.x, m.y - h.y) >= h.r) continue;
    if (m.D.big) { const p = isleSafe(m.x, m.y, h); if (p) { m.x = p[0]; m.y = p[1]; } continue; }
    if (m.D.fly) { m.stun = Math.max(m.stun, 1); G.txt.push({ x: m.x, y: m.y, z: 2.2, t: 0, s: '휘청!', c: '#bfe8ff', pop: 1 }); continue; }
    if (isHeavy(m)) { const p = isleSafe(m.x, m.y, h); if (p) { const a = Math.atan2(p[1] - h.y, p[0] - h.x); m.x = h.x + Math.cos(a) * (h.r - .05); m.y = h.y + Math.sin(a) * (h.r - .05); m.hang = { t: 1.6, p, h }; m.stun = 1.7; m.kx = m.ky = 0; G.txt.push({ x: m.x, y: m.y, z: 2.2, t: 0, s: '매달림!', c: '#ffd27a', pop: 1 }); continue; } }
    isleFall(m, '무너뜨림!'); }
  if (!P.dead && hyp(P.x - h.x, P.y - h.y) < h.r + P.r * .5) { const p = isleSafe(P.x, P.y, h) || P.safe; if (p) { P.x = p[0]; P.y = p[1]; P.path = null; G.fx.push({ k: 'sail', x: P.x, y: P.y, t: 0, life: .35 }); say('발밑이 무너져 옆으로 뛰었어요', '#ffd27a', 1); } }
  for (const d of G.drops) if (hyp(d.x - h.x, d.y - h.y) < h.r) { const p = isleSafe(d.x, d.y, h); if (p) { d.x = p[0]; d.y = p[1]; } } }
// hitMob 맨 앞에서 부름: 매달린 적을 치면 떨어진다
function isleDrop(m) { isleFall(m, '떨어뜨림!'); m.hang = null; return 1; }
/* ---- 2) 떠도는 바람 ---- */
// 바람 띠 한 주기 14초: 0~1.5 예고(옅게) · 1.5~8 붊 · 8~14 쉼. 쉬는 동안 방향이 바뀐다
function wlAt(e) { for (const L of ISL.wl) if (L.on && Math.abs((e.x - L.x) * L.nx + (e.y - L.y) * L.ny) < L.w / 2 && Math.abs((e.x - L.x) * L.ux + (e.y - L.y) * L.uy) < L.R * 1.15) return L; return null; }
function wlKnock(m, dx, dy, f) { const L = wlAt(m); if (!L || L.on < 2) return f; const l = hyp(dx, dy) || 1; if ((dx * L.ux + dy * L.uy) / l < .3) return f; m.wlT = G.t + 2; return f * 1.5; }
function isleTick(dt) { const W = G && G.Wd; if (!W) return; if (ISL.wd !== W) isleSetup(); if (isleOff()) return; const P = G.P;
  if (!P.dead && walk(W, P.x, P.y) && !ISL.cr.some(h => hyp(P.x - h.x, P.y - h.y) < h.r + 1)) P.safe = [P.x, P.y];
  for (const h of ISL.cr) { h.t += dt;
    if (h.st === 0) { if (Math.random() < dt * 14) G.parts.push({ k: 'dust', x: h.x + rnd(-h.r, h.r) * .8, y: h.y + rnd(-h.r, h.r) * .8, z: 0, vx: 0, vy: 0, vz: rnd(30, 80), t: 0, life: .6, c: 'rgba(150,120,90,.6)', s: rnd(3, 6) });
      for (const m of G.mobs) if (!m.dead && !m.D.fly && !m.D.big && !isHeavy(m) && hyp(m.x - h.x, m.y - h.y) < h.r) { m.stun = Math.max(m.stun, .95 - h.t); if (!m.shk) { m.shk = 1; G.txt.push({ x: m.x, y: m.y, z: 2, t: 0, s: '덜덜', c: '#e8e0d0', small: 1 }); } }
      if (h.t > .9) isleOpen(h); }
    else if (h.st === 1 && h.t > 4.5) { h.st = 2; h.t = 0; }
    else if (h.st === 2 && h.t > .6) h.st = 3; }
  ISL.cr = W.holes = ISL.cr.filter(h => h.st < 3);
  for (const c of ISL.ch) c.t += dt; ISL.ch = ISL.ch.filter(c => c.t < 1.4);
  for (const m of G.mobs) if (m.hang && !m.dead) { m.hang.t -= dt; m.hangY = 14 + Math.sin(G.t * 9) * 2; if (m.hang.t <= 0) { const p = m.hang.p; m.x = p[0]; m.y = p[1]; m.hang = null; m.hangY = 0; m.stun = .3; } }
  // 바람 띠
  const t = G.t; for (const L of ISL.wl) { const c = (t + L.ph) % 14, cyc = Math.floor((t + L.ph) / 14);
    if (cyc !== L.cyc) { L.cyc = cyc; const a = Math.atan2(L.uy, L.ux) + rnd(1.6, 4.6); L.ux = Math.cos(a); L.uy = Math.sin(a); }
    L.nx = -L.uy; L.ny = L.ux; const off = Math.sin(t * .22 + L.ph) * L.R * .55; L.x = L.cx + L.nx * off; L.y = L.cy + L.ny * off; L.on = c < 1.5 ? 1 : c < 8 ? 2 : 0; }
  if (!ISL.wl.length) return; const S = 1.5;
  if (!P.dead && !(P.dodge > 0)) { const L = wlAt(P); if (L && L.on === 2) { move(P, L.ux * S * dt, L.uy * S * dt); if (!P.flags.wlTip) { P.flags.wlTip = 1; say('떠도는 바람: 바람 쪽으로 쏘면 세지고, 적이 더 멀리 날아가요', '#cfefff'); } } }
  for (const m of G.mobs) { if (m.dead || m.D.big || m.hang) continue; const L = wlAt(m); if (L && L.on === 2) move(m, L.ux * S * (isHeavy(m) ? .35 : .8) * dt, L.uy * S * (isHeavy(m) ? .35 : .8) * dt); }
  for (const p of G.proj) { const L = wlAt(p); if (!L || L.on < 2) continue; p.x += L.ux * 2.5 * dt; p.y += L.uy * 2.5 * dt; const v = hyp(p.vx || 0, p.vy || 0); if (!p.wb && v > .5 && ((p.vx * L.ux + p.vy * L.uy) / v) > .5) { p.wb = 1; p.mult = (p.mult || 1) * 1.3; G.txt.push({ x: p.x, y: p.y, z: 1.6, t: 0, s: '바람 탄 한 발', c: '#cfefff', small: 1 }); } }
  for (const a of G.areas) if (a.vx != null) { const L = wlAt(a); if (L && L.on === 2) { a.x += L.ux * 2.5 * dt; a.y += L.uy * 2.5 * dt; } }
  for (const L of ISL.wl) if (L.on === 2 && hyp(L.x - P.x, L.y - P.y) < 16 && Math.random() < dt * 9) { const u = rnd(-1, 1) * L.R, v = rnd(-.5, .5) * L.w, px = L.x + L.ux * u + L.nx * v, py = L.y + L.uy * u + L.ny * v; if (walk(W, px, py)) G.parts.push({ k: 'leaf', x: px, y: py, z: rnd(8, 30), vx: L.ux * 5, vy: L.uy * 5, vz: rnd(40, 90), t: 0, life: 1.4, rot: Math.random() * 6, c: pick(['#cfe8a0', '#9fd070', '#f0f6e0']), s: rnd(2.5, 4) }); } }
/* ---- 3) 적의 반응: 보통 적은 섬 끝을 꺼림 (mobUpdate에서) ---- */
function isleMob(m, dt) { if (m.hang) { m.kx = m.ky = 0; return; } if (m.D.fly || m.D.big || isHeavy(m) || m.tossT > G.t || isleOff()) return;
  if ((m.eT = (m.eT || 0) - dt) <= 0) { m.eT = .3; const W = G.Wd; let vx = 0, vy = 0; for (let j = 0; j < 8; j++) { const a = j / 8 * TAU, c = Math.cos(a), s = Math.sin(a); if (!walk(W, m.x + c * (m.r + .6), m.y + s * (m.r + .6))) { vx -= c; vy -= s; } } const l = hyp(vx, vy); m.eav = l ? [vx / l, vy / l] : null; }
  if (m.eav && !(m.stun > 0) && m.an !== 'atk') move(m, m.eav[0] * m.spd * .45 * dt, m.eav[1] * m.spd * .45 * dt); }
// 무거운 적: 덜 밀리고, 섬 끝에 더 가까워야 날아감
const heavyKb = m => isHeavy(m) ? .55 : 1;
/* ---- 그림(바닥 단계) ---- */
function holePath(h, k, dy) { const N = 30; x.beginPath(); for (let i = 0; i <= N; i++) { const a = i / N * TAU, rr2 = h.r * k * (.84 + hsh(h.id, i % N) * .16 + (i % 2) * .07), /* r15: 들쭉날쭉한 부서진 가장자리 */ [sx, sy] = iso(h.x + Math.cos(a) * rr2, h.y + Math.sin(a) * rr2); i ? x.lineTo(sx, sy + dy) : x.moveTo(sx, sy + dy); } x.closePath(); }
function isleGround() { if (ISL.wd !== G.Wd || isleOff()) return; const t = G.t;
  for (const h of ISL.cr) { const [cx, cy] = iso(h.x, h.y);
    if (h.st === 0) { const k = Math.min(1, h.t / .9), j = Math.sin(t * 60) * k * 1.2; x.save(); x.translate(j, 0);
      x.fillStyle = `rgba(70,40,20,${.12 + .2 * k})`; holePath(h, 1, 0); x.fill(); x.strokeStyle = `rgba(255,150,90,${.35 + .5 * k * (Math.sin(t * 22) > 0 ? 1 : .6)})`; x.lineWidth = 2; x.setLineDash([6, 4]); x.stroke(); x.setLineDash([]);
      x.strokeStyle = `rgba(50,30,16,${.55 + .4 * k})`; x.lineWidth = 2.2; x.beginPath();
      for (let i = 0; i < 7; i++) { const a = hsh(h.id, i + 20) * TAU, L2 = h.r * (.4 + .6 * k); let px = h.x, py = h.y, [sx, sy] = iso(px, py); x.moveTo(sx, sy); for (let q = 1; q <= 3; q++) { const aa = a + (hsh(h.id, i * 3 + q) - .5) * .9; px = h.x + Math.cos(aa) * L2 * q / 3; py = h.y + Math.sin(aa) * L2 * q / 3; [sx, sy] = iso(px, py); x.lineTo(sx, sy); } }
      x.stroke(); x.restore(); continue; }
    const k = h.st === 2 ? 1 - h.t / .6 : Math.min(1, h.t / .12); if (k <= 0) continue; const D = 26 * k, M = x.getTransform();
    x.save(); holePath(h, k, 0); x.clip(); x.fillStyle = rockPat() || '#6a5444'; x.fill(); const gr = x.createLinearGradient(0, cy - 40, 0, cy + 30); gr.addColorStop(0, 'rgba(60,40,26,.25)'); gr.addColorStop(1, 'rgba(20,14,10,.75)'); x.fillStyle = gr; x.fill();
    holePath(h, k, D); x.clip(); x.setTransform(lay.dpr, 0, 0, lay.dpr, 0, 0); drawSky(lay.cw, lay.ch); x.setTransform(M);
    { const [ex, ey] = iso(h.x + h.r * k, h.y), R = Math.max(20, hyp(ex - cx, ey - cy)), fg = x.createRadialGradient(cx, cy + D + R * .35, R * .1, cx, cy + D + R * .35, R * 1.1); fg.addColorStop(0, 'rgba(255,255,255,.85)'); fg.addColorStop(.55, 'rgba(240,246,255,.45)'); fg.addColorStop(1, 'rgba(240,246,255,0)'); x.fillStyle = fg; x.fillRect(cx - R * 1.5, cy - R, R * 3, R * 3); } /* r15: 구멍 아래로 구름 바다가 보이게 */
    for (const c of ISL.ch) { if (hyp(c.x - h.x, c.y - h.y) > h.r) continue; const q = Math.max(0, c.t - c.d), [sx, sy] = iso(c.x, c.y); x.save(); x.globalAlpha = Math.max(0, 1 - q / 1.2); x.translate(sx, sy + q * q * 380 + D * .3); x.rotate(c.r0 + q * 5); x.fillStyle = '#7a5e44'; x.beginPath(); x.moveTo(-c.s, -c.s * .4); x.lineTo(c.s * .2, -c.s * .7); x.lineTo(c.s, 0); x.lineTo(-c.s * .3, c.s * .6); x.closePath(); x.fill(); x.fillStyle = '#9ac46a'; x.fillRect(-c.s * .6, -c.s * .6, c.s, c.s * .25); x.restore(); }
    x.restore(); x.lineJoin = 'round'; x.strokeStyle = '#2a1e14'; x.lineWidth = 3.2; holePath(h, k, 1); x.stroke(); x.strokeStyle = '#8cc65e'; x.lineWidth = 2.6; holePath(h, k, -1.5); x.stroke(); /* r15 '평평한 갈색 선': 아래 흙 그림자 + 위 풀 가장자리 */
    for (let i = 0; i < 9; i++) { const a = hsh(h.id, i + 40) * TAU, rd = h.r * k * (1.02 + hsh(h.id, i + 60) * .25), [px, py] = iso(h.x + Math.cos(a) * rd, h.y + Math.sin(a) * rd), z = 2 + hsh(h.id, i + 80) * 3.5; x.fillStyle = i % 3 ? '#7a6250' : '#5a4636'; x.beginPath(); x.moveTo(px - z, py); x.lineTo(px - z * .2, py - z * .8); x.lineTo(px + z, py - z * .2); x.lineTo(px + z * .3, py + z * .5); x.closePath(); x.fill(); } } /* 가장자리에 부서진 돌 조각 */
  for (const L of ISL.wl) { if (!L.on || hyp(L.x - G.P.x, L.y - G.P.y) > 18) continue; const al = L.on === 1 ? .3 : .9; x.save(); x.lineCap = 'round';
    for (let j = 0; j < 16; j++) { const v = (hsh(j, 7) - .5) * L.w, sp = ((t * (L.on === 1 ? .15 : .45) + hsh(j, 9)) % 1) * 2 - 1, u0 = sp * L.R * 1.1, px = L.x + L.ux * u0 + L.nx * v, py = L.y + L.uy * u0 + L.ny * v;
      if (!walk(G.Wd, px, py)) continue; const [ax, ay] = iso(px, py), [bx, by] = iso(px + L.ux * 1.9, py + L.uy * 1.9), [qx, qy] = iso(px + L.ux * .95 + L.nx * .22 * Math.sin(t * 4 + j), py + L.uy * .95 + L.ny * .22 * Math.sin(t * 4 + j));
      x.globalAlpha = al * (1 - Math.abs(sp)); x.strokeStyle = j % 3 ? '#ffffff' : '#bfe8ff'; x.lineWidth = j % 3 ? 3.2 : 4.6; x.shadowColor = 'rgba(120,190,255,.8)'; x.shadowBlur = 6; x.beginPath(); x.moveTo(ax, ay - 4); x.quadraticCurveTo(qx, qy - 10, bx, by - 4); x.stroke(); }
    x.restore(); } }

/* ---------- 손맛 원칙(12/7 바이블 스터디 #3·#4, Vlambeer 「The Art of Screenshake」) ----------
   #3 흔적: 쓰러진 자리에 눌린 풀 자국과 부스러기가 12초 남는다(최대 40개, 어둠 굴 얼룩과 따로).
   #4 가끔 터짐: 보통 적의 3분의 1은 쓰러질 때 '펑' 하고 크게 터진다(피해 없음, 보는 맛만). */
const FEEL = { mk: [] };
const FEEL_C = ['#6a5038', '#8a6a48', '#5a4a3a', '#a08060', '#4a5a3a'];
function feelKill(m, fell) { if (fell || !G || !G.Wd) return; const D = m.D, big = D.boss ? 2.2 : D.mini ? 1.6 : m.elite ? 1.3 : 1;
  const bits = []; for (let i = 0; i < 3 + Math.round(big * 2); i++) { const a = Math.random() * TAU, d = rnd(.15, .55) * big; bits.push([Math.cos(a) * d, Math.sin(a) * d, rnd(2, 4.5) * Math.sqrt(big), pick(FEEL_C), Math.random() * TAU]); }
  FEEL.mk.push({ x: m.x, y: m.y, t: G.t, r: (.35 + Math.random() * .15) * big, bits, wd: G.Wd }); if (FEEL.mk.length > 40) FEEL.mk.shift();
  if (!D.boss && !D.mini && Math.random() < .33) { G.fx.push({ k: 'ehit', e: 'phys', x: m.x, y: m.y, z: 12, big: true, t: 0, life: .45 }, { k: 'ring', x: m.x, y: m.y, r: 1.5, t: 0, life: .35, c: '#ffd9a0' });
    G.shake = Math.max(G.shake, 4); noise(.18, .22, 220, .7);
    for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, sp = rnd(3, 7); G.parts.push({ k: 'chip', x: m.x, y: m.y, z: 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(150, 320), t: 0, life: rnd(.6, 1), c: pick(FEEL_C), s: rnd(2.5, 4.5), rot: Math.random() * 6 }); } } }
function feelGround() { if (!FEEL.mk.length) return; const W = G.Wd; x.save();
  for (const s of FEEL.mk) { const age = G.t - s.t; if (s.wd !== W || age > 12 || age < 0) continue; const [sx, sy] = iso(s.x, s.y), a = Math.min(1, (12 - age) / 3, age * 6);
    x.globalAlpha = .32 * a; x.fillStyle = '#3a2c1c'; x.beginPath(); x.ellipse(sx, sy, s.r * 46, s.r * 23, 0, 0, TAU); x.fill();
    x.globalAlpha = .9 * a; for (const [bx, by, bs, bc, br] of s.bits) { const [px, py] = iso(s.x + bx, s.y + by); x.fillStyle = bc; x.beginPath(); x.moveTo(px + Math.cos(br) * bs, py + Math.sin(br) * bs * .5); x.lineTo(px + Math.cos(br + 2.2) * bs * .8, py + Math.sin(br + 2.2) * bs * .4); x.lineTo(px + Math.cos(br + 4.1) * bs * .9, py + Math.sin(br + 4.1) * bs * .45); x.closePath(); x.fill(); } }
  x.restore(); FEEL.mk = FEEL.mk.filter(s => G.t - s.t <= 12 && G.t >= s.t); }
/* 12/7 BK '한눈에 보이는 재미' 평가: 주인공·가까운 적 앞을 가리는 나무·소품은 반투명(그림 칸이 주인공 몸 칸과 겹치면) */
function propFade(o, m, sx, sy, hs) { const P = G.P; if (o.x + o.y <= P.x + P.y) return 1; const L = sx - m[4] * hs, T = sy - m[5] * hs, R = L + m[2] * hs, B = T + m[3] * hs;
  const cover = (wx, wy, hw, hh) => { if (wx + wy >= o.x + o.y) return false; const [ex, ey] = iso(wx, wy); return ex + hw > L && ex - hw < R && ey > T + 6 && ey - hh < B - 6; };
  if (cover(P.x, P.y, 18, 64)) return .38; for (const q of G.mobs) if (!q.dead && q.st !== 'idle' && hyp(q.x - P.x, q.y - P.y) < 7 && cover(q.x, q.y, 14, 40)) return .55; return 1; }
/* 12/7 BK '한눈에 보이는 재미': 내가 치면 섬 밖으로 날아갈 적은 발밑에 금 + 끝 쪽 화살표(멈춘 화면에서도 '저기로 날리면 되겠다'가 보이게) */
function edgeMark(m, dt) { if ((m.emT = (m.emT || 0) - dt) > 0) return; m.emT = .35; m.eK = 0; const P = G.P; if (m.dead || m.D.fly || m.D.big || m.hang || isleOff()) return;
  const dx = m.x - P.x, dy = m.y - P.y, d = hyp(dx, dy); if (d > 8 || d < .2) return; const ux = dx / d, uy = dy / d, e = tossEdge(m, ux, uy), lim = isHeavy(m) ? 1.6 : 2.6; if (e > 0 && e <= lim) { m.eK = 1; m.eU = [ux, uy]; m.eD = e; } }
function edgeGround() { for (const m of G.mobs) { if (!m.eK || m.dead) continue; const [mx, my] = iso(m.x, m.y), [ex, ey] = iso(m.x + m.eU[0] * m.eD, m.y + m.eU[1] * m.eD), pu = .55 + .35 * Math.sin(G.t * 6 + m.x);
    x.save(); x.globalAlpha = pu; x.strokeStyle = "#ffe08a"; x.lineWidth = 3; x.lineCap = "round"; x.setLineDash([6, 6]); x.lineDashOffset = -G.t * 30; x.beginPath(); x.moveTo(mx, my); x.lineTo(ex, ey); x.stroke(); x.setLineDash([]);
    const a = Math.atan2(ey - my, ex - mx); x.fillStyle = '#ffe08a'; x.beginPath(); x.moveTo(ex + Math.cos(a) * 8, ey + Math.sin(a) * 8); x.lineTo(ex + Math.cos(a + 2.5) * 8, ey + Math.sin(a + 2.5) * 8); x.lineTo(ex + Math.cos(a - 2.5) * 8, ey + Math.sin(a - 2.5) * 8); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(60,40,20,.7)'; x.lineWidth = 1.5; for (let k = 0; k < 4; k++) { const b = k * 1.6 + m.x; x.beginPath(); x.moveTo(mx, my + 2); x.lineTo(mx + Math.cos(b) * 12, my + 2 + Math.sin(b) * 6); x.lineTo(mx + Math.cos(b + .4) * 18, my + 2 + Math.sin(b + .4) * 8); x.stroke(); } x.restore(); } }

/* ---------- 카메라 거리 (BK 12/7 '이 구도가 유저가 더 좋아하지 않을까?' — 캐릭터·보스를 더 크게) ----------
   기본 화면을 조금 당기고(설정 '카메라' 가까이 1.15배 / 멀리 1배), 보스와 싸울 때는 더 당긴다(1.3배).
   그림이 미리 그린 비스듬한 그림이라 기울기는 그대로, 거리만 바꾼다. 휴대폰·PC, 한국어·영어 모두 같다. */
const CAMZ = { near: 1.15, far: 1, boss: 1.13, mo: .74 };
function camZoomTick(dt) { if (!G) return; const base = OPT.cam === 'far' ? CAMZ.far : CAMZ.near, boss = G.bossNear && G.t - G.bossNear < .6 && !(G.P && G.P.dead);
  const mo = tossMo(), want = base * (boss ? CAMZ.boss : 1) * (G.bossFit || 1) /* r17: 4z8 bossCam — 낮은 화면에서 보스가 다 들어가게 */ * (mo ? CAMZ.mo : TOSS.cam && TOSS.big ? .86 : 1); /* r14: 큰 날리기 땐 조금 멀리 · r16 큰 장면: 섬 끝과 구름 바다가 보이게 더 멀리 */
  const rd = G.slowT > 0 ? dt / (G.slowK || .35) : dt; /* 느린 장면에서도 카메라는 제 속도로 */ G.camZ = (G.camZ || want) + (want - (G.camZ || want)) * (1 - Math.exp(-rd * (mo ? 4 : 2.5)));
  if (mo && G.slowT > 0) { const [cx, cy] = tossCamT(G.P), k = 1 - Math.exp(-rd * 6); G.cam[0] += (cx - G.cam[0]) * k; G.cam[1] += (cy - G.cam[1]) * k; } }
const camZ = () => (G && G.camZ) || 1;

/* ---------- 바람 엮기 (BK 12/7 'RPG 본연의 육성과 게임 목적을 위한 스킬 조합') ----------
   기술마다 바람 성질 하나: 밀기(P)·끌기(L)·띄우기(U)·묶기(B)·번개(S).
   같은 적을 2.2초 안에 다른 성질 기술로 맞히면 '엮기'가 터진다. 엮기는 모두 '날리기'나 싸움 흐름과 이어진다.
   엮기를 쓸수록 그 엮기가 1→5단계로 자란다(P.flags.wv, 저장됨). 휴대폰·PC, 한국어·영어 같은 규칙. */
const WVT = { pierce: 'P', bash: 'P', gust: 'P', pshot: 'P', dashcut: 'P', clang: 'P', wave: 'P', roll: 'P',
  twister: 'L', whirl: 'L', shout: 'L',
  sweep: 'U', toll: 'U', resound: 'U',
  trap: 'B', net: 'B', mark: 'B', parry: 'B', mist: 'B', dome: 'B', flag: 'B', cloud: 'B',
  bolt: 'S', chain: 'S', shadow: 'S', hawk: 'S', rain: 'S', echo: 'S', slash3: 'S',
  /* 셋째 스킬: 바람술사·검객·덫사냥꾼이 '띄우기', 덫사냥꾼·종지기가 '끌기', 방패지기가 '번개'를 얻음 */
  thspear: 'S', shsurf: 'P', rampart: 'P', updraft: 'U', orbs: 'S', cloudstep: 'L', upcut: 'U', kick: 'P', tether: 'L', hook: 'L', spring: 'U', lure: 'L', pullbell: 'L', eleap: 'P', stake: 'B' };
const WVN = { P: '밀기', L: '끌기', U: '띄우기', B: '묶기', S: '번개' };
const WVC = {
  LP: { n: '회오리 내던지기', c: '#9fe4ff', d: '끌어모은 적을 밀면 무조건 섬 밖 쪽으로 세게 날아가요' },
  UP: { n: '하늘 날리기', c: '#c8f0ff', d: '띄운 적을 밀면 아주 멀리 날아가요(끝이 멀어도)' },
  BS: { n: '번개 말뚝', c: '#ffe066', d: '묶인 적에게 번개를 치면 피해 +60%, 둘레 적 둘에게 튀어요' },
  PB: { n: '벽꽂기', c: '#e8c890', d: '밀어낸 적을 묶으면 2초 기절, 피해 +40%' },
  SL: { n: '번개 소용돌이', c: '#c0a0ff', d: '번개 맞은 적을 끌면 둘레 적을 끌어모으며 찌릿해요' } };
const wvLv = k => { const n = (G.P.flags.wv || {})[k] || 0; return Math.min(5, 1 + Math.floor(Math.sqrt(n / 5))); };
const wvNext = k => { const lv = wvLv(k); return lv >= 5 ? 0 : 5 * lv * lv; };
let WVB = 0;
function weave(m, dmg, o) { if (WVB || o.tick || m.dead) return; const sk = o.sk || SKNOW; if (!sk || !sk.id) return; const tg = WVT[sk.id]; if (!tg) return;
  const w = m.wv; m.wv = { tg, t: G.t }; if (!w || w.tg === tg || G.t - w.t > 2.2 || (m.wvCd || 0) > G.t) return; const k = w.tg + tg, C = WVC[k]; if (!C) return;
  m.wvCd = G.t + 1.2; m.wv = null; const P = G.P, F = P.flags.wv || (P.flags.wv = {}); F[k] = (F[k] || 0) + 1; const lv = wvLv(k), mul = 1 + .15 * (lv - 1), base = Math.max(1, dmg);
  G.txt.push({ x: m.x, y: m.y, z: 3, t: 0, s: '🌀 ' + C.n + (lv > 1 ? ' ' + lv : ''), c: C.c, big: 1, pop: 1 }); /* r15: 엮기 이름 크게 */ G.shake = Math.max(G.shake, 5); sfx('crit');
  if (!P.flags.wvTip) { P.flags.wvTip = 1; say('바람 엮기! 성질이 다른 기술을 이어 맞히면 터져요(기술 창에서 확인)', '#9fe4ff'); }
  G.areas.push({ k: 'delay', t: -.06, fn: () => wvFx(k, m, base, mul) }); }
function wvFx(k, m, base, mul) { if (m.dead) return; const P = G.P, dx = m.x - P.x, dy = m.y - P.y, l = hyp(dx, dy) || 1; WVB = 1;
  try {
    if (k === 'LP' || k === 'UP') { const f = (k === 'UP' ? 8 : 6.5) * mul; TOSS_FIN = 1; knock(m, dx / l, dy / l, f); TOSS_FIN = 0; hitMob(m, Math.round(base * .5 * mul), false, { tick: 1 }); }
    else if (k === 'BS') { hitMob(m, Math.round(base * .6 * mul), true, { tick: 1 }); let n = 0; for (const q of G.mobs) { if (q === m || q.dead || hyp(q.x - m.x, q.y - m.y) > 3.5) continue; hitMob(q, Math.round(base * .45 * mul), false, { tick: 1 }); G.fx.push({ k: 'zap', x: m.x, y: m.y, x2: q.x, y2: q.y, t: 0, life: .25 }); if (++n >= 2) break; } }
    else if (k === 'PB') { m.stun = Math.max(m.stun || 0, 2 * (.8 + .2 * mul)); hitMob(m, Math.round(base * .4 * mul), false, { tick: 1 }); }
    else if (k === 'SL') { for (const q of G.mobs) { if (q === m || q.dead || q.D.big || hyp(q.x - m.x, q.y - m.y) > 3.6 * mul) continue; const ex = m.x - q.x, ey = m.y - q.y, el = hyp(ex, ey) || 1; q.kx += ex / el * 3.2; q.ky += ey / el * 3.2; hitMob(q, Math.round(base * .3 * mul), false, { tick: 1 }); } }
  } finally { WVB = 0; TOSS_FIN = 0; }
  G.fx.push({ k: 'ring', x: m.x, y: m.y, t: 0, life: .45, r: 1.6, c: WVC[k].c }); wvLook(k, m); }
/* r15 '엮기가 눈에 안 띔': 다섯 엮기마다 다른 그림 */
function wvLook(k, m) { const F = (o) => G.fx.push(Object.assign({ x: m.x, y: m.y, t: 0 }, o)), c = WVC[k].c;
  if (k === 'LP') { F({ k: 'gust', dx: 0, dy: 0, r: 2.6, life: .6 }); F({ k: 'ehit', e: 'wind', z: 5, big: true, life: .5 }); F({ k: 'ring', r: 2.6, life: .5, c }); }
  else if (k === 'UP') { for (let i = 0; i < 3; i++) F({ k: 'ring', r: .9 + i * .7, life: .35 + i * .12, c: '#ffffff' }); F({ k: 'ehit', e: 'wind', z: 14, big: true, life: .55 }); F({ k: 'ehit', e: 'phys', z: 4, life: .35 }); }
  else if (k === 'BS') { F({ k: 'ehit', e: 'bolt', z: 6, big: true, life: .5 }); F({ k: 'ring', r: 3.5, life: .35, c }); G.flash = Math.max(G.flash || 0, .1); }
  else if (k === 'PB') { F({ k: 'crack', life: .7 }); F({ k: 'ehit', e: 'phys', z: 3, big: true, life: .45 }); G.shake = Math.max(G.shake, 9); }
  else if (k === 'SL') { F({ k: 'gust', dx: 0, dy: 0, r: 3.4, life: .7 }); F({ k: 'ehit', e: 'bolt', z: 5, big: true, life: .5 }); F({ k: 'ring', r: 3.6, life: .5, c }); } }
/* 기술 창 아래 '바람 엮기' 칸: 내 기술 성질 + 엮기 5종 단계 */
function wvHtml(P) { const mine = new Set(skList(P).map(s => WVT[s.id]).filter(Boolean)), F = P.flags.wv || {};
  const tags = ['P', 'L', 'U', 'B', 'S'].map(t => `<span style="padding:1px 6px;border-radius:8px;margin-right:3px;background:${mine.has(t) ? '#3a5a6a' : '#2a2018'};color:${mine.has(t) ? '#bfefff' : '#776'};display:inline-block;margin-bottom:2px">${WVN[t]}</span>`).join(' '); /* 좁은 열에서 줄바꿈되게 */
  const rows = Object.keys(WVC).map(k => { const C = WVC[k], can = mine.has(k[0]) && mine.has(k[1]), n = F[k] || 0, lv = wvLv(k), nx = wvNext(k);
    return `<div style="opacity:${can ? 1 : .5};margin:2px 0"><b style="color:${C.c}">${C.n}</b> <span style="color:#a98">${WVN[k[0]]}→${WVN[k[1]]}</span> · ${lv}단계${nx ? ` (${n}/${nx})` : ''}${n ? '' : `<div style="font-size:11px;color:#c8b8a0">${C.d}</div>`}</div>`; }).join('');
  const used = Object.values(F).some(v => v > 0);
  return `<div class="sk-card" style="margin-top:6px"><b>🌀 바람 엮기</b>${used ? '' : ' <span style="font-size:11px;color:#a98">성질이 다른 기술을 2초 안에 같은 적에게 이어 맞히면 터져요</span>'}<div style="margin:4px 0;font-size:12px">${tags}</div><div style="font-size:12px">${rows}</div></div>`; }

/* ---------- 글씨 줄이기 (BK 12/7 '글씨가 많으면 재미가 반감되고 피로도') ----------
   알림은 첫 마디(머리)만 크게. 뒷설명은 그 알림을 처음 볼 때만 작게 한 줄. 두 번째부터는 머리만.
   이미 본 알림은 이 기기에 저장(localStorage 'sky_seen'). 휴대폰·PC, 한국어·영어 같은 규칙. */
const SEEN = new Set();
try { for (const k of JSON.parse(localStorage.getItem('sky_seen') || '[]')) SEEN.add(k); } catch (e) {}
function seenMark(k) { if (SEEN.has(k)) return true; SEEN.add(k); if (SEEN.size > 600) SEEN.delete(SEEN.values().next().value); try { localStorage.setItem('sky_seen', JSON.stringify([...SEEN])); } catch (e) {} return false; }
const seenKey = s => String(s).replace(/[\d,.%+]+/g, '#').slice(0, 40);
function msgSplit(s) { s = String(s); if (s[0] === '⚠') return [s, ''];
  let best = -1, cut = 0; for (const [d, keep] of [['! ', 1], ['!', 1], [' · ', 0], ['. ', 1], [': ', 1]]) { const i = s.indexOf(d); if (i > 3 && (best < 0 || i < best)) { best = i; cut = i + (keep ? 1 : 0); if (d === '!' && i === s.length - 1) best = -1; } }
  if (best < 0) return [s, '']; const h = s.slice(0, cut).trim(), r = s.slice(best + (s.startsWith(' · ', best) ? 3 : s[best + 1] === ' ' ? 2 : 1)).trim(); return r ? [h, r] : [s, '']; }
/* 알림 한 개를 머리·뒷설명으로 나눠 그린다. 반환: 쓴 높이 */
function msgDraw(m, cx, y, mw, s) { if (!m.h) { const [h, r] = msgSplit(m.s); m.h = h; m.r = r && !seenMark(seenKey(m.s)) ? r : ''; }
  x.font = `700 ${13.5 * s}px system-ui`; const H = msgLines(m.h, mw), lh = 17 * s; let R = []; const lh2 = 13 * s;
  if (m.r) { x.font = `500 ${10.5 * s}px system-ui`; R = msgLines(m.r, mw); }
  x.font = `700 ${13.5 * s}px system-ui`; let w = Math.max(...H.map(l => x.measureText(l).width)); x.font = `500 ${10.5 * s}px system-ui`; for (const l of R) w = Math.max(w, x.measureText(l).width);
  w += 22; const h = H.length * lh + R.length * lh2 + 8 * s;
  x.fillStyle = 'rgba(30,24,18,.7)'; rr(cx - w / 2, y, w, h, 8); x.fill();
  x.fillStyle = m.c; x.font = `700 ${13.5 * s}px system-ui`; H.forEach((l, j) => x.fillText(l, cx, y + 4 * s + lh * j + 13 * s));
  if (R.length) { const a = x.globalAlpha; x.globalAlpha = a * .78; x.fillStyle = '#e8dcc8'; x.font = `500 ${10.5 * s}px system-ui`; R.forEach((l, j) => x.fillText(l, cx, y + 4 * s + lh * H.length + lh2 * j + 9 * s)); x.globalAlpha = a; }
  return h; }
/* 처음 몇 번만 보이는 설명(조작 안내·창 설명) */
function helpLeft(k, n) { const F = G.P.flags.help || (G.P.flags.help = {}); return (F[k] || 0) < n; }
function helpSeen(k) { const F = G.P.flags.help || (G.P.flags.help = {}); F[k] = (F[k] || 0) + 1; }
/* 대화: 첫 줄 + 할 일 한 줄만 보이고, 나머지 이야기는 '더 듣기'를 눌러야 펼쳐짐 */
function talkBody(lines, goal) { lines = lines || []; let h = lines.length ? '<p>' + esc(lines[0]) + '</p>' : '';
  if (goal) h += `<p style="margin:6px 0;padding:5px 9px;border-radius:8px;background:rgba(255,214,120,.14);color:#ffd98a;font-weight:700">🎯 ${esc(goal)}</p>`;
  if (lines.length > 1) h += `<details style="margin:2px 0 6px;color:#cbb89a"><summary style="cursor:pointer;font-size:12px;color:#a98">💬 더 듣기</summary>${lines.slice(1).map(l => '<p>' + esc(l) + '</p>').join('')}</details>`;
  return h; }
/* 피해 숫자 합치기 (r13 '숫자가 탑처럼 쌓여 적이 안 보임'): 같은 적에게 0.4초 안에 들어간 피해는 한 숫자로 더해 올리고, 화면의 피해 숫자는 6개까지(오래된 것부터 지움) */
function dmgNum(m, dmg, crit, o) { const q = G.txt.find(q => q.dm === m.id && q.t < .6 && !q.gone && G.t - (q.lh || 0) < .25); /* r20 '빠른 연타가 숫자 탑': 같은 적에게 0.25초 안에 이어 들어온 피해는 한 묶음(한 발) 숫자로 더함 */
  const sz = d => o.tick ? 0 : Math.max(0, Math.min(1, (d / Math.max(1, G.dAvg) - 1.2) / 2));
  if (q) { q.dn += dmg; q.vn = (q.vn || 1) + 1; q.lh = G.t; q.big = q.big || crit; q.s = q.dn + (q.big ? '!' : ''); q.c = q.big ? '#ffcf4a' : '#fff'; q.sz = Math.max(q.sz || 0, sz(q.dn), Math.min(1, (q.vn - 1) * .14)); q.t = Math.min(q.t, .06); return; } /* 묶음이 길수록 숫자가 커짐 */
  G.txt.push({ x: m.x + rnd(-.25, .25), y: m.y + rnd(-.15, .15), z: 1.2, t: 0, s: crit ? dmg + '!' : String(dmg), c: crit ? '#ffcf4a' : o.tick ? '#e8e8e8' : '#fff', big: crit, pop: 1, sz: sz(dmg), dm: m.id, dn: dmg, lh: G.t, vn: 1 });
  const N = G.txt.filter(q => q.dm != null); if (N.length > 4) { N.sort((a, b) => b.t - a.t); for (const q of N.slice(0, N.length - 4)) { const i = G.txt.indexOf(q); if (i >= 0) G.txt.splice(i, 1); } } }
/* 떠다니는 말 글씨('버팀!' '휘청!' '연계!' 등)는 화면에 2개까지: 새 것을 남기고 오래된 것부터 지움. 피해 숫자·경험·금화는 따로 */
function txtBudget() { const W = G.txt.filter(q => q.dm == null && !q.xpn && !q.gn && q.t < 1.2 && !/^[+\-]?[\d,]+/.test(String(q.s)));
  if (W.length <= 2) return; W.sort((a, b) => a.t - b.t); for (const q of W.slice(2)) { const i = G.txt.indexOf(q); if (i >= 0) G.txt.splice(i, 1); } }

/* ---------- 이탈 막기 (BK 12/7 '이어지는 여정에서 중간에 유저 이탈자를 막을 방법') ----------
   1) 여정 판: 7장 길을 우두머리 그림으로 보여 줌(깬 장 ✓, 지금 장, 아직 못 간 장은 실루엣). 장 우두머리를 쓰러뜨리면 저절로 열림.
   2) 막힘 감지: 같은 섬에서 3번 쓰러지면 원인 하나 + 바로 할 일 하나(스탯·스킬 점수, 약한 장비, 차 없음, 아니면 10분 쉽게).
   3) 이어서 하기: 게임을 다시 켜면 '이어서: 🎯 할 일' 한 줄.
   글씨는 적게, 그림·단추 위주. 휴대폰·PC, 한국어·영어 같은 규칙. */
const JR_B = { 1: 'heron', 2: 'creaker', 3: 'rustship', 4: 'oldtree', 5: 'whale', 6: 'gatekeeper', 7: 'windlord' };
const JR_LV = { 1: '1~15', 2: '15~25', 3: '25~34', 4: '34~44', 5: '43~52', 6: '51~59', 7: '58~66' };
const JR_UN = [[6, '⚡', '궁극기'], [10, '🌿', '스킬 두 번째 갈래'], [20, '★', '다른 직업 갈래 빌리기']];
let JR = { t: 0, back: 0 };
const jrDone = (P, c) => !!P.flags[JR_B[c]];
function jrNow() { const P = G.P; let c = 1; while (c < 7 && jrDone(P, c)) c++; return c; }
function jrHtml(X) { if (PCV.sel != null) { const v = pcView(X); if (v) return v; } /* r16 날리기 엽서 크게 보기(4zp) */ const P = G.P, cur = jrNow(), q = questLines()[0];
  const node = c => { const done = jrDone(P, c), on = c === cur, k = JR_B[c], seen = done || on, src = IMG + 'ci_' + k + '.webp?v=44c0d2b5';
    return `<div style="flex:1;min-width:0;text-align:center;opacity:${seen ? 1 : .55}"><div style="position:relative;aspect-ratio:1;border-radius:50%;overflow:hidden;border:3px solid ${on ? '#ffd166' : done ? '#7ac67a' : '#6a5a48'};background:#2a2018"><img src="${src}" style="width:100%;height:100%;object-fit:cover;${seen ? '' : 'filter:brightness(0) opacity(.6)'}">${done ? '<b style="position:absolute;right:2px;bottom:0;font-size:18px">✅</b>' : seen ? '' : '<b style="position:absolute;inset:0;display:grid;place-items:center;font-size:22px;color:#cbb">?</b>'}</div><div style="font-size:11px;margin-top:2px;color:${on ? '#ffd166' : '#cbb89a'}">${c}장</div><div style="font-size:10px;color:#8a7458">${demoLock(c) ? '🔒 스팀' : 'Lv ' + JR_LV[c]}</div></div>`; };
  const un = JR_UN.find(u => P.lv < u[0]);
  let h = `<div class="sk-bx" style="max-width:640px">${X}<h3>🗺 여정</h3><div style="display:flex;gap:6px;align-items:flex-start">${[1, 2, 3, 4, 5, 6, 7].map(node).join('')}</div>`;
  if (q) h += `<p style="margin:10px 0 4px;padding:6px 10px;border-radius:8px;background:rgba(255,214,120,.14);color:#ffd98a;font-weight:700">🎯 ${esc(q[1])}</p>`;
  if (un) h += `<p style="margin:4px 0;color:#cbb89a">${un[1]} ${un[0]}레벨: <b>${un[2]}</b> <small style="color:#8a7458">(지금 ${P.lv})</small></p>`;
  if (cur === 7 && jrDone(P, 7)) h += `<p style="margin:4px 0;color:#cbb89a">🌀 다음 난이도 · 어둠 굴 깊이 · 바람탑</p>`;
  { const dc = dClr(P), now = P.diff || 0; /* r15 '난이도 단계가 안 보임': 6단계 사다리를 여정에 늘 보여 줌 */
    h += `<div style="margin:8px 0 2px;font-weight:800;color:#e8dcc8">🌩 난이도 사다리 <small style="color:#8a7458;font-weight:600">7장 우두머리를 깨면 다음 단계가 열려요 · 단계마다 장비 레벨이 올라요</small></div><div style="display:flex;gap:4px">` + DIFFT.map((d, i) => { const op = diffOk(P, i), on = i === now, cl = i <= dc;
      return `<div style="flex:1;min-width:0;text-align:center;padding:4px 2px;border-radius:8px;border:2px solid ${on ? d.c : 'rgba(255,255,255,.12)'};background:${op ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.25)'};opacity:${op ? 1 : .5}"><b style="color:${d.c};font-size:12px">${cl ? '✅ ' : op ? '' : '🔒 '}${d.n}</b><br><small style="color:#cbb89a;font-size:10px">${i ? '장비 +' + d.ilv : '기본'}</small></div>`; }).join('') + '</div>'; }
  h += wkRow(); /* 6→7 '주마다 바뀌는 굴': 여정에서도 바로 */
  h += pcHtml(); /* r16 날리기 엽서 5장 */
  return h + '<div style="margin-top:8px"><button class="sk-b p" data-a="x">계속하기</button></div></div>'; }
/* 막힘 감지: 쓰러질 때 부름 */
function jrDie() { const P = G.P, Wd = G.Wd, k = Wd.isl[Wd.id(Math.floor(P.x), Math.floor(P.y))], s = k >= 0 && Wd.islands[k], key = Wd.ch + ':' + k;
  const D = P.flags.jd || (P.flags.jd = { k: '', n: 0 }); if (D.k === key) D.n++; else { D.k = key; D.n = 1; } D.lv = s && s.lv || P.lv;
  if (D.n >= 3) { D.n = 0; JR.stuck = 3.2; } }
function stuckHtml(X) { const P = G.P, D = P.flags.jd || {}, eq = Object.values(P.eq).filter(it => it && !it.g), il = eq.length ? eq.reduce((a, it) => a + (it.ilv || 0), 0) / eq.length : 0;
  let why, act;
  if (P.pts > 0) { why = `안 쓴 스탯 점수 ${P.pts}점`; act = '<button class="sk-b p" data-a="char">캐릭터 열기</button>'; }
  else if (P.skp > 0) { why = `안 쓴 스킬 점수 ${P.skp}점`; act = '<button class="sk-b p" data-a="skill">기술 열기</button>'; }
  else if (il && il < (D.lv || P.lv) - 4) { why = `장비가 약해요 (장비 ${Math.round(il)} · 이 섬 ${D.lv})`; act = '<button class="sk-b p" data-a="inv">가방 열기</button>'; }
  else if (!count('pot')) { why = '차가 없어요'; act = ''; }
  else { why = `이 섬은 ${D.lv}레벨 · 나는 ${P.lv}레벨`; act = ''; }
  return `<div class="sk-bx" style="max-width:420px;text-align:center">${X}<h3>💡 한 가지만 바꿔 봐요</h3><p style="font-size:15px;font-weight:700;color:#ffd98a">${why}</p><div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap">${act}<button class="sk-b g" data-a="ease">🍃 10분 동안 쉽게</button><button class="sk-b" data-a="x">그대로 하기</button></div></div>`; }
function jrEase() { G.P.buf.ease = 600; say('🍃 10분 동안 받는 피해 -30%', '#9fe4ff'); }
function jrTick(dt) { const P = G.P; if (!P || P.dead) return; JR.t += dt;
  if (JR.stuck > 0 && (JR.stuck -= dt) <= 0 && !PANEL) openPanel('stuck');
  const c = G.Wd.ch; if (c <= 7 && jrDone(P, c) && !(P.flags.jrS || {})[c]) { (P.flags.jrS || (P.flags.jrS = {}))[c] = 1; JR.open = 4.5; }
  if (JR.open > 0 && (JR.open -= dt) <= 0) { if (!PANEL) openPanel('jr'); else JR.open = 1; }
  if (!JR.back && JR.t > 2.5) { JR.back = 1; const q = questLines()[0]; if (q && P.lv > 1) say('이어서 · 🎯 ' + q[1], '#ffd98a'); } }

/* ---------- 웹 체험판 (BK 12/7 '오락실 끊어진 하늘 체험판으로 수정해') ----------
   웹(5raksil.com)은 1~2장까지. 3~7장은 스팀 정식판. 스팀 빌드(app:// 주소)는 막지 않는다.
   이미 3장 이상 간 기존 기록(P.flags.pre)은 그대로 이어서 할 수 있다. 어둠 굴·바람탑·하루 의뢰·날리기 순위는 체험판에서도 된다. */
const DEMO = !/^app:/.test(location.protocol);
const DEMO_MAX = 2;
const demoLock = n => DEMO && n > DEMO_MAX && n <= 7 && !(G && G.P && G.P.flags.pre);
function demoTick() { const P = G.P; if (!DEMO || !P) return; const F = P.flags;
  if (!F.preChk) { F.preChk = 1; if ((P.ch || 1) > DEMO_MAX && (P.ch || 1) <= 8 || F.rustship || G.Wd.ch > DEMO_MAX && G.Wd.ch <= 7) F.pre = 1; }
  if (!F.pre && !F.demoEnd && CHAPS[3] && CHAPS[3][2](P) && !PANEL && !P.dead) { F.demoEnd = 1; openPanel('demo'); } }
function demoHtml(X) { return `<div class="sk-bx" style="max-width:520px;text-align:center">${X}<h3>🎉 체험판은 여기까지예요</h3>`
  + `<p style="font-size:15px;font-weight:700;color:#ffd98a;margin:4px 0">3~7장은 스팀 정식판에서 이어져요</p>`
  + `<p style="color:#cbb89a;margin:4px 0">계속 할 수 있어요: 🕳 어둠 굴(이번 주 굴 포함) · 🌀 바람탑 · 📋 하루 의뢰 · ☁ 날리기 순위</p>`
  + `<button class="sk-b p" data-a="x">계속하기</button></div>`; }

/* ---------- 운 줄이기 (RPG_DEPTH 4, 12/7) ----------
   바람 운: 레벨 8 이상 장비가 떨어질 때마다 P.flags.wl 이 1씩 쌓이고, 쌓일수록 '전해진' 확률이 더해진다.
   전해진 장비가 실제로 나오면 0으로 돌아간다. 가게 목록(고정 난수)에는 쓰지 않는다(LUCK.off).
   옵션 고정: 다시 굴리기 전에 지킬 옵션 하나(it.afk)를 고르면 그 옵션은 바뀌지 않는다. 대신 값이 1.5배. */
const LUCK = { off: 0 };
function luckBonus(P) { const w = (P && P.flags && P.flags.wl) || 0; return Math.min(.06, .03 * Math.pow(w / 400, 2)); }
function luckOdds(O, ilv) { const P = G && G.P; if (LUCK.off || !P || ilv < 8) return O; const b = luckBonus(P); if (!b) return O;
  const add = Math.min(b, O[0]); O.u += add; O[0] -= add; return O; }
function luckRoll(ilv, it) { const P = G && G.P; if (LUCK.off || !P || ilv < 8) return; if (it && it.u) P.flags.wl = 0; else P.flags.wl = (P.flags.wl || 0) + 1; }
function luckLine(P) { const b = luckBonus(P); return b >= .001 ? ' · 바람 운 +' + (b * 100).toFixed(1) + '%' : ''; }
function rerollCost(it) { return Math.round((40 + it.ilv * 15) * (it.afk != null ? 1.5 : 1)); }
function afkHtml(it) { if (it.af.length < 2) return '';
  return '<div class="sk-afk"><small class="m" style="width:100%">' + '📌 지킬 옵션 (값 ×1.5)' + '</small>' + it.af.map(([k, v], i) => `<button class="sk-b${it.afk === i ? ' p' : ''}" data-a="afk" data-i="${i}">${it.afk === i ? '📌 ' : ''}${afxText(k, v, G.P.cls)}</button>`).join('') + '</div>'; }

/* ---------- 장비 한 번에 맞추기 (BK 12/7 '가방 아이템과 장비 상태를 보면서 바꾸거나 세트를 맞추거나… 유저 편의에 맞춰') ----------
   kitPlan: 가방 장비까지 모두 넣고 부위마다 가장 좋은 조합을 찾는다(gearRate, 세트 보너스는 calc 가 셈).
     ① 지금 입은 것에서 시작해 부위마다 바꿔 보며 더 좋아지면 바꾸기(두 바퀴) ② 가진 세트마다 '그 세트 조각을 다 입은 상태'에서 다시 ①
     → 가장 점수 높은 것. 저주받은 채 입은 장비·못 끼는 장비·감정 안 된 장비는 건드리지 않는다. 반지 두 칸은 둘 다 따져 본다.
   kitSets: 입은 것 + 가방(감정된 것)으로 세트마다 몇 개 모았는지와 다음 보너스. 감정 안 된 세트 조각은 따로 센다. */
const KIT_SL = SLOTS.map(([s]) => s);
const kitBase = s => s === 'ring1' || s === 'ring2' ? 'ring' : s;
function kitScore(P, eq) { const Q = { ...P, eq, hp: null, wind: null }; calc(Q); return gearRate(Q); }
function kitPool(P) { return P.inv.filter(it => it && !it.g && it.id && BASE[it.b] && !canWear(P, it) && BASE[it.b].s !== 'sail'); }
function kitLocked(it) { return it && it.st === -1 && it.id; }
function kitGreedy(P, eq, pool, fixed) { let best = kitScore(P, eq);
  for (let pass = 0; pass < 2; pass++) for (const s of KIT_SL) { if (s === 'sail' || kitLocked(eq[s]) || fixed && fixed.has(s)) continue;
    const used = new Set(Object.values(eq)); for (const it of pool) { if (used.has(it) || BASE[it.b].s !== kitBase(s)) continue;
      const e2 = { ...eq, [s]: it }, v = kitScore(P, e2); if (v > best * 1.003) { best = v; eq = e2; used.clear(); for (const q of Object.values(eq)) used.add(q); } } }
  return [eq, best]; }
function kitPlan(P) { const pool = kitPool(P), base = kitScore(P, P.eq); let [eq, v] = kitGreedy(P, { ...P.eq }, pool);
  const sets = new Set([...pool, ...Object.values(P.eq)].filter(it => it && it.set && it.id).map(it => it.set));
  for (const k of sets) { let e = { ...P.eq }; const fx = new Set();
    for (const it of [...Object.values(P.eq), ...pool].filter(it => it && it.set === k)) { const bs = BASE[it.b].s, cand = bs === 'ring' ? ['ring1', 'ring2'] : [bs];
      const s = cand.find(c => !fx.has(c) && !kitLocked(e[c])); if (!s) continue; e[s] = it; fx.add(s); }
    const [e2, v2] = kitGreedy(P, e, pool, fx); const [e3, v3] = kitGreedy(P, e2, pool); if (v3 > v) { v = v3; eq = e3; } }
  const ch = KIT_SL.filter(s => eq[s] !== P.eq[s]); return { eq, gain: base ? Math.round((v / base - 1) * 100) : 0, ch }; }
function kitApply(P, plan) { if (!plan.ch.length) return 0; const out = [];
  for (const s of plan.ch) { if (kitLocked(P.eq[s])) return 0; }
  for (const s of plan.ch) { const old = P.eq[s], nw = plan.eq[s]; const i = nw ? P.inv.indexOf(nw) : -1; if (nw && i < 0 && !Object.values(P.eq).includes(nw)) continue;
    if (i >= 0) P.inv.splice(i, 1); if (old && !Object.values(plan.eq).includes(old)) out.push(old); if (nw) P.eq[s] = nw; else delete P.eq[s]; }
  for (const o of out) P.inv.push(o); calc(P); return plan.ch.length; }
function kitSets(P) { const R = {};
  const add = (it, w) => { if (!it || !it.set || !SETS[it.set]) return; const r = R[it.set] || (R[it.set] = { w: new Set(), b: new Set(), u: 0 }); if (!it.id) { r.u++; return; } (w ? r.w : r.b).add(it.b); };
  for (const s in P.eq) add(P.eq[s], 1); for (const it of P.inv) add(it, 0);
  return Object.entries(R).map(([k, r]) => { const S = SETS[k], have = new Set([...r.w, ...r.b]).size, nx = S.bonus.find(([n]) => n > r.w.size);
    return { k, n: S.n, tot: S.parts.length, worn: r.w.size, have, u: r.u, nx, can: have > r.w.size }; }).sort((a, b) => b.have - a.have); }
let KITC = null; /* 가방 창을 그릴 때마다 다시 계산하지 않게: 입은 장비·가방 모양이 같으면 재사용 */
function kitCached(P) { const sig = P.cls + P.lv + KIT_SL.map(s => P.eq[s] ? P.eq[s].uid + '.' + P.eq[s].en : '-').join() + '|' + P.inv.map(it => it.uid + (it.id ? 'i' : '') + (it.en || 0)).join() + JSON.stringify(P.sp);
  if (!KITC || KITC.sig !== sig) KITC = { sig, plan: kitPlan(P), sets: kitSets(P) }; return KITC; }
function kitHtml(P) { const K = kitCached(P), p = K.plan; let h = '';
  if (p.ch.length && p.gain >= 1) h += `<div class="sk-kit"><button class="sk-b g" data-a="kit">✨ 가장 좋게 입기 · 힘 +${p.gain}%</button><small class="m">${p.ch.map(s => SLOTN[s]).join(' · ')} 바꿈</small></div>`;
  for (const S of K.sets.slice(0, 3)) { const nx = S.nx ? `다음 ${S.nx[0]}벌: ${S.nx[1].map(([k, v]) => afxText(k, v, P.cls)).join(', ')}` : '모두 켜짐';
    h += `<div class="sk-kit"><b style="color:#2e8a3e">「${S.n}」</b> 입음 ${S.worn}/${S.tot}${S.have > S.worn ? ` · 가방에 ${S.have - S.worn}개` : ''}${S.u ? ` · 감정 안 된 조각 ${S.u}개` : ''}<br><small class="m">${nx}</small></div>`; }
  return h; }

/* ---------- 두 번째 갈래가 기술 모양을 바꿈 (12/7 r15 '갈래가 +%만') ---------- */
// 세찬 바람(0): 맞은 적에게서 번개가 가까운 적 하나로 튐(50%). 날리는 바람(2): 맞은 적을 크게 밀고 1.5초 동안 날리기 거리 +40%.
function f2Hit(m, dmg, o) { f2Crack(m, o); const P = G.P, sk = o.sk || SKNOW; if (!sk || !sk.id || o.tick || o.f2z || m.dead) return; const f2 = f2Of(P, sk.id); if (f2 == null || f2 === 1) return; if (f2 === 3) { const h = F2H[sk.id]; if (h) h(m, o, P); return; }
  if (f2 === 0) { if (m.f2T > G.t) return; m.f2T = G.t + .3; let q = null, bd = 3.5; for (const r of G.mobs) { if (r === m || r.dead || r.fl) continue; const d = hyp(r.x - m.x, r.y - m.y); if (d < bd) { bd = d; q = r; } } if (!q) return;
    const dx = q.x - m.x, dy = q.y - m.y, d = hyp(dx, dy) || 1; G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: dx / d, dy: dy / d, len: d, t: 0, life: .22, s: 0, c: '#9fe4ff' }, { k: 'ehit', e: 'bolt', x: q.x, y: q.y, z: 4, t: 0, life: .35 }); hitMob(q, Math.max(1, Math.round(dmg * .5)), false, { sk, zap: 1, f2z: 1 }); return; }
  if (f2 === 2 && !m.D.boss) { m.f2kT = G.t + 1.5; if (m.f2pT > G.t) return; m.f2pT = G.t + .4; const dx = m.x - P.x, dy = m.y - P.y, d = hyp(dx, dy) || 1; knock(m, dx / d, dy / d, m.D.big ? 1.5 : 3); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: .8, t: 0, life: .25, c: '#bfe8ff' }); } }
/* ---------- 두 번째 갈래 넷째 칸: 기술마다 하나뿐인 갈래 (12/7 r16 '10레벨 갈래가 모든 기술에 같은 바람 셋') ----------
   이름·설명은 1-data.js FORK2U. 저장 값은 P.fork2[id] = 3(앞의 0·1·2 뜻은 그대로).
   F2U[id](c): castSkill0이 기술을 쓰기 직전에 부름. true를 돌려주면 원래 동작 대신 이것만, 아니면 원래 동작 뒤에 덧붙임(later로).
   F2H[id](m, o, P): 그 기술의 피해가 들어갈 때(f2Hit). */
const f2By = P => (p, q) => hyp(p.x - P.x, p.y - P.y) - hyp(q.x - P.x, q.y - P.y);
function f2d(c, m, k, o) { if (!m || m.dead) return; const [d, cr] = rollDmg(G.P, m, (c.mult || c.m0) * (k || 1)); hitMob(m, d, cr, Object.assign({ sk: c.s, f2z: 1 }, o || {})); }
/* 가장 가까운 섬 끝 쪽으로 밀기(끝이 없으면 나에게서 먼 쪽) */
function f2Edge(m, f) { if (!m || m.dead || m.fl) return; const P = G.P, e = edgeDir(m) || s3n(m.x - P.x, m.y - P.y); knock(m, e[0], e[1], f); G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: e[0], dy: e[1], len: 1.1, t: 0, life: .2, s: 0, c: '#dff4ff' }); }
/* 한 점으로 끌어오기 */
function f2Pull(m, x2, y2, mx) { if (!m || m.dead || m.D.big) return; const d = hyp(x2 - m.x, y2 - m.y); if (d < .5) return; knock(m, x2 - m.x, y2 - m.y, clamp(d * 6, 2, mx || 9)); }
/* 0.1초마다 fn(t)을 dur 동안(false를 돌려주면 멈춤) */
function f2Loop(dur, fn, st) { st = st || .1; let t = 0; const go = () => { if (!G || G.P.dead) return; if (fn(t) === false) return; t += st; if (t <= dur) later(st, go); }; later(0, go); }
/* 이번에 쓴 기술이 만든 장판·화살 */
const f2New = (L, id, k) => L.filter(a => (!k || a.k === k) && a.sk && a.sk.id === id && !a.f2w && (a.f2w = 1));
const f2Line = (P, fx, fy, L, w) => mobsIn(m => { const rx = m.x - P.x, ry = m.y - P.y, a = rx * fx + ry * fy; return a > -.2 && a < L + m.r && Math.abs(rx * fy - ry * fx) < (w || .6) + m.r; });
const F2U = {
  /* 방패지기 */
  pierce(c) { const { P, fx, fy } = c; later(.03, () => { const m = f2Line(P, fx, fy, c.s.len * 1.2).filter(m => !m.D.big).sort(f2By(P))[0]; if (!m) return; liftMob(m, .9); knock(m, fx, fy, 8); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: .9, t: 0, life: .3, c: '#fff0c8' }); }); },
  sweep(c) { const { P, s } = c; later(.03, () => { for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < s.r + .7 + m.r)) { m.kx = m.ky = 0; f2Edge(m, 7); } }); },
  bash(c) { const { P, fx, fy } = c; let cur = c.t && hyp(c.t.x - P.x, c.t.y - P.y) < 5 ? c.t : nearestMob(P.x + fx * 1.5, P.y + fy * 1.5, 4); const hit = new Set(); let px = P.x, py = P.y;
    G.fx.push({ k: 'bash', x: P.x, y: P.y, dx: fx, dy: fy, r: 1.2, arc: 1, t: 0, life: .3 }); P.an = 'atk'; P.at = 0;
    for (let j = 0; j < 3 && cur; j++) { const m = cur, x0 = px, y0 = py; hit.add(m); later(j * .14, () => { if (m.dead) return; G.fx.push({ k: 'zap', x: x0, y: y0, x2: m.x, y2: m.y, t: 0, life: .22, c: '#ffe7a8' }, { k: 'ring', x: m.x, y: m.y, r: .9, t: 0, life: .3, c: '#ffd27a' }); f2d(c, m, 1, { stun: 1.2, kb: 4, fx: x0, fy: y0 }); sfx('block'); });
      px = m.x; py = m.y; cur = nearestMob(px, py, 3.5, hit); } return true; },
  hold(c) { const { P, s } = c, st = () => { if (P.dead) return; ringWave(P.x, P.y, 2.6, c.m0, { stun: 1, kb: 3, col: '#ffd27a' }); G.fx.push({ k: 'crack', x: P.x, y: P.y, t: 0, life: 1.2 }); G.shake = Math.max(G.shake, 5); }; later(.02, st); later(s.dur, st); },
  shout(c) { const { P, s } = c; later(.02, () => { for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < s.r + m.r)) f2Pull(m, P.x, P.y, 8); }); },
  flag(c) { const { P, id, s } = c; later(.01, () => { const a = f2New(G.areas, id, 'flag')[0]; if (a) f2Loop(s.dur, () => { if (a.t >= a.life) return false; a.x = P.x; a.y = P.y; }, .05); }); },
  thspear(c) { const { P, fx, fy, s } = c, L = Math.max(1, s3reach(P.x, P.y, fx, fy, s.len)), pts = [.3, .62].map(k => [P.x + fx * L * k, P.y + fy * L * k]);
    later(1, () => { for (const [x2, y2] of pts) { G.fx.push({ k: 'ehit', e: 'bolt', x: x2, y: y2, z: 4, t: 0, life: .4 }, { k: 'ring', x: x2, y: y2, r: 1.3, t: 0, life: .3, c: '#fff27a' }); for (const m of mobsIn(m => hyp(m.x - x2, m.y - y2) < 1.3 + m.r)) f2d(c, m, .6, { kb: 5, fx: x2, fy: y2 }); } sfx('bolt'); }); },
  shsurf(c) { const { id } = c; later(.01, () => { const a = f2New(G.areas, id, 's3surf')[0]; if (a) f2Loop(2, () => { if (a.t < a.life) return; for (const m of a.car) if (!m.D.big) { m.kx = m.ky = 0; f2Edge(m, 10); } return false; }, .05); }); },
  rampart(c) { const { id } = c; later(.01, () => { const a = f2New(G.areas, id, 's3wall')[0]; if (!a) return;
    f2Loop(2, t => { if (a.t >= a.life) return false; for (const m of mobsIn(m => !m.D.big && hyp(m.x - a.x, m.y - a.y) < 4 && hyp(m.x - a.x, m.y - a.y) > 1)) move(m, (a.x - m.x) * .12, (a.y - m.y) * .12);
      if (t > 1.95) { G.fx.push({ k: 'ring', x: a.x, y: a.y, r: 3, t: 0, life: .4, c: '#e8f6ff' }); G.shake = Math.max(G.shake, 6); for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < 3 + m.r)) f2d(c, m, .8, { kb: 9, fx: a.x, fy: a.y }); } }); }); },
  /* 바람술사 */
  gust(c) { const { P, s, fx, fy } = c; later(.4, () => { if (P.dead) return; const R = s.r * 1.8; G.fx.push({ k: 'gust', x: P.x + fx * R, y: P.y + fy * R, dx: -fx, dy: -fy, r: R, arc: s.arc, t: 0, life: .35 });
    for (const m of coneMobs(P, fx, fy, R, s.arc * 1.2)) { if (hyp(m.x - P.x, m.y - P.y) < 1.2) continue; m.kx = m.ky = 0; f2Pull(m, P.x + fx, P.y + fy, 9); f2d(c, m, .6); } sfx('gust'); }); },
  twister(c) { const { id } = c; later(.01, () => { const L = f2New(G.proj, id, 'twister'); f2Loop(3.2, () => { let on = 0; for (const p of L) { if (p.life <= 0) continue; on = 1; for (const m of mobsIn(m => hyp(m.x - p.x, m.y - p.y) < p.r + m.r)) if (!(m.f2lT > G.t)) { m.f2lT = G.t + 1.8; liftMob(m, 1); } } if (!on) return false; }); }); },
  bolt(c) { const { P, fk, fx, fy, mult } = c, p0 = G.proj.length, n = fk === 0 ? 3 : 1; /* 화살이 첫 프레임에 맞고 사라질 수 있어 여기서 직접 쏘고 붙잡아 둠 */
    for (let j = 0; j < n; j++) { const a = (j - (n - 1) / 2) * .26, cs = Math.cos(a), sn = Math.sin(a), vx = fx * cs - fy * sn, vy = fx * sn + fy * cs; G.proj.push({ k: 'bolt', x: P.x + vx * .4, y: P.y + vy * .4, vx: vx * 13, vy: vy * 13, life: .65, mult: mult * (n > 1 ? .7 : 1), pierce: fk === 1, hit: new Set() }); }
    { const L = G.proj.slice(p0); for (const p of L) { const seen = new Set(); f2Loop(.8, () => { for (const m of p.hit) if (!seen.has(m)) { seen.add(m); f2Jump(c, m, 2, new Set(p.hit)); } if (p.life <= 0 && seen.size >= p.hit.size) return false; }, .05); } } return true; },
  chain(c) { G.f2c = []; const L = G.f2c; later(.25, () => { if (L.length < 2) return; let cx = 0, cy = 0; for (const m of L) { cx += m.x; cy += m.y; } cx /= L.length; cy /= L.length;
    G.fx.push({ k: 'ring', x: cx, y: cy, r: 1.2, t: 0, life: .35, c: '#9fe4ff' }); for (const m of L) { G.fx.push({ k: 'zap', x: m.x, y: m.y, x2: cx, y2: cy, t: 0, life: .25 }); f2Pull(m, cx, cy, 9); } }); },
  cloud(c) { const { P, s } = c; f2Loop(s.dur, t => { if (!(P.buf.cloud > 0) && t > .2) return false; if (Math.round(t * 10) % 10 !== 5) return; const m = nearestMob(P.x, P.y, 4.5); if (!m) return;
    G.fx.push({ k: 'zap', x: P.x, y: P.y, x2: m.x, y2: m.y, t: 0, life: .22 }, { k: 'ehit', e: 'bolt', x: m.x, y: m.y, z: 4, t: 0, life: .3 }); f2d(c, m, 1.4, { kb: 2 }); }); },
  mist(c) { const { id, fx, fy } = c; later(.01, () => { const a = f2New(G.areas, id, 'mist')[0]; if (!a) return; f2Loop(a.life, () => { if (a.t >= a.life) return false; const nx = a.x + fx * .13, ny = a.y + fy * .13; if (ground(G.Wd, nx, ny)) { a.x = nx; a.y = ny; }
    for (const m of mobsIn(m => !m.D.big && hyp(m.x - a.x, m.y - a.y) < a.r)) knock(m, fx, fy, 1.6); }); }); },
  updraft(c) { const { P, s, t, fx, fy } = c, tx = t ? t.x : P.x + fx * 3.5, ty = t ? t.y : P.y + fy * 3.5; later(.7, () => { G.fx.push({ k: 'gust', x: tx, y: ty, dx: 0, dy: 0, r: s.r + .6, arc: TAU, t: 0, life: .4 }); for (const m of mobsIn(m => hyp(m.x - tx, m.y - ty) < s.r + .8 + m.r)) f2Edge(m, 7); sfx('gust'); }); },
  orbs(c) { const { P, id } = c; later(1.5, () => { if (P.dead) return; for (const a of G.areas) if (a.k === 's3orb' && a.sk && a.sk.id === id) a.t = a.life; G.flash = Math.max(G.flash, .08); sfx('bolt');
    for (let k = 0; k < 6; k++) { const an = k / 6 * TAU, ux = Math.cos(an), uy = Math.sin(an); G.proj.push({ k: 'bolt', x: P.x + ux * .5, y: P.y + uy * .5, vx: ux * 13, vy: uy * 13, life: .6, mult: c.mult * 1.1, pierce: true, hit: new Set(), sk: c.s, kb: 4 }); } }); },
  cloudstep(c) { const { P, s, fx, fy } = c, x0 = P.x, y0 = P.y, T = s.len / 16; later(T + .01, () => { for (const m of f2Line({ x: x0, y: y0 }, fx, fy, s.len, .9)) { liftMob(m, 1.2); f2d(c, m, .4); } }); },
  /* 떠돌이 검객 */
  slash3(c) { const { P, s, fx, fy } = c; for (let h = 0; h < 3; h++) later(h * .12 + .01, () => { if (P.dead) return; move(P, fx * .45, fy * .45); for (const m of coneMobs(P, fx, fy, s.r + .4, s.arc)) knock(m, fx, fy, 3); }); },
  whirl(c) { const { P, s } = c; later(.01, () => { const d = Math.max(.3, P.buf.whirl || s.dur); later(d, () => { if (P.dead) return; slashAround(P, 2.5, c.mult * 1.2, { kb: 8 }); G.shake = Math.max(G.shake, 6); sfx('line'); }); }); },
  dashcut(c) { const { P, s, fx, fy } = c, T = s.len / 15, car = new Set(); f2Loop(T + .05, t => { for (const m of mobsIn(m => !m.D.big && hyp(m.x - P.x, m.y - P.y) < 1.2 + m.r)) car.add(m);
    for (const m of car) if (!m.dead) move(m, P.x + fx * .9 - m.x, P.y + fy * .9 - m.y);
    if (t >= T) { for (const m of car) { G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: fx, dy: fy, len: 1.2, t: 0, life: .2, s: 1 }); knock(m, fx, fy, 8); } return false; } }, .03); },
  parry(c) { const { P, s } = c; f2Loop(s.dur + .2, t => { if (P.buf.parry > 0) return; if (t < s.dur - .08) { const m = nearestMob(P.x, P.y, 2.8); if (m && !m.D.big) { liftMob(m, .8); m.kx = m.ky = 0; f2Edge(m, 10); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1, t: 0, life: .3, c: '#ffd8c8' }); } } return false; }, .03); },
  mark(c) { const { P, s, t } = c, m = t && hyp(t.x - P.x, t.y - P.y) < 3 ? t : nearestMob(P.x, P.y, 3); if (!m) return; let x2 = m.x, y2 = m.y;
    f2Loop(s.dur + .3, k => { if (!m.dead && m.mark > 0 && k < s.dur) { x2 = m.x; y2 = m.y; return; } G.fx.push({ k: 'ring', x: x2, y: y2, r: 2.3, t: 0, life: .4, c: '#ff8a7a' }); G.shake = Math.max(G.shake, 5); for (const q of mobsIn(q => hyp(q.x - x2, q.y - y2) < 2.3 + q.r)) f2d(c, q, .9, { kb: 6, fx: x2, fy: y2 }); return false; }); },
  shadow() {},
  upcut(c) { const { P, s, fx, fy } = c; later(.05, () => { for (const m of coneMobs(P, fx, fy, s.r + .4, s.arc * 1.2)) if (liftOn(m)) { m.kx = m.ky = 0; knock(m, -fx, -fy, 7); G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: -fx, dy: -fy, len: 1.3, t: 0, life: .22, s: 1, c: '#fff0d0' }); } }); },
  kick(c) { const { t } = c; if (!t) return; const x0 = t.x, y0 = t.y; later(.3, () => { const L = mobsIn(m => m !== t && !m.D.big && hyp(m.x - x0, m.y - y0) < 3).sort(f2By({ x: x0, y: y0 })).slice(0, 2);
    for (const m of L) { G.fx.push({ k: 'zap', x: x0, y: y0, x2: m.x, y2: m.y, t: 0, life: .2, c: '#ffd8c8' }); f2d(c, m, .6); f2Edge(m, 8); } }); },
  tether(c) { const { P } = c, L = mobsIn(m => hyp(m.x - P.x, m.y - P.y) < 5 && !m.D.boss).sort(f2By(P)).slice(0, 4); P.an = 'cast'; if (!L.length) return false;
    for (const m of L) { G.fx.push({ k: 'zap', x: P.x, y: P.y, x2: m.x, y2: m.y, t: 0, life: 1.2, c: '#b080ff' }); f2d(c, m, .5); }
    later(1.2, () => { if (P.dead) return; P.an = 'atk'; P.at = 0; G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 4, t: 0, life: .4, c: '#c8a0ff' }); G.shake = Math.max(G.shake, 6); for (const m of L) { if (m.dead) continue; f2d(c, m, .8); m.kx = m.ky = 0; f2Edge(m, 9); } sfx('line'); }); return true; },
  /* 덫사냥꾼 */
  pshot(c) { const p0 = G.proj.length; CSK.pshot(c); { for (const p of G.proj.slice(p0)) { const seen = new Set(), l = hyp(p.vx, p.vy) || 1; f2Loop(.7, () => { for (const m of p.hit) if (!seen.has(m)) { seen.add(m); knock(m, p.vx / l, p.vy / l, 6); } if (p.life <= 0) return false; }, .03); } } return true; },
  rain(c) { const { id, fx, fy } = c; later(.01, () => { const a = f2New(G.areas, id, 'rain')[0]; if (a) f2Loop(a.life, () => { if (a.t >= a.life) return false; const nx = a.x + fx * .16, ny = a.y + fy * .16; if (ground(G.Wd, nx, ny)) { a.x = nx; a.y = ny; } }); }); },
  trap(c) { const { id } = c; later(.01, () => { const a = f2New(G.areas, id, 'trap')[0]; if (a) f2Loop(20.5, () => { if (a.t < a.life) return; for (const m of mobsIn(m => !m.D.big && hyp(m.x - a.x, m.y - a.y) < 1.3 + m.r)) { liftMob(m, 1); f2Edge(m, 7); } G.fx.push({ k: 'ring', x: a.x, y: a.y, r: 1.2, t: 0, life: .3, c: '#e8d8a0' }); return false; }); }); },
  net(c) { const { P, s, t, fx, fy } = c, tx = t ? t.x : P.x + fx * 3.5, ty = t ? t.y : P.y + fy * 3.5; later(.95, () => { if (P.dead) return; G.fx.push({ k: 'zap', x: tx, y: ty, x2: P.x, y2: P.y, t: 0, life: .3, c: '#e8dcb0' });
    for (const m of mobsIn(m => hyp(m.x - tx, m.y - ty) < s.r + .5 + m.r)) { f2Pull(m, P.x, P.y, 10); f2d(c, m, .3); } }); },
  roll(c) { const { P, fk, t, fx, fy, mult } = c, x0 = P.x, y0 = P.y; ghost(P); P.dodge = .28; P.dvx = fx * 11; P.dvy = fy * 11; P.an = 'dodge'; P.at = 0; P.inv0 = Math.max(P.inv0, .35);
    if (fk === 0) placeTrap(x0, y0, mult * 1.3, null); const hit = new Set();
    f2Loop(.3, () => { for (const m of mobsIn(m => !hit.has(m) && hyp(m.x - P.x, m.y - P.y) < 1.1 + m.r)) { hit.add(m); f2d(c, m, .5, { stun: m.D.big ? .3 : .8 }); } }, .05);
    const n = fk === 1 ? 3 : 1; for (let j = 0; j < n; j++) later(.32 + j * .1, () => { const m = t && !t.dead ? t : nearestMob(P.x, P.y, 8); shootArrow(P, m, mult * (n > 1 ? .8 : 1.1)); }); return true; },
  hawk(c) { const { id, s } = c; later(.01, () => { const L = f2New(G.areas, id, 'hawk'); f2Loop(s.dur, () => { let on = 0; for (const a of L) { if (a.t >= a.life) continue; on = 1; const D = a.dv; if (D && D.done && !D.f2) { D.f2 = 1; if (!D.m.dead && !D.m.D.big) { liftMob(D.m, 1); f2Edge(D.m, 5); } } } if (!on) return false; }, .05); }); },
  hook(c) { const { P, s, fx, fy } = c, m = f2Line(P, fx, fy, s.len, .45).sort(f2By(P))[0]; if (!m) return false; const d = hyp(m.x - P.x, m.y - P.y), T = Math.max(.05, (d - m.r - .7) / 16);
    G.fx.push({ k: 'zap', x: P.x, y: P.y, x2: m.x, y2: m.y, t: 0, life: T + .15, c: '#e0c890' }); ghost(P); P.dash = { vx: fx * 16, vy: fy * 16, t: T, hit: new Set([m]), mult: 0 }; P.inv0 = Math.max(P.inv0, T + .2); sfx('shoot');
    later(T + .02, () => { if (m.dead) return; P.an = 'atk'; P.at = 0; f2d(c, m, 1.3); m.kx = m.ky = 0; knock(m, fx, fy, 9); G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1, t: 0, life: .3, c: '#f0e0b0' }); G.shake = Math.max(G.shake, 5); }); return true; },
  spring(c) { const seen = new Map(); f2Loop(6, () => { for (const m of G.mobs) { if (m.dead || m.fl) continue; if (!seen.has(m) && liftOn(m) && m.liftD >= .9 && hyp(m.x - G.P.x, m.y - G.P.y) < 9) seen.set(m, m.liftT);
      const L = seen.get(m); if (L && L > 0 && G.t >= L - .05) { seen.set(m, -1); ringWave(m.x, m.y, 1.5, c.mult * .5, { kb: 3 }); liftMob(m, .7); } } }); },
  lure(c) { const { P, id } = c; later(.01, () => { const a = f2New(G.areas, id, 's3lure')[0]; if (a) f2Loop(a.life, () => { if (a.t >= a.life) return false; const d = hyp(a.x - P.x, a.y - P.y); if (d > 1.7) { const k = (d - 1.7) / d * .35, nx = a.x + (P.x - a.x) * k, ny = a.y + (P.y - a.y) * k; if (ground(G.Wd, nx, ny)) { a.x = nx; a.y = ny; } } }, .05); }); },
  /* 종지기 */
  toll(c) { const { P, fx, fy } = c, x0 = P.x + fx * 1.1, y0 = P.y + fy * 1.1; for (let i = 1; i <= 3; i++) later(i * .11, () => { const x2 = x0 + fx * 1.15 * i, y2 = y0 + fy * 1.15 * i; if (!ground(G.Wd, x2, y2)) return;
    G.fx.push({ k: 'bellw', x: x2, y: y2, r: 1.1, t: 0, life: .4, c: '#e8d0ff' }, { k: 'crack', x: x2, y: y2, t: 0, life: 1 }); for (const m of mobsIn(m => hyp(m.x - x2, m.y - y2) < 1.1 + m.r)) f2d(c, m, .5, { kb: 3.5, fx: x2 - fx, fy: y2 - fy }); }); },
  wave(c) { const { P, s } = c, R = s.r * (c.fk === 1 ? 1.5 : 1); for (let h = 0; h < 3; h++) later(h * .1, () => G.fx.push({ k: 'wave', x: P.x, y: P.y, r: R * (1 - h * .3), t: 0, life: .35 }));
    later(.25, () => { for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < R + m.r)) { f2d(c, m, 1); f2Pull(m, P.x, P.y, 9); } sfx('bell'); }); return true; },
  echo(c) { const { id, fx, fy } = c; later(.01, () => { for (const a of f2New(G.areas, id, 'echo')) f2Loop(a.life, () => { if (a.t >= a.life) return false; if (ground(G.Wd, a.x + fx * .07, a.y)) a.x += fx * .07; if (ground(G.Wd, a.x, a.y + fy * .07)) a.y += fy * .07; }, .05); }); },
  resound(c) { const { P } = c; if (c.echo) return; let b = null, bd = 0; for (const a of G.areas) if (a.k === 'echo' && a.t < a.life) { const d = hyp(a.x - P.x, a.y - P.y); if (d > bd) { bd = d; b = a; } } if (!b || bd < 1) return;
    const x0 = P.x, y0 = P.y; ghost(P); P.x = b.x; P.y = b.y; b.x = x0; b.y = y0; G.fx.push({ k: 'zap', x: x0, y: y0, x2: P.x, y2: P.y, t: 0, life: .3, c: '#c9a8ff' }); },
  clang(c) { const { P, s } = c; later(.01, () => { for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < s.r + m.r)) m.f2cl = G.t + 3; }); },
  dome(c) { const { P, t } = c, m = t && hyp(t.x - P.x, t.y - P.y) < 6 ? t : nearestMob(P.x, P.y, 6); if (!m) return; const x2 = m.x, y2 = m.y;
    G.fx.push({ k: 'zap', x: P.x, y: P.y, x2, y2, t: 0, life: .2, c: '#ffd27a' }); later(.15, () => { G.fx.push({ k: 'bellw', x: x2, y: y2, r: 1.9, t: 0, life: .6, c: '#ffd27a' }, { k: 'ring', x: x2, y: y2, r: 1.9, t: 0, life: 2.5, c: '#ffd27a' }); G.shake = Math.max(G.shake, 5); sfx('bell');
      for (const q of mobsIn(q => hyp(q.x - x2, q.y - y2) < 1.9 + q.r)) f2d(c, q, .6, { stun: q.D.big ? 1 : 2.5 }); }); },
  pullbell(c) { const { P, t, fx, fy } = c, tx = t ? t.x : P.x + fx * 3, ty = t ? t.y : P.y + fy * 3, e = edgeDir({ x: tx, y: ty }); if (!e) return false; const L = tossEdge({ x: tx, y: ty }, e[0], e[1]), ex = tx + e[0] * Math.max(0, L - .6), ey = ty + e[1] * Math.max(0, L - .6);
    P.an = 'atk'; P.atkDur = .4; G.fx.push({ k: 'bellw', x: ex, y: ey, r: 1.4, t: 0, life: .5, c: '#c9a8ff' }, { k: 'zap', x: tx, y: ty, x2: ex, y2: ey, t: 0, life: .3, c: '#c9a8ff' });
    for (const m of mobsIn(m => hyp(m.x - tx, m.y - ty) < 3.5 + m.r)) { f2d(c, m, .6); f2Pull(m, ex, ey, 10); }
    later(.45, () => { G.fx.push({ k: 'wave', x: ex, y: ey, r: 2.2, t: 0, life: .5 }); for (const m of mobsIn(m => hyp(m.x - ex, m.y - ey) < 2.2 + m.r)) { f2d(c, m, .8); f2Edge(m, 6); } sfx('bell'); }); return true; },
  eleap(c) { const { P } = c; for (let k = 1; k <= 2; k++) later(k * .5, () => { if (P.dead) return; const n = mobsIn(m => { const d = hyp(m.x - P.x, m.y - P.y); return d > 2.6 && d < 6.5; }).sort(f2By(P))[0]; if (!n) return;
    const [ux, uy] = s3n(n.x - P.x, n.y - P.y); P.aim = [ux, uy]; P.dir = w2dir(ux, uy); CSK.eleap(Object.assign({}, c, { t: n, fx: ux, fy: uy, fk: null })); sfx('bell'); }); },
  stake(c) { const { P, t, fx, fy } = c, m = t && hyp(t.x - P.x, t.y - P.y) < 6 ? t : nearestMob(P.x, P.y, 6); if (!m) return; const x2 = m.x, y2 = m.y, cx = P.x + fx * 1.2, cy = P.y + fy * 1.2;
    later(.01, () => { for (const a of f2New(G.areas, c.id, 's3stake')) { a.x += x2 - cx; a.y += y2 - cy; } G.fx.push({ k: 'zap', x: P.x, y: P.y, x2, y2, t: 0, life: .2, c: '#c8c8d8' }); ringWave(x2, y2, 2, c.mult * .6, { stun: 1, col: '#ffffff' }); }); },
};
/* 번개가 다음 적으로 n번 튐 */
function f2Jump(c, m, n, hit) { let cur = m; for (let j = 0; j < n && cur; j++) { const q = nearestMob(cur.x, cur.y, 3.5, hit); if (!q) return; hit.add(q); const a = cur; later(j * .08, () => { if (q.dead) return; G.fx.push({ k: 'zap', x: a.x, y: a.y, x2: q.x, y2: q.y, t: 0, life: .22 }); f2d(c, q, .7); }); cur = q; } }
const F2H = {
  chain(m) { if (G.f2c && !G.f2c.includes(m)) G.f2c.push(m); },
  shadow(m) { if (!m.D.big) liftMob(m, .9); },
};
/* 쇳소리 넷째 갈래: 금 간 적은 다음 한 방에 크게 튕겨 날아감(어떤 공격이든) */
function f2Crack(m, o) { if (!(m.f2cl > G.t) || o.tick || o.f2z || m.dead || m.fl) return; const sk = o.sk || SKNOW; if (sk && sk.id === 'clang') return; m.f2cl = 0;
  G.fx.push({ k: 'ring', x: m.x, y: m.y, r: 1.1, t: 0, life: .35, c: '#ffffff' }); m.kx = m.ky = 0; if (!m.D.big) { liftMob(m, .6); const P = G.P; knock(m, m.x - P.x, m.y - P.y, 9); } }
function f2Cast(c) { const f = F2U[c.id]; if (!f) return false; c.m0 = c.mult || .9 * (1 + .06 * (c.lv - 1)); return f(c) === true; }

/* ---------- 바람 정령 (RPG 깊이 3번, 12/7 r15 '두 번째 성장 축', r16 '보이고 키우는 맛') ----------
   섬 밖으로 날린 적이 '바람 조각'을 남기고, 정령이 그걸 먹고 자란다(1~20단계, P.flags.spr 저장).
   r16: 그냥 쓰러뜨린 적도 조금(3마리에 1개쯤, 정예 1, 보스 3) → 날리기를 안 쓰는 빌드도 자란다.
   5단계에 세 갈래 중 하나로 승급: 돌풍(밀기)·번개(번개)·구름(묶기). 정령이 맞힌 공격은 그 성질로 바람 엮기에 끼어든다
   → 기술 하나만으로도 엮기가 터짐. 10·15·20단계에서 이름이 바뀌고 세진다.
   r16: 10·15단계에 갈래마다 정령 재주 둘 중 하나를 고른다(P.flags.spr.pa = { br, 10, 15 }, 갈래를 바꾸면 다시 고름).
   세상 속 모습은 갈래·단계(5/10/15/20)마다 또렷이 바뀐다(코드 그림): 돌풍 = 꼬리 달린 소용돌이 바람결, 번개 = 지지직 튀는 빛 구슬, 구름 = 눈 달린 작은 구름.
   휴대폰·PC, 한국어·영어 같은 규칙. 옛 저장(pa·kf 없음)도 그대로. */
const SPB = { gust: { n: '돌풍 정령', c: '#9fe4ff', tg: 'P', cd: 5, d: '5초마다 가까운 적을 섬 끝 쪽으로 세게 밀어요(밀기 엮기에 끼어듦)' },
  bolt: { n: '번개 정령', c: '#ffe066', tg: 'S', cd: 4, d: '4초마다 가까운 적에게 번개를 쳐요(번개 엮기에 끼어듦)' },
  cloud: { n: '구름 정령', c: '#d8d0ff', tg: 'B', cd: 6, d: '6초마다 둘레 적을 묶어요(묶기 엮기에 끼어듦)' } };
/* 정령 재주: 갈래마다 10·15단계에 둘 중 하나 */
const SPP = {
  gust: { 10: [['넓은 돌풍', '둘레 1.6칸 안의 적을 모두 함께 밀어요'], ['바람 되먹기', '정령이 칠 때마다 내 바람이 6 차요']],
    15: [['잦은 돌풍', '5초 대신 3초마다 쳐요'], ['센 돌풍', '피해 1.6배, 훨씬 멀리 밀어요']] },
  bolt: { 10: [['갈래 번개', '가까운 적 2마리에게 더 튀어요(피해 60%)'], ['번쩍임', '맞은 적이 0.8초 멈춰요']],
    15: [['잦은 번개', '4초 대신 2.5초마다 쳐요'], ['큰 번개', '피해 2배']] },
  cloud: { 10: [['넓은 구름', '묶는 둘레가 1.8칸에서 2.8칸으로'], ['단비', '묶을 때마다 내 생명력이 3% 차요']],
    15: [['긴 묶기', '묶는 시간이 0.6초에서 1.4초로(보스는 짧게)'], ['천둥 구름', '묶인 적마다 작은 번개가 떨어져요(번개 엮기에도 끼어듦)']] } };
['sp_gust', 'sp_bolt', 'sp_cloud'].forEach((k, i) => { WVT[k] = ['P', 'S', 'B'][i]; });
const SP = { x: 0, y: 0, cd: 2, fx: 0, vx: 0, vy: 0 };
const spOf = P => P.flags.spr || (P.flags.spr = { lv: 1, xp: 0, br: '' });
const spNeed = lv => 12 + lv * 10;
const spOn = P => P && P.lv >= 6;
const spTier = S => !S.br || S.lv < 5 ? 0 : S.lv >= 20 ? 4 : S.lv >= 15 ? 3 : S.lv >= 10 ? 2 : 1;
const spPa = (S, k) => S.br && S.lv >= k && S.pa && S.pa.br === S.br && S.pa[k] != null ? S.pa[k] : -1;
function spName(S) { if (!S.br) return '아기 바람 정령'; const n = SPB[S.br].n; return S.lv >= 20 ? `하늘 ${n}` : S.lv >= 15 ? `큰 ${n}` : n; }
function spGain(n) { const P = G.P, S = spOf(P); if (S.lv >= 20) return; S.xp += n;
  while (S.lv < 20 && S.xp >= spNeed(S.lv)) { S.xp -= spNeed(S.lv); S.lv++; G.txt.push({ x: P.x, y: P.y, z: 3, t: 0, s: `✨ 정령 ${S.lv}단계`, c: '#bfe8ff', pop: 1 }); sfx('lvl');
    if (S.lv === 5 && !S.br) say('바람 정령이 5단계가 됐어요! 기술 창 아래에서 갈래를 고르세요', '#9fe4ff');
    else if ((S.lv === 10 || S.lv === 15) && S.br) say(`바람 정령 ${S.lv}단계! 모습이 바뀌었어요 · 기술 창에서 정령 재주를 고르세요`, '#9fe4ff');
    else if (S.lv === 20) say('바람 정령이 끝까지 자랐어요! 「하늘」 정령이 됐어요', '#ffd166'); } }
/* 날린 적(4z6-toss.js 에서 부름) */
function spFeed(m, d) { wkToss(); const P = G.P; if (!spOn(P)) return; const S = spOf(P); if (S.lv >= 20) return;
  G.fx.push({ k: 'ring', x: P.x, y: P.y, r: .6, t: 0, life: .3, c: '#bfe8ff' }); spGain(1 + Math.floor(d / 60) + (m.elite ? 2 : 0) + (m.D.big ? 1 : 0)); }
/* 그냥 쓰러뜨린 적(killMob 에서 부름): 날린 적보다 적게 */
function spKill(m, fell) { const P = G.P; if (fell || !spOn(P) || m.rod || m.small) return; const S = spOf(P); if (S.lv >= 20) return;
  S.kf = (S.kf || 0) + (m.D.boss ? 3 : m.D.mini ? 1.5 : m.elite ? 1 : .34); const n = Math.floor(S.kf); if (n) { S.kf -= n; spGain(n); } }
function spPick(k, i) { const P = G.P, S = spOf(P); if (!S.br || S.lv < k || !SPP[S.br][k] || !SPP[S.br][k][i] || spPa(S, k) >= 0) return;
  if (!S.pa || S.pa.br !== S.br) S.pa = { br: S.br }; S.pa[k] = i; toast(`정령 재주 「${SPP[S.br][k][i][0]}」를 골랐어요`); save(); }
function spTick(dt) { wkTick(dt); const P = G.P; if (!spOn(P) || P.dead) return; const S = spOf(P), a = G.t * 1.6;
  const tx = P.x + Math.cos(a) * 1.2, ty = P.y + Math.sin(a) * 1.2, ox = SP.x, oy = SP.y; SP.x += (tx - SP.x) * Math.min(1, dt * 4); SP.y += (ty - SP.y) * Math.min(1, dt * 4); if (hyp(SP.x - P.x, SP.y - P.y) > 6) { SP.x = P.x; SP.y = P.y; }
  if (dt > 0) { SP.vx += ((SP.x - ox) / dt - SP.vx) * Math.min(1, dt * 6); SP.vy += ((SP.y - oy) / dt - SP.vy) * Math.min(1, dt * 6); }
  SP.fx = Math.max(0, SP.fx - dt); if ((SP.cd -= dt) > 0) return; const B = S.br && SPB[S.br], p10 = spPa(S, 10), p15 = spPa(S, 15);
  SP.cd = !B ? 6 : S.br === 'gust' && p15 === 0 ? 3 : S.br === 'bolt' && p15 === 0 ? 2.5 : B.cd;
  let m = null, bd = 6; for (const q of G.mobs) { if (q.dead || q.fl || q.st === 'idle') continue; const d = hyp(q.x - P.x, q.y - P.y); if (d < bd) { bd = d; m = q; } } if (!m) { SP.cd = .5; return; }
  const pw = .35 + S.lv * .045 + (S.lv >= 10 ? .15 : 0) + (S.lv >= 15 ? .2 : 0) + (S.lv >= 20 ? .3 : 0), dm = Math.max(1, Math.round(weapAvg(P, false) * pw * (1 + P.dmgp / 100))), dx = m.x - P.x, dy = m.y - P.y, l = hyp(dx, dy) || 1; SP.fx = .3;
  const o = { sk: { id: 'sp_' + (S.br || 'gust'), br: 0 } };
  if (!B || S.br === 'gust') { const big = B && p15 === 1, f = (B ? 3 + S.lv * .12 : 1.5) * (big ? 1.6 : 1), dmg = Math.round(dm * (big ? 1.6 : 1));
    G.fx.push({ k: 'gust', x: m.x, y: m.y, dx: dx / l, dy: dy / l, r: p10 === 0 ? 1.6 : 1, t: 0, life: .4 });
    const L = B && p10 === 0 ? G.mobs.filter(q => !q.dead && !q.fl && hyp(q.x - m.x, q.y - m.y) < 1.6) : [m];
    for (const q of L) { const qx = q.x - P.x, qy = q.y - P.y, ql = hyp(qx, qy) || 1; hitMob(q, dmg, false, o); if (!q.dead && !q.D.boss) knock(q, qx / ql, qy / ql, f); }
    if (B && p10 === 1) P.wind = Math.min(P.mwind, P.wind + 6); }
  else if (S.br === 'bolt') { const k = p15 === 1 ? 2 : 1; G.fx.push({ k: 'zap', x: SP.x, y: SP.y, x2: m.x, y2: m.y, t: 0, life: .25 }, { k: 'ehit', e: 'bolt', x: m.x, y: m.y, z: 4, t: 0, life: .35 }); hitMob(m, Math.round(dm * 1.3 * k), false, o); if (p10 === 1 && !m.dead) m.stun = Math.max(m.stun || 0, m.D.boss ? .2 : .8);
    if (p10 === 0) { const L = G.mobs.filter(q => q !== m && !q.dead && !q.fl && hyp(q.x - m.x, q.y - m.y) < 3).sort((a2, b2) => hyp(a2.x - m.x, a2.y - m.y) - hyp(b2.x - m.x, b2.y - m.y)).slice(0, 2);
      for (const q of L) { G.fx.push({ k: 'zap', x: m.x, y: m.y, x2: q.x, y2: q.y, t: 0, life: .22 }); hitMob(q, Math.round(dm * .78 * k), false, o); } } }
  else { const rr = p10 === 0 ? 2.8 : 1.8, st = p15 === 0 ? 1.4 : .6; G.fx.push({ k: 'ring', x: m.x, y: m.y, r: rr, t: 0, life: .45, c: '#d8d0ff' });
    for (const q of G.mobs) { if (q.dead || q.fl || hyp(q.x - m.x, q.y - m.y) > rr) continue; if (!q.D.boss) q.slow = Math.max(q.slow || 0, 2); q.stun = Math.max(q.stun || 0, q.D.boss ? .2 : st); hitMob(q, Math.round(dm * .6), false, o);
      if (p15 === 1 && !q.dead) { G.fx.push({ k: 'ehit', e: 'bolt', x: q.x, y: q.y, z: 4, t: 0, life: .3 }); hitMob(q, Math.round(dm * .5), false, { sk: { id: 'sp_bolt', br: 0 } }); } }
    if (p10 === 1) { P.hp = Math.min(P.mhp, P.hp + P.mhp * .03); G.fx.push({ k: 'aura', x: P.x, y: P.y, t: 0, life: .4, c: '#b6f0a0' }); } } }
/* ---- 그림: 갈래·단계마다 또렷이 다른 모습(크기 7→18) ---- */
function spEyes(sx, y, r, ink) { x.fillStyle = ink; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(sx + s * r * .32, y - r * .02, r * .11, r * .16, 0, 0, TAU); x.fill(); } x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.arc(sx + s * r * .32 + r * .04, y - r * .08, r * .045, 0, TAU); x.fill(); } }
function spGlow(sx, y, r, c, a) { const g = x.createRadialGradient(sx, y, 0, sx, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(255,255,255,0)'); x.globalAlpha = a; x.fillStyle = g; x.beginPath(); x.arc(sx, y, r, 0, TAU); x.fill(); x.globalAlpha = 1; }
function spGust(sx, y, r, tr, t) { const c = '#9fe4ff', [ax, ay] = iso(SP.x, SP.y), [bx, by] = iso(SP.x - SP.vx * .25, SP.y - SP.vy * .25); let ux = bx - ax, uy = by - ay; const ul = hyp(ux, uy); if (ul < 2) { ux = -Math.cos(t * 1.6) * 8; uy = 6; } const l = hyp(ux, uy) || 1; ux /= l; uy /= l;
  const px = -uy, py = ux, len = r * (2.6 + tr * .5), nS = tr >= 2 ? 2 : 1;
  for (let s = 0; s < nS; s++) { const ph = s * 2.2, w = s ? .55 : 1; x.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, cu = Math.sin(t * 5 - u * 5 + ph) * r * .55 * u + (s ? -1 : 1) * r * .25 * u, X = sx + ux * len * u + px * cu, Y = y + uy * len * u + py * cu; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }
    x.strokeStyle = s ? 'rgba(220,246,255,.75)' : c; x.lineCap = 'round'; x.lineWidth = r * .55 * w; x.globalAlpha = .55; x.stroke(); x.lineWidth = r * .22 * w; x.strokeStyle = '#fff'; x.globalAlpha = .8; x.stroke(); x.globalAlpha = 1; }
  { const ex = sx + ux * len, ey = y + uy * len; x.strokeStyle = c; x.lineWidth = 2; x.beginPath(); x.arc(ex, ey, r * .35, t * 6, t * 6 + 4.2); x.stroke(); } /* 꼬리 끝 말림 */
  if (tr >= 3) { x.strokeStyle = '#e8fbff'; x.lineWidth = 1.8; for (let i = 0; i < 3; i++) { const a = t * 3.2 + i * TAU / 3; x.beginPath(); x.ellipse(sx, y, r * 1.55, r * .75, 0, a, a + 1.1); x.stroke(); } }
  const g = x.createRadialGradient(sx - r * .3, y - r * .35, r * .1, sx, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.55, '#d8f6ff'); g.addColorStop(1, c); x.fillStyle = g;
  x.beginPath(); x.moveTo(sx + ux * r * 1.5, y + uy * r * 1.5); x.quadraticCurveTo(sx + px * r * 1.1, y + py * r * 1.1, sx - ux * r, y - uy * r); x.quadraticCurveTo(sx - px * r * 1.1, y - py * r * 1.1, sx + ux * r * 1.5, y + uy * r * 1.5); x.fill(); x.beginPath(); x.arc(sx, y, r * .9, 0, TAU); x.fill();
  spEyes(sx, y, r, '#1d4a66');
  if (tr >= 4) { x.fillStyle = '#ffd166'; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * .5; x.beginPath(); x.moveTo(sx + Math.cos(a) * r * .95, y + Math.sin(a) * r * .95); x.lineTo(sx + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5); x.lineTo(sx + Math.cos(a + .18) * r * .95, y + Math.sin(a + .18) * r * .95); x.fill(); } } }
function spBolt(sx, y, r, tr, t) { const c = '#ffe066', sd = Math.floor(t * 12); let s = sd * 9301 + 49297; const rn = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  if (tr >= 2) { x.strokeStyle = 'rgba(255,240,170,.8)'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(sx, y, r * 1.7, r * .55, -.25, 0, TAU); x.stroke(); for (let i = 0; i < 2; i++) { const a = t * 4 + i * Math.PI, X = sx + Math.cos(a) * r * 1.7, Y = y + Math.sin(a) * r * .55; x.fillStyle = '#fff8c0'; x.beginPath(); x.arc(X, Y, 2.4, 0, TAU); x.fill(); } }
  if (tr >= 3) { x.strokeStyle = 'rgba(255,230,120,.7)'; x.beginPath(); x.ellipse(sx, y, r * 1.5, r * .5, .9, 0, TAU); x.stroke(); }
  const g = x.createRadialGradient(sx - r * .25, y - r * .3, r * .1, sx, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#fff2a0'); g.addColorStop(1, '#e0a800'); x.fillStyle = g; x.beginPath(); x.arc(sx, y, r, 0, TAU); x.fill();
  x.strokeStyle = '#fffbe0'; x.lineWidth = 1.4; x.lineJoin = 'miter'; x.shadowColor = '#ffe066'; x.shadowBlur = 4; const n = 3 + tr * 2;
  for (let i = 0; i < n; i++) { const a = rn() * TAU, L = r * (.6 + rn() * .6 + tr * .08), ca = Math.cos(a), sa = Math.sin(a); let X = sx + ca * r * .9, Y = y + sa * r * .9; x.beginPath(); x.moveTo(X, Y); for (let k = 1; k <= 4; k++) { const d = r * .9 + L * k / 4, j = (k % 2 ? 1 : -1) * r * (.18 + rn() * .12); X = sx + ca * d - sa * j; Y = y + sa * d + ca * j; x.lineTo(X, Y); } x.stroke(); }
  x.shadowBlur = 0; x.strokeStyle = c; x.lineWidth = 1; x.beginPath(); x.arc(sx, y, r, 0, TAU); x.stroke();
  spEyes(sx, y, r, '#5a3a00');
  if (tr >= 4) for (let i = 0; i < 3; i++) { const a = t * 2.4 + i * TAU / 3, X = sx + Math.cos(a) * r * 2.1, Y = y + Math.sin(a) * r * .9; x.strokeStyle = 'rgba(255,248,200,.85)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(sx + Math.cos(a) * r, y + Math.sin(a) * r * .5); x.lineTo((X + sx) / 2 + (rn() - .5) * 6, (Y + y) / 2 + (rn() - .5) * 6); x.lineTo(X, Y); x.stroke(); x.fillStyle = '#fff6b0'; x.beginPath(); x.arc(X, Y, r * .28, 0, TAU); x.fill(); } }
function spCloud(sx, y, r, tr, t) { const c = '#d8d0ff', PU = [[-.75, .12, .58], [.75, .12, .58], [0, -.28, .8], [-.4, .32, .55], [.4, .32, .55], [-.42, -.2, .5], [.45, -.18, .48]].slice(0, 3 + Math.min(4, tr + 1));
  if (tr >= 3) { x.strokeStyle = 'rgba(150,200,255,.85)'; x.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const ph = (t * 1.4 + i * .27) % 1, X = sx + (i - 1.5) * r * .45; x.globalAlpha = 1 - ph; x.beginPath(); x.moveTo(X, y + r * .9 + ph * r * 1.4); x.lineTo(X - 1, y + r * 1.25 + ph * r * 1.4); x.stroke(); } x.globalAlpha = 1; }
  if (tr >= 4) { const C = ['#ff9a9a', '#ffd88a', '#a8e8a0', '#9ac8ff']; x.lineWidth = 2; C.forEach((cc, i) => { x.strokeStyle = cc; x.globalAlpha = .7; x.beginPath(); x.arc(sx, y - r * .1, r * (1.75 - i * .14), Math.PI * 1.08, Math.PI * 1.92); x.stroke(); }); x.globalAlpha = 1; }
  x.fillStyle = '#b8acd8'; for (const [u, v, s] of PU) { x.beginPath(); x.arc(sx + u * r * 1.2, y + v * r * 1.2 + 1.5, s * r * 1.2, 0, TAU); x.fill(); }
  x.fillStyle = '#fbfaff'; for (const [u, v, s] of PU) { x.beginPath(); x.arc(sx + u * r * 1.2, y + v * r * 1.2, s * r * 1.12, 0, TAU); x.fill(); }
  x.strokeStyle = c; x.lineWidth = 1; x.globalAlpha = .6; for (const [u, v, s] of PU) { x.beginPath(); x.arc(sx + u * r * 1.2, y + v * r * 1.2, s * r * 1.12, Math.PI * .1, Math.PI * .9); x.stroke(); } x.globalAlpha = 1;
  const blink = (t % 4) < .12; if (blink) { x.strokeStyle = '#3a3060'; x.lineWidth = 1.5; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(sx + s * r * .32 - r * .1, y + r * .05); x.lineTo(sx + s * r * .32 + r * .1, y + r * .05); x.stroke(); } } else spEyes(sx, y + r * .06, r, '#3a3060');
  if (tr >= 2) { x.fillStyle = 'rgba(255,150,170,.55)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(sx + s * r * .58, y + r * .28, r * .14, r * .08, 0, 0, TAU); x.fill(); } } }
function spDraw(P) { if (!spOn(P) || P.dead) return; const S = spOf(P), tr = spTier(S), c = S.br ? SPB[S.br].c : '#e8f4ff', [sx, sy] = iso(SP.x, SP.y), t = G.t, bob = Math.sin(t * 3) * 4, y = sy - 64 - tr * 3 + bob, r = [7, 10, 12, 14.5, 17.5][tr] + SP.fx * 5;
  x.save(); x.globalAlpha = .16; x.fillStyle = '#1a2a3a'; x.beginPath(); x.ellipse(sx, sy, r * 1.1, r * .4, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
  spGlow(sx, y, r * (2.2 + tr * .15), c, .45 + SP.fx);
  if (!tr) { const g = x.createRadialGradient(sx, y, 0, sx, y, r * 1.3); g.addColorStop(0, '#fff'); g.addColorStop(.5, c); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(sx, y, r * 1.3, 0, TAU); x.fill();
    x.strokeStyle = c; x.lineWidth = 1.5; x.globalAlpha = .75; x.beginPath(); for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; x.moveTo(sx + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * .8); x.arc(sx, y, r * 1.6, a, a + .9); } x.stroke(); x.globalAlpha = 1; spEyes(sx, y, r * .9, '#2a4a66'); }
  else if (S.br === 'gust') spGust(sx, y, r, tr, t); else if (S.br === 'bolt') spBolt(sx, y, r, tr, t); else spCloud(sx, y, r, tr, t);
  x.restore(); }
/* 기술 창 정령 칸 */
function spHtml(P) { if (!spOn(P)) return ''; const S = spOf(P), nx = S.lv >= 20 ? 0 : spNeed(S.lv);
  let h = `<div class="sk-card" style="margin-top:6px"><b>🌬 ${spName(S)}</b> <span style="font-size:12px;color:#cbb89a">${`${S.lv}단계`}${nx ? ` · ${`바람 조각 ${S.xp}/${nx}`}` : ' · ' + '끝까지 자랐어요'}</span><div style="font-size:11px;color:#c8b8a0">${'섬 밖으로 날린 적이 바람 조각을 남겨요(멀리 날릴수록·정예일수록 많이). 그냥 쓰러뜨린 적도 조금 남겨요. 5·10·15·20단계에 모습이 바뀌어요.'}</div>`;
  if (S.br) { h += `<div style="font-size:12px;color:${SPB[S.br].c}">${SPB[S.br].d}</div>`;
    for (const k of [10, 15]) { const pk = spPa(S, k), L = SPP[S.br][k];
      if (pk >= 0) h += `<div style="font-size:12px;margin-top:3px"><b style="color:#ffd166">${`${k}단계 재주`}</b> ${L[pk][0]} <small style="color:#c8b8a0">— ${L[pk][1]}</small></div>`;
      else if (S.lv >= k) h += `<div style="font-size:12px;margin-top:4px;color:#ffd166">${`${k}단계 정령 재주를 하나 고르세요`}</div>` + L.map((f, i) => `<button class="sk-b fk" data-a="spp" data-k="${k}" data-i="${i}"><b>${f[0]}</b> — ${f[1]}</button>`).join('');
      else h += `<div style="font-size:11px;color:#a98;margin-top:2px">${`${k}단계: 재주 고르기`} (${L.map(f => f[0]).join(' / ')})</div>`; } }
  else if (S.lv >= 5) h += `<div style="font-size:12px;margin-top:4px">${'갈래를 고르세요(다시 나누기로 바꿀 수 있어요)'}</div>` + Object.keys(SPB).map(k => `<button class="sk-b fk" data-a="spb" data-i="${k}"><b style="color:${SPB[k].c}">${SPB[k].n}</b> — ${SPB[k].d}</button>`).join('');
  else h += `<div style="font-size:11px;color:#a98">${'5단계가 되면 돌풍·번개·구름 중 하나로 자라요'}</div>`;
  return h + '</div>'; }

/* ---------- 3단계 분위기·그림 (12/7 평가 '6~7장 색이 탁하다, 7장은 바랬다, 바닥 대비가 약하다', '시든 땅이 회색 얼룩뿐', '장 보스 등장 카드') ----------
   1) 4~7장 섬 바닥 색 보정: 섬 윗면 그림(islandTop 캐시)에 한 번만 굽는다. 'color'로 장마다 깨끗한 빛깔 + 자기 자신을 overlay로 겹쳐 대비 + 햇빛·그늘 얼룩.
   2) 시든 땅(밑것 둥지) 무늬: 장마다 다른 그림(갈라진 흙·녹 얼룩·소금 딱지·이끼·그을린 돌·깨진 돌판·서리)을 무리마다 한 번 그려 두고 매 프레임 붙이기만.
   3) 장 보스 등장 카드: 얼굴·이름·별명·한 줄 대사, 2초, 누르면 넘김, 한 판(세션)에 보스마다 한 번. */
/* 장별 바닥 보정: col = 'color' 섞기 빛깔, ca = 세기, ov = 대비(overlay 겹침 세기), lt/dk = 햇빛·그늘 얼룩 빛깔, la = 얼룩 세기 */
const CHG = {
  4: { col: '#239a62', ca: .34, ov: .36, lt: '#ffe890', dk: '#062a22', la: .55, mul: null },             /* 거꾸로 숲: 푸른 기 도는 짙은 에메랄드 + 노란 햇빛 조각(1장 연두 들판과 다르게) */
  5: { col: '#3f7cd0', ca: .4, ov: .4, lt: '#e8f4ff', dk: '#102a52', la: .5, mul: null },              /* 번개 둥지: 비 갠 청록·푸른 들 */
  6: { col: '#d88a40', ca: .5, ov: .4, lt: '#fff0c8', dk: '#5a2e10', la: .45, mul: null },              /* 옛 도읍: 햇볕 든 황토·사암 */
  7: { col: '#22b3a0', ca: .52, ov: .4, lt: '#fff6c8', dk: '#0a3e5e', la: .5, mul: null }    /* 첫바람 언덕: 맑은 옥빛 풀 + 푸른 그늘. r16 '7장 바닥이 탁한 회녹색·소용돌이 무늬' → 회색 곱하기 뺌, 땅 그림은 풀 그림으로(5-draw groundPat) */
};
function chGroundGrade(Wd, s, g) { const c = curCh(), K = CHG[c], C = CHX[Wd.ch]; if (!K || !C) return; const boss = s.kind === C.hkind;
  const own = g.cells.filter(e => e[3]);
  /* 장 빛깔(밝기는 그대로 두고 색만 바꿈 → 회색 끼가 사라짐) */
  if (K.mul) { x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = K.mul[1]; x.fillStyle = K.mul[0]; x.fill(g.top); x.restore(); }
  x.save(); x.globalCompositeOperation = 'color'; x.globalAlpha = K.ca; x.fillStyle = K.col; x.fill(g.top); x.restore();
  /* 햇빛·그늘 큰 얼룩(soft-light): 바닥에 밝고 어두운 덩어리가 생겨 대비가 커짐 */
  x.save(); x.globalCompositeOperation = 'soft-light';
  for (const [xx, yy] of own) { const h = hsh(xx + 41, yy + 17); if (h > .06) continue; const [sx, sy] = iso(xx, yy), cy = sy + TH / 2, r = 40 + hsh(xx + 3, yy + 8) * 70, lt = hsh(yy + 2, xx + 9) > .42;
    const gg = x.createRadialGradient(sx, cy, 2, sx, cy, r); gg.addColorStop(0, lt ? K.lt : K.dk); gg.addColorStop(1, (lt ? K.lt : K.dk) + '00'); x.globalAlpha = K.la; x.fillStyle = gg;
    x.save(); x.translate(sx, cy); x.scale(1, .5); x.translate(-sx, -cy); x.beginPath(); x.arc(sx, cy, r, 0, TAU); x.fill(); x.restore(); }
  x.restore();
  /* 대비: 지금까지 그린 윗면을 자기 자신 위에 overlay로 한 번 더(어두운 곳은 더 어둡게, 밝은 곳은 더 밝게) */
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'overlay'; x.globalAlpha = K.ov * (boss ? 1.15 : 1); x.drawImage(x.canvas, 0, 0); x.restore();
  if (boss) { x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = .18; x.fillStyle = K.dk; x.fill(g.top); x.restore(); }
  /* 장마다 바닥 장식(캐시라 한 번만 그림) */
  for (const [xx, yy] of own) { const h = hsh(xx + 7, yy + 3); if (h > (c === 6 ? .13 : .09)) continue; const [sx, sy] = iso(xx, yy), cy = sy + TH / 2, r = 6 + hsh(xx, yy + 6) * 10, q = hsh(xx + 5, yy + 11);
    if (c === 4) { if (h < .05) { /* 이끼 방석 */ x.fillStyle = 'rgba(20,70,28,.55)'; x.beginPath(); x.ellipse(sx, cy + 1.5, r + 2, (r + 2) * .5, 0, 0, TAU); x.fill(); x.fillStyle = '#4fb040'; x.beginPath(); x.ellipse(sx, cy, r, r * .48, 0, 0, TAU); x.fill(); x.fillStyle = '#8be060'; x.beginPath(); x.ellipse(sx - r * .25, cy - r * .12, r * .5, r * .2, 0, 0, TAU); x.fill(); }
      else { /* 떨어진 붉은 잎 */ for (let i = 0; i < 4; i++) { const a = q * 9 + i * 1.7, px = sx + Math.cos(a) * (6 + i * 4), py = cy + Math.sin(a) * (3 + i * 2); x.fillStyle = ['#e0702a', '#c8402a', '#f0b030', '#a8c838'][i]; x.save(); x.translate(px, py); x.rotate(a); x.beginPath(); x.ellipse(0, 0, 3.4, 1.6, 0, 0, TAU); x.fill(); x.restore(); } } }
    else if (c === 5) { if (h < .045) { /* 빗물 웅덩이(하늘이 비침) */ x.fillStyle = 'rgba(20,50,90,.45)'; x.beginPath(); x.ellipse(sx, cy, r * 1.4, r * .62, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(200,232,255,.75)'; x.beginPath(); x.ellipse(sx - r * .3, cy - r * .12, r * .7, r * .16, 0, 0, TAU); x.fill(); }
      else { /* 젖은 판돌 */ x.fillStyle = 'rgba(16,30,60,.4)'; x.beginPath(); x.ellipse(sx + 1, cy + 2, r + 1, r * .5, 0, 0, TAU); x.fill(); x.fillStyle = '#7d98b8'; x.beginPath(); x.ellipse(sx, cy, r, r * .46, 0, 0, TAU); x.fill(); x.fillStyle = '#c8dcf0'; x.beginPath(); x.ellipse(sx - r * .3, cy - r * .15, r * .45, r * .12, 0, 0, TAU); x.fill(); } }
    else if (c === 6) { if (h > .075) continue; /* 깨진 돌판: 크기·기울기 제각각, 금은 가끔 */ const w = 22 + q * 18, hh = w * (.42 + hsh(yy, xx + 4) * .12), rot = (hsh(xx + 9, yy) - .5) * .5; x.save(); x.translate(sx, cy); x.scale(1, .9); x.rotate(rot);
      x.fillStyle = 'rgba(80,40,14,.4)'; rr(-w / 2 + 1.5, -hh / 2 + 2, w, hh, 4); x.fill(); x.fillStyle = h < .035 ? '#f2dcb0' : '#e4c492'; rr(-w / 2, -hh / 2, w, hh, 4); x.fill(); x.strokeStyle = 'rgba(110,64,28,.75)'; x.lineWidth = 1.2; x.stroke();
      if (q > .65) { x.lineWidth = 1; x.beginPath(); x.moveTo(-w * .2, -hh / 2); x.lineTo(-w * .08, -hh * .1); x.lineTo(-w * .18, hh * .2); x.lineTo(-w * .05, hh / 2); x.stroke(); } x.restore(); }
    else if (c === 7) { if (h < .05) { /* 흰 풀 무더기 */ x.strokeStyle = '#ffffff'; x.lineWidth = 1.6; x.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .28, L = 7 + hsh(xx + i, yy) * 7; x.beginPath(); x.moveTo(sx + (i - 3) * 1.5, cy); x.quadraticCurveTo(sx + (i - 3) * 2, cy - L * .6, sx + (i - 3) * 1.5 + Math.cos(a) * L * .6, cy + Math.sin(a) * L); x.stroke(); }
        x.fillStyle = 'rgba(40,90,140,.3)'; x.beginPath(); x.ellipse(sx, cy + 1, 9, 3, 0, 0, TAU); x.fill(); }
      else { /* 푸른 그늘 진 흰 돌 */ x.fillStyle = 'rgba(40,80,140,.35)'; x.beginPath(); x.ellipse(sx + 2, cy + 2, r, r * .45, 0, 0, TAU); x.fill(); x.fillStyle = '#f4f8fa'; x.beginPath(); x.ellipse(sx, cy, r * .8, r * .4, 0, 0, TAU); x.fill(); x.fillStyle = '#a8c8e0'; x.beginPath(); x.ellipse(sx + r * .15, cy + r * .12, r * .55, r * .18, 0, 0, TAU); x.fill(); } } }
}
/* ---------- 시든 땅 무늬(장마다) ---------- */
/* 1 들꽃 섬 갈라진 흙 · 2 풍차 녹 얼룩 흙 · 3 하늘항 소금 딱지 · 4 거꾸로 숲 이끼·썩은 잎 · 5 번개 둥지 그을린 돌·번개 자국 · 6 옛 도읍 깨진 돌판 · 7 첫바람 언덕 서리 */
const BLD = { 1: ['#a07848', '#5a3a1e', '#d8b888'], 2: ['#a85a2a', '#4a2412', '#d88a48'], 3: ['#f2f4f0', '#8a9aa0', '#ffffff'], 4: ['#3e5a22', '#1a2a10', '#7a9a3a'],
  5: ['#2a2a34', '#0e0e16', '#bfe4ff'], 6: ['#9a6238', '#4a2a16', '#f0d6a8'], 7: ['#dff0ff', '#7aa0c8', '#ffffff'] };
function blDecal(pk, S) { const c = curCh(), lo = OPT.q === 'lo', R = blightR(pk), key = c + ':' + S + ':' + (lo ? 1 : 0); if (pk.bd && pk.bdK === key) return pk.bd;
  const rx = R * TW / 2 * 2.1, ry = rx * .5, W = Math.ceil(rx * 2 * S), H = Math.ceil(ry * 2 * S), cv2 = document.createElement('canvas'); cv2.width = W; cv2.height = H; const gx = cv2.getContext('2d'), bs = blightShape(pk), [px0, py0] = iso(pk.x, pk.y);
  const ox = x; x = gx; x.setTransform(S, 0, 0, S, (rx - px0) * S, (ry - py0) * S); const P = BLD[c] || BLD[1], sd = Math.round(pk.x * 7 + pk.y * 13), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
  /* 바탕 얼룩: 겹친 타원(가장자리 부드럽게) */
  for (const [bx, by, r] of bs.blobs) { const [ax, ay] = iso(bx, by), rr2 = r * TW / 2 * 1.2, gr = x.createRadialGradient(ax, ay, 0, ax, ay, rr2); gr.addColorStop(0, `rgba(${rgb(P[0])},.55)`); gr.addColorStop(.65, `rgba(${rgb(P[0])},.36)`); gr.addColorStop(1, `rgba(${rgb(P[0])},0)`);
    x.fillStyle = gr; x.save(); x.translate(ax, ay); x.scale(1, .5); x.translate(-ax, -ay); x.beginPath(); x.arc(ax, ay, rr2, 0, TAU); x.fill(); x.restore(); }
  const N = lo ? 10 : 26, rnd2 = i => hsh(sd, i + 300), pt = i => { const a = rnd2(i) * TAU, d = Math.sqrt(rnd2(i + 1)) * R * .85; return iso(pk.x + Math.cos(a) * d, pk.y + Math.sin(a) * d); };
  x.lineCap = 'round'; x.lineJoin = 'round';
  if (c === 1 || c === 2 || c === 6) { /* 갈라진 흙·돌판: 다각형 금(가운데서 뻗고 가지 침) */
    if (c === 6) for (let i = 0; i < (lo ? 4 : 9); i++) { const [ax, ay] = pt(i * 3 + 50), w = 22 + rnd2(i + 70) * 16, h = w * .5; x.fillStyle = `rgba(${rgb(P[2])},.75)`; x.save(); x.translate(ax, ay); x.rotate((rnd2(i + 80) - .5) * .3); rr(-w / 2, -h / 2, w, h, 3); x.fill(); x.strokeStyle = `rgba(${rgb(P[1])},.7)`; x.lineWidth = 1.2; x.stroke(); x.restore(); }
    if (c === 2) for (let i = 0; i < (lo ? 5 : 12); i++) { const [ax, ay] = pt(i * 3 + 90), r = 4 + rnd2(i + 99) * 9; x.fillStyle = `rgba(${rgb(P[2])},.55)`; x.beginPath(); x.ellipse(ax, ay, r, r * .5, 0, 0, TAU); x.fill(); x.fillStyle = `rgba(${rgb(P[1])},.35)`; x.beginPath(); x.ellipse(ax + r * .3, ay + r * .1, r * .4, r * .2, 0, 0, TAU); x.fill(); }
    x.strokeStyle = `rgba(${rgb(P[1])},.7)`; for (let k = 0; k < (lo ? 5 : 9); k++) { let a = rnd2(k + 200) * TAU, cx2 = px0, cy2 = py0, L = R * TW * .065; x.lineWidth = 1.6; x.beginPath(); x.moveTo(cx2, cy2);
      for (let j = 0; j < 6; j++) { a += (rnd2(k * 9 + j + 210) - .5) * .9; cx2 += Math.cos(a) * L; cy2 += Math.sin(a) * L * .5; x.lineTo(cx2, cy2); if (j === 2 && !lo) { x.moveTo(cx2, cy2); x.lineTo(cx2 + Math.cos(a + 1.2) * L * .8, cy2 + Math.sin(a + 1.2) * L * .4); x.moveTo(cx2, cy2); } } x.stroke(); x.lineWidth = 1; }
    x.strokeStyle = `rgba(${rgb(P[2])},.5)`; x.lineWidth = 1; for (let i = 0; i < N; i++) { const [ax, ay] = pt(i * 2 + 400); x.beginPath(); x.moveTo(ax - 4, ay); x.lineTo(ax + 3, ay - 1.5); x.stroke(); } }
  else if (c === 3 || c === 7) { /* 소금 딱지·서리: 흰 결정 + 육각 가지 */
    for (let i = 0; i < N; i++) { const [ax, ay] = pt(i * 2 + 500), r = 2 + rnd2(i + 520) * 5; x.fillStyle = `rgba(${rgb(P[2])},${.6 + rnd2(i + 530) * .35})`; x.beginPath(); x.moveTo(ax - r, ay); x.lineTo(ax, ay - r * .5); x.lineTo(ax + r, ay); x.lineTo(ax, ay + r * .5); x.closePath(); x.fill(); }
    if (c === 3) for (let i = 0; i < (lo ? 5 : 12); i++) { const [ax, ay] = pt(i * 2 + 560), r = 6 + rnd2(i + 570) * 9; x.fillStyle = 'rgba(255,255,255,.7)'; x.strokeStyle = `rgba(${rgb(P[1])},.6)`; x.lineWidth = 1; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + rnd2(i + k), rr3 = r * (.7 + rnd2(i * 7 + k) * .5); k ? x.lineTo(ax + Math.cos(a) * rr3, ay + Math.sin(a) * rr3 * .5) : x.moveTo(ax + Math.cos(a) * rr3, ay + Math.sin(a) * rr3 * .5); } x.closePath(); x.fill(); x.stroke(); }
    x.strokeStyle = `rgba(${rgb(P[1])},.7)`; x.lineWidth = 1.1; if (c === 7) for (let i = 0; i < (lo ? 4 : 10); i++) { const [ax, ay] = pt(i * 2 + 600), L = 6 + rnd2(i + 610) * 8; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + rnd2(i); x.moveTo(ax, ay); x.lineTo(ax + Math.cos(a) * L, ay + Math.sin(a) * L * .5); if (!lo) { const mx = ax + Math.cos(a) * L * .6, my = ay + Math.sin(a) * L * .3; x.moveTo(mx, my); x.lineTo(mx + Math.cos(a + .7) * L * .3, my + Math.sin(a + .7) * L * .15); } } x.stroke(); }
    if (c === 3) { x.strokeStyle = `rgba(${rgb(P[1])},.55)`; x.lineWidth = 1.4; for (let k = 0; k < 5; k++) { const [ax, ay] = pt(k + 700); x.beginPath(); x.ellipse(ax, ay, 10 + k * 3, 5 + k * 1.5, 0, rnd2(k), rnd2(k) + 2.4); x.stroke(); } } }
  else if (c === 4) { /* 이끼·썩은 잎·버섯 */
    for (let i = 0; i < N; i++) { const [ax, ay] = pt(i * 2 + 800), r = 3 + rnd2(i + 810) * 6; x.fillStyle = i % 3 ? `rgba(${rgb(P[2])},.8)` : 'rgba(120,70,30,.75)'; x.beginPath(); x.ellipse(ax, ay, r, r * .5, rnd2(i), 0, TAU); x.fill(); }
    if (!lo) for (let i = 0; i < 7; i++) { const [ax, ay] = pt(i * 2 + 900); x.fillStyle = '#efe6d0'; x.fillRect(ax - .8, ay - 5, 1.6, 5); x.fillStyle = i % 2 ? '#c84a3a' : '#d8a040'; x.beginPath(); x.ellipse(ax, ay - 5, 3.4, 2, 0, Math.PI, TAU); x.fill(); } }
  else if (c === 5) { /* 그을린 돌 + 번개 자국(가지 친 하늘빛 줄) */
    x.strokeStyle = `rgba(${rgb(P[2])},.85)`; for (let k = 0; k < (lo ? 3 : 6); k++) { let a = rnd2(k + 1000) * TAU, cx2 = px0, cy2 = py0; x.lineWidth = 2; x.beginPath(); x.moveTo(cx2, cy2);
      for (let j = 0; j < 7; j++) { a += (rnd2(k * 11 + j + 1010) - .5) * 1.2; const L = R * TW * .07; cx2 += Math.cos(a) * L; cy2 += Math.sin(a) * L * .5; x.lineTo(cx2, cy2); } x.stroke(); }
    for (let i = 0; i < (lo ? 6 : 14); i++) { const [ax, ay] = pt(i * 2 + 1100), r = 3 + rnd2(i + 1110) * 5; x.fillStyle = 'rgba(70,70,84,.85)'; x.beginPath(); x.ellipse(ax, ay, r, r * .5, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(150,170,200,.6)'; x.beginPath(); x.ellipse(ax - r * .3, ay - r * .15, r * .4, r * .14, 0, 0, TAU); x.fill(); } }
  x = ox; pk.bd = cv2; pk.bdK = key; pk.bdX = px0 - rx; pk.bdY = py0 - ry; pk.bdW = rx * 2; pk.bdH = ry * 2; return cv2; }
/* ---------- 장 보스 등장 장면 (12/7 3단계 '장 보스마다 짧은 한마디' → r16 '카드가 보스를 가림, 판 위에 납작한 창') ----------
   보스가 처음 싸움에 들어오면 2.1초 동안 싸움을 멈추고 카메라가 보스 쪽으로 다가간다(4z8-cam.js biCam). 보스는 그 자리에서 포효 동작·번쩍임,
   발밑에서 빛 고리가 퍼진다. 이름·별명·한 줄 대사는 창 없이 세상 위 위쪽(보스 체력 띠 아래)에 글씨로만. 누르면(아무 키·클릭·톡) 바로 넘어간다.
   한 판(창을 새로 열 때까지)에 보스마다 한 번. 두 번째부터는 예전 짧은 등장 띠. */
const BI = {
  fluffking: ['들판의 바람 먹보', '바람은 다 내 거야! 한 줌도 못 줘!', '#ffd166'],
  heron: ['둥지섬의 잿빛 날개', '남은 바람은 모두 내 날개 밑에 있다.', '#ff8a6a'],
  creaker: ['거꾸로 도는 풍차', '삐걱… 날개가 멈춘 동안은 아무도 못 지나간다.', '#ffb070'],
  rustship: ['닻줄을 끊은 배', '이제 아무도 나를 묶지 못해. 항구째 날려 주마!', '#7fb8d8'],
  oldtree: ['거꾸로 자란 천 년', '천 년을 거꾸로 매달려 있었다. 이제 네가 뿌리 밑에 깔릴 차례다.', '#9aff6a'],
  whale: ['번개를 삼킨 고래', '내 둥지에 헤엄쳐 들어왔구나. 번개 맛을 보여 주마.', '#fff27a'],
  gatekeeper: ['마지막 명령을 지키는 자', '아무도 들이지 마라. 그것이 내가 받은 마지막 명령이다.', '#ffb03a'],
  windlord: ['처음 섬을 이은 사람', '섬들이 흩어지지 않게 바람을 가뒀다. 다시 풀게 둘 순 없다.', '#9fe4ff'] };
const BI_SEEN = new Set();
function biTry(m) { const k = m.D.spr, B = BI[k]; if (!m.D.boss || !B || BI_SEEN.has(k)) return false; BI_SEEN.add(k);
  cutIn({ who: 'bi', m, k, title: m.D.n, sub: B[0], line: B[1], col: B[2], dur: 2.1, freeze: 2.1, z0: camZ(), an0: m.an }); if (typeof rsx === 'function') rsx('boss', .85, .7, .35); return true; }
function biSkip(e) { const C = G && G.ci; if (!C || C.who !== 'bi' || PANEL || C.t < .25) return; if (e.type === 'keydown' && (e.repeat || /^(Shift|Control|Alt|Meta)/.test(e.code))) return;
  if (C.t < C.dur - .3) { C.t = C.dur - .3; G.hitstop = 0; } e.preventDefault(); e.stopImmediatePropagation(); }
addEventListener('pointerdown', biSkip, true); addEventListener('keydown', biSkip, true);
/* 등장 장면 매 프레임(cutInTick이 부름, 멈춤 중에도 돈다): 보스 포효 동작 + 카메라 */
function biTick(dt) { const C = G.ci, m = C.m, P = G.P; if (!m || C.done) return; const t = C.t;
  G.shake = Math.max(0, G.shake - dt * 20); /* 멈춤 동안엔 흔들림이 안 줄어들어 2초 내내 떨렸음 */
  for (const q of G.txt) q.t += dt * 1.5; G.txt = G.txt.filter(q => q.t < 1); /* 떠 있는 글씨(무리 알림·피해 숫자)는 멈춤 중에도 사라지게: 보스 위에 남지 않음 */
  if (t >= C.dur - .3 || m.dead) { biEnd(C); return; }
  if (t > .25) { m.an = 'atk'; m.at = ((t - .25) * 1.25) % 1.1; m.dir = w2dir(P.x - m.x, P.y - m.y); }
  m.flash = t > .42 && t < .6 ? .16 : 0; if (t > .42 && !C.roar) { C.roar = 1; G.shake = Math.max(G.shake, 7); G.flash = Math.max(G.flash, .06); }
  biCam(C, dt); }
function biEnd(C) { if (C.done) return; C.done = 1; const m = C.m; if (m && !m.dead) { m.an = 'idle'; m.at = 0; m.flash = 0; } }
function biWrap(s, w, max) { const out = []; let cur = ''; const words = s.split(' ');
  for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (x.measureText(t).width <= w || !cur) cur = t; else { out.push(cur); cur = wd; } } if (cur) out.push(cur);
  if (out.length > max) { out.length = max; out[max - 1] += '…'; } return out; }
/* 글씨 자리(위쪽 보스 체력 띠 아래 ~ 대사 끝). biCam이 보스 머리를 이 아래에 둔다 */
function biBox(cw, ch) { const s = clamp(Math.min(cw, ch * 1.8) / 900, .8, 1.25), tch = TOUCH.on, top0 = 8 + (tch ? 40 : 32) * s + 6 + 30 + 10, L = tch ? 12 : 0, R = tch ? cw - 175 : cw;
  const fN = Math.round(clamp(ch * (tch ? .074 : .062), 22, 40)), fS = Math.round(fN * .5), fL = Math.round(clamp(fN * .5, 13, 18)); return { s, top0, L, R, fN, fS, fL, bot: top0 + fS + fN * 1.15 + 10 + fL * 2.7 }; }
function drawBossCard(cw, ch) { const C = G.ci, t = C.t, m = C.m, inn = clamp(t / .3, 0, 1), out = clamp((t - (C.dur - .3)) / .3, 0, 1), e = 1 - Math.pow(1 - inn, 3), A = 1 - out, B = biBox(cw, ch);
  x.save();
  /* 1) 세상 위 어둠: 가장자리만 살짝(보스·땅은 그대로 보이게) + 위쪽 글씨 뒤 옅은 그늘(창이 아니라 그라데이션) */
  const vg = x.createRadialGradient(cw / 2, ch * .6, Math.min(cw, ch) * .3, cw / 2, ch * .6, Math.hypot(cw, ch) * .62); vg.addColorStop(0, 'rgba(12,8,22,0)'); vg.addColorStop(1, `rgba(12,8,22,${.42 * e * A})`); x.fillStyle = vg; x.fillRect(0, 0, cw, ch);
  const tg = x.createLinearGradient(0, B.top0 - 16, 0, B.bot + 26); tg.addColorStop(0, 'rgba(12,8,22,0)'); tg.addColorStop(.18, `rgba(12,8,22,${.42 * e * A})`); tg.addColorStop(.7, `rgba(12,8,22,${.28 * e * A})`); tg.addColorStop(1, 'rgba(12,8,22,0)'); x.fillStyle = tg; x.fillRect(0, B.top0 - 16, cw, B.bot - B.top0 + 42); /* 가장자리 없는 그늘(네모 창처럼 보이지 않게) */
  /* 2) 보스 발밑 빛 + 포효 고리(세상 좌표에 붙음) */
  if (m && !m.dead) { const V = view(), [bx, by] = iso(m.x, m.y), sx = V.ox + bx * V.Z, sy = V.oy + by * V.Z, Z = V.Z;
    const gl = x.createRadialGradient(sx, sy, 4, sx, sy, 120 * Z); gl.addColorStop(0, C.col + '88'); gl.addColorStop(1, C.col + '00'); x.globalAlpha = A; x.fillStyle = gl; x.save(); x.translate(sx, sy); x.scale(1, .5); x.beginPath(); x.arc(0, 0, 120 * Z, 0, TAU); x.fill(); x.restore();
    for (let i = 0; i < 3; i++) { const k = (t - .42) * 1.5 - i * .22; if (k <= 0 || k >= 1) continue; x.globalAlpha = (1 - k) * .85 * A; x.strokeStyle = i ? '#ffffff' : C.col; x.lineWidth = (5 - i) * (1 - k) + 1.2; x.beginPath(); x.ellipse(sx, sy, (40 + k * 190) * Z, (20 + k * 95) * Z, 0, 0, TAU); x.stroke(); }
    if (t > .42 && t < .9) { const k = (t - .42) / .48; x.globalAlpha = (1 - k) * .7 * A; x.strokeStyle = '#ffffff'; x.lineWidth = 2; const c0 = MC[m.D.spr], hh = c0 ? c0[3] * .5 * (BSC[m.D.spr] || 1.3) * Z * .55 : 60 * Z;
      for (let j = 0; j < 10; j++) { const a = j / 10 * TAU + .3, r0 = (30 + k * 30) * Z, r1 = (54 + k * 70) * Z; x.beginPath(); x.moveTo(sx + Math.cos(a) * r0, sy - hh + Math.sin(a) * r0 * .7); x.lineTo(sx + Math.cos(a) * r1, sy - hh + Math.sin(a) * r1 * .7); x.stroke(); } }
    x.globalAlpha = 1; }
  /* 3) 글씨: 별명(장 빛깔) · 이름(크게, 살짝 커졌다 자리 잡음) · 대사 · 넘기기 안내. 모두 테두리 글씨, 창 없음 */
  const cx = (B.L + B.R) / 2, tw = Math.min(B.R - B.L - 24, 640); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
  const ink = (s2, yy, font, fill, lw) => { x.font = font; x.lineWidth = lw; x.strokeStyle = 'rgba(10,6,16,.92)'; x.strokeText(s2, cx, yy); x.fillStyle = fill; x.fillText(s2, cx, yy); };
  let yy = B.top0 + B.fS; x.globalAlpha = e * A; ink(C.sub, yy - (1 - e) * 10, `800 ${B.fS}px system-ui`, C.col, 4);
  yy += B.fN * 1.08; { const k2 = clamp((t - .12) / .3, 0, 1), sc = 1 + (1 - k2) * .35; x.globalAlpha = k2 * A; x.font = `900 ${B.fN}px system-ui`; let f = B.fN; while (f > 16 && x.measureText(C.title).width > tw) { f = Math.round(f * .9); x.font = `900 ${f}px system-ui`; }
    x.save(); x.translate(cx, yy - f * .35); x.scale(sc, sc); x.translate(-cx, -(yy - f * .35)); ink(C.title, yy, `900 ${f}px system-ui`, '#fff6e8', 6); x.restore(); }
  yy += 8; x.globalAlpha = e * A; x.fillStyle = C.col; const lw2 = Math.min(tw, 90 * B.s) * e; x.fillRect(cx - lw2 / 2, yy, lw2, 2.5); yy += B.fL * 1.35;
  { const k3 = clamp((t - .35) / .3, 0, 1); x.globalAlpha = k3 * A; x.font = `italic 700 ${B.fL}px system-ui`; for (const ln of biWrap(`“${C.line}”`, tw, 2)) { ink(ln, yy, `italic 700 ${B.fL}px system-ui`, '#f2ecff', 4); yy += B.fL * 1.3; } }
  x.globalAlpha = clamp((t - .6) / .3, 0, 1) * A * .9; ink(TOUCH.on ? '톡 눌러 넘기기' : '클릭·아무 키로 넘기기', yy + 2, `700 ${Math.round(B.fL * .74)}px system-ui`, '#d8cce8', 3);
  x.restore(); x.textBaseline = 'alphabetic'; x.textAlign = 'center'; }

/* ---------- 셋째 스킬 15개 (12/7 채점 '갈래마다 스킬 2개뿐 → 빌드 5.5점') ----------
   직업마다 갈래 셋 × 셋째 스킬 하나. 모두 18레벨부터(1-data.js req). 새 모양(던져 꽂기·타고 가기·벽·기둥·구슬·순간이동·사슬·갈고리·튕김판·미끼…)이고
   섬 밖 날리기·바람 엮기와 이어진다. 바람술사·검객·덫사냥꾼이 없던 '띄우기'를 얻는다.
   띄우기(liftMob): 1.2초 동안 공중에 떠 꼼짝 못 하고, 뜬 적은 약한 밀기로도 섬 밖으로 날아간다(tossKb).
   지속 장치는 G.areas(k: s3…)에 두고 clsArea 앞에서 sk3Area가 처리, 바닥 그림은 sk3Ground. */
const S3K = new Set(['thspear', 'shsurf', 'rampart', 'updraft', 'orbs', 'cloudstep', 'upcut', 'kick', 'tether', 'hook', 'spring', 'lure', 'pullbell', 'eleap', 'stake']);
function liftMob(m, t) { if (!m || m.dead || m.fl || m.D.boss) return; t *= m.D.big ? .4 : 1; m.liftT = G.t + t; m.liftD = t; m.stun = Math.max(m.stun || 0, t); m.kx = m.kx || 0; m.ky = m.ky || 0;
  G.fx.push({ k: 'ring', x: m.x, y: m.y, r: .8, t: 0, life: .3, c: '#ffffff' }); }
const liftOn = m => m.liftT > G.t;
/* 뜬 높이(그림용 픽셀) */
function liftZ(m) { if (!(m.liftT > G.t) || m.dead) return 0; const k = 1 - (m.liftT - G.t) / (m.liftD || 1); return Math.sin(Math.min(1, k) * Math.PI) * 46; }
const s3n = (ux, uy) => { const l = hyp(ux, uy) || 1; return [ux / l, uy / l]; };
/* 섬 끝까지 가장 가까운 쪽(없으면 null) */
function edgeDir(m) { let best = null, bd = 99; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, ux = Math.cos(a), uy = Math.sin(a), s = tossEdge(m, ux, uy); if (s && s < bd) { bd = s; best = [ux, uy]; } } return best; }
/* 스킬 피해 한 번(엮기·끝판 칸이 걸리게 sk를 꼭 넘김) */
function s3hit(a, m, k, o) { const [d, c] = rollDmg(G.P, m, a.mult * (k || 1)); hitMob(m, d, c, Object.assign({ sk: a.sk }, o || {})); }
const s3area = (o) => { G.areas.push(Object.assign({ t: 0, sk: SKNOW }, o)); return G.areas[G.areas.length - 1]; };
/* 위치에서 앞으로 길이 L 안의 땅 끝(허공 전까지) */
function s3reach(x0, y0, ux, uy, L) { let s = 0; for (let q = .25; q <= L; q += .25) { const X = x0 + ux * q, Y = y0 + uy * q; if (!ground(G.Wd, X, Y)) break; s = q; } return s; }

Object.assign(CSK, {
  /* 방패지기 · 창: 벼락 창 */
  thspear({ P, s, fk, fx, fy, mult, D }) { const L = Math.max(1, s3reach(P.x, P.y, fx, fy, s.len)), ex = P.x + fx * L, ey = P.y + fy * L; P.atkDur = .4;
    G.fx.push({ k: 'thrust', x: P.x, y: P.y, dx: fx, dy: fy, len: L, t: 0, life: .3 });
    for (const m of mobsIn(m => { const rx = m.x - P.x, ry = m.y - P.y, a = rx * fx + ry * fy; return a > 0 && a < L + m.r && Math.abs(rx * fy - ry * fx) < .5 + m.r; })) { const [d, c] = D(m); hitMob(m, d, c, { kb: 1.2 }); }
    s3area({ k: 's3spear', x: ex, y: ey, fx, fy, life: fk === 1 ? 5.6 : 1.4, tick: 1, fk, mult, n: 0 }); },
  /* 방패지기 · 방패: 방패 미끄럼 */
  shsurf({ P, s, fk, fx, fy, mult }) { const solo = fk === 0, sp = solo ? 14 : 12, L = solo ? 7 : s.len;
    if (!solo) { P.inv0 = Math.max(P.inv0, L / sp + .15); ghost(P); P.an = 'atk'; P.at = 0; }
    s3area({ k: 's3surf', x: P.x + (solo ? fx * .6 : 0), y: P.y + (solo ? fy * .6 : 0), fx, fy, sp, life: L / sp, fk, mult, solo, car: [] }); },
  /* 방패지기 · 함성: 바람 장벽 */
  rampart({ P, s, fk, fx, fy, mult }) { P.an = 'cast'; if (fk === 1) s3area({ k: 's3wall', ring: 1, x: P.x, y: P.y, r: 2.4, life: s.dur, mult, fk });
    else s3area({ k: 's3wall', x: P.x + fx * 1.6, y: P.y + fy * 1.6, nx: fx, ny: fy, half: 2.3, life: s.dur, mult, fk }); G.fx.push({ k: 'gust', x: P.x, y: P.y, dx: fx, dy: fy, r: 2, arc: 2, t: 0, life: .35 }); },
  /* 바람술사 · 바람: 솟구침 */
  updraft({ P, s, fk, t, fx, fy, mult }) { const tx = t ? t.x : P.x + fx * 3.5, ty = t ? t.y : P.y + fy * 3.5; P.an = 'cast';
    s3area({ k: 's3draft', x: tx, y: ty, r: s.r, life: fk === 0 ? 3.2 : 1.6, fk, mult, arm: .35, hit: new Map() }); G.fx.push({ k: 'ring', x: tx, y: ty, r: s.r, t: 0, life: .4, c: '#dff4ff' }); },
  /* 바람술사 · 번개: 번개 구슬 */
  orbs({ P, s, fk, fx, fy, mult }) { P.an = 'cast';
    if (fk === 1) s3area({ k: 's3orb', big: 1, x: P.x + fx, y: P.y + fy, vx: fx * 1.7, vy: fy * 1.7, life: 4, tick: 0, mult, fk });
    else s3area({ k: 's3orb', x: P.x, y: P.y, n: fk === 0 ? 5 : 3, ang: 0, life: fk === 0 ? 4.6 : s.dur, tick: .4, mult, fk }); },
  /* 바람술사 · 구름: 구름 타기 */
  cloudstep({ P, s, fk, fx, fy, mult }) { const sp = 16, T = s.len / sp, x0 = P.x, y0 = P.y; ghost(P); P.dash = { vx: fx * sp, vy: fy * sp, t: T, hit: new Set(), mult: mult * .4 }; P.inv0 = Math.max(P.inv0, T + .25); P.jump = .48;
    G.fx.push({ k: 'aura', x: P.x, y: P.y, t: 0, life: .5, c: '#f4f8ff' });
    later(T + .02, () => { const A = { sk: SKNOW, mult };
      if (fk === 0) s3area({ k: 's3rain', x: x0, y: y0, x1: P.x, y1: P.y, life: 4, tick: 0, mult: mult * .25 });
      G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 3, t: 0, life: .45, c: fk === 1 ? '#ffffff' : '#bfe8ff' }, { k: 'gust', x: P.x, y: P.y, dx: 0, dy: 0, r: 3, arc: TAU, t: 0, life: .5 }); G.shake = Math.max(G.shake, 4);
      for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < 3.2 + m.r)) { if (fk === 1) s3hit(A, m, 1.2, { kb: 5 }); else { if (!m.D.big) { const [ux, uy] = s3n(P.x - m.x, P.y - m.y), d = hyp(P.x - m.x, P.y - m.y); m.kx += ux * Math.min(4.5, d * 2.2); m.ky += uy * Math.min(4.5, d * 2.2); } s3hit(A, m, 1, { kb: 0 }); } } }); },
  /* 떠돌이 검객 · 칼날: 올려 베기 */
  upcut({ P, s, fk, fx, fy, mult, D }) { P.atkDur = .35;
    if (fk === 1) { s3area({ k: 's3cres', x: P.x + fx * .5, y: P.y + fy * .5, vx: fx * 11, vy: fy * 11, life: .55, mult, hit: new Set() }); G.fx.push({ k: 'slash', x: P.x, y: P.y, dx: fx, dy: fy, len: 1.6, t: 0, life: .2, s: 1, c: '#dff4ff' }); return; }
    G.fx.push({ k: 'slash', x: P.x, y: P.y, dx: fx, dy: fy, len: s.r, t: 0, life: .22, s: 1, c: '#fff0d0' }); const got = [];
    for (const m of coneMobs(P, fx, fy, s.r, s.arc)) { const [d, c] = D(m); hitMob(m, d, c, { col: '#ffb8a0' }); liftMob(m, fk === 0 ? 1.4 : 1.1); got.push(m); }
    if (fk === 0) { P.jump = .48; P.inv0 = Math.max(P.inv0, .7); for (let h = 0; h < 3; h++) later(.14 + h * .14, () => { P.an = 'atk'; P.at = 0; const last = h === 2; sfx('line');
      for (const m of got) { if (m.dead || m.fl) continue; G.fx.push({ k: 'slash', x: m.x, y: m.y, dx: fx, dy: fy, len: 1.1, t: 0, life: .18, s: h % 2 }); const [d, c] = rollDmg(P, m, mult * (last ? 1 : .5)); if (last) { m.liftT = 0; m.stun = Math.min(m.stun, .2); } hitMob(m, d, c, { kb: last ? 6 : 0, fx: m.x - fx, fy: m.y - fy, col: '#ffb8a0', tick: last ? 0 : 1 }); } if (last) G.shake = Math.max(G.shake, 6); }); } },
  /* 떠돌이 검객 · 바람걸음: 벼랑 차기 */
  kick({ P, fk, t, mult }) { const n = fk === 0 ? 3 : 1, done = new Set(); P.inv0 = Math.max(P.inv0, n * .26 + .2);
    for (let j = 0; j < n; j++) later(j * .26, () => { const m = j === 0 && t && !t.dead && hyp(t.x - P.x, t.y - P.y) < 5.5 ? t : nearestMob(P.x, P.y, 5.5, done); if (!m) return; done.add(m);
      const e = edgeDir(m) || s3n(m.x - P.x, m.y - P.y), bx = m.x - e[0] * (m.r + .55), by = m.y - e[1] * (m.r + .55); ghost(P); if (canAt(P, bx, by)) { P.x = bx; P.y = by; } aimAt(P, m); P.an = 'atk'; P.at = 0;
      G.fx.push({ k: 'thrust', x: P.x, y: P.y, dx: e[0], dy: e[1], len: 1.6, t: 0, life: .22 }, { k: 'ehit', e: 'phys', x: m.x, y: m.y, z: 4, t: 0, life: .35 }); G.shake = Math.max(G.shake, 4); sfx('slam');
      const [d, c] = rollDmg(P, m, mult); TOSS_FIN = 1; try { hitMob(m, d, c, { kb: m.D.big ? 2 : 5.5, fx: m.x - e[0], fy: m.y - e[1], col: '#ffb8a0' }); } finally { TOSS_FIN = 0; }
      if (fk === 1 && !m.dead && !m.D.big) s3area({ k: 's3bowl', m, ux: e[0], uy: e[1], life: .7, mult: mult * .7, hit: new Set([m]) }); }); },
  /* 떠돌이 검객 · 그림자: 그림자 사슬 */
  tether({ P, s, fk, mult }) { const L = mobsIn(m => hyp(m.x - P.x, m.y - P.y) < 5 && !m.D.boss).sort((p, q) => hyp(p.x - P.x, p.y - P.y) - hyp(q.x - P.x, q.y - P.y)).slice(0, 4); P.an = 'cast';
    if (!L.length) { G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 2, t: 0, life: .3, c: '#c8a0ff' }); return; }
    const A = s3area({ k: 's3teth', x: P.x, y: P.y, L, life: s.dur, mult, fk });
    for (const m of L) { m.teth = A; G.fx.push({ k: 'zap', x: P.x, y: P.y, x2: m.x, y2: m.y, t: 0, life: .3, c: '#b080ff' }); s3hit(A, m, .5); } },
  /* 덫사냥꾼 · 사격: 갈고리 화살 */
  hook({ P, s, fk, fx, fy, mult }) { const L = s.len, hits = mobsIn(m => { const rx = m.x - P.x, ry = m.y - P.y, a = rx * fx + ry * fy; return a > 0 && a < L + m.r && Math.abs(rx * fy - ry * fx) < .45 + m.r; }).sort((p, q) => hyp(p.x - P.x, p.y - P.y) - hyp(q.x - P.x, q.y - P.y));
    const got = fk === 1 ? hits : hits.slice(0, 1), far = got.length ? hyp(got[got.length - 1].x - P.x, got[got.length - 1].y - P.y) : L; sfx('shoot');
    G.fx.push({ k: 'zap', x: P.x, y: P.y, x2: P.x + fx * far, y2: P.y + fy * far, t: 0, life: .35, c: '#e0c890' }); const A = { sk: SKNOW, mult };
    got.forEach((m, i) => { s3hit(A, m, 1, { col: '#f0e0b0' }); if (m.dead) return;
      if (m.D.big || m.D.boss) { if (i === 0 && fk !== 1) P.dash = { vx: fx * 14, vy: fy * 14, t: Math.max(.05, (hyp(m.x - P.x, m.y - P.y) - m.r - .7) / 14), hit: new Set([m]), mult: 0 }; return; }
      s3area({ k: 's3reel', m, life: .32 + i * .05, fx, fy, mult, fk, ox: m.x, oy: m.y, gap: .9 + i * .55 }); }); },
  /* 덫사냥꾼 · 덫: 튕김 덫 */
  spring({ P, fk, fx, fy, mult }) { P.an = 'cast'; const d = Math.max(.6, s3reach(P.x, P.y, fx, fy, 1.6)); const old = G.areas.filter(a => a.k === 's3spring'); if (old.length >= 3) old[0].t = old[0].life;
    s3area({ k: 's3spring', x: P.x + fx * d, y: P.y + fy * d, fx, fy, life: 15, arm: .35, n: fk === 1 ? 4 : 1, rec: 0, mult, fk }); G.fx.push({ k: 'ring', x: P.x + fx * d, y: P.y + fy * d, r: .8, t: 0, life: .3, c: '#c6e07a' }); },
  /* 덫사냥꾼 · 사냥: 미끼 */
  lure({ P, s, fk, t, fx, fy, mult }) { const tx = t ? t.x : P.x + fx * 4, ty = t ? t.y : P.y + fy * 4; P.an = 'cast'; G.fx.push({ k: 'zap', x: P.x, y: P.y, x2: tx, y2: ty, t: 0, life: .2, c: '#e8a080' });
    s3area({ k: 's3lure', x: tx, y: ty, life: s.dur, mult, fk });
    if (fk === 1) for (let j = 0; j < 3; j++) { const a = j / 3 * TAU + .5, px = tx + Math.cos(a) * 1.2, py = ty + Math.sin(a) * 1.2; if (canAt(P, px, py)) placeTrap(px, py, mult * 1.2, null, .2); } },
  /* 종지기 · 울림: 당김 종 */
  pullbell({ P, s, fk, t, fx, fy, mult }) { const tx = t ? t.x : P.x + fx * 3, ty = t ? t.y : P.y + fy * 3; P.an = 'atk'; P.atkDur = .4;
    s3area({ k: 's3suck', x: tx, y: ty, r: s.r, life: .7, mult, fk }); G.fx.push({ k: 'bellw', x: tx, y: ty, r: s.r, t: 0, life: .5, c: '#b8a0ff' }); },
  /* 종지기 · 메아리: 메아리 건너기 */
  eleap({ P, s, fk, t, fx, fy, mult }) { const x0 = P.x, y0 = P.y; let tx = t && hyp(t.x - P.x, t.y - P.y) < 6.5 ? t.x - fx * .6 : P.x + fx * s.len, ty = t && hyp(t.x - P.x, t.y - P.y) < 6.5 ? t.y - fy * .6 : P.y + fy * s.len;
    if (!canAt(P, tx, ty)) { const L = s3reach(P.x, P.y, fx, fy, s.len); tx = P.x + fx * L; ty = P.y + fy * L; } ghost(P); if (canAt(P, tx, ty)) { P.x = tx; P.y = ty; G.cam = [tx, ty]; }
    const E = s3area({ k: 'echo', x: x0, y: y0, dir: P.dir, life: 4.5, tick: .5, mult: mult * .5, fk: null }); G.fx.push({ k: 'bellw', x: x0, y: y0, r: 1.2, t: 0, life: .5, c: '#c9a8ff' });
    const A = { sk: SKNOW, mult }; G.fx.push({ k: 'wave', x: P.x, y: P.y, r: 2.4, t: 0, life: .5 }); G.shake = Math.max(G.shake, 4);
    for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < 2.4 + m.r)) s3hit(A, m, 1, { kb: 4.2 });
    if (fk === 0) s3area({ k: 's3line', E, life: 4, tick: 0, mult: mult * .35 });
    if (fk === 1) later(2.5, () => { if (P.dead || E.t >= E.life) return; ghost(P); const bx = E.x, by = E.y; if (canAt(P, bx, by)) { P.x = bx; P.y = by; } E.t = E.life; G.fx.push({ k: 'wave', x: P.x, y: P.y, r: 2.4, t: 0, life: .5 }); sfx('bell');
      for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < 2.4 + m.r)) s3hit(A, m, 1, { kb: 4.2 }); }); },
  /* 종지기 · 쇳소리: 울림 말뚝 */
  stake({ P, s, fk, fx, fy, mult }) { P.an = 'atk'; P.atkDur = .4; const cx = P.x + fx * 1.2, cy = P.y + fy * 1.2, L = fk === 0 ? [0, 1, 2].map(j => { const a = j / 3 * TAU + Math.atan2(fy, fx); return [cx + Math.cos(a) * 1.5, cy + Math.sin(a) * 1.5]; }) : [[cx, cy]];
    const old = G.areas.filter(a => a.k === 's3stake'); for (const a of old) a.t = a.life;
    for (const [x2, y2] of L) { const ok = canAt(P, x2, y2), A = s3area({ k: 's3stake', x: ok ? x2 : P.x, y: ok ? y2 : P.y, r: fk === 0 ? 1.7 : 2.3, life: s.dur, mult: mult * (fk === 0 ? .6 : 1), fk, ring: .01 }); } },
});
/* 기술을 쓸 때마다 울림 말뚝이 울림(castSkill이 부름) */
function sk3OnCast(s) { if (!s || s.id === 'stake') return; for (const a of G.areas) if (a.k === 's3stake' && a.t < a.life) a.ring = .12; }
/* 사슬: 묶인 적이 섬 밖으로 떨어졌을 때(갈래 A) / 피해 나누기(갈래 B) — hitMob이 부름 */
function sk3Hit(m, dmg, o) { const A = m.teth; if (!A || A.t >= A.life || A.fk !== 1 || o.share || dmg <= 0) return;
  for (const q of A.L) if (q !== m && !q.dead && !q.fl) { hitMob(q, Math.max(1, Math.round(dmg * .4)), false, { share: 1, tick: 1 }); G.fx.push({ k: 'zap', x: m.x, y: m.y, x2: q.x, y2: q.y, t: 0, life: .18, c: '#b080ff' }); } }

function sk3Area(a, dt) { const P = G.P; if (!a.k.startsWith('s3')) return 0;
  if (a.k === 's3spear') { a.tick -= dt; if (a.tick > 0) return 1; a.n++; a.tick = 1;
    if (a.n === 1) { G.fx.push({ k: 'ehit', e: 'bolt', x: a.x, y: a.y, z: 8, big: true, t: 0, life: .5 }, { k: 'ring', x: a.x, y: a.y, r: 2.3, t: 0, life: .4, c: '#ffe066' }); G.flash = Math.max(G.flash || 0, .08); G.shake = Math.max(G.shake, 6); sfx('bolt');
      for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < 2.3 + m.r)) s3hit(a, m, 1.2, { kb: 4.5, fx: a.x, fy: a.y });
      if (a.fk === 0) { a.t = a.life; const x0 = a.x, y0 = a.y, ux = P.x - x0, uy = P.y - y0, L = hyp(ux, uy) || 1; G.fx.push({ k: 'thrust', x: x0, y: y0, dx: ux / L, dy: uy / L, len: L, t: 0, life: .3 });
        for (const m of mobsIn(m => segD(m.x, m.y, x0, y0, P.x, P.y) < .6 + m.r && hyp(m.x - P.x, m.y - P.y) > 1.2)) { s3hit(a, m, .6, { tick: 1 }); if (!m.D.big) { const d = hyp(P.x - m.x, P.y - m.y); m.kx += (P.x - m.x) / d * Math.min(5, d * 2); m.ky += (P.y - m.y) / d * Math.min(5, d * 2); } } } }
    else if (a.fk === 1) { const m = nearestMob(a.x, a.y, 3.6); if (m) { G.fx.push({ k: 'zap', x: a.x, y: a.y, x2: m.x, y2: m.y, t: 0, life: .25 }, { k: 'ehit', e: 'bolt', x: m.x, y: m.y, z: 4, t: 0, life: .35 }); s3hit(a, m, .6, { kb: 2.2, fx: a.x, fy: a.y }); } }
    return 1; }
  if (a.k === 's3surf') { const sx = a.solo ? a : P, mv = a.solo ? (a.x += a.fx * a.sp * dt, a.y += a.fy * a.sp * dt, ground(G.Wd, a.x, a.y)) : move(P, a.fx * a.sp * dt, a.fy * a.sp * dt);
    if (!a.solo) P.an = 'atk';
    for (const m of mobsIn(m => !a.car.includes(m) && hyp(m.x - sx.x, m.y - sx.y) < m.r + .8)) { a.car.push(m); s3hit(a, m, .5, { tick: 1 }); }
    for (const m of a.car) if (!m.dead && !m.fl && !m.D.big) { const tx = sx.x + a.fx * (.9 + m.r), ty = sx.y + a.fy * (.9 + m.r); move(m, tx - m.x, ty - m.y); }
    if (Math.random() < .5) G.parts.push({ k: 'dust', x: sx.x, y: sx.y, z: 2, vx: -a.fx * 3 + rnd(-1, 1), vy: -a.fy * 3 + rnd(-1, 1), vz: rnd(40, 90), t: 0, life: .4, c: '#e8dcc0', s: 4, rot: 0 });
    if (a.t + dt >= a.life || !mv) { a.t = a.life; G.shake = Math.max(G.shake, 6); sfx('slam');
      if (a.fk === 1) { P.jump = .48; later(.4, () => { G.fx.push({ k: 'crack', x: P.x, y: P.y, t: 0, life: 1.2 }, { k: 'ring', x: P.x, y: P.y, r: 2.4, t: 0, life: .4, c: '#ffd27a' }); G.shake = Math.max(G.shake, 8);
        for (const m of mobsIn(m => hyp(m.x - P.x, m.y - P.y) < 2.6 + m.r || a.car.includes(m))) { s3hit(a, m, a.car.includes(m) ? 1.3 : .8, { stun: 1.5 }); if (a.car.includes(m)) liftMob(m, 1.3); } }); }
      else for (const m of a.car) if (!m.dead) s3hit(a, m, 1.3, { kb: 7, fx: m.x - a.fx, fy: m.y - a.fy });
      G.fx.push({ k: 'bash', x: sx.x, y: sx.y, dx: a.fx, dy: a.fy, r: 2, arc: 1.4, t: 0, life: .35 }); }
    return 1; }
  if (a.k === 's3wall') { if (a.ring) { a.x = P.x; a.y = P.y; }
    else if (a.fk === 0) { const nx = a.x + a.nx * 1.1 * dt, ny = a.y + a.ny * 1.1 * dt; if (ground(G.Wd, nx, ny)) { a.x = nx; a.y = ny; } }
    for (const m of G.mobs) { if (m.dead || m.fl || (m.wallT || 0) > G.t) continue; let ux, uy, on;
      if (a.ring) { const d = hyp(m.x - a.x, m.y - a.y); on = Math.abs(d - a.r) < .45 + m.r; [ux, uy] = s3n(m.x - a.x, m.y - a.y); }
      else { const rx = m.x - a.x, ry = m.y - a.y, al = rx * a.nx + ry * a.ny, la = rx * -a.ny + ry * a.nx; on = Math.abs(al) < .45 + m.r && Math.abs(la) < a.half; ux = a.nx; uy = a.ny; }
      if (!on) continue; m.wallT = G.t + (a.fk === 0 ? .5 : .7); G.fx.push({ k: 'gust', x: m.x, y: m.y, dx: ux, dy: uy, r: 1, arc: 1, t: 0, life: .3 }); s3hit(a, m, 1, { kb: a.fk === 0 ? 4 : 4.5, fx: m.x - ux, fy: m.y - uy }); }
    return 1; }
  if (a.k === 's3draft') { a.arm -= dt; if (a.arm > 0) return 1; if (Math.random() < .8) { const an = Math.random() * TAU, rr2 = a.r * Math.random(); G.parts.push({ k: 'leaf', x: a.x + Math.cos(an) * rr2, y: a.y + Math.sin(an) * rr2, z: 2, vx: 0, vy: 0, vz: rnd(160, 260), t: 0, life: .6, c: pick(['#dff4ff', '#ffffff', '#bfe8ff']), s: 3, rot: an }); }
    for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < a.r + m.r)) { const last = a.hit.get(m); if (last != null && (a.fk !== 0 || G.t - last < 1.4)) continue; a.hit.set(m, G.t); s3hit(a, m, last == null ? 1 : .4, { tick: last == null ? 0 : 1 }); liftMob(m, 1.2);
      if (a.fk === 1) later(1.05, () => { if (m.dead || m.fl) return; m.liftT = 0; G.fx.push({ k: 'crack', x: m.x, y: m.y, t: 0, life: .8 }, { k: 'ring', x: m.x, y: m.y, r: 1.4, t: 0, life: .3, c: '#dff4ff' }); G.shake = Math.max(G.shake, 4); s3hit(a, m, 1.5, { tick: 1, stun: .4 });
        for (const q of mobsIn(q => q !== m && hyp(q.x - m.x, q.y - m.y) < 1.5 + q.r)) s3hit(a, q, .5, { kb: 3.8, fx: m.x, fy: m.y, tick: 1 }); }); }
    if (a.fk !== 0 && a.t > .5) a.t = Math.max(a.t, a.life - .01); return 1; }
  if (a.k === 's3orb') { a.tick -= dt;
    if (a.big) { const nx = a.x + a.vx * dt, ny = a.y + a.vy * dt; if (ground(G.Wd, nx, ny)) { a.x = nx; a.y = ny; }
      for (const m of mobsIn(m => !m.D.big && hyp(m.x - a.x, m.y - a.y) < 2.8)) move(m, (a.x - m.x) * dt * 1.8, (a.y - m.y) * dt * 1.8);
      if (a.tick <= 0) { a.tick = .35; for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < 1.3 + m.r)) { G.fx.push({ k: 'zap', x: a.x, y: a.y, x2: m.x, y2: m.y, t: 0, life: .2 }); s3hit(a, m, .7, { tick: (m.orbT || 0) > G.t ? 1 : 0 }); m.orbT = G.t + 1.2; } } return 1; }
    if (a.fk === 0) { if (a.tick <= 0 && a.n > 0) { a.tick = .8; const m = nearestMob(P.x, P.y, 7); if (m) { a.n--; const [ux, uy] = s3n(m.x - P.x, m.y - P.y); G.proj.push({ k: 'bolt', x: P.x + ux * .5, y: P.y + uy * .5, vx: ux * 13, vy: uy * 13, life: .65, mult: a.mult * 1.5, pierce: true, hit: new Set(), sk: a.sk, kb: 2 }); sfx('bolt'); } } return 1; }
    a.ang += dt * 3.2; a.x = P.x; a.y = P.y;
    for (let j = 0; j < a.n; j++) { const an = a.ang + j / a.n * TAU, ox = P.x + Math.cos(an) * 1.7, oy = P.y + Math.sin(an) * 1.7;
      for (const m of mobsIn(m => (m.orbT || 0) < G.t && hyp(m.x - ox, m.y - oy) < .6 + m.r)) { m.orbT = G.t + .5; G.fx.push({ k: 'ehit', e: 'bolt', x: m.x, y: m.y, z: 4, t: 0, life: .3 }); s3hit(a, m, 1, { kb: 2.6, fx: P.x, fy: P.y }); } }
    return 1; }
  if (a.k === 's3rain') { a.tick -= dt; if (a.tick <= 0) { a.tick = .5; for (const m of mobsIn(m => segD(m.x, m.y, a.x, a.y, a.x1, a.y1) < .9 + m.r)) { m.slow = Math.max(m.slow || 0, 1.2); s3hit(a, m, 1, { tick: 1 }); } } return 1; }
  if (a.k === 's3cres') { a.x += a.vx * dt; a.y += a.vy * dt; if (Math.random() < .6) G.fx.push({ k: 'slash', x: a.x, y: a.y, dx: a.vx, dy: a.vy, len: 1.2, t: 0, life: .15, s: 1, c: '#dff4ff' });
    for (const m of mobsIn(m => !a.hit.has(m) && hyp(m.x - a.x, m.y - a.y) < 1 + m.r)) { a.hit.add(m); s3hit(a, m, 1, { col: '#dff4ff' }); liftMob(m, 1.1); } return 1; }
  if (a.k === 's3bowl') { const m = a.m; if (m.dead || m.fl) { a.t = a.life; return 1; }
    for (const q of mobsIn(q => !a.hit.has(q) && hyp(q.x - m.x, q.y - m.y) < q.r + m.r + .35)) { a.hit.add(q); G.fx.push({ k: 'ehit', e: 'phys', x: q.x, y: q.y, z: 4, t: 0, life: .3 }); s3hit(a, q, 1, { kb: 4.5, fx: q.x - a.ux, fy: q.y - a.uy }); } return 1; }
  if (a.k === 's3teth') { const L = a.L.filter(m => !m.dead && !m.fl); if (a.fk === 0) for (const m of a.L) if (m.fl && !m.tethF) { m.tethF = 1; TOSS_FIN = 1; try { for (const q of L) { const [ux, uy] = s3n(m.x - q.x, m.y - q.y); knock(q, ux, uy, 6); G.fx.push({ k: 'zap', x: q.x, y: q.y, x2: m.x, y2: m.y, t: 0, life: .3, c: '#b080ff' }); } } finally { TOSS_FIN = 0; } }
    if (!L.length) { a.t = a.life; return 1; } let cx = 0, cy = 0; for (const m of L) { cx += m.x; cy += m.y; } a.x = cx / L.length; a.y = cy / L.length;
    if (a.t + dt >= a.life && !a.done) { a.done = 1; for (const m of L) { m.teth = null; if (!m.D.big) { const [ux, uy] = s3n(a.x - m.x, a.y - m.y), d = hyp(a.x - m.x, a.y - m.y); m.kx += ux * Math.min(6, d * 3); m.ky += uy * Math.min(6, d * 3); } }
      later(.25, () => { G.fx.push({ k: 'ring', x: a.x, y: a.y, r: 1.6, t: 0, life: .35, c: '#c8a0ff' }); G.shake = Math.max(G.shake, 5); for (const m of L) if (!m.dead) s3hit(a, m, 1.5, { stun: .6 }); }); }
    return 1; }
  if (a.k === 's3reel') { const m = a.m; if (m.dead || m.fl) { a.t = a.life; return 1; } const k = Math.min(1, a.t / a.life), tx = P.x + a.fx * a.gap, ty = P.y + a.fy * a.gap; move(m, lerp(a.ox, tx, k) - m.x, lerp(a.oy, ty, k) - m.y);
    if (a.t + dt >= a.life && !a.done) { a.done = 1; m.stun = Math.max(m.stun || 0, .4);
      if (a.fk === 0) { G.fx.push({ k: 'slash', x: P.x, y: P.y, dx: -a.fx, dy: -a.fy, len: 1.8, t: 0, life: .25, s: 0, c: '#f0e0b0' }); if (canAt(m, P.x - a.fx * .9, P.y - a.fy * .9)) { m.x = P.x - a.fx * .9; m.y = P.y - a.fy * .9; } m.stun = 0; TOSS_FIN = 1; try { s3hit(a, m, .8, { kb: 6.5, fx: P.x, fy: P.y, tick: 1 }); } finally { TOSS_FIN = 0; } } }
    return 1; }
  if (a.k === 's3spring') { if (a.rec > 0) { a.rec -= dt; return 1; } a.arm -= dt; if (a.arm > 0) return 1; const m = G.mobs.find(m => !m.dead && !m.fl && !liftOn(m) && hyp(m.x - a.x, m.y - a.y) < .7 + m.r); if (!m) return 1;
    G.fx.push({ k: 'ring', x: a.x, y: a.y, r: 1.6, t: 0, life: .35, c: '#c6e07a' }, { k: 'snap', x: a.x, y: a.y, t: 0, life: .4 }); sfx('block');
    for (const q of mobsIn(q => hyp(q.x - a.x, q.y - a.y) < 1.6 + q.r)) { s3hit(a, q, q === m ? 1 : .6, {}); liftMob(q, 1.2);
      if (a.fk === 0 && !q.D.big) later(.55, () => { if (q.dead || q.fl) return; q.liftT = 0; q.stun = 0; TOSS_FIN = 1; try { knock(q, a.fx, a.fy, 6); } finally { TOSS_FIN = 0; } G.fx.push({ k: 'gust', x: q.x, y: q.y, dx: a.fx, dy: a.fy, r: 1.4, arc: 1, t: 0, life: .3 }); }); }
    if (--a.n <= 0) a.t = a.life; else a.rec = 1.2; return 1; }
  if (a.k === 's3lure') { for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < 6.5)) { const d = hyp(a.x - m.x, a.y - m.y); if (d > .9) move(m, (a.x - m.x) / d * dt * (m.D.big ? 1.2 : 2.6), (a.y - m.y) / d * dt * (m.D.big ? 1.2 : 2.6)); }
    if (Math.random() < .2) G.parts.push({ k: 'puff', x: a.x, y: a.y, z: 10, vx: rnd(-1, 1), vy: rnd(-1, 1), vz: 60, t: 0, life: .6, c: '#f0c8b0', s: 3, rot: 0 });
    if (a.t + dt >= a.life && !a.done) { a.done = 1; const R = a.fk === 0 ? 2.6 : 1.9; G.fx.push({ k: 'ring', x: a.x, y: a.y, r: R, t: 0, life: .4, c: '#ffb090' }, { k: 'ehit', e: 'phys', x: a.x, y: a.y, z: 4, big: a.fk === 0, t: 0, life: .4 }); G.shake = Math.max(G.shake, a.fk === 0 ? 8 : 4); sfx('slam');
      for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < R + m.r)) s3hit(a, m, a.fk === 0 ? 1.6 : 1.1, a.fk === 0 ? { kb: 6.5, fx: a.x, fy: a.y } : { stun: .6 }); }
    return 1; }
  if (a.k === 's3suck') { for (const m of mobsIn(m => !m.D.big && hyp(m.x - a.x, m.y - a.y) < a.r + m.r)) { const d = hyp(a.x - m.x, a.y - m.y); if (d > .3) move(m, (a.x - m.x) / d * Math.min(d, 6 * dt), (a.y - m.y) / d * Math.min(d, 6 * dt)); }
    if (a.t + dt >= a.life && !a.done) { a.done = 1; sfx('bell'); G.shake = Math.max(G.shake, 5); G.fx.push({ k: 'wave', x: a.x, y: a.y, r: 2, t: 0, life: .5 });
      if (a.fk === 0) { s3area({ k: 'bigbell', x: a.x, y: a.y, life: 2.2, sk: a.sk }); }
      for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < (a.fk === 1 ? 2.4 : 1.8) + m.r)) s3hit(a, m, a.fk === 1 ? 1.3 : 1, a.fk === 1 ? { kb: 7, fx: a.x, fy: a.y } : a.fk === 0 ? { stun: 2 } : { kb: 1, fx: a.x, fy: a.y }); }
    return 1; }
  if (a.k === 's3line') { const E = a.E; if (E.t >= E.life) { a.t = a.life; return 1; } a.tick -= dt; if (a.tick <= 0) { a.tick = .4; G.fx.push({ k: 'zap', x: E.x, y: E.y, x2: P.x, y2: P.y, t: 0, life: .3, c: '#c9a8ff' });
      for (const m of mobsIn(m => segD(m.x, m.y, E.x, E.y, P.x, P.y) < .6 + m.r)) s3hit(a, m, 1, { tick: 1, kb: .8 }); } return 1; }
  if (a.k === 's3stake') { if (a.fk === 1) for (const m of mobsIn(m => !m.D.big && hyp(m.x - a.x, m.y - a.y) < 3.6)) { const d = hyp(a.x - m.x, a.y - m.y); if (d > .8) move(m, (a.x - m.x) / d * dt * 1.6, (a.y - m.y) / d * dt * 1.6); }
    if (a.ring > 0) { a.ring -= dt; if (a.ring <= 0) { G.fx.push({ k: 'bellw', x: a.x, y: a.y, r: a.r, t: 0, life: .4, c: '#ffffff' }); sfx('bell');
      for (const m of mobsIn(m => hyp(m.x - a.x, m.y - a.y) < a.r + m.r)) s3hit(a, m, 1, { stun: m.D.big ? .3 : .8 }); } }
    return 1; }
  return 1; }

/* 바닥 그림(창·벽·기둥·구슬·판·미끼·말뚝·사슬) */
function sk3Ground() { for (const a of G.areas) { if (a.t < 0 || !a.k || !a.k.startsWith('s3')) continue; const [ax, ay] = iso(a.x, a.y), al = Math.max(0, Math.min(1, a.t * 5, (a.life - a.t) * 3)); x.save(); x.globalAlpha = al;
  if (a.k === 's3spear') { x.strokeStyle = '#8a6a44'; x.lineWidth = 3; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax - 4, ay - 34); x.stroke(); x.fillStyle = '#e8eef4'; x.beginPath(); x.moveTo(ax - 4, ay - 34); x.lineTo(ax - 8, ay - 44); x.lineTo(ax, ay - 41); x.fill(); if (a.fk === 1) { x.strokeStyle = `rgba(255,230,100,${.4 + Math.sin(G.t * 20) * .3})`; x.lineWidth = 1.5; ELL(ax, ay, 3.6); x.stroke(); } }
  else if (a.k === 's3surf' && a.solo) { x.fillStyle = '#c8a060'; x.strokeStyle = '#6a4a2a'; x.lineWidth = 2; x.beginPath(); x.ellipse(ax, ay - 8, 14, 9, 0, 0, TAU); x.fill(); x.stroke(); }
  else if (a.k === 's3wall') { x.strokeStyle = 'rgba(220,244,255,.85)'; x.lineWidth = 4; x.setLineDash([8, 5]); x.lineDashOffset = -G.t * 40;
    if (a.ring) { ELL(ax, ay, a.r); x.stroke(); } else { const [p1x, p1y] = iso(a.x - a.ny * a.half, a.y + a.nx * a.half), [p2x, p2y] = iso(a.x + a.ny * a.half, a.y - a.nx * a.half); for (let h = 0; h < 3; h++) { x.globalAlpha = al * (1 - h * .3); x.beginPath(); x.moveTo(p1x, p1y - h * 12); x.lineTo(p2x, p2y - h * 12); x.stroke(); } } x.setLineDash([]); }
  else if (a.k === 's3draft') { const p = a.arm > 0 ? .3 : .6; x.fillStyle = `rgba(220,244,255,${p * .35})`; ELL(ax, ay, a.r); x.fill(); x.strokeStyle = `rgba(255,255,255,${p})`; x.lineWidth = 2; for (let h = 0; h < 4; h++) { x.beginPath(); x.ellipse(ax, ay - h * 16 - (G.t * 40 % 16), a.r * TW * .7 * (1 - h * .12), a.r * TH * .7 * (1 - h * .12), 0, 0, TAU); x.stroke(); } }
  else if (a.k === 's3orb') { const dot = (ox, oy, R) => { const [sx, sy] = iso(ox, oy); x.fillStyle = 'rgba(255,240,140,.95)'; x.shadowColor = '#ffe066'; x.shadowBlur = 12; x.beginPath(); x.arc(sx, sy - 26, R, 0, TAU); x.fill(); x.shadowBlur = 0; };
    if (a.big) dot(a.x, a.y, 14 + Math.sin(G.t * 12) * 2); else if (a.fk === 0) { for (let j = 0; j < a.n; j++) { const an = G.t * 3 + j / 5 * TAU; dot(G.P.x + Math.cos(an) * .7, G.P.y + Math.sin(an) * .7, 5); } } else for (let j = 0; j < a.n; j++) { const an = a.ang + j / a.n * TAU; dot(G.P.x + Math.cos(an) * 1.7, G.P.y + Math.sin(an) * 1.7, 7); } }
  else if (a.k === 's3rain') { const [bx, by] = iso(a.x1, a.y1); x.strokeStyle = 'rgba(200,220,240,.55)'; x.lineWidth = 10; x.lineCap = 'round'; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); }
  else if (a.k === 's3teth') { x.strokeStyle = 'rgba(120,70,200,.85)'; x.lineWidth = 2.5; for (const m of a.L) { if (m.dead) continue; const [mx, my] = iso(m.x, m.y); x.beginPath(); x.moveTo(ax, ay - 10); x.lineTo(mx, my - 14 - liftZ(m)); x.stroke(); } x.fillStyle = 'rgba(80,40,140,.6)'; x.beginPath(); x.arc(ax, ay - 10, 5, 0, TAU); x.fill(); }
  else if (a.k === 's3reel') { const [mx, my] = iso(a.m.x, a.m.y), [px, py] = iso(G.P.x, G.P.y); x.strokeStyle = '#c8b080'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py - 20); x.lineTo(mx, my - 16); x.stroke(); }
  else if (a.k === 's3spring') { const on = a.arm <= 0 && !(a.rec > 0); x.fillStyle = 'rgba(70,90,40,.6)'; x.beginPath(); x.ellipse(ax, ay, 15, 7.5, 0, 0, TAU); x.fill(); x.strokeStyle = on ? '#c6e07a' : '#889'; x.lineWidth = 2; for (let h = 0; h < 3; h++) { x.beginPath(); x.ellipse(ax, ay - h * 3, 11 - h * 2, 5.5 - h, 0, 0, TAU); x.stroke(); }
    if (a.fk === 0) { const [tx, ty] = iso(a.x + a.fx * .9, a.y + a.fy * .9); x.beginPath(); x.moveTo(ax, ay); x.lineTo(tx, ty); x.stroke(); } }
  else if (a.k === 's3lure') { x.fillStyle = '#b05040'; x.beginPath(); x.ellipse(ax, ay - 5, 7, 5, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,170,140,.5)'; x.lineWidth = 1.5; x.setLineDash([4, 6]); ELL(ax, ay, 2 + Math.sin(G.t * 4) * .3); x.stroke(); x.setLineDash([]); }
  else if (a.k === 's3suck') { x.strokeStyle = 'rgba(184,160,255,.7)'; x.lineWidth = 2; for (let h = 0; h < 3; h++) { const k = 1 - ((a.t * 2 + h / 3) % 1); ELL(ax, ay, a.r * k); x.stroke(); } }
  else if (a.k === 's3stake') { x.strokeStyle = '#5a5a6a'; x.lineWidth = 4; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax, ay - 26); x.stroke(); x.fillStyle = '#c8c8d8'; x.beginPath(); x.arc(ax, ay - 27, 4, 0, TAU); x.fill(); x.strokeStyle = 'rgba(232,208,255,.45)'; x.lineWidth = 1.2; x.setLineDash([3, 5]); ELL(ax, ay, a.r); x.stroke(); x.setLineDash([]); }
  x.restore(); } }
/* 스킬 그림(그림 칸이 없어 선으로 그림 — 5-draw drawSkillIcon이 부름) */
function s3Icon(g, id, cx, cy, r, L) { const C = (a, b, rr, f) => { g.beginPath(); g.arc(a, b, rr, 0, TAU); f ? g.fill() : g.stroke(); }, A = (x1, y1, x2, y2) => { L(x1, y1, x2, y2); const an = Math.atan2(y2 - y1, x2 - x1); g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - Math.cos(an - .5) * r * .4, y2 - Math.sin(an - .5) * r * .4); g.lineTo(x2 - Math.cos(an + .5) * r * .4, y2 - Math.sin(an + .5) * r * .4); g.closePath(); g.fill(); };
  switch (id) {
    case 'thspear': A(cx - r, cy + r, cx + r * .7, cy - r * .7); g.beginPath(); g.moveTo(cx + r * .9, cy - r * 1.3); g.lineTo(cx + r * .3, cy - r * .3); g.lineTo(cx + r * .8, cy - r * .3); g.lineTo(cx + r * .2, cy + r * .6); g.stroke(); break;
    case 'shsurf': g.beginPath(); g.ellipse(cx + r * .2, cy, r * .7, r * .9, 0, 0, TAU); g.fill(); for (let i = 0; i < 3; i++) L(cx - r * 1.2, cy - r * .5 + i * r * .5, cx - r * .6, cy - r * .5 + i * r * .5); break;
    case 'rampart': for (let i = 0; i < 3; i++) L(cx - r * .7 + i * r * .7, cy - r, cx - r * .7 + i * r * .7, cy + r); A(cx - r * .2, cy + r * 1.1, cx - r * .2, cy + r * .2); break;
    case 'updraft': for (let i = 0; i < 3; i++) A(cx - r * .8 + i * r * .8, cy + r, cx - r * .8 + i * r * .8, cy - r * .9 + (i % 2) * r * .3); break;
    case 'orbs': g.lineWidth *= .6; C(cx, cy, r * .9); g.lineWidth /= .6; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU - .4; C(cx + Math.cos(a) * r * .9, cy + Math.sin(a) * r * .9, r * .3, 1); } break;
    case 'cloudstep': g.beginPath(); g.arc(cx - r * .45, cy + r * .4, r * .4, 0, TAU); g.arc(cx + r * .1, cy + r * .2, r * .5, 0, TAU); g.arc(cx + r * .6, cy + r * .45, r * .35, 0, TAU); g.fill(); A(cx - r, cy - r * .3, cx + r * 1.1, cy - r * .9); break;
    case 'upcut': g.beginPath(); g.arc(cx + r * .3, cy + r * .3, r * 1.1, Math.PI * .9, Math.PI * 1.6); g.stroke(); A(cx, cy + r * .6, cx, cy - r * 1.1); break;
    case 'kick': L(cx + r * .6, cy - r * 1.1, cx + r * .6, cy + r * 1.1); g.beginPath(); g.moveTo(cx - r * 1.1, cy - r * .2); g.lineTo(cx - r * .2, cy - r * .2); g.lineTo(cx - r * .2, cy + r * .4); g.lineTo(cx - r * 1.1, cy + r * .4); g.closePath(); g.fill(); A(cx, cy + r * .1, cx + r * 1.2, cy + r * .1); break;
    case 'tether': g.lineWidth *= .8; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(cx - r * .8 + i * r * .8, cy + (i - 1) * r * .3, r * .42, r * .26, -.4, 0, TAU); g.stroke(); } break;
    case 'hook': g.beginPath(); g.moveTo(cx - r * 1.1, cy - r); g.lineTo(cx + r * .3, cy - r * .1); g.stroke(); g.beginPath(); g.arc(cx + r * .3, cy + r * .4, r * .5, -Math.PI / 2, Math.PI * .9); g.stroke(); break;
    case 'spring': g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(cx + (i % 2 ? r * .6 : -r * .6), cy + r * .9 - i * r * .3); g.stroke(); A(cx, cy - r * .9, cx, cy - r * 1.4); break;
    case 'lure': C(cx - r * .3, cy - r * .2, r * .6, 1); L(cx + r * .1, cy + r * .2, cx + r * .9, cy + r * 1); C(cx + r, cy + r * .9, r * .18, 1); break;
    case 'pullbell': g.beginPath(); g.moveTo(cx - r * .5, cy + r * .3); g.quadraticCurveTo(cx - r * .4, cy - r * .6, cx, cy - r * .7); g.quadraticCurveTo(cx + r * .4, cy - r * .6, cx + r * .5, cy + r * .3); g.closePath(); g.fill(); A(cx - r * 1.3, cy + r * .9, cx - r * .6, cy + r * .5); A(cx + r * 1.3, cy + r * .9, cx + r * .6, cy + r * .5); break;
    case 'eleap': g.globalAlpha = .5; C(cx - r * .8, cy + r * .2, r * .35, 1); g.globalAlpha = 1; C(cx + r * .8, cy - r * .2, r * .35, 1); g.setLineDash([r * .25, r * .2]); A(cx - r * .4, cy + r * .1, cx + r * .4, cy - r * .1); g.setLineDash([]); break;
    case 'stake': L(cx, cy - r * 1.1, cx, cy + r * .9); g.lineWidth *= .6; for (let i = 1; i < 3; i++) { g.beginPath(); g.ellipse(cx, cy + r * .9, r * .5 * i, r * .22 * i, 0, 0, TAU); g.stroke(); } break;
  } }
/* 휴대폰(낮은 화면) 스킬 창: 갈래 칸 안을 [스킬 | 그 스킬 뒤 트리 칸] 두 열로 놓아 셋째 스킬이 들어가도 세로가 덜 늘게. 글씨 크기는 그대로, 왼쪽 열을 넓힘 */
const SK3CSS = '@media (min-width:641px){.sk-fit .sk-skw{grid-template-columns:1.9fr 1fr}}@media (max-height:560px){.sk-fit .sk-skw{grid-template-columns:2.5fr 1fr}.sk-skw .sk-br>.sk-s{padding:2px 3px;gap:4px}.sk-skw .sk-br>.sk-s b{white-space:normal;word-break:keep-all;overflow-wrap:anywhere;hyphens:auto;display:inline-block;line-height:1.15}'
  + '.sk-skw .sk-br{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,max-content);column-gap:3px;row-gap:2px;align-items:center;padding:3px 4px}.sk-skw .sk-br>h4{grid-column:1/-1;margin:0 0 2px}'
  + '.sk-skw .sk-br>.sk-s{grid-column:1}.sk-skw .sk-br>.sk-tr{grid-column:2;flex-direction:column;height:auto;width:auto;gap:2px;margin:0;padding:0}'
  + '.sk-skw .sk-br>.sk-tr>.sk-tn{display:flex;gap:4px;align-items:baseline;justify-content:space-between;padding:2px 5px;flex:none}.sk-skw .sk-br>.sk-tn.cap{grid-column:2;margin:0;max-width:6.5em;padding:2px 4px}}';

/* ---------- 이번 주 어둠 굴 (12/7 6→7 평가 '주마다 바뀌는 굴 + 순위', r16 '내 레벨 근처에서 시작 · 규칙 하나 · 창에 순위') ----------
   주마다(KST 월요일) 모두 같은 굴: 같은 땅(4~7장 가운데 하나), 같은 저주 2~3개, 같은 규칙 하나(WK_RULE), 같은 지형, 같은 깊이 사다리.
   r16: 사다리는 캐릭터 레벨 근처에서 시작 — 깊이 1 적 레벨 = max(8, 들어갈 때 레벨−5), 깊이마다 +3(최대 99), 생명력 ×1.13^(d-1), 피해 ×1.07^(d-1).
   난이도와 상관없이 모두 보통 난이도 수치(dT). 점수 = 이번 주 가장 깊이 깬 깊이, 같으면 그 판에 걸린 시간(플레이 시간, 짧을수록 위), 그것도 같으면 먼저 깬 사람.
   깊이마다 이번 주 첫 클리어에만 굴지기 보상 + 장비 하나 더, 5깊이마다 전해진 장비. 다시 깨면 장비 하나만(되풀이 사냥터가 되지 않게). 같은 깊이를 더 빨리 깨면 시간만 고쳐 적는다.
   기록: P.flags.dgW = { wk, best, at, t(그 판 걸린 초), lv(그때 레벨) }, 판 시작: P.flags.dgWr = { wk, t0(P.play), b(깊이 1 레벨) } → 서버 순위 sky_rank.wk / wk_t(functions/api/skyrank.js).
   웹 체험판: 보통 굴처럼 4~7장 땅을 빌려 오지만 굴 안(8번 자리)만 쓰고, 나오면 들어간 장(1~2장)으로 돌아가요 → 체험판에서도 됨(4zj-demo.js 문구). */
const WK_MAX = 40;
const wkBase = lv => Math.max(8, (lv || 1) - 5);
const wkLv = (d, b) => Math.min(99, (b || 8) + (d - 1) * 3), wkHp = d => Math.pow(1.13, d - 1), wkDm = d => Math.pow(1.07, d - 1);
/* 이번 주 규칙: 숫자가 아니라 노는 법을 바꾼다. [그림, 이름, 설명, 색] */
const WK_RULE = {
  tossheal: ['🌪', '날리면 낫는 굴', '섬 밖으로 날린 적 하나마다 생명력이 8% 차요', '#9fe4ff'],
  dry: ['🍂', '마른 굴', '민들레 차를 마실 수 없어요. 대신 적을 쓰러뜨릴 때마다 생명력이 2% 차요', '#e0a860'],
  giant: ['🗿', '거인 정예', '정예는 모두 거인이에요. 크고 두 배로 질기며 밀리지도 날아가지도 않아요', '#ff8a8a'],
  free: ['🍃', '공짜 바람', '기술에 바람이 들지 않아요. 대신 다시 쓰기 시간이 1.5배예요', '#9fe8a0'] };
let WKS = null;
function wkH(wk) { let h = 2166136261; for (const c of 'dgw' + wk) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
function wkSpec(wk) { wk = wk || twWk(); if (WKS && WKS.wk === wk) return WKS; const h = wkH(wk);
  const K = Object.keys(DG_CU), cu = [], n = 2 + (h >>> 5) % 2; let r = h;
  while (cu.length < n) { r = (Math.imul(r ^ (r >>> 13), 1103515245) + 12345) >>> 0; const k = K[(r >>> 8) % K.length]; if (!cu.includes(k)) cu.push(k); }
  const RK = Object.keys(WK_RULE), ri = ((Math.round((Date.parse(wk) - Date.UTC(1970, 0, 5)) / 6048e5) % RK.length) + RK.length) % RK.length; /* 규칙은 주마다 차례로 돌아요(같은 규칙이 두 주 잇달아 나오지 않게) */
  return (WKS = { wk, src: 4 + h % 4, seed: h % 1e9, cu, rule: RK[ri] }); }
const wkOn = () => dgOn() && !!G.P.roam.wk;
const wkRule = k => wkOn() && wkSpec(G.P.roam.wk).rule === k;
function wkWeek(P) { const W = P.flags.dgW; return W && W.wk === twWk() ? W : { wk: twWk(), best: 0, at: 0 }; }
const wkTop = P => Math.min(WK_MAX, wkWeek(P).best + 1);
const wkT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/* 어디서 들어가나: 1~7장이면 그 장, 떠도는 섬이면 왔던 장. 굴·탑 안에서는 못 들어감(0) */
function wkFrom() { const P = G.P, ch = G.Wd.ch; if (ch !== 8) return ch; if (P.roam && P.roam.tw) return 0; return (P.roam && P.roam.from) || 1; }
let WKDEP = 0;
function wkStart(dd) { const P = G.P, from = wkFrom(); dd = Math.max(1, Math.min(wkTop(P), dd || wkTop(P))); if (!from || P.dead) return; const S = wkSpec(), b = wkBase(P.lv);
  sfx('lvl'); WKDEP = 0; P.flags.dgWr = { wk: S.wk, t0: P.play, b }; dgGo(1, wkLv(dd, b), from, S.cu.slice(), dd, S.wk);
  WKBAN = .01; }
/* 들어간 뒤 화면이 밝아지면 규칙 띠(게임 시간으로 셈, spTick 에서 부름) */
let WKBAN = 0;
function wkTick(dt) { if (!WKBAN) return; if (!wkOn()) { if (G.Wd.ch !== 8) return; WKBAN = 0; return; } if (G.trans || G.cut && G.cut.t < 1.15) return; if ((WKBAN += dt) < .2) return; WKBAN = 0;
  const R = WK_RULE[wkSpec(G.P.roam.wk).rule]; G.cut = { s: `이번 주 규칙 · ${R[0]} ${R[1]}`, c: R[3], t: 0, boss: 1 }; say(R[2], R[3]); if (G.tw && !G.tw.w) G.tw.wait = Math.max(G.tw.wait || 0, 1.6); /* 첫 물결 띠가 규칙 띠를 덮지 않게 */ }
/* 규칙 고리(다른 파일에서 한 줄로 부름) */
function wkMob(m) { if (wkRule('giant') && m.elite) { m.gk = 1.45; m.hp = m.mhp = Math.round(m.mhp * 2); m.kbimm = 1; m.r *= 1.2; } }
function wkKill() { const P = G.P; if (wkRule('dry') && !P.dead) P.hp = Math.min(P.mhp, P.hp + P.mhp * .02); }
function wkToss() { const P = G.P; if (!wkRule('tossheal') || P.dead) return; P.hp = Math.min(P.mhp, P.hp + P.mhp * .08); G.fx.push({ k: 'aura', x: P.x, y: P.y, t: 0, life: .45, c: '#9fe4ff' }); }
const wkTag = () => { const R = WK_RULE[wkSpec(G.P.roam.wk).rule]; return `${R[0]} ${R[1]} · `; };
const wkNoPot = g => g === 'pot' && wkRule('dry');
/* 굴지기를 쓰러뜨렸을 때(dgClear 3층) */
function wkClear(R, dd, lv, fb, nc, put) { const P = G.P, W = wkWeek(P), cur = R.wk === W.wk, first = cur && dd > W.best, Wr = P.flags.dgWr, t = Wr && Wr.wk === R.wk ? Math.max(1, Math.round(P.play - Wr.t0)) : 0;
  P.flags.dgN = (P.flags.dgN || 0) + 1; DGDEP = 0;
  if (!cur) { put(rollDrop(lv + 1, P.find + 150 + fb, P.cls)); say('주가 바뀌어서 이번 판은 이번 주 기록에 들지 않아요. 보랏빛 기둥으로 나가요', '#c9a8ff'); return; }
  if (!first) { put(rollDrop(lv + 1, P.find + 150 + fb, P.cls));
    if (dd === W.best && t && (!W.t || t < W.t)) { W.t = t; W.lv = P.lv; W.at = Date.now(); P.flags.dgW = W; wkrLoad(1); G.cut = { s: `깊이 ${dd} 새 기록 ${wkT(t)}`, c: '#ffd166', t: 0, boss: 1 }; say(`깊이 ${dd}를 더 빨리 깼어요(${wkT(t)}) · 같은 깊이에서는 빠른 시간이 위예요`, '#ffd166'); return; }
    say(`이번 주 굴 깊이 ${dd}를 다시 깼어요 · 큰 보상은 깊이마다 이번 주 한 번 · 다음 기록 깊이 ${wkTop(P)}`, '#c9a8ff'); return; }
  W.best = dd; W.t = t || 0; W.lv = P.lv; W.at = Date.now(); P.flags.dgW = W; wkrLoad(1);
  dgLoot(dd, nc, lv, fb, put); put(dgPrize(lv + 1, P, fb + 60));
  if (dd % 5 === 0) { let u = null; for (let i = 0; i < 400 && !u; i++) { const d = rollDrop(lv + 1, P.find + 2000, P.cls); if (d && d.u) u = d; } if (u) put(u); }
  G.cut = { s: `이번 주 굴 깊이 ${dd} 첫 클리어!`, c: '#ffd166', t: 0, boss: 1 };
  say(`이번 주 굴 깊이 ${dd} 첫 클리어! 굴지기 보상에 장비 하나 더${dd % 5 === 0 ? ', 전해진 장비까지' : ''}. 보랏빛 기둥으로 나가요`, '#ffd166'); }
/* 순위: 이번 주 상위 30을 3분에 한 번만 받아 둔다(서버가 안 되면 조용히 넘어감) */
const WKR = { at: 0, wk: '', v: null };
function wkrLoad(force) { if (!force && Date.now() - WKR.at < 180e3 || location.protocol === 'file:') return; WKR.at = Date.now();
  try { fetch('/api/skyrank?k=wk&d=0&lang=all').then(r => r.json()).then(j => { WKR.v = (j.list || []).map(r => ({ nick: String(r.nick || ''), cls: r.cls, v: +r.v || 0, t: +r.t || 0 })); WKR.wk = twWk(); if (PANEL === 'dgw') render(); }).catch(() => {}); } catch (e) {} }
/* 내 자리: 목록에서 내 줄(같은 이름·직업)은 빼고 내 기록으로 센다 */
function wkPos(P) { const W = wkWeek(P), L = WKR.v; if (!W.best || !L || WKR.wk !== twWk()) return null; let me = ''; try { me = localStorage.getItem('nr_nick') || ''; } catch (e) {}
  const mt = W.t || 1e9, oth = L.filter(r => !(r.nick === me && r.cls === P.cls)), up = oth.filter(r => r.v > W.best || r.v === W.best && (r.t || 1e9) < mt);
  return { n: up.length + 1, out: oth.length >= 30 && up.length >= oth.length, same: up.find(r => r.v <= W.best), near: up[up.length - 1] }; }
function wkHint(P) { const W = wkWeek(P); if (!W.best) return ''; const q = wkPos(P); if (!q) return '';
  if (q.n === 1) return '이번 주 1위';
  if (q.out) return `30위 밖 · 깊이 ${q.near.v + 1}면 30위 안`;
  if (q.same) return `${q.n}위 · 한 깊이 더 가면 ${esc(q.same.nick)} 추월`;
  return `${q.n}위 · 깊이 ${q.near.v + 1}면 ${esc(q.near.nick)} 추월`; }
const wkCuN = S => S.cu.map(k => DG_CU[k][0]).join(' · ');
const wkBestTxt = W => W.best ? `깊이 ${W.best}` : '아직 못 깼어요';
/* 다른 창에 끼워 넣는 한 줄(어둠 굴 입구 · 바람개비 표지 · 여정) */
function wkRow() { const P = G.P, S = wkSpec(), W = wkWeek(P), R = WK_RULE[S.rule]; wkrLoad(); const hn = W.best ? wkHint(P) : '';
  return `<div class="sk-row" style="border-top:1px solid rgba(201,168,255,.35);margin-top:6px;padding-top:6px"><div class="f"><b style="color:#c9a8ff">🕳 ${'이번 주 굴'}</b> <small>${CHX[S.src].n} · ${R[0]} ${R[1]}</small><br><small>${'이번 주 최고'} ${wkBestTxt(W)}${W.t ? ' · ' + wkT(W.t) : ''}${hn ? ' · ' + hn : ''}</small></div><button class="sk-b g" data-a="dgw">${'보기'}</button></div>`; }
/* 땅 띠: 장 색 + 장 우두머리 그림(ci_) + 저주 칩 */
const WK_CI = { boom: '💥', elite: '👑', fury: '😡', swift: '💨', many: '👥' };
function wkBanner(S) { const C = CHX[S.src], tn = C.tint || ['rgba(40,20,60,.6)', 'rgba(200,160,255,.5)'], bc = (C.boss && C.boss.col) || '#c9a8ff', k = JR_B[S.src];
  const chip = c => `<span title="${DG_CU[c][1]}" style="display:inline-block;white-space:nowrap;margin:2px 3px 0 0;padding:1px 7px;border-radius:999px;background:rgba(20,10,30,.6);border:1px solid #e0c8ff;color:#f0e4ff;font:700 11px system-ui">${WK_CI[c] || '☠'} ${DG_CU[c][0]}</span>`;
  return `<div style="display:flex;gap:8px;align-items:center;padding:5px 8px;border-radius:10px;background:linear-gradient(90deg,${tn[0]},rgba(30,16,40,.88) 55%,${tn[1]});border:1px solid ${bc}">`
    + `<img src="${IMG}ci_${k}.webp?v=44c0d2b5" alt="" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid ${bc};flex:none;background:#2a2018">`
    + `<div style="min-width:0;flex:1"><b style="color:#fff;font-size:14px;text-shadow:0 1px 2px #000">${C.n}</b><br>${S.cu.map(chip).join('')}</div></div>`; }
/* 이번 주 굴 창(휴대폰 844×390 한 화면) */
function wkHtml(X) { const P = G.P, S = wkSpec(), W = wkWeek(P), top = wkTop(P), RU = WK_RULE[S.rule]; wkrLoad(); WKDEP = Math.max(1, Math.min(top, WKDEP || top)); const dd = WKDEP, b = wkBase(P.lv), L = wkLv(dd, b), from = wkFrom();
  const hint = wkHint(P), pc = pcode(), cl = RKCLS();
  let h = `<div class="sk-bx sk-fit" style="max-width:780px">${X}<h3>🕳 ${'이번 주 어둠 굴'} <small style="font-size:12px;color:#8a7458">${'월요일마다 바뀌어요 · 모두 같은 굴'}</small></h3>`;
  h += `<div class="sk-two" style="grid-template-columns:1.1fr 1fr;gap:10px"><div>${wkBanner(S)}`;
  h += `<div style="margin:5px 0;padding:4px 8px;border-radius:8px;border:1px solid ${RU[3]};background:rgba(0,0,0,.28);font-size:12px;line-height:1.35"><b style="color:${RU[3]}">${RU[0]} ${'이번 주 규칙'} · ${RU[1]}</b><br><span style="color:#e8dcc8">${RU[2]}</span></div>`;
  h += `<div class="sk-row" style="flex-wrap:nowrap"><div class="f" style="min-width:0"><b style="white-space:nowrap">${`깊이 ${dd}`}</b> <small style="white-space:nowrap;color:#8a7458">/ ${top}</small><br><small style="white-space:nowrap;color:${P.lv + 2 < L ? '#d0402a' : '#8a7458'}">${`적 Lv ${L}`}</small> <small style="white-space:nowrap;color:${dd > W.best ? '#3a9a5a' : '#8a7458'}">${dd > W.best ? '🎁 ' + '첫 클리어 보상' : '이미 깬 깊이'}</small></div><button class="sk-b" data-a="wkd" data-k="-1">${'얕게'}</button><button class="sk-b" data-a="wkd" data-k="1">${'깊게'}</button></div>`;
  h += `<div class="sk-acts" style="margin-top:2px">${from ? `<button class="sk-b g" data-a="wkin">${`들어가기 · 깊이 ${dd}`}</button>` : `<button class="sk-b" disabled>${'굴·탑 밖에서 들어갈 수 있어요'}</button>`}<button class="sk-b" data-a="rank">🏆</button></div>`;
  h += `<p class="m" style="font-size:11px;margin:2px 0;color:#8a7458">${`깊이 1은 적 Lv ${b}(내 레벨 근처)에서 시작해 깊이마다 +3. 같은 깊이면 빨리 깬 사람이 위.`}</p></div><div>`;
  h += `<div class="sk-card" style="font-size:12.5px;padding:5px 8px;margin:0">${'내 기록'} <b style="color:#b0702a;font-size:15px">${wkBestTxt(W)}</b>${W.t ? ` <small>· ${wkT(W.t)}</small>` : ''}${hint ? `<br><small style="color:#c9a8ff;font-weight:700">${hint}</small>` : ''}${W.best ? '' : `<br><small style="color:#cbb89a">${'깊이 1부터 도전해 보세요'}</small>`}${pc ? '' : `<br><small style="color:#8a7458">${'🏆 순위에서 이름을 정하면 순위에 올라가요'}</small>`}</div>`;
  const Lr = WKR.v && WKR.wk === twWk() ? WKR.v.slice(0, 10) : null; let me = ''; try { me = localStorage.getItem('nr_nick') || ''; } catch (e) {}
  h += `<div style="font:800 12px system-ui;color:#e0bb72;margin:4px 0 1px">🏆 ${'이번 주 10위'}</div>`;
  if (!Lr) h += `<p class="m" style="font-size:11.5px;margin:0">${'순위를 불러오는 중…'}</p>`;
  else if (!Lr.length) h += `<p class="m" style="font-size:11.5px;margin:0">${'아직 아무도 못 깼어요. 첫 번째가 되어 보세요!'}</p>`;
  else h += '<div style="font-size:11.5px;line-height:1.45">' + Lr.map((r, i) => { const mine = r.nick === me && r.cls === P.cls;
    return `<div style="display:flex;gap:5px;align-items:baseline;${mine ? 'background:rgba(255,209,102,.2);border-radius:5px;' : ''}"><b style="width:16px;flex:none;text-align:right;color:${i < 3 ? '#d8a800' : '#8a7458'}">${i + 1}</b><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.nick)} <small style="color:#8a7458">${cl[r.cls] || ''}</small></span><b style="white-space:nowrap">${`깊이 ${r.v}`}</b><small style="width:36px;flex:none;text-align:right;color:#8a7458">${r.t ? wkT(r.t) : '—'}</small></div>`; }).join('') + '</div>';
  return h + '</div></div>' + TOAST + '</div>'; }

/* ---------- 날리기 큰 장면 + 날리기 엽서 (r16 시장 평가 '가장 좋은 순간이 HUD 숫자 하나') ----------
   1) 큰 장면: 새 기록·100m 넘게·×3 연속이면 0.25초 멈춤 → 0.8초 느리게(0.3배) → 카메라가 물러나 섬 끝과 구름 바다를 보여 주며
      날아가는 적을 따라감. 적은 1.5배·빙글·엮기 성질(없으면 직업) 색 굵은 꼬리, 구름 바다를 뚫을 때 고리+물보라.
      거리 숫자는 적 옆 한 곳에서만 세어 올라가고(4z6 tossFx), 기록이면 '새 기록 · 오늘 N위' 띠. 그동안 안내·할 일 줄은 숨김.
      작은 날리기는 예전처럼 빠르게.
   2) 엽서: 새 기록이나 150m 넘게 날리면 '엽서' 단추(PC는 P). 꼭대기 순간의 화면(주인공+날아가는 적)에 직업·거리·쓴 엮기·오늘 순위·
      게임 이름을 얹어 한 장으로 만든다. 저장(내려받기)·복사, 마지막 5장은 기기에(localStorage 'sky_pc') 남아 여정 창에서 본다.
      서버 없이 동작(오프라인 OK). 휴대폰·PC, 한국어·영어 같은 규칙. */
const TMO = { m: null, t0: 0, rec: 0, rk: 0, bn: null };
function tossMo() { const m = TMO.m; if (!m) return false;
  if (!G || !m.toss || m.at > 2.05 || performance.now() - TMO.t0 > 8000 || !G.mobs.includes(m)) { TMO.m = null; return false; } return true; }
// tossKill에서 부름: 꼬리 색은 늘 정하고, 조건이 맞으면 큰 장면을 켬
function tmoStart(m, d, best) { const P = G.P, wv = m.wvK && G.t - (m.wvKt || -9) < 2.5 ? m.wvK : '';
  m.tcol = wv && WVC[wv] ? WVC[wv].c : (CLASSES[P.cls] && CLASSES[P.cls].col) || '#dcefff';
  const rec = best > 0 && d > best, on = rec || d >= 100 || TOSS.n >= 3; if (!on || !rec && d <= (TMO.d || 0) && tossMo()) { if (tossMo() && TMO.hud) { m.mo = 1; /* 같이 날아가는 적도 크게·굵은 꼬리 */ const st = TOSS.hud && TOSS.hud.stk; TOSS.hud = TMO.hud; if (st) TMO.hud.stk = st; TOSS.cam = TMO.m; } return false; } /* 큰 장면 중 더 작은 날리기: 장면·도장은 그대로(연속 수만 더함) */
  TMO.m = m; TMO.d = d; TMO.hud = TOSS.hud; TMO.t0 = performance.now(); TMO.rec = rec; m.mo = 1; tdrLoad(); TMO.rk = tdrRank(d);
  const bnOk = rec && performance.now() - (TMO.bnAt || -1e9) > 4000; /* r18 '기록 띠가 오래 남음·띠가 흔한 줄 모양': 진짜 기록일 때만, 한 연속에 한 번, 1.6초 */
  TMO.bn = bnOk ? { d, rk: TMO.rk, t0: performance.now(), m } : null; if (bnOk && TOSS.hud) TOSS.hud.sub = ''; /* '새 기록'은 띠가 말함(도장에는 다음 목표) */
  G.hitstop = Math.max(G.hitstop, .075); /* 멈춤도 느린 시간(0.3배)으로 줄어들어 실제로는 약 0.25초 */ G.slowT = Math.max(G.slowT || 0, 1.05); G.slowK = .3; G.shake = Math.max(G.shake, 8); TOSS.big = true;
  noise(.35, .3, 220, .5); tone(110, .5, 'sine', .14, 55);
  if (rec || d >= 150) PCARD.want = { m, d, c: TOSS.hud ? TOSS.hud.c : '#ffd166', cls: CLASSES[P.cls].name, by: wv && WVC[wv] ? WVC[wv].n : m.tossSk || '', rk: TMO.rk, rec, day: kstDay() };
  return true; }
// 기록 띠: 숫자가 다 세어진 순간 위쪽 가운데에 쾅
const tmoHide = () => { if (TMO.bn && performance.now() - TMO.bn.t0 > 6000) TMO.bn = null; return tossMo() || !!TMO.bn; }; /* 안내·할 일 줄을 숨기는 동안(기록 띠가 끝날 때까지) */
function tmoBanner(cw, ch) { const B = TMO.bn; if (!B) return; const m = B.m; if (m.toss && m.at < tossCE(m) && G.mobs.includes(m)) return;
  const now = performance.now(); if (!B.s0) { B.s0 = now; TMO.bnAt = now; } const k = (now - B.s0) / 1000, D = 1.6; if (k > D) { TMO.bn = null; return; } /* 실제 시간 1.6초(프레임 수로 세면 느린 기기에서 오래 남음) */
  const S = clamp(Math.min(cw, ch * 1.8) / 900, .8, 1.25), bw = Math.min(cw * .62, 400 * S), bh = 58 * S; if (!B.pos) B.pos = tmoBannerPos(cw, ch, S, bw, bh, m); const [bx, y] = B.pos, sc = k < .14 ? 1.45 - k / .14 * .45 : k > D - .12 ? 1 - (k - D + .12) / .12 * .4 : 1, a = Math.min(1, (D - k) * 10); /* 끝은 0.1초 만에 줄며 사라짐(옅은 띠가 남지 않게) */
  x.save(); x.globalAlpha = a; x.translate(bx, y); x.scale(sc, sc); x.lineJoin = 'round';
  { const la = lightW(0, 0, bw, .5 * (1 - k / D)); if (la > .02) { const g = x.createRadialGradient(0, 0, 0, 0, 0, bw * .6); g.addColorStop(0, 'rgba(255,220,120,.9)'); g.addColorStop(1, 'rgba(255,220,120,0)'); x.globalCompositeOperation = 'lighter'; x.globalAlpha = la * a; x.fillStyle = g; x.fillRect(-bw * .6, -bw * .6, bw * 1.2, bw * 1.2); x.globalCompositeOperation = 'source-over'; x.globalAlpha = a; } }
  x.fillStyle = '#b8741a'; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(sd * bw * .42, -bh * .3); x.lineTo(sd * (bw * .5 + 28 * S), -bh * .3); x.lineTo(sd * (bw * .5 + 15 * S), bh * .06); x.lineTo(sd * (bw * .5 + 28 * S), bh * .42); x.lineTo(sd * bw * .42, bh * .42); x.closePath(); x.fill(); } /* 리본 꼬리 */
  x.fillStyle = '#fff6dc'; rr(-bw / 2, -bh / 2, bw, bh, 12 * S); x.fill(); x.lineWidth = 3 * S; x.strokeStyle = '#e0a030'; x.stroke(); x.lineWidth = 1.2 * S; x.strokeStyle = 'rgba(224,160,48,.6)'; rr(-bw / 2 + 5 * S, -bh / 2 + 5 * S, bw - 10 * S, bh - 10 * S, 8 * S); x.stroke();
  x.textBaseline = 'middle'; x.textAlign = 'center'; const tag = '새 기록!'; x.font = `900 ${Math.round(14 * S)}px system-ui`; const tw = x.measureText(tag).width + 24 * S; x.fillStyle = '#ff4f7a'; rr(-tw / 2, -bh / 2 - 14 * S, tw, 25 * S, 12.5 * S); x.fill(); x.lineWidth = 2 * S; x.strokeStyle = '#ffffff'; x.stroke(); x.fillStyle = '#ffffff'; x.fillText(tag, 0, -bh / 2 - 1.5 * S);
  const ns = `${B.d}m`, rs = B.rk ? `오늘 ${B.rk}위` : '', NF = `900 ${Math.round(36 * S)}px system-ui`, RF = `800 ${Math.round(15 * S)}px system-ui`; x.font = NF; const nw = x.measureText(ns).width; x.font = RF; const rw = rs ? x.measureText(rs).width + 20 * S : 0, gap = rs ? 12 * S : 0, x0 = -(nw + gap + rw) / 2, ty = 7 * S;
  x.textAlign = 'left'; x.font = NF; x.lineWidth = 7 * S; x.strokeStyle = '#3a2410'; x.strokeText(ns, x0, ty); x.fillStyle = '#ffc23a'; x.fillText(ns, x0, ty);
  if (rs) { const rx = x0 + nw + gap; x.fillStyle = '#3a2410'; rr(rx, ty - 13 * S, rw, 26 * S, 13 * S); x.fill(); x.font = RF; x.fillStyle = '#ffd166'; x.fillText(rs, rx + 10 * S, ty + 1); }
  for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + k * 1.4 + .3, r = (5 + (i % 2) * 3) * S, px = Math.cos(an) * (bw * .5 + 6 * S), py = Math.sin(an) * (bh * .5 + 12 * S); x.fillStyle = '#fff1b0'; x.strokeStyle = '#b8741a'; x.lineWidth = 1.5; x.beginPath(); for (let j = 0; j < 8; j++) { const rr2 = j % 2 ? r * .3 : r; x.lineTo(px + Math.cos(j / 8 * TAU + k * 3) * rr2, py + Math.sin(j / 8 * TAU + k * 3) * rr2); } x.closePath(); x.fill(); x.stroke(); } /* 반짝이 */
  x.restore(); }
/* r19 '기록 띠가 떨어지는 적을 덮음': 띠 자리는 처음 한 번 고름 — 위·아래·옆 후보 중 주인공 몸과 날아가는 적들(지금 자리 + 앞으로 떨어질 아래쪽 길)을 덮지 않는 첫 자리. 다 겹치면 적과 가장 먼 자리 */
function tmoBannerPos(cw, ch, S, bw, bh, m) { const [hx, hy] = heroScr(cw, ch), e = m && m._scr, ex = e ? e[0] : -1e4, ey = e ? e[1] : -1e4, W = bw + 70 * S, H = bh + 34 * S;
  const top = Math.max(ch * .22, (TOUCH.on ? 62 : 54) * S + 44), low = ch - (TOUCH.on ? 110 : 128) - H / 2, side = ex > cw / 2 ? Math.min(cw / 2, W / 2 + 8) : Math.max(cw / 2, cw - W / 2 - 8), mid = (top + low) / 2; /* 적 반대쪽 화면 끝에 붙인 자리 */
  const C = [[cw / 2, top], [side, top], [side, mid], [cw / 2, low], [side, low], [cw / 2, mid]];
  const hit = ([bx, by], l, t, r, b) => Math.max(0, Math.min(bx + W / 2, r) - Math.max(bx - W / 2, l)) * Math.max(0, Math.min(by + H / 2, b) - Math.max(by - H / 2, t));
  const fly = G.mobs.filter(o => o.toss && o !== m && o._scr && o.at < TOSS_LIFE), cost = c => hit(c, ex - 60 * S, ey - 70 * S, ex + 60 * S, ey + 220 * S) * 3 + fly.reduce((v, o) => v + hit(c, o._scr[0] - 50 * S, o._scr[1] - 60 * S, o._scr[0] + 50 * S, o._scr[1] + 200 * S) * 2, 0) + hit(c, hx - 34 * S, hy - 96 * S, hx + 34 * S, hy + 12 * S) * 3 + (TOSS.ch ? hit(c, hx - 120 * S, hy - 175 * S, hx + 120 * S, hy - 40 * S) : 0); /* 주인공 몸 + 옆 '연속 ×N' */
  let best = C[0], bc = 1e18; for (const c of C) { const v = cost(c); if (v < bc - 1) { bc = v; best = c; } if (!v) break; } return best; }
/* r18 큰 장면 거리 숫자: 작은 짙은 알약 대신 엽서처럼 큰 숫자(거리 색 + 짙은 굵은 테두리 + 'm' 작게 + 위에 '섬 밖으로 날리기'). 화면 좌표로 그려 화면 안·위 메뉴·보스 띠·아래 단추를 피함 */
function tossNumBig(m, sx, sy, sc, n, pop) { const M = x.getTransform(), dp = lay.dpr, cw = lay.cw, ch = lay.ch, Zs = M.a / dp, ex = (M.a * sx + M.e) / dp, ey = (M.d * (sy - 22 * sc) + M.f) / dp, touch = TOUCH.on;
  const F = Math.round((touch ? 46 : 64) * pop), d = m.tossD, col = d >= 200 ? '#ff8ad8' : d >= 140 ? '#ffd166' : d >= 80 ? '#7fd1ff' : '#e8f4ff', ns = String(n), sub = '섬 밖으로 날리기';
  x.save(); x.setTransform(dp, 0, 0, dp, 0, 0); x.lineJoin = 'round'; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  x.font = `900 ${F}px system-ui`; const wn = x.measureText(ns).width; x.font = `900 ${Math.round(F * .55)}px system-ui`; const wu = x.measureText('m').width, W = wn + wu + 4, r = 26 * sc * Zs;
  const [hx0] = heroScr(cw, ch); let side = ex >= hx0 ? (ex + r + 12 + W < cw - 16 ? 1 : -1) : (ex - r - 12 - W > 12 ? -1 : 1), /* r19: 숫자는 주인공 반대쪽(주인공 몸을 덮지 않게) */ X0 = side > 0 ? ex + r + 12 : ex - r - 12 - W; X0 = clamp(X0, 12, cw - 16 - W);
  const top = Math.max(ch * .075 + 50, G.bossBandR ? G.bossBandR[1] + 6 : 0) + F * .95, bot = ch - (touch ? 104 : 118); let Y = clamp(ey + F * .35, top, Math.max(top, bot)); /* 글자 밑줄 기준 */
  const T2 = (s, X, Y, f, lw, c) => { x.font = f; x.lineWidth = lw; x.strokeStyle = 'rgba(18,12,34,.92)'; x.strokeText(s, X, Y); x.fillStyle = c; x.fillText(s, X, Y); };
  x.globalAlpha = .45; x.fillStyle = '#120c22'; x.font = `900 ${F}px system-ui`; x.fillText(ns, X0 + 2, Y + 5); x.globalAlpha = 1; /* 그늘 */
  T2(ns, X0, Y, `900 ${F}px system-ui`, F * .17, col); T2('m', X0 + wn + 4, Y, `900 ${Math.round(F * .55)}px system-ui`, F * .12, col);
  T2(sub, X0 + 2, Y - F * .86, `800 ${Math.round(F * .26)}px system-ui`, 4, '#cfe8ff'); x.restore(); }
/* r18 구름 물보라 고리: 떨어진 자리에서 구름 덩이들이 둥글게 퍼짐(아래 짙은 그늘 덩이 + 위 흰 덩이) */
function tossCloudRing(T, L2, col) { const k = Math.min(1, T.st / L2), R = 36 + Math.sqrt(k) * 250, al = Math.max(0, 1 - k * 1.05), N = 20; if (al <= 0) return; x.save();
  for (let ps = 0; ps < 2; ps++) { x.fillStyle = ps ? '#ffffff' : 'rgba(110,140,185,.85)'; x.globalAlpha = al * (ps ? .95 : .7); for (let i = 0; i < N; i++) { const a = i / N * TAU + k * .4, r = (14 + (i * 7 % 3) * 6) * (1 + k * 1.3), px = T.px + Math.cos(a) * R, py = T.py + Math.sin(a) * R * .34; x.beginPath(); x.arc(px, py + (ps ? 0 : 5), r, 0, TAU); x.fill(); } }
  x.globalAlpha = al * .9; x.strokeStyle = col; x.lineWidth = 4; x.beginPath(); x.ellipse(T.px, T.py, R * .82, R * .28, 0, 0, TAU); x.stroke(); x.restore(); }
/* r18 '연속 날리기를 따로 한 박자로': 주인공 옆에 '×N' — 날릴 때마다 구름 패가 한 장씩 쌓이고 숫자가 커짐(2.4초 뒤 사라짐). 줄줄이(날아가는 적이 다른 적을 밀어 떨어뜨림)면 이름이 바뀜 */
/* 주인공 발 화면 위치(흔들림 빼고) */
function heroScr(cw, ch) { const Z = lay.Z * camZ(), [cx, cy] = iso(G.cam[0], G.cam[1]), [hx0, hy0] = iso(G.P.x, G.P.y); return [cw / 2 + (hx0 - cx) * Z, ch / 2 + (hy0 - cy) * Z - 30 * Z]; }
function tchDraw(cw, ch) { const C = TOSS.ch; if (!C || !G || PANEL) return; const now = performance.now(), k = (now - C.t0) / 1000; if (k > 2.4 || C.n < 2) { TOSS.ch = null; return; }
  const S = clamp(Math.min(cw, ch * 1.8) / 900, .75, 1.2), [hx, hy] = heroScr(cw, ch);
  const n = C.n, col = n >= 5 ? '#ff8ad8' : n >= 3 ? '#ffd166' : '#bfe8ff', FS = Math.round((30 + Math.min(n, 8) * 4) * S), pop = k < .15 ? 1.55 - k / .15 * .55 : 1, a = Math.min(1, (2.4 - k) * 5), lab = '연속 날리기'; /* r19: 이름 하나로(연속 = 4초 안에 20m 넘게 잇달아 날림). 줄줄이(날린 적이 다른 적을 밀어 떨어뜨림)는 아래 작은 꼬리표 */
  const fm = TOSS.cam && TOSS.cam.toss && TOSS.cam._scr, sd = fm && fm[0] < hx ? 1 : -1, X = clamp(hx + sd * 64 * S, 70 * S + 12, cw - 90 * S), Y = clamp(hy - 92 * S, ch * .2 + FS, ch * .66); /* 주인공 왼쪽 위(화면 안) · r19: 날아가는 적이 왼쪽이면 오른쪽 위(거리 숫자·적과 안 겹치게) */
  x.save(); x.globalAlpha = a; x.translate(X, Y); x.lineJoin = 'round';
  const nc = Math.min(n, 8), cwd = 46 * S, chh = 12 * S; for (let i = 0; i < nc; i++) { const top = i === nc - 1, dy = -i * 7 * S - (top ? (1 - Math.min(1, k / .15)) * 22 * S : 0); x.fillStyle = 'rgba(18,12,34,.85)'; rr(-cwd / 2 - 2, 18 * S + dy - 2, cwd + 4, chh + 4, chh / 2 + 2); x.fill(); x.fillStyle = i % 2 ? '#ffffff' : col; rr(-cwd / 2, 18 * S + dy, cwd, chh, chh / 2); x.fill(); } /* 쌓이는 구름 패 */
  const ty = 18 * S - (nc - 1) * 7 * S - 8 * S; x.save(); x.translate(0, ty); x.scale(pop, pop); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.font = `900 ${FS}px system-ui`; x.lineWidth = FS * .17; x.strokeStyle = 'rgba(18,12,34,.92)'; x.strokeText(`×${n}`, 0, 0); x.fillStyle = col; x.fillText(`×${n}`, 0, 0);
  x.font = `800 ${Math.round(12 * S)}px system-ui`; x.lineWidth = 4; x.strokeText(lab, 0, -FS * .86); x.fillStyle = '#ffffff'; x.fillText(lab, 0, -FS * .86); x.restore();
  if (C.chain) { const t = '+ 줄줄이 날리기', cy = 18 * S + chh + 16 * S; x.font = `800 ${Math.round(11 * S)}px system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(t).width + 16 * S; x.fillStyle = 'rgba(18,12,34,.88)'; rr(-w / 2, cy - 9 * S, w, 18 * S, 9 * S); x.fill(); x.fillStyle = '#bfe8ff'; x.fillText(t, 0, cy + .5); } x.restore(); }
// 큰 장면 동안 위아래 영화 띠(화면 글씨 밑에 깔림 · 엽서에는 안 찍힘)
function tmoBars() { const on = tossMo() && !PANEL; TMO.bar = clamp((TMO.bar || 0) + (on ? 1 : -1) / 60 * 5, 0, 1); if (!TMO.bar) return; const { cw, ch } = lay, h = ch * .075 * (1 - (1 - TMO.bar) ** 2);
  x.fillStyle = 'rgba(12,8,22,.82)'; x.fillRect(0, 0, cw, h); x.fillRect(0, ch - h, cw, h); }
/* ---------- 엽서 ---------- */
const PCARD = { want: null, now: 0, shot: null, meta: null, ready: 0, until: 0 }, PCV = { sel: null }, PC_KEY = 'sky_pc';
// tossFx에서(큰 장면 적): 꼭대기를 지난 첫 프레임(1.05초, r19)을 찍을 프레임으로 표시하고 화면 위치를 적어 둠
function tmoGrabMark(m, sx, sy) { const W = PCARD.want; if (!W || W.m !== m || PCARD.now || m.at < 1.05) return; /* r19: 꼭대기를 지나 섬 끝 밖·구름 바다 위로 나간 때 */ const T = x.getTransform(), P = G.P, [hx, hy] = iso(P.x, P.y), Z = T.a / lay.dpr;
  PCARD.now = { ex: T.a * sx + T.e, ey: T.d * (sy - 20 * tossSc(m)) + T.f, hx: T.a * hx + T.e, hy: T.d * (hy - 40) + T.f, Z }; }
// 화면 글씨(HUD)를 그리기 직전에 부름: 표시된 프레임이면 주인공+적이 들어가게 16:9로 잘라 둠
function pcGrab() { const N = PCARD.now; if (!N || !PCARD.want) return; const c0 = x.canvas, dp = lay.dpr, CW = c0.width, CH = c0.height;
  /* r19 엽서 틀: 날아가는 적은 엽서 가운데 위쪽(글씨 자리 밖: 왼쪽 아래 거리·위 제목·오른쪽 아래 우표)에, 주인공과 섬 끝도 같이 들어가게 */
  const dx = N.ex - N.hx, dy = N.ey - N.hy, ue = .5 + .17 * (dx >= 0 ? 1 : -1), ve = .36;
  let h = Math.max(dy < 0 ? -dy / .42 : dy / .2, 300 * dp), w = Math.max(Math.abs(dx) * 2 + 160 * dp, h * 16 / 9, 640 * dp); w = Math.min(w, CW); h = w * 9 / 16; if (h > CH) { h = CH; w = h * 16 / 9; }
  const sx = clamp(N.ex - ue * w, 0, CW - w), sy = clamp(N.ey - ve * h, 0, CH - h), k = Math.min(1, 1280 / w), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k); try { c.getContext('2d').drawImage(c0, sx, sy, w, h, 0, 0, c.width, c.height); } catch (e) { PCARD.now = 0; PCARD.want = null; return; }
  PCARD.shot = c; PCARD.meta = PCARD.want; PCARD.meta.m = null; PCARD.want = null; PCARD.now = 0; PCARD.ready = 1; PCARD.until = performance.now() + 12000; }
// 엽서 단추(도장 아래). 누르면 pcOpen
function pcBtn(X, Y, S) { if (!PCARD.ready || performance.now() > PCARD.until || PANEL) return; const touch = TOUCH.on, h = (touch ? 40 : 32) * S, s = touch ? '엽서 남기기' : '엽서 남기기 (P)';
  x.save(); x.font = `800 ${Math.round(14 * S)}px system-ui`; const w = x.measureText(s).width + 52 * S, X0 = X - 10 * S, pu = .5 + .5 * Math.sin(performance.now() / 180);
  x.fillStyle = 'rgba(255,248,232,.95)'; rr(X0, Y, w, h, h / 2); x.fill(); x.lineWidth = 2 + pu * 1.5; x.strokeStyle = '#ffb347'; x.stroke();
  const cx = X0 + 20 * S, cy = Y + h / 2; x.fillStyle = '#3a2a40'; rr(cx - 10 * S, cy - 7 * S, 20 * S, 14 * S, 3 * S); x.fill(); x.fillRect(cx - 4 * S, cy - 10 * S, 8 * S, 4 * S); /* 사진기 그림(그림 글자 대신) */
  x.fillStyle = '#fff8e8'; x.beginPath(); x.arc(cx, cy, 4.5 * S, 0, TAU); x.fill(); x.fillStyle = '#3a2a40'; x.beginPath(); x.arc(cx, cy, 2.5 * S, 0, TAU); x.fill();
  x.fillStyle = '#3a2a40'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(s, X0 + 36 * S, cy + 1); x.restore(); BTN.push({ k: 'pcard', x: X0, y: Y, w, h }); }
function pcOpen() { if (!PCARD.ready || !PCARD.shot) return; PCARD.ready = 0; let u = ''; try { u = pcMake(PCARD.shot, PCARD.meta); } catch (e) { u = ''; } if (!u) return;
  const L = pcList(); L.unshift({ u, d: PCARD.meta.d, at: Date.now() }); pcStore(L); PCV.sel = 0; tone(1320, .08, 'square', .06); noise(.08, .2, 3000, 1); openPanel('jr'); }
// 엽서 한 장 그리기(960×540 JPEG). 화면 그림 + 테두리 + 게임 이름 + 거리 + 직업·엮기 + 오늘 순위 + 우표
function pcMake(shot, M) { const W = 960, H = 540, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const T = (s, X, Y, f, col, al, sw) => { g.font = f; g.textAlign = al || 'left'; g.lineJoin = 'round'; g.lineWidth = sw || 7; g.strokeStyle = 'rgba(18,12,34,.9)'; g.strokeText(s, X, Y); g.fillStyle = col; g.fillText(s, X, Y); };
  g.fillStyle = '#bfe3ff'; g.fillRect(0, 0, W, H); if (shot) { const k = Math.max(W / shot.width, H / shot.height), dw = shot.width * k, dh = shot.height * k; g.drawImage(shot, (W - dw) / 2, (H - dh) / 2, dw, dh); }
  let gr = g.createLinearGradient(0, 0, 0, H * .3); gr.addColorStop(0, 'rgba(16,12,32,.6)'); gr.addColorStop(1, 'rgba(16,12,32,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H * .3);
  gr = g.createLinearGradient(0, H * .52, 0, H); gr.addColorStop(0, 'rgba(16,12,32,0)'); gr.addColorStop(1, 'rgba(16,12,32,.8)'); g.fillStyle = gr; g.fillRect(0, H * .52, W, H * .48);
  g.strokeStyle = '#fffaf0'; g.lineWidth = 20; g.strokeRect(10, 10, W - 20, H - 20); g.strokeStyle = M.c || '#ffd166'; g.lineWidth = 3; g.strokeRect(26, 26, W - 52, H - 52);
  T('끊어진 하늘', 46, 76, '900 36px system-ui', '#ffffff'); T('섬 밖으로 날리기', 48, 106, '800 18px system-ui', '#cfe8ff', 'left', 5);
  const bd = M.rec ? (M.rk ? `새 기록 · 오늘 ${M.rk}위` : '새 기록!') : M.rk ? `오늘 ${M.rk}위` : '';
  if (bd) { g.font = '900 24px system-ui'; const bw = g.measureText(bd).width + 36, bx = W - 46 - bw; g.fillStyle = '#ffd166'; g.beginPath(); g.roundRect ? g.roundRect(bx, 46, bw, 44, 22) : g.rect(bx, 46, bw, 44); g.fill(); g.lineWidth = 3; g.strokeStyle = '#3a2410'; g.stroke(); g.fillStyle = '#3a2410'; g.textAlign = 'center'; g.fillText(bd, bx + bw / 2, 77); }
  T(`${M.d}m`, 44, H - 86, '900 110px system-ui', M.c || '#ffd166', 'left', 10);
  T(M.by ? `${M.cls} · ${M.by}` : M.cls, 50, H - 46, '800 26px system-ui', '#ffffff', 'left', 6);
  { const sx = W - 150, sy = H - 168, sw = 104, sh = 124; g.save(); g.translate(sx + sw / 2, sy + sh / 2); g.rotate(.06); g.translate(-sw / 2, -sh / 2); /* 우표 */
    g.fillStyle = '#fff8e8'; g.fillRect(0, 0, sw, sh); g.fillStyle = 'rgba(0,0,0,0)'; g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i <= 8; i++) { for (const [a, b] of [[i * sw / 8, 0], [i * sw / 8, sh], [0, i * sh / 8], [sw, i * sh / 8]]) { g.beginPath(); g.arc(a, b, 4.5, 0, TAU); g.fill(); } } g.globalCompositeOperation = 'source-over';
    g.fillStyle = M.c || '#7fd1ff'; g.fillRect(9, 9, sw - 18, sh - 40); g.fillStyle = '#ffffff'; for (const [a, b, r] of [[34, 52, 14], [52, 44, 18], [72, 54, 13], [52, 58, 14]]) { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); }
    g.fillStyle = '#3a2a40'; g.font = '800 13px system-ui'; g.textAlign = 'center'; g.fillText((M.day || '').replace(/-/g, '.'), sw / 2, sh - 12); g.restore(); }
  let u = c.toDataURL('image/jpeg', .8); if (u.length > 170e3) u = c.toDataURL('image/jpeg', .6); return u; }
function pcList() { try { const L = JSON.parse(localStorage.getItem(PC_KEY) || '[]'); return Array.isArray(L) ? L.filter(p => p && typeof p.u === 'string' && p.u.startsWith('data:image/')) : []; } catch (e) { return []; } }
function pcStore(L) { L = L.slice(0, 5); while (L.length) { try { localStorage.setItem(PC_KEY, JSON.stringify(L)); return; } catch (e) { L.pop(); } } }
function pcSave(p) { const a = document.createElement('a'); a.href = p.u; a.download = `broken-sky-${p.d}m.jpg`; document.body.appendChild(a); a.click(); a.remove(); toast('엽서를 저장했어요'); }
function pcCopy(p) { const png = new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); c.toBlob(b => b ? ok(b) : no(), 'image/png'); }; im.onerror = no; im.src = p.u; });
  const share = () => png.then(b => { const f = new File([b], `broken-sky-${p.d}m.png`, { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }); throw 0; });
  if (navigator.clipboard && window.ClipboardItem) navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]).then(() => toast('엽서를 복사했어요 · 붙여 넣어 보내요')).catch(() => share().catch(() => toast('복사가 안 돼요 · 저장을 눌러 주세요')));
  else share().catch(() => toast('복사가 안 돼요 · 저장을 눌러 주세요')); }
// 여정 창(4zi-journey jrHtml): 방금 찍은(또는 고른) 엽서 크게 / 아래에 마지막 5장
function pcView(X) { const L = pcList(), i = PCV.sel, p = L[i]; PCV.sel = null; if (!p) return '';
  return `<div class="sk-bx" style="max-width:660px;text-align:center">${X}<h3 style="margin:0 0 6px">📸 날리기 엽서</h3><img src="${p.u}" alt="" style="display:block;margin:0 auto;max-width:100%;max-height:min(56vh,370px);border-radius:8px;box-shadow:0 3px 10px rgba(0,0,0,.35)"><div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:8px"><button class="sk-b p" data-pc="save" data-i="${i}">💾 저장</button><button class="sk-b g" data-pc="copy" data-i="${i}">📋 복사·보내기</button><button class="sk-b" data-pc="back">🗺 여정 · 엽서 ${L.length}장</button><button class="sk-b" data-a="x">계속하기</button></div>${TOAST}</div>`; }
function pcHtml() { const L = pcList();
  return `<div style="margin:8px 0 2px;font-weight:800;color:#e8dcc8">📸 날리기 엽서 <small style="color:#8a7458;font-weight:600">${L.length ? '누르면 크게 · 저장·복사' : '새 기록이나 150m 넘게 날리면 엽서를 남길 수 있어요'}</small></div>` + (L.length ? `<div style="display:flex;gap:6px;overflow-x:auto">${L.map((p, i) => `<img data-pc="v" data-i="${i}" src="${p.u}" alt="${p.d}m" style="height:62px;aspect-ratio:16/9;object-fit:cover;border-radius:6px;border:2px solid #d8c8a8;cursor:pointer">`).join('')}</div>` : ''); }
addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('[data-pc]'); if (!t || !G) return; const a = t.dataset.pc, i = +t.dataset.i || 0, p = pcList()[i];
  if (a === 'v') { PCV.sel = i; openPanel('jr'); } else if (a === 'back') { PCV.sel = null; openPanel('jr'); } else if (a === 'save' && p) pcSave(p); else if (a === 'copy' && p) pcCopy(p); });
addEventListener('keydown', e => { if (e.code !== 'KeyP' || e.repeat || !G || PANEL || (e.target && /^(TEXTAREA|INPUT)$/.test(e.target.tagName))) return; if (PCARD.ready && performance.now() < PCARD.until) pcOpen(); });
/* 다른 파일 함수를 감싸서 이 파일 안에서만 고침(다른 작업과 겹치지 않게) */
{ const f = press; press = function (k, down) { if (k === 'pcard') { if (down) pcOpen(); return; } return f(k, down); }; }
{ const f = hud; hud = function () { pcGrab(); tmoBars(); return f.apply(this, arguments); }; } /* 엽서는 화면 글씨 없이 찍음 */
{ const f = wvFx; wvFx = function (k, m, base, mul) { if (m) { m.wvK = k; m.wvKt = G.t; } return f(k, m, base, mul); }; } /* 꼬리 색·엽서에 쓴 엮기 */
/* 큰 장면 동안 안내·할 일 줄·리본·화살표는 숨김 */
{ const f = questTracker; questTracker = function () { if (tmoHide()) return; return f.apply(this, arguments); }; }
{ const f = tutDraw; tutDraw = function () { if (tmoHide()) return; return f.apply(this, arguments); }; }
{ const f = funHud; funHud = function () { if (tmoHide()) return; return f.apply(this, arguments); }; }
{ const f = ribbons; ribbons = function () { if (tmoHide()) return; return f.apply(this, arguments); }; }
{ const f = goalArrow; goalArrow = function () { if (tmoHide()) return; return f.apply(this, arguments); }; }
{ const f = hudTarget; hudTarget = function () { if (tossMo() || TMO.bn) return null; return f.apply(this, arguments); }; } /* 위쪽 적 이름 띠가 날아가는 적을 가리지 않게 */
{ const f = lootArrow; lootArrow = function () { if (tmoHide()) return; return f.apply(this, arguments); }; }
Object.assign(TOSS, { mo: TMO, pc: PCARD, tdr: TDR, pcMake, pcOpen, pcList, tossMo }); /* 시험용(__sky.toss()) */

/* ---------- 주인공 늘 또렷하게 (r18, r17 평가 '3장 흐린 유령 · 6장 보스 앞에서 거의 안 보임 · 투명한 탑 위 빈 주인공') ----------
   주인공은 적·소품·빛 효과를 다 그린 뒤 맨 위에 그린다(5-draw.js draw). 앞을 가리는 소품·적은 주인공 대신 옅게(HFADE).
   몸 둘레에 직업 색 테두리(그림 모양 그대로 오려 낸 실루엣을 8방향으로 살짝 밀어 그림) + 짙은 바깥 테,
   발밑에는 짙은 테·흰 테·직업 색 고리. 더하기 빛은 빛 예산 lightW로만 더한다. */
const HFADE = new Set(), HRIM = new Map();
/* 실루엣(한 칸): 직업·칸·방향·색마다 한 번 만들어 둠 */
function heroSil(im, fr, row, col) { const k = `${im.src}|${fr}|${row}|${col}`; let c = HRIM.get(k); if (c) return c; if (HRIM.size > 400) HRIM.clear();
  c = document.createElement('canvas'); c.width = HC[0]; c.height = HC[1]; const g = c.getContext('2d'); g.drawImage(im, fr * HC[0], row * HC[1], HC[0], HC[1], 0, 0, HC[0], HC[1]);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, HC[0], HC[1]); HRIM.set(k, c); return c; }
/* drawHero 안에서 몸 그림 바로 앞에 부름(같은 눌림·점프 변환 아래) */
function heroRim(P, fr, X, Y) { const im = IM[P.cls]; if (!im || !im.complete || OPT.q === 'lo' && G.drawN % 2) return; const sc = HERO_SC, w = HC[0] * sc, h = HC[1] * sc, L = X - HC[2] * sc, T = Y - HC[3] * sc;
  const dk = heroSil(im, fr, P.dir, '#140e22'), cl = heroSil(im, fr, P.dir, CLSC[P.cls] || '#ffffff');
  x.save(); x.shadowBlur = 0; x.globalAlpha = .9; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.drawImage(dk, L + Math.cos(a) * 3.4, T + Math.sin(a) * 3.4, w, h); }
  x.globalAlpha = 1; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.drawImage(cl, L + Math.cos(a) * 2, T + Math.sin(a) * 2, w, h); } x.restore(); }
/* 발밑 고리: 늘 진하게(옅은 반투명 금지), 빛 예산 안에서만 작은 더하기 빛 */
function heroRing(P, sx, sy) { const c = CLSC[P.cls] || '#ffffff', pu = Math.sin(G.t * 3); x.save(); x.lineWidth = 7; x.strokeStyle = 'rgba(20,14,34,.75)'; x.beginPath(); x.ellipse(sx, sy, 24, 12, 0, 0, TAU); x.stroke();
  x.lineWidth = 4.5; x.strokeStyle = '#ffffff'; x.stroke(); x.lineWidth = 2.6; x.strokeStyle = c; x.stroke();
  const la = lightW(sx, sy, 60, .28 + pu * .08); if (la > .02) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = la; x.lineWidth = 6; x.strokeStyle = c; x.beginPath(); x.ellipse(sx, sy, 27 + pu * 1.5, 13.5 + pu * .75, 0, 0, TAU); x.stroke(); }
  x.restore(); }
/* r19 '정예 무리가 한 덩어리' · '6장 골렘이 회색 유령': 앞을 가리는 적은 0.85까지만 옅게(HFADE_MOB), 정예는 그림 모양 그대로 짙은 바깥 테(8방향 실루엣)로 몸마다 따로 보이게 */
const HFADE_MOB = .85, MSIL = new Map();
function mobSil(im, key, cw, ch, fr, row, col) { const k = `${key}|${fr}|${row}|${col}`; let c = MSIL.get(k); if (c) return c; if (MSIL.size > 300) MSIL.clear();
  c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d'); g.drawImage(im, fr * cw, row * ch, cw, ch, 0, 0, cw, ch);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, cw, ch); MSIL.set(k, c); return c; }
/* drawMob 안에서 몸 그림 바로 앞(같은 변환 아래). sc는 그림 배율, al은 몸 알파. 짙은 바깥 테(약 3px) + 정예면 안쪽에 정예 색 테(약 1.5px) */
function eliteRim(m, im, c, fr, X, Y, sc, al) { if (!im || !(im.width || im.naturalWidth) || OPT.q === 'lo' && G.drawN % 2) return; const key = m.D.spr + (m.D.tint || ''), w = c[0] * sc, h = c[1] * sc, L = X - c[2] * sc, T = Y - c[3] * sc, M = x.getTransform(), o = 1 / ((Math.hypot(M.a, M.b) / lay.dpr) || 1); /* 화면 1px(빙글 도는 중에도: a만 보면 90°에서 0에 가까워 테가 커짐) */
  const sb = x.shadowBlur, sc0 = x.shadowColor, A = al == null ? 1 : al; x.shadowBlur = 0;
  for (const [col, r, ga] of [['#120a1c', 3, .92], m.elite && m.E && !m.toss ? [m.E[1], 1.5, .95] : null].filter(Boolean)) { const s = mobSil(im, key, c[0], c[1], fr, m.dir, col); x.globalAlpha = ga * A; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.drawImage(s, L + Math.cos(a) * r * o, T + Math.sin(a) * r * o, w, h); } }
  x.globalAlpha = 1; x.shadowBlur = sb; x.shadowColor = sc0; }

/* ---------- r17 전리품 6.5 → (12/7 sky-loot)
   1) 알림 줄: 'N연속 처치!' 띠·이름난 장비 알림·연속 글씨가 겹치지 않게 한 줄로 세워 하나씩 짧게(ANQ)
   2) 바닥에 지금 낀 것보다 좋은 장비 → 초록·금빛 꼬인 빛줄기(등급 빛기둥과 다른 모양) + 짧은 '띵-딩'
   3) 가방에서 고른 장비 ↔ 지금 낀 것 비교 칸: 큰 그림 둘 + 능력마다 초록(+)/빨강(-)
   4) 가방 칸 그림: 테두리 빛으로 얇은 무기도 보이게, 칸을 꽉 채우게, 등급 테두리 또렷하게 ---------- */
const ANQ = [];
/* 같은 종류(k)는 새 것으로 바꾼다(연속 20 → 30이면 30만). 물건은 등급 높은 것이 이긴다 */
function annPush(s, c, k, p) { const i = ANQ.findIndex(a => a.k === k); if (i >= 0) { if (ANQ[i].p > p) return; ANQ.splice(i, 1); } ANQ.push({ s, c, k, p }); }
/* 큰 띠가 화면에 보이는 동안(또는 줄에 기다리는 것이 있으면) 다른 위 글씨는 쉰다 */
function annBusy() { return !!(G && G.cut && !G.ci && G.cut.t > .02) || ANQ.length > 0; }
function annTick(dt) { if (!G) return;
  if (G.cut && G.cut.q && G.cut.t > .05) G.cut.t += dt * .25; /* 줄 선 띠는 조금 더 짧게(약 1초) */
  if (G.cut && !G.ci && G.cut.t > .02) for (const m of G.msg) m.t = Math.max(0, m.t - dt); /* 띠가 떠 있는 동안 알림 시간은 멈춤(띠가 끝나면 이어서) */
  if (G.cut || G.ci || G.trans || !ANQ.length) return; ANQ.sort((a, b) => b.p - a.p); const a = ANQ.shift(); G.cut = { s: a.s, c: a.c, t: 0, q: 1 }; }
/* 이름난 이상 장비를 주웠을 때(4-play.js) */
function lootAnn(it) { annPush(`${RAR[it.r].n} 장비 · ${itemName(it)}`, RAR[it.r].c, 'loot', it.r); }
{ const f = funTick; funTick = function (dt) { annTick(dt); return f.apply(this, arguments); }; }
{ const f = msgDraw; msgDraw = function () { if (G && G.cut && !G.ci && G.cut.t > .02) return 0; return f.apply(this, arguments); }; }

/* ---------- 2) 더 좋은 장비 빛줄기 ---------- */
let UPSFX = -9;
function upSfx() { if (!A.ctx || A.muted || G.t - UPSFX < .5) return; UPSFX = G.t; const v = .07; t2(988, .09, 'square', v * .45, null, 0, .1); t2(1319, .16, 'triangle', v, null, .07, .25); t2(1760, .2, 'sine', v * .6, null, .14, .3); }
function upBeam(d, it, sx, sy) { if (it.g || !(it.r >= 1) || d.got) return; const P = G.P;
  if (d.upN == null || G.t > d.upN) { d.up = gearUp(P, it) === 1 ? 1 : 0; d.upN = G.t + .8; } if (!d.up) return;
  if (!d.upS) { d.upS = 1; upSfx(); }
  const h = 128, t = G.t, k = Math.min(1, (d.t || 0) * 3 + .3);
  x.save(); x.lineCap = 'round';
  /* 바닥 고리: 초록 + 금빛 두 겹 */
  x.globalAlpha = .85 * k; x.strokeStyle = '#7dff8a'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(sx, sy, 22, 11, 0, 0, TAU); x.stroke();
  x.strokeStyle = '#ffd84a'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(sx, sy, 26 + Math.sin(t * 5) * 2, 13, 0, 0, TAU); x.stroke();
  /* 꼬인 두 줄(초록·금) — 위로 갈수록 흐려짐 */
  for (const [c, ph, lw] of [['rgba(16,40,12,.55)', 0, 6], ['rgba(40,30,6,.55)', Math.PI, 6], ['#62e87a', 0, 3.5], ['#ffd24a', Math.PI, 3.5]]) { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); /* 어두운 밑줄 먼저 → 풀밭 위에서도 보이게 */
    for (let i = 0; i <= 24; i++) { const u = i / 24, yy = sy - 6 - u * h, xx = sx + Math.sin(u * 9 - t * 6 + ph) * (9 - u * 4); if (!i) x.moveTo(xx, yy); else x.lineTo(xx, yy); }
    x.globalAlpha = .9 * k; x.stroke(); }
  /* 위로 오르는 ▲ 셋 */
  for (let i = 0; i < 3; i++) { const u = ((t * .9 + i / 3) % 1), yy = sy - 18 - u * h * .9, a = Math.sin(u * Math.PI); x.globalAlpha = a * k; x.fillStyle = i % 2 ? '#ffe066' : '#8dff9a'; x.strokeStyle = 'rgba(20,50,20,.8)'; x.lineWidth = 1.2;
    x.beginPath(); x.moveTo(sx, yy - 6); x.lineTo(sx + 6, yy + 3); x.lineTo(sx - 6, yy + 3); x.closePath(); x.fill(); x.stroke(); }
  /* 가운데 빛(빛 예산 안에서) */
  const la = lightW(sx, sy - h * .45, 40, .22 * k); if (la > 0) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = la; const g = x.createLinearGradient(0, sy - h, 0, sy); g.addColorStop(0, 'rgba(120,255,140,0)'); g.addColorStop(.6, 'rgba(160,255,120,.8)'); g.addColorStop(1, 'rgba(255,220,90,.9)'); x.fillStyle = g; x.fillRect(sx - 5, sy - h, 10, h); }
  x.restore(); x.globalAlpha = 1; }

/* ---------- 3) 가방 비교 칸 ---------- */
function gearCmpHtml(P, it, key) { if (!it || it.g || canWear(P, it)) return ''; const s = slotFor(P, it), cur = P.eq[s], Q = gearTry(P, it); P = gearBase(P); const z = { mhp: 1, ac: 0, res: 0 };
  const f1 = v => Math.round(v * 10) / 10, oA = gearRate({ ...P, ...z }), oB = gearRate({ ...Q, ...z }), avg = d => (d[0] + d[1]) / 2, pc = (a, b) => b ? Math.round((a / b - 1) * 100) : 0, R = [];
  const row = (n, a, b, dv, u) => { if (!dv) return; R.push(`<div class="r"><span>${n}</span><span class="v">${a === '' ? '' : `${a} → <b>${b}</b>`}</span><span class="${dv > 0 ? 'g' : 'bd'}">${dv > 0 ? '▲ +' : '▼ '}${dv}${u || ''}</span></div>`); };
  row('공격 종합', '', '', pc(oB, oA), '%');
  row('피해', `${P.dmg[0]}~${P.dmg[1]}`, `${Q.dmg[0]}~${Q.dmg[1]}`, pc(avg(Q.dmg), avg(P.dmg)), '%');
  row('공격 속도', '', '', pc(Q.aspd, P.aspd), '%'); row('치명', `${f1(P.crit)}%`, `${f1(Q.crit)}%`, f1(Q.crit - P.crit), '%');
  row('생명력', P.mhp, Q.mhp, Q.mhp - P.mhp); row('방어', P.ac, Q.ac, Q.ac - P.ac); row('저항', P.res || 0, Q.res || 0, (Q.res || 0) - (P.res || 0)); row('바람', P.mwind, Q.mwind, Q.mwind - P.mwind);
  row('이동 속도', '', '', pc(Q.move, P.move), '%'); row('좋은 물건 찾기', `${f1(P.find || 0)}%`, `${f1(Q.find || 0)}%`, f1((Q.find || 0) - (P.find || 0)), '%');
  const up = gearUp(P, it) === 1, dn = !up && R.length && R.every(r => r.includes('class="bd"')), vd = up ? '<b class="g">▲ 더 좋아요</b>' : dn ? '<b class="bd">▼ 지금 것이 나아요</b>' : '<b class="m">≈ 비슷해요 · 옵션을 보세요</b>';
  const old = cur ? `<span data-ic="e${s}" data-sz="44"></span>` : `<div class="em">빈 칸</div>`;
  return `<div class="sk-gc"><div class="hd"><div class="ic nw r${it.r}"><span data-ic="${key}" data-sz="64"></span></div><div class="vs">${vd}<small>${esc(itemName(it))}</small><small class="m">지금: ${cur ? esc(itemName(cur)) : `${SLOTN[s]} 비어 있음`}</small></div><div class="ic od${cur ? ' r' + cur.r : ''}">${old}</div></div>`
    + (R.length ? `<div class="rs">${R.join('')}</div>` : '<p class="m" style="margin:4px 2px">바꿔 껴도 능력은 거의 같아요</p>') + (!it.id ? '<p class="m" style="margin:2px">감정 전이라 숨은 옵션은 빼고 비교해요</p>' : '') + '</div>'; }

/* ---------- 4) 칸 그림 또렷하게 + 비교 칸 모양 ---------- */
const LOOTCSS = '.sk-c canvas{width:94%;height:94%;filter:drop-shadow(0 0 1px rgba(255,238,205,.95)) drop-shadow(0 1px 1.5px rgba(0,0,0,.8)) brightness(1.12) saturate(1.1)}'
  + '.sk-c{background:radial-gradient(circle at 50% 42%,#5a4a38 0,#2a2018 62%,#16110c 100%)}.sk-c:not(.r1):not(.r2):not(.r3):not(.r4):has(canvas){background:radial-gradient(circle at 50% 42%,#6a5a46 0,#30261c 64%,#16110c 100%)}'
  + '.sk-c.r1{border:2px solid #5aa0ff;background:radial-gradient(circle at 50% 42%,#3a6aa8 0,#17304e 62%,#0c1626 100%)}'
  + '.sk-c.r2{border:2px solid #ffc81a;background:radial-gradient(circle at 50% 42%,#8a6a1c 0,#3a2c0c 62%,#1a1206 100%)}'
  + '.sk-c.r3{border:2px solid #ff8a3a;background:radial-gradient(circle at 50% 42%,#8a4418 0,#3a1a08 62%,#1a0a04 100%)}'
  + '.sk-c.r4{border:2px solid #4ee070;background:radial-gradient(circle at 50% 42%,#22803e 0,#0e3a1c 62%,#06180c 100%)}'
  + '.sk-c:has(canvas)>b{display:none}.sk-c>b{left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;opacity:.75}'
  + '.sk-gc{border:1.5px solid #8a6a3a;border-radius:8px;background:linear-gradient(rgba(0,0,0,.32),rgba(0,0,0,.2));padding:6px 8px;margin:4px 0 6px;font-size:12px;line-height:1.35}'
  + '.sk-gc .hd{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center}.sk-gc .ic{border-radius:8px;border:2px solid #6a5238;background:radial-gradient(circle at 50% 42%,#6a5a46,#1e1710);display:flex;align-items:center;justify-content:center}'
  + '.sk-gc .ic.nw{width:72px;height:72px}.sk-gc .ic.od{width:50px;height:50px;opacity:.92}.sk-gc .ic canvas{filter:drop-shadow(0 0 1px rgba(255,238,205,.95)) brightness(1.12)}'
  + '.sk-gc .ic.r1{border-color:#5aa0ff}.sk-gc .ic.r2{border-color:#ffc81a}.sk-gc .ic.r3{border-color:#ff8a3a}.sk-gc .ic.r4{border-color:#4ee070}.sk-gc .em{font-size:10.5px;color:#a8906a}'
  + '.sk-gc .vs{display:flex;flex-direction:column;gap:1px;min-width:0}.sk-gc .vs>b{font-size:14px}.sk-gc .vs small{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#f0dcb4}.sk-gc .vs small.m{color:#a8906a}'
  + '.sk-gc .rs{display:grid;grid-template-columns:1fr 1fr;gap:1px 10px;margin-top:5px}.sk-gc .r{display:flex;gap:6px;align-items:baseline;border-bottom:1px dashed rgba(200,170,120,.18);padding:1px 0}.sk-gc .r>span:first-child{flex:1;color:#d8c4a0;white-space:nowrap}.sk-gc .r .v{color:#a8906a;font-size:11px;white-space:nowrap}.sk-gc .r .v b{color:#f0dcb4}'
  + '.sk-gc .g{color:#7be08a;font-weight:800;white-space:nowrap}.sk-gc .bd{color:#ff8a7a;font-weight:800;white-space:nowrap}.sk-gc .m{color:#a8906a}'
  + '@media (max-height:560px){.sk-gc{padding:4px 6px;margin:2px 0 4px;font-size:11px}.sk-gc .ic.nw{width:60px;height:60px}.sk-gc .ic.od{width:42px;height:42px}.sk-gc .rs{grid-template-columns:1fr}.sk-gc .vs>b{font-size:13px}}';

/* ---------- 곳마다 제 모습 (12/7 r17 '주간 굴·어둠 굴이 보랏빛 칠한 섬일 뿐', '7장 바닥이 형광 옥빛 판', '번개 정령 20단계가 납작한 만화 해') ----------
   1) 어둠 굴·이번 주 굴 바닥: 섬 윗면(islandTop 캐시)에 풀 대신 돌판을 그린다. 칸마다 큰 판 하나 또는 작은 판 넷, 판마다 빛깔·모서리 빛·금.
      보통 굴 = 따뜻한 갈색 돌판 + 이끼 + 가장자리 화로(주황 불빛). 이번 주 굴 = 푸른 슬레이트 깨진 판 + 빛나는 옥빛 금 + 가장자리 수정(청록 빛).
      섬 테두리 풀은 돌 테두리로, 낭떠러지는 어둡게. 화면 빛깔(4w-dungeon dgDark)도 굴마다 따뜻한 빛 / 차가운 빛. 하늘은 낮 그대로(덧칠만).
   2) 7장 바닥: 1장 풀 그림 대신 흙·자갈 그림(ground 8번 칸)에 이끼 덩이·드러난 돌판·옥 줄기를 그리고, 빛깔은 덜 진하게.
   3) 번개 정령: 빛을 받는 둥근 몸(밝은 쪽·그늘 쪽·땅 반사), 푸른 테두리 빛, 꼬리·뿔·궤도 구슬, 떨어지는 불티. 모든 갈래에 작은 알갱이.
   함수는 감싸서 바꾼다(다른 파일을 덜 건드리게). 휴대폰·PC, 한국어·영어 같음(글씨 없음). */
const PLX = {
  dg: { t: ['#8e8070', '#827466', '#9a8a78', '#7a6d60', '#887a6b'], seam: '#5a4e43', hi: 'rgba(255,230,196,.3)', lo: 'rgba(30,18,8,.32)', lip: '#4a423b', edge: '#2a231e', cliff: '#a89888', light: [255, 170, 90], mote: '#ffb070' },
  wk: { t: ['#7c8794', '#717c8a', '#86919e', '#69737f', '#7a8690'], seam: '#46505c', hi: 'rgba(220,244,255,.28)', lo: 'rgba(10,14,24,.34)', lip: '#3e4652', edge: '#1a1f28', cliff: '#8e98a8', light: [110, 240, 220], mote: '#9ff0e8' } };
const plMode = () => dgOn() ? (G.P.roam.wk ? 'wk' : 'dg') : '';
/* r19 '굴 바닥이 검은 줄눈 바둑판': 판 크기(1칸·긴 판 2~3칸 가로/세로·2×2 큰 판·조각 넷)를 섞고, 모서리를 조금씩 비틀어(판마다 살짝 돌아간 듯) 줄이 이어지지 않게.
   줄눈은 가늘고 밝게. 가끔 깨진 판(금 + 한쪽 내려앉음)·빠진 판(흙 구덩이 + 부스러기 + 풀)·줄눈 이끼(보통 굴)/옥빛 이끼(이번 주 굴). */
function plSlabs(g) { if (g.plS) return g.plS; const has = new Set(g.cells.map(e => e[0] + ',' + e[1])), used = new Set(), S = [], k = (a, b) => a + ',' + b, free = (a, b) => has.has(k(a, b)) && !used.has(k(a, b));
  const cells = g.cells.slice().sort((p, q) => p[1] - q[1] || p[0] - q[0]);
  for (const [xx, yy] of cells) { if (used.has(k(xx, yy))) continue; const h = hsh(xx * 13 + 7, yy * 17 + 3), h2 = hsh(xx * 5 + 11, yy * 3 + 19);
    let w = 1, hh = 1, kind = 0;
    if (h < .13 && free(xx + 1, yy) && free(xx, yy + 1) && free(xx + 1, yy + 1)) { w = hh = 2; }
    else if (h < .5) { const L = 1 + Math.floor(h2 * 3); if (h < .32) { while (w < L && free(xx + w, yy)) w++; } else { while (hh < L && free(xx, yy + hh)) hh++; } }
    else if (h < .58) kind = 1; /* 조각 넷 */
    else if (h < .625) kind = 2; /* 빠진 판 */
    else if (h < .69) kind = 3; /* 깨진 판 */
    for (let a = 0; a < w; a++) for (let b = 0; b < hh; b++) used.add(k(xx + a, yy + b));
    S.push({ x: xx, y: yy, w, h: hh, kind, q: hsh(xx * 7 + 3, yy * 11 + 5), r: hsh(xx + 17, yy + 29) }); }
  return g.plS = S; }
function plFloor(g, s, md) { const K = PLX[md], wk = md === 'wk', T = Math.PI * 2;
  x.fillStyle = K.seam; x.fill(g.top);
  const poly = Q => { x.beginPath(); Q.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); };
  /* 판 모서리 비틀기: 칸 좌표 단위 ±0.05, 판마다 다름 → 같은 줄눈이 길게 이어지지 않음 */
  const jit = (o, i, a) => (hsh(Math.round(o.x * 2) * 31 + i * 7 + a, Math.round(o.y * 2) * 29 + i * 5) - .5) * .14;
  /* 한 칸짜리 판 넷 중 하나쯤은 살짝 돌려 놓음(±8°, 조금 작게) */
  const quad = (o, u, v, w, hh, e) => { const rot = w === 1 && hh === 1 && !o.kind && o.r > .4 && o.r < .62 ? (o.q - .5) * .3 : 0, mx = u + w / 2, my = v + hh / 2, sc = rot ? .9 : 1, c = Math.cos(rot), sn = Math.sin(rot);
    return [[u + e, v + e], [u + w - e, v + e], [u + w - e, v + hh - e], [u + e, v + hh - e]].map(([a, b], i) => { let dx = (a - mx) * sc, dy = (b - my) * sc; if (rot) { const t = dx * c - dy * sn; dy = dx * sn + dy * c; dx = t; } return iso(o.x + mx + dx + jit(o, i, 0), o.y + my + dy + jit(o, i, 1)); }); };
  const moss = (A, B, n, sd) => { for (let i = 0; i < n; i++) { const u = hsh(sd, i + 3), px = lerp(A[0], B[0], u), py = lerp(A[1], B[1], u), r = 1.6 + hsh(i, sd) * 2.4;
      if (wk && i % 2) continue; x.fillStyle = wk ? 'rgba(70,130,128,.6)' : 'rgba(58,84,38,.85)'; x.beginPath(); x.ellipse(px, py, r * 1.4, r * .7, 0, 0, T); x.fill(); x.fillStyle = wk ? 'rgba(150,220,210,.4)' : 'rgba(128,160,74,.75)'; x.beginPath(); x.ellipse(px - .5, py - .6, r * .8, r * .35, 0, 0, T); x.fill(); } };
  const rubble = (cx, cy, sz, n, sd) => { for (let i = 0; i < n; i++) { const ax = cx + (hsh(sd + i, 9) - .5) * sz, ay = cy + (hsh(9, sd + i) - .5) * sz * .45, r = 1.2 + hsh(i, sd) * 2.4;
      x.fillStyle = 'rgba(10,8,6,.35)'; x.beginPath(); x.ellipse(ax + .6, ay + .8, r, r * .6, 0, 0, T); x.fill(); x.fillStyle = K.t[(i + sd) % K.t.length]; x.beginPath(); x.ellipse(ax, ay, r, r * .6, hsh(i, sd + 1), 0, T); x.fill();
      x.fillStyle = K.hi; x.beginPath(); x.ellipse(ax - r * .3, ay - r * .25, r * .45, r * .2, 0, 0, T); x.fill(); } };
  const face = (Q, col, o) => { poly(Q); x.fillStyle = col; x.fill();
    /* 판마다 밝기 조금씩 */ const v = (o.q * 7.3) % 1; if (v < .35 || v > .7) { x.fillStyle = v < .35 ? `rgba(0,0,0,${.05 + v * .12})` : `rgba(255,248,236,${(v - .7) * .3})`; x.fill(); }
    x.lineWidth = .9; x.strokeStyle = K.hi; x.beginPath(); x.moveTo(Q[3][0], Q[3][1]); x.lineTo(Q[0][0], Q[0][1]); x.lineTo(Q[1][0], Q[1][1]); x.stroke();
    x.strokeStyle = K.lo; x.beginPath(); x.moveTo(Q[1][0], Q[1][1]); x.lineTo(Q[2][0], Q[2][1]); x.lineTo(Q[3][0], Q[3][1]); x.stroke(); };
  for (const o of plSlabs(g)) { const col = K.t[Math.floor(o.q * K.t.length)], e = .022;
    if (o.kind === 1) { for (let i = 0; i < 4; i++) { const u = (i % 2) * .5, v = (i >> 1) * .5, oo = { x: o.x, y: o.y, q: hsh(o.x * 7 + i, o.y * 3 + i) }, Q = quad({ x: o.x + u, y: o.y + v }, 0, 0, .5, .5, e); face(Q, K.t[Math.floor(oo.q * K.t.length)], oo); } continue; }
    const Q = quad(o, 0, 0, o.w, o.h, e), cx = (Q[0][0] + Q[2][0]) / 2, cy = (Q[0][1] + Q[2][1]) / 2, sz = Math.hypot(Q[1][0] - Q[3][0], Q[1][1] - Q[3][1]) * .5;
    if (o.kind === 2) { /* 빠진 판: 흙 구덩이(위 두 변 그늘) + 부스러기 + 풀/수정 */
      poly(Q); x.fillStyle = wk ? '#2c323c' : '#4a3a2c'; x.fill(); x.save(); poly(Q); x.clip(); x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 7; x.beginPath(); x.moveTo(Q[3][0], Q[3][1]); x.lineTo(Q[0][0], Q[0][1]); x.lineTo(Q[1][0], Q[1][1]); x.stroke();
      x.fillStyle = wk ? 'rgba(120,140,160,.18)' : 'rgba(150,120,90,.25)'; x.beginPath(); x.ellipse(cx + 3, cy + 2, sz * .55, sz * .22, 0, 0, T); x.fill(); x.restore();
      x.strokeStyle = K.lo; x.lineWidth = 1; poly(Q); x.stroke(); rubble(cx, cy + 1, sz * .9, 5, o.x * 3 + o.y);
      if (!wk) { x.strokeStyle = '#6a8a3a'; x.lineWidth = 1.2; x.lineCap = 'round'; for (let i = 0; i < 5; i++) { const bx = cx - sz * .3 + i * 2.4; x.beginPath(); x.moveTo(bx, cy + 3); x.quadraticCurveTo(bx + (i - 2) * 1.2, cy - 3, bx + (i - 2) * 2.2, cy - 7 - (i % 2) * 3); x.stroke(); } }
      else { for (let i = 0; i < 3; i++) { const ax = cx + (i - 1) * 5, ay = cy + 2 - (i % 2) * 2; x.fillStyle = i % 2 ? '#5fd8c8' : '#2a8a86'; x.beginPath(); x.moveTo(ax - 2, ay); x.lineTo(ax, ay - 7 - i); x.lineTo(ax + 2, ay); x.closePath(); x.fill(); } }
      continue; }
    face(Q, col, o);
    if (o.kind === 3) { /* 깨진 판: 들쭉날쭉 금 + 한쪽이 내려앉아 어두움 */ const a0 = .25 + o.r * .5, P0 = [lerp(Q[0][0], Q[1][0], a0), lerp(Q[0][1], Q[1][1], a0)], P1 = [lerp(Q[3][0], Q[2][0], 1 - a0 * .8), lerp(Q[3][1], Q[2][1], 1 - a0 * .8)], C = [P0];
      for (let i = 1; i < 4; i++) C.push([lerp(P0[0], P1[0], i / 4) + (hsh(o.x + i, o.y) - .5) * sz * .35, lerp(P0[1], P1[1], i / 4) + (hsh(o.y, o.x + i) - .5) * sz * .18]); C.push(P1);
      poly([...C, Q[2], Q[1]]); x.fillStyle = 'rgba(20,12,6,.16)'; x.fill();
      x.beginPath(); C.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.strokeStyle = K.seam; x.lineWidth = 2.2; x.stroke(); x.strokeStyle = K.hi; x.lineWidth = .7; x.save(); x.translate(-.9, -.6); x.stroke(); x.restore();
      rubble(C[2][0], C[2][1] + 2, 8, 2, o.x + o.y * 5); }
    else if (o.r > .86) { /* 가는 금 */ let px = lerp(Q[0][0], Q[1][0], .3 + o.q * .4), py = lerp(Q[0][1], Q[1][1], .3 + o.q * .4); x.beginPath(); x.moveTo(px, py);
      for (let j = 1; j <= 4; j++) { px = lerp(px, cx + (hsh(o.x + j, o.y) - .5) * sz, .55) + (j === 4 ? (Q[2][0] - cx) * .5 : 0); py = lerp(py, cy + (hsh(o.y + j, o.x) - .5) * sz * .5, .55) + (j === 4 ? (Q[2][1] - cy) * .5 : 0); x.lineTo(px, py); }
      if (wk && o.r > .94) { x.strokeStyle = 'rgba(90,240,215,.5)'; x.lineWidth = 2.6; x.stroke(); x.strokeStyle = '#d8fff6'; x.lineWidth = .9; x.stroke(); }
      else { x.strokeStyle = 'rgba(16,10,6,.42)'; x.lineWidth = 1; x.stroke(); } }
    /* 줄눈 이끼: 판 아래쪽 변을 따라 */
    if (o.r < .2) moss(Q[3], Q[2], 3 + Math.floor(o.q * 4), o.x * 7 + o.y);
    else if (o.r < .27) moss(Q[0], Q[3], 3, o.x + o.y * 7);
    else if (o.r < .33) rubble(cx + sz * .2, cy, sz * .6, 3, o.x * 5 + o.y * 2); }
  /* 돌결: 있는 바위 그림을 겹쳐 판에 결을 줌 */
  { const rp = rockPat(); if (rp) { x.save(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = .3; x.fillStyle = rp; x.fill(g.top); x.restore(); } }
  /* 큰 빛·그늘 얼룩(한 번만 굽힘) */
  x.save(); x.globalCompositeOperation = 'soft-light';
  for (const [xx, yy, , own] of g.cells) { if (!own) continue; const h = hsh(xx + 41, yy + 17); if (h > .05) continue; const [sx, sy] = iso(xx, yy), cy = sy + TH / 2, r = 40 + hsh(xx + 3, yy + 8) * 60, lt = hsh(yy + 2, xx + 9) > .5;
    const gg = x.createRadialGradient(sx, cy, 2, sx, cy, r); gg.addColorStop(0, lt ? (wk ? '#bff8ff' : '#ffe0b0') : '#000000'); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = .5; x.fillStyle = gg; x.save(); x.translate(sx, cy); x.scale(1, .5); x.translate(-sx, -cy); x.beginPath(); x.arc(sx, cy, r, 0, T); x.fill(); x.restore(); }
  x.restore();
  /* 가장자리 안쪽 그늘(바닥이 벽 밑에 깔린 듯) */
  x.save(); x.strokeStyle = 'rgba(8,6,10,.32)'; x.lineWidth = 16; x.stroke(g.top); x.strokeStyle = 'rgba(8,6,10,.25)'; x.lineWidth = 6; x.stroke(g.top); x.restore(); }
/* 7장 바닥 결: 이끼 덩이 · 드러난 돌판 · 옥 줄기 */
function plCh7(g) { const own = g.cells.filter(e => e[3]);
  x.save(); x.globalCompositeOperation = 'saturation'; x.globalAlpha = .22; x.fillStyle = '#808080'; x.fill(g.top); x.restore(); /* 형광 끼 빼기 */
  for (const [xx, yy] of own) { const h = hsh(xx + 19, yy + 23); if (h > .16) continue; const [sx, sy] = iso(xx, yy), cx = sx + (hsh(xx, yy + 4) - .5) * 20, cy = sy + TH / 2 + (hsh(xx + 4, yy) - .5) * 8, q = hsh(xx + 2, yy + 31);
    if (h < .05) { /* 드러난 돌판(평평한 여러모 돌) */ const n = 6, R = 12 + q * 14, pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + q * 3, rr2 = R * (.75 + hsh(xx + i, yy + i * 3) * .4); pts.push([cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2 * .5]); }
      const path = () => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); };
      x.save(); x.translate(1.5, 2.5); path(); x.fillStyle = 'rgba(14,34,30,.42)'; x.fill(); x.restore();
      path(); const gg = x.createLinearGradient(cx - R, cy - R * .5, cx + R, cy + R * .5); gg.addColorStop(0, '#a9b5ae'); gg.addColorStop(1, '#78887f'); x.fillStyle = gg; x.fill(); x.strokeStyle = 'rgba(40,56,50,.7)'; x.lineWidth = 1; x.stroke();
      x.strokeStyle = 'rgba(236,244,236,.55)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(pts[3][0], pts[3][1]); x.lineTo(pts[4][0], pts[4][1]); x.lineTo(pts[5][0], pts[5][1]); x.stroke();
      if (q > .5) { x.strokeStyle = 'rgba(40,56,50,.6)'; x.lineWidth = .9; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); x.lineTo(cx + 2, cy); x.lineTo(pts[2][0], pts[2][1]); x.stroke(); }
      x.fillStyle = 'rgba(70,104,58,.85)'; for (let i = 0; i < 4; i++) { const p = pts[(i * 2) % n]; x.beginPath(); x.ellipse(p[0], p[1], 3 + q * 2, 1.6 + q, 0, 0, TAU); x.fill(); } }
    else if (h < .11) { /* 이끼 덩이: 어두운 바탕 + 밝은 윗면 알갱이 */ const n = 5 + Math.floor(q * 4); for (let i = 0; i < n; i++) { const a = i * 2.39 + q * 7, d = 2 + i * 1.8, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * .5, r = 3.4 + hsh(i, xx + yy) * 3;
        x.fillStyle = 'rgba(30,52,30,.75)'; x.beginPath(); x.ellipse(px + .6, py + 1, r, r * .55, 0, 0, TAU); x.fill(); x.fillStyle = i % 2 ? '#56794a' : '#4a6e46'; x.beginPath(); x.ellipse(px, py, r * .9, r * .48, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(160,190,120,.6)'; x.beginPath(); x.ellipse(px - r * .25, py - r * .14, r * .35, r * .15, 0, 0, TAU); x.fill(); } }
    else { /* 옥 줄기: 땅에 드러난 가는 옥빛 결 + 작은 조각 */ let px = cx - 18, py = cy - 4, a = q * 1.2 - .6; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 6; k++) { a += (hsh(xx + k, yy + 7) - .5) * 1.1; px += Math.cos(a) * 7; py += Math.sin(a) * 3.5 + 1; x.lineTo(px, py); }
      x.strokeStyle = 'rgba(20,70,60,.5)'; x.lineWidth = 3.2; x.stroke(); x.strokeStyle = '#7fcfb4'; x.lineWidth = 1.5; x.stroke(); x.strokeStyle = 'rgba(230,255,244,.8)'; x.lineWidth = .6; x.stroke();
      x.fillStyle = '#9fe0c8'; x.beginPath(); x.moveTo(px, py - 4); x.lineTo(px + 2.4, py); x.lineTo(px, py + 1.6); x.lineTo(px - 2.4, py); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(px - .6, py - 2.6, 1.2, 1.6); } } }
/* 7장: 덜 진한 옥·이끼 빛깔(4zo-look CHG를 고쳐 씀) */
Object.assign(CHG[7], { col: '#4f8e7a', ca: .4, ov: .32, lt: '#f2ecc4', dk: '#163a36', la: .45 });
{ const f = chGroundGrade; chGroundGrade = function (Wd, s, g) { const md = plMode(); if (md) { plFloor(g, s, md); return; }
    const c = curCh(); if (c === 7) { const gp = groundPat(Wd); if (gp) { x.save(); x.globalAlpha = .38; x.fillStyle = gp; x.fill(g.top); x.restore(); } }
    const r = f.apply(this, arguments); if (c === 7) plCh7(g); return r; }; }
/* 7장 땅 그림: ground 8번 칸(흙·자갈) — 1장 풀 그림과 다르게 */
{ const f = groundPat; groundPat = function (Wd) { const c0 = Wd.ch >= 4 && CHX[Wd.ch] ? (CHX[Wd.ch].src || Wd.ch) : Wd.ch; if (c0 !== 7) return f.apply(this, arguments); const im = IM.ground; if (!im) return null; if (GPAT[7]) return GPAT[7];
    const S = 320, c = document.createElement('canvas'); c.width = c.height = S * 2; const g2 = c.getContext('2d');
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { g2.save(); g2.translate(a ? S * 2 : 0, b ? S * 2 : 0); g2.scale(a ? -1 : 1, b ? -1 : 1); g2.drawImage(im, 3 * S, S, S, S, 0, 0, S, S); g2.restore(); }
    const p = x.createPattern(c, 'repeat'); if (p.setTransform) p.setTransform(new DOMMatrix().scale(.5, .25).rotate(45)); return GPAT[7] = p; }; }
/* 굴 섬: 풀 테두리 → 돌 테두리, 낭떠러지 어둡게(캐시를 새로 구울 때 한 번) */
{ const f = islandTop; islandTop = function (Wd, s, g, T) { const had = g.tc, c = f.apply(this, arguments), md = plMode(); if (!md || c === had || !c || !g.tw) return c;
    const K = PLX[md], S = c.width / g.tw, gx = c.getContext('2d'); gx.save(); gx.setTransform(S, 0, 0, S, -g.tox * S, -g.toy * S);
    if (s.kind === 'rock') { const ox = x; x = gx; x.save(); x.clip(g.top); plFloor(g, s, md); x.restore(); x = ox; } /* 작은 바위섬은 chGroundGrade를 안 거침 */
    gx.globalCompositeOperation = 'multiply'; gx.fillStyle = K.cliff; gx.fill(g.cliff); gx.globalCompositeOperation = 'source-over';
    gx.fillStyle = K.lip; gx.fill(g.lip); gx.strokeStyle = K.edge; gx.lineWidth = 2.2; gx.stroke(g.edge); gx.strokeStyle = K.hi; gx.lineWidth = 1; gx.save(); gx.translate(0, -1.5); gx.stroke(g.edge); gx.restore(); gx.restore(); return c; }; }
/* ---- 굴 가장자리 화로·수정 ---- */
function plProps() { const Wd = G.Wd, md = plMode(); if (!md) return null; if (Wd.plP && Wd.plP.md === md) return Wd.plP.L; const L = [], ends = [];
  for (const b of Wd.bridges || []) for (const i of b.ends || []) ends.push([i % Wd.W + .5, ((i / Wd.W) | 0) + .5]);
  for (const s of Wd.islands) { if (s.kind === 'rock' || !s.poly) continue; let acc = 99, n = 0; const P = s.poly;
    for (let i = 0; i < P.length && n < 10; i++) { const a = P[i], b = P[(i + 1) % P.length]; acc += hyp(b[0] - a[0], b[1] - a[1]); if (acc < 3.4) continue;
      const dx = s.cx - a[0], dy = s.cy - a[1], l = hyp(dx, dy) || 1, px = a[0] + dx / l * 1.05, py = a[1] + dy / l * 1.05;
      if (!walk(Wd, px, py) || ends.some(e => hyp(e[0] - px, e[1] - py) < 2.2)) continue; acc = 0; n++;
      const h = hsh(Math.floor(px * 7), Math.floor(py * 7)); L.push({ k: 'plp', x: px, y: py, kind: md === 'wk' ? (h < .22 ? 'fire' : 'crys') : (h < .2 ? 'crys' : 'fire'), sd: h * 100, md }); } }
  Wd.plP = { md, L }; return L; }
function plFire(o, sx, sy, t) { const wk = o.md === 'wk', f = .85 + Math.sin(t * 13 + o.sd) * .08 + Math.sin(t * 21 + o.sd * 2) * .06;
  shadow(sx, sy, 14);
  /* 돌기둥: 왼쪽 밝게, 오른쪽 어둡게 */
  const g = x.createLinearGradient(sx - 9, 0, sx + 9, 0); g.addColorStop(0, '#9a8e80'); g.addColorStop(.5, '#6e645a'); g.addColorStop(1, '#3e3730'); x.fillStyle = g;
  x.beginPath(); x.moveTo(sx - 9, sy); x.lineTo(sx - 6.5, sy - 24); x.lineTo(sx + 6.5, sy - 24); x.lineTo(sx + 9, sy); x.ellipse(sx, sy, 9, 4, 0, 0, Math.PI); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(20,14,10,.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(sx - 7.6, sy - 12); x.lineTo(sx + 7.6, sy - 12); x.stroke();
  /* 쇠 그릇 */ x.fillStyle = '#2e2622'; x.beginPath(); x.ellipse(sx, sy - 26, 12, 5, 0, 0, TAU); x.fill(); x.fillStyle = '#4a3c32'; x.beginPath(); x.ellipse(sx, sy - 27, 11, 4.2, 0, 0, TAU); x.fill();
  x.fillStyle = wk ? '#2a6a66' : '#7a2a10'; x.beginPath(); x.ellipse(sx, sy - 27, 8.5, 3, 0, 0, TAU); x.fill();
  /* 불꽃: 바깥·가운데·속 세 겹 */
  x.save(); x.globalCompositeOperation = 'lighter'; const A = lightW(sx, sy - 40, 30, .9);
  const C = wk ? ['rgba(60,200,190,', 'rgba(140,250,230,', 'rgba(230,255,250,'] : ['rgba(230,90,20,', 'rgba(255,170,50,', 'rgba(255,240,190,'];
  [[9, 20, 0], [6, 14, 1], [3, 8, 2]].forEach(([w, h, i]) => { x.fillStyle = C[i] + (A * (.75 - i * .1)) + ')'; for (let k = -1; k <= 1; k++) { const hh = h * f * (k ? .7 : 1) * (1 + Math.sin(t * 9 + k * 2 + o.sd) * .12), ox = k * w * .5 + Math.sin(t * 7 + k + o.sd) * 1.2;
      x.beginPath(); x.moveTo(sx + ox - w * .45, sy - 27); x.quadraticCurveTo(sx + ox - w * .5, sy - 27 - hh * .55, sx + ox + Math.sin(t * 5 + k) * 2, sy - 27 - hh); x.quadraticCurveTo(sx + ox + w * .5, sy - 27 - hh * .55, sx + ox + w * .45, sy - 27); x.closePath(); x.fill(); } });
  x.restore();
  if (Math.random() < .05 && G.parts.length < 300) G.parts.push({ k: 'spark', x: o.x + rnd(-.1, .1), y: o.y + rnd(-.1, .1), z: 34, vx: rnd(-.4, .4), vy: rnd(-.4, .4), vz: rnd(40, 90), t: 0, life: rnd(.6, 1.1), c: wk ? '#c8fff4' : '#ffc070', s: 1.6 }); }
function plCrys(o, sx, sy, t) { const wk = o.md === 'wk', pu = .8 + Math.sin(t * 1.8 + o.sd) * .2, base = wk ? ['#2a8a86', '#5fd8c8', '#d8fff6'] : ['#7a4a2a', '#e0a050', '#fff0c8'];
  shadow(sx, sy, 15);
  { x.save(); x.globalCompositeOperation = 'lighter'; const A = lightW(sx, sy - 18, 34, .35 * pu), gl = x.createRadialGradient(sx, sy - 16, 2, sx, sy - 16, 30); gl.addColorStop(0, wk ? `rgba(120,250,230,${A})` : `rgba(255,190,100,${A})`); gl.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gl; x.beginPath(); x.arc(sx, sy - 16, 30, 0, TAU); x.fill(); x.restore(); }
  const S = [[-8, 2, 16, 5, -.35], [7, 3, 13, 4.5, .3], [0, 0, 30, 6.5, -.05], [-3, 4, 11, 4, -.6]];
  for (const [ox, oy, h, w, tl] of S) { const bx = sx + ox, by = sy + oy, tx = bx + Math.sin(tl) * h, ty = by - Math.cos(tl) * h, nx = Math.cos(tl) * w, ny = Math.sin(tl) * w;
    /* 왼쪽 면(밝음) · 오른쪽 면(어두움) · 가운데 날 */
    x.fillStyle = base[1]; x.beginPath(); x.moveTo(bx - nx, by - ny); x.lineTo(tx - nx * .35, ty - ny * .35 + 3); x.lineTo(tx, ty); x.lineTo(bx, by + 1.5); x.closePath(); x.fill();
    x.fillStyle = base[0]; x.beginPath(); x.moveTo(bx + nx, by + ny); x.lineTo(tx + nx * .35, ty + ny * .35 + 3); x.lineTo(tx, ty); x.lineTo(bx, by + 1.5); x.closePath(); x.fill();
    x.strokeStyle = base[2]; x.lineWidth = 1; x.globalAlpha = .55 + pu * .4; x.beginPath(); x.moveTo(bx, by + 1); x.lineTo(tx, ty); x.stroke(); x.globalAlpha = 1;
    x.strokeStyle = 'rgba(10,20,24,.45)'; x.lineWidth = .8; x.beginPath(); x.moveTo(bx + nx, by + ny); x.lineTo(tx + nx * .35, ty + ny * .35 + 3); x.lineTo(tx, ty); x.stroke(); }
  if (Math.random() < .03 && G.parts.length < 300) G.parts.push({ k: 'puff', x: o.x + rnd(-.2, .2), y: o.y + rnd(-.2, .2), z: rnd(10, 30), vx: 0, vy: 0, vz: rnd(10, 30), t: 0, life: rnd(.8, 1.4), c: base[2], s: rnd(1, 1.8) }); }
{ const f = funSort; funSort = function (L, vis) { f.apply(this, arguments); const PL = plProps(); if (PL) for (const o of PL) if (vis(o.x, o.y)) L.push([o.x + o.y, 8, o]); }; }
{ const f = funDraw; funDraw = function (o) { if (o.k !== 'plp') return f.apply(this, arguments); const [sx, sy] = iso(o.x, o.y); if (o.kind === 'fire') plFire(o, sx, sy, G.t); else plCrys(o, sx, sy, G.t); }; }
/* 바닥에 비치는 불빛(땅 그리기 단계) */
{ const f = edgeGround; edgeGround = function () { const PL = plProps(); if (PL) { const V = view(), [l, tp, r, b] = [-V.ox / V.Z - 120, -V.oy / V.Z - 120, (lay.cw - V.ox) / V.Z + 120, (lay.ch - V.oy) / V.Z + 120]; x.save(); x.globalCompositeOperation = 'lighter';
      for (const o of PL) { const [sx, sy] = iso(o.x, o.y); if (sx < l || sx > r || sy < tp || sy > b) continue; const K = PLX[o.md], fire = o.kind === 'fire', fl = fire ? .85 + Math.sin(G.t * 11 + o.sd) * .1 : .8 + Math.sin(G.t * 1.8 + o.sd) * .15, c = fire ? (o.md === 'wk' ? [110, 240, 220] : [255, 150, 60]) : K.light, A = lightW(sx, sy, 110, .45 * fl);
        const gg = x.createRadialGradient(sx, sy, 4, sx, sy, 110); gg.addColorStop(0, `rgba(${c},${A})`); gg.addColorStop(1, `rgba(${c},0)`); x.fillStyle = gg; x.save(); x.translate(sx, sy); x.scale(1, .5); x.beginPath(); x.arc(0, 0, 110, 0, TAU); x.fill(); x.restore(); }
      x.restore(); } return f.apply(this, arguments); }; }
/* ---- 번개 정령: 빛 받는 둥근 몸 + 푸른 테두리 빛 + 꼬리·뿔·궤도 구슬 ---- */
function spBall(cx, cy, r, c0, c1, c2) { const g = x.createRadialGradient(cx - r * .35, cy - r * .4, r * .08, cx, cy, r * 1.15); g.addColorStop(0, c0); g.addColorStop(.5, c1); g.addColorStop(1, c2); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
spBolt = function (sx, y, r, tr, t) { const [ax, ay] = iso(SP.x, SP.y), [bx, by] = iso(SP.x - SP.vx * .25, SP.y - SP.vy * .25); let ux = bx - ax, uy = by - ay; if (hyp(ux, uy) < 2) { ux = -Math.cos(t * 1.6) * 8; uy = 5; } const ul = hyp(ux, uy) || 1; ux /= ul; uy /= ul; const px = -uy, py = ux;
  const fl = Math.floor(t * 14), on = k => hsh(fl, k) > .35;
  /* 궤도 구슬(뒤쪽 것 먼저) */
  const M = []; if (tr >= 2) { const n = tr >= 4 ? 3 : 2; for (let i = 0; i < n; i++) { const a = t * 3.4 + i * TAU / n; M.push([sx + Math.cos(a) * r * 1.75, y + Math.sin(a) * r * .55 - r * .1, Math.sin(a)]); } }
  const orb = m => spBall(m[0], m[1], r * .2, '#fffdf0', '#ffd860', '#b87010');
  for (const m of M) if (m[2] < 0) orb(m);
  /* 꼬리: 뒤로 갈수록 작아지는 빛덩이 셋 */
  for (let i = 3; i >= 1; i--) { const d = r * (.5 + i * .55), wob = Math.sin(t * 7 - i * 1.3) * r * .28, cx = sx + ux * d + px * wob, cy = y + uy * d + py * wob, rr2 = r * (.6 - i * .12);
    x.globalAlpha = .5 + (3 - i) * .15; spBall(cx, cy, rr2, '#fff6d0', '#f0c040', 'rgba(170,100,20,.2)'); } x.globalAlpha = 1;
  /* 뿔: 끝으로 갈수록 가늘고 밝은 번개 뿔(그늘 쪽 어둡게) */
  const nh = tr >= 4 ? 5 : tr >= 3 ? 3 : 2, sp = tr >= 4 ? .42 : .62;
  for (let i = 0; i < nh; i++) { const a = -Math.PI / 2 + (i - (nh - 1) / 2) * sp - ux * .15, L = r * (1.45 + tr * .12 + (i === (nh - 1) / 2 ? .3 : 0)) * (1 + Math.sin(t * 9 + i) * .05), b0 = a - .2, b1 = a + .2;
    const X0 = sx + Math.cos(b0) * r * .8, Y0 = y + Math.sin(b0) * r * .8, X1 = sx + Math.cos(b1) * r * .8, Y1 = y + Math.sin(b1) * r * .8, TX = sx + Math.cos(a) * L, TY = y + Math.sin(a) * L, MX = sx + Math.cos(a + .1) * L * .62, MY = y + Math.sin(a + .1) * L * .62;
    const g = x.createLinearGradient(sx, y, TX, TY); g.addColorStop(0, '#b06a10'); g.addColorStop(.55, '#f2c03a'); g.addColorStop(1, '#fff8d8'); x.fillStyle = g;
    x.beginPath(); x.moveTo(X0, Y0); x.lineTo(MX - 1.5, MY); x.lineTo(TX, TY); x.lineTo(MX + 2.5, MY + 1); x.lineTo(X1, Y1); x.closePath(); x.fill(); x.strokeStyle = 'rgba(170,230,255,.8)'; x.lineWidth = .9; x.beginPath(); x.moveTo(MX + 2.5, MY + 1); x.lineTo(TX, TY); x.stroke(); }
  /* 몸: 왼쪽 위에서 빛을 받는 둥근 몸, 아래쪽 그늘, 땅 반사, 속에서 뛰는 빛 */
  spBall(sx, y, r, '#fffdf2', '#f6cc48', '#a65e0c');
  x.save(); x.beginPath(); x.arc(sx, y, r, 0, TAU); x.clip();
  { const g = x.createRadialGradient(sx + r * .45, y + r * .6, r * .1, sx + r * .45, y + r * .6, r * 1.1); g.addColorStop(0, 'rgba(80,36,0,.38)'); g.addColorStop(1, 'rgba(80,36,0,0)'); x.fillStyle = g; x.fillRect(sx - r, y - r, r * 2, r * 2); }
  x.fillStyle = 'rgba(255,220,160,.22)'; x.beginPath(); x.ellipse(sx, y + r * 1.05, r * .8, r * .32, 0, 0, TAU); x.fill(); /* 땅에서 올라온 반사 */
  { const hb = .55 + Math.sin(t * 6) * .25, g = x.createRadialGradient(sx, y + r * .05, 0, sx, y + r * .05, r * .55); g.addColorStop(0, `rgba(255,255,240,${.45 * hb})`); g.addColorStop(1, 'rgba(255,255,240,0)'); x.fillStyle = g; x.fillRect(sx - r, y - r, r * 2, r * 2); }
  x.restore();
  /* 테두리 빛(오른쪽 위 푸른빛) + 반짝 점 */
  x.strokeStyle = 'rgba(190,240,255,.95)'; x.lineWidth = Math.max(1.2, r * .12); x.lineCap = 'round'; x.beginPath(); x.arc(sx, y, r * .93, -1.35, .35); x.stroke();
  x.strokeStyle = 'rgba(110,190,255,.4)'; x.lineWidth = 1; x.beginPath(); x.arc(sx, y, r * 1.03, 0, TAU); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.ellipse(sx - r * .4, y - r * .46, r * .2, r * .11, -.6, 0, TAU); x.fill();
  spEyes(sx - ux * r * .12, y + r * .04, r, '#4a2a04');
  /* 짧게 튀는 번개: 뿔 끝 → 구슬·옆으로(깜박이며) */
  x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = `rgba(220,245,255,${lightW(sx, y, r * 3, .85)})`; x.lineWidth = 1.1; x.lineJoin = 'miter';
  const arc = (X0, Y0, X1, Y1, k) => { x.beginPath(); x.moveTo(X0, Y0); for (let j = 1; j < 4; j++) { const u = j / 4; x.lineTo(lerp(X0, X1, u) + (hsh(fl + j, k) - .5) * r * .5, lerp(Y0, Y1, u) + (hsh(k, fl + j) - .5) * r * .5); } x.lineTo(X1, Y1); x.stroke(); };
  for (const [i, m] of M.entries()) if (on(i + 3)) arc(sx + (m[0] - sx) * .45, y + (m[1] - y) * .45, m[0], m[1], i + 5);
  for (let i = 0; i < tr; i++) if (on(i + 11)) { const a = hsh(fl, i + 20) * TAU; arc(sx + Math.cos(a) * r, y + Math.sin(a) * r, sx + Math.cos(a) * r * 1.8, y + Math.sin(a) * r * 1.4, i + 30); }
  x.restore();
  for (const m of M) if (m[2] >= 0) orb(m);
  /* 20단계: 머리 위 기울어진 빛 고리 */
  if (tr >= 4) { x.lineWidth = 2; for (let i = 0; i < 10; i++) { const a = t * 1.6 + i * TAU / 10, a2 = a + .38, front = Math.sin(a + .2) > 0; x.strokeStyle = front ? 'rgba(255,246,200,.95)' : 'rgba(255,220,120,.45)'; x.beginPath(); x.ellipse(sx, y - r * 1.7, r * 1.05, r * .3, 0, a, a2); x.stroke(); } } };
/* 정령 뒤 빛: 번개 정령은 작고 옅게(해처럼 보이던 큰 노란 빛 줄임) */
{ const f = spGlow; spGlow = function (sx, y, r, c, a) { if (c === SPB.bolt.c) return f.call(this, sx, y, r * .62, 'rgba(255,236,170,.9)', a * .5); return f.apply(this, arguments); }; }
/* 정령 둘레 알갱이(모든 갈래) */
{ const f = spDraw; spDraw = function (P) { f.apply(this, arguments); if (!spOn(P) || P.dead || !G.parts || G.parts.length > 320) return; const S = spOf(P), tr = spTier(S); if (!tr || Math.random() > .1 + tr * .06) return;
    const br = S.br, z = 64 + tr * 3 + Math.sin(G.t * 3) * 4 - 6, c = br === 'bolt' ? pick(['#fff4b0', '#bfeaff', '#ffd860']) : br === 'gust' ? pick(['#dff6ff', '#9fe4ff']) : pick(['#ffffff', '#e8e0ff']);
    G.parts.push(br === 'bolt' ? { k: 'spark', x: SP.x + rnd(-.15, .15), y: SP.y + rnd(-.15, .15), z, vx: rnd(-1.4, 1.4), vy: rnd(-1.4, 1.4), vz: rnd(-30, 40), t: 0, life: rnd(.25, .5), c, s: 1.3 }
      : { k: 'puff', x: SP.x + rnd(-.2, .2), y: SP.y + rnd(-.2, .2), z, vx: -SP.vx * .2 + rnd(-.2, .2), vy: -SP.vy * .2 + rnd(-.2, .2), vz: rnd(-10, 10), t: 0, life: rnd(.4, .8), c, s: rnd(1.2, 2.2) }); }; }

/* ---------- 움직이는 공기 (12/7 r19 '굴·이번 주 굴이 멈춘 그림 같다', '7장 섬 가운데 큰 흰 안개') ----------
   1) 굴·이번 주 굴: 바닥에 낮게 깔려 천천히 흘러가는 안개 띠(세상에 붙어 있어 카메라가 움직이면 같이 지나감),
      화로 위로 튀어 오르는 불티, 수정 끝에서 가끔 반짝, 화로 빛 안에 떠도는 먼지.
   2) 보통 장: 섬 위로 비스듬히 떨어지는 햇살 기둥 한두 개(땅에 닿는 빛 웅덩이 + 기둥 안 먼지). 싸울 땐 옅게.
   3) 7장 시든 땅(서리): 흰 안개처럼 번지던 바탕(옅은 흰색 .55)을 줄이고, 얼음 조각·서리 낀 풀·언 웅덩이로 결을 준다.
   더하기 그림은 모두 lightW로 빛 예산을 받는다. 그래픽 품질 '낮음'이면 안개·햇살·반짝은 그리지 않고 불티만 조금.
   글씨 없음(한국어·영어 같음). 함수는 감싸서 바꾼다(다른 파일을 덜 건드리게). */
const AIR = { lo: () => OPT.q === 'lo' };
/* 세상에 붙은 자리를 카메라 둘레 창 안에서 되풀이(창 밖으로 나가면 반대편에서 들어옴) */
const airWrap = (v, c, W) => c - W / 2 + ((((v - (c - W / 2)) % W) + W) % W);
/* ---- 1) 굴 안개 띠(땅 그리기 단계, 적·주인공 아래) ---- */
function airFog() { const md = plMode(); if (!md || AIR.lo()) return; const wk = md === 'wk', [cx, cy] = iso(G.cam[0], G.cam[1]), V = view(), W = lay.cw / V.Z * 1.5, H = lay.ch / V.Z * 1.5, t = G.t;
  const col = wk ? '176,214,232' : '206,186,164';
  for (let i = 0; i < 7; i++) { const s1 = (i * .618034) % 1, s2 = (i * .414214 + .2) % 1, sp = (wk ? 7 : 10) * (.6 + (i % 3) * .3) * (i % 2 ? 1 : -1),
      px = airWrap(s1 * 2000 + t * sp, cx, W), py = airWrap(s2 * 1500 + Math.sin(t * .11 + i) * 18, cy, H), rx = 150 + (i % 4) * 45, ry = rx * .2, a = (.25 + (i % 3) * .06) * (.75 + .25 * Math.sin(t * .3 + i * 1.7)); /* r20 '안개가 안 보임': 1.8배 */
    const g = x.createRadialGradient(0, 0, 0, 0, 0, rx); /* 옮긴 뒤 좌표(0,0) 기준 */ g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.6, `rgba(${col},${a * .55})`); g.addColorStop(1, `rgba(${col},0)`);
    x.save(); x.fillStyle = g; x.translate(px, py); x.scale(1, ry / rx); x.beginPath(); x.arc(0, 0, rx, 0, TAU); x.fill(); x.restore(); } }
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments); airFog(); return r; }; }
/* ---- 1) 화로 불티 · 수정 반짝 · 화로 빛 속 먼지(공중 단계) ---- */
function airProps() { const PL = plProps(); if (!PL) return; const V = view(), l = -V.ox / V.Z - 80, tp = -V.oy / V.Z - 120, r = (lay.cw - V.ox) / V.Z + 80, b = (lay.ch - V.oy) / V.Z + 80, t = G.t, lo = AIR.lo();
  x.save(); x.lineCap = 'round';
  for (const o of PL) { const [sx, sy] = iso(o.x, o.y); if (sx < l || sx > r || sy < tp || sy > b) continue; const wk = o.md === 'wk';
    if (o.kind === 'fire') { /* 불티: 그릇에서 튀어 올라 흔들리며 식음 */ const n = lo ? 3 : 13; x.globalCompositeOperation = 'lighter'; /* r20: 불티 거의 두 배(낮음은 3개) */
      for (let i = 0; i < n; i++) { const sd = o.sd + i * 13.7, k = (t * (.45 + hsh(i, o.sd | 0) * .35) + hsh(o.sd | 0, i + 3)) % 1, hx = sx + (hsh(i + 5, o.sd | 0) - .5) * 14 + Math.sin(t * 2.3 + sd) * 7 * k, hy = sy - 30 - k * (80 + (i % 3) * 30);
        const A = lightW(hx, hy, 6, (1 - k) * .95); if (A <= .02) continue; x.strokeStyle = wk ? `rgba(170,255,240,${A})` : k < .45 ? `rgba(255,214,120,${A})` : `rgba(255,120,40,${A})`; x.lineWidth = 2.4 - k * 1.2;
        x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx - Math.cos(t * 2.3 + sd) * 2, hy + 4); x.stroke(); }
      if (!lo) { /* 화로 빛 속 먼지: 빛 둘레를 느리게 떠돎(더하기 아님) */ x.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 6; i++) { const a = t * (.08 + i * .015) + i * 1.9 + o.sd, d = 22 + (i * 17) % 60, mx = sx + Math.cos(a) * d, my = sy - 20 - ((t * 6 + i * 23) % 70) + Math.sin(a) * d * .3;
          x.globalAlpha = .62 * Math.sin(((t * 6 + i * 23) % 70) / 70 * Math.PI); x.fillStyle = wk ? '#dff8ff' : '#ffe6c4'; x.beginPath(); x.arc(mx, my, 1.1, 0, TAU); x.fill(); } x.globalAlpha = 1; } }
    else if (!lo) { /* 수정 반짝: 끝 하나에서 짧게 네 갈래 별 */ const ph = (t * .5 + hsh(o.sd | 0, 7)) % 1.6; if (ph > .6) continue; /* r20: 반짝이 더 자주 */ const k = Math.sin(ph / .6 * Math.PI), tip = [[0, -30], [-13, -14], [10, -15]][Math.floor(hsh(o.sd | 0, Math.floor(t * .5 / 1.6)) * 3)];
      const gx = sx + tip[0], gy = sy + tip[1], A = lightW(gx, gy, 16, k); if (A <= .02) continue; x.globalCompositeOperation = 'lighter'; x.strokeStyle = wk ? `rgba(220,255,250,${A})` : `rgba(255,244,214,${A})`; x.lineWidth = 1.3;
      const L = 4 + k * 8; x.beginPath(); x.moveTo(gx - L, gy); x.lineTo(gx + L, gy); x.moveTo(gx, gy - L); x.lineTo(gx, gy + L); x.stroke(); x.lineWidth = .9; x.beginPath(); x.moveTo(gx - L * .4, gy - L * .4); x.lineTo(gx + L * .4, gy + L * .4); x.moveTo(gx + L * .4, gy - L * .4); x.lineTo(gx - L * .4, gy + L * .4); x.stroke();
      x.fillStyle = `rgba(255,255,255,${A})`; x.beginPath(); x.arc(gx, gy, 1.6, 0, TAU); x.fill(); } }
  x.restore(); }
/* ---- 2) 보통 장 햇살 기둥: 세상 칸 11개마다 자리(35%), 카메라에 가까운 둘만 ---- */
function airShafts() { if (AIR.lo() || dgOn() || G.ambOff || typeof ambCh !== 'function') return; const k = ambCh(); if (!k || !AMB[k]) return; const S = 11, cx = G.cam[0], cy = G.cam[1], C = [];
  for (let a = Math.floor(cx / S) - 1; a <= Math.floor(cx / S) + 1; a++) for (let b = Math.floor(cy / S) - 1; b <= Math.floor(cy / S) + 1; b++) { if (hsh(a + 101, b + 57) > .4) continue; const wx = (a + .2 + hsh(a, b + 9) * .6) * S, wy = (b + .2 + hsh(a + 3, b) * .6) * S; if (!walk(G.Wd, wx, wy)) continue; C.push([hyp(wx - cx, wy - cy), wx, wy, a * 31 + b]); }
  C.sort((p, q) => p[0] - q[0]); if (!C.length) return; const t = G.t, fk = G.sunK == null ? 1 : G.sunK, rgb = [1, 3, 5].map(i => parseInt(AMB[k].tint.slice(i, i + 2), 16)).join(',');
  x.save(); x.globalCompositeOperation = 'lighter';
  for (const [, wx, wy, sd] of C.slice(0, 2)) { const [sx, sy] = iso(wx, wy), br = (.55 + .45 * Math.sin(t * .21 + sd)) * fk, w = 44 + (((sd % 3) + 3) % 3) * 14, H = 460, dx = -H * .42;
    const A = lightW(sx + dx / 2, sy - H / 2, 160, .24 * br); if (A <= .01) continue;
    const g = x.createLinearGradient(sx + dx, sy - H, sx, sy); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(.55, `rgba(${rgb},${A})`); g.addColorStop(1, `rgba(${rgb},${A * .5})`); x.fillStyle = g;
    x.beginPath(); x.moveTo(sx + dx - w * 1.5, sy - H); x.lineTo(sx + dx + w * 1.5, sy - H); x.lineTo(sx + w, sy); x.lineTo(sx - w, sy); x.closePath(); x.fill();
    /* 땅에 닿은 빛 웅덩이 */ const pg = x.createRadialGradient(sx, sy, 2, sx, sy, w * 2.2); pg.addColorStop(0, `rgba(${rgb},${A * 1.1})`); pg.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = pg; x.save(); x.translate(sx, sy); x.scale(1, .45); x.beginPath(); x.arc(0, 0, w * 2.2, 0, TAU); x.fill(); x.restore();
    /* 기둥 안 먼지: 빛 속에서만 반짝이며 천천히 내려옴 */
    for (let i = 0; i < 9; i++) { const u = ((t * (.025 + (i % 3) * .01) + i * .137) % 1), px = lerp(sx + dx, sx, u) + Math.sin(t * .7 + i * 2.1) * w * .7, py = lerp(sy - H, sy, u);
      x.fillStyle = `rgba(255,252,235,${A * 3.2 * Math.sin(u * Math.PI)})`; x.beginPath(); x.arc(px, py, 1.2 + (i % 2) * .5, 0, TAU); x.fill(); } }
  x.restore(); }
{ const f = drawBlightAir; drawBlightAir = function () { const r = f.apply(this, arguments); airShafts(); airProps(); return r; }; }
/* ---- 3) 7장 서리 시든 땅: 흰 안개 대신 결 있는 서리 ---- */
{ const f = blDecal; blDecal = function (pk, S) { const c = curCh(); if (c !== 7) return f.apply(this, arguments); const lo = OPT.q === 'lo', R = blightR(pk), key = c + ':' + S + ':' + (lo ? 1 : 0) + ':f2'; if (pk.bd && pk.bdK === key) return pk.bd;
    const rx = R * TW / 2 * 2.1, ry = rx * .5, cv2 = document.createElement('canvas'); cv2.width = Math.ceil(rx * 2 * S); cv2.height = Math.ceil(ry * 2 * S); const gx = cv2.getContext('2d'), bs = blightShape(pk), [px0, py0] = iso(pk.x, pk.y), sd = Math.round(pk.x * 7 + pk.y * 13), rn = i => hsh(sd, i + 300);
    const ox = x; x = gx; x.setTransform(S, 0, 0, S, (rx - px0) * S, (ry - py0) * S);
    const pt = (i, m) => { const a = rn(i) * TAU, d = Math.pow(rn(i + 1), m || .5) * R * .85; return iso(pk.x + Math.cos(a) * d, pk.y + Math.sin(a) * d); };
    /* 바탕: 차가운 푸른 회색으로 풀빛을 살짝 죽임(흰 안개 아님) — 옅게, 가장자리 부드럽게 */
    for (const [bx, by, r] of bs.blobs) { const [ax, ay] = iso(bx, by), r2 = r * TW / 2 * 1.2, g = x.createRadialGradient(ax, ay, 0, ax, ay, r2); g.addColorStop(0, 'rgba(150,182,206,.3)'); g.addColorStop(.7, 'rgba(150,182,206,.16)'); g.addColorStop(1, 'rgba(150,182,206,0)');
      x.fillStyle = g; x.save(); x.translate(ax, ay); x.scale(1, .5); x.beginPath(); x.arc(0, 0, r2, 0, TAU); x.fill(); x.restore(); }
    /* 언 웅덩이: 짙은 푸른 테두리 + 밝은 얼음 + 하늘 비친 줄 */
    for (let i = 0; i < (lo ? 2 : 4); i++) { const [ax, ay] = pt(i * 3 + 40, .8), w = 12 + rn(i + 50) * 14, n = 7, Q = []; for (let j = 0; j < n; j++) { const a = j / n * TAU, rr2 = w * (.75 + hsh(sd + i, j) * .4); Q.push([ax + Math.cos(a) * rr2, ay + Math.sin(a) * rr2 * .46]); }
      x.beginPath(); Q.forEach((p, j) => j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fillStyle = 'rgba(170,210,236,.7)'; x.fill(); x.strokeStyle = 'rgba(60,104,150,.6)'; x.lineWidth = 1.2; x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(ax - w * .45, ay - w * .05); x.lineTo(ax - w * .05, ay - w * .2); x.moveTo(ax + w * .05, ay + w * .08); x.lineTo(ax + w * .3, ay - w * .02); x.stroke(); }
    /* 서리 낀 풀: 짧은 흰 풀잎 무더기(아래쪽 푸른 그늘) */
    x.lineCap = 'round'; for (let i = 0; i < (lo ? 8 : 20); i++) { const [ax, ay] = pt(i * 2 + 100); x.fillStyle = 'rgba(50,90,130,.28)'; x.beginPath(); x.ellipse(ax, ay + 1, 6, 2, 0, 0, TAU); x.fill();
      for (let j = 0; j < 5; j++) { const a = -Math.PI / 2 + (j - 2) * .32, L = 4 + hsh(i, j + sd) * 5; x.strokeStyle = j % 2 ? '#f4fbff' : '#cfe4f2'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(ax + (j - 2) * 1.3, ay); x.lineTo(ax + (j - 2) * 1.3 + Math.cos(a) * L, ay + Math.sin(a) * L); x.stroke(); } }
    /* 서리 알갱이: 가운데 쪽에 촘촘히, 작은 마름모(밝은 면·푸른 면) */
    for (let i = 0; i < (lo ? 14 : 40); i++) { const [ax, ay] = pt(i * 2 + 500, .7), r = 1.5 + rn(i + 520) * 3.2; x.fillStyle = '#ffffff'; x.globalAlpha = .55 + rn(i + 530) * .4; x.beginPath(); x.moveTo(ax - r, ay); x.lineTo(ax, ay - r * .55); x.lineTo(ax + r, ay); x.closePath(); x.fill(); x.fillStyle = '#8fb6d4'; x.beginPath(); x.moveTo(ax - r, ay); x.lineTo(ax + r, ay); x.lineTo(ax, ay + r * .5); x.closePath(); x.fill(); } x.globalAlpha = 1;
    /* 서리 꽃(눈송이) 몇 개만, 푸른 선 */
    x.strokeStyle = 'rgba(90,140,190,.7)'; x.lineWidth = 1; for (let i = 0; i < (lo ? 2 : 6); i++) { const [ax, ay] = pt(i * 2 + 600), L = 5 + rn(i + 610) * 6; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + rn(i); x.moveTo(ax, ay); x.lineTo(ax + Math.cos(a) * L, ay + Math.sin(a) * L * .5); } x.stroke(); }
    x = ox; pk.bd = cv2; pk.bdK = key; pk.bdX = px0 - rx; pk.bdY = py0 - ry; pk.bdW = rx * 2; pk.bdH = ry * 2; return cv2; }; }

/* ---------- 오늘의 날리기 도전 링크 (12/7 r19 viral '오늘의 섬에서 87m를 넘겨 보세요') ----------
   주소 경로는 그대로 두고 해시만 붙인다: …/sky.html#toss=87 (숫자 하나뿐, 이름·기기 같은 개인 정보 없음. 애드센스 규칙: 주소 경로 바꾸지 않음).
   그 링크로 열면 시작할 때 작은 알약 '친구 기록 87m 넘기기'가 뜨고, 오른쪽 위 할 일 줄에 오늘 최고(P.flags.td)와 남은 거리가 보인다.
   오늘 날리기 최고가 그 기록을 넘으면 '넘었어요!' 알약. 도전은 P.flags.tch {d, day, beat} — 그날(KST)만.
   링크 만들기: tossChallengeUrl(d) (다른 코드도 부를 수 있음). 순위 창 '날리기 오늘' 칸과 여정 창에 '도전 링크 복사' 단추. */
const TCH = { d: 0, init: 0, pill: null };
{ const m = /(?:^|[#&?])toss=(\d{1,4})(?![\d])/.exec(location.hash || ''); if (m) TCH.d = clamp(+m[1] || 0, 0, 9999); }
function tossChallengeUrl(d) { d = Math.round(+d || 0); const base = location.origin + location.pathname; return d > 0 ? `${base}#toss=${Math.min(9999, d)}` : base; }
function tchNow() { const P = G && G.P; if (!P) return null; const C = P.flags.tch; return C && C.day === kstDay() && C.d > 0 ? C : null; }
const tchBest = () => { const T = G.P.flags.td; return T && T.day === kstDay() ? T.best || 0 : 0; };
function tchPill(s, s2, gold) { TCH.pill = { s, s2, gold, dur: gold ? 5000 : 8000, left: gold ? 5000 : 8000, at: 0 }; } /* 보이는 동안만 시간이 줄어듦(창이 떠 있으면 기다림) */
/* 게임이 처음 돌 때 한 번: 링크로 들어왔으면 오늘 도전으로 적어 둔다(오늘 이미 넘었다면 바로 넘은 상태) */
function tchInit() { if (!G || !G.P || TCH.init === G.P) return; TCH.init = G.P; /* 캐릭터를 바꾸면 그 캐릭터에도 한 번 */ const P = G.P, day = kstDay();
  if (TCH.d > 0) { const C = P.flags.tch; if (!C || C.day !== day || C.d !== TCH.d) P.flags.tch = { d: TCH.d, day, beat: tchBest() > TCH.d ? 1 : 0 }; }
  const C = tchNow(); if (C && !C.beat) tchPill(`친구 기록 ${C.d}m 넘기기`, tchBest() ? `적을 섬 끝에서 날려 보내요 · 오늘 최고 ${tchBest()}m` : '적을 섬 끝에서 날려 보내요'); }
/* 오늘 최고(4za-tossb tbOnToss가 고침)가 도전을 넘었는지 화면 그릴 때마다 본다(숫자 비교 하나라 가벼움) */
function tchCheck() { const C = tchNow(); if (C && !C.beat && tchBest() > C.d) { C.beat = 1; tchPill(`친구 기록 ${C.d}m를 넘었어요!`, `오늘 최고 ${tchBest()}m · 순위 창에서 도전 링크를 보내요`, 1); } }
/* 할 일 줄: 도전이 있으면 그 줄을 먼저 */
{ const f = tdTrack; tdTrack = function () { const C = tchNow(); if (!C) return f.apply(this, arguments); const b = tchBest();
    if (C.beat) return [`친구 기록 ${C.d}m 넘음 ✓`, `오늘 최고 ${b}m`]; return [`친구 기록 ${C.d}m 넘기기`, b ? `오늘 최고 ${b}m · ${C.d - b + 1}m 더` : '적을 섬 끝에서 날려 보내요']; }; }
/* 알약: 위 가운데(메뉴 띠 아래), 글씨 둘. 큰 날리기 장면·창·등장 장면 동안은 안 그림(옅은 글씨 남기지 않음) */
function tchDraw() { const Pl = TCH.pill; if (!Pl) return; const now = performance.now(), dt = Pl.at ? Math.min(100, now - Pl.at) : 0; Pl.at = now; if (PANEL || G.ci || (typeof TOSS !== 'undefined' && TOSS.hud) || G.noHud || G.trans) return;
  Pl.left -= dt; if (Pl.left <= 0) { TCH.pill = null; return; }
  const { cw, ch } = lay, s = clamp(Math.min(cw, ch * 1.8) / 900, .8, 1.25) * optUi(), tch = TOUCH.on, f1 = Math.round(14 * s), f2 = Math.round(10.5 * s);
  x.save(); x.font = `800 ${f1}px system-ui`; const w1 = x.measureText(Pl.s).width; x.font = `600 ${f2}px system-ui`; const w2 = x.measureText(Pl.s2).width, W = Math.max(w1 + 30 * s, w2) + 26 * s, H = f1 + f2 + 16 * s;
  const X = cw / 2 - W / 2, Y = Math.round((tch ? 52 : 92) * s), A = clamp(Pl.left / 400, 0, 1) * clamp((Pl.dur - Pl.left) / 250, 0, 1);
  if (A < .98) x.translate(0, -(1 - A) * 10); /* 나타날 땐 위에서 내려오고, 사라질 땐 위로 — 반투명으로 남지 않게 짧게 */
  x.fillStyle = Pl.gold ? '#ffd166' : 'rgba(30,24,18,.88)'; rr(X, Y, W, H, H / 2); x.fill(); x.lineWidth = 2; x.strokeStyle = Pl.gold ? '#3a2410' : '#ffd166'; x.stroke();
  x.textAlign = 'center'; x.font = `800 ${f1}px system-ui`; x.fillStyle = Pl.gold ? '#3a2410' : '#ffd166'; x.fillText((Pl.gold ? '🏆 ' : '🎯 ') + Pl.s, cw / 2, Y + 6 * s + f1 * .9);
  x.font = `600 ${f2}px system-ui`; x.fillStyle = Pl.gold ? '#5a3a14' : '#ffffff'; x.fillText(Pl.s2, cw / 2, Y + 9 * s + f1 + f2 * .9); x.restore(); }
{ const f = hud; hud = function () { tchInit(); tchCheck(); const r = f.apply(this, arguments); if (G && G.P) tchDraw(); return r; }; }
/* 링크 복사 단추(순위 창 '날리기 오늘' · 여정 창) */
function tchBtn() { const b = G && G.P ? tchBest() : 0;
  return b ? `<div class="sk-row" style="gap:6px;flex-wrap:wrap"><button class="sk-b g" data-tch="copy" data-d="${b}">📋 친구에게 도전 보내기 · ${b}m</button><small style="color:#8a7458">링크에는 거리만 담겨요</small></div>`
    : `<p class="m" style="font-size:11.5px;margin:4px 0">🎯 오늘 날린 기록이 생기면 친구에게 '내 기록 넘기기' 링크를 보낼 수 있어요</p>`; }
function tchCopy(d) { const u = tossChallengeUrl(d), txt = `오늘의 섬에서 ${d}m를 넘겨 보세요! ${u}`;
  const done = () => toast('도전 링크를 복사했어요 · 붙여 넣어 보내요'), fail = () => { try { if (navigator.share) { navigator.share({ text: txt }).catch(() => {}); return; } } catch (e) {} toast(u); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fail); else fail(); }
addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('[data-tch]'); if (!t || !G) return; if (t.dataset.tch === 'copy') tchCopy(+t.dataset.d || 0); });
{ const f = rankHtml; rankHtml = function () { const h = f.apply(this, arguments); if (RK.k !== 'td') return h; const C = tchNow(), i = h.indexOf('<div style="margin:0 -3px 4px">');
    const add = (C ? `<p class="m" style="font-size:11.5px;margin:2px 0">🎯 ${C.beat ? `친구 기록 ${C.d}m 넘음 ✓` : `친구 기록 ${C.d}m 넘기기`}</p>` : '') + tchBtn(); return i < 0 ? h + add : h.slice(0, i) + add + h.slice(i); }; }
{ const f = jrHtml; jrHtml = function () { const h = f.apply(this, arguments), i = h.lastIndexOf('<div style="margin-top:8px">'); if (i < 0 || PCV.sel != null || h.indexOf('data-a="x"', i) < 0) return h;
    return h.slice(0, i) + `<div style="margin:8px 0 2px;font-weight:800;color:#e8dcc8">🎯 날리기 도전</div>` + tchBtn() + h.slice(i); }; }

/* ---------- r19 화면 정리 (12/7 sky-ui · r18 전리품 7 · 빌드 7 · 다시 할 거리 7.5)
   1) 바닥 이름표 쌓기: 겹친 흔한·마법 물건 이름표는 한 판에 '이름 +N개'로(이름난 이상·▲ 더 좋은 장비는 따로)
   2) 가방 비교(휴대폰): '▼ 아래에 더 있어요'가 두 칸에 두 번 → 오른쪽 칸 하나만, 작은 알약으로 글씨를 덜 가림
   3) 한 벌 줄 글씨 대비 · 어두운 물건 그림 테두리·받침
   4) 10레벨 ★ 갈래 그림: 갈래마다 '무엇을 하는지' 모양 그림(나·적·섬 끝·띄우기·끌기·번개) 칸 → 스킬 창 「▦ 갈래 그림」
   5) 날리기 다음 순위('6위까지 12m')는 4za-tossb.js tdrHint ---------- */

/* ---------- 1) 바닥 이름표 쌓기 (5-draw.js 이름표 줄에서 겹침 비키기 전에 부름) ---------- */
const lbMore = n => `+${n}개`;
function lbStack(LB) { const lo = a => a && !a.hi && !String(a.s).includes('▲'), rk = a => a.eq ? a.it.r || 0 : -1;
  for (let i = 0; i < LB.length; i++) { const a = LB[i]; if (!lo(a) || a.n) continue; const M = [a];
    for (let j = LB.length - 1; j > i; j--) { const b = LB[j]; if (!lo(b) || b.n) continue; if (Math.abs(b.sx - a.sx) < (a.w + b.w) / 2 + 2 && Math.abs(b.ty - a.ty) < 16) { M.push(b); LB.splice(j, 1); } }
    if (M.length < 2) continue; const top = M.reduce((p, q) => rk(q) > rk(p) ? q : p, a); /* 무더기에서 가장 좋은 것의 이름을 보임 */
    a.it = top.it; a.eq = top.eq; a.n = M.length - 1; a.s = `${top.s}  ${lbMore(a.n)}`; x.font = '600 10px system-ui'; a.w = x.measureText(a.s).width + 10; }
  return LB; }

/* ---------- 4) 갈래 그림 ----------
   64칸 판 위에 기호를 그림. 글자 하나 + 숫자들:
   E 섬 끝(오른쪽은 허공) · M 나 · G 메아리/지난 자리 나 · F 적 · U 띄우기 · A 움직임 화살(끝 굽힘) · D 지나는 길(점선) · Y 날아가는 화살·창
   Z 번개 · R 고리 · S 기절 별 · B 터짐 · W 벽 · C 구름 · T 표식 · K 종 · Q 덫·말뚝 · L 장판 · V 매 · X 금 · H 깃발 · N 그물 · P 회오리 · J 베기 */
const F2G = {
  pierce: 'E M10,44 Y16,42,30,38 F32,38 U32,38 A36,28,60,16,-6', sweep: 'E M16,42 R16,42,12 F32,30 F34,52 A36,29,60,22 A38,52,60,58',
  bash: 'M8,48 D12,44,26,30 D26,30,42,48 D42,48,54,28 F26,30 F42,48 F54,28 S26,21 S42,39 S54,19', hold: 'M32,42 R32,44,13 R32,44,21 F10,36 F54,36 F32,62 A14,32,4,26 A50,32,60,26 S10,27 S54,27',
  shout: 'M14,42 R14,42,8 F46,26 F54,44 F42,58 A42,28,26,38 A50,44,28,42 A38,56,26,46', flag: 'D4,54,28,44 G6,54 M32,42 H38,42 R34,44,17',
  thspear: 'M8,50 Y12,48,58,26 F24,44 F40,36 Z24,16,24,40 Z40,8,40,32 A26,48,30,58 A44,38,50,48', shsurf: 'E M12,44 L28,42,11 F27,38 F33,47 A31,34,60,20 A37,47,60,56',
  rampart: 'W30,24,30,58 F10,30 F12,54 F50,40 A14,32,26,36 A16,52,26,48 A46,40,34,40 R30,41,22',
  gust: 'M10,42 L24,42,9 F52,40 A50,34,20,34,-12', twister: 'M8,50 P30,48 F30,24 U30,24', bolt: 'M8,44 Y12,44,26,42 F28,42 Z28,42,44,26 F46,26 Z46,26,54,48 F54,50',
  chain: 'F14,28 F50,26 F16,54 F50,54 Z14,28,50,26 Z50,26,50,54 Z50,54,16,54 A17,31,28,38 A47,29,36,38 A19,51,28,46 A47,51,36,46', cloud: 'M30,50 C30,22 Z34,28,52,46 F52,48 Z26,28,12,44 F12,46',
  mist: 'E M6,46 L26,44,15 F22,42 F32,48 A34,38,60,36 A38,50,60,52', updraft: 'E M8,48 L26,46,8 F26,28 U26,28 A30,24,60,30', orbs: 'M32,42 R32,42,9 Z32,42,58,42 Z32,42,6,42 Z32,42,46,20 Z32,42,18,20 Z32,42,46,62 Z32,42,18,62',
  cloudstep: 'D8,54,50,30 G8,54 C52,34 M52,30 F22,46 F36,38 U22,46 U36,38',
  slash3: 'G8,44 G18,44 M28,44 J38,40 F46,42 A50,42,62,42', whirl: 'M32,42 R32,42,10 J22,34 J42,50 F10,32 F54,32 F32,60 A14,30,2,24 A50,30,62,24 A32,58,32,66',
  dashcut: 'G6,46 D6,46,38,42 M38,42 F46,36 F46,48 A50,42,62,42', parry: 'E M12,44 R12,44,8 F26,40 U26,40 A28,28,60,22,-6', mark: 'M8,46 F34,40 T34,40 B34,40 F52,26 F52,56 A40,36,50,28 A40,44,50,52',
  shadow: 'M8,46 J22,42 F30,32 F44,42 F34,54 U30,32 U44,42 U34,54', upcut: 'J38,40 M28,46 F44,42 A44,34,8,38,-20', kick: 'E M8,46 F24,42 F36,28 F38,54 A26,42,34,42 A38,28,60,20 A40,54,60,60',
  tether: 'E M20,42 D20,42,40,26 D20,42,42,54 D20,42,6,30 F40,26 F42,54 F6,30 A42,24,60,16 A44,54,60,62',
  pshot: 'M6,42 Y8,42,60,42 F26,42 F42,42 A24,34,36,34 A40,34,52,34', rain: 'L28,46,14 Y18,18,20,32 Y28,16,30,30 Y38,18,40,32 F26,46 A42,56,60,56', trap: 'E Q20,50 F20,32 U20,32 F34,44 U34,44 A24,22,60,18 A38,36,60,42',
  net: 'M10,44 N44,42 F42,38 F48,46 A38,50,18,48', roll: 'G6,46 F26,42 S26,34 A10,54,46,54,8 M48,46 Y46,42,28,42', hawk: 'E V26,16 F28,34 U28,34 A32,28,60,24',
  hook: 'G6,48 D8,46,44,40 A10,50,38,46 M40,44 F52,42 A54,42,64,40', spring: 'F14,50 A16,46,34,46,-16 R34,52,8 A36,46,52,46,-12 R52,52,6 F52,50', lure: 'M36,42 D36,42,12,48 Q12,48 F50,28 F52,54 A48,30,18,44 A50,52,18,50',
  toll: 'M8,44 R20,42,5 R32,42,5 R44,42,5 F46,40 A50,40,62,40', wave: 'M32,42 R32,42,22 R32,42,14 F8,30 F56,30 F32,64 A12,32,22,36 A52,32,42,36 A32,60,32,52',
  echo: 'M8,46 D12,46,40,42 G40,42 R40,44,9 A46,42,60,42', resound: 'M12,48 G50,32 A16,42,44,30,-8 A46,38,18,48,-8 R12,50,9 R50,34,9',
  clang: 'M10,44 R10,44,12 F36,34 F40,52 X36,34 X40,52 A40,30,60,22 A44,52,60,60', dome: 'M12,48 K12,40,10 F42,40 F52,48 F38,52 K44,44,16 S44,26',
  pullbell: 'E K50,40,8 F22,30 F20,54 F30,42 A24,30,42,36 A22,52,42,44 A32,42,42,40', eleap: 'M8,50 A10,48,26,42,-10 A28,40,42,32,-10 A44,30,56,24,-8 R26,44,6 R42,34,6 R56,26,6',
  stake: 'M8,48 A12,44,36,38,-14 Q40,42 F30,32 F50,34 F44,54 S30,24 S50,26 S44,46 R40,42,13',
};
/* 기술의 속성 색(4z0-elem.js elTag와 같은 규칙) */
const f2El = (P, s) => s.dual && EL_BR[s.dual] ? EL_BR[s.dual][s.obr] : EL_BR[P.cls] ? EL_BR[P.cls][s.br] : 'phys';
function f2Glyph(g, spec, S, ec, N) { N = N || 64; const k = S / N, ops = [...String(spec).matchAll(/([A-Z])([-\d.,]*)/g)].map(m => [m[1], m[2] ? m[2].split(',').map(Number) : []]), edge = ops.some(o => o[0] === 'E');
  g.save(); g.scale(k, k); g.lineCap = g.lineJoin = 'round';
  if (N === 64) { const sk = g.createLinearGradient(0, 0, 0, 64); sk.addColorStop(0, '#bfe3f6'); sk.addColorStop(1, '#e6f4fb'); g.fillStyle = sk; g.fillRect(0, 0, 64, 64);
    if (edge) { g.save(); g.beginPath(); g.rect(0, 0, 46, 64); g.clip(); } /* 섬 끝: 오른쪽이 반듯이 잘린 벼랑 */
    g.fillStyle = '#7a5a36'; g.beginPath(); g.ellipse(edge ? 26 : 32, 46, 31, 17, 0, 0, TAU); g.fill(); /* 섬 옆면 */
    g.fillStyle = '#8cc063'; g.beginPath(); g.ellipse(edge ? 26 : 32, 42, 31, 17, 0, 0, TAU); g.fill(); g.strokeStyle = '#4f7a36'; g.lineWidth = 1.2; g.stroke();
    if (edge) { g.restore(); g.fillStyle = '#5a4026'; g.fillRect(44.5, 27, 3, 32); g.fillStyle = '#8cc063'; g.fillRect(43, 27, 2, 31); g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(49.5, 24); g.lineTo(49.5, 60); g.stroke(); g.setLineDash([]); } }
  const arrow = (x1, y1, x2, y2, bd, c, w) => { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, l = Math.hypot(x2 - x1, y2 - y1) || 1, cx = mx - (y2 - y1) / l * (bd || 0), cy = my + (x2 - x1) / l * (bd || 0), a = Math.atan2(y2 - cy, x2 - cx);
    for (const [cc, ww] of [['rgba(30,20,10,.85)', (w || 2.6) + 2], [c || '#ffffff', w || 2.6]]) { g.strokeStyle = cc; g.lineWidth = ww; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
      g.beginPath(); g.moveTo(x2 - Math.cos(a - .5) * 6, y2 - Math.sin(a - .5) * 6); g.lineTo(x2, y2); g.lineTo(x2 - Math.cos(a + .5) * 6, y2 - Math.sin(a + .5) * 6); g.stroke(); } };
  const man = (x2, y2, gh) => { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x2, y2 + 4, 5, 2, 0, 0, TAU); g.fill(); g.lineWidth = 1.4; g.strokeStyle = gh ? '#7a5ab8' : '#1c2a40';
    if (gh) g.setLineDash([2, 1.5]); g.fillStyle = gh ? 'rgba(226,214,255,.9)' : '#3f86e0'; g.beginPath(); g.moveTo(x2 - 4, y2 + 4); g.lineTo(x2 - 3, y2 - 4); g.lineTo(x2 + 3, y2 - 4); g.lineTo(x2 + 4, y2 + 4); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = gh ? 'rgba(240,234,255,.9)' : '#ffe2c0'; g.beginPath(); g.arc(x2, y2 - 7.5, 3.6, 0, TAU); g.fill(); g.stroke(); g.setLineDash([]); };
  const zig = (x1, y1, x2, y2) => { const n = 5, l = Math.hypot(x2 - x1, y2 - y1) || 1, px = -(y2 - y1) / l, py = (x2 - x1) / l, P = []; for (let i = 0; i <= n; i++) { const t = i / n, j = i && i < n ? (i % 2 ? 3 : -3) : 0; P.push([x1 + (x2 - x1) * t + px * j, y1 + (y2 - y1) * t + py * j]); }
    for (const [cc, ww] of [['rgba(20,30,60,.8)', 4], [ec, 2.6], ['#ffffff', 1]]) { g.strokeStyle = cc; g.lineWidth = ww; g.beginPath(); P.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke(); } };
  const star = (x2, y2, r) => { g.fillStyle = '#ffe066'; g.strokeStyle = '#7a5a10'; g.lineWidth = .9; g.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? r * .4 : r, a = j / 8 * TAU - Math.PI / 2; g.lineTo(x2 + Math.cos(a) * rr, y2 + Math.sin(a) * rr); } g.closePath(); g.fill(); g.stroke(); };
  /* 그리는 차례: 바닥 것 → 길·화살 → 사람·적 → 위 표시 */
  const layer = c => 'LRQWND'.includes(c) ? 0 : 'AYZJP'.includes(c) ? 1 : 'MGFKCHV'.includes(c) ? 2 : 3;
  for (const L of [0, 1, 2, 3]) for (const [c, v] of ops) { if (layer(c) !== L) continue; const [a, b, c2, d, e] = v;
    if (c === 'M') man(a, b); else if (c === 'G') man(a, b, 1);
    else if (c === 'F') { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(a, b + 4, 5, 2, 0, 0, TAU); g.fill(); g.fillStyle = '#d8473a'; g.strokeStyle = '#3a1410'; g.lineWidth = 1.4; g.beginPath(); g.arc(a, b - 1, 4.6, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(a - 2.4, b - 3, 1.6, 1.8); g.fillRect(a + .8, b - 3, 1.6, 1.8); }
    else if (c === 'U') arrow(a, b - 7, a, b - 19, 0, '#fff6a8', 2.4);
    else if (c === 'A') arrow(a, b, c2, d, e, '#ffffff');
    else if (c === 'D') { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.6; g.setLineDash([3, 2.5]); g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); g.setLineDash([]); }
    else if (c === 'Y') { g.strokeStyle = '#3a2a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); g.strokeStyle = '#f0e0c0'; g.lineWidth = 1.4; g.stroke(); const an = Math.atan2(d - b, c2 - a); g.fillStyle = '#f0e0c0'; g.beginPath(); g.moveTo(c2 + Math.cos(an) * 3, d + Math.sin(an) * 3); g.lineTo(c2 + Math.cos(an + 2.5) * 4, d + Math.sin(an + 2.5) * 4); g.lineTo(c2 + Math.cos(an - 2.5) * 4, d + Math.sin(an - 2.5) * 4); g.fill(); }
    else if (c === 'Z') zig(a, b, c2, d);
    else if (c === 'R') { g.strokeStyle = 'rgba(20,20,30,.55)'; g.lineWidth = 3.6; g.beginPath(); g.ellipse(a, b, c2, c2 * .55, 0, 0, TAU); g.stroke(); g.strokeStyle = ec; g.lineWidth = 2; g.stroke(); }
    else if (c === 'S') star(a, b, 4);
    else if (c === 'B') { g.strokeStyle = ec; g.lineWidth = 2.2; for (let j = 0; j < 8; j++) { const an = j / 8 * TAU; g.beginPath(); g.moveTo(a + Math.cos(an) * 7, b + Math.sin(an) * 5); g.lineTo(a + Math.cos(an) * 12, b + Math.sin(an) * 8); g.stroke(); } }
    else if (c === 'W') { g.strokeStyle = '#4a3a2a'; g.lineWidth = 7; g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); g.strokeStyle = '#d8ccb0'; g.lineWidth = 4.4; g.stroke(); }
    else if (c === 'C') { g.fillStyle = '#f4f6fa'; g.strokeStyle = '#6a7890'; g.lineWidth = 1.2; g.beginPath(); g.arc(a - 6, b + 1, 5, 0, TAU); g.arc(a, b - 2, 6.5, 0, TAU); g.arc(a + 7, b + 1, 5, 0, TAU); g.fill(); g.stroke(); g.fill(); }
    else if (c === 'T') { g.strokeStyle = '#ffffff'; g.lineWidth = 1.4; g.beginPath(); g.arc(a, b - 1, 8, 0, TAU); g.moveTo(a - 11, b - 1); g.lineTo(a - 5, b - 1); g.moveTo(a + 5, b - 1); g.lineTo(a + 11, b - 1); g.moveTo(a, b - 12); g.lineTo(a, b - 6); g.stroke(); }
    else if (c === 'K') { const r = c2 || 8; g.fillStyle = 'rgba(240,190,70,.55)'; g.strokeStyle = '#7a5410'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(a - r, b + r * .5); g.quadraticCurveTo(a - r * .9, b - r * 1.1, a, b - r * 1.1); g.quadraticCurveTo(a + r * .9, b - r * 1.1, a + r, b + r * .5); g.closePath(); g.fill(); g.stroke(); }
    else if (c === 'Q') { g.fillStyle = '#6a4a2a'; g.strokeStyle = '#2a1a0a'; g.lineWidth = 1; g.fillRect(a - 5, b - 2, 10, 4); g.strokeRect(a - 5, b - 2, 10, 4); g.fillStyle = '#d8d8e0'; for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(a + j * 3 - 1.4, b - 2); g.lineTo(a + j * 3, b - 6); g.lineTo(a + j * 3 + 1.4, b - 2); g.fill(); } }
    else if (c === 'L') { g.fillStyle = ec; g.globalAlpha = .45; g.beginPath(); g.ellipse(a, b, c2, c2 * .55, 0, 0, TAU); g.fill(); g.globalAlpha = 1; g.strokeStyle = 'rgba(30,30,40,.5)'; g.lineWidth = 1; g.stroke(); }
    else if (c === 'V') { g.strokeStyle = '#3a2410'; g.lineWidth = 3; g.beginPath(); g.moveTo(a - 9, b - 3); g.quadraticCurveTo(a - 4, b - 4, a, b + 2); g.quadraticCurveTo(a + 4, b - 4, a + 9, b - 3); g.stroke(); g.strokeStyle = '#c89a5a'; g.lineWidth = 1.4; g.stroke(); }
    else if (c === 'X') { g.strokeStyle = '#ffffff'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(a - 3, b - 6); g.lineTo(a, b - 2); g.lineTo(a - 2, b + 1); g.lineTo(a + 2, b + 4); g.stroke(); }
    else if (c === 'H') { g.strokeStyle = '#5a3a1a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(a, b + 2); g.lineTo(a, b - 14); g.stroke(); g.fillStyle = ec; g.beginPath(); g.moveTo(a, b - 14); g.lineTo(a + 9, b - 11); g.lineTo(a, b - 8); g.fill(); g.strokeStyle = '#2a2a1a'; g.lineWidth = .8; g.stroke(); }
    else if (c === 'N') { g.strokeStyle = '#e8dcb0'; g.lineWidth = 1; g.beginPath(); g.ellipse(a, b, 11, 7, 0, 0, TAU); for (let j = -8; j <= 8; j += 4) { g.moveTo(a + j, b - 6); g.lineTo(a + j, b + 6); } for (let j = -4; j <= 4; j += 4) { g.moveTo(a - 10, b + j); g.lineTo(a + 10, b + j); } g.stroke(); }
    else if (c === 'P') { for (let j = 0; j < 4; j++) { g.strokeStyle = 'rgba(30,40,30,.55)'; g.lineWidth = 3; g.beginPath(); g.ellipse(a + j * 1.2, b - j * 6, 4 + j * 2.6, 2 + j * 1.1, 0, 0, TAU); g.stroke(); g.strokeStyle = ec; g.lineWidth = 1.8; g.stroke(); } }
    else if (c === 'J') { g.strokeStyle = 'rgba(30,20,10,.7)'; g.lineWidth = 4; g.beginPath(); g.arc(a - 6, b + 2, 10, -1.1, .9); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.stroke(); } }
  g.restore(); }
function f2Canvas(spec, sz, ec, N) { const d = Math.min(2, window.devicePixelRatio || 1), c = document.createElement('canvas'); c.width = c.height = Math.round(sz * d); c.style.width = c.style.height = sz + 'px'; const g = c.getContext('2d'); g.scale(d, d); f2Glyph(g, spec, sz, ec, N); return c; }
const F2LEG = [['M10,15', '나'], ['F10,14', '적'], ['A3,10,17,10', '움직임'], ['F10,18 U10,18', '하늘로 띄움'], ['S10,10', '기절'], ['Z3,15,17,5', '번개']];
function f2gHtml(P) { const L = SKILLS[P.cls].filter(s => F2G[s.id] && FORK2U[s.id]);
  let h = `<div class="sk-f2g"><div class="hd"><button class="sk-b" data-sk="F2X">← 스킬 목록</button><b>★ 10레벨 갈래 그림</b><span class="lg">${F2LEG.map(([sp, n], i) => `<span><i data-f2l="${i}"></i>${n}</span>`).join('')}<span><i class="eg"></i>섬 끝</span></span></div><div class="gr">`;
  for (const s of L) { const lv = P.sk[s.id] || 0, f = P.fork2[s.id], st = f === 3 ? 'on' : f != null ? 'off' : lv >= 10 ? 'can' : 'lk', e = f2El(P, s);
    const tx = st === 'on' ? '★ 골랐어요' : st === 'off' ? '다른 갈래를 골랐어요' : st === 'can' ? '지금 고를 수 있어요' : `스킬 ${lv}/10레벨`;
    h += `<div class="t ${st}" data-sk="${s.id}" style="--ec:${ELEM[e][1]}" title="${esc(FORK2U[s.id][1])}"><i data-f2g="${s.id}"></i><b>${FORK2U[s.id][0]}</b><small>${s.name} · <span style="color:${ELEM[e][1]}">${ELEM[e][0]}</span></small><em>${tx}</em></div>`; }
  h += `<div class="t lg"><b>그림 읽는 법</b><small>스킬마다 하나뿐인 넷째 갈래(스킬 10레벨)가 무엇을 바꾸는지 그림으로 보여요. 칸을 누르면 고르는 칸으로 가요.</small></div></div></div>`; return h; }
function f2gFill(root) { const P = G.P, big = !TOUCH.on && innerHeight > 560;
  root.querySelectorAll('[data-f2g]').forEach(el => { const s = skFind(P, el.dataset.f2g); if (!s) return; el.replaceWith(f2Canvas(F2G[s.id], big ? 96 : 58, ELEM[f2El(P, s)][1])); });
  root.querySelectorAll('[data-f2l]').forEach(el => { const L = F2LEG[+el.dataset.f2l]; el.replaceWith(f2Canvas(L[0], big ? 20 : 17, '#9fe4ff', 20)); }); }
{ const f = render; render = function () { const r = f.apply(this, arguments); try { if (PANEL === 'skill' && G && G.P) f2gPost(); } catch (e) { console.warn(e); } return r; }; }
let F2LAST = null; /* 바로 앞 화면이 갈래 그림이었으면 ★ 갈래 단추가 보이게 굴림 */
function f2gPost() { const P = G.P, two = panel.querySelector('.sk-fit>.sk-two'), from = F2LAST === 'F2G'; F2LAST = SEL; if (!two) return;
  if (SEL === 'F2G') { two.classList.add('f2gv'); two.innerHTML = `<div>${f2gHtml(P)}</div>`; f2gFill(two); return; }
  const bd = panel.querySelector('[data-a="board"]'); if (bd && bd.parentNode && !panel.querySelector('[data-sk="F2G"]')) bd.parentNode.insertAdjacentHTML('beforeend', `<button class="sk-b f2gb" data-sk="F2G">▦ 갈래 그림</button>`);
  /* 고른 스킬의 ★ 갈래 단추 앞에도 같은 그림 */
  const s = SEL && skFind(P, SEL), b = panel.querySelector('button[data-a="fork2"][data-i="3"]'); if (s && b && F2G[s.id]) { const c = f2Canvas(F2G[s.id], 48, ELEM[f2El(P, s)][1]); c.className = 'f2gi'; b.innerHTML = `<span>${b.innerHTML}</span>`; b.prepend(c); b.classList.add('f2gk'); const col = b.closest('.sk-two>div'); if (from && col) col.scrollTop += b.getBoundingClientRect().bottom - col.getBoundingClientRect().bottom + 8; } }

/* ---------- 2·3·4) 모양 ---------- */
const UICSS =
  /* 2) 한 창 두 칸이 모두 '아래에 더'면 오른쪽 칸 하나만 · 알약은 작게 오른쪽에(글씨를 덜 가림) */
  '.sk-fit>.sk-two>div.sk-cm:first-child:has(~div.sk-cm)::after{content:"";padding:0;height:10px;margin-top:-10px;background:linear-gradient(rgba(27,21,16,0),rgba(27,21,16,.85))}'
  + '.sk-fit>.sk-two>div.sk-cm::after{width:max-content;margin:-22px 2px 0 auto;padding:2px 9px;border-radius:10px;background:rgba(27,21,16,.95);border:1px solid #9a7440;font-size:10.5px;bottom:3px;box-shadow:0 1px 4px rgba(0,0,0,.6)}'
  + '@media (max-height:560px){.sk-fit .sk-gc .rs{grid-template-columns:1fr 1fr;gap:0 8px}.sk-fit .sk-gc .r .v{display:none}.sk-fit .sk-gc{margin:2px 0}.sk-fit .sk-gc .ic.nw{width:52px;height:52px}.sk-fit .sk-gc .ic.od{width:38px;height:38px}.sk-fit .sk-gc .vs>b{font-size:12.5px}'
  + '.sk-fit .sk-gc~.sk-acts{margin:2px 0}.sk-fit .sk-gc~.sk-cmp .sk-card{font-size:11px;line-height:1.3}}'
  /* 3) 한 벌 줄: 크림 바탕에 짙은 글씨 */
  + '.sk-pn .sk-kit{color:#3a2a16!important}.sk-pn .sk-kit>b{color:#17692a!important;text-shadow:none!important}.sk-pn .sk-kit small.m,.sk-pn .sk-kit .m{color:#5e4628!important}'
  /* 3) 어두운 물건 그림: 밝은 두 겹 테두리 + 칸 가운데 받침을 밝게 */
  + '.sk-c canvas{filter:drop-shadow(0 0 1px rgba(255,244,220,1)) drop-shadow(0 0 1.2px rgba(255,236,200,.95)) drop-shadow(0 1px 2px rgba(0,0,0,.9)) brightness(1.18) saturate(1.12)}'
  + '.sk-c:not(.r1):not(.r2):not(.r3):not(.r4):has(canvas){background:radial-gradient(circle at 50% 45%,#b09a78 0,#7a6648 38%,#3a2e20 78%,#1c150e 100%)}'
  + '.sk-gc .ic canvas{filter:drop-shadow(0 0 1px rgba(255,244,220,1)) drop-shadow(0 0 1.2px rgba(255,236,200,.95)) brightness(1.15)}'
  /* 4) 갈래 그림 */
  + '.sk-two.f2gv{display:block}.sk-two.f2gv>div{height:100%}.f2gb{margin-left:4px}'
  + '.sk-f2g .hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 6px}.sk-f2g .hd b{color:#f2cf86;font-size:14px}.sk-f2g .hd small{color:#c8b08a;font-size:11.5px}'
  + '.sk-f2g .gr{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}'
  + '.sk-f2g .t{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 4px 4px;border-radius:10px;border:2px solid var(--ec,#8a6a3a);background:linear-gradient(#3a2c1e,#241a12);cursor:pointer;text-align:center;line-height:1.2}'
  + '.sk-f2g .t canvas{border-radius:8px;border:1.5px solid rgba(0,0,0,.6);box-shadow:0 0 0 1px rgba(255,240,210,.35)}.sk-f2g .t b{color:#fff1d0;font-size:12.5px;word-break:keep-all;margin-top:2px}.sk-f2g .t small{color:#c8b08a;font-size:10.5px}.sk-f2g .t em{font-style:normal;font-size:10.5px;font-weight:800;color:#a8906a}'
  + '.sk-f2g .t.on{box-shadow:0 0 0 2px #ffd166,0 0 12px rgba(255,209,102,.6)}.sk-f2g .t.on em{color:#ffd166}.sk-f2g .t.can em{color:#7be08a}.sk-f2g .t.off{opacity:.78}.sk-f2g .t.lk canvas{filter:saturate(.55)}'
  + '.sk-f2g .t.lg{cursor:default;border-color:#6a5238;justify-content:center;gap:4px}.sk-f2g .t.lg small{font-size:11px;color:#d8c4a0;line-height:1.35}'
  + '.sk-f2g .hd .lg{display:flex;flex-wrap:wrap;gap:3px 9px;font-size:11px;color:#e8d8b8}.sk-f2g .hd .lg>span{display:flex;align-items:center;gap:3px}.sk-f2g .hd .lg canvas{border-radius:4px;background:#d8ecf6}'
  + '.sk-f2g .hd .lg i.eg{display:inline-block;width:17px;height:17px;border-radius:4px;background:linear-gradient(90deg,#8cc063 55%,#fff 55%,#fff 62%,#bfe3f6 62%)}'
  + '.f2gk{display:flex!important;align-items:center;gap:8px;text-align:left}.f2gk .f2gi{flex:none;border-radius:7px;border:1.5px solid rgba(0,0,0,.5)}'
  + '@media (max-height:560px){.sk-f2g .hd{margin:0 0 4px;gap:6px}.sk-f2g .hd .lg{font-size:10.5px;gap:2px 7px}.sk-f2g .t.lg small{font-size:10px}.sk-f2g .gr{gap:4px}.sk-f2g .t{padding:3px 3px 3px}.sk-f2g .t b{font-size:11.5px}.sk-f2g .t small,.sk-f2g .t em{font-size:10px}.f2gk .f2gi{width:40px!important;height:40px!important}}';
{ const f = css; css = function () { const r = f.apply(this, arguments); const st = document.createElement('style'); st.textContent = UICSS; document.head.appendChild(st); return r; }; }

/* ---------- 장마다 다른 적 빛깔·모양 + 굴 소품 (12/7 r20 '1·3·7장 무리가 다 갈색·회색 가시 공', '굴이 들판 그루터기·덤불·통을 그대로 씀') ----------
   1) 적 빛깔: 적 그림(Meshy 그림, static/img/sky)은 그대로 두고, 장마다 정한 빛깔을 '색만'(밝기는 그대로) 입힌 사본을 한 번 만든다(mobIm).
      1장 민들레 노랑·가시 빨강, 2장 녹 주황·강철 파랑, 3장 바다 물빛·산호, 4장 잎 초록·보라 가시, 5장 쪽빛·번개 노랑, 6장 황토·장밋빛 돌, 7장 얼음 하늘빛·박하.
   2) 적 모양: 장마다 몸 비율(3장 납작, 7장 길쭉)과 머리 위 장식(1장 민들레 싹, 3장 소금 결정·따개비, 4장 버섯, 5장 번개 볏, 6장 돌뿔, 7장 바람 띠·깃)을 코드로 그려 실루엣이 달라 보이게.
   3) 굴(어둠 굴·이번 주 굴): 들판 소품(그루터기·덤불·통·상자·나무) 대신 코드로 그린 부서진 기둥·쇠사슬 말뚝·뼈 무더기·수정. 바위·폐허 돌은 그대로.
   새 그림(크레딧) 없음. 글씨 없음(한국어·영어 같음). 함수는 감싸서 바꾼다. */
/* [색, 색 세기, 밝게 띄우기, 가로, 세로, 장식] */
const MOBPAL = {
  fluff: ['#f2d34a', .62, .16, 1, 1, 'sprout'], seed: ['#e0402e', .6, .26, 1, 1.06, ''], mudfluff: ['#93a83a', .5, .06, 1.06, .95, 'reed'], bogpod: ['#5aa07a', .55, .24, 1, 1, ''], shellsnail: ['#7fb860', .35, .05, 1, 1, ''],
  rustfluff: ['#e0702a', .55, .1, 1, 1, 'cog'], boltpod: ['#6a92c8', .6, .3, 1, 1.05, 'cog'], rustcrow: ['#c87a3a', .35, .08, 1, 1, ''],
  saltfluff: ['#3ec6d2', .7, .18, 1.12, .9, 'salt'], barnpod: ['#ff7a62', .7, .38, 1.06, .96, 'barn'], gull: ['#ffffff', 0, .12, 1, 1, ''], sailray: ['#4a9ad8', .35, .06, 1, 1, ''],
  mossfluff: ['#62c84a', .55, .12, 1, 1, 'mush'], thornpod: ['#a86ae0', .6, .3, 1, 1.05, ''], mothbird: ['#e0b0ff', .35, .1, 1, 1, ''], rootling: ['#9a6a3a', .35, .05, 1, 1, ''],
  stormfluff: ['#6a6af8', .62, .14, 1, 1.02, 'spark'], sparkpod: ['#f8d838', .65, .36, 1, 1, 'spark'], stormbird: ['#8a9aff', .4, .1, 1, 1, ''],
  dustfluff: ['#e6a03c', .55, .08, 1.04, .97, 'horn'], stonepod: ['#d07a8a', .6, .3, 1, 1, 'horn'], ashbird: ['#c8a0a0', .3, .06, 1, 1, ''],
  galefluff: ['#5ad2ff', .72, .12, .92, 1.1, 'gale'], galepod: ['#3ee0b0', .7, .4, .94, 1.08, 'gale'], galebird: ['#7ac8ff', .55, .22, 1, 1, ''], galeling: ['#9ad8ff', .35, .1, 1, 1, '']
};
const MPAL = {}, MBOX = {};
function mobIm(D) { if (D.tint) return tintedIm(D.spr, D.tint); const P = MOBPAL[D.spr], im = IM[D.spr]; if (!P || !im || !(im.naturalWidth || im.width)) return im; if (MPAL[D.spr]) return MPAL[D.spr];
  try { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
    if (P[1]) { g.globalCompositeOperation = 'color'; g.globalAlpha = P[1]; g.fillStyle = P[0]; g.fillRect(0, 0, w, h); }
    if (P[2]) { g.globalCompositeOperation = 'screen'; g.globalAlpha = P[2]; g.fillStyle = P[0]; g.fillRect(0, 0, w, h); }
    g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.drawImage(im, 0, 0); return MPAL[D.spr] = cv; } catch (e) { return MPAL[D.spr] = im; } }
const mobShape = D => { const P = !D.boss && !D.mini && MOBPAL[D.spr]; return P ? [P[3], P[4]] : [1, 1]; };
/* 그림 칸 첫 장면에서 실제 몸이 차지하는 칸(위 끝·왼쪽·오른쪽, 칸 기준 px) — 장식을 머리 위에 붙이려고 한 번 잼 */
function mobBox(spr, c) { if (MBOX[spr]) return MBOX[spr]; const im = IM[spr]; if (!im || !(im.naturalWidth || im.width)) return null;
  try { const cv = document.createElement('canvas'); cv.width = c[0]; cv.height = c[1]; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c[0], c[1], 0, 0, c[0], c[1]); const d = g.getImageData(0, 0, c[0], c[1]).data;
    let t = c[1], l = c[0], r = 0; for (let y = 0; y < c[1]; y++) for (let xx = 0; xx < c[0]; xx++) if (d[(y * c[0] + xx) * 4 + 3] > 140) { if (y < t) t = y; if (xx < l) l = xx; if (xx > r) r = xx; }
    return MBOX[spr] = t < c[1] ? [t, l, r] : [c[1] * .3, c[0] * .25, c[0] * .75]; } catch (e) { return MBOX[spr] = [c[1] * .3, c[0] * .25, c[0] * .75]; } }
/* 머리 위 장식: (X, Y) = 발 자리, sc = 그림 배율. 몸과 같이 숨쉬고 찌그러짐(같은 변환 안에서 그림) */
function mobAcc2(m, X, Y, sc, c, a) { const D = m.D; if (D.boss || D.mini || m.toss) return; const P = MOBPAL[D.spr]; if (!P || !P[5]) return; const B = mobBox(D.spr, c); if (!B) return;
  const top = Y - (c[3] - B[0]) * sc, cx = X + ((B[1] + B[2]) / 2 - c[2]) * sc, bw = (B[2] - B[1]) * sc, k = Math.max(.6, bw / 40), t = G.t + (m._ph || 0), q = P[5];
  x.save(); x.globalAlpha = a == null ? 1 : a; x.shadowBlur = 0; x.lineJoin = 'round'; x.lineCap = 'round'; const ol = 'rgba(30,20,14,.85)';
  if (q === 'sprout') { const sw = Math.sin(t * 2.2) * .15; x.strokeStyle = '#3f7a2a'; x.lineWidth = 2 * k; x.beginPath(); x.moveTo(cx, top + 3 * k); x.quadraticCurveTo(cx + 2 * k, top - 6 * k, cx + sw * 20 * k, top - 13 * k); x.stroke();
    for (const s of [-1, 1]) { x.fillStyle = s < 0 ? '#5fb83a' : '#7ad04a'; x.strokeStyle = ol; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, top + 1 * k); x.quadraticCurveTo(cx + s * 9 * k, top - 8 * k, cx + s * 13 * k, top - 2 * k); x.quadraticCurveTo(cx + s * 6 * k, top + 2 * k, cx, top + 1 * k); x.fill(); x.stroke(); }
    const fx = cx + sw * 20 * k, fy = top - 14 * k; x.fillStyle = '#ffe14a'; x.strokeStyle = '#b07a10'; x.lineWidth = 1; for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; x.beginPath(); x.ellipse(fx + Math.cos(an) * 3.2 * k, fy + Math.sin(an) * 3.2 * k, 2.4 * k, 1.4 * k, an, 0, TAU); x.fill(); } x.fillStyle = '#e08a10'; x.beginPath(); x.arc(fx, fy, 2 * k, 0, TAU); x.fill(); }
  else if (q === 'salt') { const S = [[-8, 2, 6, -.3], [0, -2, 8, .1], [8, 3, 5, .4], [-3, 6, 4, -.6]]; for (const [ox, oy, s, r] of S) { const px = cx + ox * k, py = top + oy * k, z = s * k;
      x.save(); x.translate(px, py); x.rotate(r); x.fillStyle = '#f4fcff'; x.strokeStyle = '#3a8aa0'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(0, -z); x.lineTo(z * .7, -z * .2); x.lineTo(0, z * .5); x.lineTo(-z * .7, -z * .2); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#bfe8f4'; x.beginPath(); x.moveTo(0, -z); x.lineTo(z * .7, -z * .2); x.lineTo(0, z * .5); x.closePath(); x.fill(); x.restore(); } }
  else if (q === 'barn') { for (const [ox, oy, s] of [[-.42, .35, 5], [.4, .3, 6], [-.1, .05, 4.5], [.2, .6, 4]]) { const px = cx + ox * bw, py = top + oy * bw * .55 + 4 * k, z = s * k;
      x.fillStyle = '#efe6d6'; x.strokeStyle = ol; x.lineWidth = 1; x.beginPath(); x.moveTo(px - z, py + z * .3); x.lineTo(px - z * .45, py - z); x.lineTo(px + z * .45, py - z); x.lineTo(px + z, py + z * .3); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#3a2e28'; x.beginPath(); x.ellipse(px, py - z, z * .45, z * .2, 0, 0, TAU); x.fill(); } }
  else if (q === 'mush') { const px = cx + 4 * k, py = top + 2 * k; x.fillStyle = '#efe6d0'; x.fillRect(px - 2 * k, py - 7 * k, 4 * k, 8 * k); x.fillStyle = '#e04a3a'; x.strokeStyle = ol; x.lineWidth = 1.1; x.beginPath(); x.ellipse(px, py - 7 * k, 9 * k, 6 * k, 0, Math.PI, TAU); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#fff'; for (const [ox, oy] of [[-4, -9], [2, -11], [5, -8]]) { x.beginPath(); x.arc(px + ox * k, py + oy * k, 1.3 * k, 0, TAU); x.fill(); } }
  else if (q === 'spark') { const fl = .7 + .3 * Math.sin(t * 9); x.fillStyle = `rgba(255,236,80,${fl})`; x.strokeStyle = '#5a3a8a'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(cx - 3 * k, top + 3 * k); x.lineTo(cx + 2 * k, top - 9 * k); x.lineTo(cx, top - 3 * k); x.lineTo(cx + 6 * k, top - 14 * k); x.lineTo(cx + 2 * k, top - 3 * k); x.lineTo(cx + 5 * k, top - 4 * k); x.lineTo(cx + 1 * k, top + 4 * k); x.closePath(); x.fill(); x.stroke(); }
  else if (q === 'horn') { for (const s of [-1, 1]) { x.fillStyle = s < 0 ? '#c8b496' : '#a8957a'; x.strokeStyle = ol; x.lineWidth = 1.1; x.beginPath(); x.moveTo(cx + s * 5 * k, top + 4 * k); x.quadraticCurveTo(cx + s * 9 * k, top - 4 * k, cx + s * 14 * k, top - 10 * k); x.quadraticCurveTo(cx + s * 9 * k, top - 1 * k, cx + s * 11 * k, top + 5 * k); x.closePath(); x.fill(); x.stroke(); } }
  else if (q === 'cog') { const px = cx, py = top + 1 * k, R = 7 * k; x.fillStyle = '#8a8f98'; x.strokeStyle = ol; x.lineWidth = 1.1; x.beginPath(); for (let i = 0; i <= 12; i++) { const an = Math.PI + i / 12 * Math.PI, rr2 = i % 2 ? R : R * 1.35; x.lineTo(px + Math.cos(an) * rr2, py + Math.sin(an) * rr2); } x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#c07a3a'; x.beginPath(); x.arc(px, py, R * .38, Math.PI, TAU); x.fill(); }
  else if (q === 'reed') { x.strokeStyle = '#6a7a2a'; x.lineWidth = 1.6 * k; for (const s of [-1, 0, 1]) { x.beginPath(); x.moveTo(cx + s * 3 * k, top + 3 * k); x.quadraticCurveTo(cx + s * 5 * k, top - 6 * k, cx + s * 7 * k + Math.sin(t * 2 + s) * 2, top - (11 - Math.abs(s) * 3) * k); x.stroke(); } x.fillStyle = '#7a4a22'; x.beginPath(); x.ellipse(cx + Math.sin(t * 2) * 2, top - 11 * k, 1.8 * k, 4 * k, 0, 0, TAU); x.fill(); }
  else if (q === 'gale') { /* 몸을 감도는 바람 띠(앞뒤로 도는 고리) + 머리 깃 */ const rx = bw * .62, ry = bw * .2, my = top + bw * .45, ph = t * 3;
    for (const [w, c2] of [[3.4 * k, 'rgba(20,60,90,.55)'], [2 * k, '#eaffff']]) { x.strokeStyle = c2; x.lineWidth = w; x.beginPath(); x.ellipse(cx, my, rx, ry, -.25, ph, ph + 2.3); x.stroke(); x.beginPath(); x.ellipse(cx, my + 7 * k, rx * .85, ry * .85, -.25, ph + Math.PI, ph + Math.PI + 1.7); x.stroke(); }
    for (const s of [-1, 1]) { x.fillStyle = s < 0 ? '#bff0ff' : '#6ad2ff'; x.strokeStyle = 'rgba(20,60,90,.8)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, top + 3 * k); x.quadraticCurveTo(cx + s * 6 * k, top - 8 * k, cx + s * 3 * k + Math.sin(t * 3) * 2, top - 15 * k); x.quadraticCurveTo(cx + s * 1 * k, top - 6 * k, cx, top + 3 * k); x.fill(); x.stroke(); } }
  x.restore(); }

/* ---- 3) 굴 소품: 들판 소품 자리에 굴 소품을 그림(부딪힘 칸은 그대로) ---- */
const DGP_KEEP = /^(rock\d|ruin|stone|gate)$/;
function dgPropOf(o, md) { if (o._dgp && o._dgp.md === md) return o._dgp; const h = hsh(Math.floor(o.x * 5) + 3, Math.floor(o.y * 5) + 11), big = /^tree|^c\d_/.test(o.k) && (o.foot || 0) > .6 || /^tree/.test(o.k), box = /barrel|crate|sack|bucket|barrow|pallet|rack|lumber|fence|sign|flag|target|tent|well|stage|scaff/.test(o.k);
  const kind = big ? (h < .7 ? 'pillar' : 'crys') : box ? (h < .55 ? 'chain' : 'bones') : (h < .45 ? 'bones' : h < .75 ? 'crys' : 'pillar');
  return o._dgp = { k: 'dgp', x: o.x, y: o.y, kind, sd: h * 100, md, S: clamp(.75 + (o.foot || .5) * .5, .75, 1.45) * (big ? 1.25 : kind === 'bones' ? 1.45 : kind === 'chain' ? 1.3 : 1), src: o }; }
function dgFade(o, l, t, r, b) { const P = G.P; if (o.x + o.y <= P.x + P.y) return 1; const [hx, hy] = iso(P.x, P.y); return heroCover(hx, hy, l, t, r, b) > .2 ? .45 : 1; }
function dgPillar(o, sx, sy) { const wk = o.md === 'wk', S = o.S, w = 11 * S, H = (34 + (o.sd % 5) * 6) * S, C = wk ? ['#a8b4c2', '#7d8a99', '#4e5866'] : ['#cbb69a', '#a08a70', '#6a5846'];
  const a = dgFade(o, sx - w * 1.6, sy - H - 10, sx + w * 1.6, sy); x.globalAlpha = a; shadow(sx + 4, sy + 1, w * 1.9);
  /* 받침돌 */ x.fillStyle = C[2]; x.fillRect(sx - w * 1.45, sy - 6 * S, w * 2.9, 7 * S); x.fillStyle = C[1]; x.beginPath(); x.ellipse(sx, sy - 6 * S, w * 1.45, w * .55, 0, 0, TAU); x.fill();
  /* 기둥: 왼쪽 밝게 오른쪽 어둡게, 세로 홈, 위는 깨진 끝 */ const g = x.createLinearGradient(sx - w, 0, sx + w, 0); g.addColorStop(0, C[0]); g.addColorStop(.55, C[1]); g.addColorStop(1, C[2]); x.fillStyle = g;
  const tp = sy - 6 * S - H, J = [0, -6, -2, -9, -3, 0].map((v, i) => v * S * (hsh(o.sd | 0, i) + .4)); x.beginPath(); x.moveTo(sx - w, sy - 6 * S); x.lineTo(sx - w, tp + J[0]); for (let i = 1; i < J.length; i++) x.lineTo(sx - w + i / (J.length - 1) * w * 2, tp + J[i]); x.lineTo(sx + w, sy - 6 * S); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(30,20,14,.35)'; x.lineWidth = 1; for (const f of [-.5, 0, .5]) { x.beginPath(); x.moveTo(sx + f * w, sy - 7 * S); x.lineTo(sx + f * w, tp + 6 * S); x.stroke(); }
  x.strokeStyle = 'rgba(20,14,10,.75)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(sx - w, sy - 6 * S); x.lineTo(sx - w, tp + J[0]); for (let i = 1; i < J.length; i++) x.lineTo(sx - w + i / (J.length - 1) * w * 2, tp + J[i]); x.lineTo(sx + w, sy - 6 * S); x.stroke();
  /* 금 하나 + 이끼/옥빛 이끼 */ x.strokeStyle = 'rgba(30,18,10,.6)'; x.beginPath(); x.moveTo(sx - w * .3, tp + 12 * S); x.lineTo(sx + w * .1, tp + 20 * S); x.lineTo(sx - w * .1, tp + 28 * S); x.stroke();
  x.fillStyle = wk ? 'rgba(90,220,200,.75)' : 'rgba(110,140,60,.8)'; x.beginPath(); x.ellipse(sx - w * .55, sy - 8 * S, w * .5, 2.5 * S, 0, 0, TAU); x.fill();
  /* 떨어진 조각 */ const fx = sx + w * 2.1, fy = sy + 2 * S; x.fillStyle = C[1]; x.beginPath(); x.moveTo(fx - 7 * S, fy); x.lineTo(fx - 5 * S, fy - 7 * S); x.lineTo(fx + 6 * S, fy - 6 * S); x.lineTo(fx + 8 * S, fy); x.closePath(); x.fill(); x.strokeStyle = 'rgba(20,14,10,.7)'; x.stroke(); x.globalAlpha = 1; }
function dgChain(o, sx, sy) { const wk = o.md === 'wk', S = o.S, H = 40 * S, ex = sx + 26 * S, ey = sy + 8 * S, a = dgFade(o, sx - 8, sy - H - 6, ex + 6, sy + 10); x.globalAlpha = a;
  shadow(sx, sy, 8 * S); shadow(ex, ey, 6 * S);
  /* 쇠 말뚝 둘(큰 것·작은 것) */ for (const [px, py, h] of [[sx, sy, H], [ex, ey, H * .45]]) { const g = x.createLinearGradient(px - 4 * S, 0, px + 4 * S, 0); g.addColorStop(0, '#6a6e78'); g.addColorStop(1, '#2a2c32'); x.fillStyle = g; x.fillRect(px - 3.5 * S, py - h, 7 * S, h); x.fillStyle = '#4a4d56'; x.beginPath(); x.ellipse(px, py - h, 4.5 * S, 2 * S, 0, 0, TAU); x.fill(); x.strokeStyle = '#1a1b20'; x.lineWidth = 1; x.strokeRect(px - 3.5 * S, py - h, 7 * S, h); }
  /* 고리 + 늘어진 사슬(마디마다 엇갈린 고리) */ const ax = sx, ay = sy - H + 6 * S, bx = ex, by = ey - H * .45 + 4 * S, sag = 18 * S + Math.sin(G.t * 1.3 + o.sd) * 1.5 * S, n = 9;
  x.strokeStyle = '#2a2c32'; x.lineWidth = 2.2 * S; x.beginPath(); x.arc(ax, ay, 3.5 * S, 0, TAU); x.stroke();
  for (let i = 0; i <= n; i++) { const u = i / n, px = lerp(ax, bx, u), py = lerp(ay, by, u) + Math.sin(u * Math.PI) * sag, ang = Math.atan2(by - ay + Math.cos(u * Math.PI) * Math.PI * sag, bx - ax);
    x.save(); x.translate(px, py); x.rotate(ang); x.strokeStyle = '#25272c'; x.lineWidth = 2.6 * S; x.beginPath(); i % 2 ? x.ellipse(0, 0, 3.2 * S, 1 * S, 0, 0, TAU) : x.ellipse(0, 0, 3.2 * S, 2 * S, 0, 0, TAU); x.stroke(); x.strokeStyle = wk ? '#9fb6c8' : '#a8a098'; x.lineWidth = 1.1 * S; x.stroke(); x.restore(); }
  /* 끝에 매달린 녹슨 족쇄 */ x.strokeStyle = wk ? '#5a8a8a' : '#8a5a32'; x.lineWidth = 2 * S; x.beginPath(); x.arc(sx + 6 * S, sy - H * .35, 4 * S, 0, TAU); x.stroke(); x.globalAlpha = 1; }
function dgBones(o, sx, sy) { const S = o.S, a = dgFade(o, sx - 18 * S, sy - 20 * S, sx + 18 * S, sy + 4); x.globalAlpha = a; shadow(sx, sy, 16 * S);
  const bone = (cx, cy, L, r, an) => { x.save(); x.translate(cx, cy); x.rotate(an); x.fillStyle = '#e8dcc0'; x.strokeStyle = 'rgba(60,44,30,.85)'; x.lineWidth = 1; x.beginPath(); x.rect(-L / 2, -r * .45, L, r * .9); x.fill(); x.stroke();
    for (const s of [-1, 1]) for (const t of [-1, 1]) { x.beginPath(); x.arc(s * L / 2, t * r * .45, r * .55, 0, TAU); x.fill(); x.stroke(); } x.fillStyle = '#e8dcc0'; x.fillRect(-L / 2, -r * .4, L, r * .8); x.fillStyle = 'rgba(120,96,70,.35)'; x.fillRect(-L / 2, r * .1, L, r * .3); x.restore(); };
  const sd = o.sd | 0; for (let i = 0; i < 4; i++) bone(sx + (hsh(sd, i) - .5) * 20 * S, sy - 3 * S - hsh(sd, i + 9) * 6 * S, (12 + hsh(sd, i + 3) * 8) * S, 3.2 * S, (hsh(sd, i + 6) - .5) * 2.6);
  /* 해골 */ const kx = sx + (hsh(sd, 20) - .5) * 8 * S, ky = sy - 10 * S; x.fillStyle = '#efe4cc'; x.strokeStyle = 'rgba(60,44,30,.9)'; x.lineWidth = 1.1; x.beginPath(); x.arc(kx, ky, 6.5 * S, Math.PI * .85, Math.PI * 2.15); x.lineTo(kx + 4 * S, ky + 6 * S); x.lineTo(kx - 4 * S, ky + 6 * S); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#2a1e16'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(kx + s * 2.6 * S, ky - .2 * S, 1.8 * S, 2.1 * S, 0, 0, TAU); x.fill(); } x.beginPath(); x.moveTo(kx, ky + 1.8 * S); x.lineTo(kx - .9 * S, ky + 3.3 * S); x.lineTo(kx + .9 * S, ky + 3.3 * S); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(60,44,30,.8)'; x.beginPath(); for (let i = -1; i <= 1; i++) { x.moveTo(kx + i * 1.6 * S, ky + 4.4 * S); x.lineTo(kx + i * 1.6 * S, ky + 6 * S); } x.stroke(); x.globalAlpha = 1; }
{ const f = funSort; funSort = function (L, vis) { f.apply(this, arguments); const md = plMode(); if (!md) return; for (const e of L) { if (e[1] !== 0) continue; const o = e[2]; if (!o || DGP_KEEP.test(o.k)) continue; e[1] = 8; e[2] = dgPropOf(o, md); } }; }
{ const f = funDraw; funDraw = function (o) { if (o.k !== 'dgp') return f.apply(this, arguments); const [sx, sy] = iso(o.x, o.y);
    if (o.kind === 'pillar') dgPillar(o, sx, sy); else if (o.kind === 'chain') dgChain(o, sx, sy); else if (o.kind === 'bones') dgBones(o, sx, sy); else { const a = dgFade(o, sx - 16, sy - 34, sx + 16, sy); x.globalAlpha = a; plCrys(o, sx, sy, G.t); x.globalAlpha = 1; } }; }


/* =================== 그리기 =================== */
let ov, cv, x, lay = { Z: 1, dpr: 1, cw: 800, ch: 450 }, IM = {}, NPCK = [];
const HC = [112, 120, 56, 100], HF = ['idle0', 'idle1', 'run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'atk0', 'atk1', 'atk2', 'atk3', 'cast0', 'cast1', 'cast2', 'hurt', 'dodge', 'die0', 'die1', 'idle2', 'idle3', 'run6', 'run7'];
const MC = { shellsnail: [150, 120, 75, 104], sailray: [200, 170, 100, 150], saltfluff: [110, 110, 55, 96], barnpod: [96, 104, 48, 92], gull: [104, 132, 52, 120], crab: [150, 120, 75, 104], barnkeeper: [196, 212, 98, 192], rustship: [320, 400, 160, 372], rustfluff: [106, 106, 53, 92], boltpod: [96, 104, 48, 92], rustcrow: [104, 132, 52, 120], scarecrow: [156, 156, 78, 138], cogkeeper: [196, 212, 98, 192], creaker: [270, 300, 135, 270], mudfluff: [110, 110, 55, 96], bogpod: [96, 104, 48, 92], heronling: [104, 132, 52, 120], heron: [260, 300, 130, 282], fluff: [96, 96, 48, 84], fluffking: [240, 260, 120, 236], seed: [96, 104, 48, 92], bird: [104, 132, 52, 120], keeper: [196, 212, 98, 192] };
function loadImg(k, src) { return new Promise(ok => { const im = new Image(); im.onload = () => { IM[k] = im; LOADP.n++; ok(); }; im.onerror = () => { LOADP.n++; ok(); }; im.src = src; }); }
// 폰 로딩: 처음엔 꼭 필요한 그림만(약 1.4MB) 받고, 큰 보스 그림(둥지지기·우두머리)은 시작한 뒤 뒤에서 받는다
const LOADP = { n: 0, N: 13 }, LATE = ['skicons', 'chprops', 'vfxa', 'keeper', 'shellsnail', 'sailray', 'fluffking', 'mudfluff', 'bogpod', 'heronling', 'heron', 'rustfluff', 'boltpod', 'rustcrow', 'scarecrow', 'cogkeeper', 'creaker', 'saltfluff', 'barnpod', 'gull', 'crab', 'barnkeeper', 'rustship'];
let assetsP = null;
function assets() {
  if (assetsP) return assetsP; const v = '?v=44c0d2b5';
  const J = p => p.then(() => { LOADP.n++; });
  assetsP = Promise.all([...['heads', 'fluff', 'seed', 'bird', 'npc', 'props', 'icons', 'ground', 'vfx', 'rock'].map(k => loadImg(k, IMG + k + '.webp' + v)),
    J(fetch(IMG + 'props.json' + v).then(r => r.json()).then(j => { PM = j; })), J(fetch(IMG + 'npc.json' + v).then(r => r.json()).then(j => { NPCK = j; })), J(fetch(IMG + 'icons.json' + v).then(r => r.json()).then(j => { ICM = j; }).catch(() => {})), fetch(IMG + 'chprops.json' + v).then(r => r.json()).then(j => { CPM = j; }).catch(() => {})])
    .then(() => { fetch(IMG + 'items.json' + v).then(r => r.json()).then(j => { ITM = j; const im = new Image(); im.onload = () => { IM.items = im; }; im.src = IMG + 'items.webp' + v; }).catch(() => {}); LATE.reduce((p, k) => p.then(() => loadImg(k, IMG + k + '.webp' + v)), Promise.resolve()); });
  return assetsP;
}
// 영웅 그림은 고른 직업 것만 받는다(직업 5개 → 처음 화면은 얼굴 한 장)
const HEROP = {};
function loadHero(cls) { ciImg(cls); return HEROP[cls] || (HEROP[cls] = IM[cls] ? Promise.resolve() : new Promise(ok => { const im = new Image(); im.onload = () => { IM[cls] = im; ok(); }; im.onerror = () => { delete HEROP[cls]; ok(); }; im.src = IMG + cls + '.webp?v=44c0d2b5'; })); }
let ICM = {}, ITM = {}; const DIRT = [];
function sprite(im, cw, ch, ax, ay, fr, row, X, Y, sc, flash, alpha) {
  if (!im) return; const w = cw * sc, h = ch * sc; if (alpha != null) x.globalAlpha = alpha;
  x.drawImage(im, fr * cw, row * ch, cw, ch, X - ax * sc, Y - ay * sc, w, h);
  if (flash) { const sb = x.shadowBlur; x.shadowBlur = 0; x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, flash * 6) * .28 * (alpha == null ? 1 : alpha); x.drawImage(im, fr * cw, row * ch, cw, ch, X - ax * sc, Y - ay * sc, w, h); x.globalCompositeOperation = 'source-over'; x.shadowBlur = sb; } /* r16 '맞은 적이 흰 덩어리': 번쩍임은 30%까지만(테두리 그림자는 더하지 않음). 맞은 느낌은 찌그러짐·색 테두리로 */
  x.globalAlpha = 1;
}
function heroFrame(P) {
  const a = P.an, t = P.at;
  if (a === 'run') return RUN8[Math.floor((P.runT || 0) * 13.3) % 8];
  if (a === 'atk') return 8 + Math.min(3, Math.floor(t / (P.atkDur || .35) * 4));
  if (a === 'cast') return 12 + Math.min(2, Math.floor(t / (P.atkDur || .35) * 3));
  if (a === 'dodge') return 16; if (a === 'die') return t > .35 ? 18 : 17; if (P.hurt > .12) return 15;
  return IDLE4[Math.floor(G.t / .3) % 4];
}
const RUN8 = [2, 3, 4, 5, 6, 7, 21, 22], IDLE4 = [0, 19, 1, 20]; // 2026-12-06 서 있기 4칸·달리기 8칸
function mobFrame(m) {
  const a = m.an, t = m.at;
  if (a === 'move') return 2 + Math.floor(t * (m.D.fly ? 8 : 6)) % 4;
  if (a === 'atk') { const w = m.D.boss ? .8 : .35; return 6 + Math.min(2, Math.floor(t / (w + .3) * 3)); }
  if (a === 'hurt') return 9; if (a === 'die') return t > .25 ? 11 : 10;
  return m.D.fly ? 2 + Math.floor(t * 8) % 4 : Math.floor(t / .5) % 2;
}
// 바닥 칸 해시(장식 위치 고정)
const hsh = (a, b) => { let h = a * 374761393 + b * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// 컷인 창: 화면을 가로지르는 비스듬한 띠 + 큰 모습 + 이름 (보스는 오른쪽에서, 내 캐릭터는 왼쪽에서)
function drawCutIn(cw, ch) { const C = G.ci, k = C.t / C.dur, hero = C.who === 'hero', inn = Math.min(1, C.t / .16), out = clamp((k - .86) / .14, 0, 1), sl = 1 - Math.pow(1 - inn, 3);
  const bh = Math.min(ch * .44, 200), cy = ch * .5, sk = bh * .35, dir = hero ? -1 : 1, off = dir * (1 - sl) * cw + dir * out * cw * -1, A = 1 - out;
  x.save(); x.fillStyle = 'rgba(12,8,22,' + .5 * A * sl + ')'; x.fillRect(0, 0, cw, ch);
  const y0 = cy - bh / 2, y1 = cy + bh / 2; x.translate(off, 0);
  x.beginPath(); x.moveTo(-20, y0 + sk * .5); x.lineTo(cw + 20, y0 - sk * .5); x.lineTo(cw + 20, y1 - sk * .5); x.lineTo(-20, y1 + sk * .5); x.closePath();
  const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(20,14,30,.94)'); g.addColorStop(.5, C.col + 'cc'); g.addColorStop(1, 'rgba(20,14,30,.94)'); x.fillStyle = g; x.fill();
  x.save(); x.clip(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; // 바람 줄(가로로 빠르게 흐름)
  for (let i = 0; i < 16; i++) { const yy = y0 - sk + hsh(i, 3) * (bh + sk * 2), L = 40 + hsh(i, 5) * 140, xx = ((hsh(i, 8) * cw * 1.6 - C.t * 1400 * dir) % (cw * 1.6) + cw * 1.6) % (cw * 1.6) - cw * .3; x.globalAlpha = .25 + hsh(i, 2) * .4; x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + L, yy - L * sk / cw); x.stroke(); }
  x.globalAlpha = 1; x.restore();
  x.strokeStyle = C.col; x.lineWidth = 3; x.beginPath(); x.moveTo(-20, y0 + sk * .5); x.lineTo(cw + 20, y0 - sk * .5); x.moveTo(-20, y1 + sk * .5); x.lineTo(cw + 20, y1 - sk * .5); x.stroke();
  // 큰 모습: 띠 위로 살짝 삐져나오게
  const px = hero ? cw * .2 : cw * .76, drift = (hero ? 1 : -1) * C.t * 18; let im = null, c = null, fr = 0;
  if (hero) { im = IM[G.P.cls]; c = HC; fr = G.P.cls === 'windcaller' || G.P.cls === 'ringer' ? 13 : 10; } else if (C.m && IM[C.m.D.spr]) { const D = C.m.D; im = D.tint ? tintedIm(D.spr, D.tint) : IM[D.spr]; c = MC[D.spr]; fr = 7; }
  const ck = hero ? G.P.cls : C.m && C.m.D.spr, ci = ck && ciImg(ck);
  if (ci) { const sc = Math.min(bh * 1.55 / ci.naturalHeight, cw * .4 / ci.naturalWidth), w = ci.naturalWidth * sc, h = ci.naturalHeight * sc; x.save(); x.shadowColor = C.col; x.shadowBlur = 20; x.drawImage(ci, px + drift - w / 2, y1 + bh * .12 - h, w, h); x.restore(); }
  else if (im && c) { const sc = bh * 1.3 / c[1]; x.save(); x.shadowColor = C.col; x.shadowBlur = 24; x.drawImage(im, fr * c[0], 2 * c[1], c[0], c[1], px + drift - c[2] * sc, y1 + bh * .08 - c[3] * sc, c[0] * sc, c[1] * sc); x.restore(); }
  // 이름
  const tx = hero ? cw * .62 : cw * .36, fs = Math.min(bh * .26, 46, cw / Math.max(6, C.title.length) * 1.05);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 ' + Math.round(fs * .42) + 'px system-ui'; x.fillStyle = '#fff'; x.globalAlpha = A; x.fillText(C.sub, tx, cy - fs * .78);
  x.font = '900 ' + Math.round(fs) + 'px system-ui'; x.lineWidth = Math.max(4, fs * .14); x.strokeStyle = 'rgba(20,12,24,.95)'; x.lineJoin = 'round'; x.strokeText(C.title, tx, cy + fs * .22); x.fillStyle = hero ? '#fff4d0' : '#ffe0d6'; x.fillText(C.title, tx, cy + fs * .22);
  x.restore(); if (C.t < .1) { x.fillStyle = 'rgba(255,255,255,' + (1 - C.t / .1) * .5 + ')'; x.fillRect(0, 0, cw, ch); } x.textBaseline = 'alphabetic'; }
// 장 넘어갈 때: 구름에 덮인 채 시작해서 구름이 양옆으로 걷힌다 (1.2초, 2026-12-06)
function drawTrans(cw, ch) { const k = clamp(G.trans.t / 1.2, 0, 1), e = 1 - Math.pow(1 - k, 3), R = Math.max(cw, ch);
  x.save(); x.fillStyle = 'rgba(246,250,255,' + Math.max(0, 1 - k * 1.8) + ')'; x.fillRect(0, 0, cw, ch);
  for (let i = 0; i < 26; i++) { const a0 = hsh(i, 9) * TAU, d0 = hsh(i, 4) * .45 * R, px = cw / 2 + Math.cos(a0) * d0, py = ch / 2 + Math.sin(a0) * d0 * .6, dir = Math.sign(Math.cos(a0)) || 1, r = (.18 + hsh(i, 5) * .22) * R;
    const ox = px + dir * e * R * (.75 + hsh(i, 6) * .5), oy = py + (hsh(i, 7) - .5) * e * R * .2, al = (1 - k) * .95;
    const g = x.createRadialGradient(ox, oy, r * .2, ox, oy, r); g.addColorStop(0, 'rgba(255,255,255,' + al + ')'); g.addColorStop(.7, 'rgba(240,246,255,' + al * .8 + ')'); g.addColorStop(1, 'rgba(230,240,252,0)');
    x.fillStyle = g; x.beginPath(); x.ellipse(ox, oy, r * 1.3, r * .8, 0, 0, TAU); x.fill(); }
  x.restore(); }
// 장마다 지붕·나뭇잎 빛깔: 소품 그림(props.webp)에서 파란 지붕과 초록 잎만 골라 색을 바꾼 사본을 장마다 한 번 만든다 (2026-12-06)
// [지붕 색상, 지붕 채도 배율, 잎 색상(-1=그대로), 잎 채도 배율, 잎 밝기 배율]
const CH_LOOK = { 2: [14, 1.1, 38, 1.05, 1], 3: [4, 1.05, 82, .95, 1.04], 4: [282, .8, 152, .9, .92], 5: [238, .6, 168, .75, 1], 6: [346, .75, 328, .5, 1.08], 7: [44, 1.05, 92, .75, 1.12] }, PROPS_CH = {};
function propsIm() { const ch = G && G.Wd ? G.Wd.ch : 1, L = CH_LOOK[ch]; if (!L || !IM.props) return IM.props; if (PROPS_CH[ch]) return PROPS_CH[ch];
  const im = IM.props, c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  try { const D = g.getImageData(0, 0, c.width, c.height), d = D.data;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), dl = mx - mn; if (dl < .08) continue;
      let h = mx === r ? ((gg - b) / dl) % 6 : mx === gg ? (b - r) / dl + 2 : (r - gg) / dl + 4; h *= 60; if (h < 0) h += 360; let sat = dl / mx, v = mx, nh;
      if (h >= 185 && h <= 240 && sat > .25) { nh = L[0]; sat = Math.min(1, sat * L[1]); } else if (L[2] >= 0 && h >= 70 && h <= 165 && sat > .18) { nh = L[2]; sat = Math.min(1, sat * L[3]); v = Math.min(1, v * L[4]); } else continue;
      const C = v * sat, X = C * (1 - Math.abs((nh / 60) % 2 - 1)), m0 = v - C, k = Math.floor(nh / 60) % 6, rgb = [[C, X, 0], [X, C, 0], [0, C, X], [0, X, C], [X, 0, C], [C, 0, X]][k];
      d[i] = (rgb[0] + m0) * 255; d[i + 1] = (rgb[1] + m0) * 255; d[i + 2] = (rgb[2] + m0) * 255; }
    g.putImageData(D, 0, 0); } catch (e) { return IM.props; }
  return PROPS_CH[ch] = c; }
// 장마다 하늘 그림(있는 장만, 없으면 그라데이션). 2026-12-06
const SKY_HAS = new Set([1, 2, 3, 4, 5, 6, 7]), SKY_IM = {};
// 컷인 큰 그림(힉스필드, 2026-12-06): 직업 5 + 장 보스 8. 없으면 게임 그림을 키워서 씀
const CI_HAS = new Set(['warden', 'drifter', 'windcaller', 'trapper', 'ringer', 'fluffking', 'heron', 'creaker', 'rustship', 'oldtree', 'whale', 'gatekeeper', 'windlord']), CI_IM = {};
// 보스 체력바 얼굴: 일러스트 속 얼굴 가운데(가로·세로 비율)와 크기(가로 비율). 눈으로 맞춤 (2026-12-06)
const CI_FACE = { fluffking: [.6, .55, .7], heron: [.7, .11, .3], creaker: [.48, .35, .55], rustship: [.62, .6, .6], oldtree: [.45, .74, .6], whale: [.32, .74, .4], gatekeeper: [.55, .22, .4], windlord: [.5, .33, .55] };
function ciFace(im, k) { const f = CI_FACE[k] || [.5, .25, .6], W = im.naturalWidth, H = im.naturalHeight, sz = Math.min(W * f[2], H); return [Math.max(0, Math.min(W - sz, W * f[0] - sz / 2)), Math.max(0, Math.min(H - sz, H * f[1] - sz / 2)), sz]; }
function ciImg(k) { if (!CI_HAS.has(k)) return null; let im = CI_IM[k]; if (!im) { im = CI_IM[k] = new Image(); im.src = IMG + 'ci_' + k + '.webp?v=44c0d2b5'; } return im.complete && im.naturalWidth ? im : null; }
function skyImg(n) { if (!SKY_HAS.has(n)) return null; let im = SKY_IM[n]; if (!im) { im = SKY_IM[n] = new Image(); im.src = IMG + 'sky' + n + '.webp'; } return im.complete && im.naturalWidth ? im : null; }
function drawSky(cw, ch) {
  const [cx, cy] = G ? iso(G.cam[0], G.cam[1]) : [0, 0], im = G && G.P ? skyImg(G.P.ch || 1) : null;
  if (im) { const sc = Math.max(cw / im.naturalWidth, ch / im.naturalHeight) * 1.12, w = im.naturalWidth * sc, h = im.naturalHeight * sc, ox = (cw - w) / 2 + clamp(-cx * .03, -(w - cw) / 2, (w - cw) / 2), oy = (ch - h) / 2 + clamp(-cy * .03, -(h - ch) / 2, (h - ch) / 2); x.drawImage(im, ox, oy, w, h); }
  else { const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#7fb8e8'); g.addColorStop(.55, '#b9dcf2'); g.addColorStop(1, '#e8f2f6'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); }
  // 구름바다: 화면 기준 느린 시차
  const px = -cx * .25 + (G ? G.t : performance.now() / 1000) * 6, py = -cy * .25;
  x.fillStyle = 'rgba(255,255,255,.55)'; if (!im)
  for (let i = 0; i < 14; i++) { const bx = ((hsh(i, 1) * 2400 + px) % 2400 + 2400) % 2400 - 400, by = ((hsh(i, 2) * 1400 + py) % 1400 + 1400) % 1400 - 200, r = 60 + hsh(i, 3) * 120;
    x.beginPath(); x.ellipse(bx * cw / 1600, by * ch / 900, r * 1.8, r * .55, 0, 0, TAU); x.fill(); }
}
function view() { const { cw, ch } = lay, Z = lay.Z * camZ(), [cx, cy] = iso(G.cam[0], G.cam[1]), sh = G.shake; return { ox: cw / 2 - cx * Z + (sh ? rnd(-sh, sh) : 0), oy: ch / 2 - cy * Z + (sh ? rnd(-sh, sh) : 0) - 30 * Z, Z }; }
function draw() {
  const { cw, ch, dpr } = lay; x.setTransform(dpr, 0, 0, dpr, 0, 0); drawSky(cw, ch);
  if (!G) { if (LOADP.n < LOADP.N) { const w = Math.min(320, cw * .6), k = LOADP.n / LOADP.N; x.fillStyle = 'rgba(30,40,60,.35)'; rr(cw / 2 - w / 2, ch / 2 + 10, w, 10, 5); x.fill(); x.fillStyle = '#fff'; rr(cw / 2 - w / 2, ch / 2 + 10, Math.max(10, w * k), 10, 5); x.fill();
      x.font = '800 22px system-ui'; x.textAlign = 'center'; x.fillStyle = '#3a5a7a'; x.fillText('끊어진 하늘', cw / 2, ch / 2 - 14); x.font = '600 12px system-ui'; x.fillStyle = '#5a6a80'; x.fillText('섬을 띄우는 중… ' + Math.round(k * 100) + '%', cw / 2, ch / 2 + 40); }
    return; }
  const Wd = G.Wd, P = G.P, V = view(), Z = V.Z; LBUD.clear(); G.drawN = (G.drawN || 0) + 1;
  x.setTransform(dpr * Z, 0, 0, dpr * Z, dpr * V.ox, dpr * V.oy);
  // 화면에 보이는 칸 범위
  const corners = [[0, 0], [cw, 0], [0, ch + 200], [cw, ch + 200]].map(([sx, sy]) => unIso((sx - V.ox) / Z, (sy - V.oy) / Z));
  const x0 = Math.max(0, Math.floor(Math.min(...corners.map(c => c[0]))) - 1), x1 = Math.min(Wd.W - 1, Math.ceil(Math.max(...corners.map(c => c[0]))) + 1);
  const y0 = Math.max(0, Math.floor(Math.min(...corners.map(c => c[1]))) - 1), y1 = Math.min(Wd.H - 1, Math.ceil(Math.max(...corners.map(c => c[1]))) + 1);
  // 섬: 뒤(위쪽) 섬부터 → 낭떠러지·윗면·풀 테두리, 그다음 다리
  const T = TILES, vr = [-V.ox / Z - 40, -V.oy / Z - 40, (cw - V.ox) / Z + 40, (ch - V.oy) / Z + 40];
  const order = Wd.order || (Wd.order = Wd.islands.slice().sort((p, q) => (p.cx + p.cy) - (q.cx + q.cy)));
  for (const s of order) { const g = islandGeo(Wd, s); if (g.maxx < vr[0] || g.minx > vr[2] || g.maxy < vr[1] || g.miny > vr[3]) continue; drawIsland(Wd, s, g, T); }
  for (const b of Wd.bridges) for (const i of b.all || (b.all = b.ends.concat(b.cells))) { const xx = i % Wd.W, yy = (i / Wd.W) | 0; if (xx < x0 || xx > x1 || yy < y0 || yy > y1) continue;
    const bm = (X, Y) => Wd.inb(X, Y) && Wd.bm[Wd.id(X, Y)], vert = (bm(xx, yy - 1) || bm(xx, yy + 1)) && !(bm(xx - 1, yy) || bm(xx + 1, yy)); const [sx, sy] = iso(xx, yy);
    x.drawImage((Wd.g[i] === 4 ? T.broken : T.bridge)[vert ? 1 : 0], sx - TW / 2, sy, TW, TH + 12); }
  drawBlight(Wd, vr);
  // 바닥 효과(안개·깃발 범위·경고)
  // 위험 원은 곧 터질 4개만 진하게, 나머지는 얇은 테두리만(12/7 r4 평가 '빨간 원이 바닥을 덮는다')
  const WN = G.areas.filter(a => a.k === 'warn').sort((p, q) => q.t / q.life - p.t / p.life), WTOP = new Set(WN.slice(0, 4));
  for (const a of G.areas) {
    if (a.k === 'warn' && !WTOP.has(a)) { const [ax, ay] = iso(a.x, a.y); x.strokeStyle = 'rgba(255,120,90,.35)'; x.lineWidth = 1.2; x.setLineDash([5, 5]); x.beginPath(); x.ellipse(ax, ay, a.r * TW / 2 * 1.41, a.r * TH / 2 * 1.41, 0, 0, TAU); x.stroke(); x.setLineDash([]); continue; }
    if (a.k === 'mist') { const [ax, ay] = iso(a.x, a.y), al = Math.min(1, a.t * 3, (a.life - a.t) * 2); x.fillStyle = `rgba(235,242,250,${.45 * al})`; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(ax + Math.sin(G.t + k) * 10, ay + Math.cos(G.t * .7 + k) * 5, a.r * TW / 2 * (.7 + k * .08), a.r * TH / 2 * (.7 + k * .08), 0, 0, TAU); x.fill(); } }
    if (a.k === 'flag') { const [ax, ay] = iso(a.x, a.y); x.strokeStyle = 'rgba(160,220,255,.6)'; x.lineWidth = 2; x.setLineDash([6, 6]); x.beginPath(); x.ellipse(ax, ay, a.r * TW / 2 * 1.41, a.r * TH / 2 * 1.41, 0, 0, TAU); x.stroke(); x.setLineDash([]); }
    if (a.k === 'warn') { const [ax, ay] = iso(a.x, a.y), k = a.t / a.life; if (k > .4) { x.fillStyle = `rgba(255,${k > .7 && Math.sin(G.t * 40) > 0 ? 200 : 60},50,${(k - .4) * .8})`; x.beginPath(); x.ellipse(ax, ay, a.r * TW / 2 * 1.41 * k, a.r * TH / 2 * 1.41 * k, 0, 0, TAU); x.fill(); } x.strokeStyle = 'rgba(255,120,90,.8)'; x.lineWidth = 2; x.beginPath(); x.ellipse(ax, ay, a.r * TW / 2 * 1.41, a.r * TH / 2 * 1.41, 0, 0, TAU); x.stroke(); }
  }
  drawClsGround(); sk3Ground(); funGround(); auraGround(); dgGround(); roleGround(); hzGround(); rodGround(); tbGround(); pwGround(); isleGround(); feelGround(); edgeGround();
  for (const f of G.fx) if (f.k === 'crack') { const [ax, ay] = iso(f.x, f.y), al = Math.min(1, (f.life - f.t) * 1.5); x.strokeStyle = `rgba(70,46,24,${.7 * al})`; x.lineWidth = 2.2; x.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3, l = 30 + hsh(i, 4) * 40; x.moveTo(ax, ay); x.lineTo(ax + Math.cos(a) * l * .5, ay + Math.sin(a) * l * .25 + 3); x.lineTo(ax + Math.cos(a + .2) * l, ay + Math.sin(a + .2) * l * .5); } x.stroke(); x.fillStyle = `rgba(60,40,20,${.35 * al})`; x.beginPath(); x.ellipse(ax, ay, 26, 13, 0, 0, TAU); x.fill(); }
  for (const w of Wd.wps) { const [ax, ay] = iso(w.x, w.y); x.fillStyle = w.on ? 'rgba(160,230,255,.35)' : 'rgba(255,255,255,.12)'; x.beginPath(); x.ellipse(ax, ay, 26, 13, 0, 0, TAU); x.fill(); x.strokeStyle = w.on ? '#9fe4ff' : '#d8d2c4'; x.lineWidth = 2; x.beginPath(); x.ellipse(ax, ay, 26 + (w.on ? Math.sin(G.t * 3) * 2 : 0), 13, 0, 0, TAU); x.stroke(); }
  // 정렬해서 그리기
  const L = [], vis = (ex, ey) => ex >= x0 - 3 && ex <= x1 + 3 && ey >= y0 - 3 && ey <= y1 + 3;
  for (const p of Wd.props) if (vis(p.x, p.y)) L.push([p.x + p.y, 0, p]);
  for (const m of G.mobs) if (!m.toss && vis(m.x, m.y)) L.push([m.x + m.y, 1, m]);
  for (const k in Wd.npcAt) { const [nx, ny] = Wd.npcAt[k]; if (vis(nx, ny)) L.push([nx + ny, 2, k]); }
  for (const d of G.drops) if (vis(d.x, d.y)) L.push([d.x + d.y - .3, 3, d]);
  for (const w of Wd.wps) L.push([w.x + w.y, 5, w]);
  for (const a of G.areas) if (a.k === 'echo' && vis(a.x, a.y)) L.push([a.x + a.y, 6, a]);
  if (G.chest && vis(G.chest.x, G.chest.y)) L.push([G.chest.x + G.chest.y, 7, G.chest]);
  funSort(L, vis); L.push([P.x + P.y, 4, P]); L.sort((a, b) => a[0] - b[0]);
  const hs = .5; // 2배 아틀라스 → 1배
  /* r18 '주인공이 흐린 유령'(r17 3장·6장 보스·탑 소품): 주인공을 반투명으로 한 번 더 그리던 것을 없애고, 주인공은 적·소품·효과를 다 그린 뒤 맨 위에 또렷하게(색 테두리+발밑 고리).
     대신 주인공 몸 칸을 실제로 덮는 앞쪽 소품(25%↑)은 40%, 적(30%↑)은 60%로 옅게 그린다. G.heroGhost는 시험용(1 소품 2 적) */
  HFADE.clear(); { const hi = L.findIndex(e => e[1] === 4), [hx, hy] = iso(P.x, P.y); let gp = 0, gm = 0;
    for (let i = hi + 1; i < L.length; i++) { const e = L[i], o = e[2];
      if (e[1] === 0) { const m = CPM[o.k] || PM[o.k]; if (!m) continue; const [ox, oy] = iso(o.x, o.y); if (heroCover(hx, hy, ox - m[4] * hs + m[2] * hs * .12, oy - m[5] * hs + m[3] * hs * .1, ox - m[4] * hs + m[2] * hs * .88, oy - m[5] * hs + m[3] * hs * .92) > .25) { HFADE.add(o); gp = 1; } }
      else if (e[1] === 1 && !o.dead) { const c = MC[o.D.spr]; if (!c) continue; const [ox, oy] = iso(o.x, o.y), sc = .5 * (o.D.boss ? (BSC[o.D.spr] || 1.3) : o.elite ? 1.22 : 1.07); /* 그림 칸 가장자리는 비어 있어 안쪽 75%만 */ if (heroCover(hx, hy, ox - c[2] * sc + c[0] * sc * .15, oy - c[3] * sc + c[1] * sc * .2, ox - c[2] * sc + c[0] * sc * .85, oy - c[3] * sc + c[1] * sc * .95) > .3) { HFADE.add(o); gm = 2; } } }
    G.heroGhost = gp + gm; }
  for (const [, k, o] of L) {
    if (k === 0) { const cp = CPM[o.k], m = cp || PM[o.k]; if (!m || (cp && !IM.chprops)) continue; const [sx, sy] = iso(o.x, o.y); { const r2 = Math.max(8, o.foot * TW * .62); x.fillStyle = 'rgba(28,46,20,.22)'; x.beginPath(); x.ellipse(sx + r2 * .12, sy + 1, r2, r2 * .48, 0, 0, TAU); x.fill(); } const fade = Math.min(propFade(o, m, sx, sy, hs), HFADE.has(o) ? .4 : 1); x.globalAlpha = fade; x.drawImage(cp ? IM.chprops : propsIm(), m[0], m[1], m[2], m[3], sx - m[4] * hs, sy - m[5] * hs, m[2] * hs, m[3] * hs); x.globalAlpha = 1; }
    else if (k === 1) drawMob(o);
    else if (k === 2) { const [sx, sy] = iso(G.Wd.npcAt[o][0], G.Wd.npcAt[o][1]); shadow(sx, sy, 12); sprite(IM.npc, HC[0], HC[1], HC[2], HC[3], Math.floor(G.t / .35 + o.length) % 4, NPCK.indexOf(o), sx, sy, hs); const Q = questMark(o); if (Q) { x.font = 'bold 15px system-ui'; x.textAlign = 'center'; x.fillStyle = Q === '?' ? '#ffd166' : '#fff'; x.strokeStyle = '#3a2a10'; x.lineWidth = 3; x.strokeText(Q, sx, sy - 54 + Math.sin(G.t * 4) * 2); x.fillText(Q, sx, sy - 54 + Math.sin(G.t * 4) * 2); } }
    else if (k === 3) drawDrop(o);
    else if (k === 4) { /* r18: 주인공은 효과까지 다 그린 뒤 맨 위에(아래 heroTop) */ }
    else if (k === 5) { const [sx, sy] = iso(o.x, o.y); drawVane(sx, sy, o.on); }
    else if (k === 6) drawEcho(o);
    else if (k === 7) { const [sx, sy] = iso(o.x, o.y); drawChest(o, sx, sy); }
    else if (k === 8) funDraw(o);
  }
  for (const m of G.mobs) if (m.toss && !m.mo) drawMob(m); // 섬 밖으로 날아가는 적은 섬·절벽·다리 위에 그림(가려지지 않게)
  drawBlightAir();
  // 투사체·효과
  for (const a of G.areas) if (a.k === 'vortex') drawVortex(a);
  for (const p of G.proj) drawProj(p); for (const f of G.fx) drawFx(f); drawParts(); drawClsAir(); mobRimOver();
  drawHero(P); spDraw(P); /* r18: 주인공은 늘 맨 위(적·소품·빛 효과에 묻혀 흐려지지 않게) */
  for (const m of G.mobs) if (m.toss && m.mo) drawMob(m); /* r19: 큰 장면에서 날아가는 적만은 주인공 위에(작아진 적이 화면 아래쪽으로 날 때 주인공 뒤에 숨지 않게) */
  for (const a of G.areas) if (a.k === 'flag') { const [ax, ay] = iso(a.x, a.y); x.strokeStyle = '#6a4a2a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax, ay - 46); x.stroke(); x.fillStyle = a.fk === 0 ? '#9fe4ff' : '#b6f0a0'; x.beginPath(); x.moveTo(ax, ay - 46); x.quadraticCurveTo(ax + 14, ay - 46 + Math.sin(G.t * 6) * 3, ax + 26, ay - 40); x.lineTo(ax, ay - 32); x.fill(); }
  // 이름표
  x.textAlign = 'center';
  drawTownMarks();
  const LBR = []; { const LB = []; // 이름표: 겹치면 위로 비켜 쌓기
    // 가까운 것부터 LB_MAX 개만(겹침 비키기가 개수²이라 많으면 느려짐). 글자·폭은 물건마다 한 번만 잼.
    const DV = []; for (const d of G.drops) if (!d.gold && vis(d.x, d.y)) DV.push([hyp(d.x - P.x, d.y - P.y), d]); if (DV.length > LB_MAX) { DV.sort((a, b) => a[0] - b[0]); DV.length = LB_MAX; }
    for (const [, d] of DV) { if (lootCardOn(d)) continue; /* r20: 이름 카드가 떠오르는 동안 바닥 이름표는 안 그림 */ const [sx, sy] = iso(d.x, d.y), it = d.it, eq = !it.g, hi = eq && it.r >= 2; if (!d.lb) { if (hi && !it.id) it.id = true; /* 12/7 r4 '줍는 순간 설레지 않는다': 이름난 이상은 떨어질 때 바로 감정 */ x.font = (hi ? '800 11px' : '600 10px') + ' system-ui'; const tag = eq && it.r >= 1 ? '[' + RAR[it.r].n + '] ' : '', up = eq && it.r >= 1 && gearUp(P, it) === 1, af = hi && it.af && it.af[0] ? afxText(it.af[0][0], it.af[0][1], P.cls) : '', s = tag + itemName(it) + (af ? ' · ' + (af.length > 16 ? af.slice(0, 15) + '…' : af) : '') + (up ? ' ▲' + ((g => g ? ' ' + g : '')(gearGain(P, it))) : ''); /* 12/7: 지금 낀 것보다 좋으면 ▲ + 가장 크게 오르는 수치 */ d.lb = [s, x.measureText(s).width + 10]; } LB.push({ sx, ty: sy - 24 - (hi ? 2 : 0), w: d.lb[1], hh: hi ? 16 : 14, s: d.lb[0], it, eq, hi }); }
    lbStack(LB); /* r19: 겹친 흔한 물건 이름표는 한 판에 '+N개'(4zr-ui.js) */ LB.sort((a, b) => b.ty - a.ty); for (let i = 0; i < LB.length; i++) { const a = LB[i]; for (let k = 0; k < 8; k++) { let hit = 0; for (let j = 0; j < i; j++) { const o = LB[j]; if (Math.abs(o.sx - a.sx) < (o.w + a.w) / 2 + 2 && a.ty < o.ty + o.hh + 1 && a.ty + a.hh > o.ty - 1) { a.ty = o.ty - a.hh - 2; hit = 1; } } if (!hit) break; } }
    if (TOSS.hud) LB.length = 0; /* r16: 날리기 큰 글씨 동안 바닥 이름표는 아예 안 그림(옅은 글씨 금지) */
    for (const a of LB) if (a.s) LBR.push([a.sx, a.ty + a.hh / 2, a.w / 2 + 2, a.hh + 2]); /* r20: 떠오르는 글씨가 이름표 위·아래에 흐리게 겹치지 않게 칸을 알려 줌 */
    for (const a of LB) { if (!a.s || !String(a.s).trim()) continue; /* 빈 이름판 안 그림 */ x.font = (a.hi ? '800 11px' : '600 10px') + ' system-ui'; x.fillStyle = 'rgba(20,16,10,.8)'; rr(a.sx - a.w / 2, a.ty, a.w, a.hh, 4); x.fill(); if (a.eq && a.it.r >= 1) { x.strokeStyle = itemColor(a.it); x.lineWidth = a.hi ? 1.6 : 1; x.stroke(); } x.fillStyle = itemColor(a.it); x.fillText(a.s, a.sx, a.ty + a.hh - 3.5); } x.globalAlpha = 1; }
  lootCards(LBR); /* r20: 이름난 이상 물건 이름 카드(5i-loot.js) */
  // 글씨 정리(12/6 평가 '화면 글씨가 5~6줄 겹침'): 피해 숫자 말고 떠오르는 글씨는 가장 새 것 2개만
  const VT = view(), TYMIN = (Math.max((G.hudBandY || 60) + 8, Math.min(110, lay.ch * .22)) - VT.oy) / VT.Z; /* 12/7 r10: 숫자·글씨가 보스 바·위 메뉴까지 올라가지 않게 · r20: 위 안내 칸(hudBandY) 아래까지, 글자 윗변 기준 */
  const TW2 = new Set(G.txt.filter(t => !/^[\d,]+!?$/.test(t.s)).slice(-1)); // 12/7: 글씨는 가장 새 것 1개, 숫자보다 위에
  const [hx0, hy0] = iso(P.x, P.y), PLC = [[hx0, hy0 - 52, 22, 104]]; /* 12/7 r14: 숫자끼리 겹치면 위로 밀어 올림(먼저 뜬 숫자가 자리를 지킴) · r18: 주인공 몸 칸도 미리 차지 · r20: 머리 위 여유까지(숫자가 머리에 붙지 않게) */
  const hitP = (cx, cy, w, fh) => PLC.find(r => Math.abs(r[0] - cx) < r[2] + w && Math.abs(r[1] - cy) < (r[3] + fh) * .5);
  for (const t of G.txt) { const num = /^[\d,]+!?$/.test(t.s); if (!num && !TW2.has(t)) continue; if (TOSS.hud || t.t > .9) continue; /* r15: 날리기 동안 숨김 · r20: 흐려지는 꼬리 없이 끝나면 바로 지움(옅은 글씨가 이름표·주인공 위에 남지 않게) */
    const [sx, sy] = iso(t.x, t.y), sc = t.pop ? 1 + Math.max(0, .18 - t.t) * (TW2.has(t) ? 2 : t.big ? 3 : 2) : 1; x.font = (t.small ? '700 12px ' : TW2.has(t) ? (t.big ? '900 22px ' : '800 18px ') /* 12/7: 'N연타!' 같은 글씨가 화면 위 안내를 가려서 숫자보다 작게 */ : '900 ' + Math.round((t.big ? 32 : 20) + (t.sz || 0) * 12) + 'px ') + 'system-ui'; /* 12/7 r9: 내 평소 한 방보다 큰 피해일수록 숫자가 큼 */ x.lineWidth = t.big ? 7 : 6; x.strokeStyle = 'rgba(0,0,0,.92)'; x.lineJoin = 'round'; /* 12/7 r6 '피해 숫자가 안 읽힘': 1.5배 + 검은 테두리 */
    const fh = (parseInt(x.font.replace(/^\d+ /, '')) || 20) * sc, w = x.measureText(t.s).width * .5 * sc + 4, cyOf = py => py - fh * .36; /* 글자 가운데(바탕선 기준) */
    let px = sx, py = sy - 40 - t.z * 10 - (TW2.has(t) ? 34 : 0) - (t.pop ? 18 * (1 - Math.pow(1 - Math.min(1, t.t * 2.5), 2)) : t.t * 26), ok = false;
    if (num) { for (let k = 0; k < 6; k++) { const hit = hitP(px, cyOf(py), w, fh); if (!hit) break; py = hit[1] - (hit[3] + fh) * .5 - 1 + fh * .36; } ok = py - fh * .8 >= TYMIN; } /* 숫자: 겹치면 위로, 위 안내 칸에 닿으면 안 그림 */
    else { /* r20 'N연타!'가 위 안내·주인공 머리를 덮음: 위 → 주인공 오른쪽 → 왼쪽 → 발밑 순으로 빈 자리 */
      const C = [[px, py], [hx0 + 34 + w, hy0 - 30], [hx0 - 34 - w, hy0 - 30], [hx0, hy0 + 40]];
      for (const [cx2, cy2] of C) { if (cy2 - fh * .8 < TYMIN || hitP(cx2, cyOf(cy2), w, fh) || LBR.some(r => Math.abs(r[0] - cx2) < r[2] + w && Math.abs(r[1] - cyOf(cy2)) < (r[3] + fh) * .5)) continue; px = cx2; py = cy2; ok = true; break; } }
    if (!ok) continue; PLC.push([px, cyOf(py), w, fh]);
    x.save(); x.translate(px, py); x.scale(sc, sc); x.strokeText(t.s, 0, 0); x.fillStyle = t.c; x.fillText(t.s, 0, 0); x.restore(); }
  x.globalAlpha = 1;
  x.setTransform(dpr, 0, 0, dpr, 0, 0); ambGrade(cw, ch); dgDark(cw, ch, V);
  if (G.gloom > .01) { const g = G.gloom, R = Math.hypot(cw, ch) / 2, vg = x.createRadialGradient(cw / 2, ch / 2, R * .25, cw / 2, ch / 2, R);
    vg.addColorStop(0, `rgba(30,12,40,${.08 * g})`); vg.addColorStop(.55, `rgba(24,8,34,${.25 * g})`); vg.addColorStop(1, `rgba(10,3,18,${.55 * g})`); x.fillStyle = `rgba(28,10,40,${.1 * g})`; /* r13: 오염 어둠 약하게 */ x.fillRect(0, 0, cw, ch); x.fillStyle = vg; x.fillRect(0, 0, cw, ch); }
  drawHurtVignette(cw, ch); drawUltScreen(cw, ch);
  if (G.flash > 0) { x.fillStyle = `rgba(255,252,240,${Math.min(.3, G.flash * 1.5)})`; /* r16: 화면 전체 흰 번쩍임 .55→.3(흔들림·멈춤이 손맛을 맡음) */ x.fillRect(0, 0, cw, ch); }
  if (G.trans) drawTrans(cw, ch);
  if (G.ci) (G.ci.who === 'bi' ? drawBossCard : drawCutIn)(cw, ch);
  else if (G.cut) { const k = G.cut.t, inn = clamp(k * 6, 0, 1), out = Math.max(0, (k - 1) * 4), a = inn * (1 - out), yy = Math.max(ch * .19, 8 + (TOUCH.on ? 40 : 32) * clamp(Math.min(cw, ch * 1.8) / 900, .8, 1.25) + 6 + 84); x.globalAlpha = a; const BW = cw - SAFE_R() - 112 * clamp(Math.min(cw, ch * 1.8) / 900, .8, 1.25) - 24; /* 오른쪽 작은 지도·할 일 글씨를 덮지 않게 */ const gr = x.createLinearGradient(0, 0, BW, 0); gr.addColorStop(0, 'rgba(30,24,18,0)'); gr.addColorStop(.25, 'rgba(30,24,18,.75)'); gr.addColorStop(.75, 'rgba(30,24,18,.75)'); gr.addColorStop(1, 'rgba(30,24,18,0)'); x.fillStyle = gr; x.fillRect(0, yy - 30, BW, 60);
    if (/^#[0-9a-f]{6}$/i.test(G.cut.c)) { const g2 = x.createLinearGradient(0, 0, BW, 0); g2.addColorStop(0, G.cut.c + '00'); g2.addColorStop(.2, G.cut.c); g2.addColorStop(.8, G.cut.c); g2.addColorStop(1, G.cut.c + '00'); x.fillStyle = g2; } else x.fillStyle = G.cut.c; x.fillRect(0, yy - 30, BW, 2); x.fillRect(0, yy + 28, BW, 2); x.font = `900 ${Math.min(30, BW / Math.max(8, G.cut.s.length) * 1.1)}px system-ui`; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = 'rgba(20,14,8,.9)'; const sx = BW / 2 + (1 - inn) * 120 - out * 60; x.strokeText(G.cut.s, sx, yy + 11); x.fillStyle = G.cut.c; x.fillText(G.cut.s, sx, yy + 11); x.globalAlpha = 1; }
  hud(); funHud(cw, ch); if (!G.ci) tossHud(cw, ch); if (!G.ci) tutDraw(cw, ch);
}
/* ---------- 둥근 섬(낭떠러지는 아래로 좁아지는 바위) ---------- */
function islandGeo(Wd, s) {
  if (s.geo) return s.geo;
  const pts = s.poly.map(([a, b]) => iso(a, b)); let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
  for (const [a, b] of pts) { minx = Math.min(minx, a); maxx = Math.max(maxx, a); miny = Math.min(miny, b); maxy = Math.max(maxy, b); }
  const mid = (minx + maxx) / 2, hw = (maxx - minx) / 2 + 1, rock = s.kind === 'rock', H = rock ? 30 + s.r * 12 : 40 + s.r * 9, sd = s.k * 13.7;
  let dep = pts.map(([a], i) => { const u = (a - mid) / hw, f = Math.pow(Math.max(0, 1 - u * u), 1.1); return H * (.22 + 1.15 * f) * (.8 + .12 * Math.sin(i * .7 + sd) + .09 * Math.sin(i * 1.9 + sd * 2) + .07 * Math.sin(i * 4.1 + sd)); }); // 아래로 좁아지는 바위 뿌리(2026-12-06: 더 깊고 뾰족하게)
  { let q = pts.map((p, i) => [p[0], p[1], dep[i]]); for (let it = 0; it < 2; it++) { const r = []; for (let i = 0; i < q.length; i++) { const A = q[i], B = q[(i + 1) % q.length]; r.push([A[0] * .75 + B[0] * .25, A[1] * .75 + B[1] * .25, A[2] * .75 + B[2] * .25], [A[0] * .25 + B[0] * .75, A[1] * .25 + B[1] * .75, A[2] * .25 + B[2] * .75]); } q = r; } // 모서리를 둥글게(차이킨 2번)
    pts.length = 0; for (const v of q) pts.push([v[0], v[1]]); dep = q.map(v => v[2]);
    const nq = dep.length, bm = new Array(nq).fill(0); for (let i = 0; i < nq; i++) if (hsh(s.k * 17 + i, 3) < .09 && dep[i] > 16) { const a = .25 + hsh(s.k * 5 + i, 4) * .5, w = 2 + Math.floor(hsh(s.k * 7 + i, 5) * 3); for (let o = -w; o <= w; o++) { const k = (i + o + nq) % nq; bm[k] = Math.max(bm[k], a * (1 - Math.abs(o) / (w + 1)) ** 1.4); } }
    for (let i = 0; i < nq; i++) dep[i] *= 1 + bm[i] - (hsh(s.k * 13 + i, 6) > .85 ? .08 : 0); } // 바위 끝이 들쭉날쭉 매달린 모양
  const n2 = pts.length, LS = [], DS = []; // 낭떠러지 명암: 면마다 끊기지 않고 가로로 부드럽게 이어지는 그라데이션
  const top = new Path2D(), cliff = new Path2D(), shade = [0, 1, 2, 3, 4].map(() => new Path2D()), strata = [new Path2D(), new Path2D()], band = new Path2D(), lip = new Path2D(), edge = new Path2D(), stones = new Path2D(), hi = new Path2D(), roots = new Path2D();
  pts.forEach(([a, b], i) => i ? top.lineTo(a, b) : top.moveTo(a, b)); top.closePath();
  const F = []; // 앞쪽 변 번호
  const n = n2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, l = Math.hypot(ex, ey) || 1, nx = ey / l, ny = -ex / l;
    if (ny <= -.02) continue; F.push(i);
    const q = new Path2D(); q.moveTo(ax, ay); q.lineTo(bx, by); q.lineTo(bx, by + dep[j]); q.lineTo(ax, ay + dep[i]); q.closePath(); cliff.addPath(q); const sv = nx, sw = Math.abs(bx - ax); LS.push([(ax + bx) / 2, sv, sw]);
    { const ti = 5 + hsh(s.k * 3 + i, 6) * 8, tj = 5 + hsh(s.k * 3 + j, 6) * 8; band.moveTo(ax, ay - 1); band.lineTo(bx, by - 1); band.lineTo(bx, by + Math.min(tj, dep[j] * .5)); band.lineTo(ax, ay + Math.min(ti, dep[i] * .5)); band.closePath(); } edge.moveTo(ax, ay); edge.lineTo(bx, by); // 흙층: 두께가 들쭉날쭉
    let o = 9, k = 0; for (const st of [6, 9, 12, 15, 19, 24]) { o += st; if (o < Math.min(dep[i], dep[j]) - 3) { strata[k & 1].moveTo(ax, ay + o); strata[k & 1].lineTo(bx, by + o); } k++; }
    const h = hsh(s.k * 31 + i, 5); // 풀 끝 늘어짐
    const hl = hsh(s.k * 11 + i, 9); if (hl < .6) { const px = ax + (hsh(i, 21) - .5) * 4, py = ay, w = 2.5 + hsh(s.k + i, 9) * 6, d = hl < .08 ? 9 + hsh(7 + i, 3) * 9 : 1.5 + hsh(7 + i, 3) * 5; lip.moveTo(px - w, py - 1); lip.quadraticCurveTo(px - w * .7, py + d, px, py + d); lip.quadraticCurveTo(px + w * .7, py + d, px + w, py - 1); lip.closePath(); } // 둥근 풀 끝
    if (i % 4) continue;
    if (h < .22 && dep[i] > 18) { const sy2 = ay + dep[i] * (.3 + hsh(i, 8) * .5), r = 2.5 + hsh(i, 9) * 4; stones.moveTo(ax + r, sy2); stones.ellipse(ax, sy2, r, r * .7, 0, 0, TAU); hi.moveTo(ax - r * .2 + r * .5, sy2 - r * .3); hi.ellipse(ax - r * .2, sy2 - r * .3, r * .5, r * .28, 0, 0, TAU); }
    if (h > .9 && !rock) { const L = 10 + hsh(i, 11) * Math.min(34, dep[i] * .6); roots.moveTo(ax, ay + 3); roots.quadraticCurveTo(ax + 5 * (hsh(i, 12) - .5) * 2, ay + L * .5, ax - 3 + hsh(i, 13) * 6, ay + L); }
  }
  const cells = []; let cx0 = 1e9, cx1 = -1e9, cy0 = 1e9, cy1 = -1e9; for (const [a, b] of s.poly) { cx0 = Math.min(cx0, a); cx1 = Math.max(cx1, a); cy0 = Math.min(cy0, b); cy1 = Math.max(cy1, b); }
  for (let yy = Math.floor(cy0) - 1; yy <= cy1 + 1; yy++) for (let xx = Math.floor(cx0) - 1; xx <= cx1 + 1; xx++) { if (!Wd.inb(xx, yy)) continue; const i = Wd.id(xx, yy), t = Wd.g[i]; if (t === 3 || t === 4) continue;
    if (Wd.isl[i] === s.k) { cells.push([xx, yy, t, 1]); continue; } if (t) continue; let nb = 0; for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (Wd.inb(xx + ox, yy + oy) && Wd.isl[Wd.id(xx + ox, yy + oy)] === s.k) nb = 1; if (nb) cells.push([xx, yy, 1, 0]); }
  const sg = x.createLinearGradient(minx, 0, maxx, 0), NB = 10, bin = Array.from({ length: NB }, () => [0, 0]); // 면 방향을 10칸으로 모아 이웃끼리 섞어서 가로 그라데이션으로
  for (const [px, v, w] of LS) { const k = clamp(Math.floor((px - minx) / (maxx - minx + 1) * NB), 0, NB - 1); bin[k][0] += v * w; bin[k][1] += w; }
  const bv = bin.map(([a, w]) => w ? a / w : null); for (let k = 0; k < NB; k++) if (bv[k] === null) bv[k] = bv[k - 1] ?? bv.find(v => v !== null) ?? 0;
  for (let k = 0; k < NB; k++) { const v = (bv[Math.max(0, k - 1)] + bv[k] * 2 + bv[Math.min(NB - 1, k + 1)]) / 4; sg.addColorStop((k + .5) / NB, v < 0 ? `rgba(255,236,200,${(-v * .2).toFixed(3)})` : `rgba(20,12,8,${(v * .32).toFixed(3)})`); }
  const grad = x.createLinearGradient(0, miny, 0, maxy + H); grad.addColorStop(0, 'rgba(40,30,40,0)'); grad.addColorStop(.45, 'rgba(40,30,40,.12)'); grad.addColorStop(1, 'rgba(36,30,50,.55)');
  s.geo = { pts, top, cliff, shade, sg, strata, band, lip, edge, stones, hi, roots, cells, grad, minx, maxx, miny, maxy: maxy + H, rock };
  return s.geo;
}
const SHADE = ['rgba(255,236,200,.2)', 'rgba(255,236,200,.08)', 'rgba(0,0,0,0)', 'rgba(20,12,8,.16)', 'rgba(20,12,8,.32)'];
/* ---------- 밑것 둥지: 시든 땅·보랏빛 안개 ---------- */
function blightShape(pk) { // 무리마다 고정된 얼룩 모양(겹친 타원) + 가시덤불 자리
  if (pk.bs) return pk.bs; const R = blightR(pk), sd = Math.round(pk.x * 7 + pk.y * 13), blobs = [], brm = [];
  for (let i = 0; i < 7; i++) { const a = hsh(sd, i) * TAU, d = i ? R * (.25 + hsh(sd, i + 9) * .45) : 0; blobs.push([pk.x + Math.cos(a) * d, pk.y + Math.sin(a) * d, R * (i ? .45 + hsh(sd, i + 20) * .3 : .8)]); }
  const nb = pk.nest ? 16 : 6; for (let i = 0; i < nb; i++) { const a = hsh(sd, i + 40) * TAU, d = Math.sqrt(hsh(sd, i + 60)) * R * .85, bx = pk.x + Math.cos(a) * d, by = pk.y + Math.sin(a) * d; if (walk(G.Wd, bx, by)) brm.push([bx, by, hsh(sd, i + 80)]); }
  return pk.bs = { blobs, brm };
}
function drawBlight(Wd, vr) {
  for (const pk of G.packs) { const b = pk.bl || 0; if (b < .02) continue; if (vr) { const [qx, qy] = iso(pk.x, pk.y), qr = blightR(pk) * TW; if (qx + qr < vr[0] || qx - qr > vr[2] || qy + qr < vr[1] || qy - qr > vr[3]) continue; } const S = Wd.islands[pk.isl], g = islandGeo(Wd, S), bs = blightShape(pk);
    x.save(); x.clip(g.top);
    /* 12/7 3단계 '시든 땅이 회색 얼룩뿐' → 회색 빼기·흙빛 곱하기 대신 장마다 다른 무늬(4zo-look.js blDecal)를 한 번 그려 두고 붙이기만 */
    { const S0 = Math.min(TILES ? TILES.S : 1.5, 1.6) * (OPT.q === 'lo' ? .6 : 1), S = Math.round(S0 * 4) / 4, d = blDecal(pk, S); x.globalAlpha = Math.min(1, b * 1.15); x.drawImage(d, pk.bdX, pk.bdY, pk.bdW, pk.bdH); x.globalAlpha = 1; }
    // 시든 가시덤불·금
    x.lineCap = 'round';
    for (const [bx, by, h] of bs.brm) { const [ax, ay] = iso(bx, by); x.globalAlpha = b; x.strokeStyle = '#1e1418'; x.lineWidth = 1.6; x.beginPath();
      for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k - 1.5) * .55 + (h - .5) * .4, L = 7 + h * 6 + (k % 2) * 4; x.moveTo(ax, ay); x.quadraticCurveTo(ax + Math.cos(a) * L * .4, ay + Math.sin(a) * L * .7, ax + Math.cos(a) * L, ay + Math.sin(a) * L * .9); } x.stroke();
      x.fillStyle = '#7a2a3a'; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(ax + (k - 1) * 4, ay - 6 - k * 2, 1.1, 0, TAU); x.fill(); } }
    if (pk.nest) { const [ax, ay] = iso(pk.x, pk.y); x.globalAlpha = b; x.strokeStyle = 'rgba(160,80,220,.45)'; x.lineWidth = 1.4; x.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .4, L = 30 + hsh(i, 7) * 26; x.moveTo(ax, ay); x.lineTo(ax + Math.cos(a) * L * .5, ay + Math.sin(a) * L * .25 + 2); x.lineTo(ax + Math.cos(a + .25) * L, ay + Math.sin(a + .25) * L * .5); } x.stroke(); }
    // 낮게 깔린 보랏빛 안개
    x.globalAlpha = 1; for (let k = 0; k < (pk.nest ? 5 : 2); k++) { const [ax, ay] = iso(pk.x + Math.sin(G.t * .3 + k * 2) * 1.2, pk.y + Math.cos(G.t * .25 + k * 1.3) * 1.2), rx = blightR(pk) * TW * .45 * (.6 + k * .1);
      x.fillStyle = `rgba(110,70,140,${.055 * b})`; x.beginPath(); x.ellipse(ax, ay, rx, rx * .42, 0, 0, TAU); x.fill(); }
    x.restore(); }
  x.globalAlpha = 1;
}
function drawBlightAir() { // 둥지 위로 떠오르는 보랏빛 티끌
  for (const pk of G.packs) { const b = pk.bl || 0; if (b < .05 || !pk.nest) continue; const R = blightR(pk), sd = pk.x * 3 + pk.y;
    for (let i = 0; i < 14; i++) { const k = (G.t * (.25 + hsh(sd, i) * .2) + hsh(sd, i + 5)) % 1, a = hsh(sd, i + 9) * TAU, d = Math.sqrt(hsh(sd, i + 11)) * R * .8, [ax, ay] = iso(pk.x + Math.cos(a) * d, pk.y + Math.sin(a) * d);
      x.globalAlpha = Math.sin(k * Math.PI) * .8 * b; x.fillStyle = i % 3 ? '#b77aff' : '#ff9a6a'; x.beginPath(); x.arc(ax + Math.sin(G.t * 2 + i) * 4, ay - k * 60, 1.5 + (i % 2), 0, TAU); x.fill(); } }
  x.globalAlpha = 1;
}
function drawIsland(Wd, s, g, T) { const c = islandTop(Wd, s, g, T); x.drawImage(c, g.tox, g.toy, g.tw, g.th); }
function drawCliff(g) { // 섬 옆면(2026-12-06 BK '섬 외곽면이 부자연스러워'): 가로줄 무늬 대신 바위 그림 + 면 명암 + 아래로 갈수록 그늘·하늘빛
  x.fillStyle = g.rock ? '#8a7f74' : '#80684f'; x.fill(g.cliff);
  x.save(); x.clip(g.cliff);
  const rp = rockPat(); if (rp) { x.fillStyle = rp; x.fill(g.cliff); if (g.rock) { x.globalCompositeOperation = 'saturation'; x.fillStyle = 'rgba(128,128,128,.55)'; x.fill(g.cliff); x.globalCompositeOperation = 'source-over'; } } // 힉스필드 바위 절벽 그림(이음매 없는 무늬)
  else { x.strokeStyle = g.rock ? 'rgba(60,50,45,.25)' : 'rgba(60,38,20,.25)'; x.lineWidth = 2; x.stroke(g.strata[0]); }
  x.fillStyle = g.sg; x.fill(g.cliff);
  x.fillStyle = g.grad; x.fill(g.cliff);
  if (!rp) { x.fillStyle = 'rgba(150,140,132,.6)'; x.fill(g.stones); x.fillStyle = 'rgba(235,230,220,.3)'; x.fill(g.hi); }
  x.fillStyle = g.rock ? 'rgba(70,58,46,.9)' : 'rgba(78,52,30,.95)'; x.fill(g.band); // 풀 밑 흙층
  x.restore();
  if (!g.rock) { x.strokeStyle = 'rgba(96,120,58,.8)'; x.lineWidth = 1.3; x.stroke(g.roots); }
}
let ROCKP = null;
function rockPat() { if (ROCKP) return ROCKP; const im = IM.rock; if (!im) return null; ROCKP = x.createPattern(im, 'repeat'); if (ROCKP.setTransform) ROCKP.setTransform(new DOMMatrix().scale(.42)); return ROCKP; }
const TOPC = [];
function islandTop(Wd, s, g, T) {
  const S = Math.min(T.S, 2.4, Math.sqrt(3.5e6 / ((g.maxx - g.minx + 20) * (g.maxy - g.miny + 20)))); // 폰 고해상도에서도 흐리지 않게(섬 한 장 350만 화소까지)
  if (g.tc && g.tcS === S) { const i = TOPC.indexOf(g); if (i >= 0) { TOPC.splice(i, 1); TOPC.push(g); } return g.tc; }
  while (TOPC.length >= 5) { const o = TOPC.shift(); o.tc = null; }
  const pad = 10, w = g.maxx - g.minx + pad * 2, h = g.maxy - g.miny + pad * 2;
  const c = document.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S); const gx = c.getContext('2d'); gx.imageSmoothingQuality = 'high'; gx.setTransform(S, 0, 0, S, (pad - g.minx) * S, (pad - g.miny) * S);
  const ox = x; x = gx; drawCliff(g);
  x.save(); x.clip(g.top);
  for (const [xx, yy, t] of g.cells) { const [sx, sy] = iso(xx, yy), hh = hsh(xx, yy), cc = clamp(Math.floor(Wd.nz(xx * .18 + 3, yy * .18) * 6), 0, 5);
    x.drawImage(T.grass[cc * 2 + (t === 2 || t === 5 ? 0 : hh > .5 ? 1 : 0)], sx - TW / 2, sy, TW, TH); }
  { const gp = groundPat(Wd); if (gp) { x.save(); x.globalAlpha = .5; x.fillStyle = gp; x.fill(g.top); x.restore(); } } // 장마다 땅 그림(힉스필드) 얇게 덮기 (2026-12-06)
  if (g.cells.some(c => c[2] === 5)) { // 광장 돌바닥: 계단 모양 가장자리를 둥글게 깎아서
    x.save(); const pc = new Path2D(); for (const [xx, yy, t] of g.cells) if (t === 5) { const [sx, sy] = iso(xx, yy); pc.moveTo(sx + TW * .64, sy + TH / 2); pc.ellipse(sx, sy + TH / 2, TW * .64, TH * .64, 0, 0, TAU); } x.fillStyle = 'rgba(70,60,50,.18)'; x.save(); x.translate(0, 2); x.fill(pc); x.restore(); x.fillStyle = '#b3ada0'; x.fill(pc); x.clip(pc);
    for (const [xx, yy, t] of g.cells) if (t === 5) { const [sx, sy] = iso(xx, yy); x.drawImage(T.plaza[Math.floor(hsh(xx, yy) * 3)], sx - TW / 2, sy, TW, TH); }
    x.restore(); }
  for (const [xx, yy, t] of g.cells) if (t === 2) { const [sx, sy] = iso(xx, yy); x.drawImage(T.dirt[Math.floor(hsh(xx, yy) * 3)], sx - TW * .8, sy + TH / 2 - TH * .8, TW * 1.6, TH * 1.6); }
  for (const [xx, yy, t, own] of g.cells) { if (t !== 1 || !own) continue; const [sx, sy] = iso(xx, yy), hh = hsh(xx, yy);
    if (hh < .22) x.drawImage(T.tuft[Math.floor(hh * 18) % 4], sx - 8 + (hsh(yy, xx) - .5) * 30, sy + 8 + hsh(xx + 7, yy) * 12, 16, 12); else if (hh > .93 && s.k !== Wd.town) x.drawImage(T.flower[Math.floor(hh * 100) % 3], sx - 7 + (hsh(yy, xx) - .5) * 26, sy + 6 + hsh(xx + 3, yy) * 12, 14, 14); }
  // 땅 무늬 반복 줄이기 (2026-12-06): 큰 빛 얼룩(밝게·어둡게) + 꽃 무더기 + 자갈 몇 개, 칸마다 정해진 값이라 다시 그려도 같음
  for (const [xx, yy, t, own] of g.cells) { if (t !== 1 || !own) continue; const h3 = hsh(xx + 13, yy + 29); if (h3 > .085) continue; const [sx, sy] = iso(xx, yy), cy = sy + TH / 2;
    if (h3 < .035) { const r = 28 + hsh(xx, yy + 13) * 44, lt = hsh(yy, xx + 1) > .45, gg = x.createRadialGradient(sx, cy, 2, sx, cy, r); gg.addColorStop(0, lt ? 'rgba(255,248,180,.17)' : 'rgba(25,60,15,.14)'); gg.addColorStop(1, 'rgba(0,0,0,0)');
      x.save(); x.translate(sx, cy); x.scale(1, .5); x.fillStyle = gg; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.restore(); }
    else if (h3 < .06 && s.k !== Wd.town) { for (let i = 0; i < 5; i++) { const a = i * 2.4 + h3 * 90, d = 4 + i * 3.2; x.drawImage(T.flower[(i + Math.floor(h3 * 300)) % 3], sx - 6 + Math.cos(a) * d, cy - 8 + Math.sin(a) * d * .5, 11, 11); } }
    else { for (let i = 0; i < 3; i++) { const px = sx + (hsh(xx + i, yy) - .5) * 22, py = cy + (hsh(xx, yy + i) - .5) * 9, r = 1.8 + hsh(xx + i, yy + i) * 2.2; x.fillStyle = 'rgba(70,60,45,.3)'; x.beginPath(); x.ellipse(px, py + 1, r + .6, (r + .6) * .55, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(200,195,180,.85)'; x.beginPath(); x.ellipse(px, py, r, r * .6, 0, 0, TAU); x.fill(); } } }
  if (s.kind === 'marsh' || s.kind === 'heron') { // 늪: 탁한 풀빛 + 물웅덩이
    x.fillStyle = s.kind === 'heron' ? 'rgba(60,60,70,.22)' : 'rgba(50,80,50,.2)'; x.fill(g.top);
    for (const [xx, yy, t, own] of g.cells) { if (!own || hsh(xx + 11, yy) > .1) continue; const [sx, sy] = iso(xx, yy), r = 10 + hsh(xx, yy + 5) * 14; x.fillStyle = 'rgba(70,110,120,.55)'; x.beginPath(); x.ellipse(sx, sy + TH / 2, r, r * .45, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(200,230,240,.35)'; x.beginPath(); x.ellipse(sx - r * .25, sy + TH / 2 - 2, r * .4, r * .12, 0, 0, TAU); x.fill(); } }
  if (s.kind === 'dock' || s.kind === 'wreck' || s.kind === 'town' && Wd.ch === 3) { // 닻 내린 항구: 바랜 모래빛 + 소금 얼룩·널판
    x.fillStyle = s.kind === 'wreck' ? 'rgba(70,80,95,.42)' : 'rgba(205,195,150,.48)'; x.fill(g.top);
    for (const [xx, yy, t, own] of g.cells) { if (!own) continue; const h2 = hsh(xx + 5, yy + 1); if (h2 > .16) continue; const [sx, sy] = iso(xx, yy);
      if (h2 < .07) dockPlanks(sx, sy + TH / 2, xx, yy); /* r19 '3장 회색 알약': 둥근 갈색 칸 대신 진짜 널판 2~3장 */
      else { const r = 7 + hsh(xx, yy + 4) * 10; x.fillStyle = 'rgba(245,248,250,.22)'; x.beginPath(); x.ellipse(sx, sy + TH / 2, r, r * .5, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 5; i++) { const a = hsh(xx + i, yy + 7) * TAU, d = hsh(xx + 2, yy + i) * r * .8; x.fillRect(sx + Math.cos(a) * d - 1, sy + TH / 2 + Math.sin(a) * d * .5 - 1, 2, 2); } } } } /* r19: 소금 얼룩은 옅은 자리 + 흰 알갱이(흰 알약처럼 안 보이게) */
  if (Wd.ch >= 4 && s.kind !== 'rock' && CHX[Wd.ch]) chGroundGrade(Wd, s, g); /* 4~7장 섬 빛깔·대비·장식: 4zo-look.js (12/7 3단계, 예전 탁한 덮개 대신) */
  if (s.kind === 'mill' || s.kind === 'gear' || s.kind === 'town' && Wd.ch === 2) { // 녹슨 풍차 군도: 늦가을 들판 + 녹 얼룩
    x.fillStyle = s.kind === 'gear' ? 'rgba(120,70,40,.32)' : 'rgba(200,135,40,.3)'; x.fill(g.top);
    for (const [xx, yy, t, own] of g.cells) { if (!own || hsh(xx + 3, yy + 9) > .07) continue; const [sx, sy] = iso(xx, yy), r = 8 + hsh(xx, yy + 2) * 12; x.fillStyle = 'rgba(140,70,30,.28)'; x.beginPath(); x.ellipse(sx, sy + TH / 2, r, r * .5, 0, 0, TAU); x.fill(); } }
  x.strokeStyle = 'rgba(255,255,220,.22)'; x.lineWidth = 3; x.stroke(g.top);
  x.restore();
  // 풀 테두리(낭떠러지 위로 살짝 늘어짐)
  x.fillStyle = g.rock ? '#7da850' : '#6aa244'; x.fill(g.lip); x.strokeStyle = g.rock ? '#5f8a3a' : '#4f8432'; x.lineWidth = 1.6; x.stroke(g.edge);
  x = ox;
  g.tc = c; g.tcS = S; g.tox = g.minx - pad; g.toy = g.miny - pad; g.tw = w; g.th = h; TOPC.push(g); return c;
}
function rr(X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function shadow(sx, sy, r) { x.fillStyle = 'rgba(30,40,20,.28)'; x.beginPath(); x.ellipse(sx, sy, r, r * .5, 0, 0, TAU); x.fill(); }
function drawVane(sx, sy, on) { // 바람개비 표지: 나무 기둥 + 네 날개
  x.strokeStyle = '#6a4a2a'; x.lineWidth = 4; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx, sy - 52); x.stroke(); x.strokeStyle = '#8a6a3a'; x.lineWidth = 2; x.stroke();
  const a0 = on ? G.t * 4 : .3; for (let i = 0; i < 4; i++) { const a = a0 + i * Math.PI / 2; x.fillStyle = i % 2 ? '#f6f0e0' : (on ? '#6fc8f0' : '#c8c0b0'); x.beginPath(); x.moveTo(sx, sy - 52); x.quadraticCurveTo(sx + Math.cos(a) * 14 - Math.sin(a) * 6, sy - 52 + Math.sin(a) * 9 + Math.cos(a) * 3, sx + Math.cos(a + .5) * 18, sy - 52 + Math.sin(a + .5) * 11); x.closePath(); x.fill(); x.strokeStyle = 'rgba(40,30,20,.5)'; x.lineWidth = 1; x.stroke(); }
  x.fillStyle = '#c8a24a'; x.beginPath(); x.arc(sx, sy - 52, 3, 0, TAU); x.fill();
}
function drawHero(P) {
  const [sx, sy] = iso(P.x, P.y); shadow(sx, sy, 16);
  heroRing(P, sx, sy); /* r18: 발밑 고리(짙은 테·흰 테·직업 색, 늘 진하게) — 4zq-hero.js */
  { let br = 0, en = 0; for (const k in P.eq) { const it = P.eq[k]; if (it && !it.g) { br = Math.max(br, it.r || 0); en = Math.max(en, it.en || 0); } } // 낀 장비가 겉으로 보이게: 가장 좋은 등급 빛이 발밑에 (2026-12-06)
    P._gearCol = null; if (br >= 2 || en >= 7) { const col = br >= 2 ? RAR[br].c : '#ffd166', pu = .5 + Math.sin(G.t * 2.2) * .5; P._gearCol = col; x.save(); x.globalAlpha = .6 + pu * .3; const gg = x.createRadialGradient(sx, sy, 4, sx, sy, 34); gg.addColorStop(0, col + 'aa'); gg.addColorStop(1, col + '00'); x.fillStyle = gg; x.beginPath(); x.ellipse(sx, sy, 34, 17, 0, 0, TAU); x.fill();
      x.globalAlpha = .9; x.fillStyle = col; for (let i = 0; i < (br >= 3 ? 4 : 2); i++) { const k = (G.t * .6 + i / (br >= 3 ? 4 : 2)) % 1, a = i * 2.3; x.globalAlpha = (1 - k) * .85; x.beginPath(); x.arc(sx + Math.cos(a) * 13, sy - k * 40, 1.6, 0, TAU); x.fill(); } x.restore(); } }
  drawSkinUnder(P, sx, sy); // 5h-skin.js: 상점 꾸미기(겉모습만)
  drawLvLook(P, sx, sy); // 4p-wing.js: 레벨 단계 빛
  if (P.buf.cloud) { x.fillStyle = 'rgba(240,248,255,.35)'; x.beginPath(); x.ellipse(sx, sy - 20, 22, 28, 0, 0, TAU); x.fill(); }
  drawClsHero(P, sx, sy);
  if (P.buf.hold) { x.strokeStyle = 'rgba(255,210,120,.7)'; x.lineWidth = 2; x.beginPath(); x.ellipse(sx, sy, 18, 9, 0, 0, TAU); x.stroke(); }
  const a = P.dodge > 0 ? .85 : P.inv0 > 0 ? .8 + Math.sin(G.t * 30) * .2 : 1; /* r18: 깜빡여도 흐린 유령이 되지 않게 */
  const jz = P.jump > 0 ? Math.sin((1 - P.jump / .48) * Math.PI) * 46 : 0;
  // 모션 (2026-12-06): 서 있을 때 숨쉬기, 달릴 때 걸음마다 살짝 튀기, 멈추거나 출발할 때 한 번 눌림
  if (P.an !== P._an0) { if ((P.an === 'idle' && P._an0 === 'run') || (P.an === 'run' && P._an0 === 'idle')) P._sq = .14; P._an0 = P.an; }
  P._sq = Math.max(0, (P._sq || 0) - 1 / 60);
  let ky = 1, kx = 1, by = 0; const sq = P._sq / .14;
  if (P.an === 'idle') { const b = Math.sin(G.t * 2.4); ky = 1 + b * .022; kx = 1 - b * .012; }
  else if (P.an === 'run') { by = -Math.abs(Math.sin((P.runT || 0) * 10 / 6 * TAU)) * 2.2; }
  if (sq > 0) { const e = Math.sin(sq * Math.PI); ky *= 1 - e * .07; kx *= 1 + e * .05; }
  x.save(); x.translate(sx, sy - jz); x.scale(kx, ky); x.translate(-sx, -(sy - jz));
  drawWings(P, sx, sy - jz + by, 0);
  if (P._gearCol) { x.shadowColor = P._gearCol; x.shadowBlur = 11 + Math.sin(G.t * 2.2) * 4; } // 좋은 장비 빛 테두리
  else { x.shadowColor = 'rgba(255,250,235,.95)'; x.shadowBlur = 5; } /* 12/7 r10 '주인공이 효과·소품에 묻힘': 늘 밝은 테두리 */
  heroRim(P, heroFrame(P), sx, sy - jz + by); /* r18: 직업 색 테두리(4zq-hero.js) */
  sprite(IM[P.cls], HC[0], HC[1], HC[2], HC[3], heroFrame(P), P.dir, sx, sy - jz + by, HERO_SC, P.hurt > .15 ? .1 : 0, a);
  x.shadowBlur = 0; drawWings(P, sx, sy - jz + by, 1);
  x.shadowBlur = 0; x.restore();
  drawClsHero(P, sx, sy - jz, 1);
}
// 보스 크기(12/7 r4 '돌 문지기가 주인공과 크기가 비슷'): 그림 칸 대비 모델이 작아 1.3배
const RIMC = { melee: 'rgba(255,140,80,.85)', charge: 'rgba(255,70,90,.9)', dive: 'rgba(110,200,255,.9)', spin: 'rgba(255,214,70,.9)', spit: 'rgba(150,255,100,.9)', shaman: 'rgba(192,138,255,.95)', summ: 'rgba(255,176,74,.95)', shield: 'rgba(230,230,240,.95)' }; /* r15: 근접 주황 · 돌진 빨강 · 날개 하늘 · 회전 노랑 · 침 초록 · 역할은 역할 색 */
const BSC = { whale: 1.1, rustship: 1.1, windlord: 1.1 }; // 모델이 칸 안에서 작게 맞춰져 있어 보스는 1.3배(큰 고래·녹슨 배는 1.1배)
function drawMob(m) {
  if (m.D.boss) ciImg(m.D.spr); // 보스가 보이면 컷인 그림을 미리 받아 둠
  if (!IM[m.D.spr]) { lazyImg(m.D.spr); const [sx, sy] = iso(m.x, m.y); shadow(sx, sy, m.D.boss ? 36 : 24); return; } // 큰 그림 받는 중
  const D = m.D, c = MC[D.spr], [sx, sy0] = iso(m.x, m.y), sy = sy0 + (m.toss ? tossY(m) : (m.fy || 0) * 30) + (m.hangY || 0) - liftZ(m);
  const a = m.toss ? tossA(m) : m.dead ? Math.max(0, 1 - Math.max(0, m.at - .5) * 1.6) * (m.fl ? Math.max(0, 1 - m.fy * .4) : 1) : HFADE.has(m) ? HFADE_MOB : 1; /* r18: 주인공 앞을 가리는 적은 옅게 · r19: 0.85까지만(골렘이 회색 유령) */
  if (m.toss) tossFx(m, sx, sy);
  if (!m.fl && !m.hang) shadow(sx, sy0, D.boss ? 36 : D.mini ? 26 : D.fly ? 9 : m.elite ? 14 : 11);
  if (!m.dead && !m.elite && !D.boss && !D.mini) { const rw = D.sz ? 20 : 14; x.strokeStyle = m.st === 'idle' ? 'rgba(40,24,20,.22)' : 'rgba(200,70,50,.32)'; x.lineWidth = 1.2; /* 12/7: 적 발밑은 옅게, 진한 빨강은 '곧 터짐' 경고만 */ x.beginPath(); x.ellipse(sx, sy0, rw, rw * .5, 0, 0, TAU); x.stroke(); } // 적 발밑 붉은 고리: 풀·바위 사이에서도 적이 바로 보이게(쫓아오면 진하게)
  if (m.elite && !m.dead) { // 정예: 발밑에서 기운이 피어오름
    const pu = .5 + Math.sin(G.t * 5 + m.id * 9) * .5, ag = x.createRadialGradient(sx, sy0, 2, sx, sy0, 26); ag.addColorStop(0, m.E[1] + 'aa'); ag.addColorStop(1, m.E[1] + '00'); x.fillStyle = ag; x.beginPath(); x.ellipse(sx, sy0, 26, 13, 0, 0, TAU); x.fill();
    x.strokeStyle = m.E[1]; x.globalAlpha = .55 + pu * .4; x.lineWidth = 2; x.beginPath(); x.ellipse(sx, sy0, 18 + pu * 3, 9 + pu * 1.5, 0, 0, TAU); x.stroke();
    for (let i = 0; i < 4; i++) { const k = (G.t * .8 + i / 4 + m.id) % 1, a = i * 1.7 + m.id * 5; x.globalAlpha = (1 - k) * .9; x.fillStyle = m.E[1]; x.beginPath(); x.arc(sx + Math.cos(a) * 12, sy0 - k * 44, 1.8, 0, TAU); x.fill(); } x.globalAlpha = 1; }
  const sc0 = .5 * (m.toss ? tossSc(m) : m.fl ? Math.max(.2, 1 - m.fy * .25) : 1) * (m.elite ? 1.22 : 1) * (D.boss ? (BSC[D.spr] || 1.3) : D.mini ? 1.04 : 1 + ((m.id * .618) % 1) * .14), q = m.sq > 0 ? m.sq / .2 : 0;
  const [mox, moy, msx, msy, mrot] = mobMotion(m); x.save(); x.translate(sx + mox, sy + moy); x.rotate(mrot); if (m.toss) { x.translate(0, -18); x.rotate(m.at * m.toss.spin); x.translate(0, 18); } x.scale(msx, msy); x.translate(-sx, -sy);
  if (q) { x.save(); x.translate(sx, sy); x.scale(1 + q * .16, 1 - q * .14); x.translate(-sx, -sy); }
  if (m.elite && !m.dead) { x.shadowColor = m.E[1]; x.shadowBlur = 10; }
  else if (!m.dead && OPT.q !== 'lo') { x.shadowColor = D.boss ? 'rgba(22,12,28,.9)' : (m.role && RIMC[m.role]) || RIMC[D.ai] || 'rgba(22,12,28,.9)'; x.shadowBlur = D.boss ? 5 : 6; } /* r15 '무리가 검은 덩어리': 적 종류마다 다른 색 테두리 */ /* r14 '적이 작고 바닥과 섞여 구분이 어려움': 모든 적에 짙은 테두리 */
  if (m.toss) { x.shadowColor = '#ffffff'; x.shadowBlur = 16; } /* r13: 날아가는 적을 흰 빛 테두리로 또렷하게 */
  if (m.toss) { x.shadowColor = 'rgba(255,255,255,.9)'; x.shadowBlur = 6; } /* r19: 짙은 번진 그림자 대신 또렷한 짙은 테(eliteRim) + 얇은 흰 빛 — 구름 바다·절벽 어디서나 작은 적이 또렷하게 */
  // 몹 숨쉬기·걸음 튀기 (2026-12-06): 저마다 박자가 달라 무리가 한꺼번에 움직이지 않게
  { if (m._ph == null) m._ph = Math.random() * 10; let ky = 1, kx = 1, by = 0; if (m.an === 'idle') { const b = Math.sin(G.t * (2 + (m._ph % 1) * .7) + m._ph); ky = 1 + b * .03; kx = 1 - b * .015; } else if (m.an === 'move' && !m.D.fly) by = -Math.abs(Math.sin(m.at * 6 / 4 * TAU)) * 1.6;
    { const ms = mobShape(D); kx *= ms[0]; ky *= ms[1]; } /* r20: 장마다 몸 비율(4zs-clear.js) */ x.save(); x.translate(sx, sy); x.scale(kx, ky); x.translate(-sx, -sy);
    if (m.flash > 0 && !m.dead && !m.toss && OPT.q !== 'lo') { x.shadowColor = rimSolid(m); x.shadowBlur = 9; } /* r16: 맞으면 하얘지는 대신 제 색 테두리가 굵어짐 */
    const BR = G.bossBandR, bclip = BR && (D.boss || D.mini || m.toss); if (bclip) { const T1 = x.getTransform(), d = lay.dpr; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.beginPath(); x.rect(-1e4, -1e4, 3e4, 3e4); x.rect(BR[0] * d, 0, (BR[2] - BR[0]) * d, BR[1] * d); x.setTransform(T1); x.clip('evenodd'); } /* r16 '보스·날아가는 큰 적이 보스 체력 띠를 덮음': 띠 칸만 비우고 그림 */
    const im0 = mobIm(D) /* r20: 장마다 빛깔(4zs-clear.js) */, fr0 = mobFrame(m), X0 = sx + (q ? rnd(-1.5, 1.5) : 0); if (m.toss || m.elite && !m.dead) eliteRim(m, im0, c, fr0, X0, sy + by, sc0, a); /* r19: 정예·날아가는 적 짙은 바깥 테(4zq-hero.js) — 날아가는 적은 크게 늘리는 대신 또렷한 테로 */ sprite(im0, c[0], c[1], c[2], c[3], fr0, m.dir, X0, sy + by, sc0, m.flash, a); mobAcc2(m, X0, sy + by, sc0, c, a); /* r20: 머리 위 장식(실루엣) */
    if (!m.dead && !m.toss && a > .8 && OPT.q !== 'lo' && G.t - (m.hitAt || -9) < .8) { const T0 = x.getTransform(); m._rim = [G.drawN, T0, im0, c, fr0, X0, sy + by, sc0]; } if (bclip) x.restore(); x.restore(); }
  x.shadowBlur = 0;
  if (q) x.restore();
  x.restore();
  if (!m.dead && (m.elite || m.hp < m.mhp && G.t - (m.hitAt || -9) < 2.5) && !D.big) { /* 체력바: 정예이거나 방금 맞은 몹만 (2026-12-06, 겹침 정리). 12/7: 주석에 묻혀 체력바가 안 그려졌음 */ const w = 26, f = m.hp / m.mhp, top = sy - c[3] * .5 * (m.elite ? 1.22 : 1) - 2; x.fillStyle = 'rgba(20,14,10,.7)'; x.fillRect(sx - w / 2 - 1, top - 1, w + 2, 5); x.fillStyle = m.elite ? m.E[1] : '#e85a4a'; x.fillRect(sx - w / 2, top, w * f, 3);
    if (m.elite && G.t - (m.hitAt || -9) > 3 && G.tgtM !== m) { /* r13: 싸우는 동안엔 위 깃발에 이름이 있으니 머리 위 이름은 숨김 */ x.font = '700 9px system-ui'; x.textAlign = 'center'; x.fillStyle = m.E[1]; x.strokeStyle = 'rgba(20,14,10,.8)'; x.lineWidth = 2.5; const s = m.E[0] + ' ' + D.n; x.strokeText(s, sx, top - 4); x.fillText(s, sx, top - 4); } }
  if (m.noticeT != null && !m.dead) { const k = G.t - m.noticeT; if (k < .9) { const pop = k < .15 ? k / .15 * 1.25 : 1.25 - Math.min(.25, (k - .15) * 2), ty = sy - c[3] * .5 * sc0 * 2 - 10 - Math.min(k, .15) * 30; // 적이 나를 알아챔: 머리 위 「!」 (2026-12-06)
    x.save(); x.globalAlpha = Math.min(1, (.9 - k) * 5); x.translate(sx, ty); x.scale(pop, pop); x.fillStyle = '#ff5a3a'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 8, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.font = '900 12px system-ui'; x.textAlign = 'center'; x.fillText('!', 0, 4.5); x.restore(); } }
  if (m.stun > 0 && !m.dead) { x.fillStyle = '#ffe08a'; for (let i = 0; i < 3; i++) { const a2 = G.t * 5 + i * TAU / 3; x.beginPath(); x.arc(sx + Math.cos(a2) * 9, sy - c[3] * .42 + Math.sin(a2) * 3, 2, 0, TAU); x.fill(); } }
}
const LB_MAX = 24;
/* r16 빛 예산(lightAt) 칸이 밝게 쌓인 곳의 적은 효과 위에 한 번 더(70%, 제 색 테두리) — 하얀 빛 속에서도 적 모양·색이 보이게. 효과는 뒤에 비쳐 손맛은 그대로 */
function rimSolid(m) { const c = m.elite ? m.E[1] : (m.role && RIMC[m.role]) || RIMC[m.D.ai] || 'rgba(22,12,28,.9)'; return RIMS[c] || (RIMS[c] = c.replace(/,\s*[\d.]+\)$/, ',1)')); }
const RIMS = {};
function mobRimOver() { if (OPT.q === 'lo' || !LBUD.size) return; const n = G.drawN; let k = 0; x.save();
  for (const m of G.mobs) { const R = m._rim; if (!R || R[0] !== n || m.dead) continue; const T = R[1], [cw2, ch2, ax, ay] = R[3], sc = R[7], dx = T.a * R[5] + T.c * (R[6] - ay * sc * .5) + T.e, dy = T.b * R[5] + T.d * (R[6] - ay * sc * .5) + T.f;
    const u = lightUsed(dx, dy); if (u < .55) continue; if (++k > 40) break; x.setTransform(T); x.shadowColor = rimSolid(m); x.shadowBlur = 5; x.globalAlpha = Math.min(.7, .35 + u * .3); x.drawImage(R[2], R[4] * cw2, m.dir * ch2, cw2, ch2, R[5] - ax * sc, R[6] - ay * sc, cw2 * sc, ch2 * sc); }
  x.restore(); x.globalAlpha = 1; x.shadowBlur = 0; }
/* 주인공 몸 칸(발 기준 가운데 좁은 칸)을 [l,t,r,b] 칸이 얼마나 덮는지(0~1) */
/* r19 항구 바닥 널판: 칸 결(아이소 축)을 따라 놓인 판자 2~3장 — 아래 그늘, 판마다 다른 나뭇빛, 짙은 테, 이음매, 위쪽 밝은 결, 못 */
function dockPlanks(cx, cy, xx, yy) { const nb = hsh(xx + 9, yy + 3) < .5 ? 3 : 2, d = hsh(xx + 7, yy) < .5 ? 1 : -1, ux = .894 * d, uy = .447, vx = -.894 * d, vy = .447, L = 26 + hsh(xx, yy + 8) * 8, bw = 6.2, B0 = -nb * bw / 2;
  const pt = (a, b) => [cx + ux * a + vx * b, cy + uy * a + vy * b], quad = (a0, a1, b0, b1, oy) => { x.beginPath(); for (const [a, b] of [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]) { const [px, py] = pt(a, b); x.lineTo(px, py + (oy || 0)); } x.closePath(); };
  x.save(); x.lineJoin = 'round'; x.fillStyle = 'rgba(40,26,12,.3)'; quad(-L / 2 - 1, L / 2 + 2, B0 - 1, -B0 + 1, 2.5); x.fill(); /* 그늘 */
  for (let i = 0; i < nb; i++) { const j = (hsh(xx + i, yy + 5) - .5) * 5, a0 = -L / 2 + j, a1 = L / 2 + j, b0 = B0 + i * bw, b1 = b0 + bw - .6, sh = hsh(xx + i * 3, yy + i);
    x.fillStyle = sh < .33 ? '#a8743f' : sh < .66 ? '#94622f' : '#b8854f'; quad(a0, a1, b0, b1); x.fill(); x.lineWidth = 1.3; x.strokeStyle = '#3e2614'; x.stroke();
    x.lineWidth = 1; x.strokeStyle = 'rgba(255,226,170,.4)'; x.beginPath(); { const [p0, q0] = pt(a0 + 1.5, b0 + 1.2), [p1, q1] = pt(a1 - 1.5, b0 + 1.2); x.moveTo(p0, q0); x.lineTo(p1, q1); } x.stroke(); /* 위쪽 밝은 결 */
    const sm = a0 + (.3 + sh * .4) * (a1 - a0); x.strokeStyle = 'rgba(52,30,14,.85)'; x.beginPath(); { const [p0, q0] = pt(sm, b0), [p1, q1] = pt(sm, b1); x.moveTo(p0, q0); x.lineTo(p1, q1); } x.stroke(); /* 이음매 */
    x.fillStyle = '#2e1c0e'; for (const a of [a0 + 2.5, a1 - 2.5]) { const [px, py] = pt(a, (b0 + b1) / 2); x.fillRect(px - .7, py - .7, 1.4, 1.4); } } /* 못 */
  x.restore(); }
function heroCover(hx, hy, l, t, r, b) { const k = HERO_SC / .86, L = hx - 13 * k, R = hx + 13 * k, T = hy - 62 * k, B = hy - 4; const w = Math.min(R, r) - Math.max(L, l), h = Math.min(B, b) - Math.max(T, t); return w > 0 && h > 0 ? w * h / ((R - L) * (B - T)) : 0; }
function drawDrop(d) {
  const [sx, sy] = iso(d.x, d.y), b = Math.max(0, .35 - d.t) * 60;
  if (d.gold) { x.fillStyle = '#ffd166'; x.strokeStyle = '#8a6a1a'; x.lineWidth = 1; for (let i = 0; i < Math.min(4, 1 + d.gold / 10); i++) { x.beginPath(); x.ellipse(sx - 4 + i * 3, sy - 3 - b - i * 1.5, 4, 2.4, 0, 0, TAU); x.fill(); x.stroke(); } return; }
  const it = d.it, col = itemColor(it);
  if (!d.fxd && !it.g && it.r >= 2) { d.fxd = 1; dropReveal(d, it); } // 등급별 떨어짐 연출(한 번)
  x.fillStyle = col; x.globalAlpha = .25 + Math.sin(G.t * 4) * .1; x.beginPath(); x.ellipse(sx, sy, 12, 6, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
  if (!it.g && it.r >= 1) { const h = [0, 34, 70, 96, 96][it.r] + Math.sin(G.t * 3) * 6, gr = x.createLinearGradient(0, sy - h, 0, sy); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, col); x.globalAlpha = it.r === 1 ? .4 : .6; x.fillStyle = gr; x.fillRect(sx - 4, sy - h, 8, h); x.globalAlpha = .25; x.fillRect(sx - 9, sy - h * .7, 18, h * .7); x.globalAlpha = 1;
    if (it.r >= 2) { x.strokeStyle = col; x.lineWidth = 2; x.globalAlpha = .5 + Math.sin(G.t * 5) * .3; x.beginPath(); x.ellipse(sx, sy, 16 + Math.sin(G.t * 4) * 2, 8, 0, 0, TAU); x.stroke(); x.globalAlpha = 1; for (let i = 0; i < (it.r >= 3 ? 3 : 2); i++) { const a = G.t * 2 + i * 2.1, py = sy - ((G.t * 30 + i * 23) % h); x.fillStyle = col; x.globalAlpha = .8; x.beginPath(); x.arc(sx + Math.cos(a) * 7, py, 1.6, 0, TAU); x.fill(); } x.globalAlpha = 1; } }
  lootPillar(d, it, sx, sy, col); if (!d.fx1 && !it.g && it.r === 1) { d.fx1 = 1; lootSfx(1); }
  drawIcon(it, sx - 11, sy - 18 - b, 22);
}
// 아이템 그림: 바탕 그림 + 대표 옵션 색 물들이기 + 옵션 표시(작은 문양) + 등급·강화·축복 빛
const AFXV = { dmgp: ['#ff7a5a', 'fist'], str: ['#ff7a5a', 'fist'], mind: ['#ff7a5a', 'fist'], kb: ['#ffb04a', 'fist'], crit: ['#ffd23a', 'bolt'], aspd: ['#ffe08a', 'feather'], move: ['#9ee68a', 'feather'], agi: ['#9ee68a', 'feather'],
  hp: ['#ff6a7a', 'heart'], vit: ['#ff6a7a', 'heart'], lifek: ['#ff6a7a', 'heart'], ac: ['#b8c8d8', 'shield'], blk: ['#b8c8d8', 'shield'], res: ['#b8c8d8', 'shield'], thorn: ['#8ad06a', 'thorn'],
  wind: ['#7fd0f0', 'swirl'], wreg: ['#7fd0f0', 'swirl'], windk: ['#7fd0f0', 'swirl'], spi: ['#7fd0f0', 'swirl'], xp: ['#c9a8ff', 'star'], find: ['#ffd166', 'eye'], sk0: ['#ffcf7a', 'star'], sk1: ['#ffcf7a', 'star'], sk2: ['#ffcf7a', 'star'] };
const TINTC = {};
function tinted(k, col, a) { const key = k + col + a; if (TINTC[key]) return TINTC[key]; const m = ICM[k]; if (!m || !IM.icons) return null; const c = document.createElement('canvas'); c.width = m[2]; c.height = m[3]; const g = c.getContext('2d'); g.drawImage(IM.icons, m[0], m[1], m[2], m[3], 0, 0, m[2], m[3]); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, m[2], m[3]); return TINTC[key] = c; }
function mainAfx(it) { if (it.g || !it.id) return null; const L = it.u ? UNIQ.find(u => u.id === it.u).fx : it.set ? SETS[it.set].bonus[0][1] : it.af; if (!L || !L.length) return null; return L[0][0]; }
function emblem(g, kind, cx, cy, r, col) {
  g.save(); g.fillStyle = 'rgba(30,22,14,.82)'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.strokeStyle = col; g.lineWidth = Math.max(1, r * .16); g.stroke(); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; const q = r * .55;
  g.beginPath();
  if (kind === 'heart') { g.moveTo(cx, cy + q); g.bezierCurveTo(cx - q * 1.5, cy - q * .2, cx - q * .6, cy - q * 1.2, cx, cy - q * .4); g.bezierCurveTo(cx + q * .6, cy - q * 1.2, cx + q * 1.5, cy - q * .2, cx, cy + q); g.fill(); }
  else if (kind === 'bolt') { g.moveTo(cx + q * .3, cy - q); g.lineTo(cx - q * .5, cy + q * .1); g.lineTo(cx, cy + q * .1); g.lineTo(cx - q * .3, cy + q); g.lineTo(cx + q * .5, cy - q * .1); g.lineTo(cx, cy - q * .1); g.closePath(); g.fill(); }
  else if (kind === 'shield') { g.moveTo(cx, cy - q); g.lineTo(cx + q * .85, cy - q * .55); g.quadraticCurveTo(cx + q * .8, cy + q * .5, cx, cy + q); g.quadraticCurveTo(cx - q * .8, cy + q * .5, cx - q * .85, cy - q * .55); g.closePath(); g.fill(); }
  else if (kind === 'swirl') { g.lineWidth = r * .2; g.arc(cx, cy, q * .9, .3, 4.6); g.stroke(); g.beginPath(); g.arc(cx + q * .1, cy, q * .4, 3.4, 7.5); g.stroke(); }
  else if (kind === 'feather') { g.ellipse(cx, cy, q * .35, q, .7, 0, TAU); g.fill(); g.strokeStyle = 'rgba(30,22,14,.8)'; g.lineWidth = r * .1; g.beginPath(); g.moveTo(cx - q * .6, cy + q * .7); g.lineTo(cx + q * .5, cy - q * .6); g.stroke(); }
  else if (kind === 'fist') { g.moveTo(cx - q, cy + q * .2); g.lineTo(cx, cy - q); g.lineTo(cx + q, cy + q * .2); g.lineTo(cx + q * .4, cy + q * .2); g.lineTo(cx + q * .4, cy + q); g.lineTo(cx - q * .4, cy + q); g.lineTo(cx - q * .4, cy + q * .2); g.closePath(); g.fill(); }
  else if (kind === 'thorn') { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; g.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); g.lineTo(cx + Math.cos(a + .6) * q * .35, cy + Math.sin(a + .6) * q * .35); g.lineTo(cx + Math.cos(a - .6) * q * .35, cy + Math.sin(a - .6) * q * .35); } g.fill(); }
  else if (kind === 'eye') { g.ellipse(cx, cy, q, q * .55, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(30,22,14,.9)'; g.beginPath(); g.arc(cx, cy, q * .3, 0, TAU); g.fill(); }
  else { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rr2 = i % 2 ? q * .45 : q; g.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); } g.closePath(); g.fill(); }
  g.restore();
}
// 물건마다 따로 그린 그림(items.webp: 장비 종류·고유 장비·새 재료) → 없으면 예전 공용 그림
function itemPic(it) { if (!IM.items) return null; return ITM[it.g ? 'g_' + it.g : it.u && it.id && ITM['u_' + it.u] ? 'u_' + it.u : it.b] || null; }
function drawIcon(it, X, Y, s, g) { g = g || x; if (it.g && GOODS[it.g] && GOODS[it.g].rune) return drawRune(it, X, Y, s, g); const k = it.g ? GOODS[it.g].ic : BASE[it.b].ic, m = ICM[k], pic = itemPic(it);
  if (!pic && (!m || !IM.icons)) { g.fillStyle = itemColor(it); g.beginPath(); g.arc(X + s / 2, Y + s / 2, s * .32, 0, TAU); g.fill(); return; }
  const live = g === x && G, cx = X + s / 2, cy = Y + s / 2;
  if (!it.g) { // 뒤쪽 빛: 축복 금빛, 저주 보랏빛, 강화 +4 하늘빛 / +7 금빛, 이름난 이상 등급 빛
    const glow = it.st === -1 && it.id ? '#8a4ac8' : it.st === 1 ? '#ffe08a' : it.en >= 7 ? '#ffd166' : it.en >= 4 ? '#9fe4ff' : it.r >= 2 ? RAR[it.r].c : null;
    if (glow) { const p = live ? .75 + Math.sin(G.t * 4) * .25 : 1, gr = g.createRadialGradient(cx, cy, s * .1, cx, cy, s * .55); gr.addColorStop(0, glow); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = .55 * p; g.fillStyle = gr; g.fillRect(X - s * .05, Y - s * .05, s * 1.1, s * 1.1); g.globalAlpha = 1; } }
  const ma = mainAfx(it), v = ma && AFXV[ma], tc = v ? tinted(k, v[0], it.u ? .45 : it.r >= 2 ? .38 : .28) : null;
  if (pic) g.drawImage(IM.items, pic[0], pic[1], pic[2], pic[3], X, Y, s, s); else if (tc) g.drawImage(tc, X, Y, s, s); else g.drawImage(IM.icons, m[0], m[1], m[2], m[3], X, Y, s, s);
  if (it.g) return;
  if (v && s >= 20) emblem(g, v[1], X + s * .2, Y + s * .8, s * .21, v[0]);
  if (it.u && it.id) { g.fillStyle = '#ffe9b0'; for (let i = 0; i < 3; i++) { const a = (live ? G.t * 2 : 0) + i * 2.1; g.globalAlpha = .9; g.beginPath(); g.arc(cx + Math.cos(a) * s * .38, cy + Math.sin(a) * s * .38, s * .035, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  if (!it.id && s >= 20) { g.font = `900 ${s * .34}px system-ui`; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(30,22,14,.85)'; g.strokeText('?', X + s * .82, Y + s * .34); g.fillStyle = '#ffe08a'; g.fillText('?', X + s * .82, Y + s * .34); }
}
function drawProj(p) {
  const [sx, sy] = iso(p.x, p.y), Y = sy - 22;
  if (p.k === 'wind') { x.strokeStyle = 'rgba(230,248,255,.9)'; x.lineWidth = 2.2; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(sx, Y, 4 + i * 3, G.t * 12 + i, G.t * 12 + i + 2.2); x.stroke(); } }
  else if (p.k === 'bolt') { const [ex, ey] = iso(p.x - p.vx * .04, p.y - p.vy * .04); x.strokeStyle = '#fff6b0'; x.lineWidth = 3; x.shadowColor = '#ffe066'; x.shadowBlur = 10; x.beginPath(); x.moveTo(ex, ey - 22); x.lineTo(sx, Y); x.stroke(); x.shadowBlur = 0; }
  else if (p.k === 'arrow') { const [ex, ey] = iso(p.x - p.vx * .035, p.y - p.vy * .035); x.strokeStyle = '#6a4a2a'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(ex, ey - 22); x.lineTo(sx, Y); x.stroke(); x.fillStyle = '#e8eef4'; x.beginPath(); x.arc(sx, Y, 2.4, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(ex, ey - 22); x.lineTo(lerp(ex, sx, -1), lerp(ey, sy, -1) - 22); x.stroke(); }
  else if (p.k === 'twister') { for (let i = 0; i < 7; i++) { const r = 6 + i * 3.2, yy = sy - i * 7; x.strokeStyle = `rgba(225,242,252,${.85 - i * .08})`; x.lineWidth = 2.4; x.beginPath(); x.ellipse(sx + Math.sin(G.t * 9 + i) * 3, yy, r, r * .38, 0, G.t * 14 + i, G.t * 14 + i + 4.4); x.stroke(); } }
}
/* ---------- 힉스필드 그림 재료 (2026-12-06): 땅 무늬 8칸(ground.webp 4×2, 320px), 이펙트 10칸(vfx.webp 5×2, 256px, 검은 바탕 → 'lighter'로 겹침) ---------- */
const GPAT = {};
function groundPat(Wd) { const im = IM.ground; if (!im) return null; const c0 = Wd.ch >= 4 && CHX[Wd.ch] ? (CHX[Wd.ch].src || Wd.ch) : Wd.ch, i = c0 === 7 ? 0 : clamp(c0 - 1, 0, 6); /* r16: 7번째 땅 그림(흰 소용돌이 결)은 색을 입히면 탁한 소용돌이 얼룩 → 1장 풀 그림을 옥빛으로 */ if (GPAT[i]) return GPAT[i];
  const S = 320, c = document.createElement('canvas'); c.width = c.height = S * 2; const g = c.getContext('2d'); // 거울로 2×2 붙여 이음매 없앰
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { g.save(); g.translate(a ? S * 2 : 0, b ? S * 2 : 0); g.scale(a ? -1 : 1, b ? -1 : 1); g.drawImage(im, (i % 4) * S, Math.floor(i / 4) * S, S, S, 0, 0, S, S); g.restore(); }
  const p = x.createPattern(c, 'repeat'); if (p.setTransform) p.setTransform(new DOMMatrix().scale(.5, .25).rotate(45)); return GPAT[i] = p; }
const VFX_I = { slash: 0, vortex: 1, bolt: 2, burst: 3, ring: 4, smoke: 5, feather: 6, waves: 7, star: 8, leaves: 9 }, VTINT = {};
function vfxTex(n, col) { const im = IM.vfx; if (!im) return null; const i = VFX_I[n], S = 256; const key = n + (col || ''); if (VTINT[key]) return VTINT[key];
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.drawImage(im, (i % 5) * S, Math.floor(i / 5) * S, S, S, 0, 0, S, S);
  if (col) { g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .35; g.drawImage(im, (i % 5) * S, Math.floor(i / 5) * S, S, S, 0, 0, S, S); }
  return VTINT[key] = c; }
function vfx(n, sx, sy, w, h, rot, a, col) { const t = vfxTex(n, col); if (!t || a <= 0) return; a = lightW(sx, sy, Math.max(w, h), Math.min(1, a)); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.translate(sx, sy); if (rot) x.rotate(rot); x.drawImage(t, -w / 2, -h / 2, w, h); x.restore(); }
/* r16 '빌드 다 된 싸움은 화면이 하얗게 날아가 적이 흰 그림자만 남음': 더하기(lighter) 빛 예산.
   화면을 64px 칸으로 나눠 한 프레임 동안 칸마다 쌓인 빛을 센다. LB_CAP을 넘으면 뒤에 오는 빛은 옅게(0.2까지) — 모양은 남고 밝기만 덜 쌓임. 칸 값은 뒤에서 적 테두리 다시 그리기에도 씀 */
const LBUD = new Map(), LB_CAP = 1.25, LB_C = 64;
function lightAt(dx, dy, dr, a) { const i0 = Math.floor((dx - dr * .4) / LB_C), i1 = Math.floor((dx + dr * .4) / LB_C), j0 = Math.floor((dy - dr * .3) / LB_C), j1 = Math.floor((dy + dr * .3) / LB_C); let u = 0;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) u = Math.max(u, LBUD.get((i + 512) * 4096 + j + 512) || 0);
  const ra = a * Math.max(.2, 1 - u / LB_CAP), add = ra * (dr > LB_C * 2 ? .5 : 1); /* 큰 빛은 넓게 퍼져 한 칸에 덜 쌓임 */
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = (i + 512) * 4096 + j + 512; LBUD.set(k, (LBUD.get(k) || 0) + add); } return ra; }
function lightW(sx, sy, r, a) { if (a <= 0) return 0; const m = x.getTransform(); return lightAt(m.a * sx + m.c * sy + m.e, m.b * sx + m.d * sy + m.f, r * Math.hypot(m.a, m.b), a); }
function lightUsed(dx, dy) { return LBUD.get((Math.floor(dx / LB_C) + 512) * 4096 + Math.floor(dy / LB_C) + 512) || 0; }
const okCol = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : null;
// 속성 맞음 효과(12/6 힉스필드 16칸 움직임, vfxa.webp 4줄: 물리·불·번개·바람)
const EHIT_R = { phys: 0, fire: 1, bolt: 2, wind: 3 };
function drawFxTex(f, k, sx, sy) { // 코드 그림 위에 그림 재료를 겹쳐 빛을 더함
  const e = 1 - k, c = okCol(f.c);
  switch (f.k) {
    case 'ring': { const R = f.r * TW * .72 * (.4 + k * .6) * 2.3; x.save(); x.translate(sx, sy); x.scale(1, .5); vfx('ring', 0, 0, R, R, 0, e * .9, c); x.restore(); break; }
    case 'slash': { const [ex, ey] = iso(f.dx, f.dy), a0 = Math.atan2(ey, ex), R = f.len * 30 * 2.2, sw = f.s ? 1 : -1; x.save(); x.translate(sx, sy - 22); x.scale(sw, .62); vfx('slash', 0, 0, R, R, (sw > 0 ? a0 : Math.PI - a0) + .3 - k * .6, e * (f.heavy ? 1 : .85), c); x.restore(); break; }
    case 'thrust': { const [ex, ey] = iso(f.x + f.dx * f.len, f.y + f.dy * f.len); vfx('star', ex, ey - 20, 46 * e + 10, 46 * e + 10, k * 2, e); break; }
    case 'gust': { const [ex, ey] = iso(f.dx, f.dy); vfx('vortex', sx + ex * .6, sy - 14 + ey * .6, f.r * 60 * (.5 + k), f.r * 30 * (.5 + k), k * 3, e * .8); break; }
    case 'bash': vfx('burst', sx, sy - 16, 70 * (.4 + k), 50 * (.4 + k), 0, e * .6); break;
    case 'zap': { const [ex, ey] = iso(f.x2, f.y2), d = Math.hypot(ex - sx, ey - sy); vfx('bolt', (sx + ex) / 2, (sy + ey) / 2 - 22, Math.max(30, d * .5), Math.max(40, d * 1.05), Math.atan2(ey - sy, ex - sx) - Math.PI / 2, e, c); break; }
    case 'pop': vfx('star', sx, sy - 20, 30 * (.5 + k), 30 * (.5 + k), k, e * .9, c); break;
    case 'aura': vfx('leaves', sx, sy - 18 - k * 20, 54, 40, G.t * 2, e * .7, c); break;
    case 'lvl': vfx('ring', sx, sy - 10, 110 * (.3 + k), 55 * (.3 + k), 0, e, '#ffd166'); vfx('star', sx, sy - 40 - k * 30, 70, 70, k, e); break;
    case 'hit': vfx('star', sx, sy - f.z, (f.big ? 70 : 44) * (.5 + k * .6), (f.big ? 70 : 44) * (.5 + k * .6), k * 1.5, e * .9); break;
    case 'bellw': case 'wave': vfx('waves', sx, sy - 22, 90 * (.5 + k * .8), 60 * (.5 + k * .8), 0, e * .8, c); break;
    case 'feather': vfx('feather', sx, sy - 24 - k * 16, 34, 34, Math.sin(G.t * 3) * .4, e); break;
    case 'crack': vfx('smoke', sx, sy - 6, 130 * (.5 + k * .6), 60 * (.5 + k * .6), 0, e * .45); break;
    case 'kill': { const z = sy - (f.z || 20), b = f.s || 1; vfx('smoke', sx, z + 6, 60 * b * (.6 + k), 46 * b * (.6 + k), 0, e * .4); vfx('star', sx, z, 60 * b * e, 60 * b * e, k, e); break; }
    case 'ehit': { const im = IM.vfxa; if (!im) break; const r = EHIT_R[f.e] || 0, fr = Math.min(15, Math.floor(k * 16)), S = 160, w = (f.big ? 150 : 96) * (f.e === 'bolt' ? 1.1 : 1); const ea = lightW(sx, sy - w * .12 - (f.z || 0), w, .92); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = ea; x.drawImage(im, fr * S, r * S, S, S, sx - w / 2, sy - w * .62 - (f.z || 0), w, w); x.restore(); break; }
    case 'glyph': vfx('vortex', sx, sy, 70 * (.6 + k * .5), 35 * (.6 + k * .5), -k * 4, e * .75, c); break;
  } }
function drawFx(f) {
  if (f.t < 0) return; const k = f.t / f.life, [sx, sy] = iso(f.x, f.y); drawFxTex(f, k, sx, sy);
  if (f.k === 'ring') { x.strokeStyle = f.c; x.globalAlpha = 1 - k; x.lineWidth = 3; x.beginPath(); x.ellipse(sx, sy, f.r * TW / 2 * 1.41 * (.4 + k * .6), f.r * TH / 2 * 1.41 * (.4 + k * .6), 0, 0, TAU); x.stroke(); x.globalAlpha = 1; }
  else if (f.k === 'thrust') { const [ex, ey] = iso(f.x + f.dx * f.len, f.y + f.dy * f.len); x.strokeStyle = `rgba(255,250,235,${1 - k})`; x.lineWidth = 4 * (1 - k) + 1; x.beginPath(); x.moveTo(sx, sy - 20); x.lineTo(ex, ey - 20); x.stroke(); }
  else if (f.k === 'gust' || f.k === 'bash') { const a0 = Math.atan2(...(() => { const [ax, ay] = iso(f.dx, f.dy); return [ay, ax]; })()); x.strokeStyle = f.k === 'gust' ? `rgba(230,246,255,${.9 - k})` : `rgba(255,220,150,${.9 - k})`; x.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) { const a = a0 + (i / 5 - .5) * f.arc, r = f.r * 32 * (.4 + k * .7); x.beginPath(); x.ellipse(sx, sy - 14, r, r * .5, 0, a - .15, a + .15); x.stroke(); } }
  else if (f.k === 'zap') { const [ex, ey] = iso(f.x2, f.y2); x.strokeStyle = f.c || `rgba(255,246,170,${1 - k})`; x.globalAlpha = f.c ? 1 - k : 1; x.lineWidth = 2.5; x.shadowColor = f.c || '#ffe066'; x.shadowBlur = 8; x.beginPath(); x.moveTo(sx, sy - 22); for (let i = 1; i < 6; i++) { const t = i / 6; x.lineTo(lerp(sx, ex, t) + rnd(-6, 6), lerp(sy, ey, t) - 22 + rnd(-6, 6)); } x.lineTo(ex, ey - 22); x.stroke(); x.shadowBlur = 0; x.globalAlpha = 1; }
  else if (f.k === 'pop') { x.fillStyle = f.c; x.globalAlpha = 1 - k; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; x.beginPath(); x.arc(sx + Math.cos(a) * k * 14, sy - 20 + Math.sin(a) * k * 9, 2.4 * (1 - k) + .5, 0, TAU); x.fill(); } x.globalAlpha = 1; }
  else if (f.k === 'aura') { x.strokeStyle = f.c; x.globalAlpha = 1 - k; x.lineWidth = 2; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(sx, sy - k * 30 - i * 8, 16 - i * 3, 7 - i, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1; }
  else if (f.k === 'lvl') { x.strokeStyle = '#ffd166'; x.globalAlpha = 1 - k; x.lineWidth = 3; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(sx, sy - k * 50 - i * 12, 20 + i * 4, 9 + i * 2, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1; }
  else if (f.k === 'hit') { const Y = sy - f.z, r = (f.big ? 36 : 24) * (.3 + k * .9), lk = lightW(sx, Y, f.big ? 68 : 44, (1 - k) * .8); x.globalCompositeOperation = 'lighter'; { const gl = x.createRadialGradient(sx, Y, 0, sx, Y, f.big ? 34 : 22); gl.addColorStop(0, f.c); gl.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = lk; x.fillStyle = gl; x.fillRect(sx - 40, Y - 40, 80, 80); } x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1 - k; x.strokeStyle = f.c; x.lineWidth = (f.big ? 4 : 2.6) * (1 - k) + .5; x.beginPath(); x.ellipse(sx, Y, r, r * .6, 0, 0, TAU); x.stroke();
    x.fillStyle = '#fff'; x.globalAlpha = (1 - k) * .95 * Math.min(1, .25 + lk / Math.max(.01, (1 - k) * .8)); x.beginPath(); const rs = (f.big ? 20 : 13) * (1 - k * .8); /* r16: 붐비는 곳에선 흰 별도 옅게 */ for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, rr2 = i % 2 ? rs * .35 : rs; x.lineTo(sx + Math.cos(a) * rr2 * 1.4, Y + Math.sin(a) * rr2); } x.closePath(); x.fill(); x.globalAlpha = 1; }
  else if (f.k === 'slash') { const [ex, ey] = iso(f.dx, f.dy), a0 = Math.atan2(ey, ex), R = f.len * 30, sw = f.s ? 1 : -1; x.save(); x.translate(sx, sy - 22); x.scale(1, .62);
    const a1 = a0 - 1.1 * sw + 2.2 * sw * Math.min(1, k * 2.4); x.globalAlpha = 1 - k; const gr = x.createLinearGradient(-R, 0, R, 0); x.strokeStyle = f.c || 'rgba(255,248,225,.95)'; x.lineCap = 'round'; if (f.c) { x.shadowColor = f.c; x.shadowBlur = 8; }
    for (let i = 0; i < 6; i++) { x.lineWidth = (7 - i) * (f.heavy ? 1.6 : 1) * (1 - k) + .5; x.globalAlpha = (1 - k) * (1 - i * .14); x.beginPath(); x.arc(0, 0, R * (.82 + i * .03), a1 - .12 * sw * (i + 1), a1 - .12 * sw * i, sw < 0); x.stroke(); }
    x.shadowBlur = 0; if (f.c) { x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1.6 * (1 - k); x.globalAlpha = 1 - k; x.beginPath(); x.arc(0, 0, R * .86, a1 - .5 * sw, a1, sw < 0); x.stroke(); }
    x.restore(); x.globalAlpha = 1; }
  else if (drawJuiceFx(f, k, sx, sy)) return;
  else if (drawEnemyFx(f, k, sx, sy)) return;
  else if (drawClsFx(f, k, sx, sy)) return;
  else if (f.k === 'sail') { x.fillStyle = `rgba(240,248,255,${.5 * (1 - k)})`; x.beginPath(); x.ellipse(sx, sy - 18, 16 + k * 10, 8, 0, 0, TAU); x.fill(); }
}
function drawParts() {
  for (const p of G.parts) { if (p.t < 0) continue; const [sx, sy] = iso(p.x, p.y), k = p.t / p.life, Y = sy - p.z; x.globalAlpha = Math.min(1, (1 - k) * 1.6);
    if (p.k === 'spark') { const [vx, vy] = iso(p.vx, p.vy); const l = .05; x.strokeStyle = p.c; x.lineWidth = p.s; x.lineCap = 'round'; x.beginPath(); x.moveTo(sx, Y); x.lineTo(sx - vx * l, Y - vy * l + p.vz * l * .5); x.stroke(); }
    else if (p.k === 'puff' || p.k === 'dust') { x.fillStyle = p.c; x.beginPath(); x.arc(sx, Y, p.s * (p.k === 'dust' ? .6 + k : 1 - k * .3), 0, TAU); x.fill(); }
    else { x.save(); x.translate(sx, Y); x.rotate(p.rot + p.t * 8); x.fillStyle = p.c; x.beginPath(); if (p.k === 'leaf') x.ellipse(0, 0, p.s, p.s * .4, 0, 0, TAU); else { x.moveTo(-p.s * .6, -p.s * .4); x.lineTo(p.s * .7, -p.s * .2); x.lineTo(p.s * .1, p.s * .6); x.closePath(); } x.fill(); x.restore(); } }
  x.globalAlpha = 1;
}
function drawVortex(a) { const [ax, ay] = iso(a.x, a.y), k = a.t / a.life, al = Math.min(1, a.t * 4, (a.life - a.t) * 6); vfx('vortex', ax, ay - 20, a.r * 100, a.r * 50, -G.t * 5, al * .75);
  x.globalAlpha = al * .35; x.fillStyle = '#cfeaff'; x.beginPath(); x.ellipse(ax, ay, a.r * 45, a.r * 22, 0, 0, TAU); x.fill();
  for (let i = 0; i < 9; i++) { const rr2 = a.r * (1 - i / 10) * 45, y2 = ay - i * 9; x.globalAlpha = al * (.85 - i * .05); x.strokeStyle = i % 2 ? '#ffffff' : '#9fe4ff'; x.lineWidth = 3.2 - i * .2; x.beginPath(); x.ellipse(ax + Math.sin(G.t * 6 + i) * 4, y2, rr2 * (.35 + i * .02 + .65 * (1 - k * .3)), rr2 * .42, 0, G.t * (9 + i) + i, G.t * (9 + i) + i + 3.6); x.stroke(); }
  x.globalAlpha = 1; }
function questMark(k) { const P = G.P; for (const id in QUESTS) { const Q = QUESTS[id]; if (Q.from !== k || qCh(id) !== G.Wd.ch) continue; const q = P.q[id]; if (q && q.s === 2) return '?'; if (!q && qAvail(id)) return '!'; } return ''; }
function qAvail(id) { const q = G.P.q; if (qCh(id) === 2) return qAvail2(id); if (qCh(id) === 3) return qAvail3(id); if (qCh(id) >= 4) return qAvailX(id); if (G.Wd.ch !== 1) return false; if (id === 'q1') return true; if (id === 'q2') return true; if (id === 'q4') return true; if (id === 'q3') return q.q1 && q.q1.s === 3; if (id === 'q5') return q.q3 && q.q3.s === 3; if (id === 'q6') return !!G.P.flags.bridge2 && q.q2 && q.q2.s === 3; if (id === 'q7') return q.q5 && q.q5.s === 3; return false; }

/* ---------- 화면 위 정보(HUD) ---------- */
let BTN = [];
function hud() {
  if (G.noHud) return;
  const { cw, ch } = lay, P = G.P, touch = TOUCH.on; BTN = [];
  const s = clamp(Math.min(cw, ch * 1.8) / 900, .8, 1.25) * optUi();
  // 생명이 30% 밑이면 화면 가장자리가 붉게 뛴다 (2026-12-05)
  if (P.hp > 0 && P.hp / P.mhp < .3) { const k = (.3 - P.hp / P.mhp) / .3, pu = .35 + .25 * Math.sin(G.t * 7), g = x.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * .35, cw / 2, ch / 2, Math.max(cw, ch) * .7); g.addColorStop(0, 'rgba(200,30,20,0)'); g.addColorStop(1, `rgba(200,30,20,${(.25 + .35 * k) * pu * 1.6})`); x.fillStyle = g; x.fillRect(0, 0, cw, ch); }
  // 생명·바람·레벨(12/7 BK '인터페이스 사진처럼, 다른 게임과 다르게'): 섬 그릇·바람개비 — 5j-hud2.js
  if (!touch) hudPlank(cw, ch, s); const bandL0 = hudStat(cw, ch, s, touch);
  // 보스 체력
  const boss = G.mobs.find(m => m.D.boss && !m.dead && m.st !== 'idle') || G.mobs.find(m => m.D.mini && !m.dead && m.st !== 'idle' && hyp(m.x - G.P.x, m.y - G.P.y) < 10); // 위쪽 가운데 띠(왼쪽 상태창과 오른쪽 메뉴·작은 지도 사이, 메뉴 줄 아래): 보스 체력·알림이 버튼을 가리지 않게 (2026-12-05)
  const bandL = bandL0 + 16, bandR = cw - SAFE_R() - 10 - 112 * s - 10, bandC = (bandL + bandR) / 2, bandW = Math.max(160, bandR - bandL); let bandY = 8 + (touch ? 40 : 32) * s + 6;
  if (boss) { const w = Math.min(420, bandW - 12); G.bossBandR = [bandC - w / 2 - 60, bandY + 34, bandC + w / 2 + 12]; /* r16: 보스·날아가는 적 그림은 이 띠 칸에 안 그림(drawMob) */ x.fillStyle = 'rgba(30,24,18,.7)'; rr(bandC - w / 2 - 6, bandY, w + 12, 30, 8); x.fill(); x.font = '800 12px system-ui'; x.textAlign = 'center'; x.fillStyle = '#ffe4c8'; x.fillText(boss.D.n, bandC, bandY + 13); x.fillStyle = '#3a2a20'; x.fillRect(bandC - w / 2, bandY + 18, w, 7); x.fillStyle = boss.D.mini ? '#b06ae8' : '#e8604e'; x.fillRect(bandC - w / 2, bandY + 18, w * boss.hp / boss.mhp, 7);
    { const fi = ciImg(boss.D.spr); if (fi) { const r = 21, fx = bandC - w / 2 - 6 - r - 4, fy = bandY + 15; x.save(); x.beginPath(); x.arc(fx, fy, r, 0, TAU); x.fillStyle = 'rgba(30,24,18,.75)'; x.fill(); x.clip(); const fb = ciFace(fi, boss.D.spr); x.drawImage(fi, fb[0], fb[1], fb[2], fb[2], fx - r, fy - r, r * 2, r * 2); x.restore(); x.strokeStyle = boss.D.mini ? '#b06ae8' : '#e8604e'; x.lineWidth = 2.5; x.beginPath(); x.arc(fx, fy, r, 0, TAU); x.stroke(); } } // 보스 얼굴(컷인 일러스트) (2026-12-06)
    bandY += 36; } else G.bossBandR = null;
  if (!boss) { const tm = hudTarget(); if (tm) { pennant(bandC, bandY, Math.min(300, bandW - 30), tm); bandY += 36; } }
  // 메시지
  x.textAlign = 'center'; for (const m of G.msg) { if (TOSS.hud || G.ci && G.ci.who === 'bi') continue; /* 보스 카드 동안 알림 숨김(흐린 글씨가 카드 뒤에 비치지 않게) */ /* r15: 날리기 큰 글씨 동안 다른 알림은 아예 안 그림(흐린 글씨가 겹쳐 보이지 않게) */ const a = Math.min(1, (4.5 - m.t) * 4, m.t * 6 + .2); x.globalAlpha = a; /* 사라질 땐 0.25초 만에 */ x.font = `700 ${12.5 * s}px system-ui`;
    const dy = (1 - Math.min(1, m.t * 6)) * -6, h = msgDraw(m, bandC, bandY + dy, bandW - 20, s); bandY += h + 4; x.globalAlpha = 1; }
  G.hudBandY = bandY; goalArrow(cw, ch, s); lootArrow(cw, ch, s); ribbons(cw, ch, s);
  minimap(cw - 10 - SAFE_R(), 10, s);
  // 퀘스트 알림
  questTracker(cw - 10 - SAFE_R(), 10 + 112 * s + 8, s);
  // 아래: 스킬·물약·피하기·메뉴
  const bsz = (touch ? 54 : 44) * s, gap = 6 * s;
  if (touch) {
    const A0 = bsz * 1.6, cx = cw - SAFE_R() - 16 - A0 / 2, cy = ch - 14 - A0 / 2, rho = A0 / 2 + bsz * 1.2;
    btn('atk', cx - A0 / 2, cy - A0 / 2, A0, '', '공격');
    [180, 213, 246, 279].forEach((deg, i) => { const a = deg * Math.PI / 180, z = P.slots[i] === 'ult' ? bsz * 1.12 : bsz; skillBtn(i, P.slots[i], cx + Math.cos(a) * (rho + (z - bsz) * .5) - z / 2, cy + Math.sin(a) * (rho + (z - bsz) * .5) - z / 2, z); });
    const sm = bsz * .86, lx = cx - rho - bsz * .6 - sm - 14;
    btn('dodge', lx, ch - 14 - sm, sm, '', '돛'); btn('pot', lx - sm - 10, ch - 14 - sm, sm, '', '차 ' + count('pot')); btn('wpot', lx - (sm + 10) * 2, ch - 14 - sm, sm, '', '사탕 ' + count('wpot'));
    // 왼쪽 막대(가상 패드): 안 누를 때도 자리를 흐리게 보여 줌
    const p = TOUCH.pad, px0 = p ? p.x0 : SAFE_L() + 96, py0 = p ? p.y0 : ch - 96; x.globalAlpha = p ? 1 : .55; x.fillStyle = 'rgba(30,24,18,.25)'; x.beginPath(); x.arc(px0, py0, 52, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 2; x.stroke();
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(px0 + (p ? p.dx * 44 : 0), py0 + (p ? p.dy * 44 : 0), 22, 0, TAU); x.fill(); if (!p) { x.font = `700 ${11 * s}px system-ui`; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText('이동', px0, py0 + 70); } x.globalAlpha = 1;
  } else {
    const n = 4, tw = n * bsz + (n - 1) * gap, X0 = cw / 2 - tw / 2, Y0 = ch - bsz - 12;
    P.slots.forEach((id, i) => skillBtn(i, id, X0 + i * (bsz + gap), Y0, bsz, String(i + 1)));
    btn('pot', X0 - gap * 2 - bsz, Y0, bsz, 'Q', '차 ' + count('pot')); btn('wpot', X0 + tw + gap * 2, Y0, bsz, 'R', '사탕 ' + count('wpot')); btn('dodge', X0 + tw + gap * 3 + bsz, Y0, bsz, '␣', '돛');
    x.font = `600 ${9 * s}px system-ui`; x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.75)'; x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 2.5; const hint = '왼쪽 클릭 이동·적을 누르면 공격 · 오른쪽 클릭(또는 Z) 제자리 공격'; if (P.lv < 4) { x.strokeText(hint, cw / 2, Y0 - 58 * s); x.fillText(hint, cw / 2, Y0 - 58 * s); } /* 조작 안내는 3레벨까지만 */
  }
  // 메뉴 버튼(위 오른쪽, 지도 왼쪽)
  const mb = (touch ? 40 : 32) * s, mw = mb * (touch ? 1.35 : 1.6), my = 8, MN = [['inv', '가방', 'I'], ['char', '캐릭터', 'C'], ['skill', '기술', 'S'], ['map', '지도', 'M'], ['menu', '≡', '']], mx = cw - SAFE_R() - 10 - 112 * s - 8 - (mw + 4) * 4 - mb - 4;
  let X = mx; MN.forEach(([k, l, key]) => { const w = k === 'menu' ? mb : mw; rpgPlate(X, my, w, mb, 7, PANEL === k); x.fillStyle = (k === 'char' && P.pts) || (k === 'skill' && (P.skp || P.shd && P.shd.length && P.board.includes(null) && P.lv >= BOARD_LV)) ? '#ffd166' : '#fff'; x.font = `700 ${(l.length > 1 ? (touch ? 11.5 : 10.5) : 16) * s}px system-ui`; x.textAlign = 'center'; x.fillText(l, X + w / 2, my + mb / 2 + (key && !touch ? 1 : 4) * s);
    if (key && !touch) { x.font = `700 ${8 * s}px system-ui`; x.fillStyle = '#ffd166'; x.fillText(key, X + w / 2, my + mb - 4 * s); } if ((k === 'char' && P.pts) || (k === 'skill' && (P.skp || P.shd && P.shd.length && P.board.includes(null) && P.lv >= BOARD_LV))) { x.fillStyle = '#ff6a5a'; x.beginPath(); x.arc(X + w - 3, my + 3, 4, 0, TAU); x.fill(); }
    BTN.push({ k, x: X, y: my, w, h: mb }); X += w + 4; });
  // 상호작용
  if (G.near) { x.font = `800 ${(touch ? 14 : 12.5) * s}px system-ui`; const t = (touch ? '👆 ' : 'F  ') + G.near.label, hh = (touch ? 38 : 28) * s, w = x.measureText(t).width + 30, X2 = cw / 2 - w / 2, Y = ch - (touch ? 64 : 116) * s - hh / 2; x.globalAlpha = TOSS.hud ? 0 : 1; /* r15: 날리기 큰 글씨 동안 숨김 */ x.fillStyle = 'rgba(255,240,200,.95)'; rr(X2, Y, w, hh, hh / 2); x.fill(); x.strokeStyle = '#c8a06a'; x.lineWidth = 2; x.stroke(); x.fillStyle = '#3a2a10'; x.textAlign = 'center'; x.fillText(t, cw / 2, Y + hh * .66); x.globalAlpha = 1; BTN.push({ k: 'use', x: X2, y: Y, w, h: hh }); }
}
const SAFE_L = () => 0, SAFE_R = () => 0;
function bar(X, Y, w, h, f, c1, c2, label, s) { x.fillStyle = 'rgba(0,0,0,.4)'; rr(X, Y, w, h, h / 2); x.fill(); const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, c2); g.addColorStop(1, c1); x.fillStyle = g; if (f > 0) { rr(X, Y, Math.max(h, w * clamp(f, 0, 1)), h, h / 2); x.fill(); } x.font = `800 ${Math.max(9.5, h * .86)}px system-ui`; x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 2.5; x.strokeText(label, X + w / 2, Y + h * .82); x.fillStyle = '#fff'; x.fillText(label, X + w / 2, Y + h * .82); }
function btn(k, X, Y, sz, key, label) { rpgRing(X + sz / 2, Y + sz / 2, sz / 2);
  const P = G.P; if (k === 'dodge' && P.dcd > 0) { x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.moveTo(X + sz / 2, Y + sz / 2); x.arc(X + sz / 2, Y + sz / 2, sz / 2, -Math.PI / 2, -Math.PI / 2 + TAU * P.dcd / P.sail[1]); x.fill(); }
  if (k === 'atk') { const ic = { warden: 'spear', windcaller: 'staff', drifter: 'sword', trapper: 'xbow', ringer: 'hammer' }[P.cls]; if (ICM[ic]) x.drawImage(IM.icons, ...ICM[ic], X + sz * .2, Y + sz * .2, sz * .6, sz * .6); }
  if (k === 'pot' || k === 'wpot') { const m = ICM[k]; if (m) x.drawImage(IM.icons, ...m, X + sz * .22, Y + sz * .12, sz * .56, sz * .56); }
  if (k === 'dodge') { const m = ICM.sail; if (m) x.drawImage(IM.icons, ...m, X + sz * .22, Y + sz * .12, sz * .56, sz * .56); }
  x.font = `700 ${Math.max(9, sz * .2)}px system-ui`; x.textAlign = 'center'; x.fillStyle = '#fff'; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 2.5; if (label) { x.strokeText(label, X + sz / 2, Y + sz * .9); x.fillText(label, X + sz / 2, Y + sz * .9); }
  if (key) { x.fillStyle = '#ffd166'; x.fillText(key, X + sz * .18, Y + sz * .26); }
  BTN.push({ k, x: X, y: Y, w: sz, h: sz });
}
const SKC = { ult: '#fff3c0',  pierce: '#ffe9c0', sweep: '#ffd59a', bash: '#ffd27a', hold: '#f2c26a', shout: '#ffb48a', flag: '#b6f0a0', gust: '#dff4ff', twister: '#c8ecff', bolt: '#fff3a0', chain: '#ffe066', cloud: '#f4f8ff', mist: '#d8e6f0', slash3: '#ffe0d6', whirl: '#ffd0c0', dashcut: '#fff0e8', parry: '#ffe8c0', mark: '#ff9a8a', shadow: '#e0c8ff', pshot: '#f4e8c8', rain: '#e8d8b0', trap: '#e8e0d0', net: '#f0e4c0', roll: '#d8f0b0', hawk: '#f0d0a0', toll: '#ffe0a0', wave: '#ffe8b8', echo: '#e0d0ff', resound: '#e8d8ff', clang: '#ffffff', dome: '#ffd890', thspear: '#fff3a0', shsurf: '#ffd27a', rampart: '#dff4ff', updraft: '#ffffff', orbs: '#ffe066', cloudstep: '#f4f8ff', upcut: '#ffe0d6', kick: '#ffd0c0', tether: '#d8b8ff', hook: '#f0e0b0', spring: '#d8f0a0', lure: '#ffb8a0', pullbell: '#e0d0ff', eleap: '#e8d8ff', stake: '#f0f0ff' };
function skillBtn(i, id, X, Y, sz, key) {
  const P = G.P, ult = id === 'ult'; if (!id && !(i === 3 && P.lv < ULT[P.cls].req)) return; rpgPlate(X - 2, Y - 2, sz + 4, sz + 4, sz * .24, ult); // 빈 칸은 숨김(예전: x.fillStyle = 'rgba(30,24,18,.6)'; rr(X, Y, sz, sz, sz * .22); x.fill(); x.strokeStyle = ult ? '#ffcf7a' : 'rgba(255,240,210,.45)'; x.lineWidth = ult ? 2.5 : 1.5; x.stroke())
  if (id) { const s = id === 'ult' ? ULT[P.cls] : skFind(P, id); if (!s) return; drawSkillIcon(x, s, X, Y, sz, P.cls); const cd = P.cds[id] || 0;
    const CDF = (G.P.cdx && G.P.cdx[s.id]) || s.cd; if (cd > 0) { x.fillStyle = 'rgba(0,0,0,.55)'; rr(X, Y + sz * (1 - cd / CDF), sz, sz * cd / CDF, sz * .2); x.fill(); if (cd > .9) { x.font = `800 ${sz * .32}px system-ui`; x.textAlign = 'center'; x.fillStyle = '#fff'; x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 3; x.strokeText(Math.ceil(cd), X + sz / 2, Y + sz * .62); x.fillText(Math.ceil(cd), X + sz / 2, Y + sz * .62); } }
    else if (ult) { x.globalAlpha = .4 + Math.sin(G.t * 5) * .3; x.strokeStyle = '#fff3c0'; x.lineWidth = 2; rr(X - 2, Y - 2, sz + 4, sz + 4, sz * .24); x.stroke(); x.globalAlpha = 1; }
    if (P.wind < s.cost) { x.fillStyle = 'rgba(20,60,120,.4)'; rr(X, Y, sz, sz, sz * .22); x.fill(); } }
  else if (i === 3 && P.lv < ULT[P.cls].req) { x.font = `700 ${sz * .2}px system-ui`; x.textAlign = 'center'; x.fillStyle = 'rgba(255,220,160,.7)'; x.fillText('궁극', X + sz / 2, Y + sz * .5); x.fillText(lvT(ULT[P.cls].req), X + sz / 2, Y + sz * .74); }
  if (key) { x.font = `700 ${sz * .24}px system-ui`; x.textAlign = 'left'; x.fillStyle = '#ffd166'; x.fillText(key, X + 4, Y + sz * .28); }
  BTN.push({ k: 's' + i, x: X, y: Y, w: sz, h: sz });
}
// 스킬 그림: 갈래 색 바탕 + 동작 그림(코드)
const SKI_ROW = ['warden', 'windcaller', 'drifter', 'trapper', 'ringer'];
function drawSkillIcon(g, s, X, Y, sz, cls) {
  { if (s.dual) cls = s.dual; const r0 = SKI_ROW.indexOf(cls), c0 = s.id === 'ult' ? 6 : SKILLS[cls] ? SKILLS[cls].slice(0, 6).findIndex(q => q.id === s.id) : -1; /* 셋째 스킬은 그림 칸이 없어 아래 선 그림 */ // 그림 아이콘(힉스필드, 2026-12-06): 받기 전엔 아래 선 그림
    if (IM.skicons && r0 >= 0 && c0 >= 0) { g.save(); g.beginPath(); rrp(g, X + 2, Y + 2, sz - 4, sz - 4, sz * .18); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(IM.skicons, c0 * 128, r0 * 128, 128, 128, X + 2, Y + 2, sz - 4, sz - 4); g.restore(); return; } }
  const col = [['#3a6a8a', '#7aa0b8'], ['#8a6a3a', '#c8a26a'], ['#6a4a7a', '#a88ac0'], ['#8a4a1a', '#f0b04a']][s.br], gr = g.createLinearGradient(X, Y, X + sz, Y + sz); gr.addColorStop(0, col[1]); gr.addColorStop(1, col[0]);
  g.save(); g.beginPath(); rrp(g, X + 3, Y + 3, sz - 6, sz - 6, sz * .18); g.fillStyle = gr; g.fill(); g.clip(); const c = SKC[s.id] || '#fff', cx = X + sz / 2, cy = Y + sz / 2, r = sz * .3;
  g.strokeStyle = c; g.fillStyle = c; g.lineWidth = sz * .07; g.lineCap = 'round';
  const L = (a, b, c2, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); };
  if (S3K.has(s.id)) { s3Icon(g, s.id, cx, cy, r, L); g.restore(); return; }
  switch (s.id) {
    case 'pierce': L(cx - r, cy + r, cx + r, cy - r); g.beginPath(); g.moveTo(cx + r * 1.2, cy - r * 1.2); g.lineTo(cx + r * .55, cy - r * .9); g.lineTo(cx + r * .9, cy - r * .55); g.fill(); L(cx - r * .9, cy - r * .1, cx + r * .1, cy - r * 1.1); break;
    case 'sweep': g.beginPath(); g.arc(cx, cy, r, .3, TAU - .6); g.stroke(); g.beginPath(); g.moveTo(cx + r * .9, cy - r * .7); g.lineTo(cx + r * 1.2, cy - r * .1); g.lineTo(cx + r * .5, cy - r * .3); g.fill(); break;
    case 'bash': g.beginPath(); g.arc(cx - r * .2, cy, r * .8, 0, TAU); g.fill(); g.fillStyle = col[0]; g.beginPath(); g.arc(cx - r * .2, cy, r * .3, 0, TAU); g.fill(); g.strokeStyle = c; for (let i = 0; i < 3; i++) L(cx + r * .8, cy - r * .6 + i * r * .6, cx + r * 1.3, cy - r * .7 + i * r * .7); break;
    case 'hold': g.beginPath(); g.moveTo(cx, cy - r * 1.1); g.lineTo(cx + r, cy - r * .5); g.quadraticCurveTo(cx + r, cy + r * .6, cx, cy + r * 1.1); g.quadraticCurveTo(cx - r, cy + r * .6, cx - r, cy - r * .5); g.closePath(); g.fill(); break;
    case 'shout': for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(cx - r * .6, cy, r * (.5 + i * .4), -.7, .7); g.stroke(); } break;
    case 'flag': L(cx - r * .5, cy + r * 1.1, cx - r * .5, cy - r * 1.1); g.beginPath(); g.moveTo(cx - r * .5, cy - r * 1.1); g.quadraticCurveTo(cx + r * .3, cy - r * 1.3, cx + r, cy - r * .7); g.lineTo(cx - r * .5, cy - r * .2); g.fill(); break;
    case 'gust': for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx - r, cy - r * .6 + i * r * .6); g.quadraticCurveTo(cx + r * .4, cy - r * .9 + i * r * .6, cx + r, cy - r * .4 + i * r * .55); g.stroke(); } break;
    case 'twister': for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(cx + (i % 2 ? 2 : -2), cy - r + i * r * .6, r * (1 - i * .2), r * .28, 0, 0, TAU); g.stroke(); } break;
    case 'bolt': case 'chain': g.beginPath(); g.moveTo(cx + r * .3, cy - r * 1.2); g.lineTo(cx - r * .6, cy + r * .1); g.lineTo(cx, cy + r * .1); g.lineTo(cx - r * .3, cy + r * 1.2); g.lineTo(cx + r * .7, cy - r * .2); g.lineTo(cx + r * .1, cy - r * .2); g.closePath(); g.fill(); if (s.id === 'chain') { g.beginPath(); g.arc(cx + r * .9, cy + r * .8, r * .25, 0, TAU); g.arc(cx - r * .9, cy - r * .8, r * .25, 0, TAU); g.fill(); } break;
    case 'ult': if (cls === 'warden') { L(cx, cy - r * 1.3, cx, cy + r * .5); g.beginPath(); g.moveTo(cx, cy + r * .9); g.lineTo(cx - r * .3, cy + r * .3); g.lineTo(cx + r * .3, cy + r * .3); g.fill(); for (let i = 0; i < 5; i++) { const a = Math.PI * (.1 + i * .2); L(cx + Math.cos(a) * r * .7, cy + r * .9 + Math.sin(a) * r * .1 - r * .15, cx + Math.cos(a) * r * 1.3, cy + r * .9 + Math.sin(a) * r * .35 - r * .15); } }
      else if (cls === 'windcaller') { for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(cx, cy, r * (.3 + i * .25), i, i + 4.2); g.stroke(); } } else clsIcon(g, s, cx, cy, r, c, L, col, cls); break;
    default: clsIcon(g, s, cx, cy, r, c, L, col, cls); break;
    case 'cloud': case 'mist': g.beginPath(); g.arc(cx - r * .45, cy + r * .1, r * .45, 0, TAU); g.arc(cx + r * .1, cy - r * .2, r * .58, 0, TAU); g.arc(cx + r * .6, cy + r * .2, r * .4, 0, TAU); g.fill(); if (s.id === 'mist') { g.globalAlpha = .6; g.fillRect(cx - r * 1.1, cy + r * .6, r * 2.2, r * .2); g.globalAlpha = 1; } break;
  }
  g.restore();
}
function rrp(g, X, Y, w, h, r) { g.moveTo(X + r, Y); g.arcTo(X + w, Y, X + w, Y + h, r); g.arcTo(X + w, Y + h, X, Y + h, r); g.arcTo(X, Y + h, X, Y, r); g.arcTo(X, Y, X + w, Y, r); g.closePath(); }
let MINI = null;
function minimap(R, T, s) {
  const Wd = G.Wd, w = 112 * s, h = 112 * s, X = R - w;
  if (!MINI || MINI.v !== (Wd.bridges[Wd.bq].broken ? 0 : 1) + (Wd.bridges[Wd.bq2] && !Wd.bridges[Wd.bq2].broken ? 2 : 0)) { const c = document.createElement('canvas'); c.width = Wd.W * 2; c.height = Wd.H * 2; const g = c.getContext('2d');
    for (let y = 0; y < Wd.H; y++) for (let xx = 0; xx < Wd.W; xx++) { const t = Wd.g[Wd.id(xx, y)]; if (!t) continue; g.fillStyle = t === 3 ? '#c8a070' : t === 4 ? '#8a6a50' : t === 5 ? '#d8d0c0' : t === 2 ? '#d8c08a' : Wd.block[Wd.id(xx, y)] ? '#5a8a4a' : '#9ccc7a'; g.fillRect(xx * 2, y * 2, 2, 2); }
    MINI = { c, v: (Wd.bridges[Wd.bq].broken ? 0 : 1) + (Wd.bridges[Wd.bq2] && !Wd.bridges[Wd.bq2].broken ? 2 : 0) }; }
  const ccx = X + w / 2, ccy = T + h / 2, cr = w / 2; x.save(); x.beginPath(); x.arc(ccx, ccy, cr, 0, TAU); x.fillStyle = 'rgba(30,24,18,.85)'; x.fill(); x.beginPath(); x.arc(ccx, ccy, cr - 5 * s, 0, TAU); x.clip();
  const sc = 1.6 * s, P = G.P; x.translate(X + w / 2, T + h / 2); x.rotate(Math.PI / 4); x.scale(sc * .72, sc * .72 * .5 / .5); x.scale(1, 1);
  x.translate(-P.x * 2, -P.y * 2); x.drawImage(MINI.c, 0, 0);
  for (const m of G.mobs) if (!m.dead) { x.fillStyle = m.D.boss ? '#ff4a3a' : m.D.mini ? '#c06aff' : m.elite ? m.E[1] : '#e85a4a'; x.fillRect(m.x * 2 - 1.5, m.y * 2 - 1.5, 3, 3); }
  for (const k in Wd.npcAt) { x.fillStyle = '#ffd166'; x.fillRect(Wd.npcAt[k][0] * 2 - 1.5, Wd.npcAt[k][1] * 2 - 1.5, 3, 3); }
  for (const wp of Wd.wps) { x.fillStyle = wp.on ? '#9fe4ff' : '#888'; x.beginPath(); x.arc(wp.x * 2, wp.y * 2, 2.6, 0, TAU); x.fill(); }
  if (G.chest) { x.fillStyle = '#ffd166'; x.strokeStyle = '#7a5a20'; x.lineWidth = 1; x.beginPath(); x.arc(G.chest.x * 2, G.chest.y * 2, 3.4, 0, TAU); x.fill(); x.stroke(); }
  x.fillStyle = '#fff'; x.beginPath(); x.arc(P.x * 2, P.y * 2, 3, 0, TAU); x.fill(); x.restore();
  /* 나침반 테두리(눈금 넷 + 바람 화살표) — 5j-hud2.js */ x.beginPath(); x.arc(ccx, ccy, cr - 2.5 * s, 0, TAU); x.strokeStyle = '#8a6a44'; x.lineWidth = 5 * s; x.stroke(); x.strokeStyle = 'rgba(255,230,190,.45)'; x.lineWidth = 1; x.stroke();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 - Math.PI / 2; x.fillStyle = i ? '#e8d8b8' : '#ff8a6a'; x.beginPath(); x.moveTo(ccx + Math.cos(a) * (cr + 3 * s), ccy + Math.sin(a) * (cr + 3 * s)); x.lineTo(ccx + Math.cos(a + .12) * (cr - 6 * s), ccy + Math.sin(a + .12) * (cr - 6 * s)); x.lineTo(ccx + Math.cos(a - .12) * (cr - 6 * s), ccy + Math.sin(a - .12) * (cr - 6 * s)); x.closePath(); x.fill(); }
  compassWind(ccx, ccy, cr - 12 * s, s);
}
function questLines() { const P = G.P, L = []; for (const id in QUESTS) { const q = P.q[id]; if (!q || q.s === 3) continue; const Q = QUESTS[id]; let t = Q.goal; if (q.s === 2) t = NPCDEF[Q.from].n + '에게 돌아가기'; else if (id === 'q1') t = '다리 널빤지 ' + Math.min(6, count('plank')) + '/6 → 동쪽 끊긴 다리'; else if (id === 'q2') t = '보풀이 ' + q.n + '/15'; else if (id === 'q4') t = '바람 숫돌 ' + Math.min(3, count('hone')) + '/3'; else if (id === 'q5') t = '둥지 껍질 ' + Math.min(3, count('shell')) + '/3 → 언덕 동쪽 끊긴 다리'; else if (id === 'q6') t = '늪 밑것 ' + q.n + '/20'; else if (id === 'q7') t = '둥지섬의 큰 왜가리'; else t = track2(id, q) || track3(id, q) || trackX(id, q) || t; L.push([Q.n, t]); } return L; }
function questTracker(R, T, s) {
  const P = G.P, L = questLines();
  const tw2 = twTrack(); if (tw2) L.push(tw2); { const t3 = tdTrack(); if (t3) L.push(t3); } const dt2 = dgOn() ? null : dailyTrack(); if (dt2) L.push(dt2); const et = errandTrack(); if (et) L.push(et);
  if (!L.length) return; x.textAlign = 'right'; let y = T;
  // 글씨 뒤에 바탕을 깔아 밝은 땅 위에서도 읽히게 (2026-12-06)
  { let mw = 0; for (const [n, t] of L) { x.font = `800 ${11.5 * s}px system-ui`; mw = Math.max(mw, x.measureText(n).width); x.font = `600 ${10.5 * s}px system-ui`; mw = Math.max(mw, x.measureText(t).width); }
    cloudCard(R - mw - 10, y - 2, mw + 14, L.length * 32 * s + 2); }
  for (const [n, t] of L) { x.font = `800 ${11.5 * s}px system-ui`; x.fillStyle = '#ffd166'; x.strokeStyle = 'rgba(30,24,18,.8)'; x.lineWidth = 3; x.strokeText(n, R, y + 10 * s); x.fillText(n, R, y + 11 * s); x.font = `600 ${10.5 * s}px system-ui`; x.fillStyle = '#fff'; x.strokeText(t, R, y + 25 * s); x.fillText(t, R, y + 25 * s); y += 32 * s; }
}

// 알림 글을 띠 너비에 맞게 줄바꿈(빈칸 기준, 긴 낱말은 글자 단위). 최대 2줄, 넘치면 … (2026-12-05)
function msgLines(t, mw) { const out = []; let cur = '';
  for (const wd of String(t).split(' ')) { const nx = cur ? cur + ' ' + wd : wd; if (x.measureText(nx).width <= mw || !cur) cur = nx; else { out.push(cur); cur = wd; } }
  if (cur) out.push(cur); if (out.length > 2) { out.length = 2; out[1] += '…'; }
  return out.map(l => { if (x.measureText(l).width <= mw) return l; while (l.length > 1 && x.measureText(l + '…').width > mw) l = l.slice(0, -1); return l + '…'; }); }

// 할 일 목표가 화면 밖이면 가장자리에 방향 화살표 (2026-12-05 UI 편의성)
function goalArrow(cw, ch, s) { const P = G.P; if (PANEL || G.noHud) return;
  if (!G.gq || G.t - G.gq.t > .5) { let gs = []; try { gs = questGoals(); } catch (e) {} if (!gs.length && P.flags.tut === 3 && G.Wd.npcAt && G.Wd.npcAt.chief) gs = [G.Wd.npcAt.chief];
    let b = null, bd = 1e9; for (const g of gs) { const d = hyp(g[0] - P.x, g[1] - P.y); if (d < bd) { bd = d; b = g; } } G.gq = { t: G.t, g: b, d: bd }; }
  const g = G.gq.g; if (!g) return; const V = view(), [ix, iy] = iso(g[0], g[1]), sx = ix * V.Z + V.ox, sy = iy * V.Z + V.oy;
  const tch = TOUCH.on, L = (tch ? 150 : 70) + SAFE_L(), R = cw - (tch ? 150 : 90) - SAFE_R(), T = 100 * s, B = ch - (tch ? 120 : 110) * s; /* 터치는 왼쪽 이동판·오른쪽 공격 버튼을 피한다. 12/7: 이 줄이 주석에 묻혀 목표가 화면 안에 있어도 화살표가 떴음 */ if (sx > L && sx < R && sy > T && sy < B) return;
  const [px, py] = iso(P.x, P.y), hx = px * V.Z + V.ox, hy = py * V.Z + V.oy, a = Math.atan2(sy - hy, sx - hx);
  let k = 1e9; const c = Math.cos(a), sn = Math.sin(a); if (c > 0) k = Math.min(k, (R - hx) / c); if (c < 0) k = Math.min(k, (L - hx) / c); if (sn > 0) k = Math.min(k, (B - hy) / sn); if (sn < 0) k = Math.min(k, (T - hy) / sn);
  const ax = hx + c * k, ay = hy + sn * k, bob = Math.sin(G.t * 5) * 4;
  x.save(); x.translate(ax + c * bob, ay + sn * bob); x.rotate(a); x.globalAlpha = .92; x.fillStyle = '#ff6a4a'; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(16, 0); x.lineTo(-8, -11); x.lineTo(-3, 0); x.lineTo(-8, 11); x.closePath(); x.stroke(); x.fill(); x.restore();
  x.save(); x.font = `800 ${10 * s}px system-ui`; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = 'rgba(30,24,18,.8)'; x.fillStyle = '#fff'; const tx = ax - c * 24, ty = ay - sn * 24 + 4; const t = '할 일 ' + Math.round(G.gq.d) + '칸'; x.strokeText(t, tx, ty); x.fillText(t, tx, ty); x.restore(); }

/* ---------- 3단계 직업 그리기: 덫·화살비·그물·메아리 분신·매·하늘 종·표식 ---------- */
const ELL = (ax, ay, r, k) => { x.beginPath(); x.ellipse(ax, ay, r * TW / 2 * 1.41 * (k || 1), r * TH / 2 * 1.41 * (k || 1), 0, 0, TAU); };
function drawClsGround() {
  for (const a of G.areas) {
    if (a.t < 0) continue; const [ax, ay] = iso(a.x, a.y), al = Math.min(1, a.t * 4, (a.life - a.t) * 3);
    if (a.k === 'trap') { const armed = a.arm <= 0, p = armed ? .5 + Math.sin(G.t * 5) * .2 : .3;
      x.fillStyle = `rgba(60,40,24,${.55 * al})`; x.beginPath(); x.ellipse(ax, ay, 15, 7.5, 0, 0, TAU); x.fill();
      x.strokeStyle = `rgba(200,200,210,${al})`; x.lineWidth = 1.8; x.beginPath(); x.ellipse(ax, ay, 12, 6, 0, 0, TAU); x.stroke();
      x.beginPath(); for (let i = 0; i < 8; i++) { const an = i / 8 * TAU, c = Math.cos(an), s = Math.sin(an); x.moveTo(ax + c * 12, ay + s * 6); x.lineTo(ax + c * 7, ay + s * 3.5 - 3); } x.stroke();
      x.fillStyle = `rgba(255,210,120,${p * al})`; x.beginPath(); x.arc(ax, ay, 2.6, 0, TAU); x.fill(); }
    else if (a.k === 'rain') { x.fillStyle = `rgba(90,70,40,${.16 * al})`; ELL(ax, ay, a.r); x.fill(); x.strokeStyle = `rgba(240,220,160,${.5 * al})`; x.lineWidth = 1.5; x.setLineDash([5, 5]); ELL(ax, ay, a.r); x.stroke(); x.setLineDash([]); }
    else if (a.k === 'net') { x.save(); ELL(ax, ay, a.r); x.clip(); x.strokeStyle = `rgba(232,220,176,${.75 * al})`; x.lineWidth = 1.4; const R = a.r * TW;
      x.beginPath(); for (let i = -6; i <= 6; i++) { x.moveTo(ax - R + i * 9, ay - R / 2); x.lineTo(ax + R + i * 9, ay + R / 2); x.moveTo(ax + R + i * 9, ay - R / 2); x.lineTo(ax - R + i * 9, ay + R / 2); } x.stroke(); x.restore();
      x.strokeStyle = `rgba(160,130,80,${al})`; x.lineWidth = 2; ELL(ax, ay, a.r); x.stroke(); }
    else if (a.k === 'trail') { const [bx, by] = iso(a.x1, a.y1); x.strokeStyle = `rgba(255,220,210,${.5 * al})`; x.lineWidth = 10; x.lineCap = 'round'; x.beginPath(); x.moveTo(ax, ay - 8); x.lineTo(bx, by - 8); x.stroke(); x.strokeStyle = `rgba(255,255,255,${.7 * al})`; x.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const o = Math.sin(G.t * 20 + i * 2) * 4; x.beginPath(); x.moveTo(ax, ay - 8 + o - 6 + i * 6); x.lineTo(bx, by - 8 - o - 6 + i * 6); x.stroke(); } }
    else if (a.k === 'tremor') { x.strokeStyle = `rgba(200,170,255,${(.35 + Math.sin(G.t * 18) * .15) * al})`; x.lineWidth = 2; ELL(ax, ay, a.r * (.9 + Math.sin(G.t * 18) * .05)); x.stroke(); }
    else if (a.k === 'echo') { x.fillStyle = `rgba(180,140,255,${.22 * al})`; x.beginPath(); x.ellipse(ax, ay, 22, 11, 0, 0, TAU); x.fill(); }
    else if (a.k === 'hawk') { const sh = Math.max(.08, .3 - a.z / 400); x.fillStyle = `rgba(30,30,20,${sh})`; x.beginPath(); x.ellipse(ax, ay, 9, 4, 0, 0, TAU); x.fill(); }
    else if (a.k === 'bigbell') { const k = Math.min(1, a.t / .5); x.fillStyle = `rgba(30,20,40,${.35 * k * al})`; x.beginPath(); x.ellipse(ax, ay, 26 + k * 20, (26 + k * 20) / 2, 0, 0, TAU); x.fill(); }
  }
}
function drawEcho(a) { if (a.t < 0) return; const [sx, sy] = iso(a.x, a.y), al = Math.min(1, a.t * 3, (a.life - a.t) * 2), im = IM.ringer; if (!im) return;
  const fr = a.tick > .75 ? 8 + Math.min(3, Math.floor((1 - a.tick) * 16)) : Math.floor(G.t / .6) % 2;
  sprite(im, HC[0], HC[1], HC[2], HC[3], fr, a.dir, sx, sy - 4 - Math.sin(G.t * 3) * 3, .5, a.flash > 0 ? .1 : 0, .5 * al);
  x.globalCompositeOperation = 'lighter'; x.globalAlpha = .25 * al; x.fillStyle = '#9a7aff'; x.beginPath(); x.ellipse(sx, sy - 26, 18, 30, 0, 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
function drawHawk(a) { const [sx, sy] = iso(a.x, a.y), Y = sy - a.z, f = Math.sin(G.t * (a.dv ? 6 : 14) + a.ang) * (a.dv ? 3 : 7), al = Math.min(1, a.t * 4, (a.life - a.t) * 3); x.globalAlpha = al;
  x.fillStyle = '#7a5434'; x.strokeStyle = '#2a1a10'; x.lineWidth = 1.4;
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(sx, Y); x.quadraticCurveTo(sx + s * 9, Y - 6 - f, sx + s * 18, Y - 2 - f * 1.4); x.quadraticCurveTo(sx + s * 10, Y + 2, sx, Y + 3); x.closePath(); x.fill(); x.stroke(); }
  x.fillStyle = '#9a6a40'; x.beginPath(); x.ellipse(sx, Y + 1, 4, 7, 0, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#f0e8d8'; x.beginPath(); x.arc(sx, Y - 5, 3, 0, TAU); x.fill(); x.fillStyle = '#ffc23a'; x.beginPath(); x.moveTo(sx - 1.5, Y - 4); x.lineTo(sx + 1.5, Y - 4); x.lineTo(sx, Y - 1); x.fill(); x.globalAlpha = 1; }
function drawBell(sx, Y, w, al) { x.globalAlpha = al; const gr = x.createLinearGradient(sx - w, 0, sx + w, 0); gr.addColorStop(0, '#8a5a1a'); gr.addColorStop(.35, '#ffd27a'); gr.addColorStop(1, '#7a4a14'); x.fillStyle = gr; x.strokeStyle = '#3a2410'; x.lineWidth = 2.5;
  x.beginPath(); x.moveTo(sx - w, Y); x.quadraticCurveTo(sx - w * .82, Y - w * .2, sx - w * .62, Y - w * .9); x.quadraticCurveTo(sx - w * .5, Y - w * 1.45, sx, Y - w * 1.5); x.quadraticCurveTo(sx + w * .5, Y - w * 1.45, sx + w * .62, Y - w * .9); x.quadraticCurveTo(sx + w * .82, Y - w * .2, sx + w, Y); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#5a3a14'; x.beginPath(); x.ellipse(sx, Y, w, w * .22, 0, 0, TAU); x.fill(); x.stroke(); x.strokeStyle = 'rgba(255,240,200,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx - w * .7, Y - w * .5); x.quadraticCurveTo(sx, Y - w * .38, sx + w * .7, Y - w * .5); x.stroke(); x.globalAlpha = 1; }
function drawClsAir() {
  for (const a of G.areas) {
    if (a.t < 0) continue;
    if (a.k === 'rain') { const [ax, ay] = iso(a.x, a.y); x.strokeStyle = '#6a4a2a'; x.lineWidth = 1.6; const n = a.big ? 14 : 8;
      for (let i = 0; i < n; i++) { const s = Math.floor(G.t * 12) * 31 + i * 7, rx = (hsh(s, i) - .5) * 2 * a.r, ry = (hsh(i, s) - .5) * 2 * a.r; if (rx * rx + ry * ry > a.r * a.r) continue; const [px, py] = iso(a.x + rx, a.y + ry), h = (G.t * 12 % 1) * 70;
        x.globalAlpha = .9; x.beginPath(); x.moveTo(px - 4, py - 80 + h); x.lineTo(px, py - 64 + h); x.stroke(); } x.globalAlpha = 1; }
    else if (a.k === 'hawk') drawHawk(a);
    else if (a.k === 'blade') drawBlade(a);
    else if (a.k === 'bolt' || a.k === 'rock') drawFoeArea(a);
    else if (a.k === 'mud') { const [ax, ay] = iso(a.x, a.y), Y = ay - 18 - Math.sin(a.t / .8 * Math.PI) * 14; x.fillStyle = 'rgba(30,30,20,.25)'; x.beginPath(); x.ellipse(ax, ay, 6, 3, 0, 0, TAU); x.fill(); x.fillStyle = '#5a4026'; x.strokeStyle = '#2a1e10'; x.lineWidth = 1.5; x.beginPath(); x.arc(ax, Y, 6, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#8a6a44'; x.beginPath(); x.arc(ax - 2, Y - 2, 2, 0, TAU); x.fill(); }
    else if (a.k === 'bigbell') { const [ax, ay] = iso(a.x, a.y), k = Math.min(1, a.t / .5), al = Math.min(1, (a.life - a.t) * 2); const shake = a.t > .5 && a.t < 2 ? Math.sin(G.t * 40) * 2 : 0; drawBell(ax + shake, ay - (1 - k * k) * 320, 46, al); }
  }
  // 표식: 받는 피해가 늘어난 적
  for (const m of G.mobs) if (m.mark > 0 && !m.dead) { const [sx, sy] = iso(m.x, m.y), Y = sy - (m.D.boss ? 130 : m.D.mini ? 96 : 50) - 6, s = 6 + Math.sin(G.t * 8) * 1;
    x.globalAlpha = Math.min(1, m.mark * 2); x.fillStyle = '#ff5a4a'; x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(sx, Y - s); x.lineTo(sx + s * .8, Y); x.lineTo(sx, Y + s); x.lineTo(sx - s * .8, Y); x.closePath(); x.fill(); x.stroke(); x.globalAlpha = 1; }
}
function drawClsFx(f, k, sx, sy) {
  if (f.k === 'ghost') { const im = IM[G.P.cls]; if (im) { x.globalCompositeOperation = 'lighter'; sprite(im, HC[0], HC[1], HC[2], HC[3], f.fr, f.dir, sx, sy, .5, 0, (1 - k) * .45); x.globalCompositeOperation = 'source-over'; } return 1; }
  if (f.k === 'bellw') { x.strokeStyle = f.c; for (let i = 0; i < 2; i++) { const kk = Math.min(1, k * 1.2 + i * .2); x.globalAlpha = (1 - kk) * .9; x.lineWidth = 3 - i; ELL(sx, sy, f.r, .3 + kk * .75); x.stroke(); } x.globalAlpha = 1; return 1; }
  if (f.k === 'wave') { const gr = x.createRadialGradient(sx, sy, 0, sx, sy, f.r * TW * .71 * (.2 + k)); gr.addColorStop(0, 'rgba(255,230,160,0)'); gr.addColorStop(.85, `rgba(255,220,140,${.35 * (1 - k)})`); gr.addColorStop(1, 'rgba(255,220,140,0)');
    x.save(); x.translate(sx, sy); x.scale(1, TH / TW); x.translate(-sx, -sy); x.fillStyle = gr; x.beginPath(); x.arc(sx, sy, f.r * TW * .71 * (.2 + k), 0, TAU); x.fill(); x.restore();
    x.strokeStyle = `rgba(255,240,200,${1 - k})`; x.lineWidth = 3; ELL(sx, sy, f.r, .2 + k); x.stroke(); return 1; }
  if (f.k === 'feather') { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + f.x, r = 6 + k * 16; x.save(); x.translate(sx + Math.cos(a) * r, sy - 4 + Math.sin(a) * r * .5 - (1 - k) * 30); x.rotate(a); x.globalAlpha = 1 - k; x.fillStyle = i % 2 ? '#d8dce4' : '#56606e'; x.beginPath(); x.ellipse(0, 0, 8, 2.4, 0, 0, TAU); x.fill(); x.restore(); } x.globalAlpha = 1; return 1; }
  if (f.k === 'snap') { x.strokeStyle = `rgba(230,230,240,${1 - k})`; x.lineWidth = 3; const o = 10 * (1 - Math.min(1, k * 3)); for (const s of [-1, 1]) { x.beginPath(); x.ellipse(sx, sy - 6 + s * o, 13, 6, 0, s < 0 ? Math.PI : 0, s < 0 ? TAU : Math.PI); x.stroke(); } return 1; }
  if (f.k === 'clang') { x.strokeStyle = `rgba(255,255,255,${1 - k})`; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .2, r0 = f.r * 12 * k, r1 = f.r * 26 * (.4 + k); x.moveTo(sx + Math.cos(a) * r0, sy - 20 + Math.sin(a) * r0 * .6); x.lineTo(sx + Math.cos(a) * r1, sy - 20 + Math.sin(a) * r1 * .6); } x.stroke(); return 1; }
  return 0;
}
function drawClsHero(P, sx, sy, post) {
  if (P.buf.whirl > 0) { x.strokeStyle = post ? 'rgba(255,240,230,.85)' : 'rgba(255,200,180,.45)'; x.lineWidth = post ? 3 : 6; x.lineCap = 'round'; const R = (P.whirl ? P.whirl.r : 1.7) * 30;
    for (let i = 0; i < 2; i++) { const a0 = G.t * 16 + i * Math.PI + (post ? 0 : .5); x.beginPath(); x.ellipse(sx, sy - 16, R, R * .5, 0, a0, a0 + 1.4); x.stroke(); } }
  if (!post && P.buf.parry > 0) { x.strokeStyle = `rgba(255,216,200,${.6 + Math.sin(G.t * 20) * .3})`; x.lineWidth = 2.5; x.beginPath(); x.ellipse(sx, sy, 20, 10, 0, 0, TAU); x.stroke(); }
  if (post && P.buf.dome > 0) { const al = Math.min(1, P.buf.dome * 2) * .35; x.globalCompositeOperation = 'lighter'; drawBell(sx, sy + 6, 30, al); x.globalCompositeOperation = 'source-over'; }
  if (post && P.buf.haste > 0) { x.strokeStyle = 'rgba(255,220,200,.6)'; x.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const yy = sy - 10 - i * 12 + (G.t * 60 % 12); x.beginPath(); x.moveTo(sx - 16, yy); x.lineTo(sx - 26, yy); x.stroke(); } }
}
// 새 직업 스킬 그림(코드로 그림)
function clsIcon(g, s, cx, cy, r, c, L, col, cls) {
  const tri = (x1, y1, x2, y2, x3, y3) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath(); g.fill(); };
  const blade = (x1, y1, x2, y2) => { L(x1, y1, x2, y2); const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy); tri(x2, y2, x2 - dx / l * r * .4 - dy / l * r * .14, y2 - dy / l * r * .4 + dx / l * r * .14, x2 - dx / l * r * .4 + dy / l * r * .14, y2 - dy / l * r * .4 - dx / l * r * .14); };
  const bell = (bx, by, w) => { g.beginPath(); g.moveTo(bx - w, by); g.quadraticCurveTo(bx - w * .7, by - w * 1.2, bx, by - w * 1.4); g.quadraticCurveTo(bx + w * .7, by - w * 1.2, bx + w, by); g.closePath(); g.fill(); g.beginPath(); g.arc(bx, by + w * .25, w * .2, 0, TAU); g.fill(); };
  const arrow = (x1, y1, x2, y2) => { blade(x1, y1, x2, y2); L(x1, y1, x1 - r * .25, y1 - r * .05); L(x1, y1, x1 - r * .05, y1 + r * .25); };
  switch (s.id) {
    case 'slash3': for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(cx - r * .9 + i * r * .2, cy + r * .9 - i * r * .2, r * (1.1 + i * .1), -1.4, -.2); g.stroke(); } break;
    case 'whirl': g.beginPath(); g.arc(cx, cy, r * .95, 0, TAU * .8); g.stroke(); blade(cx, cy, cx + r * .9, cy - r * .6); blade(cx, cy, cx - r * .9, cy + r * .6); break;
    case 'dashcut': blade(cx - r * 1.1, cy + r * .5, cx + r * 1.1, cy - r * .5); g.globalAlpha = .5; L(cx - r * 1.2, cy + r * .1, cx + r * .2, cy - r * .5); L(cx - r * 1.2, cy + r * .9, cx + r * .4, cy + r * .2); g.globalAlpha = 1; break;
    case 'parry': blade(cx - r, cy + r, cx + r * .8, cy - r * .8); blade(cx + r, cy + r, cx - r * .8, cy - r * .8); g.beginPath(); g.arc(cx, cy, r * .25, 0, TAU); g.fill(); break;
    case 'mark': g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r * .8, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r * .8, cy); g.closePath(); g.stroke(); blade(cx - r * 1.2, cy + r * 1.2, cx + r * .1, cy - r * .1); break;
    case 'shadow': g.globalAlpha = .45; blade(cx - r * 1.1, cy + r * .2, cx + r * .2, cy - r * 1.1); g.globalAlpha = .7; blade(cx - r * .8, cy + r * .6, cx + r * .5, cy - r * .7); g.globalAlpha = 1; blade(cx - r * .4, cy + r, cx + r * .9, cy - r * .3); break;
    case 'pshot': arrow(cx - r * 1.1, cy + r * .9, cx + r * 1.1, cy - r * .9); g.beginPath(); g.arc(cx, cy, r * .3, 0, TAU); g.stroke(); break;
    case 'rain': for (let i = 0; i < 4; i++) { const ax = cx - r * .9 + i * r * .6; arrow(ax - r * .2, cy - r * 1.1 + (i % 2) * r * .3, ax + r * .15, cy + r * .2 + (i % 2) * r * .3); } g.fillRect(cx - r * 1.2, cy + r * .9, r * 2.4, r * .15); break;
    case 'trap': g.beginPath(); g.ellipse(cx, cy + r * .3, r, r * .45, 0, 0, TAU); g.stroke(); for (let i = 0; i < 6; i++) { const a = Math.PI + i / 5 * Math.PI, px = cx + Math.cos(a) * r * .9; tri(px - r * .12, cy + r * .2, px + r * .12, cy + r * .2, px, cy - r * .35); } break;
    case 'net': g.lineWidth = r * .12; for (let i = -2; i <= 2; i++) { L(cx - r + i * r * .45, cy - r, cx + r + i * r * .45, cy + r); L(cx + r + i * r * .45, cy - r, cx - r + i * r * .45, cy + r); } break;
    case 'roll': g.beginPath(); g.arc(cx + r * .3, cy, r * .8, -2.4, 1.6); g.stroke(); tri(cx - r * .5, cy - r * .9, cx - r * .1, cy - r * .3, cx - r, cy - r * .3); arrow(cx - r * .1, cy + r * .1, cx + r * 1.2, cy - r * .5); break;
    case 'hawk': g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx - r * .6, cy - r * .9, cx - r * 1.3, cy - r * .4); g.quadraticCurveTo(cx - r * .6, cy + r * .1, cx, cy + r * .3); g.quadraticCurveTo(cx + r * .6, cy + r * .1, cx + r * 1.3, cy - r * .4); g.quadraticCurveTo(cx + r * .6, cy - r * .9, cx, cy); g.fill(); g.beginPath(); g.ellipse(cx, cy + r * .4, r * .25, r * .6, 0, 0, TAU); g.fill(); break;
    case 'toll': bell(cx + r * .3, cy + r * .7, r * .7); L(cx - r * 1.1, cy - r * 1.1, cx - r * .1, cy - r * .1); g.fillRect(cx - r * 1.35, cy - r * 1.35, r * .55, r * .45); break;
    case 'wave': for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(cx, cy + r * .2, r * (.4 + i * .38), r * (.2 + i * .2), 0, 0, TAU); g.stroke(); } break;
    case 'echo': g.globalAlpha = .45; bell(cx - r * .45, cy + r * .6, r * .6); g.globalAlpha = 1; bell(cx + r * .35, cy + r * .8, r * .7); break;
    case 'resound': bell(cx, cy + r * .5, r * .65); for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(cx, cy, r * (.95 + i * .35), sd < 0 ? Math.PI - .5 : -.5, sd < 0 ? Math.PI + .5 : .5); g.stroke(); } break;
    case 'clang': for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; L(cx + Math.cos(a) * r * .35, cy + Math.sin(a) * r * .35, cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 1.2); } g.beginPath(); g.arc(cx, cy, r * .3, 0, TAU); g.fill(); break;
    case 'dome': g.globalAlpha = .5; bell(cx, cy + r * 1, r * 1.1); g.globalAlpha = 1; g.beginPath(); g.arc(cx, cy + r * .1, r * .3, 0, TAU); g.fill(); g.fillRect(cx - r * .2, cy + r * .35, r * .4, r * .6); break;
    case 'ult': if (cls === 'drifter') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; blade(cx + Math.cos(a) * r * .3, cy + Math.sin(a) * r * .3, cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 1.2); } }
      else if (cls === 'trapper') { g.beginPath(); g.arc(cx, cy, r * 1.05, 0, TAU); g.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.arc(cx + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r * 1.05, r * .17, 0, TAU); g.fill(); } arrow(cx - r * .3, cy - r * .6, cx + r * .2, cy + r * .5); }
      else { bell(cx, cy + r * .9, r * 1.05); g.globalAlpha = .6; for (let i = 0; i < 3; i++) L(cx - r * .6 + i * r * .6, cy - r * 1.4, cx - r * .6 + i * r * .6, cy - r * .9); g.globalAlpha = 1; } break;
  }
}

/* ---------- 손맛: 무기별 휘두르기 · 기술 시전 문양 · 처치 임팩트 · 적 움직임 ---------- */
const CLSC = { warden: '#ffd8a0', drifter: '#ffe6e6', windcaller: '#9fe4ff', trapper: '#c8f0a0', ringer: '#e8d0ff' };
const HERO_SC = .86; // 12/7 r6 평가 "주인공이 작아 안 보임" .68→.86(1.26배). 캐릭터 크기(아틀라스 2배 → 1배는 .5)
// 들고 있는 무기 등급 색(보통이면 흰빛)
function weaponCol(P) { const w = P.eq.weapon; return w && !w.g && w.r >= 1 ? RAR[w.r].c : w && w.en >= 7 ? '#ffd166' : '#fff8e1'; }
// 기본 공격: 무기마다 다른 궤적
function basicFx(P, ax, ay, m) {
  const c = weaponCol(P);
  if (P.cls === 'warden') { // 창: 찌르기 선 + 창끝 번쩍
    G.fx.push({ k: 'thrust2', x: P.x, y: P.y, dx: ax, dy: ay, len: 1.9, t: 0, life: .18, c });
  } else if (P.cls === 'drifter') { // 쌍칼: 엇갈린 두 번 베기
    G.fx.push({ k: 'slash', x: P.x, y: P.y, dx: ax, dy: ay, len: 1.45, t: 0, life: .18, s: 0, c }, { k: 'slash', x: P.x, y: P.y, dx: ax, dy: ay, len: 1.3, t: -.06, life: .18, s: 1, c });
  } else if (P.cls === 'ringer') { // 망치: 무거운 반원 + 땅 먼지
    G.fx.push({ k: 'slash', x: P.x, y: P.y, dx: ax, dy: ay, len: 1.5, t: 0, life: .26, s: P.combo % 2, c, heavy: 1 });
    if (m) { G.fx.push({ k: 'dustring', x: m.x, y: m.y, r: 1, t: 0, life: .35 }); G.shake = Math.max(G.shake, 2.5); }
  } else G.fx.push({ k: 'slash', x: P.x, y: P.y, dx: ax, dy: ay, len: 1.5, t: 0, life: .2, s: P.combo % 2, c });
}
// 원거리 기본 공격: 쏘는 자리 번쩍
function muzzleFx(P, ax, ay) { G.fx.push({ k: 'muzzle', x: P.x + ax * .5, y: P.y + ay * .5, dx: ax, dy: ay, t: 0, life: .14, c: P.cls === 'trapper' ? '#fff0c0' : '#dff4ff' }); }
// 기술 쓸 때 발밑 문양
function castGlyph(P, s) { const fk = typeof forkOf === 'function' ? forkOf(s.id)[0] : null, c = fk === 0 || fk === 1 ? FKC[fk][Math.random() < .5 ? 0 : 1] : CLSC[P.cls] || '#fff'; G.fx.push({ k: 'glyph', x: P.x, y: P.y, t: 0, life: .55, c, big: !!s.cd && s.cd >= 8 });
  for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, r = rnd(.3, .9); G.parts.push({ k: 'puff', x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r, z: 2, vx: 0, vy: 0, vz: rnd(80, 170), t: 0, life: rnd(.4, .7), c, s: rnd(1.4, 2.4) }); } }
// 처치 임팩트: 하얗게 번쩍 → 별 모양 터짐 + 땅 충격파 + 위로 튀는 조각
function killFx(m) { const D = m.D, big = D.boss ? 2.4 : D.mini ? 1.6 : m.elite ? 1.3 : 1, hz = D.boss ? 60 : D.mini ? 44 : 22;
  killSfx(big); m.flash = .3; m.kpop = 1; G.hitstop = Math.max(G.hitstop, D.boss ? .22 : D.mini ? .12 : .065); G.shake = Math.max(G.shake, 2 + big * 2);
  G.fx.push({ k: 'kill', x: m.x, y: m.y, z: hz, t: 0, life: .32 + big * .06, s: big }, { k: 'dustring', x: m.x, y: m.y, r: .8 * big, t: 0, life: .4 });
  const dx = m.x - G.P.x, dy = m.y - G.P.y, a0 = Math.atan2(dy, dx); for (let i = 0; i < 8 * big; i++) { const a = a0 + rnd(-.9, .9), sp = rnd(3, 8); G.parts.push({ k: 'spark', x: m.x, y: m.y, z: hz, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(60, 260), t: 0, life: rnd(.2, .4), c: i % 2 ? '#ffffff' : '#ffe8b0', s: 2.6 }); } }
// 새 효과 그리기. 처리했으면 true
function drawJuiceFx(f, k, sx, sy) {
  if (f.k === 'thrust2') { const [ex, ey] = iso(f.x + f.dx * f.len * (.5 + k * .5), f.y + f.dy * f.len * (.5 + k * .5)); x.save(); x.lineCap = 'round'; x.globalAlpha = 1 - k;
    x.strokeStyle = f.c; x.lineWidth = 9 * (1 - k) + 1; x.globalAlpha = (1 - k) * .35; x.beginPath(); x.moveTo(sx, sy - 22); x.lineTo(ex, ey - 22); x.stroke();
    x.globalAlpha = 1 - k; x.strokeStyle = '#fff'; x.lineWidth = 3 * (1 - k) + 1; x.beginPath(); x.moveTo(sx, sy - 22); x.lineTo(ex, ey - 22); x.stroke();
    x.fillStyle = f.c; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = (i % 2 ? 3 : 10) * (1 - k * .6); x.lineTo(ex + Math.cos(a) * r, ey - 22 + Math.sin(a) * r * .7); } x.closePath(); x.fill(); x.restore(); return true; }
  if (f.k === 'muzzle') { const [ex, ey] = iso(f.dx, f.dy), a = Math.atan2(ey, ex); x.save(); x.translate(sx, sy - 22); x.rotate(a); x.globalAlpha = 1 - k; x.fillStyle = f.c; x.beginPath(); x.moveTo(0, -5 * (1 - k)); x.lineTo(18 * (1 - k * .3), 0); x.lineTo(0, 5 * (1 - k)); x.lineTo(-4, 0); x.closePath(); x.fill(); x.restore(); return true; }
  if (f.k === 'dustring') { x.globalAlpha = (1 - k) * .7; x.fillStyle = 'rgba(160,130,90,.55)'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = f.r * 30 * (.4 + k * .8); x.beginPath(); x.arc(sx + Math.cos(a) * r, sy + Math.sin(a) * r * .5 - k * 6, 5 * (1 - k * .5), 0, TAU); x.fill(); } x.globalAlpha = 1; return true; }
  if (f.k === 'glyph') { const R = (f.big ? 34 : 26) * (.6 + Math.min(1, k * 3) * .4); x.save(); x.translate(sx, sy); x.scale(1, .5); x.rotate(k * 2.5); x.globalAlpha = (1 - k) * .9; x.strokeStyle = f.c; x.shadowColor = f.c; x.shadowBlur = 10;
    x.lineWidth = 2.2; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.stroke(); x.lineWidth = 1.4; x.beginPath(); x.arc(0, 0, R * .72, 0, TAU); x.stroke();
    x.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; x.moveTo(Math.cos(a) * R * .72, Math.sin(a) * R * .72); x.lineTo(Math.cos(a + 2.1) * R * .72, Math.sin(a + 2.1) * R * .72); } x.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.fillStyle = f.c; x.fillRect(Math.cos(a) * R * .86 - 1.5, Math.sin(a) * R * .86 - 1.5, 3, 3); } x.restore(); return true; }
  if (f.k === 'kill') { const Y = sy - f.z, s = f.s; x.save(); x.globalCompositeOperation = 'lighter';
    const gl = x.createRadialGradient(sx, Y, 0, sx, Y, 40 * s); gl.addColorStop(0, 'rgba(255,250,230,.95)'); gl.addColorStop(1, 'rgba(255,200,120,0)'); x.globalAlpha = lightW(sx, Y, 80 * s, (1 - k) * .8); /* r16 빛 예산 */ x.fillStyle = gl; x.beginPath(); x.arc(sx, Y, 40 * s, 0, TAU); x.fill();
    x.globalAlpha = 1 - k; x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + f.x, r0 = 8 * s + k * 20 * s, r1 = r0 + (18 - k * 14) * s; x.lineWidth = (i % 2 ? 2 : 3.5) * (1 - k) + .5; x.beginPath(); x.moveTo(sx + Math.cos(a) * r0, Y + Math.sin(a) * r0 * .7); x.lineTo(sx + Math.cos(a) * r1, Y + Math.sin(a) * r1 * .7); x.stroke(); }
    x.restore(); x.globalAlpha = 1; return true; }
  return false;
}
// 적 움직임: 걷는 것은 통통 튀고 몸이 눌렸다 늘어나고, 나는 것은 위아래로 떠다니고, 공격할 땐 앞으로 덤빔
function mobMotion(m) { const D = m.D, P = G.P; let oy = 0, ox = 0, scx = 1, scy = 1, rot = 0;
  if (m.dead) { const t = m.at; if (m.kpop && !m.fl) { const u = Math.min(1, t / .28); oy = -Math.sin(u * Math.PI) * (D.big ? 6 : 16); scx = 1 + Math.max(0, t - .28) * .9; scy = Math.max(.35, 1 - Math.max(0, t - .28) * 1.6); } return [ox, oy, scx, scy, rot]; }
  if (D.fly) { oy = -6 - Math.sin(G.t * 4.2 + m.id) * 5; rot = Math.sin(G.t * 3 + m.id) * .05; }
  else if (m.an === 'move') { const ph = (m.at * (D.big ? 5 : 9) + m.id) * Math.PI, h = Math.abs(Math.sin(ph)); oy = -h * (D.big ? 3 : 6); scx = 1 + (1 - h) * .07; scy = 1 - (1 - h) * .07 + h * .05; rot = Math.sin(ph) * (D.big ? .03 : .07);
    if ((1 - h) > .92 && !m.dust && !D.big || D.big && (1 - h) > .97 && !m.dust) { m.dust = 1; for (let i = 0; i < (D.big ? 4 : 2); i++) G.parts.push({ k: 'dust', x: m.x + rnd(-.2, .2), y: m.y + rnd(-.2, .2), z: 2, vx: rnd(-.6, .6), vy: rnd(-.6, .6), vz: rnd(20, 50), t: 0, life: .45, c: 'rgba(170,150,110,.45)', s: D.big ? 6 : 3.5 }); } else if ((1 - h) < .5) m.dust = 0; }
  else { const b = Math.sin(G.t * 2.4 + m.id); scy = 1 + b * .025; scx = 1 - b * .015; }
  if (m.an === 'atk' && !D.big) { const w = Math.min(1, m.at / .35), l = Math.sin(w * Math.PI) * 9, dx = P.x - m.x, dy = P.y - m.y, d = hyp(dx, dy) || 1, [ix, iy] = iso(dx / d, dy / d); ox = ix * l * .25; oy += iy * l * .25 - Math.sin(w * Math.PI) * 3; scy *= 1 + Math.sin(w * Math.PI) * .08; }
  if (m.an === 'hurt') { rot += Math.sin(m.at * 40) * .06; }
  if (m.gk) { scx *= m.gk; scy *= m.gk; } // 큰 우두머리 무리(12/6)
  return [ox, oy, scx, scy, rot]; }
// 마을 건물 표시(창고·우물): 가까이 가면 떠 있는 이름표
function drawTownMarks() { const Wd = G.Wd, P = G.P; for (const [p, s] of [[Wd.stashAt, '🏠 창고'], [Wd.wellAt, '💧 우물']]) { if (!p) continue; const d = hyp(P.x - p[0], P.y - p[1]); if (d > 6) continue; const [sx, sy] = iso(p[0], p[1]), yy = sy - 46 + Math.sin(G.t * 3) * 3; x.globalAlpha = clamp((6 - d) / 2, 0, 1); x.font = '800 11px system-ui'; x.textAlign = 'center'; const w = x.measureText(s).width + 12; x.fillStyle = 'rgba(30,24,18,.7)'; rr(sx - w / 2, yy - 12, w, 17, 6); x.fill(); x.fillStyle = '#ffe9b0'; x.fillText(s, sx, yy + 1); x.globalAlpha = 1; } }
// 난이도: 적 체력·피해·발빠르기·공격 간격
const DIFF = { hp: 1.35, dmg: 1.3, spd: 1.08, cd: .85, aggro: 1.5 };
// 적 공격 효과: 휘두르기 전 번쩍(예고) → 할퀴기·물기 자국 → 맞으면 붉은 튐·화면 가장자리 붉어짐·살짝 밀림
const MOBATK = { bird: 'peck', rustcrow: 'peck', gull: 'peck', heronling: 'peck', seed: 'bite', bogpod: 'bite', boltpod: 'bite', barnpod: 'bite' };
function mobAtkStart(m) { G.fx.push({ k: 'mtele', x: m.x, y: m.y, t: 0, life: .32, c: m.elite ? m.E[1] : '#ff6a4a', big: m.D.mini }); }
function mobAtkHit(m, hit) { const P = G.P, dx = P.x - m.x, dy = P.y - m.y, d = hyp(dx, dy) || 1, kind = MOBATK[m.t] || 'claw';
  G.fx.push({ k: 'mclaw', x: m.x + dx / d * Math.min(d, m.r + .45), y: m.y + dy / d * Math.min(d, m.r + .45), dx: dx / d, dy: dy / d, t: 0, life: .26, c: hit ? '#ff5a3a' : '#f0e0c8', kind });
  if (!hit) G.parts.push({ k: 'dust', x: m.x + dx / d * .6, y: m.y + dy / d * .6, z: 2, vx: dx / d, vy: dy / d, vz: 30, t: 0, life: .35, c: 'rgba(200,190,160,.5)', s: 4 }); }
function hurtFx(src, dmg) { const P = G.P; G.hurtV = Math.min(1, (G.hurtV || 0) + .35 + dmg / P.mhp * 2);
  for (let i = 0; i < 9; i++) { const a = Math.random() * TAU, sp = rnd(2, 5); G.parts.push({ k: 'spark', x: P.x, y: P.y, z: 26, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(60, 200), t: 0, life: rnd(.2, .35), c: i % 3 ? '#ff6a4a' : '#ffd0b0', s: 2.4 }); }
  if (src && !src.D.big) { const dx = P.x - src.x, dy = P.y - src.y, d = hyp(dx, dy) || 1; for (let i = 0; i < 4; i++) move(P, dx / d * .06, dy / d * .06); } }
function chargeTrail(m) { if (Math.random() < .6) G.parts.push({ k: 'dust', x: m.x + rnd(-.15, .15), y: m.y + rnd(-.15, .15), z: 3, vx: -m.cvx * .08, vy: -m.cvy * .08, vz: rnd(10, 40), t: 0, life: .4, c: 'rgba(170,150,110,.5)', s: 4 });
  if (Math.random() < .5) G.fx.push({ k: 'speedl', x: m.x, y: m.y, dx: m.cvx, dy: m.cvy, t: 0, life: .18 }); }
function drawEnemyFx(f, k, sx, sy) {
  if (f.k === 'mtele') { const Y = sy - (f.big ? 60 : 40); x.save(); x.globalAlpha = k < .5 ? k * 2 : (1 - k) * 2; x.fillStyle = f.c; x.strokeStyle = 'rgba(40,10,0,.8)'; x.lineWidth = 2; x.font = '900 18px system-ui'; x.textAlign = 'center'; x.strokeText('!', sx, Y); x.fillText('!', sx, Y);
    x.globalCompositeOperation = 'lighter'; x.globalAlpha *= .6; const g = x.createRadialGradient(sx, sy - 18, 0, sx, sy - 18, 26); g.addColorStop(0, f.c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(sx, sy - 18, 26, 0, TAU); x.fill(); x.restore(); return true; }
  if (f.k === 'mclaw') { const [ex, ey] = iso(f.dx, f.dy), a = Math.atan2(ey, ex); x.save(); x.translate(sx, sy - 20); x.rotate(a); x.globalAlpha = 1 - k; x.strokeStyle = f.c; x.lineCap = 'round'; x.shadowColor = f.c; x.shadowBlur = 6;
    if (f.kind === 'peck') { x.lineWidth = 3 * (1 - k) + 1; x.beginPath(); x.moveTo(-6, 0); x.lineTo(16 + k * 8, 0); x.stroke(); x.beginPath(); x.moveTo(10, -6); x.lineTo(18 + k * 6, 0); x.lineTo(10, 6); x.stroke(); }
    else if (f.kind === 'bite') { x.lineWidth = 2.5; const o = 9 * (1 - k * .5); for (const sgn of [-1, 1]) { x.beginPath(); for (let i = 0; i < 4; i++) { const xx = -8 + i * 6; x.lineTo(xx, sgn * o); x.lineTo(xx + 3, sgn * (o - 6)); } x.stroke(); } }
    else { for (let i = -1; i <= 1; i++) { x.lineWidth = 3 * (1 - k) + .8; x.beginPath(); x.moveTo(-10, i * 7 - 6); x.quadraticCurveTo(4, i * 7, 14 + k * 6, i * 7 + 6); x.stroke(); } }
    x.restore(); return true; }
  if (f.k === 'speedl') { const [vx, vy] = iso(f.dx, f.dy), l = hyp(vx, vy) || 1; x.save(); x.globalAlpha = (1 - k) * .7; x.strokeStyle = '#fff'; x.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { const ox = -vy / l * i * 7, oy = vx / l * i * 7; x.beginPath(); x.moveTo(sx + ox, sy - 16 + oy); x.lineTo(sx + ox - vx / l * 26, sy - 16 + oy - vy / l * 26); x.stroke(); } x.restore(); return true; }
  return false; }
// 맞았을 때 화면 가장자리 붉게
function drawHurtVignette(cw, ch) { const v = G.hurtV || 0; if (v < .01) return; G.hurtV = v * .9; const R = Math.hypot(cw, ch) / 2, g = x.createRadialGradient(cw / 2, ch / 2, R * .45, cw / 2, ch / 2, R); g.addColorStop(0, 'rgba(200,20,10,0)'); g.addColorStop(1, `rgba(200,20,10,${.55 * v})`); x.fillStyle = g; x.fillRect(0, 0, cw, ch); }

// 좋은 장비가 떨어지는 순간: 등급마다 다른 빛·소리·글자 (2026-12-05). 운에 돈을 거는 요소는 없음
function dropReveal(d, it) { const R = RAR[it.r], big = it.r >= 3 ? 1.8 : 1.3;
  G.fx.push({ k: 'kill', x: d.x, y: d.y, z: 18, t: 0, life: .5 + big * .1, s: big }); G.flash = Math.max(G.flash, it.r >= 3 ? .14 : .07); G.hitstop = Math.max(G.hitstop, it.r >= 3 ? .12 : .05);
  for (let i = 0; i < 14 * big; i++) { const a = Math.random() * TAU, sp = rnd(1.5, 4); G.parts.push({ k: 'spark', x: d.x, y: d.y, z: 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rnd(120, 300), t: 0, life: rnd(.4, .8), c: i % 2 ? R.c : '#ffffff', s: 2.8 }); }
  lootSfx(it.r); } /* r20: 등급 글씨('이름난!')는 떠오르는 이름 카드(5i-loot.js lootCards)가 맡음 */

/* ---------- 4~7장 그림: 장에 들어갈 때 그 장 그림만 받는다 ---------- */
Object.assign(MC, {
  mossfluff: [110, 110, 55, 96], thornpod: [96, 104, 48, 92], mothbird: [104, 132, 52, 120], rootling: [140, 150, 70, 136], rootkeeper: [196, 212, 98, 192], oldtree: [300, 340, 150, 316],
  stormfluff: [110, 110, 55, 96], sparkpod: [96, 104, 48, 92], stormbird: [104, 132, 52, 120], stormling: [140, 160, 70, 146], stormkeeper: [196, 212, 98, 192], whale: [340, 380, 170, 352],
  dustfluff: [110, 110, 55, 96], stonepod: [96, 104, 48, 92], ashbird: [104, 132, 52, 120], stoneguard: [146, 160, 73, 146], stonekeeper: [196, 212, 98, 192], gatekeeper: [300, 340, 150, 320],
  galefluff: [110, 110, 55, 96], galepod: [96, 104, 48, 92], galebird: [104, 132, 52, 120], galeling: [140, 160, 70, 146], galekeeper: [196, 212, 98, 192], windlord: [260, 360, 130, 330] });
const LAZY = {};
function lazyImg(k) { if (IM[k] || LAZY[k] || !MC[k]) return; LAZY[k] = 1; const im = new Image(); im.onload = () => { IM[k] = im; }; im.onerror = () => { setTimeout(() => { LAZY[k] = 0; }, 5000); }; im.src = IMG + k + '.webp?v=44c0d2b5'; }

/* ---------- 베타 의견: 메뉴 「의견 보내기」 + 장 끝·보스·첫 쓰러짐·레벨 10마다 살짝 묻기 ---------- */
// 보낼 때 지금 장·섬·레벨·직업·난이도·플레이 시간·폰/PC를 같이 붙인다. 프로필이 있으면 게시판에도 올릴 수 있다.
const FBT = [['bug', '🐞 버그'], ['hard', '😵 너무 어려움'], ['easy', '😴 너무 쉬움'], ['dull', '🥱 지루함'], ['good', '😍 좋아요'], ['idea', '💡 제안']];
const FB = { star: 0, tags: [], why: 'menu', busy: 0, chip: null, last: 0 };
function fbCtx() { const P = G.P, Wd = G.Wd, k = Wd.isl[Wd.id(Math.floor(P.x), Math.floor(P.y))], s = k >= 0 && Wd.islands[k];
  return { ch: Wd.ch, isle: (s && s.name) || '', lv: P.lv, cls: P.cls, diff: P.diff || 0, play: Math.round(P.play || 0), dev: matchMedia('(pointer: coarse)').matches ? 'phone' : 'pc', why: FB.why, lang: LANG, v: '44c0d2b5'.slice(0, 8) }; }
function fbOpen(why) { FB.why = why || 'menu'; FB.star = 0; FB.tags = []; fbChipOff(); openPanel('fb'); }
const FBWHY = { end: '이 장', boss: '방금 보스 싸움', die: '방금 쓰러진 싸움', lv: '지금까지', menu: '' };
function fbHtml(X) { const c = fbCtx(), code = pcode();
  return `<div class="sk-bx" style="max-width:440px">${X}<h3>💬 의견 보내기</h3><p class="m" style="font-size:12.5px;margin:0 0 8px">${FBWHY[FB.why] ? '<b>' + FBWHY[FB.why] + '</b>, 어땠나요? ' : ''}한 줄이라도 큰 도움이 돼요!</p>
  <div style="font-size:30px;letter-spacing:4px;text-align:center;margin:4px 0">${[1, 2, 3, 4, 5].map(i => `<span data-a="fbs" data-i="${i}" style="cursor:pointer;color:${i <= FB.star ? '#ffb020' : '#cbbfa8'}">★</span>`).join('')}</div>
  <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:6px 0">${FBT.map(([k, n]) => `<button class="sk-b${FB.tags.includes(k) ? ' g' : ''}" data-a="fbt" data-k="${k}" style="margin:0;padding:6px 10px;font-size:13px">${n}</button>`).join('')}</div>
  <textarea id="sk-fbtx" maxlength="500" rows="3" placeholder="예) 2장 사슬 다리 찾기가 헷갈려요 / 보스 줄 공격이 너무 아파요" style="width:100%;box-sizing:border-box;border-radius:10px;border:2px solid #d8c8a8;padding:8px;font:inherit;font-size:14px;resize:vertical">${FB.text || ''}</textarea>
  <label style="display:block;font-size:12.5px;margin:6px 0;color:${code ? '#5a3e22' : '#a89878'}"><input type="checkbox" id="sk-fbbd" ${code ? '' : 'disabled'}> 5락실 게시판에도 올리기${code ? '' : ' (프로필이 있으면 가능)'}</label>
  <p class="m" style="font-size:11px;color:#8a7458;margin:2px 0 8px">같이 보내는 정보: ${c.ch === 8 ? '떠도는 섬' : c.ch + '장'} ${c.isle} · ${c.lv}레벨 · ${CLASSES[c.cls].name} · ${c.dev === 'pc' ? 'PC' : '폰'}. 욕설·링크·개인정보는 보낼 수 없어요.</p>
  <button class="sk-b p" data-a="fbsend" ${FB.busy ? 'disabled' : ''}>보내기</button> <button class="sk-b" data-a="x">다음에</button>${TOAST}</div>`; }
function fbAct(a, t) { const ta = panel.querySelector('#sk-fbtx'); if (ta) FB.text = ta.value;
  if (a === 'fbs') { FB.star = +t.dataset.i; render(); return true; }
  if (a === 'fbt') { const k = t.dataset.k, i = FB.tags.indexOf(k); if (i >= 0) FB.tags.splice(i, 1); else FB.tags.push(k); render(); return true; }
  if (a === 'fb') { fbOpen(t.dataset.w); return true; }
  if (a === 'fbsend') { if (FB.busy) return true; const text = (FB.text || '').trim(); if (!FB.star) { toast('별점을 먼저 골라 주세요'); return true; } if (!text && !FB.tags.length) { toast('태그를 고르거나 한 줄 써 주세요'); return true; }
    const bd = panel.querySelector('#sk-fbbd'); FB.busy = 1; render();
    fetch('/api/skyfb', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a: 'send', code: pcode(), star: FB.star, tags: FB.tags, text, ctx: fbCtx(), board: !!(bd && bd.checked) }) })
      .then(r => r.json().catch(() => ({}))).then(j => { FB.busy = 0; if (j.ok) { FB.text = ''; G.P.flags.fbN = (G.P.flags.fbN || 0) + 1; save(); closePanel(); say(j.board ? '고마워요! 의견을 보냈고 게시판에도 올렸어요.' : j.board === 0 ? '고마워요! 의견을 보냈어요(게시판은 오늘 글 수를 다 써서 못 올렸어요).' : '고마워요! 의견을 잘 받았어요.', '#9fe4ff'); } else { render(); toast(j.msg || '지금은 보낼 수 없어요. 잠시 뒤 다시 해 주세요'); } })
      .catch(() => { FB.busy = 0; render(); toast('인터넷 연결을 확인해 주세요'); });
    return true; }
  return false; }
// 살짝 묻기: 화면 오른쪽 아래에 작은 단추가 20초 동안. 같은 이유는 한 번만, 10분에 한 번까지.
function fbNudge(why, key) { const P = G.P; if (!G || DEBUG && !P.flags.fbTest) return; const f = 'fb_' + (key || why); if (P.flags[f] || Date.now() - FB.last < 6e5) return; P.flags[f] = 1; FB.last = Date.now();
  fbChipOff(); const b = document.createElement('button'); b.className = 'sk-fbchip'; b.textContent = '💬 ' + (FBWHY[why] || '의견') + ' 어땠어요?'; b.style.cssText = 'position:absolute;right:12px;bottom:84px;z-index:5;border:0;border-radius:999px;padding:9px 14px;background:#ffd166;color:#3a2a10;font:800 13px system-ui;box-shadow:0 3px 0 #b8860b;cursor:pointer';
  b.onclick = e => { e.stopPropagation(); fbOpen(why); }; ov.appendChild(b); FB.chip = b; setTimeout(() => { if (FB.chip === b) fbChipOff(); }, 20000); }
function fbChipOff() { if (FB.chip) { FB.chip.remove(); FB.chip = null; } }

/* ---------- 대장간 연출: 강화·옵션 다시 굴리기 결과를 크게 보여 준다 (2026-11-15 BK "성공과 실패를 극적으로") ---------- */
// 0~0.95초: 망치질(물건이 떨리고 불똥이 튐, 점점 빨라짐) → 결과: 성공(흰 번쩍 + 금빛 햇살 + 불꽃 + 튀어 오름) · 두 단계(무지개)
// 축복이 지킴(푸른 방패가 깨짐) · 실패(붉은 번쩍 + 금 가고 화면 흔들림 + 조각이 떨어짐) · 다시 굴리기(보랏빛 소용돌이). 누르면 바로 닫힘.
const FORGE = { el: null, cv: null, raf: 0 };
function forgeFx(it, kind, text, sub) {
  if (!FORGE.el) { const d = document.createElement('div'); d.className = 'sk-forge'; d.style.cssText = 'position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(10,8,20,.74);cursor:pointer';
    const c = document.createElement('canvas'); c.style.cssText = 'width:min(92vw,520px);height:min(92vw,520px,86vh);max-height:86vh'; d.appendChild(c); d.onclick = forgeEnd; ov.appendChild(d); FORGE.el = d; FORGE.cv = c; }
  cancelAnimationFrame(FORGE.raf); const el = FORGE.el, c = FORGE.cv, dpr = Math.min(2, devicePixelRatio || 1), W = 520; el.style.display = 'flex'; c.width = W * dpr; c.height = W * dpr;
  const g = c.getContext('2d'), t0 = performance.now(), HIT = .95, END = kind === 'fail' ? 3 : 3.2, P = [], col = kind === 'fail' ? '#ff4a3a' : kind === 'keep' ? '#6ab4ff' : kind === 'reroll' ? '#c9a8ff' : kind === 'double' ? '#ffffff' : '#ffd166';
  const big = kind === 'double' || (kind === 'ok' && it.en >= 7), cracks = []; let hit = 0, lastHam = -1;
  for (let i = 0; i < 7; i++) { const a = Math.random() * TAU, L = []; let x2 = 0, y2 = 0; for (let j = 0; j < 5; j++) { x2 += Math.cos(a + rnd(-.6, .6)) * rnd(14, 26); y2 += Math.sin(a + rnd(-.6, .6)) * rnd(14, 26); L.push([x2, y2]); } cracks.push(L); }
  const burst = (n, sp, cs, grav, sz) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rnd(sp * .3, sp); P.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (grav ? 120 : 0), g: grav, t: 0, life: rnd(.6, 1.4), c: pick(cs), s: rnd(sz * .5, sz) }); } };
  const frame = now => { const t = (now - t0) / 1000; if (t > END) { forgeEnd(); return; } FORGE.raf = requestAnimationFrame(frame);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, W); const cx = W / 2, cy = W / 2 - 20;
    // 망치질 박자: 점점 빨라지는 쾅쾅 + 불똥
    if (t < HIT) { const beat = Math.floor(Math.pow(t / HIT, .6) * 5); if (beat !== lastHam) { lastHam = beat; sfx('slam'); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + rnd(-1.2, 1.2), v = rnd(160, 380); P.push({ x: 0, y: 40, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 1, t: 0, life: rnd(.3, .6), c: pick(['#ffd166', '#ff9a3a', '#fff4c0']), s: rnd(2, 4) }); } } }
    if (t >= HIT && !hit) { hit = 1; if (kind === 'fail') { sfx('fail'); burst(26, 260, ['#5a4a40', '#8a7a6a', '#3a2a20'], 1, 9); } else if (kind === 'keep') { sfx('gust'); burst(30, 300, ['#6ab4ff', '#bfe8ff', '#ffffff'], 0, 6); } else { sfx('lvl'); sfx('ench'); burst(big ? 70 : 44, big ? 460 : 340, kind === 'double' ? ['#ff6a6a', '#ffd23a', '#6aff8a', '#6ab4ff', '#c96aff'] : kind === 'reroll' ? ['#c9a8ff', '#ffffff', '#9fe4ff'] : ['#ffd166', '#fff4c0', '#ffffff', '#ffb03a'], 0, big ? 8 : 6); } }
    const k = t < HIT ? 0 : (t - HIT);
    // 배경 빛
    if (hit && kind !== 'fail') { g.save(); g.translate(cx, cy); g.rotate(t * (kind === 'reroll' ? 2.2 : .6)); const rays = kind === 'reroll' ? 6 : 14, R = 300 * Math.min(1, k * 3);
      for (let i = 0; i < rays; i++) { g.rotate(TAU / rays); const gr = g.createLinearGradient(0, 0, R, 0); gr.addColorStop(0, kind === 'double' ? `hsla(${(i * 50 + t * 200) % 360},100%,70%,.55)` : col + '99'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(R, -R * .12); g.lineTo(R, R * .12); g.closePath(); g.fill(); } g.restore(); }
    { const pu = t < HIT ? .3 + t / HIT * .4 + Math.sin(t * 30) * .08 : kind === 'fail' ? Math.max(0, .5 - k) : .9, gr = g.createRadialGradient(cx, cy, 10, cx, cy, 170); gr.addColorStop(0, t < HIT ? '#ffb03a' : col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = pu; g.fillStyle = gr; g.fillRect(0, 0, W, W); g.globalAlpha = 1; }
    if (kind === 'keep' && hit && k < .7) { g.strokeStyle = '#bfe8ff'; g.lineWidth = 6 * (1 - k); g.globalAlpha = 1 - k / .7; g.beginPath(); g.arc(cx, cy, 120 + k * 160, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    // 물건: 망치질 동안 떨림, 결과 때 튀어 오름(성공) / 가라앉고 흑백(실패)
    const sh = t < HIT ? (2 + t / HIT * 9) : kind === 'fail' && k < .5 ? 14 * (1 - k * 2) : 0, sc = t < HIT ? 1 + Math.sin(t * 40) * .02 : kind === 'fail' ? 1 - Math.min(.12, k * .3) : 1 + Math.max(0, .35 - k) * (big ? 1.4 : .9) + Math.sin(k * 12) * .04 * Math.max(0, 1 - k);
    const s = 210 * sc; g.save(); g.translate(cx + rnd(-sh, sh), cy + rnd(-sh, sh) + (kind === 'fail' && hit ? Math.min(18, k * 40) : 0)); if (kind === 'fail' && hit) g.filter = `grayscale(${Math.min(1, k * 2)}) brightness(${1 - Math.min(.35, k * .6)})`;
    drawIcon(it, -s / 2, -s / 2, s, g); g.filter = 'none';
    if (kind === 'fail' && hit) { g.strokeStyle = '#1a0a08'; g.lineWidth = 4; g.lineCap = 'round'; const f = Math.min(1, k * 4); for (const L of cracks) { g.beginPath(); g.moveTo(0, 0); for (let j = 0; j < Math.ceil(L.length * f); j++) g.lineTo(L[j][0] * s / 210, L[j][1] * s / 210); g.stroke(); } g.strokeStyle = '#ff6a4a'; g.lineWidth = 1.5; g.stroke(); }
    g.restore();
    // 망치(망치질 동안만)
    if (t < HIT) { const ph = (Math.pow(t / HIT, .6) * 5) % 1, ang = -1.1 + Math.min(1, ph * 3) * 1.25 - Math.max(0, ph - .35) * 1.6; g.save(); g.translate(cx + 150, cy - 40); g.rotate(ang); g.fillStyle = '#6a4428'; g.fillRect(-6, 0, 12, 120); g.fillStyle = '#8a8f9a'; g.fillRect(-34, -6, 68, 34); g.strokeStyle = '#24180f'; g.lineWidth = 3; g.strokeRect(-34, -6, 68, 34); g.strokeRect(-6, 0, 12, 120); g.restore(); }
    // 불똥·조각
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += 1 / 60; if (p.t > p.life) { P.splice(i, 1); continue; } p.x += p.vx / 60; p.y += p.vy / 60; if (p.g) p.vy += 900 / 60; p.vx *= .985; p.vy *= p.g ? 1 : .985;
      g.globalAlpha = 1 - p.t / p.life; g.fillStyle = p.c; if (p.g && kind === 'fail' && hit) { g.save(); g.translate(cx + p.x, cy + p.y); g.rotate(p.t * 8); g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .7); g.restore(); } else { g.beginPath(); g.arc(cx + p.x, cy + p.y, p.s, 0, TAU); g.fill(); } } g.globalAlpha = 1;
    // 번쩍
    if (hit && k < .25) { g.globalAlpha = (1 - k / .25) * (kind === 'fail' ? .55 : .85); g.fillStyle = kind === 'fail' ? '#ff2a1a' : '#ffffff'; g.fillRect(0, 0, W, W); g.globalAlpha = 1; }
    // 글씨
    if (hit) { const pop = Math.min(1, k * 5), bounce = 1 + Math.max(0, 1 - k * 4) * .35; g.save(); g.translate(cx, W - 78); g.scale(pop * bounce, pop * bounce); g.textAlign = 'center'; g.font = `900 ${big ? 50 : 44}px system-ui`; g.lineWidth = 9; g.strokeStyle = 'rgba(20,12,8,.9)'; g.strokeText(text, 0, 0);
      if (kind === 'double') { const gr = g.createLinearGradient(-160, 0, 160, 0); for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, `hsl(${(i * 60 + t * 240) % 360},100%,65%)`); g.fillStyle = gr; } else g.fillStyle = col; g.fillText(text, 0, 0);
      if (sub) { g.font = '800 20px system-ui'; g.lineWidth = 6; g.strokeText(sub, 0, 34); g.fillStyle = '#fff'; g.fillText(sub, 0, 34); } g.restore(); }
    else { g.textAlign = 'center'; g.font = '800 22px system-ui'; g.fillStyle = '#fff4c0'; g.globalAlpha = .6 + Math.sin(t * 14) * .4; g.fillText('두근두근…', cx, W - 70); g.globalAlpha = 1; }
    if (kind === 'fail' && hit && k < .5) ov.style.transform = `translate(${rnd(-8, 8) * (1 - k * 2)}px,${rnd(-6, 6) * (1 - k * 2)}px)`; else ov.style.transform = '';
  };
  FORGE.frame = frame; FORGE.t0 = t0; FORGE.raf = requestAnimationFrame(frame);
}
function forgeEnd() { cancelAnimationFrame(FORGE.raf); if (FORGE.el) FORGE.el.style.display = 'none'; if (ov) ov.style.transform = ''; }
// 강화 결과(enchant 의 r) → 연출 종류
function forgeEnch(it, r) { if (r.ok === 1) forgeFx(it, r.up > 1 ? 'double' : 'ok', '+' + it.en + ' 강화 성공!', r.up > 1 ? '두 단계나 올랐어요!' : it.en >= 7 ? '빛이 깃들었어요' : '');
  else if (r.ok === 2) forgeFx(it, 'keep', '실패… 하지만 지켰어요', r.bl ? '축복이 대신 사라졌어요' : '축복 덕분에 그대로예요');
  else if (r.ok === 3) forgeFx(it, 'fail', '강화 실패…', '+' + it.en + '(으)로 내려갔어요'); }

/* ---------- 순위 (2026-11-15 BK): 최고 레벨 · 엔딩 시간 · 가장 높은 난이도 엔딩 · 떠도는 섬 보스(난이도별), 한글/영문/전체 · 12/7 어둠 굴 이번 주(wk) ---------- */
// 순위는 서버에 저장된 캐릭터(5락실 프로필·복구 코드)만. 서버가 저장 기록에서 뽑고, 말이 안 되는 기록은 뺀다(functions/api/skyrank.js).
const RK = { k: 'lv', d: 0, lang: 'all', list: null, busy: 0, err: '', nm: '', code: '' };
const RKCLS = () => ({ warden: CLASSES.warden.name, drifter: CLASSES.drifter.name, windcaller: CLASSES.windcaller.name, trapper: CLASSES.trapper.name, ringer: CLASSES.ringer.name });
function rkLoad() { RK.busy = 1; RK.list = null; RK.err = '';
  fetch(`/api/skyrank?k=${RK.k}&d=${RK.d}&lang=${RK.lang}`).then(r => r.json()).then(j => { RK.list = j.list || []; }).catch(() => { RK.err = '순위를 불러오지 못했어요'; }).finally(() => { RK.busy = 0; if (PANEL === 'rank') render(); }); }
const rkTime = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h + ':' + String(m).padStart(2, '0'); };
const rkAt = t => { const d = new Date(t + 9 * 36e5).toISOString(); return d.slice(5, 10) + ' ' + d.slice(11, 16); };
function rankHtml(X) { const P = G.P, cl = RKCLS();
  const tab = (k, n) => `<button class="sk-b${RK.k === k ? ' p' : ''}" data-a="rk" data-k="${k}">${n}</button>`;
  const lg = (l, n) => `<button class="sk-b${RK.lang === l ? ' g' : ''}" data-a="rkl" data-l="${l}" style="padding:4px 9px">${n}</button>`;
  let h = `<div class="sk-bx sk-fit" style="max-width:640px">${X}<h3>🏆 순위 <small style="font-size:12px;color:#8a7458">같은 기록이면 먼저 한 사람이 위</small></h3><div class="sk-two" style="grid-template-columns:1fr"><div>`;
  h += `<div style="margin:-3px -3px 2px">${tab('lv', '최고 레벨')}${tab('end', '엔딩 시간')}${tab('dmax', '최고 난이도')}${tab('boss', '떠도는 섬 보스')}${tab('tw', '바람탑 이번 주')}${tab('td', '날리기 오늘')}${tab('wk', '어둠 굴 이번 주')}</div>`;
  h += `<div style="margin:0 -3px 4px">${lg('all', '전체')}${lg('ko', '한국어')}${lg('en', 'English')}${RK.k === 'boss' ? ' · ' + DIFFT.map((d, i) => `<button class="sk-b${RK.d === i ? ' g' : ''}" data-a="rkd" data-i="${i}" style="padding:4px 8px">${d.n}</button>`).join('') : ''}</div>`;
  if (RK.k === 'wk') { const S = wkSpec(); const RU = WK_RULE[S.rule], W = wkWeek(P); h += `<p class="m" style="font-size:11.5px;margin:0 0 4px">🕳 ${CHX[S.src].n} · ${wkCuN(S)} · ${RU[0]} ${RU[1]} · ${'내 기록'} ${wkBestTxt(W)}${W.t ? ' · ' + wkT(W.t) : ''}</p>`; }
  if (RK.list == null && !RK.busy && !RK.err) rkLoad();
  if (RK.err) h += `<p class="m">${RK.err}</p>`; else if (!RK.list) h += '<p class="m">불러오는 중…</p>';
  else if (!RK.list.length) h += '<p class="m">아직 기록이 없어요. 첫 번째가 되어 보세요!</p>';
  else h += '<div class="sk-card" style="padding:4px 10px">' + RK.list.map((r, i) => { const v = RK.k === 'lv' ? lvT(r.v) : RK.k === 'end' ? rkTime(r.v) : RK.k === 'dmax' ? DIFFT[r.v] ? DIFFT[r.v].n : r.v : RK.k === 'tw' ? `${r.v}층` : RK.k === 'td' ? `${r.v}m` : RK.k === 'wk' ? `깊이 ${r.v}` + (r.t ? ' · ' + wkT(r.t) : '') : r.v + '마리';
    return `<div class="sk-row"><b style="width:26px;color:${i < 3 ? '#d8a800' : '#8a7458'}">${i + 1}</b><div class="f">${esc(r.nick)} <small>${cl[r.cls] || ''} · ${lvT(r.lv)}${r.lang === 'en' ? ' · EN' : ''}</small></div><b>${v}</b>${RK.k === 'lv' || RK.k === 'dmax' || RK.k === 'wk' ? `<small style="margin-left:6px">${rkAt(r.at)}</small>` : ''}</div>`; }).join('') + '</div>';
  // 내 순위 참가
  let code = ''; try { code = localStorage.getItem('nr_pcode') || ''; } catch (e) {}
  if (code) h += `<p class="m" style="font-size:11.5px">내 캐릭터는 서버에 저장될 때(1분쯤마다) 순위에 반영돼요. 엔딩 시간은 보통 난이도 첫 엔딩까지의 플레이 시간이에요.</p>`;
  else h += `<h4>순위에 참가하기</h4><p class="m" style="font-size:11.5px">이름을 정하면 5락실 프로필(복구 코드)이 만들어지고, 이 캐릭터가 서버에 저장돼 순위에 올라가요. 이메일·가입 없음.</p><div class="sk-row"><input id="sk-rknm" maxlength="10" placeholder="이름 (한글·영문·숫자 2~10자)" value="${esc(RK.nm)}" style="flex:1;min-width:0;border-radius:9px;border:2px solid #d8c8a8;padding:6px 8px;font:inherit"><button class="sk-b p" data-a="rkjoin" ${RK.busy ? 'disabled' : ''}>참가</button></div>`;
  if (RK.code) h += `<div class="sk-card" style="border-color:#e8b05a;background:#fff6e4">복구 코드: <b style="font-size:16px;letter-spacing:1px">${RK.code}</b><br><small>다른 기기에서 이어 하려면 이 코드가 필요해요. 꼭 적어 두세요!</small></div>`;
  return h + '</div></div>' + TOAST + '</div>'; }
function rkAct(a, t) {
  if (a === 'rk') { RK.k = t.dataset.k; RK.list = null; render(); return true; }
  if (a === 'rkl') { RK.lang = t.dataset.l; RK.list = null; render(); return true; }
  if (a === 'rkd') { RK.d = +t.dataset.i; RK.list = null; render(); return true; }
  if (a === 'rkjoin') { const inp = panel.querySelector('#sk-rknm'), nm = (inp && inp.value || '').trim(); RK.nm = nm;
    if (!/^[가-힣A-Za-z0-9]{2,10}$/.test(nm)) { toast('이름은 한글·영문·숫자 2~10자(띄어쓰기·기호 없이)예요'); return true; }
    RK.busy = 1; render(); const nick = '🐱 ' + nm;
    fetch('/api/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a: 'new', nick, data: {} }) }).then(r => r.json()).then(j => {
      if (j.code) { try { localStorage.setItem('nr_pcode', j.code); localStorage.setItem('nr_nick', nick); localStorage.setItem('nr_prev', String(j.rev || 1)); } catch (e) {} RK.code = j.code; save(); cloudFlush(); toast('참가했어요! 곧 순위에 올라가요'); setTimeout(() => { RK.list = null; if (PANEL === 'rank') render(); }, 4000); }
      else toast(j.error === 'nick' ? '쓸 수 없는 이름이에요. 다른 이름을 골라 주세요' : j.error === 'limit' ? '오늘은 더 만들 수 없어요. 내일 다시 해 주세요' : '지금은 참가할 수 없어요. 잠시 뒤 다시 해 주세요');
    }).catch(() => toast('인터넷 연결을 확인해 주세요')).finally(() => { RK.busy = 0; if (PANEL === 'rank') render(); }); return true; }
  return false; }
// 5레벨이 됐을 때(2026-12-06, 원래 1장 보스 뒤): 프로필이 없으면 순위 참가·기록 지키기를 한 번 권한다
function rkNudge() { if (!G || pcode() || G.P.flags.rkNudge) return; G.P.flags.rkNudge = 1;
  const b = document.createElement('button'); b.className = 'sk-fbchip'; b.textContent = '🏆 순위에 이름 올리고 기록 지키기';
  b.style.cssText = 'position:absolute;right:12px;bottom:132px;z-index:5;border:0;border-radius:999px;padding:9px 14px;background:#7fd1ff;color:#0e2a3a;font:800 13px system-ui;box-shadow:0 3px 0 #3a8fc0;cursor:pointer;animation:skPop .35s ease-out';
  b.onclick = e => { e.stopPropagation(); b.remove(); openPanel('rank'); }; ov.appendChild(b); setTimeout(() => b.remove(), 25000); }

// 게임 전용 꾸미기(5락실 '🛒 이 게임 상점', 2026-11-16 BK "새 게임이 올라오면 스킨도"): 겉모습만 — 능력·판정 영향 없음.
// 발밑 오라(au): wind 바람 고리 · bloom 꽃잎 고리 · sun 황금 햇무리 / 걸음 흔적(tr): feather 깃털 · star 별가루. 사이트 코인으로 사고 Bonus.gitem('sky', k) 로 읽는다.
let SKN = { au: '', tr: '', t: -9 }, STR = [];
function skinNow() {
  if (G.t - SKN.t < 1 && SKN.t <= G.t) return SKN; SKN.t = G.t;
  const B = opts.bonus; try { SKN.au = B && B.gitem ? B.gitem('sky', 'au') : ''; SKN.tr = B && B.gitem ? B.gitem('sky', 'tr') : ''; } catch (e) { SKN.au = SKN.tr = ''; }
  return SKN;
}
function drawSkinUnder(P, sx, sy) {
  const S = skinNow(), t = G.t; 
  if (S.tr) { // 걸음 흔적: 0.4칸마다 하나, 1.6초 동안 옅어짐
    const l = STR[STR.length - 1]; if (!l || hyp(l.x - P.x, l.y - P.y) > .4) { STR.push({ x: P.x, y: P.y, t, r: Math.random() * TAU }); if (STR.length > 18) STR.shift(); }
    for (const f of STR) { const k = (t - f.t) / 2.2; if (k > 1 || k < 0) continue; const [fx, fy] = iso(f.x, f.y); x.globalAlpha = (1 - k) * .85;
      if (S.tr === 'feather') { x.save(); x.translate(fx, fy - 2 - k * 6); x.rotate(f.r); const g = x.createLinearGradient(-7, 0, 7, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#bfe6ff'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 7, 2.6, 0, 0, TAU); x.fill(); x.strokeStyle = '#7fb4d8'; x.lineWidth = .8; x.beginPath(); x.moveTo(-7, 0); x.lineTo(7, 0); x.stroke(); x.restore(); }
      else { const s = 5.4 * (1 - k * .5) * (.8 + Math.sin(t * 12 + f.r * 5) * .2); x.fillStyle = 'rgba(255,220,90,.35)'; x.beginPath(); x.arc(fx, fy - 3, s * 2.6, 0, TAU); x.fill(); x.fillStyle = k < .3 ? '#ffffff' : '#ffe58a'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = f.r + i * Math.PI / 4, rr = i % 2 ? s * .35 : s * 1.6; x.lineTo(fx + Math.cos(a) * rr, fy - 3 + Math.sin(a) * rr * .8); } x.closePath(); x.fill(); x.strokeStyle = 'rgba(170,110,0,.8)'; x.lineWidth = 1; x.stroke(); } }
    x.globalAlpha = 1;
  } else if (STR.length) STR.length = 0;
  if (!S.au) return;
  x.save(); x.translate(sx, sy); x.scale(1.3, 1.3); x.translate(-sx, -sy);
  if (S.au === 'wind') { // 바람 고리: 도는 바람 줄기 두 겹
    for (let j = 0; j < 2; j++) { const r = 22 + j * 6, sp = (j ? -1 : 1) * t * 2.4; x.strokeStyle = j ? 'rgba(190,240,255,.55)' : 'rgba(120,220,255,.85)'; x.lineWidth = j ? 1.6 : 2.4; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(sx, sy, r, r * .48, 0, sp + i * TAU / 3, sp + i * TAU / 3 + 1.2); x.stroke(); } }
    for (let i = 0; i < 3; i++) { const k = (t * .9 + i / 3) % 1, a = i * 2.1 + t; x.globalAlpha = (1 - k) * .7; x.fillStyle = '#e8fbff'; x.beginPath(); x.ellipse(sx + Math.cos(a) * 20, sy - k * 30, 3.5 * (1 - k) + 1, 1.2, 0, 0, TAU); x.fill(); } x.globalAlpha = 1;
  } else if (S.au === 'bloom') { // 꽃잎 고리: 분홍 꽃잎 6장이 발밑을 돈다
    const g = x.createRadialGradient(sx, sy, 2, sx, sy, 26); g.addColorStop(0, 'rgba(255,170,210,.45)'); g.addColorStop(1, 'rgba(255,170,210,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(sx, sy, 26, 13, 0, 0, TAU); x.fill();
    for (let i = 0; i < 6; i++) { const a = t * 1.3 + i * TAU / 6, px = sx + Math.cos(a) * 22, py = sy + Math.sin(a) * 10.5; x.save(); x.translate(px, py); x.rotate(a * 2); x.fillStyle = i % 2 ? '#ffb3d1' : '#ff8fbf'; x.beginPath(); x.ellipse(0, 0, 4.6, 2.4, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(-1.3, -.5, 1.6, .8, 0, 0, TAU); x.fill(); x.restore(); }
  } else if (S.au === 'sun') { // 황금 햇무리: 금빛 원판 + 도는 빛살 + 피어오르는 금가루
    const pu = .5 + Math.sin(t * 3) * .5, g = x.createRadialGradient(sx, sy, 2, sx, sy, 30); g.addColorStop(0, `rgba(255,226,120,${.5 + pu * .2})`); g.addColorStop(1, 'rgba(255,200,60,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(sx, sy, 30, 15, 0, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(255,214,90,.9)'; x.lineWidth = 2; x.beginPath(); x.ellipse(sx, sy, 20 + pu * 2, 9.5 + pu, 0, 0, TAU); x.stroke();
    x.strokeStyle = 'rgba(255,240,180,.6)'; x.lineWidth = 1.4; for (let i = 0; i < 8; i++) { const a = t * .7 + i * TAU / 8; x.beginPath(); x.moveTo(sx + Math.cos(a) * 23, sy + Math.sin(a) * 11); x.lineTo(sx + Math.cos(a) * 31, sy + Math.sin(a) * 15); x.stroke(); }
    for (let i = 0; i < 5; i++) { const k = (t * .7 + i / 5) % 1, a = i * 1.9; x.globalAlpha = (1 - k); x.fillStyle = '#ffe27a'; x.beginPath(); x.arc(sx + Math.cos(a) * 14, sy - 4 - k * 52, 1.8, 0, TAU); x.fill(); } x.globalAlpha = 1;
  }
  x.restore();
}

/* ---------- 좋은 물건 떨어짐 리듬 (2026-12-07, Steam 평가 '전리품 빛기둥·소리')
   - 등급마다 다른 떨어짐 소리(손본 짧은 딩, 이름난 두 음, 전해진·한 벌 올라가는 화음 + 반짝임)
   - 전해진·한 벌은 화면 위까지 닿는 큰 빛기둥
   - 화면 밖에 떨어진 이름난 이상 물건은 가장자리에 등급 색 보석 화살표 ---------- */
function lootSfx(r) { if (!A.ctx || A.muted) return; const v = .09;
  if (r <= 1) { t2(1568, .14, 'triangle', v * .7, null, 0, .2); return; }
  if (r === 2) { t2(1047, .2, 'triangle', v * 1.4, null, 0, .4); t2(1568, .36, 'triangle', v * 1.4, null, .08, .5); t2(2093, .4, 'sine', v, null, .16, .6); t2(196, .35, 'sine', v * 1.2, 98, 0, .3); noise(.25, .05, 5000, 1.2, .05); return; } /* r20: 이름난도 더 크게 — 세 음 + 낮은 쿵 + 반짝 */
  const ch = r === 4 ? [659, 831, 988, 1319, 1661] : [784, 988, 1175, 1568, 1976];
  ch.forEach((f, i) => t2(f, .5 + i * .06, i % 2 ? 'sine' : 'triangle', v * 1.15, null, i * .07, .6)); t2(r === 4 ? 165 : 196, .5, 'sine', v * 1.4, r === 4 ? 82 : 98, 0, .3); /* r20: 낮은 쿵 */
  t2(r === 4 ? 330 : 392, 1.1, 'sine', v * .8, null, 0, .5); noise(.5, .06, 6000, 1.5, .3); }
// 큰 빛기둥: 전해진·한 벌(드물어서 멀리서도 보이게)
/* r20 '이름난 이상이 떨어지는 순간이 조용함': 이름난 이상은 떨어지는 순간(1.4초) 굵은 빛기둥이 터졌다 가늘어지고, 땅에 빛 고리가 번지고, 물건에서 이름 카드가 떠오름.
   그 뒤 전해진·한 벌은 예전 큰 기둥, 이름난은 중간 기둥으로 남음. 더하기 그림은 lightW 빛 예산, 그래픽 '낮음'이면 고리 한 겹만. */
const LFL = 1.4, LCARD = 1.5;
const lootAge = d => d.rvT == null ? 9 : G.t - d.rvT;
function lootPillar(d, it, sx, sy, col) { upBeam(d, it, sx, sy); /* 지금 낀 것보다 좋으면 초록·금 빛줄기(4zq-loot2.js) */ if (it.g || it.r < 2) return;
  if (d.rvT == null) { d.rvT = G.t; d.rvX = 1; if (!G.lootC) G.lootC = []; G.lootC.push(d); if (G.lootC.length > 4) G.lootC.shift(); }
  const k = lootAge(d), lo = OPT.q === 'lo', big = it.r >= 3;
  x.save(); x.globalCompositeOperation = 'lighter';
  if (k < LFL) { const u = k / LFL, e = 1 - Math.pow(1 - u, 2), fade = 1 - u;
    /* 땅 빛: 바닥에 번지는 둥근 빛 + 바깥으로 퍼지는 고리 두 겹 */
    const R = (big ? 100 : 72) * (.35 + e * .65), A = lightW(sx, sy, R, (big ? .6 : .5) * fade);
    if (!lo) { const g = x.createRadialGradient(0, 0, 2, 0, 0, R); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.translate(sx, sy); x.scale(1, .5); x.globalAlpha = A; x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.restore(); }
    x.strokeStyle = col; for (let i = 0; i < (lo ? 1 : 2); i++) { const r2 = R * (1.05 + i * .35) * (i ? Math.min(1, u * 1.6) : 1); x.globalAlpha = Math.min(1, A * (1.4 - i * .5)); x.lineWidth = (big ? 4 : 3) * (1 - u * .6); x.beginPath(); x.ellipse(sx, sy, r2, r2 * .5, 0, 0, TAU); x.stroke(); }
    /* 터지는 기둥: 처음엔 굵고 밝게, 점점 가늘게 */
    const h = big ? 520 : 380, w = (big ? 24 : 17) * (1 - e * .6) + 4, B = lightW(sx, sy - h * .4, w * 2, (big ? .42 : .34) * (1 - u * .7)), gr = x.createLinearGradient(0, sy - h, 0, sy); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, col); gr.addColorStop(1, col);
    x.globalAlpha = B; x.fillStyle = gr; x.fillRect(sx - w, sy - h, w * 2, h); x.globalAlpha = Math.min(.75, B * 1.6); x.fillStyle = '#ffffff'; x.fillRect(sx - 1.5, sy - h * .7, 3, h * .7);
    /* 위로 솟는 빛 알갱이 */ if (!lo) { x.fillStyle = col; for (let i = 0; i < 10; i++) { const a = i * 2.4 + d.x * 7, q = (u * 1.3 + i * .09) % 1, py = sy - q * h * .7, px = sx + Math.cos(a + k * 3) * (8 + i % 4 * 5) * (1 - q * .5); x.globalAlpha = Math.min(1, B * 2) * (1 - q); x.beginPath(); x.arc(px, py, 2.2, 0, TAU); x.fill(); } } }
  if (big || k >= LFL) { const h = big ? 460 : 220, w = (big ? 14 : 8) + Math.sin(G.t * 3) * 2, a0 = big ? .2 : .14, gr = x.createLinearGradient(0, sy - h, 0, sy); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.55, col); gr.addColorStop(1, col);
    x.globalAlpha = lightW(sx, sy - h / 2, w * 2, a0 + Math.sin(G.t * 2.5) * .05); x.fillStyle = gr; x.fillRect(sx - w, sy - h, w * 2, h); x.globalAlpha = lightW(sx, sy - h / 2, 6, big ? .32 : .24); x.fillRect(sx - 3, sy - h, 6, h); }
  x.restore(); }
/* 떠오르는 이름 카드: 물건 바로 위에서 1.5초 동안 올라가며 또렷하게(흐려지지 않고 끝나면 바로 바닥 이름표로 바뀜) */
const lootCardOn = d => !!(d && d.rvX && !d.got && lootAge(d) < LCARD && !TOSS.hud);
function lootCards(LBR) { const L = G.lootC; if (!L || !L.length) return; G.lootC = L.filter(d => lootCardOn(d) && G.drops.includes(d)); const C = [];
  for (const d of G.lootC) { const it = d.it, k = lootAge(d), [sx, sy] = iso(d.x, d.y), up = 1 - Math.pow(1 - Math.min(1, k / .9), 3), pop = k < .16 ? .55 + k / .16 * .55 : k < .3 ? 1.1 - (k - .16) / .14 * .1 : 1;
    if (!d.cardS) { if (!it.id) it.id = true; /* 바닥 이름표처럼 이름난 이상은 떨어질 때 바로 감정 */ d.cardS = '[' + RAR[it.r].n + '] ' + itemName(it); } x.font = '900 12px system-ui'; C.push({ d, it, sx, cy: sy - 26 - up * 46, pop, w: x.measureText(d.cardS).width + 20, h: 22 }); }
  C.sort((a, b) => b.cy - a.cy); for (let i = 0; i < C.length; i++) for (let j = 0; j < i; j++) { const a = C[i], o = C[j]; if (Math.abs(a.sx - o.sx) < (a.w + o.w) / 2 + 2 && Math.abs(a.cy - o.cy) < (a.h + o.h) / 2 + 2) a.cy = o.cy - (a.h + o.h) / 2 - 3; } /* 카드끼리 겹치면 위로 비켜 쌓기 */
  for (const c of C) { const col = itemColor(c.it); if (LBR) LBR.push([c.sx, c.cy, c.w / 2 + 2, c.h + 4]);
    x.save(); x.translate(c.sx, c.cy); x.scale(c.pop, c.pop); x.font = '900 12px system-ui'; x.textAlign = 'center'; const w = c.w, h = c.h;
    x.shadowColor = col; x.shadowBlur = OPT.q === 'lo' ? 0 : 12; x.fillStyle = 'rgba(22,16,10,.94)'; rr(-w / 2, -h / 2, w, h, 6); x.fill(); x.shadowBlur = 0; x.strokeStyle = col; x.lineWidth = 2; x.stroke();
    x.fillStyle = col; x.beginPath(); x.moveTo(-5, h / 2); x.lineTo(5, h / 2); x.lineTo(0, h / 2 + 6); x.closePath(); x.fill(); /* 물건을 가리키는 꼬리 */
    x.fillText(c.d.cardS, 0, 4.5); x.restore(); } }
// 화면 밖 좋은 물건 화살표
function lootArrow(cw, ch, s) { const P = G.P; if (PANEL || G.noHud || !G.drops.length) return; const V = view();
  const M = 40 * s, onS = d => { const [ix, iy] = iso(d.x, d.y), sx = ix * V.Z + V.ox, sy = iy * V.Z + V.oy; return sx > M && sx < cw - M && sy > M && sy < ch - M ? null : [sx, sy]; };
  let b = null, br = -1, bd = 1e9, bp = null; for (const d of G.drops) { const it = d.it; if (!it || it.g || it.r < 2) continue; const dd = hyp(d.x - P.x, d.y - P.y); if (dd > 30 || (it.r < br) || (it.r === br && dd >= bd)) continue; const q = onS(d); if (!q) continue; b = d; br = it.r; bd = dd; bp = q; }
  if (!b) return; const [sx, sy] = bp;
  const [px, py] = iso(P.x, P.y), hx = px * V.Z + V.ox, hy = py * V.Z + V.oy, a = Math.atan2(sy - hy, sx - hx), c = Math.cos(a), sn = Math.sin(a);
  const L = M + SAFE_L(), R = cw - M - SAFE_R(), T = 70 * s, B = ch - 90 * s; let k = 1e9; if (c > 0) k = Math.min(k, (R - hx) / c); if (c < 0) k = Math.min(k, (L - hx) / c); if (sn > 0) k = Math.min(k, (B - hy) / sn); if (sn < 0) k = Math.min(k, (T - hy) / sn);
  const ax = hx + c * k, ay = hy + sn * k, col = itemColor(b.it), p = 1 + Math.sin(G.t * 6) * .12;
  x.save(); x.translate(ax, ay); x.globalAlpha = .95; x.rotate(a); x.fillStyle = col; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(15 * p, 0); x.lineTo(5, -7); x.lineTo(5, 7); x.closePath(); x.fill(); x.stroke();
  x.rotate(-a); x.beginPath(); x.moveTo(0, -9 * p); x.lineTo(7 * p, 0); x.lineTo(0, 9 * p); x.lineTo(-7 * p, 0); x.closePath(); x.fill(); x.stroke(); x.restore(); }

/* ---------- 우리 모양 화면 틀 (BK 12/7 '인터페이스 사진과 같이 하는데 다른게임과 너무 동일하지 않게, 저작권 문제 없게') ----------
   배치(양쪽 생명·바람, 아래 기술 줄, 위 적 체력줄)는 장르 공통 틀만 따르고, 모양은 모두 이 게임 것으로 새로 그린다.
   생명 = 떠 있는 섬 모양 그릇(붉은 샘물), 바람 = 바람개비(푸른 바람), 기술 줄 = 밧줄로 묶은 나무 판자,
   적 체력 = 깃발, 지도 = 바람 방향이 보이는 나침반, 주운 물건 = 등급 색 리본, 할 일 = 구름 카드.
   PC는 그릇이 아래 양쪽, 휴대폰은 왼쪽 위(아래는 이동 막대·공격 버튼 자리). 한국어·영어 같은 그림. */
function islePath(cx, cy, R) { x.beginPath(); x.moveTo(cx - R, cy - R * .35);
  x.quadraticCurveTo(cx - R * .6, cy - R * .62, cx, cy - R * .6); x.quadraticCurveTo(cx + R * .6, cy - R * .62, cx + R, cy - R * .35);
  x.lineTo(cx + R * .86, cy + R * .05); x.lineTo(cx + R * .62, cy + R * .2); x.lineTo(cx + R * .5, cy + R * .52); x.lineTo(cx + R * .22, cy + R * .66); x.lineTo(cx + R * .05, cy + R * .98);
  x.lineTo(cx - R * .14, cy + R * .7); x.lineTo(cx - R * .42, cy + R * .58); x.lineTo(cx - R * .56, cy + R * .26); x.lineTo(cx - R * .84, cy + R * .1); x.closePath(); }
function liquid(cx, cy, R, f, c1, c2, top, bot) { const ly = bot - (bot - top) * clamp(f, 0, 1), g = x.createLinearGradient(0, ly, 0, bot); g.addColorStop(0, c2); g.addColorStop(1, c1); x.fillStyle = g;
  x.beginPath(); x.moveTo(cx - R * 1.2, bot + 4); x.lineTo(cx - R * 1.2, ly); for (let i = 0; i <= 12; i++) { const px = cx - R * 1.2 + R * 2.4 * i / 12; x.lineTo(px, ly + Math.sin(G.t * 3 + i * .9) * R * .035); } x.lineTo(cx + R * 1.2, bot + 4); x.closePath(); x.fill(); }
function vesselText(cx, cy, t, s) { x.font = `800 ${11.5 * s}px system-ui`; x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 3; x.strokeText(t, cx, cy); x.fillStyle = '#fff'; x.fillText(t, cx, cy); }
/* 생명: 섬 그릇. 윗면 풀 테두리, 아래 바위, 안에 붉은 샘물 */
function isleVessel(cx, cy, R, f, s, label) { x.save(); islePath(cx, cy, R); x.fillStyle = 'rgba(36,26,20,.86)'; x.fill(); x.clip();
  liquid(cx, cy, R, f, '#9c1f1a', '#ff6a52', cy - R * .55, cy + R * .95); x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.ellipse(cx - R * .35, cy - R * .1, R * .16, R * .32, -.3, 0, TAU); x.fill(); x.restore();
  islePath(cx, cy, R); x.strokeStyle = '#6a5038'; x.lineWidth = 3.2 * s; x.stroke(); x.strokeStyle = 'rgba(255,230,190,.35)'; x.lineWidth = 1; x.stroke();
  /* 풀 테두리와 작은 풀잎 */ x.beginPath(); x.moveTo(cx - R * 1.02, cy - R * .35); x.quadraticCurveTo(cx - R * .6, cy - R * .66, cx, cy - R * .64); x.quadraticCurveTo(cx + R * .6, cy - R * .66, cx + R * 1.02, cy - R * .35); x.strokeStyle = '#7cc25a'; x.lineWidth = 5 * s; x.lineCap = 'round'; x.stroke();
  x.strokeStyle = '#a6dd78'; x.lineWidth = 1.6 * s; for (let i = 0; i < 7; i++) { const a = -.85 + i * .28, px = cx + Math.sin(a) * R * .95, py = cy - R * .45 - Math.cos(a) * R * .17; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.sin(G.t * 1.5 + i) * 1.5 * s, py - 5 * s); x.stroke(); } x.lineCap = 'butt';
  vesselText(cx, cy + R * .2, label, s); }
/* 바람: 바람개비. 둥근 창 안에 푸른 바람, 바깥에 날개 넷이 천천히 돈다(바람이 많을수록 빨리) */
function windVessel(cx, cy, R, f, s, label) { const a0 = G.t * (.4 + f * 1.6); x.save();
  for (let i = 0; i < 4; i++) { const a = a0 + i * TAU / 4; x.beginPath(); x.moveTo(cx + Math.cos(a) * R * .7, cy + Math.sin(a) * R * .7); x.quadraticCurveTo(cx + Math.cos(a + .55) * R * 1.32, cy + Math.sin(a + .55) * R * 1.32, cx + Math.cos(a + .95) * R * .96, cy + Math.sin(a + .95) * R * .96); x.closePath();
    x.fillStyle = i % 2 ? '#e8e0c8' : '#8fd0ea'; x.fill(); x.strokeStyle = '#5a4a36'; x.lineWidth = 1.6 * s; x.stroke(); }
  x.beginPath(); x.arc(cx, cy, R * .8, 0, TAU); x.fillStyle = 'rgba(24,30,40,.88)'; x.fill(); x.clip(); liquid(cx, cy, R, f, '#1d5f9c', '#7fd8ff', cy - R * .8, cy + R * .8);
  x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2 * s; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(cx, cy, R * (.2 + k * .2), -G.t * 2 + k * 2, -G.t * 2 + k * 2 + 2.2); x.stroke(); } x.restore();
  x.beginPath(); x.arc(cx, cy, R * .8, 0, TAU); x.strokeStyle = '#6a5038'; x.lineWidth = 3.2 * s; x.stroke(); x.strokeStyle = 'rgba(255,230,190,.35)'; x.lineWidth = 1; x.stroke();
  vesselText(cx, cy + 4 * s, label, s); }
/* 기술 줄 판자: 나무결 + 양 끝 밧줄 */
function plank(X, Y, w, h, s) { const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, 'rgba(122,88,56,.92)'); g.addColorStop(1, 'rgba(70,48,30,.92)'); x.fillStyle = g; rr(X, Y, w, h, 6 * s); x.fill();
  x.strokeStyle = 'rgba(40,26,14,.35)'; x.lineWidth = 1; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(X + 6, Y + h * i / 4); for (let k = 0; k <= 8; k++) x.lineTo(X + 6 + (w - 12) * k / 8, Y + h * i / 4 + Math.sin(k * 1.7 + i) * 1.4); x.stroke(); }
  x.strokeStyle = '#3e2a18'; x.lineWidth = 2; rr(X, Y, w, h, 6 * s); x.stroke();
  for (const rx of [X + 12 * s, X + w - 18 * s]) { x.fillStyle = '#d8c08a'; x.fillRect(rx, Y - 3 * s, 6 * s, h + 6 * s); x.strokeStyle = '#8a6a3a'; x.lineWidth = 1; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(rx, Y - 3 * s + (h + 6 * s) * k / 5); x.lineTo(rx + 6 * s, Y - 3 * s + (h + 6 * s) * (k + .6) / 5); x.stroke(); } } }
/* 생명·바람·레벨 그리기. 돌려주는 값 = 위쪽 가운데 띠가 시작할 왼쪽 끝 */
function hudStat(cw, ch, s, touch) { const P = G.P, hpL = Math.ceil(P.hp) + ' / ' + P.mhp, wdL = Math.floor(P.wind) + ' / ' + P.mwind, xf = P.xp / xpNeed(P.lv);
  const info = (X, Y, w, al) => { x.font = `800 ${11 * s}px system-ui`; x.textAlign = al; x.lineJoin = 'round'; x.strokeStyle = 'rgba(20,14,8,.8)'; x.lineWidth = 3; const t = CLASSES[P.cls].name + ' · ' + lvT(P.lv) + (P.diff ? ' · 🌩' + DIFFT[P.diff].n : ''); /* r15: 지금 난이도를 늘 보이게 */ const tx = al === 'left' ? X : X + w / 2; let nameR = 0; { const tw = x.measureText(t).width + 14 * s, bx = al === 'left' ? tx - 7 * s : tx - tw / 2; x.fillStyle = 'rgba(30,24,18,.78)'; rr(bx, Y - 12 * s, tw, 16 * s, 8 * s); x.fill(); nameR = bx + tw; } /* r15: 아래 땅 글씨가 이름 뒤로 비치지 않게 받침 */ x.strokeText(t, tx, Y); x.fillStyle = '#fff'; x.fillText(t, tx, Y);
    x.font = `800 ${10.5 * s}px system-ui`; x.textAlign = 'right'; const gs = P.gold.toLocaleString() + 'G', gx = al === 'left' ? Math.max(X + w, nameR + 6 * s + x.measureText(gs).width) : X + w; /* 이름이 길면 돈은 오른쪽으로 비켜남 */ x.strokeText(gs, gx, Y); x.fillStyle = '#ffd166'; x.fillText(gs, gx, Y);
    x.fillStyle = 'rgba(0,0,0,.45)'; rr(X, Y + 4 * s, w, 5 * s, 2.5 * s); x.fill(); x.fillStyle = '#b6f0a0'; rr(X, Y + 4 * s, Math.max(5 * s, w * xf), 5 * s, 2.5 * s); x.fill();
    if (P.rested > 1) { x.fillStyle = 'rgba(159,228,255,.6)'; x.fillRect(X + w * xf, Y + 4 * s, Math.min(w * (1 - xf), w * P.rested / xpNeed(P.lv)), 5 * s); }
    let y2 = al === 'left' ? Y + 20 * s : Y - 14 * s; const st = al === 'left' ? 13 * s : -13 * s; x.font = `700 ${9.5 * s}px system-ui`; x.textAlign = 'left';
    if (P.rested > 1) { x.fillStyle = '#9fe4ff'; x.strokeText('순풍 ×2', X, y2); x.fillText('순풍 ×2', X, y2); }
    if (P.pts || P.skp) { x.textAlign = 'right'; x.fillStyle = '#ffd166'; const t2 = (P.pts ? '스탯 ' + P.pts + ' ' : '') + (P.skp ? '스킬 ' + P.skp : ''); x.strokeText(t2, X + w, y2); x.fillText(t2, X + w, y2); }
    { const bw2 = bagWeight(P), cp = bagCap(P); if (bw2 > cp) { y2 += st; x.font = `800 ${10 * s}px system-ui`; x.textAlign = al; const t3 = '🎒 가방이 무거워요 · 걸음 느림 (무게 ' + bw2 + '/' + cp + ')'; x.strokeText(t3, al === 'left' ? X : X + w / 2, y2); x.fillStyle = '#ff8a6a'; x.fillText(t3, al === 'left' ? X : X + w / 2, y2); } } };
  if (touch) { const R = 35 * s, X = 10 + SAFE_L(), cy = 10 + R * .75; isleVessel(X + R, cy, R, P.hp / P.mhp, s * .9, hpL); windVessel(X + R * 3.35, cy, R * .92, P.wind / P.mwind, s * .9, wdL);
    info(X, cy + R + 14 * s, R * 4.4, 'left'); return X + R * 4.6 + 10; }
  const bsz = 44 * s, gap = 6 * s, tw = 4 * bsz + 3 * gap, X0 = cw / 2 - tw / 2, L = X0 - gap * 2 - bsz - 10 * s, Rr = X0 + tw + gap * 3 + bsz * 2 + 10 * s, R = 52 * s, cy = ch - R * .98 - 6;
  isleVessel(L - R - 16 * s, cy, R, P.hp / P.mhp, s, hpL); windVessel(Rr + R + 16 * s, cy, R * .95, P.wind / P.mwind, s, wdL);
  info(L, ch - bsz - 12 - 18 * s, Rr - L, 'center'); return 10 + SAFE_L(); }
/* 기술 줄 뒤 판자(PC) */
function hudPlank(cw, ch, s) { const bsz = 44 * s, gap = 6 * s, tw = 4 * bsz + 3 * gap, X0 = cw / 2 - tw / 2, L = X0 - gap * 2 - bsz - 10 * s, Rr = X0 + tw + gap * 3 + bsz * 2 + 10 * s, Y0 = ch - bsz - 12; plank(L, Y0 - 6 * s, Rr - L, bsz + 12 * s, s); }
/* 위 가운데 적 깃발: 마우스를 올린 적(PC) → 내가 노리는 적 → 3초 안에 때린 적 */
function hudTarget() { const P = G.P; let m = null; if (!TOUCH.on && typeof MOUSE !== 'undefined' && MOUSE.x != null) { const [wx, wy] = mouseWorld(); m = mobAt(wx, wy); }
  if (!m && P.tgt && !P.tgt.dead) m = P.tgt; if (!m && G.tgtM && !G.tgtM.dead && G.t - G.tgtT < 3) m = G.tgtM; return m && !m.dead && !m.D.boss ? m : null; }
function pennant(cx, Y, w, m) { const h = 30, nt = 9; x.beginPath(); x.moveTo(cx - w / 2 - nt, Y); x.lineTo(cx + w / 2 + nt, Y); x.lineTo(cx + w / 2, Y + h / 2); x.lineTo(cx + w / 2 + nt, Y + h); x.lineTo(cx - w / 2 - nt, Y + h); x.lineTo(cx - w / 2, Y + h / 2); x.closePath();
  const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, 'rgba(96,58,40,.92)'); g.addColorStop(1, 'rgba(52,30,22,.92)'); x.fillStyle = g; x.fill(); x.strokeStyle = '#d8b070'; x.lineWidth = 1.5; x.stroke();
  x.font = '800 11.5px system-ui'; x.textAlign = 'center'; x.fillStyle = m.elite ? m.E[1] : m.D.mini ? '#d8a0ff' : '#ffe4c8'; x.fillText(m.D.n + '  ' + lvT(m.lv), cx, Y + 12.5);
  const bw = w - 24; x.fillStyle = '#2a1a12'; x.fillRect(cx - bw / 2, Y + 17, bw, 7); x.fillStyle = '#e8604e'; x.fillRect(cx - bw / 2, Y + 17, bw * clamp(m.hp / m.mhp, 0, 1), 7); x.strokeStyle = 'rgba(255,220,170,.5)'; x.lineWidth = 1; x.strokeRect(cx - bw / 2, Y + 17, bw, 7); }
/* 주운 물건 리본: 화면 아래 가운데에서 떠올랐다 사라짐(최대 4줄) */
function ribbonAdd(it) { if (!G.rib) G.rib = []; G.rib.push({ s: itemName(it), c: it.g ? '#f0e6d2' : RAR[it.r || 0].c, t: 0 }); if (G.rib.length > 4) G.rib.shift(); }
function ribbons(cw, ch, s, dt) { if (!G.rib || !G.rib.length) return; const base = ch - (TOUCH.on ? 150 : 140) * s; x.textAlign = 'center';
  G.rib = G.rib.filter(r => r.t < 3.2); G.rib.forEach((r, i) => { const k = G.rib.length - 1 - i, al = Math.min(1, r.t * 5, (3.2 - r.t) * 2), y = base - k * 22 * s - Math.min(1, r.t * 4) * 6; x.globalAlpha = al * (TOSS.hud ? .2 : 1);
    x.font = `800 ${11.5 * s}px system-ui`; const t = '＋ ' + r.s, w = x.measureText(t).width + 30 * s, hh = 18 * s, X = cw / 2 - w / 2;
    x.fillStyle = 'rgba(34,24,16,.82)'; x.beginPath(); x.moveTo(X, y); x.lineTo(X + w, y); x.lineTo(X + w - 7 * s, y + hh / 2); x.lineTo(X + w, y + hh); x.lineTo(X, y + hh); x.lineTo(X + 7 * s, y + hh / 2); x.closePath(); x.fill();
    x.fillStyle = r.c; x.fillRect(X + 9 * s, y + 3 * s, 3 * s, hh - 6 * s); x.fillText(t, cw / 2 + 2 * s, y + hh * .72); x.globalAlpha = 1; }); }
/* 구름 카드 바탕(할 일) */
function cloudCard(X, Y, w, h) { x.fillStyle = 'rgba(30,24,18,.5)'; rr(X, Y, w, h, 10); x.fill(); x.fillStyle = 'rgba(240,244,250,.16)'; x.beginPath(); const n = Math.max(3, Math.round(w / 34)); for (let i = 0; i < n; i++) { const px = X + 12 + (w - 24) * i / (n - 1); x.moveTo(px + 11, Y + 2); x.arc(px, Y + 2, 11, 0, Math.PI, true); } x.fill(); }
/* 나침반 지도 위 바람 방향: 가까운 떠도는 바람의 방향을 화면 방향으로 */
function compassWind(cx, cy, r, s) { if (typeof ISL === 'undefined' || !ISL.wl || !ISL.wl.length) return; const P = G.P; let L = null, bd = 1e9; for (const w of ISL.wl) { const d = hyp(w.x - P.x, w.y - P.y); if (d < bd) { bd = d; L = w; } } if (!L) return;
  const vx = L.ux - L.uy, vy = (L.ux + L.uy) / 2, n = hyp(vx, vy) || 1, a = Math.atan2(vy / n, vx / n), on = L.on === 2, ax = cx + Math.cos(a) * r, ay = cy + Math.sin(a) * r;
  x.save(); x.translate(ax, ay); x.rotate(a); x.globalAlpha = on ? 1 : .55; x.fillStyle = on ? '#9fe4ff' : '#d8e4ee'; x.strokeStyle = '#1d3a52'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(8 * s, 0); x.lineTo(-5 * s, -6 * s); x.lineTo(-2 * s, 0); x.lineTo(-5 * s, 6 * s); x.closePath(); x.fill(); x.stroke(); x.restore(); x.globalAlpha = 1; }

/* ---------- 소리·화면 효과 키우기 (2026-12-06, BK '이펙트와 소리로 효과 극대화')
   - 울림(짧은 메아리) 버스: 기술 소리가 공간에 퍼지게
   - 기술 31개마다 따로 만든 소리(시작음 + 몸통 + 꼬리), 궁극기는 올라가는 소리 → 쾅
   - 맞는 소리는 높낮이를 조금씩 바꾸고, 한꺼번에 많이 맞으면 소리 수를 줄임
   - 궁극기 동안 화면 가장자리 집중선 + 직업 색 테두리 ---------- */
function abus() { const c = A.ctx; if (!c) return null; if (A.rev) return A.rev;
  const inp = c.createGain(), dl = c.createDelay(.5), fb = c.createGain(), lp = c.createBiquadFilter(), out = c.createGain();
  dl.delayTime.value = .13; fb.gain.value = .38; lp.type = 'lowpass'; lp.frequency.value = 2400; out.gain.value = .55;
  inp.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(out); out.connect(A.master); return A.rev = inp; }
// SPM: 지금 내는 소리 전체 높낮이 배수(같은 기술도 매번 조금씩 다르게, 갈래마다 다르게, 연타하면 올라가게)
let SPM = 1;
// t2: 소리 하나(울림 보내기·좌우 위치)
function t2(f, d, type, v, f2, delay, rv) { const c = A.ctx; if (!c || A.muted) return; f *= SPM; if (f2) f2 *= SPM; const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v || .2, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g); g.connect(A.master); if (rv) { const s = c.createGain(); s.gain.value = rv; g.connect(s); s.connect(abus()); } o.start(t); o.stop(t + d + .03); }
// n2: 잡음(필터가 움직이는 쉭 소리)
function n2(d, v, f0, f1, q, delay, rv, type) { const c = A.ctx; if (!c || A.muted) return; f0 *= SPM; if (f1) f1 *= SPM; const t = c.currentTime + (delay || 0), n = Math.ceil(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = q || 1;
  f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + d); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v || .2, t + Math.min(.03, d * .2)); g.gain.exponentialRampToValueAtTime(.001, t + d);
  s.connect(f); f.connect(g); g.connect(A.master); if (rv) { const r = c.createGain(); r.gain.value = rv; g.connect(r); r.connect(abus()); } s.start(t); }
const boom = (v, dl) => { t2(90, .5, 'sine', v || .45, 32, dl, .3); n2(.4, (v || .45) * .7, 400, 80, .7, dl, .25, 'lowpass'); };
const swish = (v, f0, f1, dl) => n2(.22, v || .28, f0 || 600, f1 || 3200, 1.4, dl, .15);
const chime = (fs, v, dl, gap) => fs.forEach((f, i) => t2(f, .7, 'sine', v || .09, null, (dl || 0) + i * (gap || .05), .5));
// 기술마다 소리. 반환 true면 옛 소리 대신 씀
const SKSFX = {
  // 방패지기: 무겁고 쇠 소리
  pierce: () => { swish(.3, 900, 3600); t2(520, .12, 'square', .06, 260, .03); },
  sweep: () => { swish(.34, 400, 2600); swish(.2, 700, 3000, .07); t2(140, .2, 'triangle', .14, 70, .05); },
  bash: () => { boom(.32); t2(1400, .25, 'triangle', .07, 900, 0, .4); },
  hold: () => { t2(220, .5, 'sine', .14, 330, 0, .5); chime([660, 880], .05, .05); },
  shout: () => { t2(150, .45, 'sawtooth', .13, 110, 0, .4); t2(225, .45, 'sawtooth', .08, 160, .02, .4); n2(.4, .15, 300, 900, .8); },
  flag: () => { n2(.35, .14, 800, 1800, 1.2); chime([523, 659, 784], .08, .05, .06); },
  // 바람술사: 바람·번개
  gust: () => { n2(.45, .32, 300, 2400, .8, 0, .3); },
  twister: () => { n2(.9, .3, 200, 1600, .6, 0, .4); n2(.9, .15, 1600, 300, 1.5, .1, .3); },
  bolt: () => { n2(.08, .45, 4000, 1500, 2); t2(1800, .12, 'square', .08, 200, 0, .3); boom(.18, .04); },
  chain: () => { for (let i = 0; i < 3; i++) { n2(.07, .35, 3500, 1200, 2, i * .07); t2(1500 - i * 200, .08, 'square', .05, 300, i * .07); } },
  cloud: () => { n2(.7, .18, 500, 900, .5, 0, .4); chime([392, 494], .05, .1); },
  mist: () => { n2(1, .16, 300, 700, .4, 0, .5); },
  // 떠돌이 검객: 빠르고 날카로움
  slash3: () => { for (let i = 0; i < 3; i++) swish(.26, 700 + i * 200, 3600, i * .09); },
  whirl: () => { n2(.55, .3, 500, 2800, 1, 0, .2); n2(.55, .2, 2800, 600, 1.5, .15, .2); },
  dashcut: () => { n2(.18, .3, 2000, 600, 1); swish(.34, 900, 4200, .12); t2(2200, .2, 'triangle', .06, 1400, .14, .4); },
  parry: () => { t2(1800, .35, 'triangle', .12, 1500, 0, .5); t2(2700, .3, 'sine', .06, null, .01, .5); },
  mark: () => { t2(880, .3, 'sine', .1, 1760, 0, .4); n2(.2, .1, 2000, 4000, 2); },
  shadow: () => { n2(.4, .2, 1200, 300, 1, 0, .3); t2(300, .4, 'sine', .08, 150, 0, .4); },
  // 덫사냥꾼: 활·덫
  pshot: () => { t2(160, .1, 'triangle', .12, 600); n2(.18, .22, 1800, 3800, 2); },
  rain: () => { for (let i = 0; i < 5; i++) n2(.12, .14, 2500 + Math.random() * 1500, 1200, 2, i * .06); },
  trap: () => { t2(500, .08, 'square', .08, 900); t2(1200, .1, 'square', .06, 700, .06); },
  net: () => { n2(.35, .22, 900, 400, .8); t2(260, .2, 'triangle', .08, 180, .05); },
  roll: () => { n2(.3, .24, 400, 1400, .8); },
  hawk: () => { t2(1800, .3, 'sine', .08, 2600, 0, .4); t2(2600, .25, 'sine', .06, 1900, .12, .4); n2(.3, .14, 1200, 3000, 1.2); },
  // 종지기: 종·울림
  toll: () => { t2(330, 1.4, 'sine', .16, 326, 0, .6); t2(660, 1, 'sine', .07, 655, 0, .6); t2(990, .8, 'triangle', .04, null, 0, .6); },
  wave: () => { t2(220, .6, 'sine', .14, 440, 0, .5); n2(.5, .14, 400, 1600, 1); },
  echo: () => { for (let i = 0; i < 3; i++) t2(880, .4, 'sine', .08 / (i + 1), 870, i * .14, .5); },
  resound: () => { chime([523, 784, 1046, 1318], .08, 0, .07); boom(.15, .1); },
  clang: () => { t2(1500, .5, 'square', .06, 1400, 0, .5); t2(2250, .4, 'triangle', .07, null, 0, .5); n2(.1, .25, 3000, 2000, 3); },
  dome: () => { t2(262, 1.2, 'sine', .12, 264, 0, .6); t2(392, 1.2, 'sine', .08, null, .05, .6); t2(523, 1.2, 'sine', .06, null, .1, .6); },
  /* 셋째 스킬 15개 */
  thspear: () => { swish(.3, 600, 3000); n2(.1, .3, 3800, 1400, 2, .9); boom(.2, .95); },
  shsurf: () => { n2(.5, .26, 300, 1200, .7, 0, .2); t2(1200, .2, 'triangle', .05, 800, .05, .4); },
  rampart: () => { n2(.8, .26, 250, 1400, .6, 0, .4); t2(180, .4, 'sawtooth', .07, 140, 0, .4); },
  updraft: () => { n2(.7, .3, 300, 3200, .9, .2, .4); t2(300, .5, 'sine', .08, 900, .25, .4); },
  orbs: () => { for (let i = 0; i < 3; i++) t2(1200 + i * 300, .3, 'square', .04, 600, i * .08, .4); n2(.3, .12, 3000, 1500, 2); },
  cloudstep: () => { n2(.4, .22, 600, 2200, .7, 0, .4); chime([784, 988], .05, .3); },
  upcut: () => { swish(.32, 500, 4200); t2(400, .25, 'triangle', .06, 900, .03); },
  kick: () => { n2(.1, .2, 2000, 600, 1); boom(.28, .05); },
  tether: () => { for (let i = 0; i < 4; i++) t2(600 - i * 60, .12, 'square', .04, 400, i * .05); n2(.3, .12, 600, 300, .8, 0, .3); },
  hook: () => { t2(160, .1, 'triangle', .12, 600); n2(.35, .18, 1500, 500, 1.2, .05); },
  spring: () => { t2(300, .3, 'sine', .1, 1200); t2(1200, .12, 'square', .04, 600, .05); },
  lure: () => { n2(.25, .18, 700, 300, .8); t2(220, .25, 'triangle', .07, 160, .05); },
  pullbell: () => { t2(660, .8, 'sine', .12, 330, 0, .6); t2(990, .6, 'sine', .05, 495, 0, .6); n2(.6, .12, 1600, 300, .8, 0, .3); },
  eleap: () => { for (let i = 0; i < 2; i++) t2(880, .35, 'sine', .08 / (i + 1), 1320, i * .1, .5); n2(.2, .14, 800, 2400, 1); },
  stake: () => { t2(1100, .6, 'square', .05, 1080, 0, .5); boom(.18); }
};
// 갈래 소리: 첫째 갈래는 낮고 묵직하게(+쿵), 둘째 갈래는 높고 맑게(+반짝), 둘째 줄 갈래는 바람 꼬리
const FKC = [['#ffb070', '#ff8a4a'], ['#8ff0ff', '#c8a0ff']];
function forkOf(id) { const P = G && G.P; if (!P) return [null, null]; const s = skFind(P, id), lv = s ? skLv(P, s) : 0; return [(P.sk[id] || 0) >= 5 && P.fork ? P.fork[id] : null, typeof f2Of === 'function' ? f2Of(P, id) : null]; }
let SKV = {};
function skSfx(id) { const f = SKSFX[id]; if (!f || !A.ctx || A.muted) return !!f;
  const [fk, f2] = forkOf(id), n = SKV[id] = ((SKV[id] || 0) + 1) % 3; // 세 번 번갈아: 조금 낮게 · 그대로 · 조금 높게
  try { abus(); SPM = [.94, 1, 1.06][n] * (fk === 0 ? .86 : fk === 1 ? 1.14 : 1); f();
    SPM = 1; if (fk === 0) { t2(95, .3, 'sine', .16, 45, .04, .3); n2(.2, .12, 500, 120, .7, .04, .2, 'lowpass'); } else if (fk === 1) chime([1318, 1760, 2349], .035, .05, .04);
    if (f2 != null) n2(.3, .1, f2 ? 2400 : 700, f2 ? 5200 : 1600, 1.5, .08, .4); } catch (e) {} SPM = 1; return true; }
// 궁극기: 올라가는 소리(0.4초) → 직업 소리
function ultSfx(cls) { if (!A.ctx || A.muted) return; abus(); n2(.45, .25, 300, 4000, 1.2, 0, .3); t2(220, .45, 'sawtooth', .07, 880, 0, .3);
  const d = .42; if (cls === 'warden') boom(.6, d); else if (cls === 'windcaller') { n2(1.4, .35, 200, 1800, .6, d, .5); boom(.3, d); } else if (cls === 'ringer') { chime([262, 392, 523, 784, 1046], .12, d, .05); boom(.3, d); }
  else if (cls === 'trapper') { for (let i = 0; i < 6; i++) n2(.12, .18, 3000, 1200, 2, d + i * .05); boom(.3, d + .1); } else { for (let i = 0; i < 4; i++) swish(.3, 800, 4200, d + i * .06); boom(.3, d + .2); } }
// 맞는 소리: 같은 소리가 겹쳐 시끄럽지 않게 50ms에 3번까지, 높낮이 조금씩
let HITQ = [], CMB = { n: 0, t: -9 };
// 적 재질: 털 뭉치는 퍽, 꼬투리·씨앗은 아삭, 새는 깃털 퍼덕, 쇠·나무 몸은 땡/텅
const MAT = { fluff: 'soft', mudfluff: 'soft', rustfluff: 'soft', saltfluff: 'soft', fluffking: 'soft', seed: 'plant', bogpod: 'plant', boltpod: 'plant', barnpod: 'plant', keeper: 'plant', barnkeeper: 'plant',
  bird: 'bird', gull: 'bird', heron: 'bird', heronling: 'bird', rustcrow: 'bird', cogkeeper: 'metal', rustship: 'metal', crab: 'metal', shellsnail: 'wood', sailray: 'bird', creaker: 'wood', scarecrow: 'wood' };
const HITS = {
  soft: [p => { n2(.09, .3, 500 * p, 160 * p, .9, 0, 0, 'lowpass'); t2(130 * p, .1, 'sine', .16, 70 * p); }, p => { n2(.11, .26, 700 * p, 220 * p, .8, 0, 0, 'lowpass'); t2(110 * p, .12, 'sine', .14, 60 * p); }, p => { n2(.08, .3, 420 * p, 140 * p, 1, 0, 0, 'lowpass'); t2(150 * p, .08, 'triangle', .1, 80 * p); }],
  plant: [p => { n2(.06, .3, 2600 * p, 900 * p, 2.2); t2(240 * p, .07, 'square', .05, 120 * p); }, p => { n2(.05, .28, 3200 * p, 1400 * p, 2.6); n2(.08, .16, 800 * p, 300 * p, 1, .02); }, p => { n2(.07, .3, 2200 * p, 700 * p, 2); t2(200 * p, .06, 'triangle', .1, 100 * p); }],
  bird: [p => { n2(.12, .22, 1400 * p, 3800 * p, 1.2); t2(160 * p, .07, 'triangle', .12, 90 * p); }, p => { n2(.1, .2, 1800 * p, 4200 * p, 1.4); n2(.06, .18, 600 * p, 300 * p, 1, .03); }, p => { n2(.14, .2, 1200 * p, 3400 * p, 1); t2(180 * p, .06, 'sine', .12, 100 * p); }],
  metal: [p => { t2(1250 * p, .28, 'square', .045, 1190 * p, 0, .3); t2(1870 * p, .22, 'triangle', .06, null, 0, .3); n2(.05, .25, 3500 * p, 2000 * p, 3); }, p => { t2(980 * p, .3, 'square', .04, 940 * p, 0, .3); t2(2450 * p, .18, 'sine', .05, null, 0, .3); n2(.05, .22, 3000 * p, 1800 * p, 3); }, p => { t2(1500 * p, .24, 'triangle', .07, 1420 * p, 0, .3); n2(.06, .24, 4000 * p, 2200 * p, 2.5); }],
  wood: [p => { t2(320 * p, .12, 'triangle', .16, 220 * p); n2(.06, .2, 1300 * p, 700 * p, 2); }, p => { t2(260 * p, .14, 'triangle', .15, 180 * p); n2(.07, .18, 1100 * p, 600 * p, 2); }, p => { t2(380 * p, .1, 'square', .05, 260 * p); t2(190 * p, .12, 'triangle', .13, 140 * p); }],
  flesh: [p => { n2(.07, .28, 900 * p, 400 * p, 1.4); t2(170 * p, .09, 'triangle', .14, 80 * p); }, p => { n2(.08, .26, 1100 * p, 450 * p, 1.2); t2(150 * p, .1, 'sine', .15, 75 * p); }, p => { n2(.06, .3, 800 * p, 350 * p, 1.6); t2(190 * p, .08, 'triangle', .12, 90 * p); }] };
let HITV = 0;
function hitSfx(crit, m) { const c = A.ctx; if (!c || A.muted) return; const now = c.currentTime;
  if (G && G.t - CMB.t < 1.4) CMB.n++; else CMB.n = 1; if (G) CMB.t = G.t;
  if (G && CMB.n % 10 === 0) comboPop(CMB.n);
  HITQ = HITQ.filter(t => now - t < .05); if (HITQ.length >= 3) return; HITQ.push(now);
  const L = HITS[MAT[m && m.D && m.D.spr] || 'flesh'], p = (.9 + Math.random() * .2) * (1 + Math.min(CMB.n, 30) * .012); HITV = (HITV + 1 + (Math.random() < .5 ? 1 : 0)) % 3; L[HITV](p); rsx(RSX_MAT[MAT[m && m.D && m.D.spr] || 'flesh'] || 'flesh', crit ? .5 : .34, p * (.95 + Math.random() * .1));
  if (crit) { rsx('crit', .3, 1 + Math.random() * .1); t2(2400, .3, 'triangle', .07, 1700, .01, .45); t2(3600, .2, 'sine', .04, null, .02, .45); n2(.14, .32, 4200, 1200, 1.8); t2(80, .18, 'sine', .2, 40, 0, .2); } }
// 10연타마다: 맑은 소리 + 글씨
function comboPop(n) { const P = G.P, k = Math.min(4, n / 10 | 0); chime([784, 988, 1175, 1568].slice(0, 1 + k).map(f => f * (1 + k * .05)), .06, 0, .05);
  G.txt.push({ x: P.x, y: P.y, z: 2.4, t: 0, s: n + '연타!', pop: 1, c: ['#ffe08a', '#ffc04a', '#ff9a4a', '#ff6a8a', '#d08aff'][k], big: 1 }); }
let KILLT = 0;
function killSfx(big) { const c = A.ctx; if (!c || A.muted || c.currentTime - KILLT < .06) return; KILLT = c.currentTime; rsx('kill', big ? .55 : .38, big ? .8 : 1 + Math.random() * .15); abus(); const kv = Math.random() * 3 | 0; if (kv === 0) t2(600 + Math.random() * 120, .14, 'triangle', .08, 1200, 0, .2); else if (kv === 1) { t2(520, .1, 'sine', .08, 1040, 0, .2); t2(780, .12, 'sine', .05, 1560, .04, .2); } else n2(.16, .12, 1800, 5000, 2, 0, .2); n2(.18, .14 * big, 1400, 500, 1); if (big >= 1.6) boom(.25 * big / 2); }
// 궁극기 화면 효과: 가장자리 집중선 + 직업 색 테두리 (1.2초)
function ultScreen(cls) { G.ultS = { t: 0, c: CLASSES[cls] && /^#[0-9a-f]{6}$/i.test(CLASSES[cls].col) ? CLASSES[cls].col : '#ffd166' }; }
function drawUltScreen(cw, ch) { const U = G.ultS; if (!U) return; U.t += 1 / 60; if (U.t > 1.2) { G.ultS = null; return; } const k = U.t / 1.2, a = (1 - k) * Math.min(1, U.t * 8);
  x.save(); const R = Math.hypot(cw, ch) / 2, cx = cw / 2, cy = ch / 2; const g = x.createRadialGradient(cx, cy, R * .45, cx, cy, R); g.addColorStop(0, U.c + '00'); g.addColorStop(1, U.c + 'aa'); x.globalAlpha = a * .8; x.fillStyle = g; x.fillRect(0, 0, cw, ch);
  x.globalAlpha = a * .55; x.strokeStyle = '#fff'; for (let i = 0; i < 46; i++) { const an = i / 46 * TAU + hsh(i, Math.floor(U.t * 20)) * .1, r0 = R * (.62 + hsh(i, 3) * .2), r1 = R * 1.05; x.lineWidth = 1 + hsh(i, 7) * 2.5; x.beginPath(); x.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); x.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); x.stroke(); }
  x.restore(); }


/* =================== 화면(DOM)·입력·소리 =================== */
let panel, raf = 0, last = 0, acc = 0, PANEL = null, SEL = null, SHOP = null;
const TOUCH = { on: false, pad: null, held: {} }, KEYS = {};
function css() {
  const st = document.createElement('style');
  st.textContent = '.sk-ov [hidden]{display:none!important}.sk-ov{position:fixed;inset:0;z-index:9999;background:#9cc8e8;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;font-family:system-ui,-apple-system,"Noto Sans KR",sans-serif;color:#3a2e22}.sk-ov canvas{box-shadow:none!important}.sk-ov>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'
    + '.sk-pn{position:absolute;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;background:rgba(40,52,64,.45);padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) 8px max(8px,env(safe-area-inset-left))}'
    + '@keyframes skPop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}.sk-bx.sk-more::after{content:attr(data-more);position:sticky;bottom:-12px;display:block;text-align:center;font:800 11px system-ui;color:#fff;background:linear-gradient(rgba(184,154,106,0),#b89a6a 70%);padding:12px 0 4px;margin:0 -14px -12px;pointer-events:none}.sk-mg{display:grid;grid-template-columns:1fr 1fr;gap:4px}.sk-mg .sk-b{margin:0;width:100%}'
    + '.sk-bx{background:linear-gradient(#fbf6ea,#efe5d0);border:2px solid #b89a6a;border-radius:16px;box-shadow:0 10px 40px rgba(30,20,10,.35),inset 0 0 0 3px #fffaf0;max-width:min(860px,100%);max-height:100%;width:100%;overflow:auto;padding:12px 14px;position:relative}'
    + '.sk-bx h3{margin:0 0 8px;font-size:17px;color:#5a3e22}.sk-bx h4{margin:10px 0 6px;font-size:13px;color:#7a5a32}.sk-x{position:sticky;top:0;float:right;border:0;background:#c8a06a;color:#fff;border-radius:10px;width:32px;height:32px;font-size:16px;cursor:pointer;z-index:2}'
    + '.sk-kit{background:#fff6e2;border:1px solid #e2c99a;border-radius:10px;padding:6px 8px;margin:4px 0;font-size:12.5px;line-height:1.45}.sk-kit .sk-b{margin:0 6px 2px 0}.sk-kit .m{color:#7a6448}.sk-afk{display:flex;flex-wrap:wrap;gap:2px;margin-top:4px}.sk-afk .sk-b{font-size:11.5px;padding:5px 8px;margin:0}.sk-afk .sk-b.p{background:#ffe9b0;border-color:#d4a020}.sk-b{border:1.5px solid #b89a6a;background:#fffaf0;color:#5a3e22;border-radius:10px;padding:7px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;margin:3px}.sk-b.p{background:#4f9fc8;border-color:#3a7fa8;color:#fff}.sk-b.g{background:#7ab85a;border-color:#5a9a3a;color:#fff}.sk-b:disabled{opacity:.45;cursor:default}'
    + '.sk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:5px}.sk-c{aspect-ratio:1;border-radius:9px;background:#e6dac0;border:1.5px solid #c8b088;position:relative;cursor:pointer;display:flex;align-items:center;justify-content:center}.sk-c canvas{width:84%;height:84%}.sk-c.on{outline:3px solid #4f9fc8}.sk-c i{position:absolute;right:2px;bottom:0;font-style:normal;font-size:10px;font-weight:800;color:#5a3e22;text-shadow:0 0 2px #fff}.sk-c b{position:absolute;left:3px;top:1px;font-size:10px;color:#a88a5a}.sk-c.r1{border-color:#3a8ae8;background:#dcebfb;box-shadow:inset 0 0 0 1px #6ab4ff}.sk-c.r2{border-color:#d8a800;background:#fbf0c8;box-shadow:inset 0 0 0 1px #ffd23a,0 0 6px #ffd23a88}.sk-c.r3{border-color:#e8661a;background:#fde0c8;box-shadow:inset 0 0 0 1px #ff8a3a,0 0 8px #ff8a3aaa}.sk-c.r4{border-color:#28b04a;background:#dcf6e0;box-shadow:inset 0 0 0 1px #5ee07a,0 0 8px #5ee07aaa}.sk-c.cu{box-shadow:inset 0 0 0 2px #a83a3a}'
    + '.sk-eq{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px}@media (max-width:520px){.sk-eq{grid-template-columns:repeat(5,minmax(0,1fr))}}'
    + '.sk-fit{display:flex;flex-direction:column;overflow:hidden}.sk-cm::after{content:attr(data-more);position:sticky;bottom:-1px;display:block;text-align:center;font:800 11px system-ui;color:#f2cf86;background:linear-gradient(rgba(27,21,16,0),rgba(27,21,16,.95) 65%);padding:14px 0 3px;margin-top:-10px;pointer-events:none;z-index:2}.sk-fit>.sk-two{flex:1;min-height:0}.sk-fit>.sk-two>div{overflow:auto;min-height:0;overscroll-behavior:contain}.sk-cmp{display:grid;grid-template-columns:1fr 1fr;gap:6px;align-items:start}.sk-cmp .sk-card{font-size:11.5px;line-height:1.4;padding:6px 8px}.sk-cmp .sk-card .n{font-size:13px}.sk-cmp>div>.m{font-size:10.5px;color:#8a7458;margin:0 0 2px}.sk-acts{display:flex;flex-wrap:wrap;margin:-3px -3px 4px}.sk-fit>.sk-x{position:absolute;top:8px;right:8px}.sk-fit>h3{padding-right:40px}.sk-stg{display:grid;grid-template-columns:1fr 1fr;column-gap:10px}.sk-stg .sk-b{padding:3px 9px}'
    + '.sk-skw{grid-template-columns:3fr 2fr}.sk-skw .sk-sk{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.sk-skw .sk-br{padding:4px}.sk-skw .sk-s{padding:3px 4px;gap:5px;align-items:center}.sk-skw .sk-s canvas{width:32px;height:32px}.sk-skw .sk-s .f{font-size:11px;line-height:1.3}.sk-skw .sk-s b{font-size:12px}.sk-ult{margin-top:6px;border:1.5px solid #e8b05a;background:#fff6e4;border-radius:10px;padding:5px 8px;font-size:11.5px;line-height:1.4}.sk-skd .sk-card{font-size:12px;line-height:1.45}.sk-skd .sk-b.fk{display:block;width:calc(100% - 6px);text-align:left;font-size:11.5px;font-weight:600;padding:5px 8px}.sk-f2{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;width:calc(100% - 6px);margin:0 0 3px}.sk-skd .sk-f2 .sk-b.fk{width:auto;margin:0;font-size:10.5px;line-height:1.25;padding:4px 5px}.sk-skd h4{margin:6px 0 2px}'
    + '@media (max-height:560px){.sk-fit .sk-two{grid-template-columns:1.45fr 1fr}.sk-eq .sk-c{aspect-ratio:1.2}.sk-bx.sk-title .t{font-size:24px;margin:0}.sk-bx.sk-title .s{margin-bottom:4px}.sk-bx.sk-title>p:first-of-type{display:none}.sk-bx.sk-title .sk-cl canvas{width:62px;height:66px}.sk-bx.sk-title .sk-cl{padding:3px 2px}.sk-bx.sk-title .sk-cdesc{margin:4px 0}.sk-bx{padding:8px 10px}.sk-bx h3{font-size:15px;margin:0 0 4px}.sk-bx h4{margin:4px 0 3px;font-size:12px}.sk-x{width:28px;height:28px}.sk-two{gap:8px}.sk-fit .sk-grid{grid-template-columns:repeat(10,minmax(0,1fr));gap:3px}.sk-fit .sk-eq{gap:3px}.sk-c b{font-size:8.5px}.sk-c{border-radius:7px}.sk-b{padding:5px 9px;font-size:12px;margin:2px}.sk-card{font-size:11.5px;line-height:1.4;padding:6px 8px}.sk-card .n{font-size:13.5px}.sk-row{padding:2px 0;font-size:12px}.sk-hd{display:none}.sk-skw .sk-s canvas{width:28px;height:28px}.sk-skw .sk-s b{white-space:nowrap;font-size:11.5px}.sk-skw .sk-s .f{min-width:0;overflow:hidden}'
    + '.sk-fit .sk-doll{grid-template-columns:86px minmax(90px,1fr) 86px;padding:5px}.sk-fit .sk-doll .cl{display:grid;grid-template-columns:1fr 1fr;gap:3px}.sk-fit .sk-doll .bt{grid-template-columns:repeat(3,40px);gap:3px}.sk-fit .sk-doll .bd canvas{width:84px;height:90px}}'
    + '.sk-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media (max-width:640px){.sk-two{grid-template-columns:1fr}}'
    + '.sk-card{background:#fffaf0;border:1.5px solid #c8b088;border-radius:12px;padding:8px 10px;font-size:12.5px;line-height:1.55}.sk-card .n{font-size:15px;font-weight:800}.sk-card .m{color:#8a7458;font-size:11.5px}.sk-card .a{color:#3a7fa8}.sk-card .h{color:#9a7ad8}.sk-card .bad{color:#c84a3a}.sk-card .st{color:#7a5a32;font-style:italic;font-size:11.5px}'
    + '.sk-row{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px dashed #d8c8a8;font-size:13px}.sk-row .f{flex:1}.sk-row small{color:#8a7458}'
    + '.sk-talk .sk-npcf{float:left;width:64px;height:68px;margin:-2px 12px 4px -2px;border-radius:12px;background:radial-gradient(circle at 50% 40%,#fff6e0,#e8d6b0);box-shadow:0 1px 3px rgba(0,0,0,.18)}.sk-talk{max-width:640px;height:auto;flex:none}.sk-pn:has(.sk-talk){align-items:flex-end;background:rgba(40,52,64,.18)}.sk-talk p{font-size:14.5px;line-height:1.7;margin:6px 0}.sk-talk .who{font-weight:800;color:#7a5a32}'
    + '.sk-title{max-width:760px;text-align:center}.sk-title .t{font-size:34px;font-weight:900;letter-spacing:.06em;color:#3a5a7a;margin:6px 0 0;text-shadow:0 2px 0 #fff}.sk-title .s{color:#7a8aa0;font-size:12px;letter-spacing:.3em;margin-bottom:10px}'
    + '.sk-cls{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:10px 0 6px}.sk-cdesc{font-size:12.5px;color:#5a4a36;background:#fffaf0;border:1px dashed #c8b088;border-radius:10px;padding:6px 10px;margin:0 0 8px;line-height:1.6}.sk-cl{border:2px solid #c8b088;border-radius:14px;background:#fffaf0;padding:6px 2px;cursor:pointer;text-align:center}.sk-cl.on{border-color:#4f9fc8;box-shadow:0 0 0 3px #4f9fc844}.sk-cl canvas{width:84px;height:90px}.sk-cl b{display:block;font-size:14px;white-space:nowrap}.sk-cl small{display:block;font-size:11.5px;color:#7a6a58;line-height:1.5}'
    + '.sk-sk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}@media (max-width:640px){.sk-sk{grid-template-columns:1fr}}.sk-br{background:#fffaf0;border:1.5px solid #c8b088;border-radius:12px;padding:6px}.sk-br h4{margin:2px 0 6px;text-align:center}.sk-s{display:flex;gap:8px;align-items:flex-start;padding:5px;border-radius:9px;cursor:pointer}.sk-s.on{background:#e2f0f8}.sk-s canvas{width:42px;height:42px;flex:none}.sk-s .f{flex:1;font-size:12px;line-height:1.45}.sk-s b{font-size:13px}.sk-s .lk{opacity:.45}'
    + '.sk-doll{display:grid;grid-template-columns:54px minmax(120px,1fr) 54px;gap:6px;align-items:start;background:radial-gradient(circle at 50% 42%,#fffaf0,#e6d8bc);border:1.5px solid #c8b088;border-radius:14px;padding:8px}.sk-doll .cl{display:flex;flex-direction:column;gap:5px}.sk-doll .bd{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100%}.sk-doll .bd canvas{width:150px;height:160px;filter:drop-shadow(0 6px 4px rgba(60,40,20,.25))}.sk-doll .bd b{font-size:14px;color:#5a3e22}.sk-doll .bt{grid-column:1/4;display:grid;grid-template-columns:repeat(3,54px);justify-content:center;gap:6px}.sk-doll .sk-c b{font-size:9px}@media (max-height:520px){.sk-doll{grid-template-columns:44px minmax(100px,1fr) 44px;padding:6px}.sk-doll .cl{gap:3px}.sk-doll .bt{grid-template-columns:repeat(3,44px);gap:4px}.sk-doll .bd canvas{width:110px;height:118px}}'
    + '.sk-map canvas{width:100%;border-radius:12px;display:block;background:#bfe0f4}.sk-lg{display:flex;flex-wrap:wrap;gap:10px;font-size:11.5px;color:#7a6a58;margin-top:6px}.sk-lg i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:4px;vertical-align:-1px}'
    + '.sk-rot{position:absolute;inset:0;z-index:5;display:none;align-items:center;justify-content:center;text-align:center;color:#fff;font-size:20px;font-weight:800;background:#3a5a7af2;padding:20px}@media (orientation:portrait) and (pointer:coarse){.sk-ov.play .sk-rot{display:flex}}';
  st.textContent += '.sk-hexw{display:flex;justify-content:center}.sk-hex{position:relative;width:300px;height:300px;margin:4px auto;flex:none}.sk-hx{position:absolute;width:62px;height:54px;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);background:#d8c8a8;cursor:pointer;display:flex;align-items:center;justify-content:center}.sk-hx::before{content:"";position:absolute;inset:3px;clip-path:inherit;background:#efe4cc}.sk-hx.ctr::before{background:radial-gradient(#fff6d8,#ead6a8)}.sk-hx.ctr{background:#d8a84a}.sk-hx.on{background:#3a7fa8}.sk-hx.lk{background:#fff3c0}'
    + '.sk-gem{position:relative;width:30px;height:30px;transform:rotate(45deg);border-radius:6px;box-shadow:inset -4px -4px 0 rgba(0,0,0,.18),inset 3px 3px 0 rgba(255,255,255,.45),0 0 10px var(--g)}.sk-gem i{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;transform:rotate(-45deg);font-style:normal;font-size:11px;font-weight:900;color:#fff;text-shadow:0 1px 2px #0008}'
    + '.sk-tray{display:flex;flex-wrap:wrap;gap:6px;min-height:44px;padding:6px;border:1.5px dashed #c8b088;border-radius:12px;background:#f6eedc}.sk-tr{width:40px;height:40px;border-radius:9px;display:flex;align-items:center;justify-content:center;cursor:pointer;border:1.5px solid transparent}.sk-tr.on{border-color:#3a7fa8;background:#dff0fb}'
    + '.sk-c u{position:absolute;left:4px;right:4px;bottom:3px;height:3px;border-radius:2px;background:#d8c8e8;overflow:hidden;text-decoration:none}.sk-c u b{display:block;height:100%;background:#9a6ae8}.sk-c em{position:absolute;right:2px;top:0;font-style:normal;font-size:11px;color:#9a6ae8;text-shadow:0 0 3px #fff}'
    + '.sk-cxg{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:5px}.sk-cx{position:relative;background:#fffaf0;border:2px solid #d8c8a8;border-radius:10px;padding:4px 6px;font-size:11.5px;line-height:1.25}.sk-cx b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sk-cx i{font-style:normal;color:#8a7458;font-size:10.5px}.sk-cx s{position:absolute;right:4px;top:2px;text-decoration:none;color:#d8a020;font-size:11px}.sk-cx.no{opacity:.45}.sk-cx.me{border-color:#3a7fa8}.sk-tr{align-self:stretch;width:100%;box-sizing:border-box;padding:0 2px;display:flex;gap:4px;justify-content:center;margin:3px 0}.sk-tn{position:relative;flex:1;min-width:0;background:#fffaf0;border:2px solid #d8c8a8;border-radius:10px;padding:3px 4px;font-size:11px;line-height:1.2;text-align:center;cursor:pointer}.sk-tn b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px}.sk-tn i{font-style:normal;color:#8a7458;font-size:10.5px}.sk-tn.on{border-color:#3a7fa8;box-shadow:0 0 0 2px #7fd1ff}.sk-tn.lk{opacity:.5}.sk-tn.mx{background:#fff1c4;border-color:#d8a83a}.sk-tn.cap b{white-space:normal}.sk-tn.cap{margin:5px 2px 2px;background:#fff3da;border-color:#e0b060}.sk-tn.cap.mx{background:linear-gradient(#ffe9a8,#ffd166);border-color:#b0802a}.sk-c .lk{position:absolute;left:1px;top:-1px;font-size:10px;text-decoration:none;z-index:1}.sk-c .ua{position:absolute;right:1px;bottom:0;font-size:12px;font-weight:900;color:#1f9a36;text-decoration:none;z-index:1;text-shadow:0 0 3px #fff,0 0 3px #fff}.sk-c.nw>canvas{opacity:.38;filter:grayscale(.7)}.sk-c .nd{position:absolute;right:3px;top:3px;width:8px;height:8px;border-radius:50%;background:#ff5a4a;box-shadow:0 0 0 1.5px #fff;z-index:1}.sk-c.sv{border-color:#d0402a;box-shadow:0 0 0 2px #d0402a}.sk-c.sv::after{content:"✓";position:absolute;right:2px;top:-1px;font-size:13px;font-weight:900;color:#fff;background:#d0402a;border-radius:0 7px 0 7px;padding:0 3px;z-index:1}.sk-c.no{opacity:.35}'
    + '.sk-tame{height:7px;border-radius:4px;background:#e6dcf4;overflow:hidden;margin:3px 0}.sk-tame b{display:block;height:100%;background:linear-gradient(90deg,#b49aff,#7a4ae8)}';
  st.textContent += RPGCSS + RPGART + LOOTCSS;
  st.textContent += SK3CSS; /* 셋째 스킬: 휴대폰 스킬 창 갈래 칸을 두 줄로(스킬 | 트리 칸) */
  document.head.appendChild(st);
}
function mkDom() {
  css(); ov = document.createElement('div'); ov.className = 'sk-ov'; ov.hidden = true;
  cv = document.createElement('canvas'); x = cv.getContext('2d', { alpha: false }); ov.appendChild(cv);
  panel = document.createElement('div'); panel.className = 'sk-pn'; panel.hidden = true; ov.appendChild(panel);
  const rot = document.createElement('div'); rot.className = 'sk-rot'; rot.innerHTML = '📱↻<br>휴대폰을 가로로 돌려 주세요'; ov.appendChild(rot);
  document.body.appendChild(ov);
  addEventListener('resize', () => { if (!ov.hidden) layout(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && !PANEL) openPanel('menu'); if (document.hidden) { save(); cloudFlush(); } });
  input();
}
function layout() {
  const cw = ov.clientWidth || innerWidth, ch = ov.clientHeight || innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, OPT.q === 'lo' ? 1 : 2); if (cw * ch * dpr * dpr > 3.2e6) dpr = Math.sqrt(3.2e6 / (cw * ch));
  const Z = clamp(Math.min(ch / 350, cw / 740), .88, 1.5); // 폰 가로(412px)에서 약 1.18배 — 캐릭터가 무리에 묻히지 않게
  lay = { cw, ch, dpr, Z }; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); x.imageSmoothingQuality = 'high';
  TOUCH.on = matchMedia('(pointer:coarse)').matches || DEBUG && /touch/.test(location.hash);
  if (!TILES || TILES.S !== Z * dpr * 1.3) TILES = bakeTiles(Z * dpr * 1.3); /* 카메라 당김(4zf-zoom)에도 바닥이 흐리지 않게 */
}
const KM = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyZ: 'atk' }; /* 12/7: Z 누르고 있으면 가까운 적 공격 */
function inputVec() {
  let sx = 0, sy = 0; if (KEYS.l) sx--; if (KEYS.r) sx++; if (KEYS.u) sy--; if (KEYS.d) sy++;
  if (TOUCH.pad && (TOUCH.pad.dx || TOUCH.pad.dy)) { sx = TOUCH.pad.dx; sy = TOUCH.pad.dy; if (hyp(sx, sy) < .25) return [0, 0]; }
  if (PAD.dx || PAD.dy) { sx = PAD.dx; sy = PAD.dy; } // 게임패드 왼쪽 스틱
  if (!sx && !sy) return [0, 0]; // 마우스 이동은 P.path 로(누르고 있으면 계속 갱신)
  return scr2w(sx, sy);
}
const inputHeld = k => !!TOUCH.held[k] || (k === 'atk' && (MOUSE.atk || KEYS.atk));
const MOUSE = { x: 0, y: 0, down: 0, atk: 0 };
function mouseWorld() { const V = view(); return unIso((MOUSE.x - V.ox) / V.Z, (MOUSE.y - V.oy) / V.Z); }
function hitBtn(px, py) { for (const b of BTN) if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b; return null; }
const PKEY = { KeyI: 'inv', KeyC: 'char', KeyS: 'skill', KeyM: 'map', Tab: 'map', KeyJ: 'quest', KeyB: 'board', KeyK: 'codex' };
function press(k, down) {
  if (!G) return; const P = G.P;
  if (k === 'atk') { TOUCH.held.atk = down; if (down) { P.tgt = null; basicAttack(); } return; }
  if (!down) return;
  if (k[0] === 's' && k.length === 2) { P.aimLock = false; P.aim = null; castSkill(+k[1]); }
  else if (k === 'pot' || k === 'wpot') drink(k); else if (k === 'dodge') doDodge(); else if (k === 'use') interact();
  else if (['inv', 'char', 'skill', 'map', 'menu'].includes(k)) openPanel(k);
}
// 화면을 누른 곳: 사람·표지·끊긴 다리·떨어진 물건이면 그쪽으로 가서 쓰기, 아니면 그냥 이동
function clickWorld(px, py) {
  const P = G.P, Wd = G.Wd, V = view(), [wx, wy] = unIso((px - V.ox) / V.Z, (py - V.oy) / V.Z), Z = V.Z;
  const onScr = (ex, ey, h) => { const [sx, sy] = iso(ex, ey), X = V.ox + sx * Z, Y = V.oy + sy * Z; return Math.abs(px - X) < 20 * Z && py > Y - h * Z && py < Y + 8 * Z; };
  P.tgt = null; P.goal = null;
  for (const k in Wd.npcAt) { const [nx, ny] = Wd.npcAt[k]; if (onScr(nx, ny, 56)) { P.goal = { k: 'npc', id: k, x: nx, y: ny, r: 1.4 }; P.path = [nx + .6, ny + .6]; return; } }
  for (const w of Wd.wps) if (onScr(w.x, w.y, 60)) { if (w.on) P.goal = { k: 'wp', x: w.x, y: w.y, r: 1.3 }; P.path = [w.x + .5, w.y + .5]; return; }
  const d = G.drops.find(d => onScr(d.x, d.y, 30)); if (d) { P.path = [d.x, d.y]; return; }
  { const m = mobAt(wx, wy); if (m && !m.dead) { P.tgt = m; P.path = null; return; } } /* 12/7 디아블로 '엄마 테스트': 적을 왼쪽 클릭하면 다가가서 계속 공격 */
  const b = Wd.bridges[Wd.bq]; if (b.broken) for (const c of b.cells) { const cx = c % Wd.W + .5, cy = ((c / Wd.W) | 0) + .5; if (hyp(wx - cx, wy - cy) < 1.2) { P.goal = { k: 'bridge', x: cx, y: cy, r: 2.1 }; let best = null, bd = 1e9; for (const e of b.ends) { const ex = e % Wd.W + .5, ey = ((e / Wd.W) | 0) + .5, dd = hyp(ex - P.x, ey - P.y); if (dd < bd) { bd = dd; best = [ex, ey]; } } P.path = best || [cx, cy]; return; } }
  { const b2 = Wd.bridges[Wd.bq2]; if (b2 && b2.broken) for (const c of b2.cells) { const cx = c % Wd.W + .5, cy = ((c / Wd.W) | 0) + .5; if (hyp(wx - cx, wy - cy) < 1.2) { let best = null, bd = 1e9; for (const e of b2.ends) { const ex = e % Wd.W + .5, ey = ((e / Wd.W) | 0) + .5, dd = hyp(ex - P.x, ey - P.y); if (dd < bd) { bd = dd; best = [ex, ey]; } } P.path = best || [cx, cy]; return; } } }
  P.path = [wx, wy];
}
function input() {
  optInit(); padInit();
  addEventListener('keydown', e => {
    if (ov.hidden) return; if (e.target && /^(TEXTAREA|INPUT)$/.test(e.target.tagName)) { if (e.code === 'Escape') closePanel(); return; } if (KM[e.code]) { KEYS[KM[e.code]] = 1; e.preventDefault(); }
    if (e.code === 'Tab') e.preventDefault(); if (e.repeat) return; const c = e.code;
    if (c === 'Escape') { if (PANEL) { if (PANEL !== 'title') closePanel(); } else openPanel('menu'); return; }
    if (PANEL) { if (PANEL === 'title') return; if (PKEY[c]) { if (PANEL === PKEY[c]) closePanel(); else { SEL = null; SHOP = null; openPanel(PKEY[c]); } } return; }
    if (!G) return;
    if (/^Digit[1-4]$/.test(c)) { G.P.aimLock = !!MOUSE.in; if (MOUSE.in) { const [wx, wy] = mouseWorld(), dx = wx - G.P.x, dy = wy - G.P.y, d = hyp(dx, dy) || 1; G.P.aim = [dx / d, dy / d]; G.P.dir = w2dir(dx, dy); } castSkill(+c[5] - 1); }
    else if (c === 'Space') { doDodge(); e.preventDefault(); } else if (c === 'KeyQ') drink('pot'); else if (c === 'KeyR') drink('wpot'); else if (c === 'KeyF' || c === 'KeyE') interact();
    else if (PKEY[c]) openPanel(PKEY[c]);
  });
  addEventListener('keyup', e => { if (KM[e.code]) KEYS[KM[e.code]] = 0; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    if (!G || PANEL) return; const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; const b = hitBtn(px, py);
    if (e.pointerType === 'touch' || TOUCH.on && e.pointerType !== 'mouse') { TOUCH.on = true; if (b) { press(b.k, 1); TOUCH.ids = TOUCH.ids || {}; TOUCH.ids[e.pointerId] = b.k; return; }
      if (px < lay.cw * .45) { TOUCH.pad = { id: e.pointerId, x0: px, y0: py, dx: 0, dy: 0 }; } else clickWorld(px, py); return; }
    if (b) { press(b.k, 1); return; }
    MOUSE.x = px; MOUSE.y = py; MOUSE.in = 1;
    if (e.button === 2 || e.button === 0 && e.shiftKey) { MOUSE.atk = 1; return; } /* Shift+왼쪽 클릭 = 제자리 공격 */
    if (e.button === 0) { MOUSE.down = 1; clickWorld(px, py); }
  });
  addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    if (TOUCH.pad && e.pointerId === TOUCH.pad.id) { const dx = px - TOUCH.pad.x0, dy = py - TOUCH.pad.y0, d = hyp(dx, dy), m = Math.min(1, d / 44); TOUCH.pad.dx = d ? dx / d * m : 0; TOUCH.pad.dy = d ? dy / d * m : 0; return; }
    if (e.pointerType !== 'mouse') return;
    MOUSE.x = px; MOUSE.y = py; MOUSE.in = 1; MOUSE.down = e.buttons & 1 ? MOUSE.down : 0; MOUSE.atk = e.buttons & 2 || e.buttons & 1 && e.shiftKey && MOUSE.atk ? 1 : 0;
    if (MOUSE.down && G && !PANEL) { const P = G.P; if (!P.goal && !P.tgt) { const [wx, wy] = mouseWorld(); P.path = [wx, wy]; } } });
  setInterval(() => { if (MOUSE.down && G && !PANEL && !G.P.goal && !TOUCH.on) { const [wx, wy] = mouseWorld(); G.P.path = [wx, wy]; } }, 120); // 누른 채 가만히 있어도 계속 따라감
  const up = e => { if (TOUCH.pad && e.pointerId === TOUCH.pad.id) TOUCH.pad = null; if (TOUCH.ids && TOUCH.ids[e.pointerId]) { press(TOUCH.ids[e.pointerId], 0); delete TOUCH.ids[e.pointerId]; }
    if (e.pointerType === 'mouse') { MOUSE.down = e.buttons & 1 ? MOUSE.down : 0; MOUSE.atk = e.buttons & 2 || e.buttons & 1 && e.shiftKey && MOUSE.atk ? 1 : 0; } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('blur', () => { MOUSE.down = 0; MOUSE.atk = 0; for (const k in KEYS) KEYS[k] = 0; });
}
function mobAt(wx, wy) { let b = null, bd = .9; for (const m of G.mobs) { if (m.dead) continue; const d = hyp(m.x - wx + .3, m.y - wy + .3); if (d < bd + m.r) { bd = d; b = m; } } return b; }

/* ---------- 소리(코드로 합성) ---------- */
const A = { ctx: null, muted: false };
function audioInit() { try { A.muted = localStorage.getItem('sky_mute') === '1'; } catch (e) {} if (A.ctx) { A.ctx.resume(); return; } try { A.ctx = new (window.AudioContext || window.webkitAudioContext)(); A.root = A.ctx.createGain(); A.root.connect(A.ctx.destination); A.mus = A.ctx.createGain(); A.mus.connect(A.root); A.master = A.ctx.createGain(); A.master.connect(A.root); optAudio(); wind(); } catch (e) {} }
function tone(f, d, type, v, f2, delay) { const c = A.ctx; if (!c || A.muted) return; const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v || .2, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(A.master); o.start(t); o.stop(t + d + .02); }
function noise(d, v, fq, q, delay) { const c = A.ctx; if (!c || A.muted) return; const t = c.currentTime + (delay || 0), n = c.sampleRate * d, b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fq || 1200; f.Q.value = q || 1; const g = c.createGain(); g.gain.setValueAtTime(v || .2, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f); f.connect(g); g.connect(A.master); s.start(t); }
function sfx(k) {
  if (!A.ctx || A.muted) return;
  switch (k) {
    case 'hit': noise(.08, .3, 900, 1.5); tone(180, .08, 'triangle', .15, 90); break; case 'crit': noise(.12, .4, 1400, 1); tone(320, .12, 'square', .1, 120); break;
    case 'hurt': tone(220, .15, 'sawtooth', .12, 110); break; case 'block': tone(900, .08, 'square', .08, 600); break;
    case 'coin': tone(1320, .08, 'triangle', .12); tone(1760, .12, 'triangle', .1, null, .06); break; case 'pick': tone(660, .08, 'triangle', .12, 990); break;
    case 'lvl': [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'triangle', .15, null, i * .09)); break;
    case 'dodge': noise(.25, .25, 700, .7); break; case 'shoot': noise(.14, .18, 1600, 2); break;
    case 'line': case 'nova': noise(.16, .3, 1100, 1.2); break; case 'cone': noise(.3, .35, 600, .6); break; case 'buff': case 'shield': tone(392, .4, 'sine', .14, 523); break;
    case 'shout': tone(160, .35, 'sawtooth', .12, 120); break; case 'flag': tone(523, .3, 'triangle', .12, 659); break; case 'twister': case 'gust': noise(.6, .3, 500, .5); break;
    case 'bolt': case 'chain': noise(.12, .35, 3000, 2); tone(1200, .1, 'square', .06, 300); break; case 'mist': noise(.8, .15, 400, .4); break;
    case 'slam': tone(70, .4, 'sine', .4, 40); noise(.3, .3, 300, .7); rsx('boss', .5, .9 + Math.random() * .15); break; case 'die': tone(330, .8, 'triangle', .15, 110); break; case 'fall': tone(700, .5, 'sine', .12, 120); break;
    case 'bell': tone(660, .9, 'sine', .12, 640); tone(1320, .6, 'sine', .05, 1300); tone(990, .7, 'triangle', .04); break;
    case 'no': tone(200, .1, 'square', .06); break; case 'drink': tone(520, .15, 'sine', .12, 780); break;
    case 'ench': tone(880, .3, 'triangle', .14, 1320); break; case 'fail': tone(300, .4, 'sawtooth', .1, 120); break;
  }
}
function wind() { // 잔잔한 바람 + 가끔 피리 소리
  const c = A.ctx, n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * .995 + (Math.random() * 2 - 1) * .02; d[i] = l; }
  const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = c.createGain(); g.gain.value = .5; s.connect(f); f.connect(g); g.connect(A.mus || A.master); s.start();
  const sc = [392, 440, 523, 587, 659, 784]; setInterval(() => { if (!G || PANEL || ov.hidden || ambOn() || Math.random() < .5) return; const f0 = pick(sc); tone(f0, 1.6, 'sine', .035); if (Math.random() < .5) tone(pick(sc) / 2, 2.2, 'triangle', .025, null, .4); }, 2600);
}

/* ---------- 창(패널) ---------- */
function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function closePanel() { PANEL = null; SEL = null; SHOP = null; SALV = null; SALVC = 0; panel.hidden = true; panel.innerHTML = ''; last = performance.now(); chipHide(); if (G) { calc(G.P); save(); } }
function openPanel(k, arg) { PANEL = k; panel.hidden = false; SEL = arg != null && k !== 'talk' ? SEL : SEL; render(arg); chipHide(); }
function iconCanvas(it, s) { const c = document.createElement('canvas'), d = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = s * d; const g = c.getContext('2d'); g.scale(d, d); drawIcon(it, 0, 0, s, g); return c; }
function tameBar(it) { if (!it || it.g || !it.hid || !it.id) return ''; return it.tame >= TAME_N ? '<em>✦</em>' : `<u><b style="width:${Math.round((it.tame || 0) / TAME_N * 100)}%"></b></u>`; }
function cell(it, k, extra) { const up = it && !it.g && k[0] !== 'e' && G && G.P && !SALV ? gearUp(G.P, it) : 0, r = (it && !it.g ? ' r' + it.r : '') + (up === 1 ? ' up' : up === -1 ? ' nw' : ''), sv = SALV && PANEL === 'inv' && k[0] === 'i' && it ? (SALV.has(it.uid) ? ' sv' : salvOk(it) ? '' : ' no') : ''; return `<div class="sk-c${r}${it && it.st === -1 && it.id ? ' cu' : ''}${SEL === k && !sv ? ' on' : ''}${sv}" data-c="${k}">${extra || ''}${it && it.lk ? '<s class="lk">🔒</s>' : ''}${up === 1 ? '<s class="ua">▲</s>' : ''}${it && it.nw && k[0] === 'i' ? '<s class="nd"></s>' : ''}${it ? '<span data-ic="' + k + '"></span>' : ''}${tameBar(it)}${it && it.n > 1 ? '<i>' + it.n + '</i>' : it && it.en ? '<i>+' + it.en + '</i>' : ''}</div>`; }
function fillIcons(map) { panel.querySelectorAll('[data-ic]').forEach(el => { const it = map(el.dataset.ic); if (!it) return; const sz = +el.dataset.sz || 48, c = iconCanvas(it, sz); if (el.dataset.sz) c.style.width = c.style.height = sz + 'px'; el.replaceWith(c); }); }
function itemCard(it, P, cmp) {
  if (!it) return ''; const b = it.g ? null : BASE[it.b], L = [];
  L.push(`<div class="n" style="color:${it.g ? '#5a3e22' : shade(itemColor(it))}">${esc(itemName(it))}</div>`);
  if (it.g) { L.push(`<div class="m">${esc(GOODS[it.g].d)}</div>`); return '<div class="sk-card">' + L.join('') + '</div>'; }
  L.push(`<div class="m">${RAR[it.r].n} · ${SLOTN[b.s === 'ring' ? 'ring1' : b.s]}${b.cls ? ' · ' + CLASSES[b.cls].name + ' 전용' : ''} · ${b.lv}레벨 · 무게 ${weightOf({ ...it, n: 1 })}${it.n > 1 ? ' · ' + it.n + '개 묶음' : ''}</div>`);
  const m = itemMods({ ...it, af: [], hid: null }, {});
  if (m.dmg) L.push(`작은 적 피해 <b>${m.dmg[0]}~${m.dmg[1]}</b> · 큰 적 피해 <b>${m.dmg[2]}~${m.dmg[3]}</b>`);
  if (WTP[it.tp]) L.push(`<div class="a">무기 성격 <b>${WTP[it.tp][0]}</b>: ${WTP[it.tp][4]}</div>`);
  if (m.ac) L.push(`<div>방어력 <b>${m.ac}</b>${b.blk ? ' · 막기 ' + b.blk + '%' : ''}</div>`);
  if (b.sail) L.push(`<div>활공 ${b.sail[0]}칸 · 다시 쓰기 ${b.sail[1]}초</div>`);
  for (const k in b.fix || {}) L.push(`<div class="a">${afxText(k, b.fix[k], P.cls)}</div>`);
  if (!it.id) L.push('<div class="m">감정하면 옵션이 보여요 (이야기꾼 솔바람 · 살펴보기 쪽지)</div>');
  else { for (const [k, v] of it.af) L.push(AFXK[k].pw ? `<div class="a" style="color:#e0a020">✦ ${afxText(k, v, P.cls)}</div>` : `<div class="a">${afxText(k, v, P.cls)}</div>`); if (it.u && it.id && UPW[it.u]) L.push(`<div class="a" style="color:#e0a020">✦ ${afxText(UPW[it.u][0], UPW[it.u][1], P.cls)}</div>`); if (it.u && it.id) L.push(ufocText(it, P.cls), grailText(it)); if (it.hid) L.push(it.tame >= TAME_N ? `<div class="h">✦ 길들임 완료: <b>${afxText(it.hid[0], it.hid[1], P.cls)}</b></div>` : `<div class="h">길들이기 ${it.tame || 0}/${TAME_N} · 숨은 옵션 <b>???</b></div><div class="sk-tame"><b style="width:${Math.round((it.tame || 0) / TAME_N * 100)}%"></b></div><div class="m" style="font-size:11px">입고 밑것을 ${TAME_N - (it.tame || 0)}마리 더 쓰러뜨리면 숨은 옵션이 열려요.</div>`); }
  if (it.set && it.id) { const S = SETS[it.set], n = setCount(P)[it.set] || 0; L.push(`<div class="h">「${S.n}」 ${n}/${S.parts.length}</div>`); for (const [c, fx] of S.bonus) L.push(`<div class="${n >= c ? 'a' : 'm'}">${c}벌: ${fx.map(([k, v]) => afxText(k, v, P.cls)).join(', ')}</div>`); }
  if (it.u && it.id) L.push(`<div class="st">${esc(UNIQ.find(u => u.id === it.u).story)}</div>`);
  if (it.st === 1) L.push('<div class="a">축복: 기본 수치 +1, 강화 실패 1번 막아 줌</div>'); if (it.st === -1 && it.id) L.push('<div class="bad">저주: 기본 수치 -1, 맑은 샘물로 정화하기 전엔 벗을 수 없음</div>');
  const why = canWear(P, it); if (why) L.push(`<div class="bad">${esc(why)}</div>`);
  L.push(runeCard(it, P)); L.push(`<div class="m">팔 때 ${priceOf(it)}G</div>`);
  return '<div class="sk-card">' + L.join('') + '</div>' + (cmp ? '<div class="m" style="font-size:11px;margin:6px 0 2px">지금 낀 것</div>' + itemCard(cmp, P) : '');
}
function shade(c) { const r = RAR.find(r => r.c === c); return r ? r.d : c; }
// 부위별 말: [끼울 때, 뺄 때]
const EQV = { weapon: ['무기 들기', '가방에 넣기'], off: ['손에 들기', '가방에 넣기'], helm: ['쓰기', '벗기'], armor: ['입기', '벗기'], legs: ['입기', '벗기'], inner: ['받쳐 입기', '벗기'], cloak: ['두르기', '벗기'], gloves: ['끼기', '벗기'], belt: ['매기', '풀기'], boots: ['신기', '벗기'], amulet: ['걸기', '빼기'], ear: ['달기', '빼기'], ring: ['끼기', '빼기'], ring1: ['끼기', '빼기'], ring2: ['끼기', '빼기'], sail: ['달기', '떼기'] };
function eqVerb(s, off) { return (EQV[s] || ['입기', '벗기'])[off ? 1 : 0]; }
function wearWhy(P, it) { const why = canWear(P, it); if (!why) return ''; const b = BASE[it.b]; return b.cls && b.cls !== P.cls ? why + ' · 지금 직업: ' + CLASSES[P.cls].name : why; }
// 가방 칸을 두 번 누르면(더블클릭·더블탭) 빈 부위에 바로 끼운다
let DBL = { k: null, t: 0 };
// 돌려주는 값: null(장비 아님) · ''(꼈음) · 안내 문구
function dblEquip(k) { const P = G.P, i = +k.slice(1), it = P.inv[i]; if (!it || it.g) return null; const why = wearWhy(P, it); if (why) return why;
  const s = slotFor(P, it); if (P.eq[s]) return SLOTN[s] + ' 칸이 차 있어요 · 「' + eqVerb(BASE[it.b].s) + '」를 누르면 바꿔 껴요';
  equip(single(i)); SEL = null; return ''; }
function slotFor(P, it) { const s = BASE[it.b].s; if (s === 'ring') return !P.eq.ring1 ? 'ring1' : !P.eq.ring2 ? 'ring2' : 'ring1'; return s; }
function equip(i) { const P = G.P, it = P.inv[i], why = wearWhy(P, it); if (why) { toast(why); return; } const s = slotFor(P, it), old = P.eq[s]; if (old && old.st === -1 && old.id) { toast('저주받은 장비는 정화하기 전에 벗을 수 없어요'); return; } P.inv.splice(i, 1); if (old) P.inv.push(old); P.eq[s] = it; if (it.st === -1) it.id = true; calc(P); }
function unequip(s) { const P = G.P, it = P.eq[s]; if (!it) return; if (it.st === -1 && it.id) { toast('저주받은 장비는 정화하기 전에 벗을 수 없어요'); return; } if (P.inv.length >= INV_MAX || bagWeight(P) + weightOf(it) > bagCap(P) * 1.5) { toast('가방이 가득 찼어요'); return; } P.inv.push(it); delete P.eq[s]; calc(P); }
let toastT = 0; function toast(s) { const t = panel.querySelector('.sk-toast'); if (t) { t.textContent = s; t.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => { t.style.opacity = 0; }, 1800); } else if (G) say(s, '#fff', 1); }
const TOAST = '<div class="sk-toast" style="position:sticky;bottom:0;margin-top:8px;background:#5a3e22;color:#fff;border-radius:10px;padding:7px 10px;font-size:13px;opacity:0;transition:opacity .3s;text-align:center">.</div>';
function render(arg) {
  const P = G && G.P, k = PANEL; let h = '';
  const X = '<button class="sk-x" data-a="x" aria-label="닫기">✕</button>';
  if (k === 'inv') {
    const sel = SEL, si = sel && sel[0] === 'i' ? +sel.slice(1) : -1, ss = sel && sel[0] === 'e' ? sel.slice(1) : null, it = si >= 0 ? P.inv[si] : ss ? P.eq[ss] : null;
    h = `<div class="sk-bx sk-fit">${X}<h3>가방 <small style="font-size:12px;color:#8a7458">${P.gold.toLocaleString()}G · ${P.inv.length}칸 · ${bagWeight(P) > bagCap(P) ? '<b style="color:#d0402a">무게 ' + bagWeight(P) + '/' + bagCap(P) + ' · 무거워서 걸음이 느려요</b>' : '무게 ' + bagWeight(P) + '/' + bagCap(P)}${SHOP ? ' · 상점: 물건을 눌러 팔기' : ''}</small></h3><div class="sk-two"><div><h4>입은 장비</h4><div class="sk-eq">${SLOTS.map(([s, n]) => cell(P.eq[s], 'e' + s, '<b>' + n + '</b>')).join('')}</div><h4>가방</h4><div class="sk-grid">${[...Array(P.inv.length > INV_N ? INV_MAX : INV_N)].map((_, i) => cell(P.inv[i], 'i' + i)).join('')}</div></div><div>`;
    if (SALV) h += salvHtml();
    else if (it) { const cmp = si >= 0 && !it.g ? P.eq[slotFor(P, it)] : null; let acts = '';
      if (si >= 0) { if (it.g === 'pot' || it.g === 'wpot') acts += `<button class="sk-b g" data-a="use">마시기</button>`; if (!it.g) { const why = wearWhy(P, it); acts += `<button class="sk-b p" data-a="eq" ${why ? 'disabled' : ''}>${eqVerb(BASE[it.b].s)}</button>`; acts += runeActs(P, it); if (why) acts += `<p style="color:#c84a3a;font-size:12px;font-weight:700;margin:2px 4px;width:100%">${esc(why)}</p>`; } if (it.g === 'look') acts += '<p class="m" style="font-size:11.5px">감정 안 된 장비를 고른 뒤 「쪽지로 감정」</p>'; if (!it.g && !it.id && count('look')) acts += `<button class="sk-b" data-a="lookit">쪽지로 감정</button>`; if (it.g === 'pure' || !it.g && it.st === -1 && count('pure')) acts += ''; if (it.lk) {} else if (SHOP) acts += `<button class="sk-b" data-a="sell">팔기 ${priceOf(it)}G</button>`; else acts += DSURE === it ? `<button class="sk-b" data-a="drop" style="color:#c84a3a;border-color:#c84a3a">내려놓을까요?${it.n > 1 ? ' (×' + it.n + ' 모두)' : ''} 한 번 더 누르세요</button>` : `<button class="sk-b" data-a="drop" style="margin-left:10px">내려놓기</button>`; if (!it.g) acts += `<button class="sk-b" data-a="lock">${it.lk ? '🔓 잠금 풀기' : '🔒 잠그기'}</button>`; const sv1 = !it.lk && salvageOf(it); if (sv1) acts += SVSURE === it ? `<button class="sk-b" data-a="bsalv" style="color:#c84a3a;border-color:#c84a3a">${GOODS[sv1[0]].n} ${sv1[1]}개로 분해할까요? 한 번 더 누르세요</button>` : '<button class="sk-b" data-a="bsalv">분해</button>'; if (salvageOf(it)) acts += '<button class="sk-b" data-a="svon">여러 개 분해</button>'; }
      else acts += `<button class="sk-b" data-a="uneq">${eqVerb(ss, 1)}</button>` + (it.st === -1 && count('pure') ? `<button class="sk-b g" data-a="purify">샘물로 정화</button>` : '');
      h += (si >= 0 && !it.g ? gearCmpHtml(P, it, sel) : '') + '<div class="sk-acts">' + acts + '</div>' + (cmp ? `<div class="sk-cmp"><div><div class="m">고른 것</div>${itemCard(it, P)}</div><div><div class="m">지금 낀 것</div>${itemCard(cmp, P)}</div></div>` : itemCard(it, P)); } else h += kitHtml(P) + asellBtn(P) + '<p class="m" style="font-size:12.5px;color:#8a7458">물건을 누르면 자세히 보여요. 같은 부위 장비와 비교해 줘요. 장비를 두 번 누르면 빈 칸에 바로 껴요.</p><p class="m" style="font-size:12px;color:#8a7458;margin:2px 0"><b style="color:#1f9a36">▲</b> 지금 낀 것보다 좋아요 · 흐린 칸은 못 껴요 · <b style="color:#ff5a4a">●</b> 새로 주운 것</p><div class="sk-acts"><button class="sk-b" data-a="bsort">정리</button><button class="sk-b" data-a="svon">여러 개 분해</button></div>';
    if (SHOP) h += shopHtml(); h += '</div></div>' + TOAST + '</div>';
  } else if (k === 'char') {
    const ss = SEL && SEL[0] === 'e' ? SEL.slice(1) : null, it = ss ? P.eq[ss] : null, sl = q => cell(P.eq[q], 'e' + q, '<b>' + SLOTN[q] + '</b>');
    h = `<div class="sk-bx sk-fit" style="max-width:820px">${X}<h3>캐릭터 <small style="font-size:12px;color:#8a7458">${CLASSES[P.cls].name} ${P.lv}레벨 · 방어력 ${P.ac} · 생명력 ${P.mhp}</small></h3><div class="sk-two"><div>
      <div class="sk-doll"><div class="cl">${['helm', 'ear', 'amulet', 'armor', 'inner', 'gloves'].map(sl).join('')}</div><div class="bd"><span data-po="${P.cls}"></span><b>${CLASSES[P.cls].name}</b><small style="color:#8a7458;font-size:11px">이음꾼 · ${P.lv}레벨</small></div><div class="cl">${['cloak', 'belt', 'legs', 'boots', 'ring1', 'ring2'].map(sl).join('')}</div><div class="bt">${['weapon', 'off', 'sail'].map(sl).join('')}</div></div>
      <p class="m sk-hd" style="font-size:11.5px;color:#8a7458;margin:6px 2px">칸을 누르면 자세히 보여요. 갈아입기는 가방(I)에서 해요.</p></div><div>`;
    if (it) h += itemCard(it, P) + `<button class="sk-b" data-a="uneq">${eqVerb(ss, 1)}</button>` + (it.st === -1 && count('pure') ? `<button class="sk-b g" data-a="purify">샘물로 정화</button>` : '') + `<button class="sk-b" data-a="nosel">능력 보기</button>`;
    else { h += `<h4 style="margin-top:0">능력 <small style="color:#8a7458">남은 점수 ${P.pts}</small></h4>`;
      h += '<div class="sk-stg">'; for (const [s2, n, d] of STATS) h += `<div class="sk-row"><div class="f"><b>${n}</b> ${P.st[s2]} <small class="sk-hd">(${CLASSES[P.cls].stat[s2]} + 올림 ${P.sp[s2] || 0})</small><br class="sk-hd"><small class="sk-hd">${d}</small></div><button class="sk-b" data-a="st" data-s="${s2}" ${P.pts ? '' : 'disabled'}>+1</button></div>`;
      const big = P.dmg; h += `</div><h4>지금 수치</h4><div class="sk-card">생명력 ${P.mhp} · 바람 ${P.mwind} (초당 +${P.wreg.toFixed(1)})<br>피해: 작은 적 ${big[0]}~${big[1]} / 큰 적 ${big[2]}~${big[3]} · 피해 +${Math.round(P.dmgp)}%<br>방어력 ${P.ac} (맞을 확률 ${Math.round(clamp(.92 - P.ac * .008, .55, .95) * 100)}%)${P.blk ? ' · 막기 ' + Math.round(P.blk) + '%' : ''}<br>공격 속도 초당 ${P.aspd.toFixed(2)}번 · 치명타 ${P.crit.toFixed(1)}% · 이동 ${P.move.toFixed(1)}<br>돛: 활공 ${P.sail[0]}칸 / ${P.sail[1]}초${P.find ? ' · 좋은 물건 +' + P.find + '%' : ''}${luckLine(P)}${P.xpm > 1 ? ' · 경험치 +' + Math.round((P.xpm - 1) * 100) + '%' : ''}<br>쓰러뜨린 밑것들 ${P.kills}마리 · 경험 ${P.xp}/${xpNeed(P.lv)}</div>${respecBtn('rs')}`; }
    if (!it) h += wingHtml(P);
    h += '</div></div>' + TOAST + '</div>';
  } else if (k === 'dg') { h = dgHtml();
  } else if (k === 'dgw') { h = wkHtml(X);
  } else if (k === 'map') {
    h = `<div class="sk-bx sk-map" style="max-width:900px">${X}<h3>지도 <small style="font-size:12px;color:#8a7458">${CHAPS[G.Wd.ch][0].replace(' · ', ' ')}</small></h3><canvas data-map></canvas><div class="sk-lg"><span><i style="background:#fff;border:2px solid #3a5a7a"></i>나</span><span><i style="background:#ffd166"></i>마을 사람</span><span><i style="background:#9fe4ff"></i>바람개비 표지</span><span><i style="background:#ff6a4a"></i>할 일 목표</span><span><i style="background:#c8a070"></i>다리</span><span><i style="background:#e8604a"></i>적 무리</span><span><i style="background:#5a2a8a"></i>어둠 굴</span><span><i style="background:#e0a010"></i>놀이판 ★</span><span><i style="background:#7fd1ff"></i>바람 사당</span><span style="color:#8a7458">M · TAB으로 열고 닫아요</span></div></div>`;
  } else if (k === 'skill') {
    const sel = SEL; h = `<div class="sk-bx sk-fit">${X}<h3>스킬 <small style="font-size:12px;color:#8a7458">남은 점수 <b style="color:#3a7fa8">${P.skp}</b> · 같은 갈래끼리 점수당 피해 +3.5%</small></h3><div class="sk-two sk-skw"><div><div style="margin:-2px -3px 4px"><button class="sk-b p" data-a="board" ${P.lv >= BOARD_LV ? '' : 'disabled'}>◆ 나침반판 (B)${P.lv >= BOARD_LV ? '' : ' · ' + lvT(BOARD_LV)}</button>${respecBtn('rk')}${P.lv >= DUAL_LV ? `<button class="sk-b${P.dual ? '' : ' p'}" data-sk="DUAL">★ 두 번째 갈래</button>` : ''}</div><div class="sk-sk">`;
    BRANCH[P.cls].forEach((bn, bi) => { h += `<div class="sk-br"><h4>${bn}</h4>`; let sj = 0; for (const s of SKILLS[P.cls].filter(q => q.br === bi)) { const lv = P.sk[s.id] || 0, lk = P.lv < s.req; h += `<div class="sk-s${sel === s.id ? ' on' : ''}" data-sk="${s.id}"><span data-si="${s.id}"></span><div class="f ${lk ? 'lk' : ''}"><b>${s.name}</b><br>${lv}/${SK_MAX}${P.skb[bi] && lv ? ' (+' + P.skb[bi] + ')' : ''}${lk ? ' · ' + lvT(s.req) : ''}${P.slots.includes(s.id) ? ' · <b style="color:#3a7fa8">' + (P.slots.indexOf(s.id) + 1) + '번</b>' : ''}</div></div>`; if (sj < 2) h += '<div class="sk-tr">' + tChip(P, 'b' + bi + 'n' + sj * 2, sel) + tChip(P, 'b' + bi + 'n' + (sj * 2 + 1), sel) + '</div>'; sj++; } h += tCapChip(P, bi, sel) + '</div>'; });
    h += '</div>'; { const U = ULT[P.cls], on = P.lv >= U.req; h += `<div class="sk-ult"><b style="color:#b0702a">궁극 · ${U.name}</b> ${on ? '<small style="color:#3a7fa8">익힘 · 4번 칸</small>' : '<small style="color:#a88a5a">' + lvT(U.req) + '에 저절로</small>'} <small>· ${U.cd}초</small><span class="sk-hd"><br>${esc(U.desc)}</span></div>`; }
    h += dualRow(P, sel);
    h += '</div><div class="sk-skd">';
    const s = sel && sel !== 'DUAL' && skFind(P, sel);
    if (sel === 'DUAL') h += dualCard(P);
    else if (sel && sel[0] === 'T') h += tCard(P, sel.slice(1));
    else if (s) { const lv = P.sk[s.id] || 0; h += `<div class="sk-card"><b style="font-size:14px">${s.name}</b> ${lv}/${SK_MAX}${P.lv < s.req ? ' · ' + lvT(s.req) + '부터' : ''}<br>${esc(s.desc)}<br>속성 ${elTag(P, s)}${WVT[s.id] ? ' · 바람 성질 <b style="color:#3a7fa8">' + WVN[WVT[s.id]] + '</b>' : ''} · <small style="color:#8a7458">바람 ${s.cost} · 다시 쓰기 ${s.cd}초</small>${synText(P, s)}${dualSynText(P, s)}</div><div style="margin:4px -3px 0">`;
      h += `<button class="sk-b g" data-a="learn" ${P.skp && lv < SK_MAX && P.lv >= s.req ? '' : 'disabled'}>배우기 +1</button> `; if (lv) h += [0, 1, 2, 3].filter(i => P.slots[i] !== 'ult').map(i => `<button class="sk-b${P.slots[i] === s.id ? ' p' : ''}" data-a="slot" data-i="${i}">${i + 1}번 칸</button>`).join('');
      h += `</div><h4>갈래 고르기 (스킬 5레벨)</h4>` + s.fork.map((f, i) => `<button class="sk-b fk${P.fork[s.id] === i ? ' p' : ''}" data-a="fork" data-i="${i}" ${lv >= 5 && P.fork[s.id] == null ? '' : 'disabled'}><b>${f[0]}</b> — ${esc(f[1])}</button>`).join('') + (P.fork[s.id] != null ? '<p class="m" style="font-size:11px">갈래는 다시 나누기로만 바꿀 수 있어요.</p>' : '');
      { const F = fork2Of(s), SH = s.m ? FORK2S : FORK2BS, b2 = (f, i, inner) => `<button class="sk-b fk${P.fork2[s.id] === i ? ' p' : ''}" data-a="fork2" data-i="${i}" title="${esc(f[1])}" ${lv >= 10 && P.fork2[s.id] == null ? '' : 'disabled'}>${inner}</button>`; /* 12/7 r16: 바람 셋은 한 줄에 짧게, 넷째(기술마다 하나뿐)는 넓게 → 휴대폰에서 예전보다 낮음 */
        h += `<h4>두 번째 갈래 (스킬 10레벨)</h4><div class="sk-f2">` + F.slice(0, 3).map((f, i) => b2(f, i, `<b>${f[0]}</b><br>${SH[i]}`)).join('') + '</div>' + (F[3] ? b2(F[3], 3, `<b style="color:#b0702a">★ ${F[3][0]}</b> <small>이 기술만</small> — ${esc(F[3][1])}`) : ''); } }
    else if (P.lv < 8) h += '<p style="font-size:12.5px;color:#8a7458;margin:4px 0">왼쪽 스킬을 누르면 설명·배우기·칸 놓기·갈래 고르기가 여기 나와요.</p><p style="font-size:12px;color:#8a7458;margin:4px 0">스킬 사이의 작은 칸은 스킬트리예요. 같은 스킬 점수로 찍고, 다 찍을 수는 없어요. ★ 끝판 칸은 세 갈래 중 하나만 고를 수 있어요.</p>';
    if (!s || sel === 'DUAL') h += wvHtml(P) + spHtml(P);
    h += '</div></div>' + TOAST + '</div>';
  } else if (k === 'board') h = boardHtml();
  else if (k === 'codex') h = codexHtml(X);
  else if (k === 'jr') h = jrHtml(X);
  else if (k === 'demo') h = demoHtml(X);
  else if (k === 'stuck') h = stuckHtml(X);
  else if (k === 'daily') h = dailyHtml(X);
  else if (k === 'stash') h = stashHtml(X);
  else if (k === 'talk') h = talkHtml(arg);
  else if (k === 'smith') h = smithHtml();
  else if (k === 'travel') { h = `<div class="sk-bx" style="max-width:420px">${X}<h3>바람개비 표지</h3>${G.Wd.wps.map((w, i) => `<div class="sk-row"><div class="f"><b>${w.n}</b></div><button class="sk-b p" data-a="go" data-i="${i}" ${w.on ? '' : 'disabled'}>${w.on ? '날아가기' : '아직 잠김'}</button></div>`).join('')}${chapHtml()}${roamHtml()}${wkRow()}</div>`; }
  else if (k === 'quest') { h = `<div class="sk-bx" style="max-width:560px">${X}<h3>할 일</h3>`; const nx = Object.keys(QUESTS).find(id => !P.q[id] && qCh(id) === G.Wd.ch && qAvail(id)); if (nx && !Object.keys(QUESTS).some(id => P.q[id] && P.q[id].s < 3)) h += `<p class="m" style="font-size:13px;line-height:1.6;padding:8px 10px;background:#fff6dc;border-radius:8px">지금 받은 일이 없어요. 마을의 <b>${NPCDEF[QUESTS[nx].from].n}</b>에게 가까이 가서 말을 걸어 보세요 (머리 위 <b>!</b> 표시).</p>${G.Wd.npcAt[QUESTS[nx].from] ? `<button class="sk-b p" data-a="gonpc" data-id="${QUESTS[nx].from}">🧭 ${NPCDEF[QUESTS[nx].from].n}에게 데려다 주기</button>` : ''}`; for (const id in QUESTS) { const q = P.q[id], Q = QUESTS[id]; if (!q) continue; h += `<div class="sk-row"><div class="f"><b>${Q.n}</b> ${q.s === 3 ? '✔' : q.s === 2 ? '(보고하기)' : ''}<br><small>${esc(Q.goal)} — ${NPCDEF[Q.from].n}</small></div></div>`; } h += '</div>'; }
  else if (k === 'menu') { h = `<div class="sk-bx" style="max-width:420px;text-align:center">${X}<h3>잠깐 쉬기</h3><button class="sk-b p" data-a="x" style="width:100%">계속하기</button><div class="sk-mg"><button class="sk-b" data-a="jr">🗺 여정</button><button class="sk-b" data-a="quest">할 일 보기</button><button class="sk-b" data-a="rank">🏆 순위</button><button class="sk-b" data-a="codex">📖 하늘 도감</button><button class="sk-b" data-a="opt">⚙️ 설정</button><button class="sk-b" data-a="lang">🌐 ${LANG === 'en' ? '한국어' : 'English'}</button><button class="sk-b" data-a="fb" data-w="menu">💬 의견 보내기</button><button class="sk-b" data-a="help">조작법</button><button class="sk-b" data-a="title">저장하고 처음 화면으로</button><button class="sk-b" data-a="quit">저장하고 나가기</button></div><p class="m" style="font-size:11.5px;color:#8a7458;margin-top:8px">기록은 10초마다, 그리고 창을 닫을 때 이 기기에 저장돼요.</p></div>`; }
  else if (k === 'opt') h = optHtml(X);
  else if (k === 'help') { h = `<div class="sk-bx" style="max-width:600px">${X}<h3>조작법</h3><div class="sk-card"><b>PC</b><br>마우스 왼쪽: 이동 (누르고 있으면 따라가요 · 사람·표지·다리를 누르면 가서 말 걸기)<br>마우스 오른쪽: 공격 (누르고 있으면 계속 · 적을 누르면 다가가서 공격)<br>1~4: 기술 (마우스 쪽으로 · 4번은 궁극 기술) · Q 민들레 차 · R 바람 사탕 · 스페이스 돛 활공(피하기)<br>I 가방 · C 캐릭터 · S 기술 · M 지도 · B 나침반판 · J 할 일 · K 도감 · F 말 걸기 · Esc 쉬기<br><br><b>휴대폰</b> (가로 화면)<br>왼쪽 아무 곳이나 끌어서 이동 · 오른쪽 큰 버튼 공격(누르고 있으면 계속, 가까운 적을 알아서 노려요) · 둘레 버튼 기술 4개(금색 테두리가 궁극 기술) · 돛·차·사탕 버튼 · 사람이나 물건을 톡 누르면 그쪽으로 가요.<br><br><b>요령</b>: 방패지기는 적을 섬 끝으로 밀어 떨어뜨릴 수 있어요(보상은 조금 줄어요). 쉬고 돌아오면 순풍(경험치 2배)이 쌓여 있어요.</div></div>`; }
  else if (k === 'end') h = endHtml().replace('<button class="sk-b p" data-a="x">', '<button class="sk-b g" data-a="fb" data-w="end">💬 이 장 어땠어요?</button> <button class="sk-b p" data-a="x">');
  else if (k === 'fb') h = fbHtml(X);
  else if (k === 'rank') h = rankHtml(X);
  panel.innerHTML = h; bindPanel(arg);
  if (k === 'inv') fillIcons(c => c[0] === 'e' ? P.eq[c.slice(1)] : c[0] === 'i' ? P.inv[+c.slice(1)] : c[0] === 'b' ? SHOP[+c.slice(1)] : null);
  if (k === 'stash') fillIcons(c => c[0] === 'i' ? P.inv[+c.slice(1)] : c[0] === 's' ? (P.stash || [])[+c.slice(1)] : c[0] === 'l' ? (P.lost || [])[+c.slice(1)] : null);
  if (k === 'char') { fillIcons(c => c[0] === 'e' ? P.eq[c.slice(1)] : null); panel.querySelectorAll('[data-po]').forEach(el => el.replaceWith(portrait(el.dataset.po, 150))); }
  if (k === 'map') drawMap(panel.querySelector('[data-map]'));
  if (k === 'board') CONF = null;
  if (k === 'smith') fillIcons(c => c[0] === 'e' ? P.eq[c.slice(1)] : P.inv[+c.slice(1)]);
  if (k === 'skill') panel.querySelectorAll('[data-si]').forEach(el => { const s = skFind(P, el.dataset.si), c = document.createElement('canvas'), d = 2; c.width = c.height = 42 * d; const g = c.getContext('2d'); g.scale(d, d); drawSkillIcon(g, s, 0, 0, 42, P.cls); el.replaceWith(c); });
}
let CONF = null; // 한 번 더 눌러 확인
const respecCost = P => 30 * P.lv;
function respecBtn(kind) { const P = G.P, free = !P.flags[kind], cost = respecCost(P), what = kind === 'rs' ? '능력 점수' : '스킬 점수';
  return `<button class="sk-b${CONF === kind ? ' p' : ''}" data-a="respec" data-k="${kind}" ${free || P.gold >= cost ? '' : 'disabled'}>${CONF === kind ? '정말 다시 나눌까요? 한 번 더 누르세요' : '<span class="sk-hd">' + what + ' </span>다시 나누기 (' + (free ? '무료 1번' : cost + 'G') + ')'}</button>`; }
function doRespec(kind) { const P = G.P, free = !P.flags[kind], cost = respecCost(P); if (!free && P.gold < cost) { toast('골드가 모자라요'); return; } if (free) P.flags[kind] = 1; else P.gold -= cost;
  if (kind === 'rs') { let n = 0; for (const k in P.sp) n += P.sp[k]; P.sp = {}; P.pts += n; toast('능력 점수 ' + n + '점을 돌려받았어요'); }
  else { const st = CLS_START[P.cls][2]; let n = treeSpent(P); P.tree = {}; for (const k in P.sk) n += P.sk[k]; n -= 1; P.sk = { [st]: 1 }; P.dual = null; P.fork = {}; P.fork2 = {}; if (P.flags.spr) P.flags.spr.br = ""; P.cdx = {}; P.skp += Math.max(0, n); P.slots = P.slots.map(x2 => x2 === 'ult' ? 'ult' : null); autoSlots(P); toast('스킬 점수 ' + Math.max(0, n) + '점을 돌려받았어요. 갈래도 다시 고를 수 있어요'); }
  calc(P); sfx('ench'); }
function boardHtml() {
  const P = G.P, B = P.board, I = boardInfo(P), sum = boardSum(P), sel = SEL, w = 62, hh = 54;
  const gem = (sh, sz) => `<div class="sk-gem" style="--g:${SHARD[sh.c].c};background:${SHARD[sh.c].c};width:${sz}px;height:${sz}px${sh.q === 3 ? ';outline:2px solid #fff6c0' : ''}"><i>${'◆'.repeat(sh.q)}</i></div>`;
  let cells = ''; HEX.forEach(([q, r], i) => { const x2 = 150 - w / 2 + q * w * .75, y2 = 150 - hh / 2 + (r + q / 2) * hh, sh = B[i], lk = sh && HEXN[i].some(n => B[n] && B[n].c === sh.c);
    cells += `<div class="sk-hx${i === HEXC ? ' ctr' : ''}${sel === 'b' + i ? ' on' : ''}${lk ? ' lk' : ''}" data-a="hx" data-i="${i}" style="left:${x2}px;top:${y2}px">${sh ? gem(sh, 26) : i === HEXC ? '<small style="position:relative;font-size:10px;color:#a8803a;font-weight:800">바람눈</small>' : ''}</div>`; });
  const fxs = Object.entries(sum).filter(([, v]) => v).map(([k, v]) => afxText(k, Math.round(v * 10) / 10, P.cls)).join(' · ') || '아직 없어요';
  const sets = Object.keys(SHARD).map(c => `<div class="${I.sets[c] ? 'a' : 'm'}"><b style="color:${SHARD[c].c}">${SHARD[c].n} 3개 잇기</b>: ${SHARD[c].set.map(([k, v]) => afxText(k, v, P.cls)).join(', ')}${I.sets[c] ? ' ✓' : ''}</div>`).join('') + `<div class="${I.trio ? 'a' : 'm'}"><b>세 바람</b>(세 색 모두 잇기): ${TRIO.map(([k, v]) => afxText(k, v, P.cls)).join(', ')}${I.trio ? ' ✓' : ''}</div>`;
  // 합치기: 같은 색·품질 3개 → 한 단계 위
  const groups = {}; P.shd.forEach(sh => { if (sh.q < 3) { const k = sh.c + sh.q; groups[k] = (groups[k] || 0) + 1; } });
  const merges = Object.entries(groups).filter(([, n]) => n >= 3).map(([k]) => `<button class="sk-b" data-a="merge" data-k="${k}">${SHARD[k.slice(0, -1)].n} ${SHQ[+k.slice(-1)]} 3개 → ${SHQ[+k.slice(-1) + 1]}</button>`).join('');
  const ts = sel && sel[0] === 't' ? P.shd[+sel.slice(1)] : sel && sel[0] === 'b' ? B[+sel.slice(1)] : null;
  return `<div class="sk-bx" style="max-width:820px"><button class="sk-x" data-a="x">✕</button><h3>나침반판 <small style="font-size:12px;color:#8a7458">바람 조각을 끼워 힘을 얻어요 · 둥지지기·우두머리가 조각을 줘요</small></h3><div class="sk-two"><div><div class="sk-hexw"><div class="sk-hex">${cells}</div></div>
    <h4>조각 주머니 <small style="color:#8a7458">${P.shd.length}/${SHD_MAX} · 누르고 판의 칸을 누르면 끼워요</small></h4><div class="sk-tray">${P.shd.map((sh, i) => `<div class="sk-tr${sel === 't' + i ? ' on' : ''}" data-a="tr" data-i="${i}">${gem(sh, 24)}</div>`).join('') || '<small style="color:#8a7458;padding:8px">비어 있어요</small>'}</div>${merges ? '<h4>합치기</h4>' + merges : ''}</div><div>
    ${ts ? `<div class="sk-card"><div class="n" style="color:${shade(SHARD[ts.c].c)}">${shardName(ts)}</div><div class="m">${SHARD[ts.c].d}</div>${SHARD[ts.c].fx.map(([k, v]) => '<div class="a">' + afxText(k, v * ts.q, P.cls) + ' (기본)</div>').join('')}<div class="m" style="font-size:11px">둘레에 같은 색이 있으면 1개마다 +25%, 가운데 바람눈은 1.5배</div>${sel[0] === 'b' ? '<button class="sk-b" data-a="unhx">주머니로 빼기</button>' : ''}</div>` : '<p class="m" style="font-size:12.5px;color:#8a7458">같은 색 조각을 붙여 놓을수록 세져요. 같은 색 3개를 이으면 보너스, 세 색을 다 이으면 「세 바람」이 켜져요. 언제든 무료로 바꿔 끼울 수 있어요.</p>'}
    <h4>지금 얻는 힘</h4><div class="sk-card">${fxs}</div><h4>잇기 보너스</h4><div class="sk-card">${sets}</div>
    <button class="sk-b" data-a="skillp">← 스킬로</button></div></div>${TOAST}</div>`;
}
function shopHtml() { const td = SHOP.filter(it => it.today), jk = G.P.inv.filter(it => !it.g && it.r === 0 && !it.lk), jg = jk.reduce((a, it) => a + priceOf(it) * (it.n || 1), 0); return `<h4>얼레의 물건 <small style="color:#8a7458">(누르면 사기 · 자정에 물건이 바뀌어요)</small></h4>${td.length ? '<p class="m" style="font-size:11.5px;color:#b0702a">오늘만: ' + td.map(it => it.g ? GOODS[it.g].n : itemName(it)).join(', ') + '</p>' : ''}<div class="sk-grid">${SHOP.map((it, i) => cell(it, 'b' + i)).join('')}</div>` + (SEL && SEL[0] === 'b' ? itemCard(SHOP[+SEL.slice(1)], G.P, null) + `<button class="sk-b g" data-a="buy">사기 ${buyPrice(SHOP[+SEL.slice(1)])}G</button>` : '') + (jk.length ? `<h4>한꺼번에 팔기</h4><button class="sk-b" data-a="selljunk">보통 장비 ${jk.length}개 팔기 (+${jg}G)</button>` : '') + coinHtml(); }
function coinHtml() { const B = opts.bonus; if (!B) return ''; const day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), used = G.P.flags.coinDay === day ? G.P.flags.coinN || 0 : 0; return `<h4>5락실 코인 바꾸기</h4><p class="m" style="font-size:11.5px;color:#8a7458">코인 1개 = 200G, 하루 5개까지 (보유 ${B.coins()}개, 오늘 ${used}/5)</p><button class="sk-b" data-a="coin" ${B.coins() > 0 && used < 5 ? '' : 'disabled'}>🪙 1개 → 200G</button>`; }
const buyPrice = it => it.pr ? it.pr : it.g ? GOODS[it.g].price : priceOf(it) * 4;
function talkHtml(id) {
  const P = G.P, N = NPCDEF[id]; let lines = [], btns = [];
  const q = qid => P.q[qid];
  let goalT = ''; const offer = qid => { const Q = QUESTS[qid]; lines = Q.talk; goalT = Q.goal || ''; btns.push(`<button class="sk-b p" data-a="accept" data-q="${qid}">맡을게요</button>`); };
  const finish = qid => { lines = QUESTS[qid].done; btns.push(`<button class="sk-b g" data-a="finish" data-q="${qid}">보상 받기</button>`); };
  if (G.Wd.ch >= 2) { const r = (G.Wd.ch >= 4 ? talkX : G.Wd.ch === 3 ? talk3 : talk2)(id, offer, finish); if (r.lines) lines = r.lines; btns.push(...r.btns); }
  else {
  if (id === 'chief') { if (!q('q1')) offer('q1'); else if (q('q1').s === 2) finish('q1'); else if (q('q1').s === 3 && !q('q3')) offer('q3'); else if (q('q3') && q('q3').s === 2 && P.flags[wpk('바람개비 언덕')]) finish('q3'); else if (q('q3') && q('q3').s === 2) lines = ['우두머리를 쓰러뜨렸다고? 언덕의 바람개비 표지에 손을 얹어 주게. 그래야 바람이 섬에 돌아오네.']; else if (q('q3') && q('q3').s === 3 && !q('q5')) offer('q5'); else if (q('q5') && q('q5').s === 2) finish('q5'); else if (q('q5') && q('q5').s === 1) lines = ['둥지 껍질은 들판과 늪의 둥지지기가 떨군다네. 세 개 모아 바람개비 언덕 동쪽 끊긴 다리로 가게.']; else if (q('q5') && q('q5').s === 3 && !q('q7')) offer('q7'); else if (q('q7') && q('q7').s === 2 && P.flags[wpk('둥지섬')]) finish('q7'); else if (q('q7') && q('q7').s === 2) lines = ['큰 왜가리를 쓰러뜨렸다고?! 둥지섬 바람개비 표지에 손을 얹어 주게. 바람이 돌아오게.']; else if (q('q7') && q('q7').s === 1) lines = ['둥지섬은 갈대 늪 맨 끝일세. 녀석이 성나면 하늘에서 깃털이 쏟아진다니 붉은 자리를 피하게.']; else if (q('q7') && q('q7').s === 3) lines = ['민들레 섬이 더는 가라앉지 않네. 이음꾼, 정말 고맙네.', '바람개비 표지에 녹슨 풍차 군도로 가는 바람길이 열렸네. 준비되면 건너가 보게.']; else lines = ['널빤지는 들판 밑것들이 물고 다닌다네. 다리는 마을 동쪽 들판 너머, 맨 위쪽 섬 끝에 있지.']; }
  if (id === 'sage') { if (!q('q2')) offer('q2'); else if (q('q2').s === 2) finish('q2'); else if (P.flags.bridge2 && q('q2').s === 3 && !q('q6')) offer('q6'); else if (q('q6') && q('q6').s === 2) finish('q6'); else lines = ['큰바람은 원래 세상을 한 바퀴 돌면서 섬마다 숨을 불어넣었대. 그게 멎었으니 뜸돌도 잠들어 가는 거야.', '감정 안 된 물건이 있으면 보여 줘. 하나에 15G면 봐 줄게.'];
    const n = P.inv.filter(it => !it.g && !it.id).length; btns.push(`<button class="sk-b" data-a="ident" ${n && P.gold >= 15 ? '' : 'disabled'}>감정하기 (${n}개 · 개당 15G)</button>`); }
  if (id === 'smith') { if (!q('q4')) offer('q4'); else if (q('q4').s === 1 && count('hone') >= 3) { lines = ['오, 숫돌 세 개 가져왔구나!']; btns.push(`<button class="sk-b g" data-a="finish" data-q="q4">숫돌 건네기</button>`); } else lines = ['강화든 옵션 다시 굴리기든 맡겨. 무기는 +6, 방어구는 +4까지 안전해.']; btns.push(`<button class="sk-b p" data-a="smith">대장간 열기</button>`); }
  if (id === 'merchant') { lines = ['어서 와. 다리가 끊겨서 나도 이 섬에 발이 묶였지 뭐야. 필요한 거 있어?']; btns.push(`<button class="sk-b p" data-a="shop">사고팔기</button>`); }
  }
  return `<div class="sk-bx sk-talk"><button class="sk-x" data-a="x">✕</button>${npcFace(id)}<div class="who">${N.n}</div>${talkBody(lines, goalT)}<div>${btns.join('')}<button class="sk-b" data-a="x">닫기</button></div>${TOAST}</div>`;
}
function smithHtml() {
  const P = G.P, sel = SEL, it = sel ? (sel[0] === 'e' ? P.eq[sel.slice(1)] : P.inv[+sel.slice(1)]) : null;
  let h = `<div class="sk-bx"><button class="sk-x" data-a="x">✕</button><h3>${NPCDEF.smith.n.replace('대장장이 ', '')}의 대장간 <small style="font-size:12px;color:#8a7458">숫돌 ${count('hone')} · 아교 ${count('glue')} · 축복 숫돌 ${count('bhone')} · 축복 아교 ${count('bglue')} · ${P.gold}G</small></h3><div class="sk-two"><div><h4>입은 장비</h4><div class="sk-eq">${SLOTS.map(([s, n]) => cell(P.eq[s], 'e' + s, '<b>' + n + '</b>')).join('')}</div><h4>가방</h4><div class="sk-grid">${P.inv.map((x2, i) => x2.g ? '' : cell(x2, 'i' + i)).join('')}</div></div><div>`;
  if (it && !it.g) { const kind = encKind(BASE[it.b]); h += itemCard(it, P);
    if (kind) { const next = it.en + 1, safe = next <= SAFE[kind], rate = safe ? 1 : (ENCH_RATE[kind][next] || 0); const mat = kind === 'weapon' ? ['hone', 'bhone'] : ['glue', 'bglue'];
      h += `<h4>강화 (+${it.en} → +${next}) · 성공 ${Math.round(rate * 100)}%${safe ? ' · 안전' : ' · 실패하면 한 단계 내려감'}</h4><button class="sk-b p" data-a="ench" data-m="${mat[0]}" ${count(mat[0]) && it.en < MAXENCH ? '' : 'disabled'}>${GOODS[mat[0]].n}로 강화</button><button class="sk-b g" data-a="ench" data-m="${mat[1]}" ${count(mat[1]) && it.en < MAXENCH ? '' : 'disabled'}>${GOODS[mat[1]].n}로 강화</button>`; }
    else h += '<p class="m" style="font-size:12px">장신구는 강화할 수 없어요.</p>';
    { const sv = sel[0] === 'i' && salvageOf(it); if (sv && it.lk) h += '<h4>분해하기</h4><p class="m" style="font-size:11.5px">🔒 잠근 장비예요. 가방에서 잠금을 풀면 분해할 수 있어요.</p>'; else if (sv) h += `<h4>분해하기</h4><p class="m" style="font-size:11.5px">이 장비를 부숴서 ${GOODS[sv[0]].n} ${sv[1]}개로 바꿔요. 되돌릴 수 없어요.</p><button class="sk-b" data-a="salv">분해하기</button><button class="sk-b" data-a="svon">여러 개 분해</button>`; }
    if ((it.r === 1 || it.r === 2) && it.id) { const cost = rerollCost(it), mat = kind === 'weapon' ? 'hone' : 'glue'; h += `<h4>옵션 다시 굴리기</h4><p class="m" style="font-size:11.5px">무작위 옵션 하나를 새로 굴려요. ${cost}G${kind ? ' + ' + GOODS[mat].n + ' 1' : ''}</p>${afkHtml(it)}<button class="sk-b" data-a="reroll" ${P.gold >= cost && (!kind || count(mat)) ? '' : 'disabled'}>다시 굴리기</button>`; }
  } else h += '<p style="font-size:12.5px;color:#8a7458">강화하거나 옵션을 다시 굴릴 장비를 고르세요.<br>무기 +6 · 방어구 +4까지는 100% 성공, 그 위는 실패하면 한 단계 내려가요. 축복 받은 장비는 실패를 한 번 막아 줘요.</p><button class="sk-b" data-a="svon">여러 개 분해</button>';
  return h + '</div></div>' + TOAST + '</div>';
}
function endHtml() { const P = G.P; if (G.Wd.ch >= 4) return endHtmlX(); if (G.Wd.ch === 3) return endHtml3(); if (G.Wd.ch === 2) return endHtml2(); if (P.q.q7 && P.q.q7.s === 3) return `<div class="sk-bx sk-talk" style="text-align:center"><h3>1장 「민들레 섬」 끝</h3><p>큰 왜가리의 날개 밑에 갇혀 있던 바람이 풀려나 섬 밑으로 스며들었다.</p><p>민들레 섬은 더는 가라앉지 않는다. 하지만 큰바람이 멎은 까닭은 아직 저 너머에 있다 — 녹슨 풍차 군도.</p><p style="font-size:13px;color:#8a7458">${CLASSES[P.cls].name} ${P.lv}레벨 · 쓰러뜨린 밑것들 ${P.kills}마리 · 플레이 ${Math.round(P.play / 60)}분<br>바람개비 표지(이동)의 「바람길」에서 2장 녹슨 풍차 군도로 건너갈 수 있어요.</p><button class="sk-b p" data-a="x">계속 둘러보기</button></div>`;
  return `<div class="sk-bx sk-talk" style="text-align:center"><h3>1장 「민들레 섬」 앞부분 끝</h3><p>바람개비가 다시 돌기 시작했다. 아주 약하지만, 분명히 바람이다.</p><p>그런데 저 멀리 둥지섬 쪽 하늘에서 커다란 날개 그림자가 구름을 가르고 지나갔다…</p><p style="font-size:13px;color:#8a7458">${CLASSES[P.cls].name} ${P.lv}레벨 · 쓰러뜨린 밑것들 ${P.kills}마리 · 플레이 ${Math.round(P.play / 60)}분<br>촌장 들메에게 다시 말을 걸면 1장 뒷부분(갈대 늪·둥지섬)이 이어져요.</p><button class="sk-b p" data-a="x">계속 둘러보기</button></div>`; }
function bindPanel(arg) {
  // 창이 화면보다 길면 아래에 '더 있어요' 표시(끝까지 내리면 사라짐) (2026-12-05)
  // 12/7 r5 '기술 창이 844에서 잘림': 한 화면 창 안에서 따로 굴러가는 칸도 아래가 남으면 '▼ 아래에 더 있어요'를 띄움
  panel.querySelectorAll('.sk-fit>.sk-two>div').forEach(c => { c.dataset.more = '▼ 아래에 더 있어요'; const f = () => c.classList.toggle('sk-cm', c.scrollHeight - c.scrollTop - c.clientHeight > 8); requestAnimationFrame(f); c.addEventListener('scroll', f, { passive: true }); });
  { const bx = panel.querySelector('.sk-bx'); if (bx && !bx.classList.contains('sk-fit')) { bx.dataset.more = '▼ 아래에 더 있어요'; const f = () => bx.classList.toggle('sk-more', bx.scrollHeight - bx.scrollTop - bx.clientHeight > 8); requestAnimationFrame(f); bx.addEventListener('scroll', f, { passive: true }); } }
  panel.onclick = e => {
    const t = e.target.closest('[data-a],[data-c],[data-sk],[data-tn]'); if (!t) { if (e.target === panel && PANEL !== 'title') closePanel(); return; }
    const P = G && G.P, a = t.dataset.a;
    if (a && a.startsWith('fb') && fbAct(a, t)) return;
    if (a && a.startsWith('rk') && rkAct(a, t)) return;
    if (a === 'rank') { openPanel('rank'); return; }
    if (t.dataset.c && PANEL === 'stash') { stashMove(t.dataset.c); render(arg); return; }
    if (a && a.startsWith('sv') && salvAct(a, t)) return;
    if (t.dataset.c && PANEL === 'inv' && SALV) { if (t.dataset.c[0] === 'i') salvToggle(+t.dataset.c.slice(1)); else if (t.dataset.c[0] === 'e') { toast('입은 장비는 분해할 수 없어요 · 먼저 벗어 주세요'); return; } render(arg); return; }
    if (t.dataset.c && PANEL === 'inv' && t.dataset.c[0] === 'i') { const now = performance.now(), k = t.dataset.c, d = DBL.k === k && now - DBL.t < 400; DBL = { k: d ? null : k, t: now }; const m = d ? dblEquip(k) : null; if (m != null) { if (m) SEL = k; render(arg); if (m) toast(m); return; } }
    if (t.dataset.c) { SEL = t.dataset.c; if (SEL[0] === 'i' && PANEL === 'inv' && P.inv[+SEL.slice(1)]) delete P.inv[+SEL.slice(1)].nw; render(arg); return; }
    if (t.dataset.sk) { SEL = t.dataset.sk; render(); return; }
    if (t.dataset.tn) { SEL = 'T' + t.dataset.tn; render(); return; }
    // 내려놓기는 한 번 더 눌러야 실행(2026-11-17 레딧 피드백: 폰에서 「마시기」 옆이라 잘못 눌러 물약 묶음이 통째로 버려짐)
    if (a !== 'bsalv') SVSURE = null; else if (SEL && SEL[0] === 'i' && SVSURE !== P.inv[+SEL.slice(1)]) { SVSURE = P.inv[+SEL.slice(1)]; render(arg); return; } else { SVSURE = null; if (SEL && SEL[0] === 'i') { const i = single(+SEL.slice(1)); if (P.inv[i] && !P.inv[i].lk) salvage(i); SEL = null; } render(); return; }
    if (a === 'codex') { openPanel('codex'); return; }
    if (a === 'jr') { openPanel('jr'); return; }
    if (a === 'ease') { jrEase(); closePanel(); return; }
    if (PANEL === 'stuck' && (a === 'char' || a === 'skill' || a === 'inv')) { openPanel(a); return; }
    if (a === 'tlearn') { if (SEL && SEL[0] === 'T') tLearn(P, SEL.slice(1)); render(); return; }
    if (a === 'wing') { const i = +t.dataset.i; P.flags.wing = i; if (i >= 0) sfx('pick'); render(); return; }
    if (a === 'bsort') { bagSort(P); SEL = null; toast('부위·등급 순서로 정리했어요'); render(); return; }
    if (a !== 'drop') DSURE = null; else if (SEL && SEL[0] === 'i' && DSURE !== P.inv[+SEL.slice(1)]) { DSURE = P.inv[+SEL.slice(1)]; render(arg); return; } else DSURE = null;
    if (SEL && SEL[0] === 'i' && ['eq', 'drop', 'sell', 'lookit', 'ench', 'reroll', 'afk', 'salv'].includes(a)) SEL = 'i' + single(+SEL.slice(1));
    if (a === 'x') { closePanel(); if (PANEL === null && G && G.endNext) { G.endNext = 0; openPanel('end'); } return; }
    if (a === 'stv') { STV = t.dataset.v; render(); return; }
    if (a === 'lostx') { const m = stashMove('lostx'); render(); if (m) toast(m); return; }
    if (a === 'eq') { equip(+SEL.slice(1)); SEL = null; render(); }
    else if (a === 'uneq') { unequip(SEL.slice(1)); SEL = null; render(); }
    else if (a === 'nosel') { SEL = null; render(); }
    else if (a === 'rune') { const it = P.inv[+SEL.slice(1)]; runeInsert(P, it, t.dataset.r); render(); }
    else if (a === 'dgc') { DGSEL[t.dataset.k] = !DGSEL[t.dataset.k]; render(); }
    else if (a === 'dgd') { DGDEP = Math.max(1, Math.min(dgDeep(G.P), (DGDEP || 1) + +t.dataset.k)); render(); }
    else if (a === 'dgin') { const o = DGO; closePanel(); if (o) dgEnter(o); }
    else if (a === 'dgw') { openPanel('dgw'); return; }
    else if (a === 'wkd') { WKDEP = Math.max(1, Math.min(wkTop(G.P), (WKDEP || 1) + +t.dataset.k)); render(); }
    else if (a === 'wkin') { closePanel(); wkStart(WKDEP); return; }
    else if (a === 'asell') { P.flags.asell = ((P.flags.asell || 0) + 1) % 3; save(); render(); }
    else if (a === 'use') { const it = P.inv[+SEL.slice(1)]; drink(it.g); if (!P.inv.includes(it)) SEL = null; render(); }
    else if (a === 'drop') { const it = P.inv.splice(+SEL.slice(1), 1)[0]; G.drops.push({ x: P.x + .4, y: P.y + .4, it, t: -1, mine: 1 }); SEL = null; render(); }
    else if (a === 'sell') { const i = +SEL.slice(1), it = P.inv[i]; P.gold += priceOf(it); P.inv.splice(i, 1); SEL = null; sfx('coin'); render(); }
    else if (a === 'buy') { const it = SHOP[+SEL.slice(1)], pr = buyPrice(it); if (P.gold < pr) { toast('골드가 모자라요'); return; } const c = it.g ? goods(it.g) : it; if (!addInv(c)) { toast('가방이 가득 찼어요'); return; } P.gold -= pr; if (!it.g || it.sk) { shopBought(it); SHOP.splice(SHOP.indexOf(it), 1); SEL = null; } sfx('coin'); render(); }
    else if (a === 'selljunk') { let g = 0; P.inv = P.inv.filter(it => { if (!it.g && it.r === 0 && !it.lk) { g += priceOf(it) * (it.n || 1); return false; } return true; }); P.gold += g; SEL = null; sfx('coin'); render(); toast(g + 'G 받았어요'); }
    else if (a === 'coin') { const B = opts.bonus, day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); if (P.flags.coinDay !== day) { P.flags.coinDay = day; P.flags.coinN = 0; } if (P.flags.coinN >= 5 || !B.spend(1)) return; P.flags.coinN++; P.gold += 200; sfx('coin'); render(); }
    else if (a === 'lookit') { const it = P.inv[+SEL.slice(1)]; if (useGood('look')) { it.id = true; sfx('ench'); SEL = 'i' + P.inv.indexOf(it); } render(); }
    else if (a === 'purify') { const it = P.eq[SEL.slice(1)]; if (useGood('pure')) { it.st = 0; calc(P); sfx('ench'); toast('정화했어요'); } render(); }
    else if (a === 'st') { if (P.pts > 0) { P.pts--; P.sp[t.dataset.s] = (P.sp[t.dataset.s] || 0) + 1; calc(P); } render(); }
    else if (a === 'dual') { dualPick(P, t.dataset.c2, +t.dataset.b); if (P.dual) { SEL = dualSk(P)[0].id; toast('두 번째 갈래: ' + CLASSES[P.dual.c].name + ' · ' + BRANCH[P.dual.c][P.dual.b]); } render(); }
    else if (a === 'learn') { const s = skFind(P, SEL); if (P.skp > 0 && P.lv >= s.req && (P.sk[s.id] || 0) < SK_MAX) { P.skp--; P.sk[s.id] = (P.sk[s.id] || 0) + 1; autoSlots(P); if (P.sk[s.id] === 5) toast('5레벨! 갈래를 고를 수 있어요'); if (P.sk[s.id] === 10) toast('10레벨! 두 번째 갈래를 고를 수 있어요'); } render(); }
    else if (a === 'fork2') { const s = skFind(P, SEL); if ((P.sk[s.id] || 0) >= 10 && P.fork2[s.id] == null) { P.fork2[s.id] = +t.dataset.i; toast('「' + fork2Of(s)[+t.dataset.i][0] + '」 갈래를 골랐어요'); } render(); }
    else if (a === 'dclaim') { claimTask(+t.dataset.i); render(); }
    else if (a === 'errs') { errandSend(+t.dataset.i); render(); }
    else if (a === 'errc') { errandClaim(); render(); }
    else if (a === 'salv') { if (SEL && SEL[0] === 'i' && !P.inv[+SEL.slice(1)].lk) { salvage(+SEL.slice(1)); SEL = null; render(); } }
    else if (a === 'svon') { const it = SEL && SEL[0] === 'i' ? P.inv[+SEL.slice(1)] : null; PANEL = 'inv'; SALV = new Set(); SALVC = 0; if (salvOk(it)) SALV.add(it.uid); SEL = null; render(); }
    else if (a === 'lock') { const it = SEL && SEL[0] === 'i' ? P.inv[+SEL.slice(1)] : null; if (it && !it.g) { if (it.lk) delete it.lk; else it.lk = 1; toast(it.lk ? '잠갔어요 · 팔기·분해·내려놓기에서 빠져요' : '잠금을 풀었어요'); } render(); }
    else if (a === 'slot') { const i = +t.dataset.i, o = P.slots.indexOf(SEL); if (o >= 0) P.slots[o] = P.slots[i]; P.slots[i] = SEL; render(); }
    else if (a === 'fork') { const s = skFind(P, SEL); if ((P.sk[s.id] || 0) >= 5 && P.fork[s.id] == null) { P.fork[s.id] = +t.dataset.i; toast('「' + s.fork[+t.dataset.i][0] + '」 갈래를 골랐어요'); } render(); }
    else if (a === 'chap') { goChapter(+t.dataset.i); return; }
    else if (a === 'diff') { setDiff(+t.dataset.i); return; }
    else if (a === 'spb') { const S = spOf(P); if (S.lv >= 5 && !S.br && SPB[t.dataset.i]) { S.br = t.dataset.i; toast('「' + SPB[S.br].n + '」(으)로 자랐어요'); save(); } render(); }
    else if (a === 'spp') { spPick(+t.dataset.k, +t.dataset.i); render(); }
    else if (a === 'roam') { roamOpen(); return; }
    else if (a === 'twgo') { twStart(+t.dataset.i); return; }
    else if (a === 'go') { const w = G.Wd.wps[+t.dataset.i]; P.x = w.x + .8; P.y = w.y + .8; G.cam = [P.x, P.y]; closePanel(); sfx('dodge'); }
    else if (a === 'accept') { qSet(t.dataset.q, 1); toast('「' + QUESTS[t.dataset.q].n + '」을(를) 맡았어요'); closePanel(); }
    else if (a === 'finish') finishQuest(t.dataset.q);
    else if (a === 'ident') { let n = 0; for (const it of P.inv) if (!it.g && !it.id && P.gold >= 15) { P.gold -= 15; it.id = true; n++; } toast(n + '개 감정했어요'); sfx('ench'); render(arg); }
    else if (a === 'smith') { PANEL = 'smith'; SEL = null; render(); }
    else if (a === 'shop') { PANEL = 'inv'; SHOP = shopFresh(); SEL = null; render(); }
    else if (a === 'ench') { const it = SEL[0] === 'e' ? P.eq[SEL.slice(1)] : P.inv[+SEL.slice(1)], m = t.dataset.m; if (!count(m)) return; const r = enchant(it, m); if (!r.ok) { toast(r.msg); return; } useGood(m); calc(P); render(); toast(r.msg); forgeEnch(it, r); }
    else if (a === 'kit') { const K = kitCached(P), n = kitApply(P, K.plan); KITC = null; if (n) { sfx('pick'); toast(n + '군데 바꿔 입었어요'); save(); } render(); }
    else if (a === 'afk') { const it = SEL[0] === 'e' ? P.eq[SEL.slice(1)] : P.inv[+SEL.slice(1)], i = +t.dataset.i; if (it) { if (it.afk === i) delete it.afk; else it.afk = i; } render(); }
    else if (a === 'reroll') { const it = SEL[0] === 'e' ? P.eq[SEL.slice(1)] : P.inv[+SEL.slice(1)], kind = encKind(BASE[it.b]), cost = rerollCost(it); if (P.gold < cost) return; if (kind && !useGood(kind === 'weapon' ? 'hone' : 'glue')) return; P.gold -= cost; const i = reroll(it); calc(P); render(); if (i === false) toast('바뀌지 않았어요'); else { const tx = afxText(it.af[i][0], it.af[i][1], P.cls); toast('새 옵션: ' + tx); forgeFx(it, 'reroll', '새 옵션!', tx); } }
    else if (a === 'respec') { const kd = t.dataset.k; if (CONF === kd) { CONF = null; doRespec(kd); } else CONF = kd; render(); }
    else if (a === 'board') { PANEL = 'board'; SEL = null; render(); }
    else if (a === 'skillp') { PANEL = 'skill'; SEL = null; render(); }
    else if (a === 'tr') { const k2 = 't' + t.dataset.i; if (SEL && SEL[0] === 'b') { const bi = +SEL.slice(1), ti = +t.dataset.i, o = P.board[bi]; P.board[bi] = P.shd[ti]; P.shd.splice(ti, 1); if (o) P.shd.push(o); SEL = null; calc(P); sfx('pick'); } else SEL = SEL === k2 ? null : k2; render(); }
    else if (a === 'hx') { const i = +t.dataset.i, B = P.board; if (SEL && SEL[0] === 't') { const ti = +SEL.slice(1), o = B[i]; B[i] = P.shd[ti]; P.shd.splice(ti, 1); if (o) P.shd.push(o); SEL = null; calc(P); sfx('pick'); }
      else if (SEL && SEL[0] === 'b' && SEL !== 'b' + i) { const j = +SEL.slice(1); [B[i], B[j]] = [B[j], B[i]]; SEL = null; calc(P); sfx('pick'); } else SEL = B[i] || SEL === 'b' + i ? (SEL === 'b' + i ? null : 'b' + i) : null; render(); }
    else if (a === 'unhx') { const i = +SEL.slice(1); if (P.board[i] && P.shd.length < SHD_MAX) { P.shd.push(P.board[i]); P.board[i] = null; calc(P); } SEL = null; render(); }
    else if (a === 'merge') { const c = t.dataset.k.slice(0, -1), q = +t.dataset.k.slice(-1); let n = 0; P.shd = P.shd.filter(sh => { if (n < 3 && sh.c === c && sh.q === q) { n++; return false; } return true; }); if (n === 3) { P.shd.push({ c, q: q + 1 }); sfx('ench'); toast(SHARD[c].n + ' ' + SHQ[q + 1] + '을 만들었어요'); } SEL = null; render(); }
    else if (a === 'gonpc') { const id = t.dataset.id, at = G.Wd.npcAt[id]; if (at) { G.P.goal = { k: 'npc', id, x: at[0], y: at[1], r: 1.4 }; G.P.path = [at[0] + .6, at[1] + .6]; } closePanel(); } // 할 일 창에서 바로 걸어가기 (2026-12-05)
    else if (a === 'quest') { PANEL = 'quest'; render(); } else if (a === 'help') { PANEL = 'help'; render(); } else if (a === 'opt') { PANEL = 'opt'; render(); } else if (a.startsWith('o:')) optAct(a.slice(2));
    else if (a === 'lang') { save(); cloudFlush(); location.href = LANG === 'en' ? '/games/sky' : '/en/sky'; }
    else if (a === 'mute') { A.muted = !A.muted; try { localStorage.setItem('sky_mute', A.muted ? '1' : '0'); } catch (er) {} optAudio(); render(); }
    else if (a === 'title') { save(); G = null; title(); }
    else if (a === 'quit') { save(); close(); }
    else if (a === 'pick') { TSEL = t.dataset.cls; title(); }
    else if (a === 'start') { // 기록이 있는데 '처음부터'를 누르면 한 번 더 확인(한 번에 지워지지 않게, 2026-12-05)
      if (t.dataset.n === '1' && loadSave(TSEL) && !t.dataset.ok) { const o = t.textContent; t.dataset.ok = '1'; t.textContent = '정말 지울까요? 한 번 더 누르면 지워져요'; t.style.background = '#e8604e'; t.style.color = '#fff'; setTimeout(() => { if (t.isConnected) { delete t.dataset.ok; t.textContent = o; t.style.background = t.style.color = ''; } }, 3500); return; }
      startFrom(t.dataset.n === '1'); }
  };
}
function drawMap(c) {
  if (!c) return; const Wd = G.Wd, P = G.P, w = Math.min(860, (panel.clientWidth || innerWidth) - 60), d = Math.min(2, window.devicePixelRatio || 1);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const s2 of Wd.islands) for (const [a, b] of s2.poly) { const [sx, sy] = iso(a, b); x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
  const pad = 30, sc = Math.min((w - pad * 2) / (x1 - x0), (Math.max(innerHeight * .62, innerHeight - 125) - pad * 2) / (y1 - y0 + 30)), h = (y1 - y0 + 30) * sc + pad * 2;
  c.width = w * d; c.height = h * d; c.style.height = h + 'px'; const g = c.getContext('2d'); g.scale(d, d);
  const M = (a, b) => { const [sx, sy] = iso(a, b); return [pad + (sx - x0) * sc, pad + (sy - y0) * sc]; };
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#9ccbea'); bg.addColorStop(1, '#e4f0f6'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (const s2 of Wd.order || Wd.islands) { const pts = s2.poly.map(([a, b]) => M(a, b)); g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b + 7) : g.moveTo(a, b + 7)); g.closePath(); g.fillStyle = '#8a6a48'; g.fill();
    g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fillStyle = s2.kind === 'rock' ? '#9ab878' : s2.kind === 'town' ? '#a8d488' : '#94c870'; g.fill(); g.strokeStyle = '#5f8a3a'; g.lineWidth = 1.5; g.stroke(); }
  for (const b of Wd.bridges) { g.fillStyle = b.broken ? '#8a6a50' : '#c8a070'; for (const i of b.cells) { const [a, bb] = M(i % Wd.W + .5, ((i / Wd.W) | 0) + .5); g.fillRect(a - 2.5, bb - 1.5, 5, 3); } if (b.broken) { const i = b.cells[b.cells.length >> 1], [a, bb] = M(i % Wd.W + .5, ((i / Wd.W) | 0) + .5); g.font = '700 11px system-ui'; g.textAlign = 'center'; g.fillStyle = '#a83a2a'; g.fillText('끊어진 다리', a, bb - 8); } }
  const T = Wd.islands[Wd.town]; { const [a, b] = M(T.cx, T.cy); g.fillStyle = '#d8d0c0'; g.beginPath(); g.ellipse(a, b, 3.2 * sc * 32, 3.2 * sc * 16, 0, 0, TAU); g.fill(); }
  g.font = '800 12px system-ui'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)';
  const lab = (s2, t) => { const [a, b] = M(s2.cx, s2.cy - s2.r * .9); g.fillStyle = '#3a4a2a'; g.strokeText(t, a, b); g.fillText(t, a, b); };
  for (const s2 of Wd.islands) if (s2.name) lab(s2, s2.name);
  if (G.today != null) { const s2 = Wd.islands[G.today], [a, b] = M(s2.cx, s2.cy - s2.r * .9); g.font = '800 11px system-ui'; g.fillStyle = '#c07a10'; g.strokeText('★ 오늘의 섬', a, b + 14); g.fillText('★ 오늘의 섬', a, b + 14); }
  if (G.chest) { const [a, b] = M(G.chest.x, G.chest.y); g.fillStyle = '#ffd166'; g.strokeStyle = '#7a5a20'; g.lineWidth = 1.5; g.fillRect(a - 5, b - 4, 10, 8); g.strokeRect(a - 5, b - 4, 10, 8); }
  if (Wd.signAt && P.daily) { const [a, b] = M(...Wd.signAt); g.fillStyle = '#e8b05a'; g.strokeStyle = '#7a5a20'; g.lineWidth = 1.2; g.fillRect(a - 4, b - 4, 8, 8); g.strokeRect(a - 4, b - 4, 8, 8); }
  for (const k2 in Wd.npcAt) { const [a, b] = M(...Wd.npcAt[k2]); g.fillStyle = '#ffd166'; g.strokeStyle = '#7a5a20'; g.lineWidth = 1.2; g.beginPath(); g.arc(a, b, 4, 0, TAU); g.fill(); g.stroke(); }
  for (const wp of Wd.wps) { const [a, b] = M(wp.x, wp.y); g.fillStyle = wp.on ? '#9fe4ff' : '#c8c0b0'; g.strokeStyle = '#3a5a7a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a, b - 7); g.lineTo(a + 5, b); g.lineTo(a, b + 7); g.lineTo(a - 5, b); g.closePath(); g.fill(); g.stroke(); }
  // 적 무리(빨간 점) · 어둠 굴 · 바람 사당 · 놀이판 (12/6 TAB 큰 지도)
  for (const pk of G.packs) if (pk.mobs && pk.mobs.some(m => !m.dead)) { const [a, b] = M(pk.x, pk.y); g.fillStyle = pk.boss ? '#c02a2a' : '#e8604a'; g.globalAlpha = .75; g.beginPath(); g.arc(a, b, pk.boss ? 5 : 3, 0, TAU); g.fill(); g.globalAlpha = 1; }
  if (FUN && FUN.wd === Wd) for (const o of FUN.o) { const [a, b] = M(o.x, o.y);
    if (o.k === 'dg') { g.fillStyle = '#3a1a5a'; g.strokeStyle = '#c9a8ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(a - 8, b + 5); g.quadraticCurveTo(a, b - 14, a + 8, b + 5); g.closePath(); g.fill(); g.stroke(); g.font = '800 11px system-ui'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; const t = `어둠 굴 Lv ${o.lv || dgLv(o)}`; g.strokeText(t, a, b + 18); g.fillStyle = '#5a2a8a'; g.fillText(t, a, b + 18); }
    else if (o.k === 'shrine') { g.fillStyle = FUN_SHR[o.b][2]; g.strokeStyle = '#2a3a4a'; g.lineWidth = 1.5; g.fillRect(a - 3, b - 7, 6, 10); g.strokeRect(a - 3, b - 7, 6, 10); }
    else if (o.k === 'ev') { g.font = '900 15px system-ui'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText('★', a, b + 5); g.fillStyle = o.cd > 0 ? '#b0a080' : '#e0a010'; g.fillText('★', a, b + 5); } }
  // 할 일 목표
  const goals = questGoals();
  for (const [gx, gy] of goals) { const [a, b] = M(gx, gy); g.strokeStyle = '#ff6a4a'; g.lineWidth = 2.5; g.beginPath(); g.arc(a, b, 9, 0, TAU); g.stroke(); g.fillStyle = '#ff6a4a'; g.font = '900 13px system-ui'; g.fillText('!', a, b - 12); }
  { const [a, b] = M(P.x, P.y); g.fillStyle = '#fff'; g.strokeStyle = '#3a5a7a'; g.lineWidth = 2.5; g.beginPath(); g.arc(a, b, 6, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#3a5a7a'; g.font = '800 11px system-ui'; g.fillText('나', a, b - 10); }
}
// 지금 할 일 목표 자리들(지도·화면 가장자리 화살표가 같이 쓴다, 2026-12-05)
function questGoals() { const Wd = G.Wd, P = G.P, goals = []; const q = P.q; const bq = Wd.bridges[Wd.bq];
  if (Wd.ch === 3) ch3Goals(Wd, P, goals);
  if (Wd.ch >= 4) chXGoals(Wd, P, goals);
  else if (Wd.ch === 2) { if (q.q9 && q.q9.s === 1) { const i = bq.cells[bq.cells.length >> 1]; goals.push([i % Wd.W + .5, ((i / Wd.W) | 0) + .5]); }
    if (q.q12 && q.q12.s === 1) { const H2 = Wd.islands[Wd.hill]; goals.push([H2.cx, H2.cy]); }
    if (q.q12 && q.q12.s === 2 && !P.flags[wpk('큰 풍차섬')]) goals.push([Wd.wps[2].x, Wd.wps[2].y]); }
  else {
  if (q.q1 && q.q1.s === 1) { const i = bq.cells[bq.cells.length >> 1]; goals.push([i % Wd.W + .5, ((i / Wd.W) | 0) + .5]); }
  if (q.q3 && q.q3.s === 1) { const H2 = Wd.islands[Wd.hill]; goals.push([H2.cx, H2.cy]); }
  if (q.q3 && q.q3.s === 2 && !P.flags[wpk('바람개비 언덕')]) goals.push([Wd.wps[1].x, Wd.wps[1].y]);
  if (q.q5 && q.q5.s === 1) { const b2 = Wd.bridges[Wd.bq2], i = b2.cells[b2.cells.length >> 1]; goals.push([i % Wd.W + .5, ((i / Wd.W) | 0) + .5]); }
  if (q.q7 && q.q7.s === 1) { const N2 = Wd.islands[Wd.nestI]; goals.push([N2.cx, N2.cy]); }
  if (q.q7 && q.q7.s === 2 && !P.flags[wpk('둥지섬')]) goals.push([Wd.wps[3].x, Wd.wps[3].y]); }
  for (const id in q) if (q[id].s === 2 && qCh(id) === Wd.ch && !(id === 'q7' && !P.flags[wpk('둥지섬')]) && !(id === 'q3' && !P.flags[wpk('바람개비 언덕')]) && !(id === 'q12' && !P.flags[wpk('큰 풍차섬')]) && !(id === 'q17' && !P.flags[wpk('녹슨 정박장')]) && !(CHX[Wd.ch] && id === CHX[Wd.ch].qid[4] && !P.flags[wpk(CHX[Wd.ch].hill)])) goals.push(Wd.npcAt[QUESTS[id].from]);
  return goals.filter(Boolean); }
function finishQuest(id) {
  const P = G.P, q = P.q[id]; if (!q) return;
  if (qCh(id) >= 4) { const R = finishX(id); if (!R) return; sfx('lvl'); save(); closePanel(); say('「' + QUESTS[id].n + '」 완료! 경험치 ' + R[0] + ', ' + R[1] + 'G', '#ffd166'); const I = CHX[qCh(id)].qid; if (id === I[0] || id === I[1]) setTimeout(() => talk('chief'), 300); if (id === I[4]) setTimeout(() => openPanel('end'), 400); return; }
  if (qCh(id) === 3) { const R = finish3(id); if (!R) return; sfx('lvl'); save(); closePanel(); say('「' + QUESTS[id].n + '」 완료! 경험치 ' + R[0] + ', ' + R[1] + 'G', '#ffd166'); if (id === 'q13' || id === 'q14') setTimeout(() => talk('chief'), 300); if (id === 'q17') setTimeout(() => openPanel('end'), 400); return; }
  if (qCh(id) === 2) { const R = finish2(id); if (!R) return; sfx('lvl'); save(); closePanel(); say('「' + QUESTS[id].n + '」 완료! 경험치 ' + R[0] + ', ' + R[1] + 'G', '#ffd166'); if (id === 'q8' || id === 'q9') setTimeout(() => talk('chief'), 300); if (id === 'q12') setTimeout(() => openPanel('end'), 400); return; }
  if (id === 'q4') { if (!useGood('hone', 3)) return; addInv(goods('bhone')); }
  q.s = 3; const R = { q1: [150, 80], q2: [120, 50], q3: [500, 200], q4: [80, 30], q5: [700, 250], q6: [900, 300], q7: [2500, 800] }[id]; gainXp(R[0]); P.gold += R[1];
  if (id === 'q1') addInv(makeItem(CLS_START[P.cls][3], 1, 4, { id: 1, st: 0 }));
  if (id === 'q2') { const it = makeItem('ring1', 2, 5, { id: 1, st: 0 }); addInv(it); setTimeout(() => say(RAR[2].n + ' 장비! ' + itemName(it), RAR[2].c), 1600); }
  if (id === 'q3') addInv(makeItem('sail1', 2, 9, { id: 1, st: 1 }));
  if (id === 'q5') addInv(makeItem('boots1', 2, 12, { id: 1, st: 1 }));
  if (id === 'q6') addInv(makeItem('ear1', 2, 13, { id: 1, st: 1 }));
  if (id === 'q7') { addInv(makeItem('sail2', 2, 16, { id: 1, st: 1 })); addInv(goods('bhone')); addInv(goods('bglue')); }
  sfx('lvl'); save(); closePanel(); say('「' + QUESTS[id].n + '」 완료! 경험치 ' + R[0] + ', ' + R[1] + 'G', '#ffd166');
  if (id === 'q1') setTimeout(() => talk('chief'), 300);
  if (id === 'q3') setTimeout(() => openPanel('end'), 400);
  if (id === 'q5') setTimeout(() => talk('chief'), 300);
  if (id === 'q7') setTimeout(() => openPanel('end'), 400);
}
const NFACE = {}; // NPC 대화창 얼굴: 3D 모델로 뽑은 npc.webp 첫 칸 윗부분 (2026-12-06)
function npcFace(id) { const r = NPCK.indexOf(id); if (r < 0 || !IM.npc) return ''; if (!NFACE[id]) { const c = document.createElement('canvas'); c.width = 144; c.height = 152; const g = c.getContext('2d'); g.drawImage(IM.npc, 20, r * HC[1] + 6, 72, 76, 0, 0, 144, 152); NFACE[id] = c.toDataURL(); } return '<img class="sk-npcf" alt="" src="' + NFACE[id] + '">'; }
function talk(id, auto) { if (!G) return; if (auto && PANEL) return; openPanel('talk', id); }

/* ---------- 처음 화면 ---------- */
let TSEL = 'warden', STARTING = 0, TPICK = 0, DSURE = null, SVSURE = null;
const HEADK = ['warden', 'drifter', 'windcaller', 'trapper', 'ringer'];
// 직업 초상: 컷인 일러스트(힉스필드)가 있으면 윗몸을 잘라 쓰고, 아직 안 받았으면 3D 그림 → 받으면 바꿈 (2026-12-06)
function ciCrop(g, im, W, H, top) { const sw = im.naturalWidth * .82, sh = sw * H / W, sx = (im.naturalWidth - sw) / 2, sy = im.naturalHeight * (top || 0); g.clearRect(0, 0, W, H); g.drawImage(im, sx, sy, sw, Math.min(sh, im.naturalHeight - sy), 0, 0, W, Math.min(H, (im.naturalHeight - sy) * W / sw)); }
function portrait(cls, w) { const c = document.createElement('canvas'), d = 2; c.width = w * d; c.height = w * 1.07 * d; const g = c.getContext('2d');
  const ci = ciImg(cls); if (ci) { ciCrop(g, ci, c.width, c.height, .02); return c; } if (CI_HAS.has(cls)) CI_IM[cls].addEventListener('load', () => ciCrop(g, CI_IM[cls], c.width, c.height, .02), { once: true });
  if (IM[cls]) g.drawImage(IM[cls], 0, 2 * HC[1], HC[0], HC[1], 0, 0, c.width, c.height); else if (IM.heads) g.drawImage(IM.heads, HEADK.indexOf(cls) * HC[0], 0, HC[0], HC[1], 0, 0, c.width, c.height); return c; }
let PULLED = 0;
function title() {
  PANEL = 'title'; panel.hidden = false; ov.classList.remove('play');
  const sv = Object.fromEntries(Object.keys(CLASSES).map(k => [k, loadSave(k)]));
  // 처음 열 때는 마지막으로 한 직업을 골라 둔다(2026-11-17 레딧 피드백: 다른 직업이 열려 기록이 사라진 줄 앎)
  if (!TPICK) { TPICK = 1; let bt = 0; for (const k in sv) if (sv[k] && (sv[k].t || 0) > bt) { bt = sv[k].t || 0; TSEL = k; } }
  const s = sv[TSEL];
  panel.innerHTML = `<div class="sk-bx sk-title"><button class="sk-x" data-a="quit" aria-label="나가기">✕</button><div class="t">끊어진 하늘</div><div class="s">7장 · 직업 5개 · 설치 없이 무료</div><p style="font-size:13px;line-height:1.7;color:#5a4a36;margin:4px 0">${STORY_INTRO.map(esc).join('<br>')}</p><div class="sk-cls">${Object.keys(CLASSES).map(k => `<div class="sk-cl${TSEL === k ? ' on' : ''}" data-a="pick" data-cls="${k}"><span data-po="${k}"></span><b>${CLASSES[k].name}</b><small style="color:#3a7fa8;margin-top:2px">${sv[k] ? lvT(sv[k].lv) : k === 'warden' && !Object.values(sv).some(Boolean) ? '처음이라면 추천' : '새 이음꾼'}</small></div>`).join('')}</div><div class="sk-cdesc"><b>${CLASSES[TSEL].name}</b> · ${esc(CLASSES[TSEL].desc)}</div>
    ${s ? `<button class="sk-b p" data-a="start" data-n="0">${CLASSES[TSEL].name} 이어하기 (${s.lv}레벨)</button><button class="sk-b" data-a="start" data-n="1">처음부터 (기록 지움)</button>` : `<button class="sk-b p" data-a="start" data-n="1">이 직업으로 시작</button>`}
    <p style="font-size:11px;color:#8a7458;margin:8px 0 0">${pcode() ? '기록은 이 기기와 5락실 프로필(복구 코드)에 저장돼요. 다른 기기에서도 같은 복구 코드로 이어 할 수 있어요.' : '기록은 이 기기에 저장돼요. 5락실 프로필을 만들면 다른 기기에서도 이어 할 수 있어요.'}${PULLED ? ' · 다른 기기 기록을 불러왔어요' : ''}</p></div>`;
  panel.querySelectorAll('[data-po]').forEach(el => el.replaceWith(portrait(el.dataset.po, 84))); bindPanel();
}
function startFrom(fresh) {
  if (fresh && loadSave(TSEL) && !panel.querySelector('[data-sure]')) { const b = panel.querySelector('[data-n="1"]'); b.dataset.sure = 1; b.textContent = '정말 지울까요? 한 번 더 누르면 지워져요'; return; }
  const S = fresh ? newSave(TSEL) : loadSave(TSEL); if (STARTING) return; STARTING = 1;
  const go = () => { STARTING = 0; PANEL = null; panel.hidden = true; panel.innerHTML = ''; ov.classList.add('play'); MINI = null; startGame(S); save(); last = performance.now(); };
  if (IM[S.cls]) return go(); panel.querySelectorAll('[data-a="start"]').forEach(b => { b.disabled = true; b.textContent = '불러오는 중…'; }); return loadHero(S.cls).then(go);
}

/* ---------- 반복 ---------- */
function loop(t) {
  raf = requestAnimationFrame(loop); perfTick(t - last); const dt = Math.min(.1, (t - last) / 1000); last = t;
  if (G && !PANEL) { acc += dt; let n = 0; while (acc >= STEP && n < 6) { update(STEP); acc -= STEP; n++; } if (n === 6) acc = 0; }
  draw();
}
function fs() { const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) return; const r = ov.requestFullscreen || ov.webkitRequestFullscreen; if (!r) return; try { const p = r.call(ov, { navigationUI: 'hide' }); if (p && p.then) p.then(() => layout()).catch(() => {}); } catch (e) {} }
function open() { ov.hidden = false; document.documentElement.style.overflow = 'hidden'; layout(); audioInit(); if (TOUCH.on) fs(); G = null; Promise.all([assets(), cloudPull().then(n => { PULLED = n || 0; })]).then(() => { layout(); title(); }); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
function close() { save(); cloudFlush(); cancelAnimationFrame(raf); ov.hidden = true; document.documentElement.style.overflow = ''; panel.hidden = true; PANEL = null; if (A.ctx) A.ctx.suspend(); const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {} } const P = G && G.P; G = null; opts.onExit && opts.onExit(P ? { lv: P.lv, cls: P.cls } : null); }
window.SkyGame = {
  boot(o) { opts = o || {}; if (!ov) mkDom(); assets();
    if (DEBUG) window.__sky = { open, G: () => G, mobdef: () => MOBDEF, build: (lv, en) => { const P = G.P; if (P.lv < lv) gainXp(xpNeed(P.lv) * (lv - P.lv) * 3); if (P.lv < lv) { P.pts += 5 * (lv - P.lv); P.skp += lv - P.lv; } P.lv = Math.max(P.lv, lv); /* r16 'Lv56인데 한 자리 피해': 시험 캐릭터가 레벨만 올라 점수·무기가 빠졌음 → 점수를 먼저 나눠 무기 조건을 채움 */ { const st = CLASSES[P.cls].stat, top = Object.keys(st).sort((a2, b2) => st[b2] - st[a2]); P.sp = P.sp || {}; P.sp[top[0]] = (P.sp[top[0]] || 0) + Math.ceil(P.pts * .6); P.sp.vit = (P.sp.vit || 0) + Math.floor(P.pts * .4); P.pts = 0; calc(P); } for (const s of ["weapon", "off", "helm", "armor", "legs", "inner", "cloak", "gloves", "belt", "boots", "ring1", "ring2", "amulet", "ear", "sail"]) { let it = null; for (let k = 0; k < 3000; k++) { const d = rollDrop(lv, 400, P.cls); if (d.g || !(d.r >= 2)) continue; d.id = true; if (canWear(P, d)) continue; const bs = BASE[d.b].s; if (bs !== s && !(bs === "ring" && /^ring/.test(s))) continue; it = d; break; } if (it) { if (encKind(BASE[it.b])) it.en = en || 5; P.eq[s] = it; } } const sk = SKILLS[P.cls].map(s => s.id); for (const id of sk) P.sk[id] = Math.min(12, 2 + (lv >> 2)); P.slots = [sk[0], sk[1], sk[2], P.lv >= 6 ? "ult" : sk[3]]; for (const id of sk) if (P.fork[id] == null) P.fork[id] = 0; { const st = CLASSES[P.cls].stat, top = Object.keys(st).sort((a2, b2) => st[b2] - st[a2]); P.sp = P.sp || {}; P.sp[top[0]] = (P.sp[top[0]] || 0) + Math.ceil(P.pts * .6); P.sp.vit = (P.sp.vit || 0) + Math.floor(P.pts * .4); P.pts = 0; P.skp = 0; P.flags.wv = { LP: 25, UP: 25, BS: 25, PB: 25, SL: 25 }; } calc(P); P.hp = P.mhp; P.wind = P.mwind; return Object.keys(P.eq).filter(k => P.eq[k]).length; }, drop: (l, f) => rollDrop(l, f || 0, G.P.cls), luck: () => luckBonus(G.P), reroll: it => reroll(it), shop: () => makeShop(), spawn: (t, x, y, lv) => { const m = mkMob(t, x, y, lv || G.P.lv, 0); m.st = "chase"; G.mobs.push(m); return m; }, isl: () => ISL, knock: (m, dx, dy, f) => knock(m, dx, dy, f), holeAt: (x, y) => holeAt(G.Wd, x, y), cam: (v) => { OPT.cam = v; if (G) G.camZ = 0; }, trk: () => TRK && { ch: TRK.ch, ok: TRK.ok, bad: TRK.bad, t: TRK.el.currentTime }, CHX, data: () => ({ BASES, GOODS, UNIQ, C2: C2BASES.map(b => b.id), C3: C3BASES.map(b => b.id) }), start(cls, fresh) { TSEL = cls || 'warden'; return startFrom(fresh !== false); }, loadHero, skills() { return SKILLS[G.P.cls].map(s => s.id); }, step(n) { for (let i = 0; i < n; i++) update(STEP); }, draw, god(b) { G.god = b; }, tp(x2, y2) { G.P.x = x2; G.P.y = y2; G.cam = [x2, y2]; }, panel: openPanel, close: closePanel, give(id, r) { addInv(makeItem(id, r || 0, 5)); }, goods(g, n) { addInv(goods(g, n)); }, lv(n) { gainXp(xpNeed(G.P.lv) * n); }, keys: KEYS, press, talk, layout, hit: hitMob, basic: resolveBasic, toss: () => TOSS, tossEdge, dualPick, dualSk, skList, tb: () => TB, tbGust, tbOnToss, rword: () => RWORD, perf: () => ({ all: perfStat(PERF.all), boss: perfStat(PERF.boss) }), forge: forgeFx, forgeEnch, forgeAt(ms) { cancelAnimationFrame(FORGE.raf); for (let t = 0; t <= ms; t += 1000 / 60) FORGE.frame(FORGE.t0 + t); cancelAnimationFrame(FORGE.raf); }, ench(i, m) { const it = G.P.inv[i]; it.id = true; const r = enchant(it, m); calc(G.P); forgeEnch(it, r); return r; }, dbg: { drawParts, drawFx, drawMob, drawDrop, drawHero, hud, view }, chap: goChapter, fq: finishQuest, audio: () => (audioInit(), A), ult: castUlt, wingCheck, gearUp, upChipTick, chUniq, rollDrop, mkUniq, chD, FOE_OF, UQ_POOL, walk: (x2, y2) => walk(G.Wd, x2, y2), fun: () => FUN, mouse: () => MOUSE, touch: () => TOUCH, trkWant, bedWant, bed: () => BED && { k: BED.k, t: BED.el.currentTime }, btns: () => BTN.map(b => ({ k: b.k, x: b.x, y: b.y, w: b.w, h: b.h })), w2s(wx, wy) { const V = view(), [a, b2] = iso(wx, wy); return [a * V.Z + V.ox, b2 * V.Z + V.oy]; }, funRunner, funEvStart, funBoom, runeInsert, runeWord, asellOk, dgGo, dgOn, ufocOf, ambOn, AMB, grail(i) { const R = GRAIL[i], it = makeItem(R.base, 3, 40, { u: R.id }); it.id = true; const s = BASE[R.base].s; G.P.eq[s === 'ring' ? 'ring1' : s] = it; calc(G.P); return [R.g, G.P.mhp, JSON.stringify(G.P.gfx), G.P.crit, G.P.skb.join('')]; }, ungrail() { for (const k in G.P.eq) if (G.P.eq[k] && G.P.eq[k].u && GRK[G.P.eq[k].u]) delete G.P.eq[k]; calc(G.P); }, grailDrop, synS, hz: () => HZ.length, twPrize, twMods, cx: () => codexHtml(''), amb: () => AMBS && { ch: AMBS.ch, step: AMBS.step, fight: AMBS.fight, boss: AMBS.boss }, calc, cast: castSkill, demo: () => ({ DEMO, lock: [3, 4, 7].map(demoLock) }), jrDie, jrNow, jr: () => JR, skLv, itemCard: (it) => itemCard(it, G.P) };
    return { open }; },
};
})();
