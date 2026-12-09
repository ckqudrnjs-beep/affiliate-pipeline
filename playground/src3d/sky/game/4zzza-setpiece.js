// 12/9 블라인드 채점 '이야기가 땅에 안 보인다' → 이야기 싸움 칸마다 그 이야기의 물건을 싸움터에 놓음.
//   첫 이음꾼의 다리(sol 0): 섬 끝에서 허공으로 뻗다 끊어진 널다리.
//   민들레 우물 지키기(dlme 1) · 얼레의 짐수레 지키기(erle 0): 지킬 것(바람 기둥 빛)을 우물·수레 그림으로.
//   글자는 쓰지 않음(KO/EN 같음). PC·폰 같은 그림 층(edgeGround).
STY.T.sol[0].sp = 'bridge'; STY.T.dlme[1].sp = 'well'; STY.T.erle[0].sp = 'barrow';
{ const f = styApply; styApply = function (e, i) { const r = f.apply(this, arguments), t = STY.T[e.id] && STY.T[e.id][i]; if (r && t && t.sp) { const n = rnNodes().find(q => q.obj && q.obj.st && q.obj.n === t.n && !q.obj.sp); if (n) n.obj.sp = t.sp; } return r; }; }
const SETP = { off: 0 };
function setpEdge(R) { let best = null; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, ux = Math.cos(a), uy = Math.sin(a); for (let d = 2.5; d < 12; d += .5) { if (!walk(G.Wd, R.cx + ux * d, R.cy + uy * d)) { if (!best || d < best.d) best = { a, ux, uy, d }; break; } } }
  return best; }
{ const f = rnFight; rnFight = function (n) { const r = f.apply(this, arguments), R = RN.room, sp = n && n.obj && n.obj.sp; if (!R || SETP.off || !sp || !R.obj) return r; R.obj.sp = sp;
  if (R.obj.pl) R.obj.pl.sp = sp; if (sp === 'bridge') { const P = G.P, O = { cx: P.x, cy: P.y }, E = setpEdge(O); if (E) R.obj.br = { x: O.cx + E.ux * (E.d - 2.6), y: O.cy + E.uy * (E.d - 2.6), ux: E.ux, uy: E.uy }; } /* 다리는 주인공 가까운 끝에(화면 안) */ return r; }; }
function setpBridge(B) { const px = -B.uy, py = B.ux, W = .85, N = 15; x.save(); x.lineCap = 'round';
  const P = (s, w) => iso(B.x + B.ux * s + px * w, B.y + B.uy * s + py * w), gap = s => s > 2.9 && s < 4.4;
  for (let i = 0; i < N; i++) { const s = i * .42; if (gap(s) || s > 5.9) continue; const tilt = s > 4.4 ? (s - 4.4) * .55 : 0, dz = s > 4.4 ? (s - 4.4) * 26 : 0;
    const a = P(s - .17, -W), b = P(s - .17, W), c = P(s + .17, W + tilt * .2), d = P(s + .17, -W + tilt * .2);
    x.fillStyle = i % 3 ? '#a8774a' : '#97683f'; x.strokeStyle = '#5a3b22'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(a[0], a[1] + dz); x.lineTo(b[0], b[1] + dz); x.lineTo(c[0], c[1] + dz); x.lineTo(d[0], d[1] + dz); x.closePath(); x.fill(); x.stroke(); }
  for (const w of [-W - .08, W + .08]) { x.strokeStyle = '#6b5238'; x.lineWidth = 2.4; x.beginPath(); for (let s = -.2; s <= 3.0; s += .2) { const [sx, sy] = P(s, w); x.lineTo(sx, sy - 14 - Math.sin(s / 3 * Math.PI) * 3); } x.stroke();
    x.beginPath(); for (let s = 4.4; s <= 6; s += .2) { const [sx, sy] = P(s, w); x.lineTo(sx, sy - 14 + (s - 4.4) * 30); } x.stroke();
    for (const s of [-.2, 1.4, 3.0]) { const [sx, sy] = P(s, w); x.fillStyle = '#7a5532'; x.fillRect(sx - 3, sy - 18, 6, 18); x.strokeStyle = '#4a3220'; x.lineWidth = 1; x.strokeRect(sx - 3, sy - 18, 6, 18); } }
  x.restore(); }
function setpProp(Pl) { const m = PM[Pl.sp], im = propsIm(); if (!m || !im) return false; const [sx, sy] = iso(Pl.x, Pl.y), hs = Pl.sp === 'barrow' ? 1 : .8, hit = G.t - Pl.hitT < .15; x.save();
  x.fillStyle = 'rgba(28,46,20,.25)'; x.beginPath(); x.ellipse(sx, sy + 2, 40, 18, 0, 0, TAU); x.fill();
  if (Pl.down) { x.filter = 'grayscale(.7) brightness(.62)'; x.translate(sx, sy); x.rotate(.12); x.translate(-sx, -sy); }
  else if (hit) x.filter = 'brightness(1.35) sepia(.5) hue-rotate(-30deg)';
  x.drawImage(im, m[0], m[1], m[2], m[3], sx - m[4] * hs, sy - m[5] * hs, m[2] * hs, m[3] * hs); x.filter = 'none'; x.restore();
  if (!Pl.down) { x.save(); x.strokeStyle = 'rgba(170,225,255,.75)'; x.lineWidth = 2; for (let i = 0; i < 2; i++) { const u = (G.t * .5 + i / 2) % 1; x.globalAlpha = 1 - u; x.beginPath(); x.ellipse(sx, sy, 34 + u * 16, (34 + u * 16) * .45, 0, 0, TAU); x.stroke(); } x.restore(); }
  const k = Math.max(0, Pl.hp / Pl.mhp), bw = 60, by = sy - m[5] * hs - 14; x.save(); x.fillStyle = 'rgba(33,29,26,.92)'; x.fillRect(sx - bw / 2 - 2, by - 2, bw + 4, 10); x.fillStyle = k > .35 ? '#7fd1ff' : '#ff8a74'; x.fillRect(sx - bw / 2, by, bw * k, 6); x.restore(); return true; }
/* 기둥 그림 자리: rgrind가 그린 빛 기둥 대신 → 기둥을 잠깐 감추고 그림을 그림 */
{ const f = edgeGround; edgeGround = function () { const R = RN.on && RN.room, o = R && !R.done && !SETP.off && R.obj, Pl = o && o.pl && o.pl.sp ? o.pl : null; if (o && Pl) o.pl = null; let r; try { r = f.apply(this, arguments); } finally { if (Pl) o.pl = Pl; }
  if (o && o.br) setpBridge(o.br); if (Pl) setpProp(Pl); return r; }; }
if (DEBUG) window.__setp = () => { const R = RN.room; return R && R.obj ? { sp: R.obj.sp, br: R.obj.br, pl: R.obj.pl && R.obj.pl.sp } : null; };
