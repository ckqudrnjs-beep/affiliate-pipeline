/* ---------- 날리기 다음 목표 알약 (r21 '기록 띠가 닫힌 뒤 다음 목표가 없다') ----------
   새 기록 띠(4zp tmoBanner)와 거리 도장이 닫히면 띠 자리에 작은 알약 '다음 목표 · 2위까지 80m  순위 ›'를 5초(실제 시간) 띄운다.
   누르면 순위 창의 '날리기 오늘' 칸이 열린다. 숫자는 오늘 순위(4za TDR, tdrHint와 같은 계산)에서, 위에 아무도 없으면(오늘 1위) 안 띄움.
   창·큰 장면·사진 모드(shotMode)에서는 안 그림. 캔버스 단추(BTN)라 휴대폰·PC 같음. ---------- */
const TGO = { g: null };
/* 다음 목표 글씨(없으면 '') — 순위 칸 숫자는 tdrHint와 같은 식 */
function tgoText(d) { const L = TDR.v; if (!L || TDR.day !== kstDay()) return ''; const up = L.filter(v => v > d); if (!up.length) return '';
  if (L.length >= 30 && up.length >= L.length) return `다음 목표 · 오늘 순위까지 ${L[L.length - 1] - d + 1}m`;
  return `다음 목표 · ${up.length}위까지 ${up[up.length - 1] - d + 1}m`; }
{ const f = tmoBanner; tmoBanner = function (cw, ch) { const B = TMO.bn; const r = f.apply(this, arguments);
    if (B && !TMO.bn && B.s0 && B.pos) { const T = G.P.flags.td, d = Math.max(B.d, T && T.day === kstDay() ? T.best || 0 : 0), s = tgoText(d); TGO.g = s ? { s, pos: B.pos, t0: 0, at: performance.now() } : null; }
    tgoDraw(cw, ch); return r; }; }
function tgoDraw(cw, ch) { const g = TGO.g; if (!g) return; if (TMO.bn || tossMo() || performance.now() - g.at > 12000) { TGO.g = null; return; }
  if (!g.t0) { if (TOSS.hud) return; g.t0 = performance.now(); } /* 왼쪽 위 거리 도장이 끝난 뒤에(한 화면에 숫자 하나씩) */ const k = (performance.now() - g.t0) / 1000; if (k > 5) { TGO.g = null; return; }
  if (PANEL || G.ci || (typeof SHOT !== 'undefined' && SHOT)) return;
  const S = clamp(Math.min(cw, ch * 1.8) / 900, .8, 1.25), touch = TOUCH.on, h = (touch ? 38 : 32) * S, sc = k < .18 ? .7 + k / .18 * .3 : 1, a = k > 4.75 ? Math.max(0, (5 - k) / .25) : 1;
  x.save(); x.font = `900 ${Math.round(15 * S)}px system-ui`; const tw = x.measureText(g.s).width; x.font = `800 ${Math.round(12 * S)}px system-ui`; const go = '순위 ›', gw = x.measureText(go).width + 16 * S, w = tw + gw + 34 * S;
  if (!g.xy) g.xy = tgoPos(cw, ch, S, w, h, g.pos); const [cx, cy] = g.xy, X0 = cx - w / 2, Y0 = cy - h / 2;
  if (a < 1) x.globalAlpha = a; x.translate(cx, cy); x.scale(sc, sc); x.translate(-cx, -cy);
  const pu = .5 + .5 * Math.sin(performance.now() / 200);
  x.fillStyle = 'rgba(42,28,14,.94)'; rr(X0, Y0, w, h, h / 2); x.fill(); x.lineWidth = 2 + pu; x.strokeStyle = '#ffc23a'; x.stroke();
  /* 깃발(목표) 그림 */ const fx = X0 + 14 * S, fy = cy; x.strokeStyle = '#fff1d0'; x.lineWidth = 2 * S; x.beginPath(); x.moveTo(fx, fy + 8 * S); x.lineTo(fx, fy - 9 * S); x.stroke(); x.fillStyle = '#ff6a7a'; x.beginPath(); x.moveTo(fx, fy - 9 * S); x.lineTo(fx + 10 * S, fy - 5.5 * S); x.lineTo(fx, fy - 2 * S); x.closePath(); x.fill();
  x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = `900 ${Math.round(15 * S)}px system-ui`; x.fillStyle = '#ffd166'; x.fillText(g.s, X0 + 26 * S, cy + 1);
  const gx = X0 + w - gw - 6 * S; x.fillStyle = '#ffc23a'; rr(gx, cy - h / 2 + 5 * S, gw, h - 10 * S, (h - 10 * S) / 2); x.fill(); x.fillStyle = '#3a2410'; x.font = `800 ${Math.round(12 * S)}px system-ui`; x.textAlign = 'center'; x.fillText(go, gx + gw / 2, cy + 1);
  x.restore(); BTN.push({ k: 'tgoal', x: X0, y: Y0, w, h }); }
/* 자리: 띠가 떴던 자리 → 위 가운데 → 주인공 발 아래 → 화면 가운데 아래 중 주인공 몸(카메라가 돌아온 뒤)을 안 덮는 첫 자리 */
function tgoPos(cw, ch, S, w, h, p0) { const [hx, hy] = heroScr(cw, ch), touch = TOUCH.on, top = Math.max(ch * .2, (touch ? 62 : 54) * S + 30), bot = ch - (touch ? 120 : 140) - h / 2;
  const C = [[p0[0], p0[1]], [cw / 2, top], [hx, hy + 34 * S + h / 2], [cw / 2, Math.min(bot, ch * .68)]].map(([a, b]) => [clamp(a, w / 2 + 8, cw - w / 2 - 8), clamp(b, h / 2 + 8, bot)]);
  const hit = ([a, b]) => Math.abs(a - hx) < w / 2 + 40 * S && b + h / 2 > hy - 110 * S && b - h / 2 < hy + 14 * S;
  return C.find(c => !hit(c)) || C[C.length - 1]; }
{ const f = press; press = function (k, down) { if (k === 'tgoal') { if (down) { TGO.g = null; const go = () => { RK.k = 'td'; RK.list = null; openPanel('rank'); }; if (TOUCH.on) setTimeout(go, 380); else go(); } return; } /* 휴대폰: 누른 손가락의 click이 막 열린 창의 단추(다른 순위 칸)를 누르지 않게 조금 뒤에 엶 */ return f(k, down); }; }
Object.assign(TOSS, { tgo: TGO, tgoText }); /* 시험용(__sky.toss()) */
