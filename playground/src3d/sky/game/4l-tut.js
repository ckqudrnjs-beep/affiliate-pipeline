/* ---------- 처음 60초 안내 (2026-12-05): 새 캐릭터 첫 판에만. 이동 → 공격 → 기술 → 촌장 ---------- */
const TUT = [ // 순서 (2026-12-06): 이동 → 촌장 의뢰 → 싸움 → 기술. 마을에는 적이 없어서 의뢰를 먼저 받고 화살표를 따라가요
  { s: '왼쪽 원을 끌어서 움직여 보세요', pc: '방향키나 땅을 클릭해 움직여 보세요', b: null },
  { s: '머리 위에 ! 가 뜬 촌장에게 가 보세요', pc: '머리 위에 ! 가 뜬 촌장에게 가 보세요', b: null },
  { s: '화살표를 따라가서 공격 버튼으로 밑것을 잡아 보세요', pc: '화살표를 따라가서 밑것을 클릭해 공격해 보세요', b: 'atk' },
  { s: '기술 버튼도 한 번 눌러 보세요', pc: '숫자 1을 눌러 기술을 써 보세요', b: 's0' },
];
function tutTick() {
  const P = G.P; if (P.flags.tut >= 9 || G.Wd.ch !== 1) return;
  if (P.flags.tut == null) { if (P.lv > 1 || P.kills > 0) { P.flags.tut = 9; return; } P.flags.tut = 0; G.tut0 = [P.x, P.y]; }
  if (P.lv >= 4) { P.flags.tut = 9; return; } /* r30 '바닥에 흐린 안내 글씨': 레벨이 오른 캐릭터(시험 build 포함)에 첫 판 안내가 남아 있었음 */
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
  const s = TOUCH.on ? T.s : T.pc, k = 1 /* r30: 흐리게 떠오르던 안내(프레임으로 센 0.25초가 느린 기기에서 길어져 '유령 글씨') → 처음부터 또렷하게 */, bob = Math.sin(G.t * 4) * 3;
  x.save(); x.globalAlpha = k; x.font = '800 15px system-ui'; x.textAlign = 'center';
  const w = x.measureText(s).width + 64, X = cw / 2, Y = ch * .8 + (1 - k) * 20; // 화면 가운데가 아니라 아래쪽(조이스틱과 버튼 사이)
  x.fillStyle = 'rgba(30,24,18,.66)'; rr(X - w / 2, Y - 18, w, 34, 17); x.fill(); x.strokeStyle = '#ffd166'; x.lineWidth = 2; x.stroke();
  x.fillStyle = '#ffd166'; x.fillText((P.flags.tut + 1) + '/' + TUT.length, X - w / 2 + 18, Y + 5); x.fillStyle = '#fff8e8'; x.fillText(s, X + 14, Y + 5);
  // 눌러야 할 버튼 둘레를 반짝
  const b = T.b && TOUCH.on && BTN.find(q => q.k === T.b);
  if (b) { const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = Math.max(b.w, b.h) / 2 + 6 + Math.abs(bob); x.strokeStyle = '#ffd166'; x.lineWidth = 3; x.shadowColor = '#ffd166'; x.shadowBlur = 12; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); }
  x.restore();
}
