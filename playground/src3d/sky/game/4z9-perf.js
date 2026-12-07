// 프레임 측정(12/7 r4 스팀 체크 '성능 측정 안 됨'): 설정 '프레임 보기'를 켜면 왼쪽 아래에 지금 FPS·평균·1% 최저를 보여 준다.
// 보스전 프레임은 따로 모아 둔다(__sky.perf()로도 읽음). 휴대폰·PC 같음.
const PERF = { all: [], boss: [], el: null, t: 0 };
function perfPush(a, ms) { a.push(ms); if (a.length > 1800) a.shift(); }
function perfStat(a) { if (a.length < 30) return null; const s = a.slice().sort((p, q) => q - p), avg = a.reduce((p, q) => p + q, 0) / a.length, n1 = Math.max(1, Math.floor(a.length / 100)), low = s.slice(0, n1).reduce((p, q) => p + q, 0) / n1;
  return { fps: Math.round(1000 / avg), low1: Math.round(1000 / low), n: a.length }; }
function perfTick(ms) { if (!G || PANEL || ms > 250) return; perfPush(PERF.all, ms); if (G.mobs && G.mobs.some(m => m.D.boss && !m.dead && m.st !== 'idle')) perfPush(PERF.boss, ms);
  PERF.p = (PERF.p || 0) + ms; if (!PERF.sent && PERF.p > 180000) perfSend();
  PERF.t += ms; if (!OPT.fps) { if (PERF.el) PERF.el.hidden = true; return; } if (PERF.t < 500) return; PERF.t = 0;
  if (!PERF.el) { PERF.el = document.createElement('div'); PERF.el.style.cssText = 'position:absolute;left:8px;bottom:6px;z-index:5;font:700 11px system-ui;color:#fff;background:rgba(20,16,10,.6);padding:2px 6px;border-radius:6px;pointer-events:none'; ov.appendChild(PERF.el); }
  const A = perfStat(PERF.all.slice(-120)), L = perfStat(PERF.all), B = perfStat(PERF.boss); PERF.el.hidden = false;
  PERF.el.textContent = A ? `FPS ${A.fps} · 평균 ${L.fps} · 1% ${L.low1}${B ? ` · 보스 ${B.fps}/${B.low1}` : ''}` : 'FPS …'; }
/* 12/7 r9 스팀 체크 '성능 측정값': 3분 넘게 한 판에서 한 번, 기기 종류와 프레임 구간 숫자만 보낸다(사람을 알아볼 값 없음). 관리자 화면에 날짜별로 쌓인다. */
function perfBk(f) { return f == null ? '' : f < 30 ? 'lt30' : f < 45 ? '30' : f < 55 ? '45' : '55'; }
function perfSend() { PERF.sent = 1; const L = perfStat(PERF.all), B = perfStat(PERF.boss); if (!L) return;
  const dv = (window.matchMedia && matchMedia('(pointer:coarse)').matches) ? 'm' : 'd';
  try { fetch('/api/skyfunnel?k=perf&dv=' + dv + '&fa=' + perfBk(L.fps) + '&fl=' + perfBk(L.low1) + '&fb=' + (B ? perfBk(B.fps) : ''), { method: 'POST', keepalive: true }).catch(() => {}); } catch (e) {} }
