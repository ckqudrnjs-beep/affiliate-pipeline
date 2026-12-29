// 쟁반 드리프트: 맵 기록 지키기. 이 브라우저의 기록(jb_rec3)을 5락실 프로필 꾸러미(nr_bonus.jb)에도 한 벌 둔다 → 복구 코드로 다른 기기에서도, 브라우저 저장이 지워져도 남는다.
// 꾸러미 모양 {v:1, c:{맵:[판 수, 최고 기록, 바퀴 기록…]}, top 실력, dash 빠른 출발을 해 봤나, dy·st 배달 장부}. 합칠 때는 늘 더 좋은 쪽(빠른 기록·큰 판 수). 서버 profile.js mergeJb, 사이트 build.py MJ 와 같은 규칙
const isO = x => !!x && typeof x === 'object' && !Array.isArray(x), okT = t => Number.isFinite(t) && t > 20 && t < 3600;
// 기록의 주인 표시(복구 코드 자체는 적지 않는다). build.py TBC 와 같은 셈
export const tag = c => { let h = 5381; for (const x of String(c).toUpperCase().replace(/[^A-Z0-9]/g, '')) h = (Math.imul(h, 33) ^ x.charCodeAt(0)) >>> 0; return h.toString(36); };
export function owner(get) { const c = get('nr_pcode'); if (c) return tag(c); const o = get('nr_pown'); return o && !o.startsWith('to:') ? tag(o) : ''; }
export const pack = D => { const c = {}; for (const id in D.c) { const r = D.c[id]; if (r.n || r.rec) c[id] = [r.n, r.rec, ...r.laps].map(v => Math.round(v * 1e4) / 1e4); } return { v: 1, c, top: D.top, dash: D.dash ? 1 : 0, ...(Object.keys(D.dy).length ? { dy: D.dy, st: D.st } : {}) }; };
// 배달 장부: dy = {날 번호: [맵, 그날 가장 빠른 기록]} 최근 40일, st = 도장 수(줄지 않음)
export function days(a, b) {
  const dy = {}; for (const q of [a, b]) if (isO(q) && isO(q.dy)) for (const d in q.dy) { const v = q.dy[d]; if (/^\d{5}$/.test(d) && Array.isArray(v) && typeof v[0] === 'string' && okT(v[1]) && (!dy[d] || (v[0] === dy[d][0] && v[1] < dy[d][1]))) dy[d] = [v[0], v[1]]; }
  const K = Object.keys(dy).sort(); for (const d of K.slice(0, -40)) delete dy[d]; return { dy, st: Math.min(1e5, Math.max(0, Math.floor(+(a && a.st)) || 0, Math.floor(+(b && b.st)) || 0, K.length)) };
}
// 꾸러미 b 에서 더 좋은 것을 D 로. 이 기기 기록과 사실상 같으면 이 기기 것을 둔다(그림자가 기록 값으로 짝을 찾는다)
export function pull(D, b) {
  if (!isO(b) || !isO(b.c)) return D;
  for (const id in D.c) { const a = b.c[id], r = D.c[id]; if (!Array.isArray(a) || !a.every(Number.isFinite)) continue; r.n = Math.max(r.n, Math.floor(a[0]) || 0); if (okT(a[1]) && (!r.rec || a[1] < r.rec - .002)) { r.rec = a[1]; r.laps = a.slice(2, 7); } }
  if (Number.isInteger(b.top)) D.top = Math.max(D.top, Math.min(4, b.top)); if (b.dash) D.dash = 1; const m = days({ dy: D.dy, st: D.st }, b); D.dy = m.dy; D.st = m.st; return D;
}
// 이 기기 기록이 다른 프로필의 것이면 따로 치워 둔다(남의 기록이 섞이지 않게). 치웠으면 true
export function foreign(D, me, set) { if (D.o && D.o !== me) { set('jb_keep_' + D.o, JSON.stringify(D)); return true; } return false; }
