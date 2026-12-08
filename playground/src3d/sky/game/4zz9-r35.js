/* ---------- r35 넓은 평지 + 하늘 건너기 (12/8 BK '좁은 공간이 조작 자유도를 억제 → 전체 그라운드를 넓은 평지로, 섬 이동으로 바꿔 손맛을') ----------
   땅 만들기는 2-world.js makeWorld(들판 섬 여럿 → 큰 땅 하나에 지역으로). 여기서는:
   1) 큰 땅 그림: 윗면 한 장(350만 화소 한도)에 담으면 흐려짐 → 640px 조각으로 나눠 보이는 것만 굽고, 둘레 조각은 한 프레임에 하나씩 미리.
   2) 갈라진 틈: 구운 윗면에 구멍(바위 벽 + 아래 하늘)을 뚫는다.
   3) 하늘 건너기: 바람 발판(널판 끝)에 올라서거나 F → 1.2~1.8초 바람 타고 건너편 땅으로(무적·공격 못 함). 끊어진 발판은 예전 다리 퀘스트 그대로.
   4) 무리 자리: 지역 안에서 고르게 퍼지고, 절반쯤은 해안·틈 가까이(날리기). 넓어진 지역마다 무리 하나 더. */
const R35 = { C: [], gl: null, bk: -1, CW: 640 };
/* ---- 1) 덩어리 그림 ---- */
{ const f = islandGeo; islandGeo = function (Wd, s) { if (Wd.masses && s.m != null) s = Wd.masses[s.m]; if (s.geo || !Wd.mk) return s.geo || f(Wd, s); const o = Wd.isl; Wd.isl = Wd.mk; try { return f(Wd, s); } finally { Wd.isl = o; } }; }
function r35Sub(g, x0, y0, x1, y1) { const m = 140, cells = g.cells.filter(([xx, yy]) => { const [sx, sy] = iso(xx, yy); return sx > x0 - m && sx < x1 + m && sy > y0 - m && sy < y1 + m; });
  return Object.assign({}, g, { minx: x0, maxx: Math.min(x1, g.maxx), miny: y0, maxy: Math.min(y1, g.maxy), cells, tc: null, tcS: 0, r35c: null }); }
function r35Bake(Wd, s, sub, T) { const had = sub.tc, c = islandTop(Wd, s, sub, T); sub.used = G.drawN;
  if (c !== had) { const i = TOPC.indexOf(sub); if (i >= 0) TOPC.splice(i, 1); R35.C = R35.C.filter(o => o !== sub); R35.C.push(sub); r35Punch(Wd, s, sub, c); R35.bk = G.drawN;
    let px = 0; for (const o of R35.C) if (o.tc) px += o.tc.width * o.tc.height; /* 조각 캐시: 2,600만 화소까지(예전 섬 다섯 장 1,750만과 비슷) */
    while (px > 26e6 && R35.C.length > 1) { const o = R35.C.find(q => q.used !== G.drawN); if (!o) break; if (o.tc) px -= o.tc.width * o.tc.height; o.tc = null; R35.C.splice(R35.C.indexOf(o), 1); } }
  return c; }
{ const f = drawIsland; drawIsland = function (Wd, s, g, T) { if (!Wd.masses) return f.apply(this, arguments);
  const S = Math.min(T.S, 2.4), CW = R35.CW;
  if ((g.maxx - g.minx + 20) * (g.maxy - g.miny + 20) * S * S <= 3.5e6) { const c = islandTop(Wd, s, g, T); r35Punch(Wd, s, g, c); x.drawImage(c, g.tox, g.toy, g.tw, g.th); return; }
  const M = x.getTransform(), cv = x.canvas, vx0 = -M.e / M.a - 60, vx1 = (cv.width - M.e) / M.a + 60, vy0 = -M.f / M.d - 60, vy1 = (cv.height - M.f) / M.d + 60, pm = CW * .6;
  const ch = g.r35c || (g.r35c = {}), nx = Math.ceil((g.maxx - g.minx) / CW), ny = Math.ceil((g.maxy - g.miny) / CW);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x0 = g.minx + i * CW, y0 = g.miny + j * CW, x1 = x0 + CW, y1 = y0 + CW;
    if (x1 < vx0 - pm || x0 > vx1 + pm || y1 < vy0 - pm || y0 > vy1 + pm) continue; const key = i + ',' + j, sub = ch[key] || (ch[key] = r35Sub(g, x0, y0, x1, y1));
    if (x1 < vx0 || x0 > vx1 || y1 < vy0 || y0 > vy1) { if (!sub.tc && R35.bk !== G.drawN) r35Bake(Wd, s, sub, T); else if (sub.tc) sub.used = G.drawN; continue; } /* 화면 밖 둘레: 미리 하나씩 */
    const c = r35Bake(Wd, s, sub, T); x.drawImage(c, sub.tox, sub.toy, sub.tw, sub.th); } }; }
