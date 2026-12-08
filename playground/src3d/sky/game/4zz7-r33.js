/* ---------- r33 (AI 슬롭 점검 12/8 + BK 마을 사진 '크기·구도가 안 맞음') ----------
   1) 테두리 규칙 하나: 세상 속 그림(주인공·적·보스·소품)은 모두 얇은(1080p 약 2px) 짙은 따뜻한 선 하나. 색 빛 번짐 없음.
      주인공은 초록(직업 색) 빛 테·흰 빛·좋은 장비 노란 빛을 빼고 같은 짙은 선 + 위쪽에 조금 밝은 테. 찾기 쉬움은 발밑 고리(heroRing)가 맡음.
      적은 그림 사본(mobPaint)에 선을 한 번 구워 둠(그릴 때 drawImage 추가 없음). 소품은 칸마다 한 번 구운 사본.
   2) 세계 크기 표(R33W): 주인공 1.0 기준 — 마을 사람 0.95, 허수아비 1.1, 작은 적 0.58~0.75, 둥지지기 1.3~1.5, 보스 1.8~2.4, 장 소품 그림 1.15 넘지 않게.
      예전엔 주인공만 .86(PC 1.03)배라 마을 사람(.5)의 두 배, 집만큼 컸음.
   3) 스킬 그림 한 벌: 단축칸·스킬 창 모두 skicons 그림(그림 칸이 없는 셋째 스킬도 같은 그림 바탕 + 같은 칠의 모양).
      작은 칸에서 읽히게 그림 둘레 풍경을 잘라 내 주인공(무기·몸)만 크게, 속성 색 테, 대비·선명하게 한 번 구워 둠.
   새 그림·크레딧 없음. 휴대폰·PC, 한국어·영어, 다섯 직업 같은 규칙. ---------- */
const R33 = { off: 0 };
const R33W = { hero: [.82, .9], npc: .86 /* KayKit 마을 사람은 머리가 커서 같은 배율이면 주인공보다 커 보임 → 몸 키가 주인공의 0.95가 되게 */, HB: 82 /* 주인공 몸 그림 키(아틀라스 px) */,
  band: { boss: [1.8, 2.4], mini: [1.3, 1.5], big: [.9, 1.3], fly: [.45, .8], scarecrow: [1, 1.15], mob: [.58, .75] }, prop: 1.1 };
const R33LC = '#2a1a10'; /* 짙은 따뜻한 선(render.html OLC와 같은 집) */

/* ---- 1) 주인공 ---- */
heroRim = function (P, fr, X, Y) { x.shadowBlur = 0; const im = IM[P.cls]; if (R33.off || !im || !(im.complete || im.width)) return;
  const sc = HERO_SC, w = HCH[0] * sc, h = HCH[1] * sc, L = X - HCH[2] * sc, T = Y - HCH[3] * sc, M = x.getTransform(), o = 1 / ((Math.hypot(M.a, M.b) / lay.dpr) || 1), r = (TOUCH.on ? 1.6 : 2) * o;
  const dk = heroSil(im, fr, P.dir, R33LC), lt = heroSil(im, fr, P.dir, '#fff2d6');
  x.save(); x.shadowBlur = 0; x.globalAlpha = 1; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.drawImage(dk, L + Math.cos(a) * r, T + Math.sin(a) * r, w, h); }
  x.globalAlpha = .75; x.drawImage(lt, L, T - r * .75, w, h); x.restore(); x.shadowBlur = 0; };
/* 정예 색 테·정예 빛 없앰: 날아가는 적만 예전처럼 짙은 테(구운 선 + 화면 3px) */
{ const f = eliteRim; eliteRim = function (m) { if (!R33.off && !m.toss) return; return f.apply(this, arguments); }; }

/* ---- 1b) 적: 그림 사본에 선 굽기 ---- */
function r33Line(cv, rad) { try { const w = cv.naturalWidth || cv.width, h = cv.naturalHeight || cv.height, s = document.createElement('canvas'); s.width = w; s.height = h; const g0 = s.getContext('2d');
    g0.drawImage(cv, 0, 0); g0.globalCompositeOperation = 'source-in'; g0.fillStyle = R33LC; g0.fillRect(0, 0, w, h);
    const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d'); g.globalAlpha = .92;
    for (const k of [1, .55]) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + (k < 1 ? TAU / 16 : 0); g.drawImage(s, Math.cos(a) * rad * k, Math.sin(a) * rad * k); }
    g.globalAlpha = 1; g.drawImage(cv, 0, 0); return o; } catch (e) { return cv; } }
