/* ---------- 글씨 줄이기 (BK 12/7 '글씨가 많으면 재미가 반감되고 피로도') ----------
   알림은 첫 마디(머리)만 크게. 뒷설명은 그 알림을 처음 볼 때만 작게 한 줄. 두 번째부터는 머리만.
   이미 본 알림은 이 기기에 저장(localStorage 'sky_seen'). 휴대폰·PC, 한국어·영어 같은 규칙. */
const SEEN = new Set();
try { for (const k of JSON.parse(localStorage.getItem('sky_seen') || '[]')) SEEN.add(k); } catch (e) {}
function seenMark(k) { if (SEEN.has(k)) return true; SEEN.add(k); if (SEEN.size > 600) SEEN.delete(SEEN.values().next().value); try { localStorage.setItem('sky_seen', JSON.stringify([...SEEN])); } catch (e) {} return false; }
const seenKey = s => String(s).replace(/[\d,.%+]+/g, '#').slice(0, 40);
function msgSplit(s) { s = String(s); if (s[0] === '⚠') return [s, ''];
  let best = -1, cut = 0; for (const [d, keep] of [['! ', 1], ['!', 1], [' · ', 0], ['. ', 1], [': ', 1]]) { const i = s.indexOf(d); if (i > 3 && (best < 0 || i < best)) { best = i; cut = i + (keep ? 1 : 0); if (d === '!' && i === s.length - 1) best = -1; } }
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
  if (goal) h += `<p style="margin:6px 0;padding:5px 9px;border-radius:8px;background:rgba(255,214,120,.14);color:#ffd98a;font-weight:700">🎯 ${esc(goal)}</p>`;
  if (lines.length > 1) h += `<details style="margin:2px 0 6px;color:#cbb89a"><summary style="cursor:pointer;font-size:12px;color:#a98">💬 더 듣기</summary>${lines.slice(1).map(l => '<p>' + esc(l) + '</p>').join('')}</details>`;
  return h; }