/* ---- 2) 갈라진 틈 ---- */
function r35RiftPoly(r) { if (r.ip) return r.ip; const P = r.pts, n = P.length, L = [], Rt = [];
  for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = r.w[i] * (1 + (hsh(r.id, i) - .5) * .25);
    L.push([P[i][0] + nx * w, P[i][1] + ny * w]); Rt.push([P[i][0] - nx * w, P[i][1] - ny * w]); }
  const d0 = [P[0][0] - P[1][0], P[0][1] - P[1][1]], l0 = hyp(...d0) || 1, d1 = [P[n - 1][0] - P[n - 2][0], P[n - 1][1] - P[n - 2][1]], l1 = hyp(...d1) || 1;
  const pts = [[P[0][0] + d0[0] / l0 * r.w[0], P[0][1] + d0[1] / l0 * r.w[0]], ...L, [P[n - 1][0] + d1[0] / l1 * r.w[n - 1], P[n - 1][1] + d1[1] / l1 * r.w[n - 1]], ...Rt.reverse()];
  return r.ip = pts.map(([a, b]) => iso(a, b)); }
/* 12/8 BK '갈라진 틈 디자인이 성의 없어 보인다' → 찢긴 들쭉날쭉한 가장자리 + 풀·흙 턱 + 지층 바위 벽(아래로 갈수록 하늘빛) + 틈 사이로 낮 하늘·구름 + 가장자리 돌조각·뿌리·금. 모두 땅 조각 캐시에 한 번 굽는다. */
function r35Jag(r) { if (r.jp) return r.jp; const ip = r35RiftPoly(r), n = ip.length, out = []; let A = 0;
  for (let i = 0; i < n; i++) { const [a, b] = ip[i], [c, d] = ip[(i + 1) % n]; A += a * d - c * b; } const sg = A > 0 ? 1 : -1, ph1 = hsh(r.id, 3) * 9, ph2 = hsh(r.id, 5) * 9;
  for (let i = 0; i < n; i++) { const [ax, ay] = ip[i], [bx, by] = ip[(i + 1) % n], L = hyp(bx - ax, by - ay) || 1, k = Math.max(1, Math.round(L / 4.5)), nx = -(by - ay) / L * sg, ny = (bx - ax) / L * sg;
    for (let j = 0; j < k; j++) { const u = j / k, q = out.length, h1 = hsh(r.id * 7 + q, 31), h2 = hsh(r.id + q * 3, 47);
      let d = 1.8 * Math.sin(q * .5 + ph1) + 1.1 * Math.sin(q * 1.37 + ph2) + (h1 - .5) * 2.6; if (h2 < .07) d -= 3.5 + h1 * 3; else if (h2 > .95) d += 2.5; /* 떨어져 나간 자리(바깥으로 패임)·튀어나온 턱 */
      const px = ax + (bx - ax) * u + nx * d, py = ay + (by - ay) * u + ny * d, D = 25 + 6 * Math.sin(q * .17 + ph1) + 3 * Math.sin(q * .45 + ph2); /* 벽 깊이: 느리게 오르내림 */
      out.push({ x: px, y: py, nx, ny, h1, h2, D, s: Math.sin(q * .23 + ph2) }); } }
  const m = out.length; for (let i = 0; i < m; i++) if (hsh(r.id * 5 + i, 53) < .07) { const A2 = 9 + hsh(i, 54) * 12, w = 3 + Math.floor(hsh(i, 55) * 3); for (let o = -w; o <= w; o++) out[(i + o + m) % m].D += A2 * Math.pow(1 - Math.abs(o) / (w + 1), 1.6); } /* 넓적하게 매달린 바위 끝 몇 개 */
  return r.jp = out; }
