/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 그림 확인용 장면(게임 규칙 없음): 동물 여섯과 세 단계, 길 위에 젤리 11종. look.html 로 연다.
// ?cam=close(가까이) · ?low=1(휴대폰 그림) · ?shot=1(사진용 버퍼 유지) · ?freeze=1(움직임 멈춤)
import * as THREE from 'three';
import { QS } from './env.js';
import { makeStage } from './stage.js';
import { buildWorld } from './world.js';
import { KINDS, makeAnimal, animateAnimal, setAnimalLevel, makeJelly, animateJelly, setJellyColor, JELLY } from './figures.js';
import { TIERS, SLOTS, slotR, slotA, pathAt, ANIMAL_SCALE } from './geo.js';

const st = makeStage(document.getElementById('c'));
const { scene, camera, renderer } = st;
const W = await buildWorld(scene, renderer);
if (QS.get('skin')) W.setSkin(QS.get('skin'));
const kinds = Object.keys(KINDS), animals = [], jellies = [];
// 14마리(빈자리 4개): 앞쪽 자리에 여섯 종이 다 보이게
const PLAN = [['blue1', 'red0', 'yellow1', 'green0', null, 'pink0'], ['red2', 'yellow0', 'green1', 'purple1', 'blue0', null], ['green2', 'blue2', 'pink1', null, 'purple2', null]];
PLAN.forEach((row, k) => row.forEach((s, j) => {
  if (!s) { W.setSlot(k, j, null, 0); return; }
  const kind = s.slice(0, -1), lv = +s.slice(-1), a = makeAnimal(kind), ang = slotA(j, 0), r = slotR(k); setAnimalLevel(a, lv);
  a.position.set(Math.cos(ang) * r, 0.3, Math.sin(ang) * r); a.rotation.y = Math.PI / 2 - ang; a.scale.setScalar(ANIMAL_SCALE);
  W.rims[k].add(a); animals.push(a); W.setSlot(k, j, KINDS[kind].color, k === 1 && j < 1 ? 1 : 0);
}));
// 젤리 15: 11종 + 흔한 것 넷
const put = (ty, s) => { const g = makeJelly(ty); scene.add(g); jellies.push({ g, s }); return g; };
[['plain', 4], ['fast', 10], ['fat', 16.5], ['shield', 22], ['color', 27], ['split', 32], ['armor', 74], ['healer', 79], ['boss', 86], ['boss2', 93], ['boss3', 123], ['plain', 1], ['color', 100], ['plain', 118], ['fast', 129]].forEach(([ty, s], i) => { const g = put(ty, s); if (ty === 'color') setJellyColor(g, KINDS[kinds[i % 6]].color); });
const p = {}, clock = new THREE.Clock(), fz = QS.has('freeze');
window.__bg = { scene, camera, renderer, W, st, animals, jellies, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, tex: renderer.info.memory.textures, geo: renderer.info.memory.geometries }) };
renderer.setAnimationLoop(() => {
  const t = fz ? 1 : clock.getElapsedTime();
  animals.forEach(a => animateAnimal(a, t, 0, 0));
  jellies.forEach(o => { pathAt(o.s, p); o.g.position.set(p.x, p.y, p.z); o.g.rotation.y = Math.PI / 2 - p.dir; animateJelly(o.g, t, 1, 0); });
  if (W.update) W.update(t, 0.016);
  renderer.render(scene, camera);
});
