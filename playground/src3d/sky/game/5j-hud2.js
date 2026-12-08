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
  const info = (X, Y, w, al) => { if (PANEL && !touch || G.run) return; /* run3d: 하늘길은 경험치·RPG 금화가 없음(이름판이 주인공을 가렸음) */ /* r25a: 창이 열리면 창 밑으로 반쯤 비치는 이름·돈 줄을 안 그림 */ x.font = `800 ${11 * s}px system-ui`; x.textAlign = al; x.lineJoin = 'round'; x.strokeStyle = 'rgba(20,14,8,.8)'; x.lineWidth = 3; const t = CLASSES[P.cls].name + ' · ' + lvT(P.lv) + (P.diff ? ' · ' + DIFFT[P.diff].n : ''); /* r15: 지금 난이도를 늘 보이게 */ const tx = al === 'left' ? X : X + w / 2; let nameR = 0; { const tw = x.measureText(t).width + 14 * s, bx = al === 'left' ? tx - 7 * s : tx - tw / 2; x.fillStyle = 'rgba(30,24,18,.78)'; rr(bx, Y - 12 * s, tw, 16 * s, 8 * s); x.fill(); nameR = bx + tw; } /* r15: 아래 땅 글씨가 이름 뒤로 비치지 않게 받침 */ x.strokeText(t, tx, Y); x.fillStyle = '#fff'; x.fillText(t, tx, Y);
    x.font = `800 ${10.5 * s}px system-ui`; x.textAlign = 'right'; const gs = P.gold.toLocaleString() + 'G', gx = al === 'left' ? Math.max(X + w, nameR + 6 * s + x.measureText(gs).width) : X + w; /* 이름이 길면 돈은 오른쪽으로 비켜남 */ x.strokeText(gs, gx, Y); x.fillStyle = '#ffd166'; x.fillText(gs, gx, Y);
    x.fillStyle = 'rgba(0,0,0,.45)'; rr(X, Y + 4 * s, w, 5 * s, 2.5 * s); x.fill(); x.fillStyle = '#b6f0a0'; rr(X, Y + 4 * s, Math.max(5 * s, w * xf), 5 * s, 2.5 * s); x.fill();
    if (P.rested > 1) { x.fillStyle = 'rgba(159,228,255,.6)'; x.fillRect(X + w * xf, Y + 4 * s, Math.min(w * (1 - xf), w * P.rested / xpNeed(P.lv)), 5 * s); }
    let y2 = al === 'left' ? Y + 20 * s : Y - 14 * s; const st = al === 'left' ? 13 * s : -13 * s; x.font = `700 ${9.5 * s}px system-ui`; x.textAlign = 'left';
    if (P.rested > 1) { x.fillStyle = '#9fe4ff'; x.strokeText('순풍 ×2', X, y2); x.fillText('순풍 ×2', X, y2); }
    if (P.pts || P.skp) { /* r25a '돈 위에 뜬 Stat 10 Skill 2가 뭔지 모름': 무엇인지 말하는 알약으로 */ const t2 = P.pts && P.skp ? `✦ 안 쓴 점수 · 스탯 ${P.pts} · 스킬 ${P.skp}` : P.pts ? `✦ 안 쓴 스탯 점수 ${P.pts}` : `✦ 안 쓴 스킬 점수 ${P.skp}`; x.font = `800 ${9.5 * s}px system-ui`; const tw = x.measureText(t2).width + 14 * s, bx = Math.max(4, al === 'left' ? X : X + w - tw), by = y2 - 11 * s; x.fillStyle = 'rgba(30,22,10,.86)'; rr(bx, by, tw, 15 * s, 7.5 * s); x.fill(); x.strokeStyle = '#ffd166'; x.lineWidth = 1.2; x.stroke(); x.textAlign = 'center'; x.fillStyle = '#ffd166'; x.fillText(t2, bx + tw / 2, by + 11 * s); r25Hud(bx, by, tw, 15 * s); x.font = `700 ${9.5 * s}px system-ui`; }
    { const bw2 = bagWeight(P), cp = bagCap(P); if (bw2 > cp) { y2 += st; x.font = `800 ${10 * s}px system-ui`; x.textAlign = al; const t3 = '가방이 무거워요 · 걸음 느림 (무게 ' + bw2 + '/' + cp + ')'; x.strokeText(t3, al === 'left' ? X : X + w / 2, y2); x.fillStyle = '#ff8a6a'; x.fillText(t3, al === 'left' ? X : X + w / 2, y2); } } };
  if (touch) { const R = 35 * s, X = 10 + SAFE_L(), cy = 10 + R * .75; isleVessel(X + R, cy, R, P.hp / P.mhp, s * .9, hpL); windVessel(X + R * 3.35, cy, R * .92, P.wind / P.mwind, s * .9, wdL);
    info(X, cy + R + 14 * s, R * 4.4, 'left'); return X + R * 4.6 + 10; }
  const g = pcVessels(cw, ch, s); /* r23a: 판자 양 끝에 붙은 그릇(4zv-pc.js) */
  info(g.L + 16 * s, g.top - 11 * s, g.R - g.L - 32 * s, 'center'); return 10 + SAFE_L(); }
