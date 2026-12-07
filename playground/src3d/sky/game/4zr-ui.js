/* ---------- r19 화면 정리 (12/7 sky-ui · r18 전리품 7 · 빌드 7 · 다시 할 거리 7.5)
   1) 바닥 이름표 쌓기: 겹친 흔한·마법 물건 이름표는 한 판에 '이름 +N개'로(이름난 이상·▲ 더 좋은 장비는 따로)
   2) 가방 비교(휴대폰): '▼ 아래에 더 있어요'가 두 칸에 두 번 → 오른쪽 칸 하나만, 작은 알약으로 글씨를 덜 가림
   3) 한 벌 줄 글씨 대비 · 어두운 물건 그림 테두리·받침
   4) 10레벨 ★ 갈래 그림: 갈래마다 '무엇을 하는지' 모양 그림(나·적·섬 끝·띄우기·끌기·번개) 칸 → 스킬 창 「▦ 갈래 그림」
   5) 날리기 다음 순위('6위까지 12m')는 4za-tossb.js tdrHint ---------- */

/* ---------- 1) 바닥 이름표 쌓기 (5-draw.js 이름표 줄에서 겹침 비키기 전에 부름) ---------- */
const lbMore = n => `+${n}개`;
function lbStack(LB) { const lo = a => a && !a.hi && !String(a.s).includes('▲'), rk = a => a.eq ? a.it.r || 0 : -1;
  for (let i = 0; i < LB.length; i++) { const a = LB[i]; if (!lo(a) || a.n) continue; const M = [a];
    for (let j = LB.length - 1; j > i; j--) { const b = LB[j]; if (!lo(b) || b.n) continue; if (Math.abs(b.sx - a.sx) < (a.w + b.w) / 2 + 2 && Math.abs(b.ty - a.ty) < 16) { M.push(b); LB.splice(j, 1); } }
    if (M.length < 2) continue; const top = M.reduce((p, q) => rk(q) > rk(p) ? q : p, a); /* 무더기에서 가장 좋은 것의 이름을 보임 */
    a.it = top.it; a.eq = top.eq; a.n = M.length - 1; a.s = `${top.s}  ${lbMore(a.n)}`; x.font = '600 10px system-ui'; a.w = x.measureText(a.s).width + 10; }
  return LB; }

/* ---------- 4) 갈래 그림 ----------
   64칸 판 위에 기호를 그림. 글자 하나 + 숫자들:
   E 섬 끝(오른쪽은 허공) · M 나 · G 메아리/지난 자리 나 · F 적 · U 띄우기 · A 움직임 화살(끝 굽힘) · D 지나는 길(점선) · Y 날아가는 화살·창
   Z 번개 · R 고리 · S 기절 별 · B 터짐 · W 벽 · C 구름 · T 표식 · K 종 · Q 덫·말뚝 · L 장판 · V 매 · X 금 · H 깃발 · N 그물 · P 회오리 · J 베기 */
