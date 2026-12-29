/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 맵 고르기, 맵마다 내 기록과 다섯 등급, 전체 실력, 도착 영수증. 길은 모두에게 같고 기록만이 실력을 가른다.
import { COURSES, buildTrack } from './sim.js';

const KEY = 'jb_rec3', GK = 'jb_gh_', N = COURSES.length, SEC = 10;
// 등급: 그 맵 기준 기록(par = 시장 달인)의 몇 배 안에 들어왔나
export const GRADE = [['견습 배달꾼', '견습'], ['정식 배달꾼', '정식'], ['단골 많은 배달꾼', '단골'], ['베테랑 배달꾼', '베테랑'], ['시장 달인', '달인']], CUT = [1e9, 1.25, 1.14, 1.06, 1];
const cut = (co, g) => Math.floor(co.par * CUT[g] * 100) / 100;
export const gradeOf = (i, t) => { if (!t) return -1; let g = 0; for (let q = 1; q < 5; q++) if (t <= cut(COURSES[i], q)) g = q; return g; };
const f2 = t => t.toFixed(2) + '초', gap = t => (Math.max(.01, Math.ceil(t * 100 - 1e-6) / 100)).toFixed(2) + '초';
const TR = [], track = i => TR[i] || (TR[i] = buildTrack(COURSES[i]));
// 길을 위에서 본 그림. at = 빨간 점을 찍을 자리(m)
function shape(i, at) {
  const T = track(i), P = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let j = 0; j < T.N; j += 6) { const x = -T.x[j], y = -T.z[j]; P.push([x, y]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = 52 / Math.max(x1 - x0, y1 - y0), ox = 32 - (x0 + x1) / 2 * k, oy = 32 - (y0 + y1) / 2 * k, X = x => (x * k + ox).toFixed(1), Y = y => (y * k + oy).toFixed(1); let dot = '', part = '';
  if (at !== undefined) { const L = T.L / SEC, q = []; for (let s = at; s <= at + L; s += 4) { const p = T.pt(s); q.push(X(-p.x) + ' ' + Y(-p.z)); } part = '<path fill="none" stroke="#d8321f" stroke-width="7" stroke-linecap="round" d="M' + q.join('L') + '"/>'; }
  return '<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="6" d="M' + P.map(p => X(p[0]) + ' ' + Y(p[1])).join('L') + 'Z"/>' + part + dot + '</svg>';
}
const badge = (g, big) => '<span class="gb g' + Math.max(0, g) + (big ? ' lg' : '') + '">' + (g < 0 ? '아직' : GRADE[g][big ? 0 : 1]) + '</span>';

export function makeGrade($, pick) {
  const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return null; } }; // 저장이 막히거나 깨져도 판은 계속된다
  let D = { c: {}, last: 0, dash: 0, top: -1 }; { const v = ls(KEY); if (v && typeof v === 'object' && v.c && typeof v.c === 'object' && !Array.isArray(v.c)) D = { c: v.c, last: v.last, dash: v.dash ? 1 : 0, top: Number.isInteger(v.top) ? Math.min(4, v.top) : -1 }; else { const o = ls('jb_rec2'); if (o && o.dash) D.dash = 1; } }
  if (!Number.isInteger(D.last) || D.last < 0 || D.last >= N) D.last = 0;
  for (const co of COURSES) { const r = D.c[co.id], o = { n: 0, rec: 0, laps: [] }; if (r && typeof r === 'object') { if (Number.isFinite(r.n)) o.n = Math.max(0, Math.floor(r.n)); if (Number.isFinite(r.rec) && r.rec > 20 && r.rec < 3600) { o.rec = r.rec; if (Array.isArray(r.laps) && r.laps.every(Number.isFinite)) o.laps = r.laps.slice(0, 5); } } D.c[co.id] = o; }
  const save = () => ls(KEY, D), rc = i => D.c[COURSES[i].id], g = i => gradeOf(i, rc(i).rec), runsAll = () => COURSES.reduce((a, c, i) => a + rc(i).n, 0);
  // 전체 실력: 같은 등급(또는 그 위)을 맵 3곳에서 따면 오른다. 한 번 오르면 내려가지 않는다
  const skill = () => { const G = COURSES.map((c, i) => g(i)); let r = G.some(x => x >= 0) ? 0 : -1; for (let q = 1; q < 5; q++) if (G.filter(x => x >= q).length >= 3) r = q; if (r > D.top) D.top = r; return D.top; };
  const next = () => { const s = skill(); if (s < 0) return '한 판만 달리면 실력이 나와요'; if (s > 3) return '열 곳 모두에서 달인을 노려 보세요'; const n = COURSES.filter((c, i) => g(i) >= s + 1).length; return '같은 길을 모두가 달려요. ‘' + GRADE[s + 1][1] + '’ 기록을 맵 3곳에서 따면 승급! <span class="nw">(' + n + '/3)</span>'; };
  const need = (i, t) => { const q = gradeOf(i, t); return q > 3 ? '' : GRADE[q + 1][1] + '까지 ' + gap(t - cut(COURSES[i], q + 1)); };
  let cur = D.last; const box = $('cs'), cards = COURSES.map((co, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cc'; b.innerHTML = '<span class="pic" style="background-image:url(img/m-' + co.id + '.webp)"></span><span class="nm2">' + co.name + '</span><span class="bt"></span>'; b.onclick = () => { b.blur(); D.last = i; save(); pick(i); }; box.appendChild(b); return b; });
  // 맵이 화면보다 많으면: 화살 단추와 휠로 옆으로 민다
  const ar = () => { const m = box.scrollWidth - box.clientWidth; $('csl').classList.toggle('no', box.scrollLeft < 6); $('csr').classList.toggle('no', box.scrollLeft > m - 6); }, go = d => box.scrollBy({ left: d * box.clientWidth * .7, behavior: 'smooth' });
  $('csl').onclick = () => go(-1); $('csr').onclick = () => go(1); box.addEventListener('scroll', ar, { passive: true }); addEventListener('resize', () => { ar(); title(); }); box.addEventListener('wheel', e => { box.scrollLeft += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? 0 : e.deltaY; }, { passive: true });
  function title() {
    const s = skill(), r = rc(cur), co = COURSES[cur]; $('gr').innerHTML = s < 0 ? '맵 열 곳, 길은 모두에게 같아요' : '내 실력 ' + badge(s, 1) + (s < 4 ? ' <span class="nw">' + GRADE[s + 1][1] + '까지 맵 ' + COURSES.filter((c, i) => g(i) > s).length + '/3곳</span>' : '');
    cards.forEach((b, i) => { const r = rc(i); b.classList.toggle('on', i === cur); b.setAttribute('aria-pressed', i === cur); b.setAttribute('aria-label', COURSES[i].name); b.lastChild.innerHTML = r.rec ? badge(g(i)) + ' ' + r.rec.toFixed(1) + '초' : !runsAll() && !i ? '<i>처음이면 여기</i>' : '안 달림'; });
    const c = cards[cur]; if (c.offsetWidth) box.scrollTo({ left: c.offsetLeft - (box.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }); ar();
    $('hw').innerHTML = '<div class="mn">' + shape(cur) + '<div><b>' + co.name + ' <small class="no10">' + (cur + 1) + '/' + N + '</small></b><span>' + co.line + '</span></div></div><div class="mt">' + (r.n < 1 ? (runsAll() ? co.tip : '꺾으면서 <b>드리프트</b>, 쟁반이 쓰러지기 <span style="white-space:nowrap">직전에</span> <span style="white-space:nowrap">놓으면 <b>슝!</b></span>') : '내 기록 <b>' + (r.rec ? f2(r.rec) : '-') + '</b>' + (r.rec && need(cur, r.rec) ? ' · ' + need(cur, r.rec) : '')) + '</div><small>' + (r.n < 1 ? '은박 꾸러미 3개를 모으면 부스터가 켜져요.' : next()) + '</small>'; logo();
  }
  // 낮은 가로 화면에서 기록 줄이 생기면 로고가 화면 위로 밀려난다: 한 줄로 눕히고, 그래도 모자라면 줄인다. 글꼴이 늦게 와도 다시 잰다
  function logo() { const h = document.querySelector('#title h1'), W = $('title'); W.classList.remove('l1', 'l2'); h.style.fontSize = ''; if (!h.offsetWidth || innerHeight > innerWidth) return; const top = () => h.getBoundingClientRect().top; if (top() < 9) W.classList.add('l1'); for (let f = parseFloat(getComputedStyle(h).fontSize); top() < 9 && f > 22; ) h.style.fontSize = (f -= 2) + 'px'; if (top() < 9) W.classList.add('l2'); }
  if (document.fonts) document.fonts.ready.then(logo);
  // 어디서 잃었나: 한 바퀴를 열 토막으로 나눠, 같은 토막을 가장 잘 달린 바퀴와 견준다
  let S = null; const secs = { reset() { S = { i: -1, t: 0, L: [], why: '' }; }, hit(w) { if (S && !S.why) S.why = w; }, tick(R) { const k = R.karts[0]; if (!S || k.lap < 1) return; const T = R.T, i = (k.lap - 1) * SEC + Math.min(SEC - 1, Math.floor((((k.s % T.L) + T.L) % T.L) / T.L * SEC)); if (i > S.i || k.fin) { if (S.i >= 0) S.L[S.i] = { t: (k.fin || R.t) - S.t, why: S.why }; S.i = i; S.t = R.t; S.why = ''; } } };
  const lost = () => { let m = null, sum = 0; if (!S) return null; for (let q = 0; q < SEC; q++) { let b = 1e9; for (let l = 0; l < 3; l++) { const e = S.L[l * SEC + q]; if (e && !(l === 0 && q < 2)) b = Math.min(b, e.t); } for (let l = 0; l < 3; l++) { const e = S.L[l * SEC + q]; if (!e || (l === 0 && q < 2) || b > 1e8) continue; const d = e.t - b; sum += d; if (!m || d > m.d) m = { d, l, q, why: e.why }; } } return m && { ...m, sum }; };
  // 내 최고 기록의 그림자: 0.1초마다 자리(x·z·높이·방향)
  let rec = []; const sig = i => { const c = COURSES[i], s = JSON.stringify([c.pts, c.Y, c.W].concat(c.swell ? [c.swell] : [])); let h = 7; for (let j = 0; j < s.length; j++) h = (h * 31 + s.charCodeAt(j)) | 0; return h; }; /* 길 모양을 바꾸면 옛 그림자가 땅속으로 달리므로 버린다 */ const ghost = { log(k, n) { if (n % 6 === 0 && rec.length < 6000) rec.push(Math.round(k.x * 20), Math.round(k.z * 20), Math.round((k.yg + k.y) * 20), Math.round(k.h * 100)); }, clear() { rec = []; }, load(i) { const v = ls(GK + COURSES[i].id); return v && v.g === sig(i) && v.r === rc(i).rec && Array.isArray(v.p) && v.p.length > 80 && v.p.every(Number.isFinite) ? v.p : null; }, save(i, t) { ls(GK + COURSES[i].id, { r: t, g: sig(i), p: rec }); } };
  const G = {
    get ci() { return cur; }, set(i) { cur = i; title(); }, title, secs, ghost, runs: i => rc(i).n, runsAll, get dashed() { return !!D.dash; }, need, grade: g, skill,
    best: i => rc(i).rec ? { rec: rc(i).rec, laps: rc(i).laps } : null,
    finish(i, me, k) {
      const r = rc(i), old = r.rec, was = gradeOf(i, old), sk0 = skill(), nb = !old || me.rec < old; r.n++; if (nb) { r.rec = me.rec; r.laps = [...k.laps]; ghost.save(i, me.rec); } if (k.dash === 2) D.dash = 1; const now = gradeOf(i, me.rec), sk = skill(); save();
      const nd = need(i, me.rec), up = now > was || sk > sk0, L = lost(), row = (a, b) => '<div class="r"><span>' + a + '</span><span>' + b + '</span></div>';
      const head = '<div class="keep">' + badge(now, 1) + (nd ? '<div class="nx2">' + nd + '</div>' : '') + '</div>' + (sk > sk0 && sk > 0 ? '<span class="nb">승급! 이제 ' + GRADE[sk][0] + '</span>' : nb && old ? '<span class="nb">내 최고 기록 ' + (old - me.rec).toFixed(2) + '초 단축</span>' : old && !nb ? '<div class="df">' + (me.rec - old < .005 ? '내 최고와 같은 기록' : '내 최고보다 ' + (me.rec - old).toFixed(2) + '초 늦음') + '</div>' : '');
      const rows = row('딱! · 아슬아슬', k.bests + '번 · ' + (k.supers - k.bests) + '번') + row('톡 · 바람 타기', k.taps + '번 · ' + k.drafts + '번') + row('은박 꾸러미', k.coins + '개') + row('쏟은 쟁반 · 벽', me.spilled + '층 · ' + k.walls + '번');
      const worst = L && L.d > .35 ? '<div class="ls">' + shape(i, L.q / SEC * track(i).L) + '<div><b>가장 아까운 한 곳</b><br>' + (L.l + 1) + '바퀴째 빨간 구간에서 ' + '<span style="white-space:nowrap">' + L.d.toFixed(1) + '초</span>' + (L.why ? '<br>' + L.why : '') + '</div></div>' + (L.sum > 1 && !nb | L.sum > 1.5 ? '<div class="say">잘 달린 구간만 이으면 <b>' + f2(me.rec - L.sum) + '</b></div>' : '') : '<div class="say">세 바퀴를 고르게 달렸어요. ' + COURSES[i].tip + '</div>';
      return { nb, grade: now, up, head, rows, worst };
    },
  };
  return G;
}
