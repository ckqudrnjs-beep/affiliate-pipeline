/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 무대 공통: 그리개·카메라·빛. 게임(main.js)과 그림 확인(look.js)이 같이 써서 두 화면의 빛이 같다.
import * as THREE from 'three';
import { RGBELoader } from './vendor/RGBELoader.js';
import { QS, LOW } from './env.js';

export function makeStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: QS.has('shot') });
  renderer.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.86;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  // 배경 = 흐릿한 따뜻한 방(책상 위 디오라마). 먼 책상은 같은 색으로 녹아든다.
  scene.background = new THREE.Color(0x6b4f3a); scene.fog = new THREE.Fog(0x6b4f3a, 46, 105);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 300);
  const target = new THREE.Vector3(0, 3.2, 0), camBase = new THREE.Vector3();

  new RGBELoader().load('tex/lythwood_room.hdr', t => {
    t.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(t).texture; pm.dispose();
    scene.background = t; scene.backgroundBlurriness = 0.6; scene.backgroundIntensity = 0.55;
  });
  // 창가 햇살 하나(그림자) + 부드러운 채움 빛. 반짝임 대신 빛과 그늘 차이로 모양을 읽힌다.
  const sun = new THREE.DirectionalLight(0xffe3bd, 2.35); sun.position.set(-17, 24, 11); sun.castShadow = true;
  const S = sun.shadow; S.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); S.camera.left = S.camera.bottom = -15.5; S.camera.right = S.camera.top = 15.5; S.camera.near = 5; S.camera.far = 60; S.bias = -0.0005; S.normalBias = 0.035; S.radius = LOW ? 2 : 3.5;
  scene.add(sun); const fill = new THREE.HemisphereLight(0xffeedd, 0x7a5a3c, 0.35); scene.add(fill);

  const st = { renderer, scene, camera, target, camBase, sun, fill, portrait: false };
  // 화면에 맞추기: 세로 화면은 탑이 가로에 꽉 차게, 가로 화면은 위아래가 다 보이게.
  st.fit = () => {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
    const portrait = st.portrait = h > w * 1.05;
    camera.fov = portrait ? 50 : 34;
    const hf = 2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect);
    const need = 11.5 / Math.tan(Math.min(hf, camera.fov * Math.PI / 180) / 2);
    const dist = portrait ? need : Math.max(30, need) * 1.075;   // 가로 화면은 아래 게이지 줄만큼 조금 작게
    const el = portrait ? 0.86 : 0.76;   // 내려다보는 각(라디안). 세로 화면도 너무 내려다보면 동물이 납작해 보임
    target.set(0, portrait ? 2.4 : 3.0, portrait ? 1.0 : 0.4);
    camBase.set(0, target.y + dist * Math.sin(el), target.z + dist * Math.cos(el));
    if (QS.get('cam') === 'close') { camera.fov = 30; camBase.set(4, 12, 15); target.set(0, 6.2, 2); }
    camera.position.copy(camBase); camera.lookAt(target);
    // 아래쪽 글자 화면(새 친구·합동 게이지)에 탑이 가리지 않게 그림을 조금 위로 올림(원근은 그대로)
    const up = QS.get('cam') === 'close' ? 0 : Math.round(portrait ? h * 0.05 : h * 0.062);
    if (up) camera.setViewOffset(w, h, 0, up, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', st.fit); st.fit();
  return st;
}
