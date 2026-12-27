/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 빙글 탑 기록·순위. 이 기기에는 판(board)마다 최고 기록을 입력까지 남기고, 사이트(5락실 게임 페이지)가 있으면 그쪽 창구(parent.bgRank)로 올리고 받아 온다.
// 순위에는 실제 사람이 올린 기록만 나온다(가짜 이름·봇 기록을 섞지 않음). 사이트 창구가 없으면(게임만 따로 열었을 때) 순위 칸은 비워 둔다.
// 기록 지키기: 못 올린 기록(인터넷 끊김·프로필 없음)은 '올릴 것(pending)'으로 남겨 두고, 그 판을 서버가 받아 주는 동안(sim.js boardAt) 첫 화면에 올 때마다 다시 보낸다.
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

// 이 기기 최고 기록. 돌려준 값: {best, prev, isNew, ever}. prev = 견줄 지난 최고(끝없는 탑은 날짜와 상관없이 전체 기간 최고), ever = 이 종류 전체 기간 최고(이번 판 앞)
export function saveLocal(res) {
  if (res.kind === 'free' || !res.key) return { best: null, prev: null, isNew: false, ever: null };
  const bk = 'best_' + res.key, day = okRec(LS.get(bk)), ever = okRec(LS.get('ever_' + res.kind)), prev = res.kind === 'endless' ? ever || day : day;
  if (better(res, day)) {
    if (!LS.set(bk, slim(res))) { tidy(true); if (!LS.set(bk, slim(res))) { const s = slim(res); s.inputs = null; LS.set(bk, s); } }   // 저장 공간이 모자라면 다른 판 기록부터 비움
    LS.set('pending_' + res.key, 1);
  }
  if (better(res, ever)) LS.set('ever_' + res.kind, { stage: res.stage, score: res.score, win: !!res.win, at: Date.now() });
  tidy(false);
  const top = everBest(); if (res.stage > top) LS.set('top', res.stage);
  const isNew = better(res, prev); return { best: isNew ? res : prev, prev, isNew, ever, kept: !!okRec(LS.get(bk)) && (LS.get(bk).score >= res.score) };
}
// 내 한 주(이 기기): 오늘의 탑을 끝까지 둔 날에 도장이 찍히고, 한 주에 사흘이면 꿀단지 리본이 하나 늘어난다(월요일마다 새로 셈, 받은 리본은 안 사라짐, 뽑기 없음)
export const RIBBON_DAYS = 3;
export const ribbons = () => { const r = obj(LS.get('rib')); return r && r.n > 0 ? r.n : 0; };
const plus = (ymd, d) => { const t = new Date(Date.UTC(Math.floor(ymd / 1e4), Math.floor(ymd / 100) % 100 - 1, ymd % 100 + d)); return t.getUTCFullYear() * 1e4 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate(); };
export function dayLog(key, stage) {
  const m = /^d(\d{8})\./.exec(String(key)); if (!m) return null; const today = +m[1], log = obj(LS.get('days')) || {};
  if (stage) { log[today] = Math.max(stage, log[today] || 0); const cut = plus(today, -20); for (const k in log) if (+k < cut) delete log[k]; LS.set('days', log); }
  const back = (new Date(Date.UTC(Math.floor(today / 1e4), Math.floor(today / 100) % 100 - 1, today % 100)).getUTCDay() + 6) % 7, mon = plus(today, -back);
  const week = [0, 1, 2, 3, 4, 5, 6].map(i => !!log[plus(mon, i)]), n = week.filter(Boolean).length, rb = obj(LS.get('rib')), r = rb && rb.n >= 0 ? rb : { n: 0, wk: 0 };
  const got = n >= RIBBON_DAYS && r.wk !== mon; if (got) { r.n++; r.wk = mon; LS.set('rib', r); }
  return { week, at: back, n, left: Math.max(0, RIBBON_DAYS - n), got, ribbons: r.n, yesterday: Math.floor(log[plus(today, -1)] || 0) };
}
// 서버가 더는 받지 않는 지난 판 기록을 지운다(자리 아끼기). hard = 이미 올린 것도 지움. 전체 기간 최고(ever_*)는 지우지 않는다
function tidy(hard) { for (const k of keys(/^bg_best_([dwe]\d.*)$/)) if (!boardAt(k) || (hard && !LS.get('pending_' + k))) { LS.del('best_' + k); LS.del('pending_' + k); } }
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
const keep = (key, r) => { if (r) rivalRec[key] = r.rival || null; if (r && r.ghost && r.ghost.inputs) topRec[key] = r.ghost; return r; };
// 순위표: {list:[{nick, score, me}], total, rank?} 또는 null(실패) · {off} 사이트 창구 없음. 단계 = score ÷ 100000 의 몫
export async function top(kind = 'day') { const S = site(), key = nowKey(kind); return S ? keep(key, await S.top(kind, key)) : { off: true }; }
// 상대를 넘은 뒤의 다음 상대: 지금 점수보다 위인 사람(없으면 null)
export async function next(kind, key, score) { const S = site(); const r = S && S.next ? await S.next(kind, key, score) : null; return (r && r.rival && r.rival.inputs && r.rival) || null; }
// 올린 결과를 보고 '올릴 것' 표시를 지운다: 프로필에 남았거나(saved), 서버가 틀린 기록·남의 판이라고 확정한 것(reject)
const settle = (key, r) => { if (r && (r.saved || r.reject)) LS.set('pending_' + key, 0); return keep(key, r); };
// 한 판 올리기: 사이트가 같은 씨앗으로 입력을 다시 돌려 확인한 뒤 순위에 넣는다(더 좋은 내 기록이 이 기기에 있으면 그것을 보냄)
export async function submit(res) {
  if (res.kind === 'free' || !res.key) return null;
  const S = site(); if (!S) return { off: true };
  // 아직 못 올린 더 좋은 기록이 있으면 그것부터. 이미 올렸거나(다른 프로필로 바꿨을 수 있음) 서버가 안 받으면 이번 판을 보냄: 서버가 그 사람 최고만 남긴다
  const best = okRec(LS.get('best_' + res.key));
  if (best && best.inputs && best.score > res.score && LS.get('pending_' + res.key)) { const r = settle(res.key, await S.submit(best, res.key, dev())); if (!r || !r.reject) return r; }
  return settle(res.key, await S.submit(slim(res), res.key, dev()));
}
// 못 올린 기록을 모두 다시 보냄(어제 자정을 넘긴 판, 프로필을 나중에 만든 사람의 끝없는 탑). 보낸 것이 있으면 true
export async function resend() {
  const S = site(); let sent = false; if (!S) return sent;
  for (const key of keys(/^bg_pending_([dwe]\d.*)$/)) {
    if (!LS.get('pending_' + key)) continue; const b = LS.get('best_' + key), kind = kindOf(key);
    if (!boardAt(key) || !b || !b.inputs || b.kind !== kind) { LS.del('pending_' + key); continue; }
    try { const r = settle(key, await S.submit(b, key, dev())); if (r && r.saved) sent = true; } catch (e) {}
  }
  return sent;
}
// 끝 화면의 '오늘의 다른 도전' 한 칸({href, name}). 사이트 안에서 열었을 때만
export const other = () => { try { const S = site(); return (S && S.other && S.other()) || null; } catch (e) { return null; } };
