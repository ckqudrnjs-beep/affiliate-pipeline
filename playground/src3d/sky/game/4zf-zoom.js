/* ---------- 카메라 거리 (BK 12/7 '이 구도가 유저가 더 좋아하지 않을까?' — 캐릭터·보스를 더 크게) ----------
   기본 화면을 조금 당기고(설정 '카메라' 가까이 1.15배 / 멀리 1배), 보스와 싸울 때는 더 당긴다(1.3배).
   그림이 미리 그린 비스듬한 그림이라 기울기는 그대로, 거리만 바꾼다. 휴대폰·PC, 한국어·영어 모두 같다. */
const CAMZ = { near: 1.15, far: 1, boss: 1.13 };
function camZoomTick(dt) { if (!G) return; const base = OPT.cam === 'far' ? CAMZ.far : CAMZ.near, boss = G.bossNear && G.t - G.bossNear < .6 && !(G.P && G.P.dead);
  const want = base * (boss ? CAMZ.boss : 1) * (TOSS.cam && TOSS.big ? .86 : 1); /* r14: 큰 날리기 땐 조금 멀리 */ G.camZ = (G.camZ || want) + (want - (G.camZ || want)) * (1 - Math.exp(-dt * 2.5)); }
const camZ = () => (G && G.camZ) || 1;