function r35Punch(Wd, s, g, c) { if (!c || c.r35p || !Wd.rifts || !Wd.rifts.length) return; c.r35p = 1; const S = c.width / g.tw, gx = c.getContext('2d');
  for (const r of Wd.rifts) { if (r.m !== s.k) continue; const J = r35Jag(r), xs = J.map(p => p.x), ys = J.map(p => p.y), bx0 = Math.min(...xs) - 24, bx1 = Math.max(...xs) + 24, by0 = Math.min(...ys) - 24, by1 = Math.max(...ys) + 24;
    if (bx1 < g.tox || bx0 > g.tox + g.tw || by1 < g.toy || by0 > g.toy + g.th) continue;
    const path = f => { const p = new Path2D(); J.forEach((q, i) => { const y = q.y + f(q); i ? p.lineTo(q.x, y) : p.moveTo(q.x, y); }); p.closePath(); return p; }, both = (a, b) => { const p = new Path2D(); p.addPath(a); p.addPath(b); return p; };
    const p0 = path(() => 0), pD = path(q => q.D), soil = path(q => 5 + q.s * 1.5), back = J.filter(q => q.ny > .3), front = J.filter(q => q.ny < -.3);
    gx.save(); gx.setTransform(S, 0, 0, S, -g.tox * S, -g.toy * S); gx.lineJoin = 'round'; gx.lineCap = 'round';
    /* 가장자리 둘레 흙 자국(무너진 자리) — 구멍보다 먼저, 땅 위에 */
    for (const q of J) if (q.h2 < .07 || q.h2 > .93) { gx.fillStyle = 'rgba(112,82,52,.38)'; gx.beginPath(); gx.ellipse(q.x - q.nx * 4, q.y - q.ny * 3, 7 + q.h1 * 5, 3 + q.h1 * 1.5, 0, 0, TAU); gx.fill(); }
    gx.save(); gx.clip(p0);
    /* 1) 틈 사이 낮 하늘 + 구름 */
    { const sk = gx.createLinearGradient(0, by0 + 20, 0, by1 - 10); sk.addColorStop(0, '#8fc0e4'); sk.addColorStop(.55, '#b9daf0'); sk.addColorStop(1, '#e6f3fb'); gx.fillStyle = sk; gx.fill(p0);
      const C = r35RiftPoly(r), m = C.length >> 1; for (let i = 0; i < m; i += 2) { const [ax, ay] = C[i], [bx, by] = C[C.length - 1 - i], cx = (ax + bx) / 2, cy = (ay + by) / 2 + 30 + hsh(r.id + i, 9) * 14, rr = 16 + hsh(r.id + i, 11) * 14;
        for (let k = 0; k < 3; k++) { const ox = cx + (k - 1) * rr * .8, oy = cy + (k === 1 ? -rr * .25 : 0), gr = gx.createRadialGradient(ox, oy, 1, ox, oy, rr); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.6, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gx.fillStyle = gr; gx.beginPath(); gx.ellipse(ox, oy, rr, rr * .55, 0, 0, TAU); gx.fill(); } } }
    /* 2) 바위 벽(구멍 − 깊이만큼 내린 구멍) */
    gx.save(); gx.clip(both(p0, pD), 'evenodd');
    gx.fillStyle = '#6e5644'; gx.fill(p0); { const rp = rockPat(); if (rp) { gx.fillStyle = rp; gx.fill(p0); } }
    for (let j = 1; j <= 8; j++) { gx.fillStyle = j < 6 ? 'rgba(30,20,22,.08)' : 'rgba(150,186,218,.1)'; gx.fill(path(q => q.D * j / 9)); } /* 깊을수록 어둡게, 맨 아래는 하늘빛(공기 원근) */
    for (const [dy, a] of [[11, .38], [17, .3], [24, .24]]) { gx.strokeStyle = `rgba(40,26,18,${a})`; gx.lineWidth = 1.1; gx.stroke(path(q => dy + q.s * 2)); gx.strokeStyle = 'rgba(255,226,186,.13)'; gx.lineWidth = .9; gx.stroke(path(q => dy + 1.6 + q.s * 2)); } /* 지층 */
    for (const q of back) if (q.h1 > .82) { const L = q.D * (.45 + q.h2 * .4), w = (q.h2 - .5) * 3; gx.strokeStyle = 'rgba(32,22,16,.5)'; gx.lineWidth = 1.1; gx.beginPath(); gx.moveTo(q.x, q.y + 6); gx.lineTo(q.x + w, q.y + 6 + L * .5); gx.lineTo(q.x - w * .5, q.y + 6 + L); gx.stroke(); gx.strokeStyle = 'rgba(255,230,190,.16)'; gx.beginPath(); gx.moveTo(q.x + 1.2, q.y + 7); gx.lineTo(q.x + w + 1.2, q.y + 6 + L * .5); gx.stroke(); } /* 세로 금 */
    gx.fillStyle = '#4e331e'; gx.fill(both(p0, soil), 'evenodd'); gx.fillStyle = 'rgba(20,12,8,.35)'; gx.fill(both(path(q => 5 + q.s * 1.5), path(q => 8 + q.s * 1.5)), 'evenodd'); /* 풀 밑 흙층 + 그 밑 그늘 */
    gx.restore();
    gx.strokeStyle = 'rgba(58,44,40,.55)'; gx.lineWidth = 1.4; gx.stroke(pD); /* 매달린 바위 아래 끝 */
    /* 뿌리(하늘까지 늘어지는 것도) · 떨어지는 부스러기 */
    for (const q of back) if (q.h2 > .38 && q.h2 < .5) { const L = 10 + q.h1 * (q.D + 10), sw = (q.h1 - .5) * 8; gx.strokeStyle = '#5e4a2c'; gx.lineWidth = 1.2; gx.beginPath(); gx.moveTo(q.x, q.y + 3); gx.quadraticCurveTo(q.x + sw, q.y + L * .55, q.x - sw * .4, q.y + L); gx.stroke(); gx.lineWidth = .7; gx.beginPath(); gx.moveTo(q.x + sw * .3, q.y + L * .5); gx.lineTo(q.x + sw * .3 + 3, q.y + L * .5 + 5); gx.stroke(); }
    gx.fillStyle = 'rgba(78,60,46,.7)'; for (const q of back) if (q.h2 > .7 && q.h2 < .74) { for (let k = 0; k < 3; k++) { const z = 1 + hsh(q.x | 0, k) * 1.6; gx.fillRect(q.x + (k - 1) * 4, q.y + q.D + 6 + k * 7 + q.h1 * 6, z, z); } }
    gx.restore();
    /* 3) 가장자리: 짙은 테 + 뒤쪽 풀 턱(벽 위로 늘어짐) + 앞쪽 풀잎(틈 위로 삐죽) */
    gx.strokeStyle = 'rgba(42,30,20,.7)'; gx.lineWidth = 1.6; gx.stroke(p0);
    { const lip = new Path2D(), sh = new Path2D(); for (const q of back) { if (q.h1 > .55) continue; const w = 4 + q.h2 * 6, d = q.h1 < .08 ? 7 + q.h2 * 5 : 2 + q.h2 * 3.5; for (const [P2, o] of [[sh, 2], [lip, 0]]) { P2.moveTo(q.x - w, q.y - 1.5); P2.bezierCurveTo(q.x - w * .6, q.y + d + o, q.x + w * .6, q.y + d + o, q.x + w, q.y - 1.5); P2.closePath(); } } /* 풀 턱: 겹친 둥근 자락(테 없이) + 그 밑 그늘 */
      gx.fillStyle = 'rgba(30,22,12,.35)'; gx.fill(sh); gx.fillStyle = '#5f9a3c'; gx.fill(lip); gx.save(); gx.translate(0, -1.2); gx.fillStyle = '#74ad4a'; gx.fill(lip); gx.restore(); gx.fillStyle = 'rgba(190,230,120,.35)'; for (const q of back) if (q.h1 < .35) { gx.beginPath(); gx.ellipse(q.x, q.y, 2.2, .9, 0, 0, TAU); gx.fill(); } }
    gx.fillStyle = '#5c9a3a'; for (const q of front) if (q.h1 < .55) { const t = 3 + q.h2 * 4, lean = (q.h1 - .27) * 6; gx.beginPath(); gx.moveTo(q.x - 2, q.y + 1.5); gx.lineTo(q.x + lean, q.y - t); gx.lineTo(q.x + 1.6, q.y + 1.5); gx.closePath(); gx.fill(); }
    gx.strokeStyle = 'rgba(255,255,225,.38)'; gx.lineWidth = 1.2; gx.beginPath(); for (let i = 0; i < J.length; i++) { const q = J[i], o = J[(i + 1) % J.length]; if (q.ny < -.3 && o.ny < -.3) { gx.moveTo(q.x, q.y + 1.6); gx.lineTo(o.x, o.y + 1.6); } } gx.stroke(); /* 앞 턱에 햇빛 */
    /* 4) 땅으로 번진 금 + 가장자리 돌조각 */
    gx.strokeStyle = 'rgba(56,42,28,.6)'; gx.lineWidth = 1.2; for (let i = 0; i < J.length; i += 1) { const q = J[i]; if (hsh(r.id + i, 61) > .045) continue; let px = q.x, py = q.y; gx.beginPath(); gx.moveTo(px, py); for (let k = 0; k < 3; k++) { px += -q.nx * (5 + hsh(i, k) * 5) + (hsh(k, i) - .5) * 6; py += -q.ny * (3 + hsh(i, k + 3) * 3) + (hsh(k + 5, i) - .5) * 3; gx.lineTo(px, py); } gx.stroke(); }
    for (let i = 0; i < J.length; i++) { const q = J[i], hc = hsh(r.id * 3 + i, 71); if (hc > .06) continue; const z = 3 + hsh(i, 72) * 3.5, ox = q.x - q.nx * (3 + z), oy = q.y - q.ny * (2 + z * .5) - (q.ny > 0 ? 2 : 0);
      gx.fillStyle = 'rgba(40,40,20,.25)'; gx.beginPath(); gx.ellipse(ox + 1, oy + z * .45, z * 1.15, z * .42, 0, 0, TAU); gx.fill();
      const pt = [0, 1, 2, 3, 4].map(k => { const a = k / 5 * TAU + hc * 40, rr = z * (.75 + hsh(i + k, 73) * .35); return [ox + Math.cos(a) * rr, oy + Math.sin(a) * rr * .7]; });
      gx.fillStyle = '#8c7b69'; gx.beginPath(); pt.forEach(([a, b], k) => k ? gx.lineTo(a, b) : gx.moveTo(a, b)); gx.closePath(); gx.fill(); gx.strokeStyle = 'rgba(46,34,26,.7)'; gx.lineWidth = .9; gx.stroke();
      gx.fillStyle = 'rgba(236,224,204,.55)'; gx.beginPath(); gx.ellipse(ox - z * .2, oy - z * .3, z * .5, z * .22, -.2, 0, TAU); gx.fill(); }
    gx.restore(); } }
