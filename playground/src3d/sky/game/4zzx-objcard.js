/* 4zzx-objcard.js — 이야기 목표를 싸움 화면 가운데로(12/9 r44 블라인드: '목표가 위 띠 글자로만 보임', BK '스토리 라인대로').
   PC: 왼쪽 위에 목표 카드 — 목표 이름(크게) · 한 줄 설명 · 진행 막대(기둥 체력/날린 수/덤 시간/남은 시간) · 보상.
   휴대폰은 왼쪽 위가 생명·바람 원 자리라 그리지 않고 지금처럼 위 띠 글자만. #skydebug-objoff 로 끔. */
const OBJC = { off: /objoff/.test(location.hash) };
function objProg(R) { const o = R.obj; if (o.k === 'knock') return [Math.min(1, o.c / o.q), `${Math.min(o.c, o.q)} / ${o.q}`, '#9fe4ff'];
  if (o.k === 'pillar') { if (o.pl.down) return [0, o.st ? RGL.pillarDownS : RGL.pillarDown, '#ff6a5a']; const v = o.pl.hp / o.pl.mhp; return [v, `${Math.round(v * 100)}%`, v < .35 ? '#ff6a5a' : '#bfe8ff']; }
  if (o.k === 'hunt') { const left = Math.max(0, 40 - (R.t - o.t0)); return [left / 40, left > 0 ? `${Math.ceil(left)}초` : '', '#ff9a7a']; }
  if (o.k === 'herd') return [null, `잡음 ${o.c} · 놓침 ${o.esc}`, '#b6f0a0'];
  if (o.k === 'crumble') return [null, `떨어뜨림 ${o.c}`, '#ffd27a'];
  return R.dur ? [Math.max(0, 1 - R.t / R.dur), '', '#e9dcc6'] : [null, '', '#e9dcc6']; }
function objCard() { const R = RN.room; if (OBJC.off || TOUCH.on || !R || R.done || !R.obj || typeof RGO === 'undefined' || !RGO[R.obj.k] || TOSS.hud || PANEL) return;
  const O = RGO[R.obj.k], [v, t, c] = objProg(R); objCardDraw(R.obj.n || O.n, t, v, c, R.obj.d || O.d || ''); }
function objCardDraw(nm, t, v, c, d) { const s = hudK(lay.cw, lay.ch), X = 18 * s, W = 300 * s, bb = typeof rn3Boss === 'function' && rn3Boss() && rn3On() ? rn3BarGeo().b : 0, Y = Math.max(64 * s, bb + 6 * s); /* 우두머리 띠 밑으로 */
  x.save(); x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.font = `${Math.round(12 * s)}px SkyJua,system-ui`; const DL = []; { const ws = String(d || '').split(' '); let ln = ''; for (const w of ws) { const tt = ln ? ln + ' ' + w : w; if (ln && x.measureText(tt).width > W - 28 * s) { DL.push(ln); ln = w; } else ln = tt; } if (ln) DL.push(ln); }
  if (DL.length > 2) { DL.length = 2; DL[1] += '…'; } /* 12/9 r46 '설명이 잘림': 두 줄까지 */ const dl = DL.length, H = (dl ? 76 + 16 * dl : 74) * s - (v == null ? 12 * s : 0);
  x.fillStyle = 'rgba(22,18,15,.88)'; rr(X, Y, W, H, 9 * s); x.fill(); x.strokeStyle = c; x.globalAlpha = .7; x.lineWidth = 1.5 * s; x.stroke(); x.globalAlpha = 1; x.fillStyle = c; x.fillRect(X, Y + 10 * s, 3 * s, H - 20 * s);
  x.fillStyle = '#a6998a'; x.font = `${Math.round(11 * s)}px SkyJua,system-ui`; x.fillText('목표', X + 14 * s, Y + 19 * s);
  x.font = `${Math.round(15 * s)}px SkyJua,system-ui`; const tw = t ? x.measureText(t).width + 12 * s : 0; let fz = 19; x.font = `${Math.round(fz * s)}px SkyJua,system-ui`; while (fz > 13 && x.measureText(nm).width > W - 28 * s - tw) { fz--; x.font = `${Math.round(fz * s)}px SkyJua,system-ui`; } /* 이름이 진행 숫자와 겹치지 않게 */
  x.fillStyle = c; x.fillText(nm, X + 14 * s, Y + 42 * s);
  if (t) { x.textAlign = 'right'; x.fillStyle = '#ece3d3'; x.font = `${Math.round(15 * s)}px SkyJua,system-ui`; x.fillText(t, X + W - 14 * s, Y + 42 * s); x.textAlign = 'left'; }
  let y = Y + 50 * s; if (v != null) { x.fillStyle = '#0f0c0a'; rr(X + 14 * s, y, W - 28 * s, 7 * s, 3.5 * s); x.fill(); x.fillStyle = c; rr(X + 14 * s, y, Math.max(2, (W - 28 * s) * Math.max(0, Math.min(1, v))), 7 * s, 3.5 * s); x.fill(); y += 12 * s; }
  if (dl) { x.fillStyle = '#c9bba6'; x.font = `${Math.round(12 * s)}px SkyJua,system-ui`; DL.forEach((l, i) => x.fillText(l, X + 14 * s, y + 14 * s + i * 16 * s)); }
  x.restore(); }
{ const f = rnHud; rnHud = function () { const r = f.apply(this, arguments); try { objCard(); } catch (e) { } return r; }; }
/* 12/9 r44 '보스 체력 막대 뒤로 다른 막대가 비침': 하늘길 우두머리 띠가 있는 동안 가운데 위 적 깃발(pennant)은 안 그림 */
{ const f = pennant; pennant = function () { if (typeof RN3 !== 'undefined' && RN3.barM && !RN3.barM.dead && G.run) return; return f.apply(this, arguments); }; }
