// 에잇섬: 섬 그리기(하늘·바다·지형·야자수·바위·풀·우리 장소·물건 받침대·밀물 벽). 그림 파일 없이 전부 코드로.
// 게임 상태는 ISLE_SIM, 여기선 보이는 것만.
window.ISLE_WORLD = (() => {
  "use strict";
  let THREE;
  const SUN_DIR_ARR = [-0.72, 0.30, 0.38];   // 늦은 오후: 서쪽에서 낮게

  // ───────── 작은 도움 ─────────
  function colorGeo(geo, col) {
    geo = geo.index ? geo.toNonIndexed() : geo;
    const n = geo.attributes.position.count, c = new Float32Array(n * 3);
    const cc = new THREE.Color(col);
    for (let i = 0; i < n; i++) { c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; }
    geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    if (geo.attributes.uv) geo.deleteAttribute("uv");
    return geo;
  }
  function merge(list) {
    let m = window.THREE_EXT.BufferGeometryUtils.mergeGeometries(list, false);
    if (m.attributes.normal) m.deleteAttribute("normal");
    m = window.THREE_EXT.BufferGeometryUtils.mergeVertices(m, 1e-3);   // 각진 면 → 부드러운 면
    m.computeVertexNormals();
    return m;
  }
  function jitter(geo, amt, seed) {
    const p = geo.attributes.position, R = ISLE_SIM.rng(seed);
    // 같은 자리 꼭짓점은 같이 움직이게(틈 방지)
    const map = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
      let d = map.get(key);
      if (!d) { d = [(R() - 0.5) * amt, (R() - 0.5) * amt, (R() - 0.5) * amt]; map.set(key, d); }
      p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
    }
    return geo;
  }
  function canvasTex(size, draw, repeat) {
    const c = document.createElement("canvas"); c.width = c.height = size;
    draw(c.getContext("2d"), size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (repeat) t.repeat.set(repeat, repeat);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function noiseTex(size, base, amp, seed, repeat) {
    const R = ISLE_SIM.rng(seed);
    return canvasTex(size, (g, s) => {
      g.fillStyle = base; g.fillRect(0, 0, s, s);
      for (let i = 0; i < s * s / 6; i++) {
        const v = Math.floor(R() * amp);
        g.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "255,255,255"},${(v / 255).toFixed(3)})`;
        const w = 1 + Math.floor(R() * 3);
        g.fillRect(Math.floor(R() * s), Math.floor(R() * s), w, w);
      }
    }, repeat);
  }
  // 바람에 흔들림(야자 잎·풀): 높이 제곱에 비례해 살랑
  function addSway(mat, strength) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = SWAY_TIME;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          #ifdef USE_INSTANCING
            float ph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17;
          #else
            float ph = 0.0;
          #endif
          float hy = max(0.0, position.y);
          float sw = sin(uTime * 1.3 + ph) * 0.6 + sin(uTime * 2.7 + ph * 1.7) * 0.3;
          transformed.x += sw * ${strength.toFixed(4)} * hy * hy;
          transformed.z += cos(uTime * 1.1 + ph) * ${(strength * 0.6).toFixed(4)} * hy * hy;`);
    };
    mat.customProgramCacheKey = () => "sway" + strength;
    return mat;
  }
  const SWAY_TIME = { value: 0 };

  // ───────── 하늘 ─────────
  function makeSky(sunDir) {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uSun: { value: sunDir }, uTime: { value: 0 } },
      vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }",
      fragmentShader: `
        varying vec3 vDir; uniform vec3 uSun; uniform float uTime;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=n(p)*a; p*=2.02; a*=0.5; } return s; }
        void main(){
          vec3 d = normalize(vDir);
          float y = d.y;
          float sd = max(dot(d, normalize(uSun)), 0.0);
          vec3 zen = vec3(0.24, 0.45, 0.72);
          vec3 hor = vec3(0.86, 0.80, 0.70);
          vec3 warm = vec3(1.0, 0.70, 0.40);
          vec3 c = mix(hor, zen, pow(clamp(y, 0.0, 1.0), 0.55));
          c = mix(c, warm, pow(sd, 6.0) * 0.55 * (1.0 - clamp(y * 1.5, 0.0, 1.0)));
          c += vec3(1.0, 0.85, 0.6) * pow(sd, 60.0) * 0.6;
          c += vec3(1.0, 0.95, 0.85) * smoothstep(0.9993, 0.9997, sd) * 4.0;   // 해 원반
          // 구름(높은 새털 + 낮은 뭉게)
          if (y > 0.0) {
            vec2 uv = d.xz / (y + 0.12);
            float cl = fbm(uv * 1.4 + vec2(uTime * 0.004, 0.0));
            float cov = smoothstep(0.5, 0.82, cl) * smoothstep(0.0, 0.18, y);
            vec3 ccol = mix(vec3(0.98, 0.88, 0.78), vec3(1.0, 0.78, 0.55), pow(sd, 3.0));
            ccol = mix(ccol * 0.82, ccol, smoothstep(0.55, 0.9, cl));
            c = mix(c, ccol, cov * 0.85);
          }
          // 수평선 아래(바다 너머) = 안개색
          c = mix(c, vec3(0.70, 0.76, 0.78), smoothstep(0.02, -0.08, y));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), mat);
    m.frustumCulled = false; m.renderOrder = -10;
    return m;
  }

  // ───────── 지형 ─────────
  function makeTerrain(world) {
    const { N, RES, MAP, H } = world;
    const geo = new THREE.PlaneGeometry(MAP, MAP, N - 1, N - 1);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const nz = ISLE_SIM.makeNoise(world.seed + 99);
    const sand = new THREE.Color("#e6d3a1"), wet = new THREE.Color("#b59d6f"), sea = new THREE.Color("#9fb59a");
    const grassA = new THREE.Color("#6d8f34"), grassB = new THREE.Color("#4f7a2a"), dry = new THREE.Color("#a59a58");
    const rock = new THREE.Color("#857b6e"), rockD = new THREE.Color("#5d564e"), dirt = new THREE.Color("#8a6f4d");
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = H[i];
      pos.setY(i, h);
      const s = ISLE_SIM.slopeAt(world, x, z);
      const n1 = nz.fbm(x * 0.05, z * 0.05, 3), n2 = nz.n2(x * 0.3, z * 0.3);
      if (h < -0.2) tmp.copy(sea).lerp(wet, Math.max(0, 1 + h / 3) * 0.6);
      else if (h < 0.35) tmp.copy(wet);
      else if (h < 1.9 + n1 * 0.8) tmp.copy(sand).lerp(wet, Math.max(0, 0.7 - h) * 0.8);
      else {
        tmp.copy(grassA).lerp(grassB, Math.min(1, Math.max(0, n1 * 1.6 + 0.5)));
        tmp.lerp(dry, Math.max(0, n2) * 0.35);
        if (h < 2.6) tmp.lerp(sand, (2.6 - h) / 1.2 * 0.6);
      }
      const rk = Math.max(Math.min(1, (s - 0.45) * 3), Math.min(1, (h - 14 - n1 * 3) * 0.4));
      if (rk > 0 && h > 0.5) tmp.lerp(new THREE.Color().copy(rock).lerp(rockD, Math.max(0, n2)), Math.min(1, rk));
      // 장소 주변 흙길
      for (const lm of world.landmarks) {
        const d = Math.hypot(x - lm.x, z - lm.z);
        if (d < lm.r * 1.2 && lm.id !== "pier") tmp.lerp(dirt, Math.max(0, 1 - d / (lm.r * 1.2)) * 0.45 * (0.6 + n2 * 0.4));
      }
      const v = 0.92 + n2 * 0.08;
      col[i * 3] = tmp.r * v; col[i * 3 + 1] = tmp.g * v; col[i * 3 + 2] = tmp.b * v;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const detail = noiseTex(256, "#b8b8b8", 70, 5, MAP / 5);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: detail, roughness: 0.95, metalness: 0 });
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    return m;
  }
  function heightTexture(world) {
    const { N, H } = world;
    const data = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++) {
      const v = Math.max(0, Math.min(255, Math.round((H[i] + 10) * 255 / 40)));
      data[i * 4] = v; data[i * 4 + 3] = 255;
    }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }

  // ───────── 바다 ─────────
  function makeWater(world, sunDir, fog) {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: true,
      uniforms: {
        uTime: { value: 0 }, uSun: { value: sunDir }, uH: { value: heightTexture(world) }, uMap: { value: world.MAP },
        uFogColor: { value: fog.color }, uFogDensity: { value: fog.density },
      },
      vertexShader: `varying vec3 vW; varying float vFogDepth;
        void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vFogDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `
        uniform float uTime, uMap, uFogDensity; uniform vec3 uSun, uFogColor; uniform sampler2D uH;
        varying vec3 vW; varying float vFogDepth;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        float waves(vec2 p){
          float t = uTime;
          return n(p * 0.35 + vec2(t * 0.15, t * 0.08)) * 0.5 + n(p * 0.9 - vec2(t * 0.22, -t * 0.12)) * 0.3 + n(p * 2.3 + vec2(t * 0.4, t * 0.3)) * 0.2;
        }
        void main(){
          vec2 uv = (vW.xz + uMap * 0.5) / uMap;
          float th = (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) ? -10.0 : texture2D(uH, uv).r * 40.0 - 10.0;
          float depth = max(0.0, -th);
          float e = 0.15;
          float w0 = waves(vW.xz), wx = waves(vW.xz + vec2(e, 0.0)), wz = waves(vW.xz + vec2(0.0, e));
          vec3 N = normalize(vec3(-(wx - w0) / e * 0.55, 1.0, -(wz - w0) / e * 0.55));
          vec3 V = normalize(cameraPosition - vW);
          vec3 L = normalize(uSun);
          float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
          vec3 shallow = vec3(0.30, 0.82, 0.76), mid = vec3(0.07, 0.56, 0.66), deep = vec3(0.03, 0.24, 0.40);
          vec3 c = mix(shallow, mid, smoothstep(0.0, 2.5, depth));
          c = mix(c, deep, smoothstep(2.5, 9.0, depth));
          vec3 sky = mix(vec3(0.80, 0.80, 0.74), vec3(0.40, 0.58, 0.78), clamp(reflect(-V, N).y * 2.0, 0.0, 1.0));
          c = mix(c, sky, fres * 0.7);
          vec3 Hh = normalize(L + V);
          float spec = pow(max(dot(N, Hh), 0.0), 220.0) * 3.0 + pow(max(dot(N, Hh), 0.0), 30.0) * 0.18;
          c += vec3(1.0, 0.82, 0.55) * spec;
          // 하얀 파도 띠: 바닷가로 밀려오는 줄
          float sh = smoothstep(1.4, 0.0, depth);
          float stripe = smoothstep(0.55, 0.95, sin(depth * 7.0 - uTime * 1.7 + n(vW.xz * 0.3) * 4.0) * 0.5 + 0.5);
          float far = 1.0 - smoothstep(50.0, 200.0, vFogDepth);
          float foam = (sh * stripe * 0.8 * far + smoothstep(0.25, 0.0, depth) * 0.9) * mix(0.35, 1.0, far);
          foam *= 0.65 + 0.35 * n(vW.xz * 2.0 + uTime * 0.5);
          c = mix(c, vec3(0.97, 0.98, 0.96), clamp(foam, 0.0, 1.0));
          float a = mix(0.55, 0.97, smoothstep(0.0, 2.2, depth));
          a = max(a, foam);
          float fogF = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
          c = mix(c, uFogColor, fogF);
          gl_FragColor = vec4(c, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000, 1, 1), mat);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 1;
    return m;
  }

  // ───────── 식물·바위 모양 ─────────
  function palmGeo(lean, seed) {
    const R = ISLE_SIM.rng(seed);
    const parts = [];
    const segs = 9, H = 7;
    let top = new THREE.Vector3();
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs;
      const bend = t => new THREE.Vector3(lean * H * t * t, H * t, 0);
      const a = bend(t0), b = bend(t1);
      const r0 = 0.3 - t0 * 0.12, r1 = 0.3 - t1 * 0.12;
      const g = new THREE.CylinderGeometry(r1 * 0.92, r0, a.distanceTo(b) * 1.02, 10, 1);
      const dir = b.clone().sub(a).normalize();
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
      g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, 0);
      parts.push(colorGeo(g, i % 2 ? "#7a6248" : "#8b7254"));
      top = b;
    }
    // 잎(아치 모양 띠)
    const nLeaf = 9;
    for (let k = 0; k < nLeaf; k++) {
      const ang = (k / nLeaf) * Math.PI * 2 + R() * 0.4;
      const len = 3.0 + R() * 1.0, droop = 0.9 + R() * 0.7;
      const pos = [], cols = [];
      const steps = 7;
      const cA = new THREE.Color("#3f7d2c"), cB = new THREE.Color("#8db84a");
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps, t1 = (s + 1) / steps;
        const P = t => { const r = len * t; return new THREE.Vector3(Math.cos(ang) * r, 0.6 * t - droop * t * t * 1.6, Math.sin(ang) * r); };
        const w = t => 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.08));
        const side = new THREE.Vector3(-Math.sin(ang), 0, Math.cos(ang));
        const p0 = P(t0), p1 = P(t1), w0 = w(t0), w1 = w(t1);
        const q = [p0.clone().addScaledVector(side, -w0), p0.clone().addScaledVector(side, w0), p1.clone().addScaledVector(side, w1), p1.clone().addScaledVector(side, -w1)];
        // 가운데 줄기가 살짝 위로(V 모양)
        q[0].y -= w0 * 0.25; q[1].y -= w0 * 0.25; q[2].y -= w1 * 0.25; q[3].y -= w1 * 0.25;
        for (const idx of [0, 1, 2, 0, 2, 3]) { pos.push(q[idx].x + top.x, q[idx].y + top.y, q[idx].z + top.z); const c = cA.clone().lerp(cB, (idx < 2 ? t0 : t1) * 0.8 + R() * 0.1); cols.push(c.r, c.g, c.b); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      parts.push(g);
    }
    for (let k = 0; k < 3; k++) {
      const g = new THREE.SphereGeometry(0.17, 6, 5);
      g.translate(top.x + Math.cos(k * 2.1) * 0.25, top.y - 0.25, Math.sin(k * 2.1) * 0.25);
      parts.push(colorGeo(g, "#5a3d22"));
    }
    parts.forEach(p => { if (p.attributes.normal) p.deleteAttribute("normal"); if (p.attributes.uv) p.deleteAttribute("uv"); });
    return merge(parts.map(p => p.index ? p.toNonIndexed() : p));
  }
  function bushGeo(seed) {
    const R = ISLE_SIM.rng(seed), parts = [];
    for (let i = 0; i < 9; i++) {
      const g = new THREE.IcosahedronGeometry(0.42 + R() * 0.3, 2);
      jitter(g, 0.12, seed * 10 + i);
      g.scale(1, 0.75, 1);
      g.translate((R() - 0.5) * 1.5, 0.3 + R() * 0.45, (R() - 0.5) * 1.5);
      parts.push(colorGeo(g, ["#3d5f2a", "#4a6d30", "#2f5226", "#566f34", "#5f7a3a"][i % 5]));
    }
    return merge(parts);
  }
  function rockGeo(seed) {
    const g = new THREE.IcosahedronGeometry(1, 1);
    jitter(g, 0.55, seed);
    g.translate(0, 0.35, 0);
    const ng = g.index ? g.toNonIndexed() : g;
    const p = ng.attributes.position, c = new Float32Array(p.count * 3);
    const R = ISLE_SIM.rng(seed + 3);
    for (let i = 0; i < p.count; i += 3) {
      const v = 0.85 + R() * 0.25, y = p.getY(i);
      const base = y > 0.9 ? [0.62, 0.6, 0.52] : [0.52, 0.48, 0.43];
      for (let k = 0; k < 3; k++) { c[(i + k) * 3] = base[0] * v; c[(i + k) * 3 + 1] = base[1] * v; c[(i + k) * 3 + 2] = base[2] * v; }
    }
    ng.setAttribute("color", new THREE.BufferAttribute(c, 3));
    ng.deleteAttribute("uv");
    ng.computeVertexNormals();
    return ng;
  }
  function grassGeo() {
    // 잎 하나를 앞·뒤 두 장으로(뒷면이 검게 보이지 않게, 법선은 위)
    const pos = [], cols = [];
    const cA = new THREE.Color("#567f33"), cB = new THREE.Color("#b9c06c");
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + (i % 2) * 0.4, r = 0.06 + (i % 3) * 0.05, h = 0.22 + (i % 3) * 0.1;
      const bx = Math.cos(a) * r, bz = Math.sin(a) * r, sx = -Math.sin(a) * 0.025, sz = Math.cos(a) * 0.025;
      const tx = bx * 2.2, tz = bz * 2.2;
      const A = [bx - sx, 0, bz - sz], B = [bx + sx, 0, bz + sz], T = [tx, h, tz];
      pos.push(...A, ...B, ...T, ...B, ...A, ...T);
      for (let k = 0; k < 2; k++) cols.push(cA.r, cA.g, cA.b, cA.r, cA.g, cA.b, cB.r, cB.g, cB.b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    const n = new Float32Array(pos.length); for (let i = 1; i < n.length; i += 3) n[i] = 1;
    g.setAttribute("normal", new THREE.BufferAttribute(n, 3));
    return g;
  }

  function instanced(geo, mat, list, setup, shadow = true) {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    const o = new THREE.Object3D();
    list.forEach((it, i) => { setup(o, it); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.count = list.length;
    m.castShadow = shadow; m.receiveShadow = true;
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    return m;
  }

  // ───────── 건물들 ─────────
  function stdMat(col, rough = 0.85, extra = {}) { return new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: 0, ...extra }); }
  const MATS = {};
  function M(key, f) { return MATS[key] || (MATS[key] = f()); }
  function shadowAll(o) { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; }
  function plankTex() {
    return M("plankTex", () => canvasTex(128, (g, s) => {
      g.fillStyle = "#8a6a48"; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 8; i++) {
        const y = i * s / 8, v = 110 + Math.floor(Math.random() * 40);
        g.fillStyle = `rgb(${v},${Math.floor(v * 0.78)},${Math.floor(v * 0.55)})`; g.fillRect(0, y + 1, s, s / 8 - 2);
        g.fillStyle = "rgba(40,25,10,0.5)"; g.fillRect(0, y, s, 1);
        for (let k = 0; k < 14; k++) { g.fillStyle = "rgba(60,40,20,0.25)"; g.fillRect(Math.random() * s, y + 2 + Math.random() * (s / 8 - 4), 10 + Math.random() * 30, 1); }
      }
    }));
  }
  // 벽 재질: 판자(줄눈·나뭇결) 또는 회벽(돌 줄눈). 흐린 얼룩 대신 결이 보이게
  function wallTex(col, kind) {
    return M("wall" + col + kind, () => canvasTex(256, (g, s) => {
      const c = new THREE.Color(col);
      const rgb = (k, a = 1) => `rgba(${Math.round(c.r * 255 * k)},${Math.round(c.g * 255 * k)},${Math.round(c.b * 255 * k)},${a})`;
      g.fillStyle = rgb(1); g.fillRect(0, 0, s, s);
      if (kind === "plank") {
        const n = 10, hgt = s / n;
        for (let i = 0; i < n; i++) {
          g.fillStyle = rgb(0.9 + Math.random() * 0.14); g.fillRect(0, i * hgt + 2, s, hgt - 3);
          for (let k = 0; k < 10; k++) { g.fillStyle = rgb(0.78, 0.35); g.fillRect(Math.random() * s, i * hgt + 3 + Math.random() * (hgt - 6), 20 + Math.random() * 60, 1); }
          g.fillStyle = "rgba(40,28,18,0.55)"; g.fillRect(0, i * hgt, s, 2);
          g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, i * hgt + 2, s, 1);
          const jx = (i * 97) % s; g.fillStyle = "rgba(40,28,18,0.45)"; g.fillRect(jx, i * hgt, 2, hgt);
        }
      } else {
        for (let i = 0; i < 3000; i++) { g.fillStyle = rgb(0.85 + Math.random() * 0.25, 0.25); g.fillRect(Math.random() * s, Math.random() * s, 2, 2); }
        const rows = 8, rh = s / rows;
        g.strokeStyle = rgb(0.72, 0.7); g.lineWidth = 2;
        for (let r = 0; r < rows; r++) {
          g.beginPath(); g.moveTo(0, r * rh); g.lineTo(s, r * rh); g.stroke();
          for (let x = (r % 2) * 32; x < s; x += 64) { g.beginPath(); g.moveTo(x, r * rh); g.lineTo(x, (r + 1) * rh); g.stroke(); }
        }
      }
      const gr = g.createLinearGradient(0, s, 0, s * 0.7); gr.addColorStop(0, "rgba(80,60,40,0.45)"); gr.addColorStop(1, "rgba(80,60,40,0)");
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    }));
  }
  function hut(p) {
    const g = new THREE.Group();
    const w = p.w, d = p.d, h = p.h;
    const R = ISLE_SIM.rng(Math.round(p.x * 13 + p.z * 7) >>> 0);
    const kind = R() < 0.55 ? "plank" : "plaster";
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stdMat(0xffffff, 0.9, { map: wallTex(p.wall || "#d8d0bf", kind) }));
    wall.position.y = h / 2; g.add(wall);
    // 지붕: 처마를 넉넉히(그늘이 벽에 지게) + 처마 판
    const ov = 0.6;
    const sh = new THREE.Shape(); sh.moveTo(-d / 2 - ov, -0.1); sh.lineTo(0, h * 0.42 + 0.45); sh.lineTo(d / 2 + ov, -0.1); sh.lineTo(d / 2 + ov, -0.25); sh.lineTo(0, h * 0.42 + 0.25); sh.lineTo(-d / 2 - ov, -0.25);
    const rg = new THREE.ExtrudeGeometry(sh, { depth: w + ov * 2, bevelEnabled: false });
    rg.translate(0, 0, -(w + ov * 2) / 2); rg.rotateY(Math.PI / 2);
    const roof = new THREE.Mesh(rg, stdMat(p.roof || "#7b4a3a", 0.7));
    roof.position.y = h + 0.1; g.add(roof);
    const gable = new THREE.Shape(); gable.moveTo(-d / 2, 0); gable.lineTo(0, h * 0.42 + 0.3); gable.lineTo(d / 2, 0);
    const gg = new THREE.ShapeGeometry(gable);
    for (const sx of [-1, 1]) { const gm = new THREE.Mesh(gg, stdMat(0xffffff, 0.9, { map: wallTex(p.wall || "#d8d0bf", kind), side: THREE.DoubleSide })); gm.rotation.y = Math.PI / 2; gm.position.set(sx * w / 2, h, 0); g.add(gm); }
    const trim = M("trim", () => stdMat("#f4efe4", 0.7));
    const wood = M("trimWood", () => stdMat("#6a4a30", 0.8));
    const inside = M("inside", () => new THREE.MeshBasicMaterial({ color: "#14100c" }));
    const glass = M("glass", () => stdMat("#263c48", 0.15, { metalness: 0.6, emissive: "#0d2430", emissiveIntensity: 0.5 }));
    // 문 구멍(안이 어두운 실내) + 문틀 + 열린 문짝 + 디딤돌
    const hole = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 0.04), inside); hole.position.set(0, 1.0, d / 2 + 0.005); g.add(hole);
    for (const [x, y, ww, hh] of [[-0.56, 1.02, 0.12, 2.12], [0.56, 1.02, 0.12, 2.12], [0, 2.1, 1.24, 0.14]]) { const t = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, 0.12), trim); t.position.set(x, y, d / 2 + 0.04); g.add(t); }
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.95, 0.06), M("door" + (p.roof || ""), () => stdMat(p.roof || "#5a3b28", 0.75)));
    leaf.position.set(0.5 + 0.42 * Math.cos(1.1), 0.98, d / 2 + 0.42 * Math.sin(1.1)); leaf.rotation.y = -1.1; g.add(leaf);
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.6), M("stone", () => stdMat("#8f877b", 0.95))); step.position.set(0, 0.09, d / 2 + 0.35); g.add(step);
    // 창: 틀 + 십자 살 + 덧문
    const win = (x, z, ry) => {
      const wg = new THREE.Group();
      const gl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.75, 0.04), glass); wg.add(gl);
      for (const [xx, yy, ww, hh] of [[0, 0.42, 0.98, 0.1], [0, -0.42, 1.02, 0.12], [-0.45, 0, 0.09, 0.84], [0.45, 0, 0.09, 0.84], [0, 0, 0.05, 0.75], [0, 0, 0.8, 0.05]]) { const t = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, 0.08), trim); t.position.set(xx, yy, 0.03); wg.add(t); }
      for (const sx of [-1, 1]) { const sh2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.82, 0.05), M("shut" + p.roof, () => stdMat(p.roof || "#3d6f8a", 0.7))); sh2.position.set(sx * 0.72, 0, 0.04); wg.add(sh2); }
      wg.position.set(x, h * 0.58, z); wg.rotation.y = ry; g.add(wg);
    };
    if (w >= 3.8) { win(-w * 0.3, d / 2 + 0.03, 0); win(w * 0.3, d / 2 + 0.03, 0); } else win(-w * 0.28, d / 2 + 0.03, 0);
    win(0, -d / 2 - 0.03, Math.PI);
    win(w / 2 + 0.03, 0, Math.PI / 2);
    // 집 둘레 소품 3~5개: 상자 더미·통·빨랫줄·의자·그물 바구니
    const n = 3 + Math.floor(R() * 3);
    const crateMat = M("crateM", () => stdMat(0xffffff, 0.85, { map: plankTex() }));
    const spots = [[-w / 2 - 0.7, d / 2 - 0.3], [w / 2 + 0.7, d / 2 - 0.5], [-w / 2 - 0.8, -d / 2 + 0.4], [w / 2 + 0.6, -d / 2 + 0.6], [w * 0.3, d / 2 + 1.2]];
    for (let i = 0; i < n; i++) {
      const [x, z] = spots[i];
      const k = Math.floor(R() * 5);
      if (k === 0) { for (let j = 0; j < 2 + Math.floor(R() * 2); j++) { const c = new THREE.Mesh(M("crG", () => new THREE.BoxGeometry(0.6, 0.6, 0.6)), crateMat); c.position.set(x + (j % 2) * 0.3, 0.3 + (j > 1 ? 0.6 : 0), z + (j === 1 ? 0.55 : 0)); c.rotation.y = R() * 0.5; g.add(c); } }
      else if (k === 1) { const b = new THREE.Mesh(M("brG", () => new THREE.CylinderGeometry(0.3, 0.3, 0.85, 12)), M("brM", () => stdMat("#3f6f8a", 0.5, { metalness: 0.4 }))); b.position.set(x, 0.42, z); g.add(b); const b2 = b.clone(); b2.material = M("brM2", () => stdMat("#a0522d", 0.6, { metalness: 0.3 })); b2.position.set(x + 0.62, 0.42, z + 0.1); g.add(b2); }
      else if (k === 2) {
        const pole = M("poleG", () => new THREE.CylinderGeometry(0.04, 0.05, 1.9, 6));
        const p1 = new THREE.Mesh(pole, wood), p2 = new THREE.Mesh(pole, wood);
        p1.position.set(x, 0.95, z - 1); p2.position.set(x, 0.95, z + 1); g.add(p1, p2);
        const line = new THREE.Mesh(M("lineG", () => new THREE.CylinderGeometry(0.008, 0.008, 2, 4)), M("rope", () => stdMat("#c9b48a", 0.9))); line.rotation.x = Math.PI / 2; line.position.set(x, 1.82, z); g.add(line);
        const cols = ["#f4f1e8", "#e8b04a", "#4aa3c8", "#e86a5a"];
        for (let j = 0; j < 3; j++) { const cl = new THREE.Mesh(M("clG", () => new THREE.PlaneGeometry(0.42, 0.55)), M("cl" + j, () => stdMat(cols[(j + 1) % 4], 0.9, { side: THREE.DoubleSide }))); cl.rotation.y = Math.PI / 2; cl.position.set(x, 1.52, z - 0.6 + j * 0.6); g.add(cl); }
      } else if (k === 3) { const bench = new THREE.Mesh(M("bnG", () => new THREE.BoxGeometry(1.3, 0.08, 0.38)), wood); bench.position.set(x, 0.45, z); g.add(bench); for (const sx of [-0.5, 0.5]) { const l = new THREE.Mesh(M("bnL", () => new THREE.BoxGeometry(0.08, 0.45, 0.32)), wood); l.position.set(x + sx, 0.22, z); g.add(l); } }
      else { const bk = new THREE.Mesh(M("bkG", () => new THREE.CylinderGeometry(0.38, 0.3, 0.45, 12, 1, true)), M("bkM", () => stdMat("#b08a52", 0.95, { side: THREE.DoubleSide }))); bk.position.set(x, 0.23, z); g.add(bk); const net = new THREE.Mesh(M("netG", () => new THREE.SphereGeometry(0.32, 8, 6, 0, Math.PI * 2, 0, 1.2)), M("netM", () => stdMat("#5f7a6a", 1))); net.position.set(x, 0.3, z); g.add(net); }
    }
    g.position.set(p.x, p.y - 0.15, p.z); g.rotation.y = p.rot;
    return shadowAll(g);
  }
  function lighthouse(p) {
    const g = new THREE.Group();
    const stripe = canvasTex(64, (c, s) => {
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? "#b8423a" : "#eee8dc"; c.fillRect(0, i * s / 4, s, s / 4); }
      for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(70,50,40,${Math.random() * 0.12})`; c.fillRect(Math.random() * s, Math.random() * s, 2, 3 + Math.random() * 6); }
    });
    stripe.wrapT = THREE.RepeatWrapping; stripe.repeat.set(3, 1);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.6, 17, 20, 1), stdMat(0xffffff, 0.8, { map: stripe }));
    tower.position.y = 8.5; g.add(tower);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.6, 1.0, 10), stdMat("#8d8478", 0.95)); base.position.y = 0.3; g.add(base);
    const gal = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.25, 20), stdMat("#3b3b3d", 0.6, { metalness: 0.4 })); gal.position.y = 17.1; g.add(gal);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), M("rail", () => stdMat("#2f2f31", 0.6))); r.position.set(Math.cos(a) * 2.5, 17.65, Math.sin(a) * 2.5); g.add(r); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.05, 4, 24), M("rail", () => stdMat("#2f2f31", 0.6))); ring.rotation.x = Math.PI / 2; ring.position.y = 18.1; g.add(ring);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1.9, 10), new THREE.MeshStandardMaterial({ color: "#ffe9b0", emissive: "#ffcf70", emissiveIntensity: 0.9, roughness: 0.2, transparent: true, opacity: 0.85 }));
    lamp.position.y = 18.3; g.add(lamp);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.6, 10), stdMat("#7c2f2a", 0.6)); cap.position.y = 20.0; g.add(cap);
    g.position.set(p.x, p.y - 0.4, p.z);
    return shadowAll(g);
  }
  function radioTower(p) {
    const g = new THREE.Group();
    const steel = M("steel", () => stdMat("#9aa3a8", 0.5, { metalness: 0.5 }));
    const red = M("tred", () => stdMat("#b8433a", 0.6, { metalness: 0.3 }));
    const Ht = 24, segs = 8;
    const wAt = y => 1.6 - y / Ht * 1.15;
    for (let s = 0; s < segs; s++) {
      const y0 = s * Ht / segs, y1 = (s + 1) * Ht / segs, w0 = wAt(y0), w1 = wAt(y1);
      const mat = s >= segs - 2 && s % 2 === 1 ? red : steel;
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + Math.PI / 4, b = a + Math.PI / 2;
        const P0 = new THREE.Vector3(Math.cos(a) * w0 * 1.41, y0, Math.sin(a) * w0 * 1.41);
        const P1 = new THREE.Vector3(Math.cos(a) * w1 * 1.41, y1, Math.sin(a) * w1 * 1.41);
        const Q1 = new THREE.Vector3(Math.cos(b) * w1 * 1.41, y1, Math.sin(b) * w1 * 1.41);
        for (const [A, B, th] of [[P0, P1, 0.09], [P0, Q1, 0.04]]) {
          const len = A.distanceTo(B);
          const bar = new THREE.Mesh(new THREE.BoxGeometry(th, len, th), mat);
          bar.position.copy(A).add(B).multiplyScalar(0.5);
          bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
          g.add(bar);
        }
      }
    }
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8, 0, Math.PI * 2, 0, 1.0), stdMat("#dfe3e4", 0.4, { side: THREE.DoubleSide }));
    dish.rotation.x = -Math.PI / 2.4; dish.position.set(0.6, 18, 0.6); g.add(dish);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4, 5), steel); mast.position.y = Ht + 2; g.add(mast);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: "#ff4030" }));
    light.position.y = Ht + 4.1; light.name = "blink"; g.add(light);
    g.position.set(p.x, p.y - 0.3, p.z); g.rotation.y = p.rot;
    return shadowAll(g);
  }
  function pier(p) {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 4.1), stdMat(0xffffff, 0.85, { map: plankTex() }));
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 8, 6), M("post", () => stdMat("#5c4632", 0.9)));
    for (let s = -1; s < 9; s++) {
      const x = p.x + p.ox * s * 4, z = p.z + p.oz * s * 4;
      const d = deck.clone(); d.position.set(x, p.y - 0.12, z); d.rotation.y = p.rot; g.add(d);
      for (const side of [-1, 1]) {
        const q = post.clone(); q.position.set(x + p.oz * side * 1.5, p.y - 3.6, z - p.ox * side * 1.5); g.add(q);
        if (s >= 0) { const top = post.clone(); top.scale.set(0.7, 0.13, 0.7); top.position.set(x + p.oz * side * 1.55, p.y + 0.5, z - p.ox * side * 1.55); g.add(top); }
      }
    }
    // 밧줄 난간
    for (const side of [-1, 1]) {
      const a = new THREE.Vector3(p.x + p.oz * side * 1.55, p.y + 0.9, p.z - p.ox * side * 1.55);
      const len = 36;
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, len, 4), M("rope", () => stdMat("#c9b48a", 0.9)));
      rope.position.copy(a).add(new THREE.Vector3(p.ox * len / 2, 0, p.oz * len / 2));
      rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(p.ox, 0, p.oz));
      g.add(rope);
    }
    // 끝에 매인 작은 배
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.5, 4.6, 8, 1, false, 0, Math.PI), stdMat("#2f6f8a", 0.7, { side: THREE.DoubleSide }));
    hull.rotation.z = Math.PI / 2; hull.rotation.y = 0; hull.position.y = 0.4; boat.add(hull);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 1.5), stdMat("#d9c7a0")); seat.position.y = 0.35; boat.add(seat);
    boat.position.set(p.x + p.ox * 30 + p.oz * 3.2, -0.15, p.z + p.oz * 30 - p.ox * 3.2);
    boat.rotation.y = Math.atan2(p.ox, p.oz) + Math.PI / 2;
    boat.name = "boat";
    g.add(boat);
    return shadowAll(g);
  }
  function warehouse(p) {
    const g = new THREE.Group();
    const tin = canvasTex(128, (c, s) => {
      c.fillStyle = "#6f8790"; c.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 8) { c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(x, 0, 3, s); c.fillStyle = "rgba(0,0,0,0.15)"; c.fillRect(x + 4, 0, 2, s); }
      for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(150,80,30,${Math.random() * 0.35})`; c.fillRect(Math.random() * s, Math.random() * s * 0.4 + s * 0.6, 4 + Math.random() * 10, 3 + Math.random() * 30); }
    }, 1);
    tin.repeat.set(3, 1);
    const body = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), stdMat(0xffffff, 0.6, { map: tin, metalness: 0.3 }));
    body.position.y = p.h / 2; g.add(body);
    const sh = new THREE.Shape(); sh.moveTo(-p.d / 2 - 0.4, 0); sh.lineTo(0, 1.6); sh.lineTo(p.d / 2 + 0.4, 0); sh.lineTo(-p.d / 2 - 0.4, 0);
    const rg = new THREE.ExtrudeGeometry(sh, { depth: p.w + 0.6, bevelEnabled: false }); rg.translate(0, 0, -(p.w + 0.6) / 2); rg.rotateY(Math.PI / 2);
    const roof = new THREE.Mesh(rg, stdMat("#8a4b32", 0.55, { metalness: 0.3 })); roof.position.y = p.h; g.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, 0.1), stdMat("#3d4a50", 0.6, { metalness: 0.3 })); door.position.set(0, 1.6, p.d / 2 + 0.05); g.add(door);
    // 간판(우리 이름)
    const sign = canvasTex(256, (c, s) => { c.fillStyle = "#efe6cf"; c.fillRect(0, 0, s, s); c.fillStyle = "#2b4a5a"; c.font = "bold 64px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("소금창고", s / 2, s / 2); });
    sign.wrapS = sign.wrapT = THREE.ClampToEdgeWrapping;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), stdMat(0xffffff, 0.8, { map: sign })); sg.position.set(0, p.h - 0.4, p.d / 2 + 0.11); g.add(sg);
    g.position.set(p.x, p.y - 0.2, p.z); g.rotation.y = p.rot;
    return shadowAll(g);
  }
  function rockMesh(seed, s, col) {
    const m = new THREE.Mesh(rockGeo(seed), M("rockMat", () => stdMat(0xffffff, 0.95, { vertexColors: true, flatShading: true })));
    m.scale.setScalar(s);
    return m;
  }
  function cave(p) {
    const g = new THREE.Group();
    const fx = Math.cos(p.rot), fz = -Math.sin(p.rot);
    for (const s of [-1, 1]) {
      const r = rockMesh(40 + s, 1, 0); r.scale.set(2.2, 3.6, 2.2); r.position.set(fx * s * 3.4, 0.2, fz * s * 3.4); g.add(r);
    }
    const top = rockMesh(45, 1, 0); top.scale.set(5.8, 1.8, 3.2); top.rotation.y = -p.rot; top.position.set(0, 5.2, 0); g.add(top);
    const top2 = rockMesh(47, 1, 0); top2.scale.set(4, 2.4, 3.5); top2.rotation.y = -p.rot + 0.5; top2.position.set(-fz * 3, 4.2, fx * 3); g.add(top2);
    // 굴 안쪽 어둠
    const holeMat = new THREE.MeshBasicMaterial({ color: "#0b0a09" });
    const hole = new THREE.Mesh(new THREE.CircleGeometry(2.6, 16), holeMat);
    hole.scale.y = 1.4; hole.position.set(-fz * 4.2, 2.2, fx * 4.2); hole.rotation.y = -p.rot + Math.PI / 2 + Math.PI; g.add(hole);
    const back = rockMesh(49, 1, 0); back.scale.set(4.5, 4.5, 3); back.position.set(-fz * 6.5, 1.5, fx * 6.5); g.add(back);
    g.position.set(p.x, p.y, p.z);
    return shadowAll(g);
  }
  function well(p) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.15, 1.0, 14, 1, true), stdMat("#9a9184", 0.95, { side: THREE.DoubleSide })); ring.position.y = 0.5; g.add(ring);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.0, 14), new THREE.MeshBasicMaterial({ color: "#0d3340" })); water.rotation.x = -Math.PI / 2; water.position.y = 0.3; g.add(water);
    for (const s of [-1, 1]) { const po = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), M("post", () => stdMat("#5c4632", 0.9))); po.position.set(s * 1.05, 1.1, 0); g.add(po); }
    const rf = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.9, 4), stdMat("#6b3f2c", 0.8)); rf.rotation.y = Math.PI / 4; rf.position.y = 2.6; g.add(rf);
    g.position.set(p.x, p.y, p.z);
    return shadowAll(g);
  }
  function rack(p) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) { const po = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.7, 0.1), M("post", () => stdMat("#5c4632", 0.9))); po.position.set(s * 1.4, 0.85, 0); g.add(po); }
    const net = canvasTex(64, (c, s) => { c.clearRect(0, 0, s, s); c.strokeStyle = "rgba(60,70,60,0.9)"; c.lineWidth = 2; for (let i = 0; i <= s; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, s); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(s, i); c.stroke(); } });
    net.repeat.set(3, 1.5);
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.3), new THREE.MeshStandardMaterial({ map: net, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 1 }));
    nm.position.y = 0.95; g.add(nm);
    g.position.set(p.x, p.y, p.z); g.rotation.y = p.rot;
    return shadowAll(g);
  }

  // ───────── 우리 총 색: 나무·금속 재질을 무기마다 우리 도장으로 바꿈(실총 그대로 읽히지 않게) ─────────
  const PAINT = {
    pistol: { wood: "#2f3a40", metal: "#c9b27a" },
    smg: { wood: "#e0803a", metal: "#30363c" },
    rifle: { wood: "#2f7a72", metal: "#d8c9a0" },
    carbine: { wood: "#c8b48a", metal: "#3b4a3e" },
    shotgun: { wood: "#8a3b2e", metal: "#e6e0d0" },
    sniper: { wood: "#3c5a78", metal: "#b9bfc4" },
  };
  function paintGun(root, wid) {
    const P = PAINT[wid]; if (!P) return;
    const wood = M("pw" + wid, () => stdMat(P.wood, 0.55, { metalness: 0.1 }));
    const metal = M("pm" + wid, () => stdMat(P.metal, 0.4, { metalness: 0.5 }));
    root.traverse(o => {
      if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
      const hx = o.material.color ? o.material.color.getHex() : 0;
      if (hx === 0x5a3720 || hx === 0x3c2416) o.material = wood;
      else if (hx === 0x5b626c) o.material = metal;
    });
  }
  // 소총 '파도'에 우리 부품: 위 손잡이 고리 + 총구 물결 덮개
  function addRifleParts(root, len) {
    const g = new THREE.Group();
    const teal = M("rp1", () => stdMat("#3fd0c4", 0.4, { metalness: 0.3, emissive: "#0d4a46", emissiveIntensity: 0.4 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035 * len / 0.86, 0.008, 6, 14), teal); ring.position.set(0, 0.07, -len * 0.05); g.add(ring);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.07, 10), teal); cap.rotation.x = Math.PI / 2; cap.position.set(0, 0.025, -len * 0.5); g.add(cap);
    root.add(g);
    return g;
  }

  // ───────── 물건 받침대 ─────────
  const AMMO_COL = { light: "#e0b24a", heavy: "#5aa0d8", shell: "#d0553c" };
  function pickupMesh(p) {
    const S = ISLE_SIM, g = new THREE.Group();
    const tierCol = p.kind === "weapon" ? S.TIERS[p.tier || 0].color : p.kind === "ammo" ? AMMO_COL[p.ammo] : p.kind === "vest" ? "#7fb2ff" : p.kind === "bandage" ? "#9be8c8" : "#ffd36b";
    // 받침: 낮은 육각 돌 + 빛 테두리
    const ped = new THREE.Mesh(M("pedGeo", () => new THREE.CylinderGeometry(0.55, 0.65, 0.18, 6)), M("pedMat", () => stdMat("#3a3e42", 0.6, { metalness: 0.3 })));
    ped.position.y = 0.09; ped.receiveShadow = true; g.add(ped);
    const ringMat = new THREE.MeshBasicMaterial({ color: tierCol, transparent: true, opacity: 0.9 });
    const ring = new THREE.Mesh(M("pedRing", () => new THREE.TorusGeometry(0.6, 0.035, 4, 6)), ringMat); ring.rotation.x = Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.19; g.add(ring);
    // 빛기둥(멀리서도 보이게, 무기만 크게)
    const beamMat = new THREE.MeshBasicMaterial({ color: tierCol, transparent: true, opacity: p.kind === "weapon" ? 0.32 : 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(M("beamGeo", () => { const b = new THREE.CylinderGeometry(0.025, 0.04, 1, 6, 1, true); b.translate(0, 0.5, 0); return b; }), beamMat);
    beam.scale.set(1, p.kind === "weapon" ? 4.5 : 1.6, 1); beam.position.y = 0.18; g.add(beam);
    // 물건
    const item = new THREE.Group(); item.position.y = 1.1; g.add(item);
    if (p.kind === "weapon") {
      const def = S.WEAPONS[p.w];
      const len = { pistol: 0.32, smg: 0.55, rifle: 0.95, carbine: 0.85, shotgun: 0.95, sniper: 1.25 }[p.w] || 0.8;
      const gm = window.GAME_ASSETS.cloneGunModel(def.model, len);
      if (gm) { gm.obj.position.set(-(gm.box.min.x + gm.box.max.x) / 2, -(gm.box.min.y + gm.box.max.y) / 2, -(gm.box.min.z + gm.box.max.z) / 2); paintGun(gm.obj, p.w); const hold = new THREE.Group(); hold.add(gm.obj); if (p.w === "rifle") addRifleParts(hold, len); hold.scale.setScalar(1.3); item.add(hold); }
      else item.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, len), stdMat("#333")));
      item.rotation.z = 0.12;
    } else if (p.kind === "ammo") {
      const b = new THREE.Mesh(M("ammoGeo", () => new THREE.BoxGeometry(0.45, 0.28, 0.3)), M("ammo" + p.ammo, () => stdMat("#4b5a3a", 0.7)));
      const band = new THREE.Mesh(M("ammoBand", () => new THREE.BoxGeometry(0.46, 0.07, 0.31)), M("band" + p.ammo, () => stdMat(AMMO_COL[p.ammo], 0.5, { emissive: AMMO_COL[p.ammo], emissiveIntensity: 0.25 })));
      item.add(b, band);
    } else if (p.kind === "bandage") {
      const r = new THREE.Mesh(M("bandGeo", () => new THREE.CylinderGeometry(0.16, 0.16, 0.22, 14)), M("bandMat", () => stdMat("#f4f1e8", 0.9)));
      r.rotation.z = Math.PI / 2;
      const r2 = r.clone(); r2.position.set(0, 0, 0.3);
      const st = new THREE.Mesh(M("bandStr", () => new THREE.CylinderGeometry(0.165, 0.165, 0.05, 14)), M("bandStrM", () => stdMat("#3fae8c", 0.6)));
      st.rotation.z = Math.PI / 2;
      item.add(r, r2, st);
    } else if (p.kind === "vest") {
      const v = new THREE.Mesh(M("vestGeo", () => { const gg = new THREE.BoxGeometry(0.55, 0.62, 0.2, 2, 2, 1); return gg; }), M("vestMat", () => stdMat("#2f4a6a", 0.7)));
      const pl = new THREE.Mesh(M("vestPl", () => new THREE.BoxGeometry(0.4, 0.35, 0.06)), M("vestPlM", () => stdMat("#7fb2ff", 0.4, { emissive: "#2c5fa8", emissiveIntensity: 0.4 })));
      pl.position.z = 0.12; item.add(v, pl);
    } else {
      const s = new THREE.Mesh(M("fragGeo", () => new THREE.SphereGeometry(0.15, 12, 10)), M("fragMat", () => stdMat("#5a6a3a", 0.6)));
      const s2 = s.clone(); s2.position.x = 0.32;
      const cap = new THREE.Mesh(M("fragCap", () => new THREE.CylinderGeometry(0.06, 0.06, 0.1, 8)), M("fragCapM", () => stdMat("#ffd36b", 0.4, { emissive: "#a07a20", emissiveIntensity: 0.4 })));
      cap.position.y = 0.17; item.add(s, s2, cap);
    }
    item.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.position.set(p.x, p.y, p.z);
    g.userData = { item, beam, ring, phase: Math.random() * 6 };
    return g;
  }

  // ───────── 밀물 벽 ─────────
  function makeZoneWall() {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      uniforms: { uTime: { value: 0 }, uR: { value: 100 } },
      vertexShader: "varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `
        varying vec2 vUv; varying vec3 vW; uniform float uTime, uR;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){
          float y = vW.y;
          float around = vUv.x * uR * 6.2831 * 0.25;
          float wv = n(vec2(around * 0.6, y * 0.25 - uTime * 0.6)) * 0.6 + n(vec2(around * 2.0, y * 0.9 - uTime * 1.3)) * 0.4;
          float lines = smoothstep(0.55, 1.0, sin(y * 1.4 - uTime * 2.2 + wv * 3.0) * 0.5 + 0.5);
          float fadeUp = 1.0 - smoothstep(4.0, 46.0, y);
          vec3 c = mix(vec3(0.05, 0.45, 0.62), vec3(0.55, 0.95, 1.0), lines * 0.8 + wv * 0.2);
          float foam = smoothstep(2.4, 0.0, abs(y - (1.2 + sin(around * 0.7 + uTime * 2.0) * 0.5)));
          c = mix(c, vec3(1.0), foam * 0.8);
          float a = (0.34 + lines * 0.3 + wv * 0.18) * fadeUp + foam * 0.6;
          gl_FragColor = vec4(c, clamp(a, 0.0, 0.9));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const geo = new THREE.CylinderGeometry(1, 1, 1, 128, 1, true);
    geo.translate(0, 0.5, 0);
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 5; m.frustumCulled = false;
    return m;
  }

  // 밀물 경계 땅 위 흰 거품 띠(지형 높이를 따라감)
  function makeZoneFoam(world) {
    const SEG = 256;
    const pos = new Float32Array((SEG + 1) * 2 * 3), uv = new Float32Array((SEG + 1) * 2 * 2), idx = [];
    for (let i = 0; i <= SEG; i++) { uv.set([i / SEG * 40, 0, i / SEG * 40, 1], i * 4); if (i < SEG) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `varying vec2 vUv; uniform float uTime;
        void main(){
          float edge = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.6, vUv.y);
          float bub = 0.6 + 0.4 * sin(vUv.x * 9.0 + uTime * 3.0) * sin(vUv.x * 3.1 - uTime * 1.7 + vUv.y * 6.0);
          gl_FragColor = vec4(mix(vec3(0.55, 0.92, 1.0), vec3(1.0), bub), edge * (0.55 + 0.35 * bub));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 4;
    let lastR = -1, lastX = 1e9, lastZ = 1e9;
    m.userData.update = z => {
      if (Math.abs(z.r - lastR) < 0.05 && Math.abs(z.x - lastX) < 0.05 && Math.abs(z.z - lastZ) < 0.05) return;
      lastR = z.r; lastX = z.x; lastZ = z.z;
      const p = geo.attributes.position.array;
      for (let i = 0; i <= SEG; i++) {
        const a = i / SEG * Math.PI * 2, c = Math.cos(a), s2 = Math.sin(a);
        for (let k = 0; k < 2; k++) {
          const r = Math.max(0.1, z.r + (k ? 1.8 : -0.6));
          const x = z.x + c * r, zz = z.z + s2 * r;
          const h = Math.max(0.05, ISLE_SIM.heightAt(world, x, zz) + 0.12);
          p.set([x, h, zz], (i * 2 + k) * 3);
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeBoundingSphere();
    };
    return m;
  }

  // ───────── 다 모아서 ─────────
  function build(world, opts) {
    THREE = window.THREE;
    const root = new THREE.Group();
    const sunDir = new THREE.Vector3(...SUN_DIR_ARR).normalize();
    const fog = new THREE.FogExp2("#c7cfc9", 0.0042);
    const sky = makeSky(sunDir); root.add(sky);
    const terrain = makeTerrain(world); root.add(terrain);
    const water = makeWater(world, sunDir, fog); root.add(water);
    const P = world.props;
    const by = k => P.filter(p => p.k === k);
    // 야자수 3가지 기울기
    const palmMat = addSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), 0.0012);
    const palms = by("palm");
    [0.1, 0.25, 0.4].forEach((lean, vi) => {
      const list = palms.filter(p => (p.lean < 0.22 ? 0 : p.lean < 0.32 ? 1 : 2) === vi);
      root.add(instanced(palmGeo(lean, 7 + vi), palmMat, list, (o, p) => { o.position.set(p.x, p.y - 0.2, p.z); o.rotation.set(0, p.rot, 0); o.scale.setScalar(p.s); }));
    });
    const bushMat = addSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.01);
    const bushes = by("bush");
    [0, 1].forEach(v => root.add(instanced(bushGeo(21 + v), bushMat, bushes.filter((_, i) => i % 2 === v), (o, p) => { o.position.set(p.x, p.y - 0.15, p.z); o.rotation.set(0, p.rot, 0); o.scale.setScalar(p.s); })));
    const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, map: noiseTex(128, "#d0d0d0", 60, 11, 1) });
    const rocks = by("rock");
    [0, 1, 2].forEach(v => root.add(instanced(rockGeo(31 + v), rockMat, rocks.filter((_, i) => i % 3 === v), (o, p) => { o.position.set(p.x, p.y - p.s * 0.35, p.z); o.rotation.set(0, p.rot, 0); o.scale.set(p.s, p.s * p.sq * 1.2, p.s); })));
    // 풀 무더기
    const grassList = [];
    const R = ISLE_SIM.rng(world.seed + 5);
    const nGrass = opts.mobile ? 5000 : 11000;
    for (let k = 0; k < nGrass * 3 && grassList.length < nGrass; k++) {
      const a = R() * 6.28, d = Math.sqrt(R()) * world.ISLAND_R;
      const x = Math.cos(a) * d, z = Math.sin(a) * d, h = ISLE_SIM.heightAt(world, x, z);
      if (h < 2.0 || ISLE_SIM.slopeAt(world, x, z) > 0.5) continue;
      grassList.push({ x, y: h, z, r: R() * 6.28, s: 0.7 + R() * 0.9 });
    }
    const grassMat = addSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 0.6);
    const grass = instanced(grassGeo(), grassMat, grassList, (o, p) => { o.position.set(p.x, p.y - 0.05, p.z); o.rotation.set(0, p.r, 0); o.scale.setScalar(p.s); }, false);
    grass.receiveShadow = false;
    root.add(grass);
    // 나무 상자·드럼통
    const crateMat = new THREE.MeshStandardMaterial({ map: plankTex(), roughness: 0.85 });
    root.add(instanced(new THREE.BoxGeometry(2, 2, 2), crateMat, by("crate"), (o, p) => { o.position.set(p.x, p.y + p.s - 0.02, p.z); o.rotation.set(0, p.rot, 0); o.scale.setScalar(p.s); }));
    const barrelMat = new THREE.MeshStandardMaterial({ color: "#a2513a", roughness: 0.6, metalness: 0.4, map: noiseTex(64, "#d9d9d9", 90, 12, 1) });
    root.add(instanced(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 12), barrelMat, by("barrel"), (o, p) => { o.position.set(p.x, p.y + 0.55, p.z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }));
    // 장소
    const blinkers = [];
    for (const p of P) {
      let m = null;
      if (p.k === "hut") m = hut(p);
      else if (p.k === "lighthouse") m = lighthouse(p);
      else if (p.k === "radio") { m = radioTower(p); blinkers.push(m.getObjectByName("blink")); }
      else if (p.k === "pier") m = pier(p);
      else if (p.k === "warehouse") m = warehouse(p);
      else if (p.k === "cave") m = cave(p);
      else if (p.k === "well") m = well(p);
      else if (p.k === "rack") m = rack(p);
      if (m) root.add(m);
    }
    const zoneWall = makeZoneWall(); root.add(zoneWall);
    const zoneFoam = makeZoneFoam(world); root.add(zoneFoam);
    function update(t, st) {
      SWAY_TIME.value = t;
      sky.material.uniforms.uTime.value = t;
      water.material.uniforms.uTime.value = t;
      zoneWall.material.uniforms.uTime.value = t;
      const z = st.zone;
      zoneWall.position.set(z.x, -6, z.z);
      zoneWall.scale.set(Math.max(0.5, z.r), 70, Math.max(0.5, z.r));
      zoneWall.material.uniforms.uR.value = z.r;
      zoneFoam.material.uniforms.uTime.value = t; zoneFoam.userData.update(z);
      for (const b of blinkers) if (b) b.visible = (t % 1.6) < 0.8;
    }
    return { root, sunDir, fog, update, pickupMesh, sky, water, terrain };
  }

  return { build, pickupMesh, paintGun, addRifleParts };
})();