r31Halo = function (cv) { return cv; }; /* r31 속성 빛 테 → 한 규칙(짙은 선)으로 */
{ const f = mobPaint; mobPaint = function (im, D, C, lk0) { const key = D.spr + '|' + (D.tint || ''), had = !!C[key], r = f.apply(this, arguments);
    if (had || R33.off || C !== MPAL || !r) return r; return C[key] = r33Line(r, D.boss ? 2.6 : 2.2); }; }

/* ---- 2) 세계 크기 표 ---- */
const R33WS = {};
/* r33 칸 끝에 잘리던 적은 그림 안에서 작게 다시 찍음(render defs mfitK) → 같은 몫만큼 키워 그려 크기는 예전대로 */
const R33FIT = { galefluff: 1 / .734, saltfluff: 1 / .767, mudfluff: 1 / .745, dustfluff: 1 / .791, mossfluff: 1 / .887, rustfluff: 1 / .868, stormfluff: 1 / .791, keeper: 1 / .847, galekeeper: 1 / .862, gatekeeper: 1 / .839 };
function r33Meas(D) { const im = IM[D.spr], c = MC[D.spr]; if (!im || !c || !(im.naturalWidth || im.width)) return 0;
  try { const cv = document.createElement('canvas'); cv.width = c[0]; cv.height = c[1]; const g = cv.getContext('2d', { willReadFrequently: true }); let best = 0;
    for (const row of [1, 2, 3]) { g.clearRect(0, 0, c[0], c[1]); g.drawImage(im, 0, row * c[1], c[0], c[1], 0, 0, c[0], c[1]); const d = g.getImageData(0, 0, c[0], c[1]).data; let t = -1;
      for (let y = 0; y < c[1] && t < 0; y++) for (let xx = 0; xx < c[0]; xx++) if (d[(y * c[0] + xx) * 4 + 3] > 60) { t = y; break; }
      if (t >= 0) best = Math.max(best, c[3] - t); }
    return best; } catch (e) { return 0; } }
function r33Ws(D) { if (R33.off) return 1; const k = D.spr + '|' + HERO_SC; let v = R33WS[k]; if (v != null) return v;
  const F = R33FIT[D.spr] || 1, hm = r33Meas(D) * F; if (!hm) return F; const B = R33W.band, bd = D.boss ? B.boss : D.mini ? B.mini : D.spr === 'scarecrow' ? B.scarecrow : D.fly ? B.fly : D.big ? B.big : B.mob;
  const h0 = .5 * hm * (D.boss ? (BSC[D.spr] || 1.4) : D.mini ? 1.04 : 1.07), hr = R33W.HB * HERO_SC, r = h0 / hr, rr = Math.max(bd[0], Math.min(bd[1], r));
  return R33WS[k] = rr / r * F; }

/* ---- 1c·2b) 소품: 칸마다 선 구운 사본 + 장 소품 그림 키 상한 ---- */
const R33P = new WeakMap();
{ const f = mzProp; mzProp = function (o, im, m, X, Y, W, H, fade) { if (R33.off || !im || !m) return f.apply(this, arguments);
    if (im === IM.chprops) { const cap = R33W.HB * HERO_SC * R33W.prop; if (H > cap) { const k = cap / H, fx = X + m[4] * W / m[2], fy = Y + m[5] * H / m[3]; W *= k; H *= k; X = fx - m[4] * W / m[2]; Y = fy - m[5] * H / m[3]; } }
    if (OPT.q === 'lo') return f.call(this, o, im, m, X, Y, W, H, fade);
    const M = x.getTransform(), s = W / m[2] * Math.hypot(M.a, M.b) / lay.dpr, p = Math.max(1, Math.min(8, Math.round(2 / (s || 1))));
    let mp = R33P.get(im); if (!mp) { mp = new Map(); R33P.set(im, mp); } const key = m[0] + ',' + m[1] + ',' + m[2] + ',' + p; let cv = mp.get(key);
    if (!cv) { const c0 = document.createElement('canvas'); c0.width = m[2] + p * 2; c0.height = m[3] + p * 2; c0.getContext('2d').drawImage(im, m[0], m[1], m[2], m[3], p, p, m[2], m[3]); cv = r33Line(c0, p); mp.set(key, cv); }
    const qx = p * W / m[2], qy = p * H / m[3]; return f.call(this, o, cv, [0, 0, cv.width, cv.height], X - qx, Y - qy, W + qx * 2, H + qy * 2, fade); }; }