/* 기술 줄 뒤 판자(PC) */
function hudPlank(cw, ch, s) { const bsz = 44 * s, gap = 6 * s, tw = 4 * bsz + 3 * gap, X0 = cw / 2 - tw / 2, L = X0 - gap * 2 - bsz - 10 * s, Rr = X0 + tw + gap * 3 + bsz * 2 + 10 * s, Y0 = ch - bsz - 12; plank(L, Y0 - 6 * s, Rr - L, bsz + 12 * s, s); }
/* 위 가운데 적 깃발: 마우스를 올린 적(PC) → 내가 노리는 적 → 3초 안에 때린 적 */
function hudTarget() { const P = G.P; let m = null; if (!TOUCH.on && typeof MOUSE !== 'undefined' && MOUSE.x != null) { const [wx, wy] = mouseWorld(); m = mobAt(wx, wy); }
  if (!m && P.tgt && !P.tgt.dead) m = P.tgt; if (!m && G.tgtM && !G.tgtM.dead && G.t - G.tgtT < 3) m = G.tgtM; return m && !m.dead && !m.D.boss ? m : null; }
function pennant(cx, Y, w, m, k) { k = k || 1; const h = 30 * k, nt = 9 * k; x.beginPath(); x.moveTo(cx - w / 2 - nt, Y); x.lineTo(cx + w / 2 + nt, Y); x.lineTo(cx + w / 2, Y + h / 2); x.lineTo(cx + w / 2 + nt, Y + h); x.lineTo(cx - w / 2 - nt, Y + h); x.lineTo(cx - w / 2, Y + h / 2); x.closePath();
  const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, 'rgba(96,58,40,.92)'); g.addColorStop(1, 'rgba(52,30,22,.92)'); x.fillStyle = g; x.fill(); x.strokeStyle = '#d8b070'; x.lineWidth = 1.5; x.stroke();
  x.font = `800 ${11.5 * k}px system-ui`; x.textAlign = 'center'; x.fillStyle = m.elite ? m.E[1] : m.D.mini ? '#d8a0ff' : '#ffe4c8'; x.fillText(m.D.n + '  ' + lvT(m.lv), cx, Y + 12.5 * k);
  const bw = w - 24 * k; x.fillStyle = '#2a1a12'; x.fillRect(cx - bw / 2, Y + 17 * k, bw, 7 * k); x.fillStyle = '#e8604e'; x.fillRect(cx - bw / 2, Y + 17 * k, bw * clamp(m.hp / m.mhp, 0, 1), 7 * k); x.strokeStyle = 'rgba(255,220,170,.5)'; x.lineWidth = 1; x.strokeRect(cx - bw / 2, Y + 17 * k, bw, 7 * k); }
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
