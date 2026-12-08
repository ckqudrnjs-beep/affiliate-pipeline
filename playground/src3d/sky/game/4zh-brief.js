/* ---------- 글씨 줄이기 (BK 12/7 '글씨가 많으면 재미가 반감되고 피로도') ----------
   알림은 첫 마디(머리)만 크게. 뒷설명은 그 알림을 처음 볼 때만 작게 한 줄. 두 번째부터는 머리만.
   이미 본 알림은 이 기기에 저장(localStorage 'sky_seen'). 휴대폰·PC, 한국어·영어 같은 규칙. */
const SEEN = new Set();
try { for (const k of JSON.parse(localStorage.getItem('sky_seen') || '[]')) SEEN.add(k); } catch (e) {}
function seenMark(k) { if (SEEN.has(k)) return true; SEEN.add(k); if (SEEN.size > 600) SEEN.delete(SEEN.values().next().value); try { localStorage.setItem('sky_seen', JSON.stringify([...SEEN])); } catch (e) {} return false; }
const seenKey = s => String(s).replace(/[\d,.%+]+/g, '#').slice(0, 40);
/* r22: 따옴표(「」 “” "") 안의 구분 글자에서는 자르지 않음(영어 하루 의뢰 'Knock off the island: 6 " done!'이 둘로 쪼개졌음) */
function msgCut(s, d) { for (let i = s.indexOf(d); i >= 0; i = s.indexOf(d, i + 1)) { let q = 0, a = 0; for (let j = 0; j < i; j++) { const c = s[j]; if (c === '「' || c === '“') q++; else if ((c === '」' || c === '”') && q) q--; else if (c === '"') a ^= 1; } if (!q && !a) return i; } return -1; }
function msgSplit(s) { s = String(s); if (s[0] === '\u26A0' || s[0] === '!') return [s, ''];
  let best = -1, cut = 0; for (const [d, keep] of [['! ', 1], ['!', 1], [' · ', 0], ['. ', 1], [': ', 1]]) { const i = msgCut(s, d); if (i > 3 && (best < 0 || i < best)) { best = i; cut = i + (keep ? 1 : 0); if (d === '!' && i === s.length - 1) best = -1; } }
  if (best < 0) return [s, '']; const h = s.slice(0, cut).trim(), r = s.slice(best + (s.startsWith(' · ', best) ? 3 : s[best + 1] === ' ' ? 2 : 1)).trim(); return r ? [h, r] : [s, '']; }
/* 알림 한 개를 머리·뒷설명으로 나눠 그린다. 반환: 쓴 높이 */
function msgDraw(m, cx, y, mw, s) { if (!m.h) { const [h, r] = msgSplit(m.s); m.h = h; m.r = r && !seenMark(seenKey(m.s)) ? r : ''; }
  x.font = `700 ${13.5 * s}px system-ui`; const H = msgLines(m.h, mw), lh = 17 * s; let R = []; const lh2 = 13 * s;
  if (m.r) { x.font = `500 ${10.5 * s}px system-ui`; R = msgLines(m.r, mw); }
  x.font = `700 ${13.5 * s}px system-ui`; let w = Math.max(...H.map(l => x.measureText(l).width)); x.font = `500 ${10.5 * s}px system-ui`; for (const l of R) w = Math.max(w, x.measureText(l).width);
  w += 22; const h = H.length * lh + R.length * lh2 + 8 * s;
  x.fillStyle = 'rgba(30,24,18,.7)'; rr(cx - w / 2, y, w, h, 8); x.fill();
  x.fillStyle = m.c; x.font = `700 ${13.5 * s}px system-ui`; H.forEach((l, j) => x.fillText(l, cx, y + 4 * s + lh * j + 13 * s));
  if (R.length) { const a = x.globalAlpha; x.globalAlpha = a * .78; x.fillStyle = '#e8dcc8'; x.font = `500 ${10.5 * s}px system-ui`; R.forEach((l, j) => x.fillText(l, cx, y + 4 * s + lh * H.length + lh2 * j + 9 * s)); x.globalAlpha = a; }
  return h; }
