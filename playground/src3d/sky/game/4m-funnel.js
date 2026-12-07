/* ---------- 첫 길 지표 (2026-12-05 정식 오픈 준비): 새로 시작한 사람이 어디까지 가는지 단계 숫자만 보낸다 ---------- */
// 이 브라우저에서 1레벨 새 캐릭터로 시작한 적이 있을 때만 다음 단계를 센다. 단계마다 한 번만. 이름·기록은 보내지 않는다(functions/api/skyfunnel.js).
let FN_T = 0;
const fnGet = k => { try { return localStorage.getItem('sky_fn_' + k); } catch (e) { return '1'; } };
function fnSend(k) { if (fnGet(k)) return; try { localStorage.setItem('sky_fn_' + k, '1'); } catch (e) { return; }
  if (DEBUG) return; const d = fnGet('day') || '', r = fnGet('src') || 'direct'; // 시작한 날·처음 들어온 경로(사이트 nr_src1)를 같이 보냄 (2026-12-06)
  try { fetch('/api/skyfunnel?k=' + k + '&d=' + encodeURIComponent(d) + '&r=' + encodeURIComponent(r), { method: 'POST', keepalive: true }).catch(() => {}); } catch (e) {} }
const fnDay = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
function fnTick() { if (G.t - FN_T < 1) return; FN_T = G.t; const P = G.P;
  if (!fnGet('start')) { if (G.Wd.ch === 1 && P.lv === 1 && !P.kills) { try { localStorage.setItem('sky_fn_day', fnDay()); localStorage.setItem('sky_fn_src', localStorage.getItem('nr_src1') || 'direct'); } catch (e) {} fnSend('start'); } return; }
  if (P.kills > 0) fnSend('kill');
  if (P.q && Object.values(P.q).some(q => q && q.s >= 1)) fnSend('quest');
  if (P.q && Object.values(P.q).some(q => q && q.s >= 3)) fnSend('qdone');
  if (P.flags.tut === 9) fnSend('tut');
  if (P.lv >= 5) fnSend('lv5');
  if (P.flags.boss) fnSend('boss');
  /* 2026-12-07 BK '중간 이탈 막기': 여정 어디까지 가는지(장·레벨·다 깸), 3일·7일 뒤 복귀 */
  for (let c = 2; c <= 7; c++) if ((P.ch || 1) >= c || G.Wd.ch === c) fnSend('c' + c);
  if (P.lv >= 10) fnSend('lv10'); if (P.lv >= 20) fnSend('lv20'); if (P.flags.windlord) fnSend('clear');
  const d0 = fnGet('day'); if (d0 && d0 < fnDay()) fnSend('ret');
  if (d0) { const gap = (Date.parse(fnDay()) - Date.parse(d0)) / 864e5; if (gap >= 3) fnSend('ret3'); if (gap >= 7) fnSend('ret7'); } }
