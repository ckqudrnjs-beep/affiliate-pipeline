/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 기록 지키기: 별·숙제·날마다 최고 점수·판마다 가장 빠른 시간을 5락실 프로필 꾸러미(nr_bonus.ds)에 둔다. 사이트 밖에서 열면 이 기기에만(ds_save).
// 모양 { v 규칙 번호, s '3201…' 판마다 별, x 날짜를 모르는 옛 숙제 별, h '0372…' DAY0 부터 하루 한 글자(숙제 셋을 비트로), d {yyyymmdd: 점수} 최근 14일, b {판: 세 글자씩 36진수 걸음 수. 첫 칸 = 전체, 다음 칸들 = 사탕 1·2·3…개째} }
// 합치기는 서버(functions/api/profile.js mergeDs)와 사이트(build.py MD)가 한다: 별·숙제는 합집합, 시간은 빠른 쪽
import { RULES } from './sim.js';
export const DAY0 = Math.floor(Date.UTC(2026, 11, 27) / 864e5), LEVELN = 40;
export const dayIx = d => Math.floor(Date.UTC(Math.floor(d / 10000), Math.floor(d / 100) % 100 - 1, d % 100) / 864e5) - DAY0;
const pop = c => (c & 1) + (c >> 1 & 1) + (c >> 2 & 1), isO = x => !!x && typeof x === 'object' && !Array.isArray(x);
export const enc = a => a.map(v => Math.max(0, Math.min(46655, v | 0)).toString(36).padStart(3, '0')).join('');
export const dec = s => { const r = []; for (let i = 0; i + 3 <= s.length; i += 3) r.push(parseInt(s.slice(i, i + 3), 36)); return r; };
export const okRec = s => typeof s === 'string' && s.length >= 6 && s.length <= 120 && s.length % 3 === 0 && /^[0-9a-z]+$/.test(s) && dec(s)[0] >= 60;
export function clean(x) {
  x = isO(x) ? x : {}; const o = { v: RULES, s: /^[0-3]{1,40}$/.test(x.s) ? x.s : '', x: Math.max(0, Math.min(200, Math.floor(+x.x) || 0)), h: /^[0-7]{1,1500}$/.test(x.h) ? x.h : '', d: {}, b: {} };
  if (isO(x.d)) for (const k of Object.keys(x.d).filter(k => /^20\d{6}$/.test(k)).sort().slice(-14)) { const v = Math.floor(+x.d[k]); if (v > 0 && v < 1e7) o.d[k] = v; }
  if (isO(x.b) && x.v === RULES) for (const k of Object.keys(x.b)) if (+k >= 1 && +k <= LEVELN && okRec(x.b[k])) o.b[+k] = x.b[k]; // 규칙이 바뀌면 옛 시간은 견주지 않음
  return o;
}
export const starsOf = o => { const r = {}; for (let i = 0; i < o.s.length; i++) if (+o.s[i]) r[i + 1] = +o.s[i]; return r; };
export const homeworkStars = o => { let n = o.x; for (const c of o.h) n += pop(+c); return n; };
export const setStar = (o, n, v) => { const a = o.s.padEnd(n, '0').split(''); a[n - 1] = String(Math.max(+a[n - 1], Math.min(3, v))); o.s = a.join(''); };
export const homework = (o, day) => { const c = +(o.h[dayIx(day)] || 0); return [c & 1, c >> 1 & 1, c >> 2 & 1]; };
export const setHomework = (o, day, done) => { const i = dayIx(day); if (i < 0 || i >= 1500) return; const a = o.h.padEnd(i + 1, '0').split(''); a[i] = String(+a[i] | (done[0] ? 1 : 0) | (done[1] ? 2 : 0) | (done[2] ? 4 : 0)); o.h = a.join(''); };
export const setDay = (o, day, score) => { if (score > (o.d[day] || 0)) o.d[day] = score; for (const k of Object.keys(o.d).sort().slice(0, -14)) delete o.d[k]; };
// 더 빠르면 바꾸고 true. a = [전체 걸음 수, 사탕 1개째, 2개째, …]
export const setRec = (o, n, a) => { const p = o.b[n] && dec(o.b[n]); if (p && p[0] <= a[0]) return false; o.b[n] = enc(a); return true; };