/* ---- 3) 하늘 건너기 ---- */
const r35Links = () => (G && G.Wd && G.Wd.links) || [];
const r35Open = (L, sd) => sd === 1 || !(G.Wd.bridges[L.ia] || {}).broken; /* sd 0: A→B(끊어진 다리가 막음), 1: B→A(돌아오기는 늘) */
function r35Land(p) { const W = G.Wd; for (let d = 0; d < 4; d += .35) for (let j = 0; j < 12; j++) { const a = j / 12 * TAU, x2 = p[0] + Math.cos(a) * d, y2 = p[1] + Math.sin(a) * d; if (walk(W, x2, y2) && walk(W, x2 + .3, y2) && walk(W, x2 - .3, y2) && walk(W, x2, y2 + .3) && walk(W, x2, y2 - .3)) return [x2, y2]; if (!d) break; } return p; }
function r35Go(L, sd) { const P = G.P; if (!L || R35.gl || P.dead || !r35Open(L, sd)) return false; const [x1, y1] = r35Land(sd ? L.ra : L.rb), dd = hyp(x1 - P.x, y1 - P.y);
  R35.gl = { G, L, sd, t: 0, dur: clamp(dd / 9, 1.25, 1.8), x0: P.x, y0: P.y, x1, y1 }; P.path = null; P.tgt = null; P.goal = null; P.dash = null; P.dodge = 0; P.pend = null; P.an = 'idle'; P.at = 0; P.dir = w2dir(x1 - P.x, y1 - P.y);
  sfx('dodge'); G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 1.4, t: 0, life: .4, c: '#cfefff' }); P.flags.r35gl = (P.flags.r35gl || 0) + 1; return true; }
