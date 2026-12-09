// 12/9 BK '캐릭터 움직임도 자연스럽게': 주인공이 0→최고 속도로 바로 튀어 나가고, 서면 그 자리에 딱 멈추고,
// 방향을 바꾸면 그림이 한 번에 뒤돌아서 '미끄러지는 말' 같았다. 여기서 세 가지를 더한다(싸움 판정은 그대로):
//   (1) 출발 0.1초 가속 · 멈출 때 0.1초 감속(구르기·순간이동·밀려남은 건드리지 않음)
//   (2) 달리기 그림 속도 = 실제 속도(가속 중에는 발도 천천히)
//   (3) 뒤돌 때 한 칸씩 돌아 보이기(그림 방향만, 공격 방향은 즉시) + 달리는 쪽으로 살짝 기울기
// #skydebug-mvoff 로 예전 움직임.
const MV = { off: /mvoff/.test(location.hash), UP: .045, DN: .035, TURN: .032, LEAN: .07 };
{ const f = playerMove; playerMove = function (dt) {
  const P = G.P; if (MV.off || !P || !(dt > 0)) return f.apply(this, arguments);
  const x0 = P.x, y0 = P.y, an0 = P.an, rt0 = P.runT || 0, r = f.apply(this, arguments);
  const dx = P.x - x0, dy = P.y - y0, d = hyp(dx, dy), vx = P.mvx || 0, vy = P.mvy || 0;
  // 순간이동·구르기·밀려남(한 틱에 크게 움직임)이나 달리기·서기 말고 다른 동작이면 속도만 맞추고 손대지 않음
  if (d > P.move * dt * 2.2 + .02 || (P.an !== 'run' && P.an !== 'idle') || P.dodge > 0 || P.dash) { P.mvx = P.an === 'run' ? dx / dt : 0; P.mvy = P.an === 'run' ? dy / dt : 0; return r; }
  const wx = P.an === 'run' ? dx / dt : 0, wy = P.an === 'run' ? dy / dt : 0, want = hyp(wx, wy);
  const k = 1 - Math.exp(-dt / (want > hyp(vx, vy) ? MV.UP : MV.DN));
  let nx = vx + (wx - vx) * k, ny = vy + (wy - vy) * k; if (hyp(nx, ny) < .05) { nx = 0; ny = 0; }
  P.x = x0; P.y = y0; const sx = nx * dt, sy = ny * dt;
  if ((sx || sy) && !move(P, sx, sy)) { nx = 0; ny = 0; }
  P.mvx = nx; P.mvy = ny; const sp = hyp(nx, ny);
  if (P.an === 'run' && want > 0) P.runT = rt0 + ((P.runT || 0) - rt0) * Math.min(1, sp / want);
  else if (P.an === 'idle' && an0 === 'run' && sp > .4) { P.an = 'run'; P.runT = rt0 + dt * sp / 3.6; } /* 감속하는 0.1초는 발을 계속 굴림 */
  return r; }; }
function mvVisDir(P) { const t = P.dir; if (P._vd == null || MV.off) { P._vd = t; P._vdT = 0; return t; } if (P._vd === t) { P._vdG = G.t; return t; }
  const busy = P.an === 'atk' || P.an === 'cast' || P.an === 'dodge'; if (busy) { P._vd = t; return t; } /* 칠 때는 바로 그쪽을 봄 */
  const now = G.t, gdt = Math.max(0, Math.min(.1, now - (P._vdG == null ? now : P._vdG))); P._vdG = now; P._vdT = (P._vdT || 0) + gdt; if (P._vdT < MV.TURN) return P._vd;
  P._vdT = 0; const df = ((t - P._vd) % 8 + 8) % 8; P._vd = (P._vd + (df <= 4 ? 1 : 7)) % 8; return P._vd; }
{ const f = drawHero; drawHero = function (P) { if (MV.off || P !== G.P) return f.apply(this, arguments);
  const d0 = P.dir, vd = mvVisDir(P); P.dir = vd;
  const [sx, sy] = iso(P.x, P.y), lv = ((P.mvx || 0) - (P.mvy || 0)) / Math.max(1, P.move * 1.42), ln = P.an === 'run' ? Math.max(-1, Math.min(1, lv)) * MV.LEAN : 0;
  P._ln = (P._ln || 0) + (ln - (P._ln || 0)) * (ln ? .18 : .3);
  try { if (Math.abs(P._ln) > .002) { x.save(); x.translate(sx, sy); x.rotate(P._ln); x.translate(-sx, -sy); f.apply(this, arguments); x.restore(); } else f.apply(this, arguments); }
  finally { P.dir = d0; } }; }
if (/skydebug/.test(location.hash)) window.__mv = MV;
