/* ---------- 첫 길 지표 (2026-12-05 정식 오픈 준비): 새로 시작한 사람이 어디까지 가는지 단계 숫자만 보낸다 ---------- */
// 이 브라우저에서 1레벨 새 캐릭터로 시작한 적이 있을 때만 다음 단계를 센다. 단계마다 한 번만. 이름·기록은 보내지 않는다(functions/api/skyfunnel.js).
let FN_T = 0;
const fnGet = k => { try { return localStorage.getItem('sky_fn_' + k); } catch (e) { return '1'; } };
function fnSend(k) { if (fnGet(k)) return; try { localStorage.setItem('sky_fn_' + k, '1'); } catch (e) { return; }
  if (DEBUG) return; try { fetch('/api/skyfunnel?k=' + k, { method: 'POST', keepalive: true }).catch(() => {}); } catch (e) {} }
const fnDay = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
function fnTick() { if (G.t - FN_T < 1) return; FN_T = G.t; const P = G.P;
  if (!fnGet('start')) { if (G.Wd.ch === 1 && P.lv === 1 && !P.kills) { fnSend('start'); try { localStorage.setItem('sky_fn_day', fnDay()); } catch (e) {} } return; }
  if (P.kills > 0) fnSend('kill');
  if (P.q && Object.values(P.q).some(q => q && q.s >= 1)) fnSend('quest');
  if (P.flags.tut === 9) fnSend('tut');
  if (P.lv >= 5) fnSend('lv5');
  if (P.flags.boss) fnSend('boss');
  const d0 = fnGet('day'); if (d0 && d0 < fnDay()) fnSend('ret'); }
