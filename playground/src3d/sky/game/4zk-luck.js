/* ---------- 운 줄이기 (RPG_DEPTH 4, 12/7) ----------
   바람 운: 레벨 8 이상 장비가 떨어질 때마다 P.flags.wl 이 1씩 쌓이고, 쌓일수록 '전해진' 확률이 더해진다.
   전해진 장비가 실제로 나오면 0으로 돌아간다. 가게 목록(고정 난수)에는 쓰지 않는다(LUCK.off).
   옵션 고정: 다시 굴리기 전에 지킬 옵션 하나(it.afk)를 고르면 그 옵션은 바뀌지 않는다. 대신 값이 1.5배. */
const LUCK = { off: 0 };
function luckBonus(P) { const w = (P && P.flags && P.flags.wl) || 0; return Math.min(.06, .03 * Math.pow(w / 400, 2)); }
function luckOdds(O, ilv) { const P = G && G.P; if (LUCK.off || !P || ilv < 8) return O; const b = luckBonus(P); if (!b) return O;
  const add = Math.min(b, O[0]); O.u += add; O[0] -= add; return O; }
function luckRoll(ilv, it) { const P = G && G.P; if (LUCK.off || !P || ilv < 8) return; if (it && it.u) P.flags.wl = 0; else P.flags.wl = (P.flags.wl || 0) + 1; }
function luckLine(P) { const b = luckBonus(P); return b >= .001 ? ' · 바람 운 +' + (b * 100).toFixed(1) + '%' : ''; }
function rerollCost(it) { return Math.round((40 + it.ilv * 15) * (it.afk != null ? 1.5 : 1)); }
function afkHtml(it) { if (it.af.length < 2) return '';
  return '<div class="sk-afk"><small class="m" style="width:100%">' + '📌 지킬 옵션 (값 ×1.5)' + '</small>' + it.af.map(([k, v], i) => `<button class="sk-b${it.afk === i ? ' p' : ''}" data-a="afk" data-i="${i}">${it.afk === i ? '📌 ' : ''}${afxText(k, v, G.P.cls)}</button>`).join('') + '</div>'; }
