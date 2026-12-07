/* ---------- 녹음 효과음 겹치기 (2026-12-07 스팀 r7 채점 '효과음이 모두 코드 합성') ----------
   CC0 녹음 소리 몇 개를 한 파일(static/img/skymus/sfx.mp3)에 이어 붙이고 자리표(RSX.L: [시작초, 길이])로 꺼내 쓴다.
   만든 소리(5z-sfx.js)는 그대로 두고 위에 얹는다. 출처는 static/img/skymus/CREDITS.txt. */
const RSX = { buf: null, at: 0, L: {"flesh": [[0.0, 0.4099], [0.4899, 0.3843], [0.9542, 0.3803]], "metal": [[1.4144, 0.4054], [1.8999, 0.3713], [2.3512, 0.4246]], "wood": [[2.8558, 0.3405], [3.2764, 0.3381], [3.6945, 0.4722]], "crit": [[4.2467, 0.5], [4.8267, 0.5]], "kill": [[5.4067, 0.2795], [5.7662, 0.4641]], "boss": [[6.3103, 0.4362]], "splash": [[6.8265, 0.7307], [7.6372, 0.6391]], "whoosh": [[8.3562, 0.45], [8.8862, 0.45], [9.4162, 0.45]]} };
const RSX_MAT = { soft: 'flesh', plant: 'flesh', bird: 'flesh', metal: 'metal', wood: 'wood' };
function rsxLoad() { const c = A.ctx; if (!c || RSX.buf || RSX.at) return; RSX.at = 1;
  fetch('/img/skymus/sfx.mp3?v=1').then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then(b => { RSX.buf = b; }).catch(() => { RSX.at = 0; }); }
function rsx(k, v, rate, delay) { const c = A.ctx; if (!c || A.muted) return false; if (!RSX.buf) { rsxLoad(); return false; } const L = RSX.L[k]; if (!L) return false;
  const [o, d] = L[Math.random() * L.length | 0], s = c.createBufferSource(), g = c.createGain(); s.buffer = RSX.buf; s.playbackRate.value = rate || 1; g.gain.value = v == null ? .5 : v;
  s.connect(g); g.connect(A.master); s.start(c.currentTime + (delay || 0), o, d); return true; }
