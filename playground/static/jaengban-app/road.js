// 쟁반 드리프트: 등급 기준과 길 모양 표시. 게임(grade.js)과 연습 그림자 도구(tools/jaengban/ghosts.mjs)가 같이 쓴다
export const CUT = [1e9, 1.25, 1.14, 1.06, 1];
export const cutOf = (co, g) => Math.floor(co.par * CUT[g] * 100) / 100;
// 길 모양을 바꾸면 옛 그림자가 땅속으로 달리므로, 길 표시가 다르면 버린다
export function roadSig(c) { const s = JSON.stringify([c.pts, c.Y, c.W].concat(c.swell ? [c.swell] : [])); let h = 7; for (let j = 0; j < s.length; j++) h = (h * 31 + s.charCodeAt(j)) | 0; return h; }
