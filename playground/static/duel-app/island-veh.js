// 에잇섬 탈것 그리기·소리(12/13 BK '1.7배 넓히고 차·오토바이'). 움직임·맞음은 island-sim.js(방장) 이 정하고, 여기선 모양만.
// 모델: models/island/{jeep,moto}[_lite].glb + tex/veh/*(12/23 부터 우리 코드로 지어 구운 것, tools/isle_veh_*.py, LICENSE.md). 묶음(몸통·바퀴·핸들)이 파일에 나뉘어 있음.
// 그리기 호출을 아끼려고 종류마다 몸통 1 + 바퀴 1~2 개를 InstancedMesh 로(차 14대 = 5번). 200m 밖·부서진 뒤 오래된 것은 안 그림.
(function () {
  "use strict";
  const V = window.ISLE_VEH = { cut: null, ready: false, load, build, update, clear, engine, stopEngine, partsFor: () => null };
  V.root = () => R && R.root;
  V.pose = i => (R && R.pose && R.pose[i]) || null;   // 그려진 기울기(탄 사람 자리를 차에 붙일 때 씀)
  const SPEC = {
    // 12/23 새 모델: 모양·무늬 모두 우리 코드로 지어 구움(tools/isle_veh_*.py). 묶음 = body · (지프) top 앞유리 틀·철봉, steer 운전대, wheel · (오토바이) bar 핸들 뭉치, wheelF·wheelR.
    // 바퀴 자리·반지름은 예전 모델과 같음(m, 앞 = -z)
    jeep: { wheels: [{ c: [-0.7203, 0.4417, 0.7348], R: 0.443, g: "wheel" }, { c: [0.7203, 0.4417, 0.7348], R: 0.443, g: "wheel" }, { c: [-0.7203, 0.4417, -1.1742], R: 0.443, g: "wheel", front: true }, { c: [0.7203, 0.4417, -1.1742], R: 0.443, g: "wheel", front: true }] },
    moto: { wheels: [{ c: [0, 0.3117, 0.6723], R: 0.3046, g: "wheelR" }, { c: [0, 0.339, -0.729], R: 0.3362, g: "wheelF", front: true }] },
  };
  const VER = "20261223v", JW = { C: [-0.31, 1.451, -0.3155], n: [0, 0.612, 0.791], k: 0.85 };   // 지프 운전대 가운데·축·꺾임(island.js DRIVE.jeep 과 같음)
  // 속도 바늘(1인칭에서만, 그리기 +1): c 판 가운데 · n 판이 보는 쪽(차 좌표) · v 눈금 끝 속도(m/s) · a 0 일 때와 끝까지의 각(라디안)
  const DIAL = { jeep: { c: [-0.3452, 1.439, -0.4585], n: [-0.0502, 0.502, 0.8634], v: 33.3, a: [-2.18, 4.36] }, moto: { c: [-0.045, 1.0928, -0.4584], n: [0, 0.8, 0.6], v: 33.3, a: [-2.18, 4.19] } };
  let T = null, LITE = false;   // 종류별 { body, own, bar, wheelGeos[], wheelAt[], R[], front[] }
  function toFloat(mesh) {   // 양자화 좌표 → 실수(m)
    const geo = mesh.geometry, g = new THREE.BufferGeometry(); mesh.updateMatrixWorld(true);
    for (const name of ["position", "normal", "uv"]) {
      const a = geo.getAttribute(name), out = new Float32Array(a.count * a.itemSize);
      for (let i = 0, k = 0; i < a.count; i++) { out[k++] = a.getX(i); out[k++] = a.getY(i); if (a.itemSize > 2) out[k++] = a.getZ(i); }
      g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
    }
    g.setIndex(Array.from(geo.index.array)); g.applyMatrix4(mesh.matrixWorld); g.computeBoundingSphere(); return g;
  }
  // 색(webp) + 법선·거칠기 한 장(빨강 = 법선 x, 초록 = 거칠기, 파랑 = 법선 y)
  function tex(file, srgb) {
    const t = new THREE.TextureLoader().load("tex/veh/" + file + "?v=" + VER); t.flipY = false; t.anisotropy = LITE ? 4 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // 탈것 겉면(지프·오토바이·마을 트럭이 같이 씀): 구운 법선·거칠기 + 하늘빛 비침(칠·유리·거울, 반사 그림 없이 하늘·땅 두 색) + (PC) 가까이서 보이는 잔 알갱이·좌우가 다른 흙 얼룩
  function skin(name, opt = {}) {
    const px = LITE ? 512 : 1024, nr = tex(`${name}_n_${px}.jpg`), m = new THREE.MeshStandardMaterial({ map: tex(`${name}_${LITE ? "l" : "c"}_1024.webp`, true), normalMap: nr, roughnessMap: nr, roughness: 1, metalness: 0, vertexColors: !!opt.paint });
    const lite = LITE; m.customProgramCacheKey = () => "vehskin2" + (lite ? "l" : "") + (opt.paint ? "p" : "");
    m.onBeforeCompile = sh => {
      if (!lite) sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vOb;").replace("#include <begin_vertex>", `#include <begin_vertex>
        vOb = position;
        #ifdef USE_INSTANCING_COLOR
          vOb += floor(instanceColor.r * 97.0) * 3.7;   // 차마다 얼룩 자리가 다르게
        #endif`);
      let f = sh.fragmentShader;
      if (opt.paint) f = f.replace("#include <color_fragment>", `{ float gy = texture2D(map, vMapUv).a * 2.0 - 1.0; diffuseColor.rgb = max(vec3(0.0), diffuseColor.rgb - (1.0 - vColor.rgb) * gy * gy); }   // 구운 색에서 칠 몫(알파에 구워 둠)만 차 색으로, 흙·녹·유리는 제 색
        vec2 vgT = 2.2 / vec2(textureSize(map, 0)); float vgG = vgIs(vMapUv), vgE = max(max(vgIs(vMapUv + vec2(vgT.x, 0.0)), vgIs(vMapUv - vec2(vgT.x, 0.0))), max(vgIs(vMapUv + vec2(0.0, vgT.y)), vgIs(vMapUv - vec2(0.0, vgT.y)))) * (1.0 - vgG);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.013), max(vgE, vgG * 0.5));   // 12/23 12차 '차 유리가 회색 판, 테두리가 찢김': 유리 자리 둘레에 곧은 고무 띠, 유리 속은 어둡게(비침은 아래에서)`)
        .replace("#include <map_pars_fragment>", `#include <map_pars_fragment>
        float vgIs(vec2 uv) { return 1.0 - smoothstep(0.003, 0.008, distance(texture2D(map, uv).rgb, vec3(0.0203, 0.0242, 0.0273))); }   // 구운 유리 색인가
        float vgH(float x) { return fract(sin(x * 91.7) * 4375.85); }
        // 유리에 비친 거리: 위는 하늘, 아래는 옅은 건물 줄(높이가 들쭉날쭉), 맨 아래는 땅
        vec3 vgStreet(vec3 d, vec3 sky, vec3 gnd) { float a = atan(d.x, d.z) * 5.2, i = floor(a), h = 0.08 + 0.13 * vgH(i), w = max(fwidth(d.y), 0.012); vec3 sk = sky * mix(1.25, 0.62, smoothstep(0.05, 0.9, d.y));
          vec3 b = sky * (0.30 + 0.14 * vgH(i + 7.0)); return mix(gnd * 0.16, mix(b, sk, smoothstep(h - w, h + w, d.y)), smoothstep(-0.05 - w, -0.05 + w, d.y)); }`);
      f = f.replace("#include <normal_fragment_maps>", `{ vec2 nr = texture2D(normalMap, vNormalMapUv).rb * 2.0 - 1.0; ${opt.paint ? "nr *= 1.0 - max(vgG, vgE); " : ""}normal = normalize(tbn * vec3(nr * normalScale, sqrt(max(0.05, 1.0 - dot(nr, nr))))); }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        { vec3 vd = normalize(vViewPosition), rf = inverseTransformDirection(reflect(-vd, normal), viewMatrix); float gl = 1.0 - roughnessFactor, fr = 0.04 + 0.96 * pow(1.0 - clamp(dot(normal, vd), 0.0, 1.0), 5.0);
          #if NUM_HEMI_LIGHTS > 0
            vec3 sk = mix(hemisphereLights[0].groundColor * 0.22, hemisphereLights[0].skyColor * mix(1.15, 0.7, smoothstep(0.1, 0.8, rf.y)), smoothstep(-0.12, 0.14, rf.y));
            totalEmissiveRadiance += sk * (fr * gl * gl * 1.5 + smoothstep(0.72, 0.9, gl) * ${opt.paint ? "0.045" : "0.32"}) + diffuseColor.rgb * hemisphereLights[0].skyColor * 0.05;   // 유리·거울처럼 매끈한 곳은 하늘이 비침 + 그늘이 검게 뭉개지지 않게
            ${opt.paint ? "totalEmissiveRadiance = mix(totalEmissiveRadiance, vgStreet(rf, hemisphereLights[0].skyColor, hemisphereLights[0].groundColor) * (0.20 + 0.8 * fr), vgG);" : ""}
          #endif
        }`);
      if (!lite) f = f.replace("#include <common>", `#include <common>
        varying vec3 vOb;
        float vhh(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float vhn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(vhh(i), vhh(i + vec3(1, 0, 0)), f.x), mix(vhh(i + vec3(0, 1, 0)), vhh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(vhh(i + vec3(0, 0, 1)), vhh(i + vec3(1, 0, 1)), f.x), mix(vhh(i + vec3(0, 1, 1)), vhh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
        .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        { float nz = vhn(vOb * 3.1), nd = 1.0 - smoothstep(1.2, 4.0, length(vViewPosition)), up = smoothstep(0.2, 0.55, roughnessFactor);
          float du = smoothstep(0.52, 0.8, nz * 0.75 + 0.25 * vhn(vOb * 14.0)) * up; diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, 0.86 + 0.28 * nz, up), vec3(0.27, 0.21, 0.14), du * 0.24); roughnessFactor = mix(roughnessFactor, 0.95, du * 0.5);
          if (nd > 0.0) { float g1 = vhn(vOb * 260.0) - 0.5; diffuseColor.rgb *= 1.0 + g1 * 0.22 * nd * up; roughnessFactor = clamp(roughnessFactor + g1 * 0.22 * nd, 0.04, 1.0); } }`);
      sh.fragmentShader = f;
    };
    return m;
  }
  V.skin = (name, opt, lite) => { const k = LITE; if (lite != null) LITE = lite; const m = skin(name, opt); LITE = k; return m; };
  // 마을 트럭·승합차(island-town.js): 세워 둔 차 전부를 한 덩어리(그리기 1번)로. list = [{ van, x, z, rot, col:"#..", cargo }], 받는 대로 cb(mesh), 못 받으면 cb(null)
  V.town = function (list, G, lite, cb) {
    const L = window.THREE_EXT && window.THREE_EXT.GLTFLoader; if (!L || !list.length) return cb(null);
    const go = P => {
      const c = new THREE.Color(), parts = []; let nv = 0, ni = 0;
      for (const o of list) for (const k of o.van ? ["vp", "vf"] : o.cargo ? ["tp", "tf", "cargo"] : ["tp", "tf"]) { const g = P[k]; parts.push([o, g, k[1] === "p"]); nv += g.attributes.position.count; ni += g.index.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni); let v = 0, q = 0;
      for (const [o, g, paint] of parts) {
        const a = g.attributes.position.array, b = g.attributes.normal.array, u = g.attributes.uv.array, I = g.index.array, n = a.length / 3, cs = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0); if (paint) c.set(o.col); else c.setRGB(1, 1, 1);
        for (let i = 0; i < n; i++) { const w = (v + i) * 3, j = i * 3; pos[w] = o.x + a[j] * cs + a[j + 2] * sn; pos[w + 1] = G + a[j + 1]; pos[w + 2] = o.z - a[j] * sn + a[j + 2] * cs; nor[w] = b[j] * cs + b[j + 2] * sn; nor[w + 1] = b[j + 1]; nor[w + 2] = -b[j] * sn + b[j + 2] * cs; col[w] = c.r; col[w + 1] = c.g; col[w + 2] = c.b; }
        uv.set(u, v * 2); for (let i = 0; i < I.length; i++) idx[q++] = I[i] + v; v += n;
      }
      const g = new THREE.BufferGeometry(); for (const [n, a, s] of [["position", pos, 3], ["normal", nor, 3], ["uv", uv, 2], ["color", col, 3]]) g.setAttribute(n, new THREE.BufferAttribute(a, s));
      g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, P.mat); m.castShadow = !lite; m.receiveShadow = true; m.name = "townveh"; cb(m);
    };
    const C = V._tw || (V._tw = {}), k = lite ? "l" : "h"; if (C[k]) return go(C[k]);
    new L().load(`models/island/truck${lite ? "_lite" : ""}.glb?v=${VER}`, r => { let P = null; try { P = { mat: V.skin("truck", { paint: true }, lite) }; r.scene.traverse(o => { if (o.isMesh) P[o.name] = toFloat(o); }); const n = x => P[x].index.count / 3; P.tri = { truck: n("tp") + n("tf"), van: n("vp") + n("vf"), cargo: n("cargo") }; C[k] = P; V.townTri = P.tri; } catch (e) { console.warn("truck", e); P = null; } if (P) go(P); else cb(null); }, undefined, () => cb(null));
  };
  function join(list) {   // 색인 붙은 모양들을 하나로
    let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
    const o = new THREE.BufferGeometry(), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni); let v = 0, q = 0;
    for (const [name, s] of [["position", 3], ["normal", 3], ["uv", 2]]) { const a = new Float32Array(nv * s); let k = 0; for (const g of list) { a.set(g.attributes[name].array, k); k += g.attributes[name].array.length; } o.setAttribute(name, new THREE.BufferAttribute(a, s)); }
    for (const g of list) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[q++] = a[i] + v; v += g.attributes.position.count; }
    o.setIndex(new THREE.BufferAttribute(idx, 1)); o.computeBoundingSphere(); return o;
  }
  function prep(kind, gltf) {
    const S = SPEC[kind], G = {}; gltf.scene.traverse(o => { if (o.isMesh) G[o.name] = toFloat(o); });
    const jeep = kind === "jeep", list = [G.body];
    if (jeep) list.push(G.top, G.steer.clone().translate(...JW.C)); else list.push(G.bar);
    const body = join(list), bar = jeep ? G.steer : G.bar.clone().translate(-BAR.px, 0, -BAR.pz);   // own·bar = 내가 모는 차(지프: 앞유리 틀·철봉 없이 · 운전대/핸들은 따로 꺾임)
    const n = g => g.index.count / 3;
    return { body, own: G.body, needle: G.needle, bar, mat: skin(kind), wheelGeos: S.wheels.map(w => G[w.g]), wheelAt: S.wheels.map(w => new THREE.Vector3(...w.c)), R: S.wheels.map(w => w.R), front: S.wheels.map(w => !!w.front), tri: { body: n(body), wheels: S.wheels.map(w => n(G[w.g])) } };
  }
  function load(opt = {}) {   // opt.mobile = 폰·약한 기기(가벼운 모양 + 512 무늬)
    if (V._p) return V._p;
    LITE = !!opt.mobile;
    V._p = new Promise(res => {
      const L = window.THREE_EXT && window.THREE_EXT.GLTFLoader; if (!L) return res(false);
      const out = {}; let left = 2; const end = () => { if (--left === 0) { T = out; V.ready = !!(out.jeep && out.moto); res(V.ready); } };
      for (const kind of ["jeep", "moto"]) new L().load(`models/island/${kind}${LITE ? "_lite" : ""}.glb?v=${VER}`, g => { try { out[kind] = prep(kind, g); } catch (e) { console.warn("veh", kind, e); } end(); }, undefined, end);
    });
    return V._p;
  }
  // 1인칭 운전 손(12/22): 오토바이 핸들 뭉치(핸들·거울·전조등·앞갈퀴)와 지프 운전대는 내 차에서만 따로 꺾이게 그림
  const BAR = { z: -0.19, px: 0.01, pz: -0.36, k: 0.34 };   // k = 조향 1 일 때 꺾임(라디안). 앞바퀴와 비슷하게
  V.BAR = BAR;
  // 12/24 폰 지프(가벼운 모양)는 운전대가 각지고 거울 그림이 네모 칸 → 내가 모는 차에만 둥근 테와 부드러운 거울 그림을 덧씌움(그리기 +3, 삼각형 +600)
  function jeepNear(t, bar, own) {
    const c = new THREE.Vector3(), n = new THREE.Vector3(0, 0.612, 0.791).normalize(), P = t.bar.attributes.position, v = new THREE.Vector3();
    if (!t.ring) {
      for (let i = 0; i < P.count; i++) { const d = v.fromBufferAttribute(P, i).distanceTo(c); if (d > 0.18 && d < 0.215) { const k = 0.196 / v.length(); v.multiplyScalar(k); P.setXYZ(i, v.x, v.y, v.z); } }   // 옛 각진 테는 둥근 테 속으로 납작하게 넣음
      P.needsUpdate = true;
      const g = new THREE.TorusGeometry(0.196, 0.0225, 7, 40); g.lookAt(n); t.ring = g; t.ringM = new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: 0.55 });
      const m = new THREE.PlaneGeometry(0.109, 0.149), cv = document.createElement("canvas"); cv.width = 64; cv.height = 88; const x = cv.getContext("2d");
      let gr = x.createLinearGradient(0, 0, 0, 42); gr.addColorStop(0, "#8fa3b0"); gr.addColorStop(1, "#cfd4cf"); x.fillStyle = gr; x.fillRect(0, 0, 64, 88);
      gr = x.createLinearGradient(0, 42, 0, 88); gr.addColorStop(0, "#4d4a34"); gr.addColorStop(1, "#6e5f44"); x.fillStyle = gr; x.fillRect(0, 44, 64, 44);
      for (const [y, h, col] of [[38, 7, "#56664e"], [42, 6, "#37452c"]]) { x.fillStyle = col; x.beginPath(); x.moveTo(0, 50); for (let i = 0; i <= 64; i += 2) x.lineTo(i, y - h * (0.35 + 0.3 * Math.sin(i * 0.31 + y) + 0.2 * Math.sin(i * 0.83 + y * 2) + 0.12 * Math.sin(i * 1.9))); x.lineTo(64, 50); x.fill(); }
      gr = x.createLinearGradient(0, 0, 64, 88); gr.addColorStop(0, "rgba(255,255,255,0.16)"); gr.addColorStop(0.45, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(0,0,0,0.28)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 88);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; t.mirG = m; t.mirM = new THREE.MeshBasicMaterial({ map: tx, color: 0xb8b8b8 });
    }
    const ring = new THREE.Mesh(t.ring, t.ringM); ring.frustumCulled = false; bar.add(ring);
    for (const sx of [-1, 1]) { const m = new THREE.Mesh(t.mirG, t.mirM); m.position.set(0.832 * sx, 1.525, -0.5655); m.frustumCulled = false; own.add(m); }
  }

  // ───────── 한 판 ─────────
  let R = null;   // { root, kinds: { jeep: { body, wheels[], ids[] } }, st }
  let _m, _w, _q, _e, _p, _s, _c;   // three.js 는 나중에 불러오므로 처음 쓸 때 만듦
  function build(st, scene, opt = {}) {
    if (!_m) { _m = new THREE.Matrix4(); _w = new THREE.Matrix4(); _q = new THREE.Quaternion(); _e = new THREE.Euler(0, 0, 0, "YXZ"); _p = new THREE.Vector3(); _s = new THREE.Vector3(1, 1, 1); _c = new THREE.Color(); }
    clear(scene);
    if (!T || !st.vehicles) return;
    const root = new THREE.Group(); root.userData.cat = "veh";
    const kinds = {};
    for (const kind of ["jeep", "moto"]) {
      const t = T[kind]; if (!t) continue;
      const n = Math.max(1, st.vehicles.filter(v => v.kind === kind).length);
      const body = new THREE.InstancedMesh(t.body, t.mat, n); body.castShadow = !opt.mobile; body.receiveShadow = false; body.frustumCulled = false; body.count = 0;
      body.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      body.setColorAt(0, _c.set(1, 1, 1));
      root.add(body);
      // 지프: 바퀴 모양 하나(첫 바퀴)를 네 자리에. 오토바이: 앞·뒤 다른 모양
      const shapes = kind === "jeep" ? [0] : [0, 1];
      const per = kind === "jeep" ? 4 : 1;
      const wheels = shapes.map(j => { const w = new THREE.InstancedMesh(t.wheelGeos[j], t.mat, n * per); w.castShadow = false; w.frustumCulled = false; w.count = 0; w.instanceMatrix.setUsage(THREE.DynamicDrawUsage); w.setColorAt(0, _c.set(1, 1, 1)); root.add(w); return w; });   // 바퀴도 색(부서지면 몸통처럼 검게)
      // 12/14 BK: 1인칭 운전 때 내 지프는 앞유리 틀·철봉이 시야를 가림 → 12/23 그 묶음을 뺀 모양(own)으로 그림(자른 자국 없음, 잘라 그리는 셰이더도 없앰). 거기에 꺾이는 운전대·핸들(bar)
      const cutMesh = new THREE.Mesh(t.own, t.mat), barMesh = new THREE.Mesh(t.bar, t.mat), needMesh = new THREE.Mesh(t.needle || t.bar, t.mat);
      { const q = DIAL[kind], z = new THREE.Vector3(...q.n).normalize(), y = new THREE.Vector3(0, 1, 0).addScaledVector(z, -z.y).normalize(), x = new THREE.Vector3().crossVectors(y, z); needMesh.userData.m0 = new THREE.Matrix4().makeBasis(x, y, z).setPosition(q.c[0] - (kind === "moto" ? BAR.px : 0), q.c[1], q.c[2] - (kind === "moto" ? BAR.pz : 0)); }
      for (const o of [cutMesh, barMesh, needMesh]) { o.matrixAutoUpdate = false; o.visible = false; o.frustumCulled = false; o.castShadow = !opt.mobile; root.add(o); }
      if (LITE && kind === "jeep") jeepNear(t, barMesh, cutMesh);
      kinds[kind] = { t, body, wheels, cutMesh, barMesh, needMesh };
    }
    scene.add(root);
    R = { root, kinds, st, pose: st.vehicles.map(v => ({ pitch: 0, roll: 0, steer: 0, smokeT: 0, gp: 0, gr: 0, sp: 0, svp: 0, sr: 0, svr: 0, v0: v.v || 0, acc: 0, dustT: 0 })) };
  }
  function clear(scene) { if (R) { scene.remove(R.root); R.root.traverse(o => { if (o.isInstancedMesh) o.dispose && o.dispose(); }); R = null; } }
  const WHEEL_MAP = { jeep: [0, 0, 0, 0], moto: [0, 1] };   // 바퀴 자리 → 모양 번호
  // 매 그림: 자리·기울기·바퀴 돌림·부서진 색. puff(x,y,z,col,n,size,up) 로 연기
  function update(st, dt, cam, puff, mobile) {
    if (!R || R.st !== st || !st.vehicles) return;
    const S = window.ISLE_SIM, w = st.world, maxD = mobile ? 110 : 170;
    for (const k in R.kinds) { const K = R.kinds[k]; K.body.count = 0; K.wheels.forEach(m => { m.count = 0; }); K.n = 0; K.cutMesh.visible = false; K.barMesh.visible = K.needMesh.visible = false; }
    st.vehicles.forEach((v, i) => {
      const K = R.kinds[v.kind]; if (!K) return;
      const D = S.VEH[v.kind], P = R.pose[i];
      const d = Math.hypot(v.x - cam.x, v.z - cam.z);
      // 기울기: 바퀴 자리 땅 높이(부드럽게)
      const c = Math.cos(v.yaw), s = Math.sin(v.yaw), hd = D.hd * 0.75, hw = D.hw;
      const fx = -s, fz = -c;
      if (d < maxD) {
        const hF = S.heightAt(w, v.x + fx * hd, v.z + fz * hd), hB = S.heightAt(w, v.x - fx * hd, v.z - fz * hd);
        const hR = S.heightAt(w, v.x + c * hw, v.z - s * hw), hL = S.heightAt(w, v.x - c * hw, v.z + s * hw);
        const onDeck = v.y > Math.max(hF, hB, hR, hL) + 0.3;   // 부두 널빤지 위: 평평
        const moto = v.kind === "moto", tp = onDeck ? 0 : Math.atan2(hF - hB, hd * 2), tr = onDeck || moto ? 0 : Math.atan2(hR - hL, hw * 2);
        const k = Math.min(1, dt * 8);
        P.gp += (Math.max(-0.5, Math.min(0.5, tp)) - P.gp) * k; P.gr += (Math.max(-0.4, Math.min(0.4, tr)) - P.gr) * k;
        // 12/22 주행감: 출발하면 앞이 들리고 브레이크 잡으면 앞이 숙음, 지프는 코너에서 차체가 바깥으로 쏠림(용수철처럼 한 번 출렁), 오토바이는 안쪽으로 누움(맞는 자리와 같은 각)
        if (dt > 0) {
          const a = v.alive ? Math.max(-16, Math.min(12, (v.v - P.v0) / dt)) : 0; P.v0 = v.v; P.acc += (a - P.acc) * Math.min(1, dt * 9);
          const lat = v.steer * S.turnRate(v) * Math.abs(v.v), wp = P.acc * (moto ? 0.0075 : 0.006), wr = moto ? 0 : -lat * 0.0062, h = Math.min(dt, 0.04), W2 = moto ? 170 : 90, C = moto ? 15 : 9;
          P.svp += ((wp - P.sp) * W2 - P.svp * C) * h; P.sp += P.svp * h; P.svr += ((wr - P.sr) * W2 - P.svr * C) * h; P.sr += P.svr * h;
          P.sp = Math.max(-0.16, Math.min(0.13, P.sp)); P.sr = Math.max(-0.12, Math.min(0.12, P.sr));
        }
        if (moto) P.gr = v.alive ? S.leanOf(v) * Math.sign(v.v || 1) : 0;
        P.pitch = P.gp + P.sp; P.roll = P.gr + P.sr;
        P.steer += (v.steer * (moto ? Math.max(0.25, 1 - Math.abs(v.v) / 16) : 1) - P.steer) * Math.min(1, dt * 10);   // 오토바이는 빠르면 핸들보다 몸으로 꺾음
        // 흙먼지: 길 밖을 달리거나 옆으로 미끄러질 때 뒷바퀴에서(폰은 절반만)
        const sp = Math.abs(v.v), slip = Math.abs(v.lat || 0);
        P.dustT -= dt;
        if (v.alive && puff && puff.dust && d < 70 && P.dustT <= 0 && v.y > 0.3 && sp > 4 && (slip > 2.5 || P.acc > 5 || S.roadDist(w, v.x, v.z) > 3.2)) {
          P.dustT = (mobile ? 0.1 : 0.05) + (slip > 2.5 ? 0 : 0.03); const o = moto ? 0 : (P.side = -(P.side || 1)) * D.hw * 0.8;
          puff.dust(v.x - fx * D.hd * 0.8 + c * o, v.y + 0.2, v.z - fz * D.hd * 0.8 - s * o, 0.6 + Math.min(0.8, slip * 0.08 + sp * 0.015));
        }
      }
      // 부서진 차: 검게 + 연기(처음 20초 짙게, 그 뒤 옅게)
      if (!v.alive) {
        P.smokeT -= dt;
        if (P.smokeT <= 0 && d < 160 && puff) { const age = st.time - (v.deadT || 0); P.smokeT = age < 20 ? 0.18 : 0.7; puff(v.x + (Math.random() - 0.5) * 0.8, v.y + 1.0, v.z + (Math.random() - 0.5) * 0.8, age < 6 ? "#3a3a3a" : "#7d7d7d", 1, age < 20 ? 1.4 : 0.9, 1.6); }
      } else if (v.hp < SPEC_HP(v) * 0.35 && d < 120 && puff) {   // 많이 다친 차: 엷은 연기
        P.smokeT -= dt; if (P.smokeT <= 0) { P.smokeT = 0.35; puff(v.x + fx * D.hd * 0.6, v.y + D.bodyH, v.z + fz * D.hd * 0.6, "#8a8a8a", 1, 0.7, 1.2); }
      }
      if (d > maxD) return;
      _e.set(P.pitch, v.yaw, P.roll, "YXZ"); _q.setFromEuler(_e);
      _m.compose(_p.set(v.x, v.y, v.z), _q, _s);
      if (V.cut && V.cut.id === v.id && v.alive) {
        K.cutMesh.matrix.copy(_m); K.cutMesh.matrixWorldNeedsUpdate = true; K.cutMesh.visible = true;
        const b = K.barMesh; if (v.kind === "moto") _w.makeRotationY(P.steer * BAR.k).setPosition(BAR.px, 0, BAR.pz); else _w.makeRotationAxis(_p.fromArray(JW.n), P.steer * JW.k).setPosition(JW.C[0], JW.C[1], JW.C[2]);
        b.matrix.copy(_m).multiply(_w); b.matrixWorldNeedsUpdate = true; b.visible = true;
        const nd = K.needMesh, dl = DIAL[v.kind], kv = Math.min(1.03, Math.hypot(v.v, v.lat || 0) / dl.v); P.nd = (P.nd || 0) + (kv - (P.nd || 0)) * Math.min(1, dt * 7);   // 바늘은 조금 늦게 따라감
        nd.matrix.copy(v.kind === "moto" ? b.matrix : _m).multiply(nd.userData.m0).multiply(_w.makeRotationZ(-(dl.a[0] + dl.a[1] * P.nd))); nd.matrixWorldNeedsUpdate = true; nd.visible = true;   // 내 핸들·운전대는 조향대로 꺾임(손과 같은 각)
      } else {
        const n = K.n++;
        K.body.setMatrixAt(n, _m);
        K.body.setColorAt(n, v.alive ? _c.setRGB(1 - (v.id % 7) * 0.0105, 1, 1) : _c.setRGB(0.22, 0.2, 0.19));   // 빨강의 아주 작은 차이 = 얼룩 자리 번호(눈에 안 띔)
      }
      // 바퀴: 차체 출렁임은 빼고 땅에 붙어 있게(오토바이 누움은 같이)
      _e.set(P.gp, v.yaw, P.gr, "YXZ"); _q.setFromEuler(_e); _m.compose(_p.set(v.x, v.y, v.z), _q, _s);
      const t = K.t, map = WHEEL_MAP[v.kind];
      map.forEach((shape, j) => {
        const m = K.wheels[shape]; const wi = m.count++;
        const at = t.wheelAt[j], R0 = t.R[j];
        const rx = -(v.spin * 0.45 / R0);
        // 지프 오른쪽(+x) 바퀴는 왼쪽 모양을 반 바퀴 돌려 씀
        const flip = v.kind === "jeep" && Math.sign(at.x) !== Math.sign(t.wheelAt[0].x) ? Math.PI : 0;
        _e.set(flip ? -rx : rx, (t.front[j] ? P.steer * 0.42 : 0) + flip, 0, "YXZ"); _q.setFromEuler(_e);
        _w.compose(_p.copy(at), _q, _s);
        m.setMatrixAt(wi, _w.premultiply(_m));
        m.setColorAt(wi, v.alive ? _c.setRGB(1, 1, 1) : _c.setRGB(0.16, 0.15, 0.14));   // 12/15: 부서진 차 바퀴도 검게(타이어는 몸통보다 조금 더)
      });
    });
    for (const k in R.kinds) {
      const K = R.kinds[k]; K.body.count = K.n; K.body.instanceMatrix.needsUpdate = true; if (K.body.instanceColor) K.body.instanceColor.needsUpdate = true;
      K.wheels.forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    }
  }
  function SPEC_HP(v) { return window.ISLE_SIM.VEH[v.kind].hp; }
  // ───────── 엔진 소리(합성, 파일 없음) ─────────
  let AC = null, voices = null;
  function ctx() {
    if (AC) return AC;
    try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); } catch (e) { return null; }
    const unlock = () => { if (AC && AC.state !== "running" && AC.state !== "closed") AC.resume().catch(() => {}); };
    for (const ev of ["pointerdown", "keydown", "touchstart", "pointerup", "touchend", "click"]) addEventListener(ev, unlock, { capture: true, passive: true });   // 아이폰은 손을 뗄 때만 소리가 풀림
    document.addEventListener("visibilitychange", () => { if (document.hidden) stopEngine(); });
    return AC;
  }
  // ── 엔진 소리(12/13 BK '자동차와 오토바이 소리는 다른가?'): 네온듀얼 audio.js 처럼 합성(파일 없음) ──
  // 지프 = 낮고 묵직한 여러 기통 '부르릉'(어긋난 톱니파 셋 + 낮은 폭발 떨림 + 약한 잡음, 가속하면 단 바뀔 때 잠깐 꺼짐)
  // 오토바이 = 높고 가는 단기통 '탕탕탕'(펄스로 끊는 소리, 공회전은 툭툭, 가속하면 날카롭게 우는 소리 + 밟는 순간 '부앙')
  // 둘 다: 속도에 따라 바퀴·자갈 잡음, 브레이크·손브레이크 미끄러짐, 먼 차는 작게 + 좌우
  let nbuf = null;
  function noiseSrc(c) { if (!nbuf) { const n = c.sampleRate * 2; nbuf = c.createBuffer(1, n, c.sampleRate); const d = nbuf.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { b = b * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = b * 1.6; } } const s = c.createBufferSource(); s.buffer = nbuf; s.loop = true; s.start(); return s; }
  function voice(c, kind) {
    const out = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null; out.gain.value = 0;
    if (pan) { out.connect(pan); pan.connect(c.destination); } else out.connect(c.destination);
    const am = c.createGain(), lfo = c.createOscillator(), lfoG = c.createGain(), f = c.createBiquadFilter();
    lfo.connect(lfoG); lfoG.connect(am.gain); am.connect(f); f.connect(out);
    const vc = { kind, out, pan, am, lfo, lfoG, f, osc: [], rpm: 0, gear: 0, dip: 0, blip: 0, thr0: 0 };
    if (kind === "jeep") {
      for (const [t, k] of [["sawtooth", 1], ["sawtooth", 1.012], ["square", 0.5]]) { const o = c.createOscillator(); o.type = t; o.k = k; o.connect(am); o.start(); vc.osc.push(o); }
      lfo.type = "sine"; f.type = "lowpass"; f.Q.value = 3; am.gain.value = 0.7; lfoG.gain.value = 0.3;
      const n = noiseSrc(c), nf = c.createBiquadFilter(), ng = c.createGain(); nf.type = "bandpass"; nf.frequency.value = 260; nf.Q.value = 0.8; ng.gain.value = 0.25; n.connect(nf); nf.connect(ng); ng.connect(am);
    } else {
      for (const [t, k] of [["sawtooth", 1], ["square", 2.01]]) { const o = c.createOscillator(); o.type = t; o.k = k; o.connect(am); o.start(); vc.osc.push(o); }
      lfo.type = "square"; f.type = "bandpass"; f.Q.value = 1.4; am.gain.value = 0.5; lfoG.gain.value = 0.5;   // 펄스 열(단기통 '탕탕')
    }
    lfo.start();
    // 바퀴·자갈(속도) + 미끄러짐(브레이크)
    const tn = noiseSrc(c), tf = c.createBiquadFilter(), tg = c.createGain(); tf.type = "bandpass"; tf.frequency.value = 700; tf.Q.value = 0.7; tg.gain.value = 0; tn.connect(tf); tf.connect(tg); tg.connect(out);
    const sn = noiseSrc(c), sf = c.createBiquadFilter(), sg = c.createGain(); sf.type = "bandpass"; sf.frequency.value = 2600; sf.Q.value = 2.5; sg.gain.value = 0; sn.connect(sf); sf.connect(sg); sg.connect(out);
    Object.assign(vc, { tg, tf, sg });
    return vc;
  }
  function silence(t) { if (voices) for (const k in voices) for (const vc of Object.values(voices[k])) vc.out.gain.setTargetAtTime(0, t, 0.1); }
  // 지금 단과 단 안의 자리(0~1). 단 경계는 island-sim VEH.gears, 내릴 땐 1.6m/s 더 느려져야(경계에서 오르락내리락 안 하게)
  function gearAt(v, D, vc) {
    const s = Math.abs(v.v), G = D.gears; let g = Math.min(vc.gear || 0, G.length);
    while (g < G.length && s > G[g]) g++;
    while (g > 0 && s < G[g - 1] - 1.6) g--;
    const lo = g ? G[g - 1] : 0, hi = g < G.length ? G[g] : D.maxV;
    return [g, Math.max(0, Math.min(1, (s - lo) / (hi - lo)))];
  }
  // 내 차(가장 크게) + 가장 가까운 다른 움직이는 차 하나
  function engine(st, me, cam, camYaw, dt) {
    const A = window.FPS_AUDIO; if (A && A.isEnabled && !A.isEnabled()) { stopEngine(); return; }
    if (!st || !st.vehicles) return;
    const mine = me && me.veh >= 0 ? st.vehicles[me.veh] : null;
    let other = null, od = 80;
    for (const v of st.vehicles) { if (v === mine || !v.alive || v.seats[0] < 0) continue; const d = Math.hypot(v.x - cam.x, v.z - cam.z); if (d < od) { od = d; other = v; } }
    if (!mine && !other) { if (AC) silence(AC.currentTime); return; }
    const c = ctx(); if (!c || c.state !== "running") return;
    if (!voices) voices = { mine: { jeep: voice(c, "jeep"), moto: voice(c, "moto") }, other: { jeep: voice(c, "jeep"), moto: voice(c, "moto") } };
    const t = c.currentTime;
    const set = (slot, v, vol, pan) => {
      for (const k in voices[slot]) if (!v || k !== v.kind || !v.alive) voices[slot][k].out.gain.setTargetAtTime(0, t, 0.1);
      if (!v || !v.alive) return;
      const vc = voices[slot][v.kind], D = window.ISLE_SIM.VEH[v.kind], drv = v.seats[0] >= 0 ? st.fighters[v.seats[0]] : null, inp = drv ? drv.input : null;
      const thr = inp ? Math.max(0, Math.abs(inp.mz || 0)) : 0, sp = Math.abs(v.v) / D.maxV;
      const braking = inp && ((inp.mz || 0) * -Math.sign(v.v || 0) < -0.3 || inp.jump || inp.hand) && Math.abs(v.v) > 5;
      if (thr > 0.5 && vc.thr0 <= 0.5) vc.blip = 1; vc.thr0 = thr; vc.blip = Math.max(0, vc.blip - dt * 3);
      let pitch, fire, cut, g;
      if (v.kind === "jeep") {
        // 4단: 단 안에서 회전수가 올라가다 다음 단에서 뚝 떨어짐(가속 중 단 바뀜 = 힘 빠짐, 주행 계산의 단·쉬는 시간과 같음)
        const [gear, inG] = gearAt(v, D, vc);
        if (gear > vc.gear && thr > 0.3) vc.dip = D.shift; vc.gear = gear; vc.dip = Math.max(0, vc.dip - dt);
        const target = sp < 0.03 ? 0.05 + thr * 0.25 : 0.25 + inG * 0.6 + gear * 0.06 + thr * 0.08;
        vc.rpm += (target - vc.rpm) * Math.min(1, dt * (vc.dip > 0 ? 9 : 4));
        pitch = 34 * (1 + vc.rpm * 1.9); fire = pitch * 0.5; cut = 220 + vc.rpm * 700 + thr * 150;
        g = vol * (0.65 + vc.rpm * 0.45 + thr * 0.15) * (vc.dip > 0 ? 0.55 : 1);
        vc.lfoG.gain.setTargetAtTime(0.32 - vc.rpm * 0.15, t, 0.05);
      } else {
        // 12/22: 5단 변속. 단마다 '부아앙' 올라갔다 뚝 떨어져 다시 올라감
        const [gear, inG] = gearAt(v, D, vc);
        if (gear > vc.gear && thr > 0.3) vc.dip = D.shift; vc.gear = gear; vc.dip = Math.max(0, vc.dip - dt);
        const target = sp < 0.03 ? 0.04 + thr * 0.35 : 0.24 + inG * (0.5 - gear * 0.03) + gear * 0.07 + thr * 0.12;
        vc.rpm += (target - vc.rpm) * Math.min(1, dt * (vc.dip > 0 ? 12 : 6));
        const r = Math.min(1.3, vc.rpm + vc.blip * 0.35);
        pitch = 70 * (1 + r * 2.8); fire = 9 + r * 50; cut = 600 + r * 2600;
        g = vol * (0.55 + r * 0.5) * (vc.dip > 0 ? 0.6 : 1);
        vc.lfoG.gain.setTargetAtTime(r < 0.3 ? 0.5 : 0.5 - (r - 0.3) * 0.35, t, 0.05);   // 공회전은 또렷이 툭툭, 높으면 이어짐
      }
      for (const o of vc.osc) o.frequency.setTargetAtTime(pitch * o.k, t, 0.04);
      vc.lfo.frequency.setTargetAtTime(fire, t, 0.04);
      vc.f.frequency.setTargetAtTime(cut, t, 0.05);
      vc.out.gain.setTargetAtTime(g, t, 0.08);
      vc.tg.gain.setTargetAtTime(Math.min(1, sp * 1.3) * 0.9 * (v.kind === "moto" ? 0.6 : 1), t, 0.1); vc.tf.frequency.setTargetAtTime(400 + sp * 900, t, 0.1);
      vc.sg.gain.setTargetAtTime(Math.max(braking ? Math.min(1, Math.abs(v.v) / 14) * 0.8 : 0, Math.min(1, Math.max(0, Math.abs(v.lat || 0) - 1.8) / 5) * 0.9), t, 0.05);
      if (vc.pan) vc.pan.pan.setTargetAtTime(pan, t, 0.1);
    };
    set("mine", mine, 0.055, 0);
    if (other) { const a = Math.atan2(-(other.x - cam.x), -(other.z - cam.z)) - camYaw; set("other", other, 0.05 / (1 + od / 12), -Math.sin(a) * 0.8); } else set("other", null);
  }
  // 타고 내릴 때 '덜컥'(문·자리)
  V.clunk = (kind, dist = 0) => { const A = window.FPS_AUDIO; if (A && A.rec && A.rec.door(kind, dist)) return; const c = ctx(); if (!c || c.state !== "running" || dist > 40) return; const t = c.currentTime, v = 0.22 / (1 + dist / 5);
    const o = c.createOscillator(), g = c.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(kind === "moto" ? 260 : 150, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.09); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.15);
    const s = noiseSrc(c), f = c.createBiquadFilter(), g2 = c.createGain(); f.type = "bandpass"; f.frequency.value = kind === "moto" ? 1800 : 900; f.Q.value = 2; g2.gain.setValueAtTime(v * 0.9, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.07); s.connect(f); f.connect(g2); g2.connect(c.destination); s.stop(t + 0.1); };
  function stopEngine() { if (AC) silence(AC.currentTime); }
  V.info = () => T && { jeep: T.jeep && T.jeep.tri, moto: T.moto && T.moto.tri, wheelAt: T.jeep && T.jeep.wheelAt.map(p => p.toArray().map(x => +x.toFixed(2))) };
})();
