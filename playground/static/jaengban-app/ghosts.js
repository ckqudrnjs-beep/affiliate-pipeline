// 쟁반 드리프트 연습 그림자: 컴퓨터가 달린 기록(gh/<맵>.json). 0.1초마다 자리(x·z·높이 1/20m, 방향 1/100라디안)를 앞 자리와의 차이 한 바이트씩으로 적는다
const W = 628; // 한 바퀴(1/100라디안)
export function encode(p) { let s = ''; const q = [p[0], p[1], p[2], p[3]], h = [...q]; for (let i = 4; i < p.length; i += 4) for (let j = 0; j < 4; j++) { let d = p[i + j] - q[j]; if (j === 3) d -= W * Math.round(d / W); const e = Math.max(-127, Math.min(127, d)); q[j] += e; s += String.fromCharCode(e + 128); } return h.join() + '|' + btoa(s); }
export function decode(t) { const i = t.indexOf('|'), q = t.slice(0, i).split(',').map(Number), s = atob(t.slice(i + 1)), p = [...q]; for (let n = 0; n < s.length; n++) { const j = n & 3; q[j] += s.charCodeAt(n) - 128; p.push(q[j]); } return p; }
const C = {}; // 맵마다 한 번만 받는다. 못 받으면 연습 그림자 없이 달린다
export function load(id, sig, done) { if (C[id]) return C[id] === 1 ? null : C[id].v; C[id] = 1; fetch('gh/' + id + '.json?g=' + sig).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { C[id] = { v: j && j.g === sig && Array.isArray(j.v) && j.v.length === 4 ? j.v : null }; if (done) done(); }).catch(() => { C[id] = { v: null }; }); return null; }
