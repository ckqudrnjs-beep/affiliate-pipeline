/* ---------- r23a PC 화면 (12/7 PC 스팀 차가운 평가: '1080p에서 글씨 12px · 휴대폰 화면 같음') ----------
   1) 화면 크기 배율: 휴대폰(만지는 화면)은 그대로, PC는 1280×720을 기준으로 큰 화면에서 같이 커짐(1920×1080 ≈ 1.5배).
      hudS0 = 예전 배율(휴대폰·작은 창), hudK = PC 확대(1~1.75), hudS = 둘을 곱하고 설정의 글자·버튼 크기까지.
      고정 px로 그리던 것(보스 띠·적 깃발·연속 처치 알약)은 hudK를 곱함 → 휴대폰·1280은 똑같음.
   2) PC 기술 줄: 둥근 휴대폰 버튼 대신 네모 칸 일곱(Q 차 · 1~4 기술 · R 사탕 · Space 돛), 칸마다 열쇠 글자 판(키캡),
      개수는 칸 오른쪽 아래 숫자, 생명·바람 그릇은 판자 양 끝에 붙여 조금 작게. 마우스를 올리면 설명 칸(이름·바람·재사용·설명).
      메뉴 단추의 열쇠 글자는 설정에서 바꾼 키를 따름(예전엔 I·C·S·M 고정).
   3) 손가락 말: PC(만지지 않는 화면)에선 '누르면/눌러/Tap'을 '클릭하면/클릭해/Click'으로(tapW). 창 글은 render에서 한 번에
      (조작법·설정 창은 키보드·휴대폰 설명이 섞여 있어 빼고). 영어 '1 postcards' 같은 복수는 enFix로 '1 postcard'.
   4) 화면 끝 이름표: 정예 이름·역할 이름판이 화면 밖으로 잘리면 화면 안(PC는 기술 줄 위)으로 당김(npFit).
      '전리품 +N' 알약이 역할 이름판(방패병 등)에 겹치면 다른 자리로. 연속 처치 알약이 큰 피해 숫자를 덮으면 옆으로. */
const ZV = { nums: [], fn: -1, bar: null };
const hudS0 = (cw, ch) => clamp(Math.min(cw, ch * 1.8) / 900, .8, 1.25);
function hudK(cw, ch) { return TOUCH.on ? 1 : clamp(Math.min(cw / 1280, ch / 720), 1, 1.75); }
function hudS(cw, ch) { return hudS0(cw, ch) * hudK(cw, ch) * optUi(); }
/* ---------- 3) 손가락 말 ---------- */
const isTouch = () => TOUCH.on || typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches || DEBUG && /touch/.test(location.hash);
function tapW(s) { if (s == null || isTouch()) return s; return String(s).replace(/\bTapping\b/g, 'Clicking').replace(/\btapping\b/g, 'clicking').replace(/\bTaps\b/g, 'Clicks').replace(/\btaps\b/g, 'clicks').replace(/\bTap\b/g, 'Click').replace(/\btap\b/g, 'click')
  .replace(/톡 누르면/g, '클릭하면').replace(/톡 눌러/g, '클릭해').replace(/누르면/g, '클릭하면').replace(/누르세요/g, '클릭하세요').replace(/누르고/g, '클릭하고').replace(/눌러/g, '클릭해'); }
const EN_PL = { postcards: 'postcard', foes: 'foe', slots: 'slot', tiles: 'tile', pieces: 'piece', skills: 'skill', curses: 'curse', items: 'item', kinds: 'kind', waves: 'wave', elites: 'elite', murklings: 'murkling', nestkeepers: 'nestkeeper', points: 'point', shards: 'shard', times: 'time', seconds: 'second', days: 'day', kills: 'kill', runs: 'run', stars: 'star', tosses: 'toss', upgrades: 'upgrade', levels: 'level', chests: 'chest', stones: 'stone', fragments: 'fragment', floors: 'floor', hits: 'hit', more: 'more' };
const EN_PLR = new RegExp('(^|[^\\d.,/])1 (' + Object.keys(EN_PL).filter(k => k !== 'more').join('|') + ')\\b', 'g');
function enFix(s) { if (LANG !== 'en' || s == null) return s; return String(s).replace(EN_PLR, (_, a, w) => a + '1 ' + EN_PL[w]); }
const uiFix = s => enFix(tapW(s));
{ const f = say; say = function (s, c, q) { return f.call(this, typeof s === 'string' ? uiFix(s) : s, c, q); }; }
{ const f = toast; toast = function (s) { return f.call(this, typeof s === 'string' ? uiFix(s) : s); }; }
{ const f = questTracker; questTracker = function () { if (LANG !== 'en') return f.apply(this, arguments); const q = questLines; questLines = function () { return q.apply(this, arguments).map(r => r.map(enFix)); };
    try { return f.apply(this, arguments); } finally { questLines = q; } }; }
