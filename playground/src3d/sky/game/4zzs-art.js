// 12/9 블라인드 평가 '그림체가 셋으로 갈림': 대화창 초상(만화풍 일러스트 31장)이 게임 속 3D 장난감 모습과 따로 놀았다.
// → 대화창도 게임 속 모델을 그대로 찍은 초상(ci_<키>, render.mjs)을 쓴다. 만화풍 원본은 portraits/ 에 그대로 두고 #skydebug-artoff 로 볼 수 있음.
const ART = { off: /artoff/.test(location.hash) };
const ARTCI = { 'boss1-heron': 'heron', 'boss3-airship': 'rustship', 'boss4-oldtree': 'oldtree', 'boss5-whale': 'whale', 'boss6-gatekeeper': 'gatekeeper', hanui: 'windlord',
  'merchant-eolle': 'merchant', storyteller: 'sage', 'chief1-deulme': 'deulme', 'chief2-daedeulbo': 'daedeulbo', 'chief3-datjul': 'datjul', /* r53: 바람탑 만남 인물 셋은 각자 손그림 초상 */ guildhead: 'guildhead', anchorlead: 'anchorlead', sentinel: 'sentinel', villagegirl: 'villagegirl',
  warden: 'warden', drifter: 'drifter', windcaller: 'windcaller', trapper: 'trapper', ringer: 'ringer' };
function artCi(k) { if (!k || ART.off) return null; if (ARTCI[k]) return ARTCI[k]; if (/^chief\d/.test(k)) return 'chief'; if (/^smith\d/.test(k)) return 'smith'; return null; }
{ const f = tkImg; tkImg = function (k) { const c = artCi(k); if (!c) return f.apply(this, arguments); let im = TK.img[k]; if (!im) { im = TK.img[k] = new Image(); im.decoding = 'async'; im.src = IMG + 'ci_' + c + '.webp?v=__ASSETV__'; } return im; }; }
// 기술 그림 한 벌(skicons.webp)도 12/9 게임 속 3D 모습에 맞춘 새 그림으로 바꿈(예전 칠한 그림은 칸마다 테가 있어 안쪽만 잘라 썼음) → 새 그림은 칸 전체를 씀
for (const k in R33CROP) R33CROP[k] = R33CROP[k].map(() => [4, 4, 120]);