function r35Tick(dt) { const gl = R35.gl, P = G.P; if (gl.G !== G) { R35.gl = null; return; } gl.t += dt; const u = Math.min(1, gl.t / gl.dur), e = u * u * (3 - 2 * u);
  P.x = gl.x0 + (gl.x1 - gl.x0) * e; P.y = gl.y0 + (gl.y1 - gl.y0) * e; P.inv0 = Math.max(P.inv0, .35); P.an = 'idle'; P.hurt = 0;
  if (Math.random() < dt * 30) G.parts.push({ k: 'puff', x: P.x + rnd(-.3, .3), y: P.y + rnd(-.3, .3), z: 40 + Math.sin(u * Math.PI) * 60, vx: -(gl.x1 - gl.x0) / gl.dur * .3, vy: -(gl.y1 - gl.y0) / gl.dur * .3, vz: rnd(-10, 10), t: 0, life: .7, c: 'rgba(255,255,255,.8)', s: rnd(4, 8) });
  if (u >= 1) { R35.gl = null; P.inv0 = Math.max(P.inv0, .5); P.safe = [P.x, P.y]; G.shake = Math.max(G.shake, 3); G.fx.push({ k: 'ring', x: P.x, y: P.y, r: 1.8, t: 0, life: .45, c: '#cfefff' }); for (let i = 0; i < 8; i++) G.parts.push({ k: 'dust', x: P.x, y: P.y, z: 0, vx: rnd(-2.5, 2.5), vy: rnd(-2.5, 2.5), vz: rnd(30, 80), t: 0, life: .5, c: 'rgba(240,240,230,.8)', s: rnd(3, 6) }); noise(.18, .22, 260, .6); } }
