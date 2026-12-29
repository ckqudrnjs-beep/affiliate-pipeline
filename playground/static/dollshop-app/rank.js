/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 판마다 바로 위 사람: 서버(functions/api/dsrun.js)가 조작을 다시 돌려 확인한 진짜 기록만. 사이트 창구(parent.dsRank)가 없으면(게임만 따로 열었을 때) 아무것도 안 보여 준다.
// 못 올린 기록(인터넷 끊김, 프로필 없음)은 이 기기에 사람마다 한 판에 하나씩 남겨 두었다가(ds_up) 첫 화면에 올 때 다시 보낸다.
import { RULES } from './sim.js';
const KEY = 'ds_up', DBG = /dsdebug/.test(location.hash) && !/&net/.test(location.hash);
const site = () => { try { const P = window.parent; return P !== window && P.dsRank && !DBG ? P.dsRank : null; } catch (e) { return null; } };
const who = () => { try { return String(site().who() || ''); } catch (e) { return ''; } };
const isO = x => !!x && typeof x === 'object' && !Array.isArray(x);
const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return isO(o) ? o : {}; } catch (e) { return {}; } };
const write = o => { for (;;) { try { localStorage.setItem(KEY, JSON.stringify(o)); return; } catch (e) { const k = Object.keys(o)[0]; if (!k) return; delete o[k]; } } }; // 자리가 모자라면 오래된 것부터 비움
// 답 = 상태 번호 s 와 내용 j
const call = b => { const S = site(); return S ? Promise.resolve(S.call({ v: RULES, ...b })).catch(() => null) : Promise.resolve(null); };
// 판마다 마지막으로 받은 답(up 바로 위 사람, rank, others 나 말고 몇 명). 바로 다시 할 때 시작 글에 씀
const RV = {}; let RW = '';
export const rv = n => { const w = who(); if (w !== RW) { RW = w; for (const k in RV) delete RV[k]; } return RV[n]; }; // 프로필이 바뀌면 앞사람이 받은 답은 버림
const keep = (n, j, w) => { rv(n); if (w !== who()) return null; /* 보낸 뒤 프로필이 바뀌었으면 앞사람의 답이라 버림 */ if (j && 'others' in j) RV[n] = { up: isO(j.up) && typeof j.up.nick === 'string' && j.up.k > 0 ? j.up : null, rank: j.rank, others: j.others }; return RV[n]; };
export const on = () => !!site();
async function post(id, x) {
  const w = who(), r = await call({ a: 'run', n: x.n, rec: x.rec, k: x.k }); if (!r || !r.s) return { fail: 1 };
  if (r.j) { keep(x.n, r.j, w); if (r.j.need) return { need: 1, ...RV[x.n] }; }
  if (r.j || r.s === 400 || r.s === 413) { const o = read(); if (o[id] && o[id].k === x.k) { delete o[id]; write(o); } } /* 올라갔거나, 다시 보내도 안 받을 기록 */
  return r.j ? (w === who() ? RV[x.n] : null) : { fail: r.s === 400 ? 2 : 1 };
}
// 새 기록: 먼저 이 기기에 적고 보냄. 답 {up, rank, others} · {need} 프로필 없음 · {fail} 못 닿음
export function send(n, k, rec) { if (!site()) return Promise.resolve(null); const id = who() + '|' + n, x = { n, k, rec, v: RULES }, o = read(); if (!o[id] || o[id].v !== RULES || o[id].k > k) { delete o[id]; o[id] = x; write(o); } return post(id, x); }
export async function near(n, k) { if (!site()) return null; const w = who(), r = await call({ a: 'near', n, k }); return r && r.j ? keep(n, r.j, w) : { fail: 1 }; }
let busy = false;
export async function resend() { // 지금 프로필의 것과, 프로필이 없을 때 남긴 것만(형 기록이 동생 이름으로 올라가지 않게)
  if (busy || !site()) return; busy = true;
  try { const w = who(), o = read(); if (w) for (const id of Object.keys(o)) { const x = o[id], i = id.lastIndexOf('|'), was = id.slice(0, i); if (!isO(x) || x.v !== RULES || !Array.isArray(x.rec)) { const p = read(); delete p[id]; write(p); continue; } if (was && was !== w) continue; const r = await post(id, x); if (!r || r.fail === 1) break; } } finally { busy = false; }
}
let BT = { t: -1e9, w: null, r: null };
export async function beat(force) { if (!site()) return null; const w = who(); if (!w) return null; if (!force && BT.w === w && performance.now() - BT.t < 60000) return BT.r; const r = await call({ a: 'beat' }), b = r && r.j && r.j.beat; BT = { t: performance.now(), w, r: isO(b) && b.n >= 1 && b.d > 0 ? b : null }; return BT.r; }