/* ---- 3) 스킬 그림 한 벌 ---- */
/* 그림 칸(128px) 안에서 잘라 쓸 곳 [x, y, 크기] — 칸 테(약 10px)와 둘레 풍경을 빼고 주인공(무기·몸)에 맞춤 */
const R33CROP = {
  warden: [[8, 14, 100], [10, 14, 100], [22, 14, 92], [22, 12, 92], [16, 8, 100], [18, 10, 96], [18, 8, 96]],
  windcaller: [[10, 18, 100], [18, 10, 96], [18, 12, 96], [14, 14, 100], [16, 14, 96], [12, 12, 104], [12, 10, 104]],
  drifter: [[12, 14, 100], [14, 14, 98], [14, 22, 92], [12, 12, 100], [14, 12, 100], [16, 20, 92], [18, 14, 96]],
  trapper: [[8, 22, 96], [12, 12, 104], [14, 22, 96], [12, 14, 100], [18, 12, 96], [14, 8, 100], [12, 12, 104]],
  ringer: [[14, 12, 100], [14, 14, 100], [12, 12, 100], [14, 10, 100], [14, 12, 100], [14, 12, 100], [14, 10, 100]] };
const R33EC = { phys: ['#c9a774', '#6a4a24'], fire: ['#f08848', '#7a2c10'], bolt: ['#6cc4f4', '#1c4c7a'], wind: ['#7ad08a', '#22603a'], ult: ['#f4cc5a', '#7a5414'] };
const R33IC = {};
function r33El(s, cls) { if (s.id === 'ult') return 'ult'; return s.dual && EL_BR[s.dual] ? EL_BR[s.dual][s.obr] : EL_BR[cls] ? EL_BR[cls][s.br] : 'phys'; }
/* 선명하게(언샤프 3×3) + 대비 */
function r33Sharp(g, w, h, k) { try { const D = g.getImageData(0, 0, w, h), a = D.data, b = new Uint8ClampedArray(a); for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) { const i = (y * w + xx) * 4;
      for (let c = 0; c < 3; c++) { const v = b[i + c] * (1 + 4 * k) - k * (b[i - 4 + c] + b[i + 4 + c] + b[i - w * 4 + c] + b[i + w * 4 + c]); a[i + c] = (v - 128) * 1.1 + 128; } } g.putImageData(D, 0, 0); } catch (e) {} }