const r35H = () => { const gl = R35.gl; if (!gl || gl.G !== G) return 0; const u = Math.min(1, gl.t / gl.dur); return Math.sin(u * Math.PI) * 78 + Math.sin(u * Math.PI * 3) * 6 * Math.sin(u * Math.PI); };
{ const f = playerMove; playerMove = function (dt) { if (R35.gl) return r35Tick(dt); const r = f.apply(this, arguments), P = G.P;
  if (!P.dead && !(P.dodge > 0) && !P.dash) for (const L of r35Links()) for (const sd of [0, 1]) { const p = sd ? L.pb : L.pa; if (hyp(P.x - p[0], P.y - p[1]) < .75 && r35Open(L, sd)) { r35Go(L, sd); return r; } } /* 발판 끝에 올라서면 바로 */
  return r; }; }
/* 건너는 동안은 공격·구르기·맞기 없음 */
{ const f = castSkill; castSkill = function () { if (R35.gl) return; return f.apply(this, arguments); }; }
{ const f = castUlt; castUlt = function () { if (R35.gl) return; return f.apply(this, arguments); }; }
{ const f = basicAttack; basicAttack = function () { if (R35.gl) return; return f.apply(this, arguments); }; }
{ const f = doDodge; doDodge = function () { if (R35.gl) return; return f.apply(this, arguments); }; }
{ const f = hurtPlayer; hurtPlayer = function () { if (R35.gl) return; return f.apply(this, arguments); }; }
{ const f = near; near = function () { const r = f.apply(this, arguments), P = G.P; if (G.near || P.dead || R35.gl) return r;
  for (const L of r35Links()) for (const sd of [0, 1]) { const p = sd ? L.pb : L.pa; if (hyp(P.x - p[0], P.y - p[1]) < 2.4 && r35Open(L, sd)) { G.near = { k: 'glide', label: '하늘 건너기', L, sd }; return r; } } return r; }; }
{ const f = interact; interact = function () { const n = G.near; if (n && n.k === 'glide') { r35Go(n.L, n.sd); return; } return f.apply(this, arguments); }; }
/* 다른 땅을 누르면: 내 땅의 열린 발판으로 걸어감(휴대폰) */
{ const f = clickWorld; clickWorld = function (px, py) { const r = f.apply(this, arguments), P = G.P, Wd = G.Wd; if (!Wd.mk || !P.path || P.goal || P.tgt) return r;
  const mOf = (a, b) => { const X = Math.floor(a), Y = Math.floor(b); return Wd.inb(X, Y) ? Wd.mk[Wd.id(X, Y)] : -1; }, me = mOf(P.x, P.y), to = mOf(P.path[0], P.path[1]); if (me < 0 || to < 0 || to === me) return r;
  let best = null, bd = 1e9; for (const L of Wd.links) for (const sd of [0, 1]) { if ((sd ? L.b : L.a) !== me || !r35Open(L, sd)) continue; const other = sd ? L.a : L.b, p = sd ? L.pb : L.pa, d = hyp(p[0] - P.x, p[1] - P.y) + (other === to ? 0 : 40) + Math.abs(other - to) * 30; if (d < bd) { bd = d; best = p; } }
  if (best) P.path = [best[0], best[1]]; return r; }; }
{ const f = drawHero; drawHero = function (P) { const h = P === G.P ? r35H() : 0; if (!h) return f.apply(this, arguments); const [sx, sy] = iso(P.x, P.y), t = G.t;
  x.save(); x.globalAlpha = .9; for (let i = 0; i < 5; i++) { const a = i * 1.3 + t * 4; x.fillStyle = i % 2 ? 'rgba(255,255,255,.85)' : 'rgba(220,238,255,.85)'; x.beginPath(); x.ellipse(sx + Math.cos(a) * 12, sy - h + 4 + Math.sin(a) * 3, 13 - i, 6 - i * .6, 0, 0, TAU); x.fill(); } x.restore(); /* 발밑 바람 구름 */
  x.save(); x.translate(0, -h); const r = f.apply(this, arguments); x.restore(); return r; }; }
