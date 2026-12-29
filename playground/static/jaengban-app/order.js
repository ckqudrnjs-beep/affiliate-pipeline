// 쟁반 드리프트 오늘의 주문서: 하루 한 맵씩 돌아 열흘마다 같은 길이 온다(한국 시각 밤 12시에 바뀜). 화면 없음, Node 에서도 돈다
export const dayNo = (ms = Date.now()) => Math.max(10000, Math.floor((ms + 9 * 36e5) / 864e5)), /* 시계가 아주 옛날인 기기도 다섯 자리 */ mapOf = (dn, n) => dn % n;
export const dateOf = dn => { const d = new Date(dn * 864e5); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate(); };
// 그 맵이 주문서였던 지난 날의 내 기록(가장 가까운 날). 없으면 null
export function past(dy, dn, id) { let b = null; for (const d in dy) if (+d < dn && dy[d][0] === id && (!b || +d > b.d)) b = { d: +d, t: dy[d][1] }; return b; }
export const ago = n => n === 10 ? '열흘 전 나' : n + '일 전 나';