const F2G = {
  pierce: 'E M10,44 Y16,42,30,38 F32,38 U32,38 A36,28,60,16,-6', sweep: 'E M16,42 R16,42,12 F32,30 F34,52 A36,29,60,22 A38,52,60,58',
  bash: 'M8,48 D12,44,26,30 D26,30,42,48 D42,48,54,28 F26,30 F42,48 F54,28 S26,21 S42,39 S54,19', hold: 'M32,42 R32,44,13 R32,44,21 F10,36 F54,36 F32,62 A14,32,4,26 A50,32,60,26 S10,27 S54,27',
  shout: 'M14,42 R14,42,8 F46,26 F54,44 F42,58 A42,28,26,38 A50,44,28,42 A38,56,26,46', flag: 'D4,54,28,44 G6,54 M32,42 H38,42 R34,44,17',
  thspear: 'M8,50 Y12,48,58,26 F24,44 F40,36 Z24,16,24,40 Z40,8,40,32 A26,48,30,58 A44,38,50,48', shsurf: 'E M12,44 L28,42,11 F27,38 F33,47 A31,34,60,20 A37,47,60,56',
  rampart: 'W30,24,30,58 F10,30 F12,54 F50,40 A14,32,26,36 A16,52,26,48 A46,40,34,40 R30,41,22',
  gust: 'M10,42 L24,42,9 F52,40 A50,34,20,34,-12', twister: 'M8,50 P30,48 F30,24 U30,24', bolt: 'M8,44 Y12,44,26,42 F28,42 Z28,42,44,26 F46,26 Z46,26,54,48 F54,50',
  chain: 'F14,28 F50,26 F16,54 F50,54 Z14,28,50,26 Z50,26,50,54 Z50,54,16,54 A17,31,28,38 A47,29,36,38 A19,51,28,46 A47,51,36,46', cloud: 'M30,50 C30,22 Z34,28,52,46 F52,48 Z26,28,12,44 F12,46',
  mist: 'E M6,46 L26,44,15 F22,42 F32,48 A34,38,60,36 A38,50,60,52', updraft: 'E M8,48 L26,46,8 F26,28 U26,28 A30,24,60,30', orbs: 'M32,42 R32,42,9 Z32,42,58,42 Z32,42,6,42 Z32,42,46,20 Z32,42,18,20 Z32,42,46,62 Z32,42,18,62',
  cloudstep: 'D8,54,50,30 G8,54 C52,34 M52,30 F22,46 F36,38 U22,46 U36,38',
  slash3: 'G8,44 G18,44 M28,44 J38,40 F46,42 A50,42,62,42', whirl: 'M32,42 R32,42,10 J22,34 J42,50 F10,32 F54,32 F32,60 A14,30,2,24 A50,30,62,24 A32,58,32,66',
  dashcut: 'G6,46 D6,46,38,42 M38,42 F46,36 F46,48 A50,42,62,42', parry: 'E M12,44 R12,44,8 F26,40 U26,40 A28,28,60,22,-6', mark: 'M8,46 F34,40 T34,40 B34,40 F52,26 F52,56 A40,36,50,28 A40,44,50,52',
  shadow: 'M8,46 J22,42 F30,32 F44,42 F34,54 U30,32 U44,42 U34,54', upcut: 'J38,40 M28,46 F44,42 A44,34,8,38,-20', kick: 'E M8,46 F24,42 F36,28 F38,54 A26,42,34,42 A38,28,60,20 A40,54,60,60',
  tether: 'E M20,42 D20,42,40,26 D20,42,42,54 D20,42,6,30 F40,26 F42,54 F6,30 A42,24,60,16 A44,54,60,62',
  pshot: 'M6,42 Y8,42,60,42 F26,42 F42,42 A24,34,36,34 A40,34,52,34', rain: 'L28,46,14 Y18,18,20,32 Y28,16,30,30 Y38,18,40,32 F26,46 A42,56,60,56', trap: 'E Q20,50 F20,32 U20,32 F34,44 U34,44 A24,22,60,18 A38,36,60,42',
  net: 'M10,44 N44,42 F42,38 F48,46 A38,50,18,48', roll: 'G6,46 F26,42 S26,34 A10,54,46,54,8 M48,46 Y46,42,28,42', hawk: 'E V26,16 F28,34 U28,34 A32,28,60,24',
  hook: 'G6,48 D8,46,44,40 A10,50,38,46 M40,44 F52,42 A54,42,64,40', spring: 'F14,50 A16,46,34,46,-16 R34,52,8 A36,46,52,46,-12 R52,52,6 F52,50', lure: 'M36,42 D36,42,12,48 Q12,48 F50,28 F52,54 A48,30,18,44 A50,52,18,50',
  toll: 'M8,44 R20,42,5 R32,42,5 R44,42,5 F46,40 A50,40,62,40', wave: 'M32,42 R32,42,22 R32,42,14 F8,30 F56,30 F32,64 A12,32,22,36 A52,32,42,36 A32,60,32,52',
  echo: 'M8,46 D12,46,40,42 G40,42 R40,44,9 A46,42,60,42', resound: 'M12,48 G50,32 A16,42,44,30,-8 A46,38,18,48,-8 R12,50,9 R50,34,9',
  clang: 'M10,44 R10,44,12 F36,34 F40,52 X36,34 X40,52 A40,30,60,22 A44,52,60,60', dome: 'M12,48 K12,40,10 F42,40 F52,48 F38,52 K44,44,16 S44,26',
  pullbell: 'E K50,40,8 F22,30 F20,54 F30,42 A24,30,42,36 A22,52,42,44 A32,42,42,40', eleap: 'M8,50 A10,48,26,42,-10 A28,40,42,32,-10 A44,30,56,24,-8 R26,44,6 R42,34,6 R56,26,6',
  stake: 'M8,48 A12,44,36,38,-14 Q40,42 F30,32 F50,34 F44,54 S30,24 S50,26 S44,46 R40,42,13',
};
/* 기술의 속성 색(4z0-elem.js elTag와 같은 규칙) */
const f2El = (P, s) => s.dual && EL_BR[s.dual] ? EL_BR[s.dual][s.obr] : EL_BR[P.cls] ? EL_BR[P.cls][s.br] : 'phys';
function f2Glyph(g, spec, S, ec, N) { N = N || 64; const k = S / N, ops = [...String(spec).matchAll(/([A-Z])([-\d.,]*)/g)].map(m => [m[1], m[2] ? m[2].split(',').map(Number) : []]), edge = ops.some(o => o[0] === 'E');
  g.save(); g.scale(k, k); g.lineCap = g.lineJoin = 'round';
  if (N === 64) { const sk = g.createLinearGradient(0, 0, 0, 64); sk.addColorStop(0, '#bfe3f6'); sk.addColorStop(1, '#e6f4fb'); g.fillStyle = sk; g.fillRect(0, 0, 64, 64);
    if (edge) { g.save(); g.beginPath(); g.rect(0, 0, 46, 64); g.clip(); } /* 섬 끝: 오른쪽이 반듯이 잘린 벼랑 */
    g.fillStyle = '#7a5a36'; g.beginPath(); g.ellipse(edge ? 26 : 32, 46, 31, 17, 0, 0, TAU); g.fill(); /* 섬 옆면 */
    g.fillStyle = '#8cc063'; g.beginPath(); g.ellipse(edge ? 26 : 32, 42, 31, 17, 0, 0, TAU); g.fill(); g.strokeStyle = '#4f7a36'; g.lineWidth = 1.2; g.stroke();
    if (edge) { g.restore(); g.fillStyle = '#5a4026'; g.fillRect(44.5, 27, 3, 32); g.fillStyle = '#8cc063'; g.fillRect(43, 27, 2, 31); g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(49.5, 24); g.lineTo(49.5, 60); g.stroke(); g.setLineDash([]); } }
  const arrow = (x1, y1, x2, y2, bd, c, w) => { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, l = Math.hypot(x2 - x1, y2 - y1) || 1, cx = mx - (y2 - y1) / l * (bd || 0), cy = my + (x2 - x1) / l * (bd || 0), a = Math.atan2(y2 - cy, x2 - cx);
    for (const [cc, ww] of [['rgba(30,20,10,.85)', (w || 2.6) + 2], [c || '#ffffff', w || 2.6]]) { g.strokeStyle = cc; g.lineWidth = ww; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
      g.beginPath(); g.moveTo(x2 - Math.cos(a - .5) * 6, y2 - Math.sin(a - .5) * 6); g.lineTo(x2, y2); g.lineTo(x2 - Math.cos(a + .5) * 6, y2 - Math.sin(a + .5) * 6); g.stroke(); } };
  const man = (x2, y2, gh) => { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x2, y2 + 4, 5, 2, 0, 0, TAU); g.fill(); g.lineWidth = 1.4; g.strokeStyle = gh ? '#7a5ab8' : '#1c2a40';
    if (gh) g.setLineDash([2, 1.5]); g.fillStyle = gh ? 'rgba(226,214,255,.9)' : '#3f86e0'; g.beginPath(); g.moveTo(x2 - 4, y2 + 4); g.lineTo(x2 - 3, y2 - 4); g.lineTo(x2 + 3, y2 - 4); g.lineTo(x2 + 4, y2 + 4); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = gh ? 'rgba(240,234,255,.9)' : '#ffe2c0'; g.beginPath(); g.arc(x2, y2 - 7.5, 3.6, 0, TAU); g.fill(); g.stroke(); g.setLineDash([]); };
  const zig = (x1, y1, x2, y2) => { const n = 5, l = Math.hypot(x2 - x1, y2 - y1) || 1, px = -(y2 - y1) / l, py = (x2 - x1) / l, P = []; for (let i = 0; i <= n; i++) { const t = i / n, j = i && i < n ? (i % 2 ? 3 : -3) : 0; P.push([x1 + (x2 - x1) * t + px * j, y1 + (y2 - y1) * t + py * j]); }
    for (const [cc, ww] of [['rgba(20,30,60,.8)', 4], [ec, 2.6], ['#ffffff', 1]]) { g.strokeStyle = cc; g.lineWidth = ww; g.beginPath(); P.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke(); } };
  const star = (x2, y2, r) => { g.fillStyle = '#ffe066'; g.strokeStyle = '#7a5a10'; g.lineWidth = .9; g.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? r * .4 : r, a = j / 8 * TAU - Math.PI / 2; g.lineTo(x2 + Math.cos(a) * rr, y2 + Math.sin(a) * rr); } g.closePath(); g.fill(); g.stroke(); };
  /* 그리는 차례: 바닥 것 → 길·화살 → 사람·적 → 위 표시 */
  const layer = c => 'LRQWND'.includes(c) ? 0 : 'AYZJP'.includes(c) ? 1 : 'MGFKCHV'.includes(c) ? 2 : 3;
  for (const L of [0, 1, 2, 3]) for (const [c, v] of ops) { if (layer(c) !== L) continue; const [a, b, c2, d, e] = v;
    if (c === 'M') man(a, b); else if (c === 'G') man(a, b, 1);
    else if (c === 'F') { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(a, b + 4, 5, 2, 0, 0, TAU); g.fill(); g.fillStyle = '#d8473a'; g.strokeStyle = '#3a1410'; g.lineWidth = 1.4; g.beginPath(); g.arc(a, b - 1, 4.6, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(a - 2.4, b - 3, 1.6, 1.8); g.fillRect(a + .8, b - 3, 1.6, 1.8); }
    else if (c === 'U') arrow(a, b - 7, a, b - 19, 0, '#fff6a8', 2.4);
    else if (c === 'A') arrow(a, b, c2, d, e, '#ffffff');
    else if (c === 'D') { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.6; g.setLineDash([3, 2.5]); g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); g.setLineDash([]); }
    else if (c === 'Y') { g.strokeStyle = '#3a2a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); g.strokeStyle = '#f0e0c0'; g.lineWidth = 1.4; g.stroke(); const an = Math.atan2(d - b, c2 - a); g.fillStyle = '#f0e0c0'; g.beginPath(); g.moveTo(c2 + Math.cos(an) * 3, d + Math.sin(an) * 3); g.lineTo(c2 + Math.cos(an + 2.5) * 4, d + Math.sin(an + 2.5) * 4); g.lineTo(c2 + Math.cos(an - 2.5) * 4, d + Math.sin(an - 2.5) * 4); g.fill(); }
    else if (c === 'Z') zig(a, b, c2, d);
    else if (c === 'R') { g.strokeStyle = 'rgba(20,20,30,.55)'; g.lineWidth = 3.6; g.beginPath(); g.ellipse(a, b, c2, c2 * .55, 0, 0, TAU); g.stroke(); g.strokeStyle = ec; g.lineWidth = 2; g.stroke(); }
    else if (c === 'S') star(a, b, 4);
    else if (c === 'B') { g.strokeStyle = ec; g.lineWidth = 2.2; for (let j = 0; j < 8; j++) { const an = j / 8 * TAU; g.beginPath(); g.moveTo(a + Math.cos(an) * 7, b + Math.sin(an) * 5); g.lineTo(a + Math.cos(an) * 12, b + Math.sin(an) * 8); g.stroke(); } }
    else if (c === 'W') { g.strokeStyle = '#4a3a2a'; g.lineWidth = 7; g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); g.strokeStyle = '#d8ccb0'; g.lineWidth = 4.4; g.stroke(); }
    else if (c === 'C') { g.fillStyle = '#f4f6fa'; g.strokeStyle = '#6a7890'; g.lineWidth = 1.2; g.beginPath(); g.arc(a - 6, b + 1, 5, 0, TAU); g.arc(a, b - 2, 6.5, 0, TAU); g.arc(a + 7, b + 1, 5, 0, TAU); g.fill(); g.stroke(); g.fill(); }
    else if (c === 'T') { g.strokeStyle = '#ffffff'; g.lineWidth = 1.4; g.beginPath(); g.arc(a, b - 1, 8, 0, TAU); g.moveTo(a - 11, b - 1); g.lineTo(a - 5, b - 1); g.moveTo(a + 5, b - 1); g.lineTo(a + 11, b - 1); g.moveTo(a, b - 12); g.lineTo(a, b - 6); g.stroke(); }
    else if (c === 'K') { const r = c2 || 8; g.fillStyle = 'rgba(240,190,70,.55)'; g.strokeStyle = '#7a5410'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(a - r, b + r * .5); g.quadraticCurveTo(a - r * .9, b - r * 1.1, a, b - r * 1.1); g.quadraticCurveTo(a + r * .9, b - r * 1.1, a + r, b + r * .5); g.closePath(); g.fill(); g.stroke(); }
    else if (c === 'Q') { g.fillStyle = '#6a4a2a'; g.strokeStyle = '#2a1a0a'; g.lineWidth = 1; g.fillRect(a - 5, b - 2, 10, 4); g.strokeRect(a - 5, b - 2, 10, 4); g.fillStyle = '#d8d8e0'; for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(a + j * 3 - 1.4, b - 2); g.lineTo(a + j * 3, b - 6); g.lineTo(a + j * 3 + 1.4, b - 2); g.fill(); } }
    else if (c === 'L') { g.fillStyle = ec; g.globalAlpha = .45; g.beginPath(); g.ellipse(a, b, c2, c2 * .55, 0, 0, TAU); g.fill(); g.globalAlpha = 1; g.strokeStyle = 'rgba(30,30,40,.5)'; g.lineWidth = 1; g.stroke(); }
    else if (c === 'V') { g.strokeStyle = '#3a2410'; g.lineWidth = 3; g.beginPath(); g.moveTo(a - 9, b - 3); g.quadraticCurveTo(a - 4, b - 4, a, b + 2); g.quadraticCurveTo(a + 4, b - 4, a + 9, b - 3); g.stroke(); g.strokeStyle = '#c89a5a'; g.lineWidth = 1.4; g.stroke(); }
    else if (c === 'X') { g.strokeStyle = '#ffffff'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(a - 3, b - 6); g.lineTo(a, b - 2); g.lineTo(a - 2, b + 1); g.lineTo(a + 2, b + 4); g.stroke(); }
    else if (c === 'H') { g.strokeStyle = '#5a3a1a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(a, b + 2); g.lineTo(a, b - 14); g.stroke(); g.fillStyle = ec; g.beginPath(); g.moveTo(a, b - 14); g.lineTo(a + 9, b - 11); g.lineTo(a, b - 8); g.fill(); g.strokeStyle = '#2a2a1a'; g.lineWidth = .8; g.stroke(); }
    else if (c === 'N') { g.strokeStyle = '#e8dcb0'; g.lineWidth = 1; g.beginPath(); g.ellipse(a, b, 11, 7, 0, 0, TAU); for (let j = -8; j <= 8; j += 4) { g.moveTo(a + j, b - 6); g.lineTo(a + j, b + 6); } for (let j = -4; j <= 4; j += 4) { g.moveTo(a - 10, b + j); g.lineTo(a + 10, b + j); } g.stroke(); }
    else if (c === 'P') { for (let j = 0; j < 4; j++) { g.strokeStyle = 'rgba(30,40,30,.55)'; g.lineWidth = 3; g.beginPath(); g.ellipse(a + j * 1.2, b - j * 6, 4 + j * 2.6, 2 + j * 1.1, 0, 0, TAU); g.stroke(); g.strokeStyle = ec; g.lineWidth = 1.8; g.stroke(); } }
    else if (c === 'J') { g.strokeStyle = 'rgba(30,20,10,.7)'; g.lineWidth = 4; g.beginPath(); g.arc(a - 6, b + 2, 10, -1.1, .9); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.stroke(); } }
  g.restore(); }
