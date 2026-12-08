/* ---------- r28 (PC 블라인드 평가 r27: 거리 눈금 글씨 겹침 · 흐린 거리표 · 어둠 굴 이름표 잘림 · 빈 체력바 · 싸움 속 영화 띠 · 영어 줄바꿈) ----------
   1) r28Wrap: 짧은 카드 글을 줄 길이가 고르게 나눔(스토어 05 영어 갈래 카드 'you.'가 혼자 한 줄).
   2) r28BarTop: 적 체력바를 그림 칸 높이(c[3]) 대신 그 방향 그림의 실제 몸 꼭대기 바로 위에(돌 병정·돌 쏘개는 칸 위가 비어 막대가 몸 없이 떠 보였음).
   3) r28LateAdd/r28Late: 땅 위 이름표 가운데 깊이 순서로 그려져 뒤 그림(적·주인공·효과)에 덮이던 것(어둠 굴 '권장 Lv')을 칸은 그 자리에서 잡고(lblPut) 그리기는 맨 나중에.
   4) 날리기 큰 장면의 위아래 영화 띠(tmoBars)는 싸움 중(보스 띠가 있거나 둘레 9칸 안에 쫓아오는 적)에는 안 그림 — 6장 싸움·보스 사진의 검은 띠.
   5) '프레임 보기' 글씨를 PC 큰 화면에서 HUD 배율만큼 키움(1080p에서 11px라 안 보였음). */
function r28Wrap(s, tw, maxL) { const ws = String(s).split(' '), W = t => x.measureText(t).width;
  const lay2 = lim => { const L = []; let ln = ''; for (const w of ws) { const t = ln ? ln + ' ' + w : w; if (W(t) > lim && ln) { L.push(ln); ln = w; } else ln = t; } if (ln) L.push(ln); return L; };
  let L = lay2(tw); if (L.length <= 1) return L.slice(0, maxL); const n = Math.min(L.length, maxL);
  let lo = W(ws.join(' ')) / n, hi = tw; for (let k = 0; k < 12; k++) { const mid = (lo + hi) / 2; if (lay2(mid).length <= n) hi = mid; else lo = mid; } /* n줄에 들어가는 가장 좁은 너비 */
  L = lay2(hi); return L.slice(0, maxL); }
const R28T = {};
function r28Top(spr, row, c) { const k = spr + '|' + row; if (R28T[k] != null) return R28T[k]; const im = IM[spr]; if (!im || !(im.naturalWidth || im.width)) return c[3] * .15;
  let t = c[3] * .15; try { const cv = document.createElement('canvas'); cv.width = c[0]; cv.height = c[1]; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, row * c[1], c[0], c[1], 0, 0, c[0], c[1]); const d = g.getImageData(0, 0, c[0], c[1]).data;
    outer: for (let y = 0; y < c[1]; y++) for (let xx = 0; xx < c[0]; xx++) if (d[(y * c[0] + xx) * 4 + 3] > 140) { t = y; break outer; } } catch (e) {}
  return R28T[k] = t; }
function r28BarTop(m, c, sy, sc0) { const t = r28Top(m.D.spr, m.dir || 0, c), ky = typeof mobShape === 'function' ? mobShape(m.D)[1] : 1; return sy - Math.max(8, (c[3] - t) * sc0 * ky) - 6; }
const R28L = { n: -1, q: [] };
function r28LateAdd(f) { if (R28L.n !== G.drawN) { R28L.n = G.drawN; R28L.q.length = 0; } if (R28L.q.length < 32) R28L.q.push([x.getTransform(), f]); }
function r28Late() { if (R28L.n !== G.drawN) { R28L.q.length = 0; return; } for (const [T, f] of R28L.q.splice(0)) { x.save(); x.setTransform(T); x.globalAlpha = 1; try { f(); } finally { x.restore(); } } x.globalAlpha = 1; }
function r28Fight() { if (!G || !G.P) return false; if (G.bossBandR) return true; const P = G.P; for (const m of G.mobs) if (!m.dead && !m.toss && !m.fl && m.st !== 'idle' && hyp(m.x - P.x, m.y - P.y) < 9) return true; return false; }
{ const f = tmoBars; tmoBars = function () { if (r28Fight()) { TMO.bar = 0; return; } return f.apply(this, arguments); }; }
{ const f = perfTick; perfTick = function () { const r = f.apply(this, arguments); if (PERF.el && !PERF.el.hidden) { const v = (TOUCH.on ? 11 : Math.round(11 * Math.max(1, hudK(lay.cw, lay.ch)))) + 'px'; if (PERF.el.style.fontSize !== v) PERF.el.style.fontSize = v; } return r; }; }