/* ---------- 2) PC 기술 줄 ---------- */
function pcGeo(cw, ch, s) { const z = 42 * s, gap = 6 * s, tw = 4 * z + 3 * gap, X0 = Math.round(cw / 2 - tw / 2), Y0 = Math.round(ch - z - 12 * s), pot = X0 - gap * 3 - z, wpot = X0 + tw + gap * 3, dodge = wpot + z + gap;
  return { z, gap, tw, X0, Y0, pot, wpot, dodge, L: pot - 12 * s, R: dodge + z + 12 * s, top: Y0 - 7 * s }; }
function keycap(X, Y, t, s, hot) { x.save(); x.font = `800 ${Math.round(8.5 * s)}px system-ui`; const h = Math.round(12.5 * s), w = Math.max(h, x.measureText(t).width + 7 * s);
  x.fillStyle = hot ? 'rgba(255,209,102,.95)' : 'rgba(24,17,10,.92)'; rr(X, Y, w, h, 3 * s); x.fill(); x.strokeStyle = hot ? '#3a2410' : 'rgba(232,196,128,.85)'; x.lineWidth = Math.max(1, s * .7); x.stroke();
  x.fillStyle = hot ? '#3a2410' : '#ffe6a8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, X + w / 2, Y + h / 2 + .5); x.restore(); return w; }
function pcSlot(k, X, Y, z, key, n, s) { const P = G.P; rpgPlate(X - 2, Y - 2, z + 4, z + 4, z * .2, 0);
  const ic = ICM[k]; if (k === 'dodge') r27DodgeDraw(X, Y, z); /* r27 'Space 칸이 임시 깃발': 기술 칸 같은 코드 그림(4zz2-r27.js) */ else if (ic) x.drawImage(IM.icons, ...ic, X + z * .16, Y + z * .14, z * .68, z * .68);
  if (k === 'dodge' && P.dcd > 0) { x.fillStyle = 'rgba(0,0,0,.55)'; rr(X, Y + z * (1 - P.dcd / P.sail[1]), z, z * P.dcd / P.sail[1], z * .18); x.fill(); }
  if (n != null) { x.font = `800 ${Math.round(11 * s)}px system-ui`; x.textAlign = 'right'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(0,0,0,.75)'; x.lineWidth = 3; x.strokeText(n, X + z - 4 * s, Y + z - 5 * s); x.fillStyle = n ? '#fff' : '#ff8a6a'; x.fillText(n, X + z - 4 * s, Y + z - 5 * s); if (!n) { x.fillStyle = 'rgba(0,0,0,.4)'; rr(X, Y, z, z, z * .18); x.fill(); } }
  keycap(X - 3 * s, Y - 4 * s, key, s); BTN.push({ k, x: X, y: Y, w: z, h: z }); }
function pcBar(cw, ch, s) { const P = G.P, g = pcGeo(cw, ch, s); ZV.bar = g;
  P.slots.forEach((id, i) => { skillBtn(i, id, g.X0 + i * (g.z + g.gap), g.Y0, g.z, ''); if (id || i === 3 && P.lv < ULT[P.cls].req) keycap(g.X0 + i * (g.z + g.gap) - 3 * s, g.Y0 - 4 * s, String(i + 1), s); });
  const kn = (a, d) => typeof kb3Key === 'function' ? kb3Name(kb3Key(a)) : d; /* 12/9 r45: 키 설정에서 바꾼 키를 칸에도 */ pcSlot('pot', g.pot, g.Y0, g.z, kn('pot', 'Q'), count('pot'), s); pcSlot('wpot', g.wpot, g.Y0, g.z, kn('wpot', 'R'), count('wpot'), s); pcSlot('dodge', g.dodge, g.Y0, g.z, kn('dodge', 'Space'), null, s);
  if (P.lv < 4) { x.font = `600 ${9.5 * s}px system-ui`; x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.85)'; x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 3; const hint = '왼쪽 클릭 이동·적을 누르면 공격 · 오른쪽 클릭(또는 Z) 제자리 공격'; const hy = g.top - (P.pts || P.skp ? 50 : 34) * s; /* r1fix: '안 쓴 점수' 알약(같은 줄)과 겹치지 않게 한 줄 위로 */ x.strokeText(tapW(hint), cw / 2, hy); x.fillText(tapW(hint), cw / 2, hy); } /* 조작 안내는 3레벨까지만 */
  pcTip(cw, ch, s, g); }
/* 기술 줄 판자: 일곱 칸을 감싸고 양 끝 밧줄 */
function pcPlank(cw, ch, s) { const g = pcGeo(cw, ch, s); plank(g.L, g.top, g.R - g.L, g.z + 14 * s, s); }
/* 생명·바람 그릇: 판자 양 끝에 붙임(예전보다 작게 — 휴대폰 버튼처럼 떠 있지 않게) */
function pcVessels(cw, ch, s) { const P = G.P, g = pcGeo(cw, ch, s), R = 40 * s, cy = ch - R * .98 - 8 * s;
  isleVessel(g.L - R * .86, cy, R, P.hp / P.mhp, s, Math.ceil(P.hp) + ' / ' + P.mhp); windVessel(g.R + R * 1.02, cy, R * .92, P.wind / P.mwind, s, Math.floor(P.wind) + ' / ' + P.mwind); return g; }
/* 설명 칸: 마우스를 올린 칸 위에 */
function pcTipLines(k) { const P = G.P;
  if (/^s\d$/.test(k)) { const i = +k[1], id = P.slots[i]; if (!id) return i === 3 ? [ULT[P.cls].name, `궁극 기술 · ${lvT(ULT[P.cls].req)}부터`, ULT[P.cls].desc] : null; const sk = id === 'ult' ? ULT[P.cls] : skFind(P, id); if (!sk) return null;
    const cd = (P.cdx && P.cdx[sk.id]) || sk.cd, lv = id === 'ult' ? 0 : P.sk[id] || 0; return [sk.name + (lv ? ` · ${lvT(lv)}` : ''), sk.cost ? `바람 ${sk.cost} · 재사용 ${+cd.toFixed(1)}초` : `재사용 ${+cd.toFixed(1)}초`, sk.desc]; }
  if (k === 'pot') return [`민들레 차 ×${count('pot')}`, '생명력 40% 회복']; if (k === 'wpot') return [`바람 사탕 ×${count('wpot')}`, '바람 50% 회복'];
  if (k === 'dodge') return ['돛 활공', `짧게 날아 피해요 · ${P.sail[0]}칸 · 재사용 ${P.sail[1]}초`]; return null; }
function pcTip(cw, ch, s, g) { if (TOUCH.on || !MOUSE.in || PANEL) return; const b = hitBtn(MOUSE.x, MOUSE.y); if (!b || !(/^s\d$/.test(b.k) || b.k === 'pot' || b.k === 'wpot' || b.k === 'dodge')) return;
  const L = pcTipLines(b.k); if (!L) return; const f1 = Math.round(12 * s), f2 = Math.round(10 * s), maxW = 300 * s, pad = 9 * s, lines = [[L[0], `800 ${f1}px system-ui`, '#ffe6a8'], [L[1], `700 ${f2}px system-ui`, '#9fe4ff']];
  if (L[2]) { x.font = `500 ${f2}px system-ui`; let cur = ''; for (const wd of String(L[2]).split(' ')) { const t = cur ? cur + ' ' + wd : wd; if (x.measureText(t).width > maxW && cur) { lines.push([cur, x.font, '#f0e6d2']); cur = wd; } else cur = t; } if (cur) lines.push([cur, x.font, '#f0e6d2']); }
  let w = 0; for (const [t, fo] of lines) { x.font = fo; w = Math.max(w, x.measureText(t).width); } w += pad * 2; const lh = f2 * 1.45, h = pad * 2 + f1 * 1.3 + (lines.length - 1) * lh;
  const X = clamp(b.x + b.w / 2 - w / 2, 8, cw - 8 - w), Y = g.top - 26 * s - h; /* 이름·경험치 줄 위 */ x.save(); x.fillStyle = 'rgba(28,20,14,.95)'; rr(X, Y, w, h, 7 * s); x.fill(); x.strokeStyle = '#c8a06a'; x.lineWidth = 1.5; x.stroke();
  x.textAlign = 'left'; x.textBaseline = 'alphabetic'; let y = Y + pad + f1; lines.forEach(([t, fo, c], i) => { x.font = fo; x.fillStyle = c; x.fillText(t, X + pad, y); y += i ? lh : f1 * .3 + lh; }); x.restore(); }
/* ---------- 4) 화면 끝 이름표 ---------- */
/* (cx, y) = 지금 그리기 좌표의 이름표 가운데·글씨 바닥, hw = 반 너비, h = 높이. 화면 안으로 당긴 좌표를 돌려줌. 몸이 화면 밖 멀리면 null(안 그림) */
function npFit(cx, y, hw, h) { const T = x.getTransform(), d = lay.dpr, a = Math.hypot(T.a, T.b) / d || 1, sx = (T.a * cx + T.c * y + T.e) / d, sy = (T.b * cx + T.d * y + T.f) / d, m = 6, cw = lay.cw, ch = lay.ch;
  if (sx < -120 || sx > cw + 120 || sy > ch + 90 || sy < -60) return null; let dx = 0, dy = 0; const L = sx - hw * a, R = sx + hw * a, top = sy - h * a;
  if (L < m) dx = m - L; else if (R > cw - m) dx = cw - m - R; if (top < m) dy = m - top; else if (sy > ch - m) dy = ch - m - sy;
  const B = ZV.bar; if (B && !TOUCH.on && sy + dy > B.top - 4 && R + dx > B.L - 90 * a && L + dx < B.R + 90 * a) dy = B.top - 4 - sy; /* 기술 줄·그릇 뒤로 숨지 않게 위로 */
  return [cx + dx / a, y + dy / a]; }
/* 역할 이름판(4zu-fight.js zuRoles가 적을 다 그린 뒤 ZU.role()로 그림)을 화면 안으로 */
ZU.role = function () { x.save(); const k = r26RoleK(); /* r26: PC는 1080p 16px↑(4zz-r26.js) */ x.font = `800 ${10 * k}px system-ui`; x.textAlign = 'center';
  for (const m of G.mobs) { if (!m.role || m.dead) continue; const [sx, sy] = iso(m.x, m.y), R = ROLE[m.role], w = x.measureText(R[0]).width + 8 * k, q = lblPut(sx, sy + 8 + 13 * k, w / 2, 13 * k, 1); /* r25a: 주인공 몸·다른 이름판과 겹치면 안 그림(4zy-r25.js) */ if (!q) continue; const [qx, qy] = q;
    x.globalAlpha = .9; x.fillStyle = 'rgba(20,16,24,.75)'; x.fillRect(qx - w / 2, qy - 13 * k, w, 13 * k); x.fillStyle = R[1]; x.fillText(R[0], qx, qy - 3 * k); } x.globalAlpha = 1; x.restore(); };
/* '전리품 +N' 알약이 역할 이름판과 겹치면 주인공 둘레 다른 자리로 */
{ const f = ztChip; ztChip = function () { const C = ZT.chip; if (C && G && G.P) { const a = C[0], hx = a.sx - 34, hy = a.ty - 10, R = [];
      x.save(); const k = r26RoleK(); x.font = `800 ${10 * k}px system-ui`; for (const m of G.mobs) { if (!m.role || m.dead) continue; const [sx, sy] = iso(m.x, m.y), w = x.measureText(ROLE[m.role][0]).width + 8 * k; R.push([sx - w / 2 - 2, sy + 6, w + 4, 4 + 13 * k]); } x.restore();
      const hit = (X, Y) => R.some(r => X - a.w / 2 < r[0] + r[2] && X + a.w / 2 > r[0] && Y < r[1] + r[3] && Y + a.hh > r[1]);
      if (R.length && hit(a.sx, a.ty)) { for (const [X, Y] of [[hx - 34, hy + 10], [hx, hy + 24], [hx + 40, hy - 4], [hx - 40, hy - 4], [hx, hy + 40], [hx + 56, hy + 22], [hx - 56, hy + 22]]) if (!hit(X, Y)) { a.sx = X; a.ty = Y; break; } } }
    return f.apply(this, arguments); }; }
/* 피해 숫자 자리(화면 px)를 기억 → 연속 처치 알약이 피함 */
{ const f = ztNum; ztNum = function (s, px, py, sc) { if (G && ZV.fn !== G.drawN) { ZV.fn = G.drawN; ZV.nums.length = 0; } const T = x.getTransform(), d = lay.dpr, a = Math.hypot(T.a, T.b) / d || 1, fs = parseFloat((/(\d+(?:\.\d+)?)px/.exec(x.font) || [0, 20])[1]) * sc * a, w = x.measureText(String(s)).width * sc * a, X = (T.a * px + T.c * py + T.e) / d, Y = (T.b * px + T.d * py + T.f) / d;
    ZV.nums.push([X - w / 2 - 4, Y - fs, w + 8, fs * 1.15]); return f.apply(this, arguments); }; }
function zvFree(X, Y, w, h) { if (ZV.fn !== G.drawN && ZV.fn !== G.drawN - 1) return true; return !ZV.nums.some(r => X < r[0] + r[2] && X + w > r[0] && Y < r[1] + r[3] && Y + h > r[1]); }
/* 시험 도구(디버그만): __zv.scr(wx, wy) = 화면 px, __zv.iso = 등각 변환, __zv.fit = npFit 확인용 */
if (DEBUG) window.__zv = { ZV, scr: (wx, wy) => { const V = view(), [ix, iy] = iso(wx, wy); return [V.ox + ix * V.Z, V.oy + iy * V.Z]; }, iso: (a, b) => iso(a, b), uiFix: s => uiFix(s), enFix: s => enFix(s) };
