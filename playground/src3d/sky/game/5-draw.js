
/* =================== 그리기 =================== */
let ov, cv, x, lay = { Z: 1, dpr: 1, cw: 800, ch: 450 }, IM = {}, NPCK = [];
const HC = [112, 120, 56, 100], HCH = [168, 176, 84, 128] /* r33 주인공 그림 칸(무기 끝이 안 잘리게 넓힘, render.html HCELLH) */, HF = ['idle0', 'idle1', 'run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'atk0', 'atk1', 'atk2', 'atk3', 'cast0', 'cast1', 'cast2', 'hurt', 'dodge', 'die0', 'die1', 'idle2', 'idle3', 'run6', 'run7'];
const MC = { shellsnail: [150, 120, 75, 104], sailray: [200, 170, 100, 150], saltfluff: [110, 154, 55, 96], barnpod: [96, 104, 48, 92], gull: [104, 132, 52, 120], crab: [150, 120, 75, 104], barnkeeper: [196, 212, 98, 192], rustship: [320, 400, 160, 372], rustfluff: [106, 150, 53, 92], boltpod: [96, 104, 48, 92], rustcrow: [104, 132, 52, 120], scarecrow: [156, 156, 78, 138], cogkeeper: [196, 212, 98, 192], creaker: [270, 300, 135, 270], mudfluff: [110, 154, 55, 96], bogpod: [96, 104, 48, 92], heronling: [104, 132, 52, 120], heron: [260, 300, 130, 282], fluff: [96, 96, 48, 84], fluffking: [240, 260, 120, 236], seed: [96, 104, 48, 92], bird: [104, 132, 52, 120], keeper: [196, 262, 98, 192] };
function loadImg(k, src) { return new Promise(ok => { const im = new Image(); im.onload = () => { IM[k] = im; LOADP.n++; ok(); }; im.onerror = () => { LOADP.n++; ok(); }; im.src = src; }); }
// 폰 로딩: 처음엔 꼭 필요한 그림만(약 1.4MB) 받고, 큰 보스 그림(둥지지기·우두머리)은 시작한 뒤 뒤에서 받는다
const LOADP = { n: 0, N: 13 }, LATE = ['skicons', 'chprops', 'vfxa', 'keeper', 'shellsnail', 'sailray', 'fluffking', 'mudfluff', 'bogpod', 'heronling', 'heron', 'rustfluff', 'boltpod', 'rustcrow', 'scarecrow', 'cogkeeper', 'creaker', 'saltfluff', 'barnpod', 'gull', 'crab', 'barnkeeper', 'rustship'];
let assetsP = null;
function assets() {
  if (assetsP) return assetsP; const v = '?v=__ASSETV__';
  const J = p => p.then(() => { LOADP.n++; });
  assetsP = Promise.all([...['heads', 'fluff', 'seed', 'bird', 'npc', 'props', 'icons', 'ground', 'vfx', 'rock'].map(k => loadImg(k, IMG + k + '.webp' + v)),
    J(fetch(IMG + 'props.json' + v).then(r => r.json()).then(j => { PM = j; })), J(fetch(IMG + 'npc.json' + v).then(r => r.json()).then(j => { NPCK = j; })), J(fetch(IMG + 'icons.json' + v).then(r => r.json()).then(j => { ICM = j; }).catch(() => {})), fetch(IMG + 'chprops.json' + v).then(r => r.json()).then(j => { CPM = j; }).catch(() => {})])
    .then(() => { fetch(IMG + 'items.json' + v).then(r => r.json()).then(j => { ITM = j; const im = new Image(); im.onload = () => { IM.items = im; }; im.src = IMG + 'items.webp' + v; }).catch(() => {}); LATE.reduce((p, k) => p.then(() => loadImg(k, IMG + k + '.webp' + v)), Promise.resolve()); });
  return assetsP;
}
// 영웅 그림은 고른 직업 것만 받는다(직업 5개 → 처음 화면은 얼굴 한 장)
const HEROP = {};
function loadHero(cls) { ciImg(cls); return HEROP[cls] || (HEROP[cls] = IM[cls] ? Promise.resolve() : new Promise(ok => { const im = new Image(); im.onload = () => { IM[cls] = im; ok(); }; im.onerror = () => { delete HEROP[cls]; ok(); }; im.src = IMG + cls + '.webp?v=__ASSETV__'; })); }
let ICM = {}, ITM = {}; const DIRT = [];
function sprite(im, cw, ch, ax, ay, fr, row, X, Y, sc, flash, alpha) {
  if (!im) return; const w = cw * sc, h = ch * sc; if (alpha != null) x.globalAlpha = alpha;
  x.drawImage(im, fr * cw, row * ch, cw, ch, X - ax * sc, Y - ay * sc, w, h);
  if (flash) { const sb = x.shadowBlur; x.shadowBlur = 0; x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, flash * 6) * (flash > .1 ? .62 : .3) * /* r53 '치는 맛이 숫자로만': 맞은 첫 순간은 더 하얗게 */ (alpha == null ? 1 : alpha); x.drawImage(im, fr * cw, row * ch, cw, ch, X - ax * sc, Y - ay * sc, w, h); x.globalCompositeOperation = 'source-over'; x.shadowBlur = sb; } /* r16 '맞은 적이 흰 덩어리': 번쩍임은 30%까지만(테두리 그림자는 더하지 않음). 맞은 느낌은 찌그러짐·색 테두리로 */
  x.globalAlpha = 1;
}
function heroFrame(P) {
  const a = P.an, t = P.at;
  if (a === 'run') return RUN8[Math.floor((P.runT || 0) * 16) % 8]; /* 12/10 13.3→16: 짧은 다리라 걸음을 조금 빠르게 해 발 미끄러짐을 줄임 */
  if (a === 'atk') return 8 + Math.min(3, Math.floor(t / (P.atkDur || .35) * 4));
  if (a === 'cast') return 12 + Math.min(2, Math.floor(t / (P.atkDur || .35) * 3));
  if (a === 'dodge') return 16; if (a === 'die') return t > .35 ? 18 : 17; if (P.hurt > .12) return 15;
  return IDLE4[Math.floor(G.t / .3) % 4];
}
const RUN8 = [2, 3, 4, 5, 6, 7, 21, 22], IDLE4 = [0, 19, 1, 20]; // 2026-12-06 서 있기 4칸·달리기 8칸
function mobFrame(m) {
  const a = m.an, t = m.at;
  if (a === 'move') return 2 + Math.floor(t * (m.D.fly ? 8 : 6)) % 4;
  if (a === 'atk') { const w = m.D.boss ? .8 : .35; return 6 + Math.min(2, Math.floor(t / (w + .3) * 3)); }
  if (a === 'hurt') return 9; if (a === 'die') return t > .25 ? 11 : 10;
  return m.D.fly ? 2 + Math.floor(t * 8) % 4 : Math.floor(t / .5) % 2;
}
// 바닥 칸 해시(장식 위치 고정)
const hsh = (a, b) => { let h = a * 374761393 + b * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// 컷인 창: 화면을 가로지르는 비스듬한 띠 + 큰 모습 + 이름 (보스는 오른쪽에서, 내 캐릭터는 왼쪽에서)
function drawCutIn(cw, ch) { const C = G.ci, k = C.t / C.dur, hero = C.who === 'hero', inn = Math.min(1, C.t / .16), out = clamp((k - .86) / .14, 0, 1), sl = 1 - Math.pow(1 - inn, 3);
  const bh = Math.min(ch * (ch < 520 ? .3 : .44), 200) /* r1fix: 휴대폰 가로는 띠를 낮게 */, cy = ch * .5, sk = bh * .35, dir = hero ? -1 : 1, off = dir * (1 - sl) * cw + dir * out * cw * -1, A = 1 - out;
  x.save(); x.fillStyle = 'rgba(12,8,22,' + .5 * A * sl + ')'; x.fillRect(0, 0, cw, ch);
  const y0 = cy - bh / 2, y1 = cy + bh / 2; x.translate(off, 0);
  x.beginPath(); x.moveTo(-20, y0 + sk * .5); x.lineTo(cw + 20, y0 - sk * .5); x.lineTo(cw + 20, y1 - sk * .5); x.lineTo(-20, y1 + sk * .5); x.closePath();
  const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(20,14,30,.94)'); g.addColorStop(.5, C.col + 'cc'); g.addColorStop(1, 'rgba(20,14,30,.94)'); x.fillStyle = g; x.fill();
  x.save(); x.clip(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; // 바람 줄(가로로 빠르게 흐름)
  for (let i = 0; i < 16; i++) { const yy = y0 - sk + hsh(i, 3) * (bh + sk * 2), L = 40 + hsh(i, 5) * 140, xx = ((hsh(i, 8) * cw * 1.6 - C.t * 1400 * dir) % (cw * 1.6) + cw * 1.6) % (cw * 1.6) - cw * .3; x.globalAlpha = .25 + hsh(i, 2) * .4; x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + L, yy - L * sk / cw); x.stroke(); }
  x.globalAlpha = 1; x.restore();
  x.strokeStyle = C.col; x.lineWidth = 3; x.beginPath(); x.moveTo(-20, y0 + sk * .5); x.lineTo(cw + 20, y0 - sk * .5); x.moveTo(-20, y1 + sk * .5); x.lineTo(cw + 20, y1 - sk * .5); x.stroke();
  // 큰 모습: 띠 위로 살짝 삐져나오게
  const px = hero ? cw * .2 : cw * .76, drift = (hero ? 1 : -1) * C.t * 18; let im = null, c = null, fr = 0;
  if (hero) { im = IM[G.P.cls]; c = HCH; fr = G.P.cls === 'windcaller' || G.P.cls === 'ringer' ? 13 : 10; } else if (C.m && IM[C.m.D.spr]) { const D = C.m.D; im = D.tint ? tintedIm(D.spr, D.tint) : IM[D.spr]; c = MC[D.spr]; fr = 7; }
  const ck = hero ? G.P.cls : C.m && C.m.D.spr, ci = ck && ciImg(ck);
  if (ci) { const sc = Math.min(bh * 1.55 / ci.naturalHeight, cw * .4 / ci.naturalWidth), w = ci.naturalWidth * sc, h = ci.naturalHeight * sc; x.save(); x.shadowColor = C.col; x.shadowBlur = 20; x.drawImage(ci, px + drift - w / 2, y1 + bh * .12 - h, w, h); x.restore(); }
  else if (im && c) { const sc = bh * 1.3 / (hero ? 120 : c[1]); x.save(); x.shadowColor = C.col; x.shadowBlur = 24; x.drawImage(im, fr * c[0], 2 * c[1], c[0], c[1], px + drift - c[2] * sc, y1 + bh * .08 - c[3] * sc, c[0] * sc, c[1] * sc); x.restore(); }
  // 이름
  const tx = hero ? cw * .62 : cw * .36, fs = Math.min(bh * .26, 46, cw / Math.max(6, C.title.length) * 1.05);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 ' + Math.round(fs * .42) + 'px system-ui'; x.fillStyle = '#fff'; x.globalAlpha = A; x.fillText(C.sub, tx, cy - fs * .78);
  x.font = '900 ' + Math.round(fs) + 'px system-ui'; { const tw0 = x.measureText(C.title).width, lim = Math.min(cw * .5, (hero ? cw - tx : tx) * 1.7); if (tw0 > lim) x.font = '900 ' + Math.floor(fs * lim / tw0) + 'px system-ui'; } /* r1fix: 이름이 띠 밖으로 넘치지 않게 */ x.lineWidth = Math.max(4, fs * .14); x.strokeStyle = 'rgba(20,12,24,.95)'; x.lineJoin = 'round'; x.strokeText(C.title, tx, cy + fs * .22); x.fillStyle = hero ? '#fff4d0' : '#ffe0d6'; x.fillText(C.title, tx, cy + fs * .22);
  x.restore(); if (C.t < .1) { x.fillStyle = 'rgba(255,255,255,' + (1 - C.t / .1) * .5 + ')'; x.fillRect(0, 0, cw, ch); } x.textBaseline = 'alphabetic'; }
// 장 넘어갈 때: 구름에 덮인 채 시작해서 구름이 양옆으로 걷힌다 (1.2초, 2026-12-06)
function drawTrans(cw, ch) { const k = clamp(G.trans.t / 1.2, 0, 1), e = 1 - Math.pow(1 - k, 3), R = Math.max(cw, ch);
  x.save(); x.fillStyle = 'rgba(246,250,255,' + Math.max(0, 1 - k * 1.8) + ')'; x.fillRect(0, 0, cw, ch);
  for (let i = 0; i < 26; i++) { const a0 = hsh(i, 9) * TAU, d0 = hsh(i, 4) * .45 * R, px = cw / 2 + Math.cos(a0) * d0, py = ch / 2 + Math.sin(a0) * d0 * .6, dir = Math.sign(Math.cos(a0)) || 1, r = (.18 + hsh(i, 5) * .22) * R;
    const ox = px + dir * e * R * (.75 + hsh(i, 6) * .5), oy = py + (hsh(i, 7) - .5) * e * R * .2, al = (1 - k) * .95;
    const g = x.createRadialGradient(ox, oy, r * .2, ox, oy, r); g.addColorStop(0, 'rgba(255,255,255,' + al + ')'); g.addColorStop(.7, 'rgba(240,246,255,' + al * .8 + ')'); g.addColorStop(1, 'rgba(230,240,252,0)');
    x.fillStyle = g; x.beginPath(); x.ellipse(ox, oy, r * 1.3, r * .8, 0, 0, TAU); x.fill(); }
  x.restore(); }
// 장마다 지붕·나뭇잎 빛깔: 소품 그림(props.webp)에서 파란 지붕과 초록 잎만 골라 색을 바꾼 사본을 장마다 한 번 만든다 (2026-12-06)
// [지붕 색상, 지붕 채도 배율, 잎 색상(-1=그대로), 잎 채도 배율, 잎 밝기 배율]
const CH_LOOK = { 2: [14, 1.1, 38, 1.05, 1], 3: [4, 1.05, 82, .95, 1.04], 4: [282, .8, 152, .9, .92], 5: [238, .6, 168, .75, 1], 6: [346, .75, 328, .5, 1.08], 7: [44, 1.05, 92, .75, 1.12] }, PROPS_CH = {};
function propsIm() { const ch = G && G.Wd ? G.Wd.ch : 1, L = CH_LOOK[ch]; if (!L || !IM.props) return IM.props; if (PROPS_CH[ch]) return PROPS_CH[ch];
  const im = IM.props, c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  try { const D = g.getImageData(0, 0, c.width, c.height), d = D.data;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), dl = mx - mn; if (dl < .08) continue;
      let h = mx === r ? ((gg - b) / dl) % 6 : mx === gg ? (b - r) / dl + 2 : (r - gg) / dl + 4; h *= 60; if (h < 0) h += 360; let sat = dl / mx, v = mx, nh;
      if (h >= 185 && h <= 240 && sat > .25) { nh = L[0]; sat = Math.min(1, sat * L[1]); } else if (L[2] >= 0 && h >= 70 && h <= 165 && sat > .18) { nh = L[2]; sat = Math.min(1, sat * L[3]); v = Math.min(1, v * L[4]); } else continue;
      const C = v * sat, X = C * (1 - Math.abs((nh / 60) % 2 - 1)), m0 = v - C, k = Math.floor(nh / 60) % 6, rgb = [[C, X, 0], [X, C, 0], [0, C, X], [0, X, C], [X, 0, C], [C, 0, X]][k];
      d[i] = (rgb[0] + m0) * 255; d[i + 1] = (rgb[1] + m0) * 255; d[i + 2] = (rgb[2] + m0) * 255; }
    g.putImageData(D, 0, 0); } catch (e) { return IM.props; }
  return PROPS_CH[ch] = c; }