const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('ds_' + k)); localStorage.setItem('ds_' + k, JSON.stringify(v)); } catch (e) { /* 저장 못 함 */ } return null; };
const site = () => { try { const PP = window.parent, B = PP !== window && PP.Bonus; return B && typeof B.ds === 'function' ? B : null; } catch (e) { return null; } };
// 언제나 새로 읽고, 고치고, 바로 적는다: 게임이 떠 있는 동안 프로필이 바뀌거나 다른 탭이 저장해도 옛 모습으로 덮지 않게
// 저장소가 막혔거나 가득 차서 못 적으면 창을 닫기 전까지 MEM 이 들고 있다(사람이 바뀌면 버림)
let MEM = null, memAt = 0;
const owner = () => { try { return localStorage.getItem('nr_pcode') || ''; } catch (e) { return ''; } };
const stored = () => { const B = site(); let o = null; try { o = B ? B.ds() : ls('save'); } catch (e) { /* 저장소를 못 읽음 */ } return clean(o); };
const join = (o, m) => { const s = starsOf(m); for (const k in s) setStar(o, +k, s[k]); o.x = Math.max(o.x, m.x); o.h = Array.from({ length: Math.max(o.h.length, m.h.length) }, (_, i) => +(o.h[i] || 0) | +(m.h[i] || 0)).join(''); for (const k in m.d) setDay(o, +k, m.d[k]); for (const k in m.b) setRec(o, +k, dec(m.b[k])); return o; };
export function load() { const o = stored(); if (MEM && MEM.w !== owner()) MEM = null; if (MEM && Date.now() - memAt > 3000) { memAt = Date.now(); edit(() => 0); return load(); } /* 자리가 났을 수 있으니 가끔 다시 적어 봄 */ return MEM ? join(o, MEM.o) : o; }
export function edit(fn) { const o = load(), r = fn(o); try { const B = site(); if (B) B.ds(o); else ls('save', o); } catch (e) { /* 저장 못 함 */ } const want = JSON.stringify(clean(o)); MEM = JSON.stringify(join(stored(), clean(o))) === JSON.stringify(stored()) ? null : { w: owner(), o: JSON.parse(want) }; return r; }
// 12/29 전에는 이 기기에만 따로 적었다(ds_stars·ds_dstar·ds_dch·ds_daily_*): 처음 열 때 한 번만 옮긴다
export function migrate() {
  try {
    if (localStorage.getItem('ds_moved')) return; const own = localStorage.getItem('ds_own'); if (own && own !== owner()) return; /* 다른 프로필로 바뀐 기기: 옛 별은 그 주인이 돌아올 때까지 그대로 둠(build.py own) */ const st = ls('stars'), dc = ls('dch'), ds = Math.floor(+ls('dstar')) || 0, days = [];
    for (let i = 0; i < localStorage.length; i++) { const m = /^ds_daily_(20\d{6})$/.exec(localStorage.key(i) || ''); if (m) days.push(+m[1]); }
    if (st || ds || days.length) edit(o => { if (isO(st)) for (const k in st) if (+k >= 1 && +k <= LEVELN && +st[k] >= 1) setStar(o, +k, Math.floor(+st[k])); let now = 0; if (isO(dc) && Array.isArray(dc.done) && +dc.d > 2e7) { setHomework(o, +dc.d, dc.done); now = dc.done.filter(Boolean).length; } o.x = Math.max(o.x, Math.min(200, Math.max(0, ds - now))); for (const d of days) setDay(o, d, Math.floor(+ls('daily_' + d)) || 0); });
    if (!MEM) localStorage.setItem('ds_moved', '1'); /* 정말로 적힌 것을 본 뒤에만. 자리가 모자랐으면 다음에 다시 옮김 */
  } catch (e) { /* 저장소가 막힌 브라우저 */ }
}
