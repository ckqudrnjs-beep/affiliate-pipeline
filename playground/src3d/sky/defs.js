// 끊어진 하늘 스프라이트 정의. 프레임 순서는 static/js/sky.js 의 SPR 과 같아야 한다.
export const HFRAMES = ['idle0', 'idle1', 'run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'atk0', 'atk1', 'atk2', 'atk3', 'cast0', 'cast1', 'cast2', 'hurt', 'dodge', 'die0', 'die1', 'idle2', 'idle3', 'run6', 'run7']; // 뒤 4칸은 2026-12-06 추가(앞 번호 유지)
const base = (idle, atk, cast) => ({
  idle0: [idle, .2], idle1: [idle, .7], idle2: [idle, .45], idle3: [idle, .95],
  run0: ['Running_A', 0], run1: ['Running_A', 1 / 8], run2: ['Running_A', 2 / 8], run3: ['Running_A', 3 / 8], run4: ['Running_A', 4 / 8], run5: ['Running_A', 5 / 8], run6: ['Running_A', 6 / 8], run7: ['Running_A', 7 / 8],
  atk0: [atk[0], atk[1]], atk1: [atk[0], atk[2]], atk2: [atk[0], atk[3]], atk3: [atk[0], atk[4]],
  cast0: [cast[0], cast[1]], cast1: [cast[0], cast[2]], cast2: [cast[0], cast[3]],
  hurt: ['Hit_A', .35], dodge: ['Dodge_Forward', .35], die0: ['Death_A', .4], die1: ['Death_A', .98],
});
export const HEROES = {
  warden: { // 방패지기: 창 + 둥근 방패, 쇠빛 갑옷에 하늘색 천
    model: 'Knight', show: ['Round_Shield', 'Knight_Helmet', 'Knight_Cape'], spear: 1, height: 1.0,
    tint: { Knight_Cape: '#2a7a96', Knight_Body: '#c9ccd2', Knight_ArmLeft: '#c9ccd2', Knight_ArmRight: '#c9ccd2', Knight_LegLeft: '#7a6a58', Knight_LegRight: '#7a6a58', Round_Shield: '#d9b26a' },
    frames: base('Idle', ['Thrust', .36, .5, .6, .68], ['Block', .2, .45, .7]),
    // 2026-12-06 Meshy 3D 모델(사진→3D, 뼈대·동작 Meshy). 예전 KayKit 기사 설정은 model/show/tint 그대로 남김(되돌리기용: mclips 지우면 됨)
    mclips: { Idle: 'idle', Running_A: 'run', Thrust: 'atk', Block: 'cast', Hit_A: 'hurt', Dodge_Forward: 'dodge', Death_A: 'die' }, shield: 'Round_Shield',
    mount: { r: { p: [0, 0, 0], r: [0, 0, 0], s: 60 }, l: { b: 'LeftForeArm', p: [0, 18, 0], r: [0, 0, 0], s: 60 } },
  },
  drifter: { // 떠돌이 검객: 쌍검, 짙은 청록 겉옷 + 붉은 망토
    model: 'Rogue', show: ['Rogue_Cape'], extra: [['Knight', '1H_Sword', 'handslotr'], ['Knight', '1H_Sword_Offhand', 'handslotl']], height: .98,
    tint: { Rogue_Body: '#3a4a82', Rogue_Cape: '#b0443a', Rogue_ArmLeft: '#3a4a82', Rogue_ArmRight: '#3a4a82', Rogue_LegLeft: '#3a3640', Rogue_LegRight: '#3a3640', '1H_Sword': '#e8eef4' },
    frames: base('Idle', ['Atk', .2, .35, .5, .65], ['Cast', .2, .45, .7]), mclips: { Idle: 'idle', Running_A: 'run', Atk: 'atk', Cast: 'cast', Hit_A: 'hurt', Dodge_Forward: 'dodge', Death_A: 'die' },
    mweap: [['fn', 'sword', 'RightHand', { ir: [Math.PI / 2, 0, 0], s: 46 }], ['fn', 'sword', 'LeftHand', { ir: [Math.PI / 2, 0, 0], s: 46 }]], /* r33: KayKit 칼(하얗게 칠해 판때기처럼 보였음) 대신 쇠 재질 칼(render.html sword) */
  },
  trapper: { // 덫사냥꾼: 한손 석궁, 두건, 풀빛 가죽옷
    model: 'Rogue_Hooded', show: ['1H_Crossbow', 'Rogue_Cape'], height: .98,
    tint: { Rogue_Body: '#6a7a3a', Rogue_Cape: '#4a5a2a', Rogue_ArmLeft: '#7a6a48', Rogue_ArmRight: '#7a6a48', Rogue_LegLeft: '#4a3a2a', Rogue_LegRight: '#4a3a2a', Rogue_Head_Hooded: '#5a6a30' },
    frames: base('Idle', ['Atk', .2, .35, .5, .65], ['Cast', .2, .45, .7]), mclips: { Idle: 'idle', Running_A: 'run', Atk: 'atk', Cast: 'cast', Hit_A: 'hurt', Dodge_Forward: 'dodge', Death_A: 'die' },
    mweap: [['fn', 'crossbow', 'RightHand', { ir: [0, 0, 0], s: 60 }]], /* r33: 하얀 활대 KayKit 석궁 대신 나무·쇠 석궁(render.html crossbow) */
  },
  ringer: { // 종지기: 망치 + 손종, 보랏빛 옷 + 금빛 망토
    model: 'Barbarian', show: ['Barbarian_Cape'], hammer: 1, handbell: 1, height: 1.02,
    tint: { Barbarian_Body: '#6a5a96', Barbarian_Cape: '#d8a84a', Barbarian_ArmLeft: '#c8a888', Barbarian_ArmRight: '#c8a888', Barbarian_LegLeft: '#3a3450', Barbarian_LegRight: '#3a3450' },
    frames: base('Idle', ['Atk', .2, .35, .5, .65], ['Cast', .2, .45, .7]), mclips: { Idle: 'idle', Running_A: 'run', Atk: 'atk', Cast: 'cast', Hit_A: 'hurt', Dodge_Forward: 'dodge', Death_A: 'die' },
    mweap: [['fn', 'hammer', 'RightHand', { ir: [Math.PI, 0, 0], ip: [0, .22, 0], s: 50 }], ['fn', 'handBell', 'LeftHand', { ir: [Math.PI, 0, 0], s: 46 }]],
  },
  windcaller: { // 바람술사: 지팡이, 흰 하늘빛 옷 + 바람 리본, 모자 없음
    model: 'Mage', show: ['2H_Staff', 'Mage_Cape'], ribbon: '#8fd8ff', height: 1.0,
    tint: { Mage_Body: '#a8d4f0', Mage_Cape: '#3a7fb8', Mage_ArmLeft: '#a8d4f0', Mage_ArmRight: '#a8d4f0', Mage_LegLeft: '#5a6a84', Mage_LegRight: '#5a6a84' },
    glow: { '2H_Staff': '#9fe4ff' },
    frames: base('Idle', ['Atk', .2, .35, .5, .65], ['Cast', .2, .45, .7]), mclips: { Idle: 'idle', Running_A: 'run', Atk: 'atk', Cast: 'cast', Hit_A: 'hurt', Dodge_Forward: 'dodge', Death_A: 'die' },
    mweap: [['fn', 'staff', 'RightHand', { ir: [Math.PI, 0, 0], s: 56 }]], /* r33: 하얗게 빛나던 KayKit 지팡이 대신 나무·놋쇠·하늘빛 돌(render.html staff) */
  },
};
const npcF = a => ({ idle0: [a, .2], idle1: [a, .45], idle2: [a, .7], idle3: [a, .95] });
export const NPCS = { // 마을 사람: 정면(아래쪽) 1방향, 대기 2장
  chief: { model: 'Barbarian', show: ['Barbarian_Cape'], height: 1.0, tint: { Barbarian_Body: '#b8a27a', Barbarian_Cape: '#6a8a4a', Barbarian_LegLeft: '#6a5a48', Barbarian_LegRight: '#6a5a48', Barbarian_ArmLeft: '#c8b090', Barbarian_ArmRight: '#c8b090' }, frames: npcF('Idle') },
  smith: { model: 'Barbarian', show: ['1H_Axe'], height: 1.02, tint: { Barbarian_Body: '#8a5a3a', Barbarian_LegLeft: '#4a3a2a', Barbarian_LegRight: '#4a3a2a' }, frames: npcF('Idle') },
  merchant: { model: 'Rogue', show: ['Rogue_Cape'], height: .96, tint: { Rogue_Body: '#d8a84a', Rogue_Cape: '#a84a3a', Rogue_LegLeft: '#5a4a3a', Rogue_LegRight: '#5a4a3a' }, frames: npcF('Idle') },
  sage: { model: 'Mage', show: ['Mage_Hat', 'Spellbook_open'], height: .98, tint: { Mage_Body: '#7a6aa8', Mage_Hat: '#5a4a88', Mage_LegLeft: '#4a3a68', Mage_LegRight: '#4a3a68' }, frames: npcF('Idle') },
};
// 12/9 대화창 초상 전용(마을 아틀라스에는 안 들어감): 만화풍 초상 대신 게임 속 3D 모습으로(render.mjs ci_<키>)
export const PNPCS = {
  guildhead: { model: 'Rogue', show: ['Rogue_Cape'], height: 1.0, tint: { Rogue_Body: '#4a7a5a', Rogue_Cape: '#2f5a44', Rogue_LegLeft: '#3a3a30', Rogue_LegRight: '#3a3a30' }, frames: npcF('Idle') },
  anchorlead: { model: 'Barbarian', show: ['Barbarian_Cape'], height: 1.02, tint: { Barbarian_Body: '#5a6a7a', Barbarian_Cape: '#8a6a3a', Barbarian_LegLeft: '#3a3a3a', Barbarian_LegRight: '#3a3a3a' }, frames: npcF('Idle') },
  sentinel: { model: 'Knight', show: ['Knight_Helmet', 'Knight_Cape'], height: 1.0, tint: { Knight_Cape: '#8a3a3a', Knight_Body: '#9aa0a8', Knight_LegLeft: '#5a4a3a', Knight_LegRight: '#5a4a3a' }, frames: npcF('Idle') },
  villagegirl: { model: 'Rogue', show: [], height: .9, tint: { Rogue_Body: '#c86a7a', Rogue_LegLeft: '#6a4a3a', Rogue_LegRight: '#6a4a3a' }, frames: npcF('Idle') },
};
// 몹 프레임: [상태, 진행 0~1]
export const MFRAMES = [['idle', 0], ['idle', .5], ['move', 0], ['move', .25], ['move', .5], ['move', .75], ['atk', 0], ['atk', .5], ['atk', 1], ['hurt', 0], ['die', 0], ['die', 1]];
export const MOBS = {
  fluff: { model: 'fluff', cell: [96, 96, 48, 84] },
  fluffking: { meshy: 1, mstyle: 'hop', model: 'fluff', crown: 1, col: 0x4e4460, tip: 0x2e2638, feet: 0x1e1820, eye: 0xff3a2a, scale: 2.4, cell: [240, 260, 120, 236] },
  seed: { model: 'seed', cell: [96, 104, 48, 92] },
  bird: { model: 'bird', cell: [104, 132, 52, 120] },
  keeper: { mfitK: 0.847, meshy: 1, mstyle: 'hop', model: 'marshkeeper', mdir: 'marshkeeper', mfitH: .85, scale: 1.9, cell: [196, 262, 98, 192] }, /* 12/8 메시 Agent 새 모양(갈대 씨앗 껍질을 멘 두꺼비), 예전 씨앗 껍질 짐승 대신 */
  // 1장 뒷부분(갈대 늪·둥지섬)
  shellsnail: { meshy: 1, mstyle: 'sway', model: 'shellsnail', scale: 1.35, cell: [150, 120, 75, 104] },
  mudfluff: { mfitK: 0.745, model: 'fluff', col: 0x6a5034, tip: 0x3e2c1c, feet: 0x2a1e14, eye: 0xffa02a, scale: 1.15, cell: [110, 154, 55, 96] },
  bogpod: { model: 'seed', col: 0x3a5a2a, cell: [96, 104, 48, 92] },
  heronling: { model: 'bird', col: 0x5a6a7a, eye: 0xff5a3a, cell: [104, 132, 52, 120] },
  heron: { meshy: 1, mstyle: 'hop', model: 'heron', scale: 1.9, cell: [260, 300, 130, 282] },
  // 2장 녹슨 풍차 군도
  rustfluff: { mfitK: 0.868, meshy: 1, mstyle: 'hop', model: 'rustfluff', mfitH: 1, scale: 1.1, cell: [106, 150, 53, 92] }, /* 12/8 메시 Agent 새 모양(녹빛 털·바람개비·톱니), 예전 가시 공 색바꿈 대신 */
  boltpod: { model: 'seed', col: 0x4a4a52, cell: [96, 104, 48, 92] },
  rustcrow: { model: 'bird', col: 0x5a3a2a, eye: 0xff8a2a, cell: [104, 132, 52, 120] },
  scarecrow: { model: 'scarecrow', scale: 1.25, cell: [156, 156, 78, 138] },
  cogkeeper: { meshy: 1, mstyle: 'hop', model: 'cogkeeper', mfitH: .72, scale: 1.9, cell: [196, 212, 98, 192] }, /* 12/8 메시 Agent 새 모양(녹슨 쇠 등딱지·톱니 딱정벌레), 예전 씨앗 껍질 색바꿈 대신 */
  creaker: { meshy: 1, mrig: 1, model: 'creaker', scale: 2.3, cell: [270, 300, 135, 270] },
  // 3장 닻 내린 항구
  saltfluff: { mfitK: 0.767, meshy: 1, mstyle: 'hop', model: 'saltfluff', mfitH: 1, scale: 1.15, cell: [110, 154, 55, 96] }, /* 12/8 메시 Agent 새 모양(소금 털·소라 껍데기·게 다리), 예전 가시 공 색바꿈 대신 */
  barnpod: { model: 'seed', col: 0x4a5a5a, cell: [96, 104, 48, 92] },
  gull: { model: 'bird', col: 0xd8dce4, eye: 0xff4a2a, cell: [104, 132, 52, 120] },
  crab: { model: 'crab', scale: 1.4, cell: [150, 120, 75, 104] },
  sailray: { meshy: 1, mstyle: 'float', mfly: .3, model: 'sailray', scale: 1.9, cell: [200, 170, 100, 150] },
  barnkeeper: { meshy: 1, mstyle: 'hop', model: 'barnkeeper', mfitH: .72, scale: 1.9, cell: [196, 212, 98, 192] }, /* 12/8 메시 Agent 새 모양(따개비 소라 껍데기 집게 게), 예전 씨앗 껍질 색바꿈 대신 */
  rustship: { meshy: 1, mstyle: 'float', mfly: .7, model: 'rustship', scale: 1.75, cell: [320, 400, 160, 372] },
  // 4장 거꾸로 숲
  mossfluff: { mfitK: 0.887, meshy: 1, mstyle: 'hop', model: 'mossfluff', mfitH: 1, scale: 1.15, cell: [110, 154, 55, 96] }, /* 12/8 메시 Agent 새 모양(이끼 몸·버섯·덩굴 꼬리), 예전 가시 공 색바꿈 대신 */
  thornpod: { model: 'seed', col: 0x3e5a2a, cell: [96, 104, 48, 92] },
  mothbird: { model: 'bird', col: 0x6a5a7a, eye: 0xc8ff6a, cell: [104, 132, 52, 120] },
  rootling: { model: 'golem', col: 0x6a5038, col2: 0x4a3626, eye: 0x9aff5a, deco: 'moss', scale: 1.3, cell: [140, 150, 70, 136] },
  rootkeeper: { meshy: 1, mstyle: 'hop', model: 'rootkeeper', mfitH: .72, scale: 1.9, cell: [196, 212, 98, 192] }, /* 12/8 메시 Agent 새 모양(이끼 그루터기·버섯·뿌리 다리), 예전 씨앗 껍질 색바꿈 대신 */
  oldtree: { meshy: 1, mstyle: 'sway', model: 'oldtree', scale: 2.2, cell: [300, 340, 150, 316] },
  // 5장 번개 둥지
  stormfluff: { mfitK: 0.791, meshy: 1, mstyle: 'hop', model: 'stormfluff', mfitH: 1, scale: 1.15, cell: [110, 154, 55, 96] }, /* 12/8 메시 Agent 새 모양(먹구름 몸·노란 번개 볏), 예전 가시 공 색바꿈 대신 */
  sparkpod: { model: 'seed', col: 0x3a3a5a, cell: [96, 104, 48, 92] },
  stormbird: { model: 'bird', col: 0x2a3050, eye: 0xfff27a, cell: [104, 132, 52, 120] },
  stormling: { model: 'golem', col: 0x3a4060, col2: 0x262a40, eye: 0xfff27a, deco: 'crystal', dc: 0xfff27a, scale: 1.3, cell: [140, 160, 70, 146] },
  stormkeeper: { meshy: 1, mstyle: 'hop', model: 'stormkeeper', mfitH: .66, scale: 1.9, cell: [196, 212, 98, 192] }, /* 12/8 메시 Agent 새 모양(먹구름 등딱지·번개 수정 거북), 예전 씨앗 껍질 색바꿈 대신 */
  whale: { meshy: 1, mstyle: 'float', mfly: .7, mglow: 0x2a3050, model: 'whale', scale: 1.9, cell: [340, 380, 170, 352] },
  // 6장 가라앉는 옛 도읍
  dustfluff: { mfitK: 0.791, meshy: 1, mstyle: 'hop', model: 'dustfluff', mfitH: 1, scale: 1.15, cell: [110, 154, 55, 96] }, /* 12/8 메시 Agent 새 모양(모래털 몸·바위 투구), 예전 가시 공 색바꿈 대신 */
  stonepod: { model: 'seed', col: 0x6a6458, cell: [96, 104, 48, 92] },
  ashbird: { model: 'bird', col: 0x4a4440, eye: 0xff8a3a, cell: [104, 132, 52, 120] },
  stoneguard: { model: 'golem', col: 0x8a8478, col2: 0x5a564e, eye: 0xff8a3a, deco: 'stone', scale: 1.35, cell: [146, 160, 73, 146] },
  stonekeeper: { meshy: 1, mstyle: 'hop', model: 'stonekeeper', mfitH: .66, scale: 1.9, cell: [196, 212, 98, 192] }, /* 12/8 메시 Agent 새 모양(폐허 벽돌 등딱지 짐승), 예전 씨앗 껍질 색바꿈 대신 */
  gatekeeper: { mfitK: 0.839, meshy: 1, mrig: 1, model: 'golem', col: 0x7a7468, col2: 0x4a463e, eye: 0xffb03a, deco: 'stone', scale: 3.1, cell: [300, 390, 150, 320] },
  // 7장 첫바람 언덕
  galefluff: { mfitK: 0.734, meshy: 1, mstyle: 'hop', model: 'galefluff', mfitH: 1, scale: 1.15, cell: [110, 154, 55, 96] }, /* 12/8 메시 Agent 새 모양(바람 귀·회오리 꼬리), 예전 가시 공 색바꿈 대신 */
  galepod: { model: 'seed', col: 0x5a6a8a, cell: [96, 104, 48, 92] },
  galebird: { model: 'bird', col: 0x8aa8d8, eye: 0x5ab8ff, cell: [104, 132, 52, 120] },
  galeling: { model: 'golem', col: 0x9ab0d0, col2: 0x6a80a8, eye: 0xdff4ff, deco: 'crystal', dc: 0xdff4ff, scale: 1.3, cell: [140, 160, 70, 146] },
  galekeeper: { mfitK: 0.862, meshy: 1, mstyle: 'hop', model: 'galekeeper', mfitH: .9, scale: 1.9, cell: [196, 262, 98, 192] }, /* 12/8 메시 Agent 새 모양(구름 깃 부엉이 짐승), 예전 씨앗 껍질 색바꿈 대신 */
  windlord: { meshy: 1, mrig: 1, model: 'windlord', scale: 2.4, cell: [260, 360, 130, 330], mfitH: .87, mmat: { sat: 1.35, dark: .8, gam: 1.15, rimK: .1, side: 2, oln: .006 }, mmove: 'walk', matkF: [['cast', .28], ['cast', .37], ['atk', .45]], mhurtF: ['hurt', .38], mdieF: [['die', .5], ['die', .9]] }, /* 12/8 새 하늬(넓은 소매·새 동작 7개): 키로만 맞춤(옷자락 조금 잘림 허용)·빛깔 진하게·법선 테(oln)·걷기 동작·칸마다 동작 시각(matkF·mhurtF·mdieF). 시각 고르기: msamp: ['atk', 0, 1]을 잠깐 넣으면 12칸이 그 동작 12순간 */
};
// 소품: KayKit Medieval Hexagon (CC0). s = 크기 배율, foot = 바닥 차지 반경(칸)
export const PROPS = [
  ['tree1', 'tree_single_A', 2, .35], ['tree2', 'tree_single_B', 2, .35], ['treesL', 'trees_A_large', 1.6, 1.1], ['treesM', 'trees_A_medium', 1.6, .9], ['treesBL', 'trees_B_large', 1.6, 1.1], ['treesBM', 'trees_B_medium', 1.6, .9], ['treesS', 'trees_A_small', 1.6, .6], ['treesBS', 'trees_B_small', 1.6, .6],
  ['rock1', 'rock_single_A', 3.2, .4], ['rock2', 'rock_single_B', 3.2, .4], ['rock3', 'rock_single_C', 3.2, .4], ['rock4', 'rock_single_D', 3.2, .4], ['rock5', 'rock_single_E', 3.2, .4],
  ['cloudB', 'cloud_big', 1.2, 0], ['cloudS', 'cloud_small', 1.2, 0],
  ['windmill', 'building_windmill_blue', 1.8, 1.3], ['home1', 'building_home_A_blue', 1.8, 1.3], ['home2', 'building_home_B_blue', 1.8, 1.3], ['well', 'building_well_blue', 1.8, .6], ['smithy', 'building_blacksmith_blue', 1.8, 1.4], ['market', 'building_market_blue', 1.8, 1.4], ['tavern', 'building_tavern_blue', 1.8, 1.4], ['ruin', 'building_destroyed', 1.8, 1.2], ['grain', 'building_grain', 1.8, 1.2],
  ['watermill', 'building_watermill_blue', 1.8, 1.4], ['tower', 'building_tower_A_blue', 1.8, 1.1], ['church', 'building_church_blue', 1.8, 1.4], ['lumbermill', 'building_lumbermill_blue', 1.8, 1.4], ['tent', 'tent', 1.8, .9], ['scaff', 'building_scaffolding', 1.8, 1.1], ['stage', 'building_stage_A', 1.8, 1.2],
  ['fence', 'fence_wood_straight', 2.6, .3], ['gate', 'fence_wood_straight_gate', 2.6, .3],
  ['barrel', 'barrel', 3.4, .25], ['crateB', 'crate_A_big', 3.4, .3], ['crateS', 'crate_A_small', 3.4, .2], ['crate2', 'crate_B_big', 3.4, .3], ['sack', 'sack', 3.4, .2], ['barrow', 'wheelbarrow', 3.4, .3], ['bucket', 'bucket_water', 3.4, .15], ['flag', 'flag_blue', 3.4, .15], ['lumber', 'resource_lumber', 3, .45], ['stone', 'resource_stone', 3, .45], ['crateO', 'crate_open', 3.4, .3],
  ['bush1', 'proc:bush', 1.6, .3], ['bush2', 'proc:bush+1', 1.6, .3], ['mush', 'proc:mush', 2, .1], ['stump', 'proc:stump', 1.6, .25], ['log', 'proc:log', 1.6, .3], ['reeds', 'proc:reeds', 1.6, .1], ['puffs', 'proc:puffs', 2, .1], ['sign', 'proc:sign', 1.6, .12],
  ['rack', 'weaponrack', 2.6, .3], ['target', 'target', 2.6, .3], ['pallet', 'pallet', 3, .3],
].map(([key, file, s, foot]) => ({ key, file, s, foot }));