// 장마다 하늘 그림(있는 장만, 없으면 그라데이션). 2026-12-06
const SKY_HAS = new Set([1, 2, 3, 4, 5, 6, 7]), SKY_IM = {};
// 컷인 큰 그림(힉스필드, 2026-12-06): 직업 5 + 장 보스 8. 없으면 게임 그림을 키워서 씀
const CI_HAS = new Set(['warden', 'drifter', 'windcaller', 'trapper', 'ringer', 'fluffking', 'heron', 'creaker', 'rustship', 'oldtree', 'whale', 'gatekeeper', 'windlord']), CI_IM = {};
// 보스 체력바 얼굴: 일러스트 속 얼굴 가운데(가로·세로 비율)와 크기(가로 비율). 눈으로 맞춤 (2026-12-06)
const CI_FACE = { fluffking: [.6, .55, .7], heron: [.7, .11, .3], creaker: [.48, .35, .55], rustship: [.62, .6, .6], oldtree: [.45, .74, .6], whale: [.32, .74, .4], gatekeeper: [.55, .22, .4], windlord: [.49, .15, .45] }; /* 12/8 하늬 새 그림(개념 그림 오려 냄): 얼굴이 위쪽 */
function ciFace(im, k) { const f = CI_FACE[k] || [.5, .25, .6], W = im.naturalWidth, H = im.naturalHeight, sz = Math.min(W * f[2], H); return [Math.max(0, Math.min(W - sz, W * f[0] - sz / 2)), Math.max(0, Math.min(H - sz, H * f[1] - sz / 2)), sz]; }
function ciImg(k) { if (!CI_HAS.has(k)) return null; let im = CI_IM[k]; if (!im) { im = CI_IM[k] = new Image(); im.src = IMG + 'ci_' + k + '.webp?v=__ASSETV__'; } return im.complete && im.naturalWidth ? im : null; }
function skyImg(n) { if (!SKY_HAS.has(n)) return null; let im = SKY_IM[n]; if (!im) { im = SKY_IM[n] = new Image(); im.src = IMG + 'sky' + n + '.webp'; } return im.complete && im.naturalWidth ? im : null; }
function drawSky(cw, ch) {
  const [cx, cy] = G ? iso(G.cam[0], G.cam[1]) : [0, 0], im = G && G.P ? skyImg(G.P.ch || 1) : null;
  if (im) { const sc = Math.max(cw / im.naturalWidth, ch / im.naturalHeight) * 1.12, w = im.naturalWidth * sc, h = im.naturalHeight * sc, ox = (cw - w) / 2 + clamp(-cx * .03, -(w - cw) / 2, (w - cw) / 2), oy = (ch - h) / 2 + clamp(-cy * .03, -(h - ch) / 2, (h - ch) / 2); x.drawImage(im, ox, oy, w, h); }
  else { const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#7fb8e8'); g.addColorStop(.55, '#b9dcf2'); g.addColorStop(1, '#e8f2f6'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); }
  // 구름바다: 화면 기준 느린 시차
  const px = -cx * .25 + (G ? G.t : performance.now() / 1000) * 6, py = -cy * .25;
  x.fillStyle = 'rgba(255,255,255,.55)'; if (!im)
  for (let i = 0; i < 14; i++) { const bx = ((hsh(i, 1) * 2400 + px) % 2400 + 2400) % 2400 - 400, by = ((hsh(i, 2) * 1400 + py) % 1400 + 1400) % 1400 - 200, r = 60 + hsh(i, 3) * 120;
    x.beginPath(); x.ellipse(bx * cw / 1600, by * ch / 900, r * 1.8, r * .55, 0, 0, TAU); x.fill(); }
}
function view() { const { cw, ch } = lay, Z = lay.Z * camZ(), [cx, cy] = iso(G.cam[0], G.cam[1]), sh = G.shake; return { ox: cw / 2 - cx * Z + (sh ? rnd(-sh, sh) : 0), oy: ch / 2 - cy * Z + (sh ? rnd(-sh, sh) : 0) - 30 * Z, Z }; }
function draw() {
  const { cw, ch, dpr } = lay; x.setTransform(dpr, 0, 0, dpr, 0, 0); drawSky(cw, ch);
  if (!G) { if (LOADP.n < LOADP.N) { const w = Math.min(320, cw * .6), k = LOADP.n / LOADP.N; x.fillStyle = 'rgba(30,40,60,.35)'; rr(cw / 2 - w / 2, ch / 2 + 10, w, 10, 5); x.fill(); x.fillStyle = '#fff'; rr(cw / 2 - w / 2, ch / 2 + 10, Math.max(10, w * k), 10, 5); x.fill();
      x.font = '800 22px system-ui'; x.textAlign = 'center'; x.fillStyle = '#3a5a7a'; x.fillText('끊어진 하늘', cw / 2, ch / 2 - 14); x.font = '600 12px system-ui'; x.fillStyle = '#5a6a80'; x.fillText('섬을 띄우는 중… ' + Math.round(k * 100) + '%', cw / 2, ch / 2 + 40); }
    return; }
  if (typeof ambShafts === 'function') ambShafts(cw, ch); /* 12/8: 햇살 줄기는 섬 뒤 */
  const Wd = G.Wd, P = G.P, V = view(), Z = V.Z; LBUD.clear(); G.drawN = (G.drawN || 0) + 1;
  x.setTransform(dpr * Z, 0, 0, dpr * Z, dpr * V.ox, dpr * V.oy);
  // 화면에 보이는 칸 범위
  const corners = [[0, 0], [cw, 0], [0, ch + 200], [cw, ch + 200]].map(([sx, sy]) => unIso((sx - V.ox) / Z, (sy - V.oy) / Z));
  const x0 = Math.max(0, Math.floor(Math.min(...corners.map(c => c[0]))) - 1), x1 = Math.min(Wd.W - 1, Math.ceil(Math.max(...corners.map(c => c[0]))) + 1);
  const y0 = Math.max(0, Math.floor(Math.min(...corners.map(c => c[1]))) - 1), y1 = Math.min(Wd.H - 1, Math.ceil(Math.max(...corners.map(c => c[1]))) + 1);
  // 섬: 뒤(위쪽) 섬부터 → 낭떠러지·윗면·풀 테두리, 그다음 다리
  const T = TILES, vr = [-V.ox / Z - 40, -V.oy / Z - 40, (cw - V.ox) / Z + 40, (ch - V.oy) / Z + 40];
  const order = Wd.order || (Wd.order = Wd.islands.slice().sort((p, q) => (p.cx + p.cy) - (q.cx + q.cy)));
  for (const s of order) { const g = islandGeo(Wd, s); if (g.maxx < vr[0] || g.minx > vr[2] || g.maxy < vr[1] || g.miny > vr[3]) continue; drawIsland(Wd, s, g, T); }
  for (const b of Wd.bridges) for (const i of b.all || (b.all = b.ends.concat(b.cells))) { const xx = i % Wd.W, yy = (i / Wd.W) | 0; if (xx < x0 || xx > x1 || yy < y0 || yy > y1) continue;
    const bm = (X, Y) => Wd.inb(X, Y) && Wd.bm[Wd.id(X, Y)], vert = (bm(xx, yy - 1) || bm(xx, yy + 1)) && !(bm(xx - 1, yy) || bm(xx + 1, yy)); const [sx, sy] = iso(xx, yy);
    x.drawImage((Wd.g[i] === 4 ? T.broken : T.bridge)[vert ? 1 : 0], sx - TW / 2, sy, TW, TH + 12); }
  drawBlight(Wd, vr);
  // 바닥 효과(안개·깃발 범위·경고)
  // 위험 원은 곧 터질 4개만 진하게, 나머지는 얇은 테두리만(12/7 r4 평가 '빨간 원이 바닥을 덮는다')
  const WN = G.areas.filter(a => a.k === 'warn').sort((p, q) => q.t / q.life - p.t / p.life), WTOP = new Set(WN.slice(0, 4));
  for (const a of G.areas) {
    if (a.k === 'warn' && !WTOP.has(a)) { const [ax, ay] = iso(a.x, a.y); x.strokeStyle = 'rgba(255,120,90,.35)'; x.lineWidth = 1.2; x.setLineDash([5, 5]); x.beginPath(); x.ellipse(ax, ay, a.r * TW / 2 * 1.41, a.r * TH / 2 * 1.41, 0, 0, TAU); x.stroke(); x.setLineDash([]); continue; }
    if (a.k === 'mist') { const [ax, ay] = iso(a.x, a.y), al = Math.min(1, a.t * 3, (a.life - a.t) * 2); x.fillStyle = `rgba(235,242,250,${.45 * al})`; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(ax + Math.sin(G.t + k) * 10, ay + Math.cos(G.t * .7 + k) * 5, a.r * TW / 2 * (.7 + k * .08), a.r * TH / 2 * (.7 + k * .08), 0, 0, TAU); x.fill(); } }
    if (a.k === 'flag') { const [ax, ay] = iso(a.x, a.y); x.strokeStyle = 'rgba(160,220,255,.6)'; x.lineWidth = 2; x.setLineDash([6, 6]); x.beginPath(); x.ellipse(ax, ay, a.r * TW / 2 * 1.41, a.r * TH / 2 * 1.41, 0, 0, TAU); x.stroke(); x.setLineDash([]); }
    if (a.k === 'warn') mzWarn(a); /* r23b: 처음부터 붉은 바닥 + 짙은·밝은 테(4zv-melee.js) */
  }
  drawClsGround(); sk3Ground(); funGround(); auraGround(); dgGround(); roleGround(); hzGround(); rodGround(); tbGround(); pwGround(); isleGround(); feelGround(); edgeGround();
  for (const f of G.fx) if (f.k === 'crack') { const [ax, ay] = iso(f.x, f.y), al = Math.min(1, (f.life - f.t) * 1.5); x.strokeStyle = `rgba(70,46,24,${.7 * al})`; x.lineWidth = 2.2; x.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3, l = 30 + hsh(i, 4) * 40; x.moveTo(ax, ay); x.lineTo(ax + Math.cos(a) * l * .5, ay + Math.sin(a) * l * .25 + 3); x.lineTo(ax + Math.cos(a + .2) * l, ay + Math.sin(a + .2) * l * .5); } x.stroke(); x.fillStyle = `rgba(60,40,20,${.35 * al})`; x.beginPath(); x.ellipse(ax, ay, 26, 13, 0, 0, TAU); x.fill(); }
  for (const w of Wd.wps) { const [ax, ay] = iso(w.x, w.y); x.fillStyle = w.on ? 'rgba(160,230,255,.35)' : 'rgba(255,255,255,.12)'; x.beginPath(); x.ellipse(ax, ay, 26, 13, 0, 0, TAU); x.fill(); x.strokeStyle = w.on ? '#9fe4ff' : '#d8d2c4'; x.lineWidth = 2; x.beginPath(); x.ellipse(ax, ay, 26 + (w.on ? Math.sin(G.t * 3) * 2 : 0), 13, 0, 0, TAU); x.stroke(); }
  // 정렬해서 그리기
  const L = [], vis = (ex, ey) => ex >= x0 - 3 && ex <= x1 + 3 && ey >= y0 - 3 && ey <= y1 + 3;
  for (const p of Wd.props) if (vis(p.x, p.y)) L.push([p.x + p.y, 0, p]);
  for (const m of G.mobs) if (!m.toss && vis(m.x, m.y)) L.push([m.x + m.y, 1, m]);
  for (const k in Wd.npcAt) { const [nx, ny] = Wd.npcAt[k]; if (vis(nx, ny)) L.push([nx + ny, 2, k]); }
  for (const d of G.drops) if (vis(d.x, d.y)) L.push([d.x + d.y - .3, 3, d]);
  for (const w of Wd.wps) L.push([w.x + w.y, 5, w]);
  for (const a of G.areas) if (a.k === 'echo' && vis(a.x, a.y)) L.push([a.x + a.y, 6, a]);
  if (G.chest && vis(G.chest.x, G.chest.y)) L.push([G.chest.x + G.chest.y, 7, G.chest]);
  funSort(L, vis); L.push([P.x + P.y, 4, P]); L.sort((a, b) => a[0] - b[0]);
  const hs = .5; // 2배 아틀라스 → 1배
  /* r18 '주인공이 흐린 유령'(r17 3장·6장 보스·탑 소품): 주인공을 반투명으로 한 번 더 그리던 것을 없애고, 주인공은 적·소품·효과를 다 그린 뒤 맨 위에 또렷하게(색 테두리+발밑 고리).
     대신 주인공 몸 칸을 실제로 덮는 앞쪽 소품(25%↑)은 40%, 적(30%↑)은 60%로 옅게 그린다. G.heroGhost는 시험용(1 소품 2 적) */
  HFADE.clear(); { const hi = L.findIndex(e => e[1] === 4), [hx, hy] = iso(P.x, P.y); let gp = 0, gm = 0;
    for (let i = hi + 1; i < L.length; i++) { const e = L[i], o = e[2];
      if (e[1] === 0) { const m = CPM[o.k] || PM[o.k]; if (!m) continue; const [ox, oy] = iso(o.x, o.y); if (heroCover(hx, hy, ox - m[4] * hs + m[2] * hs * .12, oy - m[5] * hs + m[3] * hs * .1, ox - m[4] * hs + m[2] * hs * .88, oy - m[5] * hs + m[3] * hs * .92) > .25) { HFADE.add(o); gp = 1; } }
      else if (e[1] === 1 && !o.dead) { const c = MC[o.D.spr]; if (!c) continue; const [ox, oy] = iso(o.x, o.y), sc = .5 * (o.D.boss ? (BSC[o.D.spr] || 1.4) : o.elite ? 1.22 : 1.07); /* 그림 칸 가장자리는 비어 있어 안쪽 75%만 */ if (heroCover(hx, hy, ox - c[2] * sc + c[0] * sc * .15, oy - c[3] * sc + c[1] * sc * .2, ox - c[2] * sc + c[0] * sc * .85, oy - c[3] * sc + c[1] * sc * .95) > .3) { HFADE.add(o); gm = 2; } } }
    G.heroGhost = gp + gm; }
  for (const [, k, o] of L) {
    if (k === 0) { const cp = CPM[o.k], m = cp || PM[o.k]; if (!m || (cp && !IM.chprops)) continue; const [sx, sy] = iso(o.x, o.y); { const r2 = Math.max(8, o.foot * TW * .62); x.fillStyle = 'rgba(28,46,20,.22)'; x.beginPath(); x.ellipse(sx + r2 * .12, sy + 1, r2, r2 * .48, 0, 0, TAU); x.fill(); } const fade = Math.min(propFade(o, m, sx, sy, hs), HFADE.has(o) ? .4 : 1); mzProp(o, cp ? IM.chprops : propsIm(), m, sx - m[4] * hs, sy - m[5] * hs, m[2] * hs, m[3] * hs, fade); /* r23b: 가리면 거의 투명 + 테두리(4zv-melee.js) */ x.globalAlpha = 1; }
    else if (k === 1) drawMob(o);
    else if (k === 2) { const [sx, sy] = iso(G.Wd.npcAt[o][0], G.Wd.npcAt[o][1]); shadow(sx, sy, 12); const ns = HERO_SC * R33W.npc; /* r33 세계 크기 표: 마을 사람 = 주인공 키의 0.95 (예전 .5로 주인공의 절반) */ sprite(IM.npc, HC[0], HC[1], HC[2], HC[3], Math.floor(G.t / .35 + o.length) % 4, NPCK.indexOf(o), sx, sy, ns); const Q = questMark(o), qy = 54 * ns / .5; if (Q) { x.font = 'bold 15px system-ui'; x.textAlign = 'center'; x.fillStyle = Q === '?' ? '#ffd166' : '#fff'; x.strokeStyle = '#3a2a10'; x.lineWidth = 3; x.strokeText(Q, sx, sy - qy + Math.sin(G.t * 4) * 2); x.fillText(Q, sx, sy - qy + Math.sin(G.t * 4) * 2); } }
    else if (k === 3) drawDrop(o);
    else if (k === 4) { /* r18: 주인공은 효과까지 다 그린 뒤 맨 위에(아래 heroTop) */ }
    else if (k === 5) { const [sx, sy] = iso(o.x, o.y); drawVane(sx, sy, o.on); }
    else if (k === 6) drawEcho(o);
    else if (k === 7) { const [sx, sy] = iso(o.x, o.y); drawChest(o, sx, sy); }
    else if (k === 8) funDraw(o);
  }
  for (const m of G.mobs) if (m.toss && !m.mo) drawMob(m); // 섬 밖으로 날아가는 적은 섬·절벽·다리 위에 그림(가려지지 않게)
  drawBlightAir();
  // 투사체·효과
  for (const a of G.areas) if (a.k === 'vortex') drawVortex(a);
  for (const p of G.proj) drawProj(p); for (const f of G.fx) drawFx(f); drawParts(); drawClsAir(); mobRimOver();
  { const [hx, hy] = iso(P.x, P.y), up = []; for (const m of G.mobs) if (m.toss && m.mo) { if (tossOnHero(m, hx, hy)) drawMob(m); else up.push(m); } /* r24 '날아오른 적이 주인공을 덮어 가림': 주인공 몸과 겹치는 날아가는 적은 주인공 밑에 */
  drawHero(P); spDraw(P); /* r18: 주인공은 늘 맨 위(적·소품·빛 효과에 묻혀 흐려지지 않게) */
  for (const m of up) drawMob(m); tvFlush(); r25NpFlush(); r28Late(); /* r28: 어둠 굴 이름표 등 늦게 그릴 땅 글씨(4zz3-r28.js) */ /* r25a: 정예 이름판 */ /* r24: 거리 글씨는 날아가는 적 위에 */ } /* r19: 큰 장면에서 날아가는 적만은 주인공 위에(작아진 적이 화면 아래쪽으로 날 때 주인공 뒤에 숨지 않게) */
  for (const a of G.areas) if (a.k === 'flag') { const [ax, ay] = iso(a.x, a.y); x.strokeStyle = '#6a4a2a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax, ay - 46); x.stroke(); x.fillStyle = a.fk === 0 ? '#9fe4ff' : '#b6f0a0'; x.beginPath(); x.moveTo(ax, ay - 46); x.quadraticCurveTo(ax + 14, ay - 46 + Math.sin(G.t * 6) * 3, ax + 26, ay - 40); x.lineTo(ax, ay - 32); x.fill(); }
  // 이름표
  x.textAlign = 'center';
  drawTownMarks();
  const LBR = []; { const LB = []; // 이름표: 겹치면 위로 비켜 쌓기
    // 가까운 것부터 LB_MAX 개만(겹침 비키기가 개수²이라 많으면 느려짐). 글자·폭은 물건마다 한 번만 잼.
    const DV = []; for (const d of G.drops) if (!d.gold && vis(d.x, d.y)) DV.push([hyp(d.x - P.x, d.y - P.y), d]); if (DV.length > LB_MAX) { DV.sort((a, b) => a[0] - b[0]); DV.length = LB_MAX; }
    for (const [, d] of DV) { if (lootCardOn(d)) continue; /* r20: 이름 카드가 떠오르는 동안 바닥 이름표는 안 그림 */ const [sx, sy] = iso(d.x, d.y), it = d.it, eq = !it.g, hi = eq && it.r >= 2; if (!d.lb) { if (hi && !it.id) it.id = true; /* 12/7 r4 '줍는 순간 설레지 않는다': 이름난 이상은 떨어질 때 바로 감정 */ x.font = (hi ? '800 11px' : '600 10px') + ' system-ui'; const tag = eq && it.r >= 1 ? '[' + RAR[it.r].n + '] ' : '', up = eq && it.r >= 1 && gearUp(P, it) === 1, gk = up ? gearGainK(P, it) : null, af = hi ? bestAfx(it, P.cls, gk && gk[1], 1) : '' /* r22: 이름 카드 둘째 줄과 같은 '가장 쓸모 있는 성질' */, s = tag + itemName(it) + (af ? ' · ' + (af.length > (LANG === 'en' ? 26 : 16) ? af.slice(0, LANG === 'en' ? 25 : 15) + '…' : af) : '') + (up ? ' ▲' + (gk[0] ? ' ' + gk[0] : '') : ''); /* 12/7: 지금 낀 것보다 좋으면 ▲ + 가장 크게 오르는 수치 */ d.lb = [s, x.measureText(s).width + 10]; } LB.push({ sx, ty: sy - 24 - (hi ? 2 : 0), w: d.lb[1], hh: hi ? 16 : 14, s: d.lb[0], it, eq, hi }); }
    lbStack(LB); /* r19: 겹친 흔한 물건 이름표는 한 판에 '+N개'(4zr-ui.js) */ LB.sort((a, b) => b.ty - a.ty); for (let i = 0; i < LB.length; i++) { const a = LB[i]; for (let k = 0; k < 8; k++) { let hit = 0; for (let j = 0; j < i; j++) { const o = LB[j]; if (Math.abs(o.sx - a.sx) < (o.w + a.w) / 2 + 2 && a.ty < o.ty + o.hh + 1 && a.ty + a.hh > o.ty - 1) { a.ty = o.ty - a.hh - 2; hit = 1; } } if (!hit) break; } }
    { const [hx, hy] = iso(P.x, P.y), HT = 112 * HERO_SC / .86, HW = 34 * HERO_SC / .86; for (const a of LB) if (Math.abs(a.sx - hx) < a.w / 2 + HW && a.ty < hy + 6 && a.ty + a.hh > hy - HT) a.ty = hy - HT - a.hh - 4; } /* r53 '이름표가 주인공 위에 겹침'(평가 13번): 주인공 몸 칸에 걸린 바닥 이름표는 머리 위로 */
    if (TOSS.hud) LB.length = 0; lootCardHide(LB); /* r29 */ /* r16: 날리기 큰 글씨 동안 바닥 이름표는 아예 안 그림(옅은 글씨 금지) */
    for (const a of LB) if (a.s) LBR.push([a.sx, a.ty + a.hh / 2, a.w / 2 + 2, a.hh + 2]); /* r20: 떠오르는 글씨가 이름표 위·아래에 흐리게 겹치지 않게 칸을 알려 줌 */
    for (const a of LB) { if (!a.s || !String(a.s).trim()) continue; /* 빈 이름판 안 그림 */ x.font = (a.hi ? '800 11px' : '600 10px') + ' system-ui'; ui8Plate(a); /* r34: 나무빛 판 + 등급 보석(4zz8-ui.js) */ } x.globalAlpha = 1; }
  lootCards(LBR); /* r20: 이름난 이상 물건 이름 카드(5i-loot.js) */
  // 글씨 정리(12/6 평가 '화면 글씨가 5~6줄 겹침'): 피해 숫자 말고 떠오르는 글씨는 가장 새 것 2개만
  const VT = view(), TYMIN = (Math.max((G.hudBandY || 60) + 8, Math.min(110, lay.ch * .22)) - VT.oy) / VT.Z; /* 12/7 r10: 숫자·글씨가 보스 바·위 메뉴까지 올라가지 않게 · r20: 위 안내 칸(hudBandY) 아래까지, 글자 윗변 기준 */
  const TW2 = new Set((L => { const w = L.filter(t => t.wv && t.t < .9); return (w.length ? w : L).slice(-1); })(G.txt.filter(t => !/^[\d,]+!?$/.test(t.s)))); /* r31: 바람 엮기 이름이 '40연타!'에 묻혔음 → 엮기 이름 먼저 */ // 12/7: 글씨는 가장 새 것 1개, 숫자보다 위에
  const [hx0, hy0] = iso(P.x, P.y), PLC = [[hx0, hy0 - 54 * HERO_SC / .86, 30 * HERO_SC / .86, 112 * HERO_SC / .86], ...LBR]; /* r30 '2660!이 주인공을 덮음': 주인공 몸 칸을 실제 키(PC 1.2배)·무기 폭까지 */ /* r22: 이름표·이름 카드·정예 이름·역할 이름판 칸도 피함(4zu-fight.js) */ /* 12/7 r14: 숫자끼리 겹치면 위로 밀어 올림(먼저 뜬 숫자가 자리를 지킴) · r18: 주인공 몸 칸도 미리 차지 · r20: 머리 위 여유까지(숫자가 머리에 붙지 않게) */
  PLC.push(...r25Plc()); /* r25a: 땅 이름표·위 HUD 칸도 피함(4zy-r25.js) */
  const hitP = (cx, cy, w, fh) => PLC.find(r => Math.abs(r[0] - cx) < r[2] + w + 3 && Math.abs(r[1] - cy) < (r[3] + fh) * .5 + 4); /* 12/9 r43 '208이 1112! 밑에 깔림': 검은 테 굵기만큼 여유 */
  for (const t of G.txt) { const num = /^[\d,]+!?$/.test(t.s); if (!num && !TW2.has(t)) continue; if (TOSS.hud || t.t > .9) continue; /* r15: 날리기 동안 숨김 · r20: 흐려지는 꼬리 없이 끝나면 바로 지움(옅은 글씨가 이름표·주인공 위에 남지 않게) */
    const [sx, sy] = iso(t.x, t.y), sc = t.pop ? 1 + Math.max(0, .18 - t.t) * (TW2.has(t) ? 2 : t.big || t.sz > .4 ? 3 : t.lo ? 1 : 2) : 1; x.font = (t.small ? '700 12px ' : TW2.has(t) ? (t.big ? '900 22px ' : '800 18px ') /* 12/7: 'N연타!' 같은 글씨가 화면 위 안내를 가려서 숫자보다 작게 */ : mzFont(t)) /* r23b: 작은 피해 작게·큰 피해 크게(4zv-melee.js) */ + 'system-ui'; /* 12/7 r9: 내 평소 한 방보다 큰 피해일수록 숫자가 큼 */ x.lineWidth = t.big ? 7 : t.lo ? 4 : 6; x.strokeStyle = 'rgba(0,0,0,.92)'; x.lineJoin = 'round'; /* 12/7 r6 '피해 숫자가 안 읽힘': 1.5배 + 검은 테두리 */
    const fh = (parseInt(x.font.replace(/^\d+ /, '')) || 20) * sc, w = x.measureText(t.s).width * .5 * sc + 4, cyOf = py => py - fh * .36; /* 글자 가운데(바탕선 기준) */
    let px = sx, py = sy - 40 - t.z * 10 - (TW2.has(t) ? 34 : 0) - (t.pop ? 18 * (1 - Math.pow(1 - Math.min(1, t.t * 2.5), 2)) : t.t * 26), ok = false;
    if (num) { for (let k = 0; k < 6; k++) { const hit = hitP(px, cyOf(py), w, fh); if (!hit) break; py = hit[1] - (hit[3] + fh) * .5 - 5 + fh * .36; } ok = py - fh * .8 >= TYMIN; if (ok) { const q = npFit(px, py, w, fh); if (q) px = q[0]; } } /* 숫자: 겹치면 위로, 위 안내 칸에 닿으면 안 그림 */
    else { /* r20 'N연타!'가 위 안내·주인공 머리를 덮음: 위 → 주인공 오른쪽 → 왼쪽 → 발밑 순으로 빈 자리 */
      const C = [[px, py], [hx0 + 34 + w, hy0 - 30], [hx0 - 34 - w, hy0 - 30], [hx0, hy0 + 40]];
      for (let [cx2, cy2] of C) { { const q = npFit(cx2, cy2, w, fh); if (!q) continue; cx2 = q[0]; cy2 = q[1]; } /* r25a '기운 · 우두머리를 먼저!'가 화면 왼쪽 끝에서 잘림: 화면 안으로 */ if (cy2 - fh * .8 < TYMIN || hitP(cx2, cyOf(cy2), w + 14, fh + 18) || LBR.some(r => Math.abs(r[0] - cx2) < r[2] + w && Math.abs(r[1] - cyOf(cy2)) < (r[3] + fh) * .5)) continue; px = cx2; py = cy2; ok = true; break; } } /* r29 '901!이 40연타! 바로 위에 붙음': 글씨는 숫자와 한 줄 넘게 떨어진 자리만 */
    if (!ok) continue; PLC.push(num ? [px, cyOf(py), w, fh] : [px, cyOf(py), w + 14, fh + 18]);
    ztNum(t.s, px, py, sc, t.c); } /* r21: 굴 빛깔 뒤에 그림(4zt-calm.js) */
  x.globalAlpha = 1;
  x.setTransform(dpr, 0, 0, dpr, 0, 0); ambGrade(cw, ch); dgDark(cw, ch, V);
  if (G.gloom > .01) { const g = G.gloom, R = Math.hypot(cw, ch) / 2, vg = x.createRadialGradient(cw / 2, ch / 2, R * .25, cw / 2, ch / 2, R);
    vg.addColorStop(0, `rgba(30,12,40,${.08 * g})`); vg.addColorStop(.55, `rgba(24,8,34,${.25 * g})`); vg.addColorStop(1, `rgba(10,3,18,${.55 * g})`); x.fillStyle = `rgba(28,10,40,${.1 * g})`; /* r13: 오염 어둠 약하게 */ x.fillRect(0, 0, cw, ch); x.fillStyle = vg; x.fillRect(0, 0, cw, ch); }
  drawHurtVignette(cw, ch); drawUltScreen(cw, ch);
  if (G.flash > 0) { x.fillStyle = `rgba(255,252,240,${Math.min(.3, G.flash * 1.5)})`; /* r16: 화면 전체 흰 번쩍임 .55→.3(흔들림·멈춤이 손맛을 맡음) */ x.fillRect(0, 0, cw, ch); }
  if (G.trans) drawTrans(cw, ch);
  if (G.ci) (G.ci.who === 'bi' ? drawBossCard : drawCutIn)(cw, ch);
  else if (G.cut && !r27Up()) { const k = G.cut.t, inn = clamp(k * 6, 0, 1), out = Math.max(0, (k - 1) * 4), a = inn * (1 - out), yy = Math.max(ch * .19, 8 + zhMB(hudS0(cw, ch) * hudK(cw, ch)) + 6 + 84); x.globalAlpha = a; const BW = cw - SAFE_R() - 112 * clamp(Math.min(cw, ch * 1.8) / 900, .8, 1.25) - 24; const QW = G.cut.q ? Math.min(BW, 560) : BW, QX = (BW - QW) / 2; /* r53 '연속 처치 띠가 피해 숫자를 가림': 작은 알림은 가운데 짧은 띠 */ /* 오른쪽 작은 지도·할 일 글씨를 덮지 않게 */ const gr = x.createLinearGradient(QX, 0, QX + QW, 0); gr.addColorStop(0, 'rgba(30,24,18,0)'); gr.addColorStop(.25, 'rgba(30,24,18,.75)'); gr.addColorStop(.75, 'rgba(30,24,18,.75)'); gr.addColorStop(1, 'rgba(30,24,18,0)'); x.fillStyle = gr; x.fillRect(QX, yy - 30, QW, 60);
    if (/^#[0-9a-f]{6}$/i.test(G.cut.c)) { const g2 = x.createLinearGradient(QX, 0, QX + QW, 0); g2.addColorStop(0, G.cut.c + '00'); g2.addColorStop(.2, G.cut.c); g2.addColorStop(.8, G.cut.c); g2.addColorStop(1, G.cut.c + '00'); x.fillStyle = g2; } else x.fillStyle = G.cut.c; x.fillRect(QX, yy - 30, QW, 2); x.fillRect(QX, yy + 28, QW, 2); x.font = `900 ${Math.min(30, BW / Math.max(8, G.cut.s.length) * 1.1)}px system-ui`; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = 'rgba(20,14,8,.9)'; const sx = BW / 2 + (1 - inn) * 120 - out * 60; x.strokeText(G.cut.s, sx, yy + 11); x.fillStyle = G.cut.c; x.fillText(G.cut.s, sx, yy + 11); x.globalAlpha = 1; }
  hud(); funHud(cw, ch); if (!G.ci) tossHud(cw, ch); if (!G.ci) tutDraw(cw, ch);
}
/* ---------- 둥근 섬(낭떠러지는 아래로 좁아지는 바위) ---------- */
function islandGeo(Wd, s) {
  if (s.geo) return s.geo;
  const pts = s.poly.map(([a, b]) => iso(a, b)); let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
  for (const [a, b] of pts) { minx = Math.min(minx, a); maxx = Math.max(maxx, a); miny = Math.min(miny, b); maxy = Math.max(maxy, b); }
  const mid = (minx + maxx) / 2, hw = (maxx - minx) / 2 + 1, rock = s.kind === 'rock', H = rock ? 30 + s.r * 12 : 40 + s.r * 9, sd = s.k * 13.7;
  let dep = pts.map(([a], i) => { const u = (a - mid) / hw, f = Math.pow(Math.max(0, 1 - u * u), 1.1); return H * (.22 + 1.15 * f) * (.8 + .12 * Math.sin(i * .7 + sd) + .09 * Math.sin(i * 1.9 + sd * 2) + .07 * Math.sin(i * 4.1 + sd)); }); // 아래로 좁아지는 바위 뿌리(2026-12-06: 더 깊고 뾰족하게)
  { let q = pts.map((p, i) => [p[0], p[1], dep[i]]); for (let it = 0; it < 2; it++) { const r = []; for (let i = 0; i < q.length; i++) { const A = q[i], B = q[(i + 1) % q.length]; r.push([A[0] * .75 + B[0] * .25, A[1] * .75 + B[1] * .25, A[2] * .75 + B[2] * .25], [A[0] * .25 + B[0] * .75, A[1] * .25 + B[1] * .75, A[2] * .25 + B[2] * .75]); } q = r; } // 모서리를 둥글게(차이킨 2번)
    pts.length = 0; for (const v of q) pts.push([v[0], v[1]]); dep = q.map(v => v[2]);
    const nq = dep.length, bm = new Array(nq).fill(0); for (let i = 0; i < nq; i++) if (hsh(s.k * 17 + i, 3) < .09 && dep[i] > 16) { const a = .25 + hsh(s.k * 5 + i, 4) * .5, w = 2 + Math.floor(hsh(s.k * 7 + i, 5) * 3); for (let o = -w; o <= w; o++) { const k = (i + o + nq) % nq; bm[k] = Math.max(bm[k], a * (1 - Math.abs(o) / (w + 1)) ** 1.4); } }
    for (let i = 0; i < nq; i++) dep[i] *= 1 + bm[i] - (hsh(s.k * 13 + i, 6) > .85 ? .08 : 0); } // 바위 끝이 들쭉날쭉 매달린 모양
  const n2 = pts.length, LS = [], DS = []; // 낭떠러지 명암: 면마다 끊기지 않고 가로로 부드럽게 이어지는 그라데이션
  const top = new Path2D(), cliff = new Path2D(), shade = [0, 1, 2, 3, 4].map(() => new Path2D()), strata = [new Path2D(), new Path2D()], band = new Path2D(), lip = new Path2D(), edge = new Path2D(), stones = new Path2D(), hi = new Path2D(), roots = new Path2D();
  pts.forEach(([a, b], i) => i ? top.lineTo(a, b) : top.moveTo(a, b)); top.closePath();
  const F = []; // 앞쪽 변 번호
  const n = n2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, l = Math.hypot(ex, ey) || 1, nx = ey / l, ny = -ex / l;
    if (ny <= -.02) continue; F.push(i);
    const q = new Path2D(); q.moveTo(ax, ay); q.lineTo(bx, by); q.lineTo(bx, by + dep[j]); q.lineTo(ax, ay + dep[i]); q.closePath(); cliff.addPath(q); const sv = nx, sw = Math.abs(bx - ax); LS.push([(ax + bx) / 2, sv, sw]);
    { const ti = 5 + hsh(s.k * 3 + i, 6) * 8, tj = 5 + hsh(s.k * 3 + j, 6) * 8; band.moveTo(ax, ay - 1); band.lineTo(bx, by - 1); band.lineTo(bx, by + Math.min(tj, dep[j] * .5)); band.lineTo(ax, ay + Math.min(ti, dep[i] * .5)); band.closePath(); } edge.moveTo(ax, ay); edge.lineTo(bx, by); // 흙층: 두께가 들쭉날쭉
    let o = 9, k = 0; for (const st of [6, 9, 12, 15, 19, 24]) { o += st; if (o < Math.min(dep[i], dep[j]) - 3) { strata[k & 1].moveTo(ax, ay + o); strata[k & 1].lineTo(bx, by + o); } k++; }
    const h = hsh(s.k * 31 + i, 5); // 풀 끝 늘어짐
    const hl = hsh(s.k * 11 + i, 9); if (hl < .6) { const px = ax + (hsh(i, 21) - .5) * 4, py = ay, w = 2.5 + hsh(s.k + i, 9) * 6, d = hl < .08 ? 9 + hsh(7 + i, 3) * 9 : 1.5 + hsh(7 + i, 3) * 5; lip.moveTo(px - w, py - 1); lip.quadraticCurveTo(px - w * .7, py + d, px, py + d); lip.quadraticCurveTo(px + w * .7, py + d, px + w, py - 1); lip.closePath(); } // 둥근 풀 끝
    if (i % 4) continue;
    if (h < .22 && dep[i] > 18) { const sy2 = ay + dep[i] * (.3 + hsh(i, 8) * .5), r = 2.5 + hsh(i, 9) * 4; stones.moveTo(ax + r, sy2); stones.ellipse(ax, sy2, r, r * .7, 0, 0, TAU); hi.moveTo(ax - r * .2 + r * .5, sy2 - r * .3); hi.ellipse(ax - r * .2, sy2 - r * .3, r * .5, r * .28, 0, 0, TAU); }
    if (h > .9 && !rock) { const L = 10 + hsh(i, 11) * Math.min(34, dep[i] * .6); roots.moveTo(ax, ay + 3); roots.quadraticCurveTo(ax + 5 * (hsh(i, 12) - .5) * 2, ay + L * .5, ax - 3 + hsh(i, 13) * 6, ay + L); }
  }
  const cells = []; let cx0 = 1e9, cx1 = -1e9, cy0 = 1e9, cy1 = -1e9; for (const [a, b] of s.poly) { cx0 = Math.min(cx0, a); cx1 = Math.max(cx1, a); cy0 = Math.min(cy0, b); cy1 = Math.max(cy1, b); }
  for (let yy = Math.floor(cy0) - 1; yy <= cy1 + 1; yy++) for (let xx = Math.floor(cx0) - 1; xx <= cx1 + 1; xx++) { if (!Wd.inb(xx, yy)) continue; const i = Wd.id(xx, yy), t = Wd.g[i]; if (t === 3 || t === 4) continue;
    if (Wd.isl[i] === s.k) { cells.push([xx, yy, t, 1]); continue; } if (t) continue; let nb = 0; for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (Wd.inb(xx + ox, yy + oy) && Wd.isl[Wd.id(xx + ox, yy + oy)] === s.k) nb = 1; if (nb) cells.push([xx, yy, 1, 0]); }
  const sg = x.createLinearGradient(minx, 0, maxx, 0), NB = 10, bin = Array.from({ length: NB }, () => [0, 0]); // 면 방향을 10칸으로 모아 이웃끼리 섞어서 가로 그라데이션으로
  for (const [px, v, w] of LS) { const k = clamp(Math.floor((px - minx) / (maxx - minx + 1) * NB), 0, NB - 1); bin[k][0] += v * w; bin[k][1] += w; }
  const bv = bin.map(([a, w]) => w ? a / w : null); for (let k = 0; k < NB; k++) if (bv[k] === null) bv[k] = bv[k - 1] ?? bv.find(v => v !== null) ?? 0;
  for (let k = 0; k < NB; k++) { const v = (bv[Math.max(0, k - 1)] + bv[k] * 2 + bv[Math.min(NB - 1, k + 1)]) / 4; sg.addColorStop((k + .5) / NB, v < 0 ? `rgba(255,236,200,${(-v * .2).toFixed(3)})` : `rgba(20,12,8,${(v * .32).toFixed(3)})`); }
  const grad = x.createLinearGradient(0, miny, 0, maxy + H); grad.addColorStop(0, 'rgba(40,30,40,0)'); grad.addColorStop(.45, 'rgba(40,30,40,.12)'); grad.addColorStop(1, 'rgba(36,30,50,.55)');
  s.geo = { pts, top, cliff, shade, sg, strata, band, lip, edge, stones, hi, roots, cells, grad, minx, maxx, miny, maxy: maxy + H, rock };
  return s.geo;
}
const SHADE = ['rgba(255,236,200,.2)', 'rgba(255,236,200,.08)', 'rgba(0,0,0,0)', 'rgba(20,12,8,.16)', 'rgba(20,12,8,.32)'];
/* ---------- 밑것 둥지: 시든 땅·보랏빛 안개 ---------- */
function blightShape(pk) { // 무리마다 고정된 얼룩 모양(겹친 타원) + 가시덤불 자리
  if (pk.bs) return pk.bs; const R = blightR(pk), sd = Math.round(pk.x * 7 + pk.y * 13), blobs = [], brm = [];
  for (let i = 0; i < 7; i++) { const a = hsh(sd, i) * TAU, d = i ? R * (.25 + hsh(sd, i + 9) * .45) : 0; blobs.push([pk.x + Math.cos(a) * d, pk.y + Math.sin(a) * d, R * (i ? .45 + hsh(sd, i + 20) * .3 : .8)]); }
  const nb = pk.nest ? 16 : 6; for (let i = 0; i < nb; i++) { const a = hsh(sd, i + 40) * TAU, d = Math.sqrt(hsh(sd, i + 60)) * R * .85, bx = pk.x + Math.cos(a) * d, by = pk.y + Math.sin(a) * d; if (walk(G.Wd, bx, by)) brm.push([bx, by, hsh(sd, i + 80)]); }
  return pk.bs = { blobs, brm };
}
function drawBlight(Wd, vr) {
  for (const pk of G.packs) { const b = pk.bl || 0; if (b < .02) continue; if (vr) { const [qx, qy] = iso(pk.x, pk.y), qr = blightR(pk) * TW; if (qx + qr < vr[0] || qx - qr > vr[2] || qy + qr < vr[1] || qy - qr > vr[3]) continue; } const S = Wd.islands[pk.isl], g = islandGeo(Wd, S), bs = blightShape(pk);
    x.save(); x.clip(g.top);
    /* 12/7 3단계 '시든 땅이 회색 얼룩뿐' → 회색 빼기·흙빛 곱하기 대신 장마다 다른 무늬(4zo-look.js blDecal)를 한 번 그려 두고 붙이기만 */
    { const S0 = Math.min(TILES ? TILES.S : 1.5, 1.6) * (OPT.q === 'lo' ? .6 : 1), S = Math.round(S0 * 4) / 4, d = blDecal(pk, S); x.globalAlpha = Math.min(1, b * 1.15); x.drawImage(d, pk.bdX, pk.bdY, pk.bdW, pk.bdH); x.globalAlpha = 1; }
    // 시든 가시덤불·금
    x.lineCap = 'round';
    for (const [bx, by, h] of bs.brm) { const [ax, ay] = iso(bx, by); x.globalAlpha = b; x.strokeStyle = '#1e1418'; x.lineWidth = 1.6; x.beginPath();
      for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k - 1.5) * .55 + (h - .5) * .4, L = 7 + h * 6 + (k % 2) * 4; x.moveTo(ax, ay); x.quadraticCurveTo(ax + Math.cos(a) * L * .4, ay + Math.sin(a) * L * .7, ax + Math.cos(a) * L, ay + Math.sin(a) * L * .9); } x.stroke();
      x.fillStyle = '#7a2a3a'; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(ax + (k - 1) * 4, ay - 6 - k * 2, 1.1, 0, TAU); x.fill(); } }
    if (pk.nest) { const [ax, ay] = iso(pk.x, pk.y); x.globalAlpha = b; x.strokeStyle = 'rgba(160,80,220,.45)'; x.lineWidth = 1.4; x.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .4, L = 30 + hsh(i, 7) * 26; x.moveTo(ax, ay); x.lineTo(ax + Math.cos(a) * L * .5, ay + Math.sin(a) * L * .25 + 2); x.lineTo(ax + Math.cos(a + .25) * L, ay + Math.sin(a + .25) * L * .5); } x.stroke(); }
    // 낮게 깔린 보랏빛 안개
    x.globalAlpha = 1; for (let k = 0; k < (pk.nest ? 5 : 2); k++) { const [ax, ay] = iso(pk.x + Math.sin(G.t * .3 + k * 2) * 1.2, pk.y + Math.cos(G.t * .25 + k * 1.3) * 1.2), rx = blightR(pk) * TW * .45 * (.6 + k * .1);
      x.fillStyle = `rgba(110,70,140,${.055 * b})`; x.beginPath(); x.ellipse(ax, ay, rx, rx * .42, 0, 0, TAU); x.fill(); }
    x.restore(); }
  x.globalAlpha = 1;
}
function drawBlightAir() { // 둥지 위로 떠오르는 보랏빛 티끌
  for (const pk of G.packs) { const b = pk.bl || 0; if (b < .05 || !pk.nest) continue; const R = blightR(pk), sd = pk.x * 3 + pk.y;
    for (let i = 0; i < 14; i++) { const k = (G.t * (.25 + hsh(sd, i) * .2) + hsh(sd, i + 5)) % 1, a = hsh(sd, i + 9) * TAU, d = Math.sqrt(hsh(sd, i + 11)) * R * .8, [ax, ay] = iso(pk.x + Math.cos(a) * d, pk.y + Math.sin(a) * d);
      x.globalAlpha = Math.sin(k * Math.PI) * .8 * b; x.fillStyle = i % 3 ? '#b77aff' : '#ff9a6a'; x.beginPath(); x.arc(ax + Math.sin(G.t * 2 + i) * 4, ay - k * 60, 1.5 + (i % 2), 0, TAU); x.fill(); } }
  x.globalAlpha = 1;
}
function drawIsland(Wd, s, g, T) { const c = islandTop(Wd, s, g, T); x.drawImage(c, g.tox, g.toy, g.tw, g.th); }
function drawCliff(g) { // 섬 옆면(2026-12-06 BK '섬 외곽면이 부자연스러워'): 가로줄 무늬 대신 바위 그림 + 면 명암 + 아래로 갈수록 그늘·하늘빛
  x.fillStyle = g.rock ? '#8a7f74' : '#80684f'; x.fill(g.cliff);
  x.save(); x.clip(g.cliff);
  const rp = rockPat(); if (rp) { x.fillStyle = rp; x.fill(g.cliff); if (g.rock) { x.globalCompositeOperation = 'saturation'; x.fillStyle = 'rgba(128,128,128,.55)'; x.fill(g.cliff); x.globalCompositeOperation = 'source-over'; } } // 힉스필드 바위 절벽 그림(이음매 없는 무늬)
  else { x.strokeStyle = g.rock ? 'rgba(60,50,45,.25)' : 'rgba(60,38,20,.25)'; x.lineWidth = 2; x.stroke(g.strata[0]); }
  x.fillStyle = g.sg; x.fill(g.cliff);
  x.fillStyle = g.grad; x.fill(g.cliff);
  if (!rp) { x.fillStyle = 'rgba(150,140,132,.6)'; x.fill(g.stones); x.fillStyle = 'rgba(235,230,220,.3)'; x.fill(g.hi); }
  x.fillStyle = g.rock ? 'rgba(70,58,46,.9)' : 'rgba(78,52,30,.95)'; x.fill(g.band); // 풀 밑 흙층
  x.restore();
  if (!g.rock) { x.strokeStyle = 'rgba(96,120,58,.8)'; x.lineWidth = 1.3; x.stroke(g.roots); }
}
let ROCKP = null;
function rockPat() { if (ROCKP) return ROCKP; const im = IM.rock; if (!im) return null; ROCKP = x.createPattern(im, 'repeat'); if (ROCKP.setTransform) ROCKP.setTransform(new DOMMatrix().scale(.42)); return ROCKP; }
const TOPC = [];
function islandTop(Wd, s, g, T) {
  const S = Math.min(T.S, 2.4, Math.sqrt(3.5e6 / ((g.maxx - g.minx + 20) * (g.maxy - g.miny + 20)))); // 폰 고해상도에서도 흐리지 않게(섬 한 장 350만 화소까지)
  if (g.tc && g.tcS === S) { const i = TOPC.indexOf(g); if (i >= 0) { TOPC.splice(i, 1); TOPC.push(g); } return g.tc; }
  while (TOPC.length >= 5) { const o = TOPC.shift(); o.tc = null; }
  const pad = 10, w = g.maxx - g.minx + pad * 2, h = g.maxy - g.miny + pad * 2;
  const c = document.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S); const gx = c.getContext('2d'); gx.imageSmoothingQuality = 'high'; gx.setTransform(S, 0, 0, S, (pad - g.minx) * S, (pad - g.miny) * S);
  const ox = x; x = gx; drawCliff(g);
  x.save(); x.clip(g.top);
  for (const [xx, yy, t] of g.cells) { const [sx, sy] = iso(xx, yy), hh = hsh(xx, yy), cc = clamp(Math.floor(Wd.nz(xx * .18 + 3, yy * .18) * 6), 0, 5);
    x.drawImage(T.grass[cc * 2 + (t === 2 || t === 5 ? 0 : hh > .5 ? 1 : 0)], sx - TW / 2, sy, TW, TH); }
  { const gp = groundPat(Wd); if (gp) { x.save(); x.globalAlpha = .5; x.fillStyle = gp; x.fill(g.top); x.restore(); } } // 장마다 땅 그림(힉스필드) 얇게 덮기 (2026-12-06)
  if (g.cells.some(c => c[2] === 5)) { // 광장 돌바닥: 계단 모양 가장자리를 둥글게 깎아서
    x.save(); const pc = new Path2D(); for (const [xx, yy, t] of g.cells) if (t === 5) { const [sx, sy] = iso(xx, yy); pc.moveTo(sx + TW * .64, sy + TH / 2); pc.ellipse(sx, sy + TH / 2, TW * .64, TH * .64, 0, 0, TAU); } x.fillStyle = 'rgba(70,60,50,.18)'; x.save(); x.translate(0, 2); x.fill(pc); x.restore(); x.fillStyle = '#b3ada0'; x.fill(pc); x.clip(pc);
    for (const [xx, yy, t] of g.cells) if (t === 5) { const [sx, sy] = iso(xx, yy); x.drawImage(T.plaza[Math.floor(hsh(xx, yy) * 3)], sx - TW / 2, sy, TW, TH); }
    x.restore(); }
  for (const [xx, yy, t] of g.cells) if (t === 2) { const [sx, sy] = iso(xx, yy); x.drawImage(T.dirt[Math.floor(hsh(xx, yy) * 3)], sx - TW * .8, sy + TH / 2 - TH * .8, TW * 1.6, TH * 1.6); }
  for (const [xx, yy, t, own] of g.cells) { if (t !== 1 || !own) continue; const [sx, sy] = iso(xx, yy), hh = hsh(xx, yy);
    if (hh < .22) x.drawImage(T.tuft[Math.floor(hh * 18) % 4], sx - 8 + (hsh(yy, xx) - .5) * 30, sy + 8 + hsh(xx + 7, yy) * 12, 16, 12); else if (hh > .93 && s.k !== Wd.town) x.drawImage(T.flower[Math.floor(hh * 100) % 3], sx - 7 + (hsh(yy, xx) - .5) * 26, sy + 6 + hsh(xx + 3, yy) * 12, 14, 14); }
  // 땅 무늬 반복 줄이기 (2026-12-06): 큰 빛 얼룩(밝게·어둡게) + 꽃 무더기 + 자갈 몇 개, 칸마다 정해진 값이라 다시 그려도 같음
  for (const [xx, yy, t, own] of g.cells) { if (t !== 1 || !own) continue; const h3 = hsh(xx + 13, yy + 29); if (h3 > .085) continue; const [sx, sy] = iso(xx, yy), cy = sy + TH / 2;
    if (h3 < .035) { const r = 28 + hsh(xx, yy + 13) * 44, lt = hsh(yy, xx + 1) > .45, gg = x.createRadialGradient(sx, cy, 2, sx, cy, r); gg.addColorStop(0, lt ? 'rgba(255,248,180,.17)' : 'rgba(25,60,15,.14)'); gg.addColorStop(1, 'rgba(0,0,0,0)');
      x.save(); x.translate(sx, cy); x.scale(1, .5); x.fillStyle = gg; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.restore(); }
    else if (h3 < .06 && s.k !== Wd.town) { for (let i = 0; i < 5; i++) { const a = i * 2.4 + h3 * 90, d = 4 + i * 3.2; x.drawImage(T.flower[(i + Math.floor(h3 * 300)) % 3], sx - 6 + Math.cos(a) * d, cy - 8 + Math.sin(a) * d * .5, 11, 11); } }
    else { for (let i = 0; i < 3; i++) { const px = sx + (hsh(xx + i, yy) - .5) * 22, py = cy + (hsh(xx, yy + i) - .5) * 9, r = 1.8 + hsh(xx + i, yy + i) * 2.2; x.fillStyle = 'rgba(70,60,45,.3)'; x.beginPath(); x.ellipse(px, py + 1, r + .6, (r + .6) * .55, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(200,195,180,.85)'; x.beginPath(); x.ellipse(px, py, r, r * .6, 0, 0, TAU); x.fill(); } } }
  if (s.kind === 'marsh' || s.kind === 'heron') { // 늪: 탁한 풀빛 + 물웅덩이
    x.fillStyle = s.kind === 'heron' ? 'rgba(60,60,70,.22)' : 'rgba(50,80,50,.2)'; x.fill(g.top);
    for (const [xx, yy, t, own] of g.cells) { if (!own || hsh(xx + 11, yy) > .1) continue; const [sx, sy] = iso(xx, yy), r = 10 + hsh(xx, yy + 5) * 14; x.fillStyle = 'rgba(70,110,120,.55)'; x.beginPath(); x.ellipse(sx, sy + TH / 2, r, r * .45, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(200,230,240,.35)'; x.beginPath(); x.ellipse(sx - r * .25, sy + TH / 2 - 2, r * .4, r * .12, 0, 0, TAU); x.fill(); } }
  if (s.kind === 'dock' || s.kind === 'wreck' || s.kind === 'town' && Wd.ch === 3) { // 닻 내린 항구: 바랜 모래빛 + 소금 얼룩·널판
    x.fillStyle = s.kind === 'wreck' ? 'rgba(70,80,95,.42)' : 'rgba(205,195,150,.48)'; x.fill(g.top);
    for (const [xx, yy, t, own] of g.cells) { if (!own) continue; const h2 = hsh(xx + 5, yy + 1); if (h2 > .16) continue; const [sx, sy] = iso(xx, yy);
      if (h2 < .07) dockPlanks(sx, sy + TH / 2, xx, yy); /* r19 '3장 회색 알약': 둥근 갈색 칸 대신 진짜 널판 2~3장 */
      else { const r = 7 + hsh(xx, yy + 4) * 10; x.fillStyle = 'rgba(245,248,250,.22)'; x.beginPath(); x.ellipse(sx, sy + TH / 2, r, r * .5, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 5; i++) { const a = hsh(xx + i, yy + 7) * TAU, d = hsh(xx + 2, yy + i) * r * .8; x.fillRect(sx + Math.cos(a) * d - 1, sy + TH / 2 + Math.sin(a) * d * .5 - 1, 2, 2); } } } } /* r19: 소금 얼룩은 옅은 자리 + 흰 알갱이(흰 알약처럼 안 보이게) */
  if (Wd.ch >= 4 && s.kind !== 'rock' && CHX[Wd.ch]) chGroundGrade(Wd, s, g); /* 4~7장 섬 빛깔·대비·장식: 4zo-look.js (12/7 3단계, 예전 탁한 덮개 대신) */
  if (s.kind === 'mill' || s.kind === 'gear' || s.kind === 'town' && Wd.ch === 2) { // 녹슨 풍차 군도: 늦가을 들판 + 녹 얼룩
    x.fillStyle = s.kind === 'gear' ? 'rgba(120,70,40,.32)' : 'rgba(200,135,40,.3)'; x.fill(g.top);
    for (const [xx, yy, t, own] of g.cells) { if (!own || hsh(xx + 3, yy + 9) > .07) continue; const [sx, sy] = iso(xx, yy), r = 8 + hsh(xx, yy + 2) * 12; x.fillStyle = 'rgba(140,70,30,.28)'; x.beginPath(); x.ellipse(sx, sy + TH / 2, r, r * .5, 0, 0, TAU); x.fill(); } }
  x.strokeStyle = 'rgba(255,255,220,.22)'; x.lineWidth = 3; x.stroke(g.top);
  x.restore();
  // 풀 테두리(낭떠러지 위로 살짝 늘어짐)
  x.fillStyle = g.rock ? '#7da850' : '#6aa244'; x.fill(g.lip); x.strokeStyle = g.rock ? '#5f8a3a' : '#4f8432'; x.lineWidth = 1.6; x.stroke(g.edge);
  x = ox;
  g.tc = c; g.tcS = S; g.tox = g.minx - pad; g.toy = g.miny - pad; g.tw = w; g.th = h; TOPC.push(g); return c;
}
function rr(X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function shadow(sx, sy, r) { x.fillStyle = 'rgba(30,40,20,.28)'; x.beginPath(); x.ellipse(sx, sy, r, r * .5, 0, 0, TAU); x.fill(); }
function drawVane(sx, sy, on) { // 바람개비 표지: 나무 기둥 + 네 날개
  x.strokeStyle = '#6a4a2a'; x.lineWidth = 4; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx, sy - 52); x.stroke(); x.strokeStyle = '#8a6a3a'; x.lineWidth = 2; x.stroke();
  const a0 = on ? G.t * 4 : .3; for (let i = 0; i < 4; i++) { const a = a0 + i * Math.PI / 2; x.fillStyle = i % 2 ? '#f6f0e0' : (on ? '#6fc8f0' : '#c8c0b0'); x.beginPath(); x.moveTo(sx, sy - 52); x.quadraticCurveTo(sx + Math.cos(a) * 14 - Math.sin(a) * 6, sy - 52 + Math.sin(a) * 9 + Math.cos(a) * 3, sx + Math.cos(a + .5) * 18, sy - 52 + Math.sin(a + .5) * 11); x.closePath(); x.fill(); x.strokeStyle = 'rgba(40,30,20,.5)'; x.lineWidth = 1; x.stroke(); }
  x.fillStyle = '#c8a24a'; x.beginPath(); x.arc(sx, sy - 52, 3, 0, TAU); x.fill();
}
function drawHero(P) {
  const [sx, sy] = iso(P.x, P.y); shadow(sx, sy, 16);
  heroRing(P, sx, sy); /* r18: 발밑 고리(짙은 테·흰 테·직업 색, 늘 진하게) — 4zq-hero.js */
  { let br = 0, en = 0; for (const k in P.eq) { const it = P.eq[k]; if (it && !it.g) { br = Math.max(br, it.r || 0); en = Math.max(en, it.en || 0); } } // 낀 장비가 겉으로 보이게: 가장 좋은 등급 빛이 발밑에 (2026-12-06)
    P._gearCol = null; if (br >= 2 || en >= 7) { const col = br >= 2 ? RAR[br].c : '#ffd166', pu = .5 + Math.sin(G.t * 2.2) * .5; P._gearCol = col; x.save(); x.globalAlpha = .6 + pu * .3; const gg = x.createRadialGradient(sx, sy, 4, sx, sy, 34); gg.addColorStop(0, col + 'aa'); gg.addColorStop(1, col + '00'); x.fillStyle = gg; x.beginPath(); x.ellipse(sx, sy, 34, 17, 0, 0, TAU); x.fill();
      x.globalAlpha = .9; x.fillStyle = col; for (let i = 0; i < (br >= 3 ? 4 : 2); i++) { const k = (G.t * .6 + i / (br >= 3 ? 4 : 2)) % 1, a = i * 2.3; x.globalAlpha = (1 - k) * .85; x.beginPath(); x.arc(sx + Math.cos(a) * 13, sy - k * 40, 1.6, 0, TAU); x.fill(); } x.restore(); } }
  drawSkinUnder(P, sx, sy); // 5h-skin.js: 상점 꾸미기(겉모습만)
  drawLvLook(P, sx, sy); // 4p-wing.js: 레벨 단계 빛
  if (P.buf.cloud) { x.fillStyle = 'rgba(240,248,255,.35)'; x.beginPath(); x.ellipse(sx, sy - 20, 22, 28, 0, 0, TAU); x.fill(); }
  drawClsHero(P, sx, sy);
  if (P.buf.hold) { x.strokeStyle = 'rgba(255,210,120,.7)'; x.lineWidth = 2; x.beginPath(); x.ellipse(sx, sy, 18, 9, 0, 0, TAU); x.stroke(); }
  const a = 1; /* r27 '주인공 위 초록 실루엣': 무적·구르기 중 반투명(0.6~0.85)이면 몸 뒤 직업 색 테(heroRim)가 비쳐 유령처럼 보였음 → 늘 또렷하게(4zz2-r27.js) */
  const jz = P.jump > 0 ? Math.sin((1 - P.jump / .48) * Math.PI) * 46 : 0;
  // 모션 (2026-12-06): 서 있을 때 숨쉬기, 달릴 때 걸음마다 살짝 튀기, 멈추거나 출발할 때 한 번 눌림
  if (P.an !== P._an0) { if ((P.an === 'idle' && P._an0 === 'run') || (P.an === 'run' && P._an0 === 'idle')) P._sq = .14; P._an0 = P.an; }
  P._sq = Math.max(0, (P._sq || 0) - 1 / 60);
  let ky = 1, kx = 1, by = 0; const sq = P._sq / .14;
  if (P.an === 'idle') { const b = Math.sin(G.t * 2.4); ky = 1 + b * .022; kx = 1 - b * .012; }
  else if (P.an === 'run') { by = 0; } /* 12/10 BK '걷기가 떠다니는 느낌': 그림 칸이 몸 높낮이를 이미 가짐(paper/hero.py gait) — 여기서 또 위로 튀기면 발이 그림자에서 떴음 */
  if (sq > 0) { const e = Math.sin(sq * Math.PI); ky *= 1 - e * .07; kx *= 1 + e * .05; }
  x.save(); x.translate(sx, sy - jz); x.scale(kx, ky); x.translate(-sx, -(sy - jz));
  drawWings(P, sx, sy - jz + by, 0);
  if (P._gearCol) { x.shadowColor = P._gearCol; x.shadowBlur = 11 + Math.sin(G.t * 2.2) * 4; } // 좋은 장비 빛 테두리
  else { x.shadowColor = 'rgba(255,250,235,.95)'; x.shadowBlur = 5; } /* 12/7 r10 '주인공이 효과·소품에 묻힘': 늘 밝은 테두리 */
  heroRim(P, heroFrame(P), sx, sy - jz + by); /* r18: 직업 색 테두리(4zq-hero.js) */
  sprite(IM[P.cls], HCH[0], HCH[1], HCH[2], HCH[3], heroFrame(P), P.dir, sx, sy - jz + by, HERO_SC, P.hurt > .15 ? .1 : 0, a);
  x.shadowBlur = 0; drawWings(P, sx, sy - jz + by, 1);
  x.shadowBlur = 0; x.restore();
  drawClsHero(P, sx, sy - jz, 1);
}
// 보스 크기(12/7 r4 '돌 문지기가 주인공과 크기가 비슷'): 그림 칸 대비 모델이 작아 1.3배
const RIMC = { melee: 'rgba(255,140,80,.85)', charge: 'rgba(255,70,90,.9)', dive: 'rgba(110,200,255,.9)', spin: 'rgba(255,214,70,.9)', spit: 'rgba(150,255,100,.9)', shaman: 'rgba(192,138,255,.95)', summ: 'rgba(255,176,74,.95)', shield: 'rgba(230,230,240,.95)' }; /* r15: 근접 주황 · 돌진 빨강 · 날개 하늘 · 회전 노랑 · 침 초록 · 역할은 역할 색 */
const BSC = { whale: 1.3, rustship: 1.1, windlord: 1.45 }; /* r24 '보스가 보통 적처럼 보임': 보통 1.3 → 1.4배, 구름 고래 1.1 → 1.3, 하늬 1.1 → 1.45(4zx-bossx.js) */ // 모델이 칸 안에서 작게 맞춰져 있어 보스는 1.3배(큰 고래·녹슨 배는 1.1배)
function drawMob(m) {
  if (m.D.boss) ciImg(m.D.spr); // 보스가 보이면 컷인 그림을 미리 받아 둠
  if (!IM[m.D.spr]) { lazyImg(m.D.spr); const [sx, sy] = iso(m.x, m.y); shadow(sx, sy, m.D.boss ? 36 : 24); return; } // 큰 그림 받는 중
  const D = m.D, c = MC[D.spr], [sx, sy0] = iso(m.x, m.y), sy = sy0 + (m.toss ? tossY(m) : (m.fy || 0) * 30) + (m.hangY || 0) - liftZ(m);
  const a = m.toss ? tossA(m) : m.dead ? Math.max(0, 1 - Math.max(0, m.at - .5) * 1.6) * (m.fl ? Math.max(0, 1 - m.fy * .4) : 1) : HFADE.has(m) ? HFADE_MOB : 1; /* r18: 주인공 앞을 가리는 적은 옅게 · r19: 0.85까지만(골렘이 회색 유령) */
  if (m.toss) tossFx(m, sx, sy);
  if (!m.fl && !m.hang) mobShadow(sx, sy0, D.boss ? 36 : D.mini ? 26 : D.fly ? 9 : m.elite ? 14 : 11);
  if (!m.dead && !m.elite && !D.boss && !D.mini) { const rw = D.sz ? 20 : 14; const rr0 = G.run && !(typeof RN === 'undefined') && RN.on; x.strokeStyle = m.st === 'idle' ? 'rgba(40,24,20,.22)' : rr0 ? 'rgba(220,80,55,.55)' : 'rgba(200,70,50,.32)'; x.lineWidth = rr0 ? 1.8 : 1.2; /* 12/9 r47 '보풀이가 덤불과 구분 안 됨': 하늘길 싸우는 적은 발밑 빨간 고리를 조금 더 또렷하게 */ /* 12/7: 적 발밑은 옅게, 진한 빨강은 '곧 터짐' 경고만 */ x.beginPath(); x.ellipse(sx, sy0, rw, rw * .5, 0, 0, TAU); x.stroke(); } // 적 발밑 붉은 고리: 풀·바위 사이에서도 적이 바로 보이게(쫓아오면 진하게)
  if (m.elite && !m.dead) { // 정예: 발밑에서 기운이 피어오름
    const pu = .5 + Math.sin(G.t * 5 + m.id * 9) * .5, ag = x.createRadialGradient(sx, sy0, 2, sx, sy0, 26); ag.addColorStop(0, m.E[1] + 'aa'); ag.addColorStop(1, m.E[1] + '00'); x.fillStyle = ag; x.beginPath(); x.ellipse(sx, sy0, 26, 13, 0, 0, TAU); x.fill();
    x.strokeStyle = m.E[1]; x.globalAlpha = .55 + pu * .4; x.lineWidth = 2; x.beginPath(); x.ellipse(sx, sy0, 18 + pu * 3, 9 + pu * 1.5, 0, 0, TAU); x.stroke();
    for (let i = 0; i < 4; i++) { const k = (G.t * .8 + i / 4 + m.id) % 1, a = i * 1.7 + m.id * 5; x.globalAlpha = (1 - k) * .9; x.fillStyle = m.E[1]; x.beginPath(); x.arc(sx + Math.cos(a) * 12, sy0 - k * 44, 1.8, 0, TAU); x.fill(); } x.globalAlpha = 1; }
  const sc0 = .5 * (m.toss ? tossSc(m) : m.fl ? Math.max(.2, 1 - m.fy * .25) : 1) * (m.elite ? 1.22 : 1) * (D.boss ? (BSC[D.spr] || 1.4) : D.mini ? 1.04 : 1 + ((m.id * .618) % 1) * .14) * r33Ws(D) /* r33 세계 크기 표(4zz7-r33.js) */, q = m.sq > 0 ? m.sq / .2 : 0;
  const [mox, moy, msx, msy, mrot] = mobMotion(m); x.save(); x.translate(sx + mox, sy + moy); x.rotate(mrot); if (m.toss) { x.translate(0, -18); x.rotate(m.at * m.toss.spin); x.translate(0, 18); } x.scale(msx, msy); x.translate(-sx, -sy);
  if (q) { x.save(); x.translate(sx, sy); x.scale(1 + q * .16, 1 - q * .14); x.translate(-sx, -sy); }
  x.shadowBlur = 0; /* r33 테두리 규칙 하나: 적·보스·소품 모두 얇은 짙은 따뜻한 선(그림에 구워 둠, 4zz7-r33.js) — 역할 색·정예 색 빛 번짐 없앰. 정예는 발밑 기운·왕관·막대 색으로 */
  if (false) {} /* r15 '무리가 검은 덩어리': 적 종류마다 다른 색 테두리 */ /* r14 '적이 작고 바닥과 섞여 구분이 어려움': 모든 적에 짙은 테두리 */
  if (m.toss) { x.shadowColor = '#ffffff'; x.shadowBlur = 16; } /* r13: 날아가는 적을 흰 빛 테두리로 또렷하게 */
  if (m.toss) { x.shadowColor = 'rgba(255,255,255,.9)'; x.shadowBlur = 6; } /* r19: 짙은 번진 그림자 대신 또렷한 짙은 테(eliteRim) + 얇은 흰 빛 — 구름 바다·절벽 어디서나 작은 적이 또렷하게 */
  // 몹 숨쉬기·걸음 튀기 (2026-12-06): 저마다 박자가 달라 무리가 한꺼번에 움직이지 않게
  { if (m._ph == null) m._ph = Math.random() * 10; let ky = 1, kx = 1, by = 0; if (m.an === 'idle') { const b = Math.sin(G.t * (2 + (m._ph % 1) * .7) + m._ph); ky = 1 + b * .03; kx = 1 - b * .015; } else if (m.an === 'move' && !m.D.fly) by = -Math.abs(Math.sin(m.at * 6 / 4 * TAU)) * 1.6;
    { const ms = mobShape(D); kx *= ms[0]; ky *= ms[1]; } /* r20: 장마다 몸 비율(4zs-clear.js) */ x.save(); x.translate(sx, sy); x.scale(kx, ky); x.translate(-sx, -sy);
    if (m.flash > 0 && !m.dead && !m.toss && OPT.q !== 'lo') { x.shadowColor = rimSolid(m); x.shadowBlur = 9; } /* r16: 맞으면 하얘지는 대신 제 색 테두리가 굵어짐 */
    const BR = G.bossBandR, bclip = BR && (D.boss || D.mini || m.toss); if (bclip) { const T1 = x.getTransform(), d = lay.dpr; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.beginPath(); x.rect(-1e4, -1e4, 3e4, 3e4); x.rect(BR[0] * d, 0, (BR[2] - BR[0]) * d, BR[1] * d); x.setTransform(T1); x.clip('evenodd'); } /* r16 '보스·날아가는 큰 적이 보스 체력 띠를 덮음': 띠 칸만 비우고 그림 */
    const im0 = mobIm(D) /* r20: 장마다 빛깔(4zs-clear.js) */, fr0 = mobFrame(m), X0 = sx + (q ? rnd(-1.5, 1.5) : 0); if (m.toss || m.elite && !m.dead) eliteRim(m, im0, c, fr0, X0, sy + by, sc0, a); /* r19: 정예·날아가는 적 짙은 바깥 테(4zq-hero.js) — 날아가는 적은 크게 늘리는 대신 또렷한 테로 */ sprite(im0, c[0], c[1], c[2], c[3], fr0, m.dir, X0, sy + by, sc0, m.flash, a); mobAcc2(m, X0, sy + by, sc0, c, a); /* r20: 머리 위 장식(실루엣) */
    if (!m.dead && !m.toss && a > .8 && G.t - (m.hitAt || -9) < .8) { const T0 = x.getTransform(); m._rim = [G.drawN, T0, im0, c, fr0, X0, sy + by, sc0]; } if (bclip) x.restore(); x.restore(); }
  x.shadowBlur = 0;
  if (q) x.restore();
  x.restore();
  if (!m.dead && !m.toss && !m.fl && (m.elite || m.hp < m.mhp && G.t - (m.hitAt || -9) < 2.5) && !D.big) { /* 체력바: 정예이거나 방금 맞은 몹만 (2026-12-06, 겹침 정리). 12/7: 주석에 묻혀 체력바가 안 그려졌음 · r28: 날아가거나 떨어지는 적은 막대 없음 */ const w = 26, f = m.hp / m.mhp, top = r28BarTop(m, c, sy, sc0); /* r28 '몸 없이 떠 있는 빈 체력바': 그림 칸 높이 대신 실제 몸 꼭대기 바로 위(4zz3-r28.js) */ x.fillStyle = 'rgba(20,14,10,.7)'; x.fillRect(sx - w / 2 - 1, top - 1, w + 2, 5); x.fillStyle = m.elite ? m.E[1] : '#e85a4a'; x.fillRect(sx - w / 2, top, w * f, 3); if (m.elite) eliteCrown(sx - w / 2 - 1, top + 1.5, m.E[1]); /* r26: 정예 왕관(4zz-r26.js) */
    if (m.elite && G.t - (m.hitAt || -9) > 3 && G.tgtM !== m) { /* r13: 싸우는 동안엔 위 깃발에 이름이 있으니 머리 위 이름은 숨김 */ x.font = '700 9px system-ui'; x.textAlign = 'center'; x.fillStyle = m.E[1]; x.strokeStyle = 'rgba(20,14,10,.8)'; x.lineWidth = 2.5; r25NpQ(m, `${m.E[0]} ${D.n}`, sx, top - 4); /* r25a: 효과에 덮이지 않게 다 그린 뒤 맨 위에, 무리 속에선 가까운 것만(4zy-r25.js) */ } }
  if (m.noticeT != null && !m.dead) { const k = G.t - m.noticeT; if (k < .9) { const pop = k < .15 ? k / .15 * 1.25 : 1.25 - Math.min(.25, (k - .15) * 2), ty = sy - c[3] * .5 * sc0 * 2 - 10 - Math.min(k, .15) * 30; // 적이 나를 알아챔: 머리 위 「!」 (2026-12-06)
    x.save(); x.globalAlpha = Math.min(1, (.9 - k) * 5); x.translate(sx, ty); x.scale(pop, pop); x.fillStyle = '#ff5a3a'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 8, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.font = '900 12px system-ui'; x.textAlign = 'center'; x.fillText('!', 0, 4.5); x.restore(); } }
  if (m.stun > 0 && !m.dead) { x.fillStyle = '#ffe08a'; for (let i = 0; i < 3; i++) { const a2 = G.t * 5 + i * TAU / 3; x.beginPath(); x.arc(sx + Math.cos(a2) * 9, sy - c[3] * .42 + Math.sin(a2) * 3, 2, 0, TAU); x.fill(); } }
}
const LB_MAX = 24;
/* r16 빛 예산(lightAt) 칸이 밝게 쌓인 곳의 적은 효과 위에 한 번 더(70%, 제 색 테두리) — 하얀 빛 속에서도 적 모양·색이 보이게. 효과는 뒤에 비쳐 손맛은 그대로 */
function rimSolid(m) { const c = m.elite ? m.E[1] : (m.role && RIMC[m.role]) || RIMC[m.D.ai] || 'rgba(22,12,28,.9)'; return RIMS[c] || (RIMS[c] = c.replace(/,\s*[\d.]+\)$/, ',1)')); }
const RIMS = {};
function mobRimOver() { const n = G.drawN, lo = OPT.q === 'lo'; let k = 0; x.save(); /* r23b '적이 비치는 덩어리': 빛이 쌓인 칸만이 아니라 싸우는(방금 맞은) 적은 모두 효과 위에 한 번 더 또렷하게 — 바닥 파동·고리 효과가 적 몸을 덮어 반투명처럼 보였음 */
  for (const m of G.mobs.filter(q => q._rim && q._rim[0] === n && !q.dead).sort((p, q) => p.x + p.y - q.x - q.y)) { const R = m._rim; const T = R[1], /* 앞뒤 차례대로 */ [cw2, ch2, ax, ay] = R[3], sc = R[7], dx = T.a * R[5] + T.c * (R[6] - ay * sc * .5) + T.e, dy = T.b * R[5] + T.d * (R[6] - ay * sc * .5) + T.f;
    const u = lightUsed(dx, dy); if (++k > (lo ? 20 : 40)) break; x.setTransform(T); x.shadowColor = rimSolid(m); x.shadowBlur = lo ? 0 : 5; x.globalAlpha = u < .55 ? .88 : 1; x.drawImage(R[2], R[4] * cw2, m.dir * ch2, cw2, ch2, R[5] - ax * sc, R[6] - ay * sc, cw2 * sc, ch2 * sc); }
  x.restore(); x.globalAlpha = 1; x.shadowBlur = 0; }
/* 주인공 몸 칸(발 기준 가운데 좁은 칸)을 [l,t,r,b] 칸이 얼마나 덮는지(0~1) */
/* r19 항구 바닥 널판: 칸 결(아이소 축)을 따라 놓인 판자 2~3장 — 아래 그늘, 판마다 다른 나뭇빛, 짙은 테, 이음매, 위쪽 밝은 결, 못 */
function dockPlanks(cx, cy, xx, yy) { const nb = hsh(xx + 9, yy + 3) < .5 ? 3 : 2, d = hsh(xx + 7, yy) < .5 ? 1 : -1, ux = .894 * d, uy = .447, vx = -.894 * d, vy = .447, L = 26 + hsh(xx, yy + 8) * 8, bw = 6.2, B0 = -nb * bw / 2;
  const pt = (a, b) => [cx + ux * a + vx * b, cy + uy * a + vy * b], quad = (a0, a1, b0, b1, oy) => { x.beginPath(); for (const [a, b] of [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]) { const [px, py] = pt(a, b); x.lineTo(px, py + (oy || 0)); } x.closePath(); };
  x.save(); x.lineJoin = 'round'; x.fillStyle = 'rgba(40,26,12,.3)'; quad(-L / 2 - 1, L / 2 + 2, B0 - 1, -B0 + 1, 2.5); x.fill(); /* 그늘 */
  for (let i = 0; i < nb; i++) { const j = (hsh(xx + i, yy + 5) - .5) * 5, a0 = -L / 2 + j, a1 = L / 2 + j, b0 = B0 + i * bw, b1 = b0 + bw - .6, sh = hsh(xx + i * 3, yy + i);
    x.fillStyle = sh < .33 ? '#a8743f' : sh < .66 ? '#94622f' : '#b8854f'; quad(a0, a1, b0, b1); x.fill(); x.lineWidth = 1.3; x.strokeStyle = '#3e2614'; x.stroke();
    x.lineWidth = 1; x.strokeStyle = 'rgba(255,226,170,.4)'; x.beginPath(); { const [p0, q0] = pt(a0 + 1.5, b0 + 1.2), [p1, q1] = pt(a1 - 1.5, b0 + 1.2); x.moveTo(p0, q0); x.lineTo(p1, q1); } x.stroke(); /* 위쪽 밝은 결 */
    const sm = a0 + (.3 + sh * .4) * (a1 - a0); x.strokeStyle = 'rgba(52,30,14,.85)'; x.beginPath(); { const [p0, q0] = pt(sm, b0), [p1, q1] = pt(sm, b1); x.moveTo(p0, q0); x.lineTo(p1, q1); } x.stroke(); /* 이음매 */
    x.fillStyle = '#2e1c0e'; for (const a of [a0 + 2.5, a1 - 2.5]) { const [px, py] = pt(a, (b0 + b1) / 2); x.fillRect(px - .7, py - .7, 1.4, 1.4); } } /* 못 */
  x.restore(); }
function heroCover(hx, hy, l, t, r, b) { const k = HERO_SC / .86, L = hx - 13 * k, R = hx + 13 * k, T = hy - 62 * k, B = hy - 4; const w = Math.min(R, r) - Math.max(L, l), h = Math.min(B, b) - Math.max(T, t); return w > 0 && h > 0 ? w * h / ((R - L) * (B - T)) : 0; }
function drawDrop(d) {
  const [sx, sy] = iso(d.x, d.y), b = Math.max(0, .35 - d.t) * 60;
  if (d.gold) { x.fillStyle = '#ffd166'; x.strokeStyle = '#8a6a1a'; x.lineWidth = 1; for (let i = 0; i < Math.min(4, 1 + d.gold / 10); i++) { x.beginPath(); x.ellipse(sx - 4 + i * 3, sy - 3 - b - i * 1.5, 4, 2.4, 0, 0, TAU); x.fill(); x.stroke(); } return; }
  const it = d.it, col = itemColor(it);
  if (!d.fxd && !it.g && it.r >= 2) { d.fxd = 1; dropReveal(d, it); } // 등급별 떨어짐 연출(한 번)
  x.fillStyle = col; x.globalAlpha = .25 + Math.sin(G.t * 4) * .1; x.beginPath(); x.ellipse(sx, sy, 12, 6, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
  if (!it.g && it.r >= 1) { const h = [0, 34, 70, 96, 96][it.r] + Math.sin(G.t * 3) * 6, gr = x.createLinearGradient(0, sy - h, 0, sy); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, col); x.globalAlpha = it.r === 1 ? .4 : .6; x.fillStyle = gr; x.fillRect(sx - 4, sy - h, 8, h); x.globalAlpha = .25; x.fillRect(sx - 9, sy - h * .7, 18, h * .7); x.globalAlpha = 1;
    if (it.r >= 2) { x.strokeStyle = col; x.lineWidth = 2; x.globalAlpha = .5 + Math.sin(G.t * 5) * .3; x.beginPath(); x.ellipse(sx, sy, 16 + Math.sin(G.t * 4) * 2, 8, 0, 0, TAU); x.stroke(); x.globalAlpha = 1; for (let i = 0; i < (it.r >= 3 ? 3 : 2); i++) { const a = G.t * 2 + i * 2.1, py = sy - ((G.t * 30 + i * 23) % h); x.fillStyle = col; x.globalAlpha = .8; x.beginPath(); x.arc(sx + Math.cos(a) * 7, py, 1.6, 0, TAU); x.fill(); } x.globalAlpha = 1; } }
  lootPillar(d, it, sx, sy, col); if (!d.fx1 && !it.g && it.r === 1) { d.fx1 = 1; lootSfx(1); }
  drawIcon(it, sx - 11, sy - 18 - b, 22);
}
// 아이템 그림: 바탕 그림 + 대표 옵션 색 물들이기 + 옵션 표시(작은 문양) + 등급·강화·축복 빛
const AFXV = { dmgp: ['#ff7a5a', 'fist'], str: ['#ff7a5a', 'fist'], mind: ['#ff7a5a', 'fist'], kb: ['#ffb04a', 'fist'], crit: ['#ffd23a', 'bolt'], aspd: ['#ffe08a', 'feather'], move: ['#9ee68a', 'feather'], agi: ['#9ee68a', 'feather'],
  hp: ['#ff6a7a', 'heart'], vit: ['#ff6a7a', 'heart'], lifek: ['#ff6a7a', 'heart'], ac: ['#b8c8d8', 'shield'], blk: ['#b8c8d8', 'shield'], res: ['#b8c8d8', 'shield'], thorn: ['#8ad06a', 'thorn'],
  wind: ['#7fd0f0', 'swirl'], wreg: ['#7fd0f0', 'swirl'], windk: ['#7fd0f0', 'swirl'], spi: ['#7fd0f0', 'swirl'], xp: ['#c9a8ff', 'star'], find: ['#ffd166', 'eye'], sk0: ['#ffcf7a', 'star'], sk1: ['#ffcf7a', 'star'], sk2: ['#ffcf7a', 'star'] };
const TINTC = {};
function tinted(k, col, a) { const key = k + col + a; if (TINTC[key]) return TINTC[key]; const m = ICM[k]; if (!m || !IM.icons) return null; const c = document.createElement('canvas'); c.width = m[2]; c.height = m[3]; const g = c.getContext('2d'); g.drawImage(IM.icons, m[0], m[1], m[2], m[3], 0, 0, m[2], m[3]); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, m[2], m[3]); return TINTC[key] = c; }
function mainAfx(it) { if (it.g || !it.id) return null; const L = it.u ? UNIQ.find(u => u.id === it.u).fx : it.set ? SETS[it.set].bonus[0][1] : it.af; if (!L || !L.length) return null; return L[0][0]; }
function emblem(g, kind, cx, cy, r, col) {
  g.save(); g.fillStyle = 'rgba(30,22,14,.82)'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.strokeStyle = col; g.lineWidth = Math.max(1, r * .16); g.stroke(); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; const q = r * .55;
  g.beginPath();
  if (kind === 'heart') { g.moveTo(cx, cy + q); g.bezierCurveTo(cx - q * 1.5, cy - q * .2, cx - q * .6, cy - q * 1.2, cx, cy - q * .4); g.bezierCurveTo(cx + q * .6, cy - q * 1.2, cx + q * 1.5, cy - q * .2, cx, cy + q); g.fill(); }
  else if (kind === 'bolt') { g.moveTo(cx + q * .3, cy - q); g.lineTo(cx - q * .5, cy + q * .1); g.lineTo(cx, cy + q * .1); g.lineTo(cx - q * .3, cy + q); g.lineTo(cx + q * .5, cy - q * .1); g.lineTo(cx, cy - q * .1); g.closePath(); g.fill(); }
  else if (kind === 'shield') { g.moveTo(cx, cy - q); g.lineTo(cx + q * .85, cy - q * .55); g.quadraticCurveTo(cx + q * .8, cy + q * .5, cx, cy + q); g.quadraticCurveTo(cx - q * .8, cy + q * .5, cx - q * .85, cy - q * .55); g.closePath(); g.fill(); }
  else if (kind === 'swirl') { g.lineWidth = r * .2; g.arc(cx, cy, q * .9, .3, 4.6); g.stroke(); g.beginPath(); g.arc(cx + q * .1, cy, q * .4, 3.4, 7.5); g.stroke(); }
  else if (kind === 'feather') { g.ellipse(cx, cy, q * .35, q, .7, 0, TAU); g.fill(); g.strokeStyle = 'rgba(30,22,14,.8)'; g.lineWidth = r * .1; g.beginPath(); g.moveTo(cx - q * .6, cy + q * .7); g.lineTo(cx + q * .5, cy - q * .6); g.stroke(); }
  else if (kind === 'fist') { g.moveTo(cx - q, cy + q * .2); g.lineTo(cx, cy - q); g.lineTo(cx + q, cy + q * .2); g.lineTo(cx + q * .4, cy + q * .2); g.lineTo(cx + q * .4, cy + q); g.lineTo(cx - q * .4, cy + q); g.lineTo(cx - q * .4, cy + q * .2); g.closePath(); g.fill(); }
  else if (kind === 'thorn') { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; g.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); g.lineTo(cx + Math.cos(a + .6) * q * .35, cy + Math.sin(a + .6) * q * .35); g.lineTo(cx + Math.cos(a - .6) * q * .35, cy + Math.sin(a - .6) * q * .35); } g.fill(); }
  else if (kind === 'eye') { g.ellipse(cx, cy, q, q * .55, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(30,22,14,.9)'; g.beginPath(); g.arc(cx, cy, q * .3, 0, TAU); g.fill(); }
  else { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rr2 = i % 2 ? q * .45 : q; g.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); } g.closePath(); g.fill(); }
  g.restore();
}
// 물건마다 따로 그린 그림(items.webp: 장비 종류·고유 장비·새 재료) → 없으면 예전 공용 그림
function itemPic(it) { if (!IM.items) return null; return ITM[it.g ? 'g_' + it.g : it.u && it.id && ITM['u_' + it.u] ? 'u_' + it.u : it.b] || null; }
function drawIcon(it, X, Y, s, g) { g = g || x; if (it.g && GOODS[it.g] && GOODS[it.g].rune) return drawRune(it, X, Y, s, g); const k = it.g ? GOODS[it.g].ic : BASE[it.b].ic, m = ICM[k], pic = itemPic(it);
  if (!pic && (!m || !IM.icons)) { g.fillStyle = itemColor(it); g.beginPath(); g.arc(X + s / 2, Y + s / 2, s * .32, 0, TAU); g.fill(); return; }
  const live = g === x && G, cx = X + s / 2, cy = Y + s / 2;
  if (!it.g) { // 뒤쪽 빛: 축복 금빛, 저주 보랏빛, 강화 +4 하늘빛 / +7 금빛, 이름난 이상 등급 빛
    const glow = it.st === -1 && it.id ? '#8a4ac8' : it.st === 1 ? '#ffe08a' : it.en >= 7 ? '#ffd166' : it.en >= 4 ? '#9fe4ff' : it.r >= 2 ? RAR[it.r].c : null;
    if (glow) { const p = live ? .75 + Math.sin(G.t * 4) * .25 : 1, gr = g.createRadialGradient(cx, cy, s * .1, cx, cy, s * .55); gr.addColorStop(0, glow); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = .55 * p; g.fillStyle = gr; g.fillRect(X - s * .05, Y - s * .05, s * 1.1, s * 1.1); g.globalAlpha = 1; } }
  const ma = mainAfx(it), v = ma && AFXV[ma], tc = v ? tinted(k, v[0], it.u ? .45 : it.r >= 2 ? .38 : .28) : null;
  if (pic) g.drawImage(IM.items, pic[0], pic[1], pic[2], pic[3], X, Y, s, s); else if (tc) g.drawImage(tc, X, Y, s, s); else g.drawImage(IM.icons, m[0], m[1], m[2], m[3], X, Y, s, s);
  if (it.g) return;
  if (v && s >= 20) emblem(g, v[1], X + s * .2, Y + s * .8, s * .21, v[0]);
  if (it.u && it.id) { g.fillStyle = '#ffe9b0'; for (let i = 0; i < 3; i++) { const a = (live ? G.t * 2 : 0) + i * 2.1; g.globalAlpha = .9; g.beginPath(); g.arc(cx + Math.cos(a) * s * .38, cy + Math.sin(a) * s * .38, s * .035, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  if (!it.id && s >= 20) { g.font = `900 ${s * .34}px system-ui`; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(30,22,14,.85)'; g.strokeText('?', X + s * .82, Y + s * .34); g.fillStyle = '#ffe08a'; g.fillText('?', X + s * .82, Y + s * .34); }
}
function drawProj(p) {
  const [sx, sy] = iso(p.x, p.y), Y = sy - 22;
  if (p.k === 'wind') { x.strokeStyle = 'rgba(230,248,255,.9)'; x.lineWidth = 2.2; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(sx, Y, 4 + i * 3, G.t * 12 + i, G.t * 12 + i + 2.2); x.stroke(); } }
  else if (p.k === 'bolt') { const [ex, ey] = iso(p.x - p.vx * .04, p.y - p.vy * .04); x.strokeStyle = '#fff6b0'; x.lineWidth = 3; x.shadowColor = '#ffe066'; x.shadowBlur = 10; x.beginPath(); x.moveTo(ex, ey - 22); x.lineTo(sx, Y); x.stroke(); x.shadowBlur = 0; }
  else if (p.k === 'arrow') { const [ex, ey] = iso(p.x - p.vx * .035, p.y - p.vy * .035); x.strokeStyle = '#6a4a2a'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(ex, ey - 22); x.lineTo(sx, Y); x.stroke(); x.fillStyle = '#e8eef4'; x.beginPath(); x.arc(sx, Y, 2.4, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(ex, ey - 22); x.lineTo(lerp(ex, sx, -1), lerp(ey, sy, -1) - 22); x.stroke(); }
  else if (p.k === 'twister') { for (let i = 0; i < 7; i++) { const r = 6 + i * 3.2, yy = sy - i * 7; x.strokeStyle = `rgba(225,242,252,${.85 - i * .08})`; x.lineWidth = 2.4; x.beginPath(); x.ellipse(sx + Math.sin(G.t * 9 + i) * 3, yy, r, r * .38, 0, G.t * 14 + i, G.t * 14 + i + 4.4); x.stroke(); } }
}
/* ---------- 힉스필드 그림 재료 (2026-12-06): 땅 무늬 8칸(ground.webp 4×2, 320px), 이펙트 10칸(vfx.webp 5×2, 256px, 검은 바탕 → 'lighter'로 겹침) ---------- */
const GPAT = {};
function groundPat(Wd) { const im = IM.ground; if (!im) return null; const c0 = Wd.ch >= 4 && CHX[Wd.ch] ? (CHX[Wd.ch].src || Wd.ch) : Wd.ch, i = c0 === 7 ? 0 : clamp(c0 - 1, 0, 6); /* r16: 7번째 땅 그림(흰 소용돌이 결)은 색을 입히면 탁한 소용돌이 얼룩 → 1장 풀 그림을 옥빛으로 */ if (GPAT[i]) return GPAT[i];
  const S = 320, c = document.createElement('canvas'); c.width = c.height = S * 2; const g = c.getContext('2d'); // 거울로 2×2 붙여 이음매 없앰
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { g.save(); g.translate(a ? S * 2 : 0, b ? S * 2 : 0); g.scale(a ? -1 : 1, b ? -1 : 1); g.drawImage(im, (i % 4) * S, Math.floor(i / 4) * S, S, S, 0, 0, S, S); g.restore(); }
  const p = x.createPattern(c, 'repeat'); if (p.setTransform) p.setTransform(new DOMMatrix().scale(.5, .25).rotate(45)); return GPAT[i] = p; }
const VFX_I = { slash: 0, vortex: 1, bolt: 2, burst: 3, ring: 4, smoke: 5, feather: 6, waves: 7, star: 8, leaves: 9 }, VTINT = {};
function vfxTex(n, col) { const im = IM.vfx; if (!im) return null; const i = VFX_I[n], S = 256; const key = n + (col || ''); if (VTINT[key]) return VTINT[key];
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.drawImage(im, (i % 5) * S, Math.floor(i / 5) * S, S, S, 0, 0, S, S);
  if (col) { g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .35; g.drawImage(im, (i % 5) * S, Math.floor(i / 5) * S, S, S, 0, 0, S, S); }
  return VTINT[key] = c; }
function vfx(n, sx, sy, w, h, rot, a, col) { const t = vfxTex(n, col); if (!t || a <= 0) return; a = lightW(sx, sy, Math.max(w, h), Math.min(1, a)); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.translate(sx, sy); if (rot) x.rotate(rot); x.drawImage(t, -w / 2, -h / 2, w, h); x.restore(); }
/* r16 '빌드 다 된 싸움은 화면이 하얗게 날아가 적이 흰 그림자만 남음': 더하기(lighter) 빛 예산.
   화면을 64px 칸으로 나눠 한 프레임 동안 칸마다 쌓인 빛을 센다. LB_CAP을 넘으면 뒤에 오는 빛은 옅게(0.2까지) — 모양은 남고 밝기만 덜 쌓임. 칸 값은 뒤에서 적 테두리 다시 그리기에도 씀 */
const LBUD = new Map(), LB_CAP = 1.25, LB_C = 64;
function lightAt(dx, dy, dr, a) { const i0 = Math.floor((dx - dr * .4) / LB_C), i1 = Math.floor((dx + dr * .4) / LB_C), j0 = Math.floor((dy - dr * .3) / LB_C), j1 = Math.floor((dy + dr * .3) / LB_C); let u = 0;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) u = Math.max(u, LBUD.get((i + 512) * 4096 + j + 512) || 0);
  const ra = a * Math.max(.2, 1 - u / LB_CAP), add = ra * (dr > LB_C * 2 ? .5 : 1); /* 큰 빛은 넓게 퍼져 한 칸에 덜 쌓임 */
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = (i + 512) * 4096 + j + 512; LBUD.set(k, (LBUD.get(k) || 0) + add); } return ra; }
function lightW(sx, sy, r, a) { if (a <= 0) return 0; const m = x.getTransform(); return lightAt(m.a * sx + m.c * sy + m.e, m.b * sx + m.d * sy + m.f, r * Math.hypot(m.a, m.b), a); }
function lightUsed(dx, dy) { return LBUD.get((Math.floor(dx / LB_C) + 512) * 4096 + Math.floor(dy / LB_C) + 512) || 0; }
const okCol = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : null;
// 속성 맞음 효과(12/6 힉스필드 16칸 움직임, vfxa.webp 4줄: 물리·불·번개·바람)
const EHIT_R = { phys: 0, fire: 1, bolt: 2, wind: 3 };
function drawFxTex(f, k, sx, sy) { // 코드 그림 위에 그림 재료를 겹쳐 빛을 더함
  const e = 1 - k, c = okCol(f.c);
  switch (f.k) {
    case 'ring': { const R = f.r * TW * .72 * (.4 + k * .6) * 2.3; x.save(); x.translate(sx, sy); x.scale(1, .5); vfx('ring', 0, 0, R, R, 0, e * .9, c); x.restore(); break; }
    case 'slash': { const [ex, ey] = iso(f.dx, f.dy), a0 = Math.atan2(ey, ex), R = f.len * 30 * 2.2, sw = f.s ? 1 : -1; x.save(); x.translate(sx, sy - 22); x.scale(sw, .62); vfx('slash', 0, 0, R, R, (sw > 0 ? a0 : Math.PI - a0) + .3 - k * .6, e * (f.heavy ? 1 : .85), c); x.restore(); break; }
    case 'thrust': { const [ex, ey] = iso(f.x + f.dx * f.len, f.y + f.dy * f.len); vfx('star', ex, ey - 20, 46 * e + 10, 46 * e + 10, k * 2, e); break; }
    case 'gust': { const [ex, ey] = iso(f.dx, f.dy); vfx('vortex', sx + ex * .6, sy - 14 + ey * .6, f.r * 60 * (.5 + k), f.r * 30 * (.5 + k), k * 3, e * .8); break; }
    case 'bash': vfx('burst', sx, sy - 16, 70 * (.4 + k), 50 * (.4 + k), 0, e * .6); break;
    case 'zap': { const [ex, ey] = iso(f.x2, f.y2), d = Math.hypot(ex - sx, ey - sy); vfx('bolt', (sx + ex) / 2, (sy + ey) / 2 - 22, Math.max(30, d * .5), Math.max(40, d * 1.05), Math.atan2(ey - sy, ex - sx) - Math.PI / 2, e, c); break; }
    case 'pop': vfx('star', sx, sy - 20, 30 * (.5 + k), 30 * (.5 + k), k, e * .9, c); break;
    case 'aura': vfx('leaves', sx, sy - 18 - k * 20, 54, 40, G.t * 2, e * .7, c); break;
    case 'lvl': vfx('ring', sx, sy - 10, 110 * (.3 + k), 55 * (.3 + k), 0, e, '#ffd166'); vfx('star', sx, sy - 40 - k * 30, 70, 70, k, e); break;
    case 'hit': vfx('star', sx, sy - f.z, (f.big ? 70 : 44) * (.5 + k * .6), (f.big ? 70 : 44) * (.5 + k * .6), k * 1.5, e * .9); break;
    case 'bellw': case 'wave': vfx('waves', sx, sy - 22, 90 * (.5 + k * .8), 60 * (.5 + k * .8), 0, e * .8, c); break;
    case 'feather': vfx('feather', sx, sy - 24 - k * 16, 34, 34, Math.sin(G.t * 3) * .4, e); break;
    case 'crack': vfx('smoke', sx, sy - 6, 130 * (.5 + k * .6), 60 * (.5 + k * .6), 0, e * .45); break;
    case 'kill': { const z = sy - (f.z || 20), b = f.s || 1; vfx('smoke', sx, z + 6, 60 * b * (.6 + k), 46 * b * (.6 + k), 0, e * .4); vfx('star', sx, z, 60 * b * e, 60 * b * e, k, e); break; }
    case 'ehit': { const im = IM.vfxa; if (!im) break; const r = EHIT_R[f.e] || 0, fr = Math.min(15, Math.floor(k * 16)), S = 160, w = (f.big ? 150 : 96) * (f.e === 'bolt' ? 1.1 : 1); const ea = lightW(sx, sy - w * .12 - (f.z || 0), w, .92); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = ea; x.drawImage(im, fr * S, r * S, S, S, sx - w / 2, sy - w * .62 - (f.z || 0), w, w); x.restore(); break; }
    case 'glyph': vfx('vortex', sx, sy, 70 * (.6 + k * .5), 35 * (.6 + k * .5), -k * 4, e * .75, c); break;
  } }
function drawFx(f) {
  if (f.t < 0) return; const k = f.t / f.life, [sx, sy] = iso(f.x, f.y); drawFxTex(f, k, sx, sy);
  if (f.k === 'ring') { x.strokeStyle = f.c; x.globalAlpha = 1 - k; x.lineWidth = 3; x.beginPath(); x.ellipse(sx, sy, f.r * TW / 2 * 1.41 * (.4 + k * .6), f.r * TH / 2 * 1.41 * (.4 + k * .6), 0, 0, TAU); x.stroke(); x.globalAlpha = 1; }
  else if (f.k === 'thrust') { const [ex, ey] = iso(f.x + f.dx * f.len, f.y + f.dy * f.len); x.strokeStyle = `rgba(255,250,235,${1 - k})`; x.lineWidth = 4 * (1 - k) + 1; x.beginPath(); x.moveTo(sx, sy - 20); x.lineTo(ex, ey - 20); x.stroke(); }
  else if (f.k === 'gust' || f.k === 'bash') { const a0 = Math.atan2(...(() => { const [ax, ay] = iso(f.dx, f.dy); return [ay, ax]; })()); x.strokeStyle = f.k === 'gust' ? `rgba(230,246,255,${.9 - k})` : `rgba(255,220,150,${.9 - k})`; x.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) { const a = a0 + (i / 5 - .5) * f.arc, r = f.r * 32 * (.4 + k * .7); x.beginPath(); x.ellipse(sx, sy - 14, r, r * .5, 0, a - .15, a + .15); x.stroke(); } }
  else if (f.k === 'zap') { const [ex, ey] = iso(f.x2, f.y2); x.strokeStyle = f.c || `rgba(255,246,170,${1 - k})`; x.globalAlpha = f.c ? 1 - k : 1; x.lineWidth = 2.5; x.shadowColor = f.c || '#ffe066'; x.shadowBlur = 8; x.beginPath(); x.moveTo(sx, sy - 22); for (let i = 1; i < 6; i++) { const t = i / 6; x.lineTo(lerp(sx, ex, t) + rnd(-6, 6), lerp(sy, ey, t) - 22 + rnd(-6, 6)); } x.lineTo(ex, ey - 22); x.stroke(); x.shadowBlur = 0; x.globalAlpha = 1; }
  else if (f.k === 'pop') { x.fillStyle = f.c; x.globalAlpha = 1 - k; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; x.beginPath(); x.arc(sx + Math.cos(a) * k * 14, sy - 20 + Math.sin(a) * k * 9, 2.4 * (1 - k) + .5, 0, TAU); x.fill(); } x.globalAlpha = 1; }
  else if (f.k === 'aura') { x.strokeStyle = f.c; x.globalAlpha = 1 - k; x.lineWidth = 2; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(sx, sy - k * 30 - i * 8, 16 - i * 3, 7 - i, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1; }
  else if (f.k === 'lvl') { x.strokeStyle = '#ffd166'; x.globalAlpha = 1 - k; x.lineWidth = 3; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(sx, sy - k * 50 - i * 12, 20 + i * 4, 9 + i * 2, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1; }
  else if (f.k === 'hit') { const Y = sy - f.z, r = (f.big ? 36 : 24) * (.3 + k * .9), lk = lightW(sx, Y, f.big ? 68 : 44, (1 - k) * .8); x.globalCompositeOperation = 'lighter'; { const gl = x.createRadialGradient(sx, Y, 0, sx, Y, f.big ? 34 : 22); gl.addColorStop(0, f.c); gl.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = lk; x.fillStyle = gl; x.fillRect(sx - 40, Y - 40, 80, 80); } x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1 - k; x.strokeStyle = f.c; x.lineWidth = (f.big ? 4 : 2.6) * (1 - k) + .5; x.beginPath(); x.ellipse(sx, Y, r, r * .6, 0, 0, TAU); x.stroke();
    x.fillStyle = '#fff'; x.globalAlpha = (1 - k) * .95 * Math.min(1, .25 + lk / Math.max(.01, (1 - k) * .8)); x.beginPath(); const rs = (f.big ? 20 : 13) * (1 - k * .8); /* r16: 붐비는 곳에선 흰 별도 옅게 */ for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, rr2 = i % 2 ? rs * .35 : rs; x.lineTo(sx + Math.cos(a) * rr2 * 1.4, Y + Math.sin(a) * rr2); } x.closePath(); x.fill(); x.globalAlpha = 1; }
  else if (f.k === 'slash') { const [ex, ey] = iso(f.dx, f.dy), a0 = Math.atan2(ey, ex), R = f.len * 30, sw = f.s ? 1 : -1; x.save(); x.translate(sx, sy - 22); x.scale(1, .62);
    const a1 = a0 - 1.1 * sw + 2.2 * sw * Math.min(1, k * 2.4); x.globalAlpha = 1 - k; const gr = x.createLinearGradient(-R, 0, R, 0); x.strokeStyle = f.c || 'rgba(255,248,225,.95)'; x.lineCap = 'round'; if (f.c) { x.shadowColor = f.c; x.shadowBlur = 8; }
    for (let i = 0; i < 6; i++) { x.lineWidth = (7 - i) * (f.heavy ? 1.6 : 1) * (1 - k) + .5; x.globalAlpha = (1 - k) * (1 - i * .14); x.beginPath(); x.arc(0, 0, R * (.82 + i * .03), a1 - .12 * sw * (i + 1), a1 - .12 * sw * i, sw < 0); x.stroke(); }
    x.shadowBlur = 0; if (f.c) { x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1.6 * (1 - k); x.globalAlpha = 1 - k; x.beginPath(); x.arc(0, 0, R * .86, a1 - .5 * sw, a1, sw < 0); x.stroke(); }
    x.restore(); x.globalAlpha = 1; }
  else if (drawJuiceFx(f, k, sx, sy)) return;
  else if (drawEnemyFx(f, k, sx, sy)) return;
  else if (drawClsFx(f, k, sx, sy)) return;
  else if (f.k === 'sail') { x.fillStyle = `rgba(240,248,255,${.5 * (1 - k)})`; x.beginPath(); x.ellipse(sx, sy - 18, 16 + k * 10, 8, 0, 0, TAU); x.fill(); }
}
function drawParts() {
  for (const p of G.parts) { if (p.t < 0) continue; const [sx, sy] = iso(p.x, p.y), k = p.t / p.life, Y = sy - p.z; x.globalAlpha = Math.min(1, (1 - k) * 1.6);
    if (p.k === 'spark') { const [vx, vy] = iso(p.vx, p.vy); const l = .05; x.strokeStyle = p.c; x.lineWidth = p.s; x.lineCap = 'round'; x.beginPath(); x.moveTo(sx, Y); x.lineTo(sx - vx * l, Y - vy * l + p.vz * l * .5); x.stroke(); }
    else if (p.k === 'puff' || p.k === 'dust') { x.fillStyle = p.c; x.beginPath(); x.arc(sx, Y, p.s * (p.k === 'dust' ? .6 + k : 1 - k * .3), 0, TAU); x.fill(); }
    else { x.save(); x.translate(sx, Y); x.rotate(p.rot + p.t * 8); x.fillStyle = p.c; x.beginPath(); if (p.k === 'leaf') x.ellipse(0, 0, p.s, p.s * .4, 0, 0, TAU); else { x.moveTo(-p.s * .6, -p.s * .4); x.lineTo(p.s * .7, -p.s * .2); x.lineTo(p.s * .1, p.s * .6); x.closePath(); } x.fill(); x.restore(); } }
  x.globalAlpha = 1;
}
function drawVortex(a) { const [ax, ay] = iso(a.x, a.y), k = a.t / a.life, al = Math.min(1, a.t * 4, (a.life - a.t) * 6); vfx('vortex', ax, ay - 20, a.r * 100, a.r * 50, -G.t * 5, al * .75);
  x.globalAlpha = al * .35; x.fillStyle = '#cfeaff'; x.beginPath(); x.ellipse(ax, ay, a.r * 45, a.r * 22, 0, 0, TAU); x.fill();
  for (let i = 0; i < 9; i++) { const rr2 = a.r * (1 - i / 10) * 45, y2 = ay - i * 9; x.globalAlpha = al * (.85 - i * .05); x.strokeStyle = i % 2 ? '#ffffff' : '#9fe4ff'; x.lineWidth = 3.2 - i * .2; x.beginPath(); x.ellipse(ax + Math.sin(G.t * 6 + i) * 4, y2, rr2 * (.35 + i * .02 + .65 * (1 - k * .3)), rr2 * .42, 0, G.t * (9 + i) + i, G.t * (9 + i) + i + 3.6); x.stroke(); }
  x.globalAlpha = 1; }
function questMark(k) { const P = G.P; for (const id in QUESTS) { const Q = QUESTS[id]; if (Q.from !== k || qCh(id) !== G.Wd.ch) continue; const q = P.q[id]; if (q && q.s === 2) return '?'; if (!q && qAvail(id)) return '!'; } return ''; }
function qAvail(id) { const q = G.P.q; if (qCh(id) === 2) return qAvail2(id); if (qCh(id) === 3) return qAvail3(id); if (qCh(id) >= 4) return qAvailX(id); if (G.Wd.ch !== 1) return false; if (id === 'q1') return true; if (id === 'q2') return true; if (id === 'q4') return true; if (id === 'q3') return q.q1 && q.q1.s === 3; if (id === 'q5') return q.q3 && q.q3.s === 3; if (id === 'q6') return !!G.P.flags.bridge2 && q.q2 && q.q2.s === 3; if (id === 'q7') return q.q5 && q.q5.s === 3; return false; }

/* ---------- 화면 위 정보(HUD) ---------- */
let BTN = [];
function hud() {
  if (G.noHud) return;
  const { cw, ch } = lay, P = G.P, touch = TOUCH.on; BTN = [];
  const s = hudS(cw, ch), k = hudK(cw, ch); /* r23a: PC는 큰 화면에서 같이 커짐(4zv-pc.js) */
  // 생명이 30% 밑이면 화면 가장자리가 붉게 뛴다 (2026-12-05)
  if (P.hp > 0 && P.hp / P.mhp < .3) { const k = (.3 - P.hp / P.mhp) / .3, pu = .35 + .25 * Math.sin(G.t * 7), g = x.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * .35, cw / 2, ch / 2, Math.max(cw, ch) * .7); g.addColorStop(0, 'rgba(200,30,20,0)'); g.addColorStop(1, `rgba(200,30,20,${(.25 + .35 * k) * pu * 1.6})`); x.fillStyle = g; x.fillRect(0, 0, cw, ch); }
  // 생명·바람·레벨(12/7 BK '인터페이스 사진처럼, 다른 게임과 다르게'): 섬 그릇·바람개비 — 5j-hud2.js
  if (!touch) pcPlank(cw, ch, s); const bandL0 = hudStat(cw, ch, s, touch);
  // 보스 체력
  const boss = r27Up() || G.ci && G.ci.who === 'bi' /* r28 보스 이름 두 번(위 띠 + 등장 카드): 카드 동안은 카드만 */ ? null : G.mobs.find(m => m.D.boss && !m.dead && m.st !== 'idle') || G.mobs.find(m => m.D.mini && !m.dead && m.st !== 'idle' && hyp(m.x - G.P.x, m.y - G.P.y) < 10); // 위쪽 가운데 띠(왼쪽 상태창과 오른쪽 메뉴·작은 지도 사이, 메뉴 줄 아래): 보스 체력·알림이 버튼을 가리지 않게 (2026-12-05)
  const bandL = bandL0 + 16, bandR = cw - SAFE_R() - 10 - 112 * s - 10, bandC = (bandL + bandR) / 2, bandW = Math.max(160, bandR - bandL); let bandY = 8 + zhMB(s) + 6;
  if (boss) { const w = Math.min(420 * k, bandW - 12); G.bossBandR = [bandC - w / 2 - 60 * k, bandY + 34 * k, bandC + w / 2 + 12 * k]; /* r16: 보스·날아가는 적 그림은 이 띠 칸에 안 그림(drawMob) */ x.fillStyle = 'rgba(30,24,18,.7)'; rr(bandC - w / 2 - 6 * k, bandY, w + 12 * k, 30 * k, 8 * k); x.fill(); x.font = `800 ${12 * k}px system-ui`; x.textAlign = 'center'; x.fillStyle = '#ffe4c8'; x.fillText(boss.D.n, bandC, bandY + 13 * k); x.fillStyle = '#3a2a20'; x.fillRect(bandC - w / 2, bandY + 18 * k, w, 7 * k); x.fillStyle = boss.D.mini ? '#b06ae8' : '#e8604e'; x.fillRect(bandC - w / 2, bandY + 18 * k, w * boss.hp / boss.mhp, 7 * k);
    { const fi = ciImg(boss.D.spr); if (fi) { const r = 21 * k, fx = bandC - w / 2 - 6 * k - r - 4 * k, fy = bandY + 15 * k; x.save(); x.beginPath(); x.arc(fx, fy, r, 0, TAU); x.fillStyle = 'rgba(30,24,18,.75)'; x.fill(); x.clip(); const fb = ciFace(fi, boss.D.spr); x.drawImage(fi, fb[0], fb[1], fb[2], fb[2], fx - r, fy - r, r * 2, r * 2); x.restore(); x.strokeStyle = boss.D.mini ? '#b06ae8' : '#e8604e'; x.lineWidth = 2.5; x.beginPath(); x.arc(fx, fy, r, 0, TAU); x.stroke(); } } // 보스 얼굴(컷인 일러스트) (2026-12-06)
    bandY += 36 * k; } else G.bossBandR = null;
  if (!boss && !r27Up()) /* r27: 창이 열려 있으면 위 띠를 안 그림(창 뒤에 반쯤 잘려 보였음) */ { const tm = hudTarget(); if (tm) { pennant(bandC, bandY, Math.min(300 * k, bandW - 30), tm, k); bandY += 36 * k; } }
  // 메시지
  x.textAlign = 'center'; for (const m of G.msg) { if (TOSS.hud || G.ci && G.ci.who === 'bi' || r27Up()) continue; /* 보스 카드 동안 알림 숨김(흐린 글씨가 카드 뒤에 비치지 않게) */ /* r15: 날리기 큰 글씨 동안 다른 알림은 아예 안 그림(흐린 글씨가 겹쳐 보이지 않게) */ const a = Math.min(1, (4.5 - m.t) * 4, m.t * 6 + .2); x.globalAlpha = a; /* 사라질 땐 0.25초 만에 */ x.font = `700 ${12.5 * s}px system-ui`;
    const dy = (1 - Math.min(1, m.t * 6)) * -6, h = msgDraw(m, bandC, bandY + dy, bandW - 20, s); bandY += h + 4; x.globalAlpha = 1; }
  G.hudBandY = bandY; goalArrow(cw, ch, s); lootArrow(cw, ch, s); ribbons(cw, ch, s);
  minimap(cw - 10 - SAFE_R(), 10, s);
  // 퀘스트 알림
  questTracker(cw - 22 - SAFE_R(), 10 + 112 * s + 8, s); /* 12/9 r44 "하루 의뢰 1/3"이 화면 끝에서 잘림 */
  // 아래: 기술·물약·피하기·메뉴
  const bsz = touch ? Math.max(48, 54 * s) : 44 * s, gap = 6 * s; /* r1fix: 휴대폰 기술 48px 이상 */
  if (touch) {
    const A0 = bsz * 1.6, cx = cw - SAFE_R() - 16 - A0 / 2, cy = ch - 14 - A0 / 2, rho = A0 / 2 + bsz * 1.4; /* r1fix: 48px 기술 칸끼리 안 겹치게 둘레·간격을 조금 넓힘 */
    btn('atk', cx - A0 / 2, cy - A0 / 2, A0, '', '공격');
    [180, 215, 250, 284].forEach((deg, i) => { const a = deg * Math.PI / 180, z = P.slots[i] === 'ult' ? bsz * 1.12 : bsz; skillBtn(i, P.slots[i], cx + Math.cos(a) * (rho + (z - bsz) * .5) - z / 2, cy + Math.sin(a) * (rho + (z - bsz) * .5) - z / 2, z); });
    const sm = Math.max(44, bsz * .86), sd = Math.max(56, sm), lx = cx - rho - bsz * .6 - sd - 14; /* r1fix: 구르기(돛) 56px · 물약 44px 이상 */
    btn('dodge', lx, ch - 14 - sd, sd, '', '돛'); btn('pot', lx - sm - 10, ch - 14 - sm, sm, '', '차 ' + count('pot')); btn('wpot', lx - sm * 2 - 20, ch - 14 - sm, sm, '', '사탕 ' + count('wpot'));
    // 왼쪽 막대(가상 패드): 안 누를 때도 자리를 흐리게 보여 줌
    const p = TOUCH.pad, px0 = p ? p.x0 : SAFE_L() + 96, py0 = p ? p.y0 : ch - 96; x.globalAlpha = p ? 1 : .55; x.fillStyle = 'rgba(30,24,18,.25)'; x.beginPath(); x.arc(px0, py0, 52, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 2; x.stroke();
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(px0 + (p ? p.dx * 44 : 0), py0 + (p ? p.dy * 44 : 0), 22, 0, TAU); x.fill(); if (!p) { x.font = `700 ${11 * s}px system-ui`; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText('이동', px0, py0 + 70); } x.globalAlpha = 1;
  } else pcBar(cw, ch, s); /* r23a PC 기술 줄: 네모 칸·키캡·설명 칸(4zv-pc.js) */
  // 메뉴 버튼(위 오른쪽, 지도 왼쪽)
  const mb = zhMB(s), mw = mb * (touch ? 1.35 : 1.6), my = 8, MN = [['inv', '가방', 'I'], ['char', '캐릭터', 'C'], ['skill', '기술', 'S'], ['map', '지도', 'M'], ['menu', '≡', '']], mx = cw - SAFE_R() - 10 - 112 * s - 8 - (mw + 4) * 4 - mb - 4;
  let X = mx; MN.forEach(([k, l, key]) => { const w = k === 'menu' ? mb : mw; rpgPlate(X, my, w, mb, 7, PANEL === k); x.fillStyle = (k === 'char' && P.pts && !SHOT) || (k === 'skill' && !SHOT && (P.skp || P.shd && P.shd.length && P.board.includes(null) && P.lv >= BOARD_LV)) ? '#ffd166' : '#fff'; const fz = (l.length > 1 ? (touch ? 11.5 : 10.5) : 16) * s; x.font = `700 ${fz}px system-ui`; { const tw = x.measureText(l).width, lim = w - 9 * s; if (tw > lim) x.font = `700 ${fz * lim / tw}px system-ui`; } /* r22: 영어 'Character'가 단추 테 밖으로 넘쳐 잘려 보임 → 단추 폭에 맞춰 줄임 */ x.textAlign = 'center'; x.fillText(l, X + w / 2, my + mb / 2 + (key && !touch ? 1 : 4) * s);
    if (key && !touch) { x.font = `800 ${8.5 * s}px system-ui`; x.fillStyle = '#ffd166'; x.fillText(keyName(optKeyOf(k)), X + w / 2, my + mb - 4 * s); } /* r23a: 설정에서 바꾼 키 */ if ((k === 'char' && P.pts && !SHOT) || (k === 'skill' && !SHOT && (P.skp || P.shd && P.shd.length && P.board.includes(null) && P.lv >= BOARD_LV))) { x.fillStyle = '#ff6a5a'; x.beginPath(); x.arc(X + w - 3, my + 3, 4, 0, TAU); x.fill(); }
    BTN.push({ k, x: X, y: my, w, h: mb }); X += w + 4; });
  // 상호작용
  if (G.near) { x.font = `800 ${(touch ? 14 : 12.5) * s}px system-ui`; const t = (touch ? '' : 'F  ') + G.near.label, hh = touch ? Math.max(44, 38 * s) : 28 * s, w = x.measureText(t).width + 30, X2 = cw / 2 - w / 2, Y = touch ? ch - 14 - Math.max(56, 54 * s * .86) - 10 - hh : ch - 116 * s - hh / 2; /* r1fix: 휴대폰은 44px, 아래 물약·돛 줄 위로 */ x.globalAlpha = TOSS.hud ? 0 : 1; /* r15: 날리기 큰 글씨 동안 숨김 */ x.fillStyle = 'rgba(255,240,200,.95)'; rr(X2, Y, w, hh, hh / 2); x.fill(); x.strokeStyle = '#c8a06a'; x.lineWidth = 2; x.stroke(); x.fillStyle = '#3a2a10'; x.textAlign = 'center'; x.fillText(t, cw / 2, Y + hh * .66); x.globalAlpha = 1; BTN.push({ k: 'use', x: X2, y: Y, w, h: hh }); }
}
const SAFE_L = () => 0, SAFE_R = () => 0;
function bar(X, Y, w, h, f, c1, c2, label, s) { x.fillStyle = 'rgba(0,0,0,.4)'; rr(X, Y, w, h, h / 2); x.fill(); const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, c2); g.addColorStop(1, c1); x.fillStyle = g; if (f > 0) { rr(X, Y, Math.max(h, w * clamp(f, 0, 1)), h, h / 2); x.fill(); } x.font = `800 ${Math.max(9.5, h * .86)}px system-ui`; x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 2.5; x.strokeText(label, X + w / 2, Y + h * .82); x.fillStyle = '#fff'; x.fillText(label, X + w / 2, Y + h * .82); }
function btn(k, X, Y, sz, key, label) { rpgRing(X + sz / 2, Y + sz / 2, sz / 2);
  const P = G.P; if (k === 'dodge' && P.dcd > 0) { x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.moveTo(X + sz / 2, Y + sz / 2); x.arc(X + sz / 2, Y + sz / 2, sz / 2, -Math.PI / 2, -Math.PI / 2 + TAU * P.dcd / P.sail[1]); x.fill(); }
  if (k === 'atk') { const ic = { warden: 'spear', windcaller: 'staff', drifter: 'sword', trapper: 'xbow', ringer: 'hammer' }[P.cls]; if (ICM[ic]) x.drawImage(IM.icons, ...ICM[ic], X + sz * .2, Y + sz * .2, sz * .6, sz * .6); }
  if (k === 'pot' || k === 'wpot') { const m = ICM[k]; if (m) x.drawImage(IM.icons, ...m, X + sz * .22, Y + sz * .12, sz * .56, sz * .56); }
  if (k === 'dodge') r27DodgeDraw(X, Y, sz, 1); /* r27: 임시 돛 그림 → 코드 그림(4zz2-r27.js) */
  x.font = `700 ${Math.max(9, sz * .2)}px system-ui`; x.textAlign = 'center'; x.fillStyle = '#fff'; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 2.5; if (label) { x.strokeText(label, X + sz / 2, Y + sz * .9); x.fillText(label, X + sz / 2, Y + sz * .9); }
  if (key) { x.fillStyle = '#ffd166'; x.fillText(key, X + sz * .18, Y + sz * .26); }
  BTN.push({ k, x: X, y: Y, w: sz, h: sz });
}
const SKC = { ult: '#fff3c0',  pierce: '#ffe9c0', sweep: '#ffd59a', bash: '#ffd27a', hold: '#f2c26a', shout: '#ffb48a', flag: '#b6f0a0', gust: '#dff4ff', twister: '#c8ecff', bolt: '#fff3a0', chain: '#ffe066', cloud: '#f4f8ff', mist: '#d8e6f0', slash3: '#ffe0d6', whirl: '#ffd0c0', dashcut: '#fff0e8', parry: '#ffe8c0', mark: '#ff9a8a', shadow: '#e0c8ff', pshot: '#f4e8c8', rain: '#e8d8b0', trap: '#e8e0d0', net: '#f0e4c0', roll: '#d8f0b0', hawk: '#f0d0a0', toll: '#ffe0a0', wave: '#ffe8b8', echo: '#e0d0ff', resound: '#e8d8ff', clang: '#ffffff', dome: '#ffd890', thspear: '#fff3a0', shsurf: '#ffd27a', rampart: '#dff4ff', updraft: '#ffffff', orbs: '#ffe066', cloudstep: '#f4f8ff', upcut: '#ffe0d6', kick: '#ffd0c0', tether: '#d8b8ff', hook: '#f0e0b0', spring: '#d8f0a0', lure: '#ffb8a0', pullbell: '#e0d0ff', eleap: '#e8d8ff', stake: '#f0f0ff' };
function skillBtn(i, id, X, Y, sz, key) {
  const P = G.P, ult = id === 'ult'; if (!id && !(i === 3 && P.lv < ULT[P.cls].req)) return; rpgPlate(X - 2, Y - 2, sz + 4, sz + 4, sz * .24, ult); // 빈 칸은 숨김(예전: x.fillStyle = 'rgba(30,24,18,.6)'; rr(X, Y, sz, sz, sz * .22); x.fill(); x.strokeStyle = ult ? '#ffcf7a' : 'rgba(255,240,210,.45)'; x.lineWidth = ult ? 2.5 : 1.5; x.stroke())
  if (id) { const s = id === 'ult' ? ULT[P.cls] : skFind(P, id); if (!s) return; drawSkillIcon(x, s, X, Y, sz, P.cls); const cd = P.cds[id] || 0;
    const CDF = (G.P.cdx && G.P.cdx[s.id]) || s.cd; if (cd > 0) { x.fillStyle = 'rgba(0,0,0,.55)'; rr(X, Y + sz * (1 - cd / CDF), sz, sz * cd / CDF, sz * .2); x.fill(); if (cd > .9) { x.font = `800 ${sz * .32}px system-ui`; x.textAlign = 'center'; x.fillStyle = '#fff'; x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 3; x.strokeText(Math.ceil(cd), X + sz / 2, Y + sz * .62); x.fillText(Math.ceil(cd), X + sz / 2, Y + sz * .62); } }
    else if (ult) { x.globalAlpha = .4 + Math.sin(G.t * 5) * .3; x.strokeStyle = '#fff3c0'; x.lineWidth = 2; rr(X - 2, Y - 2, sz + 4, sz + 4, sz * .24); x.stroke(); x.globalAlpha = 1; }
    if (P.wind < s.cost) { x.fillStyle = 'rgba(20,60,120,.4)'; rr(X, Y, sz, sz, sz * .22); x.fill(); } }
  else if (i === 3 && P.lv < ULT[P.cls].req) { x.font = `700 ${sz * .2}px system-ui`; x.textAlign = 'center'; x.fillStyle = 'rgba(255,220,160,.7)'; x.fillText('궁극', X + sz / 2, Y + sz * .5); x.fillText(lvT(ULT[P.cls].req), X + sz / 2, Y + sz * .74); }
  if (key) { x.font = `700 ${sz * .24}px system-ui`; x.textAlign = 'left'; x.fillStyle = '#ffd166'; x.fillText(key, X + 4, Y + sz * .28); }
  BTN.push({ k: 's' + i, x: X, y: Y, w: sz, h: sz });
}
// 기술 그림: 갈래 색 바탕 + 동작 그림(코드)
const SKI_ROW = ['warden', 'windcaller', 'drifter', 'trapper', 'ringer'];
function drawSkillIcon(g, s, X, Y, sz, cls) {
  { if (s.dual) cls = s.dual; const r0 = SKI_ROW.indexOf(cls), c0 = s.id === 'ult' ? 6 : SKILLS[cls] ? SKILLS[cls].slice(0, 6).findIndex(q => q.id === s.id) : -1; /* 셋째 기술은 그림 칸이 없어 아래 선 그림 */ // 그림 아이콘(힉스필드, 2026-12-06): 받기 전엔 아래 선 그림
    if (IM.skicons && r0 >= 0 && c0 >= 0) { g.save(); g.beginPath(); rrp(g, X + 2, Y + 2, sz - 4, sz - 4, sz * .18); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(IM.skicons, c0 * 128, r0 * 128, 128, 128, X + 2, Y + 2, sz - 4, sz - 4); g.restore(); return; } }
  const col = [['#3a6a8a', '#7aa0b8'], ['#8a6a3a', '#c8a26a'], ['#6a4a7a', '#a88ac0'], ['#8a4a1a', '#f0b04a']][s.br], gr = g.createLinearGradient(X, Y, X + sz, Y + sz); gr.addColorStop(0, col[1]); gr.addColorStop(1, col[0]);
  g.save(); g.beginPath(); rrp(g, X + 3, Y + 3, sz - 6, sz - 6, sz * .18); g.fillStyle = gr; g.fill(); g.clip(); const c = SKC[s.id] || '#fff', cx = X + sz / 2, cy = Y + sz / 2, r = sz * .3;
  g.strokeStyle = c; g.fillStyle = c; g.lineWidth = sz * .07; g.lineCap = 'round';
  const L = (a, b, c2, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); };
  if (S3K.has(s.id)) { s3Icon(g, s.id, cx, cy, r, L); g.restore(); return; }
  switch (s.id) {
    case 'pierce': L(cx - r, cy + r, cx + r, cy - r); g.beginPath(); g.moveTo(cx + r * 1.2, cy - r * 1.2); g.lineTo(cx + r * .55, cy - r * .9); g.lineTo(cx + r * .9, cy - r * .55); g.fill(); L(cx - r * .9, cy - r * .1, cx + r * .1, cy - r * 1.1); break;
    case 'sweep': g.beginPath(); g.arc(cx, cy, r, .3, TAU - .6); g.stroke(); g.beginPath(); g.moveTo(cx + r * .9, cy - r * .7); g.lineTo(cx + r * 1.2, cy - r * .1); g.lineTo(cx + r * .5, cy - r * .3); g.fill(); break;
    case 'bash': g.beginPath(); g.arc(cx - r * .2, cy, r * .8, 0, TAU); g.fill(); g.fillStyle = col[0]; g.beginPath(); g.arc(cx - r * .2, cy, r * .3, 0, TAU); g.fill(); g.strokeStyle = c; for (let i = 0; i < 3; i++) L(cx + r * .8, cy - r * .6 + i * r * .6, cx + r * 1.3, cy - r * .7 + i * r * .7); break;
    case 'hold': g.beginPath(); g.moveTo(cx, cy - r * 1.1); g.lineTo(cx + r, cy - r * .5); g.quadraticCurveTo(cx + r, cy + r * .6, cx, cy + r * 1.1); g.quadraticCurveTo(cx - r, cy + r * .6, cx - r, cy - r * .5); g.closePath(); g.fill(); break;
    case 'shout': for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(cx - r * .6, cy, r * (.5 + i * .4), -.7, .7); g.stroke(); } break;
    case 'flag': L(cx - r * .5, cy + r * 1.1, cx - r * .5, cy - r * 1.1); g.beginPath(); g.moveTo(cx - r * .5, cy - r * 1.1); g.quadraticCurveTo(cx + r * .3, cy - r * 1.3, cx + r, cy - r * .7); g.lineTo(cx - r * .5, cy - r * .2); g.fill(); break;
    case 'gust': for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx - r, cy - r * .6 + i * r * .6); g.quadraticCurveTo(cx + r * .4, cy - r * .9 + i * r * .6, cx + r, cy - r * .4 + i * r * .55); g.stroke(); } break;
    case 'twister': for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(cx + (i % 2 ? 2 : -2), cy - r + i * r * .6, r * (1 - i * .2), r * .28, 0, 0, TAU); g.stroke(); } break;
    case 'bolt': case 'chain': g.beginPath(); g.moveTo(cx + r * .3, cy - r * 1.2); g.lineTo(cx - r * .6, cy + r * .1); g.lineTo(cx, cy + r * .1); g.lineTo(cx - r * .3, cy + r * 1.2); g.lineTo(cx + r * .7, cy - r * .2); g.lineTo(cx + r * .1, cy - r * .2); g.closePath(); g.fill(); if (s.id === 'chain') { g.beginPath(); g.arc(cx + r * .9, cy + r * .8, r * .25, 0, TAU); g.arc(cx - r * .9, cy - r * .8, r * .25, 0, TAU); g.fill(); } break;
    case 'ult': if (cls === 'warden') { L(cx, cy - r * 1.3, cx, cy + r * .5); g.beginPath(); g.moveTo(cx, cy + r * .9); g.lineTo(cx - r * .3, cy + r * .3); g.lineTo(cx + r * .3, cy + r * .3); g.fill(); for (let i = 0; i < 5; i++) { const a = Math.PI * (.1 + i * .2); L(cx + Math.cos(a) * r * .7, cy + r * .9 + Math.sin(a) * r * .1 - r * .15, cx + Math.cos(a) * r * 1.3, cy + r * .9 + Math.sin(a) * r * .35 - r * .15); } }
      else if (cls === 'windcaller') { for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(cx, cy, r * (.3 + i * .25), i, i + 4.2); g.stroke(); } } else clsIcon(g, s, cx, cy, r, c, L, col, cls); break;
    default: clsIcon(g, s, cx, cy, r, c, L, col, cls); break;
    case 'cloud': case 'mist': g.beginPath(); g.arc(cx - r * .45, cy + r * .1, r * .45, 0, TAU); g.arc(cx + r * .1, cy - r * .2, r * .58, 0, TAU); g.arc(cx + r * .6, cy + r * .2, r * .4, 0, TAU); g.fill(); if (s.id === 'mist') { g.globalAlpha = .6; g.fillRect(cx - r * 1.1, cy + r * .6, r * 2.2, r * .2); g.globalAlpha = 1; } break;
  }
  g.restore();
}
function rrp(g, X, Y, w, h, r) { g.moveTo(X + r, Y); g.arcTo(X + w, Y, X + w, Y + h, r); g.arcTo(X + w, Y + h, X, Y + h, r); g.arcTo(X, Y + h, X, Y, r); g.arcTo(X, Y, X + w, Y, r); g.closePath(); }
let MINI = null;
function minimap(R, T, s) {
  const Wd = G.Wd, w = 112 * s, h = 112 * s, X = R - w;
  if (!MINI || MINI.v !== (Wd.bridges[Wd.bq].broken ? 0 : 1) + (Wd.bridges[Wd.bq2] && !Wd.bridges[Wd.bq2].broken ? 2 : 0)) { const c = document.createElement('canvas'); c.width = Wd.W * 2; c.height = Wd.H * 2; const g = c.getContext('2d');
    for (let y = 0; y < Wd.H; y++) for (let xx = 0; xx < Wd.W; xx++) { const t = Wd.g[Wd.id(xx, y)]; if (!t) continue; g.fillStyle = t === 3 ? '#c8a070' : t === 4 ? '#8a6a50' : t === 5 ? '#d8d0c0' : t === 2 ? '#d8c08a' : Wd.block[Wd.id(xx, y)] ? '#5a8a4a' : '#9ccc7a'; g.fillRect(xx * 2, y * 2, 2, 2); }
    MINI = { c, v: (Wd.bridges[Wd.bq].broken ? 0 : 1) + (Wd.bridges[Wd.bq2] && !Wd.bridges[Wd.bq2].broken ? 2 : 0) }; }
  const ccx = X + w / 2, ccy = T + h / 2, cr = w / 2; x.save(); x.beginPath(); x.arc(ccx, ccy, cr, 0, TAU); x.fillStyle = 'rgba(30,24,18,.85)'; x.fill(); x.beginPath(); x.arc(ccx, ccy, cr - 5 * s, 0, TAU); x.clip();
  const sc = 1.6 * s, P = G.P; x.translate(X + w / 2, T + h / 2); x.rotate(Math.PI / 4); x.scale(sc * .72, sc * .72 * .5 / .5); x.scale(1, 1);
  x.translate(-P.x * 2, -P.y * 2); x.drawImage(MINI.c, 0, 0);
  for (const m of G.mobs) if (!m.dead) { x.fillStyle = m.D.boss ? '#ff4a3a' : m.D.mini ? '#c06aff' : m.elite ? m.E[1] : '#e85a4a'; x.fillRect(m.x * 2 - 1.5, m.y * 2 - 1.5, 3, 3); }
  for (const k in Wd.npcAt) { x.fillStyle = '#ffd166'; x.fillRect(Wd.npcAt[k][0] * 2 - 1.5, Wd.npcAt[k][1] * 2 - 1.5, 3, 3); }
  for (const wp of Wd.wps) { x.fillStyle = wp.on ? '#9fe4ff' : '#888'; x.beginPath(); x.arc(wp.x * 2, wp.y * 2, 2.6, 0, TAU); x.fill(); }
  if (G.chest) { x.fillStyle = '#ffd166'; x.strokeStyle = '#7a5a20'; x.lineWidth = 1; x.beginPath(); x.arc(G.chest.x * 2, G.chest.y * 2, 3.4, 0, TAU); x.fill(); x.stroke(); }
  x.fillStyle = '#fff'; x.beginPath(); x.arc(P.x * 2, P.y * 2, 3, 0, TAU); x.fill(); x.restore();
  /* 나침반 테두리(눈금 넷 + 바람 화살표) — 5j-hud2.js */ x.beginPath(); x.arc(ccx, ccy, cr - 2.5 * s, 0, TAU); x.strokeStyle = '#8a6a44'; x.lineWidth = 5 * s; x.stroke(); x.strokeStyle = 'rgba(255,230,190,.45)'; x.lineWidth = 1; x.stroke();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 - Math.PI / 2; x.fillStyle = i ? '#e8d8b8' : '#ff8a6a'; x.beginPath(); x.moveTo(ccx + Math.cos(a) * (cr + 3 * s), ccy + Math.sin(a) * (cr + 3 * s)); x.lineTo(ccx + Math.cos(a + .12) * (cr - 6 * s), ccy + Math.sin(a + .12) * (cr - 6 * s)); x.lineTo(ccx + Math.cos(a - .12) * (cr - 6 * s), ccy + Math.sin(a - .12) * (cr - 6 * s)); x.closePath(); x.fill(); }
  compassWind(ccx, ccy, cr - 12 * s, s);
}
function questLines() { const P = G.P, L = []; for (const id in QUESTS) { const q = P.q[id]; if (!q || q.s === 3) continue; const Q = QUESTS[id]; let t = Q.goal; if (q.s === 2) t = NPCDEF[Q.from].n + '에게 돌아가기'; else if (id === 'q1') t = '다리 널빤지 ' + Math.min(6, count('plank')) + '/6 → 동쪽 끊긴 다리'; else if (id === 'q2') t = '보풀이 ' + q.n + '/15'; else if (id === 'q4') t = '바람 숫돌 ' + Math.min(3, count('hone')) + '/3'; else if (id === 'q5') t = '둥지 껍질 ' + Math.min(3, count('shell')) + '/3 → 언덕 동쪽 끊긴 다리'; else if (id === 'q6') t = '늪 밑것 ' + q.n + '/20'; else if (id === 'q7') t = '둥지섬의 큰 왜가리'; else t = track2(id, q) || track3(id, q) || trackX(id, q) || t; L.push([Q.n, t]); } return L; }
function questTracker(R, T, s) {
  const P = G.P, L = questLines();
  const tw2 = twTrack(); if (tw2) L.push(tw2); { const t3 = tdTrack(); if (t3) L.push(t3); } const dt2 = dgOn() ? null : dailyTrack(); if (dt2) L.push(dt2); const et = errandTrack(); if (et) L.push(et);
  if (!L.length) return; x.textAlign = 'right'; let y = T;
  // 글씨 뒤에 바탕을 깔아 밝은 땅 위에서도 읽히게 (2026-12-06)
  { let mw = 0; for (const [n, t] of L) { x.font = `800 ${11.5 * s}px system-ui`; mw = Math.max(mw, x.measureText(n).width); x.font = `600 ${10.5 * s}px system-ui`; mw = Math.max(mw, x.measureText(t).width); }
    cloudCard(R - mw - 10, y - 2, mw + 14, L.length * 32 * s + 2); }
  for (const [n, t] of L) { x.font = `800 ${11.5 * s}px system-ui`; x.fillStyle = '#ffd166'; x.strokeStyle = 'rgba(30,24,18,.8)'; x.lineWidth = 3; x.strokeText(n, R, y + 10 * s); x.fillText(n, R, y + 11 * s); x.font = `600 ${10.5 * s}px system-ui`; x.fillStyle = '#fff'; x.strokeText(t, R, y + 25 * s); x.fillText(t, R, y + 25 * s); y += 32 * s; }
}

