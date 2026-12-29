/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 맵 고르기, 맵마다 내 기록과 다섯 등급, 전체 실력, 도착 영수증. 길은 모두에게 같고 기록만이 실력을 가른다.
import { COURSES, buildTrack } from './sim.js';
import { owner, pack, pull, foreign, days } from './keep.js';
import { cutOf as cut, roadSig } from './road.js';
import { dayNo, mapOf, dateOf, past, ago } from './order.js';
import { decode, load as loadBot } from './ghosts.js';

const KEY = 'jb_rec3', GK = 'jb_gh_', DK = 'jb_dg_', N = COURSES.length, SEC = 10;
// 등급: 그 맵 기준 기록(par = 시장 달인)의 몇 배 안에 들어왔나
export const GRADE = [['견습 배달꾼', '견습'], ['정식 배달꾼', '정식'], ['단골 많은 배달꾼', '단골'], ['베테랑 배달꾼', '베테랑'], ['시장 달인', '달인']];
export const gradeOf = (i, t) => { if (!t) return -1; let g = 0; for (let q = 1; q < 5; q++) if (t <= cut(COURSES[i], q)) g = q; return g; };
const f2 = (t, n = 2) => { const u = 10 ** n, v = Math.round(t * u) / u; return Math.floor(v / 60) + ':' + (v % 60).toFixed(n).padStart(3 + n, '0'); }, /* 기록은 어디서나 시계 꼴, 차이만 '초' */ gap = t => (Math.max(.01, Math.ceil(t * 100 - 1e-6) / 100)).toFixed(2) + '초';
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
  const raw = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* 저장이 막힌 창 */ } return null; };
  const read = v => { let D = { c: {}, last: 0, dash: 0, top: -1 }; if (v && typeof v === 'object' && v.c && typeof v.c === 'object' && !Array.isArray(v.c)) D = { c: v.c, last: v.last, dash: v.dash ? 1 : 0, top: Number.isInteger(v.top) ? Math.min(4, v.top) : -1, o: typeof v.o === 'string' ? v.o : '' }; else { const o = ls('jb_rec2'); if (o && o.dash) D.dash = 1; }
    if (!Number.isInteger(D.last) || D.last < 0 || D.last >= N) D.last = 0;
    for (const id of new Set([...COURSES.map(c => c.id), ...Object.keys(D.c)])) { const r = D.c[id], o = { n: 0, rec: 0, laps: [] }; if (r && typeof r === 'object') { if (Number.isFinite(r.n)) o.n = Math.max(0, Math.floor(r.n)); if (Number.isFinite(r.rec) && r.rec > 20 && r.rec < 3600) { o.rec = r.rec; if (Array.isArray(r.laps) && r.laps.every(Number.isFinite)) o.laps = r.laps.slice(0, 5); } } if (o.n || o.rec || COURSES.some(c => c.id === id)) D.c[id] = o; else delete D.c[id]; } Object.assign(D, days(v, null)); D.off = v && v.off ? 1 : 0; return D; };
  let D = read(ls(KEY));
  // 프로필 꾸러미와 맞춘다. 그새 다른 프로필로 바뀌었으면 앞사람 기록은 치워 두고 새 주인 것으로 다시 시작
  const bag = () => { const b = ls('nr_bonus'); return b && typeof b === 'object' && !Array.isArray(b) ? b : {}; };
  function sync() { const me = owner(raw); if (foreign(D, me, raw)) { const l = D.last, f = D.off; D = read({ c: {}, last: l, off: f }); const k = me && ls('jb_keep_' + me); if (k && k.c) pull(D, pack(read(k))); /* 돌아온 주인의 치워 둔 기록 */ } if (me) D.o = me; pull(D, bag().jb); ls(KEY, D); }
  function push() { const b = bag(), j = pack(D); if (JSON.stringify(b.jb) === JSON.stringify(j)) return; b.jb = j; if (!ls('nr_bonus', b)) return; try { (parent !== window ? parent : window).dispatchEvent(new Event('bonus-save')); } catch (e) { /* 다른 주소 안에서 열림 */ } }
  sync(); if (COURSES.some(c => D.c[c.id].rec)) push();
  const save = () => { if (ls(KEY, D)) return; try { for (const p of [DK, GK]) { for (const k of Object.keys(localStorage)) if (k.startsWith(p)) localStorage.removeItem(k); if (ls(KEY, D)) return; } } catch (e) { /* 저장이 막힌 창 */ } }, /* 자리가 모자라면 그림자를 비우고 기록부터 지킨다 */ rc = i => D.c[COURSES[i].id], g = i => gradeOf(i, rc(i).rec), runsAll = () => COURSES.reduce((a, c, i) => a + rc(i).n, 0);
  // 전체 실력: 같은 등급(또는 그 위)을 맵 3곳에서 따면 오른다. 한 번 오르면 내려가지 않는다
  const skill = () => { const G = COURSES.map((c, i) => g(i)); let r = G.some(x => x >= 0) ? 0 : -1; for (let q = 1; q < 5; q++) if (G.filter(x => x >= q).length >= 3) r = q; if (r > D.top) D.top = r; return D.top; };
  const need = (i, t) => { const q = gradeOf(i, t); const d = t - cut(COURSES[i], q + 1); return q > 3 ? '' : d < 3 ? gap(d) + '만 줄이면 ' + GRADE[q + 1][1] : GRADE[q + 1][1] + '까지 ' + gap(d); };
  // 오늘의 주문서: 두 판을 달려 본 뒤부터 나온다. 그날 처음 열면 그 맵이 골라져 있다
  const dn = () => dayNo(), today = (d = dn()) => mapOf(d, N), open = () => runsAll() > 1, prev = (i, d = dn()) => past(D.dy, d, COURSES[i].id), did = (d = dn()) => D.dy[d];
  if (open() && !did()) D.last = today();
  let cur = D.last; const box = $('cs'), cards = COURSES.map((co, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cc'; b.innerHTML = '<span class="pic" style="background-image:url(img/m-' + co.id + '.webp)"></span><em class="tdy">오늘</em><span class="nm2">' + co.name + '</span><span class="bt"></span>'; b.onclick = () => { b.blur(); D.last = i; save(); pick(i); }; box.appendChild(b); return b; });
  // 맵이 화면보다 많으면: 화살 단추와 휠로 옆으로 민다
  const ar = () => { const m = box.scrollWidth - box.clientWidth; $('csl').classList.toggle('no', box.scrollLeft < 6); $('csr').classList.toggle('no', box.scrollLeft > m - 6); }, go = d => box.scrollBy({ left: d * box.clientWidth * .7, behavior: 'smooth' });
  $('csl').onclick = () => go(-1); $('csr').onclick = () => go(1); box.addEventListener('scroll', ar, { passive: true }); addEventListener('resize', () => { ar(); title(); }); box.addEventListener('wheel', e => { box.scrollLeft += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? 0 : e.deltaY; }, { passive: true });
  function title() { document.body.classList.toggle('new', !runsAll()); // 첫 판 전에는 '배달 출발'이 가장 크다
    const s = skill(), r = rc(cur), co = COURSES[cur], m3 = COURSES.filter((c, i) => g(i) >= 0).length; $('gr').innerHTML = s < 0 ? '쟁반 안 쏟고 제일 빨리 배달하기' : s < 1 && m3 < 3 ? '맵 3곳을 달리면 내 실력이 나와요 <span class="nw">(' + m3 + '/3)</span>' : '내 실력 ' + badge(s, 1) + (s < 4 ? ' <span class="nw">' + GRADE[s + 1][1] + '까지 맵 ' + COURSES.filter((c, i) => g(i) > s).length + '/3곳</span>' : '');
    cards.forEach((b, i) => { const r = rc(i); b.classList.toggle('on', i === cur); b.classList.toggle('td', open() && i === today()); b.setAttribute('aria-pressed', i === cur); b.setAttribute('aria-label', COURSES[i].name); b.lastChild.innerHTML = r.rec ? badge(g(i)) + ' ' + f2(r.rec, 1) : !runsAll() && !i ? '<i>처음이면 여기</i>' : '안 달림'; });
    const c = cards[cur]; if (c.offsetWidth) box.scrollTo({ left: c.offsetLeft - (box.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }); ar();
    const od = open(), isT = od && cur === today(), pv = isT && prev(cur), dt = isT && did(); $('hw').innerHTML = (od ? '<div class="od"><button type="button" id="odt"' + (isT ? ' disabled' : '') + '>' + (isT ? dt ? '오늘 주문 배달 완료' : '오늘의 주문서' : '오늘은 ' + COURSES[today()].name) + '</button><button type="button" id="odb">배달 장부 <b>' + D.st + '</b></button></div>' : '') + '<div class="mn">' + shape(cur) + '<div><b>' + co.name + ' <small class="no10">' + (cur + 1) + '/' + N + '</small></b><span>' + co.line + '</span></div></div><div class="mt">' + (pv && !(dt && dt[1] < pv.t) ? ago(dn() - pv.d) + ' <b>' + f2(pv.t) + '</b> 넘어 보세요' : r.n < 1 ? (isT ? '오늘 목표 <b>' + f2(cut(co, aim() + 1)) + '</b> <span class="nw">' + GRADE[aim() + 1][0] + ' 기록</span>' : runsAll() ? co.tip : '꺾으면서 <b>드리프트</b>, 쟁반이 쓰러지기 <span style="white-space:nowrap">직전에</span> <span style="white-space:nowrap">놓으면 <b>슝!</b></span>') : '내 기록 <b>' + (r.rec ? f2(r.rec) : '-') + '</b>' + (r.rec && need(cur, r.rec) ? ', ' + need(cur, r.rec) : '')) + '</div>' + (r.n < 1 ? '<small>은박 꾸러미 3개를 모으면 부스터가 켜져요.</small>' : ''); if (od) { $('odt').onclick = () => cards[today()].click(); $('odb').onclick = book; } logo();
  }
  // 배달 장부: 최근 열흘. 빠진 날은 빈칸일 뿐 벌이 없다
  let shut = null; function book() {
    if (shut) return;
    const d0 = dn(), sh = () => (D.off ? '그림자: 꺼짐' : '그림자: 켜짐'); let h = '', f = d0; for (const k in D.dy) if (+k >= d0 - 9) f = Math.min(f, +k); for (let d = f; d < f + 10; d++) { const v = D.dy[d], co = COURSES[mapOf(d, N)]; h += '<div class="bd' + (v ? ' ok' : '') + (d === d0 ? ' now' : '') + '"><i>' + (d === d0 ? '오늘' : d === d0 + 1 ? '내일' : dateOf(d)) + '</i><span>' + ((v && COURSES.find(c => c.id === v[0])) || co).name + '</span><span>' + (v ? f2(v[1]) + '<em>배달<br>완료</em>' : '') + '</span></div>'; }
    const e = document.createElement('div'); e.id = 'bk'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', '배달 장부'); e.innerHTML = '<div class="p"><div class="pg"><h2>배달 장부<span>도장 ' + D.st + '개</span></h2><div class="bg">' + h + '</div><p class="sm">열흘 뒤 같은 길에서 그날의 나와 달려요.<br>분홍 그림자는 컴퓨터가 달린 거예요.</p></div><div class="bb"><button type="button" id="bks">' + sh() + '</button><button type="button" class="go" id="bkx">닫기</button></div></div>';
    document.body.appendChild(e); const x = shut = () => { shut = null; e.remove(); removeEventListener('keydown', kd, true); const o = $('odb'); if (o) o.focus(); }, kd = v => { if (v.key === 'Tab') { const B = [...e.querySelectorAll('button')]; v.preventDefault(); v.stopPropagation(); B[(B.indexOf(document.activeElement) + (v.shiftKey ? B.length - 1 : 1)) % B.length].focus(); return; } v.stopPropagation(); if (v.key === 'Escape') { v.preventDefault(); x(); } }; addEventListener('keydown', kd, true); e.onclick = v => { if (v.target === e) x(); }; e.querySelector('#bkx').onclick = x; e.querySelector('#bks').onclick = v => { D.off = D.off ? 0 : 1; save(); v.target.textContent = sh(); }; e.querySelector('#bkx').focus();
  }
  // 낮은 가로 화면에서 기록 줄이 생기면 로고가 화면 위로 밀려난다: 한 줄로 눕히고, 그래도 모자라면 줄인다. 글꼴이 늦게 와도 다시 잰다
  function logo() { const h = document.querySelector('#title h1'), W = $('title'); W.classList.remove('l1', 'l2'); h.style.fontSize = ''; if (!h.offsetWidth) return; if (innerHeight > innerWidth) { const go = $('gos') || $('go'), over = () => go.getBoundingClientRect().bottom > innerHeight - 6; for (let f = parseFloat(getComputedStyle(h).fontSize); over() && f > 26; ) h.style.fontSize = (f -= 2) + 'px'; if (over()) W.classList.add('l2'); return; } const top = () => h.getBoundingClientRect().top; if (top() < 9) W.classList.add('l1'); for (let f = parseFloat(getComputedStyle(h).fontSize); top() < 9 && f > 18; ) h.style.fontSize = (f -= 2) + 'px'; if (top() < 9) W.classList.add('l2'); }
  if (document.fonts) document.fonts.ready.then(logo);
  // 어디서 잃었나: 한 바퀴를 열 토막으로 나눠, 같은 토막을 가장 잘 달린 바퀴와 견준다
  let S = null; const secs = { reset() { S = { i: -1, t: 0, L: [], why: '', d: dn() }; }, hit(w) { if (S && !S.why) S.why = w; }, tick(R) { const k = R.karts[0]; if (!S || k.lap < 1) return; const T = R.T, i = (k.lap - 1) * SEC + Math.min(SEC - 1, Math.floor((((k.s % T.L) + T.L) % T.L) / T.L * SEC)); if (i > S.i || k.fin) { if (S.i >= 0) S.L[S.i] = { t: (k.fin || R.t) - S.t, why: S.why }; S.i = i; S.t = R.t; S.why = ''; } } };
  const lost = () => { let m = null, sum = 0; if (!S) return null; for (let q = 0; q < SEC; q++) { let b = 1e9; for (let l = 0; l < 3; l++) { const e = S.L[l * SEC + q]; if (e && !(l === 0 && q < 2)) b = Math.min(b, e.t); } for (let l = 0; l < 3; l++) { const e = S.L[l * SEC + q]; if (!e || (l === 0 && q < 2) || b > 1e8) continue; const d = e.t - b; sum += d; if (!m || d > m.d) m = { d, l, q, why: e.why }; } } return m && { ...m, sum }; };
  // 내 최고 기록의 그림자: 0.1초마다 자리(x·z·높이·방향)
  let rec = []; const sig = i => roadSig(COURSES[i]); const ghost = { log(k, n) { if (n % 6 === 0 && rec.length < 6000) rec.push(Math.round(k.x * 20), Math.round(k.z * 20), Math.round((k.yg + k.y) * 20), Math.round(k.h * 100)); }, clear() { rec = []; }, load(i) { const v = ls(GK + COURSES[i].id); return v && v.g === sig(i) && Math.abs(v.r - rc(i).rec) < .002 && Array.isArray(v.p) && v.p.length > 80 && v.p.every(Number.isFinite) ? v.p : null; }, save(i, t) { ls(GK + COURSES[i].id, { r: t, g: sig(i), p: rec }); } };
  // 주문서 날의 내 그림자: a = 지난번 그날, b = 가장 최근 그날. 오늘 것이 처음 생길 때 지난번 것이 a 로 물러난다
  const okG = (v, i) => v && v.g === sig(i) && Number.isInteger(v.d) && Number.isFinite(v.r) && Array.isArray(v.p) && v.p.length > 80 && v.p.every(Number.isFinite), keepDay = (i, d, t) => { const k = DK + COURSES[i].id, o = ls(k) || {}, n = { d, r: t, g: sig(i), p: rec }; if (o.b && o.b.d === d) { if (t < o.b.r) ls(k, { a: o.a, b: n }); } else ls(k, { a: o.b, b: n }); };
  const dayGhost = (i, d) => { const o = ls(DK + COURSES[i].id), p = prev(i, d); if (!o || !p) return null; for (const v of [o.b, o.a]) if (okG(v, i) && v.d === p.d && Math.abs(v.r - p.t) < .002) return { p: v.p, l: ago(d - v.d) }; return null; };
  // 이번 판에 함께 달릴 그림자 하나. 오늘 주문서의 첫 판은 지난번 그날의 나, 다음 등급이 3% 안이면 연습용(컴퓨터), 아니면 내 최고
  const shade = i => { const r = rc(i).rec, d = dn(); if (D.off) return null; if (!r) { const B = open() && i === today(d) && loadBot(COURSES[i].id, sig(i)); return B ? bot(B, aim()) : null; } if (open() && i === today(d) && !did(d)) { const v = dayGhost(i, d); if (v) return v; } const q = gradeOf(i, r); if (q < 4 && open()) { const B = loadBot(COURSES[i].id, sig(i)); if (B && r <= B[q][0] * 1.03 && r > B[q][0]) { const v = bot(B, q); if (v) return v; } } const p = ghost.load(i); return p && { p, l: '내 최고' }; };
  // 처음 가는 맵의 목표: 지금까지 달린 맵 가운데 가장 낮은 등급(견습이면 정식)
  const aim = () => { const G = COURSES.map((c, i) => g(i)).filter(q => q >= 0); return G.length ? Math.max(0, Math.min(3, Math.min(...G) - 1)) : 0; };
  const bot = (B, q) => { try { return { p: decode(B[q][1]), l: '연습용', bot: 1, g: GRADE[q + 1][1] }; } catch (e) { return null; } };
  const G = {
    shut: () => shut && shut(),
    get ci() { return cur; }, set(i) { cur = i; title(); }, title() { sync(); title(); }, saved: () => !!raw('nr_pcode'), secs, ghost, runs: i => rc(i).n, seen(k) { const v = ls('jb_gs') | 0; if (v & k) return true; ls('jb_gs', v | k); return false; }, runsAll, get dashed() { return !!D.dash; }, need, grade: g, skill,
    shade, warm: i => { if (rc(i).rec || (open() && i === today())) loadBot(COURSES[i].id, sig(i)); }, today: () => today(), openDay: () => open() && !did(),
    best: i => rc(i).rec ? { rec: rc(i).rec, laps: rc(i).laps } : null,
    finish(i, me, k) {
      sync(); const goal = open() && i === today(S.d) && !prev(i, S.d) && rc(i).n < 1 ? aim() + 1 : 9, first = !runsAll(), r = rc(i), old = r.rec, was = gradeOf(i, old), sk0 = skill(), nb = !old || me.rec < old - .002; r.n++; if (nb) { r.rec = me.rec; r.laps = [...k.laps]; ghost.save(i, me.rec); } if (k.dash === 2) D.dash = 1; const od = S.d, isT = i === today(od), pv = isT && prev(i, od), had = did(od); if (isT) { keepDay(i, od, me.rec); if (!had) D.st++; if (!had || me.rec < had[1]) D.dy[od] = [COURSES[i].id, Math.round(me.rec * 1e4) / 1e4]; Object.assign(D, days(D, null)); } const now = gradeOf(i, me.rec), sk = skill(); save(); push();
      const nd = need(i, me.rec), up = now > was || sk > sk0, L = lost(), many = runsAll() > 2, vs = pv ? pv.t - me.rec : 0, red = t => '<span class="rd">' + t + '</span>', row = (a, b, c) => b ? '<dt>' + a + '</dt><dd' + (c ? ' class="' + c + '"' : '') + '>' + b + '</dd>' : '';
      // 한 판에 할 말은 하나만: 열흘 전 나 > 승급 > 내 최고 > 목표 > 첫 배달
      const note = pv ? ago(od - pv.d) + (vs > .005 ? '보다 ' + red(vs.toFixed(2) + '초 빨라졌어요') : vs > -.005 ? '와 같은 기록' : '보다 ' + (-vs).toFixed(2) + '초 늦었어요') : sk > sk0 && sk > 0 ? red('내 실력 승급! 맵 3곳에서 ' + GRADE[sk][1] + (sk < 4 ? ' 이상' : '')) : now >= goal ? red('오늘 목표 달성!') : nb && old ? red('내 최고 ' + (old - me.rec).toFixed(2) + '초 단축') : old ? me.rec - old < .005 ? '내 최고와 같은 기록' : '내 최고보다 ' + (me.rec - old).toFixed(2) + '초 늦음' : first ? '첫 배달 완료!' : '이 맵 첫 배달!';
      const bad = many ? [me.spilled && '쟁반 ' + me.spilled + '층 쏟음', k.walls && '벽에 ' + k.walls + '번 쿵'].filter(Boolean).join(', ') : ''; /* 첫 두 판은 말을 줄인다 */
      const worst = L && L.d > .35 ? row('놓친 곳', shape(i, L.q / SEC * track(i).L) + '<span>' + (L.l + 1) + '바퀴째 ' + L.d.toFixed(1) + '초' + (L.why ? '<br>' + L.why : '') + '</span>', 'wh') : '';
      const order = isT && open() ? row('주문서', had ? '오늘 최고 ' + f2(D.dy[od][1]) : red('도장 쾅!') + ' ' + D.st + '개째' + (D.st === 1 ? '<br>열흘 뒤 오늘의 나와 만나요' : '')) : '';
      const slip = '<div class="slip"><h2>배달 전표<small>' + ((d => (d.getMonth() + 1) + '월 ' + d.getDate() + '일')(new Date())) + ' <i>' + String(runsAll()).padStart(4, '0') + '</i></small></h2><dl>' + row('배달지', COURSES[i].name) + row('시간', f2(me.rec) + '<span class="stm in g' + Math.max(0, now) + '">' + GRADE[Math.max(0, now)][0].replace(/ (?=[^ ]+$)/, '<br>') + '</span>', 'big') + row('기록', note) + row('다음', nd) + order + worst + row('사고', bad) + '</dl></div>';
      return { nb, grade: now, up: up || vs > .005, slip, stamp: !!order && !had };
    },
  };
  return G;
}