function f2Canvas(spec, sz, ec, N) { const d = Math.min(2, window.devicePixelRatio || 1), c = document.createElement('canvas'); c.width = c.height = Math.round(sz * d); c.style.width = c.style.height = sz + 'px'; const g = c.getContext('2d'); g.scale(d, d); f2Glyph(g, spec, sz, ec, N); return c; }
const F2LEG = [['M10,15', '나'], ['F10,14', '적'], ['A3,10,17,10', '움직임'], ['F10,18 U10,18', '하늘로 띄움'], ['S10,10', '기절'], ['Z3,15,17,5', '번개']];
function f2gHtml(P) { const L = SKILLS[P.cls].filter(s => F2G[s.id] && FORK2U[s.id]);
  let h = `<div class="sk-f2g"><div class="hd"><button class="sk-b" data-sk="F2X">← 스킬 목록</button><b>★ 10레벨 갈래 그림</b><span class="lg">${F2LEG.map(([sp, n], i) => `<span><i data-f2l="${i}"></i>${n}</span>`).join('')}<span><i class="eg"></i>섬 끝</span></span></div><div class="gr">`;
  for (const s of L) { const lv = P.sk[s.id] || 0, f = P.fork2[s.id], st = f === 3 ? 'on' : f != null ? 'off' : lv >= 10 ? 'can' : 'lk', e = f2El(P, s);
    const tx = st === 'on' ? '★ 골랐어요' : st === 'off' ? '다른 갈래를 골랐어요' : st === 'can' ? '지금 고를 수 있어요' : `스킬 ${lv}/10레벨`;
    h += `<div class="t ${st}" data-sk="${s.id}" style="--ec:${ELEM[e][1]}" title="${esc(FORK2U[s.id][1])}"><i data-f2g="${s.id}"></i><b>${FORK2U[s.id][0]}</b><small>${s.name} · <span style="color:${ELEM[e][1]}">${ELEM[e][0]}</span></small><em>${tx}</em></div>`; }
  h += `<div class="t lg"><b>그림 읽는 법</b><small>스킬마다 하나뿐인 넷째 갈래(스킬 10레벨)가 무엇을 바꾸는지 그림으로 보여요. 칸을 누르면 고르는 칸으로 가요.</small></div></div></div>`; return h; }