/* 발판·바람길 그림(바닥 단계) */
{ const f = edgeGround; edgeGround = function () { const r = f.apply(this, arguments); if (G.Wd.links) r35Pads(); return r; }; }
function r35Pads() { const P = G.P, t = G.t; let me = null, md = 10; for (const L of r35Links()) for (const sd of [0, 1]) { const p = sd ? L.pb : L.pa, d = hyp(p[0] - P.x, p[1] - P.y); if (d < md && r35Open(L, sd)) { md = d; me = p; } }
  for (const L of r35Links()) for (const sd of [0, 1]) { const p = sd ? L.pb : L.pa; if (hyp(p[0] - P.x, p[1] - P.y) > 22) continue; const op = r35Open(L, sd), [ax, ay] = iso(p[0], p[1]), q = sd ? L.ra : L.rb;
    if (!op) continue;
    x.save(); const pu = .5 + Math.sin(t * 3 + sd) * .5, gg = x.createRadialGradient(ax, ay, 2, ax, ay, 40); gg.addColorStop(0, `rgba(190,240,255,${.55 + pu * .2})`); gg.addColorStop(1, 'rgba(190,240,255,0)'); x.fillStyle = gg; x.beginPath(); x.ellipse(ax, ay, 40, 20, 0, 0, TAU); x.fill();
    x.lineCap = 'round'; for (let k = 0; k < 3; k++) { const a0 = t * 2.4 + k * TAU / 3; x.strokeStyle = k ? 'rgba(255,255,255,.85)' : '#9fe4ff'; x.lineWidth = 3; x.beginPath(); x.ellipse(ax, ay - 2, 24, 12, 0, a0, a0 + 1.6); x.stroke(); }
    if (p === me && !R35.gl) { const [bx, by] = iso(q[0], q[1]), dx = bx - ax, dy = by - ay, l = hyp(dx, dy) || 1, ux = dx / l, uy = dy / l; /* 건너편까지 바람 줄(흘러가는 점선) */
      x.setLineDash([10, 14]); x.lineDashOffset = -t * 40; x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(ax + ux * 26, ay + uy * 26); x.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 70, bx, by - 6); x.stroke(); x.setLineDash([]);
      for (let k = 0; k < 2; k++) { const o = ((t * .8 + k * .5) % 1) * 14 + 4, cx2 = ax + ux * o, cy2 = ay + uy * o - 2; x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.moveTo(cx2 + ux * 7, cy2 + uy * 7); x.lineTo(cx2 - uy * 6 - ux * 3, cy2 + ux * 6 - uy * 3); x.lineTo(cx2 + uy * 6 - ux * 3, cy2 - ux * 6 - uy * 3); x.closePath(); x.fill(); } }
    x.restore(); } }
