/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 무대 공통: 그리개·카메라·빛. 게임(main.js)과 그림 확인(look.js)이 같이 써서 두 화면의 빛이 같다.
import * as THREE from 'three';
import { RGBELoader } from './vendor/RGBELoader.js';
import { QS, LOW } from './env.js';

// 하루의 빛(낮 0 → 노을 1 → 밤 2). 화면 전체의 색을 셰이더 하나로 물들인다: 노출 값에 때를 같이 실어 보냄(10의 자리 위 = 때×100, 아래 = 노출).
// 동물·말랑이·방석·빛줄기처럼 색을 읽어야 하는 것은 BG_LIT 표시를 달아 덜 물들게 함(등불을 받은 것처럼 보임) → 밤에도 색 맞추기가 어렵지 않게.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
vec3 CustomToneMapping( vec3 color ) {
  float P = floor( toneMappingExposure / 10. ) / 100., ex = toneMappingExposure - floor( toneMappingExposure / 10. ) * 10.;
  float n = clamp( P - 1., 0., 1. ), g = clamp( P, 0., 1. ) * ( 1. - n );
  #ifdef BG_LIT
    g *= .45; n *= .3;
  #endif
  color *= mix( vec3( 1. ), vec3( 1.12, .93, .72 ), g );
  float L = dot( color, vec3( .3, .59, .11 ) );
  color = mix( color, mix( color, vec3( L ), .38 ) * vec3( .37, .47, .84 ), n );
  const mat3 I = mat3( vec3( .59719, .07600, .02840 ), vec3( .35458, .90834, .13383 ), vec3( .04823, .01566, .83777 ) );
  const mat3 O = mat3( vec3( 1.60475, -.10208, -.00327 ), vec3( -.53108, 1.10813, -.07276 ), vec3( -.07367, -.00605, 1.07602 ) );
  return saturate( O * RRTAndODTFit( I * ( color * ex / .6 ) ) );
}`);
const SKY = [ // [해 색, 해 세기, 해 자리, 하늘빛, 땅빛, 채움 세기, 방 밝기, 노출]
  [0xffe3bd, 2.35, [-17, 24, 11], 0xffeedd, 0x7a5a3c, 0.35, 0.55, 0.86],
  [0xffb36b, 2.7, [-22, 17, 9], 0xffd9b8, 0x7c4c30, 0.38, 0.42, 0.88],
  [0xaebcff, 1.35, [-13, 25, 12], 0x9fb2ff, 0x4a3a52, 0.5, 0.16, 0.86],
];

export function makeStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance', preserveDrawingBuffer: QS.has('shot') });
  renderer.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1.5 : 2));
  renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 0.86;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  // 배경 = 흐릿한 따뜻한 방(책상 위 디오라마). 먼 책상은 같은 색으로 녹아든다.
  scene.background = new THREE.Color(0x6b4f3a); scene.fog = new THREE.Fog(0x6b4f3a, 46, 105);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 300);
  const target = new THREE.Vector3(0, 3.2, 0), camBase = new THREE.Vector3(), st0 = {};

  st0.ready = new Promise(done => new RGBELoader().load('tex/lythwood_room.hdr', t => {
    t.mapping = THREE.EquirectangularReflectionMapping;
    const env = () => { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(t).texture; pm.dispose(); };
    env(); canvas.addEventListener('webglcontextrestored', () => setTimeout(env, 0));   // 휴대폰이 화면을 거뒀다 돌려주면 방 빛을 다시 구움
    scene.background = t; scene.backgroundBlurriness = 0.6; st.light(st.p); done();
  }, undefined, done));   // 방 그림을 못 받아도 단색 배경으로 계속
  // 창가 햇살 하나(그림자) + 부드러운 채움 빛. 반짝임 대신 빛과 그늘 차이로 모양을 읽힌다.
  const sun = new THREE.DirectionalLight(0xffe3bd, 2.35); sun.position.set(-17, 24, 11); sun.castShadow = true;
  const S = sun.shadow; S.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); S.camera.left = S.camera.bottom = -15.5; S.camera.right = S.camera.top = 15.5; S.camera.near = 5; S.camera.far = 60; S.bias = -0.0005; S.normalBias = 0.035; S.radius = LOW ? 2 : 3.5;
  scene.add(sun); const fill = new THREE.HemisphereLight(0xffeedd, 0x7a5a3c, 0.35); scene.add(fill);

  const st = Object.assign(st0, { renderer, scene, camera, target, camBase, sun, fill, portrait: false, sx: 0, sy: 0, p: 0 });
  const c1 = new THREE.Color();
  st.light = p => {
    st.p = p; const i = p < 1 ? 0 : 1, f = p - i, A = SKY[i], B = SKY[i + 1], mix = q => A[q] + (B[q] - A[q]) * f;
    sun.color.set(A[0]).lerp(c1.set(B[0]), f); sun.intensity = mix(1); sun.position.set(...[0, 1, 2].map(q => A[2][q] + (B[2][q] - A[2][q]) * f));
    fill.color.set(A[3]).lerp(c1.set(B[3]), f); fill.groundColor.set(A[4]).lerp(c1.set(B[4]), f); fill.intensity = mix(5);
    scene.backgroundIntensity = mix(6); renderer.toneMappingExposure = Math.round(p * 100) * 10 + mix(7);
  };
  // 그림 밀기(원근은 그대로): 아래쪽 글자 화면(새 친구·합동 게이지)에 탑이 가리지 않게 조금 위로, 첫 화면에서는 오른쪽 카드를 피해 왼쪽으로(sx = 화면 너비의 비율). 끝 화면(세로)에서는 아래 글을 피해 위로(sy)
  st.view = () => {
    const w = innerWidth, h = innerHeight, up = QS.get('cam') === 'close' ? 0 : Math.round((st.portrait ? h * 0.05 : h * 0.062) + h * st.sy), ox = Math.round(w * (st.mir ? -st.sx : st.sx));
    if (up || ox) camera.setViewOffset(w, h, ox, up, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
  // 화면에 맞추기: 세로 화면은 탑이 가로에 꽉 차게, 가로 화면은 위아래가 다 보이게.
  st.fit = () => {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
    const portrait = st.portrait = h > w * 1.05;
    camera.fov = portrait ? 50 : 34;
    const hf = 2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect);
    const need = 11.5 / Math.tan(Math.min(hf, camera.fov * Math.PI / 180) / 2);
    const dist = (portrait ? need : Math.max(30, need) * 1.075) * (+QS.get('dist') || 1);   // 가로 화면은 아래 게이지 줄만큼 조금 작게
    // 내려다보는 각(라디안) 59°. 44~49°였을 때는 탑 뒤쪽 길의 18~25%가 벽에 가려 말랑이가 사라졌다(그림 비평 r2, 12/27).
    // 57°부터 가려지는 곳이 굴 입구만 남는다(길 위 71곳을 카메라에서 쏘아 잼). 더 올리면 동물이 납작해 보인다.
    const el = +QS.get('el') || 1.03;
    target.set(0, portrait ? 2.4 : 3.0, portrait ? 1.0 : 0.4);
    camBase.set(0, target.y + dist * Math.sin(el), target.z + dist * Math.cos(el));
    if (QS.get('cam') === 'close') { camera.fov = 30; camBase.set(4, 12, 15); target.set(0, 6.2, 2); }
    camera.position.copy(camBase); camera.lookAt(target);
    st.view();
  };
  addEventListener('resize', st.fit); st.fit();
  return st;
}