/* 처음 몇 번만 보이는 설명(조작 안내·창 설명) */
function helpLeft(k, n) { const F = G.P.flags.help || (G.P.flags.help = {}); return (F[k] || 0) < n; }
function helpSeen(k) { const F = G.P.flags.help || (G.P.flags.help = {}); F[k] = (F[k] || 0) + 1; }
/* 대화: 첫 줄 + 할 일 한 줄만 보이고, 나머지 이야기는 '더 듣기'를 눌러야 펼쳐짐 */
function talkBody(lines, goal) { lines = lines || []; let h = lines.length ? '<p>' + esc(lines[0]) + '</p>' : '';
  if (goal) h += `<p style="margin:6px 0;padding:5px 9px;border-radius:8px;background:rgba(255,214,120,.14);color:#ffd98a;font-weight:700">${esc(goal)}</p>`;
  if (lines.length > 1) h += `<details style="margin:2px 0 6px;color:#cbb89a"><summary style="cursor:pointer;font-size:12px;color:#a98">더 듣기</summary>${lines.slice(1).map(l => '<p>' + esc(l) + '</p>').join('')}</details>`;
  return h; }
/* 피해 숫자 합치기 (r13 '숫자가 탑처럼 쌓여 적이 안 보임'): 같은 적에게 0.4초 안에 들어간 피해는 한 숫자로 더해 올리고, 화면의 피해 숫자는 6개까지(오래된 것부터 지움) */
function dmgNum(m, dmg, crit, o) { const q = G.txt.find(q => q.dm === m.id && q.t < .6 && !q.gone && G.t - (q.lh || 0) < .25); /* r20 '빠른 연타가 숫자 탑': 같은 적에게 0.25초 안에 이어 들어온 피해는 한 묶음(한 발) 숫자로 더함 */
  /* r23b '5·7·11이 약함': 크기·굵기·색을 내 평소 한 방(G.dAvg) 대비로(4zv-melee.js mzDmgK) — 작은 피해는 작고 회색, 큰 피해는 크고 옅은 금빛 */
  if (q) { q.dn += dmg; q.vn = (q.vn || 1) + 1; q.lh = G.t; q.big = q.big || crit; q.s = q.dn + (q.big ? '!' : ''); const K = mzDmgK(q.dn, o.tick && q.lo); q.lo = q.lo && K.lo; q.sz = Math.max(q.sz || 0, K.sz, Math.min(1, (q.vn - 1) * .14)); q.c = mzCol(q); q.t = Math.min(q.t, .06); return; } /* 묶음이 길수록 숫자가 커짐 */
  { const K = mzDmgK(dmg, o.tick), t = { x: m.x + rnd(-.25, .25), y: m.y + rnd(-.15, .15), z: 1.2, t: 0, s: crit ? dmg + '!' : String(dmg), big: crit, pop: 1, sz: K.sz, lo: K.lo, dm: m.id, dn: dmg, lh: G.t, vn: 1 }; t.c = mzCol(t); G.txt.push(t); }
  const N = G.txt.filter(q => q.dm != null); if (N.length > 4) { N.sort((a, b) => b.t - a.t); for (const q of N.slice(0, N.length - 4)) { const i = G.txt.indexOf(q); if (i >= 0) G.txt.splice(i, 1); } } }
/* 떠다니는 말 글씨('버팀!' '휘청!' '연계!' 등)는 화면에 2개까지: 새 것을 남기고 오래된 것부터 지움. 피해 숫자·경험·금화는 따로 */
function txtBudget() { const W = G.txt.filter(q => q.dm == null && !q.xpn && !q.gn && !q.wv /* r31: 엮기 이름은 지우지 않음 */ && q.t < 1.2 && !/^[+\-]?[\d,]+/.test(String(q.s)));
  if (W.length <= 2) return; W.sort((a, b) => a.t - b.t); for (const q of W.slice(2)) { const i = G.txt.indexOf(q); if (i >= 0) G.txt.splice(i, 1); } }