function r33Icon(s, cls) { const r0 = SKI_ROW.indexOf(cls), L = SKILLS[cls] || [], c0 = s.id === 'ult' ? 6 : L.slice(0, 6).findIndex(q => q.id === s.id), e = r33El(s, cls), key = cls + '|' + s.id + '|' + e;
  if (R33IC[key]) return R33IC[key]; if (!IM.skicons || r0 < 0) return null;
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), E = R33EC[e] || R33EC.phys, B = 9, IN = S - B * 2;
  g.save(); g.beginPath(); rrp(g, B, B, IN, IN, 14); g.clip();
  if (c0 >= 0) { const [cx, cy, cs] = (R33CROP[cls] || [])[c0] || [12, 12, 104]; g.filter = 'saturate(1.08) contrast(1.1)'; g.drawImage(IM.skicons, c0 * 128 + cx, r0 * 128 + cy, cs, cs, B, B, IN, IN); g.filter = 'none'; r33Sharp(g, S, S, .35); }
  else { /* 그림 칸 없는 셋째 스킬: 같은 갈래 그림을 흐리게 깐 바탕 + 같은 칠(밝은 면·짙은 선·그림자)의 모양 */
    const sib = Math.max(0, L.slice(0, 6).findIndex(q => q.br === s.br)), [cx, cy, cs] = [16, 16, 96];
    g.filter = 'blur(5px) saturate(.85) brightness(.82)'; g.drawImage(IM.skicons, sib * 128 + cx, r0 * 128 + cy, cs, cs, B - 6, B - 6, IN + 12, IN + 12); g.filter = 'none';
    const vg = g.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S * .62); vg.addColorStop(0, 'rgba(255,250,230,.18)'); vg.addColorStop(1, 'rgba(20,12,6,.45)'); g.fillStyle = vg; g.fillRect(0, 0, S, S);
    const gl = document.createElement('canvas'); gl.width = gl.height = S; const q = gl.getContext('2d'); q.strokeStyle = q.fillStyle = '#ffffff'; q.lineWidth = S * .085; q.lineCap = 'round'; q.lineJoin = 'round';
    const Ln = (a, b, c2, d) => { q.beginPath(); q.moveTo(a, b); q.lineTo(c2, d); q.stroke(); }; try { s3Icon(q, s.id, S / 2, S / 2, S * .3, Ln); } catch (er) {}
    const tint = (col) => { const t = document.createElement('canvas'); t.width = t.height = S; const tg = t.getContext('2d'); tg.drawImage(gl, 0, 0); tg.globalCompositeOperation = 'source-in'; if (typeof col === 'string') tg.fillStyle = col; else tg.fillStyle = col(tg); tg.fillRect(0, 0, S, S); return t; };
    const dk = tint(R33LC), body = tint(tg => { const gr = tg.createLinearGradient(0, S * .2, 0, S * .85); gr.addColorStop(0, '#fffbea'); gr.addColorStop(.55, SKC[s.id] || '#f4e4c0'); gr.addColorStop(1, E[0]); return gr; });
    g.globalAlpha = .45; g.drawImage(dk, 3, 5); g.globalAlpha = 1; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.drawImage(dk, Math.cos(a) * 3.2, Math.sin(a) * 3.2); } g.drawImage(body, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .35; g.drawImage(tint('#ffffff'), -2, -2.5); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  g.restore();
  /* 속성 색 테: 짙은 선 · 속성 색(위가 밝게) · 안쪽 짙은 선 */
  g.lineJoin = 'round'; g.beginPath(); rrp(g, 3, 3, S - 6, S - 6, 20); g.lineWidth = 6; g.strokeStyle = R33LC; g.stroke();
  const fg = g.createLinearGradient(0, 0, S, S); fg.addColorStop(0, '#fff6dc'); fg.addColorStop(.25, E[0]); fg.addColorStop(1, E[1]); g.beginPath(); rrp(g, 5.5, 5.5, S - 11, S - 11, 17); g.lineWidth = 5; g.strokeStyle = fg; g.stroke();
  g.beginPath(); rrp(g, B - .5, B - .5, IN + 1, IN + 1, 14); g.lineWidth = 1.6; g.strokeStyle = 'rgba(30,18,10,.85)'; g.stroke();
  return R33IC[key] = cv; }
{ const f = drawSkillIcon; drawSkillIcon = function (g, s, X, Y, sz, cls) { if (R33.off || !s) return f.apply(this, arguments); const c = r33Icon(s, s.dual || cls); if (!c) return f.apply(this, arguments);
    g.save(); g.imageSmoothingQuality = 'high'; g.drawImage(c, X, Y, sz, sz); g.restore(); }; }

/* ---- 4) 이모지 대신 그린 기호(창 글씨 안, 글씨 색을 따름) ---- */
const R33GP = {
  lock: '<rect x="3.5" y="7" width="9" height="6.5" rx="1.2"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>',
  tower: '<path d="M5 14V5l3-3 3 3v9M4 14h8M7 8h2"/>', hole: '<ellipse cx="8" cy="9.5" rx="5.5" ry="3.2"/><path d="M4 8.5Q8 3 12 8.5"/>',
  time: '<circle cx="8" cy="8.5" r="5.5"/><path d="M8 5.5v3l2 1.5"/>', sword: '<path d="M3 13l7-7M10 6l3-3M4.5 9.5l2 2M2.5 13.5l1-1"/>',
  cloud: '<path d="M4.5 12h7a2.5 2.5 0 0 0 0-5 3.5 3.5 0 0 0-6.6-1A3 3 0 0 0 4.5 12z"/>', coin: '<circle cx="8" cy="8" r="5.5"/><path d="M8 5v6M6.3 6.5h3"/>',
  map: '<path d="M2.5 4l3.5-1.5 4 1.5 3.5-1.5v9.5L10 13.5 6 12l-3.5 1.5z"/><path d="M6 2.5V12M10 4v9.5"/>', flag: '<path d="M4 14V2.5M4 3h8l-2 2.5L12 8H4"/>' };
function r33g(k) { return `<svg viewBox="0 0 16 16" width="1em" height="1em" style="vertical-align:-.15em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${R33GP[k] || ''}</svg>`; }
