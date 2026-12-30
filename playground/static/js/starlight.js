/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 5락실 '별빛 요격대' — 오리지널 세로 슈팅 게임. 그림·소리 모두 코드로 생성(외부 파일 없음). */
window.__toastTop = 1; // 기체가 화면 아래라 게임 중 사이트 알림은 위쪽에(build.py Bonus.toast)
(function () {
'use strict';
let W = 360, H = 640; const TAU = Math.PI * 2; // W·H 는 판 크기(고정). 큰 화면(가로)일 때 HUD 를 그리는 동안만 잠깐 640·360 으로 바꿔 씀(hudLand)
const HB = 40; // 큰 화면(가로): 게임판 위 HUD 띠 높이(판 밖이라 적·총알을 가리지 않음)
const C = { cy: '#22d3ee', pk: '#ff3d9a', ye: '#ffd23f', gr: '#3ddc84', or: '#ff8a3d', pu: '#b06bff', wh: '#ffffff', rd: '#ff4d5e' };
const FONT_N = "'Press Start 2P',monospace", FONT_K = "'Black Han Sans',system-ui,sans-serif";
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const DEBUG = /sldebug/.test(location.hash);
const TOUCH = matchMedia('(pointer:coarse)').matches;

/* ---------- 스프라이트(미리 그려 두고 drawImage만 → 첫 판부터 가볍게) ---------- */
let RES = 3, SP = null, UP = 1;
const ES = 2.0, PS = 2.1; // 그리는 크기 배율(r3: 적 1.6→2.0·플레이어 1.8→2.1, 편대 간격 36→42px로 넓혀 자리 확보). 맞는 범위는 그대로(판정 동일)
function sprite(w, h, fn) {
  const R = RES * UP, c = document.createElement('canvas'); c.width = Math.ceil(w * R); c.height = Math.ceil(h * R);
  const x = c.getContext('2d'); x.scale(R, R); x.translate(w / 2, h / 2); x.lineJoin = 'round'; x.lineCap = 'round'; fn(x);
  return { c, w, h };
}
function poly(x, pts) { x.beginPath(); x.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.closePath(); }
function glowStroke(x, col, lw, blur) { x.shadowColor = col; x.shadowBlur = blur || 8; x.strokeStyle = col; x.lineWidth = lw; x.stroke(); x.shadowBlur = 0; }
function edge(x, col, lw, blur) { x.globalAlpha = .5; glowStroke(x, col, lw, blur); x.globalAlpha = 1; } // 몸통 테두리 α.5: 면 셰이딩이 먼저 보이게(r3 비평)
function hexPts(rx, ry, rot) { const p = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + (rot || 0); p.push(Math.cos(a) * rx, Math.sin(a) * ry); } return p; }
/* 빛 받는 몸통: 왼쪽 위 밝은 면 → 본색 → 아래 어두운 면 */
function mixc(a, b, t) { if (!/^#[0-9a-f]{6}/i.test(a)) a = C.cy; const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
function body(x, col, r, dark) { // 면 3단: 위왼쪽 밝은 면 → 본색 면 → 아래 어두운 면(경계가 살짝 딱딱해 판처럼 보임)
  const g = x.createLinearGradient(-r * .7, -r, r * .5, r), L = mixc(col, '#ffffff', .5), M = mixc(col, '#000000', dark ? .38 : .15), D = mixc(col, '#000000', .78);
  g.addColorStop(0, L); g.addColorStop(.3, mixc(col, '#ffffff', .3)); g.addColorStop(.36, M); g.addColorStop(.62, mixc(M, '#000000', .2)); g.addColorStop(.7, mixc(col, '#000000', .62)); g.addColorStop(1, D);
  x.fillStyle = g; x.fill();
}
function glass(x, px, py, rx, ry, col) { // 조종석 유리: 짙은 유리 + 반사점
  x.beginPath(); x.ellipse(px, py, rx, ry, 0, 0, TAU); const g = x.createRadialGradient(px - rx * .4, py - ry * .5, 0, px, py, Math.max(rx, ry) * 1.2); g.addColorStop(0, '#ffffff'); g.addColorStop(.25, mixc(col, '#ffffff', .3)); g.addColorStop(.7, mixc(col, '#000000', .55)); g.addColorStop(1, '#02030a'); x.fillStyle = g; x.fill();
  x.fillStyle = '#ffffffdd'; x.beginPath(); x.ellipse(px - rx * .35, py - ry * .4, rx * .28, ry * .22, -.5, 0, TAU); x.fill();
}
/* 미리 그린 스프라이트에 빛·림라이트·능선·그림자를 덧입힘(만들 때 1번만) */
function shade(o, rim, ridge, flat) {
  const cw = o.c.width, chh = o.c.height, R = cw / o.w, mk = () => { const c = document.createElement('canvas'); c.width = cw; c.height = chh; return [c, c.getContext('2d')]; };
  const [t, tx] = mk(); tx.drawImage(o.c, 0, 0); tx.globalCompositeOperation = 'source-atop';
  const g = tx.createLinearGradient(0, 0, cw * .8, chh); g.addColorStop(0, '#ffffff55'); g.addColorStop(.42, '#ffffff00'); g.addColorStop(.62, '#00000000'); g.addColorStop(1, '#000000a0'); tx.fillStyle = g; tx.fillRect(0, 0, cw, chh);
  if (!flat) { // 면 나눔: 빛 받는 왼쪽 판은 밝게, 오른쪽 판은 어둡게(가운데 능선에서 딱 나뉨) → 날개 판마다 밝기가 다름
    tx.fillStyle = '#ffffff1c'; tx.fillRect(0, 0, cw / 2, chh); tx.fillStyle = '#0000003a'; tx.fillRect(cw / 2, 0, cw / 2, chh);
    tx.fillStyle = '#00000030'; tx.fillRect(0, chh * .62, cw, chh * .38); // 아래 판 한 단 더 어둡게
    tx.strokeStyle = '#ffffff26'; tx.lineWidth = Math.max(1, R * .35); tx.beginPath(); // 금속 결: 가는 사선 3줄 α.15
    for (const k of [.3, .5, .7]) { tx.moveTo(cw * (k - .25), chh * .2); tx.lineTo(cw * (k + .05), chh * .85); } tx.stroke();
  }
  if (ridge) { const rg = tx.createLinearGradient(0, 0, 0, chh * .7); rg.addColorStop(0, '#ffffffcc'); rg.addColorStop(1, '#ffffff00'); tx.fillStyle = rg; tx.fillRect(cw / 2 - R * .5, chh * .08, R, chh * .6); }
  if (rim) { // 아랫면 림라이트(반대색): 실루엣 - 위로 민 실루엣 = 아래 가장자리
    const [r, rx] = mk(); rx.drawImage(o.c, 0, 0); rx.globalCompositeOperation = 'source-in'; rx.fillStyle = rim; rx.fillRect(0, 0, cw, chh);
    rx.globalCompositeOperation = 'destination-out'; rx.drawImage(o.c, 0, -R * 1.4);
    tx.globalAlpha = .5; tx.drawImage(r, 0, 0); tx.globalAlpha = 1; // 림라이트 α.8→.5(분홍 선보다 면이 먼저)
  }
  // 그림자: 흐린 검은 실루엣(따로 두고 그릴 때 아래로 어긋나게, α≈.35)
  const pad = 10, sc = document.createElement('canvas'); sc.width = cw + pad * 2 * R; sc.height = chh + pad * 2 * R; const sx = sc.getContext('2d');
  sx.shadowColor = 'rgba(0,0,6,.5)'; sx.shadowBlur = 8 * R; sx.shadowOffsetX = sc.width + 10; sx.drawImage(o.c, pad * R - sc.width - 10, pad * R);
  return { c: t, w: o.w, h: o.h, sh: { c: sc, w: o.w + pad * 2, h: o.h + pad * 2 } };
}
function dot(col, r) {
  return sprite(r * 2, r * 2, x => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(.25, col); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); });
}
/* 출석 보너스 '내 네온 색'(스킨): 요격기 테두리 색만 바뀌는 꾸미기. 점수·능력과 무관 */
function skinCol() { try { const k = opts && opts.skin && opts.skin(); return (k && k.c && k.c[1]) || C.cy; } catch (e) { return C.cy; } }
function skinDes() { try { return (opts && opts.design && opts.design()) || 'base'; } catch (e) { return 'base'; } }
// 코인 상점 2단계: 배경 테마·꼬리 효과·8비트 사운드 팩(겉모습·소리만, 판정 동일)
const pick = (k, d) => { try { return (opts && opts[k] && opts[k]()) || d; } catch (e) { return d; } };
const skinTheme = () => pick('theme', 'base'), skinTrail = () => pick('trail', ''), chip = () => pick('sound', '') === 'chip';
const THEME_NEB = {
  ice: ['#061a2e', [['#3fd8ffa0', '#c8f4ff66', '#1a6aa878', '#7fe3ff70'], ['#5ab8ff98', '#e8fbff60', '#2a7bd678', '#9fd8ff70'], ['#7fe3ff90', '#ffffff58', '#1b3f9a80', '#5ab8ff70']], ['#cfefff55', '#cfefff99', '#e8faffee']],
  nova: ['#1a0406', [['#ff3d3da0', '#ff8a3d80', '#a81a1a78', '#ffd23f60'], ['#ff5a1a98', '#c8141480', '#ff9a3c70', '#5a0a0a80'], ['#ff3d6e98', '#ff8a3d78', '#8a0e1e80', '#ffcf8a60']], ['#ffd0b055', '#ffc09099', '#fff0d8ee']],
  pond: ['#03101f', [['#0e5a8aa0', '#3a2a9a80', '#0f7a8a70', '#1a3aa878'], ['#1a4aa898', '#0e8a8a78', '#5a2a9a70', '#0f5a7a78'], ['#2a3aa898', '#0f7a9a78', '#7a2a8a60', '#123a8a80']], ['#bfe6ff55', '#d9f0ff99', '#fff4faee']], // 은하수 연못: 은하수 강 + 잉어·연꽃 등(아래 pondSet)
  candy: ['#1e0d2a', [['#ff9ec4a0', '#9ff5d280', '#ffd9a078', '#c8a8ff80'], ['#ffb3e698', '#a8f0ff80', '#fff0a078', '#ff9ec470'], ['#b8ffd8a0', '#ffc6e880', '#c8b8ff78', '#ffe0a070']], ['#ffe0f455', '#ffd0ec99', '#fff4fbee']],
};
function mkNeb(bg, cols, deco, k) {
  const neb = document.createElement('canvas'); k = k || 1; neb.width = W * k; neb.height = H * k; const n = neb.getContext('2d'); n.scale(k, k);
  n.fillStyle = bg; n.fillRect(0, 0, W, H); n.globalAlpha = k > 1 ? .55 : 1;
  [[60, 120, 160], [300, 330, 190], [140, 520, 170], [330, 40, 120]].forEach(([bx, by, r], bi) => { for (const oy of [-H, 0, H]) { const g = n.createRadialGradient(bx, by + oy, 0, bx, by + oy, r); g.addColorStop(0, cols[bi]); g.addColorStop(1, '#00000000'); n.fillStyle = g; n.fillRect(0, 0, W, H); } });
  n.globalAlpha = 1; if (k > 1) { deco(n); return neb; }
  n.strokeStyle = '#ffffff08'; n.lineWidth = 1; for (let gx = 0; gx <= W; gx += 40) { n.beginPath(); n.moveTo(gx, 0); n.lineTo(gx, H); n.stroke(); } for (let gy = 0; gy < H; gy += 40) { n.beginPath(); n.moveTo(0, gy); n.lineTo(W, gy); n.stroke(); }
  if (deco) deco(n);
  return neb;
}
// 배경 그림은 처음 것만 바로 그리고 나머지는 틈틈이(열 때 멈칫하지 않게). S.tnebs 가 비면 그 사이 첫 그림을 씀
function setTheme(S, th) {
  S.theme = th; const t = THEME_NEB[th], sc = SCENE[th], pond = th === 'pond'; S.starC = t ? t[2] : null; S.dustC = sc ? sc.dust : null; S.pond = pond ? pondSet(t) : null; S.scn = null; S.tjunk = null; S.tnebS = null;
  if (sc) {
    const c = SCENEC[th] || (SCENEC[th] = { neb: [], ob: [] }), mk = v => c.neb[v] || (c.neb[v] = mkNeb(t[0], t[1][v], n => sc.sky(n, W, H, v, NK), NK)); c.th = th; S.scn = c; S.tnebs = c.neb; mk(G ? (Math.max(1, G.stage) - 1) % 3 : 0);
    if (!c.on) { c.on = 1; const jobs = [() => c.deb = sc.deb.map((f, k) => Array.from({ length: JR }, (_, q) => sprite(22, 22, x => { x.rotate(q / JR * TAU); f(x, rnd(7 + k)); }))), ...sc.ob.map(([f, m, a], i) => () => { c.ob[i] = { b: f(), m, a }; if (i === 1 && G && SP.scn === c && !G.bgo.length) bgSpawn(true); }), () => mk(0), () => mk(1), () => mk(2)], go = () => { const j = jobs.shift(); if (j) { j(); setTimeout(go, 30); } }; setTimeout(go, 20); }
  } else if (pond) { S.tnebs = S.pond.neb; S.pond.sky(G ? (Math.max(1, G.stage) - 1) % 3 : 0); S.tnebS = S.pond.side; }
  else S.tnebs = t ? t[1].map(c => mkNeb(t[0], c, null)) : null;
  if (G && G.bgo) { G.bgo = []; bgSpawn(true); }
}
const nebOf = () => { const l = SP.tnebs || SP.nebs, i = (Math.max(1, G.stage) - 1) % 3; return l[i % l.length] || l.find(Boolean) || SP.nebs[0]; };
/* ── 새해 세트(2026-12-27): 배경 '은하수 연못' + 기체 '방패연'. 겉모습만, 맞는 범위·위력 동일 ── */
// 은하수 강: 위아래가 이어지는 굽이. 별 가루와 옅은 빛을 성운 그림에 한 번만 구움(매 프레임 비용 없음)
function milky(n) {
  const r = rnd(41), cx = y => W * .5 + Math.sin(y / H * TAU) * 76 + Math.sin(y / H * TAU * 2 + 1) * 20; n.save(); n.globalCompositeOperation = 'lighter';
  for (let y = -80; y < H + 80; y += 16) { const X = cx(y), q = 58 + Math.sin(y / H * TAU * 3) * 10, g = n.createRadialGradient(X, y, 0, X, y, q); g.addColorStop(0, 'rgba(150,200,255,.085)'); g.addColorStop(.5, 'rgba(150,150,255,.04)'); g.addColorStop(1, 'rgba(120,120,255,0)'); n.fillStyle = g; n.fillRect(X - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < 2400; i++) { const y = r() * H, d = (r() + r() + r() - 1.5) / 1.5, k = r(), z = k < .035 ? 1.7 : k < .2 ? 1.1 : .7; n.globalAlpha = (1 - Math.abs(d)) * (.12 + r() * .5); n.fillStyle = r() < .22 ? '#ffd3ee' : r() < .5 ? '#bfe6ff' : '#ffffff'; n.fillRect(cx(y) + d * 96, y, z, z); }
  n.globalCompositeOperation = 'source-over'; for (let i = 0; i < 26; i++) { const y = r() * H, X = cx(y) + (r() - .5) * 60, q = 10 + r() * 20, g = n.createRadialGradient(X, y, 0, X, y, q); g.addColorStop(0, 'rgba(3,12,30,.26)'); g.addColorStop(1, 'rgba(3,12,30,0)'); n.globalAlpha = 1; n.fillStyle = g; n.fillRect(X - q, y - q, q * 2, q * 2); }
  n.restore();
}
// 위에서 본 빛나는 잉어: 등뼈를 물결치게 한 헤엄 그림 KF장 가운데 f 번째(미리 그려 돌려 보기). 머리는 오른쪽
const KF = 12;
function koiPic(c1, c2, c3, seed, f) {
  return bgCanvas(196, 104, x => {
    const ph = f / KF * TAU, L = 94, P = s => [50 - s * L, (1.2 + 10.5 * s * s) * Math.sin(ph - s * 4)], wd = s => 14.5 * Math.pow(Math.sin(Math.PI * Math.min(1, s * .9 + .075)), .7) * (1 - .26 * s);
    const nv = s => { const a = P(s - .01), b = P(s + .01), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l]; }, at = (s, o) => { const p = P(s), v = nv(s); return [p[0] + v[0] * o, p[1] + v[1] * o]; };
    x.save(); x.scale(1.75, 1); glowDot(x, 2, 0, 50, c1, .2); x.restore();
    const fin = (s, sd, an, len, wide, al) => { const p = at(s, sd * wd(s) * .7), v = nv(s), base = Math.atan2(v[1] * sd, v[0] * sd), a = base + sd * -an; const tip = [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len], g = x.createLinearGradient(p[0], p[1], tip[0], tip[1]); g.addColorStop(0, c1 + 'd0'); g.addColorStop(1, c3 + '18'); x.fillStyle = g; x.globalAlpha = al; x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo(p[0] + Math.cos(a - wide) * len * .8, p[1] + Math.sin(a - wide) * len * .8, tip[0], tip[1]); x.quadraticCurveTo(p[0] + Math.cos(a + wide) * len * .9, p[1] + Math.sin(a + wide) * len * .9, p[0], p[1]); x.fill();
      x.strokeStyle = '#ffffff'; x.lineWidth = .5; x.globalAlpha = al * .4; x.beginPath(); for (const q of [-.6, -.2, .2, .6]) { x.moveTo(p[0], p[1]); x.lineTo(p[0] + Math.cos(a + q * wide) * len * .86, p[1] + Math.sin(a + q * wide) * len * .86); } x.stroke(); x.globalAlpha = 1; };
    const fl = Math.sin(ph + .8) * .22; for (const sd of [-1, 1]) { fin(.25, sd, -.62 - fl * sd, 31, .62, .8); fin(.58, sd, -.8 + fl * sd, 16, .5, .7); }
    // 꼬리지느러미: 두 갈래로 길게 흐르는 얇은 천
    { const p = P(.985), q = P(.93), a = Math.atan2(p[1] - q[1], p[0] - q[0]) + Math.sin(ph - 4.6) * .34; for (const sd of [-1, 1]) { const a1 = a + sd * .5, e = [p[0] + Math.cos(a1) * 40, p[1] + Math.sin(a1) * 40], g = x.createLinearGradient(p[0], p[1], e[0], e[1]); g.addColorStop(0, c1); g.addColorStop(.35, c2 + 'b0'); g.addColorStop(1, c1 + '10'); x.fillStyle = g; x.globalAlpha = .85; x.beginPath(); x.moveTo(p[0] + 4, p[1]); x.quadraticCurveTo(p[0] + Math.cos(a + sd * .95) * 24, p[1] + Math.sin(a + sd * .95) * 24, e[0], e[1]); x.quadraticCurveTo(p[0] + Math.cos(a + sd * .2) * 26, p[1] + Math.sin(a + sd * .2) * 26, p[0] + 4, p[1]); x.fill();
        x.strokeStyle = '#ffffff'; x.globalAlpha = .3; x.lineWidth = .5; x.beginPath(); for (const w of [.32, .46, .6]) { x.moveTo(p[0], p[1]); x.quadraticCurveTo(p[0] + Math.cos(a + sd * w * 1.3) * 20, p[1] + Math.sin(a + sd * w * 1.3) * 20, p[0] + Math.cos(a + sd * w) * 35, p[1] + Math.sin(a + sd * w) * 35); } x.stroke(); } x.globalAlpha = 1; }
    const outline = k => { x.beginPath(); for (let i = 0; i <= 26; i++) { const q = at(i / 26, wd(i / 26) * k); if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); } for (let i = 26; i >= 0; i--) { const q = at(i / 26, -wd(i / 26) * k); x.lineTo(q[0], q[1]); } x.closePath(); };
    outline(1); x.fillStyle = c3; x.fill(); x.save(); outline(1); x.clip(); outline(.86); x.fillStyle = c1; x.fill();
    const r = rnd(seed); for (const s of [.1, .3, .44, .63, .82]) { const o = (r() - .5) * 9, p = at(s, o), w = 6 + r() * 7; x.fillStyle = c2; x.globalAlpha = .9; x.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, d = w * (.8 + .34 * Math.sin(a * 3 + seed + s * 9)); x.lineTo(p[0] + Math.cos(a) * d * 1.15, p[1] + Math.sin(a) * d * .85); } x.fill(); }
    x.strokeStyle = '#ffffff'; x.lineWidth = .55; x.globalAlpha = .28; for (let s = .3; s < .9; s += .055) for (let o = -.7; o <= .71; o += .35) { const p = at(s, wd(s) * o); x.beginPath(); x.arc(p[0], p[1], 2.6, -1.1, 1.1); x.stroke(); } // 비늘
    x.globalAlpha = .34; outline(.42); x.fillStyle = '#ffffff'; x.fill(); x.globalAlpha = 1; x.restore();
    { x.fillStyle = c2; x.globalAlpha = .75; x.beginPath(); let p = P(.34); x.moveTo(p[0], p[1]); for (let i = 1; i <= 8; i++) { const s = .34 + i / 8 * .34, q = at(s, 3.4 * Math.sin(i / 8 * Math.PI) + Math.sin(ph - s * 5) * 1.6); x.lineTo(q[0], q[1]); } p = P(.7); x.lineTo(p[0], p[1]); for (let i = 7; i >= 1; i--) { const q = P(.34 + i / 8 * .34); x.lineTo(q[0], q[1]); } x.fill(); x.globalAlpha = 1; } // 등지느러미
    for (const sd of [-1, 1]) { const e = at(.105, sd * wd(.105) * .74), b = at(.015, sd * 3); x.fillStyle = '#071226'; x.beginPath(); x.arc(e[0], e[1], 1.9, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(e[0] + .6, e[1] - .6, .7, 0, TAU); x.fill(); x.strokeStyle = c1; x.lineWidth = .8; x.beginPath(); x.moveTo(b[0], b[1]); x.quadraticCurveTo(b[0] + 6, b[1] + sd * 2, b[0] + 7, b[1] + sd * 6); x.stroke(); } // 눈과 수염
  });
}
// 연꽃 등: 잎 두 장 위에 꽃잎 세 겹, 가운데 불빛
function lotusPic(c1, c2, seed) {
  return bgCanvas(150, 150, x => {
    glowDot(x, 0, 0, 72, c2, .3); const r = rnd(seed);
    for (const [px, py, R, a] of [[-24, 20, 34, .7], [28, 14, 27, 2.6]]) { x.save(); x.translate(px, py); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, .2, TAU - .2); x.closePath(); const g = x.createRadialGradient(-R * .3, -R * .3, 2, 0, 0, R); g.addColorStop(0, '#3fc9a8'); g.addColorStop(.6, '#157a78'); g.addColorStop(1, '#0a3d52'); x.fillStyle = g; x.fill(); x.strokeStyle = '#a8fff0'; x.globalAlpha = .45; x.lineWidth = .9; x.stroke(); x.globalAlpha = .28; x.lineWidth = .6; x.beginPath(); for (let i = 0; i < 11; i++) { const q = .35 + i / 10 * (TAU - .7); x.moveTo(0, 0); x.lineTo(Math.cos(q) * R * .92, Math.sin(q) * R * .92); } x.stroke(); x.restore(); x.globalAlpha = 1; }
    for (const [n, R, w, o] of [[10, 35, .36, 0], [9, 27, .42, .3], [7, 18, .5, .1]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + o + (r() - .5) * .08; x.save(); x.rotate(a); const g = x.createLinearGradient(0, 0, R, 0); g.addColorStop(0, '#fff6d8'); g.addColorStop(.45, c1); g.addColorStop(1, c2); x.fillStyle = g; x.beginPath(); x.moveTo(2, 0); x.quadraticCurveTo(R * .5, -R * w, R, 0); x.quadraticCurveTo(R * .5, R * w, 2, 0); x.fill(); x.strokeStyle = '#ffffff'; x.globalAlpha = .5; x.lineWidth = .6; x.stroke(); x.globalAlpha = .22; x.beginPath(); x.moveTo(4, 0); x.lineTo(R * .8, 0); x.stroke(); x.restore(); x.globalAlpha = 1; }
    glowDot(x, 0, 0, 20, '#fff0a8', 1); x.fillStyle = '#ffd95a'; x.beginPath(); x.arc(0, 0, 5.4, 0, TAU); x.fill(); x.fillStyle = '#c8862a'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(Math.cos(i * 1.047) * 3, Math.sin(i * 1.047) * 3, .8, 0, TAU); x.fill(); }
  });
}
function pondSide(q, c, h, o, dpr) { // PC 양옆: 은하수 강을 화면 화소에 맞춰 따로 뿌림(가운데 그림을 늘리면 별이 번짐)
  const r = rnd(77), k = Math.sqrt(dpr); for (const sd of [0, 1, 2, 3]) { // 0·1 = 물빛(그 위에 어둠 한 겹: 놀이판보다 밝지 않게, 글씨가 읽히게), 2·3 = 별
    if (sd === 2) { q.globalCompositeOperation = 'source-over'; q.fillStyle = 'rgba(2,6,20,.55)'; q.fillRect(0, 0, c, h); q.globalCompositeOperation = 'lighter'; }
    const cx = y => (sd & 1 ? c - o * .52 : o * .52) + Math.sin(y / h * TAU + (sd & 1) * 2.2) * o * .2;
    if (sd < 2) for (let y = 0; y < h; y += 26 * k) { const X = cx(y), R = o * .34, g = q.createRadialGradient(X, y, 0, X, y, R); g.addColorStop(0, 'rgba(150,200,255,.035)'); g.addColorStop(1, 'rgba(120,120,255,0)'); q.fillStyle = g; q.fillRect(X - R, y - R, R * 2, R * 2); }
    else for (let i = 0; i < 2600; i++) { const y = r() * h, d = (r() + r() + r() - 1.5) / 1.5, b = r(), z = (b < .02 ? 2.4 : b < .12 ? 1.6 : 1) * k; q.globalAlpha = (1 - Math.abs(d)) * (.1 + r() * .42); q.fillStyle = r() < .22 ? '#ffd3ee' : r() < .5 ? '#bfe6ff' : '#ffffff'; q.fillRect(cx(y) + d * o * .5, y, z, z); }
    q.globalAlpha = 1;
  }
}
// 연못의 하늘 둘째·셋째 장, 연꽃 둘, 잉어 셋은 판이 열린 뒤 틈틈이 굽고 다 되면 띄운다(한 번에 구우면 느린 폰에서 시작할 때 0.5초 넘게 멈칫했다)
let PONDC = null;
function pondSet(t) {
  if (PONDC) return PONDC;
  const sd = [], D = PONDC = { koi: [], lot: [], neb: [], ok: 0, sky: v => D.neb[v] || (D.neb[v] = mkNeb(t[0], t[1][v], milky)), side: v => sd[v] || (sd[v] = mkNeb(t[0], t[1][v], null)) };
  const jobs = [['#ffc2de', '#ff6fae', 3], ['#e2d0ff', '#a07aff', 17]].map(a => () => D.lot.push(lotusPic(...a)));
  [['#eaf6ff', '#ff9a6a', '#6ab4ff', 5], ['#ffeec2', '#ffb63d', '#d98a2a', 13], ['#a8e4ff', '#5a8cff', '#2a5ac8', 23]].forEach((a, i) => { for (let f = 0; f < KF; f += 2) jobs.push(() => (D.koi[i] = D.koi[i] || []).push(koiPic(...a, f), koiPic(...a, f + 1))); });
  jobs.push(() => { D.ok = 1; if (G && G.bgo && !G.bgo.length && SP && SP.pond === D) bgSpawn(true); }, () => D.sky(0), () => D.sky(1), () => D.sky(2));
  const go = () => { const j = jobs.shift(); if (j) { j(); setTimeout(go, 16); } }; setTimeout(go, 20); return D;
}
function pondSpawn(i) { // i: 판 시작 때 미리 놓을 자리(0~3). 없으면 화면 밖에서 들어옴
  const D = SP.pond, st = i !== undefined, koiN = G.bgo.filter(o => o.fr).length, lot = st ? i % 2 : koiN >= 3 || Math.random() < .36;
  if (lot) { const sc = .46 + Math.random() * .3; G.bgo.push({ b: D.lot[Math.random() * 2 | 0], x: 30 + Math.random() * (W - 60), y: st ? 150 + i * 110 : -50, v: 13 + Math.random() * 6, sc, a: .42, rot: Math.random() * TAU, vr: (Math.random() - .5) * .16, k: -1 }); return; }
  const d = Math.random() < .5 ? 1 : -1, h = .35 + Math.random() * .6, v = 22 + Math.random() * 14, sc = .58 + Math.random() * .3, a = d > 0 ? h : Math.PI - h;
  G.bgo.push({ fr: D.koi[Math.random() * 3 | 0], fs: 9 + v * .22, fo: Math.random() * KF, x: st ? 60 + Math.random() * (W - 120) : d > 0 ? -50 : W + 50, y: st ? 110 + i * 120 : Math.random() * H * .5 - 30, vx: Math.cos(a) * v, v: Math.sin(a) * v + 5, sc, a: .5, rot: a, wb: Math.random() * TAU, k: -1 });
}
/* ── 배경 3종을 그림으로 다시 그림(2026-12-28): 얼음 성운·붉은 초신성·사탕 은하. 겉모습만, 판정 동일 ── */
const per = (seed, m) => { const r = rnd(seed), q = Array.from({ length: m }, () => [r() * TAU, .5 + r()]); return a => q.reduce((s, [p, w], i) => s + Math.sin(a * (i + 1) + p) * w / (i + 1), 0); }; // 한 바퀴 돌면 이어지는 부드러운 물결
const layer = (w, h, k) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const x = c.getContext('2d'); x.scale(k, k); return [c, x]; };
function spark(n, x, y, R, col, a, m) { // 반짝이는 별: 가운데가 밝고 끝이 가는 빛살
  n.globalAlpha = a; n.fillStyle = col; for (let i = 0; i < m; i++) { const q = i / m * Math.PI * 2 + (m === 4 ? 0 : Math.PI / 6), l = i % 2 && m === 4 ? R * .72 : R; n.beginPath(); n.moveTo(x + Math.cos(q) * l, y + Math.sin(q) * l); n.lineTo(x + Math.cos(q + 1.57) * R * .07, y + Math.sin(q + 1.57) * R * .07); n.lineTo(x - Math.cos(q + 1.57) * R * .07, y - Math.sin(q + 1.57) * R * .07); n.fill(); }
  const g = n.createRadialGradient(x, y, 0, x, y, R * .55); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); n.globalAlpha = a * .55; n.fillStyle = g; n.fillRect(x - R, y - R, R * 2, R * 2); n.globalAlpha = 1;
}
// 비단 자락: 위아래가 이어지는 두 곡선 사이를 가는 실로 채움(접힌 자리는 실이 모여 밝아짐)
function silk(n, w, h, seed, cx, A, wide, cols, al) {
  const f = per(seed, 3), g = per(seed + 5, 3), N = 84; n.save(); n.globalCompositeOperation = 'lighter'; n.lineWidth = 1.1;
  for (let i = 0; i < N; i++) { const t = i / (N - 1); n.strokeStyle = cols[i % 9 === 0 ? 2 : t < .5 ? 0 : 1]; n.globalAlpha = al * (.35 + .65 * Math.pow(Math.abs(Math.sin(t * 7.3 + seed)), 2)) * Math.sin(Math.PI * (.08 + t * .84)); n.beginPath(); for (let y = -12; y <= h + 12; y += 12) { const a = y / h * TAU, X = cx + f(a) * A + (t - .5) * wide * Math.sin(a + seed * .7 + t * .9) * (1 + g(a) * .25); if (y < 0) n.moveTo(X, y); else n.lineTo(X, y); } n.stroke(); }
  n.restore();
}
// 성에 결정: 줄기에서 60도로 갈라지는 가지(굵기별로 한 길에 모아 한 번에 그음)
function frost(P, r, x, y, a, L, d) {
  const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L; P[d].moveTo(x, y); P[d].lineTo(ex, ey); if (d > 2 || L < 8) return;
  const m = Math.max(2, Math.round(L / (d ? 6.5 : 8.5))); for (let i = 1; i < m; i++) { const t = i / m, l = L * (d ? .4 : .44) * Math.pow(1 - t, .62) * (.72 + r() * .42) * Math.min(1, t * 5); for (const s of [-1, 1]) frost(P, r, x + (ex - x) * t, y + (ey - y) * t, a + s * 1.047, l, d + 1); }
}
// 얼음 수정 기둥: 세 면이 보이는 여섯모 기둥. 밑동은 깊은 파랑, 끝은 밝은 하늘빛, 모서리에 흰 선
function prism(n, x, y, a, L, w, r, cs) {
  n.save(); n.translate(x, y); n.rotate(a); const tv = (r() - .5) * w * .3, e = [-w / 2, -w * (.1 + r() * .12), w * (.18 + r() * .1), w / 2], b = [L - w * 1.15, L - w * .62, L - w * .7, L - w * 1.3];
  for (let i = 0; i < 3; i++) { const g = n.createLinearGradient(0, 0, L, 0), c = cs[i]; g.addColorStop(0, c[0]); g.addColorStop(.55, c[1]); g.addColorStop(1, c[2]); n.fillStyle = g; n.beginPath(); n.moveTo(0, e[i]); n.lineTo(b[i], e[i]); n.lineTo(L, tv); n.lineTo(b[i + 1], e[i + 1]); n.lineTo(0, e[i + 1]); n.fill(); }
  n.strokeStyle = '#eafcff'; n.lineCap = 'round'; for (let i = 0; i < 4; i++) { const g = n.createLinearGradient(L * .1, 0, L, 0); g.addColorStop(0, '#bfeeff00'); g.addColorStop(1, '#f4feff'); n.strokeStyle = g; n.globalAlpha = i === 1 ? .95 : .5; n.lineWidth = i === 1 ? 1 : .6; n.beginPath(); n.moveTo(0, e[i]); n.lineTo(b[i], e[i]); n.lineTo(L, tv); n.stroke(); }
  n.beginPath(); n.rect(0, -w / 2, L - w * .9, w); n.clip(); n.strokeStyle = '#dff8ff'; n.lineWidth = .5; for (let i = 0; i < 5; i++) { const u = L * (.15 + r() * .75), q = (r() - .3) * w * .9; n.globalAlpha = .1 + r() * .22; n.beginPath(); n.moveTo(u, -w / 2); n.lineTo(u + q, w / 2); n.stroke(); } // 속에 비치는 금
  n.restore(); n.globalAlpha = 1;
}
const ICEF = [[['#072444', '#1a5a96', '#5ab4e4'], ['#0f3f70', '#4aa8dc', '#dcfaff'], ['#0a2f58', '#2a78b8', '#8fdcf8']], [['#0e1f50', '#3450a4', '#7fa0ec'], ['#183472', '#5a86dc', '#e4eeff'], ['#10285c', '#3c62b8', '#a4c4fa']]];
function crystals(n, x, y, a, S, r, m) { // 밑동 하나에서 부채꼴로 퍼지는 수정 무리(긴 것이 뒤)
  const L = Array.from({ length: m }, (_, i) => { const t = m > 1 ? i / (m - 1) * 2 - 1 : 0; return [a + t * .85 + (r() - .5) * .16, S * (1 - Math.abs(t) * .55) * (.78 + r() * .4), S * (.13 + r() * .1), t]; }).sort((p, q) => q[1] - p[1]);
  for (const [an, l, w, t] of L) prism(n, x + Math.cos(a + 1.57) * t * S * .22, y + Math.sin(a + 1.57) * t * S * .22, an, l, w, r, ICEF[r() < .3 ? 1 : 0]);
}
function iceSky(n, w, h, v, k) {
  const r = rnd(211 + v * 41), side = v % 2 ? 1 : -1;
  silk(n, w, h, 3 + v * 4, w * (.5 + side * .16), 46, 150, ['#4aa8ff', '#6ff0ff', '#e8fcff'], .15);
  silk(n, w, h, 9 + v * 4, w * (.5 - side * .3), 30, 90, ['#3f6cff', '#7fc8ff', '#ffffff'], .1);
  const [c, q] = layer(w, h, k), P = [0, 1, 2, 3].map(() => new Path2D()); // 떠 있는 큰 눈결정(가는 빛줄기)
  for (const [fx, fy, R, ro] of [[.5 + side * .2, .73, 46, .3], [.5 - side * .14, .09, 30, .1], [.5 - side * .3, .56, 19, .5]]) for (let i = 0; i < 6; i++) { const rr = rnd(9 + v + (R | 0)); frost(P, rr, fx * w, fy * h, i * Math.PI / 3 + ro, R, 0); }
  q.lineCap = 'round'; q.strokeStyle = '#4ab8ff'; for (const [lw, al] of [[6, .1], [3, .16]]) { q.lineWidth = lw; q.globalAlpha = al; q.stroke(P[0]); q.stroke(P[1]); } q.strokeStyle = '#c4f0ff'; [.9, .55, .35, .3].forEach((lw, i) => { q.lineWidth = lw; q.globalAlpha = [.9, .7, .5, .4][i]; q.stroke(P[i]); });
  n.save(); n.globalCompositeOperation = 'lighter'; n.globalAlpha = .6; n.drawImage(c, 0, 0, w, h); n.restore();
  { const [c2, q2] = layer(w, h, k); // 양쪽 가장자리에서 자라는 수정 무리
    for (const [e, fy, a, S, m] of [[0, .2, .38, 92, 6], [1, .46, -.3, 104, 7], [0, .79, -.24, 78, 5], [1, .97, .2, 66, 5]]) { const R = (side > 0) !== !!e, X = R ? w + 8 : -8, an = R ? Math.PI - a : a; for (const oy of [-h, 0, h]) { const yy = fy * h + oy; if (yy > -140 && yy < h + 140) { glowDot(q2, X, yy, S * 1.15, '#3aa8f0', .28); crystals(q2, X, yy, an, S, rnd(5 + (fy * 100 | 0) + v * 3), m); } } }
    n.globalAlpha = .66; n.drawImage(c2, 0, 0, w, h); n.globalAlpha = 1; }
  n.save(); n.globalCompositeOperation = 'lighter'; for (let i = 0; i < 420 * w / 360; i++) { n.globalAlpha = .15 + r() * .5; n.fillStyle = r() < .3 ? '#8fd8ff' : '#ffffff'; const z = r() < .06 ? 1.4 : .7; n.fillRect(r() * w, r() * h, z, z); }
  for (let i = 0; i < 7; i++) spark(n, r() * w, 20 + r() * (h - 40), 4 + r() * 6, '#e8fbff', .45 + r() * .3, 6); n.restore();
}
// 터진 별의 껍질: 불규칙한 고리를 따라 흐르는 가는 불실 + 밖으로 뻗는 빛줄기 + 가운데 남은 하얀 별
function novaSky(n, w, h, v) {
  const r = rnd(307 + v * 53), cx = w * [.56, .4, .52][v % 3], cy = h * [.4, .52, .34][v % 3], R = Math.min(w * .44, 158) * [1, .88, 1.08][v % 3], f = per(31 + v * 7, 6), g2 = per(57 + v * 7, 7), sq = [.86, .94, .8][v % 3], ro = [.4, -.5, .15][v % 3];
  const pt = (a, q) => { const d = R * (q + f(a) * .075 * q), X = Math.cos(a) * d, Y = Math.sin(a) * d * sq; return [cx + X * Math.cos(ro) - Y * Math.sin(ro), cy + X * Math.sin(ro) + Y * Math.cos(ro)]; };
  n.save(); n.globalCompositeOperation = 'lighter'; n.lineCap = 'round';
  { const g = n.createRadialGradient(cx, cy, R * .1, cx, cy, R * 1.25); g.addColorStop(0, 'rgba(255,120,60,.2)'); g.addColorStop(.55, 'rgba(255,60,30,.08)'); g.addColorStop(.82, 'rgba(255,90,40,.2)'); g.addColorStop(1, 'rgba(160,10,20,0)'); n.fillStyle = g; n.fillRect(0, 0, w, h); }
  for (let i = 0; i < 170; i++) { // 밖으로 뻗는 빛줄기
    const a = r() * TAU, q0 = .98 + f(a) * .02, q1 = q0 + .12 + Math.pow(r(), 2) * .55, A = pt(a, q0), B = pt(a + (r() - .5) * .05, q1), g = n.createLinearGradient(A[0], A[1], B[0], B[1]); g.addColorStop(0, r() < .3 ? '#ffb45a' : '#ff4a2a'); g.addColorStop(1, '#ff2a2a00'); n.strokeStyle = g; n.lineWidth = .5 + r() * 1.3; n.globalAlpha = .1 + r() * .2; n.beginPath(); n.moveTo(A[0], A[1]); n.lineTo(B[0], B[1]); n.stroke(); }
  const band = [[1.0, .1, 190, ['#ff2f3f', '#ff5a2a', '#c81a4a'], .3], [.88, .13, 170, ['#ff7a2a', '#ff4a2a', '#ffb04a'], .3], [.7, .2, 110, ['#ffb85a', '#ff6a3a', '#ff3f6a'], .2], [.93, .1, 46, ['#4ad8e8', '#7fb8ff'], .26], [.98, .07, 40, ['#fff0c0', '#ffd98a'], .5]];
  for (const [q, th, N, cs, al] of band) for (let i = 0; i < N; i++) { // 껍질의 실: 반지름이 물결치며 겹침
    const a0 = r() * TAU, da = .16 + r() * r() * .9, o = (r() + r() - 1) * th, ph = r() * TAU, am = .008 + r() * .022, m = 2 + r() * 3.4; n.strokeStyle = cs[r() * cs.length | 0]; n.lineWidth = .35 + r() * r() * 1.9; n.globalAlpha = al * (.35 + r() * .75);
    n.beginPath(); for (let j = 0; j <= 14; j++) { const t = j / 14, a = a0 + da * t, p = pt(a, q + o * Math.sin(Math.PI * (.15 + t * .7)) + g2(a) * .028 + Math.sin(t * m + ph) * am); if (j) n.lineTo(p[0], p[1]); else n.moveTo(p[0], p[1]); } n.stroke(); }
  for (let i = 0; i < 26; i++) { const a = r() * TAU, p = pt(a, .86 + r() * .16); glowDot(n, p[0], p[1], 5 + r() * 13, r() < .5 ? '#ff8a3a' : '#ffd27a', .16 + r() * .2); } // 뭉친 불씨
  n.globalAlpha = 1; glowDot(n, cx, cy, 54, '#ff9a5a', .34); glowDot(n, cx, cy, 11, '#e8f4ff', .8); spark(n, cx, cy, 19, '#fff4e4', .6, 4);
  for (let i = 0; i < 300 * w / 360; i++) { n.globalAlpha = .15 + r() * .5; n.fillStyle = r() < .4 ? '#ffb48a' : '#fff0e0'; const z = r() < .06 ? 1.4 : .7; n.fillRect(r() * w, r() * h, z, z); }
  for (let i = 0; i < 5; i++) spark(n, r() * w, 20 + r() * (h - 40), 4 + r() * 6, '#ffd8b0', .55, 4);
  n.restore();
}
// 솜사탕 구름: 뭉치를 한 덩이로 합친 뒤 위는 밝게 아래는 자줏빛으로 물들이고, 실 같은 결을 두름
function puff(n, x, y, s, r, cs, k) {
  const w = s * 3.2, h = s * 2.2, [c, q] = layer(w, h, k), L = []; q.translate(w / 2, h * .62);
  for (let i = 0; i < 30; i++) { const t = i / 29 * 2 - 1, up = Math.pow(1 - t * t, .55); L.push([t * s * 1.08 + (r() - .5) * s * .16, -r() * up * s * .66 + s * .06, s * (.17 + r() * .19) * (.5 + up * .62)]); }
  q.fillStyle = cs[1]; for (const [X, Y, R] of L) { q.beginPath(); q.arc(X, Y, R, 0, TAU); q.fill(); }
  q.lineCap = 'round'; q.strokeStyle = cs[1]; for (let i = 0; i < 240; i++) { const [X, Y, R] = L[r() * L.length | 0], a = r() * TAU, d = R * (.9 + r() * .22); q.globalAlpha = .25 + r() * .4; q.lineWidth = .5 + r() * .8; q.beginPath(); q.arc(X, Y, d, a, a + .35 + r() * .7); q.stroke(); } // 삐져나온 실
  q.globalAlpha = 1; q.globalCompositeOperation = 'source-atop';
  { const g = q.createLinearGradient(0, -s * .75, 0, s * .42); g.addColorStop(0, cs[0]); g.addColorStop(.42, cs[1]); g.addColorStop(1, cs[2]); q.fillStyle = g; q.fillRect(-w, -h, w * 2, h * 2); }
  L.sort((a, b) => a[1] - b[1]); for (const [X, Y, R] of L) { let g = q.createRadialGradient(X + R * .3, Y + R * .75, 0, X + R * .3, Y + R * .75, R * 1.05); g.addColorStop(0, cs[2]); g.addColorStop(1, cs[2] + '00'); q.globalAlpha = .34; q.fillStyle = g; q.fillRect(X - R * 1.5, Y - R, R * 3, R * 3); g = q.createRadialGradient(X - R * .3, Y - R * .42, 0, X - R * .3, Y - R * .42, R * .95); g.addColorStop(0, cs[0]); g.addColorStop(1, cs[0] + '00'); q.globalAlpha = .62; q.fillStyle = g; q.fillRect(X - R * 1.4, Y - R * 1.5, R * 2.6, R * 2.4); }
  for (let i = 0; i < 170; i++) { const [X, Y, R] = L[r() * L.length | 0], a = r() * TAU, d = R * (.25 + r() * .7); q.strokeStyle = r() < .6 ? '#ffffff' : cs[2]; q.globalAlpha = .06 + r() * .16; q.lineWidth = .4 + r() * .6; q.beginPath(); q.arc(X, Y, d, a, a + .6 + r() * 1.2); q.stroke(); }
  n.drawImage(c, x - w / 2, y - h * .62, w, h);
}
// 막대사탕 은하: 색 줄이 가운데로 감겨 드는 소용돌이
function swirl(n, x, y, R, sq, ro, cs, al) {
  n.save(); n.translate(x, y); n.rotate(ro); n.scale(1, sq); const m = cs.length * 2, tw = 4.6, at = q => Math.pow(q, .62) * tw;
  for (let i = 0; i < m; i++) { const a0 = i / m * TAU, a1 = (i + 1) / m * TAU + .015; n.beginPath(); for (let j = 0; j <= 36; j++) { const q = j / 36, a = a0 + at(q); n.lineTo(Math.cos(a) * q * R, Math.sin(a) * q * R); } for (let j = 1; j < 8; j++) { const a = a0 + (a1 - a0) * j / 8 + tw; n.lineTo(Math.cos(a) * R, Math.sin(a) * R); } for (let j = 36; j >= 0; j--) { const q = j / 36, a = a1 + at(q); n.lineTo(Math.cos(a) * q * R, Math.sin(a) * q * R); }
    const g = n.createRadialGradient(0, 0, 0, 0, 0, R), c = cs[i % cs.length]; g.addColorStop(0, '#fff6e8'); g.addColorStop(.16, c); g.addColorStop(.55, c + 'd0'); g.addColorStop(.82, c + '50'); g.addColorStop(1, c + '00'); n.fillStyle = g; n.globalAlpha = al; n.fill();
    n.strokeStyle = '#ffffff'; n.lineWidth = 1.1; n.globalAlpha = .34; n.beginPath(); for (let j = 3; j <= 27; j++) { const q = j / 36, a = a0 + at(q) + .06; n.lineTo(Math.cos(a) * q * R, Math.sin(a) * q * R); } n.stroke(); } // 줄마다 윤기
  n.restore();
}
function candySky(n, w, h, v, k) {
  const r = rnd(401 + v * 47), side = v % 2 ? 1 : -1, P3 = [[['#ffc4dc', '#d583b4', '#6d3f86'], ['#c6f3e6', '#74b9bd', '#3d5a8c']], [['#ffe0b8', '#dd9c92', '#7a4577'], ['#d3c6ff', '#9583cf', '#4a3f8a']], [['#c9efff', '#7fa9d6', '#45498f'], ['#ffc4dc', '#d583b4', '#6d3f86']]][v % 3];
  const [c, q] = layer(w, h, k), X = w * (.5 - side * .1), Y = h * [.36, .44, .3][v % 3], R = Math.min(w * .46, 166);
  swirl(q, X, Y, R, .66, side * .5, [['#ff6fb4', '#ffc4e0', '#6fe0c4', '#ffd67a'], ['#a884ff', '#e0ccff', '#ff86ba', '#86dcff'], ['#6fe0c4', '#c8fff0', '#ffa878', '#ff86ba']][v % 3], 1);
  n.save(); n.globalAlpha = .46; n.drawImage(c, 0, 0, w, h); n.globalCompositeOperation = 'lighter'; glowDot(n, X, Y, 60, '#ffd8c8', .3); glowDot(n, X, Y, 15, '#fff4f8', .6);
  for (let i = 0; i < 900; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 1.12, px = Math.cos(a) * d, py = Math.sin(a) * d * .66, ro = side * .5; n.globalAlpha = (.2 + r() * .6) * (1.15 - d / R * .8); n.fillStyle = ['#ffd6ea', '#d6fff2', '#fff4c8', '#ffffff'][r() * 4 | 0]; const z = r() < .08 ? 1.5 : .8; n.fillRect(X + px * Math.cos(ro) - py * Math.sin(ro), Y + px * Math.sin(ro) + py * Math.cos(ro), z, z); } n.restore(); // 설탕 가루
  { const [c2, q2] = layer(w, h, k); for (const [fx, fy, s, i] of [[side > 0 ? 0 : 1, .13, 74, 0], [side > 0 ? 1 : 0, .62, 92, 1], [side > 0 ? 0 : 1, .86, 84, 0], [side > 0 ? 1.02 : -.02, .97, 60, 1]]) for (const oy of [-h, 0, h]) { const yy = fy * h + oy; if (yy > -120 && yy < h + 120) puff(q2, fx * w, yy, s, rnd(19 + (fy * 100 | 0) + v), P3[i], k); } n.globalAlpha = .7; n.drawImage(c2, 0, 0, w, h); n.globalAlpha = 1; }
  n.save(); n.globalCompositeOperation = 'lighter'; for (let i = 0; i < 260 * w / 360; i++) { n.globalAlpha = .2 + r() * .5; n.fillStyle = ['#ffd6ea', '#d6fff2', '#fff4c8', '#ffffff'][r() * 4 | 0]; const z = r() < .08 ? 1.5 : .7; n.fillRect(r() * w, r() * h, z, z); } for (let i = 0; i < 9; i++) spark(n, r() * w, 20 + r() * (h - 40), 4 + r() * 6, ['#ffd0e8', '#d0ffee', '#fff0c0'][i % 3], .6, 4); n.restore();
}
/* 배경마다 천천히 지나가는 것들(미리 그려 둔 그림). 적·총알보다 어둡고 옅게 */
function ball(x, R, cs, lx, ly) { const g = x.createRadialGradient(lx * R, ly * R, R * .08, lx * R * .4, ly * R * .4, R * 1.42); cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); }
const rimLit = (x, R, col, a) => { x.save(); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.clip(); x.fillStyle = col; for (const [d, al] of [[.2, .14], [.1, .26], [.035, .7]]) { x.globalAlpha = al * a; x.beginPath(); x.rect(-R * 2, -R * 2, R * 4, R * 4); x.arc(R * d, R * d * 1.15, R * 1.012, 0, TAU, true); x.fill(); } x.restore(); x.globalAlpha = 1; }; // 빛 받는 쪽 초승달 테두리
const icePlanet = () => bgCanvas(190, 150, x => { // 금 간 얼음 행성 + 얼음 부스러기 고리
  const r = rnd(83), R = 46, ring = up => { x.save(); x.rotate(-.3); const q = rnd(29); for (let i = 0; i < 620; i++) { const a = q() * TAU, d = 62 + q() * 26, s = Math.sin(a); if ((s < 0) !== up) { q(); q(); continue; } const z = .5 + q() * 1.3; x.globalAlpha = .25 + q() * .6; x.fillStyle = i % 4 ? '#bfeaff' : '#ffffff'; x.fillRect(Math.cos(a) * d, s * d * .27, z, z * .8); } x.restore(); x.globalAlpha = 1; };
  glowDot(x, 0, 0, 72, '#5ac8ff', .3); ring(true); ball(x, R, ['#f6feff', '#b4e6fa', '#4c9bd2', '#123a72', '#050f28'], -.45, -.5);
  x.save(); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.clip(); for (let i = 0; i < 9; i++) { const X = -R + r() * R * 2, Y = -R + r() * R * 2; x.save(); x.translate(X, Y); x.rotate(r() * 3); x.scale(1, .45); glowDot(x, 0, 0, 10 + r() * 16, '#ffffff', .22); x.restore(); }
  for (let i = 0; i < 46; i++) { const big = i < 7; let a = r() * TAU, X = Math.cos(a) * R * r(), Y = Math.sin(a) * R * r(), t = (r() - .5) * .16; a = r() * TAU; const pts = [[X, Y]]; for (let j = 0; j < (big ? 20 : 9); j++) { a += t + (r() - .5) * .55; X += Math.cos(a) * 4.4; Y += Math.sin(a) * 4; pts.push([X, Y]); } for (const [d, c, al, lw] of [[.7, '#ffffff', .5, .7], [0, i % 5 === 1 ? '#7a5a8a' : '#1f6098', .8, 1]]) { x.strokeStyle = c; x.globalAlpha = al * (big ? .9 : .45); x.lineWidth = lw * (big ? 1 : .55); x.beginPath(); pts.forEach((p, j) => j ? x.lineTo(p[0] + d, p[1] + d) : x.moveTo(p[0] + d, p[1] + d)); x.stroke(); } }
  for (const [X, Y, q] of [[-14, 12, 7], [15, -16, 5], [4, 27, 5.5], [-29, -6, 3.5]]) { x.globalAlpha = .4; x.fillStyle = '#2a6aa4'; x.beginPath(); x.ellipse(X, Y, q, q * .8, .3, 0, TAU); x.fill(); x.globalAlpha = .6; x.strokeStyle = '#f4feff'; x.lineWidth = .9; x.beginPath(); x.ellipse(X + .6, Y + .8, q, q * .8, .3, -.4, 2.2); x.stroke(); }
  x.globalAlpha = 1; x.restore(); { const g = x.createRadialGradient(-R * .5, -R * .55, R * .5, -R * .15, -R * .15, R * 1.5); g.addColorStop(0, '#02081a00'); g.addColorStop(1, '#02081af0'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R + .4, 0, TAU); x.fill(); } rimLit(x, R, '#eafcff', 1); ring(false);
});
const comet = (c1, c2, c3, seed) => bgCanvas(120, 250, x => { // 꼬리를 길게 끄는 혜성(머리는 아래)
  const r = rnd(seed), hy = 88; x.lineCap = 'round'; x.globalCompositeOperation = 'lighter';
  for (const [w, l, al] of [[58, 200, .2], [34, 176, .26], [14, 130, .4]]) { const g = x.createLinearGradient(0, hy, 0, hy - l); g.addColorStop(0, c1); g.addColorStop(.3, c2); g.addColorStop(1, c2 + '00'); x.fillStyle = g; x.globalAlpha = al; x.beginPath(); x.moveTo(-8, hy); x.quadraticCurveTo(-w * .5, hy - l * .5, -w * .8, hy - l); x.lineTo(w, hy - l); x.quadraticCurveTo(w * .5, hy - l * .5, 8, hy); x.fill(); }
  { const g = x.createLinearGradient(0, hy, 0, -118); g.addColorStop(0, c1); g.addColorStop(.35, c2 + 'a0'); g.addColorStop(1, c2 + '00'); x.strokeStyle = g; for (let i = 0; i < 130; i++) { const t = (r() + r() - 1), L = 90 + r() * 112; x.globalAlpha = .04 + r() * .09; x.lineWidth = .5 + r() * 2; x.beginPath(); x.moveTo(t * 9, hy - 2); x.quadraticCurveTo(t * 26, hy - L * .5, t * 50 + 10 * L / 200, hy - L); x.stroke(); } }
  { const g = x.createLinearGradient(0, hy, 0, -118); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, c3 + 'c0'); g.addColorStop(1, c3 + '00'); x.strokeStyle = g; for (let i = 0; i < 26; i++) { const t = r() - .5; x.globalAlpha = .1 + r() * .22; x.lineWidth = .5 + r() * 1.2; x.beginPath(); x.moveTo(t * 6, hy); x.quadraticCurveTo(-6 + t * 8, hy - 90, -22 + t * 16, hy - 150 - r() * 50); x.stroke(); } }
  for (let i = 0; i < 90; i++) { const d = Math.pow(r(), .7) * 180, t = r() - .5; x.globalAlpha = (1 - d / 190) * (.3 + r() * .6); x.fillStyle = r() < .5 ? c1 : '#ffffff'; const z = .6 + r() * 1.1; x.fillRect(t * (12 + d * .42), hy - d, z, z); }
  glowDot(x, 0, hy, 32, c1, .55); glowDot(x, 0, hy, 14, '#ffffff', .8); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  x.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, d = 7.4 + r() * 2.6; x.lineTo(Math.cos(a) * d, hy + Math.sin(a) * d); } x.closePath(); const g = x.createLinearGradient(-6, hy + 9, 6, hy - 8); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, c1); g.addColorStop(1, c3); x.fillStyle = g; x.fill(); x.strokeStyle = '#ffffff'; x.globalAlpha = .7; x.lineWidth = .8; x.stroke();
});
const iceGem = seed => bgCanvas(140, 140, x => { const r = rnd(seed); glowDot(x, 0, 0, 68, '#4ab8ff', .3); for (let i = 0; i < 4; i++) { const a = -1.25 + i * .82 + (r() - .5) * .4, w = 17 + r() * 8, s = 1 + (r() * 90 | 0), f = ICEF[i === 1 ? 1 : 0]; x.save(); x.translate((r() - .5) * 12, (r() - .5) * 12); x.rotate(a); prism(x, 0, 0, 0, 34 + r() * 24, w, rnd(s), f); x.scale(-1, 1); prism(x, 0, 0, 0, 24 + r() * 18, w, rnd(s), f); x.restore(); } spark(x, 14, -26, 9, '#ffffff', .8, 4); });
const redGiant = () => bgCanvas(210, 210, x => { // 끓는 붉은 큰 별: 알갱이 무늬, 흑점, 고리 모양 불기둥
  const r = rnd(67), R = 52; glowDot(x, 0, 0, 104, '#ff5a1e', .5); x.save(); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 120; i++) { const a = r() * TAU, l = 5 + r() * r() * 30, b = (r() - .5) * .3, g = x.createLinearGradient(Math.cos(a) * R, Math.sin(a) * R, Math.cos(a) * (R + l), Math.sin(a) * (R + l)); g.addColorStop(0, '#ffb04a'); g.addColorStop(1, '#ff2a1a00'); x.fillStyle = g; x.globalAlpha = .22 + r() * .3; x.beginPath(); x.moveTo(Math.cos(a - .06) * (R - 3), Math.sin(a - .06) * (R - 3)); x.quadraticCurveTo(Math.cos(a + b * .4) * (R + l * .6), Math.sin(a + b * .4) * (R + l * .6), Math.cos(a + b) * (R + l), Math.sin(a + b) * (R + l)); x.quadraticCurveTo(Math.cos(a + .06 + b * .3) * (R + l * .4), Math.sin(a + .06 + b * .3) * (R + l * .4), Math.cos(a + .06) * (R - 3), Math.sin(a + .06) * (R - 3)); x.fill(); }
  for (const [a, w, l] of [[-.7, .36, 19], [2.3, .3, 15], [3.7, .22, 11]]) for (let i = 0; i < 12; i++) { const k = 1 + (r() - .5) * .7, A = a - w * k, B = a + w * k * (.8 + r() * .4), q = R + l * 1.5 * k; x.strokeStyle = i % 3 ? '#ff6a2a' : '#ffd27a'; x.globalAlpha = .12 + r() * .16; x.lineWidth = .4 + r() * 1; x.beginPath(); x.moveTo(Math.cos(A) * (R - 2), Math.sin(A) * (R - 2)); x.bezierCurveTo(Math.cos(A) * q, Math.sin(A) * q, Math.cos(B) * q, Math.sin(B) * q, Math.cos(B) * (R - 2), Math.sin(B) * (R - 2)); x.stroke(); }
  x.restore(); ball(x, R, ['#fff0b8', '#ffb347', '#f4581c', '#b01a10', '#5a0808'], -.25, -.3); x.save(); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.clip();
  for (let i = 0; i < 520; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R, X = Math.cos(a) * d, Y = Math.sin(a) * d, f = Math.sqrt(1 - Math.min(.96, d * d / R / R)); const lt = r() < .6; x.globalAlpha = lt ? .1 + r() * .22 : .05 + r() * .11; x.fillStyle = lt ? '#ffe08a' : '#8a1408'; x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); x.ellipse(0, 0, (1.4 + r() * 2.6) * (.3 + f * .7), 1.2 + r() * 2.4, 0, 0, TAU); x.fill(); x.restore(); }
  for (const [X, Y, s] of [[14, -12, 6], [23, -4, 3.4], [-16, 18, 5], [6, 26, 3]]) { x.globalAlpha = .55; x.fillStyle = '#5a0a06'; x.beginPath(); x.ellipse(X, Y, s, s * .7, .3, 0, TAU); x.fill(); x.globalAlpha = .4; x.strokeStyle = '#ffb04a'; x.lineWidth = 1; x.stroke(); }
  x.restore(); x.globalAlpha = 1; rimLit(x, R, '#ffe0a0', .8);
});
const brokenPlanet = () => bgCanvas(190, 170, x => { // 깨져 속이 드러난 행성: 식은 껍질 + 녹은 속 + 흩어지는 조각
  const r = rnd(131), R = 50; glowDot(x, 8, 0, 88, '#ff5a1e', .42);
  const jag = []; for (let i = 0; i <= 12; i++) { const t = i / 12; jag.push([R * (.18 + (r() - .5) * .34 + Math.sin(t * 3.1) * .1), -R * 1.1 + t * R * 2.2]); }
  x.save(); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.clip(); { const g = x.createRadialGradient(4, 0, 0, 4, 0, R); g.addColorStop(0, '#fffbe0'); g.addColorStop(.28, '#ffd24a'); g.addColorStop(.55, '#ff7a1e'); g.addColorStop(.82, '#b8200e'); g.addColorStop(1, '#4a0a08'); x.fillStyle = g; x.fillRect(-R, -R, R * 2, R * 2); } x.strokeStyle = '#fff0b0'; for (let i = 0; i < 40; i++) { const a = r() * TAU, d = 10 + r() * 34; x.globalAlpha = .14 + r() * .2; x.lineWidth = .5 + r() * 1.4; x.beginPath(); x.arc(4, 0, d, a, a + .3 + r() * .8); x.stroke(); } x.globalAlpha = 1;
  x.beginPath(); x.moveTo(-R * 1.2, -R * 1.2); jag.forEach(p => x.lineTo(p[0], p[1])); x.lineTo(-R * 1.2, R * 1.2); x.closePath(); x.save(); x.clip(); ball(x, R, ['#8a5a4e', '#5a2c28', '#2e1214', '#12060a'], -.5, -.5);
  for (let i = 0; i < 13; i++) { let X = -R + r() * R * 1.3, Y = -R + r() * R * 2, a = r() * TAU; x.beginPath(); x.moveTo(X, Y); for (let j = 0; j < 8; j++) { a += (r() - .5) * 1.3; X += Math.cos(a) * 6; Y += Math.sin(a) * 6; x.lineTo(X, Y); } x.strokeStyle = '#ff5a1e'; x.globalAlpha = .4; x.lineWidth = 2.6; x.stroke(); x.strokeStyle = '#ffd27a'; x.globalAlpha = .9; x.lineWidth = .8; x.stroke(); } for (let i = 0; i < 8; i++) { const X = -R + r() * R * 1.2, Y = -R + r() * R * 2, q = 3 + r() * 6; x.globalAlpha = .4; x.fillStyle = '#1a080a'; x.beginPath(); x.ellipse(X, Y, q, q * .8, 0, 0, TAU); x.fill(); x.strokeStyle = '#b07a68'; x.globalAlpha = .4; x.lineWidth = .7; x.beginPath(); x.arc(X, Y, q, 2.6, 5); x.stroke(); } x.restore();
  x.globalAlpha = 1; x.strokeStyle = '#ffe0a0'; x.lineWidth = 1.6; x.beginPath(); jag.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); x.restore(); rimLit(x, R, '#ffb48a', .7);
  for (let i = 0; i < 17; i++) { const a = (r() - .5) * 1.9, d = R * (1.06 + r() * .62), s = 2.2 + r() * r() * 9, X = Math.cos(a) * d, Y = Math.sin(a) * d, n = 6; x.save(); x.translate(X, Y); x.beginPath(); for (let j = 0; j < n; j++) { const q = j / n * TAU, e = s * (.7 + r() * .5); x.lineTo(Math.cos(q) * e, Math.sin(q) * e); } x.closePath(); const g = x.createLinearGradient(-s, 0, s, 0); g.addColorStop(0, '#ffb04a'); g.addColorStop(.35, '#a8301a'); g.addColorStop(1, '#2a0e10'); x.fillStyle = g; x.fill(); x.restore(); }
});
const lolly = () => bgCanvas(190, 150, x => { // 막대사탕 줄무늬 행성 + 지팡이 사탕 고리
  const R = 46, cs = ['#ff6fae', '#fff4fa', '#7fe6cc', '#fff4fa', '#ffd46a', '#fff4fa'], ring = up => { x.save(); x.rotate(-.24); x.lineCap = 'butt'; for (const [rr, lw] of [[78, 11]]) for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, b = a + TAU / 36 + .01; if ((Math.sin((a + b) / 2) < 0) !== up) continue; x.strokeStyle = i % 2 ? '#fff6fa' : '#ff5a8c'; x.lineWidth = lw * (up ? .72 : 1); x.beginPath(); x.ellipse(0, 0, rr, rr * .27, 0, a, b); x.stroke(); } x.strokeStyle = '#ffffff'; x.globalAlpha = .6; x.lineWidth = 1.2; x.beginPath(); x.ellipse(0, -1.6, 80, 21.6, 0, up ? Math.PI : 0, up ? TAU : Math.PI); x.stroke(); x.restore(); x.globalAlpha = 1; };
  glowDot(x, 0, 0, 72, '#ff9ed0', .3); ring(true); x.save(); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.clip(); const m = 12; for (let i = 0; i < m; i++) { const at = q => Math.pow(q, .8) * 2.6, a0 = i / m * TAU, a1 = (i + 1) / m * TAU + .02; x.fillStyle = cs[i % 6]; x.beginPath(); for (let j = 0; j <= 20; j++) { const q = j / 20, a = a0 + at(q); x.lineTo(-6 + Math.cos(a) * q * 60, -5 + Math.sin(a) * q * 60); } for (let j = 20; j >= 0; j--) { const q = j / 20, a = a1 + at(q); x.lineTo(-6 + Math.cos(a) * q * 60, -5 + Math.sin(a) * q * 60); } x.fill(); }
  { const g = x.createRadialGradient(-18, -20, 6, -4, -4, R * 1.36); g.addColorStop(0, '#ffffff66'); g.addColorStop(.3, '#ffffff00'); g.addColorStop(.62, '#6a1a5a30'); g.addColorStop(1, '#2a0a3ee8'); x.fillStyle = g; x.fillRect(-R, -R, R * 2, R * 2); } x.restore(); rimLit(x, R, '#ffffff', .9);
  x.save(); x.translate(-17, -21); x.rotate(-.7); x.globalAlpha = .75; x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(0, 0, 11, 4.4, 0, 0, TAU); x.fill(); x.restore(); ring(false);
});
const donut = () => bgCanvas(150, 120, x => { // 도넛: 반죽 위에 흘러내린 분홍 설탕옷과 알록달록 가루
  const r = rnd(7), RX = 52, RY = 37; glowDot(x, 0, 0, 72, '#ffb48a', .24); x.rotate(-.16); const hole = () => x.ellipse(0, -5, 17, 9.5, 0, 0, TAU, true);
  let g = x.createLinearGradient(0, -RY, 0, RY + 8); g.addColorStop(0, '#f0b878'); g.addColorStop(.6, '#c87a3e'); g.addColorStop(1, '#6a3018'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 5, RX, RY, 0, 0, TAU); hole(); x.fill('evenodd');
  x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, w = Math.sin(a) > -.2 ? 1 + .05 * Math.sin(a * 9 + 1) + .03 * Math.sin(a * 5) : 1; x.lineTo(Math.cos(a) * RX * .95 * w, -3 + Math.sin(a) * RY * .86 * w); } x.closePath(); hole(); g = x.createLinearGradient(-20, -RY, 20, RY); g.addColorStop(0, '#ffc4de'); g.addColorStop(.5, '#ff7ab4'); g.addColorStop(1, '#b8347c'); x.fillStyle = g; x.fill('evenodd');
  x.save(); x.clip('evenodd'); x.lineCap = 'round'; for (let i = 0; i < 64; i++) { const a = r() * TAU, d = .44 + r() * .5, X = Math.cos(a) * RX * .95 * d, Y = -4 + Math.sin(a) * RY * .86 * d, q = r() * TAU; x.lineWidth = 2.2; x.strokeStyle = '#7a1a5055'; x.beginPath(); x.moveTo(X + .8, Y + 1); x.lineTo(X + .8 + Math.cos(q) * 4, Y + 1 + Math.sin(q) * 3); x.stroke(); x.strokeStyle = ['#fff6d8', '#7fe6cc', '#ffd84a', '#8ab4ff', '#ffffff'][i % 5]; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(q) * 4, Y + Math.sin(q) * 3); x.stroke(); } x.restore();
  x.strokeStyle = '#ffffff'; x.lineCap = 'round'; x.globalAlpha = .75; x.lineWidth = 3.4; x.beginPath(); x.ellipse(0, -4, RX * .8, RY * .68, 0, 3.5, 4.5); x.stroke(); x.lineWidth = 2.4; x.beginPath(); x.ellipse(0, -4, RX * .8, RY * .68, 0, 4.68, 4.86); x.stroke(); x.globalAlpha = .5; x.strokeStyle = '#7a2a4a'; x.lineWidth = 2; x.beginPath(); x.ellipse(0, -5, 17, 9.5, 0, 3.3, 6.1); x.stroke(); x.globalAlpha = 1;
});
const twistCandy = (c1, c2, c3) => bgCanvas(150, 80, x => { // 양끝을 비튼 포장 사탕
  glowDot(x, 0, 0, 44, c1, .28); for (const s of [-1, 1]) { x.save(); x.scale(s, 1); const g = x.createLinearGradient(20, 0, 62, 0); g.addColorStop(0, c2); g.addColorStop(.4, c1); g.addColorStop(1, '#ffffffc0'); x.fillStyle = g; x.beginPath(); x.moveTo(20, -4); x.lineTo(56, -21); for (let i = 0; i < 6; i++) { const y = -21 + i * 7; x.lineTo(62, y + 3.5); x.lineTo(56, y + 7); } x.lineTo(20, 4); x.closePath(); x.fill(); x.strokeStyle = c3; x.globalAlpha = .55; x.lineWidth = .9; x.beginPath(); for (const y of [-13, -6, 0, 6, 13]) { x.moveTo(22, y * .16); x.lineTo(56, y); } x.stroke(); x.restore(); x.globalAlpha = 1; }
  x.save(); x.beginPath(); x.ellipse(0, 0, 25, 22, 0, 0, TAU); x.clip(); x.fillStyle = c1; x.fillRect(-30, -30, 60, 60); x.strokeStyle = '#fff6fb'; x.lineWidth = 6; for (let i = -4; i < 6; i++) { x.beginPath(); x.moveTo(i * 13 - 12, -26); x.quadraticCurveTo(i * 13 + 4, 0, i * 13 - 6, 26); x.stroke(); } const g = x.createRadialGradient(-9, -10, 2, 0, 0, 30); g.addColorStop(0, '#ffffff90'); g.addColorStop(.34, '#ffffff00'); g.addColorStop(1, '#3a0a4ad0'); x.fillStyle = g; x.fillRect(-30, -30, 60, 60); x.restore();
  x.fillStyle = '#ffffff'; x.globalAlpha = .85; x.save(); x.translate(-10, -11); x.rotate(-.6); x.beginPath(); x.ellipse(0, 0, 7, 2.8, 0, 0, TAU); x.fill(); x.restore(); x.globalAlpha = .5; x.fillStyle = c2; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 23, 0, 3.4, 7, 0, 0, TAU); x.fill(); } x.globalAlpha = 1;
});
const gummy = (c0, c1, c2) => bgCanvas(120, 140, x => { // 둥둥 떠 있는 곰 젤리: 속이 비치는 투명한 몸
  glowDot(x, 0, 4, 60, c1, .3); const [c, q] = layer(120, 140, BGS); q.translate(60, 70); q.fillStyle = c1; const P = [[0, -26, 20, 18], [-15, -42, 8, 8], [15, -42, 8, 8], [0, 12, 22, 27], [-21, 2, 8, 13, .55], [21, 2, 8, 13, -.55], [-13, 36, 10, 12, .2], [13, 36, 10, 12, -.2]]; for (const [X, Y, a, b, t] of P) { q.beginPath(); q.ellipse(X, Y, a, b, t || 0, 0, TAU); q.fill(); }
  q.globalCompositeOperation = 'source-atop'; let g = q.createLinearGradient(-24, -50, 26, 50); g.addColorStop(0, c0); g.addColorStop(.5, c1); g.addColorStop(1, c2); q.fillStyle = g; q.fillRect(-60, -70, 120, 140); for (const [X, Y, a, b, t] of P) { q.save(); q.translate(X, Y); q.rotate(t || 0); q.scale(a, b); g = q.createRadialGradient(.2, .35, .05, 0, 0, 1.02); g.addColorStop(0, c0 + 'c0'); g.addColorStop(.6, c1 + '30'); g.addColorStop(.92, c2 + 'b0'); g.addColorStop(1, c2 + '00'); q.fillStyle = g; q.beginPath(); q.arc(0, 0, 1.02, 0, TAU); q.fill(); q.restore(); }
  q.fillStyle = c0; q.globalAlpha = .7; q.beginPath(); q.ellipse(0, -21, 8.5, 6.5, 0, 0, TAU); q.fill(); q.beginPath(); q.ellipse(0, 14, 13, 17, 0, 0, TAU); q.globalAlpha = .28; q.fill(); q.globalAlpha = 1; q.fillStyle = c2; for (const s of [-1, 1]) { q.beginPath(); q.ellipse(s * 7.5, -29, 1.9, 2.5, 0, 0, TAU); q.fill(); } q.beginPath(); q.ellipse(0, -23.5, 2.6, 1.8, 0, 0, TAU); q.fill(); q.strokeStyle = c2; q.lineWidth = 1.1; q.beginPath(); q.moveTo(-3.4, -18.6); q.quadraticCurveTo(0, -16.4, 3.4, -18.6); q.stroke();
  q.fillStyle = '#ffffff'; for (const [X, Y, a, b, t, al] of [[-9, -37, 6, 2.6, -.5, .85], [-18, -45, 2.8, 1.5, -.5, .8], [12, -45, 2.8, 1.5, -.5, .8], [-12, -2, 3, 9, .3, .7], [-24, -3, 1.8, 4.6, .55, .7], [17, -3, 1.5, 4, -.5, .5], [-16, 32, 2.2, 4.4, .3, .7], [9, 32, 2, 4, -.2, .5]]) { q.save(); q.globalAlpha = al; q.translate(X, Y); q.rotate(t); q.beginPath(); q.ellipse(0, 0, a, b, 0, 0, TAU); q.fill(); q.restore(); }
  x.drawImage(c, -60, -70, 120, 140);
});

// 가까이 흐르는 부스러기: 배경마다 얼음 조각 / 그을린 돌 / 설탕 가루와 별사탕(회전 12장씩 미리 그림)
const DEB = {
  ice: [(x, r) => { x.translate(-6, 0); prism(x, 0, 0, 0, 13, 6, r, ICEF[0]); }, (x, r) => { prism(x, 0, 0, 0, 8, 7, r, ICEF[0]); x.scale(-1, 1); prism(x, 0, 0, 0, 8, 7, r, ICEF[0]); }, (x, r) => { x.translate(-7, 0); prism(x, 0, 0, 0, 15, 4, r, ICEF[1]); }, (x, r) => { x.strokeStyle = '#d8f6ff'; x.lineCap = 'round'; const P = [0, 1, 2, 3].map(() => new Path2D()); for (let i = 0; i < 6; i++) frost(P, r, 0, 0, i * Math.PI / 3, 9, 0); x.lineWidth = 1; x.stroke(P[0]); x.lineWidth = .7; x.stroke(P[1]); }],
  nova: [0, 1, 2, 3].map(k => (x, r) => { x.beginPath(); const n = 7 + k; for (let i = 0; i < n; i++) { const a = i / n * TAU, d = (k % 2 ? 6 : 8) * (.7 + r() * .4); x.lineTo(Math.cos(a) * d * (k === 3 ? 1.3 : 1), Math.sin(a) * d * (k === 3 ? .7 : 1)); } x.closePath(); const g = x.createLinearGradient(-7, -7, 7, 7); g.addColorStop(0, '#ff9a4a'); g.addColorStop(.3, '#6a2418'); g.addColorStop(1, '#1c0a0c'); x.fillStyle = g; x.fill(); x.save(); x.clip(); x.strokeStyle = '#ffb04a'; x.lineWidth = .9; x.beginPath(); x.moveTo(-8, -1 + r() * 3); x.lineTo(-2, 2); x.lineTo(1, -2); x.lineTo(8, 2 - r() * 5); x.moveTo(-2, 2); x.lineTo(0, 8); x.stroke(); x.restore(); }),
  candy: [(x, r) => stick(x, '#ff86ba'), (x, r) => stick(x, '#7fe6cc'), x => { x.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, d = 6.4 + Math.cos(a * 8) * 1.7; x.lineTo(Math.cos(a) * d, Math.sin(a) * d); } x.closePath(); const g = x.createRadialGradient(-2, -3, 0, 0, 0, 9); g.addColorStop(0, '#fffbe8'); g.addColorStop(.5, '#ffd84a'); g.addColorStop(1, '#c8842a'); x.fillStyle = g; x.fill(); }, x => { const g = x.createRadialGradient(-3, -4, 0, 0, 0, 11); g.addColorStop(0, '#ffe0ee'); g.addColorStop(.5, '#ff6fae'); g.addColorStop(1, '#a82a6a'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 8); x.bezierCurveTo(-11, 0, -8, -8, -3.6, -7.4); x.quadraticCurveTo(-.8, -7, 0, -4.2); x.quadraticCurveTo(.8, -7, 3.6, -7.4); x.bezierCurveTo(8, -8, 11, 0, 0, 8); x.fill(); }],
};
function stick(x, c) { x.lineCap = 'round'; x.strokeStyle = c; x.lineWidth = 5; x.beginPath(); x.moveTo(-6, 0); x.lineTo(6, 0); x.stroke(); x.strokeStyle = '#ffffff'; x.globalAlpha = .7; x.lineWidth = 1.3; x.beginPath(); x.moveTo(-6, -1.2); x.lineTo(4, -1.2); x.stroke(); x.globalAlpha = 1; }
const NK = 1.7, SCENEC = {}; // 한 번 그린 배경은 다시 그리지 않음
// 움직임 m: 0 큰 것(천천히) · 1 혜성(비스듬히 빠르게) · 2 작은 것(빙글 돌며)
const SCENE = {
  ice: { sky: iceSky, deb: DEB.ice, dust: '#d8f4ff', ob: [[icePlanet, 0], [() => iceGem(21), 2], [() => comet('#bff0ff', '#4aa8ff', '#7f9cff', 9), 1], [() => iceGem(5), 2]] },
  nova: { sky: novaSky, deb: DEB.nova, dust: '#ffc89a', ob: [[brokenPlanet, 0], [redGiant, 0, .36], [() => comet('#ffd27a', '#ff5a1e', '#ff3a5a', 4), 1]] },
  candy: { sky: candySky, deb: DEB.candy, dust: '#ffd8f0', ob: [[lolly, 0], [() => gummy('#ffd0c4', '#ff5a5a', '#9a1430'), 2], [donut, 2], [() => twistCandy('#ff6fae', '#c83a86', '#7a1a56'), 2], [() => twistCandy('#5fd8c0', '#2a9a90', '#0e5a5e'), 2], [() => gummy('#d8ffd0', '#4ad88a', '#0e6a4e'), 2]] },
};
function sceneSide(q, c, h, o) { // PC 양옆: 가운데와 다른 두 장. 바깥쪽 가장자리를 맞춰 그 폭만큼만
  const l = SP.scn.neb, i = (Math.max(1, G.stage) - 1) % 3; q.fillStyle = THEME_NEB[SP.scn.th][0]; q.fillRect(0, 0, c, h);
  for (const sd of [0, 1]) { const n = l[(i + 1 + sd) % 3] || l.find(Boolean); if (!n) continue; const k = Math.max(o / n.width, h / n.height), sw = o / k, shh = h / k; q.globalAlpha = .58; q.drawImage(n, sd ? n.width - sw : 0, (n.height - shh) / 2, sw, shh, sd ? c - o : 0, 0, o, h); } q.globalAlpha = 1;
}
function sceneSpawn(first) {
  const L = SP.scn.ob.filter(Boolean); if (!L.length) return; const on = m => G.bgo.some(o => o.m === m), put = (o, x, y) => { const m = o.m, big = m === 0, pic = Array.isArray(o.b) ? { fr: o.b, fs: o.b.fps || 8, fo: Math.random() * 9, wb: Math.random() * TAU } : { b: o.b };
    if (m === 1) { const d = Math.random() < .5 ? 1 : -1, v = 74 + Math.random() * 40, a = .35 + Math.random() * .35; G.bgo.push({ ...pic, m, x: d > 0 ? Math.random() * W * .4 - 40 : W + 40 - Math.random() * W * .4, y: -80, vx: Math.sin(a) * v * d, v: Math.cos(a) * v, sc: .4 + Math.random() * .16, a: .36, rot: -a * d, k: -1 }); return; }
    const sc = big ? .72 + Math.random() * .3 : .4 + Math.random() * .22; G.bgo.push({ ...pic, m, x, y: y === undefined ? -(o.b[0] || o.b).h * sc / 2 - 8 : y, v: big ? 8 + Math.random() * 5 : 15 + Math.random() * 10, sc, a: o.a || (big ? .5 : .52), rot: big ? (Math.random() - .5) * .4 : (Math.random() - .5) * 1.2, vr: big ? 0 : (Math.random() - .5) * .34, k: -1 }); };
  const side = Math.random() < .5, X = s => (s ? 46 : W - 46 - 64) + Math.random() * 64, one = m => { const l = L.filter(o => o.m === m); return l[Math.random() * l.length | 0]; };
  if (first) { const a = one(0), b = one(2); if (a) put(a, X(side), 236 + Math.random() * 70); if (b) put(b, X(!side), 400 + Math.random() * 70); return; }
  const q = Math.random(), o = !on(0) && q < .4 ? one(0) : !on(1) && q < .62 ? one(1) : one(2) || (on(0) ? 0 : one(0)); if (o) put(o, X(side));
}
// 방패연 꼬리: 오색 한지 띠 세 가닥이 기체가 지나온 자리를 따라 휘날림
function kiteTail(x) {
  const lag = lagX(), C5 = ['#ff4d4d', '#ffd23f', '#3f8cff', '#3ddc84', '#ffffff'];
  x.save(); x.lineCap = 'butt'; for (const [o, len, k] of [[-17, 40, 0], [17, 40, 2], [0, 46, 1]]) { let X0 = G.px + o, Y0 = G.py + 24; const n = o ? 9 : 13, LX = tailXs(lag, n, q => q * .34, 110); for (let i = 1; i <= n; i++) { const q = i / n, X = LX[i] + o * (1 + q * .35) + Math.sin(G.t * 10 - q * 6 + k) * 6 * q, Y = G.py + 24 + q * len; x.strokeStyle = '#1a1030'; x.lineWidth = (o ? 4.6 : 6) * (1 - q * .3); x.beginPath(); x.moveTo(X0, Y0); x.lineTo(X, Y + .6); x.stroke(); x.strokeStyle = C5[(i + k) % 5]; x.lineWidth = (o ? 3.2 : 4.4) * (1 - q * .3); x.beginPath(); x.moveTo(X0, Y0); x.lineTo(X, Y + .6); x.stroke(); X0 = X; Y0 = Y; } }
  x.restore(); G.ktl = (G.ktl || 0) * .82 + Math.max(-1, Math.min(1, (G.px - lag(.09)) / 24)) * .16 * .18; // 옆으로 날면 연이 살짝 기운다
}
function kiteMini() { return sprite(22, 34, x => { x.lineCap = 'round'; x.strokeStyle = '#ffd23f'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(-3, 7); x.quadraticCurveTo(-6, 11, -3, 15); x.moveTo(3, 7); x.quadraticCurveTo(6, 11, 3, 15); x.stroke(); poly(x, [-6.5, -14, 6.5, -14, 7, 6, -7, 6]); x.fillStyle = '#fff6e0'; x.fill(); x.save(); x.clip(); x.fillStyle = '#e5383b'; x.beginPath(); x.arc(0, -14, 5, 0, Math.PI); x.fill(); ['#2b50c8', '#e5383b', '#ffd23f', '#2fae66'].forEach((c, i) => { x.fillStyle = c; x.fillRect(-7 + i * 3.5, 1, 3.5, 6); }); x.restore(); x.strokeStyle = '#7a4a1e'; x.lineWidth = .7; x.beginPath(); x.moveTo(-6.5, -14); x.lineTo(7, 6); x.moveTo(6.5, -14); x.lineTo(-7, 6); x.moveTo(0, -14); x.lineTo(0, 6); x.stroke(); x.fillStyle = '#0a1230'; x.beginPath(); x.arc(0, -4.4, 3, 0, TAU); x.fill(); poly(x, [-6.5, -14, 6.5, -14, 7, 6, -7, 6]); x.strokeStyle = '#fff'; x.lineWidth = .8; x.stroke(); }); }
/* ── 기체 스킨 그림(2026-12-28 새로 그림): 한 장씩 채색한 기체 + 움직이는 꼬리. 겉모습만, 맞는 범위·위력 동일 ── */
function lgr(x, a, b, c, d, s) { const g = x.createLinearGradient(a, b, c, d); s.forEach((q, i) => typeof q === 'string' ? g.addColorStop(i / (s.length - 1), q) : g.addColorStop(q[0], q[1])); return g; }
function rgr(x, a, b, r, s, fa, fb) { const g = x.createRadialGradient(fa === undefined ? a : fa, fb === undefined ? b : fb, 0, a, b, r); s.forEach((q, i) => typeof q === 'string' ? g.addColorStop(i / (s.length - 1), q) : g.addColorStop(q[0], q[1])); return g; }
const INK = '#1c1230';
// 그린 그림 둘레에 잉크 선(i)과 바깥 빛 선(col)을 두르고 그림자를 붙임. 그림은 100칸 자(k배로 줄여 그림)
function craft(w, h, k, fn, col, i = 1.7, o = 1.2, under, top) {
  const s = sprite(w * k, h * k, x => { x.scale(k, k); fn(x); }), cw = s.c.width, ch = s.c.height, R = cw / w, mk = () => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return [c, c.getContext('2d')]; };
  const ring = (c0, r, c1) => { const [c, x] = mk(); for (let a = 0; a < 20; a++) x.drawImage(c0, Math.cos(a / 20 * TAU) * r * R, Math.sin(a / 20 * TAU) * r * R); x.globalCompositeOperation = 'source-in'; x.fillStyle = c1; x.fillRect(0, 0, cw, ch); return c; };
  const [c, x] = mk(), a = ring(s.c, i, INK), lay = q => { if (q) { x.save(); x.scale(R * 1, R * 1); x.translate(w / 2, h / 2); x.lineJoin = x.lineCap = 'round'; q(x); x.restore(); } }; lay(under); if (o) { x.shadowColor = col; x.shadowBlur = 5 * R; x.globalAlpha = .9; x.drawImage(ring(a, o, mixc(col, '#ffffff', .35)), 0, 0); x.shadowBlur = 0; x.globalAlpha = 1; } x.drawImage(a, 0, 0); x.drawImage(s.c, 0, 0); lay(top);
  return { c, w: s.w, h: s.h };
}
function dropSh(o) { const R = o.c.width / o.w, pad = 10, sc = document.createElement('canvas'); sc.width = o.c.width + pad * 2 * R; sc.height = o.c.height + pad * 2 * R; const x = sc.getContext('2d'); x.shadowColor = 'rgba(0,0,6,.5)'; x.shadowBlur = 8 * R; x.shadowOffsetX = sc.width + 10; x.drawImage(o.c, pad * R - sc.width - 10, pad * R); o.sh = { c: sc, w: o.w + pad * 2, h: o.h + pad * 2 }; return o; }
const oval = (x, a, b, rx, ry, f, rot) => { x.beginPath(); x.ellipse(a, b, rx, ry, rot || 0, 0, TAU); x.fillStyle = f; x.fill(); };

// 냥냥 요격기: 고글 올린 삼색 고양이가 발바닥 문장 날개를 단 전투기로 날아감. 꼬리는 catTail 이 매 프레임 그림
function catShip(col) {
  const M = mixc(col, '#2f49b8', .42), Lt = mixc(M, '#ffffff', .55), Dk = mixc(M, '#0a0a2a', .55);
  const hd = x => { x.translate(0, -17); x.scale(.87, .87); x.translate(0, 14); };
  return craft(124, 118, .39, x => {
    for (const s of [-1, 1]) { x.save(); x.scale(s, 1);
      x.fillStyle = lgr(x, 44, 8, 52, 8, ['#8d93ad', '#f4f6ff', '#5a6080']); x.fillRect(45, 2, 5, 26); x.fillStyle = '#ffd23f'; x.fillRect(45, 0, 5, 5.4); oval(x, 47.5, 0, 2.5, 1.2, '#7a4a08'); // 날개 끝 포
      x.beginPath(); x.moveTo(8, -1); x.bezierCurveTo(22, 1, 42, 13, 55, 25); x.quadraticCurveTo(57.6, 30, 56, 38.6); x.quadraticCurveTo(55, 41, 51, 40); x.quadraticCurveTo(32, 31.6, 8, 40); x.closePath(); x.fillStyle = lgr(x, 10, 0, 40, 46, [Lt, [.32, M], [.75, mixc(M, Dk, .55)], Dk]); x.fill();
      x.save(); x.clip(); x.fillStyle = '#ffffff55'; x.beginPath(); x.moveTo(8, -1); x.bezierCurveTo(22, 1, 42, 13, 55, 25); x.lineTo(53, 27.6); x.bezierCurveTo(40, 17, 22, 6, 8, 5); x.fill(); x.fillStyle = '#fff4d6'; poly(x, [47, 8, 62, 8, 62, 46, 44, 46]); x.fill(); x.fillStyle = '#ff8a5c'; poly(x, [42.6, 8, 47, 8, 44, 46, 39.6, 46]); x.fill(); x.fillStyle = 'rgba(10,10,50,.3)'; poly(x, [8, 36, 32, 31, 56, 38, 56, 44, 8, 44]); x.fill(); x.restore();
      x.strokeStyle = '#00000040'; x.lineWidth = 1; x.beginPath(); x.moveTo(20, 4); x.lineTo(20, 35); x.moveTo(20, 20); x.lineTo(40, 22); x.stroke();
      x.fillStyle = '#ffffffee'; oval(x, 31, 24.6, 4.3, 3.6, '#fffdf6'); for (const [a, b] of [[-5, -3.4], [-1.8, -6.4], [2.2, -6.2], [5.2, -2.8]]) oval(x, 31 + a, 24.6 + b, 1.75, 2.1, '#fffdf6'); // 발바닥 문장
      x.fillStyle = lgr(x, 6, 0, 20, 0, ['#565c78', '#c9cde2', '#3a3f58']); x.beginPath(); x.moveTo(7, 38); x.lineTo(19, 38); x.lineTo(17.4, 49); x.lineTo(8.6, 49); x.fill(); oval(x, 13, 49, 4.4, 1.8, '#ff9a3d'); oval(x, 13, 49, 2.4, 1, '#fff3c0'); x.restore(); } // 엔진
    x.beginPath(); x.moveTo(-16, 4); x.quadraticCurveTo(-21, 30, -11, 43); x.quadraticCurveTo(0, 49, 11, 43); x.quadraticCurveTo(21, 30, 16, 4); x.closePath(); x.fillStyle = lgr(x, -18, 8, 20, 44, ['#ffffff', '#f7ecf2', '#b9a4cf']); x.fill(); // 몸
    x.save(); x.clip(); oval(x, 15, 40, 12, 13, '#f2a04ccc'); x.strokeStyle = '#d98a3c'; x.lineWidth = 1.6; x.beginPath(); for (const y of [33, 38, 43]) { x.moveTo(8, y); x.quadraticCurveTo(13, y - 2, 20, y); } x.stroke(); x.restore();
    x.fillStyle = lgr(x, 0, 11, 0, 20, [mixc(col, '#ffffff', .3), mixc(col, '#0a1a5a', .35)]); x.beginPath(); x.moveTo(-18, 11); x.quadraticCurveTo(0, 21, 18, 11); x.lineTo(17.4, 17); x.quadraticCurveTo(0, 27, -17.4, 17); x.closePath(); x.fill(); // 목띠와 방울
    oval(x, 0, 24.5, 4.6, 4.6, rgr(x, 0, 24.5, 5, ['#fff8c8', '#ffd23f', '#a86a10'], -1.6, 22.6)); x.strokeStyle = '#7a4a08'; x.lineWidth = 1; x.beginPath(); x.moveTo(-3.4, 25.4); x.lineTo(3.4, 25.4); x.moveTo(0, 25.4); x.lineTo(0, 28); x.stroke();
    x.save(); hd(x); for (const s of [-1, 1]) { x.save(); x.scale(s, 1); // 귀
      x.beginPath(); x.moveTo(7, -34); x.quadraticCurveTo(17, -50, 27, -55.5); x.quadraticCurveTo(30.5, -56, 31, -52); x.quadraticCurveTo(33.6, -38, 31.6, -22); x.closePath(); x.fillStyle = s < 0 ? lgr(x, 10, -54, 32, -24, ['#ffc27a', '#ef9440', '#c56a22']) : lgr(x, 10, -54, 32, -24, ['#8f7ba8', '#594a72', '#3c2f55']); x.fill();
      x.beginPath(); x.moveTo(14.5, -36); x.quadraticCurveTo(20, -45, 27, -49); x.quadraticCurveTo(29, -40, 27.6, -28); x.closePath(); x.fillStyle = lgr(x, 18, -46, 27, -28, ['#ffb7cf', '#ff86ac']); x.fill(); x.restore(); }
    const head = () => { x.beginPath(); x.moveTo(0, -40.5); x.bezierCurveTo(22, -41, 34.5, -28, 34.5, -12); x.bezierCurveTo(34.5, 5, 18, 13.5, 0, 13.5); x.bezierCurveTo(-18, 13.5, -34.5, 5, -34.5, -12); x.bezierCurveTo(-34.5, -28, -22, -41, 0, -40.5); x.closePath(); };
    head(); x.fillStyle = rgr(x, 0, -12, 46, ['#ffffff', [.5, '#fdf5f3'], [.8, '#e4d3e6'], '#a98fc4'], -12, -28); x.fill(); x.save(); head(); x.clip();
    x.fillStyle = lgr(x, -34, -40, -6, -4, ['#ffbd72', '#ee9340']); x.beginPath(); x.moveTo(-40, -44); x.lineTo(-3, -44); x.quadraticCurveTo(-3, -31, -12, -26); x.quadraticCurveTo(-16, -10, -30, -8); x.lineTo(-40, -8); x.fill(); x.fillStyle = lgr(x, 34, -40, 8, -8, ['#8a76a4', '#5a4b74']); x.beginPath(); x.moveTo(40, -44); x.lineTo(9, -44); x.quadraticCurveTo(10, -32, 20, -28); x.quadraticCurveTo(24, -20, 34, -17); x.lineTo(40, -17); x.fill(); // 얼룩
    x.strokeStyle = '#c56a22'; x.lineWidth = 2; x.beginPath(); for (const [a, b] of [[-31, -20], [-32, -14]]) { x.moveTo(a - 4, b); x.quadraticCurveTo(a + 3, b - 1, a + 7, b + 2); } x.stroke();
    x.fillStyle = 'rgba(60,20,80,.16)'; x.beginPath(); x.ellipse(5, 13, 40, 9, 0, 0, TAU); x.fill(); x.restore();
    for (const s of [-1, 1]) { oval(x, s * 23.5, 0, 5.4, 3.2, '#ff8fb0aa'); oval(x, s * 5.2, 4.4, 6.6, 4.9, '#ffffff');
      oval(x, s * 14, -9.4, 7.8, 9.2, '#20122e'); x.save(); x.beginPath(); x.ellipse(s * 14, -9.4, 7, 8.4, 0, 0, TAU); x.clip(); oval(x, s * 14, -3.6, 6.6, 5.4, mixc(col, '#1f6ae0', .3)); oval(x, s * 14, -1.8, 4.6, 3.2, mixc(col, '#ffffff', .5)); oval(x, s * 14, -9.8, 3.4, 5.4, '#140a20'); x.restore(); oval(x, s * 14 - 2.8, -13, 2.7, 3, '#fff'); oval(x, s * 14 + 2.6, -5, 1.2, 1.3, '#fff'); }
    x.fillStyle = '#ff6f98'; x.beginPath(); x.moveTo(-3, .4); x.quadraticCurveTo(0, -1.2, 3, .4); x.quadraticCurveTo(1.6, 3.6, 0, 3.8); x.quadraticCurveTo(-1.6, 3.6, -3, .4); x.fill(); x.strokeStyle = '#4a2a4e'; x.lineWidth = 1.25; x.beginPath(); x.moveTo(0, 3.8); x.lineTo(0, 5.4); x.moveTo(-6, 5.6); x.quadraticCurveTo(-3, 9, 0, 5.4); x.quadraticCurveTo(3, 9, 6, 5.6); x.stroke();
    // 이마에 올린 비행 고글
    x.strokeStyle = '#6a3d22'; x.lineWidth = 6; x.beginPath(); x.moveTo(-33, -22); x.quadraticCurveTo(0, -40, 33, -22); x.stroke(); x.strokeStyle = '#a8693a'; x.lineWidth = 2; x.beginPath(); x.moveTo(-32.6, -23.4); x.quadraticCurveTo(0, -41.6, 32.6, -23.4); x.stroke();
    for (const s of [-1, 1]) { oval(x, s * 10.4, -31.6, 9.8, 8.4, INK, s * .16); oval(x, s * 10.4, -31.6, 8.8, 7.4, lgr(x, 0, -39, 0, -24, ['#ffeeb0', '#e8a92c', '#8a5410']), s * .16); oval(x, s * 10.4, -31.6, 6.4, 5.2, rgr(x, s * 10.4, -31.6, 7, [mixc(col, '#ffffff', .75), mixc(col, '#1a5ad8', .25), '#0a1c4a'], s * 10.4 - 2, -34), s * .16); x.strokeStyle = '#ffffffdd'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(s * 10.4 - 3.6, -31.4); x.lineTo(s * 10.4 - .8, -34.8); x.stroke(); } oval(x, 0, -32.6, 2, 2.6, '#8a5410'); x.restore();
  }, col, 1.7, 1.2, null, x => { hd(x); for (const [w, c] of [[2.4, INK], [1.1, '#ffffff']]) { x.strokeStyle = c; x.lineWidth = w; for (const s of [-1, 1]) for (const [y, e] of [[.6, -3], [3.8, 1.6], [7, 6.4]]) { x.beginPath(); x.moveTo(s * 20, y); x.quadraticCurveTo(s * 31, y - .8, s * 45, e); x.stroke(); } } });
}
// 원반 UFO: 유리 지붕 안에 초록 외계인. 테두리 불빛과 아래 견인 광선은 ufoFx 가 매 프레임 그림
function ufoShip(col) {
  const M = mixc('#aab4da', col, .22), E = mixc(col, '#ffffff', .3);
  return craft(124, 98, .385, x => {
    oval(x, 0, 21, 27, 11, lgr(x, -26, 14, 26, 30, ['#59618a', '#2a2f52', '#12142c'])); oval(x, 0, 25.5, 16, 5.6, lgr(x, 0, 20, 0, 31, [mixc(col, '#0a1240', .3), E])); oval(x, 0, 26.6, 9, 2.8, '#ffffffd0'); // 바닥 빛
    // 유리 지붕 속 외계인
    x.save(); x.beginPath(); x.moveTo(-27, -4); x.bezierCurveTo(-28, -30, -16, -43, 0, -43); x.bezierCurveTo(16, -43, 28, -30, 27, -4); x.closePath(); x.fillStyle = lgr(x, 0, -44, 0, 0, [mixc(col, '#0b1a4a', .55), mixc(col, '#081030', .75)]); x.fill(); x.clip();
    x.translate(0, -6.6); x.scale(.94, .94); oval(x, 0, 6, 12, 13, lgr(x, -10, -6, 10, 8, ['#c9d2ff', '#5a64a8'])); x.strokeStyle = '#3f9a4a'; x.lineWidth = 2; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 5, -28); x.quadraticCurveTo(s * 7, -34, s * 10.6, -36.4); x.stroke(); oval(x, s * 11, -36.6, 2.5, 2.5, '#fff27a'); }
    x.beginPath(); x.moveTo(0, -31); x.bezierCurveTo(12, -31.4, 16.4, -23, 14, -15); x.bezierCurveTo(11, -7, 5, -3.6, 0, -3.6); x.bezierCurveTo(-5, -3.6, -11, -7, -14, -15); x.bezierCurveTo(-16.4, -23, -12, -31.4, 0, -31); x.fillStyle = rgr(x, 0, -17, 18, ['#dcffb0', '#7ee05c', '#2c8a44'], -5, -25); x.fill();
    for (const s of [-1, 1]) { oval(x, s * 6.4, -16.6, 4.7, 6.4, '#140c26', s * .5); oval(x, s * 6.4 - 1.6, -19.4, 1.6, 1.9, '#fff'); oval(x, s * 6.4 + 1.4, -13.8, .8, .9, '#ffffffcc'); oval(x, s * 10.8, -9.6, 1.9, 1.2, '#ff9ab8aa'); } x.strokeStyle = '#1f5a30'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-2.4, -8.6); x.quadraticCurveTo(0, -6.2, 2.4, -8.6); x.stroke(); x.scale(1 / .94, 1 / .94); x.translate(0, 6.6);
    x.fillStyle = lgr(x, -26, -40, 26, -4, ['rgba(255,255,255,.5)', 'rgba(190,240,255,.1)', 'rgba(120,190,255,.06)', 'rgba(210,190,255,.32)']); x.fillRect(-30, -46, 60, 46); x.restore();
    x.strokeStyle = '#ffffffe0'; x.lineWidth = 3; x.beginPath(); x.moveTo(-22, -13); x.quadraticCurveTo(-21.4, -29, -10.4, -36.4); x.stroke(); x.lineWidth = 1.8; x.beginPath(); x.moveTo(-6.4, -38.6); x.lineTo(-2.4, -39.8); x.stroke(); x.strokeStyle = '#ffffff70'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(24, -8); x.quadraticCurveTo(24, -24, 15, -33); x.stroke();
    // 몸통 원반 두 단
    x.beginPath(); x.ellipse(0, 7, 55, 17.5, 0, 0, TAU); x.fillStyle = lgr(x, -40, -12, 34, 26, ['#ffffff', [.22, mixc(M, '#ffffff', .45)], [.46, M], [.72, mixc(M, '#1a1a4a', .5)], '#17183a']); x.fill();
    x.save(); x.clip(); x.fillStyle = 'rgba(12,10,44,.5)'; x.beginPath(); x.ellipse(0, -2.5, 60, 16.5, 0, 0, TAU); x.rect(-60, 30, 120, -60); x.fill('evenodd'); x.strokeStyle = 'rgba(20,20,60,.3)'; x.lineWidth = 1; x.beginPath(); for (const a of [.16, .33, .5, .67, .84]) { const c = Math.cos(a * Math.PI), d = Math.sin(a * Math.PI); x.moveTo(c * 34, -3 + d * 9.6); x.lineTo(c * 53, -1.6 + d * 14.8); } x.stroke(); x.restore();
    x.beginPath(); x.ellipse(0, -3.6, 33, 9.6, 0, 0, TAU); x.moveTo(27.5, -5.4); x.ellipse(0, -5.4, 27.5, 6.6, 0, 0, TAU); x.fillStyle = lgr(x, -34, -10, 34, 6, ['#ffffff', M, mixc(M, '#22205a', .6)]); x.fill('evenodd'); // 지붕 받침 고리
    x.strokeStyle = '#ffffffb0'; x.lineWidth = 1.3; x.beginPath(); x.ellipse(0, 6, 53, 15.6, 0, Math.PI * 1.04, Math.PI * 1.46); x.stroke();
    x.beginPath(); x.ellipse(0, 7, 55, 17.5, 0, .06, Math.PI - .06); x.strokeStyle = E; x.lineWidth = 1.8; x.stroke();
    for (let i = 0; i < 9; i++) { const [a, b] = ufoLamp(i); oval(x, a, b, 3.7, 3.1, '#1a1636'); oval(x, a, b, 2.7, 2.2, i % 2 ? '#7a2450' : '#7a5a10'); oval(x, a - .8, b - .7, .8, .6, '#ffffff90'); }
  }, col);
}
const ufoLamp = i => { const a = Math.PI * (.93 - i / 8 * .86); return [Math.cos(a) * 46.5, 9.6 + Math.sin(a) * 10.4]; };
// 드래곤 파이터: 위에서 본 비취색 용. 날갯짓 8장. 꼬리는 dragonTail
function dragonFrame(col, f) {
  const ph = Math.sin(f / 8 * TAU), fx = .92 + ph * .08, dy = ph * 3.6, mem = mixc(col, '#8a3df0', .5);
  return craft(136, 140, .37, x => {
    for (const s of [-1, 1]) { x.save(); x.scale(s * fx, 1); // 날개: 손목에서 손가락뼈 네 갈래로 펼친 얇은 막
      const w0 = 33, w1 = -20 - dy, T = [[63, -17 + dy], [61.5, 9 + dy], [50, 28 + dy * .7], [31, 33 + dy * .3]], rt = [9, 24];
      x.beginPath(); x.moveTo(7, -12); x.quadraticCurveTo(18, -21, w0, w1); x.lineTo(T[0][0], T[0][1]); x.quadraticCurveTo(54, -3 + dy, T[1][0], T[1][1]); x.quadraticCurveTo(51, 14 + dy, T[2][0], T[2][1]); x.quadraticCurveTo(39, 22 + dy * .5, T[3][0], T[3][1]); x.quadraticCurveTo(20, 20, rt[0], rt[1]); x.closePath();
      x.fillStyle = rgr(x, 8, 2, 66, ['#0a3448', [.25, '#0f6474'], [.55, mixc(mem, '#0a2a6a', .25)], [.82, mem], mixc(mem, '#ffffff', .5)]); x.fill(); x.save(); x.clip();
      x.fillStyle = 'rgba(4,8,40,.32)'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(w0, w1); x.lineTo(T[i][0], T[i][1]); x.quadraticCurveTo((T[i][0] + T[i + 1][0]) / 2 - 6, (T[i][1] + T[i + 1][1]) / 2 - 2, (T[i][0] + T[i + 1][0]) / 2 - 5, (T[i][1] + T[i + 1][1]) / 2 - 2); x.fill(); }
      x.strokeStyle = 'rgba(190,240,255,.32)'; x.lineWidth = .8; x.beginPath(); for (const t of T) for (const q of [.35, .55, .75, .92]) { const a = w0 + (t[0] - w0) * q, b = w1 + (t[1] - w1) * q; x.moveTo(a, b); x.quadraticCurveTo(a - 4, b + 5, a - 9, b + 7); } x.stroke(); x.restore();
      for (const [w, c] of [[4.4, INK], [2.8, '#2fbf93'], [1, '#c8ffe0']]) { x.strokeStyle = c; for (const t of T) { x.lineWidth = w * .82; x.beginPath(); x.moveTo(w0, w1); x.quadraticCurveTo((w0 + t[0]) / 2 + 3, (w1 + t[1]) / 2 - 1, t[0], t[1]); x.stroke(); } x.lineWidth = w * 1.9; x.beginPath(); x.moveTo(8, -9); x.quadraticCurveTo(18, -18, w0, w1); x.stroke(); }
      x.fillStyle = '#fff3d0'; x.strokeStyle = INK; x.lineWidth = 1; x.beginPath(); x.moveTo(w0 - 2.4, w1 - 1); x.quadraticCurveTo(w0, w1 - 8, w0 + 6, w1 - 9.4); x.quadraticCurveTo(w0 + 4, w1 - 4, w0 + 3, w1 + 1); x.closePath(); x.fill(); x.stroke(); x.restore(); }
    for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.beginPath(); x.moveTo(6, 16); x.bezierCurveTo(18, 14, 21, 24, 18.4, 32); x.lineTo(13, 33.4); x.quadraticCurveTo(12.6, 27, 5, 30); x.closePath(); x.fillStyle = lgr(x, 6, 16, 19, 33, ['#52e0ae', '#178a74', '#0b5a55']); x.fill(); x.strokeStyle = INK; x.lineWidth = 1; x.stroke(); x.fillStyle = '#fff3d0'; for (const a of [13.2, 16, 18.8]) { x.beginPath(); x.moveTo(a - 1.6, 31.6); x.lineTo(a + 1.5, 31); x.lineTo(a + .8, 37.6); x.closePath(); x.fill(); x.stroke(); } x.restore(); } // 뒷발
    const bodyP = () => { x.beginPath(); x.moveTo(0, -34); x.bezierCurveTo(7, -33, 7.4, -25, 10, -17); x.bezierCurveTo(16, -7, 14, 9, 9, 19); x.quadraticCurveTo(6, 25, 0, 26); x.quadraticCurveTo(-6, 25, -9, 19); x.bezierCurveTo(-14, 9, -16, -7, -10, -17); x.bezierCurveTo(-7.4, -25, -7, -33, 0, -34); x.closePath(); };
    bodyP(); x.fillStyle = lgr(x, -13, 0, 14, 4, ['#0f7a68', [.22, '#6cf0bc'], [.46, '#22b48c'], '#075048']); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.2; x.stroke(); x.save(); bodyP(); x.clip(); x.strokeStyle = 'rgba(3,50,52,.5)'; x.lineWidth = .9; for (let r = 0; r < 16; r++) for (let k = -3; k <= 3; k++) { x.beginPath(); x.arc(k * 5 + (r % 2 ? 2.5 : 0), -34 + r * 5, 2.7, .1, Math.PI - .1); x.stroke(); } x.restore(); // 비늘
    for (let i = 0; i < 6; i++) { const y = -24 + i * 8.4, z = [4.4, 5.6, 6.4, 6.4, 5.8, 5.2][i]; x.beginPath(); x.moveTo(0, y - z * 1.3); x.lineTo(z * .66, y + z * .5); x.lineTo(0, y + z * .9); x.lineTo(-z * .66, y + z * .5); x.closePath(); x.fillStyle = lgr(x, -z, y, z, y, ['#fff2a8', '#ffc02e', '#b86a08']); x.fill(); x.strokeStyle = '#6a3a04'; x.lineWidth = .8; x.stroke(); } // 등줄기 금빛 판
    // 머리: 갈기 지느러미 → 뿔 → 머리통 → 주둥이
    for (const s of [-1, 1]) { x.save(); x.scale(s, 1);
      x.beginPath(); x.moveTo(6, -40); x.quadraticCurveTo(17, -41, 23.5, -34); x.quadraticCurveTo(18, -34, 18.4, -29); x.quadraticCurveTo(14, -31, 13, -25); x.quadraticCurveTo(9, -28, 5, -25); x.closePath(); x.fillStyle = lgr(x, 6, -40, 22, -28, ['#1fae8a', mem, mixc(mem, '#ffffff', .4)]); x.fill(); x.strokeStyle = INK; x.lineWidth = 1; x.stroke();
      x.beginPath(); x.moveTo(3, -45); x.bezierCurveTo(12, -50, 23, -48, 28.6, -35); x.bezierCurveTo(30, -31, 29.6, -27.6, 28, -24.6); x.bezierCurveTo(26, -33, 18, -39.4, 5.4, -37); x.closePath(); x.fillStyle = lgr(x, 4, -46, 29, -27, ['#b8803c', '#f2d8a4', '#fffdf4']); x.fill(); x.stroke(); x.strokeStyle = '#9a6a30'; x.lineWidth = .9; x.beginPath(); for (const [a, b, c, d] of [[10, -47.4, 10, -38.4], [15, -46.8, 14.4, -37.8], [20, -44.4, 18.4, -36], [24.4, -40, 22, -33.4]]) { x.moveTo(a, b); x.quadraticCurveTo((a + c) / 2 + 1.4, (b + d) / 2, c, d); } x.stroke(); x.restore(); } // 뿔
    const hd = () => { x.beginPath(); x.moveTo(0, -62); x.bezierCurveTo(4, -62, 6, -60, 6.4, -56.4); x.bezierCurveTo(6.4, -53, 6.8, -51, 9, -48.6); x.bezierCurveTo(13, -44, 12.4, -36, 7.6, -32.4); x.quadraticCurveTo(3.6, -30, 0, -30); x.quadraticCurveTo(-3.6, -30, -7.6, -32.4); x.bezierCurveTo(-12.4, -36, -13, -44, -9, -48.6); x.bezierCurveTo(-6.8, -51, -6.4, -53, -6.4, -56.4); x.bezierCurveTo(-6, -60, -4, -62, 0, -62); x.closePath(); };
    hd(); x.fillStyle = lgr(x, -10, -58, 11, -32, ['#a6ffd8', [.4, '#2cc49a'], '#0a5a52']); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.2; x.stroke(); x.save(); hd(); x.clip(); x.strokeStyle = 'rgba(3,60,56,.45)'; x.lineWidth = .8; x.beginPath(); for (const y of [-58, -55.4, -52.8]) { x.moveTo(-5, y + 1); x.quadraticCurveTo(0, y - 1.4, 5, y + 1); } x.stroke(); x.restore();
    x.fillStyle = lgr(x, 0, -52, 0, -34, ['#fff2a8', '#ffc02e', '#c87a10']); poly(x, [0, -52, 3, -43, 0, -33, -3, -43]); x.fill(); x.strokeStyle = '#8a5206'; x.lineWidth = .8; x.stroke(); oval(x, 0, -43.4, 1.5, 2.4, mixc(col, '#ffffff', .4));
    for (const s of [-1, 1]) { oval(x, s * 3, -58.6, 1, 1.6, INK, s * .5); x.save(); x.translate(s * 7.4, -43.6); x.rotate(s * .42); oval(x, 0, 0, 3.2, 4.8, INK); oval(x, 0, .2, 2.4, 3.9, rgr(x, 0, 0, 4, ['#fffbd0', '#ffd23f', '#ff8a1e'])); oval(x, 0, .2, .75, 3.1, '#2a1000'); oval(x, -.8, -1.6, .8, .9, '#fff'); x.restore();
      x.fillStyle = '#0c6a5c'; x.beginPath(); x.moveTo(s * 3.4, -47); x.quadraticCurveTo(s * 8, -51.6, s * 11, -45.4); x.quadraticCurveTo(s * 7.6, -48, s * 3.4, -47); x.fill(); } // 눈썹 뼈·눈·콧구멍
  }, col, 1.7, 1.2, null, x => { for (const [w, c] of [[2.6, INK], [1.3, '#ffe08a']]) { x.strokeStyle = c; x.lineWidth = w; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 5, -58.6); x.bezierCurveTo(s * 11, -65, s * 17, -60, s * 21, -52 + dy * .6); x.stroke(); } } }); // 긴 수염
}
// 전설 '오로라 세라프'(🪙50): 여섯 날개 깃마다 오로라 빛이 흐르고(16장 돌려 보기) 날갯짓함. 지나온 자리에 오로라 띠
const AUR = ['#59ffb4', '#3de8ff', '#5b93ff', '#a46cff', '#ff6fd0', '#8f86ff'], aur = t => { t = ((t % 1) + 1) % 1 * AUR.length; const i = t | 0; return mixc(AUR[i], AUR[(i + 1) % AUR.length], t - i); }, AURP = Array.from({ length: 60 }, (_, i) => aur(i / 60)), AF = 16;
function feather(x, L, w, c0, c1, c2) { // +x 로 뻗는 깃 한 장: 뿌리 c0 → 가운데 c1 → 끝 c2
  x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * .28, -w * 1.15, L * .78, -w * 1.1, L, -w * .15); x.bezierCurveTo(L * .9, w * .8, L * .42, w * .95, 0, 0); x.closePath(); x.fillStyle = lgr(x, 0, 0, L, 0, [c0, [.42, c1], c2]); x.fill();
  x.strokeStyle = 'rgba(18,10,60,.42)'; x.lineWidth = .9; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = .8; x.beginPath(); x.moveTo(L * .12, -w * .5); x.bezierCurveTo(L * .34, -w * 1.02, L * .78, -w * .98, L * .97, -w * .16); x.moveTo(L * .06, 0); x.quadraticCurveTo(L * .5, -w * .1, L * .9, -w * .08); x.stroke();
}
function seraphFrame(f) {
  const p = f / AF, ph = Math.sin(p * TAU), W = [[5, 9, 36, 80, 6, 49, 31, 6.2, .44, 2.5], [7, -4, -14, 31, 8, 61, 41, 7.2, .22, 4.5], [7, -14, -61, -21, 7, 56, 46, 6.8, 0, 3.5]];
  return craft(144, 140, .375, x => {
    const hy = -36; x.strokeStyle = lgr(x, -20, hy - 20, 20, hy + 20, ['#fff6cf', '#ffcf4a', '#c98412', '#ffe79a']); x.lineWidth = 3.2; x.beginPath(); x.arc(0, hy, 19, 0, TAU); x.stroke(); x.fillStyle = '#ffdf7a'; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + p * TAU / 12, c = Math.cos(a), d = Math.sin(a), r = i % 2 ? 26 : 30.5; x.beginPath(); x.moveTo(c * 21 - d * 1.4, hy + d * 21 + c * 1.4); x.lineTo(c * r, hy + d * r); x.lineTo(c * 21 + d * 1.4, hy + d * 21 - c * 1.4); x.fill(); } // 후광
    for (const [rx, ry, a0, a1, n, L0, L1, w, h, fl] of W) for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.translate(rx, ry);
      const an = i => (a0 + (a1 - a0) * i / (n - 1) + ph * fl * (h === .22 ? -1 : 1)) * Math.PI / 180;
      for (let i = n - 1; i >= 0; i--) { const t = p + h + i * .05; x.save(); x.rotate(an(i)); feather(x, L0 + (L1 - L0) * Math.pow(i / (n - 1), 1.3), w, mixc(aur(t), '#ffffff', .72), aur(t + .05), mixc(aur(t + .2), '#ffffff', .12)); x.restore(); }
      for (let i = n - 2; i >= 0; i--) { const t = p + h + i * .05 + .1; x.save(); x.rotate(an(i + .4)); feather(x, L0 * .56, w * .82, '#ffffff', mixc(aur(t), '#ffffff', .62), mixc(aur(t + .05), '#ffffff', .25)); x.restore(); }
      for (let i = n - 3; i >= 0; i--) { x.save(); x.rotate(an(i + .8)); feather(x, L0 * .3, w * .66, '#fffdf4', '#fff3d2', '#ffd987'); x.restore(); }
      x.rotate(an(0) - .05); x.fillStyle = lgr(x, 0, -3, 0, 2, ['#fffbe2', '#ffcf4a', '#a8690c']); x.beginPath(); x.moveTo(-2, 2.4); x.quadraticCurveTo(L0 * .2, -5.4, L0 * .58, -2.2); x.quadraticCurveTo(L0 * .24, -.6, -2, 2.4); x.fill(); x.restore(); } // 날개뼈 금장식
    for (const s of [-1, 1]) { x.fillStyle = lgr(x, 0, 14, s * 14, 48, ['#ffffff', aur(p + .3), mixc(aur(p + .45), '#1a1460', .25)]); poly(x, [s * 2, 14, s * 8, 15, s * 13.4, 45, s * 5, 33]); x.fill(); x.strokeStyle = 'rgba(18,10,60,.5)'; x.lineWidth = .9; x.stroke(); }
    x.fillStyle = lgr(x, 0, 14, 0, 60, ['#ffffff', aur(p + .1), mixc(aur(p + .25), '#1a1460', .2)]); poly(x, [0, 12, 5.4, 22, 0, 59, -5.4, 22]); x.fill(); x.stroke(); x.fillStyle = '#ffffff66'; poly(x, [0, 12, 0, 59, -5.4, 22]); x.fill(); // 수정 꼬리날
    // 몸: 진주빛 칼날 선체 + 남색 속판 + 빛나는 수정
    for (const s of [-1, 1]) { x.fillStyle = s < 0 ? lgr(x, -11, -50, 0, 30, ['#ffffff', '#eef2ff', '#a9b2ea']) : lgr(x, 0, -50, 12, 30, ['#dfe5ff', '#8f99dc', '#474c9c']); poly(x, [0, -62, s * 5.6, -34, s * 11.4, -12, s * 8.4, 12, 0, 33]); x.fill(); }
    x.strokeStyle = '#2a1f5a'; x.lineWidth = 3; poly(x, [0, -62, 5.6, -34, 11.4, -12, 8.4, 12, 0, 33, -8.4, 12, -11.4, -12, -5.6, -34]); x.stroke(); x.strokeStyle = lgr(x, -10, -40, 10, 20, ['#fff0b0', '#ffcf4a', '#c0800f']); x.lineWidth = 1.7; x.stroke();
    x.fillStyle = lgr(x, 0, -44, 0, 22, ['#2a2f86', '#120e40']); poly(x, [0, -47, 4.4, -28, 7, -11, 5, 8, 0, 20, -5, 8, -7, -11, -4.4, -28]); x.fill();
    x.save(); x.shadowColor = aur(p); x.shadowBlur = 34; x.fillStyle = lgr(x, -5, -34, 5, 8, ['#ffffff', aur(p), mixc(aur(p + .12), '#120a50', .35)]); poly(x, [0, -38, 5, -13, 0, 12, -5, -13]); x.fill(); x.restore(); x.fillStyle = 'rgba(255,255,255,.62)'; poly(x, [0, -38, 0, -13, -5, -13]); x.fill(); x.fillStyle = 'rgba(255,255,255,.22)'; poly(x, [0, 12, 0, -13, -5, -13]); x.fill();
    for (const s of [-1, 1]) { x.fillStyle = lgr(x, 0, -22, s * 16, -10, ['#fffbe2', '#ffcf4a', '#a8690c']); x.beginPath(); x.moveTo(s * 7, -21); x.quadraticCurveTo(s * 12, -26, s * 18.4, -27); x.quadraticCurveTo(s * 15.4, -20, s * 14.4, -11); x.quadraticCurveTo(s * 12, -15, s * 8.6, -14); x.closePath(); x.fill(); x.strokeStyle = '#6a3d08'; x.lineWidth = .9; x.stroke(); } // 어깨 금장식
    x.fillStyle = '#fff'; poly(x, [0, -69, 1.7, -63.7, 7, -62, 1.7, -60.3, 0, -55, -1.7, -60.3, -7, -62, -1.7, -63.7]); x.fill();
  }, aur(p + .1), 1.1, .9, x => oval(x, 0, -36, 38, 38, rgr(x, 0, -36, 38, ['rgba(255,225,130,.75)', [.45, 'rgba(255,205,90,.34)'], 'rgba(255,190,60,0)'])));
}
/* 움직이는 부분: 지나온 가로 자리를 기억해 꼬리·띠가 늦게 따라옴 */
function lagX() {
  const hs = G.ktr || (G.ktr = []); if (hs.length && G.t - hs[0][1] > .12) { hs.length = 0; G.ktl = 0; } if (!hs.length || G.t !== hs[0][1]) hs.unshift([G.px, G.t]); if (hs.length > 60) hs.length = 60;
  return d => { for (let i = 0; i < hs.length; i++) { const q = hs[i], a = G.t - q[1]; if (a >= d) { if (!i) return q[0]; const p = hs[i - 1], b = G.t - p[1]; return p[0] + (q[0] - p[0]) * (d - b) / Math.max(1e-6, a - b); } } return hs[hs.length - 1][0]; };
}
const tailX = (lag, d, m) => { const v = lag(d) - G.px; return G.px + v / Math.pow(1 + Math.pow(v / (m || 1), 4), .25); }; // 손가락으로 휙 옮겨도 m 칸 넘게 벌어지지 않는다(보통 빠르기에서는 그대로)
const tailXs = (lag, n, d, m) => { const r = [G.px], s = m / n; for (let i = 1; i <= n; i++) r.push(r[i - 1] + Math.max(-s, Math.min(s, lag(d(i / n)) - r[i - 1]))); for (let k = 0; k < 2; k++) for (let i = 1, a = r[0]; i < n; i++) { const b = r[i]; r[i] = (a + b * 2 + r[i + 1]) / 4; a = b; } return r; }; // 꼬리 마디 n+1 개의 가로 자리: 마디마다 벌어지는 폭을 묶어 휙 옮겨도 제 길이로 휘고, 두 번 다듬어 꺾이지 않는다
const lean = (lag, k) => { G.ktl = (G.ktl || 0) * .82 + Math.max(-1, Math.min(1, (G.px - lag(.09)) / 24)) * k * .18; }; // 옆으로 날면 살짝 기운다
function catTail(x) { // 고양이 꼬리: 옆으로 날면 휘고, 가만히 있으면 살랑거림
  const lag = lagX(), P = [], LX = tailXs(lag, 12, q => q * .26, 85); lean(lag, .12); for (let i = 0; i <= 12; i++) { const q = i / 12; P.push([LX[i] + Math.sin(G.t * 4.4 - q * 3.4) * 15 * q * q + 3, G.py + 31 + q * 37 - q * q * 6]); }
  const line = (a, b) => { x.beginPath(); for (let i = a; i <= b; i++) i === a ? x.moveTo(P[i][0], P[i][1]) : x.lineTo(P[i][0], P[i][1]); x.stroke(); };
  x.save(); x.lineCap = x.lineJoin = 'round'; for (const [w, c] of [[11.4, mixc(SP.shipCol, '#ffffff', .4)], [9.6, INK], [7, '#fdf5f3']]) { x.globalAlpha = w > 11 ? .7 : 1; x.strokeStyle = c; x.lineWidth = w; line(0, 12); } x.strokeStyle = '#ef9440'; line(8, 12); x.lineCap = 'butt'; x.strokeStyle = '#c56a22'; line(6, 7); x.lineCap = 'round'; x.globalAlpha = .55; x.strokeStyle = '#ffffff'; x.lineWidth = 1.6; x.translate(-1.8, 0); line(1, 11); x.restore();
}
function dragonTail(x) { // 용 꼬리: 몸의 마지막 비늘 줄 밑에서 나와 가늘어지는 몸 + 비늘 + 금빛 등판 + 화살촉 끝
  const lag = lagX(), N = 18, P = [], k = .37 * PS, LX = tailXs(lag, N, q => q * q * .22, 80); for (let i = 0; i <= N; i++) { const q = i / N; P.push([LX[i] + Math.sin(G.t * 5.2 - q * 4.4) * 15 * q * q, G.py + 14 * k + q * 42]); } // 뿌리는 몸과 같이 움직이고(q*q) 끝으로 갈수록 늦게 따라온다
  const V = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; }), wd = i => { const q = i / N; return 11 * k * (1 - q) * (1 - q * .42) * Math.min(1, .6 + 1.35 * q) + 1.5; }; // 뿌리 폭 = 엉덩이 폭
  const side = (e, o0, o1) => { x.beginPath(); for (let i = 0; i <= N; i++) { const w = (wd(i) + e) * o0; i ? x.lineTo(P[i][0] + V[i][0] * w, P[i][1] + V[i][1] * w) : x.moveTo(P[i][0] + V[i][0] * w, P[i][1] + V[i][1] * w); } for (let i = N; i >= 0; i--) { const w = (wd(i) + e) * o1; x.lineTo(P[i][0] + V[i][0] * w, P[i][1] + V[i][1] * w); } x.closePath(); };
  const tip = z => { const [ex, ey] = P[N], an = Math.atan2(P[N][1] - P[N - 2][1], P[N][0] - P[N - 2][0]); x.save(); x.translate(ex, ey); x.rotate(an); x.scale(z, z); x.beginPath(); x.moveTo(-3, 0); x.quadraticCurveTo(-1, -3, -5, -9); x.quadraticCurveTo(7, -8, 17, 0); x.quadraticCurveTo(7, 8, -5, 9); x.quadraticCurveTo(-1, 3, -3, 0); x.closePath(); x.restore(); };
  x.save(); x.lineJoin = 'round'; x.save(); x.beginPath(); x.rect(0, G.py + 33 * k, W, H); x.clip(); x.strokeStyle = mixc(SP.shipCol, '#ffffff', .35); x.globalAlpha = .8; x.lineWidth = 5; side(0, 1, -1); x.stroke(); tip(1); x.stroke(); x.restore(); // 바깥 빛 테두리는 몸 밖으로 나온 데부터
  x.save(); x.beginPath(); { const y = G.py + 21 * k; x.moveTo(0, y); for (let i = -6; i < 6; i++) x.ellipse(G.px + (i + .5) * 5 * k, y, 2.5 * k, 3.3 * k, 0, Math.PI, 0, true); x.lineTo(W, y); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.clip(); } // 몸 그림의 비늘 줄(5칸 간격)과 같은 물결로 잘라 이음새가 비늘 한 줄로 보인다
  x.fillStyle = INK; side(1.5, 1, -1); x.fill(); tip(1.24); x.fill();
  const mem = mixc(SP.shipCol, '#8a3df0', .5); tip(1); x.fillStyle = mem; x.fill(); x.save(); tip(1); x.clip(); x.fillStyle = mixc(mem, '#ffffff', .4); const [ex, ey] = P[N]; x.fillRect(ex - 20, ey - 20, 20 + (P[N][0] - P[N - 2][0]) * .6, 60); x.restore();
  side(0, 1, -1); x.fillStyle = '#189a7c'; x.fill(); side(0, .92, .1); x.fillStyle = '#5ee6b2'; x.fill(); side(0, -.5, -1); x.fillStyle = '#0a5f55'; x.fill();
  x.strokeStyle = 'rgba(3,50,52,.5)'; x.lineWidth = .9 * k; x.beginPath(); for (let r = 1; r < 9; r++) { const f = (7 + r * 5) * k / 42 * N, i = f | 0, u = f - i; if (i >= N) break; const X = P[i][0] + (P[i + 1][0] - P[i][0]) * u, Y = P[i][1] + (P[i + 1][1] - P[i][1]) * u, [a, b] = V[i], an = Math.atan2(-a, b), w = wd(f); for (let j = -2; j <= 2; j++) { const o = (j + (r % 2 ? 0 : .5)) * 5 * k; if (Math.abs(o) + 1.8 * k > w) continue; x.moveTo(X + a * o + Math.cos(an - 1.47) * 2.7 * k, Y + b * o + Math.sin(an - 1.47) * 2.7 * k); x.arc(X + a * o, Y + b * o, 2.7 * k, an - 1.47, an + 1.47); } } x.stroke(); x.restore(); // 비늘
  for (let i = 4; i < N; i += 2) { const w = Math.max(1.1, wd(i) * .56), [a, b] = P[i], an = Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0]) - Math.PI / 2; x.save(); x.translate(a, b); x.rotate(an); poly(x, [0, -w * 1.7, w, w * .5, 0, w * 1.1, -w, w * .5]); x.fillStyle = '#ffc02e'; x.fill(); x.strokeStyle = '#6a3a04'; x.lineWidth = .7; x.stroke(); x.fillStyle = '#fff2a8'; poly(x, [0, -w * 1.7, 0, w * 1.1, -w, w * .5]); x.fill(); x.restore(); } x.restore(); // 등판: 몸의 마지막 판에 이어 겹친다
}
function ufoBeam(x) { // 견인 광선: 엔진 불 대신 아래로 퍼지는 빛 고리
  const lag = lagX(), X = G.px, Y = G.py + 20; lean(lag, .24); x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createLinearGradient(0, Y, 0, Y + 46); g.addColorStop(0, SP.shipCol + '70'); g.addColorStop(1, SP.shipCol + '00'); const e = tailX(lag, .16, 55); x.fillStyle = g; x.beginPath(); x.moveTo(X - 12, Y); x.lineTo(X + 12, Y); x.lineTo(e + 27, Y + 46); x.lineTo(e - 27, Y + 46); x.fill();
  x.strokeStyle = '#ffffff'; for (let i = 0; i < 4; i++) { const q = (G.t * 1.7 + i / 4) % 1; x.globalAlpha = (1 - q) * .75; x.lineWidth = 2.2 - q; x.beginPath(); x.ellipse(tailX(lag, q * .16, 55 * q), Y + 3 + q * 40, 10 + q * 15, 3 + q * 3.4, 0, 0, TAU); x.stroke(); } x.restore();
}
function ufoLamps(x) { const k = .385 * PS, r = (G.ktl || 0) + Math.sin(G.t * 2.6) * .04, c = Math.cos(r), s = Math.sin(r), n = G.t * 11 | 0; x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) if ((i + n) % 3 === 0) { const [a, b] = ufoLamp(i), X = a * k, Y = b * k; spr(x, SP.dot[i % 2 ? 'pk' : 'ye'], G.px + X * c - Y * s, G.py + X * s + Y * c, 0, .62, 1); } x.globalCompositeOperation = 'source-over'; }
function seraphTrail(x) { // 오로라 커튼 세 폭 + 별 가루: 폭마다 넓은 옅은 빛 → 가는 밝은 심을 겹쳐 부드럽게
  const lag = lagX(), N = 12, LX = tailXs(lag, N, q => q * .46, 140); lean(lag, .1); x.save(); x.globalCompositeOperation = 'lighter';
  for (const [o, y0, len, k, W0] of [[-20, 14, 84, 0, 12], [20, 14, 84, 1.7, 12], [0, 36, 92, 3.1, 10]]) { const P = []; for (let i = 0; i <= N; i++) { const q = i / N; P.push([LX[i] + o * (1 + q * .7) + Math.sin(G.t * 3.8 - q * 4.6 + k) * 13 * q, G.py + y0 + q * len, W0 * (.45 + Math.sin(Math.min(1, q * 1.1) * Math.PI) * .75)]); }
    const c0 = ((G.t * 20 + k * 12) | 0) % 60, g = al => { const q = x.createLinearGradient(0, P[0][1], 0, P[N][1]); for (let j = 0; j <= 4; j++) q.addColorStop(j / 4, AURP[(c0 + j * 8) % 60] + Math.round(al * (1 - j / 4) * 255).toString(16).padStart(2, '0')); return q; };
    for (const [m, al] of [[1, .2], [.68, .26], [.36, .4], [.1, .85]]) { x.fillStyle = g(al); x.beginPath(); for (let i = 0; i <= N; i++) i ? x.lineTo(P[i][0] - P[i][2] * m, P[i][1]) : x.moveTo(P[i][0] - P[i][2] * m, P[i][1]); for (let i = N; i >= 0; i--) x.lineTo(P[i][0] + P[i][2] * m, P[i][1]); x.fill(); } }
  for (let i = 0; i < 10; i++) { const q = (G.t * .8 + i * .37) % 1, X = tailX(lag, q * .46, 140 * q) + Math.sin(i * 2.4) * 34 * (.4 + q), Y = G.py + 22 + q * 86, z = (1 - q) * (3.6 + (i % 3)) * (.6 + .4 * Math.sin(G.t * 14 + i * 2)); x.globalAlpha = 1 - q; x.fillStyle = i % 3 ? '#ffffff' : '#ffe08a'; poly(x, [X, Y - z, X + z * .24, Y - z * .24, X + z, Y, X + z * .24, Y + z * .24, X, Y + z, X - z * .24, Y + z * .24, X - z, Y, X - z * .24, Y - z * .24]); x.fill(); }
  x.restore();
}
/* 필살기 연출용 큰 그림(그 기체를 쓸 때 한 번만 그림) */
function pawPic(z, soft) { // 말랑한 고양이 발바닥
  return bgCanvas(150 * z, 150 * z, x => { x.scale(z, z); if (soft) glowDot(x, 0, 4, 74, '#ff7ab4', .55); const pad = () => { x.beginPath(); x.moveTo(0, -4); x.bezierCurveTo(16, -5, 21, 9, 30, 16); x.bezierCurveTo(42, 27, 34, 46, 18, 44); x.quadraticCurveTo(8, 41, 0, 42); x.quadraticCurveTo(-8, 41, -18, 44); x.bezierCurveTo(-34, 46, -42, 27, -30, 16); x.bezierCurveTo(-21, 9, -16, -5, 0, -4); x.closePath(); };
    const T = [[-39, -9, 11, 15, -.45], [-15, -31, 12, 17, -.12], [15, -31, 12, 17, .12], [39, -9, 11, 15, .45]]; for (const q of [0, 1]) { const c = q ? null : '#ffffff'; pad(); if (c) { x.strokeStyle = c; x.lineWidth = 9; x.stroke(); } else { x.fillStyle = rgr(x, 0, 24, 38, ['#ffd9e8', '#ff8dbb', '#e2538f'], -8, 10); x.fill(); } for (const [a, b, rx, ry, r] of T) { x.beginPath(); x.ellipse(a, b, rx, ry, r, 0, TAU); if (c) { x.stroke(); } else { x.fillStyle = rgr(x, a, b, ry, ['#ffe2ee', '#ff94c0', '#e2538f'], a - 3, b - 5); x.fill(); } } }
    x.fillStyle = '#ffffffc0'; for (const [a, b, rx, ry, r] of [[-11, 11, 9, 4.4, -.5], ...T.map(t => [t[0] - 3, t[1] - 6, 3.6, 2.4, -.5])]) { x.beginPath(); x.ellipse(a, b, rx, ry, r, 0, TAU); x.fill(); } });
}
function galaxyPic(col) { // 소용돌이 은하: 팔 세 갈래를 별 가루로
  return bgCanvas(320, 320, x => { const r = rnd(31), C4 = ['#ffffff', mixc(col, '#ffffff', .3), '#b57bff', '#ff8ad8', col]; glowDot(x, 0, 0, 150, '#5a2ad8', .5); glowDot(x, 0, 0, 74, col, .5); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 2600; i++) { const q = Math.pow(r(), .75), a = (i % 3) / 3 * TAU + q * 5.2 + (r() - .5) * (.9 - q * .5), d = 16 + q * 138 + (r() - .5) * 14, z = r() < .06 ? 2.6 : .8 + r() * 1.1; x.globalAlpha = (1 - q * .82) * (.35 + r() * .65); x.fillStyle = C4[(q * 4 + r() * 1.4) | 0] || col; x.fillRect(Math.cos(a) * d, Math.sin(a) * d, z, z); }
    for (let k = 0; k < 3; k++) for (let j = 0; j < 26; j++) { const q = j / 26, a = k / 3 * TAU + q * 5.2, d = 18 + q * 128; glowDot(x, Math.cos(a) * d, Math.sin(a) * d, 26 * (1 - q * .4), j % 2 ? '#7a4aff' : col, .16 * (1 - q)); }
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = rgr(x, 0, 0, 26, ['#000000', [.62, '#05020f'], [.78, '#ffffff'], [.88, '#ffd9a0'], 'rgba(255,160,90,0)']); x.beginPath(); x.arc(0, 0, 26, 0, TAU); x.fill(); });
}
const veilPic = i => bgCanvas(16, 220, x => { const c = AURP[i * 12 % 60], d = AURP[(i * 12 + 16) % 60]; x.fillStyle = lgr(x, 0, -110, 0, 110, [d + '00', [.3, d + '50'], [.78, c + 'b0'], [.93, '#ffffffc0'], c + '00']); x.fillRect(-8, -110, 16, 220); }); // 오로라 커튼 한 올
const SHIPX = { // 새로 그린 기체: mk 그림, n 장수, fps, fl 엔진 불 자리, sr 보호막 반지름
  cat: { mk: c => catShip(c), fl: [10.6, 37], sr: 46, my: 43, nv: () => [pawPic(1.5, 1), pawPic(.4)] }, ufo: { mk: c => ufoShip(c), sr: 45, my: 38, nv: c => [galaxyPic(c)] },
  dragon: { mk: dragonFrame, n: 8, fps: 9, sr: 48, my: 50 }, aurora: { mk: (c, f) => seraphFrame(f), n: AF, fps: 9, sr: 50, my: 52, nv: () => [0, 1, 2, 3, 4].map(veilPic) },
};
function setShip(S, c, d) {
  const X = SHIPX[d]; S.shipCol = c; S.shipDes = d; UP = PS; S.fr = null; S.nv = null; S.sx = X || null;
  if (X) { // 여러 장은 첫 장만 바로 그리고 나머지는 틈틈이(다 되면 돌려 보기)
    const fr = S.fr = [dropSh(X.mk(c, 0))], n = X.n || 1; S.ship = fr[0]; fr.ok = n < 2; if (X.nv) setTimeout(() => { if (S.fr === fr) S.nv = X.nv(c); }, 60);
    const more = () => { if (S.fr !== fr) return; const u = UP; UP = PS; const o = X.mk(c, fr.length); UP = u; o.sh = fr[0].sh; fr.push(o); if (fr.length < n) setTimeout(more, 24); else fr.ok = true; }; if (n > 1) setTimeout(more, 24);
  }
  else S.ship = shade(shipSprite(c, d), c === C.pk ? C.cy : C.pk, d !== 'kite', d === 'kite');
  S.kmini = d === 'kite' ? kiteMini() : null; UP = 1;
}
function shipSprite(col, des) {
  if (des === 'kite') return sprite(42, 42, x => { // 방패연: 한지 방패 + 대나무 살 + 방구멍 조종석 + 오색 치마, 뒤로 남색 날개
    for (const s of [-1, 1]) {
      poly(x, [s * 8, -7, s * 18, 5, s * 19, 14, s * 14, 11, s * 8, 13]); body(x, mixc(col, '#1b2f86', .7), 16, 1); edge(x, col, 1, 5);
      x.strokeStyle = '#ffd98a'; x.lineWidth = .8; x.beginPath(); x.moveTo(s * 11, -2); x.lineTo(s * 17.6, 6.4); x.lineTo(s * 18.2, 12); x.stroke(); x.fillStyle = '#ffd23f'; x.fillRect(s * 18.4 - .9, 1.5, 1.8, 8); x.fillStyle = '#ff5a4d'; x.fillRect(s * 18.4 - .9, -.4, 1.8, 2.2);
    }
    const shape = () => { x.beginPath(); x.moveTo(-10.6, -14.6); x.quadraticCurveTo(0, -20.4, 10.6, -14.6); x.quadraticCurveTo(9.4, 0, 11.8, 12.4); x.quadraticCurveTo(0, 17.4, -11.8, 12.4); x.quadraticCurveTo(-9.4, 0, -10.6, -14.6); x.closePath(); };
    shape(); x.fillStyle = '#fbeccb'; x.fill(); x.save(); shape(); x.clip();
    x.fillStyle = '#e5383b'; x.beginPath(); x.arc(0, -18.4, 8.4, 0, Math.PI); x.fill(); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(0, -18.4, 4.6, 0, Math.PI); x.fill(); // 반달
    for (const s of [-1, 1]) { x.fillStyle = '#2b50c8'; poly(x, [s * 12, -18, s * 6, -18, s * 12, -9]); x.fill(); }
    ['#2b50c8', '#e5383b', '#ffd23f', '#2fae66', '#8a4fd0'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.moveTo(-10.6 + i * 4.24, 3.8 + Math.sin((i + .5) / 5 * Math.PI) * 1.7); x.lineTo(-10.6 + (i + 1) * 4.24, 3.8 + Math.sin((i + .5) / 5 * Math.PI) * 1.7); x.lineTo(-12 + (i + 1) * 4.8, 19); x.lineTo(-12 + i * 4.8, 19); x.fill(); }); // 오색 치마
    x.strokeStyle = '#fff6dc'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-11, 3.2); x.quadraticCurveTo(0, 7, 11, 3.2); x.stroke();
    { const g = x.createLinearGradient(-11, 0, 11, 0); g.addColorStop(0, 'rgba(60,24,0,.5)'); g.addColorStop(.2, 'rgba(255,255,255,.1)'); g.addColorStop(.38, 'rgba(255,255,255,.5)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(40,12,20,.62)'); x.fillStyle = g; x.fillRect(-13, -22, 26, 44); const v = x.createLinearGradient(0, -18, 0, 16); v.addColorStop(0, 'rgba(255,255,255,.18)'); v.addColorStop(.6, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(30,8,30,.4)'); x.fillStyle = v; x.fillRect(-13, -22, 26, 44); } x.restore(); // 바람에 불룩한 종이
    const rib = () => { x.beginPath(); x.moveTo(-10.6, -14.6); x.quadraticCurveTo(-1.6, -4.6, 11.4, 12.4); x.moveTo(10.6, -14.6); x.quadraticCurveTo(1.6, -4.6, -11.4, 12.4); x.moveTo(0, -17.4); x.lineTo(0, 14.8); x.moveTo(-10, -2.4); x.quadraticCurveTo(0, .4, 10, -2.4); x.stroke(); }; x.strokeStyle = '#3a2210'; x.lineWidth = 1.5; rib(); x.strokeStyle = '#e2a65a'; x.lineWidth = .75; rib(); // 대나무 살
    x.fillStyle = '#e8b23c'; x.beginPath(); x.arc(0, -2, 6, 0, TAU); x.fill(); x.strokeStyle = '#7a4a1e'; x.lineWidth = .7; x.stroke(); glass(x, 0, -2, 4.6, 4.8, '#3fc8ff'); // 방구멍 = 조종석
    shape(); edge(x, col, 1.2, 6); x.strokeStyle = '#6a3c16'; x.lineWidth = 1.1; x.stroke(); x.strokeStyle = '#ffffffdd'; x.lineWidth = .5; x.beginPath(); x.moveTo(-9.8, -14.3); x.quadraticCurveTo(0, -19.4, 9.8, -14.3); x.stroke();
    for (const s of [-1, 1]) { x.strokeStyle = '#ff5a4d'; x.lineWidth = 1; x.beginPath(); x.moveTo(s * 10.8, -14.4); x.quadraticCurveTo(s * 14.2, -13.4, s * 13.4, -9.4); x.stroke(); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(s * 13.4, -9.2, 1.3, 0, TAU); x.fill(); } // 귀 술
  });
  return sprite(34, 36, x => {
    poly(x, [0, -16, 5, -6, 5, 4, 14, 10, 14, 14, 4, 11, 0, 14, -4, 11, -14, 14, -14, 10, -5, 4, -5, -6]); body(x, mixc(col, '#3a5ab0', .45), 16, 1); edge(x, col, 1, 6);
    x.strokeStyle = '#ffffffaa'; x.lineWidth = .5; x.stroke(); x.strokeStyle = '#00000066'; x.lineWidth = .8; x.beginPath(); x.moveTo(-5, 4); x.lineTo(-12, 11); x.moveTo(5, 4); x.lineTo(12, 11); x.stroke(); glass(x, 0, -5, 2.6, 4.8, col === C.ye ? C.cy : C.ye);
    x.fillStyle = col === C.pk ? C.cy : C.pk; x.fillRect(-13, 9, 3, 3); x.fillRect(10, 9, 3, 3);
  });
}
function buildSprites() {
  const S = {}; UP = ES;
  S.drone = [0, 1].map(f => sprite(34, 30, x => {
    const k = f ? 3 : 0; poly(x, [0, 11, 11.5, -6 + k, 6, -2, 0, -9, -6, -2, -11.5, -6 + k]); /* 날개 13→11.5: 2.0배에서 이웃과 덜 겹치게 */ body(x, C.cy, 12); edge(x, C.cy, 0.8, 3);
    glass(x, 0, 0, 3.2, 3.2, C.pk);
  }));
  S.jelly = [0, 1].map(f => sprite(34, 34, x => {
    x.beginPath(); x.arc(0, -3, 11, Math.PI, 0); x.quadraticCurveTo(11, 3, 0, 3); x.quadraticCurveTo(-11, 3, -11, -3); x.closePath(); body(x, C.pk, 11); edge(x, C.pk, 0.8, 3);
    x.beginPath(); for (let i = -1.5; i <= 1.5; i++) { const bx = i * 6; x.moveTo(bx, 3); x.quadraticCurveTo(bx + (f ? 4 : -4), 8, bx, 13); } glowStroke(x, C.pk, 1.3, 4);
    x.fillStyle = '#fff'; x.beginPath(); x.arc(-4, -4, 2.2, 0, TAU); x.arc(4, -4, 2.2, 0, TAU); x.fill();
  }));
  const prism = (crack) => [0, 1].map(f => sprite(30, 34, x => {
    poly(x, [0, -13, 10, 0, 0, 13, -10, 0]); body(x, C.ye, 12); edge(x, C.ye, 0.8, 3);
    x.beginPath(); x.moveTo(0, -13); x.lineTo(0, 13); x.moveTo(-10, 0); x.lineTo(10, 0); x.strokeStyle = C.ye + (f ? 'cc' : '66'); x.lineWidth = 1; x.stroke();
    if (crack) { x.beginPath(); x.moveTo(-4, -8); x.lineTo(1, -2); x.lineTo(-2, 3); x.lineTo(3, 9); x.strokeStyle = '#fff'; x.lineWidth = 1.4; x.stroke(); }
  }));
  S.prism = prism(false); S.prism1 = prism(true);
  const guard = (col, core) => [0, 1].map(f => sprite(42, 40, x => {
    poly(x, [-13, -4, -19, -9 + (f ? 3 : 0), -17, 6, -12, 5]); body(x, col, 10, 1); edge(x, col, 0.7, 3); poly(x, [13, -4, 19, -9 + (f ? 3 : 0), 17, 6, 12, 5]); body(x, col, 10, 1); edge(x, col, 0.7, 3);
    poly(x, hexPts(13, 13, Math.PI / 6)); body(x, col, 13); edge(x, col, 0.8, 3);
    x.shadowColor = core; x.shadowBlur = 10; x.fillStyle = core; x.beginPath(); x.arc(0, 1, 5, 0, TAU); x.fill(); x.shadowBlur = 0; x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 1, 2, 0, TAU); x.fill(); x.fillStyle = '#ffffffee'; x.beginPath(); x.ellipse(-2, -1.4, 1.6, 1, -.5, 0, TAU); x.fill();
  }));
  S.guard = guard(C.gr, C.or); S.guard1 = guard(C.or, C.rd);
  // 스플리터(주황 삼각, 터지면 둘로 갈라짐)
  const split = (hurt) => [0, 1].map(f => sprite(34, 32, x => {
    poly(x, [0, 12, 11.5, -9, 0, -4, -11.5, -9]); body(x, hurt ? C.rd : C.or, 12); edge(x, hurt ? C.rd : C.or, 0.8, 3);
    x.beginPath(); x.moveTo(0, -4); x.lineTo(0, 12); x.strokeStyle = (hurt ? C.rd : C.or) + 'aa'; x.lineWidth = 1.2; x.stroke();
    x.fillStyle = f ? '#fff' : C.ye; x.beginPath(); x.arc(-4, -3, 1.8, 0, TAU); x.arc(4, -3, 1.8, 0, TAU); x.fill();
  }));
  S.split = split(false); S.split1 = split(true);
  S.mini = [0, 1].map(f => sprite(20, 20, x => { poly(x, [0, 7, 7, -5, 0, -2, -7, -5]); body(x, C.or, 7); edge(x, C.or, 0.65, 3); x.fillStyle = f ? '#fff' : C.ye; x.fillRect(-1, -2, 2, 2); }));
  // 저격 포드(보라, 조준 연사)
  const sniper = (hurt) => [0, 1].map(f => sprite(34, 34, x => {
    x.fillStyle = '#3a1a5a'; x.fillRect(-2.5, 6, 5, 9); x.beginPath(); x.arc(0, -2, 10, 0, TAU); body(x, hurt ? C.rd : C.pu, 10); edge(x, hurt ? C.rd : C.pu, 0.8, 3); x.strokeStyle = hurt ? C.rd : C.pu; x.lineWidth = .8; x.strokeRect(-2.5, 6, 5, 9);
    glass(x, 0, -2, 4.2, 4.2, f ? '#ffffff' : C.pk);
  }));
  S.sniper = sniper(false); S.sniper1 = sniper(true);
  // 바위(유성우): 왼쪽 위에서 빛을 받는 입체 바위 + 분화구 + 성운빛 테두리. 모양 3가지
  const rock = (R0, seed) => sprite(R0 * 2 + 8, R0 * 2 + 8, x => {
    const r = rnd(seed * 97 + 13), pts = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, rr = R0 * (.78 + r() * .3); pts.push(Math.cos(a) * rr, Math.sin(a) * rr); }
    poly(x, pts); const g = x.createRadialGradient(-R0 * .4, -R0 * .45, R0 * .1, 0, 0, R0 * 1.15); g.addColorStop(0, '#c9a37a'); g.addColorStop(.45, '#6b4a33'); g.addColorStop(1, '#1c120c'); x.fillStyle = g; x.fill();
    x.save(); poly(x, pts); x.clip();
    for (let i = 0; i < 4; i++) { const cx = (r() - .5) * R0 * 1.1, cy = (r() - .5) * R0 * 1.1, cr = R0 * (.12 + r() * .16); x.fillStyle = '#00000055'; x.beginPath(); x.arc(cx, cy, cr, 0, TAU); x.fill(); x.strokeStyle = '#ffe2b844'; x.lineWidth = 1; x.beginPath(); x.arc(cx + .6, cy + .6, cr, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    for (let i = 0; i < 26; i++) { x.fillStyle = r() < .5 ? '#ffffff14' : '#00000022'; x.fillRect((r() - .5) * R0 * 2, (r() - .5) * R0 * 2, 1.2, 1.2); }
    x.restore(); poly(x, pts); x.strokeStyle = '#ff8a3d88'; x.lineWidth = 1.4; x.shadowColor = '#ff8a3d'; x.shadowBlur = 6; x.stroke(); x.shadowBlur = 0;
  });
  S.rock = [0, 1, 2].map(i => rock(15, i + 1)); S.pebble = [0, 1, 2].map(i => rock(8, i + 7));
  const RIM = { drone: C.pk, jelly: C.cy, prism: C.pu, prism1: C.pu, guard: C.cy, guard1: C.ye, split: C.cy, split1: C.cy, mini: C.cy, sniper: C.gr, sniper1: C.gr };
  for (const k in RIM) S[k] = S[k].map(o => shade(o, RIM[k], k === 'drone' || k.startsWith('split')));
  S.rock = S.rock.map(o => shade(o, 0, 0, 1)); S.pebble = S.pebble.map(o => shade(o, 0, 0, 1)); UP = 1;
  // 정예 호위함: 금빛 장갑 전투함(날개 포대 2, 중앙 코어)
  const elite = (hurt) => [0, 1].map(f => sprite(70, 52, x => {
    const acc = hurt ? C.rd : C.ye;
    for (const s2 of [-1, 1]) { poly(x, [s2 * 10, -8, s2 * 32, -2, s2 * 33, 10, s2 * 22, 16, s2 * 10, 10]); x.fillStyle = (() => { const g = x.createLinearGradient(0, -8, 0, 16); g.addColorStop(0, '#5a4512'); g.addColorStop(1, '#140e02'); return g; })(); x.fill(); glowStroke(x, acc, 0.8, 4);
      x.fillStyle = '#0a0700'; x.fillRect(s2 * 26 - 3, 10, 6, 9); x.strokeStyle = acc; x.lineWidth = 1; x.strokeRect(s2 * 26 - 3, 10, 6, 9); }
    poly(x, [0, 22, 12, 6, 10, -14, 0, -22, -10, -14, -12, 6]); const g = x.createLinearGradient(-12, -22, 12, 22); g.addColorStop(0, '#8a6a1c'); g.addColorStop(.5, '#3a2a08'); g.addColorStop(1, '#0e0900'); x.fillStyle = g; x.fill(); glowStroke(x, acc, 1.1, 7);
    x.strokeStyle = '#ffffff22'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, -20); x.lineTo(0, 18); x.moveTo(-9, -6); x.lineTo(9, -6); x.stroke();
    x.shadowColor = C.pk; x.shadowBlur = 12; x.fillStyle = f ? '#fff' : C.pk; x.beginPath(); x.arc(0, 2, 5, 0, TAU); x.fill(); x.shadowBlur = 0;
    if (hurt) { x.strokeStyle = '#ffd0d0'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(-6, -12); x.lineTo(-2, -4); x.lineTo(-7, 4); x.moveTo(20, 0); x.lineTo(26, 8); x.stroke(); }
  }));
  S.elite = elite(false).map(o => shade(o, C.cy, 1)); S.elite1 = elite(true).map(o => shade(o, C.cy, 1));
  // ---- 모선: 세밀 묘사(금속 그라데이션·패널선·리벳·조명). 포탑·눈·엔진 불꽃·궤도 링은 draw에서 실시간 ----
  const lin = (x, x0, y0, x1, y1, stops) => { const g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
  const rad = (x, cx, cy, r, stops) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
  const rivet = (x, px, py, col) => { x.fillStyle = col; x.beginPath(); x.arc(px, py, 1.1, 0, TAU); x.fill(); };
  const lamp = (x, px, py, col, r) => { x.shadowColor = col; x.shadowBlur = 6; x.fillStyle = col; x.beginPath(); x.arc(px, py, r || 1.8, 0, TAU); x.fill(); x.shadowBlur = 0; };
  const cracks = (x, list) => { x.strokeStyle = '#ffd0d0'; x.lineWidth = 1.2; x.shadowColor = C.rd; x.shadowBlur = 6; x.beginPath(); for (const c of list) { x.moveTo(c[0], c[1]); for (let i = 2; i < c.length; i += 2) x.lineTo(c[i], c[i + 1]); } x.stroke(); x.shadowBlur = 0; };
  const scorch = (x, px, py, r) => { x.fillStyle = rad(x, px, py, r, ['#000000aa', '#00000000']); x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); };
  // 모선 1: 마더 헥스
  const hexBoss = (rage) => sprite(170, 150, x => {
    const acc = rage ? C.rd : C.pu;
    for (const s of [-1, 1]) { // 날개 포드
      poly(x, [s * 44, -16, s * 70, -34, s * 78, -8, s * 70, 24, s * 46, 18]); x.fillStyle = lin(x, s * 44, -30, s * 78, 20, ['#2d1450', '#0c0420']); x.fill(); glowStroke(x, acc, 2, 8);
      x.beginPath(); x.moveTo(s * 50, -14); x.lineTo(s * 70, -28); x.moveTo(s * 50, -2); x.lineTo(s * 76, -8); x.moveTo(s * 50, 10); x.lineTo(s * 70, 16); x.strokeStyle = acc + '77'; x.lineWidth = 1; x.stroke();
      x.fillStyle = '#050210'; x.fillRect(s * 62 - 5, 14, 10, 12); x.strokeStyle = C.cy; x.lineWidth = 1; x.strokeRect(s * 62 - 5, 14, 10, 12); lamp(x, s * 62, 22, C.cy, 2.4);
      lamp(x, s * 72, -32, rage ? C.rd : C.pk, 2); for (const [rx, ry] of [[56, -18], [64, -6], [58, 8]]) rivet(x, s * rx, ry, '#ffffff55');
    }
    poly(x, hexPts(52, 44)); x.fillStyle = rad(x, -12, -14, 70, ['#4a2378', '#1a0a33', '#07020f']); x.fill(); glowStroke(x, acc, 3, 14);
    poly(x, hexPts(40, 34)); x.strokeStyle = acc + 'aa'; x.lineWidth = 1.3; x.stroke();
    const o = hexPts(40, 34), i2 = hexPts(26, 22), o2 = hexPts(52, 44);
    x.beginPath(); for (let i = 0; i < 12; i += 2) { x.moveTo(i2[i], i2[i + 1]); x.lineTo(o[i], o[i + 1]); x.moveTo(o[i], o[i + 1]); x.lineTo(o2[i], o2[i + 1]); } x.strokeStyle = acc + '66'; x.lineWidth = 1; x.stroke();
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; rivet(x, Math.cos(a) * 46, Math.sin(a) * 39, '#ffffff44'); }
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU; x.save(); x.translate(Math.cos(a) * 33, Math.sin(a) * 28); x.rotate(a + Math.PI / 2); x.fillStyle = '#ffffff10'; x.fillRect(-7, -2.5, 14, 5); x.strokeStyle = acc + '55'; x.strokeRect(-7, -2.5, 14, 5); x.restore(); }
    poly(x, i2); x.fillStyle = '#0b0316'; x.fill(); glowStroke(x, C.pk, 1.6, 10);
    for (let k = -3; k <= 3; k++) lamp(x, k * 6, -36, k % 2 ? C.ye : '#fff6', 1.1);
    x.beginPath(); x.moveTo(-10, -42); x.lineTo(-16, -60); x.moveTo(10, -42); x.lineTo(16, -60); x.moveTo(0, -44); x.lineTo(0, -66); x.strokeStyle = acc; x.lineWidth = 1.4; x.stroke(); lamp(x, -16, -60, C.pk); lamp(x, 16, -60, C.pk); lamp(x, 0, -66, C.ye);
    for (const s of [-1, 1]) { x.fillStyle = lin(x, 0, 34, 0, 52, ['#2d1450', '#0c0420']); x.fillRect(s * 14 - 5, 34, 10, 16); x.strokeStyle = C.cy; x.lineWidth = 1; x.strokeRect(s * 14 - 5, 34, 10, 16); lamp(x, s * 14, 50, C.cy, 2); }
    if (rage) { scorch(x, -22, -12, 16); scorch(x, 26, 18, 14); cracks(x, [[-30, -26, -18, -14, -24, -2, -14, 6], [34, 6, 22, 14, 28, 26], [6, -40, 10, -30, 2, -24]]); }
  });
  S.boss0 = [hexBoss(false), hexBoss(true)].map(o => shade(o, C.cy, 0, 1));
  // 모선 2: 트윈 캐논(가로로 긴 전함). 포신은 실시간으로 플레이어를 조준.
  const twin = (rage) => sprite(210, 110, x => {
    const acc = rage ? C.rd : C.cy, hull = [-92, -8, -72, -30, -30, -36, 30, -36, 72, -30, 92, -8, 78, 16, 40, 26, -40, 26, -78, 16];
    for (const s of [-1, 1]) { x.fillStyle = '#071a2b'; x.fillRect(s * 34 - 7, -46, 14, 12); x.strokeStyle = acc; x.lineWidth = 1; x.strokeRect(s * 34 - 7, -46, 14, 12); x.fillStyle = '#ffffff22'; x.fillRect(s * 34 - 5, -44, 10, 2); }
    poly(x, hull); x.fillStyle = lin(x, 0, -36, 0, 26, ['#1a4a6e', '#0b2840', '#030c16']); x.fill(); glowStroke(x, acc, 3, 14);
    x.save(); poly(x, hull); x.clip(); x.strokeStyle = '#ffffff10'; x.lineWidth = 1; x.beginPath(); for (let i = -90; i <= 90; i += 12) { x.moveTo(i, -40); x.lineTo(i, 30); } x.stroke();
    x.fillStyle = '#ffffff0c'; x.fillRect(-92, -6, 184, 6); x.restore();
    x.beginPath(); x.moveTo(-72, -30); x.lineTo(-84, -8); x.lineTo(-70, 14); x.moveTo(72, -30); x.lineTo(84, -8); x.lineTo(70, 14); x.strokeStyle = acc + '88'; x.lineWidth = 1.2; x.stroke();
    for (let i = -80; i <= 80; i += 16) rivet(x, i, 20, '#ffffff40');
    poly(x, [-20, -36, -14, -54, 14, -54, 20, -36]); x.fillStyle = lin(x, 0, -54, 0, -36, ['#24597f', '#0b2840']); x.fill(); glowStroke(x, acc, 1.6, 8);
    for (let k = -2; k <= 2; k++) { x.fillStyle = C.ye; x.fillRect(k * 5 - 1.5, -48, 3, 3); }
    x.beginPath(); x.moveTo(0, -54); x.lineTo(0, -64); x.strokeStyle = acc; x.lineWidth = 1.2; x.stroke(); lamp(x, 0, -64, C.rd);
    for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 54, 6, 16, 0, TAU); x.fillStyle = rad(x, s * 54 - 4, 2, 18, ['#2b6a94', '#0b2840']); x.fill(); glowStroke(x, rage ? C.or : C.ye, 2, 8); x.beginPath(); x.arc(s * 54, 6, 10, 0, TAU); x.strokeStyle = '#ffffff30'; x.lineWidth = 1; x.stroke(); }
    poly(x, [-24, 26, 0, 42, 24, 26]); x.fillStyle = '#0b2840'; x.fill(); glowStroke(x, C.pk, 2, 8); lamp(x, 0, 34, C.pk, 2.5);
    lamp(x, -90, -8, C.rd, 2.2); lamp(x, 90, -8, C.gr, 2.2); lamp(x, -60, -26, C.ye, 1.3); lamp(x, 60, -26, C.ye, 1.3);
    if (rage) { scorch(x, -40, -14, 16); scorch(x, 30, 8, 14); cracks(x, [[-50, -26, -38, -12, -44, 2, -34, 12], [20, -30, 30, -16, 22, -6], [64, -4, 74, 8]]); }
  });
  S.boss1 = [twin(false), twin(true)].map(o => shade(o, C.pk, 0, 1));
  // 모선 3: 오비트 코어(입체 구체 + 적도 띠 + 눈). 고리·눈동자·방패는 실시간.
  const orbit = (rage) => sprite(110, 110, x => {
    const acc = rage ? C.rd : C.gr;
    x.beginPath(); x.arc(0, 0, 38, 0, TAU); x.fillStyle = rad(x, -13, -14, 56, rage ? ['#ff9a8a', '#7a1a20', '#20050a', '#050102'] : ['#8affc4', '#1a7a4a', '#06301c', '#010a05']); x.fill(); glowStroke(x, acc, 2.5, 14);
    x.save(); x.beginPath(); x.arc(0, 0, 38, 0, TAU); x.clip(); x.strokeStyle = '#ffffff1c'; x.lineWidth = 1;
    for (const k of [-26, -14, 14, 26]) { x.beginPath(); x.ellipse(0, k, Math.sqrt(38 * 38 - k * k), 4, 0, 0, TAU); x.stroke(); }
    for (const r of [12, 26]) { x.beginPath(); x.ellipse(0, 0, r, 38, 0, 0, TAU); x.stroke(); }
    x.strokeStyle = (rage ? C.or : C.ye) + 'cc'; x.lineWidth = 4; x.beginPath(); x.ellipse(0, 0, 38, 7, 0, 0, TAU); x.stroke();
    x.strokeStyle = '#00000066'; x.lineWidth = 1.5; for (let i = -32; i <= 32; i += 8) { x.beginPath(); x.moveTo(i, -5); x.lineTo(i, 5); x.stroke(); }
    x.fillStyle = rad(x, 22, 24, 40, ['#00000000', '#000000aa']); x.fillRect(-40, -40, 80, 80); x.restore();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; x.save(); x.translate(Math.cos(a) * 30, Math.sin(a) * 30); x.rotate(a); x.fillStyle = '#00000080'; x.fillRect(-2, -4, 4, 8); x.fillStyle = acc + 'aa'; x.fillRect(-1, -3, 2, 6); x.restore(); }
    x.beginPath(); x.arc(0, 0, 15, 0, TAU); x.fillStyle = '#020a05'; x.fill(); glowStroke(x, rage ? C.or : C.ye, 2, 10);
    x.beginPath(); x.arc(0, 0, 11, 0, TAU); x.strokeStyle = '#ffffff22'; x.lineWidth = 1; x.stroke();
    if (rage) cracks(x, [[-28, -18, -16, -8, -20, 4], [20, -26, 12, -16, 22, -10], [10, 22, 18, 30]]);
  });
  S.boss2 = [orbit(false), orbit(true)].map(o => shade(o, C.cy, 0, 1));
  // 바퀴마다 색이 바뀐 변종(같은 모양 재사용 티 줄이기): 'hue' 합성으로 색만 돌림
  const tint = (o, col) => { const c = document.createElement('canvas'); c.width = o.c.width; c.height = o.c.height; const t = c.getContext('2d'); t.drawImage(o.c, 0, 0); t.globalCompositeOperation = 'hue'; t.fillStyle = col; t.fillRect(0, 0, c.width, c.height); t.globalCompositeOperation = 'destination-in'; t.drawImage(o.c, 0, 0); return { c, w: o.w, h: o.h, sh: o.sh }; };
  S.bossT = [0, 1, 2].map(k => [['#ff7a1a', '#ff7a1a'], ['#1ad8ff', '#1ad8ff'], ['#ff2ad0', '#ff2ad0']].map(([a]) => S['boss' + k].map(o => tint(o, a))));
  S.orb = sprite(28, 28, x => { poly(x, hexPts(10, 10)); x.fillStyle = rad(x, -3, -3, 14, ['#5cf2a6', '#0b5a35', '#021008']); x.fill(); glowStroke(x, C.gr, 1.8, 8); poly(x, hexPts(5, 5)); x.strokeStyle = '#ffffff55'; x.lineWidth = 1; x.stroke(); lamp(x, 0, 0, '#fff', 1.6); });
  S.tierC = ['#ff7a1a', '#1ad8ff', '#ff2ad0']; S.orbT = S.tierC.map(c => tint(S.orb, c));
  S.iris = sprite(30, 30, x => { x.beginPath(); x.arc(0, 0, 9, 0, TAU); x.fillStyle = rad(x, 0, 0, 9, ['#fff', C.pk, '#5a0730']); x.fill(); x.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); x.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); } x.strokeStyle = '#ffffff55'; x.lineWidth = .8; x.stroke(); x.fillStyle = '#05000a'; x.beginPath(); x.arc(0, 0, 3.2, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-2.5, -2.5, 1.4, 0, TAU); x.fill(); });
  S.bossRing = sprite(170, 170, x => { x.setLineDash([10, 8]); x.beginPath(); x.arc(0, 0, 74, 0, TAU); glowStroke(x, C.pu + 'aa', 2, 6); x.setLineDash([]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.beginPath(); x.moveTo(Math.cos(a) * 70, Math.sin(a) * 70); x.lineTo(Math.cos(a) * 78, Math.sin(a) * 78); x.strokeStyle = C.pu; x.lineWidth = 2; x.stroke(); } });
  setShip(S, skinCol(), skinDes());
  UP = 1.4; S.pod = shade(sprite(18, 18, x => { poly(x, [0, -7, 6, 4, 0, 2, -6, 4]); body(x, C.cy, 7); glowStroke(x, C.cy, 1.4, 6); glass(x, 0, -1, 1.6, 2, C.pk); }), C.pk); UP = 1;
  // 기본탄: 굵은 방울 머리(지름 5) + 뒤로 가늘어지는 꼬리(길이 18). 바깥 부채꼴 줄은 작고 옅은 방울
  const drop = (L, R, col, a) => sprite(22, L + 12, x => {
    const top = -L / 2 + R; x.globalAlpha = a;
    const g = x.createLinearGradient(0, top, 0, L / 2); g.addColorStop(0, col); g.addColorStop(1, col + '00');
    x.shadowColor = col; x.shadowBlur = 8; x.fillStyle = g; x.beginPath(); x.moveTo(-R, top); x.arc(0, top, R, Math.PI, 0); x.lineTo(R * .35, L / 2); x.lineTo(-R * .35, L / 2); x.closePath(); x.fill(); x.shadowBlur = 0;
    const w = x.createLinearGradient(0, top - R, 0, L * .3); w.addColorStop(0, '#ffffff'); w.addColorStop(1, '#ffffff00'); x.fillStyle = w; x.beginPath(); x.moveTo(-R * .5, top); x.arc(0, top, R * .5, Math.PI, 0); x.lineTo(R * .15, L * .3); x.lineTo(-R * .15, L * .3); x.closePath(); x.fill();
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(0, top, R * .55, 0, TAU); x.fill();
  });
  S.pb = drop(22, 3.6, '#5ff0ff', 1); S.pbs = drop(17, 2.6, '#8ff5ff', .95); S.pbb = drop(26, 4.6, '#7ff8ff', 1); // 피해 2 이상(4단계 가운데)은 더 굵게
  S.lz = sprite(14, 44, x => { const g = x.createLinearGradient(0, -20, 0, 20); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#7ff3ff'); g.addColorStop(1, '#22d3ee00'); x.shadowColor = C.cy; x.shadowBlur = 12; x.fillStyle = g; x.fillRect(-2.6, -20, 5.2, 40); x.shadowBlur = 0; x.fillStyle = '#ffffffee'; x.fillRect(-1, -19, 2, 30); });
  S.ms = sprite(14, 20, x => { poly(x, [0, -7, 3, -2, 3, 6, -3, 6, -3, -2]); x.fillStyle = '#062616'; x.fill(); glowStroke(x, C.gr, 1.5, 6); x.fillStyle = C.or; x.fillRect(-1.5, 6, 3, 3); });
  // r4: 적탄은 해파리·분홍 몸 위에서도 보이게 검은 외곽 2px + 흰 핵 r2(빛 번짐은 외곽 밖으로)
  S.eb = sprite(20, 20, x => { x.shadowColor = C.rd; x.shadowBlur = 9; x.fillStyle = '#ff3b4f'; x.beginPath(); x.arc(0, 0, 4.8, 0, TAU); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#000'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 5.8, 0, TAU); x.stroke(); x.strokeStyle = '#ffb3bd'; x.lineWidth = .8; x.beginPath(); x.arc(0, 0, 4.3, 0, TAU); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 2, 0, TAU); x.fill(); });
  S.eb2 = sprite(18, 18, x => { x.shadowColor = C.or; x.shadowBlur = 8; x.fillStyle = C.or; x.beginPath(); x.arc(0, 0, 4.2, 0, TAU); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#000'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 5.2, 0, TAU); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 2, 0, TAU); x.fill(); });
  S.cap = {}; for (const k in CAPS) { const [col, t] = CAPS[k]; S.cap[k] = sprite(26, 20, x => { x.beginPath(); x.roundRect ? x.roundRect(-10, -7, 20, 14, 5) : x.rect(-10, -7, 20, 14); x.fillStyle = '#000'; x.fill(); glowStroke(x, col, 2); x.fillStyle = '#fff'; x.font = "bold 10px " + FONT_N; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0.5, 1); }); }
  S.dot = {}; for (const k in C) S.dot[k] = dot(C[k], 8);
  S.flame = dot(C.or, 7);
  // 폭발 재료(미리 그림): 불덩이·연기·파편
  S.fire = sprite(32, 32, x => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 16); g.addColorStop(0, '#fffbe0'); g.addColorStop(.2, '#ffd23f'); g.addColorStop(.45, '#ff7a1a'); g.addColorStop(.75, '#c81e1ea0'); g.addColorStop(1, '#5a050000'); x.fillStyle = g; x.fillRect(-16, -16, 32, 32); });
  S.smoke = sprite(32, 32, x => { const g = x.createRadialGradient(-3, -3, 0, 0, 0, 16); g.addColorStop(0, '#8a8798'); g.addColorStop(.5, '#4a4658aa'); g.addColorStop(1, '#2a263800'); x.fillStyle = g; x.fillRect(-16, -16, 32, 32); });
  // r4: 먼 잔해(바위·철판 조각) 4종 — 웨이브 사이 빈 우주에 밀도를 채우는 느린 시차 층(어둡게, 적·탄보다 눈에 덜 띄게)
  S.junk = [0, 1, 2, 3].map(k => Array.from({ length: JR }, (_, f) => sprite(22, 22, x => { x.rotate(f / JR * TAU); const r = rnd(91 + k * 13), n = 6 + k, pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, d = (k % 2 ? 6 : 8) * (.65 + r() * .45); pts.push(Math.cos(a) * d * (k === 3 ? 1.5 : 1), Math.sin(a) * d * (k === 3 ? .55 : 1)); }
    poly(x, pts); const g = x.createLinearGradient(-8, -8, 8, 8); g.addColorStop(0, k % 2 ? '#8a93b8' : '#9a8a7a'); g.addColorStop(.5, k % 2 ? '#3c4566' : '#4a3d36'); g.addColorStop(1, '#0c0a14'); x.fillStyle = g; x.fill(); x.strokeStyle = '#ffffff30'; x.lineWidth = .7; x.stroke();
    x.fillStyle = '#00000055'; x.beginPath(); x.arc(2, 1.5, 2.2, 0, TAU); x.fill(); if (k === 3) { x.fillStyle = '#ffffff22'; x.fillRect(-9, -.6, 18, 1.2); } })));
  S.deb = {}; for (const k in C) S.deb[k] = sprite(7, 5, x => { const g = x.createLinearGradient(-3, -2, 3, 2); g.addColorStop(0, '#fff'); g.addColorStop(.4, C[k]); g.addColorStop(1, mixc(C[k], '#000000', .6)); x.fillStyle = g; x.fillRect(-3, -1.8, 6, 3.6); });
  // 배경 성운 색 6종(단계마다 바뀜): 보라·청록 / 주황·자홍 / 청·녹 / 청록·분홍 / 금·보라 / 진홍·남색
  S.nebs = [[['#5b1aa866', '#0e6a8a55', '#a81a6a50', '#2a1a8a55']], [['#a8401a60', '#8a0e5a55', '#c8781a4a', '#5a1a2a55']], [['#1a4aa866', '#0e8a5a55', '#1a6aa850', '#1a8a7a4a']], [['#0e8a8a60', '#a81a7a50', '#1a5aa850', '#6a1a9a4a']], [['#a8801a55', '#5a1aa860', '#c8501a40', '#3a1a7a55']], [['#a81a3a60', '#1a2aa860', '#7a1a5a50', '#1a4a9a4a']]].map(([cols]) => {
    const neb = document.createElement('canvas'); neb.width = W; neb.height = H; const n = neb.getContext('2d');
    n.fillStyle = '#04020d'; n.fillRect(0, 0, W, H);
    const blobs = [[60, 120, 160], [300, 330, 190], [140, 520, 170], [330, 40, 120]];
    blobs.forEach(([bx, by, r], bi) => { for (const oy of [-H, 0, H]) { const g = n.createRadialGradient(bx, by + oy, 0, bx, by + oy, r); g.addColorStop(0, cols[bi]); g.addColorStop(1, '#00000000'); n.fillStyle = g; n.fillRect(0, 0, W, H); } });
    n.strokeStyle = '#ffffff08'; n.lineWidth = 1; for (let gx = 0; gx <= W; gx += 40) { n.beginPath(); n.moveTo(gx, 0); n.lineTo(gx, H); n.stroke(); } for (let gy = 0; gy < H; gy += 40) { n.beginPath(); n.moveTo(0, gy); n.lineTo(W, gy); n.stroke(); }
    return neb;
  });
  S.neb = S.nebs[0];
  return S;
}
// 캡슐: P 화력, L 레이저(관통), M 유도 미사일, S 보호막, B 필살기 +1, O 보조기
const CAPS = { P: [C.ye, 'P'], L: [C.pk, 'L'], M: [C.gr, 'M'], S: [C.cy, 'S'], B: [C.or, 'B'], O: [C.pu, 'O'] };
function spr(x, s, px, py, rot, sc, alpha) {
  const w = s.w * (sc || 1), h = s.h * (sc || 1);
  if (s.sh && alpha === undefined && x.globalCompositeOperation === 'source-over') { const k = (sc || 1), d = s.sh; x.globalAlpha = .7; spr(x, d, px + 3 * k, py + 8 * k, rot, sc); x.globalAlpha = 1; } // 배경에서 띄우는 그림자
  if (alpha !== undefined) x.globalAlpha = alpha;
  if (rot) { x.save(); x.translate(px, py); x.rotate(rot); x.drawImage(s.c, -w / 2, -h / 2, w, h); x.restore(); }
  else x.drawImage(s.c, px - w / 2, py - h / 2, w, h);
  if (alpha !== undefined) x.globalAlpha = 1;
}

/* ---------- 경로(베지어 곡선을 미리 점으로) ---------- */
function mkPath(segs) {
  const pts = [segs[0][0]];
  for (const [a, b, c, d] of segs) for (let i = 1; i <= 18; i++) {
    const t = i / 18, u = 1 - t;
    pts.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]);
  }
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, L, len: L[L.length - 1] };
}
function pathAt(p, e) {
  const d = e.d; if (d >= p.len) { const q = p.pts[p.pts.length - 1]; e.x = q[0]; e.y = q[1]; return true; }
  while (e.pi < p.L.length - 2 && p.L[e.pi + 1] < d) e.pi++;
  const a = p.pts[e.pi], b = p.pts[e.pi + 1], f = (d - p.L[e.pi]) / ((p.L[e.pi + 1] - p.L[e.pi]) || 1);
  e.x = a[0] + (b[0] - a[0]) * f; e.y = a[1] + (b[1] - a[1]) * f; return false;
}
const M = (m, x, y) => [W / 2 + m * (x - W / 2), y];
// 입장 경로: 전부 화면 위에서 내려온다(BK 11/13). 앞의 2개는 초반용 완만한 길.
const ENTRY = [
  /* S자 폭포 */ m => mkPath([[M(m, 90, -30), M(m, 90, 120), M(m, 300, 140), M(m, 270, 260)], [M(m, 270, 260), M(m, 240, 330), M(m, 120, 300), M(m, 150, 220)]]),
  /* 중앙 분수 */ m => mkPath([[M(m, 180, -30), M(m, 180, 200), M(m, 330, 220), M(m, 300, 120)], [M(m, 300, 120), M(m, 280, 60), M(m, 200, 90), M(m, 200, 160)]]),
  /* 회오리 */ m => mkPath([[M(m, 60, -30), M(m, 60, 200), M(m, 300, 260), M(m, 260, 150)], [M(m, 260, 150), M(m, 230, 80), M(m, 140, 130), M(m, 170, 200)]]),
  /* 교차 */ m => mkPath([[M(m, 300, -30), M(m, 250, 150), M(m, 80, 250), M(m, 70, 300)], [M(m, 70, 300), M(m, 60, 360), M(m, 200, 380), M(m, 200, 260)]]),
  /* 지그재그 */ m => mkPath([[M(m, 40, -30), M(m, 40, 60), M(m, 320, 60), M(m, 320, 140)], [M(m, 320, 140), M(m, 320, 220), M(m, 60, 200), M(m, 60, 280)], [M(m, 60, 280), M(m, 60, 340), M(m, 200, 330), M(m, 180, 250)]]),
  /* 나선 */ m => mkPath([[M(m, 180, -30), M(m, 180, 80), M(m, 320, 120), M(m, 260, 220)], [M(m, 260, 220), M(m, 180, 300), M(m, 80, 220), M(m, 130, 150)], [M(m, 130, 150), M(m, 170, 100), M(m, 230, 160), M(m, 190, 200)]]),
];
const LAYOUTS = ['grid', 'v', 'arc', 'wave'];

/* ---------- 배경 천체(은하·성운·행성): 미리 그려 두고 가끔 천천히 지나가게. 화면 연출만, 판정·순위와 무관 ---------- */
let BG = null; const BGS = 1.6;
function bgCanvas(w, h, fn) { const c = document.createElement('canvas'); c.width = Math.ceil(w * BGS); c.height = Math.ceil(h * BGS); const x = c.getContext('2d'); x.scale(BGS, BGS); x.translate(w / 2, h / 2); fn(x, w, h); return { c, w, h }; }
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function glowDot(x, px, py, r, col, a) { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); x.globalAlpha = 1; }
function buildBg() {
  const B = [];
  // 1) 나선 은하
  for (const [c1, c2, seed] of [['#9fd8ff', '#ff7ad9', 7], ['#ffd9a0', '#b48cff', 19]]) B.push(bgCanvas(230, 230, (x) => {
    const r = rnd(seed); x.globalCompositeOperation = 'lighter';
    glowDot(x, 0, 0, 70, '#ffffff', .35); glowDot(x, 0, 0, 30, '#fff6e0', .9);
    for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 520; i++) {
      const t = i / 520, a = arm / 3 * TAU + t * 4.2, rr = 8 + t * 100, sc = (1 - t) * 10 + 4;
      const px = Math.cos(a) * rr + (r() - .5) * sc * 2, py = (Math.sin(a) * rr + (r() - .5) * sc * 2) * .55;
      const col = r() < .5 ? c1 : r() < .5 ? c2 : '#ffffff'; x.globalAlpha = .25 + r() * .6 * (1 - t * .6); x.fillStyle = col; const z = r() < .08 ? 1.8 : .9; x.fillRect(px, py, z, z);
      if (i % 9 === 0) glowDot(x, px, py, 9 + r() * 10, col, .08);
    }
    x.globalAlpha = 1;
  }));
  // 2) 고리 행성
  B.push(bgCanvas(220, 150, (x) => {
    const ring = (back) => { x.save(); x.rotate(-.28); x.beginPath(); x.ellipse(0, 0, 100, 24, 0, back ? Math.PI : 0, back ? TAU : Math.PI); x.strokeStyle = '#ffd9a0aa'; x.lineWidth = 7; x.stroke(); x.strokeStyle = '#ffffff55'; x.lineWidth = 2; x.beginPath(); x.ellipse(0, 0, 88, 20, 0, back ? Math.PI : 0, back ? TAU : Math.PI); x.stroke(); x.restore(); };
    ring(true);
    x.save(); x.beginPath(); x.arc(0, 0, 46, 0, TAU); x.clip();
    const g = x.createLinearGradient(0, -46, 0, 46); ['#ffcf8a', '#d9874a', '#f2b070', '#a8562e', '#e8a060', '#7a3a1e'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c)); x.fillStyle = g; x.fillRect(-50, -50, 100, 100);
    for (let i = -40; i < 46; i += 9) { x.fillStyle = i % 2 ? '#ffffff14' : '#00000018'; x.fillRect(-50, i, 100, 4); }
    const s = x.createRadialGradient(-18, -18, 6, 0, 0, 62); s.addColorStop(0, '#ffffff33'); s.addColorStop(.5, '#00000000'); s.addColorStop(1, '#000000d0'); x.fillStyle = s; x.fillRect(-50, -50, 100, 100); x.restore();
    ring(false);
  }));
  // 3) 청색 가스 행성 + 위성
  B.push(bgCanvas(150, 150, (x) => {
    x.save(); x.beginPath(); x.arc(0, 0, 52, 0, TAU); x.clip();
    const g = x.createLinearGradient(-52, -52, 52, 52); ['#7fe3ff', '#2a7bd6', '#1b3f9a', '#3aa0e0', '#0c1f5a'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c)); x.fillStyle = g; x.fillRect(-55, -55, 110, 110);
    x.globalAlpha = .25; for (let i = -50; i < 52; i += 7) { x.fillStyle = (i / 7) % 2 ? '#ffffff' : '#001040'; x.beginPath(); x.ellipse(0, i, 60, 2.5, .15, 0, TAU); x.fill(); } x.globalAlpha = 1;
    const s = x.createRadialGradient(-20, -20, 8, 0, 0, 70); s.addColorStop(0, '#ffffff40'); s.addColorStop(.55, '#00000000'); s.addColorStop(1, '#000010e0'); x.fillStyle = s; x.fillRect(-55, -55, 110, 110); x.restore();
    glowDot(x, 0, 0, 70, '#5ab8ff', .25);
    x.beginPath(); x.arc(58, -48, 7, 0, TAU); x.fillStyle = '#c9d4e8'; x.fill(); x.beginPath(); x.arc(60, -46, 7, 0, TAU); x.fillStyle = '#00000088'; x.fill();
  }));
  // 4) 성운 구름(분홍·보라·청록)
  for (const [pal, seed] of [[['#ff4fa8', '#9b5cff', '#3fd8ff'], 3], [['#ff8a3d', '#ff3d6e', '#ffd23f'], 11]]) B.push(bgCanvas(300, 240, (x) => {
    const r = rnd(seed); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) { const a = r() * TAU, d = Math.pow(r(), .7) * 100; glowDot(x, Math.cos(a) * d * 1.2, Math.sin(a) * d * .8, 20 + r() * 50, pal[i % 3], .05 + r() * .07); }
    for (let i = 0; i < 90; i++) { const a = r() * TAU, d = r() * 110; x.globalAlpha = .4 + r() * .6; x.fillStyle = '#fff'; x.fillRect(Math.cos(a) * d * 1.2, Math.sin(a) * d * .8, 1, 1); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 6; i++) glowDot(x, (r() - .5) * 180, (r() - .5) * 120, 18 + r() * 24, '#000000', .35);
  }));
  // 5) 측면 은하(먼지띠)
  B.push(bgCanvas(220, 80, (x) => {
    x.save(); x.rotate(.18); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) { const t = i / 13 - .5; glowDot(x, t * 170, 0, 30 - Math.abs(t) * 30, '#cfe0ff', .18); }
    glowDot(x, 0, 0, 34, '#fff3d8', .6); x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#05030c99'; x.beginPath(); x.ellipse(0, 1.5, 90, 2.2, 0, 0, TAU); x.fill(); x.restore();
  }));
  // 6) 성단
  B.push(bgCanvas(140, 140, (x) => {
    const r = rnd(29); x.globalCompositeOperation = 'lighter'; glowDot(x, 0, 0, 60, '#9fc8ff', .2);
    for (let i = 0; i < 260; i++) { const a = r() * TAU, d = Math.pow(r(), 2) * 60, px = Math.cos(a) * d, py = Math.sin(a) * d; x.globalAlpha = .5 + r() * .5; x.fillStyle = r() < .2 ? '#ffd9a0' : '#e8f2ff'; x.fillRect(px, py, 1, 1); if (r() < .06) glowDot(x, px, py, 5, '#ffffff', .5); }
    x.globalAlpha = 1;
  }));
  return B;
}
function bgSpawn(first) {
  if (SP && SP.pond) { if (!SP.pond.ok) return; if (first) for (let i = 0; i < 4; i++) pondSpawn(i); else pondSpawn(); return; }
  if (SP && SP.scn) return sceneSpawn(first);
  if (!BG) return; const k = Math.floor(Math.random() * BG.length), b = BG[k], sc = .42 + Math.random() * .25;
  G.bgo.push({ b, x: 40 + Math.random() * (W - 80), y: first ? 120 + Math.random() * 200 : -b.h * sc / 2 - 10, v: 7 + Math.random() * 9, sc, a: .3 + Math.random() * .15, rot: (Math.random() - .5) * .6, k });
}
function bgStep(dt) {
  const pd = SP && SP.pond, sn = SP && SP.scn; G.bgT -= dt; if ((pd || sn) && G.bgT > 6) G.bgT = 3; if (G.bgT <= 0) { G.bgT = pd ? 2.6 + Math.random() * 2.2 : sn ? 4.5 + Math.random() * 3.5 : 13 + Math.random() * 10; if (G.bgo.length < (pd ? 6 : sn ? 4 : 2)) bgSpawn(false); }
  for (const o of G.bgo) { o.y += o.v * dt; if (o.vx) o.x += o.vx * dt; if (o.vr) o.rot += o.vr * dt; } G.bgo = G.bgo.filter(o => o.y - (o.fr || [o.b])[0].h * o.sc / 2 < H + 10 && !(o.vx > 0 && o.x > W + 80) && !(o.vx < 0 && o.x < -80));
}
function bgDraw() {
  if (SP.pond) { x.strokeStyle = '#bfe6ff'; x.lineWidth = 1; for (let i = 0; i < 4; i++) { const q = (G.t * .16 + i * .27) % 1, c = Math.floor(G.t * .16 + i * .27); x.globalAlpha = .16 * (1 - q); x.beginPath(); x.ellipse((i * 137 + c * 89) % W, (i * 211 + c * 157) % H + q * 10, 8 + q * 46, 5 + q * 30, 0, 0, TAU); x.stroke(); } } // 물결 동그라미
  for (const up of SP.pond ? [0, 1] : [2]) for (const o of G.bgo) { if (up < 2 && !o.fr !== !!up) continue; const b = o.fr ? o.fr[Math.floor(G.t * o.fs + o.fo) % o.fr.length] : o.b, w = b.w * o.sc, h = b.h * o.sc; x.globalAlpha = o.a; x.save(); x.translate(o.x, o.y); x.rotate(o.rot + (o.fr ? Math.sin(G.t * .7 + o.wb) * .14 : 0)); x.drawImage(b.c, -w / 2, -h / 2, w, h); x.restore(); }
  x.globalAlpha = 1; if (SP.scn && SCENE[SP.scn.th].over) { x.save(); SCENE[SP.scn.th].over(x, G.t); x.restore(); }
}

/* ---------- 소리(Web Audio로 합성) ---------- */
const A = { ctx: null, muted: false, next: 0, step: 0, lastShot: 0 };
try { A.muted = localStorage.getItem('sl_mute') === '1'; } catch (e) {}
function audioInit() {
  if (A.ctx) { if (A.ctx.state!=='running') A.ctx.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = A.ctx = new AC(); A.master = c.createGain(); A.master.gain.value = A.muted ? 0 : .5; A.master.connect(c.destination);
    A.sfx = c.createGain(); A.sfx.gain.value = .7; A.sfx.connect(A.master); A.mus = c.createGain(); A.mus.gain.value = .32; A.mus.connect(A.master);
    const b = A.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.next = c.currentTime + .1;
  } catch (e) { A.ctx = null; }
}
function tone(type, f0, f1, dur, vol, at, out) {
  const c = A.ctx; if (!c) return; const t = at || c.currentTime, o = c.createOscillator(), g = c.createGain();
  if (chip()) { type = type === 'sine' && f0 < 200 ? 'triangle' : 'square'; vol *= .5; }
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(out || A.sfx); o.start(t); o.stop(t + dur + .02);
}
function noise(dur, vol, freq, type, at, out) {
  const c = A.ctx; if (!c) return; const t = at || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = A.noise; f.type = type || 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out || A.sfx); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
}
const now = () => A.ctx && A.ctx.currentTime;
const SFX = {
  shot(k) { const c = A.ctx; if (!c || c.currentTime - A.lastShot < .09) return; A.lastShot = c.currentTime; if (k === 'L') tone('sawtooth', 2000, 1200, .05, .03); else if (k === 'M') noise(.08, .06, 2500, 'bandpass'); else tone('triangle', 1300, 600, .05, .05); },
  hit() { tone('square', 340, 220, .04, .04); },
  block() { tone('square', 900, 700, .03, .03); },
  kill(c) { noise(.28, .3, 1600); tone('sawtooth', 240, 60, .18, .05); if (c >= 3) { const f = 520 * Math.pow(2, Math.min(24, c) / 24); tone('square', f, f * 1.5, .06, .03); } },
  gem() { const c = A.ctx; if (!c || c.currentTime - (A.lastGem || 0) < .03) return; A.lastGem = c.currentTime; tone('triangle', 1600 + Math.random() * 600, 2400, .05, .025); },
  big() { noise(1.1, .5, 900); tone('sawtooth', 160, 30, 1, .12); },
  die() { noise(.9, .45, 1200); tone('sawtooth', 500, 40, .9, .1); },
  power() { const t = now(); [660, 880, 1320].forEach((f, i) => tone('square', f, f, .08, .06, t + i * .06)); },
  shield() { tone('sine', 300, 900, .3, .12); },
  life() { const t = now(); [523, 659, 784, 1046, 1318].forEach((f, i) => tone('square', f, f, .1, .06, t + i * .07)); },
  stage() { const t = now(); [392, 523, 659, 784].forEach((f, i) => tone('triangle', f, f, .16, .12, t + i * .1)); },
  warn() { const t = now(); for (let i = 0; i < 4; i++) tone('square', i % 2 ? 330 : 440, i % 2 ? 330 : 440, .18, .07, t + i * .2); },
  nova() { noise(1.4, .6, 600); tone('sine', 80, 30, 1.2, .3); const t = now(); [1046, 1318, 1568].forEach((f, i) => tone('triangle', f, f / 2, .5, .07, t + i * .05)); },
  beam() { tone('sawtooth', 120, 90, .7, .08); noise(.7, .12, 3000, 'highpass'); },
  charge() { tone('sine', 200, 800, .8, .05); },
};
const BASS = [45, 41, 48, 43], PAT = [0, 0, 12, 0, 0, 7, 12, 0];
function music(fast) {
  const c = A.ctx; if (!c || A.muted) return; const st = 60 / (fast ? 132 : 116) / 4;
  if (A.next < c.currentTime) A.next = c.currentTime + .05;
  while (A.next < c.currentTime + .25) {
    const s = A.step % 32, root = BASS[s >> 3] + (fast ? 2 : 0), n = root + PAT[s & 7], f = 440 * Math.pow(2, (n - 69) / 12), t = A.next;
    const o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 700;
    g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + st * .9); o.connect(fl); fl.connect(g); g.connect(A.mus); o.start(t); o.stop(t + st);
    if (s % 4 === 0) tone('sine', 130, 45, .14, .35, t, A.mus);
    if (s % 2 === 1) noise(.04, .05, 7000, 'highpass', t, A.mus);
    A.next += st; A.step++;
  }
}

/* ---------- 화면 ---------- */
const BOMB_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.2l2.4 5.6 5.2-3.1-1.8 5.8 5.6.9-4.7 3.3 3.5 4.7-5.7-.6.1 5.8L12 19.9l-4.6 3.7.1-5.8-5.7.6 3.5-4.7L.6 10.4l5.6-.9-1.8-5.8 5.2 3.1z" fill="#ff8a3d" stroke="#ffd23f" stroke-width="1.3" stroke-linejoin="round"/><circle cx="12" cy="12.4" r="3.9" fill="#fff3b8"/></svg>';
let hiDay = 0, ov, cv, x, hudBtns, bombBtn, panel, opts, G = null, raf = 0, paused = false, last = 0, lay = { s: 1, ox: 0, oy: 0, dpr: 1, cw: 0, ch: 0 };
let stars = [], dust = [], junk = []; const JR = 12; // f5: 먼 잔해는 회전 12프레임을 미리 그려 두고 drawImage만
function css() {
  const st = document.createElement('style');
  st.textContent = '.sl-ov{position:fixed;inset:0;z-index:9999;background:#02010a;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}.sl-ov canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'
    + '.sl-btns{position:absolute;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));display:flex;gap:10px;z-index:2}.sl-btns button::after{content:"";position:absolute;inset:-7px -6px -8px}.sl-btns button{position:relative;width:34px;height:34px;opacity:.72;border-radius:10px;border:1px solid #ffffff44;background:#0c0620cc;color:#fff;font-size:16px;cursor:pointer}.sl-btns .sl-z{width:auto;padding:0 9px;font:700 12px/1 system-ui,sans-serif;white-space:nowrap}.sl-btns [hidden]{display:none}'
    + '.sl-bomb{position:absolute;right:max(10px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));z-index:2;width:54px;height:54px;opacity:.62;transition:opacity .15s;border-radius:50%;border:2px solid #ff8a3d;background:#2a1203aa;color:#fff;font:800 12px/1.1 system-ui,sans-serif;padding:0;box-shadow:0 0 16px #ff8a3d88;cursor:pointer;touch-action:none}.sl-bomb svg{display:block;width:22px;height:22px;margin:0 auto 1px}.sl-bomb i{position:absolute;right:-6px;top:-6px;min-width:21px;height:21px;box-sizing:border-box;padding:0 4px;border-radius:11px;background:#ff8a3d;color:#1f0a00;font:900 14px/21px system-ui,sans-serif;text-align:center}.sl-bomb[disabled] i{background:#6b5648;color:#fff}.sl-bomb[disabled]{opacity:.35;box-shadow:none}'
    + '.sl-pn{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:3;background:#02010acc}.sl-pn>div{max-height:calc(100% - 12px);overflow-y:auto;box-sizing:border-box;width:min(320px,86vw);text-align:center;color:#fff;background:#0c0620;border:2px solid #ff3d9a;border-radius:16px;padding:20px 16px;box-shadow:0 0 30px #ff3d9a66}'
    + '.sl-pn h3{font-family:' + FONT_N + ';font-size:18px;color:#ffd23f;margin:4px 0 14px;text-shadow:0 0 12px #ffd23f}.sl-pn .sc{font-family:' + FONT_N + ';font-size:22px;color:#22d3ee;margin:6px 0;text-shadow:0 0 10px #22d3ee}.sl-pn p{margin:6px 0;font-size:14px;color:#cfc8ff}'
    + '.sl-pn button{display:block;width:100%;margin:8px 0 0;padding:12px;border-radius:12px;border:0;font-size:16px;font-weight:800;cursor:pointer}.sl-pn .p1{background:#ffd23f;color:#1a0f00;box-shadow:0 4px 0 #b8860b}.sl-pn .p2{background:#ff3d9a;color:#fff}.sl-pn .p3{background:#ffffff1a;color:#fff}.sl-pn .p4{background:#3ddc84;color:#04220f;box-shadow:0 4px 0 #15803d}.sl-pn .p5{font-size:12px;color:#ffd23f;margin:10px 0 0}';
  st.textContent += '@media (max-height:440px){.sl-pn>div{padding:10px 14px}.sl-pn h3{margin:2px 0 6px;font-size:16px}.sl-pn .sc{margin:2px 0;font-size:19px}.sl-pn p{margin:3px 0;font-size:13px}.sl-pn button{margin:5px 0 0;padding:8px;font-size:15px}.sl-pn .p5{margin:6px 0 0}}'; // 휴대폰 가로(높이 320~)에서도 결과 창 제목·단추가 다 보이게
  document.head.appendChild(st);
}
function mkDom() {
  css();
  ov = document.createElement('div'); ov.className = 'sl-ov'; ov.hidden = true;
  cv = document.createElement('canvas'); x = cv.getContext('2d', { alpha: false }); ov.appendChild(cv);
  hudBtns = document.createElement('div'); hudBtns.className = 'sl-btns';
  hudBtns.innerHTML = '<button type="button" data-k="z" class="sl-z"></button><button type="button" data-k="m" aria-label="소리"></button><button type="button" data-k="p" aria-label="일시정지">Ⅱ</button><button type="button" data-k="x" aria-label="나가기">✕</button>';
  ov.appendChild(hudBtns);
  bombBtn = document.createElement('button'); bombBtn.type = 'button'; bombBtn.className = 'sl-bomb'; bombBtn.setAttribute('aria-label', '필살기');
  ov.appendChild(bombBtn);
  bombBtn.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); audioInit(); if (paused) pause(false); else bomb(); });
  panel = document.createElement('div'); panel.className = 'sl-pn'; panel.hidden = true; ov.appendChild(panel);
  document.body.appendChild(ov);
  const mb = hudBtns.querySelector('[data-k=m]'); mb.textContent = A.muted ? '🔇' : '🔊';
  hudBtns.addEventListener('pointerdown', e => e.stopPropagation());
  hudBtns.onclick = e => {
    const k = e.target.dataset.k;
    if (k === 'm') { A.muted = !A.muted; mb.textContent = A.muted ? '🔇' : '🔊'; try { localStorage.setItem('sl_mute', A.muted ? '1' : '0'); } catch (er) {} if (A.master) A.master.gain.value = A.muted ? 0 : .5; }
    if (k === 'z') { // 화면 크기 바꾸기: 판 도중이면 저절로 멈춤(횟수에 안 들어감) → 누르면 3초 뒤 계속. 방향이 바뀌는 순간 억울하게 맞지 않게
      BIGV = !lay.rot; try { localStorage.setItem('sl_big', BIGV ? '1' : '0'); } catch (er) {}
      holdForTurn(); layout(); orient(); ptr = null; e.target.blur(); }
    if (k === 'p') pause(!paused);
    if (k === 'x') { if (G && G.mode === 'play' && G.lives <= 0) { gameOver(); close(); return; } if (G && G.mode === 'play' && !twoTap(e.target, '한 번 더 누르면 나가기 (지금 판은 끝나요)')) return; close(); }  // 마지막 격추 연출 중 ✕: 판은 이미 끝 → 결과(점수 제출)를 먼저 끝내고 닫음
  };
  panel.addEventListener('pointerdown', e => e.stopPropagation());
  addEventListener('resize', () => { if (ov.hidden) return; const was = lay.rot; layout(); if (lay.rot !== was) holdForTurn(); }); // 창 크기·기기 돌리기로 판 방향이 바뀌면 멈춤(횟수 제외)
  const relKeys = () => { for (const k in keys) keys[k] = 0; }; /* 창을 떠나면 keyup 이 안 오니 눌린 키를 뗌 */
  document.addEventListener('visibilitychange', () => { if (document.hidden) relKeys(); if (document.hidden && G && G.mode === 'play' && !paused) pause(true, true); });
  addEventListener('blur', () => { relKeys(); if (!ov.hidden && G && G.mode === 'play' && !paused && !DEBUG) pause(true, true); });
  input();
  for (let i = 0; i < 70; i++) stars.push({ x: Math.random(), y: Math.random(), l: i % 3 });
  for (let i = 0; i < 24; i++) junk.push({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7, k: i % 4, r: Math.random() * TAU, vr: (Math.random() - .5) * 1.2 }); // r4: 먼 잔해 24개
  for (let i = 0; i < 14; i++) dust.push({ x: Math.random(), y: Math.random(), v: .45 + Math.random() * .4, l: 10 + Math.random() * 16, a: .12 + Math.random() * .16 });
}
function dprFor(cw, ch) { let dpr = Math.min(window.devicePixelRatio || 1, 2); if (cw * ch * dpr * dpr > 3.6e6) dpr = Math.sqrt(3.6e6 / (cw * ch)); return dpr; } // 픽셀 수 상한(고해상도 노트북 렉 방지)
/* 화면 크기 → 판 모양·배율. 큰 화면(rot): 가로로 넓은 화면(PC·휴대폰 가로)에서 판을 눕혀(적은 오른쪽, 기체는 왼쪽) 꽉 채움. 판·규칙·순위는 그대로.
   눕힌 판 위 HUD 띠(hb)는 화면에서 50px 이상(휴대폰 가로에서 글씨가 겹치지 않게) */
function fitBox(cw, ch) {
  const rot = bigOn() && cw > ch * 1.15; let s, hb = HB;
  if (rot) { s = Math.min(cw / H, ch / (W + hb)); hb = Math.max(HB, 50 / s); s = Math.min(cw / H, ch / (W + hb)); }
  else s = Math.min(cw / W, ch / H);
  return { rot, s, hb };
}
/* 꾸미기 하나에 파일 하나(static/js/skin/starlight-*.js, 고른 사람만 받음: build.py 의 Bonus.part): 파일이 window.NRS 에 적어 둔 함수에 그리기 도구(SKA)를 건네고, 돌려받은 기체는 SHIPX, 배경은 THEME_NEB·SCENE 에 끼운다. 겉모습만이고 판정·위력은 건드릴 수 없다. 쓰는 법은 docs/SHOP_CALENDAR.md */
const SKA = { TAU, PS, C, INK, BGS, NK, JR, clamp, poly, mixc, lgr, rgr, sprite, craft, oval, dropSh, bgCanvas, glowDot, glowStroke, edge, body, glass, rnd, per, layer, spark, silk, spr, lagX, tailX, tailXs, lean, get G() { return G; }, get SP() { return SP; }, get W() { return W; }, get H() { return H; } };
function skinPart(k, id, on) {
  if (id === 'base' || on) return; const n = 'starlight-' + k + '-' + id, F = window.NRS && window.NRS[n]; if (!F) { if (DEBUG && window.Bonus && Bonus.part) Bonus.part(n); return; }
  const q = F(SKA); if (k === 'd') SHIPX[id] = q; else { THEME_NEB[id] = q.neb; SCENE[id] = q; } return true;
}
function applySkins() { if (!SP) return; const c = skinCol(), d = skinDes(), th = skinTheme(); const nd = skinPart('d', d, SHIPX[d] || d === 'kite'), nh = skinPart('h', th, THEME_NEB[th]); if (nd || c !== SP.shipCol || d !== SP.shipDes) setShip(SP, c, d); if (nh || th !== SP.theme) setTheme(SP, th); SP.trail = skinTrail(); }
function layout() {
  const cw = ov.clientWidth || innerWidth, ch = ov.clientHeight || innerHeight, dpr = dprFor(cw, ch);
  const { rot, s, hb } = fitBox(cw, ch), ox = (cw - (rot ? H : W) * s) / 2, oy = (ch - (rot ? W + hb : H) * s) / 2;
  lay = { s, dpr, cw, ch, ox, oy, rot, hb, fe: ox + H * s, ff: oy + hb * s,
    tiny: !rot && s < .8 && ox > 150 }; // tiny: 가로로 넓은 화면에서 작은 화면(세로 판)을 골라 판이 아주 작을 때 → 점수판 글씨를 왼쪽 빈 곳으로(hudSide)
  zoomBtn(); lay.btnW = hudBtns.offsetWidth;
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  const r = clamp(Math.ceil(s * dpr), 2, 4); if (r !== RES || !SP) { RES = r; SP = buildSprites(); applySkins(); } // 다시 만든 그림에도 고른 배경 테마·꼬리 효과를 입힘
  bombBtn.style.display = matchMedia('(pointer:coarse)').matches ? '' : 'none';
}

/* ---------- 입력 ---------- */
const keys = {}; let ptr = null;
function toField(e) { const b = cv.getBoundingClientRect(), X = e.clientX - b.left, Y = e.clientY - b.top; return lay.rot ? [(Y - lay.ff) / lay.s, (lay.fe - X) / lay.s] : [(X - lay.ox) / lay.s, (Y - lay.oy) / lay.s]; }
/* 화면 크기(BK 12/15 '화면이 너무 작다'): 작은 화면(기본, BK 12/15 17:33) = 세로 판, 큰 화면 = 가로 화면에서 판을 눕혀 꽉 채움. 고른 값은 이 기기에 저장(sl_big) */
let BIGV = null; // 이번 방문에서 단추로 고른 값(저장이 막힌 브라우저에서도 단추가 듣게)
/* 판 방향이 바뀔 때(단추·창 크기·돌리기): 판 중이면 자동 멈춤(횟수 제외), 카운트다운 중이면 다시 멈춤 → 화면을 누르면 3초 뒤 계속 */
function holdForTurn() { if (!G || G.mode !== 'play' || G.lives <= 0 || G.dead > 0) return; if (G.cd > 0) { G.cd = 0; paused = false; } pause(true, true); }
/* 전체 화면일 때 방향 고정: 큰 화면 = 가로 고정, 작은 화면 = 고정 풀기(세워서도 볼 수 있게) */
function orient() { const d = document; if (!(d.fullscreenElement || d.webkitFullscreenElement)) return; try { if (bigOn() && innerWidth > innerHeight) screen.orientation.lock('landscape').catch(() => {}); else screen.orientation.unlock(); } catch (e) {} }
function bigOn() { if (BIGV !== null) return BIGV; try { return localStorage.getItem('sl_big') === '1'; } catch (e) { return false; } }
function zoomBtn() {
  const zb = hudBtns && hudBtns.querySelector('[data-k=z]'); if (!zb) return;
  const wide = lay.cw > lay.ch * 1.15; zb.hidden = !wide; // 세로 화면(휴대폰 세로)은 이미 꽉 차서 단추가 필요 없음
  const big = lay.rot; zb.textContent = big ? '작은 화면' : '큰 화면'; zb.setAttribute('aria-label', big ? '작은 화면(세로 판)으로' : '큰 화면(가로로 꽉 채움)으로'); zb.title = zb.getAttribute('aria-label');
}
function input() {
  addEventListener('keydown', e => {
    if (ov.hidden) return; const k = e.key;
    if (/^Arrow|^[wasdWASD ]$/.test(k)) e.preventDefault();
    if (G && G.mode === 'over' && (k === ' ' || k === 'Enter') && !e.repeat && performance.now() - (G.overAt || 0) > 600) { e.preventDefault(); panel.hidden = true; audioInit(); newGame(); return; } // 키보드로 바로 다시 출격
    if (k === 'Escape' || k === 'p' || k === 'P') { if (G && G.mode === 'play') pause(!paused); return; }
    if (paused && G && G.mode === 'play') { pause(false); return; }
    if ((k === ' ' || k === 'x' || k === 'X' || k === 'b' || k === 'B') && !e.repeat) { bomb(); return; }
    keys[k.length === 1 ? k.toLowerCase() : k] = 1;
  });
  addEventListener('keyup', e => { const k = e.key; keys[k.length === 1 ? k.toLowerCase() : k] = 0; });
  ov.addEventListener('pointerdown', e => {
    if (paused) { pause(false); return; }
    audioInit(); const [fx, fy] = toField(e);
    if (e.pointerType === 'mouse' && e.button === 2) { bomb(); return; }
    if (e.pointerType !== 'mouse' && ptr && !ptr.mouse) return; // 두 번째 손가락은 무시
    ptr = { id: e.pointerId, mouse: e.pointerType === 'mouse', sx: fx, sy: fy, px: G ? G.px : 0, py: G ? G.py : 0, tx: fx, ty: fy, active: true };
    try { ov.setPointerCapture(e.pointerId); } catch (er) {}
  });
  ov.addEventListener('pointermove', e => {
    const [fx, fy] = toField(e);
    if (e.pointerType === 'mouse') { if (!ptr || !ptr.mouse) ptr = { mouse: true, tx: fx, ty: fy }; ptr.tx = fx; ptr.ty = fy; ptr.active = true; return; }
    if (ptr && ptr.id === e.pointerId) { ptr.tx = fx; ptr.ty = fy; }
  });
  const up = e => { if (ptr && !ptr.mouse && ptr.id === e.pointerId) ptr = null; };
  ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
  ov.addEventListener('contextmenu', e => e.preventDefault());
}

/* ---------- 게임 ---------- */
const TYPES = {
  drone: { hp: 1, pts: 100, r: 11, col: 'cy' }, jelly: { hp: 1, pts: 160, r: 11, col: 'pk' },
  prism: { hp: 2, pts: 300, r: 11, col: 'ye' }, guard: { hp: 3, pts: 500, r: 14, col: 'gr' },
  split: { hp: 2, pts: 250, r: 12, col: 'or' }, mini: { hp: 1, pts: 80, r: 8, col: 'or' },
  sniper: { hp: 2, pts: 400, r: 11, col: 'pu' },
  rock: { hp: 4, pts: 220, r: 16, col: 'or' }, pebble: { hp: 1, pts: 60, r: 9, col: 'or' },
  elite: { hp: 30, pts: 3000, r: 22, col: 'ye' },
};
// 단계 사건(12/12): 같은 리듬이 반복돼 지루하다는 BK 피드백 → 5단계 묶음마다 서로 다른 사건. 날짜 씨앗으로 정해져 모두 같은 판.
const EVN = {
  bonus: ['보너스 사냥', '쏘지 않는 편대 — 전부 잡으면 PERFECT', C.ye],
  rush: ['돌격 편대', '자리 잡지 않고 바로 돌진해 온다', C.or],
  meteor: ['유성우', '큰 바위는 부수면 쪼개진다', C.or],
  escort: ['⚠ 정예 호위함', '편대 뒤에서 호위함이 나타난다', C.rd],
  sweep: ['레이저 장막', '붉은 선이 보이면 비켜라', C.pk],
  swarm: ['미니 떼', '흔들리며 쏟아지는 작은 기체 줄기', C.cy],
};
function stageEvent(n) {
  if (n % 5 === 0 || n < 3) return '';
  if (n === 3) return 'bonus';
  if (n === 4) return 'rush';
  const r = n % 5, flip = opts.rng(9000 + Math.floor((n - 1) / 5))() < .5; // 묶음마다 순서만 바뀜(날짜 씨앗)
  if (r === 1) return n >= 11 ? 'sweep' : '';
  const trio = ['swarm', 'rush', 'meteor'], o = Math.floor((n - 1) / 5) % 3; // 묶음마다 차례로 돌림(같은 사건이 묶음마다 반복 안 됨)
  if (r === 2) return n < 10 ? (flip ? 'rush' : 'meteor') : trio[o];
  if (r === 3) return n % 10 === 8 ? 'bonus' : 'escort';
  return n < 10 ? (flip ? 'meteor' : 'rush') : trio[(o + (flip ? 1 : 2)) % 3];
}
// 보너스 사냥 경로: 위에서 들어와 화면 가운데를 돌고 옆·아래로 빠져나감(공격 안 함)
const BONUS_P = [
  m => mkPath([[M(m, 40, -30), M(m, 40, 220), M(m, 300, 240), M(m, 300, 150)], [M(m, 300, 150), M(m, 300, 60), M(m, 120, 70), M(m, 140, 200)], [M(m, 140, 200), M(m, 160, 330), M(m, 330, 360), M(m, 420, 300)]]),
  m => mkPath([[M(m, 180, -30), M(m, 180, 140), M(m, 60, 180), M(m, 70, 280)], [M(m, 70, 280), M(m, 80, 380), M(m, 300, 380), M(m, 290, 270)], [M(m, 290, 270), M(m, 280, 170), M(m, 150, 150), M(m, -60, 120)]]),
  m => mkPath([[M(m, 320, -30), M(m, 320, 100), M(m, 40, 100), M(m, 60, 200)], [M(m, 60, 200), M(m, 80, 300), M(m, 320, 300), M(m, 300, 400)], [M(m, 300, 400), M(m, 280, 480), M(m, 100, 460), M(m, -60, 520)]]),
  m => mkPath([[M(m, 100, -30), M(m, 100, 160), M(m, 260, 160), M(m, 260, 260)], [M(m, 260, 260), M(m, 260, 340), M(m, 120, 340), M(m, 120, 250)], [M(m, 120, 250), M(m, 120, 120), M(m, 330, 80), M(m, 420, 140)]]),
];
const BOSSES = [
  { name: '마더 헥스', col: C.pu, w: 54, h: 44 },
  { name: '트윈 캐논', col: C.cy, w: 88, h: 30 },
  { name: '오비트 코어', col: C.gr, w: 38, h: 38 },
];
const SPX = 47, SPY = 50, TOP = 90, COLS = 7, ESW = 1.75; // r4: 8열→7열(빠진 1기의 체력·점수는 같은 줄에 보정), 줄 간격 37→50·열 간격 42→47로 칸마다 빈틈. 넓은 해파리만 1.75배. 3×47×1.025+흔들림 12+날개 23 ≤ 180
// // r3: 적을 2.0배로 키우며 간격 36→42·30→37(8열 그대로: 42가 360 폭에 드는 최대 — 3.5×42×1.025+흔들림 6+날개 23 ≤ 180)
// 졸개 난이도: 1~10단계는 기존 그대로, 11단계부터 단계마다 조금씩 계속 오른다(BK 11/13: 보스만 강해지고 졸개는 그대로라는 피드백).
// 12/12 BK '난이도를 높여야, 지루함': 봇 진단 결과 30단계까지 한 번도 안 죽고, 보통 단계는 적탄이 거의 0(입장 중에 다 잡혀서 오르는 수치가 작동 안 함)
// → 오르기 시작을 11단계에서 6단계로 당기고, 입장 중 사격·편대장·단계 사건으로 '잡히기 전에' 압박이 오게 바꿈.
function diff(n) {
  const k = Math.max(0, n - 6); // 6단계 이후 초과분
  return {
    enter: Math.min(400, 235 + Math.min(n, 15) * 9 + Math.max(0, n - 15) * 3),
    diveGap: n <= 6 ? Math.max(1, 2.9 - n * .3) : Math.max(.3, 1 - k * .03),
    divers: n <= 6 ? 1 + Math.ceil(n / 1.5) : Math.min(14, 6 + Math.floor(k / 2)),
    dive: n <= 6 ? 160 + n * 16 : Math.min(385, 262 + k * 5),
    bullet: n <= 6 ? 155 + n * 14 : Math.min(360, 236 + k * 5),
    formFire: n < 3 ? 0 : n <= 6 ? (n - 2) * .25 : Math.min(3.6, 1.05 + k * .14),
    enterFire: n < 2 ? 0 : Math.min(1, .3 + .07 * n),
    extraShots: Math.min(3, Math.floor(k / 5)),          // 11·16·21단계마다 돌진 사격 +1발
    spread: n >= 10,                                     // 10단계부터 드론·해파리도 2~3갈래 사격
    burst: Math.min(6, 3 + Math.floor(k / 5)),           // 저격 포드 연사 수
    ringN: n <= 6 ? Math.min(12, (6 + n) >> 1 << 1) : Math.min(20, 12 + (k >> 2) * 2),               // 가디언 원형탄 수
    mult: 1 + (n - 1) * .1, hpUp: n >= 18 ? 2 : n >= 9 ? 1 : 0, hpAll: n >= 26 ? 2 : n >= 14 ? 1 : 0,
  };
}
function newGame() {
  twoTapClear();
  window.__toastHold = true; // 판 진행 중 사이트 알림은 쌓아 뒀다가 결과·멈춤 때 띄움(build.py Bonus.toast)
  G = { mode: 'play', stage: 0, score: 0, disp: 0, lives: 3, power: 1, wpn: 'P', pods: 0, bombs: 2, charge: 0, shield: false, px: W / 2, py: H - 70, inv: 0, fireT: 0, dead: 0,
    en: [], pb: [], eb: [], beams: [], parts: [], caps: [], texts: [], q: [], t: 0, shake: 0, flash: 0, nova: null, nextLife: 80000, combo: 0, comboT: 0, cmul: 1, gems: [], hs: 0, ev: '', shots: 0, hits: 0, kills: 0, boss: null, debug: DEBUG, god: false,
    podPos: [[W / 2, H - 70], [W / 2, H - 70]], pauseLeft: 1, cd: 0, autoP: false, bgo: [], bgT: 9 };
  G.best = Math.max(hiDay, window.dayBest ? dayBest('starlight') : 0); // 오늘 최고: 순위 서버가 아직 안 받은 기록(build.py dayBest)과 이 창에서 낸 기록까지
  bgSpawn(true);
  startStage(1);
}
function startStage(n) {
  if (n >= 5 && !G.debug && opts.bonus && opts.bonus.ach) opts.bonus.ach('sl5'); // 업적 보너스 코인(1번만)
  G.stage = n; G.st = 0; G.clearT = 0; G.miss = 0; G.D = diff(n); G.R = opts.rng(n); G.diveT = 2.5; G.formT = 0; G.eb = []; G.beams = []; G.q = []; G.boss = null;
  G.layout = LAYOUTS[(n - 1) % LAYOUTS.length];
  const R = G.R, D = G.D;
  SFX.stage();
  G.ev = stageEvent(n); G.bon = null; G.metLeft = 0; G.metT = 2; G.swT = 4; G.eliteT = G.ev === 'escort' ? 5 : -1;
  if (G.ev === 'bonus') { // 보너스 사냥: 5무리 × 8기, 공격 안 함, 다 잡으면 PERFECT
    G.bon = { hit: 0, tot: 40 }; let t = 1.8;
    for (let gi = 0; gi < 5; gi++) {
      const tpl = (gi + Math.floor(R() * 4)) % BONUS_P.length, m = gi % 2 ? -1 : 1, type = ['drone', 'jelly', 'prism', 'split', 'sniper'][gi], dual = gi >= 2;
      for (let i = 0; i < 8; i++) { const mm = dual ? (i % 2 ? -m : m) : m, k = dual ? i >> 1 : i; G.q.push({ t: t + k * .17, e: { type, hp: 1, col: 0, row: 0, st: 'enter', path: BONUS_P[tpl](mm), d: 0, pi: 0, x: -99, y: -99, rot: 0, fire: -1, hitT: 0, ph: 0, snT: 99, oneShot: true, harm: 0, bonus: 1, spdK: 1.15 + Math.min(.35, n * .012) } }); }
      t += dual ? 2.2 : 2.6;
    }
    G.q.sort((a, b) => a.t - b.t); return;
  }
  if (G.ev === 'meteor') G.metLeft = 18 + Math.min(14, n);
  if (G.ev === 'swarm') { // 미니 떼: 6줄기 × (6+) 기, 사인 곡선으로 흔들리며 위→아래 통과
    let t = 1.6; const per = 6 + Math.min(6, n >> 2);
    for (let wv = 0; wv < 6; wv++) { const x0 = 50 + R() * (W - 100), amp = 50 + R() * 50, m = wv % 2 ? -1 : 1;
      const path = mkPath([[[x0, -20], [x0 + m * amp, 120], [x0 - m * amp, 260], [x0, 380]], [[x0, 380], [x0 + m * amp, 500], [x0 - m * amp * .6, 600], [x0, H + 40]]]);
      for (let i = 0; i < per; i++) G.q.push({ t: t + i * .2, e: { type: 'mini', hp: 1 + D.hpAll, col: 0, row: 0, st: 'enter', path, d: 0, pi: 0, x: -99, y: -99, rot: 0, fire: i === 0 || R() < .4 ? .2 + R() * .4 : -1, hitT: 0, ph: 0, snT: 99, oneShot: true, spdK: .75 } });
      t += 1.5; }
  }
  if (n % 5 === 0) { // 모선 스테이지: 3종 순환, 바퀴마다 강해짐
    const k = (n / 5 - 1) % 3, tier = Math.floor((n / 5 - 1) / 3), hp = 70 + n * 10;
    G.boss = { kind: k, tier, x: W / 2, y: -90, hp, max: hp, t: 0, ph: 0, pt: 1, enter: true, hitT: 0, rage: false, spin: 0, spiral: 0, orbs: k === 2 ? 6 + tier * 2 : 0, vx: 0 };
    setTimeout(() => SFX.warn(), 600);
    return;
  }
  // 편대 구성
  const slots = [];
  const gN = n >= 4 ? 4 : n >= 2 ? 2 : 0; for (let i = 0; i < gN; i++) slots.push({ type: 'guard', col: (COLS - 1) / 2 + (i - (gN - 1) / 2) * 1.7, row: 0 }); // 가디언은 폭 76px라 1.7칸 간격
  const prisms = n >= 3 ? Math.min(8, 2 + (n - 3) * 2) : 0; let pc = 0;
  const snipers = n >= 9 ? (n >= 13 ? 4 : 2) : 0;
  for (const row of n >= 2 ? [1, 2] : [2]) for (let c = 0; c < COLS; c++) {
    let type = 'jelly';
    if (row === 1 && snipers && (c === 0 || c === COLS - 1 || (snipers > 2 && (c === 1 || c === COLS - 2)))) type = 'sniper';
    else if (row === 1 && pc < prisms && (c % 2 === (n & 1) || prisms > 4)) { pc++; type = 'prism'; }
    slots.push({ type, col: c, row });
  }
  const splits = n >= 7 ? Math.min(COLS, 2 + (n - 7)) : 0;
  for (const row of [3, 4]) for (let c = 0; c < COLS; c++) slots.push({ type: row === 4 && c < splits ? (c % 2 ? 'split' : 'split') : 'drone', col: row === 4 && c < splits ? [3, 2, 4, 1, 5, 0, 6][c] : c, row });
  // 스플리터 열 배치가 겹치지 않게 정리
  const used = new Set(); for (const s of slots) { const key = s.row + ':' + s.col; if (used.has(key)) { for (let c = 0; c < COLS; c++) if (!used.has(s.row + ':' + c)) { s.col = c; break; } } used.add(s.row + ':' + s.col); }
  if (G.ev === 'meteor' || G.ev === 'swarm') { const keep = slots.filter(s => s.row === (G.ev === 'swarm' ? 1 : 3) || (G.ev === 'meteor' && n >= 12 && s.row === 4)); slots.length = 0; slots.push(...keep); }
  // 7열 보정(감독관 12/12, 난이도·점수 옛 그대로): 옛 8열 편대를 종류만 '유령 표'로 만들어, 줄마다 옛 8기의 체력 합·점수 합·편대장을 그대로 옮긴다.
  //  · 묶음 = 줄 단위(가디언 줄 + 7기 줄) → 편대장 수가 옛(8기 묶음)과 같고, 편대장 종류도 옛 그 줄의 편대장과 같다
  //  · 빠진 1기의 체력은 가운데부터 1씩 나눠 얹는다(hpB, 줄 합계 = 옛 8기 합계). 필살기는 얹은 만큼 더 깎아(novaHit) 옛처럼 한 방에 정리된다
  //  · 가운데 기 격추는 2기로 센다(k2) → 콤보 배율·필살기 충전(60기)이 옛과 같은 속도
  //  · 빠진 1기의 점수(단계 배수까지 곱해 10점 단위)는 7기에 10점 단위로 고르게, 나머지는 가운데 기에(xs, 줄 합계 = 옛 8기 합계)
  const hpOf = ty => TYPES[ty].hp + (ty !== 'drone' && ty !== 'jelly' ? D.hpUp : D.hpAll), ptOf = (ty, ld) => Math.round(TYPES[ty].pts * (ld ? 3 : 1) * D.mult / 10) * 10;
  let ghost = []; for (let i = 0; i < gN; i++) ghost.push({ type: 'guard', row: 0 });
  { let gp = 0; for (const row of n >= 2 ? [1, 2] : [2]) for (let c = 0; c < 8; c++) { let type = 'jelly';
      if (row === 1 && snipers && (c === 0 || c === 7 || (snipers > 2 && (c === 1 || c === 6)))) type = 'sniper'; else if (row === 1 && gp < prisms && (c % 2 === (n & 1) || prisms > 4)) { gp++; type = 'prism'; }
      ghost.push({ type, row }); }
    const gs = n >= 7 ? Math.min(8, 2 + (n - 7)) : 0; for (const row of [3, 4]) for (let c = 0; c < 8; c++) ghost.push({ type: row === 4 && c < gs ? 'split' : 'drone', row });
    if (G.ev === 'meteor' || G.ev === 'swarm') ghost = ghost.filter(s => s.row === (G.ev === 'swarm' ? 1 : 3) || (G.ev === 'meteor' && n >= 12 && s.row === 4));
    ghost.forEach((s, i) => { s.ld = n >= 3 && i % 8 === 0 && s.type !== 'sniper'; }); } // 옛 묶음(8기)의 첫 기 = 편대장
  const groups = [];
  for (const row of [0, 1, 2, 3, 4]) { const rs = slots.filter(s => s.row === row); if (!rs.length) continue; groups.push(rs);
    const os = ghost.filter(s => s.row === row), ol = os.find(s => s.ld), ld = ol && rs.find(s => s.type === ol.type); if (ld) ld.ld = 1;
    let eh = os.reduce((a, s) => a + hpOf(s.type), 0) - rs.reduce((a, s) => a + hpOf(s.type), 0), ep = os.reduce((a, s) => a + ptOf(s.type, s.ld), 0) - rs.reduce((a, s) => a + ptOf(s.type, s.ld), 0);
    const mid = rs.slice().sort((a, b) => Math.abs(a.col - (COLS - 1) / 2) - Math.abs(b.col - (COLS - 1) / 2)); // 가운데부터
    for (let i = 0; eh > 0; i++, eh--) { const s = mid[i % mid.length]; s.hpB = (s.hpB || 0) + 1; }
    if (ep > 0) { const each = Math.floor(ep / rs.length / 10) * 10; for (const s of rs) s.xs = each; mid[0].xs += ep - each * rs.length; }
    if (os.length > rs.length) { mid[0].k2 = 1; const cs = a => a.filter(s => s.type === 'split').length; if (cs(os) > cs(rs)) (rs.find(s => s.type === 'split' && s === mid[0]) || mid.find(s => s.type === 'split')).sp2 = 1; } // sp2: 빠진 기가 스플리터면 미니 4기로 갈라짐(옛 2기×2). k2: 가운데 기는 격추 2기로 센다(콤보·필살기 충전·격추 수가 옛 8기 줄과 같은 속도)
  }
  // 아이템 운반: P 1개 + 무기(L/M) 1개(2단계~), S(3단계~), B(2단계~), O(4단계~ 짝수 단계)
  const carry = ['P']; if (n >= 2) carry.push(R() < .5 ? 'L' : 'M'); else carry.push('P'); if (n >= 2 && n % 2 === 0) carry.push('B'); if (n >= 3 && n % 2) carry.push('S'); if (n >= 4 && n % 2 === 0) carry.push('O');
  for (const k of carry) { for (let tries = 0; tries < 10; tries++) { const s = slots[Math.floor(R() * slots.length)]; if (!s.cap) { s.cap = k; break; } } }
  // 줄 단위 묶음으로 입장
  let t = 1.6; const nT = n <= 2 ? 2 : n <= 5 ? 5 : ENTRY.length;
  groups.forEach((g, gi) => {
    const tpl = Math.floor(R() * nT), m = gi % 2 ? -1 : 1, dual = n >= 2 && R() < .5;
    g.forEach((s, i) => {
      const mm = dual ? (i % 2 ? -m : m) : m, k = dual ? i >> 1 : i;
      const lead = s.ld ? 1 : 0;
      const fire = lead ? .25 : n >= 2 && R() < D.enterFire * (s.row ? 8 / 7 : 1) * (G.ev === 'rush' ? n >= 9 ? 1.4 : n < 6 ? .6 : 1 : 1) ? .12 + R() * .28 : -1; // ×8/7: 줄마다 1기 빠진 만큼 들어오며 쏘는 탄 수를 옛과 같게
      G.q.push({ t: t + k * .15, e: { ...s, hp: TYPES[s.type].hp + (s.type !== 'drone' && s.type !== 'jelly' ? D.hpUp : D.hpAll) + (s.hpB || 0) + (lead ? 2 + Math.floor(n / 8) : 0), lead, rush: G.ev === 'rush' ? 1 : 0, st: 'enter', path: ENTRY[tpl](mm), d: 0, pi: 0, x: -99, y: -99, rot: 0, fire, hitT: 0, ph: R() * TAU, snT: 2 + R() * 3 } });
    });
    t += dual ? 1.3 + (g.length >> 1) * .15 : 1.4 + g.length * .15;
  });
  if (n >= 6 && G.ev !== 'meteor') { // 지원 편대: 자리 잡지 않고 돌진(12/12)
    for (let w = 0; w < (n >= 16 ? 2 : 1); w++) {
      t += 2.4; const tpl = Math.floor(R() * ENTRY.length), m = R() < .5 ? -1 : 1, type = n >= 12 && w ? 'split' : R() < .5 ? 'drone' : 'jelly';
      for (let i = 0; i < 8; i++) G.q.push({ t: t + (i >> 1) * .15, e: { type, col: i, row: 3, hp: TYPES[type].hp + D.hpAll + (i === 0 ? 2 : 0), lead: i === 0 ? 1 : 0, rush: 1, st: 'enter', path: ENTRY[tpl](i % 2 ? -m : m), d: 0, pi: 0, x: -99, y: -99, rot: 0, fire: i === 0 ? .2 : R() < D.enterFire ? .12 + R() * .25 : -1, hitT: 0, ph: R() * TAU, snT: 9 } });
    }
  }
  G.q.sort((a, b) => a.t - b.t);
}
function slotPos(e) {
  const br = 1 + .025 * Math.sin(G.t * 1.3), sway = Math.sin(G.t * .55) * 12, dc = e.col - (COLS - 1) / 2;
  let dy = 0; const L = G.layout;
  if (L === 'v') dy = Math.abs(dc) * 7; else if (L === 'arc') dy = -dc * dc * 2 + 24; else if (L === 'wave') dy = Math.sin(e.col * .9 + G.t * 1.6) * 9;
  return [W / 2 + dc * SPX * br + sway, TOP - (e.row ? 0 : 4) + e.row * SPY * (1 + .03 * Math.sin(G.t * 1.3)) + dy + Math.sin(G.t * TAU / 1.6 + e.row * .4) * 3]; // r4: 흔들림 ±12 + 줄마다 위상 0.4 어긋난 세로 bob ±3(1.6초)
}
function aimShot(sx, sy, spd, spread, alt) {
  const a = Math.atan2(G.py - sy, G.px - sx) + (spread || 0);
  G.eb.push({ x: sx, y: sy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, alt });
}
function ring(sx, sy, k, spd, off) { for (let i = 0; i < k; i++) { const a = i / k * TAU + (off || 0); G.eb.push({ x: sx, y: sy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd }); } }
function startDive(e, tx0, delay) {
  const R = G.R, D = G.D, n = G.stage, m = e.x < W / 2 ? -1 : 1, tx = tx0 !== undefined ? tx0 : clamp(G.px + (R() - .5) * 70, 30, W - 30);
  const p0 = [e.x, e.y], b = [e.x + m * 55, e.y + 60];
  const hop = [p0, [e.x + m * 40, e.y - 50], [e.x + m * 85, e.y + 5], b];
  let segs, kind = 'std';
  if (e.type === 'split' || e.type === 'mini') { // 자폭 돌진: 짧게 떠올랐다가 내 위치로 직진
    const ax = clamp(G.px, 20, W - 20), dx = ax - e.x, dy = G.py - e.y, k = (H + 60 - e.y) / Math.max(40, dy);
    segs = [[p0, [e.x, e.y - 30], [e.x + dx * .2, e.y], [e.x + dx * .4, e.y + dy * .4]], [[e.x + dx * .4, e.y + dy * .4], [e.x + dx * .7, e.y + dy * .7], [e.x + dx * k * .9, e.y + dy * k * .9], [e.x + dx * k, H + 50]]];
    kind = 'kami';
  } else if (e.type === 'guard' && n >= 6) { // 호버 사격: 화면 중간에 멈춰 원형탄
    segs = [hop, [b, [b[0] - m * 20, b[1] + 120], [tx, H * .45 - 60], [tx, H * .45]]]; kind = 'hover';
  } else if (e.type === 'prism' && n >= 4) { // 바닥 튕기기
    segs = [hop, [b, [b[0] - m * 20, b[1] + 160], [tx, H * .78], [tx - m * 30, H * .72]], [[tx - m * 30, H * .72], [tx - m * 80, H * .55], [tx - m * 60, 120], [tx - m * 40, -40]]];
  } else if (e.type === 'jelly' && n >= 8) { // 루프 비행
    const cy = H * .42;
    segs = [hop, [b, [b[0], b[1] + 100], [tx, cy - 80], [tx, cy]], [[tx, cy], [tx, cy + 55], [tx + m * 70, cy + 55], [tx + m * 70, cy]], [[tx + m * 70, cy], [tx + m * 70, cy - 55], [tx, cy - 55], [tx, cy]], [[tx, cy], [tx, cy + 120], [tx - m * 40, H * .8], [tx - m * 60, H + 40]]];
  } else segs = [hop, [b, [b[0] - m * 25, b[1] + 180], [tx, H * .6], [clamp(tx + (R() - .5) * 140, 10, W - 10), H + 40]]];
  e.path = mkPath(segs); e.d = -(delay || 0); e.pi = 0; e.st = 'dive'; e.kind = kind; e.spd = D.dive * (e.type === 'drone' ? 1.05 : kind === 'kami' ? 1.35 : 1);
  const shots = kind === 'kami' ? 0 : n === 1 ? (R() < .35 ? 1 : 0) : n < 4 ? 1 : n < 7 ? 1 + (R() < .5 ? 1 : 0) : 2 + (R() < (n > 10 ? .7 : .4) ? 1 : 0) + D.extraShots + (n >= 8 ? 1 : 0);
  e.shots = []; for (let i = 0; i < shots; i++) e.shots.push((.25 + R() * .3 + i * .08) * e.path.len);
}
function addScore(p) {
  G.score += p;
  if (G.score >= G.nextLife) { G.nextLife = G.nextLife < 250000 ? 250000 : G.nextLife < 500000 ? 500000 : G.nextLife + 500000; if (G.lives < 5 && G.lives > 0) { G.lives++; SFX.life(); G.texts.push({ x: W / 2, y: H * .45, t: 0, s: '1UP!', col: C.gr, big: 1 }); } }
}
// 같은 숫자가 0.2초 안 가까운 자리에 또 뜨면 새로 띄우지 않고 기존 것을 다시 튀게(겹쳐 두 번 보임 방지)
// r4: 연쇄 격추 점수는 0.3초 안 가까운 것끼리 위로 18px씩 쌓고, 3개가 넘으면 가장 최근 것에 합계로 합침
function popText(o) {
  const rot = lay.rot, nx = rot ? 34 : 56, ny = rot ? 56 : 34; // 눕힌 판: 글씨가 화면 가로(판 세로)로 놓이므로 가까움 기준과 쌓는 방향을 바꿈
  if (o.v === undefined) { for (const t of G.texts) if (t.s === o.s && t.t < .2 && Math.abs(t.x - o.x) < (rot ? 40 : 60) && Math.abs(t.y - o.y) < (rot ? 60 : 40)) { t.t = 0; return; } }
  o.y0 = o.y; o.x0 = o.x; let near = 0, last = null;
  for (const t of G.texts) if (t.y0 !== undefined && t.t < .3 && Math.abs((rot ? t.x0 : t.x) - o.x) < nx && Math.abs(t.y0 - o.y) < ny) { near++; if (t.v !== undefined && !t.k && (!last || t.t < last.t)) last = t; }
  if (near >= 3 && last && o.v !== undefined && !o.k) { last.v += o.v; last.s = String(last.v); last.t = 0; return; }
  if (rot) o.x -= 18 * near; else o.y -= 18 * near; G.texts.push(o);
}
function kill(e, quiet) {
  const T = TYPES[e.type], diving = e.st === 'dive' || e.st === 'hover', base = T.pts * (diving && !quiet ? 2 : 1) * (e.lead ? 3 : 1);
  // 콤보: 1.6초 안에 다음 격추 → 8기마다 배율 +0.5 (최대 ×4). 맞으면 끊김
  G.combo = (G.comboT > 0 ? G.combo : 0) + (e.k2 ? 2 : 1); G.comboT = 1.6; G.cmul = Math.min(4, 1 + Math.floor(G.combo / 8) * .5);
  const pts = Math.round(base * G.D.mult * G.cmul / 10) * 10 + (e.xs ? Math.round(e.xs * (diving && !quiet ? 2 : 1) * G.cmul / 10) * 10 : 0); addScore(pts); // xs = 7열 보정 몫(빠진 1기 점수)
  if (e.bonus && G.bon) G.bon.hit++;
  if (!quiet && (diving || e.lead || e.bonus || e.type === 'guard' || e.type === 'sniper' || e.type === 'rock')) popText({ x: e.x, y: e.y, t: 0, s: (e.lead ? '편대장 ' : '') + pts, v: pts, col: e.lead ? '#ffd23a' : C.ye, k: e.lead ? 1 : 0, lb: e.lead ? 1 : 0 });
  const big = e.type === 'guard' || e.type === 'elite' || e.lead || e.type === 'rock';
  boom(e.x, e.y, T.col, e.type === 'elite' ? 60 : big ? 26 : 16, big ? 1 : 0); if (!quiet) SFX.kill(G.combo); G.kills += e.k2 ? 2 : 1;
  if (!quiet) { G.shake = Math.max(G.shake, e.type === 'elite' ? .6 : big ? .25 : .1); if (G.t - (G.lastHs || 0) > .18) { G.lastHs = G.t; G.hs = Math.max(G.hs, big ? .06 : .025); } }
  if (e.type === 'rock') for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * .9 + (G.R() - .5) * .3, v = 70 + G.R() * 50; G.en.push({ type: 'pebble', hp: 1, st: 'rock', x: e.x, y: e.y, vx: Math.cos(a) * v + e.vx * .5, vy: Math.abs(Math.sin(a)) * v * .4 + e.vy * .8, spin: (G.R() - .5) * 6, v: i % 3, rot: 0, hitT: 0, col: 0, row: 0 }); }
  if (e.type === 'elite') { G.hs = .09; G.flash = .18; SFX.big(); G.texts.push({ x: W / 2, y: H * .35, t: 0, s: '정예 호위함 격추!', col: C.ye, k: 1, big: 1 }); gemize(); G.caps.push({ x: e.x, y: e.y, k: G.pods < 2 ? 'O' : 'P', t: 0 }, { x: e.x + 18, y: e.y, k: 'S', t: .5 }); }
  if (e.cap) { const k = e.cap, full = (k === 'P' && G.power >= 4) || (k === 'O' && G.pods >= 2) || (k === 'B' && G.bombs >= 3) || (k === 'S' && G.shield); // 이미 꽉 찼으면 캡슐 대신 별 보석(화면 덜 어수선)
    if (full) for (let i = 0; i < 6; i++) G.gems.push({ x: e.x + (i - 2.5) * 6, y: e.y, t: 0 }); else G.caps.push({ x: e.x, y: e.y, k, t: 0 }); }
  if (e.type === 'split' && e.y > 0 && !e.bonus) for (const s of e.sp2 ? [-1, 1, -2.4, 2.4] : [-1, 1]) { const m = { type: 'mini', hp: 1, col: 0, row: 0, st: 'dive', x: e.x + s * 8, y: e.y, rot: 0, hitT: 0, ph: 0, oneShot: true }; G.en.push(m); startDive(m, clamp(G.px + s * 40, 20, W - 20)); }
  e.dead = true;
  if ((G.charge += e.k2 ? 2 : 1) >= 60) { G.charge -= 60; if (G.bombs < 3) { G.bombs++; SFX.charge(); G.texts.push({ x: G.px, y: G.py - 30, t: 0, s: '필살기 +1', col: C.or, k: 1 }); } }
}
/* 입자 상한: 많아져도 프레임이 떨어지지 않게 한곳에서 막음 */
let PMAX = 420, FT = 1 / 60; // 프레임이 느려지면(평균 22ms↑) 입자 상한을 절반으로 자동 낮춤
function pp(p) { if (G.parts.length < PMAX) G.parts.push(p); }
function sparks(px, py, vx, vy) { // 맞음 불꽃 4~6개
  if (G.parts.length > PMAX - 80) return; const n = 4 + (Math.random() * 3 | 0), a0 = Math.atan2(-vy, -vx);
  for (let i = 0; i < n; i++) { const a = a0 + (Math.random() - .5) * 2.2, v = 90 + Math.random() * 160; pp({ sh: 1, x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: .12 + Math.random() * .1, k: i % 2 ? 'ye' : 'wh' }); }
}
function boom(px, py, col, n, big) {
  const z = n >= 50 ? 2 : big ? 1.45 : n <= 8 ? .6 : 1; // 크기: 졸개 1(지름 약 90px) · 큰 적 1.45 · 정예 2 · 작은 잔폭발 .6
  // 1) 흰 번쩍 80ms 2) 큰 불덩이 + 둘레 작은 불덩이 3개 3) 주변이 밝아짐(lighter r80 α.25) 4) 충격파 고리
  G.parts.push({ fl: 1, x: px, y: py, l: 0, m: .08, r: 34 * z });
  pp({ fb: 1, x: px, y: py, vx: 0, vy: 0, l: 0, m: .42 + z * .1, r: 32 * z });
  if (z >= 1) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, d = 10 + Math.random() * 10; pp({ fb: 1, x: px + Math.cos(a) * d * z, y: py + Math.sin(a) * d * z, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, l: -.03 * i, m: .34 + Math.random() * .12, r: (13 + Math.random() * 6) * z }); }
  pp({ gl: 1, x: px, y: py, vx: 0, vy: 0, l: 0, m: .3 + z * .08, r: 80 * Math.min(1.4, z), k: col });
  pp({ ring: 1, x: px, y: py, l: 0, m: .3 + z * .1, k: col, rr: 38 + z * 22 });
  if (z >= 1.4) pp({ ring: 1, x: px, y: py, l: -.06, m: .5, k: 'wh', rr: 50 * z });
  // 5) 빛 입자(색) 6) 파편 선 7) 회전하는 금속 파편 12개 이상(중력 약간) 8) 연기 0.6~0.8초
  for (let i = 0; i < n * .5; i++) { const a = Math.random() * TAU, v = 40 + Math.random() * 170 * Math.min(1.5, z); pp({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: .35 + Math.random() * .4, k: Math.random() < .3 ? 'wh' : col, sz: .6 + Math.random() * .9 }); }
  for (let i = 0; i < (z >= 1.4 ? 8 : 5); i++) { const a = Math.random() * TAU, v = 240 + Math.random() * 330; pp({ sh: 1, x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: .25 + Math.random() * .2, k: Math.random() < .5 ? 'ye' : col }); }
  if (z >= 1) for (let i = 0, k = Math.round(12 + (z - 1) * 10); i < k; i++) { const a = Math.random() * TAU, v = 70 + Math.random() * 210 * Math.min(1.4, z); pp({ db: 1, x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, l: 0, m: .55 + Math.random() * .45, k: i % 3 ? col : 'wh', rot: Math.random() * TAU, vr: (Math.random() - .5) * 18, sz: .9 + Math.random() * .9 * z }); }
  for (let i = 0; i < (z >= 1 ? 5 : 2); i++) { const a = Math.random() * TAU, v = 14 + Math.random() * 30; pp({ sm: 1, x: px + Math.cos(a) * 8 * z, y: py + Math.sin(a) * 8 * z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: -.05, m: .6 + Math.random() * .2, r: (13 + Math.random() * 8) * z }); }
}
// 정예·모선 격추 때 남은 적탄이 별 보석으로 바뀌어 나에게 빨려 옴(보는 맛 + 점수)
function gemize() { for (const b of G.eb) if (G.gems.length < 160) G.gems.push({ x: b.x, y: b.y, t: 0 }); G.eb = []; G.beams = []; }
function hitPlayer() {
  if (G.inv > 0 || G.dead > 0 || G.god) return;
  if (G.shield) { G.shield = false; G.inv = 1; SFX.shield(); G.parts.push({ ring: 1, x: G.px, y: G.py, l: 0, m: .4, k: 'cy' }); return; }
  boom(G.px, G.py, 'cy', 40, 1); boom(G.px, G.py, 'or', 20); SFX.die(); G.shake = .5; G.combo = 0; G.comboT = 0; G.cmul = 1; G.hs = .12; G.lives--; G.miss++; G.dead = 1.8; G.power = Math.max(1, G.power - 1); G.pods = 0; G.eb = []; G.beams = [];
  G.texts = G.texts.filter(t => t.t > .05 || Math.abs(t.x - G.px) > 60 || Math.abs(t.y - G.py) > 50); // 사망 순간: 부딪힌 적의 점수 팝은 숨김(폭발 위에 숫자가 겹치지 않게)
  if (G.lives <= 0) { G.slowT = .8; G.ldT = 0; } // 마지막 사망: 0.8초 느린 화면 + 붉은 비네트 + 큰 '격추!'(1.2초 유지, draw의 lastDeath)
}
/* 필살기 연출(디자인 스킨별 겉모습만 다름. 위력·범위·시간은 모두 같음 — novaHit 한 곳) */
function drawNova(x, nv, f, des) {
  const cx = nv.x, cy = nv.y, a = 1 - f; x.save(); x.globalAlpha = a;
  const NV = SP.nv, hv = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
  if (des === 'cat' && NV) { // 냥냥: 커다란 발바닥이 화면을 꾹 → 발자국과 하트가 사방으로
    const k = Math.min(1, f / .2), z = k < 1 ? 2.5 - k * k * 1.35 : 1.15 + Math.sin(Math.min(1, (f - .2) * 5) * Math.PI) * .1, X = W / 2 + (cx - W / 2) * .3, Y = Math.max(190, cy - 230);
    x.globalAlpha = Math.min(1, f * 9) * Math.min(1, a * 1.7) * .92; spr(x, NV[0], X, Y, -.12, z, x.globalAlpha);
    if (f > .18) { const e = 1 - Math.pow(1 - (f - .18) / .82, 2); x.globalAlpha = a; x.strokeStyle = '#ffd1e6'; for (const [r, w] of [[70 + e * 420, 12], [50 + e * 300, 5]]) { x.lineWidth = w * a; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.stroke(); }
      for (let g = 0; g < 2; g++) { const n = 11 + g * 5, r = 96 + e * (480 - g * 190); for (let i = 0; i < n; i++) { const an = i / n * TAU + e * (g ? -.7 : .7); spr(x, NV[1], X + Math.cos(an) * r, Y + Math.sin(an) * r, an + Math.PI / 2, (.62 + hv(i + g * 9) * .5) * (1.1 - e * .3), Math.min(1, a * 1.6)); } }
      for (let i = 0; i < 14; i++) { const q = e * (.7 + hv(i) * .6), an = hv(i + 40) * TAU, r = 40 + q * 210, hs = (7 + hv(i + 7) * 9) * (1.2 - q * .4), HX = X + Math.cos(an) * r, HY = Y + Math.sin(an) * r * .8 - q * 40; x.globalAlpha = a; x.fillStyle = i % 2 ? '#ff5fa2' : '#ffffff'; x.beginPath(); x.moveTo(HX, HY + hs * .9); x.bezierCurveTo(HX - hs * 1.4, HY - hs * .1, HX - hs * .6, HY - hs, HX, HY - hs * .35); x.bezierCurveTo(HX + hs * .6, HY - hs, HX + hs * 1.4, HY - hs * .1, HX, HY + hs * .9); x.fill(); } }
  } else if (des === 'ufo' && NV) { // UFO: 소용돌이 은하가 열려 별빛을 빨아들임
    const z = .25 + Math.sin(Math.min(1, f * 1.25) * Math.PI) * 2.5, X = W / 2 + (cx - W / 2) * .4, Y = Math.max(200, cy - 220), al = Math.min(1, a * 2.2); x.globalAlpha = al * .55; x.fillStyle = '#04010f'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'lighter'; spr(x, NV[0], X, Y, f * 5.4, z, al); spr(x, NV[0], X, Y, f * 9 + 1, z * .62, al * .9); x.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const q = (hv(i) + f * 1.7) % 1, r = (1 - q) * 360 + 14, an = hv(i + 60) * TAU + q * 3.6, an2 = an - .1 - .1 * (1 - q); x.globalAlpha = al * q; x.strokeStyle = i % 3 ? '#ffffff' : SP.shipCol; x.lineWidth = 1 + q * 1.4; x.beginPath(); x.moveTo(X + Math.cos(an) * r, Y + Math.sin(an) * r); x.lineTo(X + Math.cos(an2) * (r + 16 + (1 - q) * 26), Y + Math.sin(an2) * (r + 16 + (1 - q) * 26)); x.stroke(); }
    x.globalCompositeOperation = 'source-over'; spr(x, NV[0], X, Y, f * 9, Math.min(z, 1.1) * .34, al);
  } else if (des === 'dragon') { // 드래곤: 입에서 뿜은 불길이 화면을 왼쪽→오른쪽으로 쓸고 지나감
    const X = G.px, Y = G.py - 48, sw = q => -Math.PI * .94 + Math.min(1, q * 1.2) * Math.PI * .88, u = Math.min(1, a * 3); x.globalCompositeOperation = 'lighter'; // 멀리 간 불꽃일수록 조금 전 방향
    for (let i = 0; i < 96; i++) { const q = (i / 96 + hv(i) * .02 + f * 2.2) % 1, an = sw(Math.max(0, f - q * .1)) + (hv(i + 9) - .5) * (.16 + q * .3), d = 10 + q * 640, z = .5 + q * 5.4; spr(x, SP.fire, X + Math.cos(an) * d, Y + Math.sin(an) * d + Math.sin(i + f * 20) * 6 * q, 0, z, u * Math.min(1, q * 10) * (1 - q * .72) * .62); }
    for (let i = 0; i < 40; i++) { const q = (hv(i + 70) + f * 2.6) % 1, an = sw(Math.max(0, f - q * .16)) + (hv(i + 30) - .5) * .7, d = 30 + q * 600; x.globalAlpha = u * (1 - q); x.fillStyle = i % 3 ? '#ffd23f' : '#ffffff'; const w = 1.6 + hv(i) * 2.2; x.fillRect(X + Math.cos(an) * d, Y + Math.sin(an) * d - q * 30, w, w); }
    spr(x, SP.dot.ye, X, Y, 0, 3.4 + Math.sin(f * 60) * .5, u); spr(x, SP.dot.wh, X, Y, 0, 1.8, u);
  } else if (des === 'kite') { // 방패연: 오색 띠가 소용돌이로 풀리고 작은 연 떼가 사방으로 날아오름
    const e = 1 - Math.pow(1 - f, 2), C5 = ['#ff4d4d', '#ffd23f', '#3f8cff', '#3ddc84', '#ffffff']; x.lineCap = 'round';
    for (let k = 0; k < 5; k++) for (const [w, c, al] of [[17, C5[k], .3], [7, C5[k], 1], [1.8, '#fff', .75]]) { x.globalAlpha = a * al; x.strokeStyle = c; x.lineWidth = w * (.4 + a * .6); x.beginPath(); for (let q = 0; q <= 1.001; q += .022) { const an = k / 5 * TAU + q * 2.9 + f * 3.4, r = 14 + e * 640 * q, X = cx + Math.cos(an) * r, Y = cy + Math.sin(an) * r; if (q) x.lineTo(X, Y); else x.moveTo(X, Y); } x.stroke(); }
    if (SP.kmini) for (let g = 0; g < 3; g++) { const n = 8 + g * 4, r = 26 + e * (560 - g * 170); for (let i = 0; i < n; i++) { const an = (i + g * .5) / n * TAU + f * (g % 2 ? -1.1 : 1.1); spr(x, SP.kmini, cx + Math.cos(an) * r, cy + Math.sin(an) * r, an + Math.PI / 2 + Math.sin(f * 14 + i) * .25, 1.25 + e * .5, Math.min(1, a * 2.6)); } }
    x.globalAlpha = a; spr(x, SP.dot.ye, cx, cy, 0, 4 + f * 9, a * .7);
  } else if (des === 'aurora') { // 오로라 세라프: 하늘에 오로라 커튼이 내려오고 빛의 날개가 화면 가득 펼쳐짐
    const u = Math.min(1, f * 6) * Math.min(1, a * 1.8), e = 1 - Math.pow(1 - f, 2.4); x.globalCompositeOperation = 'lighter';
    if (NV) for (let k = 0; k < 3; k++) for (let X = -8; X < W + 16; X += 11) { const wv = Math.sin(X * .021 + f * 5 + k * 2.1) * 34 + Math.sin(X * .05 - f * 7 + k) * 13, h = 1.05 + .3 * Math.sin(X * .033 + k * 1.7 + f * 4); x.globalAlpha = u * (.34 + .26 * Math.sin(X * .09 + k * 2 + f * 9)); const s = NV[(k + (X / 90 | 0) + 5) % 5], hh = 220 * h; x.drawImage(s.c, X - 9, 60 + k * 118 + wv - hh / 2 + e * 40, 18, hh); }
    const fr = SP.fr && SP.fr.ok ? SP.fr : null; if (fr) for (let k = 0; k < 3; k++) { const q = f * 1.5 - k * .16; if (q > 0 && q < 1) spr(x, fr[(k * 4 + (f * 14 | 0)) % fr.length], G.px, G.py - q * 34, 0, PS * (1 + (1 - Math.pow(1 - q, 2)) * (4.6 - k)), Math.pow(1 - q, 1.4) * .7); }
    for (let k = 0; k < 3; k++) { const q = Math.min(1, f * 1.25 - k * .1); if (q > 0) { const r = 30 + (1 - Math.pow(1 - q, 2)) * 640, al = (1 - q) * .9; for (const [w, c] of [[20, AURP[(k * 14 + f * 40 | 0) % 60]], [6, AURP[(k * 14 + 8 + f * 40 | 0) % 60]], [2, '#ffffff']]) { x.globalAlpha = al * (w > 10 ? .35 : .9); x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); } } }
    for (let i = 0; i < 44; i++) { const an = hv(i) * TAU, d = 30 + e * (120 + hv(i + 20) * 460), z = (2.4 + hv(i + 5) * 5) * a * (.6 + .4 * Math.sin(f * 40 + i)), X = cx + Math.cos(an) * d, Y = cy + Math.sin(an) * d; x.globalAlpha = a; x.fillStyle = i % 3 ? AURP[(i * 7) % 60] : '#ffffff'; poly(x, [X, Y - z, X + z * .24, Y - z * .24, X + z, Y, X + z * .24, Y + z * .24, X, Y + z, X - z * .24, Y + z * .24, X - z, Y, X - z * .24, Y - z * .24]); x.fill(); }
  } else if (SP.sx && SP.sx.nova) SP.sx.nova(x, { cx, cy, f, a, NV, hv }); // 꾸미기 파일이 그리는 필살기
  else { // 기본 노바 버스트: 색 충격파 고리 2겹(빛 번짐) + 중심 불빛
    x.globalCompositeOperation = 'lighter'; const e = 1 - Math.pow(1 - f, 2.2);
    for (const [r, col, lw] of [[20 + e * 720, C.or, 16], [10 + e * 520, C.cy, 9]]) { x.strokeStyle = col; x.lineWidth = lw * a + 2; x.shadowColor = col; x.shadowBlur = 18; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 2.5 * a; x.shadowBlur = 0; x.stroke(); }
    spr(x, SP.dot.ye, cx, cy, 0, 4 + f * 10, a * .8);
  }
  x.restore();
}
// 필살기 '노바 버스트': 화면의 적탄 삭제 + 모든 적 큰 피해 + 보스 체력 8%
function bomb() {
  if (!G || G.mode !== 'play' || paused || G.cd > 0 || G.dead > 0 || G.bombs <= 0 || G.nova) return;
  G.bombs--; G.nova = { x: G.px, y: G.py, t: 0 }; G.inv = Math.max(G.inv, 1.4); G.flash = .12; G.shake = .4;
  for (const b of G.eb) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, v = 30 + Math.random() * 90; pp({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: .4 + Math.random() * .4, k: i ? 'ye' : 'wh', sz: .3 + Math.random() * .3 }); } // 적탄 → 별가루
  G.eb = []; G.beams = []; SFX.nova();
}
function novaHit() {
  for (const e of G.en) if (!e.dead && e.y > -5) { e.hp -= 4 + (e.hpB || 0); if (e.hp <= 0) kill(e, true); else e.hitT = .2; }
  const B = G.boss; if (B && !B.enter && B.hp > 0) { B.hp -= Math.ceil(B.max * .08); B.hitT = .3; if (B.hp <= 0) bossDown(); }
}
function nearest(px, py) {
  let best = null, bd = 1e9; for (const e of G.en) { if (e.dead || e.y < 0) continue; const d = (e.x - px) ** 2 + (e.y - py) ** 2; if (d < bd) { bd = d; best = e; } }
  const B = G.boss; if (B && !B.enter && B.hp > 0) { const d = (B.x - px) ** 2 + (B.y - py) ** 2; if (d < bd || !best) best = B; }
  return best;
}
// 기본포 줄 배치: c = 가운데(평행) [x, 피해×10], o = 바깥 부채꼴 [x, 각도°, 피해×10]
// 감독관 12/12: 화력은 옛(main ed7e977)과 똑같이 — 줄 수·각도·피해 모두 옛 값. 한 번 총 피해 10·20·30·60.
// 3단계 = 정면 1줄 + ±8°(0.14rad) 2줄, 4단계 = 정면 2줄 + ±9.2°(0.16rad) 2줄 + ±18.3°(0.32rad) 2줄, 모든 줄 피해 1.
const BASIC = [null,
  { c: [[0, 10]], o: [] },
  { c: [[-6, 10], [6, 10]], o: [] },
  { c: [[0, 10]], o: [[-6, -8.02, 10], [6, 8.02, 10]] },
  { c: [[-5, 10], [5, 10]], o: [[-8, -9.17, 10], [8, 9.17, 10], [-10, -18.33, 10], [10, 18.33, 10]] },
];
const hurt = (o, d) => { o.hp = Math.round((o.hp - d) * 10) / 10; }; // 10배 정수로 반올림해서 뺌
function fire() {
  const p = G.power, y = G.py - 14, w = G.wpn;
  const add = (dx, a, k, S, dmg, side) => { G.pb.push({ x: G.px + dx, y: y - 6, vx: Math.sin(a) * S, vy: -Math.cos(a) * S, k, dmg: dmg || 1, side, hitList: k === 'L' ? [] : null }); G.shots++; };
  if (w === 'L') { // 레이저: 관통, 빠름
    const S = 900; if (p === 1) add(0, 0, 'L', S); else if (p === 2) { add(-5, 0, 'L', S); add(5, 0, 'L', S); } else if (p === 3) { add(0, 0, 'L', S); add(-9, -.05, 'L', S); add(9, .05, 'L', S); } else { add(-4, 0, 'L', S); add(4, 0, 'L', S); add(-11, -.09, 'L', S); add(11, .09, 'L', S); }
  } else if (w === 'M') { // 유도 미사일 + 기본탄
    add(0, 0, 'P', 640);
    G.mT = (G.mT || 0) + 1; if (G.mT % 2 === 0) { const k = p >= 3 ? 4 : 2; for (let i = 0; i < k; i++) { const s = i % 2 ? 1 : -1, a = s * (.5 + (i >> 1) * .35); G.pb.push({ x: G.px + s * 8, y: G.py, vx: Math.sin(a) * 260, vy: -Math.cos(a) * 260, k: 'M', dmg: 2, tt: 0 }); G.shots++; } }
    if (p >= 2) { add(-8, -.1, 'P', 640); add(8, .1, 'P', 640); }
  } else { // 기본포: 줄 수·각도·피해는 옛(main ed7e977)과 같다(BASIC 표). 피해는 10배 정수(d10)로 적어 두고 맞힐 때 반올림.
    const S = 640, P = BASIC[p] || BASIC[1];
    for (const [dx, d10] of P.c) add(dx, 0, 'P', S, d10 / 10); // 가운데: 평행
    for (const [dx, deg, d10] of P.o) add(dx, deg * Math.PI / 180, 'P', S, d10 / 10, 1); // 바깥 부채꼴
  }
  G.mf = .045;
  for (let i = 0; i < G.pods; i++) { const [qx, qy] = G.podPos[i]; G.pb.push({ x: qx, y: qy - 8, vx: 0, vy: -620, k: 'P', dmg: 1 }); G.shots++; }
  SFX.shot(w);
}
function takeCap(c) {
  const k = c.k; let txt = '';
  if (k === 'P') { if (G.power < 4) { G.power++; txt = 'POWER UP'; } else { addScore(1000); txt = '1000'; } SFX.power(); }
  else if (k === 'L' || k === 'M') { if (G.wpn === k) { if (G.power < 4) G.power++; else addScore(1000); } G.wpn = k; txt = k === 'L' ? 'LASER' : 'MISSILE'; SFX.power(); }
  else if (k === 'S') { G.shield = true; SFX.shield(); txt = 'SHIELD'; }
  else if (k === 'B') { if (G.bombs < 3) { G.bombs++; txt = 'BOMB +1'; } else { addScore(1000); txt = '+1000'; } SFX.charge(); }
  else if (k === 'O') { if (G.pods < 2) { G.pods++; G.podPos[G.pods - 1] = [G.px, G.py]; txt = 'OPTION'; } else { addScore(1000); txt = '+1000'; } SFX.power(); }
  popText({ x: c.x, y: c.y, t: 0, s: txt, col: CAPS[k][0] });
}
function update(dt) {
  if (G.ldT !== undefined) G.ldT += dt; // 마지막 사망 뒤 실제 시간
  if (G.slowT > 0) { G.slowT -= dt; dt *= .5; } // 마지막 사망 느린 화면(0.5배)
  if (G.hs > 0) { G.hs -= dt; stepFx(dt * .15); return; } // 큰 격추 때 아주 짧게 멈칫
  G.t += dt; G.st += dt; const D = G.D;
  if (G.mode !== 'play') { stepFx(dt); return; }
  if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) { if (G.combo >= 8) G.comboEnd = { n: G.combo, t: 1.1 }; G.combo = 0; G.cmul = 1; } }
  if (G.comboEnd) { G.comboEnd.t -= dt; if (G.comboEnd.t <= 0 || G.combo >= 3) G.comboEnd = null; }
  for (const g of G.gems) { g.t += dt; if (g.t > .35) { const dx = G.px - g.x, dy = G.py - g.y, d = Math.hypot(dx, dy) || 1, v = 380 + g.t * 600; g.x += dx / d * Math.min(d, v * dt); g.y += dy / d * Math.min(d, v * dt); if (d < 14) { g.dead = 1; addScore(10 * G.stage); SFX.gem(); } } else g.y -= 30 * dt; }
  G.gems = G.gems.filter(g => !g.dead);
  if (G.clearT <= 0 && G.dead <= 0) {
    if (G.metLeft > 0 && (G.metT -= dt) <= 0) { // 유성우
      G.metLeft--; G.metT = Math.max(.32, .7 - G.stage * .012) * (.7 + G.R() * .6); const bigR = G.R() < .5, R = G.R;
      G.en.push({ type: bigR ? 'rock' : 'pebble', hp: bigR ? 3 + Math.floor(G.stage / 6) : 1, st: 'rock', x: 24 + R() * (W - 48), y: -24, vx: (R() - .5) * 70, vy: 95 + R() * 80 + G.stage * 2.5, spin: (R() - .5) * 3, v: Math.floor(R() * 3), rot: R() * TAU, hitT: 0, col: 0, row: 0 });
    }
    if (G.eliteT > 0 && (G.eliteT -= dt) <= 0) { // 정예 호위함
      const hp = 26 + G.stage * 2; G.en.push({ type: 'elite', hp, max: hp, st: 'elite', x: W / 2, y: -40, rot: 0, hitT: 0, col: 0, row: 0, ft: 1.6, ph: 0 }); SFX.warn();
      G.texts.push({ x: W / 2, y: H * .3, t: 0, s: '⚠ 정예 호위함', col: C.rd, k: 1, big: 1 });
    }
    if (G.ev === 'sweep' && (G.swT -= dt) <= 0) { G.swT = Math.max(1.8, 3.4 - G.stage * .04); G.beams.push({ x: clamp(G.px, 20, W - 20), y0: 0, w: 18, t: 0, warn: 1.05, dur: .5 }); }
  }
  // 플레이어
  if (G.dead > 0) {
    G.dead -= dt;
    if (G.dead <= 0 && G.lives <= 0 && G.ldT < 1.6) G.dead = 1e-3; // r4: '격추!'(1.2초 유지+0.4초 흐려짐)를 다 보이고 나서 GAME OVER
    if (G.dead <= 0) { if (G.lives <= 0) return gameOver(); G.px = W / 2; G.py = H - 70; G.inv = 2.2; G.bombs = Math.max(G.bombs, 2); if (ptr && !ptr.mouse) { ptr.sx = ptr.tx; ptr.sy = ptr.ty; ptr.px = G.px; ptr.py = G.py; } }
  } else {
    const sp = 260; let mx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), my = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
    if (lay.rot) { const t = mx; mx = my; my = -t; } // 큰 화면(눕힌 판): 화면 오른쪽 = 판 위쪽, 화면 아래 = 판 오른쪽
    if (mx || my) { G.px += mx * sp * dt; G.py += my * sp * dt; if (ptr && ptr.mouse) ptr.active = false; }
    else if (ptr && ptr.mouse && ptr.active) { const dx = ptr.tx - G.px, dy = ptr.ty - G.py, d = Math.hypot(dx, dy), mv = Math.min(d, 620 * dt); if (d > .5) { G.px += dx / d * mv; G.py += dy / d * mv; } }
    else if (ptr && !ptr.mouse) { G.px = ptr.px + (ptr.tx - ptr.sx) * 1.15; G.py = ptr.py + (ptr.ty - ptr.sy) * 1.15; }
    const nx = clamp(G.px, 14, W - 14), ny = clamp(G.py, H * .45, H - (TOUCH ? 64 : 26));
    if (ptr && !ptr.mouse && (nx !== G.px || ny !== G.py)) { ptr.px += nx - G.px; ptr.py += ny - G.py; }
    G.px = nx; G.py = ny;
    G.inv = Math.max(0, G.inv - dt);
    for (let i = 0; i < G.pods; i++) { const tx = G.px + (i ? 26 : -26), ty = G.py + 10, q = G.podPos[i], f = Math.min(1, dt * 9); q[0] += (tx - q[0]) * f; q[1] += (ty - q[1]) * f; }
    G.fireT -= dt; if (G.fireT <= 0 && G.clearT <= 0) { fire(); G.fireT = G.wpn === 'L' ? [0, .15, .14, .13, .13][G.power] : [0, .2, .18, .17, .16][G.power]; }
  }
  // 필살기 파동
  if (G.nova) { const nv = G.nova; nv.t += dt; if (!nv.hit && nv.t > .12) { nv.hit = 1; novaHit(); } if (nv.t > .8) G.nova = null; }
  G.flash = Math.max(0, G.flash - dt);
  if (G.q.length && G.en.length <= 3 && G.q[0].t - G.st > .4) G.st = G.q[0].t - .4; // 빈 화면 없이 다음 무리
  while (G.q.length && G.q[0].t <= G.st) G.en.push(G.q.shift().e);
  // 적
  let diving = 0; const formed = [];
  for (const e of G.en) {
    if (e.dead) continue; const ox = e.x, oy = e.y; e.hitT = Math.max(0, e.hitT - dt);
    if (e.st === 'rock') {
      e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.spin * dt; if (e.y > H + 40 || e.x < -40 || e.x > W + 40) { e.dead = true; continue; }
      if (G.dead <= 0 && e.y > 0 && Math.hypot(e.x - G.px, e.y - G.py) < TYPES[e.type].r * .75 + 6 && G.inv <= 0 && !G.god) { kill(e); hitPlayer(); }
      continue;
    }
    if (e.st === 'elite') { updElite(e, dt); diving++; if (G.dead <= 0 && Math.hypot(e.x - G.px, e.y - G.py) < 24 && G.inv <= 0 && !G.god) hitPlayer(); continue; }
    if (e.st === 'dive' && e.d < 0) { e.d += e.spd * dt; if (e.d < 0) { if (!e.oneShot) { const p = slotPos(e); e.x = p[0]; e.y = p[1]; } diving++; continue; } } /* 모선 출격·조각 기체는 기다리는 동안 제자리 */
    if (e.st === 'enter' || e.st === 'dive') {
      e.d += (e.st === 'enter' ? D.enter * (e.spdK || 1) : e.spd) * dt; const done = pathAt(e.path, e);
      if (e.type === 'jelly' && e.st === 'dive') e.x += Math.sin(e.d / 26 + e.ph) * 1.4;
      if (e.st === 'enter' && e.fire > 0 && e.d > e.fire * e.path.len && e.y > 0 && e.y < H * .6) { e.fire = -1; if (e.lead) { const k = G.stage >= 12 ? 5 : 3; for (let i = 0; i < k; i++) aimShot(e.x, e.y, D.bullet * .9, (i - (k - 1) / 2) * .2); } else aimShot(e.x, e.y, D.bullet * .85); }
      if (e.st === 'dive') {
        diving++;
        while (e.shots.length && e.d >= e.shots[0]) { e.shots.shift(); if (e.y > 0 && e.y < G.py - 60) { if (e.type === 'guard') for (const s of [-.22, 0, .22]) aimShot(e.x, e.y, D.bullet, s); else if (D.spread) { const k = G.stage >= 20 ? 3 : 2; for (let i = 0; i < k; i++) aimShot(e.x, e.y, D.bullet, (i - (k - 1) / 2) * .2); } else aimShot(e.x, e.y, D.bullet, (G.R() - .5) * .1); } }
      }
      if (done) {
        if (e.oneShot) { e.dead = true; continue; }
        if (e.rush && e.st === 'enter') { startDive(e); e.oneShot = true; continue; } // 돌격 편대: 자리 안 잡고 바로 돌진 후 퇴장
        if (e.st === 'dive' && e.kind === 'hover') { e.st = 'hover'; e.ht = 1.4; e.hf = 0; }
        else { if (e.st === 'dive') { e.x = slotPos(e)[0]; e.y = -30; } e.st = 'join'; }
      }
    } else if (e.st === 'hover') {
      diving++; e.ht -= dt; e.x += Math.sin(G.t * 3) * 24 * dt;
      if (!e.hf && e.ht < .8) { e.hf = 1; ring(e.x, e.y, D.ringN, Math.min(230, 110 + G.stage * 4), G.t); }
      if (e.ht <= 0) { const m = e.x < W / 2 ? 1 : -1; e.path = mkPath([[[e.x, e.y], [e.x, e.y + 60], [e.x + m * 90, H * .7], [e.x + m * 120, H + 40]]]); e.d = 0; e.pi = 0; e.st = 'dive'; e.kind = 'std'; e.shots = []; }
    } else if (e.st === 'join') {
      const [sx, sy] = slotPos(e), dx = sx - e.x, dy = sy - e.y, d = Math.hypot(dx, dy), mv = D.enter * dt;
      if (d <= mv + 1) { e.st = 'form'; e.x = sx; e.y = sy; } else { e.x += dx / d * mv; e.y += dy / d * mv; }
    } else {
      const p = slotPos(e); e.x = p[0]; e.y = p[1]; formed.push(e);
      if (e.type === 'sniper' && G.clearT <= 0 && G.dead <= 0) { e.snT -= dt; if (e.snT <= 0) { e.snT = Math.max(1.8, 4 - G.stage * .1) + G.R() * 1.5; e.burst = D.burst; e.bt = .45; } }
    }
    if (e.burst) { e.bt -= dt; if (e.bt <= 0) { e.burst--; e.bt = .12; if (e.y > 0) aimShot(e.x, e.y + 8, D.bullet * 1.25, 0, 1); } }
    const vx = e.x - ox, vy = e.y - oy;
    const tr = e.st === 'form' || e.st === 'hover' ? 0 : (vx || vy) ? Math.atan2(vy, vx) - Math.PI / 2 : e.rot;
    let dr = tr - e.rot; dr = ((dr + Math.PI) % TAU + TAU) % TAU - Math.PI; e.rot += dr * Math.min(1, dt * 10);
    if (!e.bonus && G.dead <= 0 && e.y > 0 && Math.hypot(e.x - G.px, e.y - G.py) < TYPES[e.type].r * .7 + 7) { if (G.inv <= 0 && !G.god) { kill(e); hitPlayer(); } }
  }
  // 급강하 명령
  const qEmpty = !G.q.length;
  if (formed.length && G.dead <= 0 && G.clearT <= 0) {
    G.diveT -= dt * (qEmpty ? 1 : .5);
    const maxD = formed.length + diving <= 4 ? Math.max(D.divers, 3) : D.divers;
    if (G.diveT <= 0 && diving < maxD) {
      const cand = formed.filter(e => e.type !== 'sniper'); const e = cand.length ? cand[Math.floor(G.R() * cand.length)] : null;
      if (e) {
        const tx = clamp(G.px + (G.R() - .5) * 70, 30, W - 30); startDive(e, tx);
        // 6단계부터: 이웃 2기와 편대 돌진
        if (G.stage >= 6 && e.type !== 'guard' && G.R() < (G.stage > 10 ? .65 : .45)) {
          let k = 0; for (const f of formed) if (f !== e && f.st === 'form' && f.row === e.row && Math.abs(f.col - e.col) === 1 && f.type !== 'sniper' && k < 2) { startDive(f, tx + (f.col - e.col) * 30, 40 * ++k); }
        }
      }
      G.diveT = D.diveGap * (.6 + G.R() * .8);
    }
    if (D.formFire) { G.formT += dt * D.formFire * (qEmpty ? 1 : .5); if (G.formT >= 1) { G.formT -= 1; const e = formed[Math.floor(G.R() * formed.length)]; aimShot(e.x, e.y, D.bullet * .8, (G.R() - .5) * .2); } }
  }
  if (G.boss) updBoss(dt);
  // 레이저 경고·발사
  for (const b of G.beams) { b.t += dt; if (b.t > b.warn && b.t < b.warn + b.dur && G.dead <= 0 && Math.abs(G.px - b.x) < b.w / 2 + 4 && G.py > b.y0) hitPlayer(); if (!b.snd && b.t > b.warn) { b.snd = 1; SFX.beam(); } }
  G.beams = G.beams.filter(b => b.t < b.warn + b.dur);
  // 내 총알
  for (const b of G.pb) {
    if (b.k === 'M') { // 유도
      b.tt -= dt; if (b.tt <= 0 || !b.tg || b.tg.dead || b.tg.hp <= 0) { b.tg = nearest(b.x, b.y); b.tt = .15; }
      const sp = Math.min(520, Math.hypot(b.vx, b.vy) + 500 * dt); let a = Math.atan2(b.vy, b.vx);
      if (b.tg) { const ta = Math.atan2(b.tg.y - b.y, b.tg.x - b.x); let da = ((ta - a + Math.PI) % TAU + TAU) % TAU - Math.PI; a += clamp(da, -7 * dt, 7 * dt); }
      b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
    }
    b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < -30 || b.y > H + 20 || b.x < -20 || b.x > W + 20) { b.dead = true; continue; }
    for (const e of G.en) {
      if (e.dead || e.y < 4) continue; const r = TYPES[e.type].r;
      if (Math.abs(b.x - e.x) < r + 2 && Math.abs(b.y - e.y) < r + (b.k === 'L' ? 14 : 6)) {
        if (b.hitList) { if (b.hitList.includes(e)) continue; b.hitList.push(e); } else b.dead = true;
        G.hits++; hurt(e, b.dmg); e.hitT = .06; sparks(b.x, e.y + 6, b.vx, b.vy); if (e.hp <= 0) kill(e); else SFX.hit(); if (b.dead) break;
      }
    }
    const B = G.boss;
    if (!b.dead && B && !B.enter && B.hp > 0) {
      const bd = BOSSES[B.kind];
      if (B.kind === 2 && B.orbs) { for (let i = 0; i < B.orbs; i++) { const a = B.spin + i / B.orbs * TAU, ox = B.x + Math.cos(a) * 58, oy = B.y + Math.sin(a) * 58 * .9; if (Math.hypot(b.x - ox, b.y - oy) < 11) { b.dead = true; SFX.block(); break; } } }
      if (!b.dead && Math.abs(b.x - B.x) < bd.w && Math.abs(b.y - B.y) < bd.h) {
        if (b.hitList) { if (b.hitList.includes(B)) continue; b.hitList.push(B); } else b.dead = true;
        G.hits++; hurt(B, b.dmg); B.hitT = .06; sparks(b.x, b.y, b.vx, b.vy); if (B.hp <= 0) bossDown(); else if (Math.random() < .3) SFX.hit();
      }
    }
  }
  G.pb = G.pb.filter(b => !b.dead); G.en = G.en.filter(e => !e.dead);
  // 적 총알
  for (const b of G.eb) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > H + 10 || b.y < -30 || b.x < -10 || b.x > W + 10) b.dead = true; else if (G.dead <= 0 && Math.hypot(b.x - G.px, b.y - G.py) < 7) { b.dead = true; hitPlayer(); } }
  G.eb = G.eb.filter(b => !b.dead);
  // 아이템
  for (const c of G.caps) {
    c.t += dt; { const dx = G.px - c.x, dy = G.py - c.y, d = Math.hypot(dx, dy); if (G.dead <= 0 && d < 40) { c.x += dx / d * 260 * dt; c.y += dy / d * 260 * dt; } else { c.y += 85 * dt; c.x += Math.sin(c.t * 3) * 20 * dt; } }
    if (G.dead <= 0 && Math.hypot(c.x - G.px, c.y - G.py) < 22) { c.dead = true; takeCap(c); }
    else if (c.y > H + 20) c.dead = true;
  }
  G.caps = G.caps.filter(c => !c.dead);
  // 클리어
  if (G.clearT > 0) { G.clearT -= dt; if (G.clearT <= 0) startStage(G.stage + 1); }
  else if (!G.q.length && !G.en.length && !G.boss && !G.metLeft && G.eliteT <= 0 && G.st > 1) {
    let bonus = 300 * G.stage + (G.miss ? 0 : 1000 * Math.ceil(G.stage / 2));
    if (G.bon) { const b = G.bon; bonus += b.hit * 100 + (b.hit === b.tot ? 10000 + 1000 * G.stage : 0); if (b.hit >= b.tot * .8) G.caps.push({ x: W / 2, y: H * .3, k: b.hit === b.tot ? 'B' : 'P', t: 0 }); }
    addScore(bonus); G.clearT = 1.8; G.clearBonus = bonus; G.eb = []; G.beams = []; SFX.life();
  }
  stepFx(dt);
}
function updElite(e, dt) {
  e.ph += dt; const n = G.stage, D = G.D;
  const ty = 86 + Math.sin(e.ph * 1.3) * 10; e.y += (ty - e.y) * Math.min(1, dt * 1.6); e.x = W / 2 + Math.sin(e.ph * .75) * 115;
  if (e.y < 40 || G.dead > 0 || G.clearT > 0) return;
  e.ft -= dt; if (e.ft > 0) return;
  e.sh = (e.sh || 0) + 1; e.ft = Math.max(.9, 1.7 - n * .025);
  if (e.sh % 3 === 0) ring(e.x, e.y, 10 + Math.min(8, n >> 2), Math.min(190, 110 + n * 3), e.ph);
  else { const k = n >= 12 ? 5 : 3; for (let i = 0; i < k; i++) aimShot(e.x, e.y + 14, D.bullet * .95, (i - (k - 1) / 2) * .16, 1); }
}
function updBoss(dt) {
  const B = G.boss, n = G.stage, D = G.D, T = B.tier; B.t += dt; B.hitT = Math.max(0, B.hitT - dt);
  if (B.hp <= 0) return;
  if (B.que && B.que.length) { const go = B.que.filter(q => B.t >= q[0]); B.que = B.que.filter(q => B.t < q[0]); go.forEach(q => q[1]()); } // 연사 예약은 게임 시간으로(멈춘 동안 터지지 않게)
  B.spin += dt * (B.rage ? 1.6 : .9);
  if (B.enter) { B.y += 130 * dt; if (B.y >= 130) B.enter = false; return; }
  if (!B.rage && B.hp < B.max / 2) { // 2페이즈 변신
    B.rage = true; B.pt = 1.2; G.shake = .4; SFX.warn(); boom(B.x, B.y, 'rd', 30);
    G.texts.push({ x: W / 2, y: H * .4, t: 0, s: '모선 변신! 2페이즈', col: C.rd, k: 1, big: 1 });
    if (B.kind === 2) B.orbs += 2;
  }
  const sp = B.rage ? 1.5 : 1;
  if (B.kind === 0) { B.x = W / 2 + Math.sin(B.t * .6 * sp) * 95; B.y = 130 + Math.sin(B.t * 1.1) * 12; }
  else if (B.kind === 1) { const tx = W / 2 + Math.sin(B.t * .45 * sp) * 70; B.x += (tx - B.x) * Math.min(1, dt * 3); B.y = 110 + Math.sin(B.t * .8) * 8; }
  else { B.x = W / 2 + Math.cos(B.t * .5 * sp) * 80; B.y = 150 + Math.sin(B.t * 1 * sp) * 40; }
  // 나선탄(지속 패턴)
  if (B.spiral > 0) { B.spiral -= dt; B.sT = (B.sT || 0) - dt; if (B.sT <= 0) { B.sT = B.rage ? .07 : .1; const a = B.t * 4.2, s2 = Math.min(190, 120 + n * 2); const arms = B.rage ? 2 + (T > 0 ? 1 : 0) : 1 + (T > 0 ? 1 : 0); for (let i = 0; i < arms; i++) { const aa = a + i / arms * TAU; G.eb.push({ x: B.x, y: B.y, vx: Math.cos(aa) * s2, vy: Math.sin(aa) * s2 }); } } }
  B.pt -= dt; if (B.pt > 0 || G.dead > 0) return;
  B.pt = Math.max(1, 2.2 - n * .04) * (B.rage ? .75 : 1);
  B.ph++;
  if (T >= 1 && B.ph % 4 === 3) { for (const dx of [-60, 0, 60]) G.beams.push({ x: clamp(G.px + dx, 20, W - 20), y0: B.y + 20, w: 16, t: 0, warn: .85 + Math.abs(dx) / 300, dur: .45 }); B.pt += .6; return; } // 2바퀴째부터: 레이저 3줄
  const fan = (k, y0) => { for (let i = 0; i < k; i++) aimShot(B.x, B.y + (y0 || 30), D.bullet, (i - (k - 1) / 2) * .17); };
  const launch = (type, k) => { for (let i = 0; i < k; i++) { const s = i % 2 ? 1 : -1; const e = { type, hp: TYPES[type].hp, col: 0, row: 0, st: 'dive', x: B.x + s * 40, y: B.y + 10, rot: 0, hitT: 0, ph: 0, oneShot: true }; G.en.push(e); startDive(e, clamp(G.px + s * (20 + i * 15), 20, W - 20), i * 30); } };
  const later = (s, f) => (B.que = B.que || []).push([B.t + s, f]);
  if (B.kind === 0) { // 마더 헥스: 부채꼴 → 원형 → 드론 출격 (+2페이즈 나선)
    const p = B.ph % (B.rage ? 4 : 3);
    if (p === 0) fan((n >= 10 ? 7 : 5) + T * 2);
    else if (p === 1) ring(B.x, B.y, 14 + Math.floor(n / 5) * 2, Math.min(200, 115 + n * 3), B.t);
    else if (p === 2) launch('drone', 2 + (B.rage ? 2 : 0));
    else { B.spiral = 1.6; B.pt += .6; }
  } else if (B.kind === 1) { // 트윈 캐논: 양쪽 포대 연사 → 레이저 낙하 → 쌍 레이저
    const p = B.ph % 3;
    if (p === 0) { for (const s of [-1, 1]) for (let i = 0; i < 3 + T; i++) later(i * .11, () => aimShot(B.x + s * 52, B.y + 24, D.bullet * 1.1, 0, 1)); }
    else if (p === 1) { G.beams.push({ x: clamp(G.px, 20, W - 20), y0: B.y + 30, w: 22, t: 0, warn: .9, dur: .7 }); if (B.rage) G.beams.push({ x: clamp(G.px + (G.px < W / 2 ? 90 : -90), 20, W - 20), y0: B.y + 30, w: 22, t: 0, warn: .9, dur: .7 }); }
    else { fan(5 + T * 2, 20); if (B.rage) launch('split', 2); }
  } else { // 오비트 코어: 나선 → 해파리 소환 → 3방향 조준
    const p = B.ph % 3;
    if (p === 0) { B.spiral = 2; B.pt += .8; }
    else if (p === 1) launch('jelly', 3 + (B.rage ? 1 : 0));
    else { for (let i = 0; i < (B.rage ? 3 : 2); i++) later(i * .26, () => fan(3 + T)); }
  }
}
function bossDown() {
  const B = G.boss; const pts = 4000 + 1000 * G.stage; addScore(pts); popText({ x: B.x, y: B.y, t: 0, s: '' + pts, col: C.ye, big: 1 });
  for (let i = 0; i < 5; i++) boom(B.x + (Math.random() - .5) * 80, B.y + (Math.random() - .5) * 60, ['pu', 'pk', 'cy', 'ye', 'wh'][i], 24, 1);
  SFX.big(); G.shake = .7; G.flash = .25; G.hs = .12; gemize(); G.boss = null;
  G.caps.push({ x: B.x - 20, y: B.y, k: 'P', t: 0 }, { x: B.x + 20, y: B.y, k: 'B', t: 1 });
  G.en.forEach(e => { if (e.oneShot) { boom(e.x, e.y, 'cy', 8); e.dead = true; } });
}
function stepFx(dt) {
  bgStep(dt);
  for (const p of G.parts) { p.l += dt; if (!p.ring && !p.fl) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.db) { p.vy += 240 * dt; p.rot += p.vr * dt; p.vx *= .985; } else if (p.sm) { p.vx *= .96; p.vy = p.vy * .96 - 8 * dt; } else { p.vx *= .97; p.vy *= .97; } } }
  G.parts = G.parts.filter(p => p.l < p.m);
  for (const t of G.texts) t.t += dt; G.texts = G.texts.filter(t => t.t < 1.1);
  G.shake = Math.max(0, G.shake - dt); G.mf = Math.max(0, (G.mf || 0) - dt); G.disp += (G.score - G.disp) * Math.min(1, dt * 10);
  for (const s of stars) { s.y += dt * [.02, .05, .11][s.l]; if (s.y > 1) { s.y -= 1; s.x = Math.random(); } }
  for (const j of junk) { j.y += dt * (.025 + j.z * .05) * (G.clearT > 0 ? 3 : 1); j.r += j.vr * dt; if (j.y > 1.05) { j.y = -.05; j.x = Math.random(); } }
  for (const d of dust) { d.y += dt * d.v * (G.clearT > 0 ? 3 : 1); if (d.y > 1.05) { d.y = -.05; d.x = Math.random(); } }
}

/* ---------- 그리기 ---------- */
function draw() {
  const { s, dpr, ox, oy, cw, ch } = lay;
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#02010a'; x.fillRect(0, 0, cw, ch);
  if (ox > 40) { // PC 양옆: 같은 성운을 넓혀 빈 검정을 채움(단계가 바뀔 때만 다시 그려 둠, 매 프레임은 양옆 띠 복사만)
    const nl = SP.tnebS, nb = nl ? nl((Math.max(1, G.stage) - 1) % 3) : nebOf(), c = cw * dpr | 0, h = ch * dpr | 0, sn = SP.scn ? SP.scn.neb.filter(Boolean).length : 0;
    if (!lay.side || lay.side.nb !== nb || lay.side.sn !== sn) {
      const sc = lay.side && lay.side.c.width === c && lay.side.c.height === h ? lay.side.c : document.createElement('canvas'); sc.width = c; sc.height = h; const q = sc.getContext('2d');
      if (SP.scn) sceneSide(q, c, h, ox * dpr); else { const sh2 = Math.min(H, W * ch / cw); q.drawImage(nb, 0, (H - sh2) / 2, W, sh2, 0, 0, c, h); q.globalCompositeOperation = 'lighter'; q.globalAlpha = .45; q.drawImage(nb, 0, (H - sh2) / 2, W, sh2, 0, 0, c, h); q.globalAlpha = 1; if (SP.pond) pondSide(q, c, h, ox * dpr, dpr); q.globalCompositeOperation = 'source-over'; }
      const o = ox * dpr, a = q.createLinearGradient(o - 80 * dpr, 0, o, 0), b = q.createLinearGradient(c - o, 0, c - o + 80 * dpr, 0); a.addColorStop(0, '#02010a00'); a.addColorStop(1, '#02010add'); b.addColorStop(0, '#02010add'); b.addColorStop(1, '#02010a00');
      q.fillStyle = a; q.fillRect(o - 80 * dpr, 0, 80 * dpr, h); q.fillStyle = b; q.fillRect(c - o, 0, 80 * dpr, h); lay.side = { c: sc, nb, sn };
    }
    const o = Math.ceil(ox * dpr); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(lay.side.c, 0, 0, o, h, 0, 0, o, h); x.drawImage(lay.side.c, c - o, 0, o, h, c - o, 0, o, h); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const st of stars) { const px = st.x * cw; if (px > ox - 4 && px < cw - ox + 4) continue; x.fillStyle = ['#ffffff44', '#ffffff88', '#ffffffcc'][st.l]; x.fillRect(px, st.y * ch, st.l + 1, st.l + 1); }
  }
  if (lay.tiny) hudSide(); else if (lay.rot) { if (ox >= 120 && ch >= 430) sideBig(); } else if (ox > 160) sidePanels();
  const sh = G.shake > 0 ? G.shake * 8 : 0, kx = sh ? (Math.random() - .5) * sh : 0, ky = sh ? (Math.random() - .5) * sh : 0;
  if (lay.rot) x.setTransform(0, s * dpr, -s * dpr, 0, (lay.fe + kx * s) * dpr, (lay.ff + ky * s) * dpr); // 눕힌 판: 판 (x,y) → 화면 (fe - y·s, ff + x·s)
  else x.setTransform(s * dpr, 0, 0, s * dpr, (ox + kx * s) * dpr, (oy + ky * s) * dpr);
  x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
  const neb = nebOf(), ny = (G.t * 12) % H, nx = -30 - (G.px - W / 2) * .15; x.drawImage(neb, nx, ny - H, W + 60, H); x.drawImage(neb, nx, ny, W + 60, H); bgDraw(); // r4: 성운은 기체 좌우 이동의 0.15배로 시차
  { const busy = G.en.length + (G.boss ? 12 : 0), ja = busy > 10 ? .45 : busy > 0 ? .7 : 1, jx = (G.px - W / 2); // 먼 잔해: 적이 적을 때(웨이브 사이) 더 진하게
    const jn = SP.pond ? 0 : (window.devicePixelRatio || 1) >= 2 ? 12 : junk.length; // f5: 휴대폰(DPR≥2)은 12개
    for (let i = 0; i < jn; i++) { const j = junk[i], fs = (SP.scn && SP.scn.deb || SP.junk)[j.k][((j.r / TAU * JR) % JR + JR | 0) % JR], sc = .45 + j.z * .6, w = fs.w * sc, h = fs.h * sc;
      x.globalAlpha = (.18 + j.z * .32) * ja; x.drawImage(fs.c, ((j.x * (W + 40) - 20 - jx * j.z * .25) % (W + 40) + W + 40) % (W + 40) - 20 - w / 2, j.y * H - h / 2, w, h); } x.globalAlpha = 1; }
  for (const st of stars) { x.fillStyle = (SP.starC || ['#ffffff55', '#ffffff99', '#ffffffee'])[st.l]; const z = st.l + 1; x.fillRect(st.x * W, st.y * H, z * .8, z * (G.clearT > 0 ? 6 : 1.4)); }
  x.fillStyle = SP.dustC || '#cfe6ff'; for (const d of dust) { x.globalAlpha = d.a; x.fillRect(d.x * W, d.y * H, 1, d.l); } x.globalAlpha = 1; // 가까운 빠른 먼지 줄(속도감)
  for (const b of G.beams) { // 경고선 → 레이저 기둥
    if (b.t < b.warn) { x.globalAlpha = .35 + .35 * Math.sin(b.t * 30); x.fillStyle = C.rd; x.fillRect(b.x - 1, b.y0, 2, H); x.globalAlpha = 1; }
    else { const f = 1 - (b.t - b.warn) / b.dur; x.globalAlpha = .5 + .5 * f; x.fillStyle = C.cy; x.fillRect(b.x - b.w / 2, b.y0, b.w, H); x.fillStyle = '#fff'; x.fillRect(b.x - b.w / 5, b.y0, b.w / 2.5, H); x.globalAlpha = 1; }
  }
  for (const c of G.caps) { spr(x, SP.dot[{ P: 'ye', L: 'pk', M: 'gr', S: 'cy', B: 'or', O: 'pu' }[c.k]], c.x, c.y, 0, 2.2, .45); spr(x, SP.cap[c.k], c.x, c.y, lay.rot ? -Math.PI / 2 : 0, 1.1 + .1 * Math.sin(c.t * 12)); }
  const fr = (G.t * 2.5 | 0) % 2;
  for (const e of G.en) {
    if (e.st === 'rock') { spr(x, SP[e.type][e.v || 0], e.x, e.y, e.rot); if (e.hitT > 0) { x.globalCompositeOperation = 'lighter'; spr(x, SP[e.type][e.v || 0], e.x, e.y, e.rot, 1, .7); x.globalCompositeOperation = 'source-over'; } continue; }
    if (e.type === 'elite') {
      const sp = SP[e.hp < e.max / 2 ? 'elite1' : 'elite'][fr]; spr(x, SP.flame, e.x - 26, e.y - 22, 0, .9); spr(x, SP.flame, e.x + 26, e.y - 22, 0, .9);
      spr(x, sp, e.x, e.y, 0, 1.15); if (e.hitT > 0) { x.globalCompositeOperation = 'lighter'; spr(x, sp, e.x, e.y, 0, 1.15, .75); x.globalCompositeOperation = 'source-over'; }
      x.fillStyle = '#00000088'; x.fillRect(e.x - 26, e.y - 34, 52, 4); x.fillStyle = C.ye; x.fillRect(e.x - 26, e.y - 34, 52 * Math.max(0, e.hp) / e.max, 4); continue;
    }
    let sp = SP[e.type][fr]; const hurt = e.hp < TYPES[e.type].hp;
    if (hurt) { if (e.type === 'prism') sp = SP.prism1[fr]; else if (e.type === 'guard') sp = SP.guard1[fr]; else if (e.type === 'split') sp = SP.split1[fr]; else if (e.type === 'sniper') sp = SP.sniper1[fr]; }
    if (e.lead) { const pr = .5 + .5 * Math.sin(G.t * 8); x.strokeStyle = C.ye; x.globalAlpha = .55 + .35 * pr; x.lineWidth = 1.6; x.beginPath(); x.arc(e.x, e.y, 27 + pr * 2, 0, TAU); x.stroke(); x.globalAlpha = 1; }
    const es = e.type === 'jelly' ? ESW : ES; spr(x, sp, e.x, e.y, e.rot, es);
    if (e.hitT > 0) { x.globalCompositeOperation = 'lighter'; spr(x, sp, e.x, e.y, e.rot, es * 1.05, .9); spr(x, sp, e.x, e.y, e.rot, es, .6); x.globalCompositeOperation = 'source-over'; } // 맞으면 하얗게 번쩍 // 맞으면 하얗게 번쩍
    if (e.burst) spr(x, SP.dot.pk, e.x, e.y + 10, 0, .9);
    if (e.st === 'hover' && e.ht > .8) { x.strokeStyle = C.or; x.globalAlpha = .6; x.lineWidth = 1.5; x.beginPath(); x.arc(e.x, e.y, 10 + (1.4 - e.ht) * 30, 0, TAU); x.stroke(); x.globalAlpha = 1; }
    if (e.cap && (G.t * 4 | 0) % 2) spr(x, SP.dot[{ P: 'ye', L: 'pk', M: 'gr', S: 'cy', B: 'or', O: 'pu' }[e.cap]], e.x, e.y - 18, 0, .7);
  }
  const B = G.boss;
  if (B && !B.enter && !lay.rot && !lay.tiny) hudBack(true); // 눕힌 판은 HUD 가 판 밖 띠라 필요 없음. r4: 보스전 HUD 판은 보스 뒤에(보스가 왼쪽 끝에 와도 안테나·윗테두리가 가려지지 않음), 글씨만 hud()에서 위에
  if (B) {
    const bs = (B.tier ? SP.bossT[B.kind][(B.tier - 1) % 3] : SP['boss' + B.kind])[B.rage ? 1 : 0], al = B.hitT > 0 ? .55 : undefined;
    const fl = (fx, fy, k) => { const f = .8 + Math.random() * .4; spr(x, SP.flame, fx, fy, 0, k * f); spr(x, SP.dot.wh, fx, fy + 2, 0, k * .45 * f); };
    const lookX = clamp((G.px - B.x) / 60, -1, 1), lookY = clamp((G.py - B.y) / 200, -1, 1);
    if (B.kind === 0) {
      spr(x, SP.bossRing, B.x, B.y, B.spin * .5); fl(B.x - 62, B.y - 40, 1.1); fl(B.x + 62, B.y - 40, 1.1);
      spr(x, bs, B.x, B.y, 0, 1, al);
      for (let i = 0; i < 6; i++) { const a = -B.spin * 1.4 + i / 6 * TAU; spr(x, SP.dot[i % 2 ? 'pk' : 'cy'], B.x + Math.cos(a) * 78, B.y + Math.sin(a) * 78, 0, .45); }
      const pr = 1 + .12 * Math.sin(B.t * 6); spr(x, SP.dot[B.rage ? 'rd' : 'pk'], B.x, B.y, 0, 2.2 * pr, .8); spr(x, SP.iris, B.x + lookX * 5, B.y + lookY * 4, 0, 1);
    } else if (B.kind === 1) {
      fl(B.x - 34, B.y - 50, 1.2); fl(B.x + 34, B.y - 50, 1.2);
      spr(x, bs, B.x, B.y, 0, 1, al);
      for (const sd of [-1, 1]) { const tx = B.x + sd * 54, ty = B.y + 6, a = Math.atan2(G.py - ty, G.px - tx); x.save(); x.translate(tx, ty); x.rotate(a); x.fillStyle = '#0b2840'; x.fillRect(4, -4.5, 24, 9); x.strokeStyle = B.rage ? C.or : C.ye; x.lineWidth = 1.2; x.strokeRect(4, -4.5, 24, 9); x.fillStyle = '#ffffff30'; x.fillRect(6, -3, 20, 2); x.fillStyle = B.rage ? C.rd : C.ye; x.fillRect(26, -3, 3, 6); x.restore(); spr(x, SP.dot[B.rage ? 'or' : 'ye'], tx, ty, 0, .7); }
      spr(x, SP.dot[B.rage ? 'rd' : 'cy'], B.x, B.y - 42, 0, .8 + .3 * Math.sin(B.t * 8));
    } else {
      const ringC = (B.rage ? C.rd : B.tier ? SP.tierC[(B.tier - 1) % 3] : C.gr), half = (back) => { x.save(); x.translate(B.x, B.y); x.rotate(-.35); x.beginPath(); x.ellipse(0, 0, 62, 15, 0, back ? Math.PI : 0, back ? TAU : Math.PI); x.strokeStyle = ringC + (back ? '55' : 'bb'); x.lineWidth = 3; x.stroke(); x.restore(); };
      half(true); spr(x, bs, B.x, B.y, 0, 1, al); half(false);
      spr(x, SP.dot[B.rage ? 'rd' : 'gr'], B.x, B.y, 0, 1.6 + .2 * Math.sin(B.t * 5), .7); spr(x, SP.iris, B.x + lookX * 5, B.y + lookY * 5, 0, 1.15);
      for (let i = 0; i < B.orbs; i++) { const a = B.spin + i / B.orbs * TAU; spr(x, B.tier ? SP.orbT[(B.tier - 1) % 3] : SP.orb, B.x + Math.cos(a) * 58, B.y + Math.sin(a) * 58 * .9, B.spin * 2); }
    }
  }
  let pbd = 0; const pbs = () => { pbd = 1; for (const b of G.pb) { const s2 = b.k === 'L' ? SP.lz : b.k === 'M' ? SP.ms : b.side ? (b.dmg < .9 ? SP.pbs : SP.pb) : b.dmg >= .9 && G.power >= 4 ? SP.pbb : SP.pb; spr(x, s2, b.x, b.y, b.k === 'M' ? Math.atan2(b.vx, -b.vy) : b.vx ? Math.atan2(b.vx, -b.vy) : 0); } };
  if (G.dead <= 0 && G.mode === 'play' && !(G.inv > 0 && !G.nova && (G.t * 12 | 0) % 2)) {
    const sx = SP.sx, fp = sx ? sx.fl : [7, 25]; if (fp) { const fl = .9 + Math.random() * .5; spr(x, SP.flame, G.px - fp[0], G.py + fp[1], 0, fl * 1.2); spr(x, SP.flame, G.px + fp[0], G.py + fp[1], 0, fl * 1.2); }
    if (SP.trail) { const tr = G.trl || (G.trl = []); if (tr.length && G.t - tr[0][2] > .2) tr.length = 0; if (!tr.length || G.t - tr[0][2] > .045) { tr.unshift([G.px, G.py + 18, G.t]); tr.c = (tr.c || 0) + 1; } if (tr.length > 12) tr.length = 12; if (window.NRTrail) NRTrail(x, SP.trail, tr.map(p => [p[0], p[1] + (G.t - p[2]) * 140]).reverse(), 11, G.t, tr.c - tr.length); }
    if (sx) {
      const d = SP.shipDes; pbs(); if (d === 'cat') catTail(x); else if (d === 'ufo') ufoBeam(x); else if (d === 'aurora') seraphTrail(x); else if (sx.back) sx.back(x); else lean(lagX(), .14);
      spr(x, SP.fr[SP.fr.ok && sx.n ? (G.t * sx.fps | 0) % sx.n : 0], G.px, G.py, (G.ktl || 0) + (d === 'ufo' ? Math.sin(G.t * 2.6) * .04 : 0), PS); if (d === 'ufo') ufoLamps(x); else if (d === 'dragon') dragonTail(x); else if (sx.front) sx.front(x);
    } else { if (SP.kmini) kiteTail(x); spr(x, SP.ship, G.px, G.py, SP.kmini ? G.ktl || 0 : 0, PS); }
    for (let i = 0; i < G.pods; i++) spr(x, SP.pod, G.podPos[i][0], G.podPos[i][1], 0, 1.3);
    if (G.mf > 0) { x.globalCompositeOperation = 'lighter'; spr(x, SP.dot.wh, G.px, G.py - (sx ? sx.my : 31), 0, .75 + G.mf * 8, .9); x.globalCompositeOperation = 'source-over'; } // 총구 번쩍
    if (G.shield) { x.strokeStyle = C.cy + 'aa'; x.lineWidth = 2; x.beginPath(); x.arc(G.px, G.py, (sx ? sx.sr : SP.kmini ? 42 : 34) + Math.sin(G.t * 8), 0, TAU); x.stroke(); }
  }
  if (!pbd) pbs();
  for (const p of G.parts) if (p.sm && p.l >= 0) { const f = 1 - p.l / p.m; spr(x, SP.smoke, p.x, p.y, 0, p.r / 16 * (1.6 - f * .8), .72 * Math.min(1, f * 1.4)); } // 연기(덧칠 없이 탁하게)
  x.globalCompositeOperation = 'lighter';
  for (const p of G.parts) {
    if (p.sm || p.l < 0) continue; const f = 1 - p.l / p.m;
    if (p.fb) { spr(x, SP.fire, p.x, p.y, 0, p.r / 16 * (.6 + Math.sqrt(1 - f) * .8), Math.min(1, f * 1.8)); continue; }
    if (p.gl) { spr(x, SP.dot[p.k] || SP.dot.or, p.x, p.y, 0, p.r / 8, .25 * f); continue; }
    if (p.db) { spr(x, SP.deb[p.k] || SP.deb.wh, p.x, p.y, p.rot, p.sz, f); continue; }
    if (p.ring) { x.globalAlpha = f; x.strokeStyle = C[p.k]; x.lineWidth = 3 * f + .5; x.beginPath(); x.arc(p.x, p.y, 6 + (1 - f) * (p.rr || 34), 0, TAU); x.stroke(); }
    else if (p.sh) { x.globalAlpha = f; x.strokeStyle = C[p.k]; x.lineWidth = 1.6; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * .045, p.y - p.vy * .045); x.stroke(); }
    else if (p.fl) { spr(x, SP.dot.wh, p.x, p.y, 0, p.r / 8 * (.5 + (1 - f) * .5), Math.sqrt(f)); }
    else spr(x, SP.dot[p.k], p.x, p.y, 0, p.sz * (0.5 + f * .7), f);
  }
  for (const g of G.gems) { const tw = .8 + .4 * Math.sin(G.t * 20 + g.x); spr(x, SP.dot.ye, g.x, g.y, 0, .55 * tw); }
  if (G.nova) drawNova(x, G.nova, G.nova.t / .8, SP.shipDes);
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  for (const b of G.eb) spr(x, b.alt ? SP.eb2 : SP.eb, b.x, b.y); // r4: 적탄은 적·폭발보다 나중에(맨 위) 그려 늘 보이게
  if (G.flash > 0) { x.globalAlpha = Math.min(.6, G.flash * 5); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.globalAlpha = 1; } // 하얀 번쩍(배경은 비쳐 보이게)
  for (const t of G.texts) { x.globalAlpha = t.lb ? (t.t < .6 ? 1 : Math.max(0, 1 - (t.t - .6) / .5)) : 1 - t.t / 1.1; x.fillStyle = t.col; x.font = t.lb ? fz(20) + 'px ' + FONT_K : t.k ? fz(t.big ? 20 : 15) + 'px ' + FONT_K : fz(t.big ? 14 : 10) + 'px ' + FONT_N; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = '#000'; x.lineJoin = 'round'; const pop = t.t < .12 ? 1.4 - t.t / .12 * .4 : 1;
    const u = Math.min(1, t.t / .15), ty = t.y - 14 * (1 - (1 - u) * (1 - u)) - t.t * 30; // f5: 검은 외곽 3px + 처음 0.15초 위로 14 튀어 섬광 중심을 벗어남
    if (lay.rot) { const hw = x.measureText(t.s).width * pop / 2 + 8; x.save(); x.translate(clamp(t.x - (t.y - ty), 14, W - 14), hw * 2 >= H ? H / 2 : clamp(t.y, hw, H - hw)); x.rotate(-Math.PI / 2); x.scale(pop, pop); x.strokeText(t.s, 0, 0); x.fillText(t.s, 0, 0); x.restore(); continue; } // 눕힌 판: 글씨는 똑바로, 떠오르는 방향도 화면 위쪽(판에서는 왼쪽)
    { const hw = x.measureText(t.s).width * pop / 2 + 8; t.x = hw * 2 >= W ? W / 2 : clamp(t.x, hw, W - hw); } /* 글씨가 필드 밖으로 잘리지 않게 가둠 */
    if (pop !== 1) { x.save(); x.translate(t.x, ty); x.scale(pop, pop); x.strokeText(t.s, 0, 0); x.fillText(t.s, 0, 0); x.restore(); } else { x.strokeText(t.s, t.x, ty); x.fillText(t.s, t.x, ty); } }
  x.globalAlpha = 1;
  if (lay.rot) { x.restore(); hudLand(); } else {
  if (G.ldT !== undefined && G.ldT < 1.6) lastDeath(G.ldT);
  hud();
  x.restore();
  x.strokeStyle = '#ff3d9a55'; x.lineWidth = 1.5 / s; if (ox > 2) { x.beginPath(); x.moveTo(0, 0); x.lineTo(0, H); x.moveTo(W, 0); x.lineTo(W, H); x.stroke(); } }
  { const pb = hudBtns.querySelector('[data-k=p]'), o = G.pauseLeft > 0 || paused ? '1' : '.35'; if (pb.style.opacity !== o) pb.style.opacity = o; }
  if (bombBtn.style.display !== 'none') { const near = !lay.rot && G.px > W - 70 && G.py > H - 80, o = near ? '.22' : ''; if (bombBtn.style.opacity !== o) bombBtn.style.opacity = o; const t = BOMB_IC + '필살기<i>' + G.bombs + '</i>'; if (bombBtn._t !== t) { bombBtn._t = t; bombBtn.innerHTML = t; } bombBtn.disabled = G.bombs <= 0; }
}
// 마지막 사망(r3 비평 4): 느린 화면 동안 가장자리 붉은 비네트 α.3, '격추!' 40px+검은 외곽 4px, 1.2초까지 그대로 → 0.4초 흐려짐
function lastDeath(t) {
  const a = t < 1.2 ? 1 : Math.max(0, 1 - (t - 1.2) / .4);
  if (!lay.vg) { const g = x.createRadialGradient(W / 2, H / 2, H * .22, W / 2, H / 2, H * .62); g.addColorStop(0, '#ff1a2e00'); g.addColorStop(1, '#ff1a2e'); lay.vg = g; }
  x.globalAlpha = .3 * a; x.fillStyle = lay.vg; x.fillRect(0, 0, W, H);
  const pop = t < .15 ? 1.5 - t / .15 * .5 : 1; x.globalAlpha = a; x.save(); x.translate(W / 2, H * .4); x.scale(pop, pop);
  x.font = Math.max(40, 40 / lay.s) + 'px ' + FONT_K; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = Math.max(8 / lay.s, 6); x.strokeStyle = '#000'; x.strokeText('격추!', 0, 0); x.fillStyle = C.rd; x.shadowColor = C.rd; x.shadowBlur = 14; x.fillText('격추!', 0, 0); x.shadowBlur = 0;
  x.restore(); x.globalAlpha = 1; x.textBaseline = 'alphabetic';
}
function neon(t, px, py, size, col, font, align) {
  x.font = size + 'px ' + (font || FONT_N); x.textAlign = align || 'center'; x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 12; x.fillText(t, px, py); x.shadowBlur = 0;
}
const WNAME = { P: '기본포', L: '레이저', M: '미사일' };
const fz = n => Math.max(n, 12 / lay.s); // HUD 글씨: 화면에서 12px 이상(휴대폰에서도 읽히게)
function hudBack(bon) { // HUD 뒤 어둠 띠 + 보스전 판(r3: α.85, 글씨가 섞이지 않게)
  if (!lay.hg) { const g = x.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, '#02010ae0'); g.addColorStop(1, '#02010a00'); lay.hg = g; } x.fillStyle = lay.hg; x.fillRect(0, 0, W, 96);
  if (bon) { x.fillStyle = '#02010ad9'; x.beginPath(); x.roundRect ? x.roundRect(2, 0, 240, 112, 6) : x.rect(2, 0, 240, 112); x.fill(); x.strokeStyle = '#b06bff55'; x.lineWidth = 1; x.stroke(); }
}
function hud() {
  const B = G.boss, bon = B && !B.enter, tiny = lay.tiny;
  if (!bon && !tiny) hudBack(false);
  if (bon) { // 보스 체력 막대: 폭 220·높이 10, 단계 글씨는 숨김
    const bx = 10, bw = 220, by = 8, f = Math.max(0, B.hp) / B.max; x.fillStyle = '#000000aa'; x.fillRect(bx - 2, by - 2, bw + 4, 14); x.fillStyle = '#ffffff22'; x.fillRect(bx, by, bw, 10);
    x.fillStyle = B.rage ? C.rd : BOSSES[B.kind].col; x.fillRect(bx, by, bw * f, 10); x.fillStyle = '#ffffff66'; x.fillRect(bx, by, bw * f, 3);
    x.strokeStyle = '#ffffffaa'; x.lineWidth = 1; x.strokeRect(bx - .5, by - .5, bw + 1, 11);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.font = fz(13) + 'px ' + FONT_K; x.lineWidth = 3; x.strokeStyle = '#000'; const nm = BOSSES[B.kind].name + (B.tier ? ' Mk.' + (B.tier + 1) : ''), ny = tiny ? by + 16 + fz(13) * .8 : by + 27; x.strokeText(nm, bx, ny); x.fillText(nm, bx, ny);
  }
  if (!tiny) { // 판이 아주 작을 때(tiny)는 점수·무기·단계·콤보를 판 밖 왼쪽(hudSide)에 그림
  if (bon) { const a = clamp((230 - B.x) / 40, 0, 1) * clamp((215 - B.y) / 40, 0, 1); // 보스 몸이 점수 글씨 밑으로 들어오면(왼쪽 위) 글씨 뒤에만 작은 어둠 판 → 숫자가 몸 무늬와 안 섞임
    if (a > 0) { x.fillStyle = 'rgba(2,1,10,' + (.78 * a).toFixed(2) + ')'; x.beginPath(); x.roundRect ? x.roundRect(5, 43, 132, 64, 5) : x.rect(5, 43, 132, 64); x.fill(); } }
  x.save(); if (bon) x.translate(0, 34);
  x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = fz(13) + 'px ' + FONT_N;
  if (bon) { x.lineWidth = 3; x.strokeStyle = '#000'; x.lineJoin = 'round'; x.strokeText(Math.round(G.disp).toLocaleString(), 10, 26); } x.fillText(Math.round(G.disp).toLocaleString(), 10, 26);
  x.fillStyle = '#ffd23f'; x.font = fz(8) + 'px ' + FONT_N; x.fillText('HI ' + Math.max(G.best, G.score).toLocaleString(), 10, 26 + fz(8) + 6);
  const wy = 26 + fz(8) + 6 + fz(12) + 4, wc = { P: C.ye, L: C.pk, M: C.gr }[G.wpn];
  x.fillStyle = wc; x.font = fz(12) + 'px ' + FONT_K; x.fillText(WNAME[G.wpn], 10, wy); const ww = x.measureText(WNAME[G.wpn]).width;
  for (let i = 0; i < 4; i++) { x.fillStyle = i < G.power ? wc : '#ffffff26'; x.fillRect(16 + ww + i * 9, wy - 9, 7, 9); }
  x.restore();
  let ly = 90, dn = 0; // 가운데 글(단계·사건): 좁은 폰에서 왼쪽 점수나 소리 단추와 겹치면 콤보 줄 아래 오른쪽으로 내림. l: 왼쪽 글의 오른쪽 끝, y: 글 밑줄, top: 글 위 끝, m: 폭을 잴 글(9→10마리에서 자리가 튀지 않게 가장 긴 글로 잼)
  const mid = (t, n, font, col, l, y, top, m = t) => { x.font = fz(n) + 'px ' + font; const h = x.measureText(m).width / 2; if (l > W / 2 - h || lay.oy + top * lay.s < 44 && W / 2 + h > (lay.cw - 134 - lay.ox) / lay.s) dn = 1;
    x.fillStyle = col; x.textAlign = dn ? 'right' : 'center'; if (!dn) return x.fillText(t, W / 2, y); ly += fz(n) + 3; x.lineWidth = 5; x.strokeStyle = '#000'; x.lineJoin = 'round'; x.strokeText(t, W - 10, ly); x.fillText(t, W - 10, ly); };
  const end = (t, n) => { x.font = fz(n) + 'px ' + FONT_N; return 16 + x.measureText(t).width; };
  if (!bon) mid('STAGE ' + G.stage, 9, FONT_N, C.pk, end(Math.round(G.disp).toLocaleString(), 13), 22, 10);
  if (G.ev && !G.boss) { const E = EVN[G.ev], b = G.bon, tx = n => E[0] + (b ? ' ' + n + '/' + b.tot : ''); mid(tx(b && b.hit), 12, FONT_K, E[2], end('HI ' + Math.max(G.best, G.score).toLocaleString(), 8), 28 + fz(12), 28, tx(b && b.tot)); }
  if (G.combo >= 3) { // 콤보: 오른쪽, 숫자 크게 한 줄 + 줄어드는 막대
    const rx = W - 10, cy = 74, a = Math.min(1, G.comboT * 2); x.globalAlpha = a; x.textAlign = 'right';
    x.lineWidth = 5; x.strokeStyle = '#000'; x.lineJoin = 'round'; // f5: 윗줄 적 위에서도 읽히게 검은 외곽
    x.font = fz(9) + 'px ' + FONT_N; x.fillStyle = C.cy; const lab = ' COMBO' + (G.cmul > 1 ? ' ×' + G.cmul.toFixed(1) : ''); x.strokeText(lab, rx, cy); x.fillText(lab, rx, cy); const lw = x.measureText(lab).width;
    x.fillStyle = G.cmul > 1 ? C.ye : '#fff'; x.font = fz(G.combo >= 16 ? 16 : 14) + 'px ' + FONT_N; x.strokeText(G.combo + '', rx - lw, cy); x.fillText(G.combo + '', rx - lw, cy);
    x.fillStyle = '#ffffff22'; x.fillRect(rx - 70, cy + 5, 70, 3); x.fillStyle = G.cmul > 1 ? C.ye : C.cy; x.fillRect(rx - 70, cy + 5, 70 * G.comboT / 1.6, 3); x.globalAlpha = 1;
  } else if (G.comboEnd) { // f5: 끝난 콤보 'N COMBO'는 떠다니지 않고 같은 오른쪽 고정 칸에서 사라짐(윗줄 적 뒤로 겹치지 않게)
    const rx = W - 10, cy = 74; x.globalAlpha = Math.min(1, G.comboEnd.t / .5); x.textAlign = 'right'; x.lineWidth = 5; x.strokeStyle = '#000'; x.lineJoin = 'round';
    x.font = fz(9) + 'px ' + FONT_N; x.fillStyle = C.cy; x.strokeText(' COMBO', rx, cy); x.fillText(' COMBO', rx, cy); const lw = x.measureText(' COMBO').width;
    x.fillStyle = '#fff'; x.font = fz(14) + 'px ' + FONT_N; x.strokeText(G.comboEnd.n + '', rx - lw, cy); x.fillText(G.comboEnd.n + '', rx - lw, cy); x.globalAlpha = 1;
  }
  }
  hudMid();
}
function hudMid() { // 목숨·필살기·가운데 큰 글씨·멈춤 가림막(세로 판·눕힌 판 공통)
  for (let i = 0; i < Math.min(G.lives - (G.dead > 0 ? 0 : 1), 5); i++) spr(x, SP.ship, 16 + i * 20, H - 16, lay.rot ? Math.PI / 2 : 0, SP.sx ? 21 / SP.ship.w : SP.kmini ? .46 : .55);
  x.fillStyle = C.or; x.font = fz(9) + 'px ' + FONT_N; x.textAlign = 'left'; x.fillText('B×' + G.bombs, 18 + Math.min(Math.max(G.lives - (G.dead > 0 ? 0 : 1), 0), 5) * 20 + 4, H - 11);
  x.fillStyle = '#ffffff22'; x.fillRect(10, H - 5, 70, 3); x.fillStyle = C.or; x.fillRect(10, H - 5, 70 * G.charge / 60, 3);
  const bT = G.stage === 1 ? 3 : 1.8;
  if (G.mode === 'play' && G.st < bT && G.clearT <= 0) {
    const a = G.st < bT - .9 ? 1 : Math.max(0, .35 * (bT - G.st) / .9); x.globalAlpha = a;
    neon('STAGE ' + G.stage, W / 2, H * .42, 18, C.ye);
    const E = G.ev && EVN[G.ev];
    neon(G.boss ? '⚠ 모선 ' + BOSSES[G.boss.kind].name + ' 출현' : E ? E[0] : G.stage === 1 ? '편대를 모두 격추하라!' : '준비!', W / 2, H * .42 + 32, 17, G.boss ? C.rd : E ? E[2] : C.cy, FONT_K);
    if (E) { x.fillStyle = '#ffffffdd'; x.font = '13px ' + FONT_K; x.textAlign = 'center'; x.fillText(E[1], W / 2, H * .42 + 56); }
    if (G.stage === 1 && G.t < 4) { x.fillStyle = '#ffffffcc'; x.font = '14px ' + FONT_K; const touch = matchMedia('(pointer:coarse)').matches; x.fillText(touch ? '화면을 끌어서 이동 · 자동 발사' : '마우스나 방향키로 이동 · 자동 발사', W / 2, H * .42 + 62); x.fillText(touch ? '💥 버튼: 필살기' : '스페이스·우클릭: 필살기', W / 2, H * .42 + 84); }
    x.globalAlpha = 1;
  }
  if (G.clearT > 0) { neon('STAGE CLEAR', W / 2, H * .4, 16, C.gr); neon('+' + G.clearBonus.toLocaleString(), W / 2, H * .4 + 28, 12, C.ye);
    if (G.bon) neon(G.bon.hit === G.bon.tot ? 'PERFECT! ' + G.bon.hit + '/' + G.bon.tot : '명중 ' + G.bon.hit + '/' + G.bon.tot, W / 2, H * .4 + 56, 16, G.bon.hit === G.bon.tot ? C.ye : C.cy, FONT_K);
    else if (!G.miss) neon('NO MISS 보너스', W / 2, H * .4 + 56, 15, C.cy, FONT_K); }
  if (paused) { // 멈춘 동안은 화면을 가려 총알 위치를 미리 볼 수 없게
    x.fillStyle = '#02010a'; x.fillRect(0, 0, W, H); neon('PAUSE', W / 2, H * .42, 20, C.cy); x.fillStyle = '#fff'; x.font = '15px ' + FONT_K; x.textAlign = 'center';
    x.fillText('화면을 누르면 3초 뒤 계속', W / 2, H * .42 + 34); x.fillStyle = '#ffffff88'; x.font = '13px ' + FONT_K;
    x.fillText(G.autoP ? '자동 멈춤은 횟수에 들어가지 않아요' : '남은 멈춤 ' + G.pauseLeft + '회 (한 판에 1번)', W / 2, H * .42 + 60);
  } else if (G.cd > 0) { x.fillStyle = '#02010a66'; x.fillRect(0, 0, W, H); neon('' + Math.ceil(G.cd), W / 2, H * .45, 40, C.ye); x.fillStyle = '#fff'; x.font = '14px ' + FONT_K; x.fillText('준비!', W / 2, H * .45 + 34); }
}
/* 큰 화면(눕힌 판) HUD: 판 위 HB 높이 띠에 점수·무기·단계·콤보(판을 가리지 않음), 판 안 공통 글씨는 W·H 를 잠깐 640·360 으로 바꿔 hudMid() 로 그림 */
function hudLand() {
  const { s, dpr, ox, oy } = lay, HB = lay.hb, L1 = HB * .46, L2 = HB * .86, BW = H, B = G.boss, bon = B && !B.enter;
  x.setTransform(s * dpr, 0, 0, s * dpr, ox * dpr, oy * dpr);
  x.fillStyle = '#02010a'; x.fillRect(0, 0, BW, HB); x.fillStyle = '#ff3d9a55'; x.fillRect(0, HB - 1, BW, 1);
  x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.lineJoin = 'round';
  x.fillStyle = '#fff'; x.font = fz(13) + 'px ' + FONT_N; const sc = Math.round(G.disp).toLocaleString(); x.fillText(sc, 10, L1); let lw = x.measureText(sc).width;
  x.fillStyle = '#ffd23f'; x.font = fz(8) + 'px ' + FONT_N; const hi = 'HI ' + Math.max(G.best, G.score).toLocaleString(); x.fillText(hi, 10, L2); lw = Math.max(lw, x.measureText(hi).width);
  const wx = 10 + lw + 16, wc = { P: C.ye, L: C.pk, M: C.gr }[G.wpn];
  x.fillStyle = wc; x.font = fz(12) + 'px ' + FONT_K; x.fillText(WNAME[G.wpn], wx, L1);
  for (let i = 0; i < 4; i++) { x.fillStyle = i < G.power ? wc : '#ffffff26'; x.fillRect(wx + i * 9, L2 - 7, 7, 7); }
  // 가운데 칸(단계·사건 또는 보스 체력 막대): 띠 가운데가 기본. 왼쪽 점수·무기 칸(lend)이 길어지면(휴대폰 가로 + 높은 점수) 그만큼 오른쪽으로 비키고, 막대는 남은 폭에 맞춰 줄임
  const lend = wx + Math.max(x.measureText(WNAME[G.wpn]).width, 34) + 12, over = Math.max(0, (lay.btnW + 16) - ox) / s, rlim = BW - 10 - over; // rlim: 화면 오른쪽 위 단추 왼쪽 끝
  let mh, bw = 0, nm = '', evt = '';
  if (bon) { nm = BOSSES[B.kind].name + (B.tier ? ' Mk.' + (B.tier + 1) : ''); x.font = fz(12) + 'px ' + FONT_K; bw = clamp(rlim - lend, 90, 220); mh = Math.max(bw, x.measureText(nm).width) / 2; }
  else { x.font = fz(9) + 'px ' + FONT_N; mh = x.measureText('STAGE ' + G.stage).width / 2; if (G.ev && !G.boss) { const E = EVN[G.ev]; evt = G.bon ? E[0] + ' ' + G.bon.hit + '/' + G.bon.tot : E[0]; x.font = fz(12) + 'px ' + FONT_K; mh = Math.max(mh, x.measureText(evt).width / 2); } }
  const mcx = Math.max(lend + mh, Math.min(BW / 2, rlim - mh));
  if (bon) { // 보스 체력 막대
    const bx = mcx - bw / 2, by = 6, f = Math.max(0, B.hp) / B.max; x.fillStyle = '#ffffff22'; x.fillRect(bx, by, bw, 10);
    x.fillStyle = B.rage ? C.rd : BOSSES[B.kind].col; x.fillRect(bx, by, bw * f, 10); x.fillStyle = '#ffffff66'; x.fillRect(bx, by, bw * f, 3);
    x.strokeStyle = '#ffffffaa'; x.lineWidth = 1; x.strokeRect(bx - .5, by - .5, bw + 1, 11);
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = fz(12) + 'px ' + FONT_K; x.fillText(nm, mcx, L2);
  } else {
    x.textAlign = 'center'; x.fillStyle = C.pk; x.font = fz(9) + 'px ' + FONT_N; x.fillText('STAGE ' + G.stage, mcx, evt ? L1 : HB * .62);
    if (evt) { x.fillStyle = EVN[G.ev][2]; x.font = fz(12) + 'px ' + FONT_K; x.fillText(evt, mcx, L2); }
  }
  // 콤보: 오른쪽(화면 오른쪽 위 단추와 겹치면 그만큼 왼쪽으로)
  x.font = fz(9) + 'px ' + FONT_N; const cw2 = x.measureText(' COMBO ×1.5').width; x.font = fz(16) + 'px ' + FONT_N; const cw3 = cw2 + x.measureText('88').width; // 콤보 칸 최대 폭
  let rx = rlim, cy = L1 + 3, inField = false;
  if (rx - cw3 < mcx + mh + 10) { rx = BW - 10; cy = HB + 24; inField = true; } // 띠에 자리가 없으면(휴대폰 가로) 판 오른쪽 위, 검은 외곽선으로
  const cb = G.combo >= 3 ? { n: G.combo, a: Math.min(1, G.comboT * 2), m: G.cmul } : G.comboEnd ? { n: G.comboEnd.n, a: Math.min(1, G.comboEnd.t / .5), m: 1, end: 1 } : null;
  if (cb) {
    x.globalAlpha = cb.a; x.textAlign = 'right'; x.lineWidth = 5; x.strokeStyle = '#000';
    const tx = (t, px) => { if (inField) x.strokeText(t, px, cy); x.fillText(t, px, cy); };
    x.font = fz(9) + 'px ' + FONT_N; x.fillStyle = C.cy; const lab = ' COMBO' + (cb.m > 1 ? ' ×' + cb.m.toFixed(1) : ''); tx(lab, rx); const w2 = x.measureText(lab).width;
    x.fillStyle = cb.m > 1 ? C.ye : '#fff'; x.font = fz(cb.n >= 16 ? 16 : 14) + 'px ' + FONT_N; tx(cb.n + '', rx - w2);
    if (!cb.end) { x.fillStyle = '#ffffff22'; x.fillRect(rx - 70, cy + 6, 70, 3); x.fillStyle = cb.m > 1 ? C.ye : C.cy; x.fillRect(rx - 70, cy + 6, 70 * G.comboT / 1.6, 3); }
    x.globalAlpha = 1;
  }
  if (ox > 2) { x.fillStyle = '#ff3d9a55'; x.fillRect(-1 / s, HB, 1.5 / s, W); x.fillRect(BW, HB, 1.5 / s, W); }
  // 판 안 공통 글씨(가운데 STAGE·CLEAR·멈춤·카운트다운·마지막 격추·목숨): 눕힌 판 모양(640×360) 그대로
  x.save(); x.translate(0, HB); x.beginPath(); x.rect(0, 0, BW, W); x.clip();
  const w0 = W, h0 = H; W = h0; H = w0;
  try { if (G.ldT !== undefined && G.ldT < 1.6) lastDeath(G.ldT); hudMid(); } finally { W = w0; H = h0; }
  x.restore();
}
/* 큰 화면(눕힌 판)에서 양옆이 120px 넘게 남을 때(노트북 등): 왼쪽 조작법·캡슐, 오른쪽 오늘 최고점·모선까지. 세로 판 옆 정보판(sidePanels)의 좁은 판. 글씨는 빈 곳 폭(mw)을 넘지 않게 */
function sideBig() {
  const { ox, ch, cw } = lay, lx = ox / 2, mw = ox - 20, y0 = Math.max(lay.ff + 30, ch * .2);
  const put = (t, px, py, size, col, font, glow) => { x.font = size + 'px ' + (font || FONT_K); x.textAlign = 'center'; x.fillStyle = col; if (glow) { x.shadowColor = col; x.shadowBlur = 10; } x.fillText(t, px, py, mw); x.shadowBlur = 0; };
  put('별빛 요격대', lx, y0, Math.min(30, mw / 4.6), C.pk, FONT_K); put('STARLIGHT', lx, y0 + 24, 10, C.cy, FONT_N);
  ['마우스·방향키: 이동', '자동 발사', '스페이스·우클릭:', '필살기', 'P·Esc: 일시정지'].forEach((t, i) => put(t, lx, y0 + 62 + i * 21, 14, '#ffffffcc'));
  [['P', '화력 강화'], ['L', '관통 레이저'], ['M', '유도 미사일'], ['S', '보호막 1회'], ['B', '필살기 +1'], ['O', '보조기']].forEach(([k, t], i) => { const yy = y0 + 196 + i * 25; spr(x, SP.cap[k], lx - 44, yy - 5, 0, 1); x.textAlign = 'left'; x.font = '14px ' + FONT_K; x.fillStyle = '#ffffffdd'; x.fillText(t, lx - 26, yy, mw / 2 + 24); });
  const rx = cw - ox / 2, r0 = Math.max(lay.ff + 30, ch * .3);
  put('TODAY', rx, r0, 12, C.ye, FONT_N); put(Math.max(G.best, G.score).toLocaleString(), rx, r0 + 30, 13, '#fff', FONT_N);
  put('오늘 내 최고 점수', rx, r0 + 56, 14, '#ffffffcc'); put('매일 0시 새 판', rx, r0 + 78, 14, '#ffffffcc');
  const nb = 5 - (G.stage % 5 || 5); put(G.boss ? '모선전!' : nb ? '모선까지 ' + nb + '단계' : '모선까지 5단계', rx, r0 + 130, 18, G.boss ? C.rd : C.pu, FONT_K);
}
/* 가로로 넓은 화면에서 작은 화면(세로 판)을 골라 판이 아주 작을 때(lay.tiny, 휴대폰 가로 등): 판 안 글씨는 12px 을 지키려다 서로 겹치므로, 점수·무기·단계·콤보를 왼쪽 빈 곳에 화면 글씨 크기로 */
function hudSide() {
  const { ox, ch } = lay, lx = ox / 2, mw = ox - 24; let y = Math.max(20, ch * .1);
  const put = (t, size, col, font, glow) => { x.font = size + 'px ' + (font || FONT_N); x.textAlign = 'center'; x.fillStyle = col; if (glow) { x.shadowColor = col; x.shadowBlur = 10; } x.fillText(t, lx, y, mw); x.shadowBlur = 0; };
  y += 18; put(Math.round(G.disp).toLocaleString(), 17, '#fff');
  y += 24; put('HI ' + Math.max(G.best, G.score).toLocaleString(), 12, '#ffd23f');
  const wc = { P: C.ye, L: C.pk, M: C.gr }[G.wpn]; y += 32; x.font = '15px ' + FONT_K; const ww = x.measureText(WNAME[G.wpn]).width, tw = ww + 8 + 4 * 10 - 2;
  x.textAlign = 'left'; x.fillStyle = wc; x.fillText(WNAME[G.wpn], lx - tw / 2, y); for (let i = 0; i < 4; i++) { x.fillStyle = i < G.power ? wc : '#ffffff26'; x.fillRect(lx - tw / 2 + ww + 8 + i * 10, y - 11, 8, 11); }
  y += 36; put('STAGE ' + G.stage, 12, C.pk, FONT_N, 1);
  if (G.ev && !G.boss) { const E = EVN[G.ev]; y += 24; put(G.bon ? E[0] + ' ' + G.bon.hit + '/' + G.bon.tot : E[0], 15, E[2], FONT_K); }
  else if (G.boss) { y += 24; put('모선전!', 16, C.rd, FONT_K, 1); }
  const cb = G.combo >= 3 ? { n: G.combo, a: Math.min(1, G.comboT * 2), m: G.cmul } : G.comboEnd ? { n: G.comboEnd.n, a: Math.min(1, G.comboEnd.t / .5), m: 1 } : null;
  if (cb) { x.globalAlpha = cb.a; y += 36; put(cb.n + ' COMBO', 13, C.cy); if (cb.m > 1) { y += 24; put('점수 ×' + cb.m.toFixed(1), 16, C.ye, FONT_K); } x.globalAlpha = 1; }
}
function sidePanels() {
  const { ox, ch, cw } = lay, lx = ox / 2;
  x.textAlign = 'center'; neon('별빛 요격대', lx, ch * .25, Math.min(40, ox / 6), C.pk, FONT_K); neon('STARLIGHT', lx, ch * .25 + 34, 12, C.cy);
  x.fillStyle = '#ffffffcc'; x.font = '16px ' + FONT_K;
  ['마우스 또는 방향키·WASD: 이동', '자동 발사', '스페이스·우클릭: 필살기', 'P·Esc: 일시정지'].forEach((t, i) => x.fillText(t, lx, ch * .25 + 76 + i * 24));
  const items = [['P', '화력 강화'], ['L', '관통 레이저'], ['M', '유도 미사일'], ['S', '보호막 1회'], ['B', '필살기 +1'], ['O', '보조기']];
  items.forEach(([k, t], i) => { spr(x, SP.cap[k], lx - 56, ch * .25 + 186 + i * 26 - 5, 0, 1); x.textAlign = 'left'; x.fillStyle = '#ffffffdd'; x.fillText(t, lx - 36, ch * .25 + 186 + i * 26); });
  x.textAlign = 'center';
  const rx = cw - ox / 2; neon('TODAY', rx, ch * .3, 12, C.ye);
  x.fillStyle = '#fff'; x.font = '14px ' + FONT_N; x.fillText(Math.max(G.best, G.score).toLocaleString(), rx, ch * .3 + 34);
  x.fillStyle = '#ffffffcc'; x.font = '16px ' + FONT_K; x.fillText('오늘 내 최고 점수', rx, ch * .3 + 62); x.fillText('매일 0시 새 판', rx, ch * .3 + 88);
  const nb = 5 - (G.stage % 5 || 5); neon(G.boss ? '모선전!' : nb ? '모선까지 ' + nb + '단계' : '모선까지 5단계', rx, ch * .3 + 150, 20, G.boss ? C.rd : C.pu, FONT_K);
  if (G.ev && !G.boss) neon(EVN[G.ev][0], rx, ch * .3 + 186, 18, EVN[G.ev][2], FONT_K);
  if (G.combo >= 3) { neon(G.combo + ' COMBO', rx, ch * .3 + 232, 16, C.cy); if (G.cmul > 1) neon('점수 ×' + G.cmul.toFixed(1), rx, ch * .3 + 262, 20, C.ye, FONT_K); }
}

/* ---------- 흐름 ---------- */
function loop(t) {
  raf = requestAnimationFrame(loop);
  let dt = Math.max(0, Math.min(.05, (t - last) / 1000 || 0)); last = t; if (dt > 0) { FT += (dt - FT) * .03; PMAX = FT > .022 ? 220 : 420; } if (window.__slDtMax) dt = Math.min(dt, window.__slDtMax);
  if (!paused && G.cd > 0) { G.cd -= dt; if (G.cd <= 0) { G.cd = 0; if (A.ctx) { A.ctx.resume(); A.next = 0; } } }
  else if (!paused) { const n = Math.ceil(dt / (1 / 90)); for (let i = 0; i < n; i++) update(dt / n); if (A.ctx) music(!!G.boss); }
  draw();
}
// 멈춤: 손으로 멈추는 건 한 판에 1번(BK 11/13, 순위 공정성). 전화·탭 전환 같은 자동 멈춤은 횟수에 안 셈. 다시 시작은 항상 3초 카운트다운.
function pause(p, auto) {
  if (!G || G.mode !== 'play') return;
  if (p) {
    if (paused || G.cd > 0) return;
    if (!auto) { if (G.pauseLeft <= 0) { G.texts.push({ x: W / 2, y: H * .3, t: 0, s: '멈춤은 한 판에 1번!', col: C.rd, k: 1 }); return; } G.pauseLeft--; }
    paused = true; G.autoP = !!auto; if (auto && ptr && !ptr.mouse) ptr = null; /* 떠난 사이 손을 떼면 pointerup 이 안 옴 */ if (A.ctx) A.ctx.suspend(); window.__toastHold = false;
  } else { if (!paused) return; paused = false; G.cd = 3; window.__toastHold = true; }
  last = performance.now();
}
function gameOver() {
  twoTapClear(); G.mode = 'over'; G.overAt = performance.now(); window.__toastHold = false; const acc = G.shots ? Math.min(100, Math.round(G.hits / G.shots * 100)) : 0, s = G.score;
  const res = { score: s, stage: G.stage, acc }; G.result = res;
  if (!G.debug && s > 0) { opts.submit(s); }
  if (s > G.best) G.best = s; hiDay = G.best;
  panel.innerHTML = '<div><h3>GAME OVER</h3><div class="sc">' + s.toLocaleString() + '</div><p>STAGE ' + G.stage + ' · 명중률 ' + acc + '% · 격추 ' + G.kills + '</p><p>오늘 내 최고 ' + G.best.toLocaleString() + '점</p>'
    + contBtn()
    + '<button type="button" class="p1" data-k="r">▶ 다시 출격' + (matchMedia('(pointer:coarse)').matches ? '' : ' <small>(스페이스)</small>') + '</button><button type="button" class="p2" data-k="s">결과 공유</button><button type="button" class="p3" data-k="x">나가기</button></div>';
  panel.hidden = false;
  panel.onclick = e => { const k = e.target.dataset.k; if (k === 'c') { if (cont()) return; } if (k === 'r') { panel.hidden = true; audioInit(); newGame(); } else if (k === 's') opts.share(s, res); else if (k === 'x') close(); };
}
/* 출석 코인 이어하기: 한 판에 한 번, 코인 1개 → 그 자리에서 목숨 3개로 계속(점수·단계 유지). 코인 없어도 게임은 끝까지 무료 */
function contBtn() {
  const B = opts.bonus; if (!B || G.cont) return '';
  const n = B.coins();
  return n > 0 ? '<button type="button" class="p4" data-k="c">🪙 코인 1개로 이어하기 (보유 ' + n + ')</button>'
    : '<p class="p5">🪙 코인이 있으면 여기서 이어할 수 있어요. 코인은 매일 <b>출석체크</b>로 1개씩 무료!</p>';
}
function cont() {
  if (!G || G.mode !== 'over' || G.cont || !opts.bonus || !opts.bonus.spend()) return false;
  G.cont = 1; G.mode = 'play'; G.result = null; window.__toastHold = true; G.ldT = undefined; G.lives = 3; G.dead = 0; G.inv = 3; G.px = W / 2; G.py = H - 70; G.eb = []; G.beams = []; G.bombs = Math.max(G.bombs, 2);
  if (ptr && !ptr.mouse) { ptr.sx = ptr.tx; ptr.sy = ptr.ty; ptr.px = G.px; ptr.py = G.py; }
  G.texts.push({ x: W / 2, y: H * .45, t: 0, s: 'CONTINUE!', col: C.ye, big: 1 }); SFX.life();
  panel.hidden = true; panel.onclick = null; last = performance.now(); return true;
}
function fs() {
  const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) return;
  const r = ov.requestFullscreen || ov.webkitRequestFullscreen; if (!r) return;
  try { const p = r.call(ov, { navigationUI: 'hide' }); if (p && p.then) p.then(() => { const wide = innerWidth > innerHeight * 1.15; if (!wide || bigOn()) { try { screen.orientation.lock(wide ? 'landscape' : 'portrait').catch(() => {}); } catch (e) {} } if (lay.cw !== (ov.clientWidth || innerWidth) || lay.ch !== (ov.clientHeight || innerHeight)) layout(); /* 크기가 그대로면 다시 짜지 않는다: 판을 지워 한 장 까맣게 나오고 배경을 한 번 더 구웠다 */ }).catch(() => {}); } catch (e) {} // 지금 방향으로 고정(작은 화면을 고른 가로면 고정 안 함 → 단추로 다시 큰 화면을 고를 수 있게)
}
function open() {
  ov.hidden = false; document.documentElement.style.overflow = 'hidden';
  applySkins();
  fs(); layout(); audioInit(); paused = false; panel.hidden = true; newGame();
  last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
/* 판 도중 판을 버리는 단추는 두 번 탭(BK 12/14, AGENTS 0장 21): 첫 탭은 누른 단추 글자만 2초간 '한 번 더!'로 바꾸고(판은 계속), 2초 안에 다시 누르면 true.
   안내를 단추 안에 넣어 점수·시간 칸을 가리지 않음. 단추 크기는 그대로 고정(줄 밀림 없음), 글자 12px 이상. 판이 끝나거나 새 판이 시작되면 twoTapClear() 로 원래대로. */
const TT_ON = new Set();
function twoTapOff(el) { if (!el._tt) return; clearTimeout(el._tt.tm); el.innerHTML = el._tt.html; el.style.cssText = el._tt.css; if (el._tt.ti == null) el.removeAttribute('title'); else el.setAttribute('title', el._tt.ti); el._tt = null; TT_ON.delete(el); }
function twoTapClear() { TT_ON.forEach(twoTapOff); }
function twoTap(el, msg) {
  if (el._tt) { twoTapOff(el); return true; }
  twoTapClear();
  const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
  el._tt = { html: el.innerHTML, css: el.style.cssText, ti: el.getAttribute('title') };
  el.style.boxSizing = 'border-box'; el.style.width = r.width + 'px'; el.style.height = r.height + 'px'; el.style.minWidth = el.style.maxWidth = r.width + 'px';  // flex 는 건드리지 않음(세로 줄 flex 에선 flex-basis 가 높이가 됨)
  el.style.overflow = 'hidden'; el.style.whiteSpace = 'normal'; el.style.wordBreak = 'keep-all'; el.style.color = '#ffb36b'; el.style.borderColor = '#ff4fa3';  /* 경고색(분홍 테·주황 글자): 고른 단추(on)의 노랑과 다르게 */
  el.setAttribute('title', msg);  // aria-label(예: '나가기')은 그대로 둠
  const small = r.width < 64;  // 작은 ✕ 단추: 두 줄로 '한 번 / 더!'
  el.innerHTML = small ? '한 번<br>더!' : '한 번 더!';
  el.style.fontSize = Math.max(12, Math.min(parseFloat(cs.fontSize) || 13, small ? 12 : 14)) + 'px'; el.style.lineHeight = small ? '1.05' : cs.lineHeight; if (small) el.style.padding = '0';
  if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) { el.style.fontSize = '12px'; el.style.paddingLeft = el.style.paddingRight = '2px'; }
  TT_ON.add(el); el._tt.tm = setTimeout(() => twoTapOff(el), 2000);
  return false;
}
function close() {
  twoTapClear();
  cancelAnimationFrame(raf); ov.hidden = true; window.__toastHold = false; document.documentElement.style.overflow = ''; panel.hidden = true;
  if (A.ctx) A.ctx.suspend();
  const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {} }
  const r = G && G.result; opts.onExit(r || null); G = null; paused = false;
}
function warm() { // 시작 전에 글꼴·스프라이트·경로를 미리 준비 → 첫 프레임 끊김 방지
  RES = clamp(Math.ceil(fitBox(innerWidth, innerHeight).s * dprFor(innerWidth, innerHeight)), 2, 4); SP = buildSprites(); // layout() 과 같은 식(큰 화면이면 눕힌 판 배율) → 첫 판에서 그림을 다시 만들지 않음
  applySkins(); addEventListener('bonus-look', () => { if (!G) applySkins(); }); // 고른 기체·배경도 시작 화면에서 미리 굽는다(파일이 늦게 오거나 상점에서 바꾸면 신호 때 다시)
  try { document.fonts && document.fonts.load('10px "Press Start 2P"'); document.fonts && document.fonts.load('16px "Black Han Sans"', '별빛'); } catch (e) {}
  ENTRY.forEach(f => f(1)); try { BG = buildBg(); } catch (e) { BG = null; }
}
window.StarlightGame = {
  boot(o) {
    opts = o; window.KST_SL = o.day; if (!ov) { mkDom(); warm(); }
    const api = { open };
    if (DEBUG) window.__sl = { open, G: () => G, step(dt) { update(dt); }, D: () => G.D, stage(n) { startStage(n); }, god(b) { G.god = b; }, pause, close, bomb, give(k) { takeCap({ k, x: G.px, y: G.py }); }, bgAll() { G.bgo = BG.map((b, i) => ({ b, x: 95 + (i % 2) * 170, y: 110 + Math.floor(i / 2) * 140, v: 0, sc: .62, a: .95, rot: 0 })); }, draw: () => draw() };
    return api;
  },
};
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy = () => { try { return !!(G && G.mode === 'play'); } catch (e) { return false; } };
})();
