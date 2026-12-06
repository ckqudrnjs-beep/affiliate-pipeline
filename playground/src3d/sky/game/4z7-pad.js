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
