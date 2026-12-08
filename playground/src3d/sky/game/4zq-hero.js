/* ---------- 주인공 늘 또렷하게 (r18, r17 평가 '3장 흐린 유령 · 6장 보스 앞에서 거의 안 보임 · 투명한 탑 위 빈 주인공') ----------
   주인공은 적·소품·빛 효과를 다 그린 뒤 맨 위에 그린다(5-draw.js draw). 앞을 가리는 소품·적은 주인공 대신 옅게(HFADE).
   몸 둘레에 직업 색 테두리(그림 모양 그대로 오려 낸 실루엣을 8방향으로 살짝 밀어 그림) + 짙은 바깥 테,
   발밑에는 짙은 테·흰 테·직업 색 고리. 더하기 빛은 빛 예산 lightW로만 더한다. */
const HFADE = new Set(), HRIM = new Map();
/* 실루엣(한 칸): 직업·칸·방향·색마다 한 번 만들어 둠 */
function heroSil(im, fr, row, col) { const k = `${im.src}|${fr}|${row}|${col}`; let c = HRIM.get(k); if (c) return c; if (HRIM.size > 400) HRIM.clear();
  c = document.createElement('canvas'); c.width = HCH[0]; c.height = HCH[1]; const g = c.getContext('2d'); g.drawImage(im, fr * HCH[0], row * HCH[1], HCH[0], HCH[1], 0, 0, HCH[0], HCH[1]);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, HCH[0], HCH[1]); HRIM.set(k, c); return c; }
/* drawHero 안에서 몸 그림 바로 앞에 부름(같은 눌림·점프 변환 아래) */
function heroRim(P, fr, X, Y) { const im = IM[P.cls]; if (!im || !im.complete || OPT.q === 'lo' && G.drawN % 2) return; const sc = HERO_SC, w = HCH[0] * sc, h = HCH[1] * sc, L = X - HCH[2] * sc, T = Y - HCH[3] * sc;
  const dk = heroSil(im, fr, P.dir, '#140e22'), cl = heroSil(im, fr, P.dir, CLSC[P.cls] || '#ffffff');
  const pc = TOUCH.on ? 1 : 1.3; /* r25a: PC 무리 속에서 주인공이 먼저 읽히게 테 굵게 */ x.save(); x.shadowBlur = 0; x.globalAlpha = .92; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.drawImage(dk, L + Math.cos(a) * 3.4 * pc, T + Math.sin(a) * 3.4 * pc, w, h); }
  x.globalAlpha = 1; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.drawImage(cl, L + Math.cos(a) * 2 * pc, T + Math.sin(a) * 2 * pc, w, h); } x.restore(); }
/* 발밑 고리: 늘 진하게(옅은 반투명 금지), 빛 예산 안에서만 작은 더하기 빛 */
function heroRing(P, sx, sy) { const c = CLSC[P.cls] || '#ffffff', pu = Math.sin(G.t * 3), k = HERO_SC / .86, pc = TOUCH.on ? 1 : 1.25; /* r25a: PC는 주인공 크기만큼 고리도 크고 굵게 + 안쪽 짙은 바닥 */ x.save();
  if (!TOUCH.on) { x.fillStyle = 'rgba(14,10,26,.38)'; x.beginPath(); x.ellipse(sx, sy, 22 * k, 11 * k, 0, 0, TAU); x.fill(); }
  x.lineWidth = 7 * pc; x.strokeStyle = 'rgba(20,14,34,.8)'; x.beginPath(); x.ellipse(sx, sy, 24 * k, 12 * k, 0, 0, TAU); x.stroke();
  x.lineWidth = 4.5 * pc; x.strokeStyle = '#ffffff'; x.stroke(); x.lineWidth = 2.6 * pc; x.strokeStyle = c; x.stroke();
  const la = lightW(sx, sy, 60, .28 + pu * .08); if (la > .02) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = la; x.lineWidth = 6; x.strokeStyle = c; x.beginPath(); x.ellipse(sx, sy, (27 + pu * 1.5) * k, (13.5 + pu * .75) * k, 0, 0, TAU); x.stroke(); }
  x.restore(); }
/* r19 '정예 무리가 한 덩어리' · '6장 골렘이 회색 유령': 앞을 가리는 적은 0.85까지만 옅게(HFADE_MOB), 정예는 그림 모양 그대로 짙은 바깥 테(8방향 실루엣)로 몸마다 따로 보이게 */
const HFADE_MOB = 1, /* r23b: 주인공은 어차피 맨 위에 그리니 적은 늘 또렷하게(4zv-melee.js) */ MSIL = new Map();
function mobSil(im, key, cw, ch, fr, row, col) { const k = `${key}|${fr}|${row}|${col}`; let c = MSIL.get(k); if (c) return c; if (MSIL.size > 300) MSIL.clear();
  c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d'); g.drawImage(im, fr * cw, row * ch, cw, ch, 0, 0, cw, ch);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, cw, ch); MSIL.set(k, c); return c; }
/* drawMob 안에서 몸 그림 바로 앞(같은 변환 아래). sc는 그림 배율, al은 몸 알파. 짙은 바깥 테(약 3px) + 정예면 안쪽에 정예 색 테(약 1.5px) */
function eliteRim(m, im, c, fr, X, Y, sc, al) { if (!im || !(im.width || im.naturalWidth) || OPT.q === 'lo' && G.drawN % 2) return; const key = m.D.spr + (m.D.tint || ''), w = c[0] * sc, h = c[1] * sc, L = X - c[2] * sc, T = Y - c[3] * sc, M = x.getTransform(), o = 1 / ((Math.hypot(M.a, M.b) / lay.dpr) || 1); /* 화면 1px(빙글 도는 중에도: a만 보면 90°에서 0에 가까워 테가 커짐) */
  const sb = x.shadowBlur, sc0 = x.shadowColor, A = al == null ? 1 : al; x.shadowBlur = 0;
  const el = m.elite && m.E && !m.toss; /* r26 '정예가 까만 실루엣': 정예는 짙은 테를 얇게(바깥 1px), 정예 빛깔 테를 굵게(2.6px) */ for (const [col, r, ga] of (el ? [['#120a1c', 3.8, .7], [m.E[1], 2.6, 1]] : [['#120a1c', 3, .92]])) { const s = mobSil(im, key, c[0], c[1], fr, m.dir, col); x.globalAlpha = ga * A; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.drawImage(s, L + Math.cos(a) * r * o, T + Math.sin(a) * r * o, w, h); } }
  x.globalAlpha = 1; x.shadowBlur = sb; x.shadowColor = sc0; }
