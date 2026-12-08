/* ---------- 카메라 거리 (BK 12/7 '이 구도가 유저가 더 좋아하지 않을까?' — 캐릭터·보스를 더 크게) ----------
   기본 화면을 조금 당기고(설정 '카메라' 가까이 1.15배 / 멀리 1배), 보스와 싸울 때는 더 당긴다(1.3배).
   그림이 미리 그린 비스듬한 그림이라 기울기는 그대로, 거리만 바꾼다. 휴대폰·PC, 한국어·영어 모두 같다. */
/* 12/8 BK '조금 더 뒤에서, 캐릭터가 너무 크게 보인다' → 기본을 '보통' .95(예전 가까이 1.15보다 17% 멀리), 멀리 .82. 가까이는 설정에 남김. */
const CAMZ = { near: 1.15, mid: .95, far: .82, boss: 1.13, mo: .74 };
function camZoomTick(dt) { if (!G) return; const base = CAMZ[OPT.cam] || CAMZ.mid, boss = G.bossNear && G.t - G.bossNear < .6 && !(G.P && G.P.dead);
  const mo = tossMo(), want = base * (boss ? CAMZ.boss : 1) * (G.bossFit || 1) /* r17: 4z8 bossCam — 낮은 화면에서 보스가 다 들어가게 */ * (mo ? CAMZ.mo : TOSS.cam && TOSS.big ? .86 : 1); /* r14: 큰 날리기 땐 조금 멀리 · r16 큰 장면: 섬 끝과 구름 바다가 보이게 더 멀리 */
  const rd = G.slowT > 0 ? dt / (G.slowK || .35) : dt; /* 느린 장면에서도 카메라는 제 속도로 */ G.camZ = (G.camZ || want) + (want - (G.camZ || want)) * (1 - Math.exp(-rd * (mo ? 4 : 2.5)));
  if (mo && G.slowT > 0) { const [cx, cy] = tossCamT(G.P), k = 1 - Math.exp(-rd * 6); G.cam[0] += (cx - G.cam[0]) * k; G.cam[1] += (cy - G.cam[1]) * k; } }
const camZ = () => (G && G.camZ) || 1;