function f2gFill(root) { const P = G.P, big = !TOUCH.on && innerHeight > 560;
  root.querySelectorAll('[data-f2g]').forEach(el => { const s = skFind(P, el.dataset.f2g); if (!s) return; el.replaceWith(f2Canvas(F2G[s.id], big ? 96 : 58, ELEM[f2El(P, s)][1])); });
  root.querySelectorAll('[data-f2l]').forEach(el => { const L = F2LEG[+el.dataset.f2l]; el.replaceWith(f2Canvas(L[0], big ? 20 : 17, '#9fe4ff', 20)); }); }
{ const f = render; render = function () { const r = f.apply(this, arguments); try { if (PANEL === 'skill' && G && G.P) f2gPost(); } catch (e) { console.warn(e); } return r; }; }
let F2LAST = null; /* 바로 앞 화면이 갈래 그림이었으면 ★ 갈래 단추가 보이게 굴림 */
function f2gPost() { const P = G.P, two = panel.querySelector('.sk-fit>.sk-two'), from = F2LAST === 'F2G'; F2LAST = SEL; if (!two) return;
  if (SEL === 'F2G') { two.classList.add('f2gv'); two.innerHTML = uiFix(`<div>${f2gHtml(P)}</div>`); f2gFill(two); return; }
  const bd = panel.querySelector('[data-a="board"]'); if (bd && bd.parentNode && !panel.querySelector('[data-sk="F2G"]')) bd.parentNode.insertAdjacentHTML('beforeend', `<button class="sk-b f2gb" data-sk="F2G">▦ 갈래 그림</button>`);
  /* 고른 스킬의 ★ 갈래 단추 앞에도 같은 그림 */
  const s = SEL && skFind(P, SEL), b = panel.querySelector('button[data-a="fork2"][data-i="3"]'); if (s && b && F2G[s.id]) { const c = f2Canvas(F2G[s.id], 48, ELEM[f2El(P, s)][1]); c.className = 'f2gi'; b.innerHTML = `<span>${b.innerHTML}</span>`; b.prepend(c); b.classList.add('f2gk'); const col = b.closest('.sk-two>div'); if (from && col) col.scrollTop += b.getBoundingClientRect().bottom - col.getBoundingClientRect().bottom + 8; } }