/* ---- 4) 무리 자리 ---- */
function r35Cands(Wd, k) { const out = [], ends = [], s = Wd.islands[k]; for (const b of Wd.bridges) for (const c of b.cells) ends.push([c % Wd.W + .5, ((c / Wd.W) | 0) + .5]);
  for (const L of Wd.links) ends.push(L.pa, L.pb, L.ra, L.rb); const avoid = [...(Wd.wps || []).map(w => [w.x, w.y]), ...Object.values(Wd.npcAt || {})];
  const r = Math.ceil(s.r * 2.2); for (let y = Math.floor(s.cy - r); y <= s.cy + r; y++) for (let x2 = Math.floor(s.cx - r); x2 <= s.cx + r; x2++) { if (!Wd.inb(x2, y)) continue; const i = Wd.id(x2, y), t = Wd.g[i]; if (Wd.isl[i] !== k || (t !== 1 && t !== 2) || Wd.ed[i] < 1.8) continue;
    const px = x2 + .5, py = y + .5; let ok = 1; for (let oy = -1; oy <= 1 && ok; oy++) for (let ox = -1; ox <= 1; ox++) if (!walk(Wd, px + ox * .9, py + oy * .9)) { ok = 0; break; } if (!ok) continue;
    if (ends.some(e => hyp(e[0] - px, e[1] - py) < 5) || avoid.some(e => hyp(e[0] - px, e[1] - py) < 3.5)) continue; out.push([px, py, Wd.ed[i]]); }
  return out; }
function r35Spot(pk) { const Wd = G.Wd, s = Wd.islands[pk.isl]; if (!s || !Wd.ed || !Wd.masses) return null; const M = Wd.masses[s.m]; if (!M || M.kind === 'town' || M.kind === 'rock') return null;
  const CS = Wd.r35cs || (Wd.r35cs = {}), L = CS[pk.isl] || (CS[pk.isl] = r35Cands(Wd, pk.isl)); if (!L.length) return null; const N = Wd.r35n || (Wd.r35n = {}), j = N[pk.isl] = (N[pk.isl] || 0) + 1;
  const edge = !pk.nest && j % 2 === 0, oth = G.packs.filter(q => q !== pk && (q.r35 || q.boss)).map(q => [q.x, q.y]), rr = srand(Wd.seed + pk.isl * 131 + j * 17); let best = null, bs = -1e9;
  for (let pass = 0; pass < 2 && !best; pass++) for (const c of L) { if (!pass && (edge ? c[2] > 3 : c[2] < 4.2)) continue; let dm = 12; for (const o of oth) dm = Math.min(dm, hyp(o[0] - c[0], o[1] - c[1])); const sc = dm + rr() * 1.2; if (sc > bs) { bs = sc; best = c; } }
  return best; }
{ const f = spawnPack; spawnPack = function (pk) { if (!pk.r35 && !pk.boss && !pk.tw && G.Wd.masses && !twOn()) { pk.r35 = 1; const p = r35Spot(pk); if (p) { pk.x = p[0]; pk.y = p[1]; pk.bs = null; } } return f.apply(this, arguments); }; }
{ const f = spawnAll; spawnAll = function () { const r = f.apply(this, arguments), Wd = G.Wd; if (!Wd.masses || twOn()) return r;
  for (const M of Wd.masses) { if (!M.big) continue; for (const k of M.regs) { const T = G.packs.filter(q => q.isl === k && !q.nest && !q.boss && !q.lead && !q.r35x); if (!T.length) continue; const t = T[T.length - 1];
    const pk = { isl: k, x: t.x, y: t.y, lv: t.lv, kinds: t.kinds.slice(), n: t.n, elite: 0, r35x: 1 }; G.packs.push(pk); spawnPack(pk); } }
  return r; }; }
/* 예전 저장(위치)이 새 땅에서 못 걷는 자리면 마을로 */
{ const f = startGame; startGame = function () { const r = f.apply(this, arguments), P = G.P; R35.gl = null; if (!walk(G.Wd, P.x, P.y)) { const T = G.Wd.islands[G.Wd.town], p = r35Land([T.cx + 1.5, T.cy + 2.5]); P.x = p[0]; P.y = p[1]; G.cam = [P.x, P.y]; } return r; }; }
{ const f = update; update = function (dt) { if (DEBUG && window.__sky && !window.__sky.r35) Object.assign(window.__sky, { r35: () => R35, glide: (i, sd) => r35Go(G.Wd.links[i], sd || 0), links: () => G.Wd.links, ground: (x2, y2) => ground(G.Wd, x2, y2), riftAt: (x2, y2) => riftAt(G.Wd, x2, y2), land: q => r35Land(q) }); return f.apply(this, arguments); }; }
/* 건너는 동안 카메라도 떠오른 주인공 쪽으로(휴대폰에서 위 칸에 붙지 않게) */
{ const f = bossCam; bossCam = function () { const r = f.apply(this, arguments), h = r35H(); if (!h) return r; const d = h * .85 / TH; return [r[0] - d, r[1] - d]; }; }
