/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 빙글 탑 기록·순위. 이 기기에는 그날 최고 판(입력까지)을 남기고, 사이트(5락실 게임 페이지)가 있으면 그쪽 창구(parent.bgRank)로 올리고 받아 온다.
// 순위에는 실제 사람이 올린 기록만 나온다(가짜 이름·봇 기록을 섞지 않음). 사이트 창구가 없으면(게임만 따로 열었을 때) 순위 칸은 비워 둔다.
import { dayKey, weekKey } from './sim.js';

const LS = { get: k => { try { return JSON.parse(localStorage.getItem('bg_' + k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem('bg_' + k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const site = () => { try { const P = window.parent; return P && P !== window && P.bgRank ? P.bgRank : null; } catch (e) { return null; } };
export const boardKey = kind => (kind === 'week' ? 'w' + weekKey() : kind === 'endless' ? 'e' + dayKey() : 'd' + dayKey());
const better = (a, b) => !b || a.score > b.score;
const slim = r => ({ v: 1, kind: r.kind, seed: r.seed, opts: r.opts, stage: r.stage, score: r.score, combos: r.combos, secs: r.secs, win: !!r.win, inputs: r.inputs, at: Date.now() });

// 이 기기 최고 기록(판 종류·날짜별 하나). 돌려준 값: {best, prev, isNew}
export function saveLocal(res) {
  if (res.kind === 'free') return { best: null, prev: null, isNew: false };
  const key = 'best_' + boardKey(res.kind), prev = LS.get(key), isNew = better(res, prev);
  if (isNew) { if (!LS.set(key, slim(res))) { const s = slim(res); s.inputs = null; LS.set(key, s); } LS.set('pending_' + boardKey(res.kind), 1); }
  // 지난 날짜 기록은 지움(자리 아끼기). 가장 높이 간 단계는 따로 남김.
  try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (/^bg_(best|pending)_[dew]/.test(k) && !k.endsWith(boardKey('day')) && !k.endsWith(boardKey('week')) && !k.endsWith(boardKey('endless'))) localStorage.removeItem(k); } } catch (e) {}
  const top = LS.get('top') || 0; if (res.stage > top) LS.set('top', res.stage);
  return { best: isNew ? res : prev, prev, isNew };
}
export const localBest = (kind = 'day') => LS.get('best_' + boardKey(kind));
export const everBest = () => LS.get('top') || 0;

// 같은 판(씨앗)의 겨룰 상대: 사이트에서 받아 둔 1위 기록, 없으면 내 최고 기록
let topRec = {};
export function ghostFor(kind, seed) {
  const t = topRec[boardKey(kind)]; if (t && t.seed === seed && t.inputs) return t;
  const b = localBest(kind); if (b && b.seed === seed && b.inputs) return Object.assign({ nick: '내 최고', me: true }, b);
  return null;
}
// 순위표: {list:[{nick, score, me}], total, rank?} 또는 null(사이트 창구 없음·실패). 단계 = score ÷ 100000 의 몫
export async function top(kind = 'day') {
  const S = site(); if (!S) return null;
  const r = await S.top(kind, boardKey(kind)); if (r && r.ghost && r.ghost.inputs) topRec[boardKey(kind)] = r.ghost;
  return r;
}
// 한 판 올리기: 사이트가 같은 씨앗으로 입력을 다시 돌려 확인한 뒤 순위에 넣는다. 프로필이 없을 때 남겨 둔 그날 최고 기록은 프로필이 생기면 다시 보낸다.
export async function submit(res) {
  if (res.kind === 'free') return null;
  const S = site(); if (!S) return null;
  const key = boardKey(res.kind), best = localBest(res.kind), send = best && best.inputs && better(best, res) ? best : slim(res);
  const r = await S.submit(send, key);
  if (r && r.saved) LS.set('pending_' + key, 0);
  if (r && r.ghost && r.ghost.inputs) topRec[key] = r.ghost;
  return r;
}
// 프로필이 나중에 생겼을 때: 못 올린 그날 최고 기록을 다시 보냄
export async function resend() {
  const S = site(); if (!S) return;
  for (const kind of ['day', 'week', 'endless']) { const key = boardKey(kind); if (!LS.get('pending_' + key)) continue; const b = localBest(kind); if (!b || !b.inputs) continue; try { const r = await S.submit(b, key); if (r && r.saved) LS.set('pending_' + key, 0); } catch (e) {} }
}
