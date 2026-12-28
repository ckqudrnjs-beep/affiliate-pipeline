/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 빙글 탑 모양 정보(그림과 규칙이 같이 씀). 단위는 m 비슷하게. 카메라는 +z 쪽(앞)에서 본다.
// 층 k 의 윗면 높이 y, 바깥 반지름 r. 길(나선 비탈) k 는 층 k 벽 바깥을 한 바퀴 돌며 아래층 높이에서 층 k 높이로 오른다.
export const TIERS = [
  { r: 9.4, y: 2.5 },
  { r: 6.3, y: 5.0 },
  { r: 3.2, y: 7.5 },
];
export const SLOTS = 6;                 // 층마다 수비대 자리 6개(60°)
export const STEP = Math.PI * 2 / SLOTS;
export const WALK_W = 1.3;              // 길 폭
export const WALK_GAP = 0.08;           // 벽과 길 사이
export const START_A = Math.PI / 2 - 0.35; // 길이 탑에 닿는 각도(앞쪽 조금 오른쪽)
export const IN_LEN = 7;                // 탑에 닿기 전 들판 길(접선 방향 곧은 길) 길이
export const POT_R = 1.35;              // 꿀단지 앞(길 끝) 반지름
export const ANIMAL_SCALE = 2.3;        // 동물 인형 배율(makeAnimal 은 키 1 안팎으로 빚음)
export const PAD_R = 0.66;              // 동물 받침(방석) 반지름
export const BAND_W = 1.7;              // 돌아가는 고리 폭: 바깥 끝(r+0.12)에서 안쪽으로

export const walkR = k => TIERS[k].r + WALK_GAP + WALK_W / 2;
export const baseY = k => (k === 0 ? 0 : TIERS[k - 1].y);
export const slotR = k => TIERS[k].r - 0.82;

// 규칙 계산용 삼각함수: 사칙연산만 써서 어느 기기·브라우저·서버에서나 끝자리까지 같은 값이 나온다
// (Math.sin 은 브라우저마다 끝자리가 다를 수 있어, 같은 입력을 다시 돌렸을 때 판이 어긋날 수 있다). 오차 1e-11 아래.
const TAU = Math.PI * 2, HPI = Math.PI / 2;
export function dsin(x) {
  x -= TAU * Math.floor((x + Math.PI) / TAU);
  if (x > HPI) x = Math.PI - x; else if (x < -HPI) x = -Math.PI - x;
  const q = x * x;
  return x * (1 + q * (-1 / 6 + q * (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 + q * (-1 / 39916800 + q * (1 / 6227020800 + q * (-1 / 1307674368000))))))));
}
export const dcos = x => dsin(x + HPI);

// 길 조각: 들판 길(in) + [바퀴(lap) + 안쪽으로 건너는 다리(cross)] × 3. 마지막 다리는 꿀단지 앞까지.
const segs = [];
(function build() {
  const n = TIERS.length;
  segs.push({ kind: 'in', k: 0, r: walkR(0), y: 0, len: IN_LEN });
  for (let k = 0; k < n; k++) {
    const r = walkR(k), y0 = baseY(k), y1 = TIERS[k].y, c = Math.PI * 2 * r;
    segs.push({ kind: 'lap', k, r, y0, y1, len: Math.sqrt(c * c + (y1 - y0) * (y1 - y0)) });
    const rNext = k < n - 1 ? walkR(k + 1) : POT_R;
    segs.push({ kind: 'cross', k, r0: r, r1: rNext, y: y1, len: Math.abs(r - rNext) });
  }
})();
export const SEGS = segs;
export const PATH_LEN = segs.reduce((a, s) => a + s.len, 0);
const CA = dcos(START_A), SA = dsin(START_A);

// s → {x,y,z, a(각도), k(층), r, cross, out(탑 밖 들판 길), dir(진행 방향 각; 모델 rotation.y = π/2 - dir)}
export function pathAt(s, out = {}) {
  let rem = Math.max(0, s);
  for (const g of segs) {
    if (rem <= g.len || g === segs[segs.length - 1]) {
      const t = Math.min(1, rem / g.len);
      out.out = false; out.cross = false; out.k = g.k; out.lap = g.k;
      if (g.kind === 'in') {
        const d = (1 - t) * g.len;   // 탑에 닿기까지 남은 거리. 접선 (-SA, CA) 을 따라 들어온다
        out.x = CA * g.r + SA * d; out.z = SA * g.r - CA * d; out.y = 0;
        out.a = START_A; out.r = Math.sqrt(g.r * g.r + d * d); out.out = true; out.lap = -1;
        out.dir = START_A + Math.PI / 2;
      } else if (g.kind === 'lap') {
        const a = START_A + t * Math.PI * 2;
        out.x = dcos(a) * g.r; out.z = dsin(a) * g.r; out.y = g.y0 + (g.y1 - g.y0) * t;
        out.a = a; out.r = g.r;
        out.dir = a + Math.PI / 2;   // 각도가 커지는 쪽으로 돎 → 진행 방향은 접선
      } else {
        const r = g.r0 + (g.r1 - g.r0) * t;
        out.x = CA * r; out.z = SA * r; out.y = g.y;
        out.a = START_A; out.r = r; out.cross = true;
        out.dir = START_A + Math.PI;  // 안쪽으로
      }
      out.t = t; return out;
    }
    rem -= g.len;
  }
  return out;
}

export const wrapA = a => { a %= Math.PI * 2; return a < 0 ? a + Math.PI * 2 : a; };
export const angDiff = (a, b) => { let d = wrapA(a - b); return d > Math.PI ? d - Math.PI * 2 : d; };
// 층 k 의 자리 j 가 지금 놓인 각도(rot = 돌린 칸 수, 소수 = 돌아가는 중)
export const slotA = (j, rot) => (j + rot) * STEP + START_A + STEP / 2;
// 한 줄(살) m 의 각도. 자리와 같은 6방향이고 길이 건너는 START_A 와는 30° 어긋나 있다.
export const lineA = m => m * STEP + START_A + STEP / 2;
