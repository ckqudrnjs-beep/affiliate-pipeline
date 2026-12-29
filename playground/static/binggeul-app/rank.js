/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 빙글 탑 기록·순위. 이 기기에는 판(board)마다 최고 기록을 입력까지 남기고, 사이트(5락실 게임 페이지)가 있으면 그쪽 창구(parent.bgRank)로 올리고 받아 온다.
// 순위에는 실제 사람이 올린 기록만 나온다(가짜 이름·봇 기록을 섞지 않음). 사이트 창구가 없으면(게임만 따로 열었을 때) 순위 칸은 비워 둔다.
// 기록 지키기: 못 올린 기록(인터넷 끊김·프로필 없음)은 '올릴 것(up_판|사람)'으로 남겨 두고, 그 판을 서버가 받아 주는 동안(sim.js boardAt) 첫 화면에 올 때마다 다시 보낸다.
import { boardOf, boardAt, kindOf } from './sim.js';

const LS = { get: k => { try { return JSON.parse(localStorage.getItem('bg_' + k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem('bg_' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }, del: k => { try { localStorage.removeItem('bg_' + k); } catch (e) {} } };
const keys = re => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const m = re.exec(localStorage.key(i)); if (m) out.push(m[1]); } } catch (e) {} return out; };
const site = () => { try { const P = window.parent; return P && P !== window && P.bgRank ? P.bgRank : null; } catch (e) { return null; } };
const nowKey = kind => { const B = boardOf(kind); return B ? B.board : null; };
const better = (a, b) => !(b && b.score >= a.score);   // 저장된 것이 깨졌으면(점수 없음) 새 기록이 이김
const okRec = r => (r && typeof r === 'object' && r.score > 0 ? r : null), obj = r => (r && typeof r === 'object' && !Array.isArray(r) ? r : null);   // 저장값의 꼴이 다르면 없는 것으로 봄
// 이 기기만 아는 표: 프로필을 나중에 만들어 다시 보낼 때 '내가 올린 그 판'임을 서버가 알아보게(아무 정보도 안 담긴 난수, 순위에는 안 보임)
function dev() { let d = LS.get('dev'); if (!/^[0-9a-f]{32}$/.test(d || '')) { try { d = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return undefined; } if (!LS.set('dev', d)) return undefined; } return d; }
const slim = r => ({ v: 1, kind: r.kind, key: r.key, seed: r.seed, opts: r.opts, stage: r.stage, score: r.score, combos: r.combos, secs: r.secs, win: !!r.win, inputs: r.inputs, at: Date.now() });

// 지금 이 기기를 쓰는 사람의 표(프로필이 없으면 ''). 형 기록이 동생 이름으로 올라가거나, 동생의 낮은 판이 형 기록에 가려 안 올라가지 않게
const who = () => { try { const S = site(); return (S && S.who && S.who()) || ''; } catch (e) { return ''; } }, upKey = (key, w) => 'up_' + key + '|' + w;
const put = (k, v, key) => { if (!LS.set(k, v)) { tidy(key); if (!LS.set(k, v) && k.startsWith('best_')) { v.inputs = null; LS.set(k, v); } } };   // 저장 공간이 모자라면 다른 판 기록부터 비움
// 이 기기 최고 기록. 돌려준 값: {best, prev, isNew, ever}. prev = 견줄 지난 최고(끝없는 탑은 날짜와 상관없이 전체 기간 최고), ever = 이 종류 전체 기간 최고(이번 판 앞)
export function saveLocal(res) {
  if (res.kind === 'free' || !res.key) return { best: null, prev: null, isNew: false, ever: null };
  const bk = 'best_' + res.key, day = okRec(LS.get(bk)), ever = okRec(LS.get('ever_' + res.kind)), prev = res.kind === 'endless' ? ever || day : day;
  if (better(res, day)) put(bk, slim(res), res.key);
  const uk = upKey(res.key, who()); if (better(res, okRec(LS.get(uk)))) put(uk, slim(res), res.key);   // 올릴 것: 사람(프로필)마다 따로. 올라가면 지움
  if (better(res, ever)) LS.set('ever_' + res.kind, { stage: res.stage, score: res.score, win: !!res.win, at: Date.now() });
  tidy();
  const top = everBest(); if (res.stage > top) LS.set('top', res.stage);
  const isNew = better(res, prev); return { best: isNew ? res : prev, prev, isNew, ever, kept: (okRec(LS.get(uk)) || { score: 0 }).score >= res.score };
}
// 내 한 주(이 기기): 오늘의 탑을 끝까지 둔 날에 도장이 찍히고, 한 주에 사흘이면 꿀단지 리본이 하나 늘어난다(월요일마다 새로 셈, 받은 리본은 안 사라짐, 뽑기 없음)
export const RIBBON_DAYS = 3;
// 사이트에서는 프로필 저장(nr_bonus.bg = {n 리본 수, wk 마지막으로 받은 주, d 날짜마다 닿은 단계})에 남아 다른 기기로도 따라간다. 게임만 따로 열었으면 이 기기에(bg_bag)
// w = 리본을 받은 주(월요일) 목록: 두 기기가 다른 주에 받은 것을 합칠 때 하나도 안 잃게. n 가운데 w 에 없는 몫은 예전 리본
const weeks = w => (Array.isArray(w) ? [...new Set(w.filter(x => x > 2e7 && x < 1e8))].sort((a, b) => a - b).slice(-104) : []);
const joinBag = (a, b) => { const d = Object.assign({}, a.d); for (const k in b.d) d[k] = Math.max(d[k] || 0, +b.d[k] || 0); const cut = Math.max(a.w.length > 103 ? a.w[0] : 0, b.w.length > 103 ? b.w[0] : 0), A = a.w.filter(v => v >= cut), C = b.w.filter(v => v >= cut), w = [...new Set([...A, ...C])].sort((x, y) => x - y); return { n: Math.max(a.n - A.length, b.n - C.length) + w.length, wk: Math.max(a.wk, b.wk), w, d }; };
const okBag = x => { x = obj(x) || {}; const w = weeks(x.w); return { n: Math.max(x.n > 0 ? +x.n : 0, w.length), w, wk: x.wk > 0 ? +x.wk : 0, d: Object.assign({}, obj(x.d)) }; };
const seat = () => { const S = site(); return S && S.bag ? S : null; };
const putBag = b => { const S = seat(); if (S) return !!S.bag(b); return LS.set('bag', b); };
function bag() {
  const raw = () => { const S = seat(); return S ? (S.kept || S.bag)() : LS.get('bag'); }; let b = okBag(raw());   // kept = 저장 공간에 정말로 적힌 것
  // 예전에 이 기기에만 두던 리본(bg_rib)·도장(bg_days)은 한 번만 옮기고 지운다: 나중에 이 기기를 쓰는 다른 사람 프로필에 또 붙지 않게
  const rib = obj(LS.get('rib')), days = obj(LS.get('days'));
  if (rib || days) { b = joinBag(b, okBag({ n: rib && rib.n, wk: rib && rib.wk, d: days })); putBag(b); const c = okBag(raw()); if (c.n >= b.n && Object.keys(b.d).every(k => c.d[k] >= b.d[k])) { LS.del('rib'); LS.del('days'); } }
  return b;
}
export const ribbons = () => bag().n;
const plus = (ymd, d) => { const t = new Date(Date.UTC(Math.floor(ymd / 1e4), Math.floor(ymd / 100) % 100 - 1, ymd % 100 + d)); return t.getUTCFullYear() * 1e4 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate(); };
export function dayLog(key, stage) {
  const m = /^d(\d{8})\./.exec(String(key)); if (!m) return null; const today = +m[1], B = bag(), log = B.d;
  if (stage) { log[today] = Math.max(stage, log[today] || 0); const cut = plus(today, -20); for (const k in log) if (+k < cut) delete log[k]; putBag(B); }
  const back = (new Date(Date.UTC(Math.floor(today / 1e4), Math.floor(today / 100) % 100 - 1, today % 100)).getUTCDay() + 6) % 7, mon = plus(today, -back);
  const week = [0, 1, 2, 3, 4, 5, 6].map(i => !!log[plus(mon, i)]), n = week.filter(Boolean).length;
  const got = n >= RIBBON_DAYS && B.wk !== mon && !B.w.includes(mon); if (got) { B.n++; B.wk = mon; B.w.push(mon); putBag(B); }
  return { week, at: back, n, left: Math.max(0, RIBBON_DAYS - n), got, ribbons: B.n, yesterday: Math.floor(log[plus(today, -1)] || 0) };
}
// 서버가 더는 받지 않는 지난 판 기록을 지운다(자리 아끼기). only = 이 판 말고는 이 기기 최고 기록도 지움(올릴 것은 남김). 전체 기간 최고(ever_*)는 지우지 않는다
function tidy(only) {
  for (const k of keys(/^bg_best_([dwe]\d.*)$/)) if (!boardAt(k) || (only && k !== only)) LS.del('best_' + k);
  for (const k of keys(/^bg_(up_[dwe]\d.*)$/)) if (!boardAt(k.slice(3).split('|')[0])) LS.del(k);
}
export const localBest = (kind = 'day') => okRec(LS.get('best_' + nowKey(kind)));
export const ever = (kind = 'day') => okRec(LS.get('ever_' + kind));
export const everBest = () => { const t = LS.get('top'); return t > 0 ? +t : 0; };       // 어느 판에서든 가장 높이 간 단계

// 같은 판(이름·씨앗)의 겨룰 상대: 사이트에서 받아 둔 1위 기록, 없으면 내 최고 기록
const topRec = {};
export function ghostFor(key, seed) {
  const t = topRec[key]; if (t && t.seed === seed && t.inputs) return t;
  const b = LS.get('best_' + key); if (b && b.seed === seed && b.inputs) return Object.assign({ nick: '내 최고', me: true }, b);
  return null;
}
// 옆 작은 탑으로 같이 달릴 상대: 바로 위 등수(서버가 골라 줌) → 없으면(내가 1위) 내 최고 → 그것도 없으면 1위
const rivalRec = {};
export function rivalFor(key, seed) {
  const r = rivalRec[key]; if (r && r.seed === seed && r.inputs) return r;
  const b = LS.get('best_' + key); if (b && b.seed === seed && b.inputs) return Object.assign({ nick: '내 최고', me: true }, b);
  return ghostFor(key, seed);
}
export const hasTop = key => key in rivalRec;   // 이 판의 순위를 받은 적이 있나
const num = v => { v = Math.floor(+v); return Number.isFinite(v) ? Math.max(0, v) : 0; };
// 서버가 준 값은 숫자 자리에 숫자만 남긴다
const clean = r => { if (!r || typeof r !== 'object') return r; for (const k of ['total', 'rank', 'would']) if (r[k] !== undefined) r[k] = num(r[k]); for (const x of [...(Array.isArray(r.list) ? r.list : []), r.ghost, r.rival, r.last]) if (x && typeof x === 'object') for (const k of ['score', 'stage', 'rank', 'total']) if (x[k] !== undefined && x[k] !== null) x[k] = num(x[k]); return r; };
const keep = (key, r) => { clean(r); if (r) rivalRec[key] = r.rival || null; if (r && r.ghost && r.ghost.inputs) topRec[key] = r.ghost; return r; };
// 순위표: {list:[{nick, score, me}], total, rank?} 또는 null(실패) · {off} 사이트 창구 없음. 단계 = score ÷ 100000 의 몫
export async function top(kind = 'day') { const S = site(), key = nowKey(kind); return S ? keep(key, await S.top(kind, key)) : { off: true }; }
// 상대를 넘은 뒤의 다음 상대: 지금 점수보다 위인 사람(없으면 null)
export async function next(kind, key, score) { const S = site(); const r = clean(S && S.next ? await S.next(kind, key, score) : null); return (r && r.rival && r.rival.inputs && r.rival) || null; }
// 이 사람이 아직 못 올린 가장 좋은 판을 올린다(프로필이 없을 때 한 판도 같이 봄: 프로필을 만들면 그 사람 것이 됨). 다른 프로필의 못 올린 판은 그 사람이 돌아올 때까지 그대로 둔다.
// 프로필에 남았거나(saved) 서버가 틀린 기록·남의 판이라고 확정하면(reject) '올릴 것'에서 지움
const busy = {};   // 같은 판을 보내는 중이면 끝난 뒤에 보냄(두 번 보내지 않게)
// 이름은 줄을 선 때의 것: 차례가 왔을 때 프로필이 바뀌었으면 보내지 않고 그 사람 몫으로 남겨 둔다. 앞 보내기가 끝나지 않으면 25초까지만 기다림
function sendUp(S, key, res) {
  const w = who(), prev = busy[key], p = (prev ? Promise.race([prev.catch(() => {}), new Promise(r => setTimeout(r, 25000))]) : Promise.resolve()).then(() => sendOne(S, key, res, w));
  busy[key] = p; return p;
}
async function sendOne(S, key, res, w) {
  const all = () => [...new Set([w, ''])].map(x => upKey(key, x)).map(k => [k, okRec(LS.get(k))]).filter(x => x[1] && x[1].inputs).sort((a, b) => b[1].score - a[1].score);
  let r = null, sentRes = false;
  for (let n = 0; n < 3; n++) {
    if (who() !== w) break;
    const L = all(); if (res && !sentRes && !L.some(x => x[1].score >= res.score)) L.unshift(['', slim(res)]);   // 저장을 못 했으면 이번 판을 바로 보냄
    const rec = L.length ? L[0][1] : res && !sentRes ? slim(res) : null; if (!rec) break;
    r = await S.submit(rec, key, dev()); if (res && rec.score === res.score) sentRes = true;
    if (!r || !(r.saved || r.reject)) break;
    for (const [k, x] of L) if (k && (r.saved ? x.score <= rec.score : k === L[0][0]) && (okRec(LS.get(k)) || x).score <= x.score) LS.del(k);   // 보내는 사이 더 좋은 판이 들어왔으면 남김
    if (r.saved) break;
  }
  return keep(key, r);
}
// 한 판 올리기: 사이트가 같은 씨앗으로 입력을 다시 돌려 확인한 뒤 순위에 넣는다. 서버는 사람마다 최고만 남긴다
export async function submit(res) {
  if (res.kind === 'free' || !res.key) return null;
  const S = site(); return S ? sendUp(S, res.key, res) : { off: true };
}
// 못 올린 기록을 모두 다시 보냄(어제 자정을 넘긴 판, 프로필을 나중에 만든 사람의 끝없는 탑). 보낸 것이 있으면 true
export async function resend() {
  const S = site(); let sent = false; if (!S) return sent; tidy();
  for (const key of new Set(keys(/^bg_up_([dwe]\d[^|]*)\|/))) { try { const r = await sendUp(S, key); if (r && r.saved) sent = true; } catch (e) {} }
  return sent;
}
// 판 길이(이름 없음): 이 기기의 몇 번째 판인지는 여기서만 세고, 서버에는 1·2·3(3~5)·6(6 이상) 갈래로만 보냄
export function len(kind, how, stage, secs) { try { const S = site(); if (!S || !S.len) return; const n = Math.min(99, (+LS.get('plays') || 0) + 1); LS.set('plays', n); S.len(kind.charAt(0), how, n < 3 ? n : n < 6 ? 3 : 6, stage, secs); } catch (e) {} }
// 끝 화면의 '오늘의 다른 도전' 한 칸({href, name}). 사이트 안에서 열었을 때만
export const other = () => { try { const S = site(); return (S && S.other && S.other()) || null; } catch (e) { return null; } };
// 탑 옷(코인 꾸미기): 사이트 안에서만. {coins, cur, items:[{id, name, p, own, leg, pic}]}
export const shop = () => { try { const S = site(); return (S && S.shop && S.shop()) || null; } catch (e) { return null; } };
export const wear = id => { try { return !!site().wear(id); } catch (e) { return false; } };
export const firstKing = () => { try { const S = site(); if (S && S.king) S.king(); } catch (e) {} };
// ── 친구가 보낸 탑: 주소에는 판 이름과 점수뿐. {score, stage, B 판, past 날짜가 지나 연습으로 하는 판, rec 친구의 입력(받았으면)} · {old} 7일이 지났거나 규칙이 바뀐 링크
let fSeen = null, fRec = null;
export function friend(now = Date.now()) {
  const S = site(), L = !fSeen && S && S.friend ? S.friend() : null, m = L && /^d(\d{4})(\d\d)(\d\d)\./.exec(L.key); if (!m || !(L.score >= 1e5)) return null;
  const t0 = Date.UTC(+m[1], m[2] - 1, +m[3]) - 9 * 3600e3; if (now < t0) return null;
  const B = boardAt(L.key, new Date(t0 + 12 * 3600e3)); if (!B || now >= t0 + 8 * 86400e3) return { old: true };
  return { score: L.score, stage: Math.floor(L.score / 1e5), B, past: now >= t0 + 86400e3, date: `${+m[2]}월 ${+m[3]}일`, rec: fRec };
}
export async function friendLoad() { const F = friend(); if (!F || F.old || fRec) return; const S = site(), r = S.friendRun ? await S.friendRun(F.B.board, F.score) : null; if (r && r.inputs && r.seed === F.B.seed) fRec = r; }
export const friendDone = () => { fSeen = true; };   // 지난 탑을 한 번 둔 뒤 첫 화면으로 오면 오늘의 탑으로
export const link = r => { try { const S = site(); return (S && S.link && S.link(r)) || null; } catch (e) { return null; } };
// 휴대폰은 공유 창, PC 는 복사. 'shared' | 'copied' | ''
export async function send(L) {
  const all = L.text + '\n' + L.url, ok = r => { try { site().shared(); } catch (e) {} return r; };
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text: L.text, url: L.url }); return ok('shared'); } catch (e) { if (e && e.name === 'AbortError') return ''; } }
  try { await navigator.clipboard.writeText(all); return ok('copied'); } catch (e) {}
  const a = document.createElement('textarea'); a.value = all; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(a); a.select(); let c = false; try { c = document.execCommand('copy'); } catch (e) {} a.remove(); return c ? ok('copied') : '';
}
// ── 지난주 주간 리그 내 자리: 그 주에 처음 연 날 하루만, 기기·사람마다 한 주에 한 번만 묻는다. 이번 주 주간 리그를 시작했으면 안 보임
export async function lastWeek() {
  const S = site(), w = who(), W = boardOf('week'), D = boardOf('day'); if (!S || !S.last || !w || !W || !D || localBest('week')) return null;
  const old = obj(LS.get('lw')); if (old && old.wk === W.board && old.w === w) return old.day === D.board ? old.r : null;
  const P = boardOf('week', new Date(Date.now() - 7 * 86400e3)), r = P && clean({ last: await S.last(P.board) }).last; if (!r) return null;   // 못 물어봤으면 다음에 다시
  const v = r.none ? null : r; LS.set('lw', { wk: W.board, w, day: D.board, r: v }); return v;
}