// 알림 글을 띠 너비에 맞게 줄바꿈(빈칸 기준, 긴 낱말은 글자 단위). 최대 2줄, 넘치면 … (2026-12-05)
function msgLines(t, mw) { const out = []; let cur = '';
  for (const wd of String(t).split(' ')) { const nx = cur ? cur + ' ' + wd : wd; if (x.measureText(nx).width <= mw || !cur) cur = nx; else { out.push(cur); cur = wd; } }
  if (cur) out.push(cur); if (out.length > 2) { out.length = 2; out[1] += '…'; }
  return out.map(l => { if (x.measureText(l).width <= mw) return l; while (l.length > 1 && x.measureText(l + '…').width > mw) l = l.slice(0, -1); return l + '…'; }); }

// 할 일 목표가 화면 밖이면 가장자리에 방향 화살표 (2026-12-05 UI 편의성)
function goalArrow(cw, ch, s) { const P = G.P; if (PANEL || G.noHud) return;
  if (!G.gq || G.t - G.gq.t > .5) { let gs = []; try { gs = questGoals(); } catch (e) {} if (!gs.length && P.flags.tut === 3 && G.Wd.npcAt && G.Wd.npcAt.chief) gs = [G.Wd.npcAt.chief];
    let b = null, bd = 1e9; for (const g of gs) { const d = hyp(g[0] - P.x, g[1] - P.y); if (d < bd) { bd = d; b = g; } } G.gq = { t: G.t, g: b, d: bd }; }
  const g = G.gq.g; if (!g) return; const V = view(), [ix, iy] = iso(g[0], g[1]), sx = ix * V.Z + V.ox, sy = iy * V.Z + V.oy;
  const tch = TOUCH.on, L = (tch ? 150 : 70) + SAFE_L(), R = cw - (tch ? 150 : 90) - SAFE_R(), T = 100 * s, B = ch - (tch ? 120 : 110) * s; /* 터치는 왼쪽 이동판·오른쪽 공격 버튼을 피한다. 12/7: 이 줄이 주석에 묻혀 목표가 화면 안에 있어도 화살표가 떴음 */ if (sx > L && sx < R && sy > T && sy < B) return;
  const [px, py] = iso(P.x, P.y), hx = px * V.Z + V.ox, hy = py * V.Z + V.oy, a = Math.atan2(sy - hy, sx - hx);
  let k = 1e9; const c = Math.cos(a), sn = Math.sin(a); if (c > 0) k = Math.min(k, (R - hx) / c); if (c < 0) k = Math.min(k, (L - hx) / c); if (sn > 0) k = Math.min(k, (B - hy) / sn); if (sn < 0) k = Math.min(k, (T - hy) / sn);
  const ax = hx + c * k, ay = hy + sn * k, bob = Math.sin(G.t * 5) * 4;
  x.save(); x.translate(ax + c * bob, ay + sn * bob); x.rotate(a); x.globalAlpha = .92; x.fillStyle = '#ff6a4a'; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(16, 0); x.lineTo(-8, -11); x.lineTo(-3, 0); x.lineTo(-8, 11); x.closePath(); x.stroke(); x.fill(); x.restore();
  x.save(); x.font = `800 ${10 * s}px system-ui`; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = 'rgba(30,24,18,.8)'; x.fillStyle = '#fff'; const tx = ax - c * 24, ty = ay - sn * 24 + 4; const t = '할 일 ' + Math.round(G.gq.d) + '칸'; x.strokeText(t, tx, ty); x.fillText(t, tx, ty); x.restore(); }
