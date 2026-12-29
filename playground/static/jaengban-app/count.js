/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 처음 온 사람이 어디까지 가는지, 기기에서 얼마나 부드러운지를 숫자로만 센다(functions/api/skyfunnel.js 의 k=jb).
// 단계 이름과 기기 종류만 보내고, 사람·기기를 알아볼 값과 기록은 보내지 않는다. 단계마다 들어온 동안 한 번만.
const T0 = performance.now(), sent = {}, dv = matchMedia('(pointer: coarse)').matches ? 'm' : 'd';
let fresh = 'n'; try { fresh = /"n":[1-9]/.test(localStorage.getItem('jb_rec3') || '') ? 'o' : 'n'; } catch (e) { /* 저장이 막힌 창 */ }
const live = location.hostname === '5raksil.com' && !navigator.webdriver;
const send = s => { if (!s || sent[s]) return; sent[s] = 1; if (live) try { fetch('/api/skyfunnel?k=jb&dv=' + dv + '&f=' + fresh + '&s=' + s, { method: 'POST', keepalive: true }).catch(() => {}); } catch (e) { /* 세기는 실패해도 된다 */ } };
// load 열기 시작, title 첫 화면, drift 첫 드리프트, lap 첫 바퀴, fin 첫 완주, again 두 판 이상
export function step(s) { send(s); if (s === 'title') { const t = (performance.now() - T0) / 1000; send('ld' + (t < 3 ? 3 : t < 6 ? 6 : t < 10 ? 10 : t < 20 ? 20 : 99)); } }
let told = false, n = 0, sum = 0, slow = 0;
// 달리는 동안의 한 장 시간을 모아 두었다가, 부르면 구간 이름을 돌려준다(f 평균 초당 장수, j 50ms 넘게 걸린 장의 비율)
export function frames(dt) { if (dt !== undefined) { if (dt < 1) { n++; sum += dt; if (dt > .05) slow++; } return ''; } if (n < 300 || told) return ''; told = true; const f = n / sum, r = 'f' + (f < 20 ? 0 : f < 30 ? 20 : f < 45 ? 30 : f < 55 ? 45 : 55); send('j' + (slow / n < .01 ? 0 : slow / n < .05 ? 1 : 5)); return r; }