/* ---------- 2·3·4) 모양 ---------- */
const UICSS =
  /* 2) 한 창 두 칸이 모두 '아래에 더'면 오른쪽 칸 하나만 · 알약은 작게 오른쪽에(글씨를 덜 가림) */
  '.sk-fit>.sk-two>div.sk-cm:first-child:has(~div.sk-cm)::after{content:"";padding:0;height:10px;margin-top:-10px;background:linear-gradient(rgba(27,21,16,0),rgba(27,21,16,.85))}'
  + '.sk-fit>.sk-two>div.sk-cm::after{width:max-content;margin:-22px 2px 0 auto;padding:2px 9px;border-radius:10px;background:rgba(27,21,16,.95);border:1px solid #9a7440;font-size:10.5px;bottom:3px;box-shadow:0 1px 4px rgba(0,0,0,.6)}'
  + '@media (max-height:560px){.sk-fit .sk-gc .rs{grid-template-columns:1fr 1fr;gap:0 8px}.sk-fit .sk-gc .r .v{display:none}.sk-fit .sk-gc{margin:2px 0}.sk-fit .sk-gc .ic.nw{width:52px;height:52px}.sk-fit .sk-gc .ic.od{width:38px;height:38px}.sk-fit .sk-gc .vs>b{font-size:12.5px}'
  + '.sk-fit .sk-gc~.sk-acts{margin:2px 0}.sk-fit .sk-gc~.sk-cmp .sk-card{font-size:11px;line-height:1.3}}'
  /* 3) 한 벌 줄: 크림 바탕에 짙은 글씨 */
  + '.sk-pn .sk-kit{color:#3a2a16!important}.sk-pn .sk-kit>b{color:#17692a!important;text-shadow:none!important}.sk-pn .sk-kit small.m,.sk-pn .sk-kit .m{color:#5e4628!important}'
  /* 3) 어두운 물건 그림: 밝은 두 겹 테두리 + 칸 가운데 받침을 밝게 */
  + '.sk-c canvas{filter:drop-shadow(0 0 1px rgba(255,244,220,1)) drop-shadow(0 0 1.2px rgba(255,236,200,.95)) drop-shadow(0 1px 2px rgba(0,0,0,.9)) brightness(1.18) saturate(1.12)}'
  + '.sk-c:not(.r1):not(.r2):not(.r3):not(.r4):has(canvas){background:radial-gradient(circle at 50% 45%,#b09a78 0,#7a6648 38%,#3a2e20 78%,#1c150e 100%)}'
  + '.sk-gc .ic canvas{filter:drop-shadow(0 0 1px rgba(255,244,220,1)) drop-shadow(0 0 1.2px rgba(255,236,200,.95)) brightness(1.15)}'
  /* 4) 갈래 그림 */
  + '.sk-two.f2gv{display:block}.sk-two.f2gv>div{height:100%}.f2gb{margin-left:4px}'
  + '.sk-f2g .hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 6px}.sk-f2g .hd b{color:#f2cf86;font-size:14px}.sk-f2g .hd small{color:#c8b08a;font-size:11.5px}'
  + '.sk-f2g .gr{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}'
  + '.sk-f2g .t{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 4px 4px;border-radius:10px;border:2px solid var(--ec,#8a6a3a);background:linear-gradient(#3a2c1e,#241a12);cursor:pointer;text-align:center;line-height:1.2}'
  + '.sk-f2g .t canvas{border-radius:8px;border:1.5px solid rgba(0,0,0,.6);box-shadow:0 0 0 1px rgba(255,240,210,.35)}.sk-f2g .t b{color:#fff1d0;font-size:12.5px;word-break:keep-all;margin-top:2px}.sk-f2g .t small{color:#c8b08a;font-size:10.5px}.sk-f2g .t em{font-style:normal;font-size:10.5px;font-weight:800;color:#a8906a}'
  + '.sk-f2g .t.on{box-shadow:0 0 0 2px #ffd166,0 0 12px rgba(255,209,102,.6)}.sk-f2g .t.on em{color:#ffd166}.sk-f2g .t.can em{color:#7be08a}.sk-f2g .t.off{opacity:.78}.sk-f2g .t.lk canvas{filter:saturate(.55)}'
  + '.sk-f2g .t.lg{cursor:default;border-color:#6a5238;justify-content:center;gap:4px}.sk-f2g .t.lg small{font-size:11px;color:#d8c4a0;line-height:1.35}'
  + '.sk-f2g .hd .lg{display:flex;flex-wrap:wrap;gap:3px 9px;font-size:11px;color:#e8d8b8}.sk-f2g .hd .lg>span{display:flex;align-items:center;gap:3px}.sk-f2g .hd .lg canvas{border-radius:4px;background:#d8ecf6}'
  + '.sk-f2g .hd .lg i.eg{display:inline-block;width:17px;height:17px;border-radius:4px;background:linear-gradient(90deg,#8cc063 55%,#fff 55%,#fff 62%,#bfe3f6 62%)}'
  + '.f2gk{display:flex!important;align-items:center;gap:8px;text-align:left}.f2gk .f2gi{flex:none;border-radius:7px;border:1.5px solid rgba(0,0,0,.5)}'
  + '@media (max-height:560px){.sk-f2g .hd{margin:0 0 4px;gap:6px}.sk-f2g .hd .lg{font-size:10.5px;gap:2px 7px}.sk-f2g .t.lg small{font-size:10px}.sk-f2g .gr{gap:4px}.sk-f2g .t{padding:3px 3px 3px}.sk-f2g .t b{font-size:11.5px}.sk-f2g .t small,.sk-f2g .t em{font-size:10px}.f2gk .f2gi{width:40px!important;height:40px!important}}';
{ const f = css; css = function () { const r = f.apply(this, arguments); const st = document.createElement('style'); st.textContent = UICSS; document.head.appendChild(st); return r; }; }
