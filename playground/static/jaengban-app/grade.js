/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 코스 고르기, 코스마다 기록과 도장(솜씨 세 단계), 배달꾼 등급, 영수증의 솜씨 줄과 다음에 해 볼 것 한마디.
import { COURSES, buildTrack } from './sim.js';

const KEY = 'jb_rec2', $n = COURSES.length, fx = t => t.toFixed(1) + '초', left = t => (Math.ceil(t * 10 - 1e-6) / 10).toFixed(1) + '초';
const RANK = [[0, '견습 배달꾼'], [1, '정식 배달꾼'], [4, '단골 많은 배달꾼'], [7, '베테랑 배달꾼'], [9, '시장 달인']];
export const stampsOf = (ci, t) => t ? COURSES[ci].cut.filter(c => t <= c).length : 0;
export const rankOf = n => RANK.filter(r => n >= r[0]).pop()[1];
const HOW = [
  '꺾으면서 <b>드리프트</b>를 누르면 쟁반이 휘청해요.<br>쓰러지기 직전에 놓으면 <b>슝!</b> 빨라져요.<br>쏟으면 그 자리에서 <b>확 느려져요.</b>',
  '놓자마자 방향을 풀고 드리프트를 <b>한 번 톡!</b><br>짧은 부스터가 한 번 더 붙어요.<br><b>‘출발!’</b>에 맞춰 톡 눌러도 튀어 나가요.',
  '고리가 <b>빨개질 때</b> 놓으면 <b>딱!</b> 가장 빨라요.<br>톡은 <b>곧은 길</b>에서, 앞 카트 뒤에서는 <b>바람</b>을 타요.<br>길이 좁아서 벽에 박으면 <b>크게 느려져요.</b>',
];
// 코스 모양 그림(길을 위에서 본 선)
function shape(co) { const T = buildTrack(co), P = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < T.N; i += 6) { const x = -T.x[i], y = -T.z[i]; P.push([x, y]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const k = 52 / Math.max(x1 - x0, y1 - y0), ox = 32 - (x0 + x1) / 2 * k, oy = 32 - (y0 + y1) / 2 * k; return '<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="' + (co.hw * .62).toFixed(1) + '" d="M' + P.map(p => (p[0] * k + ox).toFixed(1) + ' ' + (p[1] * k + oy).toFixed(1)).join('L') + 'Z"/></svg>'; }
const dots = (n, big) => '<span class="stp' + (big ? ' big3' : '') + '" role="img" aria-label="도장 ' + n + '개">' + [0, 1, 2].map(i => '<i class="' + (i < n ? 'on' : '') + '"></i>').join('') + '</span>';

export function makeGrade($, pick) {
  let D = { c: {}, last: 0, dash: 0 }; try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object' && v.c && typeof v.c === 'object' && !Array.isArray(v.c)) D = { c: v.c, last: v.last, dash: v.dash ? 1 : 0 }; } catch (e) { /* 깨진 기록은 새로 */ }
  if (!Number.isInteger(D.last) || D.last < 0 || D.last >= $n) D.last = 0;
  for (const co of COURSES) { const r = D.c[co.id], o = { n: 0, rec: 0, laps: [] }; if (r && typeof r === 'object') { if (Number.isFinite(r.n)) o.n = Math.max(0, Math.floor(r.n)); if (Number.isFinite(r.rec) && r.rec > 20 && r.rec < 3600) { o.rec = r.rec; if (Array.isArray(r.laps) && r.laps.every(Number.isFinite)) o.laps = r.laps.slice(0, 5); } } D.c[co.id] = o; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* 저장이 막힌 창에서도 판은 계속된다 */ } };
  const rc = i => D.c[COURSES[i].id], total = () => COURSES.reduce((a, c, i) => a + stampsOf(i, rc(i).rec), 0);
  let cur = D.last; const box = $('cs'), cards = COURSES.map((co, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cc'; b.onclick = () => { b.blur(); D.last = i; save(); pick(i); }; b._s = shape(co); box.appendChild(b); return b; });
  function title() {
    const n = total(); $('gr').innerHTML = n ? '<b>' + rankOf(n) + '</b> 도장 ' + n + '/' + $n * 3 : '코스마다 도장 3개를 모아 보세요';
    cards.forEach((b, i) => { const co = COURSES[i], r = rc(i); b.classList.toggle('on', i === cur); b.setAttribute('aria-pressed', i === cur); b.setAttribute('aria-label', co.lv + ' ' + co.name); b.innerHTML = '<em class="lv' + i + '">' + co.lv + '</em>' + b._s + '<span class="nm2">' + co.name + '</span>' + dots(stampsOf(i, r.rec)) + '<span class="bt">' + (r.rec ? fx(r.rec) : '아직 안 달림') + '</span>'; });
    $('hw').innerHTML = HOW[cur];
  }
  // 다음 판에 해 볼 것 하나: 가장 크게 잃은 것부터
  function advice(i, k, me) {
    if (me.spilled >= 5) return '쟁반을 많이 쏟았어요. 조금만 일찍 놓아 보세요.';
    if (k.walls >= (i > 1 ? 9 : 6)) return '벽에 ' + k.walls + '번 닿았어요. 코너보다 조금 먼저 꺾어 보세요.';
    if (k.supers < 5) return '쟁반이 더 휘청할 때까지 버티면 부스터가 세져요.';
    if (k.taps < 4) return '놓자마자 방향을 풀고 드리프트를 톡 눌러 보세요.';
    if (k.dash < 2) return '‘출발!’에 맞춰 드리프트를 톡 누르면 먼저 나가요.';
    if (k.bests < 5) return '노란 고리를 넘겨 빨간 고리에서 놓아 보세요.';
    if (i > 1 && k.taps > 12 && me.rec > COURSES[i].cut[2]) return '굽이가 이어지는 곳에서는 톡을 아끼고 곧은 길에서 누르세요.';
    if (i > 1 && k.drafts < 2) return '앞 카트 바로 뒤에 붙었다가 옆으로 빠지면 더 빨라져요.';
    return i < $n - 1 ? COURSES[i + 1].lv + ' 코스도 달릴 만해요.' : '바람 타기까지 이어 보세요.';
  }
  const G = {
    get ci() { return cur; }, set(i) { cur = i; title(); }, title, runs: i => rc(i).n, get dashed() { return !!D.dash; },
    best: i => rc(i).rec ? { rec: rc(i).rec, laps: rc(i).laps } : null,
    finish(i, me, k) {
      const r = rc(i), old = r.rec, was = stampsOf(i, old), rk = rankOf(total()), nb = !old || me.rec < old; r.n++; if (nb) { r.rec = me.rec; r.laps = [...k.laps]; } if (k.dash === 2) D.dash = 1; save();
      const s = stampsOf(i, me.rec), cut = COURSES[i].cut, now = stampsOf(i, r.rec), rk2 = rankOf(total()), up = now > was || rk2 !== rk;
      const row = (a, b) => '<div class="r"><span>' + a + '</span><span>' + b + '</span></div>';
      const stampsHTML = '<div class="keep">' + dots(s, 1) + '<div>' + (s === 3 ? '도장 다 모았어요' : s ? '도장 ' + s + '개' : '첫 도장까지 ' + left(me.rec - cut[0])) + (s && s < 3 ? ' <small>' + (s + 1) + '개째까지 <span class="nw">' + left(me.rec - cut[s]) + '</span></small>' : '') + '</div></div>' + (rk2 !== rk ? '<span class="nb">' + rk2 + '이 됐어요</span>' : nb && old ? '<span class="nb">내 최고 기록</span>' : '');
      const rows = row('딱! 부스터', k.bests + '번') + row('아슬아슬 부스터', k.supers - k.bests + '번') + row('톡 부스터', k.taps + '번') + row('바람 타기', k.drafts + '번') + row('쏟은 쟁반', me.spilled + '층') + row('벽에 닿음', k.walls + '번');
      const d = Math.abs(old - me.rec).toFixed(2), first = !old ? '' : nb ? '이전 기록보다 ' + d + '초 빨라졌어요.<br>' : '내 최고 기록보다 ' + d + '초 늦었어요.<br>';
      return { nb, stamps: s, up, stampsHTML, rows, say: first + advice(i, k, me) };
    },
  };
  return G;
}
